// The session lifecycle's flow: the plan grammar, the lifecycle lock, and
// the four subcommands that write the record.
//
// Session 31 ports `session` whole -- the close and its five gates, cancel,
// restore, and the legacy migration. What is here is the half that WRITES:
// `start`, `declare`, `log` and `decision`. They land now because the
// sanctioned writers land now, and a writer no verb reaches is a writer the
// parity control cannot compare: `sessions.json`, the activity log and the
// two rendered files are produced by nothing else (D171).
//
// The boundary triad -- refuse a second in-flight session, refuse
// re-opening a closed one, refuse skipping ahead -- is enforced at the CLI
// *and* at the writer. The writer-level refusal is what stops a direct API
// caller from doing what the CLI refuses; the CLI's exists so an operator
// gets a sentence rather than a traceback.

import {
  closeSync,
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  rmdirSync,
  statSync,
  unlinkSync,
  utimesSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";

import {
  IdentityResolutionError,
  LISTED_WITHOUT_VENDOR,
  listedWithoutVendor,
  resolveModelProvider,
  resolveOrchestratorIdentity,
} from "./identity.ts";
import {
  AUTHOR_DIALS,
  DIAL_WORDS,
  ENGINE_DEFAULT,
  GEMINI_RETIRED,
  engineAliases,
  installedEngines,
  useDial,
  type AuthorDial,
  type DialUse,
  type DialsInUse,
  type ModelDials,
} from "./engines.ts";
import { planDifference, proposedPlanChange, shownMark } from "./approvedPlan.ts";
import { currentCatalogPath } from "./catalog.ts";
import { normalizeModelToken } from "./contracts/models.ts";
import {
  AUTHORING_MODEL_SOURCE_PREFERENCES,
  TRANSPORT_API,
  TRANSPORT_COPILOT_CLI,
  REVIEWING_TRANSPORT_KEY,
  TRANSPORT_SOURCE_CONFIG,
  explainAuthorDial,
  explainAuthoringModel,
  explainEngine,
  explainReviewingTransport,
  loadConfig,
  postureOf,
  sessionReviewerOf,
  withSessionReviewers,
  withSessionVehicle,
  transcriptCarry,
  type RouterConfig,
  type TranscriptCarry,
} from "./config.ts";
import { commitSessionTranscript, isCancelledPage } from "./transcript.ts";
import {
  credentialStops,
  pastedKeyRefusal,
  transportPresence,
  freshnessWarnings,
  refreshStaleRecords,
} from "./discovery.ts";
import {
  SESSION_PLAN_FILENAME,
  snapshotWorktreeTree,
  planSection,
  withPlanSection,
  pushRoundRefs,
  recordStateWrite,
  repoRootFromSessionsDir,
  SESSIONS_DIRNAME,
  STATE_FILENAME,
  lineOfSessionsDir,
  mainSessionsDirFor,
  sessionsDirFor,
  upstreamRemote,
} from "./evidence.ts";
import {
  DISPOSITION_SCHEMA,
  DRIVER_SCHEMA_VERSION,
  REPORT_SCHEMA,
  WORK_PLAN_SCHEMA,
  personsVerb,
  dispositionsPath,
  driverDir,
  planPath,
  readInstruction,
  readRun,
  readWorkPlan,
  REMAINDER_REPLACED_BY,
  replaceRemainingSteps,
  WAITER_IS_WHAT_IS_RUN,
  loopAlive,
  reportPath,
  finalRunHasStarted,
  requestInterrupt,
  takeInterrupt,
  shapeReport,
  stampAnswer,
  writeDispositions,
  writeReport,
  writeWorkPlan,
  appendSupervision,
  waiverConsequence,
  WAIVABLE_STOP_KINDS,
} from "./driver.ts";
import type { DriverInstruction, DriverRun } from "./generated/index.ts";
import type { RollbackFacts } from "./contracts/router.ts";
import { type ExtensionManifest, VERSION, extensionManifestAbove } from "./version.ts";
import { PACKAGE_ROOT } from "./paths.ts";
import { currentPreferencesPath, retiredPreferences } from "./preferences.ts";
import { SETTINGS_RELPATH, retiredSettings } from "./settings.ts";
import { citedRules } from "./triage.ts";
import {
  CAUSE_NOT_LISTED,
  CAUSE_NO_KEY,
  CAUSE_UNREAD,
  CAUSE_VENDOR_CONFLICT,
  NoCandidateError,
  apiLadder,
  prose,
  seatLadder,
} from "./route.ts";
import { ROLE_AUXILIARY_REVIEWER, ROLE_PRIMARY_REVIEWER } from "./selection.ts";
import { seatBlock, seatModels } from "./transports/copilot.ts";
import {
  ENUMERATION_CLI_ALIASES,
  RELEASE_ENGINE,
  configurationNode,
} from "./projection.ts";
import { declaredCommands, materialPaths, vsToolsRefusal } from "./checks.ts";
import { frameworkVersions } from "./bootstrap/detect.ts";
import {
  SET_BOOKKEEPING_COMMIT_BASENAMES,
  materialWorktreeChanges,
  previewPaths,
  readPushFacts,
  readWorktreeStatus,
  renderGateRow,
  runGates,
  sessionChangedNothing,
} from "./gates.ts";
import {
  PackagingConfigError,
  canonicalVersion,
  isNewerVersion,
  loadDeclaration,
  loadTagRelease,
  rehearsalPassed,
  rehearsePack,
  releaseVersion,
  stampRelease,
} from "./packaging.ts";
import { refuseIfResolvingFromSource } from "./resolution.ts";
import { removeStopGate } from "./bootstrap/index.ts";
import { dropSessionRecords } from "./testEvidence.ts";
import {
  type OriginReconciliation,
  commitAsFramework,
  nowIso,
  platformNewlines,
  reconcileWithOrigin,
  TRANSCRIPTS_DIRNAME,
  keepLine,
  keptLine,
  lineNameOf,
  lineOf,
  sessionId,
  roundRefsPrefix,
  runsRel,
  repoRootFor,
  runGit,
} from "./journal.ts";
import {
  LedgerError,
  MACHINE_DIRNAME,
  OUTCOME_PUBLISHED,
  RUNS_DIRNAME,
  appendException,
  latestRound,
  readRounds,
  readAdvice,
  readExceptions,
  readPackaging,
  sessionRunDir,
} from "./ledger.ts";
import {
  SCHEMA_VERSION,
  STATUS_CANCELLED,
  STATUS_COMPLETE,
  STATUS_IN_PROGRESS,
  STATUS_NOT_STARTED,
  SessionStateInvariantError,
  buildProjection,
  canonicalizeStatus,
  currentAuthor,
  readSessionState,
  derivedView,
  isRecord,
  normalizeLegacyState,
  readRawLegacyState,
  readRawSessionState,
  sessionDisplayNumber,
  whoIsWorking,
} from "./progress.ts";
import {
  type Card,
  DECIDE_WHERE,
  OUTSIDE_COMMITS_ITEM,
  type OutsideCommit,
  type OutsideCommits,
  cardsOf,
  gateIsCandidate,
  heldBy,
  heldPush,
  bypassedSessions,
  countedOutside,
  lookForOutsideCommits,
  openCards,
  openOutsideCommits,
  outsideCommitsAfterRollback,
  outsideCommitsOf,
  roundCards,
  undecidedCards,
  undecidedOutsideCommits,
} from "./land.ts";
import { EXIT_WRITE_FAILED, type CardChoice, type CardsDecided } from "./contracts/router.ts";
import { dumps, pythonRepr, pythonStr } from "./pythonJson.ts";
import {
  DECIDERS,
  SanctionedWriteError,
  appendDecision,
  buildOrchestratorBlock,
  completedNumbers,
  cancelledNumbers,
  declareSessionTask,
  flipStateToClosed,
  nowIsoSeconds,
  onDiskState,
  recordProjectPlan,
  WORK_PLAN_FILENAME,
  recordHandover,
  recordHookRemoved,
  registerSessionStart,
  validateAndWriteState,
  amendmentEntries,
  amendmentLine,
  cardUnapprovedPlan,
  recordAmendment,
  recordReleaseHold,
  recordRollback,
  releaseHold,
  WorkBegunError,
  accountForOwnCommit,
  workBegunRefusal,
} from "./writers.ts";
import { writeErr, writeOut } from "./output.ts";
import { sessionVerdict, verdictIsAccepted } from "./verdict.ts";
import { standingFindings } from "./verify/rounds.ts";
import { underRule } from "./rules.ts";

/**
 * Bring a stale record up to date before the session is registered.
 *
 * Registration is the last moment before the work at which a refresh may
 * legitimately happen, and this is that moment: discovery runs between
 * sessions, and the free half of it belongs on this side of the line rather
 * than being reported and left. What may NOT happen here is a priced call --
 * the seat's probe is a real turn per model and is never in this path, at any
 * age -- and what may not happen is a failure: a vendor that could not be
 * reached leaves the record as it was and says so.
 *
 * The refusal in `dabbler discovery refresh` still holds and is not
 * contradicted: this runs BEFORE the session exists, so no session is
 * changing its own verifier pool while running.
 */
async function refreshDiscovery(): Promise<string[]> {
  try {
    return await refreshStaleRecords(loadConfig());
  } catch {
    return [];
  }
}

/**
 * Stale-record warnings for the session about to start.
 *
 * What the refresh above did not fix: the seat catalog, whose other half
 * costs a turn per model, and anything a vendor outage left standing. It
 * warns and names the invocation; it never blocks. A staleness check that
 * could fail a registration would be a maintenance signal capable of causing
 * an outage, which is how maintenance signals get suppressed -- so any
 * failure reading it leaves the session unblocked and silent.
 *
 * Python imports both names inside the function to keep `ai_router.session`
 * out of `discovery`'s import path at module load; here the graph runs the
 * other way and one direction only, so a plain import says the same thing
 * with less machinery.
 */
function discoveryWarnings(): string[] {
  try {
    // A record that has gone stale, and never one that was never made. The
    // second is a repository that has not run discovery, which `bootstrap`
    // says once at setup; repeating it at every session start for the life
    // of the repository is a warning nothing ever answers, and one of those
    // teaches an operator to scroll past the ones that matter.
    return freshnessWarnings(loadConfig(), Date.now(), false);
  } catch {
    return [];
  }
}

export const EXIT_OK = 0;
export const EXIT_GATE_FAILED = 1;
export const EXIT_USAGE = 2;
export const EXIT_BOUNDARY = 3;
export const EXIT_LOCK_CONTENTION = 5;

// --- The lifecycle lock ------------------------------------------------------

export const LOCK_FILENAME = ".lifecycle.lock";
const STALE_LOCK_TTL_SECONDS = 600;

export class LockContentionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LockContentionError";
  }
}

/**
 * Whether a pid names a live process.
 *
 * `process.kill(pid, 0)` sends no signal and answers the same question
 * Python's `os.kill(pid, 0)` does, on both platforms: `ESRCH` means gone,
 * `EPERM` means alive and not ours. Anything else is treated as alive,
 * because a lock whose holder cannot be established is not a lock to
 * reclaim.
 */
export function pidRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ESRCH") return false;
    return true;
  }
}

function lockIsStale(path: string): boolean {
  let record: unknown;
  try {
    record = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return true;
  }
  if (!isRecord(record)) return true;
  const acquired = Date.parse(String(record["acquired_at"]));
  const pid = Number(record["pid"]);
  if (!Number.isFinite(acquired) || !Number.isInteger(pid)) return true;
  const ageSeconds = (Date.now() - acquired) / 1000;
  if (ageSeconds >= STALE_LOCK_TTL_SECONDS) return true;
  return !pidRunning(pid);
}

/**
 * Atomic create; one stale-reclaim retry. Throws `LockContentionError` on a
 * live holder.
 *
 * `wx` is `O_CREAT | O_EXCL`: the create either wins or fails, so two
 * processes cannot both believe they hold the lifecycle.
 */
export function acquireLock(sessionsDir: string, workerId?: string): string {
  const path = join(sessionsDir, LOCK_FILENAME);
  const record =
    dumps(
      {
        pid: process.pid,
        worker_id: workerId || `lifecycle/${process.pid}`,
        acquired_at: nowIso("microseconds"),
      },
      { indent: 2 },
    ) + "\n";
  for (const attempt of [1, 2]) {
    try {
      const handle = openSync(path, "wx");
      try {
        writeSync(handle, platformNewlines(record), null, "utf8");
      } finally {
        closeSync(handle);
      }
      return path;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      if (attempt === 1 && lockIsStale(path)) {
        try {
          unlinkSync(path);
        } catch {
          // Someone else reclaimed it first; the retry will find out.
        }
        continue;
      }
      throw new LockContentionError(`another lifecycle operation holds ${path}`);
    }
  }
  throw new LockContentionError(`could not acquire ${path}`);
}

/**
 * How long a waiter gives a live holder before it calls the lock contended.
 *
 * **Measured, 2026-09-11, on this suite's own load** -- `node --test
 * --test-concurrency=4` over the whole router suite, with every
 * `.lifecycle.lock` under the temp root sampled once a second. Holds are not
 * milliseconds under that load: four locks were held 14, 17, 18 and 31
 * seconds by processes that were alive the whole time and released normally
 * afterwards. At thirty seconds the last of them lost the race, and
 * `walk-impact`'s driver stopped with "the lifecycle lock is contended" --
 * which was true of nothing: the holder was working and finished.
 *
 * So the deadline was shorter than the work it was waiting on, and a waiter
 * that gives up on a live winner turns a slow save into a stopped session.
 * Three minutes is six times the worst hold measured. It costs nothing in
 * the ordinary case, where the lock is free on the first attempt, and it
 * does not weaken the fence: a holder that DIED is still reclaimed within a
 * quarter of a second by the staleness check, which reads the pid rather
 * than waiting for any deadline at all.
 */
const LOCK_WAIT_SECONDS = 180;

export function acquireLockWithTimeout(
  sessionsDir: string,
  workerId?: string,
  timeoutSeconds = LOCK_WAIT_SECONDS,
): string {
  const deadline = Date.now() + timeoutSeconds * 1000;
  for (;;) {
    try {
      return acquireLock(sessionsDir, workerId);
    } catch (error) {
      if (!(error instanceof LockContentionError)) throw error;
      if (Date.now() >= deadline) throw error;
      sleep(250);
    }
  }
}

export function releaseLock(lockPath: string): void {
  try {
    unlinkSync(lockPath);
  } catch {
    // Already released, or never taken; either way the lifecycle is free.
  }
}

/** A blocking sleep: these paths are synchronous, as the Python ones are. */
function sleep(milliseconds: number): void {
  const buffer = new Int32Array(new SharedArrayBuffer(4));
  Atomics.wait(buffer, 0, 0, milliseconds);
}

// --- Spec parsing: sessions and their steps ----------------------------------

const SESSION_HEAD_RE = /^###\s+Session\s+(\d+)(?:\s+of\s+(\d+))?\s*:\s*(.+?)\s*$/gm;
const LIST_MARKER_RE = /^([ \t]*)(\d+\.)([ \t]+)(?=\S)/;
const ANY_MARKER_RE = /^([ \t]*)(\d+\.|[-*+])([ \t]+)(?=\S)/;
const FENCE_RE = /^\s*(?:```|~~~)/;
const MAX_TOP_LEVEL_INDENT = 3;
const TAB_WIDTH = 4;

const SLUG_MARKER_LOOSE_RE = /\(\s*slug\s*:?\s*([^)]*)\)\s*$/i;
const SLUG_MARKER_LITERAL_RE = /^\(slug: [a-z0-9-]+\)$/;
const SLUG_OPEN_RE = /\(\s*slug\b/gi;
const RELEASE_MARKER_LOOSE_RE = /\(\s*release\s*:?\s*([^)]*)\)\s*$/i;
const RELEASE_MARKER_LITERAL_RE = /^\(release: \d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?\)$/;

/**
 * A trailing parenthetical looked like an authored `(slug: ...)` marker but
 * was not the exact literal form -- refused at parse time rather than
 * silently treated as absent, since a typo here would otherwise fall back
 * to a different, unannounced identity.
 */
export class MalformedSlugError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MalformedSlugError";
  }
}

/**
 * Two sessions or two steps within one session declared the same authored
 * slug -- refused rather than silently disambiguated, since a silently
 * renamed slug breaks the one-identity promise across the session plan,
 * `activity-log.json` and the plan's step_id.
 */
export class DuplicateSlugError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DuplicateSlugError";
  }
}

/**
 * Split a trailing `(slug: xxx)` marker off a session heading or a step's
 * own text.
 *
 * Returns the text unchanged and a null slug when nothing declares a
 * marker, so a plan that names none parses exactly as it always has.
 * Anything that merely *looks* like an attempted marker -- wrong case, a
 * missing colon, an invalid slug charset, or a missing closing parenthesis
 * -- raises rather than being silently read as no marker at all.
 */
export function splitSlugMarker(text: string): [string, string | null] {
  const stripped = text.replace(/\s+$/, "");
  const match = SLUG_MARKER_LOOSE_RE.exec(stripped);
  if (match) {
    if (!SLUG_MARKER_LITERAL_RE.test(match[0])) {
      throw new MalformedSlugError(
        `slug-like marker '${match[0]}' is not the literal '(slug: xxx)' ` +
          "form with xxx matching [a-z0-9-]+",
      );
    }
    return [stripped.slice(0, match.index).replace(/\s+$/, ""), match[1].trim()];
  }
  // An opening "(slug" with no closing ")" anywhere after it is an unclosed
  // marker, not ordinary prose that happens to mention one.
  let lastOpen: RegExpExecArray | null = null;
  SLUG_OPEN_RE.lastIndex = 0;
  for (
    let candidate = SLUG_OPEN_RE.exec(stripped);
    candidate !== null;
    candidate = SLUG_OPEN_RE.exec(stripped)
  ) {
    lastOpen = candidate;
  }
  if (lastOpen !== null && !stripped.slice(lastOpen.index).includes(")")) {
    throw new MalformedSlugError(
      `slug-like marker '${stripped.slice(lastOpen.index)}' is missing its closing ')'`,
    );
  }
  return [text, null];
}

/**
 * Split a trailing `(release: <version>)` marker off a session heading: the
 * one thing that makes a session a release session. Anything that looks
 * like an attempted marker but is not the literal form raises, as a
 * malformed slug does.
 */
export function splitReleaseMarker(text: string): [string, string | null] {
  const stripped = text.replace(/\s+$/, "");
  const match = RELEASE_MARKER_LOOSE_RE.exec(stripped);
  if (match === null) return [text, null];
  if (!RELEASE_MARKER_LITERAL_RE.test(match[0])) {
    throw new MalformedSlugError(
      `release-like marker '${match[0]}' is not the literal '(release: x.y.z)' form`,
    );
  }
  return [stripped.slice(0, match.index).replace(/\s+$/, ""), match[1].trim()];
}

/** A heading's title, slug and release version, the two markers in either order. */
function splitHeadingMarkers(text: string): { title: string; slug: string | null; release: string | null } {
  const [withoutRelease, release] = splitReleaseMarker(text);
  const [title, slug] = splitSlugMarker(withoutRelease);
  if (release !== null) return { title, slug, release };
  const [bare, earlier] = splitReleaseMarker(title);
  return { title: bare, slug, release: earlier };
}

/**
 * Blank out fenced code blocks preserving line count and offsets, so
 * heading positions relative to steps are unchanged.
 */
function stripFencedBlocks(text: string): string {
  const out: string[] = [];
  let inFence = false;
  for (const line of splitKeepEnds(text)) {
    if (FENCE_RE.test(line)) {
      inFence = !inFence;
      out.push(line.endsWith("\n") ? "\n" : "");
    } else if (inFence) {
      out.push(line.endsWith("\n") ? "\n" : "");
    } else {
      out.push(line);
    }
  }
  return out.join("");
}

/** Python's `splitlines(keepends=True)`, for the endings this grammar sees. */
function splitKeepEnds(text: string): string[] {
  const lines = text.split("\n");
  const out = lines.map((line, index) =>
    index < lines.length - 1 ? `${line}\n` : line,
  );
  if (out.length > 0 && out[out.length - 1] === "") out.pop();
  return out;
}

function expand(indent: string): number {
  return indent.replace(/\t/g, " ".repeat(TAB_WIDTH)).length;
}

/**
 * Top-level ordered-list items in a session segment, each collapsed to one
 * line.
 *
 * Depth is resolved by tracking open list items' content columns -- a
 * marker indented at or past the innermost open item's content column is
 * nested, not a step. A non-marker line in column 0 ends the list; the
 * `**Creates:**` trailer never joins a step.
 */
export function parseStepTexts(segment: string): string[] {
  const lines = segment.split("\n");
  const stack: number[] = []; // content columns of open list items
  const starts: number[] = [];

  lines.forEach((line, index) => {
    if (!line.trim()) return;
    const match = ANY_MARKER_RE.exec(line);
    if (match === null) {
      if (!/^\s/.test(line.slice(0, 1)) && line.length > 0) stack.length = 0;
      return;
    }
    const indent = expand(match[1]);
    while (stack.length > 0 && indent < stack[stack.length - 1]) stack.pop();
    const nested = stack.length > 0 && indent >= stack[stack.length - 1];
    const contentColumn = indent + match[2].length + match[3].length;
    if (!nested) {
      if (indent > MAX_TOP_LEVEL_INDENT) return; // an indented code block, not a step
      if (LIST_MARKER_RE.test(line)) starts.push(index);
      stack.length = 0;
    }
    stack.push(contentColumn);
  });

  const steps: string[] = [];
  starts.forEach((start, position) => {
    const end = position + 1 < starts.length ? starts[position + 1] : lines.length;
    const bodyLines = [lines[start]];
    for (const line of lines.slice(start + 1, end)) {
      // Column-0 prose (the Creates/Touches trailer) ends the step.
      if (line.trim() && !/^\s/.test(line.slice(0, 1))) break;
      bodyLines.push(line);
    }
    const body = bodyLines.join("\n").replace(/^\s*\d+\.\s*/, "");
    steps.push(body.replace(/\s+/g, " ").trim());
  });
  return steps.filter((step) => step !== "");
}

export interface SessionPlan {
  readonly number: number;
  readonly title: string;
  readonly slug: string | null;
  /** The version a release session releases, from `(release: x.y.z)`; null for an ordinary session. */
  readonly release: string | null;
  readonly steps: string[];
}

/**
 * The plan's sessions and their steps.
 *
 * `slug` is the session's authored `(slug: xxx)` marker, or null when the
 * heading declares none; `release` likewise. Two sessions declaring the same slug is refused
 * here, at parse time, rather than left for a later reader to resolve
 * however it likes.
 */
export function parseSessionPlans(specText: string): SessionPlan[] {
  const stripped = stripFencedBlocks(specText);
  SESSION_HEAD_RE.lastIndex = 0;
  const matches = [...stripped.matchAll(SESSION_HEAD_RE)];
  const plans: SessionPlan[] = [];
  const seenSlugs = new Map<string, number>();

  matches.forEach((match, index) => {
    const end =
      index + 1 < matches.length ? matches[index + 1].index! : stripped.length;
    const { title, slug, release } = splitHeadingMarkers(match[3].trim());
    const number = Number.parseInt(match[1], 10);
    if (slug !== null) {
      const prior = seenSlugs.get(slug);
      if (prior !== undefined) {
        throw new DuplicateSlugError(
          `session slug '${slug}' is declared by both session ${prior} and ` +
            `session ${number}`,
        );
      }
      seenSlugs.set(slug, number);
    }
    const segmentStart = match.index! + match[0].length;
    plans.push({
      number,
      title,
      slug,
      release,
      steps: parseStepTexts(stripped.slice(segmentStart, end)),
    });
  });
  return plans;
}

/**
 * The version session `sessionNumber` releases, or null when its heading
 * declares no `(release: x.y.z)` -- that is, when it is an ordinary session.
 * A plan that is missing or unreadable declares no release session.
 */
export function releaseSessionVersion(sessionsDir: string, sessionNumber: number): string | null {
  let text: string;
  try {
    text = readFileSync(join(sessionsDir, SESSION_PLAN_FILENAME), "utf8");
  } catch {
    return null;
  }
  return parseSessionPlans(text).find((plan) => plan.number === sessionNumber)?.release ?? null;
}

/**
 * Why session `sessionNumber` cannot start for want of a section, or null.
 * A plan with sections holds a session to the one written for it; with none
 * for this number, the session would be held to nothing a person wrote. A
 * repository with no plan, or a plan with no session headings, has nothing
 * to look in; a person's own line joins work that is under way, so there the
 * plan is asked for.
 */
export function missingSectionRefusal(sessionsDir: string, sessionNumber: number): string | null {
  let text = "";
  try {
    text = readFileSync(join(sessionsDir, SESSION_PLAN_FILENAME), "utf8");
  } catch {
    // No plan is a plan with no sessions in it.
  }
  const plans = parseSessionPlans(text);
  if ((plans.length === 0 && lineOfSessionsDir(sessionsDir) === null) || plans.some((plan) => plan.number === sessionNumber)) return null;
  return (
    `session ${sessionNumber} has no section in ${join(sessionsDir, SESSION_PLAN_FILENAME)}. ` +
    `Add a heading \`### Session ${sessionNumber}: <title>\` with the session's work under it, ` +
    "commit the plan, and start again: a planned session is committed before it starts."
  );
}

/**
 * What the `Refs:` line of a session's plan section says, or null where it
 * has none: the requirements or issues the session serves. Copied and never
 * read -- the tracker owns what a reference means.
 */
export function planRefs(sessionsDir: string, sessionNumber: number): string | null {
  let text: string;
  try {
    text = readFileSync(join(sessionsDir, SESSION_PLAN_FILENAME), "utf8");
  } catch {
    return null;
  }
  const section = stripFencedBlocks(planSection(text, sessionNumber) ?? "");
  return /^Refs:[ \t]*(\S.*?)[ \t]*$/m.exec(section)?.[1] ?? null;
}

// --- start -------------------------------------------------------------------

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

export interface StartOptions {
  readonly engine: string;
  readonly provider?: string | null;
  readonly model?: string | null;
  readonly effort?: string | null;
  readonly contextSize?: string | null;
  /**
   * The reviewers for THIS session, where the start names them. Recorded on
   * the session's row and written nowhere else: the repository's own choice
   * and the machine's default are as they were.
   */
  readonly reviewerModel?: string | null;
  readonly auxiliaryModel?: string | null;
  /** The vehicle this session's reviewers are reached through, kept the same way. */
  readonly reviewerTransport?: string | null;
  readonly sessionNumber?: number | null;
  readonly totalSessions?: number | null;
  /** The free catalog refresh a start runs first; a test speaks through it. */
  readonly refresh?: () => Promise<string[]>;
  /** Merge an origin branch that shares no history with this one, as the person answered. */
  readonly mergeOrigin?: boolean;
  /** Commit and push the uncommitted changes a start would refuse over, as the person answered. */
  readonly commitChanges?: boolean;
  /** Undo them, keeping a copy of each file outside the repository, as the person answered. */
  readonly undoChanges?: boolean;
  /**
   * The caller is an engine (`callerIsEngine`). A start is allowed it; the
   * two answers above are a person's, because what a start refuses over is
   * a cancelled session's leavings, and whether they land or go is theirs.
   */
  readonly byEngine?: boolean;
  /** Filled with the refusal and the ways on it offers, for a caller that answers with data. */
  readonly answer?: StartAnswer;
}

/** One way on a refused start offers: the same start, with this flag. */
export interface StartWayOn {
  readonly way: "commit" | "undo" | "merge" | "own" | "main";
  readonly flag: string;
}

/** What a start said, as data: its refusal, and the ways on that refusal offers. */
export interface StartAnswer {
  /** Whether the session is on the record: set when the start returns, whatever drives it afterwards. */
  registered: boolean;
  refusal: string | null;
  waysOn: readonly StartWayOn[];
  /** At session 1 the uncommitted files are most likely what the project began from. */
  startingPoint: boolean;
  /** The session this start registered, whichever row it came from: the engine it opens is that session's. */
  session?: number | null;
}

/** Whose line a person starts on, as `--line` spells it. */
export const LINE_CHOICES: readonly string[] = ["own", "main"];

function finishedSessions(sessionsDir: string): Record<string, unknown>[] {
  return sessionRows(readRawSessionState(sessionsDir)).filter((row) => row["status"] === STATUS_COMPLETE);
}

/**
 * The person the main line belongs to: the git name on the commit of its last
 * session, or null where it has no finished session yet and whoever starts
 * the first is the one. Read, and written nowhere.
 */
function mainLineAuthor(repoRoot: string): string | null {
  const main = mainSessionsDirFor(repoRoot);
  const finished = finishedSessions(main);
  if (finished.length === 0) return null;
  const authorOf = (...what: string[]): string => {
    const log = runGit(repoRoot, ["log", "-1", "--format=%an", ...what]);
    return log.code === 0 ? log.stdout.trim() : "";
  };
  const last = finished.reduce((latest, row) => (Number(row["number"]) > Number(latest["number"]) ? row : latest));
  const landed = isRecord(last["outcome"]) ? last["outcome"]["committed"] : null;
  // A session that changed nothing, or was forced closed, names no commit of
  // its work, and a squash leaves one that is gone. Its close is a commit too;
  // where that is not found, the last commit of the main line's state is the
  // nearest there is. Never an earlier session's: that may be somebody else's.
  return (
    (typeof landed === "string" ? authorOf(landed, "--") : "") ||
    authorOf("-E", `--grep=^Close session ${sessionId(Number(last["number"]), null)} of `) ||
    authorOf("--", join(main, STATE_FILENAME)) ||
    null
  );
}

/** One person spelled two ways is one person: their folder would be the same. */
function isSamePerson(one: string, other: string): boolean {
  return one === other || (lineNameOf(one) !== "" && lineNameOf(one) === lineNameOf(other));
}

/**
 * The session in flight on the main line, where its record says somebody
 * other than `name` started it. Null where it is their own, where there is
 * none, and where nobody is named; a line of one's own has one person on it.
 */
function anothersSession(sessionsDir: string, name: string | null): { readonly number: number; readonly by: string } | null {
  if (name === null || lineOfSessionsDir(sessionsDir) !== null) return null;
  const row = sessionRows(readRawSessionState(sessionsDir)).find((each) => canonicalizeStatus(each["status"]) === STATUS_IN_PROGRESS);
  const by = row?.["startedBy"];
  return typeof by === "string" && !isSamePerson(by, name) ? { number: Number(row?.["number"]), by } : null;
}

/** A question about the line a start is on: as a terminal is told it, and as a dialog with a button for each answer asks it. */
interface LineQuestion {
  readonly typed: string;
  readonly asked: string;
}

/** What a dialog says of each answer, where its buttons stand for the options. */
function bothLines(name: string, main: string): string {
  return `Your own line keeps your sessions in docs/sessions/${lineNameOf(name) || "<your name>"}/, numbered from 1. ${main}`;
}

