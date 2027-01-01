// The canonical session reader and the Work Explorer projection.
//
// One reader for every consumer: the gates, the CLI, and the VS Code
// extension, which renders the JSON this module emits and re-implements
// nothing. `writers` is the only writer of `sessions.json` and validates
// what it is about to write by folding it through this reader first, so a
// second statement of what a legal record is cannot exist.
//
// The live path reads v5 only; `normalizeLegacyState` exists for the
// migration, which is the last reader a v4 file ever gets.
//
// Three vocabularies, deliberately distinct:
// - session lifecycle: `not-started` / `in-progress` / `complete` /
//   `cancelled`;
// - task state, derived from the records the lifecycle verbs write:
//   `pending` / `in flight` / `done` / `blocked`, which is the writer's
//   vocabulary rendered in the reader's words;
// - the icon key the extension maps to its four SVG assets: `complete` /
//   `in-progress` / `not-started` / `cancelled`.

import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { loadConfig, verificationRoundCap } from "./config.ts";
import {
  ACTIVITY_LOG_FILENAME,
  SESSION_PLAN_FILENAME,
  STATE_FILENAME,
  repoRootFromSessionsDir,
  lineOfSessionsDir,
} from "./evidence.ts";
import {
  isWorkPhase,
  readDriverEvents,
  readInstruction,
  readReport,
  readRun,
  readWorkPlan,
  renderStop,
  renderUncollected,
  uncollectedJob,
  WAIVABLE_STOP_KINDS,
  treeTouchedAt,
  waiterSeenSince,
  type StopActor,
} from "./driver.ts";
import { pollJob } from "./jobs.ts";
import { lineOf, nowIso, sessionId } from "./journal.ts";
import { heldBy, roundCards } from "./land.ts";
import {
  LedgerError,
  ROW_PERSON_REVIEW,
  ROW_REMEDIATED_AT_CAP,
  readExceptions,
  readRounds,
} from "./ledger.ts";
import { pythonRepr, pythonStr } from "./pythonJson.ts";
import {
  OUTCOME_PASSED,
  STAGE_FINAL_FULL,
  STAGE_FINAL_TARGETED,
  STAGE_PREVERIFY_TARGETED,
  isControlRun,
  type TestRunRecord,
  readRecords,
} from "./testEvidence.ts";
import { readText } from "./textfile.ts";
import {
  BLOCKING_SEVERITIES,
  SESSION_VERDICTS,
  TERMINAL_HEADLINES,
  VERDICT_ISSUES_FOUND,
  VERDICT_REMEDIATED_AT_CAP,
  VERDICT_REVIEWED_BY_PERSON,
  sessionVerdict,
  verdictIsAccepted,
} from "./verdict.ts";

export const SCHEMA_VERSION = 5;

export const STATUS_NOT_STARTED = "not-started";
export const STATUS_IN_PROGRESS = "in-progress";
export const STATUS_COMPLETE = "complete";
export const STATUS_CANCELLED = "cancelled";

export const SESSION_STATUSES: readonly string[] = [
  STATUS_NOT_STARTED,
  STATUS_IN_PROGRESS,
  STATUS_COMPLETE,
  STATUS_CANCELLED,
];

/** A session that is cancelled or complete is closed; the rest are open. */
export const CLOSED_STATUSES: readonly string[] = [STATUS_COMPLETE, STATUS_CANCELLED];

/**
 * The complete alias map. `null` stays `null`; an unknown value passes
 * through for the validators to reject -- canonicalization never invents a
 * status.
 */
const STATUS_ALIASES: Record<string, string> = {
  completed: STATUS_COMPLETE,
  done: STATUS_COMPLETE,
};

export function canonicalizeStatus(value: unknown): unknown {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" && value in STATUS_ALIASES) {
    return STATUS_ALIASES[value];
  }
  return value;
}

/** A record that cannot be a legal session state, and which rule says so. */
export class SessionStateInvariantError extends Error {
  readonly rule: number;

  constructor(rule: number, message: string) {
    super(`[v4 invariant rule ${rule}] ${message}`);
    this.name = "SessionStateInvariantError";
    this.rule = rule;
  }
}

// --- How a session number is WRITTEN ----------------------------------------

const SESSION_NUMBER_WIDTH = 3;

/**
 * `15` -> `"015"`: the three-digit, zero-padded shape staff read session
 * numbers in.
 *
 * The ONE owner of that padding, so a tree row, a status line and a
 * terminal message cannot disagree about how a session is named.
 * Presentation only: the plan's headings, `sessions.json`'s `number`, the
 * `.dabbler/runs/s<N>/` ledger and every `--session` argument keep the
 * plain integer, and nothing parses a padded string back into one.
 *
 * A session of a line that is not the main one is named with it, unpadded.
 * A number wider than the pad is not truncated to fit it, and a value that
 * is not a positive integer is rendered as-is rather than invented into one.
 */
export function sessionDisplayNumber(number: unknown, line: string | null = null): string {
  if (!isPositiveInt(number)) return pythonStr(number);
  if (line !== null) return sessionId(number, line);
  return String(number).padStart(SESSION_NUMBER_WIDTH, "0");
}

/**
 * Python's `type(x) is int` -- which `True` fails, because a bool is an int
 * subclass and `type()` is not `isinstance()`. JavaScript has no such
 * conflation, so the test is only "an integer, and positive".
 */
function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

/**
 * Python's `str(x or "")`: a falsy value -- `0`, `False`, `None`, `""` --
 * reads as absent.
 */
function pyStr(value: unknown): string {
  return value ? String(value) : "";
}

// --- Spec titles and title heal ---------------------------------------------

// `\s`, not `[ \t]`: the Python twin uses `\s+` under `re.MULTILINE`, and
// `session.ts`'s plan grammar matches the same headings. Two readers of one
// heading that disagreed on its shape is exactly the drift the port removes.
export const SESSION_HEADING_RE =
  /^###\s+Session\s+(\d+)(?:\s+of\s+\d+)?\s*:\s*(.+?)\s*$/gm;
const GENERIC_TITLE_RE = /^Session\s+(\d+)$/;

/** One session section of the plan: its number and its title. */
interface PlanSection {
  readonly number: number;
  readonly title: string;
}

function planSections(planPath: string): PlanSection[] {
  let text: string;
  try {
    text = readText(planPath);
  } catch {
    return [];
  }
  const headings = [...text.matchAll(SESSION_HEADING_RE)];
  return headings.map((match) => ({
    number: Number.parseInt(match[1], 10),
    title: match[2].trim(),
  }));
}

/**
 * `[[number, title], ...]` sorted; empty on a missing or unreadable plan --
 * titles are a nicety, never a gate.
 */
export function extractSessionTitlesFromPlan(
  planPath: string,
): Array<[number, string]> {
  const pairs: Array<[number, string]> = planSections(planPath).map((section) => [
    section.number,
    section.title,
  ]);
  // Python sorts the (number, title) tuples, so a repeated number orders by
  // title after it. Ties are broken the same way here.
  return pairs.sort((left, right) =>
    left[0] === right[0]
      ? left[1] < right[1]
        ? -1
        : left[1] > right[1]
          ? 1
          : 0
      : left[0] - right[0],
  );
}

/**
 * A title that carries no information: missing, blank, or exactly
 * `Session <its own number>`. `Session 5` stored on session 3 is drift or
 * operator words -- never healed.
 */
export function isGenericTitle(title: unknown, number: number): boolean {
  if (typeof title !== "string" || !title.trim()) return true;
  const match = GENERIC_TITLE_RE.exec(title.trim());
  return Boolean(match) && Number.parseInt(match![1], 10) === number;
}

/**
 * The metadata that makes a session record a statement about something that
 * happened, rather than a placeholder for something that has not.
 */
const HISTORY_KEYS = [
  "startedAt",
  "completedAt",
  "verificationVerdict",
  "orchestrator",
  "verification",
] as const;

/**
 * Whether the record says anything about this session having run.
 *
 * A session is historyless when it is still `not-started` and carries no
 * start, no close, no verdict and no orchestrator. Anything else -- in
 * flight, complete, cancelled, or merely stamped -- is history.
 */
export function sessionHasHistory(entry: unknown): boolean {
  if (!isRecord(entry)) return false;
  const status = canonicalizeStatus(entry["status"]);
  if (status !== null && status !== STATUS_NOT_STARTED) return true;
  return HISTORY_KEYS.some((key) => Boolean(entry[key]));
}

/**
 * The title a session record should carry.
 *
 * Two cases where the plan wins over what is stored. A **generic** title
 * (blank, or `Session <n>`) carries no information, so any plan title beats
 * it. A **historyless** session -- not started, never stamped -- has no
 * claim of its own to protect: re-cutting a plan moves sessions between
 * numbers, and the title left behind at a number describes whatever used to
 * sit there. Once a session has run, its stored title is what actually
 * happened and the plan does not get to rewrite it.
 */
export function healTitle(
  storedTitle: unknown,
  number: number,
  specTitles?: ReadonlyMap<number, string> | null,
  options: { readonly hasHistory?: boolean } = {},
): string | null {
  const hasHistory = options.hasHistory ?? true;
  if (!isGenericTitle(storedTitle, number) && hasHistory) {
    return storedTitle as string;
  }
  const specTitle = specTitles?.get(number);
  if (specTitle) return specTitle;
  if (typeof storedTitle === "string" && storedTitle.trim()) return storedTitle;
  return null;
}

// --- Reading ----------------------------------------------------------------

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// The raw reader lives at the record's level (`sessionState.ts`); the fold
// and the projection stay here. Re-exported so every existing caller keeps
// its import.
import { readRawSessionState } from "./sessionState.ts";
export { readRawSessionState };

/**
 * The v5 record with the derived fields every caller asks for.
 *
 * The derived keys are computed, never stored: a stored `currentSession` is a
 * second place for the answer to be wrong.
 */
export function readSessionState(
  sessionsDir: string,
): Record<string, unknown> | null {
  const raw = readRawSessionState(sessionsDir);
  return raw === null ? null : derivedView(raw);
}

/** The word a row carries for who acted when the record names nobody. */
export const NOBODY_ON_THE_RECORD = "the operator";

/**
 * The author carrying a session now: the last author a person handed it
 * over to, else the orchestrator block `start` wrote. Null where the row
 * names nobody.
 */
export function currentAuthor(record: Record<string, unknown> | null): Record<string, unknown> | null {
  const handovers = record?.["handovers"];
  if (Array.isArray(handovers)) {
    const last = handovers.at(-1);
    if (isRecord(last)) return last;
  }
  const block = record?.["orchestrator"];
  return isRecord(block) ? block : null;
}

