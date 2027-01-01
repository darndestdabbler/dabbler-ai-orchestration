// The sanctioned writers for the session record.
//
// Every byte written to `sessions.json`, `activity-log.json`,
// `change-log.md`, `decisions-log.md` and `project-work-plan.md` goes
// through this module. The writers validate against the schema, enforce the
// closed verdict and step vocabularies, and record a content hash so an
// out-of-band edit is detectable. Lifecycle FLOW logic -- the boundary
// triad, locking, gates, the CLI -- lives in `session.ts`; this module owns
// the write discipline and nothing else.
//
// The two prose files are projections, not records. `activity-log.json`
// holds the decision and declaration rows; the markdown is folded from it
// on every append and may be deleted and rebuilt at any time. That is what
// lets a model supply content while the framework keeps structure,
// filename, ordering and identity out of its reach.

import { ENGINE_DEFAULT, type AuthorDial, type DialUse } from "./engines.ts";
import { readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

import { classifyIdentityProvenance } from "./identity.ts";
import {
  ACTIVITY_LOG_FILENAME,
  SESSION_PLAN_FILENAME,
  STATE_FILENAME,
  recordStateWrite,
  repoRootFromSessionsDir,
  lineOfSessionsDir,
} from "./evidence.ts";
import { readRecords, releaseTestsHold } from "./testEvidence.ts";
import { materialWorktreeChanges, previewPaths } from "./gates.ts";
import { commitAsFramework, nowIso, platformNewlines, repoRelativePath, runGit } from "./journal.ts";
import { proposedPlanChange } from "./approvedPlan.ts";
import { type Card, type OutsideCommits, cardsForRow, cardsOf, heldBy, lookForOutsideCommits, outsideCommitsOf } from "./land.ts";
import { readRounds } from "./ledger.ts";
import {
  KIND_TASK_DECLARATION,
  SCHEMA_VERSION,
  STATUS_CANCELLED,
  STATUS_COMPLETE,
  STATUS_IN_PROGRESS,
  STATUS_NOT_STARTED,
  SessionStateInvariantError,
  canonicalizeStatus,
  derivedView,
  extractSessionTitlesFromPlan,
  getProgress,
  healTitle,
  isRecord,
  pythonRepr,
  readRawSessionState,
  sessionDisplayNumber,
  sessionHasHistory,
} from "./progress.ts";
import { dumps } from "./pythonJson.ts";
import { loadSchemaFile, schemaFailure } from "./schema/validate.ts";
import {
  VERDICT_REVIEWED_BY_PERSON,
  VERDICT_VERIFIED,
  sessionVerdict,
  validateSessionVerdict,
  verdictIsAccepted,
} from "./verdict.ts";
import { VERSION } from "./version.ts";
import { underRule } from "./rules.ts";

export { SCHEMA_VERSION } from "./progress.ts";

/**
 * The two files of the specification. The names are constants because the
 * model that supplies their content never chooses where it lands.
 */
export const DECISIONS_LOG_FILENAME = "decisions-log.md";
export const WORK_PLAN_FILENAME = "project-work-plan.md";

/**
 * Activity-log row kinds. The declaration's kind is named with its reader in
 * `progress.ts`, which folds it into the task rows and must not import this
 * module to do so.
 */
export const KIND_DECISION = "decision";
export { KIND_TASK_DECLARATION };
export const KIND_PROJECT_PLAN = "project-plan";
/** A step moved after the plan was accepted, with its reason. */
export const KIND_AMENDMENT = "amendment";
/** A person rolled back to the start of a session: it and every session after it discarded, back at not-started. */
export const KIND_ROLLBACK = "rollback";

/**
 * Who decided. Closed, because "who made it" is only answerable against a
 * fixed set of roles -- a free-text author lets a model attribute its own
 * decision to a human.
 */
export const DECIDER_OPERATOR = "operator";
export const DECIDER_ORCHESTRATOR = "orchestrator";
export const DECIDER_VERIFIER = "verifier";
export const DECIDER_FRAMEWORK = "framework";
export const DECIDERS: readonly string[] = [
  DECIDER_OPERATOR,
  DECIDER_ORCHESTRATOR,
  DECIDER_VERIFIER,
  DECIDER_FRAMEWORK,
];

type Entry = Record<string, unknown>;
type Log = Record<string, unknown>;

/**
 * A caller reached for something the framework owns.
 *
 * Identity, ordering, timestamps, filenames and layout are not content.
 * Refusing here rather than at the CLI means a direct API caller -- an
 * engine importing the module -- hits the same wall an operator does.
 */
export class SanctionedWriteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SanctionedWriteError";
  }
}

/**
 * The working tree already carries work, so the declaration cannot be made
 * before it. Its own class, because the stop it raises inside `next` is the
 * tree's and not the engine's: a pause that said the engine could not be
 * run, over a file the extension itself wrote, told the sample's developer
 * to look in the wrong place.
 */
export class WorkBegunError extends SanctionedWriteError {
  constructor(message: string) {
    super(message);
    this.name = "WorkBegunError";
  }
}

/**
 * Why a session with material changes in its tree cannot declare -- and
 * cannot start, which asks the same question earlier, at the moment the
 * condition is fully known and before any work. One sentence for both.
 */
export function workBegunRefusal(_number: number, paths: readonly string[]): string {
  return (
    "You can't start a session while there are new or changed files that haven't been committed: " +
    `${previewPaths(paths)}. Next: commit them, or undo the changes (copy anything you want to keep ` +
    "outside the repository first)."
  );
}

// --- Clocks ------------------------------------------------------------------

/** `datetime.now().astimezone().isoformat()` -- microsecond precision. */
function nowIsoFull(): string {
  return nowIso("microseconds");
}

/**
 * Second precision with timezone -- the marker-file timestamp shape legacy
 * readers parse.
 */
export function nowIsoSeconds(): string {
  return nowIso("seconds");
}

// --- sessions.json -----------------------------------------------------------

/**
 * Replace the state file in one step.
 *
 * The retry is not decoration: on Windows a virus scanner or an editor can
 * hold the target open for a few milliseconds after another process touched
 * it, and a rename that lost to that race would leave the record unwritten
 * while the caller believed it had landed.
 *
 * Text mode, deliberately: the Python twin opens with the platform default,
 * so `sessions.json` carries CRLF on Windows and the two routers must write
 * the same bytes.
 */
function atomicWriteStateJson(path: string, payload: unknown): void {
  // The directory is NOT created here. Python's `mkstemp(dir=...)` fails
  // when it does not exist, and a writer that quietly built a sessions root
  // would turn "you pointed me at the wrong place" into a second, empty
  // record beside the real one.
  const temp = join(dirname(path), `${basename(path)}.${process.pid}-${nextSequence()}`);
  const body = platformNewlines(dumps(payload, { indent: 2 }) + "\n");
  writeFileSync(temp, body, { encoding: "utf8" });
  try {
    for (let attempt = 0; ; attempt += 1) {
      try {
        renameSync(temp, path);
        return;
      } catch (error) {
        if (attempt === 2) throw error;
        sleepBriefly();
      }
    }
  } catch (error) {
    try {
      unlinkSync(temp);
    } catch {
      // Already gone, or never made; there is nothing left to clean up.
    }
    throw error;
  }
}

let sequence = 0;

function nextSequence(): number {
  sequence += 1;
  return sequence;
}

/** 50 ms, the way `time.sleep(0.05)` blocks -- this path is synchronous. */
function sleepBriefly(): void {
  const buffer = new Int32Array(new SharedArrayBuffer(4));
  Atomics.wait(buffer, 0, 0, 50);
}