/** Each answer to a question about the line, as the same start with it given. */
const LINE_WAYS_ON: readonly StartWayOn[] = [
  { way: "own", flag: "--line=own" },
  { way: "main", flag: "--line=main" },
];

/** Why a start does not carry on somebody else's session unasked, with both answers. */
function anothersSessionRefusal(theirs: { readonly number: number; readonly by: string }, name: string): LineQuestion {
  const typed =
    `session ${theirs.number} is in flight on the main line, and ${theirs.by} started it. ` +
    `Start again with \`--line own\` to keep your sessions in docs/sessions/${lineNameOf(name) || "<your name>"}/, numbered from 1, ` +
    `or with \`--line main\` to carry on ${theirs.by}'s session yourself. ` +
    "To start the session after it on the main line, pull once it has closed.";
  const asked =
    `Session ${theirs.number} is in flight on the main line, and ${theirs.by} started it. Which line do you want to work on?\n\n` +
    bothLines(name, `The main line carries on ${theirs.by}'s session, which is then yours. To start the session after it instead, close this and pull once it has closed.`);
  return { typed, asked };
}

/**
 * The sessions root a start runs in: the main line's for its author, and a
 * folder of their own for a person who took one. A git name the repository
 * does not know is asked once, and the answer is kept in this checkout. Null
 * where the start is refused, with why already said.
 */
export function lineToStartOn(sessionsDir: string, asked: string | null, answer?: StartAnswer): string | null {
  const repoRoot = repoRootFromSessionsDir(sessionsDir);
  const main = mainSessionsDirFor(repoRoot);
  const refuse = (why: string): null => {
    refuseStart(why, answer);
    return null;
  };
  const ask = (question: LineQuestion): null => {
    refuseStart(question.typed, answer, LINE_WAYS_ON, question.asked);
    return null;
  };
  // Spelled as the caller spelled it, which the commands a start prints repeat.
  const named = lineOfSessionsDir(sessionsDir) === null ? sessionsDir : dirname(sessionsDir);
  const on = (line: string | null): string => (line === null ? named : join(named, line));
  const kept = keptLine(repoRoot);
  const name = reviewerName(repoRoot);
  const theirs = anothersSession(sessionsDir, name);
  // Nobody's yet: whoever starts the first session is its author.
  if (asked === null && kept === null && theirs === null && finishedSessions(main).length === 0) return sessionsDir;
  const own = lineNameOf(name ?? "");
  const running = (readSessionState(sessionsDir)?.["currentSession"] ?? null) as number | null;
  if (asked === null) {
    // Asked even of a person who answered before, or has a folder: that was about the line, and not about this session.
    if (theirs !== null && name !== null) return ask(anothersSessionRefusal(theirs, name));
    // What is in flight is otherwise carried on where it is.
    if (running !== null || name === null || kept?.gitName === name) return sessionsDir;
    const author = mainLineAuthor(repoRoot);
    const isTheirs = author === null || isSamePerson(author, name);
    if (!isTheirs && (own === "" || !isDirectory(join(main, own)))) {
      return ask({
        typed:
          `the main line of sessions in this repository is ${author}'s, and ${name} has not said which line to use. ` +
          `Start again with \`--line own\` to keep your sessions in docs/sessions/${own || "<your name>"}/, numbered from 1, ` +
          "or with `--line main` to run them on the main line. The answer is kept in this checkout, and is asked for once.",
        asked:
          `The main line of sessions in this repository is ${author}'s. Which line do you want your sessions on, ${name}?\n\n` +
          `${bothLines(name, `The main line runs them among ${author}'s, and takes the next number there.`)} This is asked once, and the answer is kept in this checkout.`,
      });
    }
    const line = isTheirs ? null : own;
    // The main line's author needs nothing kept, unless the checkout was somebody else's.
    if (line !== null || kept !== null) keepLine(repoRoot, { gitName: name, line });
    return on(line);
  }
  if (name === null) return refuse(NO_LINE_NAME);
  const line = asked === "own" ? own : null;
  if (line === "") {
    return refuse(`a line's folder is named from the letters and digits of your git name, and ${name} has none. Set user.name to one that has, or start with \`--line main\`.`);
  }
  // Somebody else's session is not this person's to finish before they leave it.
  if (running !== null && theirs === null && line !== (kept?.line ?? null)) {
    return refuse(`session ${sessionId(running, kept?.line ?? null)} is in flight on the line this checkout is on. Finish or cancel it, then start on the other line.`);
  }
  keepLine(repoRoot, { gitName: name, line });
  // Made before there is a plan in it, so that a consult can be opened on it to write one.
  mkdirSync(on(line), { recursive: true });
  return on(line);
}

const NO_LINE_NAME =
  "a line is named from your git name, and git has no user.name here. Set it once: git config --global user.name \"Your Name\"";

/** A start's refusal: said on stderr as it always was, and kept for an answer as data, as `asked` where a dialog's buttons stand for the options. */
function refuseStart(words: string, answer: StartAnswer | undefined, waysOn: readonly StartWayOn[] = [], asked: string = words): void {
  writeErr(`start: refused -- ${words}\n`);
  if (answer === undefined || answer.refusal !== null) return;
  answer.refusal = asked;
  answer.waysOn = waysOn;
}

/** The first line of a git error, for a one-line message. */
function firstLine(text: string): string {
  return text.split("\n").find((line) => line.trim() !== "")?.trim() ?? "no reason given";
}

/**
 * HEAD as the commit a session starts on, or null where there is none to
 * read: outside a git repository, on an unborn branch, or where git itself
 * cannot be asked. Never a refusal -- the row records what it can.
 */
/** The start commit already recorded for the session in flight that a start re-registers, or null. */
function inFlightAnchor(normalized: Record<string, unknown> | null, current: number | null, requested: number): string | null {
  if (normalized === null || current === null || requested !== current) return null;
  const recorded = sessionRecord(normalized, current)?.["startCommit"];
  return typeof recorded === "string" && recorded.trim() !== "" ? recorded : null;
}

function headCommit(repoRoot: string): string | null {
  try {
    const head = runGit(repoRoot, ["rev-parse", "HEAD"]);
    return head.code === 0 && head.stdout.trim() !== "" ? head.stdout.trim() : null;
  } catch {
    return null;
  }
}

/** The switch that lets a start merge an origin branch sharing no history with this one. */
export const MERGE_ORIGIN_FLAG = "--merge-origin";

/** The switches a person answers uncommitted changes at a start with: keep them, or undo them. */
export const COMMIT_CHANGES_FLAG = "--commit-changes";
export const UNDO_CHANGES_FLAG = "--undo-changes";

const CHANGES_WAYS_ON: readonly StartWayOn[] = [
  { way: "commit", flag: COMMIT_CHANGES_FLAG },
  { way: "undo", flag: UNDO_CHANGES_FLAG },
];
const MERGE_WAY_ON: readonly StartWayOn[] = [{ way: "merge", flag: MERGE_ORIGIN_FLAG }];

/** What a start refused over uncommitted changes says next, naming both ways through -- a person's. */
const UNCOMMITTED_CHANGES_NEXT =
  `start: next -- a person runs the same start with ${COMMIT_CHANGES_FLAG} to commit and push them, or with ` +
  `${UNDO_CHANGES_FLAG} to undo them (a copy of each file is kept outside the repository).`;

/** How session 1 names the files already in a new project, which the Start offer reads to label its commit. */
export const STARTING_POINT = "the project's starting point";

/** At session 1, files nobody committed are what the project began from, more likely than leavings. */
const STARTING_POINT_NEXT =
  `start: next -- these are likely ${STARTING_POINT}: a person runs the same start with ${COMMIT_CHANGES_FLAG} ` +
  `to commit them as ${STARTING_POINT}, or with ${UNDO_CHANGES_FLAG} to undo them (a copy of each file is kept ` +
  "outside the repository).";

/**
 * The refusal an engine meets at either answer. On 2026-10-02 an engine
 * answered `--commit-changes` at a start and a cancelled session's
 * never-verified skeleton landed on the trunk; the answer is the person's.
 */
function changesAnswerRefusal(flag: string): string {
  return isAPersonsVerb(
    `start ${flag}`,
    "decides what becomes of a cancelled session's uncommitted work",
    `a person runs the start with ${COMMIT_CHANGES_FLAG} or ${UNDO_CHANGES_FLAG} from the Work Explorer (Start Session) or an interactive terminal of their own`,
    "Run the start with neither flag, or report the step blocked and say why",
  );
}

/**
 * Commit the changes a start refused over, as a person chose, and push them
 * where the branch tracks an upstream. Answers the refusal, or null.
 */
function commitChangesBeforeStart(repoRoot: string, number: number, paths: readonly string[]): string | null {
  const added = runGit(repoRoot, ["add", "--", ...paths]);
  if (added.code !== 0) return `git add failed: ${firstLine(added.stderr)}`;
  const message = number === 1 ? "Starting point" : `Commit changes made before session ${sessionId(number, lineOf(repoRoot))} started`;
  const committed = commitAsFramework(repoRoot, message);
  if (committed.code !== 0) return `git commit failed: ${firstLine(committed.stderr || committed.stdout)}`;
  accountForOwnCommit(repoRoot, sessionsDirFor(repoRoot));
  const upstream = runGit(repoRoot, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]);
  if (upstream.code !== 0 || heldPush(sessionsDirFor(repoRoot)) !== null) return null;
  const pushed = runGit(repoRoot, ["push"]);
  return pushed.code === 0 ? null : `the changes were committed, but git push failed: ${firstLine(pushed.stderr)}`;
}

/**
 * Undo the changes a start refused over, as a person chose: each file is
 * copied first to a folder beside this machine's catalog, then a file HEAD
 * has is restored and one it does not is removed. Answers the folder.
 */
function undoChangesBeforeStart(repoRoot: string, paths: readonly string[]): string {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const folder = join(dirname(currentCatalogPath()), "undone-changes", `${basename(repoRoot)}-${stamp}`);
  for (const path of paths) {
    const source = join(repoRoot, ...path.split("/"));
    if (!isFile(source)) continue;
    const copy = join(folder, ...path.split("/"));
    mkdirSync(dirname(copy), { recursive: true });
    copyFileSync(source, copy);
  }
  for (const path of paths) {
    if (runGit(repoRoot, ["cat-file", "-e", `HEAD:${path}`]).code === 0) {
      runGit(repoRoot, ["checkout", "HEAD", "--", path]);
    } else {
      runGit(repoRoot, ["rm", "--cached", "-q", "--ignore-unmatch", "--", path]);
      rmSync(join(repoRoot, ...path.split("/")), { force: true });
    }
  }
  return folder;
}

/**
 * Move a session number's existing run record whole to a folder outside
 * `runs/`, where no reader of `runs/` sees it. Answers the folder, or null
 * where there was no record.
 */
function supersedeRunRecord(repoRoot: string, sessionNumber: number): string | null {
  const record = sessionRunDir(repoRoot, sessionNumber);
  if (!isDirectory(record)) return null;
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const folder = join(repoRoot, ...MACHINE_DIRNAME.split("/"), "superseded-runs", `${basename(record)}-${stamp}`);
  mkdirSync(dirname(folder), { recursive: true });
  moveEntry(record, folder);
  return folder;
}

/**
 * A registration brings its checkout level with origin first, when there is
 * a clean tree to do it on, so a session starts on what the server has and
 * not on what this folder last saw -- and so the push at its end is not
 * refused over a commit the host made, which is found only after the work.
 * The rule is `reconcileWithOrigin`'s; a start adds only the clean tree.
 */
function pullBeforeStart(repoRoot: string, sessionsDir: string, allowUnrelated: boolean): OriginReconciliation {
  const status = readWorktreeStatus(repoRoot);
  if (status.error !== "") return { line: null, held: null };
  const setRel = relative(repoRoot, resolve(sessionsDir)).split("\\").join("/");
  if (materialPaths(status.text, setRel, { beforeWork: true }).length > 0) return { line: null, held: null };
  return reconcileWithOrigin(repoRoot, { allowUnrelated });
}

/** Whether a start's pull brought in a session somebody else has in flight, which was not there to ask about before it: refused here. */
function pulledInAnothersSession(sessionsDir: string, options: StartOptions): boolean {
  const name = reviewerName(repoRootFromSessionsDir(sessionsDir));
  const theirs = anothersSession(sessionsDir, name);
  if (theirs === null || name === null) return false;
  const question = anothersSessionRefusal(theirs, name);
  refuseStart(question.typed, options.answer, LINE_WAYS_ON, question.asked);
  return true;
}

/** The refusal for an origin branch that shares no history with this one and holds real files. */
export function originHoldsWorkRefusal(held: { readonly remote: string; readonly files: readonly string[] }): string {
  const shown = held.files.slice(0, 10).join(", ");
  return (
    `${held.remote} shares no history with this checkout and holds ${held.files.length} file(s) it has never had: ` +
    `${shown}${held.files.length > 10 ? ", and more" : ""}. That is more than a host's starter files, so it may ` +
    "be work -- yours or someone else's -- and nothing was merged or registered. To merge it into this branch " +
    "(where a file is on both sides, this checkout's copy is kept) and start, run the same start with " +
    `${MERGE_ORIGIN_FLAG}.`
  );
}

/**
 * One line when the origin does not answer as a git remote. A repository
 * provisioned from a hosting page can carry the page's address instead of
 * the clone's, and nothing else meets it before the land's push -- after the
 * work. Never a refusal: the work can be done without the remote, and the
 * push says the same at the land.
 */
function remoteUnansweredLine(repoRoot: string): string | null {
  const url = runGit(repoRoot, ["remote", "get-url", "origin"]);
  if (url.code !== 0 || url.stdout.trim() === "") return null;
  const answered = runGit(repoRoot, ["ls-remote", "--heads", "origin"], {
    // A credential prompt would hold the start open on a question nobody sees.
    env: { GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "never" },
    timeoutMs: 15_000,
  });
  if (answered.code === 0) return null;
  return (
    `start: origin (${url.stdout.trim()}) did not answer as a git remote (${firstLine(answered.stderr)}); ` +
    "the push at the end of this session fails the same way until it does: " +
    "git remote set-url origin <the repository's clone URL>"
  );
}

/**
 * The effort and context size an author on this engine and model is launched
 * with: what `asked` names on this call, else what this checkout or this
 * machine chose, and what of it the launch can use. The one reading the
 * start records, the launch passes and `configure` warns from.
 */
export function authorDials(
  root: string | null,
  engine: string | null,
  model: string | null,
  asked: Readonly<Partial<Record<AuthorDial, string | null>>> = {},
): Readonly<Record<AuthorDial, DialUse>> {
  const chosen = (dial: AuthorDial): string => explainAuthorDial(dial, asked[dial], root).transport;
  return dialsOf(engine, model, { effort: chosen("effort"), contextSize: chosen("contextSize") });
}

/** What the seat's list says `model` takes, for an engine whose values are the model's own. */
export function listedDials(engine: string | null, model: string | null): ModelDials | null {
  return engine === "copilot" ? (seatBlock()?.models.find((entry) => entry.id === model) ?? null) : null;
}

function dialsOf(
  engine: string | null,
  model: string | null,
  chosen: Readonly<Partial<Record<AuthorDial, string | null>>>,
): Readonly<Record<AuthorDial, DialUse>> {
  const listed = listedDials(engine, model);
  const use = (dial: AuthorDial): DialUse => useDial(engine, dial, listed, chosen[dial] ?? null);
  return { effort: use("effort"), contextSize: use("contextSize") };
}

/** Who carries the session in flight, as its record says; null with none in flight. */
export function authorInFlight(sessionsDir: string): Record<string, unknown> | null {
  const state = readSessionState(sessionsDir);
  const current = state?.["currentSession"];
  return state !== null && typeof current === "number" ? currentAuthor(sessionRecord(state, current)) : null;
}

/**
 * `authorDials` for a session's launch: a session in flight keeps what its
 * start recorded, whatever this checkout has chosen since for the next one.
 */
export function launchDials(
  sessionsDir: string,
  engine: string,
  model: string | null,
  asked: Readonly<Partial<Record<AuthorDial, string | null>>> = {},
): Readonly<Record<AuthorDial, DialUse>> {
  const author = authorInFlight(sessionsDir);
  if (statedField(author, "engine") !== engine || statedField(author, "effortUsed") === "") {
    return authorDials(repoRootFromSessionsDir(sessionsDir), engine, model, asked);
  }
  return dialsOf(engine, model, {
    effort: asked.effort || statedField(author, "effort"),
    contextSize: asked.contextSize || statedField(author, "contextSize"),
  });
}

/** The values alone, as a launch takes them. */
export function dialsInUse(dials: Readonly<Record<AuthorDial, DialUse>>): DialsInUse {
  return { effort: dials.effort.used, contextSize: dials.contextSize.used };
}

/** Who authors and with what, as a session's opening line names it. */
function authoredBy(engine: string, model: string | null, dials: Readonly<Record<AuthorDial, DialUse>>): string {
  return [
    `${engine} on ${model ?? "the engine's default model"}`,
    ...AUTHOR_DIALS.map((dial) => `${DIAL_WORDS[dial]} ${dials[dial].used ?? ENGINE_DEFAULT}`),
  ].join(", ");
}

/** One line for each choice the launch leaves out, said before work begins. */
function leftOutLines(verb: string, dials: Readonly<Record<AuthorDial, DialUse>>): string {
  return AUTHOR_DIALS.filter((dial) => dials[dial].leftOut !== null)
    .map(
      (dial) =>
        `${verb}: ${DIAL_WORDS[dial]} '${dials[dial].asked}' is left out -- ${dials[dial].leftOut}; the engine's default is used.\n`,
    )
    .join("");
}

/** Who is working, as the four fields the orchestrator block carries. */
export interface OrchestratorIdentity {
  readonly engine: string;
  readonly provider: string | null;
  readonly model: string | null;
  readonly effort: string | null;
}

/**
 * The identity a session record answers with: the author carrying it now,
 * which is the last handover where a person handed it over, else the
 * orchestrator block. Null when it has none.
 */
function recordedIdentity(
  recorded: Record<string, unknown> | null,
): Record<string, unknown> | null {
  return currentAuthor(recorded);
}

/** One field of a recorded block as a trimmed string, or "" when unstated. */
function statedField(block: Record<string, unknown> | null, field: string): string {
  const value = block?.[field];
  return typeof value === "string" ? value.trim() : "";
}

/**
 * How the identity being asked for differs from the one on the record, in
 * words, or null when it does not.
 *
 * Only the three that name WHO worked: engine, provider, model. `effort` is
 * a dial on the same worker and is deliberately not here -- refusing a
 * resumed session because a reasoning effort was omitted would make the
 * guard fire on the ordinary case it exists to allow.
 *
 * An absent value on either side is "not stated" rather than a difference,
 * so a call that omits `--model` continues a session that recorded one.
 * What is refused is a value that CONTRADICTS the record. What an omission
 * then MEANS is `carryForward`'s to say, and the two are written together
 * because letting an omission through without preserving it is how the
 * guard came to permit the erasure it was written to prevent.
 */
export function identityClash(
  recorded: Record<string, unknown> | null,
  asking: OrchestratorIdentity,
): string | null {
  const block = recordedIdentity(recorded);
  if (block === null) return null;
  const asked: ReadonlyArray<readonly [string, string | null]> = [
    ["engine", asking.engine],
    ["provider", asking.provider],
    ["model", asking.model],
  ];
  for (const [field, value] of asked) {
    const want = typeof value === "string" ? value.trim() : "";
    const have = statedField(block, field);
    if (want === "" || have === "" || want === have) continue;
    return `it was registered with ${field} '${have}', not '${want}'`;
  }
  return null;
}

/**
 * The identity to register with: what the call stated, and what the record
 * already holds wherever the call stated nothing.
 *
 * Called only after `identityClash` returned null, so there is nothing to
 * choose between -- every field either agrees or was left unsaid, and an
 * unsaid one keeps what the session was registered with. `effort` travels
 * here too even though the guard ignores it: a dial the call does not
 * mention is a dial nobody asked to change.
 */
export function carryForward(
  recorded: Record<string, unknown> | null,
  asking: OrchestratorIdentity,
): OrchestratorIdentity {
  const block = recordedIdentity(recorded);
  if (block === null) return asking;
  const keep = (value: string | null, field: string): string | null => {
    const stated = typeof value === "string" ? value.trim() : "";
    return stated !== "" ? stated : statedField(block, field) || null;
  };
  return {
    engine: keep(asking.engine, "engine") ?? asking.engine,
    provider: keep(asking.provider, "provider"),
    model: keep(asking.model, "model"),
    effort: keep(asking.effort, "effort"),
  };
}

/** What the record says about the sequence a `start` is asking to join. */
export interface SequenceFacts {
  /** The session in flight, or null. */
  readonly current: number | null;
  /** Every closed session, ascending. */
  readonly completed: readonly number[];
  /** Every cancelled session. */
  readonly cancelled: ReadonlySet<number>;
  /** The number the caller named, or null to take the next one. */
  readonly requested: number | null;
  /** The line the sequence is of, or null for the main one. */
  readonly line?: string | null;
}

/**
 * Which session a `start` means, and whether it may have it.
 *
 * A cancelled session is settled work, not a hole in the sequence: the next
 * session steps over it, and "next" is the first one still available to run
 * rather than one past the highest closed number. The three refusals are the
 * boundary triad -- a session already in flight, one already closed, and one
 * that is not the next in sequence -- plus the cancelled one, which is
 * refused with the verb that would undo it rather than silently erasing the
 * reason somebody recorded.
 */
export function judgeStartBoundary(
  facts: SequenceFacts,
): { readonly requested: number } & BoundaryRuling {
  const nextAvailable = (after: number): number => {
    let candidate = after;
    while (facts.cancelled.has(candidate)) candidate += 1;
    return candidate;
  };
  const expected = nextAvailable(
    facts.completed.length > 0 ? Math.max(...facts.completed) + 1 : 1,
  );
  const requested =
    facts.requested ?? (facts.current !== null ? facts.current : expected);
  const closed = `completedSessions=[${facts.completed.join(", ")}]`;
  const refuse = (refusal: string): { requested: number } & BoundaryRuling => ({
    requested,
    refusal,
    exitCode: EXIT_BOUNDARY,
  });

  if (facts.current !== null && requested !== facts.current) {
    return refuse(
      `refused -- session ${sessionDisplayNumber(facts.current, facts.line)} is still in ` +
        `flight (${closed}). Close session ` +
        `${sessionDisplayNumber(facts.current, facts.line)} before starting session ` +
        `${sessionDisplayNumber(requested, facts.line)}.`,
    );
  }
  if (facts.completed.includes(requested)) {
    return refuse(
      underRule(8, `refused -- session ${sessionDisplayNumber(requested, facts.line)} is already ` +
        `closed (${closed}). Sessions are never re-opened.`),
    );
  }
  if (facts.cancelled.has(requested)) {
    return refuse(
      underRule(9, `refused -- session ${sessionDisplayNumber(requested, facts.line)} is cancelled. ` +
        "Starting it would erase the cancellation and the reason for it; " +
        `restore it first: \`dabbler session restore ${requested}\``),
    );
  }
  if (facts.current === null && requested !== expected) {
    return refuse(
      underRule(1, `refused -- session ${sessionDisplayNumber(requested, facts.line)} is not the next ` +
        `sequential session (expected ${expected}; ${closed}). Close the ` +
        "intervening sessions first."),
    );
  }
  return { requested, refusal: null, exitCode: EXIT_OK };
}

/** The rows of a state file, as the card rules read them. */
function sessionRows(raw: Record<string, unknown> | null): Record<string, unknown>[] {
  return Array.isArray(raw?.["sessions"]) ? raw["sessions"].filter(isRecord) : [];
}

/**
 * Why no session starts past an earlier session's cards, or null. A session
 * starts past none that a person has yet to decide; a release, past none that
 * is open at all, because it publishes the branch the held work is on.
 */
export function judgeCardsAtStart(
  rows: readonly Record<string, unknown>[],
  requested: number,
  releasing: string | null,
  line: string | null = null,
): string | null {
  const earlier = (item: { readonly session: number }): boolean => item.session !== requested;
  const owed = undecidedCards(rows).filter(earlier).length;
  if (owed > 0) {
    return (
      underRule(9, `${heldBy(rows, null, line)}, and no session starts past an undecided card. A person decides ` +
      `${owed === 1 ? "it" : "them"} ${DECIDE_WHERE}. Then start session ${sessionDisplayNumber(requested, line)}.`)
    );
  }
  if (releasing !== null && openCards(rows).some(earlier)) {
    return underRule(10, `${heldBy(rows, null, line)}, and nothing is released over held work: session ${sessionDisplayNumber(requested, line)} releases ${releasing}.`);
  }
  return null;
}

/**
 * Put a card on each closed session release `number` would publish though no
 * review accepted it, so a person decides it where they decide every other
 * one. Its verdict stays as it closed. True when a card was added.
 */
export function cardUnacceptedWork(sessionsDir: string, number: number): boolean {
  const raw = readRawSessionState(sessionsDir);
  if (raw === null) return false;
  const root = repoRootFromSessionsDir(sessionsDir);
  const state = onDiskState(raw);
  const rows = sessionRows(state);
  const lastPublished = Math.max(
    0,
    ...rows
      .map((row) => Number(row["number"]))
      .filter((n) => n < number && readPackaging(root, n).some((run) => run["outcome"] === OUTCOME_PUBLISHED)),
  );
  const unaccepted = rows.filter((row) => {
    const n = Number(row["number"]);
    if (n <= lastPublished || n >= number || row["status"] !== STATUS_COMPLETE || cardsOf(row).length > 0) return false;
    const verdict = row["verificationVerdict"] ?? null;
    // A session that changed nothing has no verdict and nothing to accept.
    return verdict === null ? row["noChange"] !== true : !verdictIsAccepted(verdict);
  });
  if (unaccepted.length === 0) return false;
  for (const row of unaccepted) {
    const n = Number(row["number"]);
    const found = standingFindings(readRounds(root, n).at(-1)).map((finding) => String(finding["description"] ?? "").split("\n")[0]);
    const card: Card = {
      id: `s${n}-release`,
      question: `May the work of session ${sessionDisplayNumber(n, lineOfSessionsDir(sessionsDir))} be released, though no review accepted it?`,
      plan: "",
      concern:
        `The session closed with ${String(row["verificationVerdict"] ?? "no verdict")}.` +
        (found.length > 0 ? ` Its last review found: ${found.join("; ")}` : ""),
      reason: `Session ${sessionDisplayNumber(number, lineOfSessionsDir(sessionsDir))} is a release, and it publishes everything closed since the last one.`,
      where: [],
    };
    row["cards"] = [card];
  }
  validateAndWriteState(sessionsDir, state);
  return true;
}

/**
 * The commits made outside a session, as a fresh start finds them once origin
 * has been pulled, and says. It refuses nothing: they are one item a person
 * decides.
 */
function outsideCommitsAtStart(sessionsDir: string): { readonly record: OutsideCommits | null; readonly unread: string | null } {
  const before = outsideCommitsOf(readRawSessionState(sessionsDir));
  const repoRoot = repoRootFromSessionsDir(sessionsDir);
  const head = headCommit(repoRoot);
  if (head === null) return { record: before, unread: null };
  const looked = lookForOutsideCommits(repoRoot, sessionsDir, before, head);
  if (looked.unread !== null) {
    writeOut(`start: the commits since the last start could not be read (${firstLine(looked.unread)}), so any made outside a session is not listed yet. The next start reads them again.\n`);
  }
  for (const item of (looked.record.accepted ?? []).slice(before?.accepted?.length ?? 0)) {
    writeOut(
      `start: ${item.commit.slice(0, 7)} brought ${item.sessions.join(", ")}, which a reviewer passed: ` +
        (item.as === "commit" ? "its record names this commit.\n" : "a squash, so the record shows only that the passed sessions arrived with the code.\n"),
    );
  }
  const found = looked.record.commits.slice(before?.commits.length ?? 0);
  if (found.length > 0) {
    const one = found.length === 1;
    const bypassed = bypassedSessions(found);
    writeOut(
      (bypassed.length === 0
        ? `start: ${found.length} commit${one ? " was" : "s were"} made outside a session since the last start, and no review has read ${one ? "it" : "them"}. `
        : `start: ${countedOutside(found)} ${one ? "has" : "have"} arrived since the last start (${bypassed.join("; ")}). `) +
        `A person decides ${DECIDE_WHERE}. This start goes on.\n`,
    );
  }
  return looked;
}

/** How many names a refusal spells before it stops being readable. */
const NAMES_IN_A_START_REFUSAL = 12;

function offeredNames(candidates: readonly string[]): string {
  if (candidates.length === 0) return "It offers none.";
  const shown = [...candidates].sort().slice(0, NAMES_IN_A_START_REFUSAL);
  const rest = candidates.length - shown.length;
  return `It offers ${candidates.length}: ${shown.join(", ")}${rest > 0 ? `, and ${rest} more` : ""}.`;
}

/**
 * Why a model somebody CHOSE cannot fill the role they chose it for, or null.
 *
 * **`options` filters a list and enforces nothing.** Both files a choice
 * lives in -- this checkout's `.vscode/settings.json` and the user-level
 * `preferences.json` -- are text an operator can type into, and a pane is
 * not in the loop when `dabbler session start` is typed in a terminal. So
 * the boundary before anything is billed asks once more.
 *
 * It asks through `configurationNode`, which is the reading every other
 * surface uses: which models an engine's CLI can be launched on, which a
 * reviewing vehicle lists, and the one rule that a reviewer may not be the
 * author are all applied there, once. Restating any of them here would be
 * the second copy this block of sessions exists to delete -- and a second
 * copy that disagreed would refuse at the start a choice the pane had just
 * offered.
 *
 * **Only a value somebody chose is held to this.** A first-run machine with
 * no seat, no keys and nothing selected is not refused: refusing it would
 * refuse the setup that fixes it. A role with no selection resolves by
 * preference order, and a preference order that resolves to nothing is a
 * machine that is not set up yet rather than a configuration that is wrong.
 */