/** One author of a session and the work-plan steps it took. */
export interface SessionAuthor {
  readonly engine: string;
  readonly provider?: string;
  readonly model?: string;
  readonly steps: string[];
  readonly reason?: string;
}

/**
 * Each author of a handed-over session, oldest first, with the steps each
 * TOOK -- accepted, never merely owed: the one who began it took the
 * accepted steps before the first handover's `fromStep`, each later one the
 * accepted steps from its own `fromStep` to the next, in the work plan's
 * order. A `fromStep` that is not a step (a phase) gives the author none.
 * Empty for a session never handed over.
 */
export function sessionAuthors(
  record: Record<string, unknown> | null,
  stepIds: readonly string[],
  accepted: readonly string[],
): SessionAuthor[] {
  const handovers = Array.isArray(record?.["handovers"]) ? (record["handovers"] as unknown[]).filter(isRecord) : [];
  if (handovers.length === 0) return [];
  const blocks = [isRecord(record?.["orchestrator"]) ? record["orchestrator"] : {}, ...handovers];
  const startOf = (index: number): number => {
    if (index === 0) return 0;
    if (index >= blocks.length) return stepIds.length;
    const at = stepIds.indexOf(String(blocks[index]["fromStep"]));
    return at === -1 ? stepIds.length : at;
  };
  return blocks.map((block, index) => {
    const text = (key: string): string | undefined => (typeof block[key] === "string" && block[key] !== "" ? (block[key] as string) : undefined);
    const author: SessionAuthor = {
      engine: text("engine") ?? NOBODY_ON_THE_RECORD,
      ...(text("provider") ? { provider: text("provider") } : {}),
      ...(text("model") ? { model: text("model") } : {}),
      steps: stepIds
        .slice(startOf(index), Math.max(startOf(index), startOf(index + 1)))
        .filter((step) => accepted.includes(step)),
      ...(index > 0 && text("reason") ? { reason: text("reason") } : {}),
    };
    return author;
  });
}

/**
 * Who is working on a session, as one string, from the orchestrator block
 * `start` wrote: `claude-code (anthropic, claude-fable-5-1)`. A row that
 * records an act -- an amendment, a grant, a withdrawal -- carries this
 * where it once carried a typed `--approver`, because a name an engine
 * types proves nothing and the record already knows who registered.
 */
export function whoIsWorking(sessionsDir: string, sessionNumber: number): string {
  const state = readSessionState(sessionsDir);
  const sessions = Array.isArray(state?.["sessions"]) ? state["sessions"] : [];
  const record = sessions.find(
    (row): row is Record<string, unknown> => isRecord(row) && row["number"] === sessionNumber,
  );
  const block = currentAuthor(record ?? null);
  if (block === null) return NOBODY_ON_THE_RECORD;
  const field = (name: string): string => {
    const value = block[name];
    return typeof value === "string" ? value.trim() : "";
  };
  const engine = field("engine");
  if (engine === "") return NOBODY_ON_THE_RECORD;
  const detail = [field("provider"), field("model")].filter((part) => part !== "");
  return detail.length > 0 ? `${engine} (${detail.join(", ")})` : engine;
}

export function readActivityLog(
  sessionsDir: string,
): Record<string, unknown> | null {
  try {
    const raw: unknown = JSON.parse(
      readFileSync(join(sessionsDir, ACTIVITY_LOG_FILENAME), "utf8"),
    );
    return isRecord(raw) ? raw : null;
  } catch {
    return null;
  }
}

/** The session-plan path a sessions directory implies. */
export function sessionPlanPath(sessionsDir: string): string {
  return join(sessionsDir, SESSION_PLAN_FILENAME);
}

/** `{number -> title}` from the plan, in the shape `healTitle` takes. */
export function specTitleMap(sessionsDir: string): Map<number, string> {
  return new Map(extractSessionTitlesFromPlan(sessionPlanPath(sessionsDir)));
}

const PER_SESSION_METADATA = [
  "startedAt",
  "completedAt",
  "orchestrator",
  "verificationVerdict",
] as const;

/**
 * The record plus the answers that follow from it.
 *
 * The derived keys are computed and never stored: a stored
 * `currentSession` is a second place for the answer to be wrong. It
 * mutates the session objects in place exactly as Python does -- callers
 * rely on the canonicalized status and the filled-in metadata reaching the
 * array they passed.
 */
export function derivedView(
  state: Record<string, unknown>,
): Record<string, unknown> {
  const sessions = (
    Array.isArray(state["sessions"]) ? state["sessions"] : []
  ).filter(isRecord);
  for (const entry of sessions) {
    entry["status"] = canonicalizeStatus(entry["status"]);
    for (const key of PER_SESSION_METADATA) {
      if (!(key in entry)) entry[key] = null;
    }
  }
  const current =
    sessions.find((s) => s["status"] === STATUS_IN_PROGRESS)?.["number"] ?? null;
  const completed = sessions
    .filter(
      (s) => s["status"] === STATUS_COMPLETE && Number.isInteger(s["number"]),
    )
    .map((s) => s["number"]);
  const lastCompleted =
    [...sessions].reverse().find((s) => s["status"] === STATUS_COMPLETE) ?? null;
  const inFlight =
    sessions.find((s) => s["status"] === STATUS_IN_PROGRESS) ?? null;
  const source = inFlight ?? lastCompleted;

  return {
    ...state,
    schemaVersion: state["schemaVersion"] ?? null,
    sessions,
    currentSession: current,
    totalSessions: sessions.length,
    completedSessions: completed,
    orchestrator: source?.["orchestrator"] ?? null,
    startedAt: source?.["startedAt"] ?? null,
    completedAt: lastCompleted?.["completedAt"] ?? null,
    verificationVerdict: lastCompleted?.["verificationVerdict"] ?? null,
    lifecycleState: current !== null ? "work_in_progress" : "closed",
  };
}

// --- Progress view and invariants -------------------------------------------

export interface SessionRecordView {
  readonly number: unknown;
  readonly title: string;
  readonly status: unknown;
}

export interface ProgressView {
  readonly sessions: readonly SessionRecordView[];
  readonly totalSessions: number;
  readonly completedSessions: readonly number[];
  readonly currentSession: number | null;
  readonly nextSession: number | null;
  readonly isBetweenSessions: boolean;
}

function parseSessions(raw: unknown): SessionRecordView[] {
  if (!Array.isArray(raw)) {
    throw new SessionStateInvariantError(1, "sessions must be a list");
  }
  return raw.map((entry) => {
    if (!isRecord(entry)) {
      throw new SessionStateInvariantError(
        2,
        `session entry must be an object, got ${pythonRepr(entry)}`,
      );
    }
    if (!("number" in entry) || !("status" in entry)) {
      throw new SessionStateInvariantError(
        2,
        `session entry needs number and status: ${pythonRepr(entry)}`,
      );
    }
    return {
      number: entry["number"],
      title: (entry["title"] as string) || `Session ${String(entry["number"])}`,
      status: canonicalizeStatus(entry["status"]) ?? entry["status"],
    };
  });
}

export function validateInvariants(
  sessions: readonly SessionRecordView[],
  options: { readonly lifecycleState?: unknown } = {},
): void {
  if (sessions.length === 0) {
    throw new SessionStateInvariantError(1, "sessions[] is empty");
  }
  const numbers: number[] = [];
  for (const session of sessions) {
    if (!isPositiveInt(session.number)) {
      throw new SessionStateInvariantError(
        2,
        `session number must be a positive int, got ${pythonRepr(session.number)}`,
      );
    }
    if (
      typeof session.status !== "string" ||
      !SESSION_STATUSES.includes(session.status)
    ) {
      throw new SessionStateInvariantError(
        2,
        `session ${session.number} has unknown status ${pythonRepr(session.status)}`,
      );
    }
    numbers.push(session.number);
  }
  const sorted = [...numbers].sort((left, right) => left - right);
  const contiguous = sorted.every((value, index) => value === index + 1);
  if (!contiguous) {
    throw new SessionStateInvariantError(
      2,
      `session numbers must be contiguous from 1, got [${numbers.join(", ")}]`,
    );
  }
  const inProgress = sessions.filter((s) => s.status === STATUS_IN_PROGRESS);
  if (inProgress.length > 1) {
    throw new SessionStateInvariantError(
      3,
      `more than one in-progress session: [${inProgress
        .map((s) => String(s.number))
        .join(", ")}]`,
    );
  }
  if (options.lifecycleState === "closed" && inProgress.length > 0) {
    throw new SessionStateInvariantError(
      8,
      `lifecycleState 'closed' with session ${String(inProgress[0].number)} in flight`,
    );
  }
  // Work is done in order: a closed session never sits behind an open one.
  // Cancelled counts as closed -- it is a session that will not run, not one
  // still waiting its turn.
  let seenOpen = false;
  for (const session of sessions) {
    if (typeof session.status !== "string" || !CLOSED_STATUSES.includes(session.status)) {
      seenOpen = true;
    } else if (seenOpen && session.status === STATUS_COMPLETE) {
      throw new SessionStateInvariantError(
        4,
        `complete session ${String(session.number)} follows an open one`,
      );
    }
  }
}

export function getProgress(state: Record<string, unknown>): ProgressView {
  const sessions = parseSessions(state["sessions"]);
  validateInvariants(sessions, { lifecycleState: state["lifecycleState"] });
  const completed = sessions
    .filter((s) => s.status === STATUS_COMPLETE)
    .map((s) => s.number as number);
  const current =
    (sessions.find((s) => s.status === STATUS_IN_PROGRESS)?.number as number) ?? null;
  const next =
    (sessions.find((s) => s.status === STATUS_NOT_STARTED)?.number as number) ?? null;
  return {
    sessions,
    totalSessions: sessions.length,
    completedSessions: completed,
    currentSession: current,
    nextSession: next,
    isBetweenSessions: current === null && completed.length >= 1 && next !== null,
  };
}

// --- Title heal over a whole ledger -------------------------------------------

/** Whether any record in this ledger has a title the plan could improve. */
export function needsTitleHeal(sessions: readonly unknown[]): boolean {
  for (const entry of sessions) {
    if (!isRecord(entry)) continue;
    const number = entry["number"];
    if (!isPositiveInt(number)) continue;
    if (isGenericTitle(entry["title"], number)) return true;
    if (!sessionHasHistory(entry)) return true;
  }
  return false;
}