/**
 * The author's effort and context size as the record carries them: what was
 * asked for, and what the framework's launch passes, or the words for a value
 * it does not know.
 */
export function dialFields(dials: Readonly<Record<AuthorDial, DialUse>>): Record<string, string> {
  const { effort, contextSize } = dials;
  return {
    ...(effort.asked === null ? {} : { effort: effort.asked }),
    effortUsed: effort.used ?? ENGINE_DEFAULT,
    ...(contextSize.asked === null ? {} : { contextSize: contextSize.asked }),
    contextSizeUsed: contextSize.used ?? ENGINE_DEFAULT,
  };
}

/**
 * Omit-null: missing keys are valid, null placeholders are not.
 * `identityProvenance` is derived from the engine, never a free choice.
 */
export function buildOrchestratorBlock(
  engine: string,
  provider?: string | null,
  model?: string | null,
  effort?: string | null,
): Record<string, unknown> {
  const block: Record<string, unknown> = { engine };
  for (const [key, value] of [
    ["provider", provider],
    ["model", model],
    ["effort", effort],
  ] as const) {
    if (typeof value === "string" && value.trim()) block[key] = value.trim();
  }
  const provenance = classifyIdentityProvenance(engine);
  if (provenance) block["identityProvenance"] = provenance;
  return block;
}

/**
 * The one write path for `sessions.json`: schema, then invariants, then the
 * atomic replace and its ledger row.
 *
 * Exported because `cancel`, `restore` and `migrate` each edit a record in
 * place and must land it the same way a registration does -- a second write
 * path is a second chance for an unsanctioned write to look sanctioned.
 */
export function validateAndWriteState(
  sessionsDir: string,
  state: Record<string, unknown>,
): void {
  const failure = schemaFailure(
    state,
    loadSchemaFile("sessions.schema.json"),
    "session-state",
  );
  if (failure) {
    // The Python twin words this one itself rather than reusing the shared
    // sentence, because it is the refusal an operator meets most often.
    const at = failure.slice(failure.indexOf(" at ") + 4);
    throw new SessionStateInvariantError(
      2,
      `refusing to write invalid session-state at ${at}`,
    );
  }
  if ("sessions" in state) getProgress(state); // invariants, fail loud before I/O
  atomicWriteStateJson(join(sessionsDir, STATE_FILENAME), state);
  recordStateWrite(sessionsDir);
}

function buildSessionsArray(
  total: number,
  completed: ReadonlySet<number>,
  inProgressNumber: number | null,
  priorSessions: readonly unknown[] | null,
  specTitles: ReadonlyMap<number, string>,
): Array<Record<string, unknown>> {
  const priorByNumber = new Map<unknown, Record<string, unknown>>();
  for (const session of priorSessions ?? []) {
    if (isRecord(session)) priorByNumber.set(session["number"], session);
  }

  const sessions: Array<Record<string, unknown>> = [];
  for (let n = 1; n <= total; n += 1) {
    const prior = priorByNumber.get(n) ?? {};
    const title =
      healTitle(prior["title"], n, specTitles, {
        hasHistory: sessionHasHistory(prior),
      }) ?? `Session ${n}`;
    const priorStatus = canonicalizeStatus(prior["status"]);

    let status: string;
    if (n === inProgressNumber) {
      status = STATUS_IN_PROGRESS;
    } else if (completed.has(n)) {
      status = STATUS_COMPLETE;
    } else if (priorStatus === STATUS_CANCELLED) {
      // A cancellation is a decision about that session, not a gap in the
      // numbering. Rebuilding it as not-started would silently return
      // abandoned work to the queue and drop the reason it was abandoned.
      status = STATUS_CANCELLED;
    } else {
      status = STATUS_NOT_STARTED;
    }

    const record: Record<string, unknown> = { number: n, title, status };
    // `verification` -- the summary block: verifier identity, rounds, cost
    // -- must ride along with the verdict. Dropping it here erased every
    // earlier session's summary at each registration.
    for (const key of [
      "startedAt",
      "completedAt",
      "orchestrator",
      "verificationVerdict",
      "verification",
      // Carried like the rest: a rebuild must not restamp an earlier
      // session with the version running today, which would make every
      // row claim the framework that last touched the file.
      "frameworkVersion",
      // The reviewers a session was started with are that session's own:
      // a rebuild for a LATER registration must leave an earlier row's.
      "reviewerTransport",
      "reviewerModel",
      "auxiliaryModel",
      // The declaration's modules, written once by the declaring writer.
      "modules",
      // The commit a session started on is that session's anchor: a later
      // registration must not erase where an earlier session began.
      "startCommit",
      // Who started it, which a later session's start says nothing about.
      "startedBy",
      // What its plan section's `Refs:` line said when it started.
      "refs",
      // The plan text a person approved while the session ran is what it was held to.
      "approvedPlan",
      // Who took a session over from whom is that session's record.
      "handovers",
      // What a person owes on an earlier session, and whether its work is
      // pushed: dropped here, held work would go up with the next push.
      "cards",
      "outcome",
    ]) {
      if (prior[key] !== null && prior[key] !== undefined) record[key] = prior[key];
    }
    if (status === STATUS_CANCELLED) {
      for (const key of ["preCancelStatus", "cancelledReason", "cancelledAt"]) {
        if (prior[key] !== null && prior[key] !== undefined) record[key] = prior[key];
      }
    }
    for (const key of ["startedAt", "completedAt", "orchestrator", "verificationVerdict"]) {
      if (!(key in record)) record[key] = null;
    }
    if (prior["type"] === "verification" || prior["type"] === "remediation") {
      record["type"] = prior["type"];
    }
    sessions.push(record);
  }
  return sessions;
}

function numbersWithStatus(
  state: Record<string, unknown> | null,
  wanted: string,
  canonicalize: boolean,
): Set<number> {
  const found = new Set<number>();
  if (!state) return found;
  const sessions = Array.isArray(state["sessions"]) ? state["sessions"] : [];
  for (const session of sessions) {
    if (!isRecord(session)) continue;
    const status = canonicalize ? canonicalizeStatus(session["status"]) : session["status"];
    if (status === wanted && Number.isInteger(session["number"])) {
      found.add(session["number"] as number);
    }
  }
  return found;
}

export function cancelledNumbers(state: Record<string, unknown> | null): Set<number> {
  return numbersWithStatus(state, STATUS_CANCELLED, true);
}

export function completedNumbers(state: Record<string, unknown> | null): Set<number> {
  return numbersWithStatus(state, STATUS_COMPLETE, false);
}

export interface RegisterOptions {
  readonly engine: string;
  readonly provider?: string | null;
  readonly model?: string | null;
  readonly effort?: string | null;
  /** The effort and context size this author was started with; null where a continuation has none to state. */
  readonly dials?: Readonly<Record<AuthorDial, DialUse>> | null;
  readonly totalSessions?: number | null;
  /**
   * The reviewers THIS session was started with, where its start named them.
   * The session's own: they are recorded on its row and written nowhere else,
   * so the repository's choice and the machine's default are as they were.
   */
  readonly reviewerModel?: string | null;
  readonly auxiliaryModel?: string | null;
  /** The vehicle those reviewers are reached through, for this session alone. */
  readonly reviewerTransport?: string | null;
  /** The commit the session starts on: the anchor a rollback returns to. Null outside git. */
  readonly startCommit?: string | null;
  /** The git name of the person starting or carrying on the session. Null where git has none. */
  readonly startedBy?: string | null;
  /** The text of the plan section's `Refs:` line, where it has one. */
  readonly refs?: string | null;
  /** The commits made outside a session, where this start looked for them. */
  readonly outsideCommits?: OutsideCommits | null;
}