export function configuredModelRefusal(
  checkout: string,
  /** The authoring model this call resolved: typed, or this checkout's setting. */
  authoringModel: string | null,
  /**
   * The engine being registered.
   *
   * Named, because nothing on disk says so until this call has written it --
   * and the authoring list is the ENGINE's. Reading the machine's vehicle
   * instead refused a good model on a machine whose seat had never been read.
   */
  engine: string | null = null,
  /**
   * What THIS start names for its reviewers and their vehicle, where it names
   * any. They are what the session will be reviewed by, so they are what is
   * judged: held to the repository's saved reviewer instead, a start that
   * named a good one was refused for a choice it does not use.
   */
  named: {
    readonly reviewerTransport?: string | null;
    readonly reviewers?: Readonly<Record<string, string | null | undefined>>;
  } = {},
): string | null {
  const configuration = configurationNode(checkout, {
    engine,
    reviewerTransport: named.reviewerTransport ?? null,
    reviewers: named.reviewers ?? {},
    // The model THIS CALL names, so the reviewing roles are measured against
    // the author of the session about to begin rather than against whatever
    // the checkout had configured. Without it, naming the Primary Reviewer's
    // own model on `session start --model` went through.
    authoringModel,
  }) as Record<string, unknown>;
  if (typeof configuration["unavailable"] === "string") return null;
  const roleOf = (key: string): Record<string, unknown> | null => {
    const value = configuration[key];
    return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
  };
  const modelsOf = (role: Record<string, unknown> | null): string[] =>
    Array.isArray(role?.["candidates"])
      ? (role?.["candidates"] as Record<string, unknown>[]).map((row) => String(row["model"]))
      : [];
  /**
   * One chosen model against what its role can be.
   *
   * **It refuses on knowledge and never on the absence of it.** An empty
   * list is a reading that says "I do not know what this machine offers" --
   * a seat that has never answered, a provider with no key, a CLI whose
   * catalog cannot be enumerated -- and every one of those is an ordinary
   * machine that has not been set up yet rather than a configuration that is
   * wrong. Refusing there would refuse the operator who typed the right
   * model on a machine that simply has not run a free refresh, and the CLI
   * itself refuses an id it does not know before anything is billed anyway.
   *
   * The alias FLOOR is the same case wearing a list: three names offered so
   * a pane is not empty, on a machine that by definition does not know what
   * its CLI accepts.
   */
  /** Which of the three reasons keeps a chosen model off a role's list. */
  const isTheAuthor = (role: Record<string, unknown>, chosen: string): boolean => {
    const author = roleOf("authoring")?.["chosen"] as Record<string, unknown> | null | undefined;
    return (
      role !== roleOf("authoring") &&
      typeof author?.["model"] === "string" &&
      normalizeModelToken(author["model"]) === normalizeModelToken(chosen)
    );
  };
  const notACandidate = (role: Record<string, unknown>, chosen: string): string => {
    const withheld = Array.isArray(role["withheld"]) ? modelsOf({ candidates: role["withheld"] }) : [];
    if (isTheAuthor(role, chosen)) {
      return "it is the authoring model itself, and a reviewer is never from the author's vendor";
    }
    if (withheld.includes(chosen)) return "its vendor no longer serves it";
    if (listedWithoutVendor(chosen)) return LISTED_WITHOUT_VENDOR;
    const vehicle = (role["vehicle"] as Record<string, unknown> | undefined)?.["chosen"];
    return typeof vehicle === "string"
      ? `the '${vehicle}' vehicle does not list it`
      : "the list it is read from does not name it";
  };
  const held = (
    role: Record<string, unknown> | null,
    chosen: string | null,
    what: string,
    where: string,
    fix: string,
  ): string | null => {
    if (chosen === null || chosen.trim() === "" || role === null) return null;
    if (role["enumeration"] === ENUMERATION_CLI_ALIASES) return null;
    const candidates = modelsOf(role);
    // By the normalized token, as the pane, `configuration explain` and the
    // dispatch all read it: a vendor's dated id and a seat's own name for the
    // same model are one model, and a start that alone held them apart
    // refused a choice every other surface had accepted.
    const token = normalizeModelToken(chosen);
    if (candidates.length === 0 || candidates.some((listed) => normalizeModelToken(listed) === token)) return null;
    const words =
      `${what} is set to '${chosen}', which is not one it can be: ${notACandidate(role, chosen)}. ` +
      `${offeredNames(candidates)} It was chosen in ${where}; ${fix} changes ` +
      "it, and `dabbler configuration options` lists what this machine may " +
      "choose. Nothing was started and nothing was billed.";
    return isTheAuthor(role, chosen) ? underRule(2, words) : words;
  };
  const authoring = roleOf("authoring");
  // The authoring model only where it is a CHOICE. A session in flight
  // declared its own at `session start` and the ledger has carried it since;
  // re-judging a recorded identity here would refuse a continuation over a
  // catalog that moved after the session began.
  // A name the engine's CLI always accepts is never held to the catalog's
  // list: `sonnet` is not an enumerated id, and `claude` takes it anyway.
  //
  // Where it was chosen is the saved layer that holds this very model, and
  // this call where none does. Said as "this checkout's settings, or on this
  // call" for all three, it sent a person whose repository names no model to
  // a file that repository does not have.
  const saved = explainAuthoringModel(null, checkout, engine);
  const savedHere = saved.transport !== "" && saved.transport === (authoringModel ?? "").trim();
  const [chosenIn, changedBy] = !savedHere
    ? ["`--model` on this call", "naming another with `--model <id>`"]
    : saved.decidedBy === AUTHORING_MODEL_SOURCE_PREFERENCES
      ? [
          "`preferences.json` (`authoring_model`), this machine's default, which applies here because this " +
            "repository names none",
          "`dabbler configure --authoring-model <id>` for this repository alone, or the same with `--mine` for " +
            "the default itself,",
        ]
      : [
          "this checkout's `.vscode/settings.json` (`dabbler.authoringModel`)",
          "`dabbler configure --authoring-model <id>`",
        ];
  const authoringRefusal =
    authoring?.["declaredAtStart"] === true || engineAliases(engine).includes(authoringModel ?? "")
      ? null
      : held(authoring, authoringModel, "The authoring model", chosenIn, changedBy);
  if (authoringRefusal !== null) return authoringRefusal;
  // Each reviewing role against ITS OWN list, on the shared reviewing
  // vehicle. `selected` is what a person chose and is the only thing held to
  // this: a role resolving by preference order is not a choice anybody made.
  //
  // The one rule -- a reviewer may not be the author -- is applied inside
  // that reading, so a selection equal to the author is simply not among
  // the candidates and lands here with the rest.
  for (const [key, what, flag] of [
    ["primaryReviewer", "The Primary Reviewer's model", "--reviewer-model"],
    ["auxiliaryReviewer", "The Auxiliary Reviewer's model", "--auxiliary-model"],
  ] as const) {
    const role = roleOf(key);
    const selected = role?.["selected"];
    // Where it WAS chosen, in the reading's own words: this start, this
    // checkout's settings, or the machine's default. It said the machine's
    // for all three, and sent a person to a file that did not hold it.
    const chosenIn = typeof role?.["selectedBy"] === "string" ? (role["selectedBy"] as string) : "a configured layer";
    const refusal = held(
      role,
      typeof selected === "string" ? selected : null,
      what,
      chosenIn,
      chosenIn.startsWith("this session's start")
        ? `naming another with \`${flag} <id>\` on this start`
        : `\`dabbler configure ${flag} <id>\``,
    );
    if (refusal !== null) return refusal;
  }
  return null;
}

/** What a session start found about the vehicles this session uses. */
export interface SessionUse {
  readonly refusal: string | null;
  readonly warnings: readonly string[];
}

/** A reviewing role's ladder on `transport`, or nothing on a vehicle that has none to climb. */
function reviewerLadder(
  config: RouterConfig,
  transport: string,
): (role: string, without: readonly string[]) => ReadonlyArray<{ readonly provider: string; readonly model_id: string }> {
  return (role, without) =>
    transport === TRANSPORT_API
      ? apiLadder(config, role, "session-verification", without)
      : transport === TRANSPORT_COPILOT_CLI
        ? // Null is a seat never read, which the ladder tells from a seat that lists nothing.
          seatLadder(config, seatModels(), role, without)
        : [];
}

/**
 * Whether the Primary Reviewer has a candidate outside the author's provider
 * on the reviewing vehicle as resolved, asked through the round's own ladder.
 *
 * Chosen or built-in default alike: an unreachable reviewer found at the
 * round leaves a person mid-session looking for an alternative. A credential
 * reference that names nothing, on a provider the vehicle would call, is
 * named in the refusal where it leaves no candidate and returned as a
 * warning where it does not.
 */
export function reviewingVehicleRefusal(
  config: RouterConfig,
  checkout: string,
  authorProvider: string,
): SessionUse {
  const reading = explainReviewingTransport(config, null, checkout);
  const exclude = [authorProvider];
  const credentials = reading.transport === TRANSPORT_API ? credentialStops(config, exclude) : [];
  const ladder = reviewerLadder(config, reading.transport);
  let judging = "the Primary Reviewer";
  try {
    const primary = ladder(ROLE_PRIMARY_REVIEWER, exclude);
    // **An auxiliary THIS start named is judged here, not at a dispute.** It
    // is never the author's vendor and never the primary's, and a session
    // started with an author and a primary of its own routinely lands on the
    // saved auxiliary's vendor -- so the one who named it is told now, while
    // they can still name another. One nobody named is judged at the dispute,
    // as it always was: a start cannot know what a round will fall to.
    if (sessionReviewerOf(config, ROLE_AUXILIARY_REVIEWER) !== null) {
      judging = "the Auxiliary Reviewer";
      ladder(ROLE_AUXILIARY_REVIEWER, [...exclude, ...(primary[0] ? [primary[0].provider] : [])]);
    }
  } catch (error) {
    if (!(error instanceof NoCandidateError)) throw error;
    const chose =
      reading.decidedBy === null ||
      reading.decidedBy === TRANSPORT_SOURCE_CONFIG ||
      reading.decidedBy === REVIEWING_TRANSPORT_KEY
        ? "is the built-in default"
        : `was set by ${reading.decidedBy}`;
    // The ladder's message already carries the ways forward its cause has.
    // Only what fixes that same cause is added: another vehicle helps a model
    // no list holds or a key this machine lacks, never a vendor conflict,
    // and an unread seat also needs signing in.
    const others = transportPresence(config)
      .filter((entry) => entry.present && entry.transport !== reading.transport)
      .map((entry) => `'${entry.transport}'`);
    const elsewhere =
      "`dabbler configure --reviewer-transport <vehicle>` moves the review to " +
      (others.length > 0 ? `${prose(others)}, which this machine has` : "a vehicle this machine has");
    const forward =
      error.stopCause === CAUSE_UNREAD && reading.transport === TRANSPORT_COPILOT_CLI
        ? ["`copilot login` signs the seat in where it is not"]
        : error.stopCause === CAUSE_NO_KEY || error.stopCause === CAUSE_NOT_LISTED
          ? [elsewhere]
          : [];
    const words =
      `${judging} cannot be reached on the reviewing vehicle ` +
      `'${reading.transport}', which ${chose}, outside the author's provider ` +
      `(${authorProvider})${judging === "the Auxiliary Reviewer" ? " and the Primary Reviewer's" : ""}: ${error.message}` +
      (credentials.length > 0 ? ` ${credentials.join(" ")}` : "") +
      (forward.length > 0 ? ` Also: ${forward.join("; ")}.` : "");
    // Only a vendor conflict is the rule's: a list nobody read, a key this
    // machine lacks and a model no list names are things that did not work.
    return { refusal: error.stopCause === CAUSE_VENDOR_CONFLICT ? underRule(2, words) : words, warnings: [] };
  }
  return { refusal: null, warnings: credentials };
}

/**
 * What `session start` holds a session to: a key pasted into a setting on
 * any provider, the authoring engine's CLI, and the reviewing vehicle.
 */
export function assessSessionUse(
  config: RouterConfig,
  checkout: string,
  engine: string,
  authorProvider: string,
  env: Readonly<Record<string, string | undefined>> = process.env,
): SessionUse {
  const pasted = pastedKeyRefusal(config);
  if (pasted !== null) return { refusal: pasted, warnings: [] };
  const installation = installedEngines(env).engines.find((entry) => entry.engine === engine);
  if (installation !== undefined && installation.path === null) {
    return {
      refusal:
        `the engine '${engine}' runs through \`${installation.program}\`, which is ` +
        "not on this machine's PATH, so nothing could author this session. " +
        "Install it, or start the session with an engine this machine has.",
      warnings: [],
    };
  }
  return reviewingVehicleRefusal(config, checkout, authorProvider);
}

let sessionUseReading: typeof assessSessionUse = assessSessionUse;

/** Where a suite stands in for this machine's engines, keys and seat; null restores it. */
export function setSessionUseReading(reading: typeof assessSessionUse | null): void {
  sessionUseReading = reading ?? assessSessionUse;
}

/** What a release session's start is judged on, read from the repository. */
export interface ReleaseFacts {
  /** A `packaging:` block is declared: a pack, or a tag release. */
  readonly packagingDeclared: boolean;
  /**
   * What the version file says, where the version is kept in one; null where
   * it is not. `version` is the one every manifest agrees on, or null with
   * `reason`; `declared` is what the file itself declares.
   */
  readonly versionFile: {
    readonly path: string;
    readonly version: string | null;
    readonly reason: string;
    readonly declared: string | null;
  } | null;
  /** What the declared pack did, run into scratch; null where nothing was rehearsed. */
  readonly rehearsal: { readonly passed: boolean; readonly tail: string; readonly log: string } | null;
}

/** Where a release start keeps the whole output of the pack it rehearsed, repository-relative. */
export const RELEASE_REHEARSAL_LOG = ".dabbler/release-rehearsal.log";

/** How many of the pack's last lines a refused start shows. */
const REHEARSAL_TAIL_LINES = 15;

/**
 * Why session `number`, a release of `version`, cannot start, with its way
 * forward -- or null. Three questions and no fourth: the pack is run, and
 * nothing here probes a feed or a credential, which only a real push can
 * answer.
 */
export function judgeReleasePreflight(number: number, version: string, facts: ReleaseFacts): string | null {
  const shown = sessionDisplayNumber(number);
  if (!facts.packagingDeclared) {
    return (
      `session ${shown} releases ${version}, and dabbler.yaml declares no \`packaging:\` block, so there ` +
      "is nothing to publish with. Plan a packaging session before it -- one whose whole job is the " +
      "block -- and start this release after that session closes."
    );
  }
  const file = facts.versionFile;
  if (file !== null && file.version !== version && !releaseStampOwed(file, version)) {
    if (file.declared === null) {
      return (
        `${file.path} does not say a version this release can use: ${file.reason}. Session ${shown} releases ` +
        `${version}: correct ${file.path}, or change the version in the heading.`
      );
    }
    if (file.declared !== version) {
      return (
        `${file.path} says ${file.declared}, and session ${shown} releases ${version}, which is not newer. A ` +
        "release stamps only a later version than the one it finds: change the version in the heading."
      );
    }
    return `session ${shown} releases ${version}, and ${file.reason}.`;
  }
  const rehearsal = facts.rehearsal;
  if (rehearsal !== null && !rehearsal.passed) {
    return (
      `session ${shown} releases ${version}, and the declared pack failed when it was rehearsed, so the release ` +
      `would fail at its publish. Nothing was registered. The pack's last lines:\n${rehearsal.tail}\n` +
      `Its whole output is in ${rehearsal.log}. Plan a session before session ${shown} that fixes the pack.`
    );
  }
  return null;
}

/**
 * Run the declared pack into scratch, its whole output kept in
 * `RELEASE_REHEARSAL_LOG`. Null for a tag release, which runs no pack.
 */
export function rehearseRelease(sessionsDir: string, version: string): ReleaseFacts["rehearsal"] {
  const root = repoRootFromSessionsDir(sessionsDir);
  if (loadTagRelease(loadConfig(undefined, root), null) !== null) return null;
  const rehearsal = rehearsePack(sessionsDir, { version });
  const output = rehearsal.step?.output.trimEnd() ?? "";
  const said = [rehearsal.step?.command ?? "", output, rehearsal.reason].filter((part) => part !== "");
  mkdirSync(join(root, ".dabbler"), { recursive: true });
  writeFileSync(join(root, RELEASE_REHEARSAL_LOG), said.join("\n") + "\n", "utf8");
  const tail = [...output.split(/\r?\n/).slice(-REHEARSAL_TAIL_LINES), rehearsal.reason].filter((line) => line !== "");
  return { passed: rehearsalPassed(rehearsal), tail: tail.join("\n"), log: RELEASE_REHEARSAL_LOG };
}

/** Read the facts a release session's start is judged on. */
export function readReleaseFacts(sessionsDir: string): ReleaseFacts {
  const root = repoRootFromSessionsDir(sessionsDir);
  const config = loadConfig(undefined, root);
  const tag = loadTagRelease(config, null);
  const packagingDeclared = tag !== null || loadDeclaration(config, null) !== null;
  let versionFile: ReleaseFacts["versionFile"] = null;
  const declared = canonicalVersion(root);
  if (tag !== null) {
    const agreed = releaseVersion(root);
    versionFile = { path: "version.json", version: agreed.version, reason: agreed.reason, declared };
  } else if (existsSync(join(root, "version.json"))) {
    versionFile = { path: "version.json", version: declared, reason: "it declares no x.y.z version", declared };
  }
  return { packagingDeclared, versionFile, rehearsal: null };
}

/** The version file is older than the release, so the release stamps it before anything runs. */
export function releaseStampOwed(file: NonNullable<ReleaseFacts["versionFile"]>, version: string): boolean {
  return file.declared !== null && isNewerVersion(version, file.declared);
}

/**
 * The refusal a release session's start meets, or null; an unreadable fact
 * is a refusal in its own words. A version file older than the release is
 * stamped once the cheap questions pass, and the pack, the one expensive
 * question, is rehearsed on the stamped tree only once the others pass.
 */
export function releasePreflight(sessionsDir: string, number: number, version: string): string | null {
  try {
    // The stamp is committed and pushed, so this is asked before it.
    const held = heldPush(sessionsDir);
    if (held !== null) return underRule(10, `${held}, and nothing is released over held work: session ${sessionDisplayNumber(number, lineOfSessionsDir(sessionsDir))} releases ${version}`);
    let facts = readReleaseFacts(sessionsDir);
    const refused = judgeReleasePreflight(number, version, facts);
    if (refused !== null) return refused;
    if (facts.versionFile !== null && releaseStampOwed(facts.versionFile, version)) {
      const was = facts.versionFile.declared;
      const failed = stampRelease(repoRootFromSessionsDir(sessionsDir), version, nowIso().slice(0, 10));
      if (failed !== null) return `session ${sessionDisplayNumber(number, lineOfSessionsDir(sessionsDir))} releases ${version}, and its stamp did not finish: ${failed}`;
      writeOut(`start: ${facts.versionFile.path} said ${was}; ${version} is stamped and committed as \`Stamp ${version}\`\n`);
      facts = readReleaseFacts(sessionsDir);
      const stale = judgeReleasePreflight(number, version, facts);
      if (stale !== null) return stale;
    }
    return judgeReleasePreflight(number, version, { ...facts, rehearsal: rehearseRelease(sessionsDir, version) });
  } catch (error) {
    return `the release could not be checked: ${error instanceof Error ? error.message : String(error)}`;
  }
}

/**
 * The session a start would register, where it is a release session: its
 * number and version. Null for an ordinary session or a start that would be
 * refused. Start Session and `session start` ask it to open no AI.
 */
export function releaseSessionToStart(
  sessionsDir: string,
  sessionNumber: number | null = null,
): { readonly number: number; readonly version: string } | null {
  const raw = readRawSessionState(sessionsDir);
  const normalized = raw ? derivedView(raw) : null;
  const boundary = judgeStartBoundary({
    current: (normalized?.["currentSession"] ?? null) as number | null,
    completed: [...completedNumbers(normalized)].sort((a, b) => a - b),
    cancelled: cancelledNumbers(normalized),
    requested: sessionNumber,
  });
  if (boundary.refusal !== null) return null;
  const version = releaseSessionVersion(sessionsDir, boundary.requested);
  return version === null ? null : { number: boundary.requested, version };
}

export { RELEASE_ENGINE };

/**
 * Register a release session: no engine, no model and no reviewer is asked
 * about, because none runs. The preflight, the clean tree and the pull are
 * asked as for any session; the caller then drives it to the close.
 */
function startRelease(
  sessionsDir: string,
  requested: number,
  version: string,
  fresh: boolean,
  options: StartOptions,
): number {
  const repoRoot = repoRootFromSessionsDir(sessionsDir);
  if (fresh) {
    const begun = materialWorktreeChanges(sessionsDir, { beforeWork: true });
    if (begun.error) {
      refuseStart(`cannot tell whether the tree is clean: ${begun.error}`, options.answer);
      return EXIT_USAGE;
    }
    if (begun.paths.length > 0) {
      refuseStart(underRule(1, `${workBegunRefusal(requested, begun.paths)} A release publishes what is committed.`), options.answer);
      return EXIT_USAGE;
    }
    const unanswered = remoteUnansweredLine(repoRoot);
    if (unanswered !== null) {
      writeOut(`${unanswered}\n`);
    } else {
      const pulled = pullBeforeStart(repoRoot, sessionsDir, options.mergeOrigin === true);
      if (pulled.held !== null) {
        refuseStart(originHoldsWorkRefusal(pulled.held), options.answer, MERGE_WAY_ON);
        return EXIT_BOUNDARY;
      }
      if (pulled.line !== null) writeOut(`start: ${pulled.line}\n`);
    }
    if (pulledInAnothersSession(sessionsDir, options)) return EXIT_BOUNDARY;
  }
  // After the pull, on the trunk the release would publish: the plan, the
  // record and the version file are read as origin left them.
  const pulledVersion = releaseSessionVersion(sessionsDir, requested);
  if (pulledVersion !== version) {
    refuseStart(
      `the session plan pulled from origin ${pulledVersion === null ? "no longer makes" : `makes`} ` +
        `session ${sessionDisplayNumber(requested, lineOfSessionsDir(sessionsDir))} ${pulledVersion === null ? "a release session" : `a release of ${pulledVersion}, not ${version}`}. Start it again.`,
      options.answer,
    );
    return EXIT_USAGE;
  }
  const { record: outsideCommits, unread } = fresh ? outsideCommitsAtStart(sessionsDir) : { record: null, unread: null };
  if (unread !== null) {
    refuseStart(
      underRule(10, `the commits since the last start could not be read, so any no session made would be released unreviewed: ${firstLine(unread)}. ` +
        `Put that right, then start session ${sessionDisplayNumber(requested, lineOfSessionsDir(sessionsDir))}.`),
      options.answer,
    );
    return EXIT_BOUNDARY;
  }
  const before = readRawSessionState(sessionsDir);
  if (outsideCommits !== null && before !== null) {
    const looked = { ...onDiskState(before), outsideCommits };
    const open = openOutsideCommits(looked);
    if (open.length > 0) {
      const bypassed = bypassedSessions(open.map((each) => each.item));
      // Written though nothing is registered, because the item is what the person decides.
      validateAndWriteState(sessionsDir, looked);
      refuseStart(
        underRule(10, `${open.length} commit${open.length === 1 ? "" : "s"}${bypassed.length === 0 ? " made outside a session" : ""} ${open.length === 1 ? "has" : "have"} not been reviewed${bypassed.length === 0 ? "" : ` and passed (${bypassed.join("; ")})`}, and session ${sessionDisplayNumber(requested, lineOfSessionsDir(sessionsDir))} ` +
          `releases ${version}. ` + (open.some((item) => item.waits === "person")
            ? `A person decides ${DECIDE_WHERE}. Then start session ${sessionDisplayNumber(requested, lineOfSessionsDir(sessionsDir))}.`
            : `The session that reviews ${open.length === 1 ? "it" : "them"} comes first.`)),
        options.answer,
      );
      return EXIT_BOUNDARY;
    }
  }
  const refused = releasePreflight(sessionsDir, requested, version);
  if (refused !== null) {
    refuseStart(refused, options.answer);
    return EXIT_USAGE;
  }
  if (fresh) {
    const superseded = supersedeRunRecord(repoRoot, requested);
    if (superseded !== null) {
      writeOut(`start: an earlier run's record for session ${sessionDisplayNumber(requested, lineOfSessionsDir(sessionsDir))} was moved to ${superseded}\n`);
    }
    registerSessionStart(sessionsDir, requested, {
      engine: RELEASE_ENGINE,
      totalSessions: options.totalSessions,
      refs: planRefs(sessionsDir, requested),
      startCommit: headCommit(repoRootFromSessionsDir(sessionsDir)),
      startedBy: reviewerName(repoRoot),
      // Looked for again: a stamp made since has moved the mark.
      outsideCommits: outsideCommitsAtStart(sessionsDir).record,
    });
  }
  if (options.answer) options.answer.session = requested;
  writeOut(
    `start: session ${sessionDisplayNumber(requested, lineOfSessionsDir(sessionsDir))} of ${SESSIONS_DIRNAME} registered: a release of ${version}.\n` +
      "Next: the framework runs the suites, publishes and closes it; no AI is asked anything.\n",
  );
  return EXIT_OK;
}