/** Heal in place; the count is how many titles moved. */
export function healStaleTitles(
  sessions: readonly unknown[],
  specTitles: ReadonlyMap<number, string>,
): number {
  let healed = 0;
  for (const entry of sessions) {
    if (!isRecord(entry)) continue;
    const number = entry["number"];
    if (!isPositiveInt(number)) continue;
    const replacement = healTitle(entry["title"], number, specTitles, {
      hasHistory: sessionHasHistory(entry),
    });
    if (replacement !== null && replacement !== entry["title"]) {
      entry["title"] = replacement;
      healed += 1;
    }
  }
  return healed;
}

// --- v2/v3 -> v4 normalization ------------------------------------------------

export const SCHEMA_VERSION_V4 = 4;

const PER_SESSION_METADATA_KEYS = PER_SESSION_METADATA;

/**
 * Build `sessions[]` for a v2-shaped file (bare counters, no ledger).
 *
 * `currentSession` is deliberately excluded from the count derivation --
 * including it once inflated a plan-less set to 0/1.
 */
export function synthesizeV3FromV2(
  state: Record<string, unknown>,
  specMdPath: string,
): Record<string, unknown> {
  const completedRaw = state["completedSessions"];
  const completed = (Array.isArray(completedRaw) ? completedRaw : []).filter(
    isPositiveInt,
  );
  const currentRaw = state["currentSession"];
  const current = isPositiveInt(currentRaw) ? currentRaw : null;
  const totalRaw = state["totalSessions"];
  const total = isPositiveInt(totalRaw) ? totalRaw : 0;

  const specTitles = new Map(extractSessionTitlesFromPlan(specMdPath));
  const count = Math.max(0, total, ...specTitles.keys(), ...completed);

  const topStatus = canonicalizeStatus(state["status"]);
  const sessions: Record<string, unknown>[] = [];
  for (let number = 1; number <= count; number += 1) {
    let status: string;
    if (completed.includes(number)) {
      status = STATUS_COMPLETE;
    } else if (current === number && topStatus === STATUS_IN_PROGRESS) {
      status = STATUS_IN_PROGRESS;
    } else {
      status = STATUS_NOT_STARTED;
    }
    sessions.push({
      number,
      title: specTitles.get(number) || `Session ${number}`,
      status,
    });
  }

  const out: Record<string, unknown> = { ...state };
  out["sessions"] = sessions;
  out["schemaVersion"] = 3;
  if (topStatus !== state["status"]) out["status"] = topStatus;
  return out;
}

/**
 * The migration's reader: any pre-v5 shape in, the v4 read view out.
 *
 * Nothing on the live path calls this. It exists so a repository still
 * holding set-scoped state can be carried forward exactly once, which is
 * the only moment a v4 file is read.
 */
export function normalizeLegacyState(
  state: Record<string, unknown>,
  specMdPath: string,
  specTitles?: ReadonlyMap<number, string> | null,
): Record<string, unknown> {
  const sessionsPresent =
    state["sessions"] !== null && state["sessions"] !== undefined;
  let source = state;
  if (!sessionsPresent) source = synthesizeV3FromV2(state, specMdPath);

  const schemaVersionIn = source["schemaVersion"];
  const isV4Input =
    Number.isInteger(schemaVersionIn) && (schemaVersionIn as number) >= SCHEMA_VERSION_V4;

  const sessionsV4: Record<string, unknown>[] = [];
  for (const entry of Array.isArray(source["sessions"]) ? source["sessions"] : []) {
    if (!isRecord(entry)) {
      sessionsV4.push({ number: null, title: null, status: null });
      continue;
    }
    const record: Record<string, unknown> = { ...entry };
    record["status"] = canonicalizeStatus(record["status"]);
    for (const key of PER_SESSION_METADATA_KEYS) {
      if (!(key in record)) record[key] = null;
    }
    sessionsV4.push(record);
  }

  if (needsTitleHeal(sessionsV4)) {
    const titles =
      specTitles ?? new Map(extractSessionTitlesFromPlan(specMdPath));
    if (titles.size > 0) healStaleTitles(sessionsV4, titles);
  }

  const topStatus = canonicalizeStatus(source["status"]);

  if (!isV4Input) {
    // Promote v3's single-valued top-level lifecycle metadata onto the
    // sessions it belongs to.
    const inProgress =
      sessionsV4.find((s) => s["status"] === STATUS_IN_PROGRESS) ?? null;
    const completed = sessionsV4.filter((s) => s["status"] === STATUS_COMPLETE);
    const lastCompleted = completed.length > 0 ? completed[completed.length - 1] : null;
    if (inProgress !== null) {
      for (const key of ["orchestrator", "startedAt"]) {
        if (
          (inProgress[key] === null || inProgress[key] === undefined) &&
          source[key] !== null &&
          source[key] !== undefined
        ) {
          inProgress[key] = source[key];
        }
      }
    }
    if (lastCompleted !== null) {
      for (const key of ["completedAt", "verificationVerdict"]) {
        if (
          (lastCompleted[key] === null || lastCompleted[key] === undefined) &&
          source[key] !== null &&
          source[key] !== undefined
        ) {
          lastCompleted[key] = source[key];
        }
      }
      if (inProgress === null) {
        // A between-sessions v3 snapshot must not lose these.
        for (const key of ["orchestrator", "startedAt"]) {
          if (
            (lastCompleted[key] === null || lastCompleted[key] === undefined) &&
            source[key] !== null &&
            source[key] !== undefined
          ) {
            lastCompleted[key] = source[key];
          }
        }
      }
    }
  }

  const currentSession =
    sessionsV4.find((s) => s["status"] === STATUS_IN_PROGRESS)?.["number"] ?? null;
  const completedNumbers = sessionsV4
    .filter((s) => s["status"] === STATUS_COMPLETE && Number.isInteger(s["number"]))
    .map((s) => s["number"]);
  let total: number | null = sessionsV4.length;
  if (!sessionsPresent && total === 0) total = null;

  const fromInProgress = (key: string): unknown => {
    for (const session of sessionsV4) {
      if (session["status"] === STATUS_IN_PROGRESS) return session[key] ?? null;
    }
    return null;
  };

  let startedAt = fromInProgress("startedAt");
  if (startedAt === null || startedAt === undefined) {
    startedAt = null;
    for (const session of [...sessionsV4].reverse()) {
      if (session["status"] === STATUS_COMPLETE && session["startedAt"]) {
        startedAt = session["startedAt"];
        break;
      }
    }
  }
  let orchestrator = fromInProgress("orchestrator");
  const lastCompletedEntry =
    [...sessionsV4].reverse().find((s) => s["status"] === STATUS_COMPLETE) ?? null;
  const completedAt =
    lastCompletedEntry !== null && topStatus === STATUS_COMPLETE
      ? lastCompletedEntry["completedAt"] ?? null
      : null;
  const verdict =
    lastCompletedEntry !== null ? lastCompletedEntry["verificationVerdict"] ?? null : null;

  if (sessionsV4.length === 0 && topStatus === STATUS_IN_PROGRESS) {
    // Plan-less carve-out: top-level passthroughs stand in.
    orchestrator = orchestrator || source["orchestrator"] || null;
    startedAt = startedAt || source["startedAt"] || null;
  }

  let lifecycle = source["lifecycleState"] ?? null;
  if (lifecycle === null || lifecycle === undefined) {
    lifecycle =
      topStatus === STATUS_IN_PROGRESS
        ? "work_in_progress"
        : topStatus === STATUS_COMPLETE
          ? "closed"
          : null;
  }

  const out: Record<string, unknown> = {
    schemaVersion: SCHEMA_VERSION_V4,
    sessionSetName: source["sessionSetName"] ?? null,
    status: topStatus,
    sessions: sessionsV4,
    currentSession,
    totalSessions: total,
    completedSessions: completedNumbers,
    orchestrator,
    startedAt,
    completedAt,
    verificationVerdict: verdict,
    lifecycleState: lifecycle,
  };
  for (const passthrough of ["preCancelStatus", "forceClosed", "nextOrchestrator"]) {
    if (passthrough in source) out[passthrough] = source[passthrough];
  }
  return out;
}

/**
 * The migration's reader for a set-scoped `session-state.json`.
 *
 * Nothing else reads this file: after the migration it does not exist.
 */