/**
 * The one writer for a session start.
 *
 * Re-opening a closed session is refused HERE, not only at the CLI -- a
 * direct API caller must hit the same wall.
 */
export function registerSessionStart(
  sessionsDir: string,
  sessionNumber: number,
  options: RegisterOptions,
): Record<string, unknown> {
  const raw = readRawSessionState(sessionsDir);
  const specTitles = new Map(
    extractSessionTitlesFromPlan(join(sessionsDir, SESSION_PLAN_FILENAME)),
  );
  const state = stateAfterStart(raw, specTitles, sessionNumber, options, nowIsoFull());
  validateAndWriteState(sessionsDir, state);
  return state;
}

/**
 * The registration removed the framework's Stop hook from
 * `.claude/settings.json`: written onto the row's orchestrator block, so
 * the declaration gate can exempt exactly that edit and no other change
 * to the file. Absent when nothing was removed.
 */
export function recordHookRemoved(sessionsDir: string, sessionNumber: number): void {
  const raw = readRawSessionState(sessionsDir);
  if (!isRecord(raw) || !Array.isArray(raw["sessions"])) return;
  for (const record of raw["sessions"]) {
    if (isRecord(record) && record["number"] === sessionNumber && isRecord(record["orchestrator"])) {
      record["orchestrator"] = { ...record["orchestrator"], hookRemoved: true };
    }
  }
  validateAndWriteState(sessionsDir, raw);
}

/** Who a person handed a session over to, from which step, and why. */
export interface HandoverOptions {
  readonly engine: string;
  readonly provider: string;
  readonly model: string | null;
  readonly effort: string | null;
  readonly dials?: Readonly<Record<AuthorDial, DialUse>>;
  /** The first step the new author owes: a work-plan step, or the run's phase. */
  readonly fromStep: string;
  readonly reason: string;
}

/**
 * Append a handover to a session's row. The first author's orchestrator
 * block and every earlier handover stay as written: the record adds who
 * carried the session on, and rewrites nothing it already said.
 */
export function recordHandover(sessionsDir: string, sessionNumber: number, options: HandoverOptions): void {
  const raw = readRawSessionState(sessionsDir);
  const record =
    isRecord(raw) && Array.isArray(raw["sessions"])
      ? (raw["sessions"] as unknown[]).find(
          (row): row is Record<string, unknown> => isRecord(row) && row["number"] === sessionNumber,
        )
      : undefined;
  if (raw === null || record === undefined) {
    throw new SessionStateInvariantError(1, `no session ${sessionNumber} under ${sessionsDir} to hand over`);
  }
  const handover: Record<string, unknown> = { engine: options.engine, provider: options.provider };
  if (options.model) handover["model"] = options.model;
  if (options.effort) handover["effort"] = options.effort;
  if (options.dials) Object.assign(handover, dialFields(options.dials));
  handover["fromStep"] = requireText(options.fromStep, "fromStep");
  handover["reason"] = requireText(options.reason, "reason");
  handover["at"] = nowIsoFull();
  record["handovers"] = [...(Array.isArray(record["handovers"]) ? record["handovers"] : []), handover];
  validateAndWriteState(sessionsDir, raw);
}

/**
 * The pure half of a session start: the state file as it will read once
 * `sessionNumber` is registered, from the state as read, the plan's titles,
 * and the clock. Refuses to re-open a closed session.
 */
export function stateAfterStart(
  raw: Record<string, unknown> | null,
  specTitles: ReadonlyMap<number, string>,
  sessionNumber: number,
  options: RegisterOptions,
  now: string,
): Record<string, unknown> {
  const normalized = raw ? derivedView(raw) : null;
  const completed = completedNumbers(normalized);
  if (completed.has(sessionNumber)) {
    throw new SessionStateInvariantError(
      4,
      `register_session_start refused: session ${sessionNumber} is already in ` +
        `completedSessions ${sortedRepr(completed)}. Re-opening a closed ` +
        "session would erase its close-out record; start the next session instead.",
    );
  }

  // The ledger never shrinks -- dropping a session would drop its record --
  // but it does grow to the plan. A plan re-cut from seventeen sessions to
  // twenty is a declaration that three more exist; leaving the ledger at
  // seventeen would make them unstartable and say so nowhere.
  let total = options.totalSessions ?? 0;
  if (!total) {
    const priorLength = Array.isArray(normalized?.["sessions"])
      ? (normalized["sessions"] as unknown[]).length
      : 0;
    total = Math.max(
      priorLength,
      specTitles.size > 0 ? Math.max(...specTitles.keys()) : 0,
      sessionNumber,
      completed.size > 0 ? Math.max(...completed) : 0,
    );
  }

  const priorSessions = Array.isArray(normalized?.["sessions"])
    ? (normalized["sessions"] as unknown[])
    : null;
  const sessions = buildSessionsArray(
    total,
    completed,
    sessionNumber,
    priorSessions,
    specTitles,
  );
  for (const record of sessions) {
    if (record["number"] !== sessionNumber) continue;
    record["startedAt"] = record["startedAt"] || now;
    // This start's, never a restarted row's: a session started again starts
    // on the commit it is started on now.
    record["startCommit"] = options.startCommit ?? null;
    if (options.startedBy) record["startedBy"] = options.startedBy;
    else delete record["startedBy"];
    if (options.refs) record["refs"] = options.refs;
    else delete record["refs"];
    record["completedAt"] = null;
    // A session handed over keeps its first author: continuing it under the
    // author it was handed to is not a reason to rewrite who began it. A
    // fresh start begins with no handover.
    const handedOver =
      normalized?.["currentSession"] === sessionNumber &&
      Array.isArray(record["handovers"]) &&
      (record["handovers"] as unknown[]).length > 0;
    if (!handedOver) {
      delete record["handovers"];
      record["orchestrator"] = {
        ...buildOrchestratorBlock(options.engine, options.provider, options.model, options.effort),
        ...(options.dials ? dialFields(options.dials) : {}),
      };
    }
    record["verificationVerdict"] = null;
    // What this start named and nothing a restarted row carried from the last
    // one: a session started again without them is reviewed by the
    // repository's own reviewers, as every ordinary start is. A session a
    // person handed over is not started again: its reviewers do not change
    // mid-session, whoever carries it on, so what a continuation leaves
    // unnamed stays as its start named it.
    for (const [key, named] of [
      ["reviewerTransport", options.reviewerTransport],
      ["reviewerModel", options.reviewerModel],
      ["auxiliaryModel", options.auxiliaryModel],
    ] as const) {
      if (typeof named === "string" && named.trim() !== "") record[key] = named.trim();
      else if (!handedOver) delete record[key];
    }
    // Stamped at the start, where the session's identity is settled, and
    // never afterwards: it says which framework REGISTERED this session,
    // which is a fact about the row and not about the reader.
    record["frameworkVersion"] = VERSION;
    // The session being (re)started owes fresh verification; a leftover
    // summary beside a null verdict would be a lie.
    delete record["verification"];
    delete record["cards"];
    delete record["outcome"];
    // A plan change was approved for the run it was made in; a session still
    // in flight is that run.
    if (normalized?.["currentSession"] !== sessionNumber) delete record["approvedPlan"];
  }

  const state: Record<string, unknown> = { schemaVersion: SCHEMA_VERSION, sessions };
  if (raw && "forceClosed" in raw) state["forceClosed"] = raw["forceClosed"];
  const outside = options.outsideCommits ?? outsideCommitsOf(raw);
  if (outside !== null) state["outsideCommits"] = outside;
  return state;
}