export async function start(sessionsDir: string, options: StartOptions): Promise<number> {
  // Named at the flag or left in a machine's preferences from before, a
  // retired engine is refused before anything is read or written.
  if (options.engine === "gemini") {
    refuseStart(GEMINI_RETIRED, options.answer);
    return EXIT_USAGE;
  }
  if (!isDirectory(sessionsDir)) {
    writeErr(`start: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  if (options.byEngine === true && (options.commitChanges === true || options.undoChanges === true)) {
    writeErr(`start: ${changesAnswerRefusal(options.commitChanges === true ? COMMIT_CHANGES_FLAG : UNDO_CHANGES_FLAG)}\n`);
    return EXIT_BOUNDARY;
  }
  if (options.commitChanges === true && options.undoChanges === true) {
    refuseStart(`${COMMIT_CHANGES_FLAG} and ${UNDO_CHANGES_FLAG} cannot both be given; choose one.`, options.answer);
    return EXIT_USAGE;
  }
  // Identity is resolved further down, AFTER the record has been read and
  // an omitted field has been filled from it. It used to be the first thing
  // this function did, on the ordering rule that the cheapest refusal comes
  // first -- and that ordering was wrong for the one case it most needed to
  // be right for. A Copilot seat's identity resolves only with a model, so
  // continuing a seat's session without repeating `--model` was refused
  // here for a model the record was holding the whole time. Reading the
  // record costs one file, once, and it is the difference between resolving
  // the identity being asked for and resolving the identity that exists.

  let lock: string;
  try {
    lock = acquireLockWithTimeout(sessionsDir, `start_session/${process.pid}`);
  } catch (error) {
    if (!(error instanceof LockContentionError)) throw error;
    refuseStart(`lifecycle lock contention: ${error.message}`, options.answer);
    return EXIT_LOCK_CONTENTION;
  }
  try {
    const raw = readRawSessionState(sessionsDir);
    const normalized = raw ? derivedView(raw) : null;
    const completed = [...completedNumbers(normalized)].sort((a, b) => a - b);
    const cancelled = cancelledNumbers(normalized);
    const current = (normalized?.["currentSession"] ?? null) as number | null;

    const boundary = judgeStartBoundary({
      current,
      completed,
      cancelled,
      requested: options.sessionNumber ?? null,
      line: lineOfSessionsDir(sessionsDir),
    });
    if (boundary.refusal !== null) {
      writeErr(`start: ${boundary.refusal}\n`);
      return boundary.exitCode;
    }
    const requested = boundary.requested;
    const releasing = releaseSessionVersion(sessionsDir, requested);
    const line = lineOfSessionsDir(sessionsDir);
    if (releasing !== null && line !== null) {
      refuseStart(underRule(10, `a release is run on the main line, and session ${sessionId(requested, line)} is headed as a release of ${releasing}.`), options.answer);
      return EXIT_BOUNDARY;
    }
    const carded = releasing !== null && cardUnacceptedWork(sessionsDir, requested);
    const refusedByCards = judgeCardsAtStart(
      sessionRows(carded ? readRawSessionState(sessionsDir) : raw),
      requested,
      releasing,
      lineOfSessionsDir(sessionsDir),
    );
    if (refusedByCards !== null) {
      refuseStart(refusedByCards, options.answer);
      return EXIT_BOUNDARY;
    }
    if (releasing !== null) {
      return startRelease(sessionsDir, requested, releasing, current === null || requested !== current, options);
    }

    // Re-registering the session in flight is the ordinary way a pull
    // continues -- `dabbler session start --engine ...` called a second time
    // in the same session lands here -- and under the SAME identity it is
    // silent and idempotent. Under a different one it is not a continuation
    // at all: `registerSessionStart` rewrites the orchestrator block whole,
    // so a second Start under another engine would leave the record saying
    // this session was run by an engine that ran only part of it. Nobody
    // reading the ledger afterwards could tell which half.
    // **What this checkout chose, where the call named nothing.**
    //
    // `dabbler configure --authoring-model` writes a setting, and a setting
    // no reader consumes is a control that reports success and changes
    // nothing -- the exact failure this block of sessions exists to delete.
    // A `--model` typed at this call still wins: it is what the person said
    // now, about this session.
    //
    // Not for a session already in flight: its model is on its row, and a
    // saved choice that moved since is the next session's.
    const checkout = repoRootFor(sessionsDir) ?? dirname(sessionsDir);
    const inFlight =
      current !== null && requested === current && normalized !== null ? sessionRecord(normalized, current) : null;
    let identity: OrchestratorIdentity = {
      engine: options.engine,
      provider: options.provider ?? null,
      model:
        options.model ??
        (inFlight === null ? explainAuthoringModel(null, checkout, options.engine).transport || null : null),
      effort: options.effort ?? null,
    };
    // **The reviewers and the vehicle this session is reviewed by: what this
    // call names, and for a session already in flight, what its START named.**
    // Re-registering the session in flight is the ordinary way a pull
    // continues, and it names none of them -- so an omitted one is "not
    // stated", exactly as an omitted identity field is below, and means the
    // same to the checks and to the write. Read as "none", a continuation was
    // judged on the repository's saved reviewer the session never used, and
    // then had its own erased from its row.
    const carried = (key: string, stated: string | null | undefined): string | null => {
      if (typeof stated === "string" && stated.trim() !== "") return stated.trim();
      const recorded = inFlight?.[key];
      return typeof recorded === "string" && recorded.trim() !== "" ? recorded : null;
    };
    const reviewedBy = {
      reviewerTransport: carried("reviewerTransport", options.reviewerTransport),
      reviewerModel: carried("reviewerModel", options.reviewerModel),
      auxiliaryModel: carried("auxiliaryModel", options.auxiliaryModel),
    };
    // Free, and before anything below reads the catalog: a machine that has
    // never read it would otherwise refuse a seat's model the refresh is about
    // to record, and tell the operator to run the refresh by hand.
    for (const line of await (options.refresh ?? refreshDiscovery)()) writeOut(`${line}\n`);
    // The model names its vendor, so a --provider that disagrees is a label
    // and not a contradiction: the vendor is what is compared and recorded,
    // and a continuation repeating the same flags is not refused for it.
    const vendor = resolveModelProvider(identity.model ?? (statedField(recordedIdentity(inFlight), "model") || null));
    if (vendor !== null) identity = { ...identity, provider: vendor };
    try {
      loadConfig(undefined, checkout);
      // **A MODEL somebody chose that its role cannot actually be.**
      //
      // `dabbler configuration options` filters a list; it enforces nothing,
      // and both files a choice lives in can be typed into. So the choices
      // are read once more here, at the boundary before anything is billed,
      // through the same reading every surface uses -- a second copy of any
      // of these rules is the thing this block of sessions exists to delete.
      const impossible = configuredModelRefusal(checkout, identity.model, identity.engine, {
        reviewerTransport: reviewedBy.reviewerTransport,
        reviewers: {
          [ROLE_PRIMARY_REVIEWER]: reviewedBy.reviewerModel,
          [ROLE_AUXILIARY_REVIEWER]: reviewedBy.auxiliaryModel,
        },
      });
      if (impossible !== null) {
        refuseStart(impossible, options.answer);
        return EXIT_USAGE;
      }
    } catch (error) {
      // A configuration this router cannot load is refused by every other
      // reader too, and with its own sentence. Starting a session over it
      // would put the refusal at the first round instead of here.
      refuseStart(error instanceof Error ? error.message : String(error), options.answer);
      return EXIT_USAGE;
    }
    if (current !== null && requested === current && normalized !== null) {
      const recorded = sessionRecord(normalized, current);
      const clash = identityClash(recorded, identity);
      if (clash !== null) {
        refuseStart(
          underRule(8, `session ${sessionDisplayNumber(current, lineOfSessionsDir(sessionsDir))} is in ` +
            `flight and ${clash}. Its identity is on the record and the work ` +
            "already done was done under it. Continue with the same identity, " +
            "or with none -- a session in flight needs none named -- or close " +
            "this session before starting one under another."),
          options.answer,
        );
        return EXIT_BOUNDARY;
      }
      // An omitted field is "not stated", and that has to mean the same
      // thing to the WRITE as it means to the guard above. It did not:
      // `registerSessionStart` assigns the orchestrator block whole and
      // `buildOrchestratorBlock` drops what it is not given, so continuing
      // a seat's session with `--engine copilot --provider openai` and no
      // `--model` passed the guard and then erased the model the seat was
      // registered with. Carrying the record forward is what makes the two
      // agree: the guard refuses a contradiction, and everything it lets
      // through preserves rather than replaces.
      identity = carryForward(recorded, identity);
    }
    // Resolved on the identity that will actually be written, which is the
    // point of doing it here rather than on the way in.
    let authorProvider: string;
    try {
      authorProvider = resolveOrchestratorIdentity(
        buildOrchestratorBlock(
          identity.engine,
          identity.provider,
          identity.model,
          identity.effort,
        ),
      ).effectiveProvider;
    } catch (error) {
      if (!(error instanceof IdentityResolutionError)) throw error;
      refuseStart(error.message, options.answer);
      return EXIT_USAGE;
    }
    // **What this session uses, and nothing else, before it exists.** A
    // vehicle that cannot author or review it is found here rather than
    // mid-session; anything the session does not call says nothing.
    try {
      const use = sessionUseReading(
        // With the reviewers THIS start names, so the check judges the session
        // that would run and not the repository's saved choice.
        withSessionVehicle(
          withSessionReviewers(loadConfig(undefined, checkout), {
            [ROLE_PRIMARY_REVIEWER]: reviewedBy.reviewerModel,
            [ROLE_AUXILIARY_REVIEWER]: reviewedBy.auxiliaryModel,
          }),
          reviewedBy.reviewerTransport,
        ),
        checkout,
        identity.engine,
        authorProvider,
      );
      if (use.refusal !== null) {
        refuseStart(`${use.refusal} Nothing was started and nothing was billed.`, options.answer);
        return EXIT_USAGE;
      }
      for (const warning of use.warnings) writeErr(`start: warning -- ${warning}\n`);
      // A repository maintained as it is builds the way it already builds,
      // and a machine that cannot is found here rather than at the first check.
      const config = loadConfig(undefined, checkout);
      if (postureOf(config) === "maintenance") {
        const toolchain = vsToolsRefusal(declaredCommands(config), frameworkVersions(checkout));
        if (toolchain !== null) {
          refuseStart(`${toolchain} Nothing was started.`, options.answer);
          return EXIT_USAGE;
        }
      }
    } catch (error) {
      refuseStart(error instanceof Error ? error.message : String(error), options.answer);
      return EXIT_USAGE;
    }
    // A fresh registration only: re-registering the session in flight is a
    // continuation, and moving the tree under a session's own work is not.
    if (current === null || requested !== current) {
      // The declaration's own question, asked here where the condition is
      // fully known and before any work: a tree carrying changes cannot
      // declare, and finding that out inside the first `next` -- after the
      // plan was written -- paused the sample over a file the extension
      // itself had put there. The same words, so the two never drift.
      const begun = materialWorktreeChanges(sessionsDir, { beforeWork: true });
      if (begun.error) {
        refuseStart(`cannot tell whether session ${sessionDisplayNumber(requested, lineOfSessionsDir(sessionsDir))}'s work has begun: ${begun.error}`, options.answer);
        return EXIT_USAGE;
      }
      if (begun.paths.length > 0) {
        const repoRoot = repoRootFromSessionsDir(sessionsDir);
        if (options.commitChanges === true) {
          // Said before the commit, which moves the mark past what is found here.
          outsideCommitsAtStart(sessionsDir);
          const refused = commitChangesBeforeStart(repoRoot, requested, begun.paths);
          if (refused !== null) {
            refuseStart(refused, options.answer);
            return EXIT_USAGE;
          }
          writeOut(`start: committed ${begun.paths.length} file(s) made before session ${sessionDisplayNumber(requested, lineOfSessionsDir(sessionsDir))}.\n`);
        } else if (options.undoChanges === true) {
          const folder = undoChangesBeforeStart(repoRoot, begun.paths);
          writeOut(`start: undid ${begun.paths.length} change(s); a copy of each file is in ${folder}\n`);
        } else {
          refuseStart(underRule(1, workBegunRefusal(requested, begun.paths)), options.answer, CHANGES_WAYS_ON);
          if (options.answer) options.answer.startingPoint = requested === 1;
          writeErr(`${requested === 1 ? STARTING_POINT_NEXT : UNCOMMITTED_CHANGES_NEXT}\n`);
          return EXIT_USAGE;
        }
      }
      // The origin is asked first, with no prompt and a bound: a pull from
      // an origin that does not answer would wait on a credential nobody
      // sees, and say the same thing a second time.
      const unanswered = remoteUnansweredLine(repoRootFromSessionsDir(sessionsDir));
      if (unanswered !== null) {
        writeOut(`${unanswered}\n`);
      } else {
        const pulled = pullBeforeStart(repoRootFromSessionsDir(sessionsDir), sessionsDir, options.mergeOrigin === true);
        if (pulled.held !== null) {
          refuseStart(originHoldsWorkRefusal(pulled.held), options.answer, MERGE_WAY_ON);
          return EXIT_BOUNDARY;
        }
        if (pulled.line !== null) writeOut(`start: ${pulled.line}\n`);
      }
      if (pulledInAnothersSession(sessionsDir, options)) return EXIT_BOUNDARY;
      // After the pull, so a section the origin holds counts.
      const unplanned = missingSectionRefusal(sessionsDir, requested);
      if (unplanned !== null) {
        refuseStart(underRule(1, unplanned), options.answer);
        return EXIT_USAGE;
      }
    }
    // What the repository still declares that nothing reads: said, and refused never.
    for (const line of retiredDeclarationLines(repoRootFromSessionsDir(sessionsDir))) writeOut(`${line}\n`);
    // Run records are keyed by number alone, so a number reused after a reset
    // or a renumbering would hand this session another run's record.
    if (current === null || requested !== current) {
      const superseded = supersedeRunRecord(repoRootFromSessionsDir(sessionsDir), requested);
      if (superseded !== null) {
        writeOut(`start: an earlier run's record for session ${sessionDisplayNumber(requested, lineOfSessionsDir(sessionsDir))} was moved to ${superseded}\n`);
      }
    }
    const dials = launchDials(sessionsDir, identity.engine, identity.model, {
      effort: identity.effort,
      contextSize: options.contextSize ?? null,
    });
    // A session registered before either was recorded is continued as it is
    // on the record, unless this call names one.
    const unstated =
      inFlight !== null &&
      statedField(recordedIdentity(inFlight), "effortUsed") === "" &&
      !options.effort &&
      !options.contextSize;
    registerSessionStart(sessionsDir, requested, {
      engine: identity.engine,
      provider: authorProvider,
      model: identity.model,
      effort: identity.effort,
      dials: unstated ? null : dials,
      totalSessions: options.totalSessions,
      refs: planRefs(sessionsDir, requested),
      ...reviewedBy,
      // After any commit this start made of changes it was asked to commit,
      // so the anchor is the tree the session's own work begins on. Only the
      // first registration writes it: rollback and the review diff read it,
      // and a continuation that moved it onto a commit made mid-session hid
      // the session's own earlier work from its reviewer.
      startCommit: inFlightAnchor(normalized, current, requested) ?? headCommit(repoRootFromSessionsDir(sessionsDir)),
      startedBy: reviewerName(repoRootFromSessionsDir(sessionsDir)),
      // A continuation looks for none: what is committed while a session runs is in its own review.
      outsideCommits: current === null || requested !== current ? outsideCommitsAtStart(sessionsDir).record : null,
    });
    if (options.answer) options.answer.session = requested;
    writeOut(
      `start: session ${sessionDisplayNumber(requested, lineOfSessionsDir(sessionsDir))} of ${SESSIONS_DIRNAME} registered: ${authoredBy(identity.engine, identity.model, dials)}.\n` +
        leftOutLines("start", dials),
    );
    for (const line of discoveryWarnings()) writeOut(`${line}\n`);
    // The Stop hook the framework used to install for this engine is taken
    // out here, where the engine is known: a hook whose verb no longer
    // exists would block every end of turn. Idempotent, and best-effort: a
    // registration must not fail because a settings file could not be
    // written.
    if (identity.engine === "claude-code") {
      try {
        const unhooked = removeStopGate(repoRootFromSessionsDir(sessionsDir));
        if (unhooked !== null) {
          // On the row, so the declaration gate exempts this edit and no
          // other change to the file.
          recordHookRemoved(sessionsDir, requested);
          writeOut(
            `start: removed the stop gate from ${unhooked} -- the framework's own ` +
              "edit, committed with this session's work; no step needs to name it.\n",
          );
        }
      } catch {
        // Deliberately silent: see above.
      }
    }
    // The one thing true under both flows. This used to print the typed
    // lifecycle's recipe -- `session declare`, then `dabbler affected` --
    // which contradicted the managed body the engine had just read, and
    // four sessions of one test repository were told to run verbs the pull
    // forbids. The declaration is the plan step's answer; the tests are the
    // framework's.
    // And it names what moves a session: the AI's one request, after which
    // every answer asks for what follows it. Under a live loop that request
    // would take the loop's lease and end it, so there it is the waiter.
    writeOut(
      liveLoopSession(sessionsDir) !== null
        ? "Next: a loop is already driving this session; the AI runs `dabbler session wait`.\n"
        : `Next: the AI runs \`dabbler session next --sessions-dir ${sessionsDir}\` once, and starts each ` +
            "`answer_command` it is given as a background command.\n",
    );
    return EXIT_OK;
  } finally {
    releaseLock(lock);
  }
}

// --- the two files -----------------------------------------------------------

/**
 * The session a decision or declaration belongs to: the one in flight, else
 * the last closed one, else refuse.
 */
function resolveTargetSession(
  sessionsDir: string,
  sessionNumber: number | null | undefined,
): number | null {
  if (sessionNumber !== null && sessionNumber !== undefined) return sessionNumber;
  const raw = readRawSessionState(sessionsDir);
  const normalized = raw ? derivedView(raw) : null;
  const current = (normalized?.["currentSession"] ?? null) as number | null;
  if (current !== null) return current;
  const completed = [...completedNumbers(normalized)];
  return completed.length > 0 ? Math.max(...completed) : null;
}

/**
 * Prose arrives inline or from a file (`-` is stdin), because a decision
 * that fits on a command line is usually not one.
 */
function readBody(text: string | null | undefined, path: string | null | undefined): string {
  if (text !== null && text !== undefined) return text;
  if (path === null || path === undefined) {
    throw new SanctionedWriteError("supply the text inline or from a file");
  }
  if (path === "-") return readFileSync(0, "utf8");
  // TEXT mode, as `read_text` is: a CRLF plan file must reach the record as
  // the same string the Python router puts there.
  return readFileSync(path, "utf8").replace(/\r\n?/g, "\n");
}

export interface DecisionCliOptions {
  readonly decider: string;
  readonly headline: string;
  readonly body?: string | null;
  readonly bodyFile?: string | null;
  readonly model?: string | null;
  readonly provider?: string | null;
  readonly decidedOn?: string | null;
  readonly backfillReason?: string | null;
  readonly sessionNumber?: number | null;
}