export function readRawLegacyState(setDir: string): Record<string, unknown> | null {
  let raw: unknown;
  try {
    raw = JSON.parse(readText(join(setDir, "session-state.json")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    if (error instanceof SyntaxError) return null;
    throw error;
  }
  return isRecord(raw) ? raw : null;
}

// --- Where a projection's sessions come from ----------------------------------

/**
 * Source of the sessions in a projection. `ledger` is the machine-written
 * record; `plan` is a repository that has been set up and never run, whose
 * sessions are the ones its plan declares.
 */
export const SOURCE_LEDGER = "ledger";
export const SOURCE_PLAN = "plan";

/**
 * Whether the machine has written this repository's record.
 *
 * The distinction the projection turns on: a MISSING ledger is a repository
 * nothing has run in yet, and an unreadable one is a fault. Reading the plan
 * in the first case is rendering a declaration; doing it in the second would
 * replace a broken record with a cheerful guess.
 */
export function ledgerExists(sessionsDir: string): boolean {
  try {
    return statSync(join(sessionsDir, STATE_FILENAME)).isFile();
  } catch {
    return false;
  }
}

/**
 * The sessions a set-up-but-never-run repository declares, as ledger entries
 * would look before anything ran.
 *
 * Bootstrap scaffolds two of them -- author the project plan, then break it
 * into numbered sessions -- and until the first `session start` they exist
 * only in the plan. Rendering them is what makes project setup visible to a
 * repository that is not this one; nothing here writes, so the ledger still
 * begins at registration.
 */
export function sessionsFromPlan(sessionsDir: string): Record<string, unknown>[] {
  return extractSessionTitlesFromPlan(sessionPlanPath(sessionsDir)).map(
    ([number, title]) => ({ number, title, status: STATUS_NOT_STARTED }),
  );
}

/**
 * A session the plan declares and the ledger has not reached.
 *
 * Deliberately absent from `SESSION_STATUSES`, which is the vocabulary a
 * writer may put on disk. `not-started` already means "registered, and not
 * begun"; this means "declared, and not registered", and the difference is
 * the whole of what this state exists to say. A projected state that a writer
 * accepted would stop being a projection.
 */
export const STATUS_PLANNED = "planned";

/**
 * The sessions the plan declares beyond the ledger, in plan order.
 *
 * `session start` grows the ledger to the plan, so this is empty for most of
 * a session's life. The window it exists for is the one that cost `csv-model`
 * its bearings: a planning session whose whole deliverable is new headings
 * closes, and until the NEXT registration the ledger knows nothing about
 * them. The projection read the plan only when the ledger was absent, so for
 * that whole window every indicator said the project was finished.
 *
 * Reconciliation is defined rather than assumed, because a plan is
 * hand-edited and the interesting cases are all reachable:
 *
 * - **A number the ledger already holds is never re-emitted.** The ledger is
 *   the record; a heading is a declaration, and a declaration does not get to
 *   restate a registered session. Title drift is already healed elsewhere.
 * - **A duplicate number in the plan contributes once.** The parser sorts
 *   `(number, title)`, so the first is taken and the rest are dropped -- the
 *   same tie-break `session start` reads them with.
 * - **Gaps are not errors.** A plan that declares 37 and 39 and no 38 yields
 *   exactly those two rows. Nothing here invents the missing number, because
 *   a projection that filled gaps would be asserting sessions nobody wrote.
 * - **A plan shorter than the ledger yields nothing.** The ledger never
 *   shrinks, and a heading deleted after its session ran does not un-run it.
 * - **A malformed heading contributes nothing at all**, because the parser
 *   does not match it. That is a silence rather than a refusal: titles were
 *   always "a nicety, never a gate", and a repository whose plan will not
 *   parse still has a ledger worth rendering.
 */
export function plannedSessions(
  sessionsDir: string,
  ledgerNumbers: ReadonlySet<number>,
): Record<string, unknown>[] {
  const seen = new Set<number>();
  const rows: Record<string, unknown>[] = [];
  for (const [number, title] of extractSessionTitlesFromPlan(
    sessionPlanPath(sessionsDir),
  )) {
    if (!Number.isInteger(number)) continue;
    if (ledgerNumbers.has(number) || seen.has(number)) continue;
    seen.add(number);
    rows.push({ number, title, status: STATUS_PLANNED });
  }
  return rows;
}

// --- The task level -----------------------------------------------------------

export const STEP_STATE_PENDING = "pending";
export const STEP_STATE_IN_FLIGHT = "in flight";
export const STEP_STATE_DONE = "done";
export const STEP_STATE_BLOCKED = "blocked";

/** The activity-log row kind the loop writes from the accepted plan, once per session. */
export const KIND_TASK_DECLARATION = "task-declaration";

/**
 * The six rows of a session, in lifecycle order. The id is what the tree
 * labels, and there is no command by which anything adds to or moves one.
 */
export const TASK_REGISTER = "register";
export const TASK_DECLARE = "declare";
export const TASK_WORK = "work";
export const TASK_VERIFY = "verify";
export const TASK_RUN_OF_RECORD = "run-of-record";
export const TASK_CLOSE = "close";

/**
 * A record the rows depend on could not be read.
 *
 * A refusal is not a skip: a framework that cannot tell which phase is open
 * must say so, never render the last row it could read as if it were
 * current.
 */
export class TaskRowsRefused extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TaskRowsRefused";
  }
}

interface Phase {
  readonly id: string;
  readonly intent: string;
  /** When the record that ends this phase was written; null until it is. */
  readonly doneAt: string | null;
  /** The phase stopped rather than ended -- verification at its cap. */
  readonly blocked: boolean;
}

function epoch(value: unknown): number | null {
  if (typeof value !== "string" || !value) return null;
  const at = Date.parse(value);
  return Number.isNaN(at) ? null : at;
}

/**
 * Who the stop standing over a session is for, and whether `session waive`
 * takes its kind, or null when none stands.
 *
 * The same reading the blocked task row is folded from, named so a surface
 * can key on it: the Work Explorer withholds the engine's own command while
 * the stop is the engine's to clear, because a person clicking it is a
 * second caller on one live instruction; and offers Review exception only on a
 * kind the verb would not refuse outright. Both are the router's rules and
 * not the extension's, for the reason every stop's words are.
 *
 * An unreadable run record answers null rather than throwing: what a
 * surface does about damage is say so -- `tasksRefused` carries that -- and
 * a missing actor withholds nothing.
 */
export function standingStop(
  repoRoot: string,
  sessionNumber: number,
): { readonly actor: StopActor; readonly kind: string; readonly waivable: boolean } | null {
  let run: ReturnType<typeof readRun> = null;
  try {
    run = readRun(repoRoot, sessionNumber);
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
    return null;
  }
  if (run === null || !run.stop) return null;
  return {
    actor: renderStop(run.stop, { ...run, line: lineOf(repoRoot) }).actor,
    kind: run.stop.kind,
    waivable: WAIVABLE_STOP_KINDS.has(run.stop.kind),
  };
}

/**
 * A span of time as a surface shows it: `m:ss`, or `h:mm:ss` once it has
 * run past an hour. Never a bare number of seconds -- "waiting 9120" is a
 * fact nobody reads.
 */