/** `sorted(set)` as Python prints it, for a refusal an operator reads. */
function sortedRepr(numbers: ReadonlySet<number>): string {
  return `[${[...numbers].sort((left, right) => left - right).join(", ")}]`;
}

/**
 * Stamp the final verdict (closed vocabulary, exact allowlist) and an
 * additive verification summary onto the session record. The cards its rounds
 * left open go with it, so the record that travels says what a person owes.
 */
export function recordSessionVerification(
  sessionsDir: string,
  sessionNumber: number,
  verdict: string,
  summary?: Record<string, unknown> | null,
): void {
  const cards = cardsForRow(sessionNumber, readRounds(repoRootFromSessionsDir(sessionsDir), sessionNumber));
  const stamped = validateSessionVerdict(
    sessionVerdict(String(verdict).trim().toUpperCase(), false, cards.length),
  );
  const raw = readRawSessionState(sessionsDir);
  if (!raw || !Array.isArray(raw["sessions"])) {
    throw new SessionStateInvariantError(
      1,
      `no writable v4 session-state under ${sessionsDir}`,
    );
  }
  let hit = false;
  for (const record of raw["sessions"]) {
    if (!isRecord(record) || record["number"] !== sessionNumber) continue;
    record["verificationVerdict"] = stamped;
    if (summary) record["verification"] = summary;
    if (cards.length > 0) record["cards"] = cards;
    else delete record["cards"];
    hit = true;
  }
  if (!hit) {
    throw new SessionStateInvariantError(
      2,
      `session ${sessionNumber} not present in ${sessionsDir}`,
    );
  }
  validateAndWriteState(sessionsDir, raw);
}

/**
 * Put a change to the plan of the session in flight that nobody approved on
 * its row, as a card that holds the push, and take off one approved or undone
 * since. True where the row holds one now.
 */
export function cardUnapprovedPlan(sessionsDir: string): boolean {
  const raw = readRawSessionState(sessionsDir);
  const rows = Array.isArray(raw?.["sessions"]) ? (raw["sessions"] as Array<Record<string, unknown>>) : [];
  const change = proposedPlanChange(repoRootFromSessionsDir(sessionsDir), rows);
  const row = rows.find((entry) => entry["status"] === STATUS_IN_PROGRESS);
  if (raw === null || row === undefined) return false;
  const before = cardsOf(row);
  const cards: Card[] = before.filter((card) => card.change === undefined);
  if (change !== null) {
    cards.push({
      id: change.id,
      question: `Should the plan of session ${change.session} read as it was edited while the session ran?`,
      plan: "",
      concern: "Nobody approved the edit before the session's final run. The work was held to the plan as last approved, and to nothing the edit says.",
      reason: "The edit is in the session plan and in no review.",
      where: [],
      change: { approved: change.approved, proposed: change.proposed },
    });
  }
  if (JSON.stringify(cards) !== JSON.stringify(before)) {
    if (cards.length > 0) row["cards"] = cards;
    else delete row["cards"];
    validateAndWriteState(sessionsDir, raw);
  }
  return change !== null;
}

/**
 * Close the in-flight session: complete it and stamp the verdict.
 *
 * `forced` promotes every open session -- a forensic marker, not a
 * shortcut.
 */
export function flipStateToClosed(
  sessionsDir: string,
  options: {
    readonly verdict?: string | null;
    readonly forced?: boolean;
    /** The session changed nothing: its record says so, as `noChange`. */
    readonly noChange?: boolean;
    /** What became of the work: the commit it is in, and whether the remote has it. */
    readonly work?: { readonly committed: string | null; readonly pushed: boolean };
  } = {},
): Record<string, unknown> {
  const forced = options.forced ?? false;
  const verdict =
    options.verdict === null || options.verdict === undefined
      ? null
      : validateSessionVerdict(String(options.verdict).trim().toUpperCase());

  const raw = readRawSessionState(sessionsDir);
  const normalized = raw ? derivedView(raw) : null;
  if (!normalized) {
    throw new SessionStateInvariantError(
      1,
      `no readable session record under ${sessionsDir}`,
    );
  }
  const current = normalized["currentSession"];
  if (current === null || current === undefined) {
    throw new SessionStateInvariantError(
      3,
      `no session is in flight under ${sessionsDir}`,
    );
  }

  const now = nowIsoFull();
  const newSessions: Array<Record<string, unknown>> = [];
  for (const original of (normalized["sessions"] as unknown[]) ?? []) {
    const record: Record<string, unknown> = { ...(original as Record<string, unknown>) };
    if (record["number"] === current) {
      record["status"] = STATUS_COMPLETE;
      record["completedAt"] = now;
      if (verdict !== null) record["verificationVerdict"] = verdict;
      if (options.noChange === true) record["noChange"] = true;
      if (options.work !== undefined) {
        record["outcome"] = {
          finished: true,
          passed: verdict === VERDICT_VERIFIED,
          approved: verdict === VERDICT_REVIEWED_BY_PERSON,
          ...options.work,
        };
      }
    } else if (options.work?.pushed === true && isRecord(record["outcome"])) {
      // The branch went up whole, and every earlier commit with it.
      const { sentTo: _sentTo, ...outcome } = record["outcome"];
      record["outcome"] = { ...outcome, pushed: true };
    } else if (
      forced &&
      record["status"] !== STATUS_COMPLETE &&
      record["status"] !== STATUS_CANCELLED
    ) {
      record["status"] = STATUS_COMPLETE;
      if (record["completedAt"] === null || record["completedAt"] === undefined) {
        record["completedAt"] = now;
      }
    }
    for (const key of ["startedAt", "completedAt", "orchestrator", "verificationVerdict"]) {
      if (!(key in record)) record[key] = null;
    }
    newSessions.push(record);
  }

  const state: Record<string, unknown> = {
    schemaVersion: SCHEMA_VERSION,
    sessions: newSessions,
  };
  if (forced) state["forceClosed"] = true;
  else if (raw && "forceClosed" in raw) state["forceClosed"] = raw["forceClosed"];
  const outside = outsideCommitsOf(raw);
  if (outside !== null) {
    // Everything a reviewed session landed was in that review. What was committed
    // before it started was not, so a mark its start could not move stays.
    const started = newSessions.find((row) => row["number"] === current)?.["startCommit"];
    const reviewedTo = verdict === null || started !== outside.lookedAt ? null : options.work?.committed;
    state["outsideCommits"] = { ...outside, lookedAt: reviewedTo ?? outside.lookedAt };
  }
  validateAndWriteState(sessionsDir, state);
  return state;
}

/**
 * The canonical v5 write shape: the ledger as recorded, derived keys
 * dropped, passthroughs preserved.
 */
export function onDiskState(raw: Record<string, unknown>): Record<string, unknown> {
  const sessions = (Array.isArray(raw["sessions"]) ? raw["sessions"] : [])
    .filter(isRecord)
    .map((session) => ({ ...session }));
  const state: Record<string, unknown> = { schemaVersion: SCHEMA_VERSION, sessions };
  for (const key of ["forceClosed", "nextOrchestrator", "outsideCommits"]) {
    if (key in raw) state[key] = raw[key];
  }
  return state;
}