/** Append one decision to the log, at the moment it occurs. */
export function decision(sessionsDir: string, options: DecisionCliOptions): number {
  if (!isDirectory(sessionsDir)) {
    writeErr(`decision: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  const target = resolveTargetSession(sessionsDir, options.sessionNumber);
  if (target === null) {
    writeErr(
      `decision: refused -- no session has been started under ${sessionsDir}. ` +
        "Run `session start` first.\n",
    );
    return EXIT_BOUNDARY;
  }
  let text: string;
  try {
    text = readBody(options.body, options.bodyFile);
  } catch (error) {
    if (error instanceof SanctionedWriteError) {
      writeErr(`decision: refused -- ${error.message}\n`);
    } else {
      writeErr(
        `decision: cannot read body -- ${
          error instanceof Error ? error.message : String(error)
        }\n`,
      );
    }
    return EXIT_USAGE;
  }

  let lock: string;
  try {
    lock = acquireLockWithTimeout(sessionsDir, `decision/${process.pid}`);
  } catch (error) {
    if (!(error instanceof LockContentionError)) throw error;
    writeErr(`decision: refused -- lifecycle lock contention: ${error.message}\n`);
    return EXIT_LOCK_CONTENTION;
  }
  let entry: Record<string, unknown>;
  try {
    entry = appendDecision(sessionsDir, {
      sessionNumber: target,
      decider: options.decider,
      headline: options.headline,
      body: text,
      model: options.model,
      provider: options.provider,
      decidedOn: options.decidedOn,
      backfillReason: options.backfillReason,
    });
  } catch (error) {
    if (!(error instanceof SanctionedWriteError)) throw error;
    writeErr(`decision: refused -- ${error.message}\n`);
    return EXIT_USAGE;
  } finally {
    releaseLock(lock);
  }
  writeOut(
    `decision: ${String(entry["decisionId"])} recorded for session ` +
      `${sessionDisplayNumber(target, lineOfSessionsDir(sessionsDir))} (${String(entry["decider"])}).\n`,
  );
  return EXIT_OK;
}

/**
 * What a repository or this machine still declares that nothing reads any more, one line
 * each. Said and never refused: the declarations are the repository's, and
 * a start that stopped over a file nothing reads would strand the checkout.
 */
export function retiredDeclarationLines(root: string): string[] {
  const lines: string[] = [];
  for (const key of retiredSettings(root)) {
    lines.push(`start: ${key} in ${SETTINGS_RELPATH} is retired and nothing reads it; delete the line.`);
  }
  for (const key of retiredPreferences()) {
    lines.push(`start: ${key} in ${currentPreferencesPath()} is retired and nothing reads it; delete the line.`);
  }
  if (existsSync(join(root, "docs", "modules.yaml"))) {
    lines.push("start: docs/modules.yaml is no longer read; the Solution Explorer reads the solution's build files.");
  }
  let config: unknown;
  try {
    config = loadConfig(undefined, root);
  } catch {
    return lines;
  }
  const declared = isRecord(config) ? config : {};
  const modules = isRecord(declared["modules"]) ? declared["modules"] : {};
  if (Object.values(modules).some((entry) => isRecord(entry) && entry["sharedFiles"] !== undefined)) {
    lines.push("start: sharedFiles in dabbler.yaml is no longer read; a step may change any file its plan names.");
  }
  const testing = isRecord(declared["testing"]) ? declared["testing"] : {};
  const suites = Array.isArray(testing["suites"]) ? testing["suites"] : [];
  if (suites.some((suite) => isRecord(suite) && (suite["module"] !== undefined || suite["against"] !== undefined))) {
    lines.push("start: a suite's module and against in dabbler.yaml are no longer read; every expensive suite runs at the end of a session.");
  }
  const selection = isRecord(testing["selection"]) ? testing["selection"] : {};
  if (selection["rules"] !== undefined || selection["repo_wide"] !== undefined) {
    lines.push("start: testing.selection rules and repo_wide in dabbler.yaml are no longer read; a source file's tests are the tests named after it.");
  }
  return lines;
}

/** The hold every session of a repository that declares no packaging carries. */
export const NOTHING_TO_PUBLISH = "this repository declares no packaging, so there is nothing to publish";

export interface DeclareCliOptions {
  readonly task?: string | null;
  readonly taskFile?: string | null;
  readonly releasable: boolean;
  /** Why a held session publishes nothing; the record carries it beside the declaration. */
  readonly holdReason?: string | null;
  readonly sessionNumber?: number | null;
  /**
   * Handed every refusal's own words, beside the line written to stderr.
   * The driver declares on the engine's behalf and stops when this refuses;
   * a stop that said only "the declaration was refused (its reason is
   * above)" left the toast, which shows the stop's first sentence, saying
   * nothing a person could act on.
   */
  readonly onRefusal?: (message: string, cause: DeclareRefusalCause) => void;
}

/**
 * What refused a declaration, where the words alone cannot say whose fault
 * it is: `tree` is a working tree that already carries work, which is the
 * one refusal a driver must not log as the engine's.
 */
export type DeclareRefusalCause = "tree" | "other";

/** Declare the session's task list and whether it may publish. */
export function declare(sessionsDir: string, options: DeclareCliOptions): number {
  if (!isDirectory(sessionsDir)) {
    writeErr(`declare: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  const refuse = (message: string, code: number, cause: DeclareRefusalCause = "other"): number => {
    writeErr(`declare: refused -- ${message}\n`);
    options.onRefusal?.(message, cause);
    return code;
  };
  const target = resolveTargetSession(sessionsDir, options.sessionNumber);
  if (target === null) {
    return refuse(
      `no session has been started under ${sessionsDir}. Run \`session start\` first.`,
      EXIT_BOUNDARY,
    );
  }
  let text: string;
  try {
    text = readBody(options.task, options.taskFile);
  } catch (error) {
    if (error instanceof SanctionedWriteError) {
      return refuse(error.message, EXIT_USAGE);
    } else {
      writeErr(
        `declare: cannot read task -- ${
          error instanceof Error ? error.message : String(error)
        }\n`,
      );
    }
    return EXIT_USAGE;
  }

  let lock: string;
  // A repository that declares no packaging has nothing to publish, so a
  // session in it is held whatever its plan said. Recorded on the
  // declaration, where the publish phase and the close already read, so
  // there is one record of why nothing shipped and no second rule.
  let holdReason = options.holdReason ?? null;
  if (holdReason === null && options.releasable) {
    // The sessions dir's own repository, not the cwd's: a typed declare and
    // a driven one both name the checkout they declare for.
    const config = loadConfig(undefined, repoRootFor(sessionsDir) ?? dirname(sessionsDir));
    let declared: boolean;
    try {
      // A tag release declares no pack and no push, and is packaging too.
      declared = loadTagRelease(config, null) !== null || loadDeclaration(config, null) !== null;
    } catch (error) {
      // A malformed block is a refusal in packaging's own words: read as
      // declared, it made a releasable session that could never publish.
      if (!(error instanceof PackagingConfigError)) throw error;
      return refuse(`the packaging block in dabbler.yaml cannot be read: ${error.message}`, EXIT_USAGE);
    }
    if (!declared) holdReason = NOTHING_TO_PUBLISH;
  }
  const releasable = options.releasable && holdReason === null;
  try {
    lock = acquireLockWithTimeout(sessionsDir, `declare/${process.pid}`);
  } catch (error) {
    if (!(error instanceof LockContentionError)) throw error;
    return refuse(`lifecycle lock contention: ${error.message}`, EXIT_LOCK_CONTENTION);
  }
  try {
    declareSessionTask(sessionsDir, {
      sessionNumber: target,
      task: text,
      releasable,
      holdReason,
    });
  } catch (error) {
    if (!(error instanceof SanctionedWriteError)) throw error;
    return error instanceof WorkBegunError
      ? refuse(underRule(1, error.message), EXIT_USAGE, "tree")
      : refuse(error.message, EXIT_USAGE);
  } finally {
    releaseLock(lock);
  }
  writeOut(
    `declare: session ${sessionDisplayNumber(target, lineOfSessionsDir(sessionsDir))} declared; releasable=` +
      `${releasable ? "yes" : "no"}` +
      `${holdReason ? `; held: ${holdReason}` : ""}.\n`,
  );
  return EXIT_OK;
}

// --- report ------------------------------------------------------------------

export interface ReportCliOptions {
  readonly seq: number;
  /** A step report: the four flags. Absent when the answer travels by file. */
  readonly stepId?: string | null;
  readonly status?: string | null;
  readonly noStepCanFollow?: boolean;
  readonly testsRun?: string | null;
  readonly notes?: string | null;
  /** A plan or a disposition: the JSON the engine wrote, validated and copied in. */
  readonly answerFile?: string | null;
  readonly sessionNumber?: number | null;
  /** `--next`: the caller goes on to ask for what follows, so a repeated answer is not a dead end. */
  readonly chained?: boolean;
}

/**
 * The engine's one verb under a driven session: answer the outstanding
 * step instruction.
 *
 * It shapes the flags into the report record, validates the shape, and
 * replaces `driver/report.json` whole. Whether the step is the one asked for is
 * the driver's to decide, in one place, with a rejection carrying the reasons.
 *
 * What it does refuse is a report nobody asked for: no instruction is
 * outstanding, or the one that is asks for a different answer. A report
 * written into a session the driver is not running would be a file the
 * engine chose to put in the ledger, which is what this verb exists to
 * prevent.
 */
/** The session in flight, where a live loop is driving it; null where none is. */
export function liveLoopSession(sessionsDir: string): number | null {
  const current = inFlightSession(sessionsDir);
  const repoRoot = repoRootFor(sessionsDir);
  return current !== null && repoRoot !== null && loopAlive(repoRoot, current) ? current : null;
}

/** The session in flight, or null. */
function inFlightSession(sessionsDir: string): number | null {
  const raw = readRawSessionState(sessionsDir);
  const current = (raw ? derivedView(raw) : null)?.["currentSession"];
  return typeof current === "number" ? current : null;
}

/**
 * What an answer is told when no session is in flight to take it.
 *
 * The reader is an AI that was still working when its session ended -- a
 * person cancelled it, or it closed -- so the words are the ended session's
 * own `done` where it left one, and they never name `session start`: a loop
 * handed that command starts a session nobody asked for.
 */
function nothingToAnswer(sessionsDir: string): string {
  const nothing = `no session is in flight under ${sessionsDir}, so there is nothing to answer.`;
  const done = lastSessionDone(sessionsDir);
  return done === null ? `${nothing} Change nothing more, and tell the operator.` : `${nothing} ${String(done.ask)}`;
}

/**
 * The `done` the most recent session that ran left behind, or null.
 *
 * That session and only it: an older one's `done` says nothing about the
 * session an answer arriving now was for.
 */
export function lastSessionDone(sessionsDir: string): DriverInstruction | null {
  const repoRoot = repoRootFor(sessionsDir);
  if (repoRoot === null) return null;
  const rows = readRawSessionState(sessionsDir)?.["sessions"];
  const numbers = (Array.isArray(rows) ? rows : [])
    .map((row) => (isRecord(row) ? row["number"] : null))
    .filter((value): value is number => typeof value === "number")
    .sort((left, right) => right - left);
  for (const number of numbers) {
    let last;
    try {
      last = readInstruction(repoRoot, number);
    } catch {
      last = null;
    }
    if (last === null) continue;
    return last.kind === "done" && typeof last.ask === "string" ? last : null;
  }
  return null;
}

/** The supervision row `report` writes for every answer it puts on disk. */
const ANSWER_WRITTEN = "answer-written";

/**
 * Whether `report` wrote an answer to instruction `seq`. The answer files
 * cannot say: a refused plan is removed, and each kind keeps only its latest.
 */
function answerWritten(repoRoot: string, sessionNumber: number, seq: number): boolean {
  let text: string;
  try {
    text = readFileSync(join(driverDir(repoRoot, sessionNumber), "supervision.jsonl"), "utf8");
  } catch {
    return false;
  }
  return text.split("\n").some((line) => {
    try {
      const row = JSON.parse(line) as Record<string, unknown>;
      return row["event"] === ANSWER_WRITTEN && row["seq"] === seq;
    } catch {
      return false;
    }
  });
}

export function report(sessionsDir: string, options: ReportCliOptions): number {
  if (!isDirectory(sessionsDir)) {
    writeErr(`report: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  // The session in flight and no other: a report is an engine's answer, and
  // falling back to the last CLOSED session aimed an answer that arrived
  // after a cancellation at a session it never belonged to.
  const target = options.sessionNumber ?? inFlightSession(sessionsDir);
  if (target === null) {
    // Chained, the caller's next read says the same thing as an instruction:
    // the last answer of a session repeated after its close is told `done`.
    writeErr(`report: ${options.chained === true ? "" : "refused -- "}${nothingToAnswer(sessionsDir)}\n`);
    return options.chained === true ? EXIT_OK : EXIT_BOUNDARY;
  }
  const repoRoot = repoRootFromSessionsDir(sessionsDir);
  let instruction;
  try {
    instruction = readInstruction(repoRoot, target);
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
    writeErr(`report: refused -- ${error.message}\n`);
    return EXIT_BOUNDARY;
  }
  if (instruction === null) {
    writeErr(
      `report: refused -- no instruction is outstanding for session ` +
        `${sessionDisplayNumber(target, lineOfSessionsDir(sessionsDir))}; a report answers one, and only the driver issues them.\n`,
    );
    return EXIT_BOUNDARY;
  }
  if (instruction.kind === "done") {
    writeErr(
      `report: refused -- instruction ${instruction.seq} says the session is over and ` +
        "expects nothing.\n",
    );
    return EXIT_BOUNDARY;
  }
  if (options.chained === true && options.seq < instruction.seq && !answerWritten(repoRoot, target, options.seq)) {
    // Behind, and never answered: the instruction it names was re-issued
    // under a later number before any answer reached it. Taken for a repeat,
    // this answer would be dropped in silence while the session went on
    // waiting for it; refused, it is answered again under the number owed.
    appendSupervision(repoRoot, target, {
      event: "unanswered-answer-refused",
      got_seq: options.seq,
      outstanding_seq: instruction.seq,
    });
    writeErr(
      `report: refused -- instruction ${options.seq} was never answered, and instruction ` +
        `${instruction.seq} is owed now; nothing was written. Answer it: ` +
        `\`${String(instruction.answer_command)}\`\n`,
    );
    return EXIT_BOUNDARY;
  }
  if (
    options.chained === true &&
    (options.seq < instruction.seq ||
      (options.seq === instruction.seq && answerWritten(repoRoot, target, options.seq)))
  ) {
    // A chained answer repeated after its process died: the instruction it
    // names was answered, and is behind the one outstanding or still being
    // judged. Nothing is written -- an answer is taken once, and an answer
    // file is spent once written -- and the caller asks for what is owed
    // now, which is what the process that died never printed.
    appendSupervision(repoRoot, target, {
      event: "chained-answer-repeated",
      got_seq: options.seq,
      outstanding_seq: instruction.seq,
    });
    writeErr(
      `report: instruction ${options.seq} was answered already; nothing is accepted twice, ` +
        "and the instruction owed follows.\n",
    );
    return EXIT_OK;
  }
  if (options.seq !== instruction.seq) {
    appendSupervision(repoRoot, target, {
      event: "stale-report-refused",
      got_seq: options.seq,
      outstanding_seq: instruction.seq,
    });
    // The first lease fence. On 2026-09-02 two driver processes wrote one
    // run and phases were skipped silently; an answer that does not name
    // the OUTSTANDING instruction is a stale attempt, and a stale attempt
    // may not advance the run -- it is recorded here as refused instead.
    // A stale seq is ordinary under a loop -- an operator's Send re-issues the
    // instruction while the AI works -- and what is run next depends on who
    // is driving: the waiter under a loop, `next` only where there is none.
    writeErr(
      `report: refused -- the outstanding instruction is ${instruction.seq} ` +
        `and this report answers ${options.seq}. A stale attempt does not ` +
        "advance the run, and nothing already done is lost. " +
        (liveLoopSession(sessionsDir) !== null
          ? WAITER_IS_WHAT_IS_RUN
          : "Call `dabbler session next` and answer what it says.") +
        "\n",
    );
    return EXIT_BOUNDARY;
  }
  const answerFile = options.answerFile ?? null;
  if (answerFile === null) {
    if (instruction.answer_schema !== REPORT_SCHEMA) {
      writeErr(
        `report: refused -- instruction ${instruction.seq} asks for ` +
          `${String(instruction.answer_schema)}, not a step report; answer it with ` +
          "--answer-file <path to the JSON you wrote>.\n",
      );
      return EXIT_BOUNDARY;
    }
    const record = shapeReport(
      {
        sessionNumber: target,
        seq: options.seq,
        stepId: options.stepId ?? "",
        status: options.status ?? "",
        noStepCanFollow: options.noStepCanFollow ?? false,
        testsRun: options.testsRun ?? null,
        notes: options.notes ?? "",
      },
      nowIso(),
    );
    let written;
    try {
      written = writeReport(repoRoot, target, record);
    } catch (error) {
      if (!(error instanceof LedgerError)) throw error;
      writeErr(`report: refused -- ${error.message}\n`);
      return EXIT_USAGE;
    }
    appendSupervision(repoRoot, target, { event: ANSWER_WRITTEN, seq: written.seq });
    writeOut(
      `report: session ${sessionDisplayNumber(target, lineOfSessionsDir(sessionsDir))} seq ${written.seq} ` +
        `(${written.step_id}, ${written.status}) written to ` +
        `${relative(repoRoot, reportPath(repoRoot, target)).replace(/\\/g, "/")}; ` +
        "the driver validates it next.\n",
    );
    return EXIT_OK;
  }

  // The plan and the dispositions travel by file: their substance is a
  // structure no flag grammar should try to spell, and the framework stamps
  // the members that are its own. The seq is judged here rather than by the
  // driver because a plan carries none for the driver to judge later.
  if (instruction.answer_schema === REPORT_SCHEMA) {
    writeErr(
      `report: refused -- instruction ${instruction.seq} asks for a step report; answer ` +
        "it with --step, --status and --notes, not an answer file.\n",
    );
    return EXIT_BOUNDARY;
  }
  if (options.seq !== instruction.seq) {
    writeErr(
      `report: refused -- the answer names seq ${options.seq}; instruction ` +
        `${instruction.seq} is outstanding.\n`,
    );
    return EXIT_BOUNDARY;
  }
  const source = resolve(answerFile);
  const ledger = resolve(driverDir(repoRoot, target));
  if (source === ledger || source.startsWith(ledger + "\\") || source.startsWith(ledger + "/")) {
    writeErr(
      underRule(8, "report: refused -- the answer file is inside the driver's ledger, which only the " +
        "framework writes; write it elsewhere (for example .dabbler/scratch/) and name it here.\n"),
    );
    return EXIT_BOUNDARY;
  }
  let answer: unknown;
  try {
    answer = JSON.parse(readFileSync(source, "utf8"));
  } catch (error) {
    writeErr(
      `report: cannot read the answer file -- ${
        error instanceof Error ? error.message : String(error)
      }\n`,
    );
    return EXIT_USAGE;
  }
  const isPlan = instruction.answer_schema === WORK_PLAN_SCHEMA;
  if (!isPlan && instruction.answer_schema !== DISPOSITION_SCHEMA) {
    writeErr(`report: refused -- instruction ${instruction.seq} names no answer this verb writes.\n`);
    return EXIT_BOUNDARY;
  }
  if (!isPlan && typeof instruction.round !== "number") {
    writeErr(
      `report: refused -- instruction ${instruction.seq} asks for dispositions but names ` +
        "no round; the driver issues that instruction, and this one was not its.\n",
    );
    return EXIT_BOUNDARY;
  }
  // An answer says whose it is, so a file left by an earlier session or
  // round cannot be taken for this one's. A value that disagrees is
  // stampAnswer's to refuse; one left out is refused here.
  const owed: Record<string, unknown> = isPlan
    ? { session_number: target }
    : { session_number: target, round: instruction.round };
  if (answer !== null && typeof answer === "object" && !Array.isArray(answer)) {
    const missing = Object.keys(owed).filter((key) => !(key in answer));
    if (missing.length > 0) {
      writeErr(
        `report: refused -- the answer file does not say whose it is; add ` +
          `${missing.map((key) => `"${key}": ${JSON.stringify(owed[key])}`).join(" and ")} ` +
          "to it and answer again.\n",
      );
      return EXIT_USAGE;
    }
  }
  const stamps: Record<string, unknown> = isPlan
    ? { schema_version: DRIVER_SCHEMA_VERSION, session_number: target, recorded_at: nowIso() }
    : {
        schema_version: DRIVER_SCHEMA_VERSION,
        session_number: target,
        seq: instruction.seq,
        round: instruction.round,
        recorded_at: nowIso(),
      };
  let summary: string;
  try {
    if (isPlan) {
      const plan = writeWorkPlan(repoRoot, target, stampAnswer(answer, stamps, "the work plan"));
      summary =
        `work plan (${plan.steps.length} step(s)) ` +
        `written to ${relative(repoRoot, planPath(repoRoot, target)).replace(/\\/g, "/")}`;
    } else {
      const set = writeDispositions(repoRoot, target, stampAnswer(answer, stamps, "the disposition"));
      summary =
        `dispositions of round ${set.round} (${set.dispositions.length} finding(s)) written to ` +
        `${relative(repoRoot, dispositionsPath(repoRoot, target)).replace(/\\/g, "/")}`;
    }
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
    writeErr(`report: refused -- ${error.message}\n`);
    return EXIT_USAGE;
  }
  appendSupervision(repoRoot, target, { event: ANSWER_WRITTEN, seq: instruction.seq });
  spendAnswerFile(repoRoot, source);
  writeOut(
    `report: session ${sessionDisplayNumber(target, lineOfSessionsDir(sessionsDir))} seq ${instruction.seq} answered; ` +
      `${summary}; the driver reads it next.\n`,
  );
  return EXIT_OK;
}

/**
 * An accepted answer is used once: its file is removed where it lies under
 * `.dabbler/scratch/`, so a later session cannot answer with it. Both paths
 * are resolved first, so a link out of that folder is not followed. A file
 * anywhere else is the engine's own and is left. A removal that fails is
 * said and does not fail the answer, which is already written.
 */
function spendAnswerFile(repoRoot: string, source: string): void {
  try {
    const scratch = realpathSync(join(repoRoot, ".dabbler", "scratch"));
    const real = realpathSync(source);
    const inside = relative(scratch, real);
    // Another drive gives an absolute path back rather than one up with "..".
    if (inside === "" || inside.startsWith("..") || isAbsolute(inside)) return;
    unlinkSync(real);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return;
    writeErr(
      `report: the answer is written, and its file ${source} could not be removed -- ` +
        `${error instanceof Error ? error.message : String(error)}\n`,
    );
  }
}

// --- interrupt ---------------------------------------------------------------

export interface InterruptCliOptions {
  readonly reason: string;
  readonly sessionNumber?: number | null;
  /** Halt the loop as well: `interrupted` on `run.json`, and a re-run continues. */
  readonly stop?: boolean;
}

/** The phases in which a step's instruction is still to come, so a message has one to travel with. */
const STEP_PHASES: ReadonlySet<string> = new Set(["plan", "work", "steps"]);

/**
 * End the engine's running invocation under a driven session. The one path
 * for every interrupter -- a person at the keyboard, the extension's Stop,
 * a gate that tripped -- and what it does is write a request the driver
 * polls: the driver ends the invocation, records it on the transcript, and
 * re-invokes the engine with the same instruction as `kind: interrupt`
 * carrying the reason. Nothing here touches the engine; only the process
 * that holds the child can end it, and the request is how it is told.
 *
 * Refused when nothing is being driven: no run, a run that completed, or
 * one that stopped -- an interrupt then has nothing to end, and a request
 * left lying would end the first invocation of the next re-run instead.
 *
 * Under the chained exchange no process holds the author, so nothing is
 * ended: the request waits for the next instruction, and the reply says so.
 */
export function interrupt(sessionsDir: string, options: InterruptCliOptions): number {
  if (!isDirectory(sessionsDir)) {
    writeErr(`interrupt: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  const reason = options.reason.trim();
  if (reason === "") {
    writeErr("interrupt: refused -- --reason is what the engine reads next; give one.\n");
    return EXIT_USAGE;
  }
  const target = resolveTargetSession(sessionsDir, options.sessionNumber);
  if (target === null) {
    writeErr(`interrupt: refused -- no session has been started under ${sessionsDir}.\n`);
    return EXIT_BOUNDARY;
  }
  const repoRoot = repoRootFromSessionsDir(sessionsDir);
  let run;
  try {
    run = readRun(repoRoot, target);
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
    writeErr(`interrupt: refused -- ${error.message}\n`);
    return EXIT_BOUNDARY;
  }
  const number = sessionDisplayNumber(target, lineOfSessionsDir(sessionsDir));
  if (run === null) {
    writeErr(`interrupt: refused -- session ${number} was never driven; there is no run to reach.\n`);
    return EXIT_BOUNDARY;
  }
  if (run.phase === "complete") {
    writeErr(
      `interrupt: refused -- session ${number}'s drive completed and the session is closed; ` +
        "a message queued for it would never be read.\n",
    );
    return EXIT_BOUNDARY;
  }
  const stop = options.stop === true;
  // A stopped run is queued against rather than refused. There is no
  // invocation to end, but the request is exactly the coaching a person
  // wants to leave for the resume, and session 62 had no way to give it:
  // the engine was told to stop and nobody could tell it anything else.
  const waitsBehind = run.stop;
  // Only a loop holds an engine it can end. Under the chained exchange the
  // author is a person's own CLI, and a message has one way to it: the next
  // instruction -- which, once every step is answered, may never come.
  const chained = !stop && !waitsBehind && liveLoopSession(sessionsDir) !== target;
  requestInterrupt(repoRoot, target, reason, nowIso(), stop);
  writeOut(
    chained
      ? STEP_PHASES.has(run.phase)
        ? `interrupt: held for session ${number} (instruction ${run.seq}); nothing is ended, and it arrives ` +
          "first among the reasons of the next instruction.\n"
        : `interrupt: held for session ${number} (instruction ${run.seq}), but every step has been answered: ` +
          "it arrives only if the review raises another instruction, and is otherwise never read. To be " +
          "heard now, say it in the AI's own chat.\n"
      : waitsBehind
      ? stop
        ? `interrupt: session ${number} has already stopped (${waitsBehind.kind}); the request is held, and ` +
            "stopping a stopped loop changes nothing.\n"
        : `interrupt: held for session ${number}, which stopped (${waitsBehind.kind}); nothing is running to ` +
            "end, and it travels with the next instruction once the session is carried on.\n"
      : stop
        ? `interrupt: stop requested for session ${number} (instruction ${run.seq}); the driver ends the ` +
            "running invocation and halts -- the session stays in flight, and Continue Session on its row carries it on.\n"
        : `interrupt: requested for session ${number} (instruction ${run.seq}); the driver ends the ` +
            "running invocation and re-invokes the engine with the reason.\n",
  );
  return EXIT_OK;
}

// --- plan --------------------------------------------------------------------

export interface PlanCliOptions {
  readonly body?: string | null;
  readonly bodyFile?: string | null;
}

/** Record the plan prose the numbered session list hangs off. */
export function plan(sessionsDir: string, options: PlanCliOptions): number {
  if (!isDirectory(sessionsDir)) {
    writeErr(`plan: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  if (lineOfSessionsDir(sessionsDir) !== null) {
    writeErr(`plan: refused -- the project work plan is the main line's. This line's plan is ${join(sessionsDir, SESSION_PLAN_FILENAME)}.\n`);
    return EXIT_USAGE;
  }
  let text: string;
  try {
    text = readBody(options.body, options.bodyFile);
  } catch (error) {
    if (error instanceof SanctionedWriteError) {
      writeErr(`plan: refused -- ${error.message}\n`);
    } else {
      writeErr(
        `plan: cannot read body -- ${
          error instanceof Error ? error.message : String(error)
        }\n`,
      );
    }
    return EXIT_USAGE;
  }
  let lock: string;
  try {
    lock = acquireLockWithTimeout(sessionsDir, `plan/${process.pid}`);
  } catch (error) {
    if (!(error instanceof LockContentionError)) throw error;
    writeErr(`plan: refused -- lifecycle lock contention: ${error.message}\n`);
    return EXIT_LOCK_CONTENTION;
  }
  try {
    recordProjectPlan(sessionsDir, text);
  } catch (error) {
    if (!(error instanceof SanctionedWriteError)) throw error;
    writeErr(`plan: refused -- ${error.message}\n`);
    return EXIT_USAGE;
  } finally {
    releaseLock(lock);
  }
  writeOut(`plan: recorded; ${basename(sessionsDir)}/${WORK_PLAN_FILENAME} rewritten.\n`);
  return EXIT_OK;
}

// --- plan amend --------------------------------------------------------------

export interface PlanAmendCliOptions {
  /** A JSON file holding the steps that replace every step not yet reported. */
  readonly remainingFile: string;
  readonly reason: string;
  readonly sessionNumber?: number | null;
}

/**
 * Change the driven plan with a reason: the steps not yet reported. The plan under `.dabbler/runs/` is machine-owned
 * like everything else there, and this is the one writer that changes it.
 */
export function planAmend(sessionsDir: string, options: PlanAmendCliOptions): number {
  if (!isDirectory(sessionsDir)) {
    writeErr(`plan amend: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  const target = resolveTargetSession(sessionsDir, options.sessionNumber ?? null);
  if (target === null) {
    writeErr(`plan amend: refused -- no session has been started under ${sessionsDir}.\n`);
    return EXIT_BOUNDARY;
  }
  const repoRoot = repoRootFromSessionsDir(sessionsDir);
  const by = whoIsWorking(sessionsDir, target);

  const file = options.remainingFile;
  let steps: unknown;
  try {
    steps = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    writeErr(
      `plan amend: refused -- ${file} could not be read as JSON: ` +
        `${error instanceof Error ? error.message : String(error)}\n`,
    );
    return EXIT_USAGE;
  }
  const replacedBy = personIsPresent() ? REMAINDER_REPLACED_BY : by;
  let replaced: string[];
  let added: string[];
  try {
    const reported = readRun(repoRoot, target)?.accepted_steps ?? [];
    const owed = (all: ReturnType<typeof readWorkPlan>): string[] =>
      (all?.steps ?? []).map((step) => step.id).filter((id) => !reported.includes(id));
    replaced = owed(readWorkPlan(repoRoot, target));
    added = owed(replaceRemainingSteps(repoRoot, target, { steps, reason: options.reason, by: replacedBy }, nowIso()));
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
    writeErr(`plan amend: refused -- ${error.message}\n`);
    return EXIT_BOUNDARY;
  }
  recordAmendment(sessionsDir, {
    sessionNumber: target,
    what: `the remaining steps, replaced: ${replaced.join(", ") || "(none)"} -> ${added.join(", ")}`,
    reason: options.reason.trim(),
    by: replacedBy,
  });
  writeOut(
    `plan amend: the remaining steps of session ${sessionDisplayNumber(target, lineOfSessionsDir(sessionsDir))} are now ` +
      `${added.join(", ")}, replaced by ${replacedBy}; the steps already reported stay as they are, and both ` +
      "versions are on the record. Where the step you were handed is no longer among them, " +
      "`dabbler session next` hands over the first of them.\n",
  );
  return EXIT_OK;
}

// --- close -------------------------------------------------------------------

/**
 * What this session changed of its own plan, one line each with its reason,
 * for the close to print: every amendment on the activity log. A session with
 * none yields nothing.
 */
export function steppedOverLines(sessionsDir: string, sessionNumber: number): string[] {
  return amendmentEntries(sessionsDir, sessionNumber).map((entry) => `close: amended ${amendmentLine(entry)}`);
}

function localOnly(repoRoot: string): boolean {
  return isFile(join(repoRoot, ".dabbler", "local-only"));
}

export interface CloseCliOptions {
  readonly dryRun?: boolean;
  readonly forced?: boolean;
  /** The caller is an engine (`callerIsEngine`); a forced close is refused it. */
  readonly engine?: boolean;
}

/**
 * Run the five gates and, unless this is a dry run, close the session.
 *
 * The order is the point: the state flips first, then the bookkeeping is
 * committed and pushed. A close that pushed before flipping would leave the
 * remote holding a session the record still calls in flight.
 */
export function close(sessionsDir: string, options: CloseCliOptions = {}): number {
  const dryRun = options.dryRun === true;
  const forced = options.forced === true;
  if (!isDirectory(sessionsDir)) {
    writeErr(`close: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  // A forced close skips the working-tree, push and freshness gates and
  // promotes every open session of the plan. A beta session of 2026-09-20
  // ended with uncommitted code by an engine's own hand; an engine that asks
  // is refused as it is at a forced cancel, and nothing is written. The
  // driver's own close is never forced, so a driven close is untouched.
  if (forced && options.engine === true) {
    writeErr(
      `close: ${isAPersonsVerb(
        "close --force",
        "closes every open session of the plan past its bookkeeping gates",
        "a person forces a close from an interactive terminal of their own, and only to abandon a whole plan",
      )}\n`,
    );
    return EXIT_BOUNDARY;
  }
  let lock: string;
  try {
    // With the timeout, not a single attempt: a driven close runs as a job
    // while the driver keeps polling, and every poll saves the run under
    // this same lock for a moment. A close that met that moment refused at
    // once and paused the session at its last phase -- once in a hundred
    // walks on a loaded machine, and undiagnosable until the walk showed
    // the job's log. A close can wait the seconds the other verbs wait.
    lock = acquireLockWithTimeout(sessionsDir, `close_session/${process.pid}`);
  } catch (error) {
    if (!(error instanceof LockContentionError)) throw error;
    writeErr(`close: refused -- ${error.message}\n`);
    return EXIT_BOUNDARY;
  }
  try {
    const raw = readRawSessionState(sessionsDir);
    const normalized = raw ? derivedView(raw) : null;
    const current = (normalized?.["currentSession"] ?? null) as number | null;
    if (current === null) {
      const status = normalized?.["status"] ?? null;
      if (status === STATUS_COMPLETE) {
        writeOut("close: already closed (noop).\n");
        return EXIT_OK;
      }
      writeErr(
        "close: refused -- no session is in flight under " +
          `${sessionsDir} (status=${pythonRepr(status)}).\n`,
      );
      return EXIT_BOUNDARY;
    }

    // Before the gates and not as one of them. A gate answers a question
    // about evidence that exists; this is a refusal to produce evidence at
    // all, and `--force` bypasses bookkeeping gates -- it must not become a
    // way past this.
    const switched = refuseIfResolvingFromSource(repoRootFor(sessionsDir), "the close");
    if (switched !== null) {
      writeErr(`close: refused -- ${switched}\n`);
      return EXIT_GATE_FAILED;
    }
    // Measured here and not taken from the driver: the close is the verb that
    // passes the evidence gates, so it reads the same fact the driver did.
    const noChange = sessionChangedNothing(sessionsDir);
    if (!dryRun) cardUnapprovedPlan(sessionsDir);
    const results = runGates(sessionsDir, { forced, noChange });
    const width = Math.max(...results.map((row) => row.name.length));
    for (const row of results) {
      // One bullet per gate, a level in from the close's own sentences: the
      // rows are the detail under the close, and in the framework's terminal
      // they sit under the line that announced the close job. What the row
      // SAYS is `renderGateRow`'s, shared with the packaging run, because a
      // gate reads the same wherever it is shown or the two screens disagree
      // about the same fact.
      writeOut(`    ${renderGateRow(row, width)}\n`);
    }
    const failed = results.filter((row) => !row.passed);
    if (dryRun) {
      writeOut(
        `close --dry-run: ${results.length - failed.length}/` +
          `${results.length} gates pass; nothing written.\n`,
      );
      return failed.length === 0 ? EXIT_OK : EXIT_GATE_FAILED;
    }
    if (failed.length > 0) {
      writeErr(`close: refused -- ${failed.length} gate(s) failed.\n`);
      return EXIT_GATE_FAILED;
    }

    const repoRoot = repoRootFor(sessionsDir);
    let verdict: unknown = null;
    if (repoRoot) {
      const row = latestRound(repoRoot, current);
      // The gate's decision, not the reviewer's word: the row keeps that.
      if (row && row["verdict"] !== null && row["verdict"] !== undefined) {
        verdict = sessionVerdict(
          String(row["verdict"]),
          row["blocking"] !== false,
          roundCards(readRounds(repoRoot, current)).length,
        );
      }
    }
    const held = heldPush(sessionsDir, current);
    // Read before the close's own commit: what these say is of the work, and
    // the land has already committed and pushed it, or held it.
    const pushFacts = repoRoot && held === null && !localOnly(repoRoot) ? readPushFacts(repoRoot) : null;
    const pushed = pushFacts !== null && pushFacts.upstream !== null && pushFacts.ahead === 0;
    const unpushedBefore = pushed ? unpushedWork(sessionRows(raw)) : [];

    flipStateToClosed(sessionsDir, {
      verdict: verdict === null || verdict === undefined ? null : String(verdict),
      forced,
      noChange,
      ...(repoRoot
        ? {
            work: {
              committed: noChange || forced ? null : runGit(repoRoot, ["rev-parse", "HEAD"]).stdout || null,
              pushed,
            },
          }
        : {}),
    });
    // Said where the session ends: a person let it past a stop, and the
    // verdict above is still whatever it truly was.
    const exceptions = repoRoot ? readExceptions(repoRoot, current).length : 0;
    writeOut(
      `close: session ${sessionDisplayNumber(current, lineOfSessionsDir(sessionsDir))} of ` +
        `${SESSIONS_DIRNAME} closed` +
        (verdict ? ` (${String(verdict)})` : "") +
        (exceptions > 0 ? ` with ${exceptions} authorised exception(s)` : "") +
        ".\n",
    );
    if (held !== null) {
      writeOut(
        `close: committed on this machine and not pushed: ${held}. A person decides ${DECIDE_WHERE}.\n`,
      );
    }
    for (const line of steppedOverLines(sessionsDir, current as number)) {
      writeOut(`${line}\n`);
    }

    if (repoRoot) {
      const bookkeeping = SET_BOOKKEEPING_COMMIT_BASENAMES.map((name) =>
        join(sessionsDir, name),
      ).filter(isFile);
      if (bookkeeping.length > 0) {
        runGit(repoRoot, ["add", "--", ...bookkeeping]);
      }
      const committed = commitAsFramework(repoRoot, `Close session ${sessionId(current, lineOfSessionsDir(sessionsDir))} of ${SESSIONS_DIRNAME}`);
      if (
        committed.code !== 0 &&
        !committed.stderr.toLowerCase().includes("nothing to commit")
      ) {
        writeErr(`close: state flipped but commit failed: ${committed.stderr}\n`);
        return EXIT_GATE_FAILED;
      }
      if (!localOnly(repoRoot) && held === null) {
        const pushed = runGit(repoRoot, ["push"]);
        if (pushed.code !== 0) {
          writeErr(
            "close: state flipped and committed but push " +
              `failed: ${pushed.stderr}. Run \`git push\` manually.\n`,
          );
          return EXIT_GATE_FAILED;
        }
        // The round refs ride with the branch or the baselines this session
        // recorded stay on this machine: a bare push carries them only on a
        // clone that `ensureRoundRefspecs` has configured, and the close does
        // not assume that.
        // Those of the sessions this push released from being held go too.
        for (const number of unpushedBefore) pushRoundRefs(repoRoot, number);
        const refs = pushRoundRefs(repoRoot, current);
        if (refs.error) {
          writeErr(
            "close: state flipped, committed and pushed, but " +
              `the round refs did not push: ${refs.error}. Run: git ` +
              `push ${upstreamRemote(repoRoot)} ` +
              `'${roundRefsPrefix(repoRoot, current)}*:` +
              `${roundRefsPrefix(repoRoot, current)}*'\n`,
          );
          return EXIT_GATE_FAILED;
        }
        if (refs.pushed.length > 0) {
          writeOut(
            `close: pushed ${refs.pushed.length} round ref(s) under ` +
              `${roundRefsPrefix(repoRoot, current)}.\n`,
          );
        }
      }
    }
    writeWhatComesNext(sessionsDir);
    return EXIT_OK;
  } finally {
    releaseLock(lock);
  }
}

/**
 * What comes next, printed at the close.
 *
 * The close is the exact moment the operator asks "what now", and until this
 * existed the answer lived in a source comment: the ledger grows to the plan
 * at the next registration, so a planning session whose whole deliverable was
 * new headings closed on a record that said the project was finished. Reading
 * the projection rather than re-deriving keeps one answer to the question --
 * the Explorer renders the same two numbers.
 *
 * Best-effort by construction. A close that has already flipped the state and
 * pushed its bookkeeping must not fail because a courtesy line could not be
 * computed, so an unreadable plan or projection prints nothing at all.
 */
function writeWhatComesNext(sessionsDir: string): void {
  let repository: Record<string, unknown>;
  let rows: unknown;
  try {
    const projection = buildProjection(sessionsDir);
    repository = (projection["repository"] ?? {}) as Record<string, unknown>;
    rows = projection["sessions"];
  } catch {
    return;
  }
  const next = repository["nextSession"];
  if (!Number.isInteger(next)) {
    writeOut("close: no session is left to run; the plan declares no more.\n");
    return;
  }
  const planned = Number(repository["plannedSessions"] ?? 0);
  const total = repository["totalSessions"];
  const completed = Number(repository["sessionsCompleted"] ?? 0);
  const remaining =
    typeof total === "number" ? Math.max(total - completed, 0) : null;
  // "Registers" and "starts" are not the same act under the vocabulary this
  // projection now uses: a `not-started` row is already in the ledger, and
  // only a `planned` one is written by the next start. Saying "registers" for
  // both would contradict the distinction one line above it.
  const sessions = Array.isArray(rows) ? rows : [];
  const nextIsPlanned =
    sessions.find((s) => isRecord(s) && s["number"] === next)?.["status"] ===
    "planned";
  writeOut(
    `close: next is session ${sessionDisplayNumber(next, lineOfSessionsDir(sessionsDir))}` +
      (remaining === null ? "" : ` -- ${remaining} of ${total} left to run`) +
      (planned > 0
        ? `, ${planned} of them declared by the plan and not yet registered`
        : "") +
      `. It ${nextIsPlanned ? "registers" : "starts"} on the next ` +
      "`dabbler session start`.\n",
  );
}

// --- migrate (a set-scoped repository, carried forward exactly once) ----------

const MIGRATED_FILES: readonly (readonly [string, string])[] = [
  ["activity-log.json", "activity-log.json"],
  ["change-log.md", "change-log.md"],
  ["decisions-log.md", "decisions-log.md"],
  ["project-work-plan.md", "project-work-plan.md"],
  ["spec.md", "session-plan.md"],
];

/**
 * The legacy ledger as v5 session records.
 *
 * A cancelled set becomes cancelled sessions. That is the only honest
 * reading: the set said this work would not run, and after the collapse
 * there is nowhere but the session to say so.
 */
function v5SessionsFromLegacy(
  normalized: Record<string, unknown>,
): Record<string, unknown>[] {
  const setCancelled = canonicalizeStatus(normalized["status"]) === STATUS_CANCELLED;
  const sessions: Record<string, unknown>[] = [];
  const entries = normalized["sessions"];
  for (const entry of Array.isArray(entries) ? entries : []) {
    const source = isRecord(entry) ? entry : {};
    const record: Record<string, unknown> = {
      number: source["number"] ?? null,
      title: source["title"] || `Session ${pythonStr(source["number"])}`,
      status: canonicalizeStatus(source["status"]),
    };
    for (const key of [
      "startedAt",
      "completedAt",
      "orchestrator",
      "verificationVerdict",
      "verification",
      "type",
    ]) {
      if (source[key] !== null && source[key] !== undefined) record[key] = source[key];
    }
    for (const key of ["startedAt", "completedAt", "orchestrator", "verificationVerdict"]) {
      if (!(key in record)) record[key] = null;
    }
    if (setCancelled && record["status"] !== STATUS_COMPLETE) {
      record["preCancelStatus"] = record["status"];
      record["status"] = STATUS_CANCELLED;
    }
    sessions.push(record);
  }
  return sessions;
}

export interface MigrateCliOptions {
  readonly dryRun?: boolean;
}

/**
 * Carry one set-scoped directory forward into the repository's sessions
 * root.
 *
 * Run once, and refused once the root carries a record: a second migration
 * would fold a second set's numbering over the first, and two sets' session
 * 3 are not the same session. Everything it writes it writes through the
 * sanctioned writer, so the state-writes ledger covers the migrated file
 * exactly as it covers a registration.
 */
export function migrate(
  legacySetDir: string,
  sessionsDir: string,
  options: MigrateCliOptions = {},
): number {
  const dryRun = options.dryRun === true;
  if (!isDirectory(legacySetDir)) {
    writeErr(`migrate: not a directory: ${legacySetDir}\n`);
    return EXIT_USAGE;
  }
  const raw = readRawLegacyState(legacySetDir);
  if (raw === null) {
    writeErr(`migrate: no session-state.json under ${legacySetDir}\n`);
    return EXIT_USAGE;
  }
  if (readRawSessionState(sessionsDir) !== null) {
    writeErr(
      `migrate: refused -- ${sessionsDir} already carries a session ` +
        "record. A repository is migrated once; a second set folded " +
        "over the first would renumber work that is already closed.\n",
    );
    return EXIT_BOUNDARY;
  }

  const normalized = normalizeLegacyState(raw, join(legacySetDir, "spec.md"));
  const sessions = v5SessionsFromLegacy(normalized);
  if (sessions.length === 0) {
    writeErr(`migrate: ${legacySetDir} declares no sessions\n`);
    return EXIT_USAGE;
  }
  const state: Record<string, unknown> = {
    schemaVersion: SCHEMA_VERSION,
    sessions,
  };
  if ("forceClosed" in raw) state["forceClosed"] = raw["forceClosed"];

  const repoRoot = repoRootFor(dirname(sessionsDir)) ?? repoRootFor(legacySetDir);
  const runsFrom = repoRoot
    ? join(repoRoot, RUNS_DIRNAME, basename(legacySetDir))
    : null;
  const moves = MIGRATED_FILES.filter(([src]) =>
    isFile(join(legacySetDir, src)),
  ).map(([src, dst]) => [join(legacySetDir, src), join(sessionsDir, dst)] as const);

  if (dryRun) {
    writeOut(
      dumps(
        {
          sessions: sessions.length,
          files: moves.map(([, dst]) => relative(sessionsDir, dst)),
          runs: runsFrom !== null && isDirectory(runsFrom) ? runsFrom : null,
        },
        { indent: 2 },
      ) + "\n",
    );
    return EXIT_OK;
  }

  mkdirSync(sessionsDir, { recursive: true });
  for (const [src, dst] of moves) copyPreservingTimes(src, dst);
  // The ledger moves with the sessions it describes: rounds recorded under
  // the old address are the same rounds, and leaving them behind would make
  // every migrated session look unverified.
  if (runsFrom !== null && isDirectory(runsFrom)) {
    const runsTo = join(repoRoot!, RUNS_DIRNAME);
    for (const name of readdirSync(runsFrom)) {
      const target = join(runsTo, name);
      if (existsSync(target)) continue;
      moveEntry(join(runsFrom, name), target);
    }
    try {
      rmdirSync(runsFrom);
    } catch {
      // Not empty, or already gone; either way the move stands.
    }
  }
  try {
    validateAndWriteState(sessionsDir, state);
  } catch (error) {
    if (!(error instanceof SessionStateInvariantError)) throw error;
    writeErr(`migrate: refused -- ${error.message}\n`);
    return EXIT_GATE_FAILED;
  }
  writeOut(dumps({ sessions: sessions.length, sessionsDir }) + "\n");
  return EXIT_OK;
}

/** `shutil.copy2`: the bytes, and the times that say when they were written. */
function copyPreservingTimes(src: string, dst: string): void {
  copyFileSync(src, dst);
  const stats = statSync(src);
  utimesSync(dst, stats.atime, stats.mtime);
}

/** `shutil.move`: a rename where the filesystem allows one, a copy where not. */
function moveEntry(src: string, dst: string): void {
  try {
    renameSync(src, dst);
    return;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EXDEV") throw error;
  }
  cpSync(src, dst, { recursive: true, preserveTimestamps: true });
  rmSync(src, { recursive: true, force: true });
}

// --- cancel / restore ---------------------------------------------------------

const RESTORABLE_STATUSES: readonly unknown[] = [
  STATUS_NOT_STARTED,
  STATUS_IN_PROGRESS,
  STATUS_COMPLETE,
];

/** A boundary rule's answer: the words it refuses with, or nothing. */
export interface BoundaryRuling {
  readonly refusal: string | null;
  readonly exitCode: number;
}

const ALLOWED: BoundaryRuling = { refusal: null, exitCode: EXIT_OK };

/**
 * Whether this session may be cancelled, decided from its own record.
 *
 * A session already cancelled is settled. One in flight may be cancelled by
 * a person, with the reason the verb requires: the cancellation unwinds
 * nothing, so the tree is left as it was, and the loop reads the ledger
 * before every act it cannot take back. Who may ask is decided by the verb
 * (`cancel`), not here: this ruling reads the record alone.
 */
export function judgeCancellation(
  record: Record<string, unknown>,
  sessionNumber: number,
  line: string | null = null,
): BoundaryRuling {
  const prior = canonicalizeStatus(record["status"]);
  if (prior === STATUS_CANCELLED) {
    return {
      refusal: `session ${sessionDisplayNumber(sessionNumber, line)} is already cancelled`,
      exitCode: EXIT_BOUNDARY,
    };
  }
  return ALLOWED;
}

/**
 * Write the cancellation onto the record.
 *
 * The status it had is kept, because a restore has to have something to go
 * back to; a status outside the restorable set is not kept, and the restore
 * then falls back rather than reviving a state that was never a session's.
 */
export function applyCancellation(
  record: Record<string, unknown>,
  reason: string,
  at: string,
): void {
  const prior = canonicalizeStatus(record["status"]);
  if (RESTORABLE_STATUSES.includes(prior)) record["preCancelStatus"] = prior;
  record["status"] = STATUS_CANCELLED;
  record["cancelledReason"] = reason;
  record["cancelledAt"] = at;
}

/** Whether there is a cancellation to undo. */
export function judgeRestoration(
  record: Record<string, unknown>,
  sessionNumber: number,
  line: string | null = null,
): BoundaryRuling {
  if (canonicalizeStatus(record["status"]) === STATUS_CANCELLED) return ALLOWED;
  return {
    refusal:
      `refused -- session ${sessionDisplayNumber(sessionNumber, line)} is not ` +
      "cancelled; there is nothing to restore.",
    exitCode: EXIT_BOUNDARY,
  };
}

/**
 * Undo the cancellation, and answer with the status the session went back
 * to. A record that kept no prior status falls back to not-started rather
 * than to whatever it happens to hold.
 */
export function applyRestoration(
  record: Record<string, unknown>,
  reason: string,
): unknown {
  let prior: unknown = record["preCancelStatus"] ?? null;
  delete record["preCancelStatus"];
  if (!RESTORABLE_STATUSES.includes(prior)) prior = STATUS_NOT_STARTED;
  record["status"] = prior;
  delete record["cancelledReason"];
  delete record["cancelledAt"];
  if (reason) record["restoredReason"] = reason;
  return prior;
}

function sessionRecord(
  state: Record<string, unknown>,
  number: number,
): Record<string, unknown> | null {
  const sessions = state["sessions"];
  for (const record of Array.isArray(sessions) ? sessions : []) {
    if (isRecord(record) && record["number"] === number) return record;
  }
  return null;
}

/**
 * Cancel one session.
 *
 * A repository has no set to cancel, so what is cancelled is the piece of
 * work, and the reason rides on the session record rather than in a marker
 * file beside it.
 */
/**
 * What an engine's shell carries and a person's does not. `DABBLER_DRIVEN`
 * is a driver job's and `DABBLER_ENGINE_TERMINAL` is set by the extension on
 * the terminal it opens for the AI's CLI, so it holds for an engine nobody
 * measured; the rest are each vendor's own, as read in
 * `docs/design/engine-environment-markers.md`. Exact names and never a
 * prefix: a person's environment may hold a `COPILOT_*` variable of its own.
 */
export const ENGINE_MARKERS: readonly string[] = [
  "DABBLER_DRIVEN",
  "DABBLER_ENGINE_TERMINAL",
  "CLAUDECODE",
  "COPILOT_CLI",
  "COPILOT_AGENT_SESSION_ID",
];

/**
 * Whether the caller is an engine rather than a person at a terminal. A
 * person's shell carries none of the markers, and the extension's
 * in-process calls are a person's clicks.
 */
export function callerIsEngine(env: NodeJS.ProcessEnv = process.env): boolean {
  return ENGINE_MARKERS.some((name) => Boolean(env[name]));
}

/** How many of the extension's in-process calls are running: each is a person's click. */
let clicks = 0;

/**
 * Run `work` as a person's click. The extension's in-process calls pass
 * through no shell and no terminal, and are a person's by construction: a
 * button was pressed, and a modal confirmed it.
 */
export async function asAPersonsClick<T>(work: () => T | Promise<T>): Promise<T> {
  clicks += 1;
  try {
    return await work();
  } finally {
    clicks -= 1;
  }
}

/**
 * Whether a person is where this command was run -- asked of the verbs that
 * are a person's. A click is a person, an engine's marker is an engine
 * (`docs/design/engine-environment-markers.md`), and anything else is a
 * person. Interactive stdin is not asked: a VS Code terminal on Windows may
 * not report one, and requiring it left a person at their own terminal with
 * no way past a stop.
 */
export function personIsPresent(env: NodeJS.ProcessEnv = process.env): boolean {
  if (clicks > 0) return true;
  return !callerIsEngine(env);
}

/** The refusal an engine meets at a verb that is a person's, in `personsVerb`'s words. */
export function isAPersonsVerb(...words: Parameters<typeof personsVerb>): string {
  return underRule(9, `refused -- ${personsVerb(...words)}`);
}

/** The framework's own files a cancellation commits, and nothing else. */
const CANCEL_COMMIT_BASENAMES: readonly string[] = [
  "sessions.json",
  "activity-log.json",
  "project-work-plan.md",
];

/**
 * Commit the cancellation's own record: those of the three files that exist
 * and are changed, by path, so anything else uncommitted -- staged or not --
 * is left exactly as it was; `alsoRepoPaths` are other framework-written
 * files the same commit carries. Nothing is pushed. Returns why the commit
 * failed, or null.
 */
function commitFrameworkFiles(
  sessionsDir: string,
  message: string,
  alsoRepoPaths: readonly string[] = [],
): string | null {
  const repoRoot = repoRootFor(sessionsDir);
  if (repoRoot === null) return null;
  const paths = [
    ...CANCEL_COMMIT_BASENAMES.map((name) => resolve(sessionsDir, name)),
    ...alsoRepoPaths.map((path) => resolve(repoRoot, path)),
  ].filter(isFile);
  if (paths.length === 0) return null;
  const changed = runGit(repoRoot, ["status", "--porcelain", "--", ...paths]);
  if (changed.code !== 0 || changed.stdout.trim() === "") return null;
  runGit(repoRoot, ["add", "--", ...paths]);
  const committed = commitAsFramework(repoRoot, message, paths);
  if (committed.code !== 0 && !`${committed.stdout}${committed.stderr}`.toLowerCase().includes("nothing to commit")) {
    return committed.stderr.trim() || committed.stdout.trim();
  }
  return null;
}

/**
 * The cancelled session's page, committed and pushed where there is an
 * upstream. `.dabbler/runs/` is this machine's, so the page is the only
 * record of a cancelled session anyone else can read -- and the failure that
 * most needs reading is often the one that ended in a cancel. The record is
 * already written, so whatever goes wrong here is said and never refuses it.
 */
function writeCancelledPage(sessionsDir: string, sessionNumber: number): void {
  const repoRoot = repoRootFor(sessionsDir);
  if (repoRoot === null) return;
  let carry: TranscriptCarry;
  try {
    carry = transcriptCarry(repoRoot);
  } catch (error) {
    writeErr(`cancel: no transcript written: ${error instanceof Error ? error.message : String(error)}\n`);
    return;
  }
  if (carry === "off") return;
  const page = commitSessionTranscript(repoRoot, sessionNumber, {
    jobs: carry === "full" ? "all" : "failed",
    sessionsDir,
  });
  if (page.outcome === "kept") return;
  if (page.outcome !== "committed") {
    writeErr(`cancel: the session is cancelled, but its transcript was not committed: ${page.why}\n`);
    return;
  }
  if (runGit(repoRoot, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]).code !== 0) return;
  const held = heldPush(sessionsDir);
  if (held !== null) {
    writeErr(`cancel: the transcript ${page.path} is committed and not pushed: ${held}\n`);
    return;
  }
  const pushed = runGit(repoRoot, ["push"]);
  if (pushed.code !== 0) {
    writeErr(`cancel: the transcript ${page.path} is committed, but git push failed: ${firstLine(pushed.stderr)}\n`);
  }
}