export function clockSpan(milliseconds: number): string {
  const total = Math.max(0, Math.trunc(milliseconds / 1000));
  const seconds = String(total % 60).padStart(2, "0");
  const minutes = Math.trunc(total / 60) % 60;
  const hours = Math.trunc(total / 3600);
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

/**
 * How long a job or an author may give no sign before a surface says so. It
 * is a statement and never a failure: nothing is stopped or retried by it.
 */
export const QUIET_AFTER_SECONDS = 180;

/** The waiting record as `run.json` carries it. */
type WaitingRecord = NonNullable<ReturnType<typeof readRun>>["waiting"];

/** A wait as it is rendered: the record, and when the author was last seen since it began. */
export type ReadWaiting = NonNullable<WaitingRecord> & { readonly last_seen?: string | null };

/**
 * When the author was last seen to do anything since `since`, or null.
 *
 * A changed file in the working tree is the only sign of an author the
 * framework has: it does not see the chat, and reading or thinking leaves
 * nothing behind. So null is never "idle" -- it is "not seen". Each call
 * costs a `git status`.
 */
export function authorSeenSince(repoRoot: string, since: string): string | null {
  const touched = treeTouchedAt(repoRoot);
  return touched !== null && Date.parse(touched) > Date.parse(since) ? touched : null;
}

/** How long, in milliseconds, since an author's wait began or the author was last seen. */
export function authorQuietMs(waiting: ReadWaiting, now: number): number {
  return now - Date.parse(waiting.last_seen ?? waiting.since);
}

/** Whether the author has given no sign for long enough that the framework cannot say it is working. */
function cannotTell(waiting: ReadWaiting, now: number): boolean {
  return authorQuietMs(waiting, now) >= QUIET_AFTER_SECONDS * 1000;
}

/** A moment as a local clock reads it, with its date where that is not today. */
function clockTime(at: string, now: number): string {
  const when = new Date(at);
  const two = (part: number): string => String(part).padStart(2, "0");
  const clock = `${two(when.getHours())}:${two(when.getMinutes())}`;
  return when.toDateString() === new Date(now).toDateString()
    ? clock
    : `${when.getFullYear()}-${two(when.getMonth() + 1)}-${two(when.getDate())} ${clock}`;
}

/** Who owes the next move: a review is the reviewer's, and every other job the framework's own. */
function whoOwes(waiting: ReadWaiting): "Author" | "Reviewer" | "Framework" | "You" {
  if (waiting.owner === "person") return "You";
  if (waiting.owner === "author") return "Author";
  return waiting.for === "verification" ? "Reviewer" : "Framework";
}

/**
 * The short form of the same reading, for the row of the step in hand: who
 * owes the next move and since when. Clock times and not a running count,
 * because a row is drawn once and then stands.
 */
export function waitingBrief(waiting: ReadWaiting, now: number = Date.now()): string {
  const who = `${whoOwes(waiting)} since ${clockTime(waiting.since, now)}`;
  if (waiting.owner !== "author") return who;
  const seen = waiting.last_seen ? `, last seen ${clockTime(waiting.last_seen, now)}` : "";
  return `${who}${seen}${cannotTell(waiting, now) ? ", cannot tell if working" : ""}`;
}

/**
 * The one sentence every surface says a wait in.
 *
 * Rendered here, once, for the same reason a stop's words are: `dabbler
 * status`, the Work Explorer's session row and the Dabbler terminal read
 * the same record, and three renderings of one fact are three chances for
 * them to disagree about who a session is waiting on.
 */
export function renderWaiting(waiting: ReadWaiting, now: number = Date.now()): string {
  const since = Date.parse(waiting.since);
  const elapsed = Number.isFinite(since) ? clockSpan(now - since) : null;
  if (waiting.owner === "person") return `You: ${waiting.for}`;
  if (waiting.owner === "job") {
    const by = waiting.by === null ? Number.NaN : Date.parse(waiting.by);
    const budget = Number.isFinite(by) && Number.isFinite(since) ? clockSpan(by - since) : null;
    const ran = elapsed === null ? "" : ` — ${elapsed}${budget === null ? "" : ` of ${budget}`}`;
    return `${whoOwes(waiting)}: ${waiting.for}${ran}`;
  }
  // Whether the AI ever picked it up is the difference between an answer
  // being worked on and an instruction nothing has read, which is what the
  // second beta test could not say after six hours.
  const unheard = waiting.waiter === false ? ", nothing has read it" : "";
  if (elapsed === null) return `Author owes ${waiting.for}${unheard}`;
  const seen = waiting.last_seen ? `, last seen ${clockTime(waiting.last_seen, now)}` : "";
  const unsure = cannotTell(waiting, now)
    ? `${seen === "" ? ", not seen since" : ""}; the framework cannot tell whether it is working`
    : "";
  return `Author owes ${waiting.for} — ${elapsed}, handed over ${clockTime(waiting.since, now)}${unheard}${seen}${unsure}`;
}

/**
 * Who this session is waiting on, as a surface renders it, or null where
 * nothing is waiting or the run record could not be read.
 *
 * An unreadable record answers null for the same reason `standingStop`
 * does: what a surface does about damage is say so, and `tasksRefused`
 * carries that.
 */
export function waitingView(
  repoRoot: string,
  sessionNumber: number,
  now: number = Date.now(),
): Record<string, unknown> | null {
  let run: ReturnType<typeof readRun> = null;
  try {
    run = readRun(repoRoot, sessionNumber);
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
    return null;
  }
  const waiting = run?.waiting ?? null;
  if (waiting === null) return null;
  // Whether a waiter has read it is a READING and never a stored flag: it
  // is taken here, against this wait's own start. A flag written when the
  // wait began went stale the moment the AI picked the instruction up --
  // and under the pull nothing runs between the instruction and its answer
  // to refresh it, so a delivered instruction went on saying nobody had
  // read it.
  const read =
    waiting.owner === "author"
      ? { waiter: waiterSeenSince(repoRoot, sessionNumber, waiting.since) }
      : {};
  const reading: ReadWaiting = {
    ...waiting,
    ...read,
    last_seen: waiting.owner === "author" ? authorSeenSince(repoRoot, waiting.since) : null,
  };
  return {
    owner: waiting.owner,
    for: waiting.for,
    since: waiting.since,
    by: waiting.by,
    lastProgress: waiting.last_progress,
    ...read,
    says: renderWaiting(reading, now),
    brief: waitingBrief(reading, now),
  };
}

/**
 * The session's task rows, derived from the records the lifecycle writes.
 *
 * Every row is a phase whose end is a record some verb wrote: `session
 * start` puts `startedAt` on the ledger, the accepted plan appends the
 * declaration, `test-evidence run` files the run of record, `verify` appends rounds, and `session close`
 * flips the status. A row is done exactly when its record exists, the open
 * row is the first that is not, and nothing an engine types moves one. The
 * rows used to fold `plan-step` entries against statuses an engine logged
 * by hand, and an engine logs late, by hand, or not at all -- the Explorer
 * then rendered the narration as state. A `plan-step` or logged-step entry
 * still in an activity log is history the rows no longer read.
 *
 * A row's start is the previous row's end, which is what the tree's time
 * slot means. Evidence rows are the session's when they carry its number;
 * rows written before the number was stamped are attributed by the
 * session's own window.
 */
export function buildTaskRows(
  sessionsDir: string,
  sessionNumber: number,
): Record<string, unknown>[] {
  const state = readSessionState(sessionsDir);
  const sessions = state && Array.isArray(state["sessions"]) ? state["sessions"] : [];
  const session = sessions
    .filter(isRecord)
    .find((entry) => entry["number"] === sessionNumber);
  if (!session) return [];

  const log = readActivityLog(sessionsDir);
  if (log === null && existsSync(join(sessionsDir, ACTIVITY_LOG_FILENAME))) {
    throw new TaskRowsRefused(
      `${ACTIVITY_LOG_FILENAME} is present but could not be read; no ` +
        "declaration can be folded until it parses",
    );
  }
  const entries = (log && Array.isArray(log["entries"]) ? log["entries"] : []).filter(
    isRecord,
  );
  const declaration =
    entries.find(
      (entry) =>
        entry["kind"] === KIND_TASK_DECLARATION &&
        entry["sessionNumber"] === sessionNumber,
    ) ?? null;

  const startedAt = pyStr(session["startedAt"]) || null;
  const completedAt = pyStr(session["completedAt"]) || null;
  const status = session["status"];

  const repoRoot = repoRootFromSessionsDir(sessionsDir);
  const windowFrom = epoch(startedAt);
  const windowTo = epoch(completedAt);
  const evidence = readRecords(repoRoot).filter((record) => {
    if (record.sessionNumber !== null) return record.sessionNumber === sessionNumber;
    const at = epoch(record.recordedAt);
    return (
      windowFrom !== null &&
      at !== null &&
      at >= windowFrom &&
      (windowTo === null || at <= windowTo)
    );
  });
  const passedRun = (stage: string, notBefore: number | null): TestRunRecord | null =>
    evidence.find(
      (record) =>
        record.stage === stage &&
        record.outcome === OUTCOME_PASSED &&
        !isControlRun(record.suite) &&
        (notBefore === null || (epoch(record.recordedAt) ?? -1) >= notBefore),
    ) ?? null;

  let rounds: Record<string, unknown>[];
  try {
    rounds = readRounds(repoRoot, sessionNumber);
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
    throw new TaskRowsRefused(`rounds ledger: ${error.message}`);
  }
  const latestRoundAt =
    rounds.length > 0 ? pyStr(rounds[rounds.length - 1]["recorded_at"]) || null : null;
  const view =
    rounds.length > 0
      ? buildVerificationView(repoRoot, sessionNumber, verificationCap(repoRoot), completedAt === null)
      : null;
  const verified = view !== null && verdictIsAccepted(view["terminal"]);
  const stoppedShort = view !== null && view["terminal"] !== null && !verified;

  const preverify = passedRun(STAGE_PREVERIFY_TARGETED, null);
  const runOfRecord = verified
    ? passedRun(STAGE_FINAL_FULL, epoch(latestRoundAt)) ?? passedRun(STAGE_FINAL_TARGETED, epoch(latestRoundAt))
    : null;

  // A session whose change no suite covers ran none, and that ends the phase.
  const noneRan = verified && runOfRecord === null
    ? readDriverEvents(repoRoot, sessionNumber)
        .filter((row) => row.event === "run-of-record-none" && (epoch(row.at) ?? -1) >= (epoch(latestRoundAt) ?? 0))
        .at(-1)
    : undefined;

  // A driven session that stopped short of the close is an attention row:
  // the first phase not done is blocked, and its intent says which bound
  // the loop met. Read from the driver's own state rather than inferred,
  // and refused like the rounds ledger when that file does not parse. Who
  // the stop is FOR is the same reading, named: see `standingStop`.
  let driverRun: ReturnType<typeof readRun> = null;
  let driverStop: NonNullable<ReturnType<typeof readRun>>["stop"] = null;
  try {
    driverRun = readRun(repoRoot, sessionNumber);
    if (driverRun !== null && driverRun.stop !== null) driverStop = driverRun.stop;
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
    throw new TaskRowsRefused(`driver run: ${error.message}`);
  }
  // Work is done when every step of the approved plan is accepted -- the
  // fact the framework already owns; the driver's phase says it has moved
  // past the steps. A preverify evidence row is the OLD signal and still
  // ends the phase, so a record written before the targeted run was
  // removed reads exactly as it did.
  // Completion dominates: a session closed through the verbs alone carries
  // no driver record and, since the targeted run retired, no evidence row
  // either -- the sentinel band's pipeline walk found exactly that session
  // showing Work forever open. A closed session's work ended when it did.
  const stepsDone =
    completedAt !== null ||
    (driverRun !== null && driverRun.phase !== "plan" && !isWorkPhase(driverRun.phase));
  const stepsDoneAt = stepsDone
    ? (rounds.length > 0 ? pyStr(rounds[0]["recorded_at"]) || null : null) ??
      driverRun?.updated_at ??
      completedAt ??
      null
    : null;

  const phases: Phase[] = [
    {
      id: TASK_REGISTER,
      intent: "Registered on the ledger by `session start`.",
      doneAt: startedAt,
      blocked: false,
    },
    {
      id: TASK_DECLARE,
      intent: declaration
        ? `Declared: ${pyStr(declaration["task"])}`
        : "The task list and releasability, declared before the edits.",
      doneAt: declaration ? pyStr(declaration["dateTime"]) || null : null,
      blocked: false,
    },
    {
      id: TASK_WORK,
      intent: preverify
        ? `The edits, with the affected tests recorded passing (${preverify.suite}).`
        : stepsDone
          ? "The edits: every step of the approved plan accepted."
          : "The edits; done when every step of the approved plan is accepted.",
      doneAt: preverify ? preverify.recordedAt : stepsDoneAt,
      blocked: false,
    },
    {
      id: TASK_VERIFY,
      intent: view
        ? `${pyStr(view["headline"])} (${pythonStr(view["rounds"])} round(s) reviewed)`
        : "Cross-provider verification, one round at a time.",
      doneAt: verified ? latestRoundAt : null,
      blocked: stoppedShort,
    },
    {
      id: TASK_RUN_OF_RECORD,
      intent: runOfRecord
        ? `The complete suite against the verified tree (${runOfRecord.suite}).`
        : noneRan
          ? `No suite ran: ${String(noneRan.fields["reason"])}.`
          : "The declared build and lint, then the suites, run once against the verified tree.",
      doneAt: runOfRecord?.recordedAt ?? noneRan?.at ?? null,
      blocked: false,
    },
    {
      id: TASK_CLOSE,
      intent: "The gates, then the state flip, commit and push.",
      doneAt: status === STATUS_COMPLETE ? completedAt : null,
      blocked: false,
    },
  ];

  if (driverStop !== null && driverRun !== null && status === STATUS_IN_PROGRESS) {
    // The router's one rendering of a stop, so this row, the driver's
    // stderr and the terminal cannot word it differently -- and so the
    // command it names is the mode's, which a sentence written here once
    // got wrong for every pulled session.
    const words = renderStop(driverStop, { ...driverRun, line: lineOf(repoRoot) });
    const openIndex = phases.findIndex((phase) => phase.doneAt === null);
    if (openIndex >= 0) {
      phases[openIndex] = {
        ...(phases[openIndex] as Phase),
        blocked: true,
        intent: words.text,
      };
    }
  }

  // A job that finished and nobody collected is the other way a session
  // can look like it is working and not be. The open row carries the
  // router's one wording of it -- open rather than blocked, because nothing
  // refused anything: the next call collects the result and carries on.
  if (driverStop === null && driverRun !== null && driverRun.job && status === STATUS_IN_PROGRESS) {
    const finished = uncollectedJob(driverRun, pollJob(repoRoot, driverRun.job));
    const openIndex = phases.findIndex((phase) => phase.doneAt === null);
    if (finished !== null && openIndex >= 0) {
      phases[openIndex] = {
        ...(phases[openIndex] as Phase),
        intent: renderUncollected(finished, { ...driverRun, line: lineOf(repoRoot) }),
      };
    }
  }

  // The fold: done rows in order, then the first row not done is open (while
  // the session is in flight) or blocked (when verification stopped short or
  // the driver did), and everything after it is pending. A record for a
  // later phase written before an earlier one exists is not a state the
  // lifecycle can reach, and the fold does not invent one for it.
  const inFlight = status === STATUS_IN_PROGRESS;
  let previousEnd: string | null = startedAt;
  let halted = false;
  const lifecycle = phases.map((phase, position) => {
    let stateWord = STEP_STATE_PENDING;
    let iconKey = STATUS_NOT_STARTED;
    let isOpen = false;
    let rowStartedAt: string | null = null;
    if (!halted && phase.doneAt !== null) {
      stateWord = STEP_STATE_DONE;
      iconKey = STATUS_COMPLETE;
      rowStartedAt = previousEnd;
      previousEnd = phase.doneAt;
    } else if (!halted && phase.blocked) {
      stateWord = STEP_STATE_BLOCKED;
      iconKey = STATUS_CANCELLED;
      rowStartedAt = previousEnd;
      halted = true;
    } else if (!halted && inFlight) {
      stateWord = STEP_STATE_IN_FLIGHT;
      iconKey = STATUS_IN_PROGRESS;
      isOpen = true;
      rowStartedAt = previousEnd;
      halted = true;
    } else {
      halted = true;
    }
    return {
      position,
      stepId: phase.id,
      intent: phase.intent,
      state: stateWord,
      iconKey,
      isOpen,
      startedAt: rowStartedAt,
    };
  });

  // The Work phase, opened out: one row per step of the approved plan,
  // inserted directly after its parent so the flat list stays in reading
  // order and the renderer nests on the `work:` prefix alone.
  const workRows = workStepRows(repoRoot, sessionNumber, driverRun, {
    inFlight,
    stopped: driverStop !== null,
  });
  if (workRows.length === 0) return lifecycle;
  const at = lifecycle.findIndex((row) => row["stepId"] === TASK_WORK);
  if (at < 0) return lifecycle;
  const rows = [
    ...lifecycle.slice(0, at + 1),
    ...workRows,
    ...lifecycle.slice(at + 1),
  ];
  // One sequence over the whole list: `position` is the row's place in what
  // a reader sees, and it is what an unlabelled row falls back to naming
  // itself by.
  return rows.map((row, position) => ({ ...row, position }));
}

/**
 * One row per step of the approved work plan, or none at all.
 *
 * Done is `accepted_steps`, which the driver writes when it takes a report;
 * one of those reported blocked is in `blocked_steps` too and says so, while
 * the step after it is the one open.
 *
 * **No start time.** `accepted_steps` is an ordered list of ids and carries
 * no timestamps, and no record keeps a per-step history. A row here
 * says done, open or pending, and does not invent a clock the record does
 * not keep.
 *
 * Empty before there is a plan. A session between `start` and the accepted
 * work plan has no steps because none have been declared, and the parent
 * Work row standing alone is what that looks like -- rows are readings of
 * records, and inventing one for an undeclared step is what this level
 * exists not to do.
 */
function workStepRows(
  repoRoot: string,
  sessionNumber: number,
  run: ReturnType<typeof readRun>,
  session: { inFlight: boolean; stopped: boolean },
): Record<string, unknown>[] {
  let plan: ReturnType<typeof readWorkPlan>;
  try {
    plan = readWorkPlan(repoRoot, sessionNumber);
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
    throw new TaskRowsRefused(`work plan: ${error.message}`);
  }
  const steps = plan?.steps ?? [];
  if (steps.length === 0) return [];
  const accepted = new Set(run?.accepted_steps ?? []);
  const blocked = new Set(run?.blocked_steps ?? []);
  // The work phase is the only one in which a step can be the one being
  // worked on; past it, an unaccepted step is one the run never reached.
  const working = session.inFlight && (run?.phase === "plan" || isWorkPhase(run?.phase));
  let seenOpen = false;
  return steps.map((step: { id: string; ask: string }) => {
    const done = accepted.has(step.id);
    let stateWord = STEP_STATE_PENDING;
    let iconKey: string = STATUS_NOT_STARTED;
    let isOpen = false;
    if (blocked.has(step.id)) {
      stateWord = STEP_STATE_BLOCKED;
      iconKey = STATUS_CANCELLED;
    } else if (done) {
      stateWord = STEP_STATE_DONE;
      iconKey = STATUS_COMPLETE;
    } else if (!seenOpen && session.stopped) {
      stateWord = STEP_STATE_BLOCKED;
      iconKey = STATUS_CANCELLED;
      seenOpen = true;
    } else if (!seenOpen && working) {
      stateWord = STEP_STATE_IN_FLIGHT;
      iconKey = STATUS_IN_PROGRESS;
      isOpen = true;
      seenOpen = true;
    }
    return {
      position: 0,
      stepId: `${TASK_WORK}:${step.id}`,
      intent: step.ask,
      state: stateWord,
      iconKey,
      isOpen,
      startedAt: null,
    };
  });
}

// --- The verification view ----------------------------------------------------

/**
 * The rounds ledger could not be read.
 *
 * A refusal, not a skip: the view must say it cannot tell what stopped a
 * session rather than render the last round that did parse as if it were the
 * one that stopped it.
 */
export class VerificationRefused extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VerificationRefused";
  }
}