/**
 * Account in `sessions.json` for the commit HEAD is, which the framework just
 * made outside a session and no row will name: what came before it is looked at
 * as a start would, and the mark moves to it. The record is committed too, so
 * that it reaches every other checkout with the commit it clears. Called before
 * the push.
 *
 * Nothing is done where no start has looked yet, which asks about nothing
 * earlier, or while a session runs, whose own close moves the mark. Where git
 * cannot read what came before, the mark stays, and the commit is listed rather
 * than one before it missed.
 */
export function accountForOwnCommit(repoRoot: string, sessionsDir: string): void {
  const state = readRawSessionState(sessionsDir);
  const before = outsideCommitsOf(state);
  const sessions = Array.isArray(state?.["sessions"]) ? state["sessions"].filter(isRecord) : [];
  if (state === null || before === null || sessions.some((row) => row["status"] === STATUS_IN_PROGRESS)) return;
  const [own, parent] = ["HEAD", "HEAD^"].map((name) => runGit(repoRoot, ["rev-parse", "--verify", "-q", name]).stdout.trim());
  if (!own || !parent) return;
  const looked = lookForOutsideCommits(repoRoot, sessionsDir, before, parent);
  if (looked.unread !== null) return;
  validateAndWriteState(sessionsDir, { ...onDiskState(state), outsideCommits: { ...looked.record, lookedAt: own } });
  const path = repoRelativePath(repoRoot, join(sessionsDir, STATE_FILENAME));
  runGit(repoRoot, ["add", "--", path]);
  commitAsFramework(repoRoot, `Record ${own.slice(0, 7)} as the framework's own commit`, [path]);
}

// --- activity-log.json -------------------------------------------------------

const PLAN_KEY_MAX_WORDS = 6;
const PLAN_KEY_MAX_CHARS = 48;

/**
 * A step's identity for the plan review, when the plan authors none: its first
 * clause, slugged. The task rows do not use it -- they are the lifecycle's
 * phases, not the plan's prose.
 */
export function planStepKey(text: string, ordinal: number): string {
  let head = text.split(/[.:;]/, 1)[0];
  head = head.replace(/[*`_]/g, "").toLowerCase();
  const words = head.split(/[^a-z0-9]+/).filter((word) => word !== "");
  let key = words.join("-").slice(0, PLAN_KEY_MAX_CHARS).replace(/^-+|-+$/g, "");
  key = key.split("-").slice(0, PLAN_KEY_MAX_WORDS).join("-");
  return key || `step-${ordinal}`;
}

function readOrCreateActivityLog(sessionsDir: string, totalSessions?: number | null): Log {
  try {
    const log: unknown = JSON.parse(
      readFileSync(join(sessionsDir, ACTIVITY_LOG_FILENAME), "utf8"),
    );
    if (isRecord(log)) return log;
  } catch {
    // No log, or an unreadable one: a fresh log is the right answer for
    // both, because this file is a projection source and not a claim.
  }
  return {
    createdDate: nowIsoFull(),
    totalSessions: totalSessions ?? 0,
    entries: [],
  };
}

function writeActivityLog(sessionsDir: string, log: Log): void {
  atomicWriteStateJson(join(sessionsDir, ACTIVITY_LOG_FILENAME), log);
}

function entriesOf(log: Log): Entry[] {
  return (Array.isArray(log["entries"]) ? log["entries"] : []).filter(isRecord);
}

function entriesOfKind(log: Log, kind: string): Entry[] {
  return entriesOf(log).filter((entry) => entry["kind"] === kind);
}

function pushEntry(log: Log, entry: Entry): void {
  if (!Array.isArray(log["entries"])) log["entries"] = [];
  (log["entries"] as unknown[]).push(entry);
}

// --- change-log.md -----------------------------------------------------------

/** One block on the end of the change log, which is the main line's: another line's sessions say it in their rows and pages. */
export function appendChangeLogBlock(sessionsDir: string, text: string): void {
  if (lineOfSessionsDir(sessionsDir) !== null) return;
  const path = join(sessionsDir, "change-log.md");
  let existing = "";
  try {
    existing = readFileSync(path, "utf8");
  } catch {
    // A change log that does not exist yet is the first block's job to make.
  }
  const body = existing
    ? `${trimTrailingNewlines(existing)}\n\n${trimTrailingNewlines(text)}\n`
    : `${trimTrailingNewlines(text)}\n`;
  writeTextLf(path, body);
}

function trimTrailingNewlines(text: string): string {
  return text.replace(/\n+$/, "");
}

// --- the two files: decisions-log.md and project-work-plan.md ----------------

function requireText(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new SanctionedWriteError(`${field} must be non-empty text`);
  }
  return value.trim();
}

function requireSessionNumber(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    throw new SanctionedWriteError(
      `sessionNumber must be a positive integer, got ${pythonRepr(value)}`,
    );
  }
  return value;
}

/**
 * `number -> {title, status}` from the state file, or empty when there is
 * none yet. The state owns titles; the log never restates them.
 */
function sessionRecords(
  sessionsDir: string,
): Map<number, { title: string; status: unknown }> {
  const raw = readRawSessionState(sessionsDir);
  const records = new Map<number, { title: string; status: unknown }>();
  if (!isRecord(raw)) return records;
  for (const entry of Array.isArray(raw["sessions"]) ? raw["sessions"] : []) {
    if (!isRecord(entry) || !Number.isInteger(entry["number"])) continue;
    const number = entry["number"] as number;
    records.set(number, {
      title: (entry["title"] as string) || `Session ${number}`,
      status: canonicalizeStatus(entry["status"]),
    });
  }
  return records;
}

export interface DecisionOptions {
  readonly sessionNumber: number;
  readonly decider: string;
  readonly headline: string;
  readonly body: string;
  readonly model?: string | null;
  readonly provider?: string | null;
  readonly decidedOn?: string | null;
  readonly backfillReason?: string | null;
}

/**
 * Append one decision and re-render the log.
 *
 * The caller supplies what was decided and why. The writer supplies the
 * identifier, the position in the sequence and the time -- so a decision
 * cannot be renumbered, backdated, or slipped in between two others.
 *
 * A historical entry is possible and is never silent: `decidedOn` and
 * `backfillReason` are required together, and the rendered entry says it
 * was transcribed. Without that pair a backdated decision would be
 * indistinguishable from one recorded as it happened, which is the only
 * claim this file makes.
 */
export function appendDecision(sessionsDir: string, options: DecisionOptions): Entry {
  const number = requireSessionNumber(options.sessionNumber);
  if (!DECIDERS.includes(options.decider)) {
    throw new SanctionedWriteError(
      `decider must be one of ('${DECIDERS.join("', '")}'), got '${options.decider}'`,
    );
  }
  const headline = requireText(options.headline, "headline");
  const body = requireText(options.body, "body");

  const hasDecidedOn = options.decidedOn !== null && options.decidedOn !== undefined;
  const hasReason =
    options.backfillReason !== null && options.backfillReason !== undefined;
  if (hasDecidedOn !== hasReason) {
    throw new SanctionedWriteError(
      "decided_on and backfill_reason are supplied together or not at all: a " +
        "decision dated by its author without saying it is a transcription " +
        "reads exactly like one recorded as it happened.",
    );
  }

  const recordedAt = nowIsoFull();
  let decided: string;
  let reason: string | null;
  if (!hasDecidedOn) {
    decided = recordedAt.slice(0, 10);
    reason = null;
  } else {
    decided = requireText(options.decidedOn, "decided_on");
    if (!isIsoDate(decided)) {
      throw new SanctionedWriteError(
        `decided_on must be an ISO date (YYYY-MM-DD), got ` +
          `'${String(options.decidedOn)}'`,
      );
    }
    reason = requireText(options.backfillReason, "backfill_reason");
  }

  const log = readOrCreateActivityLog(sessionsDir);
  const ordinal = entriesOfKind(log, KIND_DECISION).length + 1;
  const entry: Entry = {
    kind: KIND_DECISION,
    decisionId: `D${ordinal}`,
    ordinal,
    sessionNumber: number,
    decidedOn: decided,
    recordedAt,
    decider: options.decider,
    headline,
    body,
  };
  for (const [key, value] of [
    ["model", options.model],
    ["provider", options.provider],
  ] as const) {
    if (typeof value === "string" && value.trim()) entry[key] = value.trim();
  }
  if (reason !== null) entry["backfillReason"] = reason;
  pushEntry(log, entry);
  writeActivityLog(sessionsDir, log);
  renderDecisionsLog(sessionsDir);
  return entry;
}

/** `date.fromisoformat` for the `YYYY-MM-DD` shape a decision may carry. */
function isIsoDate(text: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map((part) => Number.parseInt(part, 10));
  if (month < 1 || month > 12 || day < 1) return false;
  return day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Declare what a session will do, and whether it may publish.
 *
 * Spec §3.a puts this before development, and the framework enforces the
 * order rather than asking for it: the declaration is refused once the
 * working tree carries the session's work, refused a second time, and
 * refused after the session closes. A declaration made after the code
 * exists is a model deciding in hindsight what may be published.
 */
export function declareSessionTask(
  sessionsDir: string,
  options: {
    readonly sessionNumber: number;
    readonly task: string;
    readonly releasable: boolean;
    /** Why a held session publishes nothing; written beside `releasable` when given. */
    readonly holdReason?: string | null;
  },
): Entry {
  const number = requireSessionNumber(options.sessionNumber);
  const task = requireText(options.task, "task");
  if (typeof options.releasable !== "boolean") {
    throw new SanctionedWriteError(
      "releasable must be True or False -- an undeclared session is not " +
        "releasable, and no third value means anything here",
    );
  }
  const log = readOrCreateActivityLog(sessionsDir);
  const declared = entriesOfKind(log, KIND_TASK_DECLARATION).some(
    (entry) => entry["sessionNumber"] === number,
  );
  if (declared) {
    throw new SanctionedWriteError(
      underRule(8, `session ${number} has already declared its task list; a declaration is ` +
        "made once, before the work"),
    );
  }
  const record = sessionRecords(sessionsDir).get(number);
  if (record && record.status === STATUS_COMPLETE) {
    throw new SanctionedWriteError(
      underRule(8, `session ${number} is complete; its task list can no longer be declared, ` +
        "because the declaration is what the work is measured against"),
    );
  }

  // Asked as "has the work begun?": the hook file a claude-code registration
  // just edited (removing the Stop hook) is not work, and is the one path
  // this ignores.
  const { paths, error } = materialWorktreeChanges(sessionsDir, { beforeWork: true });
  if (error) {
    throw new SanctionedWriteError(
      `cannot tell whether session ${number}'s work has begun: ${error}`,
    );
  }
  if (paths.length > 0) throw new WorkBegunError(workBegunRefusal(number, paths));

  const entry: Entry = {
    kind: KIND_TASK_DECLARATION,
    sessionNumber: number,
    dateTime: nowIsoFull(),
    task,
    releasable: options.releasable,
    ...(options.holdReason ? { holdReason: options.holdReason } : {}),
  };
  pushEntry(log, entry);
  writeActivityLog(sessionsDir, log);
  renderProjectWorkPlan(sessionsDir);
  return entry;
}