// --- a person's decisions on cards ----------------------------------------------

/**
 * Push the checked-out branch, to its upstream, or to the one remote there is
 * where it has none yet. Answers why it could not, or null.
 */
export function pushBranch(repoRoot: string): string | null {
  let args = ["push"];
  if (runGit(repoRoot, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]).code !== 0) {
    const branch = runGit(repoRoot, ["rev-parse", "--abbrev-ref", "HEAD"]).stdout;
    const remotes = runGit(repoRoot, ["remote"]).stdout.split(/\r?\n/).filter((name) => name !== "");
    if (remotes.length !== 1) {
      return (
        `branch ${branch} has no upstream and this repository has ${remotes.length} remotes, so which ` +
        "one is the trunk's is yours to say. The commit landed and nothing is lost: run " +
        `\`git push --set-upstream <remote> ${branch}\` with the remote it belongs on.`
      );
    }
    args = ["push", "--set-upstream", remotes[0]!, branch];
  }
  const pushed = runGit(repoRoot, args);
  return pushed.code === 0 ? null : `the push was refused: ${pushed.stderr.trim().slice(-300)}`;
}

/** A card's words on one line, so nothing in them can read as a heading of the plan. */
function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * The session plan with one section inserted as the next session, and where
 * each session after it went. A session that has run, or was cancelled, keeps
 * its number, because its record is filed under it; those still to run move up
 * one place each, and every "session N" that named one of them moves with it.
 * Pure: the text, the rows and the section's title and body in.
 */
export function insertSession(
  plan: string,
  rows: readonly Record<string, unknown>[],
  title: string,
  body: string,
): { readonly plan: string; readonly number: number; readonly moved: ReadonlyMap<number, number> } {
  const headings = parseSessionPlans(plan).map((entry) => entry.number);
  const settled = new Set(
    rows.filter((row) => ["complete", "cancelled", "in-progress"].includes(String(row["status"]))).map((row) => Number(row["number"])),
  );
  const ran = rows.filter((row) => row["status"] === "complete").map((row) => Number(row["number"]));
  let number = ran.length > 0 ? Math.max(...ran) + 1 : 1;
  while (settled.has(number)) number += 1;
  const known = [...new Set([...headings, ...rows.map((row) => Number(row["number"]))])];
  const toRun = known.filter((n) => n >= number && !settled.has(n)).sort((a, b) => a - b);
  const last = Math.max(number - 1, ...known);
  const moved = new Map(toRun.map((n, index): [number, number] => [n, toRun[index + 1] ?? last + 1]));
  const total = Math.max(last + 1, number);

  const eol = plan.includes("\r\n") ? "\r\n" : "\n";
  const lines = plan.split(/\r?\n/);
  const at = lines.findIndex((line) => new RegExp(`^###\\s+Session\\s+${number}\\b`).test(line));
  const renumber = (text: string): string =>
    text
      .replace(/\bsessions?\s+\d+(?:(?:\s*,\s*(?:and\s+|or\s+)?|\s+(?:to|and|or|through)\s+|\s*[-\u2013]\s*)\d+)*/gi, (match) =>
        match.replace(/\d+/g, (n) => String(moved.get(Number(n)) ?? n)),
      )
      .replace(/^(###\s+Session\s+\d+\s+of\s+)(\d+)/gm, (whole, head: string, of: string) =>
        Number(of) === last ? `${head}${total}` : whole,
      );
  const section = `### Session ${number} of ${total}: ${title}\n\n${body.trim()}\n`;
  const before = renumber((at === -1 ? lines : lines.slice(0, at)).join("\n")).trimEnd();
  const after = at === -1 ? "" : `\n${renumber(lines.slice(at).join("\n"))}`;
  return { plan: `${before}\n\n${section}${after}`.split("\n").join(eol), number, moved };
}

/** The section a person's cards become: each card in full, and what settles it. */
export function cardsSection(
  cards: readonly { readonly session: number; readonly card: Card }[],
  by: string,
  on: string,
): { readonly title: string; readonly body: string } {
  const sessions = [...new Set(cards.map((item) => item.session))].join(" and ");
  const where = [...new Set(cards.flatMap((item) => item.card.where.map((path) => path.replace(/:\d+(?:-\d+)?$/, ""))))];
  const one = cards.length === 1;
  const plans = cards.filter(({ card }) => card.change !== undefined);
  return {
    title: `Settle what session ${sessions} left to a person`,
    body: [
      ...(where.length > 0 ? [`Scope: ${where.map((path) => `\`${path}\``).join(", ")}`, ""] : []),
      `**Why.** Session ${sessions} finished with ${plans.length === 0 ? "work no review accepted" : "something only a person can settle"}. On ${on}, ${by} sent the question ` +
        "to this session. This session starts on top of that work, and nothing is pushed until it passes; " +
        "then the framework pushes both.",
      "",
      ...cards.flatMap(({ card }, index) => [
        `**Card ${index + 1} -- ${oneLine(card.question)}**`,
        "",
        ...(card.change === undefined ? [] : [
          "The session's section is put back as it was last approved. The edited text, in full:",
          "",
          // Quoted, so no line of it reads as a heading of this plan.
          ...(card.change.proposed || "(the edit took the section out)").split("\n").map((line) => `> ${line}`.trimEnd()),
          "",
        ]),
        ...(card.plan === "" ? [] : [`- The plan: ${oneLine(card.plan)}`]),
        ...(card.change !== undefined ? [`- ${oneLine(card.concern)}`] : [
          `- The reviewer's concern: ${oneLine(card.concern)}`,
          `- The author's reason: ${oneLine(card.reason)}`,
        ]),
        ...(card.where.length > 0 ? [`- Where: ${card.where.map((path) => `\`${oneLine(path)}\``).join(", ")}`] : []),
        "",
      ]),
      `**What this session does.** It settles ${one ? "the card" : "each card"}: ` +
        (plans.length === cards.length ? "" : "it takes the work out, or changes it " +
        "so that the concern no longer holds. Keeping work on a card is asked for by this section where the " +
        "concern is met. ") +
        (plans.length === 0 ? "" : "where a card is an edited plan, it makes the work what that text asks for, and takes out what that text no longer asks for. ") +
        "A session that changes nothing settles nothing, and its cards go back to the person.",
      "",
      "**Non-goals.**",
      "",
      `- Anything the ${one ? "card does" : "cards do"} not name.`,
    ].join("\n"),
  };
}

/** The section commits made outside a session become: each of them, and what reviewing them is. */
export function outsideCommitsSection(
  commits: readonly OutsideCommit[],
  by: string,
  on: string,
): { readonly title: string; readonly body: string } {
  const one = commits.length === 1;
  const files = [...new Set(commits.flatMap((item) => item.files))];
  const bypassed = bypassedSessions(commits);
  return {
    title: `Review ${countedOutside(commits).replace(/^1 /, "a ")}`,
    body: [
      `Scope: ${files.map((path) => `\`${path}\``).join(", ")}`,
      "",
      (bypassed.length === 0
        ? `**Why.** No session made ${one ? "this commit, so no review has read it" : "these commits, so no review has read them"}. `
        : `**Why.** The record shows no reviewer's pass for ${one ? "this commit" : "these commits"}. `) + `On ${on}, ${by} sent ${one ? "it" : "them"} to this session. ` +
        `Its review starts from the commit before ${one ? "it" : "the oldest of them"}, so the reviewer reads ${one ? "it" : "them"} as part of the whole change, with everything committed since.`,
      "",
      ...commits.map((item) => `- \`${item.commit.slice(0, 7)}\` ${oneLine(item.subject)}, by ${oneLine(item.by)}: ${item.files.map((path) => `\`${path}\``).join(", ")}${bypassedSessions([item]).map((said) => `; ${said}`).join("")}`),
      "",
      `**What this session does.** It reads ${one ? "the commit" : "each commit"}, corrects what is wrong in it, and brings the tests of the files it changed up to date. ` +
        "What is right stays as it is: this session is reviewed and tested even where it changes nothing.",
      "",
      "**Non-goals.**",
      "",
      `- Anything the ${one ? "commit does" : "commits do"} not touch.`,
    ].join("\n"),
  };
}

export interface DecideOptions {
  readonly decisions: readonly { readonly card: string; readonly choice: CardChoice; readonly reason?: string }[];
  /** `shownMark` as the cards were shown with it. */
  readonly asOf: string;
  /** Say what would happen, and do nothing. */
  readonly dryRun?: boolean;
}

type Decided = { readonly exitCode: number } & CardsDecided;
type RefuseDecision = (says: string, exitCode?: number) => Decided;

/** The rows, the cards and the commits sent to a session, moved with an inserted section, and the row of the new session. */
function insertRow(state: Record<string, unknown>, inserted: ReturnType<typeof insertSession>, title: string): void {
  const rows = sessionRows(state);
  const { number, moved } = inserted;
  const follow = <T extends { readonly decision?: { readonly session?: number } }>(item: T): T => {
    const to = item.decision?.session;
    return to === undefined ? item : { ...item, decision: { ...item.decision, session: moved.get(to) ?? to } };
  };
  for (const row of rows) {
    row["number"] = moved.get(Number(row["number"])) ?? row["number"];
    if (cardsOf(row).length > 0) row["cards"] = cardsOf(row).map(follow);
  }
  const outside = outsideCommitsOf(state);
  if (outside !== null) state["outsideCommits"] = { ...outside, commits: outside.commits.map(follow) };
  rows.push({ number, title, status: STATUS_NOT_STARTED });
  state["sessions"] = rows.sort((left, right) => Number(left["number"]) - Number(right["number"]));
}

/** Why an uncommitted session plan stops a decision that writes to it, or null. */
function planIsBeingEdited(repoRoot: string, planPath: string): string | null {
  if (runGit(repoRoot, ["status", "--porcelain", "--", planPath]).stdout.trim() === "") return null;
  return `${SESSION_PLAN_FILENAME} has changes nobody has committed, and this decision writes to it. Commit or undo them, then apply again.`;
}

const NO_NAME =
  "the record names who decided, and git has no user.name here. Set it once: git config --global user.name \"Your Name\"";

/**
 * The session plan with each decided change to a closed session's section
 * carried out: an approved one reads as it was edited, and one sent to a
 * session is put back as it was last approved.
 */
function withDecidedPlans(plan: string, rows: readonly Record<string, unknown>[], sessions: ReadonlySet<number>): string {
  let text = plan;
  for (const row of rows) {
    const number = Number(row["number"]);
    for (const { change, decision } of sessions.has(number) ? cardsOf(row) : []) {
      if (change === undefined || decision === undefined) continue;
      const section = decision.choice === "approve" ? change.proposed : change.approved;
      if ((planSection(text, number) ?? "") !== section) text = withPlanSection(text, number, section);
    }
  }
  return text;
}

/**
 * A person's decisions on the cards they were shown. Each is recorded with
 * their name. Nothing else happens while a card is still undecided; then the
 * cards sent to a session become one section, inserted next, and with none
 * sent the held commits are pushed. While a session runs the one decision
 * taken is an approval of the change proposed to its plan.
 *
 * It is reached through the in-process contract and by no command: a person
 * is told from an AI by where the decision was made, and an engine has every
 * command line this machine has.
 */
export function decideCards(sessionsDir: string, options: DecideOptions): Decided {
  const refuse: RefuseDecision = (says, exitCode = EXIT_BOUNDARY) => ({ exitCode, says, pushed: false, inserted: null });
  const repoRoot = repoRootFor(sessionsDir);
  if (repoRoot === null) return refuse("not inside a git repository, so there is no held work to decide on.");
  let lock: string;
  try {
    lock = acquireLockWithTimeout(sessionsDir, `decide/${process.pid}`);
  } catch (error) {
    if (!(error instanceof LockContentionError)) throw error;
    return refuse(error.message);
  }
  try {
    const raw = readRawSessionState(sessionsDir);
    if (raw === null) return refuse("there is no session record here.");
    const onCommits = options.decisions.find((decision) => decision.card === OUTSIDE_COMMITS_ITEM);
    if (onCommits === undefined) return decideShownCards(sessionsDir, repoRoot, raw, options, refuse);
    if (options.asOf !== shownMark(repoRoot, onDiskState(raw))) {
      return refuse("what waits for you changed since this was shown, so nothing was done. Read it again and decide on what it says now.");
    }
    // The cards decided with them are tried first, so that a refusal of one leaves nothing half done.
    const cards = options.decisions.filter((decision) => decision !== onCommits);
    const tried = cards.length === 0 ? null : decideShownCards(sessionsDir, repoRoot, raw, { ...options, decisions: cards, dryRun: true }, refuse);
    if (tried !== null && tried.exitCode !== EXIT_OK) return tried;
    const done = decideOutsideCommits(sessionsDir, repoRoot, onDiskState(raw), onCommits, options.dryRun === true, refuse);
    if (tried === null || done.exitCode !== EXIT_OK) return done;
    const now = options.dryRun === true ? null : readRawSessionState(sessionsDir);
    const rest = now === null
      ? tried
      : decideShownCards(sessionsDir, repoRoot, now, { decisions: cards, asOf: shownMark(repoRoot, onDiskState(now)) }, refuse);
    return { ...rest, says: `${done.says} ${rest.says}`, inserted: rest.inserted ?? done.inserted };
  } finally {
    releaseLock(lock);
  }
}

/**
 * A person's decision on the commits made outside a session, all of them at
 * once. Approving changes no file of the work, so it is taken while a session
 * runs too, and that session's own commit carries it; the plan is added to
 * only between sessions.
 */
function decideOutsideCommits(
  sessionsDir: string,
  repoRoot: string,
  state: Record<string, unknown>,
  { choice, reason }: DecideOptions["decisions"][number],
  dryRun: boolean,
  refuse: RefuseDecision,
): Decided {
  const commits = undecidedOutsideCommits(state);
  if (commits.length === 0) return refuse("no commit made outside a session is undecided.");
  const running = sessionRows(state).some((row) => canonicalizeStatus(row["status"]) === STATUS_IN_PROGRESS);
  if (choice === "insert" && running) {
    return refuse("a session is running, and one is inserted in the plan only between sessions. Approve them now, or decide once it has closed.");
  }
  const why = (reason ?? "").trim();
  if (choice === "approve" && why === "") return refuse(underRule(9, "approving commits no review has read needs your reason, which is recorded with your name."));
  const by = reviewerName(repoRoot);
  if (by === null) return refuse(NO_NAME);
  const one = commits.length === 1;
  const counted = countedOutside(commits);
  const at = nowIsoSeconds();
  const planPath = join(sessionsDir, SESSION_PLAN_FILENAME);
  let inserted: ReturnType<typeof insertSession> | null = null;
  if (choice === "insert") {
    const edited = planIsBeingEdited(repoRoot, planPath);
    if (edited !== null) return refuse(edited);
    const section = outsideCommitsSection(commits, by, at.slice(0, 10));
    inserted = insertSession(existsSync(planPath) ? readFileSync(planPath, "utf8") : "", sessionRows(state), section.title, section.body);
    insertRow(state, inserted, section.title);
  }
  const says = inserted === null
    ? `${counted} approved: the record says ${by} let ${one ? "it" : "them"} through without a review, and why.`
    : `${counted} sent to a session of ${one ? "its" : "their"} own, inserted next in the session plan. Nothing is released until it passes.`;
  const answer = (exitCode: number, extra = "", pushed = false): Decided => ({ exitCode, says: `${says}${extra}`, pushed, inserted: inserted?.number ?? null });
  if (dryRun) return answer(EXIT_OK);

  const decided = new Set(commits.map((item) => item.commit));
  const decision = { choice, by, at, ...(inserted === null ? { reason: why } : { session: inserted.number }) };
  const record = outsideCommitsOf(state)!;
  state["outsideCommits"] = { ...record, commits: record.commits.map((item) => (decided.has(item.commit) ? { ...item, decision } : item)) };
  if (inserted !== null) writeFileSync(planPath, inserted.plan, "utf8");
  validateAndWriteState(sessionsDir, state);
  if (running) return answer(EXIT_OK);
  const failed = commitFrameworkFiles(
    sessionsDir,
    inserted === null ? `${by} let ${counted} through` : `Insert session ${sessionId(inserted.number, lineOfSessionsDir(sessionsDir))}: ${by} sent it ${counted}`,
    inserted === null ? [] : [relative(repoRoot, planPath)],
  );
  if (failed !== null) return answer(EXIT_WRITE_FAILED, ` The decision is written, but its commit failed: ${failed}`);
  if (runGit(repoRoot, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]).code !== 0 || heldPush(sessionsDir) !== null) return answer(EXIT_OK);
  const refusal = pushBranch(repoRoot);
  return refusal === null
    ? answer(EXIT_OK, "", true)
    : answer(EXIT_WRITE_FAILED, ` The decision is committed, but ${firstLine(refusal)}. Run \`git push\`, or the next session's push carries it.`);
}

/** The decisions on cards, under the lock `decideCards` holds and on the record it read. */
function decideShownCards(
  sessionsDir: string,
  repoRoot: string,
  raw: Record<string, unknown>,
  options: DecideOptions,
  refuse: RefuseDecision,
): Decided {
  const state = onDiskState(raw);
  const rows = sessionRows(state);
  const inFlight = rows.find((row) => canonicalizeStatus(row["status"]) === STATUS_IN_PROGRESS);
  if (inFlight !== undefined) {
    return approvePlanChange(sessionsDir, repoRoot, state, inFlight, options, refuse);
  }
  if (options.asOf !== shownMark(repoRoot, state)) {
    return refuse("the cards or the work changed since these were shown, so nothing was done. Read them again and decide on what they say now.");
  }
  const undecided = undecidedCards(rows);
  const chosen = new Map(options.decisions.map((decision) => [decision.card, decision.choice]));
  const unknown = [...chosen.keys()].filter((id) => !undecided.some((item) => item.card.id === id));
  if (chosen.size === 0 || unknown.length > 0) {
    return refuse(chosen.size === 0 ? "no card was decided, so nothing was done." : `no undecided card is called ${unknown.join(", ")}.`);
  }
  const by = reviewerName(repoRoot);
  if (by === null) {
    return refuse(NO_NAME);
  }

  const at = nowIsoSeconds();
  for (const row of rows) {
    if (!undecided.some((item) => item.session === row["number"])) continue;
    row["cards"] = cardsOf(row).map((card) => {
      const choice = chosen.get(card.id);
      return choice === undefined ? card : { ...card, decision: { choice, by, at } };
    });
    if (isRecord(row["outcome"])) {
      row["outcome"] = { ...row["outcome"], approved: cardsOf(row).every((card) => card.decision?.choice === "approve") };
    }
  }
  const approved = [...chosen.values()].filter((choice) => choice === "approve").length;
  const counted = (n: number): string => `${n} card${n === 1 ? "" : "s"}`;
  const said: string[] = [];
  if (approved > 0) {
    said.push(`${counted(approved)} approved: the record says ${by} approved ${approved === 1 ? "it" : "them"}, and never that the reviewer did.`);
  }
  if (chosen.size > approved) said.push(`${counted(chosen.size - approved)} sent to a session.`);

  const left = undecided.length - chosen.size;
  const sent = left > 0
    ? []
    : openCards(rows).filter((item) => item.state === "waiting" && item.card.decision?.session === undefined);
  const planPath = join(sessionsDir, SESSION_PLAN_FILENAME);
  let inserted: ReturnType<typeof insertSession> | null = null;
  let push = false;
  let candidate: string | null = null;
  // Only once every card is decided, as everything else that follows a decision is.
  const planNow = left > 0 || !existsSync(planPath) ? "" : readFileSync(planPath, "utf8");
  const planned = withDecidedPlans(planNow, left > 0 ? [] : rows, new Set(undecided.map((item) => item.session)));
  const edited = planned !== planNow || sent.length > 0 ? planIsBeingEdited(repoRoot, planPath) : null;
  if (edited !== null) return refuse(edited);
  if (left > 0) {
    said.push(`${counted(left)} still undecided, so nothing is pushed and no session is inserted until ${left === 1 ? "it is" : "they are"} decided.`);
  } else if (sent.length > 0) {
    const section = cardsSection(sent, by, at.slice(0, 10));
    inserted = insertSession(planned, rows, section.title, section.body);
    said.push(
      `Session ${sessionDisplayNumber(inserted.number, lineOfSessionsDir(sessionsDir))} is inserted next in the session plan, "${section.title}", with ` +
        `${sent.length === 1 ? "the card" : `all ${sent.length} cards`} in full.` +
        (inserted.moved.size > 0 ? ` The ${inserted.moved.size === 1 ? "session" : `${inserted.moved.size} sessions`} after it move${inserted.moved.size === 1 ? "s" : ""} up one number.` : "") +
        " Nothing is pushed until it passes; then the framework pushes both.",
    );
  } else {
    const stillHeld = heldBy(rows, null, lineOfSessionsDir(sessionsDir));
    push = stillHeld === null && !localOnly(repoRoot) && runGit(repoRoot, ["remote"]).stdout.trim() !== "";
    const unpushed = unpushedWork(rows);
    candidate = push && gateIsCandidate(repoRoot) && unpushed.length > 0 ? `candidate/s${Math.max(...unpushed)}` : null;
    const work = unpushed.map((n) => `session ${sessionDisplayNumber(n, lineOfSessionsDir(sessionsDir))}`).join(", ");
    said.push(
      candidate !== null
        ? `The held work goes up as ${candidate}, and the gate moves the trunk to it when it is green: ${work}.`
        : push
        ? `The held work is pushed: ${work}.`
        : stillHeld !== null
          ? `Nothing is pushed yet: ${stillHeld}.`
          : "This repository pushes nowhere, so the work stays committed here.",
    );
  }
  const answer = (exitCode: number, extra: string[] = [], pushed = false) => ({
    exitCode,
    says: [...said, ...extra].join(" "),
    pushed,
    inserted: inserted?.number ?? null,
  });
  if (options.dryRun === true) return answer(EXIT_OK);

  if (inserted !== null) {
    const { number } = inserted;
    insertRow(state, inserted, cardsSection(sent, by, at).title);
    for (const row of rows) {
      if (cardsOf(row).length === 0) continue;
      row["cards"] = cardsOf(row).map((card) =>
        card.decision?.choice === "insert" && card.decision.session === undefined ? { ...card, decision: { ...card.decision, session: number } } : card,
      );
    }
  }
  const planWritten = inserted?.plan ?? planned;
  if (planWritten !== planNow) writeFileSync(planPath, planWritten, "utf8");
  const unpushed = unpushedWork(rows);
  // In the commit that goes up, because the gate moves the trunk to that commit and no later one.
  const markSent = (branch: string | null): void => {
    for (const row of rows) {
      if (!unpushed.includes(Number(row["number"])) || !isRecord(row["outcome"])) continue;
      const { sentTo: _sentTo, ...outcome } = row["outcome"];
      row["outcome"] = branch === null ? outcome : { ...outcome, sentTo: branch };
    }
  };
  if (candidate !== null) markSent(candidate);
  validateAndWriteState(sessionsDir, state);
  const sessions = [...new Set(undecided.map((item) => sessionId(item.session, lineOfSessionsDir(sessionsDir))))].join(" and ");
  const failed = commitFrameworkFiles(
    sessionsDir,
    inserted === null
      ? `${by} decided on the cards of session ${sessions}`
      : `Insert session ${sessionId(inserted.number, lineOfSessionsDir(sessionsDir))}: ${by} sent it the cards of session ${sessions}`,
    planWritten === planNow ? [] : [relative(repoRoot, planPath)],
  );
  if (failed !== null) return answer(EXIT_WRITE_FAILED, [`The decision is written, but its commit failed: ${failed}`]);
  if (!push) return answer(EXIT_OK);

  if (candidate !== null) {
    const sentUp = runGit(repoRoot, ["push", "origin", `HEAD:refs/heads/${candidate}`]);
    if (sentUp.code === 0) return answer(EXIT_OK);
    markSent(null);
    validateAndWriteState(sessionsDir, state);
    const unsaid = commitFrameworkFiles(sessionsDir, `Session ${sessions} did not go up`);
    return refuse(
      `The decision is recorded, but nothing went up: the push of ${candidate} was refused: ${firstLine(sentUp.stderr)}. ` +
        `No decision is owed now: run \`git push origin HEAD:refs/heads/${candidate}\`, or the next session's candidate carries it.` +
        (unsaid === null ? "" : ` The line that says so is written and not committed: ${firstLine(unsaid)}`),
      EXIT_WRITE_FAILED,
    );
  }
  const again = "The decision is committed and nothing holds the work now: run `git push`, or the next session's push carries it.";
  const refusal = pushBranch(repoRoot);
  if (refusal !== null) return answer(EXIT_WRITE_FAILED, [`${firstLine(refusal)}. ${again}`]);
  for (const number of unpushed) pushRoundRefs(repoRoot, number);
  // Said only once it is true, so it is a second commit.
  for (const row of rows) {
    if (isRecord(row["outcome"])) row["outcome"] = { ...row["outcome"], pushed: true };
  }
  validateAndWriteState(sessionsDir, state);
  const recorded = commitFrameworkFiles(sessionsDir, `Session ${sessions} is pushed`) ?? pushBranch(repoRoot);
  return answer(EXIT_OK, recorded === null ? [] : [`The work is pushed, but the line that says so is not: ${firstLine(recorded)}`], true);
}