/**
 * How a finding stands, in the record's own terms. `outstanding` is a
 * blocking finding the latest round left unanswered; `fixed, unreviewed` is
 * one the cap terminal shows remediated and nobody reviewed; `noted` is a
 * finding that never blocked and was left standing.
 */
export const FINDING_OUTSTANDING = "outstanding";
export const FINDING_FIXED_UNREVIEWED = "fixed, unreviewed";
export const FINDING_NOTED = "noted";

/**
 * The round cap the repository's configuration declares, or null when no
 * configuration can be read.
 *
 * Unknown stays unknown: without the cap a blocking round is *outstanding*,
 * and is never called unresolved, because "the cap is reached" is a claim
 * about a number this call did not get.
 */
export function verificationCap(repoRoot: string): number | null {
  try {
    return verificationRoundCap(loadConfig(undefined, repoRoot));
  } catch {
    // A config fault is an unknown cap, not a crash.
    return null;
  }
}

/**
 * What the verifier looked at in one round, and how faithfully.
 *
 * A row that predates the agency record carries `mode: null` -- unknown is
 * not the same as none, and the view must not claim the round looked at
 * nothing when the record says nothing either way.
 */
function agencyView(roundRow: Record<string, unknown>): Record<string, unknown> {
  const agency = isRecord(roundRow["agency"]) ? roundRow["agency"] : {};
  const operations: Record<string, unknown>[] = [];
  const raw = agency["operations"];
  for (const operation of Array.isArray(raw) ? raw : []) {
    if (!isRecord(operation)) continue;
    operations.push({
      kind: operation["kind"] ?? null,
      target: pyStr(operation["target"]),
      fidelity: operation["fidelity"] ?? null,
      inScope: Boolean(operation["in_scope"] ?? true),
      refused: operation["refused"] === true,
    });
  }
  return {
    mode: agency["mode"] ?? null,
    reads: pyInt(agency["reads"]),
    searches: pyInt(agency["searches"]),
    listings: pyInt(agency["listings"]),
    transformedReads: pyInt(agency["transformed_reads"]),
    outOfScope: pyInt(agency["out_of_scope"]),
    refusedReads: pyInt(agency["refused_reads"]),
    overBudget: pyInt(agency["over_budget"]),
    reason: pyStr(agency["reason"]) || null,
    operations,
  };
}

/** `int(x or 0)` over a counter the record may not carry. */
function pyInt(value: unknown): number {
  if (!value) return 0;
  const number = Number(value);
  return Number.isFinite(number) ? Math.trunc(number) : 0;
}

function findingView(
  finding: Record<string, unknown>,
  roundNumber: unknown,
  disposition: string,
): Record<string, unknown> {
  const severity = pyStr(finding["severity"]);
  let blocking = finding["blocking"];
  if (typeof blocking !== "boolean") blocking = BLOCKING_SEVERITIES.has(severity);
  const evidencePaths = finding["evidencePaths"];
  return {
    round: roundNumber ?? null,
    description: pyStr(finding["description"]),
    severity,
    category: pyStr(finding["category"]),
    failureScenario: pyStr(finding["failureScenario"]),
    evidencePaths: (Array.isArray(evidencePaths) ? evidencePaths : []).map((path) =>
      pythonStr(path),
    ),
    blocking,
    disposition,
  };
}

/**
 * One session's rounds ledger, folded into what is read at planning time:
 * what stopped it and at which round, the findings with vendor and severity,
 * what the verifier looked at and how faithfully, and which of the three
 * terminal states it reached.
 *
 * Which state is the record's answer, never a person's. A `remediated_at_cap`
 * row is that state, carrying the findings it shows fixed and the paths the
 * fix touched. A blocking latest round at the cap is unresolved; a blocking
 * round below it is a loop still open, and is said to be exactly that. A
 * non-blocking latest round is verified. The headline for each is
 * `TERMINAL_HEADLINES`, the one vocabulary every loop reports in.
 *
 * Null for a session with no rounds; throws `VerificationRefused` when the
 * ledger cannot be read.
 */
export function buildVerificationView(
  repoRoot: string,
  sessionNumber: number,
  cap: number | null,
  inFlight = false,
): Record<string, unknown> | null {
  let rounds: Record<string, unknown>[];
  try {
    rounds = readRounds(repoRoot, sessionNumber);
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
    throw new VerificationRefused(`rounds ledger: ${error.message}`);
  }
  if (rounds.length === 0) return null;

  const latest = rounds[rounds.length - 1];
  // The verifier's own rounds. A terminal row (remediated at the cap, an
  // adjudication) is the record's disposition of the last one of these, so
  // the vendor, the transport and the agency log are read from the round
  // that actually stopped the session.
  const reviewed = rounds.filter((row) => !row["type"]);
  const stopped = reviewed.length > 0 ? reviewed[reviewed.length - 1] : latest;
  const verdict = latest["verdict"] ?? null;
  let fixPaths: string[] = [];
  // What the reviewer noted and nothing blocked on, counted for the surface
  // that shows it beside the verdict.
  let minor = 0;
  let nits = 0;
  let terminal: string | null;
  let findings: Record<string, unknown>[];

  if (latest["type"] === ROW_REMEDIATED_AT_CAP) {
    const remediated = isRecord(latest["remediated"]) ? latest["remediated"] : {};
    terminal = VERDICT_REMEDIATED_AT_CAP;
    const rows = remediated["findings"];
    findings = (Array.isArray(rows) ? rows : [])
      .filter(isRecord)
      .map((finding) =>
        findingView(finding, remediated["reviewed_round"], FINDING_FIXED_UNREVIEWED),
      );
    const paths = remediated["fix_paths"];
    fixPaths = (Array.isArray(paths) ? paths : []).map((path) => pythonStr(path));
  } else {
    const blockingRound = Boolean(latest["blocking"]);
    if (blockingRound) {
      // In flight, the cap is not an ending: what is still open goes on cards.
      terminal =
        !inFlight && cap !== null && (latest["round"] as number) >= cap ? VERDICT_ISSUES_FOUND : null;
    } else {
      // Nothing blocked, so the session passed whichever word the reviewer
      // wrote; `verdict` below keeps that word.
      terminal =
        typeof verdict === "string" && SESSION_VERDICTS.has(verdict)
          ? sessionVerdict(verdict, false, roundCards(rounds).length)
          : null;
    }
    findings = [];
    const rows = latest["findings"];
    for (const finding of (Array.isArray(rows) ? rows : []).filter(isRecord)) {
      const view = findingView(finding, latest["round"], FINDING_NOTED);
      if (blockingRound && view["blocking"]) view["disposition"] = FINDING_OUTSTANDING;
      if (!view["blocking"]) {
        if (finding["section"] === "nits") nits += 1;
        else minor += 1;
      }
      findings.push(view);
    }
  }

  // A person's review is said with the person: a reader can always tell who signed it.
  const reviewedBy = latest["type"] === ROW_PERSON_REVIEW ? pythonStr(latest["reviewed_by"]) : null;
  let headline: string;
  if (reviewedBy !== null) {
    headline = `${TERMINAL_HEADLINES[VERDICT_REVIEWED_BY_PERSON]}: ${reviewedBy}`;
  } else if (terminal !== null) {
    headline = TERMINAL_HEADLINES[terminal];
  } else if (latest["blocking"]) {
    headline =
      `blocking findings outstanding after round ${pythonStr(latest["round"])}` +
      (cap !== null ? ` of ${cap}` : "");
  } else {
    // A verdict the vocabulary no longer issues (a historical waiver).
    // Rendered as itself: laundering it into a live state is the one thing a
    // reader of a retired token must not do.
    headline = `${pythonStr(verdict).toLowerCase()} (a retired verdict)`;
  }

  return {
    terminal,
    headline,
    clean: verdictIsAccepted(terminal),
    ...(reviewedBy !== null ? { reviewedBy } : {}),
    verdict,
    rounds: reviewed.length,
    stoppedAtRound: stopped["round"] ?? null,
    cap,
    // Both spellings. Archived rows are not rewritten, so a repository whose
    // ledger predates the rename still has rounds keyed `verifier_*`, and a
    // reader that took only the new key would render them blank.
    verifierModel: stopped["reviewer_model"] ?? stopped["verifier_model"] ?? null,
    verifierProvider: stopped["reviewer_provider"] ?? stopped["verifier_provider"] ?? null,
    transport: stopped["transport"] ?? null,
    agency: agencyView(stopped),
    findings,
    fixPaths,
    minor,
    nits,
  };
}