/**
 * Record the plan prose the session list hangs off. Appended, not
 * overwritten -- the newest is rendered and the earlier ones stay in the
 * log, so a plan that changed can be seen to have changed.
 */
export function recordProjectPlan(sessionsDir: string, body: string): Entry {
  const entry: Entry = {
    kind: KIND_PROJECT_PLAN,
    dateTime: nowIsoFull(),
    body: requireText(body, "body"),
  };
  const log = readOrCreateActivityLog(sessionsDir);
  pushEntry(log, entry);
  writeActivityLog(sessionsDir, log);
  renderProjectWorkPlan(sessionsDir);
  return entry;
}

export interface AmendmentOptions {
  readonly sessionNumber: number;
  /** What moved, in one clause: the remaining steps. */
  readonly what: string;
  readonly reason: string;
  /** Who was working, as the record from `start` says. */
  readonly by: string;
}

/**
 * Fold an amendment into the activity log, beside the events it already
 * records.
 *
 * `amendments.jsonl` is the driver's own journal under `.dabbler/runs/`,
 * which `bootstrap` ignores; a changed step left no trace in the pushed
 * history. The activity log is committed with the session, so this
 * entry is what `project-work-plan.md` and the landed commit carry.
 */
export function recordAmendment(sessionsDir: string, options: AmendmentOptions): Entry {
  const entry: Entry = {
    kind: KIND_AMENDMENT,
    sessionNumber: requireSessionNumber(options.sessionNumber),
    dateTime: nowIsoFull(),
    what: requireText(options.what, "what"),
    reason: requireText(options.reason, "reason"),
    by: requireText(options.by, "by"),
  };
  const log = readOrCreateActivityLog(sessionsDir);
  pushEntry(log, entry);
  writeActivityLog(sessionsDir, log);
  renderProjectWorkPlan(sessionsDir);
  return entry;
}

/** A session's amendments, oldest first, as the close and the work plan read them. */
export function amendmentEntries(sessionsDir: string, sessionNumber: number): Entry[] {
  return entriesOfKind(readOrCreateActivityLog(sessionsDir), KIND_AMENDMENT).filter(
    (entry) => entry["sessionNumber"] === sessionNumber,
  );
}

/**
 * A person's rollback to the start of a session, on the record the landed
 * history carries. The rollback returns the activity log to the commit the
 * session started on, so the entry is appended after that and is the one
 * trace the undone sessions leave; the work plan folds it under the session
 * rolled back to. `through` is the last session undone.
 */
export function recordRollback(
  sessionsDir: string,
  options: { readonly sessionNumber: number; readonly through: number; readonly reason: string; readonly by: string },
): Entry {
  const entry: Entry = {
    kind: KIND_ROLLBACK,
    sessionNumber: requireSessionNumber(options.sessionNumber),
    through: requireSessionNumber(options.through),
    dateTime: nowIsoFull(),
    reason: String(options.reason ?? "").trim(),
    by: requireText(options.by, "by"),
  };
  const log = readOrCreateActivityLog(sessionsDir);
  pushEntry(log, entry);
  writeActivityLog(sessionsDir, log);
  renderProjectWorkPlan(sessionsDir);
  return entry;
}

/** The rollbacks that returned to the start of a session, oldest first. */
export function rollbackEntries(sessionsDir: string, sessionNumber: number): Entry[] {
  return entriesOfKind(readOrCreateActivityLog(sessionsDir), KIND_ROLLBACK).filter(
    (entry) => entry["sessionNumber"] === sessionNumber,
  );
}