/**
 * A person's approval of the change proposed to the plan of the session in
 * flight: of exactly the text they were shown, and the one decision taken
 * while a session runs. It changes what the session is held to and no file of
 * the work; its author reads the difference with the next instruction.
 */
function approvePlanChange(
  sessionsDir: string,
  repoRoot: string,
  state: Record<string, unknown>,
  row: Record<string, unknown>,
  options: DecideOptions,
  refuse: (says: string) => { readonly exitCode: number } & CardsDecided,
): { readonly exitCode: number } & CardsDecided {
  const session = Number(row["number"]);
  const shown = sessionDisplayNumber(session, lineOfSessionsDir(sessionsDir));
  const rows = sessionRows(state);
  const change = proposedPlanChange(repoRoot, rows);
  const [decision, ...others] = options.decisions;
  if (decision === undefined) return refuse("no card was decided, so nothing was done.");
  if (others.length > 0 || decision.card !== `s${session}-plan` || decision.choice !== "approve") {
    return refuse(`session ${shown} is running, and an approval of its plan is all that can be decided until it has closed.`);
  }
  if (change === null || options.asOf !== shownMark(repoRoot, state)) {
    return refuse("the session plan changed since this was shown, so nothing was approved. Read it again and decide on what it says now.");
  }
  const run = readRun(repoRoot, session);
  if (finalRunHasStarted(repoRoot, session, run?.phase)) {
    return refuse(`the final run of session ${shown} has started, so this change waits. Decide it once the session has closed.`);
  }
  const by = reviewerName(repoRoot);
  if (by === null) return refuse(NO_NAME);
  const answer = {
    exitCode: EXIT_OK,
    says:
      `The plan of session ${shown} is the text you were shown, approved by ${by}. Its author is told at the next instruction, ` +
      "and the whole change is reviewed against it: a pass given before does not stand. The session gets no more review rounds for it.",
    pushed: false,
    inserted: null,
  };
  if (options.dryRun === true) return answer;
  row["approvedPlan"] = { text: change.proposed, by, at: nowIsoSeconds() };
  validateAndWriteState(sessionsDir, state);
  recordAmendment(sessionsDir, {
    sessionNumber: session,
    what: "the session's section of the session plan",
    reason: "a person approved the edited text from its card",
    by,
  });
  if (run !== null) {
    // A message already waiting for the author is kept, ahead of this one.
    const waiting = takeInterrupt(repoRoot, session);
    const told =
      `${by} approved a change to this session's section of the session plan. The session is held to the new text from now on, ` +
      "and the whole change is reviewed against it. Change the steps you have not reported where it asks for that. " +
      `What changed:\n${planDifference(change.approved, change.proposed)}`;
    requestInterrupt(repoRoot, session, [waiting?.reason, told].filter(Boolean).join("\n\n"), nowIso(), waiting?.stop ?? false);
  }
  return answer;
}

/** The person's name as git knows it, or null: a decision nobody signed is not one. */
function reviewerName(repoRoot: string): string | null {
  const name = runGit(repoRoot, ["config", "user.name"]);
  const value = name.code === 0 ? name.stdout.trim() : "";
  return value === "" ? null : value;
}

/** The closed sessions with a commit the remote does not have. */
function unpushedWork(rows: readonly Record<string, unknown>[]): number[] {
  return rows
    .filter((row) => isRecord(row["outcome"]) && row["outcome"]["pushed"] === false && row["outcome"]["committed"] !== null)
    .map((row) => Number(row["number"]));
}

export function cancel(
  sessionsDir: string,
  sessionNumber: number,
  options: { readonly reason: string; readonly force?: boolean; readonly engine?: boolean },
): number {
  if (!isDirectory(sessionsDir)) {
    writeErr(`cancel: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  // A cancel is a person's verb, forced or not. The proof of 2026-09-08 saw
  // an engine cancel its own registration with --force and drive another
  // folder's session from the wrong window; 2026-10-02 saw one cancel the
  // session it was working over a check it could have amended, then start
  // and cancel the five sessions after it chasing the one it had ended.
  // Cancelling is for objectives no longer wanted, which an engine cannot
  // judge; implementation trouble is a blocked report, and the stop that
  // raises names the person. An engine that asks is refused with the way a
  // person does it, and nothing is written.
  if (options.engine === true) {
    writeErr(
      `cancel: ${isAPersonsVerb(
        options.force === true ? "cancel --force" : "cancel",
        "ends a session whose objectives are no longer wanted",
        "a person cancels from the Work Explorer (Cancel Session) or an interactive terminal of their own",
      )}\n`,
    );
    return EXIT_BOUNDARY;
  }
  let lock: string;
  try {
    lock = acquireLock(sessionsDir, `cancel/${process.pid}`);
  } catch (error) {
    if (!(error instanceof LockContentionError)) throw error;
    writeErr(`cancel: refused -- ${error.message}\n`);
    return EXIT_BOUNDARY;
  }
  try {
    const raw = readRawSessionState(sessionsDir);
    if (raw === null) {
      writeErr(`cancel: no session record under ${sessionsDir}\n`);
      return EXIT_USAGE;
    }
    const state = onDiskState(raw);
    const record = sessionRecord(state, sessionNumber);
    if (record === null) {
      writeErr(
        `cancel: no session ${sessionDisplayNumber(sessionNumber, lineOfSessionsDir(sessionsDir))} on record\n`,
      );
      return EXIT_USAGE;
    }
    const ruling = judgeCancellation(record, sessionNumber, lineOfSessionsDir(sessionsDir));
    if (ruling.refusal !== null) {
      writeErr(`cancel: ${ruling.refusal}\n`);
      return ruling.exitCode;
    }
    applyCancellation(record, options.reason, nowIsoSeconds());
    // Cards over work that was never committed hold nothing.
    const phase = readRun(repoRootFromSessionsDir(sessionsDir), sessionNumber)?.phase;
    if (!["publish", "close", "log", "complete"].includes(String(phase))) delete record["cards"];
    try {
      validateAndWriteState(sessionsDir, state);
    } catch (error) {
      if (!(error instanceof SessionStateInvariantError)) throw error;
      writeErr(`cancel: refused -- ${error.message}\n`);
      return EXIT_GATE_FAILED;
    }
    const committed = commitFrameworkFiles(sessionsDir, `Cancel session ${sessionId(sessionNumber, lineOfSessionsDir(sessionsDir))} of ${SESSIONS_DIRNAME}`);
    if (committed !== null) {
      writeErr(`cancel: state written but commit failed: ${committed}\n`);
      return EXIT_GATE_FAILED;
    }
    writeOut(`${dumps({ session: sessionNumber, status: STATUS_CANCELLED })}\n`);
    writeCancelledPage(sessionsDir, sessionNumber);
    // Nothing is unwound, so what the session had changed is still in the
    // tree -- said here, where the person who cancelled is looking, rather
    // than found at the next start's refusal.
    const left = materialWorktreeChanges(sessionsDir);
    if (left.error === "" && left.paths.length > 0) {
      writeErr(
        `cancel: left uncommitted, exactly as it was: ${previewPaths(left.paths)}. The next ` +
          "`session start` offers to commit it (--commit-changes) or to undo it, keeping a copy " +
          "(--undo-changes).\n",
      );
    }
    return EXIT_OK;
  } finally {
    releaseLock(lock);
  }
}

/** Undo a cancellation, back to the status the session carried before it. */
export function restore(
  sessionsDir: string,
  sessionNumber: number,
  options: { readonly reason?: string } = {},
): number {
  const reason = options.reason ?? "";
  if (!isDirectory(sessionsDir)) {
    writeErr(`restore: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  let lock: string;
  try {
    lock = acquireLock(sessionsDir, `restore/${process.pid}`);
  } catch (error) {
    if (!(error instanceof LockContentionError)) throw error;
    writeErr(`restore: refused -- ${error.message}\n`);
    return EXIT_BOUNDARY;
  }
  try {
    const raw = readRawSessionState(sessionsDir);
    if (raw === null) {
      writeErr(`restore: no session record under ${sessionsDir}\n`);
      return EXIT_USAGE;
    }
    const state = onDiskState(raw);
    const record = sessionRecord(state, sessionNumber);
    if (record === null) {
      writeErr(
        `restore: no session ${sessionDisplayNumber(sessionNumber, lineOfSessionsDir(sessionsDir))} on record\n`,
      );
      return EXIT_USAGE;
    }
    const ruling = judgeRestoration(record, sessionNumber, lineOfSessionsDir(sessionsDir));
    if (ruling.refusal !== null) {
      writeErr(`restore: ${ruling.refusal}\n`);
      return ruling.exitCode;
    }
    const prior = applyRestoration(record, reason);
    try {
      validateAndWriteState(sessionsDir, state);
    } catch (error) {
      if (!(error instanceof SessionStateInvariantError)) throw error;
      writeErr(`restore: refused -- ${error.message}\n`);
      return EXIT_GATE_FAILED;
    }
    writeOut(`${dumps({ session: sessionNumber, status: prior })}\n`);
    return EXIT_OK;
  } finally {
    releaseLock(lock);
  }
}

// --- rollback ------------------------------------------------------------------

export interface RollbackCliOptions {
  readonly reason: string;
  /** The session to roll back to the start of; null means the one in flight. */
  readonly sessionNumber?: number | null;
  /** The caller is an engine (`callerIsEngine`); a rollback is a person's. */
  readonly engine?: boolean;
  /** Say what would be undone, as JSON, and change nothing: the dialog's facts. */
  readonly dryRun?: boolean;
  /**
   * The HEAD the facts a person confirmed were read at. A repository that
   * moved since -- a land, a close, another start -- is refused rather than
   * rolled back on facts the dialog no longer states.
   */
  readonly asOf?: string | null;
}

/**
 * What a rollback's cancellation reason begins with: the loop or waiter that
 * reads the row at its next boundary ends on it, and says this is why.
 */
export const ROLLBACK_REASON_PREFIX = "rollback: ";

/**
 * Which session a rollback returns to the start of, and whether it may.
 * Pure: the ledger's rows and the number named, in; the target, the last
 * session undone, or the refusal, out. A session in flight or completed is
 * a target, and everything after it goes with it; a cancelled session is
 * restore's, and one that has not started has nothing to roll back.
 */
export function judgeRollback(
  rows: ReadonlyArray<Record<string, unknown>>,
  requested: number | null,
  line: string | null = null,
): { readonly target: number | null; readonly through: number | null; readonly refusal: string | null } {
  const numbered = rows.filter((row) => Number.isInteger(row["number"]));
  const inFlight = numbered.find((row) => canonicalizeStatus(row["status"]) === STATUS_IN_PROGRESS);
  const target = requested ?? (inFlight ? (inFlight["number"] as number) : null);
  if (target === null) {
    return {
      target: null,
      through: null,
      refusal: "refused -- nothing is in flight; name the session to roll back to the start of: dabbler session rollback <N> --reason \"<why>\".",
    };
  }
  const row = numbered.find((candidate) => candidate["number"] === target);
  if (row === undefined) {
    return { target: null, through: null, refusal: `refused -- no session ${sessionDisplayNumber(target, line)} on record.` };
  }
  const status = canonicalizeStatus(row["status"]);
  if (status === STATUS_CANCELLED) {
    return {
      target: null,
      through: null,
      refusal:
        `refused -- session ${sessionDisplayNumber(target, line)} is cancelled, and a rollback returns to the start of a ` +
        `session that ran; to bring it back: dabbler session restore ${target}.`,
    };
  }
  if (status === STATUS_NOT_STARTED) {
    return {
      target: null,
      through: null,
      refusal: `refused -- session ${sessionDisplayNumber(target, line)} has not started; there is nothing to roll back.`,
    };
  }
  const through = numbered
    .filter((candidate) => canonicalizeStatus(candidate["status"]) !== STATUS_NOT_STARTED)
    .map((candidate) => candidate["number"] as number)
    .reduce((highest, number) => Math.max(highest, number), target);
  return { target, through, refusal: null };
}

/** Who made the commits since the anchor, and how old the oldest is: the facts a dialog states. */
function rollbackFacts(repoRoot: string, anchor: string): { readonly authors: string[]; readonly oldest: string | null } {
  const log = runGit(repoRoot, ["log", "--format=%an%x09%aI", `${anchor}..HEAD`]);
  if (log.code !== 0) return { authors: [], oldest: null };
  const authors = new Set<string>();
  let oldest: string | null = null;
  for (const line of log.stdout.split("\n")) {
    const [author, when] = line.split("\t");
    if (author && author.trim() !== "") authors.add(author.trim());
    if (when && when.trim() !== "") oldest = when.trim();
  }
  return { authors: [...authors].sort(), oldest };
}

/**
 * The rollback dialog's detail, from the facts and nothing else: the sessions
 * undone, the commits reverted and whose, the oldest, and that uncommitted
 * work is kept. No count of files: that is the plan's own line. A clause
 * that does not apply is left out rather than written as zero. The dry run
 * prints it beside the facts, for an interface that cannot call it.
 */
export function rollbackDetail(facts: RollbackFacts): string {
  const span =
    facts.through === facts.session
      ? `Session ${facts.session} is undone`
      : `Sessions ${facts.session} to ${facts.through} are undone`;
  const clauses: string[] = [];
  if (facts.commits > 0) {
    const who = facts.authors.length > 0 ? ` by ${facts.authors.join(" and ")}` : "";
    const since = facts.oldest ? `, the oldest from ${facts.oldest.slice(0, 10)}` : "";
    clauses.push(`${facts.commits} commit${facts.commits === 1 ? "" : "s"}${who}${since}, ${facts.commits === 1 ? "is" : "are"} reverted on the trunk`);
  }
  if (facts.uncommitted > 0) {
    clauses.push("uncommitted work is kept on a safety branch");
  }
  clauses.push(`the session${facts.through === facts.session ? " returns" : "s return"} to not-started`);
  return `${span}: ${clauses.join("; ")}. The session plan is kept.`;
}

/** The paths a rollback discards: changed since the anchor, committed or not, and untracked. */
function discardedPaths(repoRoot: string, anchor: string): string[] {
  const paths = new Set<string>();
  const changed = runGit(repoRoot, ["diff", "--name-only", anchor]);
  if (changed.code === 0) {
    for (const line of changed.stdout.split("\n")) if (line.trim() !== "") paths.add(line.trim());
  }
  const status = runGit(repoRoot, ["status", "--porcelain", "--untracked-files=all"]);
  if (status.code === 0) {
    for (const line of status.stdout.split("\n")) {
      if (line.startsWith("?? ")) paths.add(line.slice(3).trim());
    }
  }
  return [...paths].sort();
}

/**
 * The commit a session started on: the row's own record first; then the
 * run record's `plan_head`, which is machine-side and may be gone for a
 * closed session; then the parent of the earliest commit whose subject the
 * framework wrote for that session; and for a session in flight with none
 * of those, HEAD, because nothing of a session is committed before its land.
 */
function startAnchor(repoRoot: string, sessionsDir: string, record: Record<string, unknown>, target: number): string | null {
  const recorded = record["startCommit"];
  if (typeof recorded === "string" && recorded.trim() !== "") return recorded.trim();
  const planHead = readRun(repoRoot, target)?.plan_head;
  if (typeof planHead === "string" && planHead !== "") return planHead;
  const log = runGit(repoRoot, ["log", "--first-parent", "--format=%H%x09%s"]);
  if (log.code === 0) {
    const id = sessionId(target, lineOfSessionsDir(sessionsDir));
    const framework = new RegExp(
      `^(Session ${id}: |Close session ${id} of |Cancel session ${id} of |Reset session ${id} of |Roll back to the start of session ${id} of )`,
    );
    let earliest: string | null = null;
    for (const line of log.stdout.split("\n")) {
      const [sha, subject] = line.split("\t");
      if (sha && framework.test(subject ?? "")) earliest = sha;
    }
    if (earliest !== null) {
      const parent = runGit(repoRoot, ["rev-parse", `${earliest}^`]);
      if (parent.code === 0 && parent.stdout.trim() !== "") return parent.stdout.trim();
    }
  }
  if (canonicalizeStatus(record["status"]) === STATUS_IN_PROGRESS) {
    const head = runGit(repoRoot, ["rev-parse", "HEAD"]);
    if (head.code === 0 && head.stdout.trim() !== "") return head.stdout.trim();
  }
  return null;
}

/** The last commit since `anchor` the remote has, or `anchor` where it has none of them. */
function unpushedSince(repoRoot: string, anchor: string): string {
  const base = runGit(repoRoot, ["merge-base", "@{u}", "HEAD"]);
  const pushed = base.code === 0 ? base.stdout.trim() : "";
  return pushed !== "" && runGit(repoRoot, ["merge-base", "--is-ancestor", anchor, pushed]).code === 0 ? pushed : anchor;
}

/**
 * Return the repository to the commit a session started on, and that
 * session and every session after it to not-started.
 *
 * A cancel unwinds nothing, and the next start offered to commit what it
 * left -- which is how a never-verified skeleton reached a trunk on
 * 2026-10-02. A revert by hand was refused every time: `state-writes.jsonl`
 * chains every sanctioned write of `sessions.json`, so a checked-out older
 * ledger read as hand-edited, and the run records still held their runs.
 * So the router does the revert, in this order: any session in flight is
 * cancelled with the reason marked, which is the write every loop and
 * waiter reads at its next boundary and ends on; the tree goes back to the
 * anchor -- a revert of every commit since it, newest first, so pushed
 * history is never rewritten, or a hard reset where nothing was committed;
 * the run record of every session from the target on is moved aside the
 * way a start moves a reused number's; their test runs leave the record;
 * the restored ledger is recorded as a sanctioned write; and the rollback
 * goes on the activity log, committed as the framework's own files. A
 * release among the sessions undone stays published: a rollback reverts
 * the trunk and unpublishes nothing. Nothing under `.dabbler/` is tracked.
 */
export function rollback(sessionsDir: string, options: RollbackCliOptions): number {
  if (!isDirectory(sessionsDir)) {
    writeErr(`rollback: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  if (options.engine === true) {
    writeErr(
      `rollback: ${isAPersonsVerb(
        "rollback",
        "discards everything a session and every session after it did and returns the repository to where that session started",
        "a person rolls back from the Work Explorer (Rollback to Start of This Session) or an interactive terminal of their own",
      )}\n`,
    );
    return EXIT_BOUNDARY;
  }
  let lock: string;
  try {
    lock = acquireLock(sessionsDir, `rollback/${process.pid}`);
  } catch (error) {
    if (!(error instanceof LockContentionError)) throw error;
    writeErr(`rollback: refused -- ${error.message}\n`);
    return EXIT_BOUNDARY;
  }
  try {
    const raw = readRawSessionState(sessionsDir);
    if (raw === null) {
      writeErr(`rollback: no session record under ${sessionsDir}\n`);
      return EXIT_USAGE;
    }
    const state = onDiskState(raw);
    const rows = (Array.isArray(state["sessions"]) ? state["sessions"] : []).filter(isRecord);
    const ruling = judgeRollback(rows, options.sessionNumber ?? null, lineOfSessionsDir(sessionsDir));
    if (ruling.refusal !== null || ruling.target === null || ruling.through === null) {
      writeErr(`rollback: ${ruling.refusal}\n`);
      return EXIT_BOUNDARY;
    }
    const { target, through } = ruling;
    const repoRoot = repoRootFor(sessionsDir);
    if (repoRoot === null) {
      writeErr("rollback: refused -- not inside a git repository, and a rollback is a git operation.\n");
      return EXIT_USAGE;
    }
    const record = sessionRecord(state, target);
    if (record === null) {
      writeErr(`rollback: no session ${sessionDisplayNumber(target, lineOfSessionsDir(sessionsDir))} on record\n`);
      return EXIT_USAGE;
    }
    // The hard line: a tag and a listing cannot be unpublished, and a release
    // session run again would collide with its own tag, so a rollback stops
    // short of any session that released.
    for (let number = target; number <= through; number += 1) {
      const row = sessionRecord(state, number);
      if (row === null || canonicalizeStatus(row["status"]) !== STATUS_COMPLETE) continue;
      const version = releaseSessionVersion(sessionsDir, number);
      if (version !== null) {
        writeErr(
          underRule(10, `rollback: refused -- session ${sessionDisplayNumber(number, lineOfSessionsDir(sessionsDir))} released ${version}, and a rollback cannot reach ` +
            "or pass a session that released: its tag and its listing cannot be unpublished, and run again it would " +
            "collide with its own tag. Roll back to the start of a later session, or cancel. Nothing was changed.\n"),
        );
        return EXIT_BOUNDARY;
      }
    }
    const anchor = startAnchor(repoRoot, sessionsDir, record, target);
    if (anchor === null) {
      writeErr(
        `rollback: refused -- the commit session ${sessionDisplayNumber(target, lineOfSessionsDir(sessionsDir))} started on is not on record: ` +
          "its row carries no startCommit, its run record is gone, and no commit of its own is in this branch's history. Nothing was changed.\n",
      );
      return EXIT_GATE_FAILED;
    }
    const since = runGit(repoRoot, ["rev-list", "--reverse", `${anchor}..HEAD`]);
    if (since.code !== 0) {
      writeErr(
        `rollback: refused -- the start commit ${anchor} is not in this branch's history: ${firstLine(since.stderr)}. Nothing was changed.\n`,
      );
      return EXIT_GATE_FAILED;
    }
    const commits = since.stdout.split("\n").map((line) => line.trim()).filter((line) => line !== "");
    const discarded = discardedPaths(repoRoot, anchor);
    const facts = rollbackFacts(repoRoot, anchor);
    // The developer's work the tree carries, as a start counts it: the
    // framework's own bookkeeping is not what a person is told they will lose.
    const uncommitted = materialWorktreeChanges(sessionsDir).paths;
    const headNow = runGit(repoRoot, ["rev-parse", "HEAD"]).stdout.trim();
    if (options.dryRun === true) {
      const printed = {
        session: target,
        through,
        anchor,
        head: headNow,
        commits: commits.length,
        authors: facts.authors,
        oldest: facts.oldest,
        uncommitted: uncommitted.length,
      };
      writeOut(`${dumps({ ...printed, detail: rollbackDetail(printed) })}\n`);
      return EXIT_OK;
    }
    // The confirm is bound to the facts it was given: the dialog read them at
    // one HEAD, and a repository that moved since is not the one confirmed.
    if (typeof options.asOf === "string" && options.asOf.trim() !== "" && options.asOf.trim() !== headNow) {
      writeErr(
        `rollback: refused -- the repository moved since the facts were read: HEAD was ${options.asOf.trim().slice(0, 12)}, ` +
          `and is ${headNow.slice(0, 12)}. Ask again, and confirm what it says now. Nothing was changed.\n`,
      );
      return EXIT_BOUNDARY;
    }
    // Nothing a rollback touches is gone: work no commit holds is kept on a
    // local branch first, as one commit of everything the tree carried that
    // is not ignored. Before the cancel, so the branch holds the work and not
    // the ledger's row on its way out.
    let safety: string | null = null;
    if (uncommitted.length > 0) {
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      safety = `dabbler/rolled-back/s${target}-${stamp}`;
      const added = runGit(repoRoot, ["add", "-A"]);
      const stashed = added.code === 0
        ? runGit(repoRoot, ["stash", "push", "--quiet", "-m", `dabbler rollback of session ${sessionId(target, lineOfSessionsDir(sessionsDir))}`])
        : added;
      const branched = stashed.code === 0 ? runGit(repoRoot, ["branch", safety, "stash@{0}"]) : stashed;
      if (branched.code !== 0) {
        if (stashed.code === 0) runGit(repoRoot, ["stash", "pop", "--quiet"]);
        writeErr(
          `rollback: refused -- the uncommitted work could not be kept on a safety branch: ${firstLine(branched.stderr || branched.stdout)}. ` +
            "Nothing was changed.\n",
        );
        return EXIT_GATE_FAILED;
      }
      runGit(repoRoot, ["stash", "drop", "--quiet"]);
    }
    // Asked before the cancel, which would set aside what the session was sent.
    const wasHeld = heldPush(sessionsDir) !== null;
    // The loop's ending first: a cancelled row is what every loop and waiter
    // reads before an act it cannot take back.
    const inFlight = rows.find((row) => canonicalizeStatus(row["status"]) === STATUS_IN_PROGRESS);
    if (inFlight !== undefined) {
      applyCancellation(inFlight, `${ROLLBACK_REASON_PREFIX}${options.reason}`, nowIsoSeconds());
      try {
        validateAndWriteState(sessionsDir, state);
      } catch (error) {
        if (!(error instanceof SessionStateInvariantError)) throw error;
        writeErr(`rollback: refused -- ${error.message}\n`);
        return EXIT_GATE_FAILED;
      }
    }
    // The tree. Nothing of a session is committed before its land, and a
    // hard reset to the anchor is the whole of it; what was landed is on the
    // remote, and every commit since the anchor is reverted, in one commit.
    //
    // Held work was never pushed, so reverting it would push it with its
    // revert: the unpushed commits are dropped instead, kept on a local
    // branch, and only what the remote has is reverted.
    const unpushed = wasHeld ? unpushedSince(repoRoot, anchor) : null;
    let keptHeld: string | null = null;
    if (unpushed !== null && commits.length > 0) {
      keptHeld = `dabbler/rolled-back/held-s${target}-${new Date().toISOString().replace(/[:.]/g, "-")}`;
      const kept = runGit(repoRoot, ["branch", keptHeld, headNow]);
      if (kept.code !== 0) {
        writeErr(`rollback: refused -- the commits not yet pushed could not be kept on a branch: ${firstLine(kept.stderr)}\n`);
        return EXIT_GATE_FAILED;
      }
    }
    const toRevert = unpushed === null
      ? commits.length
      : runGit(repoRoot, ["rev-list", `${anchor}..${unpushed}`]).stdout.split("\n").filter((line) => line.trim() !== "").length;
    const restored = commits.length === 0 || unpushed !== null
      ? runGit(repoRoot, ["reset", "--hard", unpushed ?? anchor])
      : runGit(repoRoot, ["checkout", "--", "."]);
    if (restored.code !== 0) {
      writeErr(`rollback: refused -- the working tree could not be restored: ${firstLine(restored.stderr)}\n`);
      return EXIT_GATE_FAILED;
    }
    const cleaned = runGit(repoRoot, ["clean", "-fd"]);
    if (cleaned.code !== 0) {
      writeErr(`rollback: refused -- untracked files could not be removed: ${firstLine(cleaned.stderr)}\n`);
      return EXIT_GATE_FAILED;
    }
    // A cancelled session's page is the one record of it anyone else can
    // read, and outlives the reverts that would otherwise take it: put back
    // from the HEAD the rollback began at, and committed with its record.
    const cancelledPages = runGit(repoRoot, ["ls-files", "--", TRANSCRIPTS_DIRNAME]).stdout
      .split("\n")
      .map((line) => line.trim())
      .filter((path) => path !== "" && isCancelledPage(runGit(repoRoot, ["show", `${headNow}:${path}`]).stdout));
    if (toRevert > 0) {
      let reverted = runGit(repoRoot, ["revert", "--no-commit", `${anchor}..HEAD`]);
      // Commits that undo one another leave nothing to commit.
      if (reverted.code === 0 && runGit(repoRoot, ["diff", "--cached", "--quiet"]).code !== 0) {
        const undone = runGit(repoRoot, ["log", "--format=- %h %s", `${anchor}..HEAD`]).stdout;
        reverted = commitAsFramework(repoRoot, `Undo everything since session ${sessionId(target, lineOfSessionsDir(sessionsDir))} started\n\n${undone}`);
      }
      if (reverted.code !== 0) {
        // No commit was made, so HEAD is still where the last land left it.
        runGit(repoRoot, ["reset", "--hard", "HEAD"]);
        writeErr(
          `rollback: refused -- the ${toRevert} commit(s) since the start could not be reverted: ` +
            `${firstLine(reverted.stderr || reverted.stdout)}. The tree is as the last land left it` +
            `${inFlight !== undefined ? ", and the session in flight is cancelled" : ""}.\n`,
        );
        return EXIT_GATE_FAILED;
      }
    }
    if (commits.length > 0 && cancelledPages.length > 0) runGit(repoRoot, ["checkout", headNow, "--", ...cancelledPages]);
    // The framework's own records: every undone session's run moved aside,
    // their test runs dropped, the restored ledger sanctioned, and the
    // rollback on the activity log.
    const superseded: string[] = [];
    for (let number = target; number <= through; number += 1) {
      const folder = supersedeRunRecord(repoRoot, number);
      if (folder !== null) superseded.push(folder);
    }
    const dropped = dropSessionRecords(repoRoot, (sessionNumber) => sessionNumber >= target);
    recordStateWrite(sessionsDir, repoRoot);
    const outsideBefore = outsideCommitsOf(raw);
    const restoredState = readRawSessionState(sessionsDir);
    // With nothing undone and none found, the restored record is right as it is.
    if (outsideBefore !== null && restoredState !== null && commits.length + outsideBefore.commits.length > 0) {
      // A mark from before the session's start is over commits no start could read yet.
      const read = runGit(repoRoot, ["merge-base", "--is-ancestor", anchor, outsideBefore.lookedAt]).code === 0;
      const head = (read ? headCommit(repoRoot) : null) ?? outsideBefore.lookedAt;
      validateAndWriteState(sessionsDir, {
        ...onDiskState(restoredState),
        outsideCommits: outsideCommitsAfterRollback(outsideBefore, outsideCommitsOf(restoredState), new Set(commits), head),
      });
    }
    recordRollback(sessionsDir, { sessionNumber: target, through, reason: options.reason, by: "operator" });
    const committed = commitFrameworkFiles(
      sessionsDir,
      `Roll back to the start of session ${sessionId(target, lineOfSessionsDir(sessionsDir))} of ${SESSIONS_DIRNAME}`,
      cancelledPages,
    );
    if (committed !== null) {
      writeErr(`rollback: the repository was rolled back, but the record's commit failed: ${committed}\n`);
      return EXIT_GATE_FAILED;
    }
    // Pushed whether or not anything was reverted: the record's commit alone
    // left unpushed is what the next release refuses over.
    const upstream = runGit(repoRoot, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]);
    const push = upstream.code === 0 && heldPush(sessionsDir) === null;
    if (push) {
      const pushed = runGit(repoRoot, ["push"]);
      if (pushed.code !== 0) {
        writeErr(`rollback: the rollback is committed, but git push failed: ${firstLine(pushed.stderr)}\n`);
        return EXIT_GATE_FAILED;
      }
    }
    const span = through === target
      ? `session ${sessionDisplayNumber(target, lineOfSessionsDir(sessionsDir))}`
      : `sessions ${sessionDisplayNumber(target, lineOfSessionsDir(sessionsDir))} to ${sessionDisplayNumber(through, lineOfSessionsDir(sessionsDir))}`;
    writeOut(`${dumps({ session: target, through, status: STATUS_NOT_STARTED, anchor, reverted: commits.length })}\n`);
    writeErr(
      `rollback: ${span} undone; the repository is back at ${anchor.slice(0, 12)}, where session ` +
        `${sessionDisplayNumber(target, lineOfSessionsDir(sessionsDir))} started: ` +
        (commits.length === 0
          ? `the working tree was reset${push ? " and the record pushed" : ""}`
          : keptHeld !== null
            ? `${commits.length - toRevert} commit(s) that were never pushed are kept on branch ${keptHeld}` +
              (toRevert > 0 ? `, and ${toRevert} commit(s) were reverted` : "") +
              (push ? "; the record is pushed" : "")
            : `${commits.length} commit(s) were reverted${push ? " and pushed" : ""}`) +
        (discarded.length > 0 ? `, discarding ${previewPaths(discarded)}` : "") +
        `. ${superseded.length} run record(s) moved aside; ${dropped} test run record(s) dropped. ` +
        (safety !== null ? `Uncommitted work (${uncommitted.length} file(s)) is kept on branch ${safety}. ` : "") +
        "A job still running finishes into a directory nothing reads. The session plan is as it was at that start; amend it, then Start Session again.\n",
    );
    return EXIT_OK;
  } finally {
    releaseLock(lock);
  }
}