// --- The projection -----------------------------------------------------------

/**
 * Everything the Work Explorer renders for this repository, in one pass.
 *
 * Computed fresh on every call -- a cache would need a freshness protocol,
 * and the v1 one (digests plus stale states) cost more than recomputing.
 */
/**
 * The stops a person authorised a session to go past, oldest first: what was
 * unmet in the framework's words, who authorised going on, and why. An
 * unreadable record projects none rather than failing the whole view; the
 * close and the gates read the same rows and refuse on it themselves.
 */
export function exceptionsView(repoRoot: string, sessionNumber: number): Record<string, unknown>[] {
  let rows: Record<string, unknown>[];
  try {
    rows = readExceptions(repoRoot, sessionNumber);
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
    return [];
  }
  return rows.map((row) => {
    const stop = row["stop"] as Record<string, unknown>;
    return {
      kind: stop["kind"],
      stepId: stop["step_id"] ?? null,
      unmet: stop["reason"],
      by: row["by"],
      reason: row["reason"],
      at: row["recorded_at"],
    };
  });
}

export function buildProjection(
  sessionsDir: string,
  options: { readonly stalledAfterSeconds?: number } = {},
): Record<string, unknown> {
  // The task level lives under the repository root, not the sessions root:
  // `.dabbler/runs/s<N>/`. The inverse of the one rule that places the
  // sessions root is `evidence.repoRootFromSessionsDir`.
  const repoRoot = repoRootFromSessionsDir(sessionsDir);
  // The run records are of the line this checkout is on, and are numbered as
  // every line is: another line's session 3 has none here, and reading them
  // by its number would show this line's session 3 under its name.
  const hasRuns = lineOfSessionsDir(sessionsDir) === lineOf(repoRoot);
  let raw = readRawSessionState(sessionsDir);

  // A repository that has been set up and never run has no ledger, and its
  // sessions are the ones its plan declares. Keyed on the file being ABSENT
  // rather than on the read returning null: an unreadable ledger comes back
  // null too, and answering that with the plan would report a fresh
  // repository where there is a broken record.
  let source = SOURCE_LEDGER;
  if (raw === null && !ledgerExists(sessionsDir)) {
    const planned = sessionsFromPlan(sessionsDir);
    if (planned.length > 0) {
      source = SOURCE_PLAN;
      raw = { schemaVersion: null, sessions: planned };
    }
  }

  let invariantViolation: string | null = null;
  let view: Record<string, unknown>;
  if (raw === null) {
    view = derivedView({ schemaVersion: null, sessions: [] });
    if (ledgerExists(sessionsDir)) {
      // The file is there and did not parse. Rendering that as an empty
      // repository says the same thing as a repository with no sessions, and
      // the operator would have no reason to look at the one file that needs
      // looking at.
      invariantViolation =
        `${STATE_FILENAME} is present but could not be read; no ` +
        "sessions can be listed until it parses";
    }
  } else {
    view = derivedView(raw);
    try {
      getProgress(view);
    } catch (error) {
      if (!(error instanceof SessionStateInvariantError)) throw error;
      invariantViolation = error.message;
    }
  }

  // Render the plan's title for a session that has none of its own. The
  // ledger is written at registration, so a plan re-cut between two
  // registrations leaves the moved sessions carrying whatever used to sit at
  // their numbers; the next `session start` writes the same correction this
  // render is making. `view` is a fresh parse of the file on every call, so
  // healing it here changes nothing on disk.
  const viewSessions = Array.isArray(view["sessions"]) ? view["sessions"] : [];
  if (needsTitleHeal(viewSessions)) {
    const titles = specTitleMap(sessionsDir);
    if (titles.size > 0) healStaleTitles(viewSessions, titles);
  }

  // Read once per projection: the cap is the repository's, not the session's,
  // and it is what turns a blocking round into "unresolved".
  const cap = verificationCap(repoRoot);
  // Read once per projection, beside the cap and for the same reason: the
  // threshold is the repository's, not a session's.
  // The caller's number wins, then the repository's declaration, then the
  // default. One value decides, and where it came from is stated rather
  // than left for a reader to work out from which file they opened.
  const threshold =
    typeof options.stalledAfterSeconds === "number" &&
    Number.isFinite(options.stalledAfterSeconds) &&
    options.stalledAfterSeconds > 0
      ? Math.trunc(options.stalledAfterSeconds)
      : stalledAfterSeconds(repoRoot);
  const movedAt = lastActivityAt(sessionsDir, hasRuns ? repoRoot : null, view["currentSession"]);
  const held = heldBy(viewSessions.filter(isRecord), null, lineOfSessionsDir(sessionsDir));
  const sessionsOut: Record<string, unknown>[] = [];
  for (const entry of viewSessions) {
    if (!isRecord(entry)) continue;
    const number = entry["number"];
    const sessionStatus = entry["status"];
    const inFlight = sessionStatus === STATUS_IN_PROGRESS;
    const sessionOut: Record<string, unknown> = {
      number: number ?? null,
      // The name, beside the number. The extension renders this rather than
      // padding for itself, so the padding rule has one owner across both
      // languages.
      displayNumber: sessionDisplayNumber(number, lineOfSessionsDir(sessionsDir)),
      title: entry["title"] || `Session ${pythonStr(number)}`,
      // A plan-sourced row is BY DEFINITION one the ledger has not reached:
      // there is no ledger. `sessionsFromPlan` stamps `not-started` because
      // that is the only status the invariants accept, and the invariants run
      // over the derived view above -- so the projected state is set here,
      // after validation, where a value the ledger may not hold is legal.
      status: source === SOURCE_PLAN ? STATUS_PLANNED : sessionStatus ?? null,
      iconKey:
        typeof sessionStatus === "string" && SESSION_STATUSES.includes(sessionStatus)
          ? sessionStatus
          : STATUS_NOT_STARTED,
      inFlight,
      startedAt: entry["startedAt"] ?? null,
      completedAt: entry["completedAt"] ?? null,
      verificationVerdict: entry["verificationVerdict"] ?? null,
      // Who reviewed it, where a person did: read from the state file, which
      // travels, and not from the rounds ledger, which never leaves this
      // machine -- a second checkout still names the person.
      ...(entry["verificationVerdict"] === VERDICT_REVIEWED_BY_PERSON &&
      isRecord(entry["verification"]) &&
      typeof entry["verification"]["reviewedBy"] === "string"
        ? { reviewedBy: entry["verification"]["reviewedBy"] }
        : {}),
      ...(isRecord(entry["outcome"]) ? { outcome: entry["outcome"] } : {}),
      // Its commit is on this machine only, and a person's decision holds it there.
      ...(held !== null && isRecord(entry["outcome"]) && entry["outcome"]["committed"] !== null && entry["outcome"]["pushed"] === false
        ? { held }
        : {}),
      // Present only on a session that closed having changed nothing.
      ...(entry["noChange"] === true ? { noChange: true } : {}),
      // Present only on a session whose declaration named modules -- a
      // multi-module solution's -- so a single-module row projects exactly
      // what it always has.
      ...(Array.isArray(entry["modules"]) && entry["modules"].length > 0
        ? { modules: [...(entry["modules"] as string[])] }
        : {}),
      tasks: [] as unknown[],
      tasksRefused: null as string | null,
      // The rounds ledger folded for reading at planning time, for every
      // session that has one -- a session that stopped at the cap is closed
      // or cancelled by the time anyone plans against it, so this is not an
      // in-flight-only fact like the tasks.
      verification: null as unknown,
      verificationRefused: null as string | null,
    };
    if (hasRuns && inFlight && Number.isInteger(number)) {
      try {
        sessionOut["tasks"] = buildTaskRows(sessionsDir, number as number);
      } catch (error) {
        if (!(error instanceof TaskRowsRefused)) throw error;
        sessionOut["tasksRefused"] = error.message;
      }
      // Present only while a stop stands, so a row that projects nothing
      // here is a session with nothing stopped -- which is what a surface
      // needs to know before it offers anybody a command.
      const stop = standingStop(repoRoot, number as number);
      if (stop !== null) {
        sessionOut["stopActor"] = stop.actor;
        sessionOut["stopKind"] = stop.kind;
        sessionOut["stopWaivable"] = stop.waivable;
      }
      // Who the session is waiting on, from the loop's one record. Absent
      // means nothing is waiting -- the loop is working -- which is a
      // different thing from a surface that cannot tell.
      const waiting = waitingView(repoRoot, number as number);
      if (waiting !== null) sessionOut["waiting"] = waiting;
    }
    if (hasRuns && Number.isInteger(number)) {
      try {
        sessionOut["verification"] = buildVerificationView(
          repoRoot,
          number as number,
          cap,
          entry["status"] === STATUS_IN_PROGRESS,
        );
      } catch (error) {
        if (!(error instanceof VerificationRefused)) throw error;
        sessionOut["verificationRefused"] = error.message;
      }
      // Present only on a session a person let past a stop.
      const exceptions = exceptionsView(repoRoot, number as number);
      if (exceptions.length > 0) sessionOut["exceptions"] = exceptions;
      // Present only on a session a person handed over.
      if (Array.isArray(entry["handovers"]) && entry["handovers"].length > 0) {
        let stepIds: string[] = [];
        let accepted: string[] = [];
        try {
          stepIds = readWorkPlan(repoRoot, number as number)?.steps.map((step) => step.id) ?? [];
          accepted = readRun(repoRoot, number as number)?.accepted_steps ?? [];
        } catch {
          // An unreadable record names the authors and no steps.
        }
        sessionOut["authors"] = sessionAuthors(entry, stepIds, accepted);
      }
    }
    sessionsOut.push(sessionOut);
  }

  // The plan, on every projection rather than only when the ledger is absent.
  // A row here has no run artifacts to fold by definition -- it has never been
  // registered -- so tasks and verification are empty rather than refused, and
  // `iconKey` is the glyph `not-started` already owns. What separates the two
  // states is the row's words.
  const ledgerNumbers = new Set<number>(
    sessionsOut
      .map((s) => s["number"])
      .filter((n): n is number => Number.isInteger(n)),
  );
  // Merged only over a ledger that actually read. The plan already IS the
  // sessions when there is no ledger, and a ledger that is present and
  // unparseable is a fault: answering it with the plan would replace a broken
  // record with a cheerful guess, which is the distinction `ledgerExists`
  // was introduced to keep.
  const planned =
    source === SOURCE_LEDGER && raw !== null
      ? plannedSessions(sessionsDir, ledgerNumbers)
      : [];
  for (const row of planned) {
    sessionsOut.push({
      number: row["number"],
      displayNumber: sessionDisplayNumber(row["number"], lineOfSessionsDir(sessionsDir)),
      title: row["title"] || `Session ${pythonStr(row["number"])}`,
      status: STATUS_PLANNED,
      iconKey: STATUS_NOT_STARTED,
      inFlight: false,
      startedAt: null,
      completedAt: null,
      verificationVerdict: null,
      tasks: [] as unknown[],
      tasksRefused: null,
      verification: null,
      verificationRefused: null,
    });
  }

  // "Is this project finished" is answered here or it is answered wrongly.
  // `derivedView` counts the ledger's rows, which is the true size of the
  // record and NOT the size of the work: a repository whose plan declares
  // more is not complete, however tidy its ledger looks.
  const ledgerTotal = view["totalSessions"];
  const totalSessions =
    typeof ledgerTotal === "number" ? ledgerTotal + planned.length : ledgerTotal ?? null;

  // What registers on the next `session start`, resolved by the rule the
  // lifecycle already states: the session in flight if there is one, and
  // otherwise the lowest-numbered session that has not run. This is NOT
  // `getProgress().nextSession`, which answers the same question over the
  // ledger alone and is used for the ledger's own invariants; the difference
  // is the planned rows, and it is the difference this session exists for.
  const openNumbers = sessionsOut
    .filter(
      (s) =>
        Number.isInteger(s["number"]) &&
        (s["status"] === STATUS_NOT_STARTED || s["status"] === STATUS_PLANNED),
    )
    .map((s) => s["number"] as number)
    .sort((a, b) => a - b);
  const inFlightNumber = sessionsOut.find(
    (s) => s["status"] === STATUS_IN_PROGRESS && Number.isInteger(s["number"]),
  )?.["number"] as number | undefined;
  const nextSession = inFlightNumber ?? openNumbers[0] ?? null;

  return {
    schemaVersion: 1,
    generatedAt: nowIso("microseconds"),
    repository: {
      // Where these sessions came from, so the view can say that nothing has
      // run here rather than implying that it has.
      sessionsSource: source,
      schemaVersionOnDisk: raw?.["schemaVersion"] ?? null,
      totalSessions,
      sessionsCompleted: (view["completedSessions"] as unknown[] | null)?.length ?? 0,
      currentSession: view["currentSession"] ?? null,
      lastActivityAt: movedAt,
      // Another line's session moves on its own person's machine, which this record cannot see.
      possiblyStalled: hasRuns && possiblyStalled(movedAt, view["currentSession"] ?? null, threshold),
      stalledAfterSeconds: view["currentSession"] ? threshold : null,
      // Counted off the rows rather than off `planned`, so the two ways a row
      // can be planned -- merged over a ledger, or sourced from the plan
      // because there is no ledger -- are counted once each and by one rule.
      plannedSessions: sessionsOut.filter((s) => s["status"] === STATUS_PLANNED)
        .length,
      nextSession,
      forceClosed: Boolean(view["forceClosed"]),
      orchestrator: view["orchestrator"] ?? null,
      invariantViolation,
    },
    sessions: sessionsOut,
  };
}