/**
 * A session's decisions, oldest first, as a verification round reads them.
 *
 * The verifier read no part of `decisions-log.md`, so a decision recorded
 * between two rounds changed nothing about what the next round was told --
 * the session wrote down why it was doing something and the reviewer never
 * saw it. This shows what is already on the record and adds none.
 */
export function decisionEntries(sessionsDir: string, sessionNumber: number): Entry[] {
  return entriesOfKind(readOrCreateActivityLog(sessionsDir), KIND_DECISION).filter(
    (entry) => entry["sessionNumber"] === sessionNumber,
  );
}

/** The `what` a person's hold on a session's release is recorded under. */
export const AMENDMENT_RELEASE_HELD = "the release, held";

/**
 * A person's hold on this session's release, as one amendment -- so the close
 * reads it out with the others and every round is shown it. One way only:
 * nothing records the release of a hold, because releasing afterwards is
 * deciding in hindsight what may reach a feed.
 */
export function recordReleaseHold(
  sessionsDir: string,
  options: { readonly sessionNumber: number; readonly reason: string; readonly by: string },
): Entry {
  return recordAmendment(sessionsDir, { ...options, what: AMENDMENT_RELEASE_HELD });
}

/** Why a person held this session's release, in their words, or null. */
export function releaseHold(sessionsDir: string, sessionNumber: number): string | null {
  const held = amendmentEntries(sessionsDir, sessionNumber).find(
    (entry) => entry["what"] === AMENDMENT_RELEASE_HELD,
  );
  return held === undefined ? null : `held by ${String(held["by"])}: ${String(held["reason"])}`;
}

/** One amendment as a line a person reads: what moved, why, and who was working. */
export function amendmentLine(entry: Entry): string {
  return `${String(entry["what"])}: ${String(entry["reason"])} (${String(entry["by"])})`;
}

/**
 * The session's declaration, or null.
 *
 * Null is the answer for a session that never declared, and callers must
 * read it as "not releasable" rather than as "unknown".
 */
export function readTaskDeclaration(
  sessionsDir: string,
  sessionNumber: number,
): Entry | null {
  const log = readOrCreateActivityLog(sessionsDir);
  for (const entry of entriesOfKind(log, KIND_TASK_DECLARATION)) {
    if (entry["sessionNumber"] === sessionNumber) return entry;
  }
  return null;
}

/**
 * The session in flight that has not declared its task, or null.
 *
 * The window in which the framework's own writes are the operator's to
 * commit. A declaration is refused while the tree carries changes -- work
 * declared after the fact is a model deciding in hindsight what may be
 * published -- and the same refusal a second time is a deadlock, so a verb
 * that writes a tracked file in this window has to say so. After the
 * declaration the land commits everything, and this answers null.
 */
export function undeclaredSessionInFlight(sessionsDir: string): number | null {
  let state: Record<string, unknown> | null;
  try {
    state = readRawSessionState(sessionsDir);
  } catch {
    return null;
  }
  const rows = Array.isArray(state?.["sessions"])
    ? (state?.["sessions"] as Array<Record<string, unknown>>)
    : [];
  const open = rows.find((row) => canonicalizeStatus(row["status"]) === STATUS_IN_PROGRESS);
  if (open === undefined) return null;
  const number = Number(open["number"]);
  if (!Number.isInteger(number)) return null;
  return readTaskDeclaration(sessionsDir, number) === null ? number : null;
}

/**
 * What to say when the framework has just written a tracked file into that
 * window: why the declaration is about to refuse, and the commit that
 * clears it. The framework does not make that commit itself -- session 94
 * settled that -- so the sentence is the whole of the help it can give.
 */
export function commitBeforeDeclaring(session: number, what: string, line: string | null = null): string {
  return (
    `session ${sessionDisplayNumber(session, line)} is in flight and has not declared its task yet, ` +
    "and a declaration is refused while the tree carries changes. Commit " +
    `${what} first:\n  git add -A && git commit -m "Bootstrap: the framework's own files"`
  );
}

/**
 * What the session was declared to be, and what an operator has since said
 * about it -- both, because the close reports the second rather than
 * absorbing it.
 *
 * The declaration is made at step (a), before the work, and is never
 * decided afterwards; that is what makes a releasable session's close
 * demand a packaging run. A session ships unless held, and what holds it
 * is the reason its own plan declared, a person's `hold-release`, a verdict
 * that is not VERIFIED, or a red whole run. Each is reported in its own
 * words, so the close reads as held rather than as shipped or as never
 * going to. A person's hold is read first: it is the one somebody chose.
 */
export function releasabilityOf(
  sessionsDir: string,
  sessionNumber: number,
): {
  readonly declared: boolean;
  /** Why a session publishes nothing, in the words of what holds it; null where nothing does. */
  readonly hold: string | null;
} {
  const declaration = readTaskDeclaration(sessionsDir, sessionNumber);
  const declared = Boolean(declaration && declaration["releasable"] === true);
  if (!declared) {
    const reason = declaration?.["holdReason"];
    const hold =
      typeof reason === "string" && reason.trim() !== ""
        ? `held by its declaration: ${reason.trim()}`
        : null;
    return { declared, hold };
  }
  return {
    declared,
    hold:
      releaseHold(sessionsDir, sessionNumber) ??
      verdictHold(sessionsDir, sessionNumber) ??
      releaseTestsHold(readRecords(repoRootFromSessionsDir(sessionsDir)), sessionNumber),
  };
}

/**
 * A session publishes only what verified. The last round's verdict is on
 * the session record, written by every round; a session with no round yet
 * is held by nothing here, because the publish phase runs after the
 * verification phase and a typed `packaging` runs the close's gates first.
 */
function verdictHold(sessionsDir: string, sessionNumber: number): string | null {
  const raw = readRawSessionState(sessionsDir);
  const sessions = Array.isArray(raw?.["sessions"]) ? (raw["sessions"] as unknown[]) : [];
  const record = sessions.find(
    (entry): entry is Record<string, unknown> =>
      typeof entry === "object" && entry !== null && (entry as Record<string, unknown>)["number"] === sessionNumber,
  );
  const held = heldBy(sessions.filter(isRecord), null, lineOfSessionsDir(sessionsDir));
  if (held !== null) return `held: ${held}, and nothing is released over held work`;
  const verdict = record?.["verificationVerdict"];
  if (verdict === null || verdict === undefined) return null;
  if (verdictIsAccepted(verdict)) return null;
  return `held by its verdict: the last verification round said ${String(verdict)}, and a session publishes only what verified or a person reviewed`;
}

/**
 * Whether this session still ships something.
 *
 * Fails closed. Packaging asks this question, and the absence of a
 * declaration is a refusal, never a default yes. A held session answers
 * no as well: the publish phase passes straight through, and the close
 * says what held it rather than saying nothing.
 */
export function sessionIsReleasable(
  sessionsDir: string,
  sessionNumber: number,
): boolean {
  const releasability = releasabilityOf(sessionsDir, sessionNumber);
  return releasability.declared && releasability.hold === null;
}

// --- The two rendered files ---------------------------------------------------

function deciderLabel(entry: Entry): string {
  const raw = String(entry["decider"] ?? "");
  const label = capitalize(raw) || "Unknown";
  const model = entry["model"];
  const provider = entry["provider"];
  if (model && provider) return `${label} (${String(model)}/${String(provider)})`;
  if (model) return `${label} (${String(model)})`;
  if (provider) return `${label} (${String(provider)})`;
  return label;
}

/** Python's `str.capitalize()`: first character up, the rest DOWN. */
function capitalize(text: string): string {
  if (!text) return text;
  return text[0].toUpperCase() + text.slice(1).toLowerCase();
}