// --- hold-release --------------------------------------------------------------

export interface HoldReleaseCliOptions {
  readonly reason: string;
  /** The caller is an engine (`callerIsEngine`); holding a release is a person's. */
  readonly engine?: boolean;
}

/**
 * Hold the release of the session in flight, for a person's reason.
 *
 * What a declaration decides before the work nothing else could change, so a
 * release that could not succeed -- no credential, a feed that refuses, a
 * declaration made by mistake -- left a session two exits, publish or cancel.
 * This is the third: the session closes, correctly, as held. One way only,
 * and refused once something has been published, because what reached a feed
 * is not held by saying so.
 */
export function holdRelease(sessionsDir: string, options: HoldReleaseCliOptions): number {
  if (!isDirectory(sessionsDir)) {
    writeErr(`hold-release: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  if (options.engine === true) {
    writeErr(
      `hold-release: ${isAPersonsVerb(
        "hold-release",
        "decides after the work that a session its plan declared releasable publishes nothing",
        "a person holds a release from an interactive terminal of their own",
      )}\n`,
    );
    return EXIT_BOUNDARY;
  }
  const reason = options.reason.trim();
  if (reason === "") {
    writeErr("hold-release: --reason carries why this session publishes nothing\n");
    return EXIT_USAGE;
  }
  let lock: string;
  try {
    lock = acquireLockWithTimeout(sessionsDir, `hold-release/${process.pid}`);
  } catch (error) {
    if (!(error instanceof LockContentionError)) throw error;
    writeErr(`hold-release: refused -- ${error.message}\n`);
    return EXIT_LOCK_CONTENTION;
  }
  try {
    const raw = readRawSessionState(sessionsDir);
    const current = ((raw ? derivedView(raw) : null)?.["currentSession"] ?? null) as number | null;
    if (current === null) {
      writeErr(`hold-release: refused -- no session is in flight under ${sessionsDir}.\n`);
      return EXIT_BOUNDARY;
    }
    const repoRoot = repoRootFor(sessionsDir);
    if (
      repoRoot !== null &&
      readPackaging(repoRoot, current).some((row) => row["outcome"] === OUTCOME_PUBLISHED)
    ) {
      writeErr(
        underRule(10, `hold-release: refused -- session ${sessionDisplayNumber(current, lineOfSessionsDir(sessionsDir))} has already published; ` +
          "what reached a feed is not held by saying so.\n"),
      );
      return EXIT_BOUNDARY;
    }
    const standing = releaseHold(sessionsDir, current);
    if (standing !== null) {
      writeOut(`hold-release: session ${sessionDisplayNumber(current, lineOfSessionsDir(sessionsDir))} is already ${standing}.\n`);
      return EXIT_OK;
    }
    recordReleaseHold(sessionsDir, { sessionNumber: current, reason, by: "the operator" });
    writeOut(
      `hold-release: session ${sessionDisplayNumber(current, lineOfSessionsDir(sessionsDir))} publishes nothing: ${reason}. The ` +
        "session closes as held, and the close says so.\n",
    );
    return EXIT_OK;
  } finally {
    releaseLock(lock);
  }
}

// --- waive ---------------------------------------------------------------------

export interface WaiveCliOptions {
  readonly reason: string;
  /** The caller is an engine (`callerIsEngine`); a waiver is a person's. */
  readonly engine?: boolean;
}

/**
 * Why the standing stop cannot be waived, or null where it can. A stop of
 * any other kind has its own way on, and a waiver cannot make a push or a
 * provider answer.
 */
function unwaivable(sessionsDir: string, repoRoot: string, current: number, stop: NonNullable<DriverRun["stop"]>): string | null {
  // A release's one waivable stop is a tag on origin whose release the
  // Marketplace does not serve: the record names each identity, and the
  // close says it was let through.
  if (releaseSessionVersion(sessionsDir, current) !== null && stop.kind !== "unserved") {
    return underRule(10, "a release session is not waived past: an unpublished release is not closed as one");
  }
  if (!WAIVABLE_STOP_KINDS.has(stop.kind)) {
    return `a '${stop.kind}' stop has nothing to go past; its own ways on are the ones it printed`;
  }
  return null;
}

/** Each line of `text` under a two-space indent, so a quoted part reads as one. */
function quoted(text: string): string[] {
  return text.split(/\r?\n/).map((line) => (line === "" ? "" : `   ${line}`));
}

/** The latest check of THIS stop, in the adviser's words. */
function adviceLines(row: Record<string, unknown> | undefined, runDir: string): string[] {
  if (row === undefined) {
    return [
      "2. The advice: no independent check was run. `dabbler triage` runs one -- one provider call, advice " +
        "only -- and none is needed to authorise.",
    ];
  }
  const adviser = row["adviser"] as { model: string; provider: string } | null;
  if (adviser === null) {
    return [
      `2. The advice: the adviser could not be reached (${runDir}/exceptions.jsonl): ${String(row["unreachable"])}`,
      "   None is needed to authorise.",
    ];
  }
  const simulated = row["simulated"] === true ? " -- SIMULATED, served by a script" : "";
  if (row["answer"] === null) {
    return [
      `2. The advice: a check was run and ${adviser.model} (${adviser.provider}) answered, but its answer could ` +
        `not be used (${runDir}/exceptions.jsonl): ${String(row["unreachable"])}`,
      "   None is needed to authorise.",
    ];
  }
  const answer = row["answer"] as Record<string, unknown>;
  const lines = [`2. The advice, in the adviser's words -- ${adviser.model} (${adviser.provider})${simulated}, ${runDir}/exceptions.jsonl:`];
  lines.push(`   ${String(answer["classification"])}: ${String(answer["reasoning"])}`);
  lines.push(`   Recommendation: ${String(answer["recommendation"])}`);
  return lines;
}

/**
 * The card a person reads before authorising an exception, in a fixed order
 * and from parts the framework does not paraphrase: the stop from the
 * record, the advice in the adviser's words, and what the record will say. Changes nothing.
 */
export function waiveCard(sessionsDir: string): number {
  if (!isDirectory(sessionsDir)) {
    writeErr(`waive: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  const repoRoot = repoRootFor(sessionsDir);
  if (repoRoot === null) {
    writeErr(`waive: not inside a git repository: ${sessionsDir}\n`);
    return EXIT_BOUNDARY;
  }
  const raw = readRawSessionState(sessionsDir);
  const current = ((raw ? derivedView(raw) : null)?.["currentSession"] ?? null) as number | null;
  if (current === null) {
    writeErr(`waive: refused -- no session is in flight under ${sessionsDir}.\n`);
    return EXIT_BOUNDARY;
  }
  const shown = sessionDisplayNumber(current, lineOfSessionsDir(sessionsDir));
  const stop = readRun(repoRoot, current)?.stop ?? null;
  if (stop === null) {
    writeErr(`waive: refused -- session ${shown} stands at no stop, so there is nothing to go past.\n`);
    return EXIT_BOUNDARY;
  }
  const why = unwaivable(sessionsDir, repoRoot, current, stop);
  if (why !== null) {
    writeErr(`waive: refused -- ${why}.\n`);
    return EXIT_BOUNDARY;
  }
  const runDir = `${runsRel(repoRoot)}/s${current}`;
  const advice = readAdvice(repoRoot, current).filter((row) => (row["stop"] as Record<string, unknown>)["at"] === stop.at).at(-1);
  const where = [stop.step_id ? `step '${stop.step_id}'` : null, stop.code ? `code '${stop.code}'` : null].filter(Boolean).join(", ");
  writeOut(
    [
      `waive: the card for session ${shown}'s '${stop.kind}' stop. Nothing has changed.`,
      "",
      `1. The rule, and what was unmet -- the framework's words, ${runDir}/driver/run.json${where === "" ? "" : ` (${where})`}:`,
      ...quoted(stop.reason),
      "",
      ...adviceLines(advice, runDir),
      "",
      "3. What the record will say once you authorise -- the framework's words:",
      ...quoted(waiverConsequence(stop.kind) ?? ""),
      "",
      'To authorise: dabbler session waive --reason "<why>". To decide nothing, do nothing.',
      "",
    ].join("\n"),
  );
  return EXIT_OK;
}

/**
 * A person's authority to take the session past the stop it stands at,
 * once, on the record. A rule may be waived and a record may never be
 * falsified: the row keeps the stop as the framework wrote it and adds who
 * authorised going on, and why. Nothing the stop judged is rewritten.
 */
export function waiveStop(sessionsDir: string, options: WaiveCliOptions): number {
  if (!isDirectory(sessionsDir)) {
    writeErr(`waive: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  if (options.engine === true) {
    writeErr(
      `waive: ${isAPersonsVerb(
        "waive",
        "lets a session past a rule that refused it",
        "a person waives a stop from an interactive terminal of their own",
        "Report the step blocked and say what should be waived and why",
      )}\n`,
    );
    return EXIT_BOUNDARY;
  }
  const reason = options.reason.trim();
  if (reason === "") {
    writeErr("waive: --reason carries why this session may go past the stop it stands at\n");
    return EXIT_USAGE;
  }
  const repoRoot = repoRootFor(sessionsDir);
  if (repoRoot === null) {
    writeErr(`waive: not inside a git repository: ${sessionsDir}\n`);
    return EXIT_BOUNDARY;
  }
  let lock: string;
  try {
    lock = acquireLockWithTimeout(sessionsDir, `waive/${process.pid}`);
  } catch (error) {
    if (!(error instanceof LockContentionError)) throw error;
    writeErr(`waive: refused -- ${error.message}\n`);
    return EXIT_LOCK_CONTENTION;
  }
  try {
    const raw = readRawSessionState(sessionsDir);
    const current = ((raw ? derivedView(raw) : null)?.["currentSession"] ?? null) as number | null;
    if (current === null) {
      writeErr(`waive: refused -- no session is in flight under ${sessionsDir}.\n`);
      return EXIT_BOUNDARY;
    }
    const shown = sessionDisplayNumber(current, lineOfSessionsDir(sessionsDir));
    const stop = readRun(repoRoot, current)?.stop ?? null;
    if (stop === null) {
      writeErr(`waive: refused -- session ${shown} stands at no stop, so there is nothing to go past.\n`);
      return EXIT_BOUNDARY;
    }
    const why = unwaivable(sessionsDir, repoRoot, current, stop);
    if (why !== null) {
      writeErr(`waive: refused -- ${why}.\n`);
      return EXIT_BOUNDARY;
    }
    // The tree is what a waiver lets through, so one given at a tree nobody
    // could read would let through anything.
    const tree = snapshotWorktreeTree(repoRoot);
    if (tree === null) {
      writeErr("waive: refused -- the working tree could not be read, so there is no tree to let through; try again.\n");
      return EXIT_BOUNDARY;
    }
    const by = whoIsWorking(sessionsDir, current);
    const record: Record<string, unknown> = {
      schema_version: 1,
      session_number: current,
      stop: {
        kind: stop.kind,
        code: stop.code ?? null,
        step_id: stop.step_id ?? null,
        reason: stop.reason,
        at: stop.at,
      },
      reason,
      by,
      recorded_at: nowIso(),
      commit: runGit(repoRoot, ["rev-parse", "HEAD"]).stdout.trim(),
      tree,
      framework_version: VERSION,
    };
    try {
      appendException(repoRoot, current, record);
    } catch (error) {
      if (!(error instanceof LedgerError)) throw error;
      writeErr(`waive: refused -- ${error.message}\n`);
      return EXIT_BOUNDARY;
    }
    recordAmendment(sessionsDir, {
      sessionNumber: current,
      what: `a '${stop.kind}' stop, waived: ${stop.reason}`,
      reason,
      by,
    });
    writeOut(
      `waive: session ${shown} goes past its '${stop.kind}' stop: ${reason}. What was unmet ` +
        "stays written as unmet, and the record says you authorised going on. Carry on with " +
        "`dabbler session next`.\n" +
        "If the rule was the framework's mistake, `dabbler session defect-report` writes a short report for you " +
        "to finish and send to its maintainers. Nothing is sent.\n",
    );
    return EXIT_OK;
  } finally {
    releaseLock(lock);
  }
}

// --- handover --------------------------------------------------------------------

export interface HandoverCliOptions {
  readonly reason: string;
  /** Left out: this checkout's engine, then this machine's, as `start` reads it. */
  readonly engine?: string | null;
  /** Left out: this checkout's authoring model, then this machine's. */
  readonly model?: string | null;
  /** The vendor label, for a single-vendor engine whose model the catalog does not place. */
  readonly provider?: string | null;
  readonly effort?: string | null;
  readonly contextSize?: string | null;
  /** The caller is an engine (`callerIsEngine`); a handover is a person's. */
  readonly byEngine?: boolean;
}

/**
 * Which reviewer of this session, as its round resolves them, is the new
 * author's vendor, in words -- or null where neither is. Judged on the
 * vehicle and reviewers the session was started with, excluding the FIRST
 * author's provider as verification does; a reviewer nothing resolves is
 * not a refusal here, because the round says so in its own words.
 */
function reviewerOfVendor(
  checkout: string,
  record: Record<string, unknown>,
  firstProvider: string,
  vendor: string,
): string | null {
  const named = (key: string): string | null => (typeof record[key] === "string" ? (record[key] as string) : null);
  const config = withSessionVehicle(
    withSessionReviewers(loadConfig(undefined, checkout), {
      [ROLE_PRIMARY_REVIEWER]: named("reviewerModel"),
      [ROLE_AUXILIARY_REVIEWER]: named("auxiliaryModel"),
    }),
    named("reviewerTransport"),
  );
  const ladder = reviewerLadder(config, explainReviewingTransport(config, null, checkout).transport);
  const first = (role: string, without: readonly string[]): { provider: string; model_id: string } | null => {
    try {
      return ladder(role, without)[0] ?? null;
    } catch (error) {
      if (error instanceof NoCandidateError) return null;
      throw error;
    }
  };
  const primary = first(ROLE_PRIMARY_REVIEWER, [firstProvider]);
  if (primary?.provider === vendor) return `the Primary Reviewer, ${primary.model_id} (${vendor})`;
  const auxiliary = first(ROLE_AUXILIARY_REVIEWER, [firstProvider, ...(primary ? [primary.provider] : [])]);
  if (auxiliary?.provider === vendor) return `the Auxiliary Reviewer, ${auxiliary.model_id} (${vendor})`;
  return null;
}

/**
 * A person hands the stopped session in flight to another AI. The record
 * keeps the author who began it and adds the new one, with the step it takes
 * over from and the person's reason; nothing already written is rewritten.
 * The new author is held to what a start holds an author to, through the
 * same readings, and may not be either reviewer's vendor.
 */
export function handover(sessionsDir: string, options: HandoverCliOptions): number {
  if (!isDirectory(sessionsDir)) {
    writeErr(`handover: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  if (options.byEngine === true) {
    writeErr(
      `handover: ${isAPersonsVerb(
        "handover",
        "changes who authors a session",
        "a person hands a session over from an interactive terminal of their own",
        "Report the step blocked and say why another AI should carry it on",
      )}\n`,
    );
    return EXIT_BOUNDARY;
  }
  const reason = options.reason.trim();
  if (reason === "") {
    writeErr("handover: --reason carries why another AI carries this session on\n");
    return EXIT_USAGE;
  }
  const repoRoot = repoRootFor(sessionsDir);
  if (repoRoot === null) {
    writeErr(`handover: not inside a git repository: ${sessionsDir}\n`);
    return EXIT_BOUNDARY;
  }
  const engine = explainEngine(options.engine ?? null, repoRoot).transport;
  if (!engine) {
    writeErr(
      "handover: the following arguments are required: --engine\n" +
        "  Neither this checkout nor this machine has chosen an engine.\n",
    );
    return EXIT_USAGE;
  }
  if (engine === "gemini") {
    writeErr(`handover: refused -- ${GEMINI_RETIRED}\n`);
    return EXIT_USAGE;
  }
  const model = options.model?.trim() || explainAuthoringModel(null, repoRoot, engine).transport || null;
  let lock: string;
  try {
    lock = acquireLockWithTimeout(sessionsDir, `handover/${process.pid}`);
  } catch (error) {
    if (!(error instanceof LockContentionError)) throw error;
    writeErr(`handover: refused -- ${error.message}\n`);
    return EXIT_LOCK_CONTENTION;
  }
  try {
    const raw = readRawSessionState(sessionsDir);
    const normalized = raw ? derivedView(raw) : null;
    const current = (normalized?.["currentSession"] ?? null) as number | null;
    if (current === null || normalized === null) {
      writeErr(`handover: refused -- no session is in flight under ${sessionsDir}.\n`);
      return EXIT_BOUNDARY;
    }
    const shown = sessionDisplayNumber(current, lineOfSessionsDir(sessionsDir));
    if (releaseSessionVersion(sessionsDir, current) !== null) {
      writeErr(underRule(10, `handover: refused -- session ${shown} is a release session, which the framework runs and no AI authors.\n`));
      return EXIT_BOUNDARY;
    }
    const run = readRun(repoRoot, current);
    if (!run?.stop) {
      writeErr(
        `handover: refused -- session ${shown} is not stopped. Stop it first (Stop Session, or ` +
          '`dabbler session interrupt --stop --reason "<why>"`), then hand it over.\n',
      );
      return EXIT_BOUNDARY;
    }
    const record = sessionRecord(normalized, current) ?? {};
    let provider: string;
    try {
      provider = resolveOrchestratorIdentity(
        buildOrchestratorBlock(engine, resolveModelProvider(model) ?? options.provider ?? null, model, options.effort ?? null),
      ).effectiveProvider;
    } catch (error) {
      if (!(error instanceof IdentityResolutionError)) throw error;
      writeErr(`handover: refused -- ${error.message}\n`);
      return EXIT_USAGE;
    }
    // Verification excludes the author who BEGAN the session, so the
    // reviewers are judged as that round resolves them.
    let firstProvider: string;
    try {
      firstProvider = resolveOrchestratorIdentity(record["orchestrator"]).effectiveProvider;
    } catch {
      firstProvider = isRecord(record["orchestrator"]) ? statedField(record["orchestrator"], "provider") : "";
    }
    let refusal: string | null;
    try {
      const reviewer = reviewerOfVendor(repoRoot, record, firstProvider, provider);
      refusal =
        reviewer !== null
          ? underRule(2, `${engine}${model ? ` (${model})` : ""} is ${provider}, the vendor of ${reviewer}, and a reviewer is never ` +
            "the author's vendor. Hand the session to an AI of another vendor.")
          : null;
      if (refusal === null) {
        const named = (key: string): string | null => (typeof record[key] === "string" ? (record[key] as string) : null);
        refusal = configuredModelRefusal(repoRoot, model, engine, {
          reviewerTransport: named("reviewerTransport"),
          reviewers: { [ROLE_PRIMARY_REVIEWER]: named("reviewerModel"), [ROLE_AUXILIARY_REVIEWER]: named("auxiliaryModel") },
        });
        if (refusal === null) {
          refusal = sessionUseReading(
            withSessionVehicle(
              withSessionReviewers(loadConfig(undefined, repoRoot), {
                [ROLE_PRIMARY_REVIEWER]: named("reviewerModel"),
                [ROLE_AUXILIARY_REVIEWER]: named("auxiliaryModel"),
              }),
              named("reviewerTransport"),
            ),
            repoRoot,
            engine,
            provider,
          ).refusal;
        }
      }
    } catch (error) {
      refusal = error instanceof Error ? error.message : String(error);
    }
    if (refusal !== null) {
      writeErr(`handover: refused -- ${refusal} Nothing was handed over.\n`);
      return EXIT_USAGE;
    }
    const plan = readWorkPlan(repoRoot, current);
    const fromStep = plan?.steps.find((step) => !run.accepted_steps.includes(step.id))?.id ?? run.phase;
    const dials = authorDials(repoRoot, engine, model, {
      effort: options.effort ?? null,
      contextSize: options.contextSize ?? null,
    });
    recordHandover(sessionsDir, current, {
      engine,
      provider,
      model,
      effort: options.effort ?? null,
      dials,
      fromStep,
      reason,
    });
    const who = `${engine} (${[provider, model].filter(Boolean).join(", ")})`;
    writeOut(
      leftOutLines("handover", dials) +
            `handover: session ${shown} is handed to ${who} from step '${fromStep}': ${reason}. The record keeps ` +
        "who began it. Open that AI and have it run `dabbler session next`; its first instruction says where " +
        "things stand.\n",
    );
    return EXIT_OK;
  } finally {
    releaseLock(lock);
  }
}

// --- the defect report -------------------------------------------------------

/** Where defect reports are written: beside the run records, never tracked. */
export const REPORTS_DIRNAME = "reports";

export interface DefectReportOptions {
  /** A session other than the one in flight: its last recorded stop is reported. */
  readonly sessionNumber?: number | null;
  /** Where the router runs from, so the extension's manifest above it is found. */
  readonly packageRoot?: string;
  /** The person is rolling the session back from this stop: Where says so, and nothing else of the rollback. */
  readonly rollingBack?: boolean;
  /** Filled with where the report was written and where reports go, for a caller that answers with data. */
  readonly answer?: DefectReportAnswer;
}

/** A written report as data: its repository-relative path, the address reports go to, and what was said. */
export interface DefectReportAnswer {
  file: string | null;
  reportsTo: string | null;
  said: string;
}

/** A stop as the report reads it: the framework's values and its phase, never its reason's words. */
interface ReportedStop {
  readonly kind: string;
  readonly code: string | null;
  readonly at: string;
  readonly phase: string | null;
  readonly rule: string | null;
}

/** The stop a report is of: the standing one, or with a session named the last that session's run recorded. */
function reportedStop(run: DriverRun | null, named: boolean): ReportedStop | null {
  if (run === null) return null;
  const stop = run.stop ?? (named ? run.stop_history?.at(-1) ?? null : null);
  if (stop === null) return null;
  const phase =
    run.stop !== null && run.stop.at === stop.at
      ? run.phase
      : run.resumed_from?.at === stop.at
        ? run.resumed_from.phase
        : null;
  return { kind: stop.kind, code: stop.code ?? null, at: stop.at, phase, rule: citedRules([stop.reason])[0] ?? null };
}

/** The vehicle this checkout's reviewers are reached through, or why it could not be read. */
function reviewingVehicle(repoRoot: string): string {
  try {
    return explainReviewingTransport(loadConfig(undefined, repoRoot), null, repoRoot).transport;
  } catch {
    return "not readable from this checkout's configuration";
  }
}

/** Where the report says reports go, from the installed extension's own manifest. */
function sendToLine(manifest: ExtensionManifest | null): string {
  if (manifest === null) {
    return "No extension manifest was found above this router, so there is no address to name. Nothing has been sent.";
  }
  if (manifest.bugs === null) {
    return `The extension's manifest (${manifest.name} ${manifest.version}) names no address for reports. Nothing has been sent.`;
  }
  return `Reports go to ${manifest.bugs} -- read the report, then send it yourself if you choose. Nothing has been sent.`;
}

/** An empty section for the person to write, said to be theirs. */
function personsSection(heading: string, words: string): string[] {
  return [`## ${heading}`, "", `_${words}_`, ""];
}

/**
 * The report's four sections and its opening lines. Where carries values the
 * framework owns -- they locate the rule in the framework's source and
 * nothing in the repository's -- and never the stop's reason, which can carry
 * a path or a step.
 */
function reportText(parts: {
  readonly stop: ReportedStop;
  readonly engine: string;
  readonly reviewing: string;
  readonly extension: ExtensionManifest | null;
  readonly rollingBack: boolean;
}): string {
  const { stop } = parts;
  return [
    "# Dabbler defect report",
    "",
    "> This report carries the framework's versions and where the stop is in the framework's own code. The stop's " +
      "reason is left out, and the sections below are yours to write.",
    "> Nothing has been sent. Read it, and send it yourself if you choose.",
    "",
    "## Where",
    "",
    `- Router: dabbler-ai-router ${VERSION}`,
    `- Extension: ${parts.extension === null ? "not running inside the extension" : `${parts.extension.name} ${parts.extension.version}`}`,
    `- Engine: ${parts.engine}`,
    `- Vehicles: authoring through the engine's CLI; reviewing through ${parts.reviewing}`,
    `- Platform: ${process.platform} ${process.arch}, Node ${process.version}`,
    `- Stop: kind \`${stop.kind}\`, code \`${stop.code ?? "none"}\`, phase \`${stop.phase ?? "not recorded"}\`, ` +
      `rule \`${stop.rule ?? "none cited"}\``,
    ...(parts.rollingBack ? ["- Then: the person chose to roll the session back rather than go on"] : []),
    "",
    ...personsSection("Problem", "Yours to write: what the framework did that was wrong, in the framework's terms."),
    ...personsSection("Suggested fix", "Yours to write: what the framework should do instead."),
    ...personsSection(
      "Example",
      "Yours to write or to leave empty. The framework puts nothing here; what you add is sent as you wrote it.",
    ),
  ].join("\n");
}

/**
 * `dabbler session defect-report`: one short markdown file for a stop the
 * framework recorded, for a person to read and send to the framework's
 * maintainers. It is written under `.dabbler/reports/`, its path is printed,
 * and nothing is sent: the person is the one who sends it.
 */
export async function defectReport(sessionsDir: string, options: DefectReportOptions = {}): Promise<number> {
  if (!isDirectory(sessionsDir)) {
    writeErr(`defect-report: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  const repoRoot = repoRootFor(sessionsDir);
  if (repoRoot === null) {
    writeErr(`defect-report: not inside a git repository: ${sessionsDir}\n`);
    return EXIT_BOUNDARY;
  }
  const named = options.sessionNumber !== undefined && options.sessionNumber !== null;
  const raw = readRawSessionState(sessionsDir);
  const number = named
    ? (options.sessionNumber as number)
    : (((raw ? derivedView(raw) : null)?.["currentSession"] ?? null) as number | null);
  if (number === null) {
    writeErr(
      `defect-report: refused -- no session is in flight under ${sessionsDir}; ` +
        "`--session N` reports the last stop session N met.\n",
    );
    return EXIT_BOUNDARY;
  }
  const shown = sessionDisplayNumber(number, lineOfSessionsDir(sessionsDir));
  const run = readRun(repoRoot, number);
  const stop = reportedStop(run, named);
  if (run === null || stop === null) {
    writeErr(
      `defect-report: refused -- session ${shown} ${named ? "met no stop the framework recorded" : "stands at no stop"}, ` +
        "so there is nothing to report.\n",
    );
    return EXIT_BOUNDARY;
  }
  const extension = extensionManifestAbove(options.packageRoot ?? PACKAGE_ROOT);
  const directory = join(repoRoot, ".dabbler", REPORTS_DIRNAME);
  const name = `s${number}-${stop.at.replace(/[^0-9A-Za-z]+/g, "-").replace(/-+$/, "")}`;
  const shownPath = (file: string): string => relative(repoRoot, join(directory, file)).split("\\").join("/");

  const text = reportText({
    stop,
    engine: run.engine,
    reviewing: reviewingVehicle(repoRoot),
    extension,
    rollingBack: options.rollingBack === true,
  });
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, `${name}.md`), `${text}\n`, "utf8");
  const said = [
    `defect-report: session ${shown}'s '${stop.kind}' stop, written to ${shownPath(`${name}.md`)}`,
    sendToLine(extension),
    "",
  ].join("\n");
  writeOut(said);
  if (options.answer) {
    options.answer.file = shownPath(`${name}.md`);
    options.answer.reportsTo = extension?.bugs ?? null;
    options.answer.said = said;
  }
  return EXIT_OK;
}

export { DECIDERS, SESSION_PLAN_FILENAME };