// `repr(x)` for the values that reach an invariant message. It lives beside
// `dumps` now that four modules ask for it, and is re-exported here because
// the invariants are where it was first needed.
export { pythonRepr };

// --- Liveness -----------------------------------------------------------------

/**
 * How long a session's record may sit still before the projection says so.
 *
 * A default rather than a guess: verification rounds routinely take ten
 * minutes, so anything shorter would call every ordinary round a stall, and
 * a liveness signal that cries wolf is one people learn to ignore -- which
 * is the failure mode that matters, because it is silent.
 */
export const DEFAULT_STALLED_AFTER_SECONDS = 1800;

/**
 * When this repository's record last moved.
 *
 * Derived from the timestamps the framework already writes -- every activity
 * log entry is stamped and every verification round carries `recorded_at` --
 * rather than stamped again beside them. A second statement of "when did
 * this last move" is a second thing to keep in sync, and the answer is
 * already on disk twice over.
 *
 * The agent writes neither this nor the judgment below, which is the
 * property worth protecting: an engine that reports its own liveness reports
 * it right up until the moment it cannot.
 *
 * **The driver's own directory is one of those places.** It used to read the
 * ledger, the activity log and the verification rounds and nothing else,
 * which meant that a driven session's whole working stretch was invisible to
 * it: measured mid-session 66, two hours in with eight steps accepted, this
 * answered with the session's registration and the judgment below called it
 * a stall. Every one of those eight moves was written to
 * `driver/instruction.json`, `driver/report.json` and `driver/run.json`, and
 * to nothing this function looked at -- so the signal read identically
 * through the productive stretch and through the forty minutes the engine
 * really was stopped, and could not discriminate at all.
 */
export function lastActivityAt(
  sessionsDir: string,
  repoRoot: string | null,
  sessionNumber: unknown,
): string | null {
  const stamps: string[] = [];
  // The ledger is a framework write too: registration and the close stamp
  // the session, and a session that has only just registered has moved.
  const state = readSessionState(sessionsDir);
  for (const session of state && Array.isArray(state["sessions"]) ? state["sessions"] : []) {
    if (!isRecord(session)) continue;
    for (const field of ["startedAt", "completedAt"]) {
      const at = session[field];
      if (typeof at === "string" && at) stamps.push(at);
    }
  }
  const log = readActivityLog(sessionsDir);
  const entries = log && Array.isArray(log["entries"]) ? log["entries"] : [];
  for (const entry of entries) {
    if (!isRecord(entry)) continue;
    const at = entry["dateTime"];
    if (typeof at === "string" && at) stamps.push(at);
  }
  if (repoRoot !== null && Number.isInteger(sessionNumber)) {
    const number = sessionNumber as number;
    try {
      for (const round of readRounds(repoRoot, number)) {
        const at = round["recorded_at"];
        if (typeof at === "string" && at) stamps.push(at);
      }
    } catch {
      // An unreadable ledger is `verification_clean`'s to refuse. Liveness
      // does not get to fail a projection over it.
    }
    try {
      // The driven session's own three, through the readers that own their
      // shapes rather than by statting the files: an mtime says when the
      // disk was written, and these say when the framework and the engine
      // each moved, which is the question.
      for (const at of [
        readRun(repoRoot, number)?.updated_at,
        readInstruction(repoRoot, number)?.issued_at,
        readReport(repoRoot, number)?.reported_at,
      ]) {
        // Empty is never pushed: "no stamp" and "the epoch" are different
        // answers, and only the first may leave this function null.
        if (typeof at === "string" && at) stamps.push(at);
      }
    } catch {
      // Same rule as the rounds above: a driver record that will not parse
      // is the driver's own refusal to raise, never a projection's.
    }
  }
  if (stamps.length === 0) return null;
  // String comparison, because every writer here emits ISO-8601 with an
  // offset and lexical order is chronological within one. Parsing to compare
  // would introduce a timezone question the records do not have.
  return stamps.reduce((latest, at) => (at > latest ? at : latest));
}

/**
 * Whether the in-flight session's record has stopped moving.
 *
 * False whenever nothing is in flight: a repository between sessions is not
 * stalled, it is finished with the last one. And false when nothing has been
 * written at all, because "no activity yet" and "activity that stopped" are
 * different states and only the second is worth a row.
 */
export function possiblyStalled(
  at: string | null,
  currentSession: unknown,
  thresholdSeconds: number,
  now: Date = new Date(),
): boolean {
  if (currentSession === null || currentSession === undefined) return false;
  if (at === null) return false;
  const moved = Date.parse(at);
  if (!Number.isFinite(moved)) return false;
  return (now.getTime() - moved) / 1000 > thresholdSeconds;
}

/**
 * The threshold this repository judges a stall against, in seconds.
 *
 * Configurable because a repository whose sessions are minutes long and one
 * whose rounds take ten of them cannot share a number, and a signal tuned
 * for neither is one nobody reads.
 */
export function stalledAfterSeconds(repoRoot: string): number {
  try {
    const config = loadConfig(undefined, repoRoot) as Record<string, unknown>;
    const declared = (config["verification"] as Record<string, unknown> | undefined)
      ?.["stalled_after_seconds"];
    if (typeof declared === "number" && Number.isFinite(declared) && declared > 0) {
      return Math.trunc(declared);
    }
  } catch {
    // An unreadable config gets the default, never a failed projection.
  }
  return DEFAULT_STALLED_AFTER_SECONDS;
}