const PROJECTION_NOTE =
  "**Written by `dabbler` as a fold of `activity-log.json`.**\n" +
  "Hand edits are overwritten by the next append. The record is the log;\n" +
  "this page is one view of it.";

/**
 * Fold the decision rows into `decisions-log.md`, strictly in the order
 * they were appended.
 *
 * Session headings are emitted where the session changes rather than used
 * to group, so a session that receives a later decision appears again
 * further down. Grouping would have read better and would have put D38
 * above D10; the file's whole claim is "in order".
 */
export function renderDecisionsLog(sessionsDir: string): string {
  const log = readOrCreateActivityLog(sessionsDir);
  const decisions = [...entriesOfKind(log, KIND_DECISION)].sort(
    (left, right) => Number(left["ordinal"] ?? 0) - Number(right["ordinal"] ?? 0),
  );
  const records = sessionRecords(sessionsDir);
  const lines: string[] = [
    `# Decisions log — ${basename(sessionsDir)}`,
    "",
    "Every decision, human or AI, in order, with who made it and what it was.",
    "",
    PROJECTION_NOTE,
    "",
    "---",
  ];
  if (decisions.length === 0) lines.push("", "_No decisions recorded yet._");

  let current: number | null = null;
  const seen = new Set<number>();
  for (const entry of decisions) {
    const number = (entry["sessionNumber"] as number) || 0;
    if (number !== current) {
      const title = records.get(number)?.title || `Session ${number}`;
      const suffix = seen.has(number) ? " (continued)" : "";
      lines.push("", `## Session ${number} — ${title}${suffix}`);
      seen.add(number);
      current = number;
    }
    lines.push(
      "",
      `### ${String(entry["decisionId"])} · ${String(entry["decidedOn"])} · ` +
        `${deciderLabel(entry)} · ${String(entry["headline"])}`,
      "",
      String(entry["body"] ?? "").trim(),
    );
    if (entry["backfillReason"]) {
      lines.push(
        "",
        `*Backfilled on ${String(entry["recordedAt"] ?? "").slice(0, 10)} — ` +
          `${String(entry["backfillReason"])}*`,
      );
    }
  }
  const text = trimTrailingNewlines(lines.join("\n")) + "\n";
  writeTextLf(join(sessionsDir, DECISIONS_LOG_FILENAME), text);
  return text;
}

/**
 * Fold the plan prose and the task declarations into
 * `project-work-plan.md`: the plan, then every numbered session beside what
 * it declared and whether it may publish.
 */
export function renderProjectWorkPlan(sessionsDir: string): string {
  const log = readOrCreateActivityLog(sessionsDir);
  const plans = entriesOfKind(log, KIND_PROJECT_PLAN);
  const declarations = new Map<unknown, Entry>();
  for (const entry of entriesOfKind(log, KIND_TASK_DECLARATION)) {
    declarations.set(entry["sessionNumber"], entry);
  }
  const records = sessionRecords(sessionsDir);
  // A session known only by its rollback -- the first session, rolled back
  // before any ledger was landed -- is still a row and a section.
  const rollbackNumbers = entriesOfKind(log, KIND_ROLLBACK).map((entry) => entry["sessionNumber"]);
  const numbers = [
    ...new Set<unknown>([...records.keys(), ...declarations.keys(), ...rollbackNumbers]),
  ]
    .filter((value): value is number => Number.isInteger(value))
    .sort((left, right) => left - right);

  // The prose section exists only when `session plan` recorded one. The
  // driven loop never asks for a project prose -- each session's work plan
  // declares that session's task, below -- and a page that said "no plan
  // recorded yet" for the life of every repository run under the pull was
  // claiming an absence of something nobody was ever going to write.
  // Folding each accepted work plan's task paragraph in here instead was
  // considered and rejected: "the plan" would then read as whichever
  // session ran last.
  const lines: string[] = [
    `# Project work plan — ${basename(sessionsDir)}`,
    "",
    PROJECTION_NOTE,
    "",
    "---",
    "",
    ...(plans.length > 0
      ? ["## The plan", "", String(plans[plans.length - 1]["body"]).trim(), ""]
      : []),
    "## Sessions",
    "",
    `The numbered sessions are declared from \`${SESSION_PLAN_FILENAME}\`; each ` +
      "one's task is what its own plan step declared.",
    "",
    "| # | Session | Releasable | Declared |",
    "| ---: | --- | --- | --- |",
  ];
  if (numbers.length === 0) lines.push("| — | _no sessions yet_ | — | — |");
  for (const number of numbers) {
    const title = records.get(number)?.title || `Session ${number}`;
    const declared = declarations.get(number);
    const releasable =
      declared === undefined ? "—" : declared["releasable"] ? "yes" : "no";
    const when =
      declared === undefined
        ? "not declared"
        : String(declared["dateTime"] ?? "").slice(0, 10);
    lines.push(`| ${number} | ${title} | ${releasable} | ${when} |`);
  }
  for (const number of numbers) {
    const declared = declarations.get(number);
    // A rolled-back session's declaration went back with its tree; the
    // rollback is the one trace the attempt leaves, shown under the session.
    const rollbacks = entriesOfKind(log, KIND_ROLLBACK).filter((entry) => entry["sessionNumber"] === number);
    if (declared === undefined && rollbacks.length === 0) continue;
    const title = records.get(number)?.title || `Session ${number}`;
    lines.push("", `### Session ${number} — ${title}`);
    if (declared !== undefined) {
      lines.push(
        "",
        `**Releasable: ${declared["releasable"] ? "yes" : "no"}` +
          `${declared["holdReason"] ? ` — held: ${String(declared["holdReason"])}` : ""}.**`,
        "",
        String(declared["task"] ?? "").trim(),
      );
      // What moved after the plan was accepted, one line each; a session
      // with none says nothing about it.
      const amended = entriesOfKind(log, KIND_AMENDMENT).filter(
        (entry) => entry["sessionNumber"] === number,
      );
      if (amended.length > 0) {
        lines.push("", "**Amended after acceptance:**", "");
        for (const entry of amended) {
          lines.push(`- ${String(entry["dateTime"] ?? "").slice(0, 10)} — ${amendmentLine(entry)}`);
        }
      }
    }
    if (rollbacks.length > 0) {
      lines.push("", "**Rolled back:**", "");
      for (const entry of rollbacks) {
        const reason = String(entry["reason"] ?? "").trim();
        const through = entry["through"];
        const span =
          Number.isInteger(through) && through !== number ? `sessions ${number} to ${String(through)}` : `session ${number}`;
        lines.push(
          `- ${String(entry["dateTime"] ?? "").slice(0, 10)} — ${span} — ${reason === "" ? "no reason given" : reason} (${String(entry["by"] ?? "")})`,
        );
      }
    }
  }
  const text = trimTrailingNewlines(lines.join("\n")) + "\n";
  // The project's work plan is the main line's, so a person's own line keeps none.
  if (lineOfSessionsDir(sessionsDir) === null) writeTextLf(join(sessionsDir, WORK_PLAN_FILENAME), text);
  return text;
}

/**
 * The rendered files carry LF on every platform: the Python twin opens them
 * with `newline=""`, which writes `\n` through untranslated. `sessions.json`
 * and the activity log do NOT go through here -- their writer takes the
 * platform default and therefore CRLF on Windows.
 */
function writeTextLf(path: string, content: string): void {
  writeFileSync(path, content, { encoding: "utf8" });
}
