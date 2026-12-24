// `dabbler session drive` -- the framework runs the session; the engine
// answers.
//
// The typed lifecycle asks an engine to follow nine steps in prose, and a
// less capable engine wanders off them. Here the framework owns the
// control flow and calls the engine once per thing it needs: a work plan,
// then each step, then a disposition of whatever the verifier found. Every
// answer the loop acts on is JSON against a schema (`driver.ts`), judged
// mechanically and refused with reasons; prose the engine writes is for
// people and is never read here; code and tests are compiled and run, never
// interpreted. Every phase that already exists as a verb -- register,
// declare, affected, the evidence record, verify, the run of record, the
// close -- is called as that verb, so the record a driven session leaves is
// the record a typed one leaves, and the task rows move for the same
// reasons.
//
// The engine is reached through one interface, `Engine.invoke`, and the
// adapters behind it -- the three CLIs' measured argv shapes, the operator's
// own command -- are `engines.ts`. What this module owns of the exchange
// is the transcript (every line the engine prints, verbatim, whether or not
// `driver.engine_output` shows it) and the interrupt: a request written to
// the ledger by `session interrupt` ends the running invocation, and the
// same instruction is re-issued as `kind: interrupt` carrying the reason, so
// the engine keeps everything up to its last completed step and reads what
// changed. One path for every interrupter -- a person, a gate, a finding
// that arrived mid-step.
//
// Bounded twice. A step is refused at most three times before the loop
// stops, and the engine is invoked at most `driver.max_invocations` times
// per session -- on a seat every invocation is a premium request, and each
// is reported against the bound as it is spent. A stopped loop closes
// nothing: the session stays in flight, `run.json` says why, and a re-run
// continues from the phase it reached.

import { spawn } from "node:child_process";
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync, writeSync } from "node:fs";
import { dirname, join, relative } from "node:path";

import {
  type CheckRun,
  checkRunGreen,
  isSetBookkeeping,
  judgeCheckPrograms,
  loadSelectionConfig,
  makeCheck,
  selectTests,
  targetedCommand,
  timeoutFor,
  execute as executeCheck,
} from "./checks.ts";
import { divertOut, teeOutput, writeErr, writeOut } from "./output.ts";
import {
  ConfigError,
  DEFAULT_ENGINE_OUTPUT,
  type RouterConfig,
  driverEngineOutput,
  driverInvocationCap,
  explainEngine,
  explainMechanic,
  explainMechanicModel,
  explainRoleModel,
  loadConfig,
  mechanicModeOrDefault,
  postureOf,
  verificationRoundCap,
  transcriptCarry,
  type Posture,
  type TranscriptCarry,
  PROJECT_CONFIG_FILENAME,
} from "./config.ts";
import {
  DISPOSITION_SCHEMA,
  DRIVER_SCHEMA_VERSION,
  PHASE_WORK,
  REPORT_SCHEMA,
  WATCHER_OUTSTANDING,
  WORK_PLAN_SCHEMA,
  driverDir,
  instructionPath,
  LOOP_STALE_MS,
  WAITER_IS_WHAT_IS_RUN,
  loopAlive,
  loopPath,
  waiterPath,
  clearDispositions,
  readDispositions,
  readDriverEvents,
  readInstruction,
  readReport,
  readRun,
  readWatcher,
  readWorkPlan,
  isWorkPhase,
  judgeWorkPlanRelease,
  planPath,
  takeInterrupt,
  transcriptPath,
  writeInstruction,
  writeRun,
  appendDriverEvent,
  appendSupervision,
  progressResumed,
  renderStop,
  ACCEPTED_CHECK_WAYS,
  AMEND_CHECKS_COMMAND,
  readAmendments,
} from "./driver.ts";
import { commitSessionTranscript } from "./transcript.ts";
import { SETTING_AUTHORING_MODEL, SETTING_MECHANIC_MODEL, SETTING_TRANSCRIPT } from "./settings.ts";
import { namedReviewers, readRawSessionState } from "./sessionState.ts";
import { repoRootFromSessionsDir } from "./evidence.ts";
import { approvedContractChange, sessionStartCommit, startPlanText } from "./approvedPlan.ts";
import {
  STATUS_FAIL,
  STATUS_NOT_APPLICABLE,
  STATUS_PASS,
  STATUS_UNKNOWN,
  contractFact,
  factsPath,
} from "./facts.ts";
import { type LandFacts, type LandSuiteFact, judgeLandReadiness } from "./land.ts";
import { detectEcosystems, existingBuildFiles } from "./bootstrap/detect.ts";
import { type ScaffoldResult, ensureRootFiles, ignoreBuildOutput } from "./ecosystem.ts";
import { type ProjectGraph, readProjectGraph } from "./projectGraph.ts";
import { BUILT_IN_ENGINES, ENGINE_DEFAULT, builtInEngine, engineAliases, mailboxEngine } from "./engines.ts";
import type { Engine, EngineOutcome, EngineOutput } from "./engines.ts";
import {
  EVIDENCE_SERVED,
  FIDELITY_UNKNOWN,
  observedFidelity,
} from "./selection.ts";
import { SESSION_PLAN_FILENAME, planSection } from "./evidence.ts";
import {
  type EvidencePhase,
  checkVerificationClean,
  codeEcosystems,
  judgeSuiteDeclaration,
  materialWorktreeChanges,
  rewindPhaseFor,
  runGates,
  sessionChangedNothing,
  standingWaivers,
} from "./gates.ts";
import type {
  DriverDisposition,
  DriverInstruction,
  DriverReport,
  DriverRun,
  DriverWorkPlan,
} from "./generated/index.ts";
import { type Job, endJob, jobLogPath, jobLogTail, jobStatusPath, pollJob, selfArgv, startJob } from "./jobs.ts";
import { TEST_FAILURE } from "./testOutput.ts";
import { SolutionDepsError, placeMember } from "./solutionDeps.ts";
import { orchestratorOf, tryWriteProjection } from "./projection.ts";
import {
  changedPathsBetween,
  headBranch,
  nowIso,
  repoRelativePath,
  repoRootFor,
  resolveTrunk,
  runGit,
  snapshotWorktreeTree,
  treeWithPaths,
} from "./journal.ts";
import {
  LedgerError,
  OUTCOME_PUBLISHED,
  ROW_PERSON_REVIEW,
  ROW_REMEDIATED_AT_CAP,
  RUNS_DIRNAME,
  type Row,
  latestRound,
  readDisputes,
  readJudgments,
  readJsonl,
  readPackaging,
  readRounds,
  waiverOf,
} from "./ledger.ts";
import { SERVED_WAIT_SECONDS } from "./packaging.ts";
import { clockSpan, readSessionState, sessionDisplayNumber, stalledAfterSeconds } from "./progress.ts";
import {
  EXIT_BOUNDARY,
  EXIT_GATE_FAILED,
  EXIT_OK,
  EXIT_USAGE,
  authorInFlight,
  dialsInUse,
  launchDials,
  RELEASE_ENGINE,
  declare,
  liveLoopSession,
  pidRunning,
  releaseSessionVersion,
  lastSessionDone,
  report,
  start,
  acquireLockWithTimeout,
  releaseLock,
  reviewingVehicleRefusal,
  type DeclareRefusalCause,
  type ReportCliOptions,
} from "./session.ts";
import { resolveSessionOrchestratorIdentity } from "./identity.ts";
import {
  STAGE_FINAL_FULL,
  STAGE_FINAL_TARGETED,
  closedSessionSeconds,
  evaluateFreshness,
  runsWholeAtClose,
  OUTCOME_PASSED,
  loadSuitesChecked,
  readRecords,
  suiteRequiredForClose,
  surfaceDigest,
  treeDigest,
  usualSuiteSeconds,
  type SuiteSpec,
  type TestRunRecord,
} from "./testEvidence.ts";
import {
  type AuxiliaryDispatch,
  judgeDisputeEvidence,
  recordDispute,
  requestedUnjudged,
  runAdjudication,
} from "./verify/disputes.ts";
import {
  DISPUTE_EVIDENCE_INLINE_CAP,
  UPHELD_MARKER,
  reraisesUpheld,
  splitDisputes,
  upholdingRecords,
} from "./verify/prompts.ts";
import {
  EXIT_BLOCKING,
  EXIT_CALL_FAILED,
  EXIT_OK as VERIFY_OK,
  EXIT_UNAVAILABLE,
  EXIT_UNRESOLVED,
} from "./verify/errors.ts";
import { FundsError } from "./transports/api.ts";
import { EXIT_FUNDS, EXIT_RED_CONTROLS } from "./contracts/exitCodes.ts";
import {
  NO_ROUND_CAP_CLEAN,
  NO_ROUND_CAP_DISPUTED,
  NO_ROUND_CAP_REVIEWED,
  NO_ROUND_TERMINAL,
  PHASE_CAP_REVIEW,
  answeredNothing,
  blockingFindings,
  capDisputedRefusal,
  effectiveCap,
  noRoundReason,
} from "./verify/rounds.ts";
import { readTaskDeclaration, releasabilityOf, sessionIsReleasable } from "./writers.ts";

// --- The engine --------------------------------------------------------------

// The interface and the adapters live in `engines.ts`; they are re-exported
// here because the loop is what a caller holds.
export {
  type Engine,
  type EngineInvocation,
  type EngineOutcome,
  type EngineOutput,
  INSTRUCTION_ENV_VAR,
  INSTRUCTION_PLACEHOLDER,
  builtInEngine,
  commandEngine,
} from "./engines.ts";

// --- The run -----------------------------------------------------------------

export interface DriveOptions {
  readonly engine: string;
  readonly provider?: string | null;
  readonly model?: string | null;
  readonly effort?: string | null;
  readonly contextSize?: string | null;
  readonly adapter: Engine;
  /** Overrides `driver.engine_output`: show the engine's output as it runs, or only record it. */
  readonly engineOutput?: EngineOutput | null;
  /** Overrides `driver.max_invocations`; a re-run past a budget stop passes a larger one. */
  readonly maxInvocations?: number | null;
  readonly transport?: string | null;
}

/** What `dabbler session next` takes: no adapter, because there is no engine to invoke. */
export interface NextOptions {
  /** Required only when no session is in flight yet; `next` then registers one. */
  readonly engine?: string | null;
  readonly provider?: string | null;
  readonly model?: string | null;
  readonly effort?: string | null;
  readonly contextSize?: string | null;
  readonly transport?: string | null;
  /**
   * How long this call waits on a running job before it answers `wait`; not
   * at all when absent. The CLI passes `WAIT_IN_CALL_MS`. A walkthrough whose
   * jobs run only when it settles them passes nothing, because a job in this
   * process cannot end while this process waits on it.
   */
  readonly waitInCallMs?: number | null;
}

/**
 * The loop's own options. `push` invokes an engine between moves; `pull`
 * returns the instruction and lets the person's own CLI be the engine.
 * There is one loop under both.
 */
interface DriverOptions extends Omit<DriveOptions, "engine" | "adapter"> {
  readonly engine: string | null;
  readonly adapter: Engine | null;
  readonly mode: "push" | "pull";
  readonly waitInCallMs?: number | null;
}

export const MAX_REJECTIONS = 3;

/** git's own convention for a subject line, and what hosting UIs truncate past. */
export const COMMIT_SUBJECT_WIDTH = 72;

/**
 * The landed commit's message: the session's title as the subject, the task
 * paragraph as the body.
 *
 * The subject used to be the whole task paragraph on one line -- some 770
 * characters that `git log --oneline` wrapped and every hosting UI cut --
 * while the close commit beside it had a short subject, so the framework
 * plainly knew how to write one. The title comes from the session's row in
 * sessions.json; where a row has none, the task's first line stands in. A
 * subject that would still run past the width is cut there, because the
 * body carries the whole paragraph anyway. What the plan section's `Refs:`
 * line said is the body's last line, where a tracker reads it.
 */
export function landCommitMessage(
  sessionNumber: number,
  title: string | null,
  task: string,
  refs: string | null = null,
): { readonly subject: string; readonly body: string } {
  const paragraph = task.trim();
  const body = refs === null ? paragraph : `${paragraph}\n\nRefs: ${refs}`;
  const named = (title ?? "").trim() || paragraph.split("\n")[0]?.trim() || "driven session";
  const full = `Session ${sessionNumber}: ${named}`;
  const subject =
    full.length <= COMMIT_SUBJECT_WIDTH
      ? full
      : `${full.slice(0, COMMIT_SUBJECT_WIDTH - 1).trimEnd()}…`;
  return { subject, body };
}

/**
 * Whether this driver still holds the lease on the run it is about to write.
 *
 * Two drivers wrote one run on 2026-09-02 and phases were skipped silently.
 * A save whose in-memory epoch is BEHIND the file's is that second driver:
 * something else took the lease while this process was working, so this
 * process's view of the run is stale and advancing state from it would
 * overwrite what the holder wrote. Equal is the ordinary case -- one driver,
 * saving repeatedly -- and a disk epoch behind the caller's cannot happen
 * without the file having been rewound, which is not this fence's to judge.
 */
/**
 * How a project reaches a sibling, which every plan is told. The build files
 * are the solution: the framework reads them, and writes only the root files
 * a solution of several projects lacks.
 */
export const SIBLING_REFERENCE =
  "A project reaches a sibling by project reference: in .NET a <ProjectReference> to the sibling's project, with both projects listed in the solution file at the root; " +
  "in Maven a <dependency> on the sibling at ${project.version}, with both modules listed under <modules> in the parent pom.xml and built in one reactor run. " +
  "A step that writes a project adds it to that root file; where there is none yet, the framework writes the root build files, and ignores what the build writes, before the step's checks run.\n";

export function judgeLease(mine: number, onDisk: number): { readonly refusal: string | null } {
  if (onDisk <= mine) return { refusal: null };
  return {
    refusal:
      `another driver holds the lease (epoch ${onDisk}; this process took ${mine}). ` +
      "A stale attempt does not advance the run; its record ends here.",
  };
}

/**
 * The epoch a driver takes when it registers or resumes: one past whatever
 * stood. Taking the same one would let two processes both believe they hold
 * the run, which is the fence's whole subject.
 */
export function nextLeaseEpoch(existing: number | null | undefined): number {
  return (existing ?? 1) + 1;
}

/**
 * What the tree moved that belongs to a step.
 *
 * The ledger's own bookkeeping is not a step's work: it is written by the
 * lifecycle on the way past, and counting it would make every step's report
 * omit a file it never touched. Nor is the lifecycle lock, which comes and
 * goes with whoever holds it: counted, the land refused its own lock as
 * work no round reviewed. The close's rule, so the two cannot disagree.
 * Canonical, because git answers with its own
 * spelling of the root while the sessions directory is whatever the caller
 * was handed.
 */
export function stepChangedPaths(diff: readonly string[], sessionsRel: string): string[] {
  return diff.filter((path) => !isSetBookkeeping(path.split("\\").join("/"), sessionsRel));
}

/** The step a red run of record asks for. */
const RUN_OF_RECORD_FIX = "fix-run-of-record";

/** The step a red required control asks for, before any reviewer is paid. */
export const CONTROLS_FIX = "fix-controls";

/**
 * What a verification refused over red required controls asks of the
 * author, from the facts rows `verify` writes: each red control in the
 * session's latest collection, with its kept output, and the key of each
 * (`kind command`), which the step's log row records. The ask is null
 * where the author has already had a fix at one of them: it was red in the
 * session's collection before this one, and `fixAsked` -- the keys the last
 * `fix-controls` step named -- includes it. The same control red again
 * after that fix is a person's.
 */
export function redControlsFix(
  rows: readonly Row[],
  sessionNumber: number,
  fixAsked: readonly string[],
): { readonly ask: string | null; readonly keys: string[] } {
  const own = rows.filter((row) => row["sessionNumber"] === sessionNumber);
  const red = (row: Row | undefined): Row[] =>
    ((row?.["controls"] as Row[] | undefined) ?? []).filter(
      (control) => control["required"] === true && (control["status"] === STATUS_FAIL || control["status"] === STATUS_UNKNOWN),
    );
  const key = (control: Row): string => `${String(control["kind"])} ${String(control["command"] ?? "")}`;
  const now = red(own.at(-1));
  const keys = now.map(key);
  const before = new Set(red(own.at(-2)).map(key));
  if (now.length === 0 || keys.some((each) => before.has(each) && fixAsked.includes(each))) return { ask: null, keys };
  const listed = now.map((control) => {
    const output = String(control["detail"] ?? "").trim();
    return (
      `- ${String(control["kind"])}: \`${String(control["command"] ?? "")}\` is ${String(control["status"]).toUpperCase()}` +
      (output === "" ? "" : `\n\n${output.split("\n").map((line) => `    ${line}`).join("\n")}`)
    );
  });
  const ask =
    "A required deterministic control is not green, so no reviewer was asked:\n\n" +
    `${listed.join("\n\n")}\n\n` +
    "Put it right. An UNKNOWN control is one that did not run, and making it run is the fix. " +
    "The framework will run every step's checks and ask the verification round again; " +
    "the same control red after this fix stops the session for a person.";
  return { ask, keys };
}

/**
 * Where a run resumed over a waived stop goes on from, or null where the
 * waiver is not of this stop -- a waiver is of the stop it names and never
 * carries to the next one. What the stop judged is left as it was written:
 * a red run of record goes back to the run of record, which leaves the
 * waived suite red and runs the ones after it, a verification goes on
 * to the run of record with its verdict what it was, a step refused three
 * times is accepted where it stands, and a close is run again over gates
 * that read the waiver.
 */
export function phasePastWaiver(
  stop: { readonly kind: string; readonly at: string },
  waiver: Row | null,
  phase: DriverRun["phase"],
): DriverRun["phase"] | null {
  const waived = waiver?.["stop"] as Row | undefined;
  if (waived === undefined || waived["at"] !== stop.at || waived["kind"] !== stop.kind) return null;
  if (stop.kind === "tests" || stop.kind === "verification") return "run-of-record";
  if (stop.kind === "close" || stop.kind === "rejected-thrice") return phase;
  if (stop.kind === "unserved") return "close";
  return null;
}

/**
 * The stop a release comes to when its tag is on origin and the Marketplace
 * does not serve it under every identity `version.json` names, read from the
 * packaging row that says so; null for any other row.
 */
export function unservedStopReason(row: Row | undefined): string | null {
  const unserved = row?.["unserved"];
  if (!Array.isArray(unserved) || unserved.length === 0) return null;
  return (
    `${String(row?.["refusal"] ?? "the Marketplace does not serve this release")} ` +
    `Not served: ${unserved.map((entry) => `${String((entry as Row)["identity"])}, published by ${String((entry as Row)["workflow"])}`).join("; ")}. ` +
    "Approve the job in GitHub, or re-run it there if it failed, then ask for the next instruction: the Marketplace " +
    "is asked again. Or, on a person's authority, `dabbler session waive --reason \"<why>\"` closes the release " +
    "with the record naming what was not served."
  );
}

/** One run of record a waiver let through: the suite, and when the run was recorded. */
export interface WaivedRun {
  readonly suite: string;
  readonly recordedAt: string;
}

/**
 * The red runs of record the standing waivers of tests stops let through:
 * for each stop, the last run of record before it, where that run is red
 * and of the tree as it is now. That is the run the stop was made by and
 * the person saw. A red run of another suite, an earlier tree, or one
 * recorded after the stop is not waived, and its suite is held to green.
 */
export function waivedRedRuns(
  records: readonly TestRunRecord[],
  stopsAt: readonly string[],
  treeNow: string | null,
): WaivedRun[] {
  if (treeNow === null) return [];
  const finals = records.filter((row) => row.stage === STAGE_FINAL_FULL || row.stage === STAGE_FINAL_TARGETED);
  return stopsAt.flatMap((at) => {
    const stoppedAt = Date.parse(at);
    const last = finals.filter((row) => Date.parse(row.recordedAt) <= stoppedAt).at(-1);
    const red = last !== undefined && last.outcome !== OUTCOME_PASSED && last.outcome !== "none-selected";
    return red && last.treeDigest === treeNow ? [{ suite: last.suite, recordedAt: last.recordedAt }] : [];
  });
}

/** Whether `latest` is a run of record of `suite` that a waiver let through. */
export function isWaivedRun(
  suite: string,
  latest: { readonly recordedAt: string } | null | undefined,
  waived: readonly WaivedRun[],
): boolean {
  return latest != null && waived.some((run) => run.suite === suite && run.recordedAt === latest.recordedAt);
}

/**
 * The suites the land holds to a green run of record: every one owed, less
 * those whose latest run is a red run a waiver let through. Their runs stay
 * red on the record; the land still holds every other suite, and the tree.
 */
export function suitesTheLandHolds(suites: readonly LandSuiteFact[], waived: readonly WaivedRun[]): LandSuiteFact[] {
  return suites.filter((suite) => !isWaivedRun(suite.name, suite.latest, waived));
}

/**
 * The ask for a round's dispositions. It states the inline cap, because a
 * bare cite of a file over it is refused.
 */
export function dispositionAsk(round: number, sessionNumber: number): string {
  return (
    `Verification round ${round} found what is listed under \`reasons\`, numbered. Answer ` +
    "with a disposition for every finding marked blocking (and any other you choose), as " +
    "JSON written to a file outside the tracked tree (for example " +
    `.dabbler/scratch/dispositions-s${sessionNumber}-r${round}.json), then run the answer ` +
    `command. The file carries exactly: {"session_number": ${sessionNumber}, "round": ${round}, ` +
    '"dispositions": [{"finding_index": <number>, "action": "fix"} ' +
    'or {"finding_index": <number>, "action": "reject", "reason": "<why the finding is ' +
    'wrong>", "evidence_paths": ["<repository-relative path, or path:START-END>"]}]}. ' +
    `A cited file over ${DISPUTE_EVIDENCE_INLINE_CAP.toLocaleString("en-US")} bytes is cited ` +
    "as path:START-END. A reject becomes a dispute the next round must engage, and a " +
    "dispute without evidence is refused. A reject of a BLOCKING finding may add " +
    '"judge": true to ask for that dispute to be judged now rather than at the round cap, and ' +
    "a reject of a blocking finding the reviewer kept after your dispute is judged now without " +
    "asking: the Auxiliary Reviewer judges it at once, and the session carries on. An upheld " +
    "finding comes back to you as a fix you may not dispute again; a later round re-raises it " +
    `beginning ${UPHELD_MARKER}, and that is answered "fix". A finding about a change to the ` +
    'session plan that a person approved is answered by rejecting it with "judge": true, and a ' +
    "person judges it, because only they know what they approved. " +
    "Change no file now: the fixes are asked for as a step after your answer."
  );
}

/** How many fixes of a red run of record in a row may change nothing before the run stops. */
export const NO_CHANGE_FIXES_BOUND = 2;

/**
 * Where an accepted fix of a red run of record goes, and the count of
 * no-change fixes after it. A tree that is still the verified tree has
 * nothing for a round to review -- the suite was red for a reason outside
 * the session's work -- so the suite runs again, once: the second such fix
 * in a row is `stop`, because a third run of an unchanged tree is a loop. A
 * tree that moved, or one that could not be measured, goes where the fix
 * asked, through verification, and resets the count. Pure: the paths moved
 * since the verified tree in, null when that is unknown.
 */
export function afterRunOfRecordFix(
  moved: readonly string[] | null,
  then: DriverRun["phase"],
  noChangeFixes: number,
): { readonly phase: DriverRun["phase"] | "stop"; readonly noChangeFixes: number } {
  if (moved === null || moved.length > 0) return { phase: then, noChangeFixes: 0 };
  const count = noChangeFixes + 1;
  return { phase: count >= NO_CHANGE_FIXES_BOUND ? "stop" : "run-of-record", noChangeFixes: count };
}

/**
 * The suites whose red run of record a fix is owed for: those the close
 * demands green, whose latest final run did not pass. A suite declared
 * `required_for_close: false` is recorded red and never owes one.
 */
export function redSuitesOwingAFix<S extends SuiteSpec>(
  suites: readonly S[],
  records: readonly TestRunRecord[],
): S[] {
  return suites.filter((suite) => {
    if (!suiteRequiredForClose(suite)) return false;
    const latest = records
      .filter((row) => row.suite === suite.name && (row.stage === STAGE_FINAL_FULL || row.stage === STAGE_FINAL_TARGETED))
      .at(-1);
    return latest !== undefined && latest.outcome !== OUTCOME_PASSED;
  });
}

/** The tests a run-of-record job's log says failed, in order, each once. */
export function failingTestsIn(log: string): string[] {
  const named = new RegExp(`\\b${TEST_FAILURE} test=(\\S+)`);
  const tests = log.split(/\r?\n/).flatMap((line) => named.exec(line)?.[1] ?? []);
  return [...new Set(tests)];
}

/** The Mechanic's log, under the sessions root: tracked, so its entry rides in the diff beside the fix. */
export const MECHANIC_LOG_FILENAME = "mechanic-log.md";

/** The phases after the land, where a fix finds a committed tree and no step open to take it. */
const AFTER_THE_LAND: ReadonlySet<string> = new Set(["gate-wait", "publish", "close"]);

/**
 * A tree that moved after the land, judged as a Mechanic's fix: the reason
 * is the heading of the newest entry in the mechanic log, and a fix that
 * wrote no entry is refused. The log's entry is what the Primary Reviewer
 * judges "minimum" against, so a fix without one is not a fix it can review.
 * Pure: the paths that moved, the sessions root and the log's text in.
 */
export function judgeIntervention(
  changed: readonly string[],
  sessionsRel: string,
  logText: string | null,
  landedText: string | null,
): { readonly reason: string } | { readonly refusal: string } {
  const log = `${sessionsRel}/${MECHANIC_LOG_FILENAME}`;
  const refusal =
    `the tree moved after the land (${changed.slice(0, 5).join(", ")}) with no new entry in ${log}. ` +
    "A fix made after the land is taken as an intervention only with its entry beside it: record what " +
    "was done and why there, or revert the change, then carry on.";
  if (!changed.includes(log)) return { refusal };
  // An entry the landed log already carries is an old one, edited or not.
  const landed = new Set(logHeadings(landedText));
  const heading = logHeadings(logText).filter((entry) => !landed.has(entry)).at(-1) ?? "";
  return heading === "" ? { refusal } : { reason: heading };
}

/** The log's entry headings; the shape the log documents is fenced, so only headings outside a fence count. */
function logHeadings(text: string | null): string[] {
  const unfenced = (text ?? "").replace(/^```[\s\S]*?^```/gm, "");
  return [...unfenced.matchAll(/^## (.+)$/gm)].map((match) => match[1]!.trim()).filter((entry) => entry !== "");
}

/** What the close says of every Mechanic's fix the session took; empty when it took none. */
export function interventionsClosing(session: string, interventions: DriverRun["interventions"]): string {
  const rows = interventions ?? [];
  if (rows.length === 0) return "";
  return (
    `dabbler: session ${session} closed after ${rows.length} intervention(s):\n` +
    rows.map((row) => `  - ${row.reason} (in '${row.phase}': ${row.files.join(", ")})\n`).join("")
  );
}

/** One time the framework called in the Mechanic without the person. */
type MechanicAttempt = NonNullable<DriverRun["mechanic_attempts"]>[number];

/** How long one unattended Mechanic may work before its attempt is undone. */
export const MECHANIC_DEADLINE_MS = 20 * 60 * 1000;

/** An engine that ends sooner than this, having done nothing, never started the work. */
export const MECHANIC_AT_ONCE_MS = 10 * 1000;

/** How many times one session may call the Mechanic in; one stop gets one. */
export const MECHANIC_ATTEMPTS_PER_SESSION = 2;

/**
 * Why this stop goes straight to the person, or null to call the Mechanic in
 * first. A wait for funds and a person's own interrupt are the person's by
 * what they are; a release is the person's by its session, past a refused
 * publish, which a Mechanic diagnoses without an edit; an unreachable
 * provider is retried, and an edit cannot reach it; a judgment before the
 * cap that the framework could not get, or a dispute at the round limit, is a
 * person's to decide, and an edit decides neither; a step reported blocked at the step a person stopped the
 * session on (`previous`, the stop before this one) is the person's cancel or
 * rollback; and the budget is one attempt per stop, two per session, never a
 * Mechanic calling a Mechanic.
 */
export function mechanicHandsBack(
  stop: {
    readonly kind: string;
    readonly code?: string | null;
    readonly reason: string;
    readonly step_id?: string | null;
  },
  mode: string,
  release: boolean,
  attempts: readonly MechanicAttempt[],
  previous: { readonly kind: string; readonly step_id?: string | null } | null = null,
): string | null {
  if (mode !== "unattended") return `dabbler.mechanic is '${mode}'`;
  if (stop.kind === "funds") return "a wait for funds is the person's: nothing in the tree can pay for it";
  if (stop.kind === "interrupted") return "a person asked the session to stop";
  if (stop.code === "judgment-requested") {
    return "a judgment the framework could not get, or one of a change to the plan, is a person's: an edit gives neither";
  }
  if (stop.code === "cap-disputed") return "the judgment of a dispute at the round limit is not the engine's";
  if (
    stop.kind === "blocked" &&
    previous?.kind === "interrupted" &&
    // Same step only where both name one: two absent ids are no evidence.
    (stop.step_id ?? null) !== null &&
    previous.step_id === stop.step_id
  ) {
    return "a person stopped the session at this step: a cancel or rollback is theirs";
  }
  if (stop.code === "provider-unreachable") return "an unreachable provider is retried: nothing in the tree reaches it";
  if (release && stop.kind !== "publish") return "a release session is the person's";
  if (attempts.some((attempt) => attempt.outcome === "open")) return "a Mechanic is already at work, and never calls a Mechanic";
  if (attempts.some((attempt) => attempt.kind === stop.kind && attempt.reason === stop.reason)) {
    return "this stop has had its one attempt";
  }
  if (attempts.length >= MECHANIC_ATTEMPTS_PER_SESSION) {
    return `the session has spent its ${MECHANIC_ATTEMPTS_PER_SESSION} attempts`;
  }
  return null;
}

/** How a Mechanic is reached: the authoring engine's CLI, on a model. A test stands in for it. */
type MechanicLauncher = (engine: string, model: string | null) => Engine | string;

let launchMechanic: MechanicLauncher = (engine, model) => builtInEngine(engine, model);

/** Stand in for the Mechanic's launch; returns the restore. */
export function setMechanicLauncher(launcher: MechanicLauncher): () => void {
  const held = launchMechanic;
  launchMechanic = launcher;
  return () => {
    launchMechanic = held;
  };
}

/** Where an unattended Mechanic leaves its memo for the person: untracked, and outside the record. */
export function mechanicMemoPath(sessionNumber: number): string {
  return `.dabbler/scratch/mechanic-memo-s${sessionNumber}.md`;
}

/**
 * A report that answered an earlier instruction and was judged then.
 *
 * It is still on disk because nothing removes it, and the next instruction
 * was issued over it. The sample's engine called `next` with the previous,
 * already-accepted report in place and was charged one of the step's three
 * refusals for a report it had not written. A spent report is no report.
 */
export function reportIsSpent(report: DriverReport | null, instruction: DriverInstruction): boolean {
  return report !== null && report.seq < instruction.seq;
}

/**
 * The threshold multiple an outstanding instruction has newly passed, or null.
 *
 * Strictly past the threshold, matching the watcher rule itself: asking it at
 * exactly the threshold would spend its probe on a `quiet` and count that
 * multiple as said. Once per multiple, and never the same multiple twice.
 */
export function overdueMultiple(
  issuedAtMs: number,
  nowMs: number,
  thresholdSeconds: number,
  alreadySaid: number,
): number | null {
  if (!Number.isFinite(issuedAtMs) || thresholdSeconds <= 0) return null;
  const elapsed = Math.trunc((nowMs - issuedAtMs) / 1000);
  const multiple = Math.trunc(elapsed / thresholdSeconds);
  return elapsed > thresholdSeconds && multiple > alreadySaid ? multiple : null;
}

/**
 * How long a step may sit unanswered over an unmoving tree before the loop
 * says so. Far below the stall threshold on purpose: an AI that has changed
 * nothing for five minutes is usually blocked on a command that hung, and
 * the silence reads as the framework's own until something names it. A tree
 * that is moving reads quiet under the same rule, so a working AI is never
 * interrupted about it. The `plan` step is asked to change nothing and
 * writes its answer where the tree does not track it, so it is held to the
 * stall threshold alone.
 */
export const QUIET_TREE_SECONDS = 300;

/** The least time between two quiet-tree probes, each of which costs a git call. */
export const QUIET_PROBE_INTERVAL_MS = 60_000;

/**
 * Whether the quiet-tree probe is due: strictly past the quiet threshold,
 * not yet said for this instruction, a minute since the last probe, and not
 * the `plan` step.
 */
export function quietTreeProbeDue(
  stepId: string | null | undefined,
  issuedAtMs: number,
  nowMs: number,
  lastProbeMs: number | null,
  said: boolean,
): boolean {
  if (said || stepId === "plan" || !Number.isFinite(issuedAtMs)) return false;
  if (Math.trunc((nowMs - issuedAtMs) / 1000) <= QUIET_TREE_SECONDS) return false;
  return lastProbeMs === null || nowMs - lastProbeMs >= QUIET_PROBE_INTERVAL_MS;
}

/**
 * Whether a report answers the instruction it was handed at all.
 *
 * Read before the tree is: a report about something else cannot be measured
 * against this change set, and reading the tree to say so would be work
 * spent on an answer already known to be the wrong one. `"blocked"` is the
 * engine saying the step cannot be done; `"ok"` sends it on to the files.
 * A spent report is judged as none written; one AHEAD of the instruction,
 * or for another step, is refused as the wrong answer it is.
 */
export function judgeReportShape(
  report: DriverReport | null,
  instruction: DriverInstruction,
  spec: StepSpec,
): string[] | "blocked" | "ok" {
  if (report === null || reportIsSpent(report, instruction)) {
    return [
      refusal(
        RULE.noReport,
        `no report was written for instruction ${instruction.seq}; the answer is ` +
          `\`${instruction.answer_command}\``,
      ),
    ];
  }
  const reasons: string[] = [];
  if (report.seq !== instruction.seq) {
    reasons.push(
      refusal(
        RULE.reportSeq,
        `the report answers seq ${report.seq}; instruction ${instruction.seq} is outstanding`,
      ),
    );
  }
  if (report.step_id !== spec.id) {
    reasons.push(
      refusal(
        RULE.reportStep,
        `the report is for step '${report.step_id}'; the instruction asked for '${spec.id}'`,
      ),
    );
  }
  if (reasons.length > 0) return reasons;
  return report.status === "blocked" ? "blocked" : "ok";
}

/**
 * The files a report stands for: the diff itself when it named none
 * (`files_from_diff` with an empty list), its own list otherwise. Listing what
 * changed is the framework's to do; a report that lists files -- flagged or not
 * -- is held to them.
 */
export function reportedFiles(report: DriverReport, changed: readonly string[]): readonly string[] {
  return report.files_from_diff === true && report.files_changed.length === 0 ? changed : report.files_changed;
}

/**
 * Whether the report names exactly what the tree moved.
 *
 * `exists` is the one read, passed in: a named file the tree did not change
 * is a different refusal depending on whether it is there at all.
 */
export function judgeReportFiles(
  report: DriverReport,
  changed: readonly string[],
  exists: (file: string) => boolean,
): string[] {
  const reasons: string[] = [];
  for (const file of report.files_changed) {
    if (changed.includes(file)) continue;
    reasons.push(
      exists(file)
        ? refusal(
            RULE.filesChangedUnchanged,
            `files_changed names '${file}', which the tree did not change since the last accepted step`,
          )
        : refusal(RULE.filesChangedMissingFile, `files_changed names '${file}', which does not exist`),
    );
  }
  for (const file of changed) {
    if (report.files_changed.includes(file)) continue;
    // The refusal names the way out, because an engine that cannot see the
    // edge does not have one: a change made while the loop was stopped -- a
    // repair somebody did by hand -- belongs to no step, and reporting it
    // inside one is what this rule refuses. Session 66 met this and folded
    // the repair into a step it was not part of.
    reasons.push(
      refusal(
        RULE.filesChangedOmits,
        `files_changed omits '${file}', which the tree changed. If it was repaired while ` +
          `the run was stopped, it belongs to no step: \`dabbler session rebaseline --path ${file} ` +
          '--reason "<what was repaired>"` records it and moves the baseline over it alone ' +
          "-- or, if it is scratch, delete it and leave it out of --files",
      ),
    );
  }
  return reasons;
}

/** A step file git ignores and does not track, with the rule that covers it. */
export interface IgnoredStepFile {
  readonly file: string;
  /** `source:line:pattern`, as `git check-ignore -v` names it. */
  readonly rule: string;
}

/**
 * The files git ignores and does not track. Tracked files are never in the
 * answer: without `--no-index`, check-ignore does not report them, and a
 * tracked file an ignore rule happens to match is committed like any other.
 * A git that cannot answer refuses nothing; the snapshot is the gate then.
 */
export function ignoredStepFiles(repoRoot: string, files: readonly string[]): IgnoredStepFile[] {
  const wanted = [...new Set(files)];
  if (wanted.length === 0) return [];
  const answer = runGit(repoRoot, ["check-ignore", "-v", "-z", "--", ...wanted]);
  if (answer.code !== 0) return [];
  const fields = answer.stdout.split("\0");
  const found: IgnoredStepFile[] = [];
  for (let at = 0; at + 3 < fields.length; at += 4) {
    const pattern = fields[at + 2] as string;
    // `-v` reports a path a `!` exception matched too, and that path is not ignored.
    if (pattern.startsWith("!")) continue;
    found.push({ file: fields[at + 3] as string, rule: `${fields[at]}:${fields[at + 1]}:${pattern}` });
  }
  return found;
}

/**
 * A step file the land would never commit is refused where it is named. The
 * framework measures a step by a snapshot that leaves ignored files out, so
 * an edit to one is invisible to the report, the review and the land alike,
 * while the step's checks read it from disk and pass.
 */
export function judgeIgnoredFiles(repoRoot: string, files: readonly string[]): string[] {
  return ignoredStepFiles(repoRoot, files).map(({ file, rule }) =>
    refusal(
      RULE.stepFileIgnored,
      `'${file}' is ignored by git (${rule}) and not tracked, so the land would never commit it: ` +
        "name another file, or change the rule",
    ),
  );
}

/**
 * The step files the tree left byte-identical, which is not a refusal.
 *
 * The work can be done and the diff empty -- session 62's managed body,
 * where bootstrap rewrote CLAUDE.md with content identical to
 * what stood. Refusing made the step unanswerable: omitting the file failed
 * a must-include while naming it failed the unchanged rule. A declared file
 * that DID change and is missing from the report is still refused, and the
 * step's checks remain the gate on the work itself.
 *
 * A declared `dir/<Name>.cs` is also satisfied by `dir/<14 digits>_<Name>.cs`:
 * EF Core prefixes the migration it writes with a timestamp no plan can know.
 */
export function unchangedStepFiles(
  spec: StepSpec,
  report: DriverReport,
  changed: readonly string[],
): string[] {
  const touched = [...report.files_changed, ...changed];
  return spec.files.filter((file) => {
    const slash = file.lastIndexOf("/") + 1;
    const dir = file.slice(0, slash);
    const name = file.slice(slash);
    return !touched.some(
      (path) =>
        path === file ||
        (name.endsWith(".cs") && path.startsWith(dir) && /^\d{14}_/.test(path.slice(dir.length)) && path.slice(dir.length + 15) === name),
    );
  });
}
/**
 * The local executor's receipt: the same record the candidate mode writes,
 * from the machine that ran the full check itself. One shape, two executors
 * -- which is what makes the delegation auditable in a repository that will
 * never have CI.
 *
 * The branch is read from HEAD, never assumed: this used to write the
 * literal `master`, and three receipts in a repository whose trunk is `main`
 * named a branch that did not exist. A detached HEAD names no branch, and
 * the answer then is a refusal rather than a guess.
 *
 * **`headBranch` here and `resolveTrunk` in `candidateTrunk`, deliberately.**
 * A receipt names the branch the check actually ran on, and resolving that
 * to the trunk would make it name a branch the test did not run on -- which
 * is the one thing a receipt exists not to do. The rule is `resolveTrunk`
 * everywhere it answers "which branch is this repository's"; this asks a
 * different question, and the exception is written down so it is a rule with
 * an exception rather than a rule with drift.
 */
export function localGateReceipt(
  repoRoot: string,
): { receipt: Record<string, unknown>; refusal: null } | { receipt: null; refusal: string } {
  const branch = headBranch(repoRoot);
  if (branch === null) {
    return { receipt: null, refusal: "HEAD is detached, so there is no branch for the receipt to name" };
  }
  const tested = runGit(repoRoot, ["rev-parse", "HEAD"]).stdout;
  return {
    receipt: {
      mode: "local",
      branch,
      base_sha: tested,
      tested_sha: tested,
      executor: "local",
      pushed_at: nowIso(),
    },
    refusal: null,
  };
}

/**
 * The trunk a candidate is gated onto, at `origin`: `resolveTrunk`'s reading
 * and no other.
 *
 * It was the literal `origin/master` once, so a repository whose trunk was
 * named anything else polled a ref that does not exist for twenty-five
 * minutes and stopped. Reading HEAD fixed the constant and kept the shape of
 * the bug: HEAD on a local branch origin has never heard of resolves to a
 * remote ref that will never move, and `phaseGateWait` waits out its whole
 * budget on it. The clause that makes the rule safe is *when origin has it*,
 * and `resolveTrunk` is where that clause lives.
 */
export function candidateTrunk(
  repoRoot: string,
): { trunk: string; refusal: null } | { trunk: null; refusal: string } {
  const reading = resolveTrunk(repoRoot);
  if (reading.trunk === null) {
    return {
      trunk: null,
      refusal:
        reading.refusal ??
        "there is no branch at origin for the candidate to be gated onto",
    };
  }
  return { trunk: reading.trunk, refusal: null };
}

/** How often the push loop looks at a running job; a pull call never waits. */
const JOB_POLL_MS = 250;
/**
 * How long `session next` holds a call open on the framework's own job
 * before it answers `wait`. Under the shell-call limit of the engines that
 * run it (Claude Code's default is 120 seconds), so the call returns before
 * the engine gives up on it; a job that ends inside it costs no sleep at all.
 */
export const WAIT_IN_CALL_MS = 45_000;
/** What a `wait` asks for once the call has already waited: the next call waits again. */
const WAIT_RETRY_SECONDS = 5;
/** What a `wait` tells the engine to leave the framework's work alone for. */
const VERIFY_RETRY_SECONDS = 60;
const SUITE_RETRY_SECONDS = 60;
/** The shortest run-of-record wait worth naming: under it, the call costs more than the wait. */
const SUITE_RETRY_FLOOR_SECONDS = 10;

/**
 * What the run-of-record `wait` says for `suite`: a quarter over the suite's
 * last recorded duration, rounded up, never under the floor and never over
 * the constant a suite with no history gets.
 *
 * Every such wait said 60. A four-second suite got the same number as a
 * twenty-minute one, and the engine that noticed learned to watch the job's
 * status file and call `next` at fourteen seconds instead -- which is the
 * framework teaching an engine that its numbers are not worth reading. The
 * newest row for the suite is the one that counts; a row with no duration
 * says nothing.
 */
export function suiteRetrySeconds(
  records: readonly { suite: string; durationSeconds: number | null }[],
  suite: string,
  fallback: number = SUITE_RETRY_SECONDS,
): number {
  let last: number | null = null;
  for (const record of records) {
    if (record.suite === suite && record.durationSeconds !== null) last = record.durationSeconds;
  }
  if (last === null) return fallback;
  return Math.min(fallback, Math.max(SUITE_RETRY_FLOOR_SECONDS, Math.ceil(last * 1.25)));
}
/**
 * A verify log's tail as a stop's reason: its last line -- the refusal that
 * ended the round -- first, and what the log said before it after. A notice
 * printed ahead of the refusal must never stand in its place.
 */
export function refusalFirst(tail: string): string {
  const lines = tail.split("\n").filter((line) => line.trim() !== "");
  const last = lines.pop();
  return last === undefined ? "" : [last, ...lines].join("\n");
}
/**
 * What a job of each family is given where this repository has never
 * finished one, in seconds. A family is the job's name up to its colon:
 * every suite of the run of record is one kind of work however many suites
 * there are, and a deadline per suite name would be a table nobody could
 * keep current.
 *
 * These are bounds on a HUNG job, not budgets: they are meant to be far
 * past anything healthy, because the cost of a number set too low is a job
 * killed for being slow and the cost of one set too high is a stop that
 * arrives late. A repository with history uses its own numbers instead.
 */
export const JOB_DEADLINE_SECONDS: Readonly<Record<string, number>> = {
  verification: 30 * 60,
  "candidate gate": 60 * 60,
  publish: 30 * 60,
  close: 15 * 60,
  "run of record": 90 * 60,
  "whole run before release": 90 * 60,
};
/** What a job whose family is not declared above is given. */
export const JOB_DEADLINE_DEFAULT_SECONDS = 30 * 60;
/** How many times its own longest recorded run a job is given before it is overdue. */
export const JOB_DEADLINE_FACTOR = 3;
/** The shortest deadline history may produce: a fast job on a loaded machine is not a hung one. */
export const JOB_DEADLINE_FLOOR_SECONDS = 300;

/** A job's family: its name up to the colon, which is what history is kept by. */
export function jobFamily(name: string): string {
  const colon = name.indexOf(":");
  return (colon === -1 ? name : name.slice(0, colon)).trim();
}

/**
 * How long a job of this name may run before it is overdue: three times the
 * longest it has ever taken in this repository, or -- where it has never
 * finished one -- the declared default for its family.
 *
 * History wins over the declaration because the declaration is a guess and
 * the history is a measurement; the floor is there because a job that
 * usually takes four seconds is not hung at twelve.
 */
export function jobDeadlineSeconds(history: readonly number[], name: string): number {
  const measured = history.filter((seconds) => Number.isFinite(seconds) && seconds > 0);
  if (measured.length === 0) {
    return JOB_DEADLINE_SECONDS[jobFamily(name)] ?? JOB_DEADLINE_DEFAULT_SECONDS;
  }
  // A publish waits on a person's approval and the Marketplace for up to
  // SERVED_WAIT_SECONDS, however quick its history was: a tag push takes
  // seconds, and three times that would end the job mid-wait.
  const floor = jobFamily(name) === "publish" ? SERVED_WAIT_SECONDS + JOB_DEADLINE_FLOOR_SECONDS : JOB_DEADLINE_FLOOR_SECONDS;
  return Math.max(floor, Math.ceil(Math.max(...measured) * JOB_DEADLINE_FACTOR));
}

/**
 * Every duration this repository has recorded for a job of this name, in
 * seconds, read from the status files the runner already writes under each
 * session's own jobs directory. Nothing is written for the history: a job
 * that ran left its start and its end behind, and that is the measurement.
 */
export function jobDurations(repoRoot: string, name: string): number[] {
  let entries: string[];
  try {
    entries = readdirSync(join(repoRoot, ...RUNS_DIRNAME.split("/")));
  } catch {
    return [];
  }
  const durations: number[] = [];
  for (const entry of entries) {
    const session = /^s(\d+)$/.exec(entry);
    if (session === null) continue;
    const seconds = statusDuration(jobStatusPath(repoRoot, Number(session[1]), name));
    if (seconds !== null) durations.push(seconds);
  }
  return durations;
}

/** The supervision event a deadline writes when it buys a job its one retry. */
export const JOB_DEADLINE_EXCEEDED = "job-deadline-exceeded";

/**
 * What a poll does about the clock: leave the job alone, end it and start
 * it once more, or stop.
 *
 * A job is never killed without its one retry, because the framework cannot
 * tell a hung job from a slow one and the cheap way to ask is to run it
 * again. A second deadline on the retry is the answer: whatever this is, it
 * is not finishing, and a person is owed the sentence rather than another
 * hour of a live heartbeat over nothing.
 */
export function judgeJobDeadline(
  now: number,
  deadlineAt: number,
  retried: boolean,
): "wait" | "retry" | "stop" {
  if (now < deadlineAt) return "wait";
  return retried ? "stop" : "retry";
}

/** The run's own supervision record, beside its heartbeat. */
function supervisionPath(repoRoot: string, sessionNumber: number): string {
  return join(dirname(loopPath(repoRoot, sessionNumber)), "supervision.jsonl");
}

/**
 * Whether this job is the one retry a deadline already bought.
 *
 * Asked of the supervision record rather than of a local, because under the
 * pull the process that restarted the job is never the process that meets
 * the second deadline -- and asked by the restarted job's own start, not by
 * its name, because several rounds of one session run under the same name
 * and each is owed its own retry.
 */
export function jobIsADeadlineRetry(
  repoRoot: string,
  sessionNumber: number,
  job: { readonly name: string; readonly started_at: string },
): boolean {
  let text: string;
  try {
    text = readFileSync(supervisionPath(repoRoot, sessionNumber), "utf8");
  } catch {
    return false;
  }
  for (const line of text.split("\n")) {
    try {
      const row = JSON.parse(line) as Record<string, unknown>;
      if (
        row["event"] === JOB_DEADLINE_EXCEEDED &&
        row["name"] === job.name &&
        row["restarted_at"] === job.started_at
      ) {
        return true;
      }
    } catch {
      // A torn line is no retry.
    }
  }
  return false;
}

/** How long one recorded job took, or null where the record cannot say. */
function statusDuration(path: string): number | null {
  let status: { started_at?: unknown; ended_at?: unknown };
  try {
    status = JSON.parse(readFileSync(path, "utf8")) as { started_at?: unknown; ended_at?: unknown };
  } catch {
    return null;
  }
  const started = typeof status.started_at === "string" ? Date.parse(status.started_at) : Number.NaN;
  const ended = typeof status.ended_at === "string" ? Date.parse(status.ended_at) : Number.NaN;
  if (!Number.isFinite(started) || !Number.isFinite(ended) || ended <= started) return null;
  return (ended - started) / 1000;
}

const CLOSE_RETRY_SECONDS = 15;
// A pack and a push to a feed are a build and a network call; the suite is
// the nearest thing to either in this file, so this takes the suite's number.
const PUBLISH_RETRY_SECONDS = 60;
/** How often a running invocation looks for an interrupt request. */
const INTERRUPT_POLL_MS = 500;
/** What a deferred Send reads as, first among the next instruction's reasons. */
const SENT_PREFIX = "sent: ";

/**
 * How many stops `run.json` remembers. Enough to see a loop going nowhere
 * and no more: this is state, and the history of a run is its transcripts.
 */
const STOP_HISTORY_CAP = 8;
/** How many engine executions' model evidence the run keeps; the recent end. */
const MODEL_EVIDENCE_CAP = 32;

/**
 * How many rewinds a run remembers, and the reason it is the same number as
 * the stop history: both are read to see the loop going nowhere, and both
 * are state rather than history -- the transcripts are where a run's whole
 * account lives.
 */
const REWIND_HISTORY_CAP = 8;

/**
 * The rules a refusal can come from, by name.
 *
 * Every reason a judge produces says which rule produced it, and the slug
 * is what a person, `dabbler triage` and the `rejected-thrice` stop that
 * quotes the last reasons all work from. They are here, written once each,
 * because a name typed at its use site is a name that drifts from the rule
 * it belongs to -- and a rule nobody can cite is one nobody can dispute.
 */
const RULE = {
  noReport: "no-report",
  reportSeq: "report-seq",
  reportStep: "report-step",
  filesChangedUnchanged: "files-changed-unchanged",
  filesChangedMissingFile: "files-changed-missing-file",
  filesChangedOmits: "files-changed-omits",
  /** A step file git ignores and does not track: the land would never commit it. */
  stepFileIgnored: "step-file-ignored",
  checkFailed: "check-failed",
  configMalformed: "config-malformed",
  noWorkPlan: "no-work-plan",
  /** The plan holds its release with no reason. */
  planRelease: "plan-release",
  /** A check names something this machine cannot spawn. */
  planCheckProgram: "plan-check-program",
  /** The step moved the build contract an existing repository is held to. */
  contractMoved: "contract-moved",
} as const;

/** One refusal, carrying the name of the rule that refused it. */
function refusal(rule: string, reason: string): string {
  return `[${rule}] ${reason}`;
}

/**
 * The suites a configuration declares, or the refusal of a configuration
 * whose suites do not load: parseable text in the wrong shape is repaired by
 * the same step as text that does not parse.
 */
function checkedSuites(config: unknown): ReturnType<typeof loadSuitesChecked> {
  const loaded = loadSuitesChecked(config);
  if (loaded.errors.length > 0) {
    throw new ConfigError(`testing.suites is malformed: ${loaded.errors.join("; ")}`);
  }
  return loaded;
}

/** What a configuration that does not load asks for, in the loader's own words. */
function configurationRefusal(error: ConfigError): string {
  return (
    `the repository's configuration does not load: ${error.message}. Repair ` +
    `${PROJECT_CONFIG_FILENAME}, or the file the message names`
  );
}

/**
 * The command that runs the tests named after `changed`, one per suite that
 * declares `select` and owns at least one of them. A declaration that does
 * not parse names nothing here: the controls refuse it before a round.
 */
export function namedTestCommands(
  repoRoot: string,
  config: unknown,
  changed: readonly string[],
): Array<{ readonly suite: string; readonly command: string }> {
  const selection = loadSelectionConfig(config);
  const suites = loadSuitesChecked(config);
  if (!selection.ok || !suites.ok) return [];
  const result = selectTests(repoRoot, changed, selection.config);
  return suites.suites
    .filter((suite) => suite.select !== undefined)
    .map((suite) => ({
      suite: suite.name,
      command: targetedCommand(suite.command, result.forSuite(suite.name), suite),
    }))
    .filter((entry) => entry.command !== "");
}

/**
 * What a rewind is remembered by: the SET of gates that refused, sorted and
 * named.
 *
 * Never the refusal's own text. A gate's remediation carries a timestamp --
 * the moment the evidence was measured -- so the same failure never reads
 * the same twice, and a bound that exists to catch a loop going nowhere
 * could never match. The set of names is the fact that has to repeat before
 * going back again is pointless.
 */
export function gateSetBound(
  gates: readonly { readonly name: string; readonly passed?: boolean }[],
): string {
  const failed = gates
    .filter((gate) => gate.passed !== true)
    .map((gate) => gate.name)
    .sort();
  return `gates: ${failed.join(", ")}`;
}

/**
 * The `dispositions-accepted` row. It carries each answer, reason and all,
 * because `dispositions.json` is deleted once spent and this row is then
 * the only record of how a finding was settled.
 */
export function dispositionsAcceptedFields(set: DriverDisposition): Record<string, unknown> {
  return {
    round: set.round,
    fix: set.dispositions.filter((entry) => entry.action === "fix").map((entry) => entry.finding_index),
    reject: set.dispositions.filter((entry) => entry.action === "reject").map((entry) => entry.finding_index),
    answers: set.dispositions.map((entry) => ({
      finding: entry.finding_index,
      action: entry.action,
      ...(entry.reason === undefined ? {} : { reason: entry.reason }),
    })),
  };
}

/** The `report-accepted` row: the report's notes are kept nowhere else. */
export function reportAcceptedFields(
  seq: number,
  step: string,
  report: DriverReport | null,
): Record<string, unknown> {
  return { seq, step, files: report?.files_changed, notes: report?.notes };
}

/** How a dispute reaches the ledger; the seam a test stands in for. */
export type DisputeRecorder = (
  sessionsDir: string,
  request: Parameters<typeof recordDispute>[1],
) => { readonly exit: number; readonly refusal: string };

/**
 * Write the disputes a disposition set implies, and say which were written
 * and what the ledger refused.
 *
 * A dispute already on the record is left alone: a set judged again after a
 * refusal must not record the same rejection twice.
 */
export function recordDisputesFor(
  sessionsDir: string,
  repoRoot: string,
  sessionNumber: number,
  set: DriverDisposition,
  roundNumber: number,
  record: DisputeRecorder = recordDispute,
): { readonly refusals: readonly string[]; readonly recorded: readonly number[] } {
  const already = readDisputes(repoRoot, sessionNumber);
  const refusals: string[] = [];
  const recorded: number[] = [];
  for (const entry of set.dispositions) {
    if (entry.action !== "reject") continue;
    const stands = already.some(
      (row) => Number(row["round"]) === roundNumber && Number(row["finding_index"]) === entry.finding_index,
    );
    if (stands) continue;
    const outcome = record(sessionsDir, {
      roundNumber,
      findingIndex: entry.finding_index,
      grounds: String(entry.reason),
      evidence: [...(entry.evidence_paths ?? [])],
      judgmentRequested: entry.judge === true,
    });
    if (outcome.exit !== EXIT_OK) {
      // In the refusing verb's own words. An exit code alone sent session
      // 144's operator to look for a reason that was on a stream nothing
      // kept, and the reason -- an evidence file over the inline cap -- is
      // exactly what says how to answer it.
      refusals.push(
        `the dispute of finding ${entry.finding_index} was refused ` +
          `(exit ${outcome.exit}): ${outcome.refusal}`,
      );
      continue;
    }
    recorded.push(entry.finding_index);
  }
  return { refusals, recorded };
}

/**
 * The set as its disputes are recorded. A reject of a blocking finding in a
 * round that was shown the author's dispute from the round before goes to
 * judgment as though it asked to: the reviewer has had its second look and
 * kept the finding, and a third round would say the same again.
 */
function judgedWhenKept(
  set: DriverDisposition,
  rounds: readonly Row[],
  disputes: readonly Row[],
  judgments: readonly Row[],
): DriverDisposition {
  const shown = [...splitDisputes(rounds, disputes, judgments).settled.values()].includes(set.round);
  if (!shown) return set;
  const findings = rounds.find((row) => Number(row["round"]) === set.round)?.["findings"];
  const blocking = (index: number): boolean =>
    Array.isArray(findings) && (findings[index] as Row | undefined)?.["blocking"] === true;
  return {
    ...set,
    dispositions: set.dispositions.map((entry) =>
      entry.action === "reject" && blocking(entry.finding_index) ? { ...entry, judge: true } : entry,
    ),
  };
}

/** How the driver's own judgment reaches the Auxiliary Reviewer; null is the real dispatch. */
let auxiliaryDispatch: AuxiliaryDispatch | null = null;

/** Stand in for the Auxiliary Reviewer's dispatch; returns the restore. */
export function setAuxiliaryDispatch(dispatch: AuxiliaryDispatch | null): () => void {
  const held = auxiliaryDispatch;
  auxiliaryDispatch = dispatch;
  return () => {
    auxiliaryDispatch = held;
  };
}

/**
 * Whether the run has already been sent back for this exact refusal.
 *
 * The bound on the rewind, and it is the classifier's bound rather than a
 * new one: the same refusal met twice is a loop going nowhere. It has to be
 * asked separately because a rewind throws nothing -- no `Stop` is
 * constructed, so `stop_history` gains no row and `judgeStopClass` never
 * sees it. Compared against the UNDECORATED refusal, for the reason the
 * stop history keeps one.
 */
export function alreadyRewoundFor(
  rewinds: readonly { readonly reason: string }[] | null | undefined,
  refusal: string,
): boolean {
  if (!rewinds) return false;
  return rewinds.some((row) => row.reason === refusal);
}

/** The one answer to "who is this session waiting on", as `run.json` carries it. */
export type Waiting = NonNullable<DriverRun["waiting"]>;

/**
 * The waiting record, built whole from the one before it.
 *
 * `last_progress` is the reason this is a function rather than a literal:
 * a new wait does not make the session's last REAL progress newer. It moves
 * when a milestone moved it (`progressAt`) and otherwise carries the
 * previous record's, so a loop that issues, waits, issues again and waits
 * again still says when the work last actually advanced -- which is the
 * only clock that distinguishes a session being worked on from one being
 * waited on by nobody. Nothing a process does to say it is alive reaches
 * here: a heartbeat and a waiter's beacon move neither.
 */
export function waitingRecord(
  previous: Waiting | null,
  fields: { readonly owner: Waiting["owner"]; readonly for: string; readonly by: string | null; readonly waiter?: boolean },
  progressAt: string | null,
  now: string,
): Waiting {
  return {
    owner: fields.owner,
    for: fields.for,
    since: now,
    by: fields.by,
    last_progress: progressAt ?? previous?.last_progress ?? now,
    ...(fields.waiter === undefined ? {} : { waiter: fields.waiter }),
  };
}

/**
 * What an instruction's wait is FOR, in the words a surface shows after
 * "Author owes": the step where there is one, the round's dispositions
 * where the answer is a disposition, and the instruction itself otherwise.
 */
export function waitingForInstruction(instruction: DriverInstruction): string {
  if (instruction.step_id) return `step ${instruction.step_id}`;
  if (typeof instruction.round === "number") {
    return `dispositions of round ${instruction.round}`;
  }
  return `instruction ${instruction.seq}`;
}

/**
 * The first sentence of a stop's reason, which is what a person is shown
 * while the whole of it stays on the record.
 */
export function firstSentence(text: string): string {
  const trimmed = text.trim();
  const end = /[.!?](\s|$)/.exec(trimmed);
  return end === null ? trimmed : trimmed.slice(0, end.index + 1);
}

type StopKind = NonNullable<DriverRun["stop"]>["kind"];
type StopCode = NonNullable<NonNullable<DriverRun["stop"]>["code"]>;

/**
 * The loop halting short of the close, with the reason a person reads.
 *
 * Written out longhand rather than as a parameter property, and so is the
 * driver below: `selfArgv` re-enters this router on a bare `node`, whose
 * type stripping refuses a parameter property outright. A file the CLI
 * imports may not use one, or the framework cannot start its own work.
 */
class Stop extends Error {
  readonly kind: StopKind;
  /**
   * Which refusal this was, where the kind is too coarse for a person to
   * act on. Named at the sites that need distinguishing and nowhere else:
   * a stop with no code is its kind, and adding one to a site whose kind
   * already says everything would only give the rendering a second key to
   * disagree with itself on.
   */
  readonly code: StopCode | null;
  /**
   * The substance a person needs to answer this stop, where the reason
   * cannot carry it: the findings, the grounds, the evidence.
   *
   * It is printed with the stop and nowhere else. The reason
   * on `run.json` stays what the deadlock classifier compares -- short, and
   * identical when the same impasse is met twice -- and a brief that grew
   * a timestamp or a path would make every stop look like a first.
   */
  readonly brief: string | null;

  constructor(
    kind: StopKind,
    reason: string,
    code: StopCode | null = null,
    brief: string | null = null,
  ) {
    super(reason);
    this.kind = kind;
    this.code = code;
    this.brief = brief;
    this.name = "Stop";
  }
}

/**
 * The land's push. A branch with no upstream is a new repository's first
 * push, and with one remote the upstream can only be that remote, so the push
 * sets it. With several, which remote is the trunk's is a person's to say,
 * and the stop names the command. A push that reached a remote and was
 * refused keeps git's own words: a rejected non-fast-forward, a credential, a
 * protected branch. That text IS the diagnosis there, and rewriting it would
 * cost the operator the one string worth searching for.
 */
export function pushLanded(repoRoot: string): void {
  let args = ["push"];
  if (runGit(repoRoot, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]).code !== 0) {
    const branch = runGit(repoRoot, ["rev-parse", "--abbrev-ref", "HEAD"]).stdout;
    const remotes = runGit(repoRoot, ["remote"]).stdout.split(/\r?\n/).filter((name) => name !== "");
    if (remotes.length !== 1) {
      throw new Stop(
        "land",
        `branch ${branch} has no upstream and this repository has ${remotes.length} remotes, so which ` +
          `one is the trunk's is yours to say. The commit landed and nothing is lost: run ` +
          `\`git push --set-upstream <remote> ${branch}\` with the remote it belongs on.`,
      );
    }
    args = ["push", "--set-upstream", remotes[0]!, branch];
  }
  const pushed = runGit(repoRoot, args);
  if (pushed.code !== 0) {
    throw new Stop("land", `the push was refused: ${tail(pushed.stderr, 300)}`);
  }
}

/**
 * The `landed` row: the whole hash, because the transcript links the commit
 * from it and a short hash can stop being unique as the history grows.
 */
export function landedFields(repoRoot: string): { commit: string } {
  return { commit: runGit(repoRoot, ["rev-parse", "HEAD"]).stdout };
}

/**
 * The pull's unwind: an instruction has been issued and this call is over.
 *
 * `dabbler session next` advances one move. When a phase reaches the point
 * where it would wait -- for the engine's answer, or for the framework's own
 * long work -- it throws this instead, and the verb prints the instruction
 * it carries. `run.json` holds everything the next call needs to re-enter
 * the same phase at the same place.
 */
/**
 * The session ended underneath the loop: a person cancelled it, or closed it
 * by force, from another process. Not a stop -- nothing is owed and nothing
 * resumes -- so the loop ends, quietly, with the AI told to stop.
 */
/**
 * Another loop took the lease while this one was waiting.
 *
 * A loop learns it lost the lease in `save()`, and a loop waiting on an
 * answer never saves: in the second beta test two loops ran for five hours,
 * epoch 6 waiting on an instruction epoch 7 had already replaced, each
 * logging its own overdue on its own clock. This is that discovery made
 * where the waiting happens -- and it writes NOTHING: the record belongs to
 * the loop that holds the lease now, and a stop written from here would
 * overwrite the state of the loop that is still working.
 */
class LeaseLost extends Error {
  constructor(refusal: string) {
    super(refusal);
    this.name = "LeaseLost";
  }
}

/** How a session ends underneath its loop: a person's cancel, a forced close, or a rollback. */
export type SessionEndedStatus = "cancelled" | "closed" | "rolled-back";

class SessionEnded extends Error {
  readonly status: SessionEndedStatus;
  readonly why: string | null;

  constructor(status: SessionEndedStatus, why: string | null) {
    super(`the session was ${status} while the loop was driving it`);
    this.status = status;
    this.why = why;
    this.name = "SessionEnded";
  }
}

/**
 * Whether a session's ledger row says it ended underneath a loop in `phase`.
 * Cancelled is over in every phase. Complete is over too -- a person forced
 * the close -- except while the loop is itself closing or logging the close
 * it made, where it is the loop's own close. A row back at
 * not-started was rolled back: a person returned the repository to where
 * a session started, and the run this loop holds no longer exists.
 */
export function judgeSessionEnded(
  status: unknown,
  cancelledReason: unknown,
  phase: string,
): { readonly status: SessionEndedStatus; readonly why: string | null } | null {
  if (status === "cancelled") {
    const why = typeof cancelledReason === "string" ? cancelledReason.trim() : "";
    return { status: "cancelled", why: why === "" ? null : why };
  }
  if (status === "complete" && phase !== "close" && phase !== "log" && phase !== "complete") {
    return { status: "closed", why: null };
  }
  if (status === "not-started") return { status: "rolled-back", why: null };
  return null;
}

class Awaiting extends Error {
  readonly instruction: DriverInstruction;

  constructor(instruction: DriverInstruction) {
    super(`awaiting the answer to instruction ${instruction.seq}`);
    this.instruction = instruction;
    this.name = "Awaiting";
  }
}

/**
 * The phase was sent back, and whatever was being done in it is abandoned.
 *
 * Thrown where a cure is found deep inside a phase -- a work plan missing
 * from the ledger, met by three different call sites -- and caught by the
 * loop, which simply goes round again into the phase the rewind set. It
 * carries no reason because it is not a failure: the rewind is on the
 * record, and the loop's next move is the cure.
 */
class Rewound extends Error {
  constructor(to: string) {
    super(`the run was sent back to '${to}'`);
    this.name = "Rewound";
  }
}

/**
 * The root build files and ignore rules the framework writes before a step's
 * checks, by posture. Under `maintenance` none: a solution file beside the
 * one a repository already has, or a `Directory.Build.props` that MSBuild
 * imports into its non-SDK projects too, breaks a build the person never
 * asked to change, and the repository's `.gitignore` and index are its own --
 * it ignores its build output in its own words (`[Bb]in/`, a bare `target`),
 * and untracking a committed `bin\` reference is a change nobody asked for.
 */
export function rootFilesFor(repoRoot: string, graph: ProjectGraph, posture: Posture): ScaffoldResult | null {
  if (posture === "maintenance") return null;
  const root = ensureRootFiles(repoRoot, graph);
  const ignored = ignoreBuildOutput(repoRoot, graph);
  return {
    written: root?.written ?? [],
    skipped: root?.skipped ?? [],
    changed: [...(root?.changed ?? []), ...ignored.changed],
    untracked: [...(root?.untracked ?? []), ...ignored.untracked],
    notes: root?.notes ?? [],
  };
}

/**
 * One sentence, only where the repository builds code and declares no suite:
 * the freshness gate refuses such a close, and the plan is where the engine
 * can still do something about it.
 */
function suiteGap(repoRoot: string, config: unknown): string {
  const loaded = loadSuitesChecked(config);
  if (!loaded.ok || loaded.suites.some((suite) => suite.expensive)) return "";
  let code: string[] = [];
  try {
    code = detectEcosystems(repoRoot).map((eco) => eco.key);
  } catch {
    return "";
  }
  if (code.length === 0) return "";
  return (
    `This repository builds ${code.join(", ")} code and ${PROJECT_CONFIG_FILENAME} declares no test ` +
    "suite: one of this plan's steps declares one under testing.suites, or the close refuses. A suite " +
    'that covers the whole repository (covers: ["."]) is `expensive: true`.\n'
  );
}

/**
 * One sentence, only where the repository's root already holds a solution or
 * build: the plan is fitted to the projects there, never written over them.
 */
export function existingStructureLine(repoRoot: string): string {
  const files = existingBuildFiles(repoRoot);
  if (files.length === 0) return "";
  return (
    `This repository already holds a solution or build at its root: ${files.join(", ")}. Read ` +
    "that structure and plan against the projects that exist: adopt them and add only what " +
    "this session names that is missing, never re-creating one.\n"
  );
}

/** One step as the loop measures it: a plan step, or a fix round's own. */
/**
 * The step's declared files under its ask, each read from the tree as the
 * instruction is issued. An author that derives a path from prose and does
 * not know the file is there writes over it, and the step's checks still
 * pass on what it wrote; the mark is the fact it was missing.
 */
export function stepFilesLine(repoRoot: string, files: readonly string[]): string {
  if (files.length === 0) return "\n\nThis step declared no files.";
  const marked = files.map((f) => `${f} (${existsSync(join(repoRoot, f)) ? "exists" : "new"})`);
  return (
    `\n\nThis step's declared files: ${marked.join("; ")}. ` +
    "A file marked exists is already in the tree: read it before you write it, and change it rather than replace it."
  );
}

export interface StepSpec {
  readonly id: string;
  readonly ask: string;
  readonly files: readonly string[];
  /**
   * `owner` is the plan step that declared the check, carried where a step
   * runs checks that are not its own -- the fix round and the synthesised
   * steps run every plan step's -- so a refusal can say whose check it was.
   */
  readonly checks: ReadonlyArray<{ readonly argv: readonly string[]; readonly owner?: string }>;
  /** A work-plan step is remembered as accepted; a fix step is not a plan step. */
  readonly fromPlan: boolean;
}

/**
 * The sentence a failed check of the step in hand ends with: the way past a
 * check that is wrong, and the way out of a step that cannot be done. An
 * engine that diagnosed its own stale check and had no verb in hand
 * cancelled the session instead (2026-10-02); the verb is named where the
 * diagnosis is made. A check an earlier, accepted step declared ends with
 * `ACCEPTED_CHECK_WAYS` instead, because that verb refuses the engine.
 */
export const CHECK_FAILED_WAYS =
  "A check that no longer describes its step is amended, not fought: " +
  `${AMEND_CHECKS_COMMAND}. A step that cannot be done is reported --status blocked, ` +
  "with the reason in --notes.";

/**
 * Where the tree stood when the plan was accepted, read after the
 * declaration, the last thing acceptance writes. A HEAD still at `plan_head`
 * when the steps are done means none of them committed anything, and
 * `baseline_tree` is what step 1 is measured against: taken here, where the
 * tree is known clean, a file the author writes before step 1 is step 1's.
 */
export function acceptanceMarks(repoRoot: string): { plan_head: string | null; baseline_tree: string | null } {
  const head = runGit(repoRoot, ["rev-parse", "HEAD"]);
  return {
    plan_head: head.code === 0 ? head.stdout.trim() : null,
    baseline_tree: snapshotWorktreeTree(repoRoot),
  };
}

/**
 * The refusal one failed check makes, naming the step that declared it
 * where that is not the step being answered, and the paths it moved where it
 * moved the tree: without them the author cannot tell what to stop writing.
 * Pure: the facts of the run in, the words out.
 */
export function checkFailedRefusal(
  stepId: string,
  check: { readonly argv: readonly string[]; readonly owner?: string },
  run: { readonly exitCode: number | null; readonly timedOut: boolean; readonly treeMutated: boolean; readonly output: string },
  moved: readonly string[] = [],
  kept: string | null = null,
): string {
  const earlier = check.owner !== undefined && check.owner !== stepId;
  const owner = earlier ? ` (declared by step '${check.owner}')` : "";
  const shown = moved.slice(0, 5).join(", ");
  const more = moved.length > 5 ? ` and ${moved.length - 5} more` : "";
  return refusal(
    RULE.checkFailed,
    `check failed: ${check.argv.join(" ")} -> ${exitWords(run)}` +
      owner +
      (run.treeMutated ? ` (the check changed the tree${shown ? `: ${shown}${more}` : ""})` : "") +
      outputWords(run.output, kept) +
      `\n${earlier ? ACCEPTED_CHECK_WAYS : CHECK_FAILED_WAYS}`,
  );
}

/** The argv of every check the plan's step `id` declares, or none where it declares no such step. */
function stepCheckArgvs(plan: DriverWorkPlan, id: string): string[][] {
  return (plan.steps.find((step) => step.id === id)?.checks ?? []).map((check) => [...check.argv]);
}

/**
 * The whole output of a failed check, kept under the session's driver
 * folder. A refusal carries only the end of it, and for a build tool the end
 * is often fixed help text with no failing test in it. Answers the
 * repository-relative path, or null where there was nothing to keep or the
 * write failed -- a refusal is still made without it.
 */
export function keepCheckOutput(repoRoot: string, sessionNumber: number, name: string, output: string): string | null {
  if (output.trim() === "") return null;
  const file = join(driverDir(repoRoot, sessionNumber), `${name.replace(/[^A-Za-z0-9._-]+/g, "-")}.log`);
  try {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, output);
  } catch {
    return null;
  }
  return relative(repoRoot, file).split("\\").join("/");
}

/** The end of a failed run's output, and the file holding all of it. */
function outputWords(output: string, kept: string | null): string {
  if (output.trim() === "") return "";
  return `\n${tail(output)}` + (kept === null ? "" : `\n(the whole output is in ${kept})`);
}

/**
 * Told as each check starts and as it ends, so a step whose checks take
 * twenty minutes says so as they run rather than all at once after them.
 */
export interface CheckObserver {
  started(check: StepSpec["checks"][number], index: number, timeoutSeconds: number): void;
  ended(check: StepSpec["checks"][number], run: CheckRun, seconds: number): void;
}

/**
 * A step's checks in order, each against the tree the one before it ended
 * on: a check is judged on what IT changed, so a read-only check after one
 * that wrote a file passes, and `moved` names what the writer wrote.
 */
export async function runStepChecks(
  repoRoot: string,
  stepId: string,
  checks: StepSpec["checks"],
  reference: string,
  config: RouterConfig,
  observer?: CheckObserver,
): Promise<{ check: StepSpec["checks"][number]; run: CheckRun; moved: string[] }[]> {
  const results: { check: StepSpec["checks"][number]; run: CheckRun; moved: string[] }[] = [];
  let tree = reference;
  for (const [index, check] of checks.entries()) {
    const argv = [...check.argv];
    const declared = makeCheck({ name: `${stepId} check ${index + 1}`, argv, kind: "control" });
    const timeoutSeconds = timeoutFor(declared, config);
    observer?.started(check, index, timeoutSeconds);
    const began = Date.now();
    const run = await executeCheck(repoRoot, declared, argv.join(" "), {
      stage: "driver",
      treeDigest: tree,
      timeoutSeconds,
    });
    observer?.ended(check, run, Math.round((Date.now() - began) / 1000));
    const after = run.postTreeDigest ?? tree;
    const moved = run.treeMutated ? (changedPathsBetween(repoRoot, tree, after) ?? []) : [];
    results.push({ check, run, moved });
    tree = after;
  }
  return results;
}

/**
 * The build contract, held at the step under `maintenance`: the refusal of
 * a tree whose build files moved against the commit the session started on,
 * naming each file and element,
 * or null where the contract holds or the posture holds none. Run with a
 * step's own checks, so the step that moved a target is the step asked to
 * put it back, rather than the round that finds it.
 */
export function contractRefusal(
  repoRoot: string,
  sessionsDir: string,
  sessionNumber: number,
  posture: Posture,
): string | null {
  if (posture !== "maintenance") return null;
  const fact = contractFact(
    repoRoot,
    posture,
    approvedContractChange(repoRoot, sessionsDir, sessionNumber),
    sessionStartCommit(sessionsDir, sessionNumber),
  );
  if (fact.status === STATUS_PASS || fact.status === STATUS_NOT_APPLICABLE) return null;
  return refusal(
    RULE.contractMoved,
    `${fact.detail}\nThis repository is maintained as it is (posture: maintenance), and what it ` +
      "builds is the next developer's to open in Visual Studio, IntelliJ or Eclipse. Put each element " +
      "back as it was when the session started. A target change the work needs is the person's to approve: a " +
      "**Contract change.** paragraph in this session's section of the session plan, committed " +
      "before the session starts.",
  );
}

/**
 * How a check run ended. No exit code without a timeout is a program that
 * never started -- a missing binary, a command line past the ceiling -- and
 * calling that a timeout sent authors looking for a slow test.
 */
function exitWords(run: { readonly exitCode: number | null; readonly timedOut: boolean }): string {
  if (run.timedOut) return "exit none (timed out)";
  return run.exitCode === null ? "exit none (failed to start)" : `exit ${run.exitCode}`;
}

function clock(): string {
  return nowIso("seconds").slice(11, 19);
}

function tail(text: string, limit = 600): string {
  const trimmed = text.trim();
  return trimmed.length <= limit ? trimmed : trimmed.slice(-limit);
}

function describeFinding(index: number, finding: Row): string {
  const cited = Array.isArray(finding["evidencePaths"])
    ? (finding["evidencePaths"] as unknown[]).map(String)
    : [];
  return (
    `[${index}] ${String(finding["severity"] ?? "unknown")}` +
    `${finding["blocking"] === true ? ", blocking" : ""}: ` +
    String(finding["description"] ?? "").trim() +
    (cited.length > 0 ? ` -- cited: ${cited.join(", ")}` : "")
  );
}

/**
 * Why a disposition set cannot be recorded, one reason per refused dispute,
 * judged by the rule `recordDispute` applies, so a set this accepts is never
 * refused when its disputes are written. Empty when every dispute can be.
 *
 * A request for judgment is refused on a finding the round does not mark
 * blocking: a minor finding never holds a session back, so there is nothing
 * a judge could release.
 */
export function dispositionRefusals(
  repoRoot: string,
  set: DriverDisposition,
  findings: readonly Row[],
  rounds: readonly Row[] = [],
  judgments: readonly Row[] = [],
): string[] {
  // The mark is the reviewer's label; only the upholding judgment or
  // adjudication of an earlier round that it names makes a finding owed.
  const upheld = upholdingRecords(rounds, judgments).filter((record) => record.round < set.round);
  const owedByRecord = (finding: Row | undefined): boolean => {
    const named = reraisesUpheld(finding ?? {});
    return named !== null && upheld.some((record) => record.round === named.round && record.findingIndex === named.findingIndex);
  };
  const evidence = set.dispositions
    .filter((entry) => entry.action === "reject")
    .map((entry) => [entry.finding_index, judgeDisputeEvidence(repoRoot, entry.evidence_paths ?? []).refusal] as const)
    .filter(([, refusal]) => refusal !== "")
    .map(([index, refusal]) => `finding ${index}: ${refusal}`);
  const minor = set.dispositions
    .filter((entry) => entry.judge === true && findings[entry.finding_index]?.["blocking"] !== true)
    .map(
      (entry) =>
        `finding ${entry.finding_index}: refused -- a judgment is asked only of a blocking finding; ` +
        "a minor finding never holds the session back, so there is nothing to judge. Drop " +
        '"judge" from it.',
    );
  const owed = set.dispositions
    .filter((entry) => entry.action === "reject" && owedByRecord(findings[entry.finding_index]))
    .map(
      (entry) =>
        `finding ${entry.finding_index}: refused -- the reviewer re-raised it as ${UPHELD_MARKER}: a ` +
        "judgment on the record upheld it and the fix did not resolve it, so it is owed as a fix and may not be " +
        'disputed again. Answer it "fix".',
    );
  return [...evidence, ...minor, ...owed];
}

/** The findings of `latest` a judgment upheld: each owed as a fix the author may not dispute again. */
export function upheldByJudgment(latest: Row, judgments: readonly Row[]): number[] {
  return judgments
    .filter((row) => Number(row["round"]) === Number(latest["round"]) && row["outcome"] === "UPHELD")
    .map((row) => Number(row["finding_index"]));
}

/**
 * What a person needs to judge a standing dispute: each contested finding,
 * the grounds the engine filed against it, and what that argument cites.
 *
 * Read from the record, said in the record's own words, and decided by
 * nothing here. An adjudication is the operator's tie-break between a
 * verifier and an engine, and a summary that leaned either way would be the
 * framework voting in a question it raised.
 */
export function disputedFindingsBrief(latest: Row, disputes: readonly Row[]): string {
  const findings = Array.isArray(latest["findings"]) ? (latest["findings"] as Row[]) : [];
  const round = Number(latest["round"]);
  const standing = disputes.filter((row) => Number(row["round"]) === round);
  if (standing.length === 0) return "";
  const blocks = standing.map((dispute) => {
    const index = Number(dispute["finding_index"]);
    const cited = Array.isArray(dispute["evidence_paths"])
      ? (dispute["evidence_paths"] as unknown[]).map(String)
      : [];
    return (
      `${describeFinding(index, findings[index] ?? {})}\n` +
      `  Disputed on: ${String(dispute["grounds"] ?? "").trim()}\n` +
      `  Citing: ${cited.length > 0 ? cited.join(", ") : "(nothing)"}`
    );
  });
  return (
    `The ${standing.length} dispute(s) standing over round ${round}, as the ` +
    `record holds them:\n\n${blocks.join("\n\n")}`
  );
}

/**
 * What a registration call does, decided from the three facts it can read.
 *
 * **`next` advances a session; it does not create one.** The decision used to
 * live tangled with the reading of it, and the tangle is exactly what let an
 * engine start work nobody asked for: the launch prompt hands the engine one
 * command line carrying `--engine`, so an engine that re-runs the line it was
 * given, once, after `done`, arrives here with the flags still on it and
 * nothing in flight -- and `start` was called. The other ending was no better:
 * an engine that correctly dropped the flags got a usage refusal, so both ways
 * out of the documented "call it until it says done" loop were wrong.
 *
 * Precedence is the order below and it matters. A close still being collected
 * outranks everything, because registering underneath one would start the NEXT
 * session while this one's close is in flight -- which is the bug this
 * ordering was already written to prevent, and it is kept whole.
 */
export const REGISTER_COLLECT = "collect";
export const REGISTER_CONTINUE = "continue";
export const REGISTER_START = "start";
export const REGISTER_REFUSE_START = "refuse-start";
export const REGISTER_IDLE = "idle";

export type RegistrationOutcome =
  | typeof REGISTER_COLLECT
  | typeof REGISTER_CONTINUE
  | typeof REGISTER_START
  | typeof REGISTER_REFUSE_START
  | typeof REGISTER_IDLE;

/** The four facts a registration reads, and nothing else. */
export interface RegistrationFacts {
  /** An identity was named on this call: `--engine` (with `--provider`). */
  readonly engineNamed: boolean;
  /** The ledger says a session is in flight. */
  readonly inFlight: boolean;
  /** A close was written and has not been collected yet. */
  readonly closing: boolean;
  /**
   * The call is a pull -- `session next`, the engine asking for its next move.
   *
   * It is the whole difference between the two starts. `session drive` is a
   * launcher: a person typed it to begin work, and registering is its job. An
   * engine calling `next` is mid-conversation, and the flags on its command
   * line are left over from the launch rather than a request for new work.
   */
  readonly pull: boolean;
}

/**
 * Which of the four a registration is.
 *
 * `continue` covers both in-flight cases; whether the identity is re-written
 * follows from `engineNamed`, which the caller already holds. Re-registering
 * the session in flight under the SAME identity is silent and idempotent and
 * is how a pull legitimately continues -- it is not a start, and nothing here
 * may turn it into one.
 */
export function judgeRegistration(facts: RegistrationFacts): RegistrationOutcome {
  if (facts.closing) return REGISTER_COLLECT;
  if (facts.inFlight) return REGISTER_CONTINUE;
  if (facts.engineNamed) {
    return facts.pull ? REGISTER_REFUSE_START : REGISTER_START;
  }
  return REGISTER_IDLE;
}

/**
 * The answer to `next` when nothing is in flight and nothing was asked for.
 *
 * A `done`, and built here rather than issued: `issue` writes into a session's
 * own run directory, and an idle call has no session to write into. Nothing is
 * recorded, which is the point -- asking an empty repository what to do next
 * is not an event in any session's life.
 *
 * `session_number` is 0 because there is no session. Every other kind carries
 * a real one; this is the only instruction that can honestly name none, and a
 * reader that treats 0 as a session will find no record for it.
 */
export function idleInstruction(now: string): DriverInstruction {
  return {
    schema_version: DRIVER_SCHEMA_VERSION,
    seq: 0,
    session_number: 0,
    issued_at: now,
    kind: "done",
    ask:
      "Nothing is in flight, and there is nothing to do. `dabbler session " +
      "start --engine <engine> --provider <provider>` begins the next one.",
  };
}

/**
 * What the `done` a close issues says: the loop ends here.
 *
 * Every other instruction states its own meaning, and this one used to be
 * four fields and nothing else -- no `ask` at all, handed to an AI that had
 * spent the whole session being taught to read `ask`, do it, answer, and
 * wait again. It re-armed the waiter to find out what a bare `done` meant.
 *
 * It names no command on purpose. A session that has closed is owed no
 * answer, and the one command that would follow -- the next `session start`
 * -- is the operator's to type and not a loop's to be handed.
 */
export function closedAsk(sessionNumber: number): string {
  return (
    `Session ${sessionDisplayNumber(sessionNumber)} is closed: the work is ` +
    "landed, verified and recorded. This is the end of the loop -- there is " +
    "nothing to answer and no waiter to start again. Stop, and tell the " +
    "operator the session is done."
  );
}

/**
 * What the `done` says when the session ended underneath the loop. The same
 * instruction as a close's, because it means the same thing to the AI -- the
 * loop is over, stop -- and different words, because the work is NOT landed
 * and an AI told otherwise would tell the operator so.
 */
export function endedAsk(sessionNumber: number, status: SessionEndedStatus, why: string | null): string {
  return (
    `Session ${sessionDisplayNumber(sessionNumber)} was ${status} by a person` +
    (why ? `, who said: ${why}` : "") +
    ". The loop has ended and nothing more will be asked: change no file, answer " +
    "nothing, start no waiter. What the working tree carries is left exactly as " +
    "it is. Stop, and tell the operator the session was " +
    `${status} and what you had changed.`
  );
}

/** What a refused start says, in the one sentence that names the door in. */
export const REFUSE_START_REASON =
  "dabbler: refused -- `session next` advances a session and does not start " +
  "one. Nothing is in flight; `dabbler session start --engine <engine> " +
  "--provider <provider>` is the door in, and every later call carries no " +
  "identity flags.\n";

class Driver {
  private readonly sessionsDir: string;
  private readonly options: DriverOptions;
  private readonly repoRoot: string;
  private sessionNumber = 0;
  private run!: DriverRun;
  /**
   * Registration found nothing in flight and nothing asked for.
   *
   * There is no run and no session number behind this driver, so nothing may
   * ask it to advance -- the caller answers with `idleInstruction` instead.
   */
  private idle = false;
  private plan: DriverWorkPlan | null = null;
  /** Sends that arrived with no invocation to end; the next instruction carries them. */
  private deferred: string[] = [];
  /**
   * The step the loop is on, or null between steps.
   *
   * Tracked here rather than passed to `Stop`, because a stop raised inside
   * a step is not always raised by the step's own code: a tree that cannot
   * be snapshotted, an engine that will not run and an interrupt all unwind
   * from underneath it, and each of them is still "the loop was on this
   * step" to whoever reads the record.
   */
  private currentStep: string | null = null;
  /**
   * The work-plan step a person waived three refusals of, while this call
   * has yet to reach it: it is accepted where it stands rather than asked.
   */
  private waivedStep: string | null = null;
  /**
   * Pull mode only: whether the outstanding answer has been judged in this
   * call. One call judges one answer; every later call site in the same
   * call issues rather than reading the same answer twice.
   */
  private answered = false;
  /**
   * When a persisted milestone last changed in THIS process, or null where
   * none has. The waiting record's `last_progress` is taken from here, and
   * from the record already on disk where this process has moved nothing --
   * a pull call is a fresh process, and starting the clock at its own start
   * would make every call read as progress.
   */
  private progressAt: string | null = null;

  constructor(sessionsDir: string, options: DriverOptions, repoRoot: string) {
    this.sessionsDir = sessionsDir;
    this.options = options;
    this.repoRoot = repoRoot;
  }

  /**
   * The repository's configuration, read when it is acted on.
   *
   * One driver lives for a whole session under `session run --mailbox`, and
   * a step may declare a suite in `dabbler.yaml` while it runs. An answer
   * kept from the process's start is the answer before that step, and the
   * run of record would ask for the suite the file already declares.
   */
  private config(): RouterConfig {
    return loadConfig(undefined, this.repoRoot);
  }

  private get pull(): boolean {
    return this.options.mode === "pull";
  }

  // --- output and state ------------------------------------------------------

  /**
   * One line the framework said -- printed, and written down.
   *
   * Printing alone made every framework line as durable as the terminal it
   * appeared in, which is to say not at all: the scrollback is capped, held
   * in memory, and gone with the window. The same line goes to
   * `events.jsonl` under the run's driver directory, so that a transcript
   * can quote what was said rather than infer it. The two are ONE call for
   * the same reason there is one `log`: a line printed and not recorded,
   * or recorded and not printed, is a divergence nobody would see until
   * they went looking for a line that was never in either place.
   *
   * The record takes `fields` as the caller passed them, not the flattened
   * string: a renderer can always make `key=value` from the pairs, and
   * never the pairs back out of the string.
   */
  /**
   * The model, the effort and the context size this session's author was
   * started with, for the line a session opens on -- and what was asked for
   * and left out. Nothing for a session whose start recorded neither.
   */
  private authoredWith(): Record<string, unknown> {
    const author = authorInFlight(this.sessionsDir);
    if (author === null || typeof author["effortUsed"] !== "string") return {};
    const leftOut = [
      ["effort", author["effort"], author["effortUsed"]],
      ["context size", author["contextSize"], author["contextSizeUsed"]],
    ]
      .filter(([, asked, used]) => asked !== undefined && asked !== used)
      .map(([what, asked]) => `${String(what)} '${String(asked)}'`);
    return {
      model: author["model"] ?? ENGINE_DEFAULT,
      effort: author["effortUsed"],
      context_size: author["contextSizeUsed"],
      ...(leftOut.length === 0 ? {} : { left_out: leftOut.join(" and ") }),
    };
  }

  private log(event: string, fields: Record<string, unknown> = {}): void {
    const said = Object.entries(fields).filter(([, value]) => value !== undefined);
    const extra = said
      .map(([key, value]) => `${key}=${typeof value === "string" ? value : JSON.stringify(value)}`)
      .join(" ");
    writeOut(`dabbler [${clock()}] ${event}${extra ? ` ${extra}` : ""}\n`);
    appendDriverEvent(
      this.repoRoot,
      this.sessionNumber,
      event,
      Object.fromEntries(said),
      this.phaseNow,
    );
  }

  /**
   * The phase this driver stands in, or null before it has a run.
   *
   * `run!` is a promise to the type system, and the first lines a process
   * says are exactly the ones made before it is kept. Reading it through
   * here says so once instead of at every caller.
   */
  private get phaseNow(): string | null {
    const run = this.run as DriverRun | undefined;
    return run?.phase ?? null;
  }

  private save(): void {
    // Atomic under the lifecycle lock: the fence below is check-then-write,
    // and two drivers hitting the window between them was the whole
    // incident. The lock makes the pair one act.
    let lock: string | null = null;
    try {
      lock = acquireLockWithTimeout(this.sessionsDir, `driver-save/${process.pid}`);
    } catch {
      // Fail CLOSED: a save that cannot take the lock while another writer
      // holds it is exactly the stale attempt the fence exists for. Stopping
      // loses nothing -- the winner drives on.
      appendSupervision(this.repoRoot, this.sessionNumber, {
        event: "stale-save-refused",
        cause: "lifecycle lock contended",
        phase: this.run.phase,
      });
      throw new Stop(
        "interrupted",
        "the lifecycle lock is contended: another driver is writing this run, and a stale attempt does not advance it.",
      );
    }
    try {
    const mine = this.run.lease_epoch ?? 1;
    let disk: number;
    try {
      disk = readRun(this.repoRoot, this.sessionNumber)?.lease_epoch ?? 1;
    } catch {
      disk = mine;
    }
    const lease = judgeLease(mine, disk);
    if (lease.refusal !== null) {
      // The refusal is a supervision event before it is a stop, so the
      // record says which epoch lost.
      appendSupervision(this.repoRoot, this.sessionNumber, {
        event: "stale-save-refused",
        my_epoch: mine,
        disk_epoch: disk,
        phase: this.run.phase,
      });
      throw new Stop("interrupted", lease.refusal);
    }
    this.run = writeRun(this.repoRoot, this.sessionNumber, {
      ...this.run,
      updated_at: nowIso(),
    });
    } finally {
      if (lock !== null) releaseLock(lock);
    }
  }

  /**
   * A persisted milestone changed: a phase, an accepted step, a recorded
   * round, a job started or collected. It is the only thing the waiting
   * record calls progress, because a heartbeat is not one -- a beat says a
   * process is alive, which is exactly what a session waiting six hours on
   * nobody also says.
   *
   * It moves the record in memory and leaves the writing to the save the
   * caller was already making: a milestone is always something else being
   * written down.
   */
  private markProgress(): void {
    this.progressAt = nowIso();
    const waiting = this.run.waiting ?? null;
    if (waiting !== null) {
      this.run = { ...this.run, waiting: { ...waiting, last_progress: this.progressAt } };
    }
  }

  /** This session's waiting record as it stands now, built by the one rule. */
  private waiting(owner: Waiting["owner"], forWhat: string, by: string | null): Waiting {
    return waitingRecord(
      this.run.waiting ?? null,
      {
        owner,
        for: forWhat,
        by,
      },
      this.progressAt,
      nowIso(),
    );
  }

  /**
   * Who the session is waiting on, written where the loop begins to wait.
   *
   * One member, replaced whole at every transition, so no reader can find
   * two waits standing at once or none standing while the loop sits. It is
   * the answer the second beta test could not give: six hours of overdue
   * events said an instruction was unanswered and could not say whether
   * anybody was reading it.
   */
  private setWaiting(owner: Waiting["owner"], forWhat: string, by: string | null = null): void {
    this.run = { ...this.run, waiting: this.waiting(owner, forWhat, by) };
    this.save();
  }

  /**
   * An author's answer, taken up: said before it is judged, and the wait
   * moved off the author at the same moment. Judging can take as long as
   * the step's checks do, and a record still naming the author said for all
   * of it that an answer already given was owed.
   */
  private answerTaken(fields: Record<string, unknown>, work: string): void {
    this.log("answer-taken", fields);
    this.setWaiting("job", work);
  }

  /**
   * A run the framework makes to judge a step -- a check, a suite's named
   * tests -- said as it starts and as it ends, and waited on as a job is:
   * the wait names it with its time limit, so `waiting-on` reads how long
   * it has run against how long it may.
   */
  private checkStarted(fields: Record<string, unknown>, work: string, timeoutSeconds: number): void {
    this.log("check-started", fields);
    this.setWaiting("job", work, new Date(Date.now() + timeoutSeconds * 1000).toISOString());
  }

  /** The end of one, and the wait back on the judging it was part of: a finished check is not what is running. */
  private checkEnded(fields: { readonly step: string } & Record<string, unknown>, run: CheckRun, seconds: number): void {
    this.log("check-ended", { ...fields, outcome: checkRunGreen(run) ? "passed" : "failed", seconds });
    this.setWaiting("job", `judging the report of step ${fields.step}`);
  }

  /** The observer a step's own checks are run under. */
  private checkObserver(stepId: string): CheckObserver {
    const fields = (check: StepSpec["checks"][number]) => ({
      step: stepId,
      argv: [...check.argv],
      ...(check.owner ? { owner: check.owner } : {}),
    });
    return {
      started: (check, _index, timeoutSeconds) =>
        this.checkStarted(fields(check), `check ${check.argv.join(" ")} of step ${stepId}`, timeoutSeconds),
      ended: (check, run, seconds) => this.checkEnded(fields(check), run, seconds),
    };
  }

  /**
   * Go back to the phase that remakes this evidence -- or stop, where going
   * back has already been tried for the same thing and did not clear it.
   *
   * The one rewind, shared by every phase that meets an earlier phase's
   * evidence: the publish, the close and the land. A stop the framework can
   * cure is not a stop, and the cure is always the same shape -- the gates
   * say which phase makes what failed, and the run remembers what it has
   * already gone back for so that a rewind which fixes nothing is met once.
   */
  private rewindOrStop(
    to: EvidencePhase,
    bound: string,
    stopKind: StopKind,
    refusal: string,
  ): void {
    const rewound = this.run.rewinds ?? [];
    if (alreadyRewoundFor(rewound, bound)) {
      throw new Stop(
        stopKind,
        `the run has already been sent back to '${to}' once for this without clearing it ` +
          `(${bound}): ${refusal}`,
      );
    }
    this.log("rewound", { to, why: bound });
    this.run = {
      ...this.run,
      rewinds: [...rewound, { to, reason: bound, at: nowIso() }].slice(-REWIND_HISTORY_CAP),
    };
    this.setPhase(to);
  }

  /**
   * A tree that moved after the land is a Mechanic's fix: recorded as an
   * intervention and sent back to verify, so it is reviewed and landed like
   * any change. Nothing is asked while a job of this phase is still running.
   */
  private takeIntervention(): void {
    if (!AFTER_THE_LAND.has(this.run.phase) || (this.run.job ?? null) !== null) return;
    const { paths, error } = materialWorktreeChanges(this.sessionsDir);
    if (error !== "" || paths.length === 0) return;
    let logText: string | null = null;
    try {
      logText = readFileSync(join(this.sessionsDir, MECHANIC_LOG_FILENAME), "utf8");
    } catch {
      // No log is no entry, which the judgment refuses by name.
    }
    const sessionsRel = repoRelativePath(this.repoRoot, this.sessionsDir);
    // The log as the land committed it: what is not in it is the new entry.
    const landed = runGit(this.repoRoot, ["show", `HEAD:${sessionsRel}/${MECHANIC_LOG_FILENAME}`]);
    const judged = judgeIntervention(paths, sessionsRel, logText, landed.code === 0 ? landed.stdout : null);
    if ("refusal" in judged) throw new Stop("tree", judged.refusal);
    const phase = this.run.phase;
    this.run = {
      ...this.run,
      interventions: [...(this.run.interventions ?? []), { at: nowIso(), phase, reason: judged.reason, files: [...paths] }],
    };
    this.log("intervention", { phase, reason: judged.reason, files: paths });
    this.rewindOrStop(
      "verify",
      `intervention: ${judged.reason}`,
      "tree",
      `the fix "${judged.reason}" was sent back to verify and the tree moved again under the same entry; ` +
        "a further fix records an entry of its own",
    );
  }

  /**
   * Call the Mechanic in on a stop, before it becomes the person's: a fresh
   * conversation of the authoring engine on the Mechanic Model, briefed with
   * the unattended mandate. `resumed` is a stop lifted for the loop to go on;
   * otherwise the stop is the person's, with the Mechanic's memo where one
   * was written. An attempt still open when a stop arrives did not clear it,
   * and is undone first.
   */
  private async callInTheMechanic(stop: Stop): Promise<{ readonly resumed: true } | { readonly memo: string | null }> {
    const attempts = this.run.mechanic_attempts ?? [];
    if (attempts.at(-1)?.outcome === "open") {
      return { memo: this.undoMechanic(`the stop came back: ${firstSentence(stop.message)}`) };
    }
    let mode: string;
    let model: string | null;
    let decidedBy: string | null;
    let configured: string | null;
    const author = orchestratorOf(this.repoRoot);
    const release = releaseSessionVersion(this.sessionsDir, this.sessionNumber) !== null;
    try {
      mode = explainMechanic(this.repoRoot).transport;
      // The last entry of the history is this stop; the one before it is what it follows.
      const previous = (this.run.stop_history ?? []).at(-2) ?? null;
      const why = mechanicHandsBack(
        { kind: stop.kind, code: stop.code, reason: stop.message, step_id: this.currentStep },
        mode,
        release,
        attempts,
        previous,
      );
      if (why !== null) {
        if (mode === "unattended") this.log("mechanic-not-called", { why });
        return { memo: null };
      }
      // Unset, the model the session was started on, which its engine has
      // already accepted; where there is none, the Authoring Model.
      const reading = explainMechanicModel(this.repoRoot, this.primaryModel(), author.model);
      model = reading.transport || null;
      decidedBy = reading.decidedBy;
      configured = explainEngine(null, this.repoRoot).transport || null;
    } catch (error) {
      if (!(error instanceof ConfigError)) throw error;
      this.log("mechanic-not-called", { why: error.message });
      return { memo: error.message };
    }
    // The engine this session declared at its start, unless it is a release,
    // which no AI runs; then the configured engine; then the newest author's.
    // The run's own engine is last: under the pull loop it is the literal
    // `cli`, which no built-in command runs.
    let declared: string | null = null;
    try {
      declared = resolveSessionOrchestratorIdentity(this.sessionsDir, this.sessionNumber).engine;
    } catch {
      // An identity that cannot be read leaves the configuration to name it.
    }
    const named = (declared === RELEASE_ENGINE ? null : declared) ?? configured ?? author.engine ?? this.run.engine;
    if (!(BUILT_IN_ENGINES as readonly string[]).includes(named)) {
      this.log("mechanic-not-called", { why: "no authoring engine resolves: dabbler configure --engine <engine>" });
      return { memo: null };
    }
    const engine = launchMechanic(named, model);
    const before = snapshotWorktreeTree(this.repoRoot);
    if (typeof engine === "string" || before === null) {
      this.log("mechanic-not-called", { why: typeof engine === "string" ? engine : "could not snapshot the working tree" });
      return { memo: null };
    }
    const memoRel = mechanicMemoPath(this.sessionNumber);
    rmSync(join(this.repoRoot, memoRel), { force: true });
    mkdirSync(dirname(join(this.repoRoot, memoRel)), { recursive: true });
    // The brief is the router's own verb, so the Mechanic reads exactly what
    // a person who opened one would, with the unattended mandate.
    const brief = [...selfArgv(), "consult", "--mechanic", "--memo", memoRel, "--sessions-dir", this.sessionsDir]
      .map((part) => (/\s/.test(part) ? `"${part}"` : part))
      .join(" ");
    const attempt: MechanicAttempt = {
      at: nowIso(),
      kind: stop.kind,
      code: stop.code,
      reason: stop.message,
      phase: this.run.phase,
      model,
      before_tree: before,
      // What a failed attempt puts the step baseline back to.
      baseline_before: this.run.baseline_tree === null ? null : String(this.run.baseline_tree),
      outcome: "open",
    };
    this.run = {
      ...this.run,
      mechanic_attempts: [...attempts, attempt],
      waiting: this.waiting("job", "the Mechanic", new Date(Date.now() + MECHANIC_DEADLINE_MS).toISOString()),
    };
    this.save();
    const transcript = join(driverDir(this.repoRoot, this.sessionNumber), `mechanic-${attempts.length + 1}.log`);
    // The adapter's readable form of each line, for a person watching. An
    // attempt that ended at once leaves its number free, so the next one
    // appends to the same files: the event names the file, and a reader
    // follows the event rather than the number.
    const readable = transcript.replace(/\.log$/, ".txt");
    this.log("mechanic-called", {
      stop: stop.kind,
      model: model ?? "the engine's default",
      lines: repoRelativePath(this.repoRoot, readable),
    });
    const controller = new AbortController();
    const deadline = setTimeout(() => controller.abort("the Mechanic's twenty minutes ran out"), MECHANIC_DEADLINE_MS);
    let outcome: EngineOutcome;
    const startedMs = Date.now();
    try {
      outcome = await engine.invoke({
        instruction: readInstruction(this.repoRoot, this.sessionNumber) ?? ({} as DriverInstruction),
        instructionPath: instructionPath(this.repoRoot, this.sessionNumber),
        repoRoot: this.repoRoot,
        sessionsDir: this.sessionsDir,
        sessionNumber: this.sessionNumber,
        invocation: attempts.length + 1,
        first: true,
        // Never the author's live conversation: a fresh context is the point.
        resumeId: null,
        prompt:
          `You are the Mechanic, called in by the framework on a stopped session. Run ${brief} ` +
          "and do what the brief it prints says; when the memo it asks for is written, exit.",
        signal: controller.signal,
        emit: (line: string, display?: string | null) => {
          appendFileSync(transcript, `${line}\n`, "utf8");
          const shown = display === undefined ? line : display;
          if (shown !== null) appendFileSync(readable, `${shown}\n`, "utf8");
        },
      });
    } finally {
      clearTimeout(deadline);
    }
    const after = snapshotWorktreeTree(this.repoRoot);
    const files = after === null ? [] : (changedPathsBetween(this.repoRoot, before, after) ?? []);
    this.run = {
      ...this.run,
      mechanic_attempts: (this.run.mechanic_attempts ?? []).map((row, index, all) =>
        index === all.length - 1 ? { ...row, files } : row,
      ),
    };
    // A model the engine's CLI refused is a choice a person made, said as the
    // setting that made it, as an Authoring Model's refusal is.
    const refusal = outcome.refusedModel
      ? `The engine refused the Mechanic Model '${outcome.refusedModel}', decided by ` +
        `${decidedBy ?? `${SETTING_AUTHORING_MODEL}, which ${SETTING_MECHANIC_MODEL} falls back to`}. ` +
        `Name one this engine accepts with \`dabbler configure --mechanic-model <model>\` (${SETTING_MECHANIC_MODEL}).`
      : null;
    // An engine that ended at once, changing nothing and writing nothing,
    // never worked the stop -- it refused its model, marked or not. It spends
    // no attempt.
    if (Date.now() - startedMs < MECHANIC_AT_ONCE_MS && files.length === 0 && this.mechanicMemo() === null) {
      this.run = {
        ...this.run,
        mechanic_attempts: (this.run.mechanic_attempts ?? []).filter((row) => row.outcome !== "open"),
      };
      this.save();
      this.log("mechanic-not-started", { stop: stop.kind, model: model ?? "the engine's default" });
      const atOnce =
        `The Mechanic's engine ended at once on ${model === null ? "its default model" : `the model '${model}'`}, ` +
        "changing nothing and writing no memo, so it spent no attempt.";
      return {
        memo:
          refusal === null
            ? `${atOnce} If the engine does not accept that model, name one it does with ` +
              `\`dabbler configure --mechanic-model <model>\` (${SETTING_MECHANIC_MODEL}). ` +
              `Its transcript is under .dabbler/runs/s${this.sessionNumber}/driver/.`
            : `${refusal}\n${atOnce}`,
      };
    }
    if (refusal !== null) return { memo: this.undoMechanic("the engine refused its model", refusal) };
    if (outcome.interrupted === true || outcome.error) {
      return { memo: this.undoMechanic(outcome.error ? `it could not be run: ${outcome.error}` : "its twenty minutes ran out") };
    }
    // Its log alone is a diagnosis, not a fix: the entry -- a request for an
    // exception, perhaps -- stays for the person.
    const logOnly =
      files.length === 1 && files[0] === `${repoRelativePath(this.repoRoot, this.sessionsDir)}/${MECHANIC_LOG_FILENAME}`;
    if (files.length === 0 || logOnly) {
      // Diagnosed and handed back without an edit: there is nothing to try.
      this.run = { ...this.run, mechanic_attempts: this.closeMechanic("failed") };
      this.save();
      this.log("mechanic-handed-back", { stop: stop.kind });
      const why = logOnly ? "it wrote its log entry, made no fix and wrote no memo" : "it made no change and wrote no memo";
      return { memo: this.mechanicMemo() ?? this.memoInItsPlace(stop.kind, why, []) };
    }
    // A release session has no review step to take a fix through: on a
    // refused publish the Mechanic diagnoses, and anything it changed is undone.
    if (release) {
      return { memo: this.undoMechanic("a release session takes no edit, the Mechanic's included") };
    }
    // Inside a work phase the step is measured against the baseline, and
    // the Mechanic's fix is not the step's: the baseline moves past it, as
    // it does past the framework's own writes.
    if (this.run.baseline_tree !== null && isWorkPhase(this.run.phase)) {
      const moved = treeWithPaths(this.repoRoot, String(this.run.baseline_tree), files);
      if (moved !== null) this.run = { ...this.run, baseline_tree: moved };
    }
    // The answer the stop was judged on is left behind, as a resume past it
    // by `session next` leaves it: the step is asked afresh.
    const afterRefusals = stop.kind === "rejected-thrice";
    if (afterRefusals || stop.kind === "blocked") this.answered = true;
    this.run = {
      ...this.run,
      ...(afterRefusals ? { rejections: 0 } : {}),
      stop: null,
      resumed_from: { kind: stop.kind, at: attempt.at, step_id: this.currentStep, phase: this.run.phase },
    };
    this.save();
    this.log("mechanic-fixed", { stop: stop.kind, files });
    return { resumed: true };
  }

  /**
   * The session moved past the stop the Mechanic was called in on -- a phase
   * left, or a step accepted -- so its fix cleared it.
   */
  private mechanicCleared(): void {
    if (!(this.run.mechanic_attempts ?? []).some((row) => row.outcome === "open")) return;
    this.run = { ...this.run, mechanic_attempts: this.closeMechanic("cleared") };
    this.log("mechanic-cleared");
  }

  /** The attempts with the open one closed as `outcome`. */
  private closeMechanic(outcome: "cleared" | "failed"): MechanicAttempt[] {
    return (this.run.mechanic_attempts ?? []).map((row) => (row.outcome === "open" ? { ...row, outcome } : row));
  }

  /**
   * Undo the open attempt: its diff kept in the loop log, the paths it moved
   * restored to what they were before it started. Only its own paths, so
   * work the author did since is left as it is. Returns the memo.
   */
  private undoMechanic(why: string, lead: string | null = null): string | null {
    const open = (this.run.mechanic_attempts ?? []).find((row) => row.outcome === "open");
    if (open === undefined) return null;
    const after = snapshotWorktreeTree(this.repoRoot);
    const files = open.files ?? (after === null ? [] : (changedPathsBetween(this.repoRoot, open.before_tree, after) ?? []));
    if (after !== null && files.length > 0) {
      const diff = runGit(this.repoRoot, ["diff", "--no-ext-diff", open.before_tree, after, "--", ...files]);
      this.log("mechanic-diff", { diff: diff.stdout });
    }
    for (const file of files) {
      const held = runGit(this.repoRoot, ["cat-file", "-e", `${open.before_tree}:${file}`]).code === 0;
      if (held) runGit(this.repoRoot, ["restore", `--source=${open.before_tree}`, "--worktree", "--", file]);
      else rmSync(join(this.repoRoot, file), { force: true });
    }
    // The step baseline as it stood before the Mechanic moved it past its fix.
    if (open.baseline_before !== undefined) this.run = { ...this.run, baseline_tree: open.baseline_before };
    this.run = { ...this.run, mechanic_attempts: this.closeMechanic("failed") };
    this.save();
    this.log("mechanic-undone", { why, files });
    const memo = this.mechanicMemo() ?? this.memoInItsPlace(open.kind, why, files);
    return lead === null ? memo : `${lead}\n${memo}`;
  }

  /** What the person is told where the Mechanic wrote no memo: never nothing. */
  private memoInItsPlace(kind: string, why: string, files: readonly string[]): string {
    return (
      `The Mechanic left no memo. Its attempt on this '${kind}' stop failed: ${why}. ` +
      (files.length > 0 ? `What it changed was undone (${files.join(", ")}). ` : "It changed nothing. ") +
      `Its transcript is under .dabbler/runs/s${this.sessionNumber}/driver/. Recommendation: take one of the ` +
      "ways on below; this stop has had its attempt, so the framework will not call the Mechanic in on it again."
    );
  }

  /** The memo the Mechanic left for the person, or null where it wrote none. */
  private mechanicMemo(): string | null {
    try {
      const memo = readFileSync(join(this.repoRoot, mechanicMemoPath(this.sessionNumber)), "utf8").trim();
      return memo === "" ? null : memo;
    } catch {
      return null;
    }
  }

  /** The model this session's Primary Reviewer runs on, which the Mechanic may never be; "" where none resolves. */
  private primaryModel(): string {
    const session = namedReviewers(this.repoRoot, this.sessionNumber)["reviewer"] ?? null;
    return explainRoleModel("reviewer", this.repoRoot, session).transport;
  }

  private setPhase(phase: DriverRun["phase"]): void {
    const open = (this.run.mechanic_attempts ?? []).find((row) => row.outcome === "open");
    if (open !== undefined && open.phase !== phase) this.mechanicCleared();
    this.run = { ...this.run, phase };
    this.markProgress();
    this.save();
    this.log("phase", { phase });
    // The first green event, said once: the loop has moved past the phase
    // it paused in, and nothing stands in the stop's place. The rule is the
    // router's (`progressResumed`), so the terminal reading the record
    // cannot say it differently; the marker is the record's, so the pull's
    // fresh process finds what the resuming one left.
    const past = this.run.resumed_from ?? null;
    if (past !== null && progressResumed({ stop: past, phase: past.phase }, this.run)) {
      this.run = { ...this.run, resumed_from: null };
      this.save();
      this.log("progress-resumed", { past: past.kind, from: past.phase, phase });
      appendSupervision(this.repoRoot, this.sessionNumber, {
        event: "progress-resumed",
        past_stop: past.kind,
        from_phase: past.phase,
        phase,
      });
    }
  }

  // --- register --------------------------------------------------------------

  /** The name `run.json` records the engine under, and resumes are held to. */
  private engineName(): string | null {
    return this.options.adapter?.name ?? this.options.engine ?? null;
  }

  /**
   * The session whose close ran but whose result nobody has collected.
   *
   * Only the close takes a session out of flight, and under the pull it does
   * so from a job the call that started it did not wait for. The call that
   * comes back therefore finds nothing in flight and a run still standing at
   * `close`: that run is this session, and it is owed its `done`.
   */
  private uncollectedClose(): number | null {
    const rows = readSessionState(this.sessionsDir)?.["sessions"];
    if (!Array.isArray(rows)) return null;
    const numbers = rows
      .map((row) => (row as Row)["number"])
      .filter((value): value is number => typeof value === "number")
      .sort((left, right) => right - left);
    for (const number of numbers) {
      try {
        if (readRun(this.repoRoot, number)?.phase === "close") return number;
      } catch (error) {
        // A run this reader refuses is not the one being collected here;
        // the refusal belongs to whoever opens it deliberately.
        if (!(error instanceof LedgerError)) throw error;
      }
    }
    return null;
  }

  /** Whether registration found nothing in flight and nothing asked for. */
  isIdle(): boolean {
    return this.idle;
  }

  /** Register (or re-register) and load or open the run's state. */
  async register(): Promise<number> {
    // A pull call that names no engine is a person continuing a session
    // already in flight: its identity is on the record, and re-registering
    // would only ask them to repeat it.
    const inFlight = readSessionState(this.sessionsDir)?.["currentSession"];
    // A standing close is read in BOTH modes. It used to be pull-only, which
    // made `closing` structurally false for every push call -- so `session
    // drive`, launched at the boundary where a pull loop has closed a session
    // and not yet collected it, classified the repository as startable and
    // opened session N+1 instead of finishing session N. That is this
    // session's own defect surviving on the unattended entrypoint, and it is
    // what round 1 caught.
    const closing = typeof inFlight === "number" ? null : this.uncollectedClose();
    // The facts are read here; which case they are is decided in one pure
    // function above, so the rule can be exercised from literal inputs
    // without a repository on disk.
    const outcome = judgeRegistration({
      engineNamed: this.options.engine !== null,
      inFlight: typeof inFlight === "number",
      closing: closing !== null,
      pull: this.pull,
    });
    if (outcome === REGISTER_REFUSE_START) {
      writeErr(REFUSE_START_REASON);
      return EXIT_USAGE;
    }
    if (outcome === REGISTER_IDLE) {
      // Not a refusal. An engine told to call `next` until it says `done` has
      // to be able to reach `done`; ending its loop on a usage error was the
      // other half of the defect this session fixes.
      this.idle = true;
      return EXIT_OK;
    }
    // Re-registration of the session in flight, and only that: `collect` is a
    // close still being gathered, and registering underneath it would start
    // the NEXT session while this one's close is in flight.
    if (
      (outcome === REGISTER_START || outcome === REGISTER_CONTINUE) &&
      this.options.engine !== null
    ) {
      const code = await start(this.sessionsDir, {
        engine: this.options.engine,
        provider: this.options.provider ?? null,
        model: this.options.model ?? null,
        effort: this.options.effort ?? null,
        contextSize: this.options.contextSize ?? null,
      });
      if (code !== EXIT_OK) return code;
    }
    const state = readSessionState(this.sessionsDir);
    const current = closing ?? (state ? state["currentSession"] : null);
    if (typeof current !== "number") {
      writeErr("dabbler: refused -- no session is in flight after registration.\n");
      return EXIT_BOUNDARY;
    }
    this.sessionNumber = current;
    // Nothing is cleared here, in either mode. What this guard was reaching
    // for is a request written for a run that has already ended, and the
    // right test for that is whether the request has been READ -- which is
    // what `takeInterrupt` answers wherever the driver next looks. Dropping
    // it on the way in made `session interrupt --stop` unusable against a
    // pulled session and, exactly as much, threw away a Send made between
    // two of a push run's own invocations: one bug, in two modes.

    const existing = readRun(this.repoRoot, current);
    const cap = this.options.maxInvocations ?? driverInvocationCap(this.config());
    if (existing === null) {
      const now = nowIso();
      this.run = {
        schema_version: DRIVER_SCHEMA_VERSION,
        session_number: current,
        engine: this.engineName() ?? "cli",
        phase: "plan",
        seq: 0,
        invocations: 0,
        max_invocations: cap,
        accepted_steps: [],
        baseline_tree: null,
        stop: null,
        verification: this.verificationSettings(null),
        started_at: now,
        updated_at: now,
      };
      this.save();
      // Under the pull there is no engine the framework invokes and no
      // invocation bound it holds anyone to, so the line says the mode and
      // nothing that reads as a budget: `engine=cli max_invocations=24` was
      // read by engines as a limit on their own calls.
      this.log("run-started", {
        session: sessionDisplayNumber(current),
        ...(this.options.mode === "pull"
          ? { mode: "pull" }
          : { engine: this.run.engine, max_invocations: cap }),
        ...this.authoredWith(),
      });
      return EXIT_OK;
    }
    const named = this.engineName();
    if (named !== null && existing.engine !== named) {
      writeErr(
        `dabbler: refused -- session ${sessionDisplayNumber(current)} is being driven ` +
          `through '${existing.engine}', and this run names '${named}'. ` +
          "One engine's session store carries a run; finish it with the engine it started with.\n",
      );
      return EXIT_BOUNDARY;
    }
    // Three refusals of one answer stopped the loop, and a person asking
    // again is the intervention the bound existed to force. The failed
    // answer is not judged a fourth time: it is left behind, the count
    // starts over, and the phase issues its instruction afresh. Without
    // this the pull cannot resume a `rejected-thrice` stop at all -- every
    // call would rejudge the same answer and stop again on the spot. A
    // `blocked` report is left behind the same way, once the person has
    // cleared what it was blocked on, but it was never a refusal: the count
    // stands.
    const afterRefusals = existing.stop?.kind === "rejected-thrice";
    // A person who replaced the remaining steps at this stop left behind the
    // answer owed to a step that is no longer the plan's -- even one whose
    // id a new step reuses -- so the first new step is asked afresh.
    const replacedHere =
      !!existing.stop &&
      readAmendments(this.repoRoot, current).some(
        (row) => row["remaining"] === true && row["stop_at"] === existing.stop?.at,
      );
    const askedAfresh = afterRefusals || existing.stop?.kind === "blocked" || replacedHere;
    if (askedAfresh) this.answered = true;
    // A person's waiver of the stop being resumed: the run goes on past it
    // instead of into it, and what the stop judged stays as it was written.
    const waiver = existing.stop ? waiverOf(this.repoRoot, current, existing.stop.at) : null;
    const past = existing.stop ? phasePastWaiver(existing.stop, waiver, existing.phase) : null;
    if (past !== null && existing.stop?.kind === "rejected-thrice") this.waivedStep = existing.stop.step_id ?? null;
    this.run = {
      ...existing,
      ...(past !== null ? { phase: past } : {}),
      ...(past !== null && past !== existing.phase ? { pending_step: null } : {}),
      max_invocations: this.options.maxInvocations ?? existing.max_invocations,
      verification: this.verificationSettings(existing.verification ?? null),
      ...(afterRefusals ? { rejections: 0 } : {}),
      // Taking the lease: this process's first write bumps the epoch, and
      // any driver still holding the old number is refused at its next
      // save. One writer per run, enforced by the record itself.
      lease_epoch: nextLeaseEpoch(existing.lease_epoch),
      stop: null,
      // What was resumed past, kept on the record until the phase moves on:
      // that move is the one honest "progress resumed", and under the pull
      // the process that resumes is never the one that advances. A call
      // that finds no stop carries the marker an earlier one left.
      ...(existing.stop
        ? {
            resumed_from: {
              kind: existing.stop.kind,
              at: existing.stop.at,
              step_id: existing.stop.step_id ?? null,
              phase: existing.phase,
            },
          }
        : {}),
    };
    this.save();
    appendSupervision(this.repoRoot, this.sessionNumber, {
      event: "lease-taken",
      lease_epoch: this.run.lease_epoch,
      phase: this.run.phase,
    });
    this.log("run-resumed", {
      session: sessionDisplayNumber(current),
      phase: this.run.phase,
      ...(this.options.mode === "pull"
        ? { mode: "pull" }
        : { invocations: this.run.invocations, max_invocations: this.run.max_invocations }),
      ...(existing.stop ? { after: existing.stop.kind } : {}),
      ...(afterRefusals && past === null ? { refusals: "reset; the step is asked afresh" } : {}),
      ...(askedAfresh && !afterRefusals ? { step: "asked afresh" } : {}),
    });
    if (past !== null && waiver !== null) {
      this.log("stop-waived", {
        kind: existing.stop?.kind,
        unmet: existing.stop?.reason,
        by: waiver["by"],
        reason: waiver["reason"],
        goes_on_to: past,
      });
    }
    return EXIT_OK;
  }

  /**
   * The round cap and transport this run verifies under.
   *
   * The transport is the run's, not a call's: under the pull the call that
   * reaches verification is whichever `next` happens to get there, following
   * an `answer_command` that names it, so a transport typed once would
   * otherwise be dropped for the round it was typed for.
   *
   * The CAP is not typeable here at all. It came off any `next` call and
   * always won -- so `--max-rounds 1` with four rounds run routed the tree
   * straight to its at-cap branch, a verification-reducing act with no
   * reason anywhere on the record and reachable by anyone who typed a
   * command. It now comes from `verification.settings.max_rounds` and moves
   * only through `dabbler session plan amend --max-rounds`, which states a
   * reason beside who was working. What is carried here is what the run already
   * holds, and nothing else may set it.
   */
  private verificationSettings(existing: DriverRun["verification"]): DriverRun["verification"] {
    const maxRounds = existing?.max_rounds ?? null;
    const transport = this.options.transport ?? existing?.transport ?? null;
    if (maxRounds === null && transport === null) return null;
    return { max_rounds: maxRounds, transport };
  }

  // --- the conversation ------------------------------------------------------

  /**
   * The answer command, rendered for the seq an instruction is issued under.
   *
   * Under the pull it chains: nobody drives between the engine's calls, so
   * the answer is also the request for what follows, and an engine that
   * answers has nothing left to remember. A loop reads the answer itself.
   */
  private answerCommand(kind: "step" | "file", stepId?: string): (seq: number) => string {
    return (seq) => {
      const head = `dabbler session report --sessions-dir ${this.sessionsDir} --seq ${seq}${this.pull ? " --next" : ""}`;
      if (kind === "file") return `${head} --answer-file <path to the JSON you wrote>`;
      return (
        `${head} --step ${stepId} --status done ` +
        "[--files <every file you created, changed or deleted, comma-separated, repository-relative>] " +
        '--notes "<one line>" [--tests "<the test command you ran>"]'
      );
    };
  }

  /** What a `wait` tells the engine to run when the time is up. */
  private nextCommand(): string {
    return `dabbler session next --sessions-dir ${this.sessionsDir}`;
  }

  /**
   * The refusals the outstanding answer has had, out of `MAX_REJECTIONS`.
   *
   * On `run.json` rather than in a phase's local, because a pull call ends
   * between the refusal and the answer to it: a count this process held
   * would start again at zero every time the person's CLI came back, and
   * "refused three times" would never be reached.
   */
  private get rejections(): number {
    return this.run.rejections ?? 0;
  }

  private setRejections(count: number): void {
    this.run = { ...this.run, rejections: count };
    this.save();
  }

  /**
   * What a fresh context needs before its first instruction after a person
   * handed the session over, or null where none is owed: the latest
   * handover is later than every instruction issued since that was not a
   * wait. Read from the record and the event log, so nothing new is kept.
   */
  private handoverBrief(): string | null {
    const sessions = readRawSessionState(this.sessionsDir)?.["sessions"];
    const row = Array.isArray(sessions)
      ? (sessions as Array<Record<string, unknown>>).find((entry) => entry?.["number"] === this.sessionNumber)
      : undefined;
    const handovers = Array.isArray(row?.["handovers"]) ? (row["handovers"] as Array<Record<string, unknown>>) : [];
    const latest = handovers.at(-1);
    if (row === undefined || latest === undefined) return null;
    const at = Date.parse(String(latest["at"]));
    const issuedSince = readDriverEvents(this.repoRoot, this.sessionNumber).some(
      (event) =>
        event.event === "instruction-issued" &&
        event.fields?.["kind"] !== "wait" &&
        Date.parse(event.at) > at,
    );
    if (issuedSince) return null;
    const who = (block: unknown): string => {
      const fields = (block ?? {}) as Record<string, unknown>;
      return `${String(fields["engine"])} (${[fields["provider"], fields["model"]].filter(Boolean).join(", ")})`;
    };
    const before = handovers.length > 1 ? handovers.at(-2) : row["orchestrator"];
    const plan = this.plan ?? readWorkPlan(this.repoRoot, this.sessionNumber);
    const steps =
      plan === null
        ? ["(no work plan is accepted yet: the first instruction asks for one)"]
        : [
            `Task: ${plan.task}`,
            ...plan.steps.map(
              (step) =>
                `- ${step.id} -- ${this.run.accepted_steps.includes(step.id) ? "accepted" : "owed"}: ${step.ask}\n` +
                `  files: ${step.files.length === 0 ? "(none)" : step.files.join(", ")}\n` +
                `  checks: ${step.checks.map((check) => check.argv.join(" ")).join("; ")}`,
            ),
          ];
    return (
      `A person handed this session over from ${who(before)} to you, ${who(latest)}, from step ` +
      `'${String(latest["fromStep"])}', because: ${String(latest["reason"])}\n` +
      "You carry it on in a fresh context. The record keeps who did what; a step already accepted is " +
      "not asked for again.\n\n" +
      "--- session plan ---\n" +
      (this.planExcerpt().trim() || "(the plan has no section for this session)") +
      "\n--- end ---\n\n" +
      "The accepted work plan:\n" +
      steps.join("\n") +
      "\n\n--- the instruction ---\n\n"
    );
  }

  private issue(fields: Record<string, unknown>): DriverInstruction {
    const kind = fields["kind"];
    if (kind !== "wait" && kind !== "done" && typeof fields["ask"] === "string") {
      const brief = this.handoverBrief();
      if (brief !== null) fields = { ...fields, ask: `${brief}${fields["ask"]}` };
    }
    const seq = this.run.seq + 1;
    const command = fields["answer_command"];
    const instruction = writeInstruction(this.repoRoot, this.sessionNumber, {
      schema_version: DRIVER_SCHEMA_VERSION,
      seq,
      session_number: this.sessionNumber,
      issued_at: nowIso(),
      ...fields,
      ...(typeof command === "function" ? { answer_command: command(seq) } : {}),
    });
    // Issuing an instruction is the loop beginning to wait, and the record
    // says on whom. A `wait` instruction is the echo of a job's own wait,
    // which is already written; a `done` is the end of waiting altogether.
    const waiting =
      instruction.kind === "done"
        ? null
        : instruction.kind === "wait"
          ? (this.run.waiting ?? null)
          : this.waiting("author", waitingForInstruction(instruction), null);
    this.run = { ...this.run, seq, waiting };
    this.save();
    this.log("instruction-issued", {
      seq,
      kind: instruction.kind,
      step: instruction.step_id,
      ...(instruction.reasons ? { reasons: instruction.reasons.length } : {}),
    });
    return instruction;
  }

  /**
   * The instruction that ends the session, in the one place it is built.
   *
   * It carries an `ask` and no `answer_command`: the session is closed, so
   * nothing is owed an answer, and an instruction that said nothing at all
   * left the reader to guess what a bare `done` meant.
   */
  private issueDone(): DriverInstruction {
    return this.issue({ kind: "done", ask: closedAsk(this.sessionNumber) });
  }

  /**
   * The ledger's word on this session, where it is no longer the loop's to
   * drive. A session is cancelled, or closed by force, from another process
   * -- a person's click, a person's terminal -- and until this was read the
   * loop waited on a session that did not exist with a live heartbeat, or
   * went on to commit and push its work. A close while the loop is itself
   * closing is the loop's own, and is collected where it always was.
   */
  /**
   * Whether another driver has taken the lease on this run, judged by the
   * same rule `save()` uses and said in the same words.
   *
   * A record that cannot be read is not a lost lease: an unreadable file is
   * its own problem, and reading it as "somebody else holds this" would end
   * the one loop that is actually driving.
   */
  private leaseLostUnderneath(): LeaseLost | null {
    let disk: number;
    try {
      disk = readRun(this.repoRoot, this.sessionNumber)?.lease_epoch ?? 1;
    } catch {
      return null;
    }
    const lease = judgeLease(this.run.lease_epoch ?? 1, disk);
    return lease.refusal === null ? null : new LeaseLost(lease.refusal);
  }

  private endedUnderneath(): SessionEnded | null {
    const rows = readSessionState(this.sessionsDir)?.["sessions"];
    const row = (Array.isArray(rows) ? rows : []).find(
      (entry): entry is Record<string, unknown> =>
        typeof entry === "object" && entry !== null && (entry as Record<string, unknown>)["number"] === this.sessionNumber,
    );
    const ended = judgeSessionEnded(row?.["status"], row?.["cancelledReason"], this.run.phase);
    return ended === null ? null : new SessionEnded(ended.status, ended.why);
  }

  /**
   * End the loop because its session ended. No stop is recorded -- a stop is
   * something to come back from, and this is not -- so nothing offers a way
   * on and no waiter revives a loop over it: the ledger has no session in
   * flight for one to find. A job still running is ended with it, as a stop
   * ends one. The `done` is what the AI's waiter prints, and the run's phase
   * is left where it stood, which is where a restored session carries on.
   */
  private endWithItsSession(ended: SessionEnded): number {
    const abandoned = this.run.job ?? null;
    if (abandoned !== null) {
      endJob(abandoned);
      this.run = { ...this.run, job: null };
      this.log("job-ended", { name: abandoned.name, pid: abandoned.pid, reason: ended.message });
    }
    this.log("session-ended", { status: ended.status, phase: this.run.phase, ...(ended.why ? { why: ended.why } : {}) });
    this.issue({ kind: "done", ask: endedAsk(this.sessionNumber, ended.status, ended.why) });
    writeOut(
      `dabbler: session ${sessionDisplayNumber(this.sessionNumber)} was ${ended.status} while this loop was ` +
        `driving it${ended.why ? ` (${ended.why})` : ""}. The loop has ended; nothing was committed or pushed for it after that.\n`,
    );
    return EXIT_OK;
  }

  /**
   * End the loop because another one holds the lease.
   *
   * Nothing is written and nothing is ended: the run belongs to the loop
   * that took it, its job is that loop's job, and a stop recorded from here
   * would overwrite the state of the process that is still working. The
   * supervision record says this loop stood down, because that is history
   * rather than state and it is how two loops on one session are read
   * afterwards.
   */
  private endWithoutTheLease(lost: LeaseLost): number {
    this.log("lease-lost", { phase: this.run.phase, seq: this.run.seq, epoch: this.run.lease_epoch ?? 1 });
    appendSupervision(this.repoRoot, this.sessionNumber, {
      event: "loop-stood-down",
      my_epoch: this.run.lease_epoch ?? 1,
      phase: this.run.phase,
      seq: this.run.seq,
    });
    writeErr(
      `dabbler: this loop has stood down: ${lost.message} Nothing was written; the ` +
        "loop that holds the lease is driving the session.\n",
    );
    return EXIT_BOUNDARY;
  }

  /**
   * Read at every point past which the loop would act on the session's behalf.
   *
   * The lease is read with the ledger: two chained answers can be alive at
   * once -- a repeated command beside the one it repeats -- and the one that
   * no longer holds the lease stands down here, before the add, the commit,
   * the push or the close, rather than at its next save after one.
   */
  private refuseIfEnded(): void {
    const ended = this.endedUnderneath();
    if (ended !== null) throw ended;
    const lost = this.leaseLostUnderneath();
    if (lost !== null) throw lost;
  }

  /**
   * One invocation of the engine on `instruction`. Returns null when the
   * engine returned on its own, and the interrupt's reason when the driver
   * ended it -- polled from the ledger while the engine runs, because the
   * request is written by another process (`session interrupt`, or the
   * extension's Stop) and this one holds the child.
   */
  private async invoke(instruction: DriverInstruction): Promise<string | null> {
    // An engine the framework does not pay for (the mailbox: the AI answers
    // from its own CLI) is not held to the budget, as the pull is not.
    const metered = this.options.adapter?.metered !== false;
    if (metered && this.run.invocations >= this.run.max_invocations) {
      throw new Stop(
        "budget",
        `the engine has been invoked ${this.run.invocations} time(s), which is ` +
          `driver.max_invocations (${this.run.max_invocations}); re-run with ` +
          "--max-invocations <larger> to continue, which is a decision to spend more",
      );
    }
    const invocation = this.run.invocations + 1;
    const first = this.run.invocations === 0;
    // An unmetered engine spends nothing of the framework's, so nothing is counted.
    if (metered) {
      this.run = { ...this.run, invocations: invocation };
      this.save();
    }

    const transcript = transcriptPath(this.repoRoot, this.sessionNumber, invocation);
    mkdirSync(dirname(transcript), { recursive: true });
    const started = Date.now();
    appendFileSync(
      transcript,
      `# engine ${this.run.engine}; instruction ${instruction.seq} (${instruction.kind}` +
        `${instruction.step_id ? `, ${instruction.step_id}` : ""}); invocation ${invocation}; ${nowIso()}\n`,
      "utf8",
    );
    const streaming = this.engineOutput() === "stream";
    this.log("engine-invoked", {
      seq: instruction.seq,
      invocation: `${invocation}/${this.run.max_invocations}`,
      first,
      output: this.engineOutput(),
    });

    const controller = new AbortController();
    let reason: string | null = null;
    let stopRequested = false;
    let ended: SessionEnded | null = null;
    let lost: LeaseLost | null = null;
    // The watcher, on the one channel a headless run has. Under the pull the
    // terminal asks the rule itself; here the driver holds the child and
    // this poll is the only thing awake while the engine runs, so it asks
    // the same rule and says the answer in the same words.
    //
    // The elapsed test is done from the instruction in hand, and the rule --
    // whose tree probe costs a git call -- is asked only when a further
    // threshold has actually passed. So the probe runs once per threshold,
    // not once per 500ms poll.
    const threshold = stalledAfterSeconds(this.repoRoot);
    const issued = Date.parse(instruction.issued_at);
    let saidMultiple = 0;
    let quietSaid = false;
    let quietProbedAt: number | null = null;
    const poll = setInterval(() => {
      if (reason === null && quietTreeProbeDue(instruction.step_id, issued, Date.now(), quietProbedAt, quietSaid)) {
        quietProbedAt = Date.now();
        const reading = readWatcher(this.repoRoot, this.sessionNumber, QUIET_TREE_SECONDS);
        if (reading.state === WATCHER_OUTSTANDING) {
          quietSaid = true;
          const outstanding = Math.trunc((Date.now() - issued) / 1000);
          const changed =
            reading.clock === "progress" && reading.sinceSeconds < outstanding
              ? `no file has changed for ${Math.trunc(reading.sinceSeconds / 60)} minutes`
              : "no file has changed since it was issued";
          writeOut(
            `dabbler [${clock()}] step ${instruction.step_id ?? instruction.seq} has had no answer for ` +
              `${Math.trunc(outstanding / 60)} minutes and ${changed}. The AI's CLI may be waiting ` +
              "on a command that hung -- look at its terminal.\n",
          );
          appendSupervision(this.repoRoot, this.sessionNumber, {
            event: "instruction-quiet",
            seq: instruction.seq,
            step: instruction.step_id ?? null,
            outstanding_seconds: outstanding,
            quiet_seconds: reading.sinceSeconds,
          });
        }
      }
      const multiple = reason === null ? overdueMultiple(issued, Date.now(), threshold, saidMultiple) : null;
      if (multiple !== null) {
        saidMultiple = multiple;
        const reading = readWatcher(this.repoRoot, this.sessionNumber, threshold);
        const quiet = reading.state === WATCHER_OUTSTANDING;
        if (quiet) {
          this.log("watcher", {
            since: `${reading.sinceSeconds}s`,
            state: reading.state,
            ...(reading.clock ? { clock: reading.clock } : {}),
          });
        }
        // Overdue whether or not the tree moved: an AI that changed files and
        // then went silent is still owed an answer. On the record for the
        // extension to show; nothing types into the AI's chat, where a typed
        // nudge would be logged as the operator's words.
        appendSupervision(this.repoRoot, this.sessionNumber, {
          event: "instruction-overdue",
          seq: instruction.seq,
          step: instruction.step_id ?? null,
          outstanding_seconds: Math.trunc((Date.now() - issued) / 1000),
          tree_quiet: quiet,
        });
      }
      if (reason !== null) return;
      // A session cancelled while its instruction is outstanding ends the
      // wait: the mailbox looks only for an answer, and none is coming.
      ended = this.endedUnderneath();
      if (ended !== null) {
        reason = ended.message;
        controller.abort(reason);
        return;
      }
      // And a loop that no longer holds the lease is waiting on an answer
      // somebody else will collect. Read beside the status, on the same
      // poll, because this is the one place a loop can sit for hours
      // without saving -- which is the only other place it would find out.
      lost = this.leaseLostUnderneath();
      if (lost !== null) {
        reason = lost.message;
        controller.abort(reason);
        return;
      }
      const request = takeInterrupt(this.repoRoot, this.sessionNumber);
      if (request === null) return;
      reason = request.reason;
      stopRequested = request.stop;
      this.log(request.stop ? "engine-stopping" : "engine-interrupting", {
        seq: instruction.seq,
        invocation,
        reason,
      });
      controller.abort(reason);
    }, INTERRUPT_POLL_MS);
    const adapter = this.options.adapter;
    if (adapter === null) {
      // Unreachable: the pull never invokes anybody. It is here so that a
      // future caller which forgets an adapter is told, rather than
      // silently taking the push path with nothing on the other end.
      throw new Stop("engine", "this run has no engine adapter to invoke");
    }
    if (metered) {
      appendSupervision(this.repoRoot, this.sessionNumber, {
        event: "continuation-spent",
        invocation,
        of_budget: this.run.max_invocations,
      });
    }
    let outcome;
    try {
      outcome = await adapter.invoke({
        instruction,
        instructionPath: instructionPath(this.repoRoot, this.sessionNumber),
        repoRoot: this.repoRoot,
        sessionsDir: this.sessionsDir,
        sessionNumber: this.sessionNumber,
        invocation,
        first,
        resumeId: this.run.engine_session_id ?? null,
        signal: controller.signal,
        emit: (line: string, display?: string | null) => {
          appendFileSync(transcript, `${line}\n`, "utf8");
          const shown = display === undefined ? line : display;
          if (streaming && shown !== null) writeOut(`  │ ${shown}\n`);
        },
      });
    } finally {
      clearInterval(poll);
    }
    const seconds = Math.round((Date.now() - started) / 1000);
    // The conversation the engine opened, kept so every later invocation --
    // including one after a stop, in another process on another day --
    // names it rather than asking for whatever ran here most recently.
    if (outcome.sessionId && this.run.engine_session_id !== outcome.sessionId) {
      this.run = { ...this.run, engine_session_id: outcome.sessionId };
      this.save();
      this.log("engine-session", { id: outcome.sessionId });
    }
    const interrupted = reason !== null && outcome.interrupted === true;
    appendFileSync(
      transcript,
      (interrupted ? `# interrupted (${reason}); ` : "# ") +
        `exit ${outcome.exitCode === null ? "none" : outcome.exitCode}` +
        `${outcome.error ? ` (${outcome.error})` : ""} after ${seconds}s\n`,
      "utf8",
    );
    this.log(interrupted ? "engine-interrupted" : "engine-returned", {
      seq: instruction.seq,
      exit: outcome.exitCode,
      seconds,
      transcript: relative(this.repoRoot, transcript).replace(/\\/g, "/"),
    });
    // Before anything is made of the outcome: there is no session to make it
    // for. Read once more here, because an engine that returns at once gives
    // the poll no turn.
    const over = ended ?? this.endedUnderneath();
    if (over !== null) throw over;
    // The lease only where the POLL found it moved -- that is, while this
    // loop sat waiting on an answer another loop's instruction had
    // replaced. An engine that returned on its own leaves the fence in
    // `save()` to refuse the next write, which is where a stale driver is
    // stopped and where the record says which epoch lost.
    if (lost !== null) throw lost;
    if (outcome.error) {
      throw new Stop("engine", `the engine could not be run: ${outcome.error}`);
    }
    // **What actually answered, once per engine execution.**
    //
    // Recorded whatever it says, including that it said nothing: "the engine
    // did not say" and "it served what was asked" are different facts, and a
    // record that only kept the interesting case would leave a reader unable
    // to tell the two apart. The GRADE is selection's one rule, asked here
    // rather than restated -- including the alias case, where `--model
    // haiku` resolving to `claude-haiku-4-5-20251001` is the CLI resolving
    // its own name and not a substitution.
    this.recordModelEvidence(invocation, outcome);
    // **A refusal of the model is a refusal, whatever the exit code says.**
    //
    // `claude` prints its `unrecognized_model` marker, answers with an
    // ordinary message explaining the problem, and exits 0 -- its own
    // `result` event carries `subtype: "success"` beside `is_error: true`.
    // Every status a caller could read therefore says the run went fine,
    // and carrying on would begin a session authored by whatever the CLI
    // fell back to: a model the operator did not choose, on a ledger that
    // names the one they did.
    if (outcome.refusedModel) {
      throw new Stop(
        "engine",
        `${this.run.engine} refused the model this session was registered ` +
          `with: it does not recognise '${outcome.refusedModel}'. It validates ` +
          "against its own bundled catalog rather than against a provider's " +
          "list, so a model a vendor serves can still be one this installation " +
          "does not know -- update the CLI, or choose another. `dabbler " +
          "configuration options` lists what this machine may choose, and " +
          "`dabbler configure --authoring-model <id>` sets it. Nothing was " +
          "authored: the invocation exited 0 and did no work.",
      );
    }
    if (stopRequested) throw new Stop("interrupted", String(reason));
    // Taken by the poll, but the engine returned on its own before the
    // abort reached it: the request still travels with the next instruction.
    if (reason !== null && !interrupted) this.defer(reason);
    return interrupted ? reason : null;
  }

  /**
   * What answered this invocation, on the run's own record.
   *
   * On `run.json` and not in a structure of its own: an engine execution
   * already has a record, and a second home for one fact is a second place
   * for it to be wrong. Capped like `stop_history`, oldest dropped, because
   * what a reader wants is the recent end.
   */
  private recordModelEvidence(invocation: number, outcome: EngineOutcome): void {
    const requested = this.options.model ?? null;
    const served = outcome.servedModel ?? null;
    const alias = engineAliases(this.run.engine).includes(requested ?? "");
    // The engine's own statement of what ran is a SERVED fact. A transport
    // that only echoes what it was told never reaches here with an id at
    // all, so an echo is recorded as the absence it is.
    const observation = {
      requested: requested ?? "",
      served: served?.id ?? null,
      evidence: EVIDENCE_SERVED,
      requestedIsAlias: alias,
    } as const;
    const note =
      served === null
        ? `${this.run.engine} states no model for an execution, so what ran ` +
          "cannot be established from this invocation; nothing here reads that " +
          "as agreement."
        : served.id === null
          ? `the execution named ${served.named.length} models ` +
            `(${served.named.join(", ")}), so 'the model that ran' has no single answer.`
          : null;
    const entry = {
      invocation,
      requested,
      served: served?.id ?? null,
      canonical: served?.canonical ?? null,
      ...(served === null ? {} : { named: [...served.named] }),
      ...(served === null ? {} : { evidence: EVIDENCE_SERVED as "served" }),
      fidelity:
        requested === null || served?.id === null || served === null
          ? FIDELITY_UNKNOWN
          : observedFidelity(observation),
      ...(note === null ? {} : { note }),
      at: nowIso(),
    };
    const held = this.run.model_evidence ?? [];
    this.run = {
      ...this.run,
      model_evidence: [...held, entry].slice(-MODEL_EVIDENCE_CAP),
    };
    this.save();
  }

  /**
   * A request that arrived at a phase boundary. A stop halts the loop here;
   * a plain one is kept for the next instruction (`withPendingRequest`).
   */
  private honourPendingStop(): void {
    const pending = takeInterrupt(this.repoRoot, this.sessionNumber);
    if (pending === null) return;
    if (pending.stop) throw new Stop("interrupted", pending.reason);
    this.defer(pending.reason);
  }

  private engineOutput(): EngineOutput {
    if (this.options.engineOutput) return this.options.engineOutput;
    try {
      return driverEngineOutput(this.config());
    } catch (error) {
      // How the engine's output is shown must not stand between a malformed
      // configuration and the invocation that repairs it: thrown here, the
      // fix step could never be issued to an engine.
      if (!(error instanceof ConfigError)) throw error;
      return DEFAULT_ENGINE_OUTPUT;
    }
  }

  /**
   * Issue an instruction and invoke the engine on it until the engine
   * returns on its own. An interrupted invocation is followed by the same
   * instruction re-issued as `kind: interrupt` -- a new seq, the reason
   * first among its `reasons`, the answer still owed -- and the engine is
   * invoked again, continuing its own session. The instruction returned is
   * the one the answer must name.
   */
  private async converse(fields: Record<string, unknown>): Promise<DriverInstruction> {
    if (this.pull) return this.pullConverse(fields);
    let instruction = this.issue(this.withPendingRequest(fields));
    for (;;) {
      const reason = await this.invoke(instruction);
      if (reason === null) return instruction;
      const previous = Array.isArray(fields["reasons"]) ? (fields["reasons"] as string[]) : [];
      instruction = this.issue(
        this.withPendingRequest({
          ...fields,
          kind: "interrupt",
          reasons: [`interrupted: ${reason}`, ...previous],
        }),
      );
    }
  }

  /**
   * The same exchange with nobody to invoke: the engine is the person's own
   * CLI, and it has already had its turn.
   *
   * Two answers and no third. The instruction the ledger holds is the one
   * this call site issued -- its seq is the one last issued, and it names
   * the same step and round -- so the answer to it is on disk and the phase
   * judges it exactly as the push loop does. Otherwise there is nothing to
   * judge here yet: issue, and unwind. One call judges one answer, so every
   * later call site in the same call issues, which is what makes `next`
   * advance one move rather than replay the same one.
   */
  private pullConverse(fields: Record<string, unknown>): DriverInstruction {
    const outstanding = readInstruction(this.repoRoot, this.sessionNumber);
    if (!this.answered && outstanding !== null && this.isOutstandingFor(outstanding, fields)) {
      // A call with no answer on disk is a call asking what is owed, in every
      // phase: the same instruction, same seq, and no refusal spent. Judged
      // as an answer, a second `next` while a plan was owed counted one.
      if (!instructionAnswered(this.repoRoot, this.sessionNumber, outstanding)) {
        this.log("instruction-outstanding", { seq: outstanding.seq, step: outstanding.step_id ?? undefined, round: outstanding.round ?? undefined });
        throw new Awaiting(outstanding);
      }
      this.answered = true;
      return outstanding;
    }
    throw new Awaiting(this.issue(this.withPendingRequest(fields)));
  }

  /** Whether the ledger's instruction is the one this call site issued. */
  private isOutstandingFor(
    instruction: DriverInstruction,
    fields: Record<string, unknown>,
  ): boolean {
    if (instruction.seq !== this.run.seq) return false;
    // A `wait` owes no written answer and a `done` owes nothing at all.
    if (instruction.kind === "wait" || instruction.kind === "done") return false;
    const step = (fields["step_id"] as string | undefined) ?? null;
    const round = (fields["round"] as number | undefined) ?? null;
    return (instruction.step_id ?? null) === step && (instruction.round ?? null) === round;
  }

  /**
   * A request that arrived while no invocation was running -- a Send made
   * between steps, or while the tests or a verification round ran. A stop
   * halts the loop here. A plain one had nothing to end, and it is not
   * lost: it travels with the next instruction, first among its `reasons`
   * as `sent: <text>`, so the engine reads it exactly as it would have
   * after an interrupt. The person was told "Sent", and it is.
   */
  private withPendingRequest(fields: Record<string, unknown>): Record<string, unknown> {
    const pending = takeInterrupt(this.repoRoot, this.sessionNumber);
    if (pending !== null) {
      if (pending.stop) throw new Stop("interrupted", pending.reason);
      this.defer(pending.reason);
    }
    if (this.deferred.length === 0) return fields;
    const sent = this.deferred.map((reason) => `${SENT_PREFIX}${reason}`);
    this.deferred = [];
    const previous = Array.isArray(fields["reasons"]) ? (fields["reasons"] as string[]) : [];
    return { ...fields, reasons: [...sent, ...previous] };
  }

  private defer(reason: string): void {
    this.deferred.push(reason);
    this.log("interrupt-deferred", { reason, why: "no invocation was running; it travels with the next instruction" });
  }

  // --- plan ------------------------------------------------------------------

  /** This session's section of the session plan, or "" where there is none. */
  private planExcerpt(): string {
    try {
      // The plan as committed at the session's start, which the reviewer
      // holds the session to; the tree's only where that commit has none.
      const plan =
        startPlanText(this.repoRoot, this.sessionsDir, this.sessionNumber) ??
        readFileSync(join(this.sessionsDir, SESSION_PLAN_FILENAME), "utf8");
      return planSection(plan, this.sessionNumber) ?? "";
    } catch {
      return "";
    }
  }

  private planAsk(): string {
    const excerpt = this.planExcerpt();
    const number = sessionDisplayNumber(this.sessionNumber);
    return (
      `Plan session ${number} of this repository. Its section of the session plan ` +
      `(${SESSION_PLAN_FILENAME}) follows between the markers. Read the repository as ` +
      "you need to, but change nothing yet: the declaration comes before the work.\n\n" +
      "--- session plan ---\n" +
      (excerpt.trim() || "(the plan has no section for this session; plan from the repository)") +
      "\n--- end ---\n\n" +
      // The operator's sentence, verbatim, and the reviewer reads the same one
      // every round: the two roles are held to one rule.
      "Over-engineering is strictly forbidden. The value AI brings to a solution is measured as " +
      "much by the simplicity and clarity of its design and implementation as by the alignment " +
      "of the solution with the stated requirements and objectives. " +
      // One rule for everything a person looks at, not an exemption for a
      // kind of file: read beside a document or a screen, the sentence above
      // was taken to forbid its headings, tables and layout.
      "Simplicity is asked of how a thing is built, not of what the person who uses it sees " +
      "or reads: the finish of a user interface or a document -- layout, styling, headings, a " +
      "contents table, tables and figures where the content calls for them -- is part of what " +
      "was asked for, and the machinery behind that finish -- a theming system, a component " +
      "abstraction, a library nobody asked for -- is still over-engineering however good the " +
      "screen looks.\n\n" +
      "Answer with a work plan as JSON, written to a file outside the tracked tree " +
      `(for example .dabbler/scratch/plan-s${this.sessionNumber}.json), then run the answer ` +
      "command. The file carries exactly these members and no other:\n" +
      `  session_number  ${this.sessionNumber} -- this session's number: it says the file is this session's answer\n` +
      "  task       one paragraph: what this session will do -- it becomes the declaration\n" +
      '  steps       an ordered list; each step is {"id": "<lowercase-slug>", "ask": "<what ' +
      'to do, in words>", "files": ["<every repository-relative file the step creates or ' +
      'changes>"], "checks": [{"argv": ["<program>", "<argument>", ...]}]}\n' +
      "Every step has at least one check, and a check is argv the framework spawns with no " +
      "shell: exit 0 proves the step. A check may name `dabbler` bare: the folder the shim " +
      "lives in is first on PATH wherever a session runs, in a terminal the extension opened " +
      "and under a driver it started. A check runs in a built environment -- PATH, HOME, the " +
      "toolchain roots, a scratch TEMP -- and sees no credential; a driver job (verification, " +
      "the run of record, the publish) inherits the shell, so do not assert a credential from " +
      "a check. A check changes nothing: one that writes a tracked file is refused, so a " +
      "generator is run as the step's work and the check proves its output is current. " +
      // A staff member's Word documents were a first script's output: a
      // document finished by hand no longer matched its script and failed.
      "A step whose product is a file a person opens in an office program -- .docx, .pptx, " +
      ".xlsx, .pdf -- is not generated: the author writes the document directly, with the best " +
      "document tooling it has, and opens or renders it and reads it before reporting the " +
      "step, and a generator script is written only where the session's plan asks for one. " +
      "Its check proves the file is there and opens as the archive it is, not that a script " +
      "reproduces it: `tar -tf <file>` lists a .docx, .pptx or .xlsx on Windows and macOS, " +
      "whose tar reads zip archives; GNU tar on Linux refuses one, and there " +
      "`python3 -m zipfile -t <file>` holds. " +
      "A step whose product is prose still has a mechanical " +
      "check. Keep steps small, one concern each; the files a step lists are exactly the " +
      "files it will touch, because its report is measured against them.\n" +
      "Tests are named after what they test: a source file's tests are the test file named after " +
      "it (CsvSerializer.cs and CsvSerializerTests.cs, checks.ts and checks.test.ts). A new public " +
      "method gets a test named after it in that file, a changed one has its tests updated or " +
      "confirmed, and a removed one takes its tests with it; the framework runs them after each " +
      "step's checks.\n" +
      SIBLING_REFERENCE +
      existingStructureLine(this.repoRoot) +
      suiteGap(this.repoRoot, this.config()) +
      "One member is optional and is left out of a single-repository session:\n" +
      '  repositories  other repositories of this SOLUTION the plan needs to exist: [{"id": ' +
      '"<repository id>", "path": "<optional, relative to this root>"}]. Each is placed when ' +
      "this plan is accepted -- created beside this one, declaring which solution it is in " +
      "and nothing else -- so finishing this repository leaves the next one visible in the " +
      "Solution Explorer. One that already declares itself is left alone, and placing a " +
      "repository never declares a dependency on it. Name it only when this plan's own steps " +
      "need those repositories on disk; a plan for one repository of a many-repository " +
      "solution leaves it out.\n" +
      "Do not include schema_version or recorded_at: the framework stamps them.\n" +
      // Said here because the sample's engine failed a step three times
      // rather than change a check it had correctly diagnosed: the verb
      // existed and nothing in the instruction named it.
      "Once this plan is accepted, a step's files or checks are changed -- not by editing " +
      "the record -- with `dabbler session plan amend --step <id> --files <a,b> | " +
      '--checks-file <path> --reason "<why>"`, which is on the record.'
    );
  }

  /**
   * A release session asks nothing: it is declared from its heading and goes
   * straight to the publish. There is no AI work, no review and no test of
   * its own to run first.
   */
  private declareRelease(version: string): void {
    if (readTaskDeclaration(this.sessionsDir, this.sessionNumber) === null) {
      let refused = "";
      const code = declare(this.sessionsDir, {
        task: `Release ${version}: the framework packs and publishes what is on the trunk.`,
        releasable: true,
        sessionNumber: this.sessionNumber,
        onRefusal: (message) => {
          refused = message;
        },
      });
      if (code !== EXIT_OK) throw new Stop("publish", `the release could not be declared: ${refused || "its reason is above"}`);
    }
    // Where the tree stood when the release began: it changes nothing, and the
    // close reads that from here.
    const head = runGit(this.repoRoot, ["rev-parse", "HEAD"]);
    this.run = { ...this.run, plan_head: head.code === 0 ? head.stdout.trim() : null };
    this.log("release-declared", { version });
    this.setPhase("publish");
  }

  private async phasePlan(): Promise<void> {
    const releasing = releaseSessionVersion(this.sessionsDir, this.sessionNumber);
    if (releasing !== null) {
      this.declareRelease(releasing);
      return;
    }
    // A plan already on disk is the answer to the outstanding instruction --
    // under the pull, `report` wrote it before this call -- and it is judged
    // exactly as one written inside the loop. Taken here, it is answered.
    let plan = readWorkPlan(this.repoRoot, this.sessionNumber);
    let seq: number | undefined = plan === null ? undefined : this.run.seq;
    if (plan !== null) this.answered = true;
    let reasons: string[] = [];
    for (;;) {
      if (plan === null) {
        const instruction = await this.converse({
          // An instruction is a rejection exactly when it carries reasons.
          kind: reasons.length > 0 ? "rejection" : "step",
          step_id: "plan",
          ask: this.planAsk(),
          ...(reasons.length > 0 ? { reasons } : {}),
          answer_schema: WORK_PLAN_SCHEMA,
          answer_command: this.answerCommand("file"),
        });
        seq = instruction.seq;
        plan = readWorkPlan(this.repoRoot, this.sessionNumber);
        if (plan === null) {
          reasons = [
            refusal(
              RULE.noWorkPlan,
              `no work plan was written for instruction ${instruction.seq}; the answer is ` +
                `\`${instruction.answer_command}\``,
            ),
          ];
        }
      }
      if (plan !== null) {
        this.answerTaken({ seq, steps: plan.steps.length }, "judging the work plan");
        // The schema accepted it; what a schema cannot say may still refuse
        // it. A refused plan is handed back with the judge's own words, and
        // the file is removed so the next answer is judged afresh.
        const planReasons = [
          ...judgeWorkPlanRelease(plan).map((reason) => refusal(RULE.planRelease, reason)),
          ...judgeCheckPrograms(plan).map((reason) => refusal(RULE.planCheckProgram, reason)),
          ...judgeIgnoredFiles(this.repoRoot, plan.steps.flatMap((step) => step.files)),
        ];
        if (planReasons.length === 0) break;
        unlinkSync(planPath(this.repoRoot, this.sessionNumber));
        plan = null;
        reasons = planReasons;
      }
      this.setRejections(this.rejections + 1);
      this.log("plan-rejected", { seq, rejection: this.rejections, reasons });
      if (this.rejections >= MAX_REJECTIONS) {
        throw new Stop(
          "rejected-thrice",
          refusal(RULE.noWorkPlan, `no work plan was written after ${MAX_REJECTIONS} instructions`),
        );
      }
    }
    this.plan = plan;
    this.setRejections(0);
    this.log("plan-accepted", { steps: plan.steps.map((step) => step.id) });
    this.placePlannedRepositories(plan);

    if (readTaskDeclaration(this.sessionsDir, this.sessionNumber) === null) {
      // The refusal's own words travel into the stop: the toast shows the
      // stop's first sentence, and "its reason is above" is not a reason.
      const refused: { message: string; cause: DeclareRefusalCause } = { message: "", cause: "other" };
      const code = declare(this.sessionsDir, {
        task: plan.task,
        releasable: false,
        sessionNumber: this.sessionNumber,
        onRefusal: (message, cause) => {
          refused.message = message;
          refused.cause = cause;
        },
      });
      if (code !== EXIT_OK) {
        // A tree that already carries work is the tree's stop, not the
        // engine's: `start` asks the same question first, so reaching it
        // here means the tree moved between the registration and the plan.
        throw new Stop(
          refused.cause === "tree" ? "tree" : "engine",
          `the declaration was refused: ${refused.message === "" ? "its reason is above" : refused.message}` +
            " -- a plan is answered before any file changes",
        );
      }
    }
    const marks = acceptanceMarks(this.repoRoot);
    if (marks.baseline_tree === null) throw new Stop("engine", "could not snapshot the working tree");
    this.run = { ...this.run, ...marks };
    this.setPhase(PHASE_WORK);
  }

  /**
   * Put the repositories the plan says it needs on this machine.
   *
   * At plan acceptance, because that is the moment the plan exists and the
   * work has not started: a multi-repository plan that names its next
   * repository only in prose leaves the operator to remember it, which is
   * the thing this answers. Each one is a directory, a `git init` and a
   * declaration of which solution it is in -- no edge, no `produces`, no
   * version -- so what appears in the Solution Explorer is a placemarker and
   * never a claim nobody made.
   *
   * The rule for WHERE it goes and whether this repository's edge points at
   * it is `placeMember`'s, shared with `dabbler deps scaffold`. One that is
   * already declared is left exactly as it stands.
   */
  private placePlannedRepositories(plan: DriverWorkPlan): void {
    const wanted = plan.repositories ?? [];
    if (wanted.length === 0) return;
    for (const entry of wanted) {
      try {
        const placed = placeMember(this.repoRoot, entry.id, entry.path ?? null);
        this.log("repository-placed", {
          repository: entry.id,
          root: placed.root,
          created: placed.created,
          ...(placed.linked ? { edge: "this repository's edge now points there" } : {}),
        });
      } catch (error) {
        if (!(error instanceof SolutionDepsError)) throw error;
        // A plan naming repositories in a repository that declares no
        // solution cannot be honoured, and going on would leave the
        // Explorer saying nothing while the plan says otherwise.
        throw new Stop(
          "engine",
          `the work plan asks for repository '${entry.id}', and it could not be ` +
            `placed: ${error.message}`,
        );
      }
    }
    tryWriteProjection(this.repoRoot);
  }

  // --- steps -----------------------------------------------------------------

  private requirePlan(): DriverWorkPlan {
    if (this.plan === null) {
      this.plan = readWorkPlan(this.repoRoot, this.sessionNumber);
    }
    if (this.plan === null) {
      // "Re-run to plan again" was a stop nobody could act on: nothing sets
      // the phase to `plan`, so the re-run met the same missing plan in the
      // same phase forever. The cure is the phase itself -- the loop asks
      // the author for a plan, which is what a run with none needs.
      this.log("no-work-plan", { cure: "plan" });
      this.setPhase("plan");
      throw new Rewound("plan");
    }
    return this.plan;
  }

  private async phaseSteps(): Promise<void> {
    const plan = this.requirePlan();
    for (const step of plan.steps) {
      if (this.run.accepted_steps.includes(step.id)) continue;
      await this.runStep({ ...step, fromPlan: true });
    }
    this.setPhase("preverify");
  }

  private stepAsk(spec: StepSpec, rejected: boolean): string {
    return (
      spec.ask +
      stepFilesLine(this.repoRoot, spec.files) +
      "\n\nEvery test command you run has a time limit, and a test never starts a build and " +
      "never waits on a process without a timeout." +
      "\n\nWhen the step is done, report with the answer command. --files may be left out: " +
      "the framework takes the step's files from what changed. Named, it lists every file " +
      "you created, changed or deleted in this step and nothing else -- a deleted file is " +
      "named only where it existed before the step, and a file created and deleted within " +
      "the step is not named. Use --status blocked only if the step cannot be done, " +
      "and say why in --notes." +
      (rejected
        ? "\n\nThe previous report for this step was refused for the reasons listed under " +
          "`reasons`. Put them right and report again, with THIS instruction's seq."
        : "")
    );
  }

  /**
   * A step the driver made up rather than read from the plan -- the fix
   * after a red run of record -- asked until accepted, and then the phase
   * its acceptance sets.
   *
   * Written on the run first and cleared last. A plan step needs nothing
   * like this: `phaseSteps` walks the plan on a resume and re-asks what was
   * not accepted. A synthesised step has no plan to be walked from, and
   * before this the run-of-record phase re-entered from its head on the
   * resuming call, ran the suite again and landed -- the fix's report was
   * never judged, its checks never ran and the repaired tree was never
   * verified. The loop head reads `pending_step` before any phase's own
   * work, so the outstanding answer is judged first under either mode.
   */
  private async runSynthesisedStep(id: string, ask: string, then: DriverRun["phase"]): Promise<void> {
    this.run = { ...this.run, pending_step: { id, ask, then } };
    this.save();
    await this.runStep({ id, ask, files: [], checks: this.allPlanChecks(), fromPlan: false });
    this.run = { ...this.run, pending_step: null };
    this.save();
    if (id !== RUN_OF_RECORD_FIX) {
      this.setPhase(then);
      return;
    }
    const after = afterRunOfRecordFix(this.movedSinceVerified(), then, this.run.no_change_fixes ?? 0);
    this.run = { ...this.run, no_change_fixes: after.noChangeFixes };
    this.save();
    if (after.phase === "stop") throw this.unchangedRedStop();
    this.setPhase(after.phase);
  }

  /**
   * The stop a red run of record meets after the bound of fixes that changed
   * nothing: the suite that is red and the tests its last run said failed.
   * The reason stays the same each time the impasse is met; where the tests
   * are, the log, rides in the brief.
   */
  private unchangedRedStop(): Stop {
    const red = redSuitesOwingAFix(this.expensiveSuites(), readRecords(this.repoRoot));
    const named = red.map((suite) => {
      const log = jobLogPath(this.repoRoot, this.sessionNumber, `run of record: ${suite.name}`);
      const tests = existsSync(log) ? failingTestsIn(readFileSync(log, "utf8")) : [];
      return { suite: suite.name, tests, log: repoRelativePath(this.repoRoot, log) };
    });
    const failing = named.flatMap((entry) => entry.tests);
    return new Stop(
      "tests",
      `the run of record for ${named.map((entry) => entry.suite).join(", ") || "the suite"} stayed red after ` +
        `${NO_CHANGE_FIXES_BOUND} fixes in a row that changed nothing, so it is not run a third time` +
        (failing.length > 0 ? `; failing: ${failing.slice(0, 10).join(", ")}${failing.length > 10 ? ` and ${failing.length - 10} more` : ""}` : ""),
      null,
      named.length > 0 ? `The suite's own output: ${named.map((entry) => entry.log).join(", ")}.` : null,
    );
  }

  /**
   * A configuration that stopped loading while one of the framework's own
   * phases ran.
   *
   * Read where it is acted on, `dabbler.yaml` can be left malformed
   * mid-session. That is a step to repair it, never a crash and never a stop
   * with no exit. It is only recorded here: the loop head issues it, inside
   * the same guard, so a repair that still leaves the file broken asks
   * again rather than throwing out of this handler. It returns to where the
   * pending step it replaces was going, or to the plan or the steps when
   * those are what met it, and otherwise to `preverify`, as the run of record's own fix step
   * does, so every check, verification and the suite run again over the
   * repaired file. A step's own answer never reaches here: `judge` refuses
   * it, so the step that broke the file is the step asked to repair it.
   */
  private pendConfigurationFix(error: ConfigError): void {
    this.log("configuration-malformed", { reason: error.message });
    const pending = this.run.pending_step ?? null;
    const phase = this.run.phase;
    const then = pending?.then ?? (phase === "plan" || isWorkPhase(phase) ? phase : "preverify");
    this.run = {
      ...this.run,
      pending_step: {
        id: "fix-configuration",
        ask: `${configurationRefusal(error)}; the framework will run every step's checks, verification and the suite again.`,
        then,
      },
    };
    this.save();
  }

  /** Ask for a step until its report is accepted, refused three times, or blocked. */
  private async runStep(spec: StepSpec): Promise<void> {
    // Cleared on the way out and NOT in a `finally`: a `finally` runs while
    // a `Stop` is still unwinding, so the loop's own handler would read null
    // for every stop raised inside a step -- which is every stop that most
    // wants a step's name on it.
    this.currentStep = spec.id;
    if (!spec.fromPlan) await this.readPlanChecksOnce();
    await this.askForStep(spec);
    this.currentStep = null;
  }

  /**
   * Every plan step's checks, run once on the tree all of them were accepted
   * on, before the first fix is asked; each that fails is set aside. A later
   * accepted step broke it -- three steps checking a working file exists and
   * a fourth checking it is gone, in the field -- so it says nothing about a
   * fix, and holding the fix to it was a refusal no tree could answer. Taken
   * only once every plan step is accepted: a fix asked mid-plan would read a
   * step not yet done as broken. Nothing writes the tree between the last
   * accepted step and a fix -- a round and its dispositions change no file,
   * the run of record writes only what is ignored -- so this tree is the
   * accepted one. A session with no fix never takes it.
   */
  private async readPlanChecksOnce(): Promise<void> {
    if (Array.isArray(this.run.set_aside_checks)) return;
    const plan = readWorkPlan(this.repoRoot, this.sessionNumber) ?? this.plan;
    if (plan === null || !plan.steps.every((step) => this.run.accepted_steps.includes(step.id))) return;
    let config: RouterConfig;
    try {
      config = this.config();
    } catch (error) {
      // A malformed configuration is the fix in hand; the reading waits for the next.
      if (!(error instanceof ConfigError)) throw error;
      return;
    }
    const tree = snapshotWorktreeTree(this.repoRoot);
    if (tree === null) throw new Stop("engine", "could not snapshot the working tree");
    this.plan = plan;
    const checks = this.allPlanChecks();
    const results = await runStepChecks(this.repoRoot, "reading", checks, tree, config, this.checkObserver("reading"));
    const failing = results.filter(({ run }) => !checkRunGreen(run)).map(({ check }) => check);
    const setAside = failing.map((check) => ({
      owner: String(check.owner),
      argv: [...check.argv],
      step_checks: stepCheckArgvs(plan, String(check.owner)),
    }));
    this.run = { ...this.run, set_aside_checks: setAside };
    this.save();
    for (const entry of setAside) {
      this.log("check-set-aside", {
        step: entry.owner,
        command: entry.argv.join(" "),
        why: "it was failing on the accepted work before any fix, so no fix is measured against it",
      });
    }
  }

  /**
   * The step as the plan on disk now declares it, or the spec as issued.
   *
   * A step that came FROM the plan is refreshed by id. A step the driver
   * synthesised has no entry to be amended, but it is measured against
   * every plan step's checks, and a person may amend an accepted step's
   * checks while it is in flight -- so its checks are those read again.
   */
  private amendedSpec(spec: StepSpec): StepSpec {
    const plan = readWorkPlan(this.repoRoot, this.sessionNumber);
    if (plan === null) return spec;
    if (!spec.fromPlan) {
      this.plan = plan;
      return { ...spec, checks: this.allPlanChecks() };
    }
    const amended = plan.steps.find((step) => step.id === spec.id);
    if (amended === undefined) return spec;
    this.plan = plan;
    return { ...amended, fromPlan: true };
  }

  private async askForStep(spec: StepSpec): Promise<void> {
    // A run accepted before the baseline was taken at acceptance has none.
    if (this.run.baseline_tree === null) {
      const tree = snapshotWorktreeTree(this.repoRoot);
      if (tree === null) throw new Stop("engine", "could not snapshot the working tree");
      this.run = { ...this.run, baseline_tree: tree };
      this.save();
    }
    if (this.waivedStep !== null && this.waivedStep === spec.id) {
      this.waivedStep = null;
      // The waiver let THAT tree past: one that has moved since is asked afresh.
      const stands = standingWaivers(this.sessionsDir).some(({ row }) => {
        const stop = row["stop"] as Row;
        return stop["kind"] === "rejected-thrice" && stop["step_id"] === spec.id;
      });
      if (stands) {
        await this.acceptWaivedStep(this.amendedSpec(spec));
        return;
      }
      this.log("waiver-not-standing", { step: spec.id, why: "the tree moved since the waiver was given; the step is asked afresh" });
    }
    let reasons: string[] = [];
    for (;;) {
      // An amendment to THIS step lands here, and nowhere else it could.
      // `session plan amend` writes the plan and says the next instruction
      // is measured against the new step; a loop holding the plan it read
      // when it started made that sentence false in the one mode that
      // needs it -- an unattended `drive` runs for the whole session in one
      // process, so a step amended after a refusal was still judged against
      // the step that was refused, forever. Re-read by id; a step the plan
      // no longer declares keeps the spec it was issued with.
      spec = this.amendedSpec(spec);
      const instruction = await this.converse({
        kind: reasons.length > 0 ? "rejection" : "step",
        step_id: spec.id,
        ask: this.stepAsk(spec, reasons.length > 0),
        ...(reasons.length > 0 ? { reasons } : {}),
        answer_schema: REPORT_SCHEMA,
        answer_command: this.answerCommand("step", spec.id),
      });
      // Under the push an engine invoked that wrote nothing is the refusal
      // `judge` makes of it; under the pull `converse` hands an unanswered
      // instruction out again before it gets here.
      const report = readReport(this.repoRoot, this.sessionNumber);
      if (report !== null) {
        this.answerTaken(
          { seq: report.seq, step: report.step_id, status: report.status, notes: report.notes },
          `judging the report of step ${spec.id}`,
        );
      }
      const judged = await this.judge(report, instruction, spec);
      if (judged === "blocked") {
        throw new Stop(
          "blocked",
          `the engine reported step '${spec.id}' blocked: ${String(report?.notes ?? "")}`,
        );
      }
      if (judged.length === 0) {
        const tree = snapshotWorktreeTree(this.repoRoot);
        if (tree === null) throw new Stop("engine", "could not snapshot the working tree");
        this.run = {
          ...this.run,
          baseline_tree: tree,
          accepted_steps: spec.fromPlan
            ? [...this.run.accepted_steps, spec.id]
            : this.run.accepted_steps,
        };
        this.markProgress();
        this.mechanicCleared();
        this.setRejections(0);
        this.log("report-accepted", reportAcceptedFields(instruction.seq, spec.id, report));
        return;
      }
      reasons = judged;
      this.setRejections(this.rejections + 1);
      this.log("report-rejected", { seq: instruction.seq, step: spec.id, rejection: this.rejections, reasons });
      if (this.rejections >= MAX_REJECTIONS) {
        throw new Stop(
          "rejected-thrice",
          `step '${spec.id}' was refused ${MAX_REJECTIONS} times; the last reasons: ` +
            reasons.join(" | "),
        );
      }
    }
  }

  /**
   * A step a person waived three refusals of, accepted where it stands. Its
   * checks are run once more so the row carries each one's real result --
   * a waiver lets the step past them and never says they passed.
   */
  private async acceptWaivedStep(spec: StepSpec): Promise<void> {
    const tree = snapshotWorktreeTree(this.repoRoot);
    if (tree === null) throw new Stop("engine", "could not snapshot the working tree");
    const checks = (
      await runStepChecks(this.repoRoot, spec.id, spec.checks, tree, this.config(), this.checkObserver(spec.id))
    ).map(
      ({ check, run }) => ({ argv: [...check.argv], green: checkRunGreen(run) }),
    );
    this.run = {
      ...this.run,
      baseline_tree: tree,
      accepted_steps: spec.fromPlan ? [...this.run.accepted_steps, spec.id] : this.run.accepted_steps,
    };
    this.markProgress();
    this.setRejections(0);
    this.log("report-accepted-waived", { step: spec.id, checks });
  }

  /** The report's substance against the step: [] accepts, reasons refuse. */
  private async judge(
    report: DriverReport | null,
    instruction: DriverInstruction,
    spec: StepSpec,
  ): Promise<string[] | "blocked"> {
    const shape = judgeReportShape(report, instruction, spec);
    if (shape !== "ok") return shape;
    const answered = report as DriverReport;

    // Before the checks, which build: output nothing ignores is a check that
    // changed the tree it was measuring.
    this.writeRootFiles();
    // After the framework's own ignore rules, which can cover a step file
    // too: a file that became ignored after the plan was accepted is out of
    // every snapshot, so the diff below cannot see it either way.
    const ignored = judgeIgnoredFiles(this.repoRoot, [...spec.files, ...answered.files_changed]);
    if (ignored.length > 0) return ignored;
    const current = snapshotWorktreeTree(this.repoRoot);
    if (current === null) throw new Stop("engine", "could not snapshot the working tree");
    const diff = changedPathsBetween(this.repoRoot, String(this.run.baseline_tree), current);
    if (diff === null) throw new Stop("engine", "could not diff the working tree against the last accepted step");
    const changed = stepChangedPaths(diff, repoRelativePath(this.repoRoot, this.sessionsDir));
    const judged = { ...answered, files_changed: [...reportedFiles(answered, changed)] };
    const reasons = judgeReportFiles(judged, changed, (file) =>
      existsSync(join(this.repoRoot, file)),
    );
    for (const file of unchangedStepFiles(spec, judged, changed)) {
      this.log("step-file-unchanged", { step: spec.id, file });
    }
    if (reasons.length > 0) return reasons;

    // Read once for this judgement. A step that left it malformed is refused,
    // so the step that broke the file is the step asked to repair it and
    // nothing it or the plan still owes is skipped.
    let config: RouterConfig;
    try {
      config = this.config();
      checkedSuites(config);
    } catch (error) {
      if (!(error instanceof ConfigError)) throw error;
      this.log(RULE.configMalformed, { step: spec.id, reason: error.message });
      return [refusal(RULE.configMalformed, configurationRefusal(error))];
    }

    const observer = this.checkObserver(spec.id);
    for (const [index, { check, run, moved }] of (
      await runStepChecks(this.repoRoot, spec.id, spec.checks, current, config, observer)
    ).entries()) {
      if (checkRunGreen(run)) continue;
      const kept = keepCheckOutput(this.repoRoot, this.sessionNumber, `check-${spec.id}-${index + 1}`, run.output);
      reasons.push(checkFailedRefusal(spec.id, check, run, moved, kept));
    }
    if (reasons.length === 0) {
      const contract = contractRefusal(this.repoRoot, this.sessionsDir, this.sessionNumber, postureOf(config));
      if (contract !== null) {
        this.log(RULE.contractMoved, { step: spec.id });
        reasons.push(contract);
      }
    }
    if (reasons.length === 0) reasons.push(...(await this.namedTestRefusals(spec.id, changed, current, config)));
    return reasons;
  }

  /**
   * The tests named after what the step changed, run once its own checks
   * pass, for every suite that declares how to run a selection. A red run
   * refuses the report the way a failed check does. A suite without `select`
   * runs nothing here; the end of the session runs it.
   */
  private async namedTestRefusals(
    stepId: string,
    changed: readonly string[],
    tree: string,
    config: RouterConfig,
  ): Promise<string[]> {
    const reasons: string[] = [];
    for (const { suite, command } of namedTestCommands(this.repoRoot, config, changed)) {
      const declared = makeCheck({ name: `${stepId} named tests of ${suite}`, command });
      const timeoutSeconds = timeoutFor(declared, config);
      const fields = { step: stepId, suite, command };
      this.checkStarted(fields, `named tests of ${suite} for step ${stepId}`, timeoutSeconds);
      const began = Date.now();
      const run = await executeCheck(this.repoRoot, declared, command, {
        stage: "driver",
        treeDigest: tree,
        timeoutSeconds,
      });
      this.checkEnded(fields, run, Math.round((Date.now() - began) / 1000));
      if (!checkRunGreen(run)) {
        const kept = keepCheckOutput(this.repoRoot, this.sessionNumber, `named-tests-${stepId}-${suite}`, run.output);
        reasons.push(
          refusal(
            RULE.checkFailed,
            `named tests failed: ${command} -> ${exitWords(run)}` +
              (run.treeMutated ? " (the run changed the tree)" : "") +
              outputWords(run.output, kept),
          ),
        );
      }
    }
    return reasons;
  }

  // --- the tests -------------------------------------------------------------

  private expensiveSuites() {
    const loaded = checkedSuites(this.config());
    return loaded.suites.filter((suite) => suite.expensive);
  }

  /** Every plan step's checks, less those the reading set aside while their step still declares them. */
  private allPlanChecks(): StepSpec["checks"] {
    const plan = this.requirePlan();
    const setAside = this.run.set_aside_checks ?? [];
    const same = (a: readonly unknown[], b: readonly unknown[]) => JSON.stringify(a) === JSON.stringify(b);
    return plan.steps.flatMap((step) =>
      step.checks
        .filter((check) => !setAside.some((entry) =>
          entry.owner === step.id && same(entry.argv, check.argv) && same(entry.step_checks, stepCheckArgvs(plan, step.id)),
        ))
        .map((check) => ({ ...check, owner: step.id })),
    );
  }

  /**
   * No targeted suite runs here. Measured over sessions 70-77 a session-wide
   * selection before verification cost 353-625 s per session and twice cost
   * MORE than the full suite it approximates; the tests named after what a
   * step changed run with that step instead, and the suites run at the end.
   * The verifier reviews without writing or running one. The phase name
   * stays so an old record's `preverify` rows and stops still read as what
   * they were.
   */
  private async phasePreverify(): Promise<void> {
    this.writeRootFiles();
    this.setPhase("verify");
  }

  /**
   * The root build files a solution of several projects needs, written where
   * absent, and the output its ecosystem's build writes ignored -- before a
   * step's checks, which build, and before a round, the one moment every path
   * into one passes. They are part of the tree the round reviews and the land
   * commits, and the step baseline moves past exactly them, so no step has to
   * account for what the framework wrote.
   */
  private writeRootFiles(): void {
    const graph = readProjectGraph(this.repoRoot);
    let posture: Posture = "greenfield";
    try {
      posture = postureOf(this.config());
    } catch (error) {
      // A malformed config is the step judgement's to refuse, right after this.
      if (!(error instanceof ConfigError)) throw error;
    }
    const written = rootFilesFor(this.repoRoot, graph, posture);
    const wrote = [...new Set([...(written?.written ?? []), ...(written?.changed ?? [])])];
    const untracked = [...new Set(written?.untracked ?? [])];
    if (wrote.length === 0 && untracked.length === 0) return;
    const tree =
      this.run.baseline_tree === null
        ? snapshotWorktreeTree(this.repoRoot)
        : treeWithPaths(this.repoRoot, String(this.run.baseline_tree), wrote, untracked);
    if (tree !== null) this.run = { ...this.run, baseline_tree: tree };
    this.save();
    this.log("root-files", untracked.length === 0 ? { wrote } : { wrote, untracked: untracked.length });
  }

  // --- the framework's own long work -----------------------------------------

  /**
   * Run one of the framework's own verbs and hand back its exit code, from
   * a call that does not wait for it.
   *
   * A verification round, the complete suite and the close each outlast an
   * engine's tool timeout, so none of them may run inside the call that
   * starts them. The job is started detached, its record goes on `run.json`,
   * and the phase is re-entered later: in pull mode by the engine's next
   * `dabbler session next`, in push mode by this loop's own poll, which is
   * free to sit here because nothing is timing it. One mechanism, two
   * cadences.
   *
   * The verb is spawned rather than called: it is the same code either way
   * (`selfArgv` re-enters this router), and a spawned verb can be waited on
   * from a process that has already exited.
   */
  private async longWork(options: {
    readonly name: string;
    readonly argv: readonly string[];
    readonly retryAfterSeconds: number;
    readonly stopKind: StopKind;
    /** How long this work usually takes here, where the record can say. */
    readonly usualSeconds?: number | null;
  }): Promise<number> {
    const usual = options.usualSeconds ?? null;
    const begin = (): Job => ({
      ...startJob(this.repoRoot, this.sessionNumber, {
        name: options.name,
        argv: options.argv,
        retryAfterSeconds: options.retryAfterSeconds,
      }),
      ...(usual === null ? {} : { usual_seconds: usual }),
    });
    // A job outstanding under ANOTHER name is one of two very different
    // things, and sessions 78 and 81 paid for conflating them. Still
    // RUNNING: this call site is behind the walk that started it -- a
    // re-entered phase walks its suites in order, and a site reached while
    // a later one's job runs already finished; EXIT_OK, as always. Already
    // EXITED: that is stale cross-phase state -- an uncollected
    // verification job after an adjudication settled the phase by terminal
    // row -- and treating it as "this site finished" fake-greened
    // run-of-record and the close, twice. Stale is collected, logged and
    // cleared, and this call site starts its own work.
    if (this.run.job !== null && this.run.job !== undefined && this.run.job.name !== options.name) {
      const stale = this.run.job;
      if (staleJobDisposition(stale.name, options.name, pollJob(this.repoRoot, stale).state) === "behind") {
        return EXIT_OK;
      }
      this.run = { ...this.run, job: null };
      this.save();
      this.log("job-finished-stale", { name: stale.name, log: stale.log });
      appendSupervision(this.repoRoot, this.sessionNumber, {
        event: "stale-job-collected",
        name: stale.name,
        collected_by: options.name,
      });
    }
    let job: Job | null = this.run.job ?? null;
    if (job === null) {
      job = begin();
      this.run = { ...this.run, job };
      this.markProgress();
      this.save();
      this.log("job-started", {
        name: job.name,
        pid: job.pid,
        log: job.log,
        ...(usual === null ? {} : { usual: clockSpan(usual * 1000) }),
      });
    }
    // What this job is given before it is overdue, and when that falls.
    // Read once per entry into this site rather than once per poll: the
    // history it comes from does not change while the job runs.
    const deadlineSeconds = jobDeadlineSeconds(jobDurations(this.repoRoot, options.name), options.name);
    let deadlineAt = Date.parse(job.started_at) + deadlineSeconds * 1000;
    // Whether THIS job is already the one retry a deadline buys. Off the
    // record rather than a local, because under the pull the process that
    // retried is never the process that meets the second deadline.
    let retried = jobIsADeadlineRetry(this.repoRoot, this.sessionNumber, job);
    // The wait is the job's now. Written once per job and not once per call:
    // under the pull every `next` re-enters this site on the same job, and a
    // `since` that restarted there would read as a job that never ages.
    if (this.run.waiting?.owner !== "job" || this.run.waiting.for !== job.name) {
      this.setWaiting("job", job.name, new Date(deadlineAt).toISOString());
    }
    const waitingSince = Date.now();
    for (;;) {
      const state = pollJob(this.repoRoot, job);
      if (state.state === "exited") {
        this.run = { ...this.run, job: null };
        this.markProgress();
        this.save();
        this.log("job-finished", { name: job.name, exit: state.exitCode, log: job.log });
        if (state.exitCode === null) {
          // No code means the verb was killed or never spawned; whatever it
          // forked before that may still be running, and the runner -- if
          // it is still there to be the root of that tree -- is ended.
          endJob(job);
          throw new Stop(
            options.stopKind,
            `${options.name} ended without an exit code; its log is ${job.log}`,
          );
        }
        return state.exitCode;
      }
      if (state.state === "vanished") {
        this.run = { ...this.run, job: null };
        this.save();
        throw new Stop(
          options.stopKind,
          `${options.name} vanished: nothing is running under pid ${job.pid} and it ` +
            `recorded no result. Its log is ${job.log}; re-run to start it again`,
        );
      }
      // Past its deadline: ended, started once more, and a stop only if the
      // second one is overdue too. A job polled for ever is a live
      // heartbeat over nothing owed, no stop and no notice, indefinitely --
      // and the loop cannot tell a job that is working from one that hung,
      // so the answer is a bound and never a judgment about which it was.
      const overdue = judgeJobDeadline(Date.now(), deadlineAt, retried);
      if (overdue !== "wait") {
        const ran = Math.trunc((Date.now() - Date.parse(job.started_at)) / 1000);
        endJob(job);
        if (overdue === "stop") {
          this.run = { ...this.run, job: null };
          this.save();
          throw new Stop(
            options.stopKind,
            `${options.name} passed its deadline of ${deadlineSeconds}s twice -- it ran ${ran}s ` +
              `this time -- and was ended both times; its log is ${job.log}`,
          );
        }
        this.log("job-overdue", { name: job.name, ran: `${ran}s`, deadline: `${deadlineSeconds}s`, retry: "once" });
        job = begin();
        this.run = { ...this.run, job };
        this.save();
        appendSupervision(this.repoRoot, this.sessionNumber, {
          event: JOB_DEADLINE_EXCEEDED,
          name: options.name,
          ran_seconds: ran,
          deadline_seconds: deadlineSeconds,
          restarted_at: job.started_at,
        });
        retried = true;
        deadlineAt = Date.parse(job.started_at) + deadlineSeconds * 1000;
        this.setWaiting("job", job.name, new Date(deadlineAt).toISOString());
        continue;
      }
      // A round or a suite still running for a session that was cancelled is
      // ended with the loop, rather than run to its end for nobody.
      this.refuseIfEnded();
      if (this.pull) {
        // Held open on the job rather than handed back at once: a job that
        // ends inside the bound costs the engine no sleep. A stop asked for
        // meanwhile is honoured here, and ends the job with the run.
        if (Date.now() - waitingSince < (this.options.waitInCallMs ?? 0)) {
          this.honourPendingStop();
          await new Promise((resolve) => setTimeout(resolve, JOB_POLL_MS));
          continue;
        }
        throw new Awaiting(
          this.issue(
            this.withPendingRequest({
              kind: "wait",
              retry_after_seconds: WAIT_RETRY_SECONDS,
              log: job.log,
              answer_command: () => this.nextCommand(),
            }),
          ),
        );
      }
      // The push waits here for as long as the job runs -- a verification
      // round, a whole suite -- and Stop Session is a person asking for the
      // machine back NOW. The pull honours a stop at this same point; under
      // the mailbox it used to wait for the phase boundary, which is the
      // end of the very job the person was asking to end. The stop ends the
      // job with the run, in the one place every Stop passes through.
      this.honourPendingStop();
      await new Promise((resolve) => setTimeout(resolve, JOB_POLL_MS));
    }
  }

  // --- verification ----------------------------------------------------------

  /**
   * The round past the cap still blocks: stop for the person with what the
   * reviewer holds. The ways on are the situation's, printed with the stop.
   */
  private capReviewedStop(): never {
    const latest = readRounds(this.repoRoot, this.sessionNumber).at(-1) as Row;
    const held = blockingFindings(latest)
      .map((finding) => String(finding["description"] ?? "").split("\n")[0])
      .join("; ");
    throw new Stop(
      "verification",
      `round ${String(latest["round"])} reviewed the fix made at the cap and still holds ` +
        `${blockingFindings(latest).length} blocking finding(s): ${held}`,
      "cap-reviewed",
    );
  }

  private async phaseVerify(): Promise<void> {
    // A session that changed nothing has nothing to review, test, land or
    // release, and `verify` refuses an empty change: sending it there is a
    // stop with no way forward. The close reads the same fact and passes its
    // evidence gates as no change.
    if (sessionChangedNothing(this.sessionsDir)) {
      this.log("no-change");
      this.setPhase("close");
      return;
    }
    // Two of the three reasons a further round cannot open are instructions
    // to ADVANCE, and both are answers the ledger already holds. A terminal
    // row stands, or the cap is reached over a clean round: `verify` would
    // refuse, in words that say "close the session", and the driver's next
    // move is the run of record. Asking first spends no job, and -- before
    // this -- a session whose run of record failed AFTER a clean at-cap
    // verification could never close at all: the fix cycles back through
    // preverify to here, and the refusal is the same one forever.
    //
    // The third, disputes at the cap, is still not the driver's to ANSWER
    // -- adjudication is a person routing findings to a third provider, and
    // the tie-break between a verifier and an engine is theirs. What the
    // driver does is put the question, in the place they answer questions,
    // and stop. It used to fall through to the job, which spawned a verb to
    // print a refusal the record already implied.
    const noRound = noRoundReason(
      this.repoRoot,
      this.sessionNumber,
      readRounds(this.repoRoot, this.sessionNumber),
      this.run.verification?.max_rounds || verificationRoundCap(this.config()),
    );
    if (noRound === NO_ROUND_TERMINAL || noRound === NO_ROUND_CAP_CLEAN) {
      // With one condition, which `verify`'s own message cannot state and
      // the close's own gate already answers: is this still the tree that
      // was reviewed? "There is nothing left to verify" is true of an
      // unmoved tree and false of a repaired one, and routing a repaired
      // tree onward would carry it to a close that refuses it later and
      // more confusingly. The gate is ASKED rather than restated -- there
      // is one rule for "is the tree the verified one" and it lives there.
      const [clean, why] = checkVerificationClean(this.sessionsDir);
      if (clean) {
        // A fix no reviewer read is never called settled: it is said as
        // what it is, in the events and the terminal that read them.
        const standing = latestRound(this.repoRoot, this.sessionNumber);
        if (noRound === NO_ROUND_TERMINAL && standing?.["type"] === ROW_REMEDIATED_AT_CAP) {
          this.log("verification-unreviewed", { reason: "ended at the cap, unreviewed" });
        } else if (noRound === NO_ROUND_TERMINAL && standing?.["type"] === ROW_PERSON_REVIEW) {
          // A person's review is said as theirs, with their name, never as a
          // round the loop settled.
          this.log("verification-reviewed", { by: String(standing["reviewed_by"]) });
        } else {
          this.log("verification-settled", { reason: noRound });
        }
        this.setPhase("run-of-record");
        return;
      }
      // The verb named here is `verify reopen`, not `plan amend
      // --max-rounds`. The amendment moves the cap and is answered only
      // BEFORE the cap is reached: once a terminal row stands, it is read
      // ahead of the cap and a raised number changes nothing. Session 137 was sent here, took that advice, had
      // it accepted and recorded, and did not move.
      throw new Stop(
        "verification",
        `no further verification round may open (${noRound}), and this is not the ` +
          `tree that was verified: ${why} A cap terminal is a spent round budget ` +
          "rather than a judgment, so an operator may buy the review this change " +
          'has not had: `dabbler verify reopen --rounds 1 --reason "<why>"`, ' +
          "which is recorded as the decision to spend another round that it is. " +
          "Putting the tree back is the other answer.",
        "cap-terminal-tree-moved",
      );
    }
    if (noRound === NO_ROUND_CAP_REVIEWED) this.capReviewedStop();
    // Rounds bought past a round past the cap: its findings go to the author
    // first, because the next round reviews the answer to them.
    const latest = latestRound(this.repoRoot, this.sessionNumber);
    if (
      noRound === null &&
      latest?.["phase"] === PHASE_CAP_REVIEW &&
      latest["blocking"] === true &&
      !answeredNothing(latest) &&
      readDispositions(this.repoRoot, this.sessionNumber)?.round !== Number(latest["round"])
    ) {
      this.setPhase("dispositions");
      return;
    }
    if (noRound === NO_ROUND_CAP_DISPUTED) {
      // Asked before anything is spawned, because the answer is on the
      // record already and the job would only re-read it to print a
      // refusal. The question goes where the operator answers questions,
      // carrying what they need to answer it, and the stop that follows
      // offers the same ways on. Nothing here judges the dispute.
      const rounds = readRounds(this.repoRoot, this.sessionNumber);
      const latest = rounds[rounds.length - 1] as Row;
      throw new Stop(
        "verification",
        capDisputedRefusal(
          this.sessionsDir,
          this.run.verification?.max_rounds || verificationRoundCap(this.config()),
          latest["round"],
        ),
        "cap-disputed",
        disputedFindingsBrief(latest, readDisputes(this.repoRoot, this.sessionNumber)),
      );
    }
    const code = await this.longWork({
      name: "verification",
      argv: [
        ...selfArgv(),
        "verify",
        "--sessions-dir",
        this.sessionsDir,
        // Off the run, not off this call: the call that reaches this phase
        // is rarely the one the person typed the flags on.
        ...(this.run.verification?.max_rounds != null
          ? ["--max-rounds", String(this.run.verification.max_rounds)]
          : []),
        ...(this.run.verification?.transport
          ? ["--transport", this.run.verification.transport]
          : []),
      ],
      retryAfterSeconds: VERIFY_RETRY_SECONDS,
      stopKind: "verification",
    });
    if (code === VERIFY_OK) {
      this.log("verification-passed");
      this.setPhase("run-of-record");
      return;
    }
    if (code === EXIT_BLOCKING) {
      // The loop's own word for the round that did not pass. Without it the
      // only thing the channel says here is `phase phase=dispositions`, which
      // reads exactly like `phase phase=steps` -- the worst outcome a session
      // has, in the colour of ordinary progress. The verb's own verdict line
      // is above this one, and it is the verb's; this is the driver's.
      this.log("verification-blocking");
      // The round past the cap sends nothing back: its findings are a
      // person's to answer, never the engine's to dispose of.
      if (
        noRoundReason(
          this.repoRoot,
          this.sessionNumber,
          readRounds(this.repoRoot, this.sessionNumber),
          this.run.verification?.max_rounds || verificationRoundCap(this.config()),
        ) === NO_ROUND_CAP_REVIEWED
      ) {
        this.capReviewedStop();
      }
      this.setPhase("dispositions");
      return;
    }
    // Neither passed nor found anything: verify REFUSED, and its reason is
    // in the log it just wrote. Reading it is the whole of what follows --
    // a refusal the driver can answer, and a stop that says which refusal
    // it was.
    const reason = refusalFirst(jobLogTail(this.repoRoot, this.sessionNumber, "verification"));

    // An account with no funds is a wait, not a failure: the stop carries
    // verify's own "waiting for funds" line first, and the resume re-enters
    // this phase and makes the same call once the account is funded.
    if (code === EXIT_FUNDS) {
      throw new Stop("funds", reason || "waiting for funds: the reviewer's account has no balance left");
    }

    // A red required control is the author's, as a red run of record is: no
    // reviewer was asked, and the round is asked again after the fix.
    if (code === EXIT_RED_CONTROLS) {
      const lastFix = readDriverEvents(this.repoRoot, this.sessionNumber)
        .filter((event) => event.event === "controls-red")
        .at(-1);
      const fixAsked = Array.isArray(lastFix?.fields?.["controls"])
        ? (lastFix.fields["controls"] as unknown[]).map(String)
        : [];
      const { ask, keys } = redControlsFix(
        readJsonl(factsPath(this.repoRoot), (row) => row),
        this.sessionNumber,
        fixAsked,
      );
      if (ask !== null) {
        this.log("controls-red", { controls: keys });
        await this.runSynthesisedStep(CONTROLS_FIX, ask, "preverify");
        return;
      }
    }

    // A reviewer that cannot be reached is said in the start's own sentence,
    // with the repair, rather than as a log tail or a model to choose.
    if (code !== EXIT_UNRESOLVED) {
      const unreachable = this.reviewerUnreachable();
      if (unreachable !== null) throw new Stop("verification", unreachable, "reviewer-unreachable");
    }

    // The stale-evidence heal that stood here went with the targeted
    // selection and the gate that demanded it; `verify` no longer refuses
    // over missing targeted evidence, so there is nothing left for the
    // loop to answer by re-entering preverify.

    // The cap, reached over findings that cannot be shown remediated. It is
    // terminal by construction and no re-run changes it: the findings and
    // what they cite are in the reason, and the next planning session is
    // where they are read. Said in its own words rather than as one more
    // refusal, because "run it again" is the one thing that will not work.
    if (code === EXIT_UNRESOLVED) {
      throw new Stop(
        "verification",
        "the round cap is reached and blocking findings cannot be shown " +
          `remediated; nothing lands but the record. ${reason}`,
        "cap-unresolved",
      );
    }

    // The provider could not be reached, which is not a round that failed
    // to produce a verdict: nothing was asked and nothing was written, the
    // tree is not the problem, and the move is to try again or to change
    // what is routed to -- neither of which is "put the round right".
    // `verify` says so with its own exit: EXIT_CALL_FAILED is the routed
    // call failing, and it is the one exit here that means exactly that.
    // EXIT_UNAVAILABLE is deliberately NOT read as reachability: three
    // unlike causes share it -- no candidate provider, evidence the round
    // could not use, and a truncated reply -- and naming it after one of
    // them would be the coarse-kind fault this session exists to fix, one
    // level down.
    if (code === EXIT_CALL_FAILED) {
      throw new Stop(
        "verification",
        `the verification call could not be completed (exit ${code}): ` +
          (reason || "it wrote no reason; its log is under the run's jobs directory"),
        "provider-unreachable",
      );
    }

    // A stop, and it says WHICH refusal: a red control and stale evidence
    // are different moves for a person, and one sentence for both hides
    // which one to make.
    throw new Stop(
      "verification",
      `dabbler verify refused (exit ${code}): ` +
        (reason || "it wrote no reason; its log is under the run's jobs directory"),
      "no-verdict",
    );
  }

  /** The start's refusal of the reviewing vehicle, asked again now; null where it is reachable or cannot be asked. */
  private reviewerUnreachable(): string | null {
    try {
      const author = resolveSessionOrchestratorIdentity(this.sessionsDir, this.sessionNumber);
      return reviewingVehicleRefusal(this.config(), this.repoRoot, author.effectiveProvider).refusal;
    } catch {
      // An identity or configuration that cannot be read is the round's own
      // refusal to report, and it already has one.
      return null;
    }
  }

  private async phaseDispositions(): Promise<void> {
    const round = latestRound(this.repoRoot, this.sessionNumber);
    // A round whose reviewer answered nothing holds no finding to dispose of:
    // the next round is the whole review it never was.
    if (round === null || round["blocking"] !== true || answeredNothing(round)) {
      this.setPhase("verify");
      return;
    }
    const roundNumber = Number(round["round"]);
    const findings = Array.isArray(round["findings"]) ? (round["findings"] as Row[]) : [];
    let set = readDispositions(this.repoRoot, this.sessionNumber);
    if (set !== null && set.round !== roundNumber) set = null;
    if (set !== null) {
      this.answerTaken(
        { seq: set.seq, round: roundNumber, dispositions: set.dispositions.length },
        `judging the dispositions of round ${roundNumber}`,
      );
    }

    // A stored answer is judged like a new one: a loop resumed after a
    // refusal would otherwise record the same refused dispute again.
    const refusalsOf = (answer: DriverDisposition): string[] =>
      dispositionRefusals(
        this.repoRoot,
        answer,
        findings,
        readRounds(this.repoRoot, this.sessionNumber),
        readJudgments(this.repoRoot, this.sessionNumber),
      );
    let refusals: string[] = set === null ? [] : refusalsOf(set);
    // A set the ledger has already judged still owes its disputes: they are
    // written before it is acted on, and what the ledger refuses refuses
    // the answer.
    if (set !== null && refusals.length === 0) refusals = this.recordDisputesOf(set, roundNumber);
    if (refusals.length > 0) set = null;
    while (set === null) {
      const instruction = await this.converse({
        kind: "rejection",
        round: roundNumber,
        ask: dispositionAsk(roundNumber, this.sessionNumber),
        reasons: [
          ...findings.map((finding, index) => describeFinding(index, finding)),
          ...refusals,
        ],
        answer_schema: DISPOSITION_SCHEMA,
        answer_command: this.answerCommand("file"),
      });
      const answered = readDispositions(this.repoRoot, this.sessionNumber);
      refusals = [];
      if (answered === null || answered.round !== roundNumber || answered.seq !== instruction.seq) {
        refusals.push(
          `no disposition of round ${roundNumber} answered instruction ${instruction.seq}; ` +
            `the answer is \`${instruction.answer_command}\``,
        );
      } else {
        this.answerTaken(
          { seq: instruction.seq, round: roundNumber, dispositions: answered.dispositions.length },
          `judging the dispositions of round ${roundNumber}`,
        );
        refusals.push(...refusalsOf(answered));
        // The disputes this set implies are written HERE, before it is
        // accepted: one the ledger refuses refuses the answer with it.
        if (refusals.length === 0) refusals.push(...this.recordDisputesOf(answered, roundNumber));
        if (refusals.length === 0) set = answered;
      }
      if (set !== null) break;
      this.setRejections(this.rejections + 1);
      this.log("dispositions-rejected", { seq: instruction.seq, rejection: this.rejections, reasons: refusals });
      if (this.rejections >= MAX_REJECTIONS) {
        throw new Stop(
          "rejected-thrice",
          `round ${roundNumber}'s findings were not dispositioned after ${MAX_REJECTIONS} instructions`,
        );
      }
    }
    this.setRejections(0);
    this.log("dispositions-accepted", dispositionsAcceptedFields(set));

    // A dispute sent to judgment -- one the reviewer kept after its second
    // look, or one the author asked about -- is judged now, below the cap,
    // by the Auxiliary Reviewer. At the cap the cap's own stop follows and
    // offers the adjudication anyway.
    const unanswered = requestedUnjudged(
      round,
      readDisputes(this.repoRoot, this.sessionNumber),
      readJudgments(this.repoRoot, this.sessionNumber),
    );
    const cap = effectiveCap(
      this.repoRoot,
      this.sessionNumber,
      this.run.verification?.max_rounds || verificationRoundCap(this.config()),
    );
    if (unanswered.length > 0 && roundNumber < cap) await this.judgeNow(round, unanswered, cap);
    const upheld = upheldByJudgment(round, readJudgments(this.repoRoot, this.sessionNumber));
    this.setPhase(set.dispositions.some((entry) => entry.action === "fix") || upheld.length > 0 ? "fix" : "verify");
  }

  /**
   * Write the disputes a disposition set implies, and hand back whatever
   * the ledger refused.
   *
   * A rejection the ledger will not take is not the framework's to stop on.
   * The author wrote the grounds and can write them again, so the refusal
   * goes back as a refusal of THIS answer -- in the refusing verb's own
   * words, which is what says how to fix it -- rather than a stop that is
   * written after the answer was accepted and therefore returns unchanged
   * on every restart, with nobody able to clear it.
   */
  private recordDisputesOf(set: DriverDisposition, roundNumber: number): string[] {
    const rounds = readRounds(this.repoRoot, this.sessionNumber);
    const judged = judgedWhenKept(
      set,
      rounds,
      readDisputes(this.repoRoot, this.sessionNumber),
      readJudgments(this.repoRoot, this.sessionNumber),
    );
    const written = recordDisputesFor(this.sessionsDir, this.repoRoot, this.sessionNumber, judged, roundNumber);
    for (const finding of written.recorded) {
      this.log("dispute-recorded", { round: roundNumber, finding });
    }
    return [...written.refusals];
  }

  /**
   * The Auxiliary Reviewer judges `asked`, the disputes of `round` sent to
   * judgment: the one call `dabbler verify adjudicate` makes, and its rows
   * are the ones that call writes. Where the call cannot be made the session
   * stops for a person, who has the same three ways on as ever.
   */
  private async judgeNow(round: Row, asked: readonly Row[], cap: number): Promise<void> {
    const roundNumber = Number(round["round"]);
    const roundFindings = Array.isArray(round["findings"]) ? (round["findings"] as Row[]) : [];
    const persons = this.planChangeFindings(asked.map((row) => roundFindings[Number(row["finding_index"])] ?? {}));
    const findings = asked.map((row) => Number(row["finding_index"])).filter((_index, at) => !persons.includes(at));
    const stop = (why: string, standing: readonly Row[]): Stop =>
      new Stop(
        "verification",
        `${standing.length} disputed finding(s) of round ${roundNumber} are to be judged before the round cap, ` +
          `and a person is needed: ${why}`,
        "judgment-requested",
        disputedFindingsBrief(round, standing),
      );
    if (findings.length > 0) {
      this.log("judgment-asked", { round: roundNumber, findings });
      let exit: number;
      try {
        exit = await runAdjudication(this.sessionsDir, {
          maxRounds: cap,
          transport: this.run.verification?.transport ?? null,
          dispatch: auxiliaryDispatch,
          only: findings,
        });
      } catch (error) {
        if (!(error instanceof FundsError)) throw error;
        throw stop(`the account that pays for the Auxiliary Reviewer has no funds: ${error.message}`, asked);
      }
      if (exit === EXIT_UNAVAILABLE) {
        throw stop("no third vendor, neither the author's nor a reviewer's, is reachable on this machine", asked);
      }
      if (exit !== VERIFY_OK) throw stop(`the call to the Auxiliary Reviewer failed (exit ${exit})`, asked);
      const given = readJudgments(this.repoRoot, this.sessionNumber).filter(
        (row) => Number(row["round"]) === roundNumber && findings.includes(Number(row["finding_index"])),
      );
      this.log("judgment-given", {
        round: roundNumber,
        by: given.map((row) => String(row["by"])).find(Boolean) ?? null,
        outcomes: given.map((row) => ({ finding: row["finding_index"], outcome: row["outcome"], reasons: row["reasons"] })),
      });
    }
    if (persons.length > 0) {
      throw stop(
        "the finding reports that this session's plan section changed during the session, and only a person " +
          "knows whether they approved the change",
        persons.map((at) => asked[at] as Row),
      );
    }
  }

  /**
   * Which of `findings` (by position) report a change to this session's
   * plan section: the section differs from the one committed at the start,
   * and the finding cites the session plan, as the round was told to.
   */
  private planChangeFindings(findings: readonly Row[]): number[] {
    const start = startPlanText(this.repoRoot, this.sessionsDir, this.sessionNumber);
    let now: string | null;
    try {
      now = planSection(readFileSync(join(this.sessionsDir, SESSION_PLAN_FILENAME), "utf8"), this.sessionNumber);
    } catch {
      now = null;
    }
    if (start === null || planSection(start, this.sessionNumber) === now) return [];
    const planPath = repoRelativePath(this.repoRoot, join(this.sessionsDir, SESSION_PLAN_FILENAME));
    return findings.flatMap((finding, at) => {
      const cited = Array.isArray(finding["evidencePaths"]) ? (finding["evidencePaths"] as unknown[]) : [];
      const citesPlan = cited
        .map((path) => String(path).replace(/\\/g, "/"))
        .some((path) => path === planPath || path.startsWith(`${planPath}:`));
      return citesPlan ? [at] : [];
    });
  }

  private async phaseFix(): Promise<void> {
    const round = latestRound(this.repoRoot, this.sessionNumber);
    const set = readDispositions(this.repoRoot, this.sessionNumber);
    if (round === null || set === null || set.round !== Number(round["round"])) {
      this.setPhase("dispositions");
      return;
    }
    const roundNumber = Number(round["round"]);
    const findings = Array.isArray(round["findings"]) ? (round["findings"] as Row[]) : [];
    const fixes = set.dispositions.filter((entry) => entry.action === "fix").map((entry) => entry.finding_index);
    const chosen = fixes.map((index) => describeFinding(index, findings[index] ?? {}));
    const upheld = upheldByJudgment(round, readJudgments(this.repoRoot, this.sessionNumber))
      .filter((index) => !fixes.includes(index))
      .map((index) => describeFinding(index, findings[index] ?? {}));
    const owed = [
      ...(chosen.length === 0
        ? []
        : [
            `Verification round ${roundNumber} found the following, and you chose to fix each ` +
              "of them:\n" +
              chosen.map((line) => `  ${line}`).join("\n"),
          ]),
      ...(upheld.length === 0
        ? []
        : [
            `You disputed the following finding(s) of round ${roundNumber}, and the judgment a ` +
              "person agreed to UPHELD each: each is owed as a fix, and may not be disputed again:\n" +
              upheld.map((line) => `  ${line}`).join("\n"),
          ]),
    ];
    await this.runStep({
      id: `fix-round-${roundNumber}`,
      ask:
        owed.join("\n\n") +
        "\n\nMake the fixes. The framework will run every step's checks and another " +
        "verification round on what you changed; the complete suite follows as the run of record. " +
        `A check that your fix outgrows is not fought. ${ACCEPTED_CHECK_WAYS}`,
      files: [],
      checks: this.allPlanChecks(),
      fromPlan: false,
    });
    // Spent. The next pass through dispositions asks the engine rather than
    // re-acting on an answer it has already used -- which is what turned a
    // cap that wrote no round into a loop.
    clearDispositions(this.repoRoot, this.sessionNumber);
    this.setPhase("preverify");
  }

  // --- the run of record, the landing, the close -----------------------------

  /**
   * The complete suites, one job each, against the verified tree.
   *
   * The walk restarts at the first suite on every invocation, and under the
   * pull every invocation is a fresh process -- so it has to know which
   * suites it has already run, and it knows that from the record rather
   * than from which job happens to be standing. A suite that already holds
   * a green `final-full` record bound to the tree in hand is done: the same
   * fact the close gate reads, asked here first. Without it a second
   * expensive suite livelocked this phase on its own tail (session 92): the
   * first site always found the second suite's exited job, read it as a
   * cross-phase leftover, discarded it and ran the first suite again, so
   * the second suite's completion could never be collected by the site
   * that owned it. Deterministic, and invisible while a repository had one
   * suite.
   */
  private async phaseRunOfRecord(): Promise<void> {
    // Every expensive suite runs, against the verified tree.
    const suites = this.expensiveSuites();
    // Said, rather than left to a gate's N/A: a reader of the record could
    // not otherwise tell a suite that was skipped from one that was green.
    if (suites.length === 0) {
      // The close's own question, asked before the land: refused there, the
      // verified tree is already pushed and no exit leaves it verified.
      const declared = judgeSuiteDeclaration(loadSuitesChecked(this.config()), codeEcosystems(this.repoRoot));
      if (declared !== null && !declared[0]) {
        this.log("run-of-record-undeclared", { reason: declared[1] });
        await this.runSynthesisedStep(
          RUN_OF_RECORD_FIX,
          `The run of record has nothing to run: ${declared[1]}. The framework will run ` +
            "every step's checks, verification and the suite again.",
          "preverify",
        );
        return;
      }
      this.log("run-of-record-none", { reason: "no suite declared; nothing to run" });
    }
    const records = readRecords(this.repoRoot);
    const sessionSeconds = closedSessionSeconds(readSessionState(this.sessionsDir));
    // The run of record stops at the first red suite, so a waiver of that
    // stop covers a suite whose successors never ran: it is left red and
    // stepped over, and they run. The land holds them to green, as ever.
    const waivedRuns = this.waivedRuns(records);
    for (const suite of suites) {
      const jobName = `run of record: ${suite.name}`;
      // Whole, or the tests the session's changes select: the same rule the
      // close's freshness gate and the land read.
      const owed = runsWholeAtClose(suite, records, sessionSeconds, this.sessionNumber);
      const stage = owed.whole ? STAGE_FINAL_FULL : STAGE_FINAL_TARGETED;
      const latest = records.filter((row) => row.suite === suite.name && row.stage === stage).at(-1);
      if (latest !== undefined && isWaivedRun(suite.name, latest, waivedRuns)) {
        this.log("run-of-record-waived", { suite: suite.name, outcome: latest.outcome });
        continue;
      }
      const standing = evaluateFreshness(this.sessionsDir, null, [suite], {
        repoRoot: this.repoRoot,
      }).find((verdict) => verdict.suite === suite.name);
      // The record is written by the verb as it finishes, a moment before
      // its runner exits, so this suite's own job can still stand on the
      // run beside a green record. It is collected here, by the site that
      // owns it; stepped over, the close would find it and read it as a
      // cross-phase leftover. One still running is waited on below.
      const own = this.run.job?.name === jobName ? this.run.job : null;
      const polled = own === null ? null : pollJob(this.repoRoot, own);
      if (standing?.passed && (polled === null || polled.state === "exited")) {
        if (own !== null && polled !== null && polled.state === "exited") {
          this.run = { ...this.run, job: null };
          this.save();
          this.log("job-finished", { name: own.name, exit: polled.exitCode, log: own.log });
        }
        this.log("run-of-record-standing", { suite: suite.name, reason: standing.reason });
        continue;
      }
      this.log("run-of-record", { suite: suite.name, stage, why: owed.reason, command: suite.command });
      const code = await this.longWork({
        name: jobName,
        argv: [
          ...selfArgv(),
          "test-evidence",
          "run",
          "--sessions-dir",
          this.sessionsDir,
          "--suite",
          suite.name,
          "--stage",
          stage,
        ],
        retryAfterSeconds: suiteRetrySeconds(readRecords(this.repoRoot), suite.name),
        stopKind: "tests",
        usualSeconds: usualSuiteSeconds(records, suite.name, stage),
      });
      // A suite that wrote into the tree is said here, at the suite, before
      // the next one runs or a round is spent: otherwise the land finds the
      // files, goes back to verification, and the next run writes more.
      if (code === EXIT_OK || code === 1) {
        const ran = readRecords(this.repoRoot).filter((row) => row.suite === suite.name && row.stage === stage).at(-1);
        const wrote = ran?.wrote ?? [];
        if (wrote.length > 0) {
          this.log("run-of-record-wrote", { suite: suite.name, files: wrote });
          throw new Stop(
            "tests",
            `the ${suite.name} suite left files in the working tree that were not there when it started: ` +
              `${wrote.join(", ")}. Point the suite's output outside the tree or at a path git ignores, ` +
              "or name the files as the session's work; then continue",
          );
        }
      }
      if (code === EXIT_OK) continue;
      if (code !== 1) {
        throw new Stop("tests", `the run of record for ${suite.name} could not be recorded (exit ${code})`);
      }
      // A suite the close does not demand green: its red record stands as
      // the run of record, and the walk goes on. A release still demands it.
      if (!suiteRequiredForClose(suite)) {
        this.log("run-of-record-red-not-required", {
          suite: suite.name,
          command: suite.command,
          log: repoRelativePath(this.repoRoot, jobLogPath(this.repoRoot, this.sessionNumber, jobName)),
        });
        continue;
      }
      this.log("tests-failed", { command: suite.command });
      const failed = readRecords(this.repoRoot).filter((row) => row.suite === suite.name && row.stage === stage).at(-1);
      await this.runSynthesisedStep(
        RUN_OF_RECORD_FIX,
        `The run of record failed: \`${failed?.command || suite.command}\`, the ` +
          `${owed.whole ? "complete" : "targeted"} ${suite.name} suite ` +
          "against the verified tree. Fix the cause. The framework will run every step's " +
          "checks, verification and the suite again. Answer with no change only where the " +
          "cause is outside the tree -- a flaky test, a process holding a lock -- and the " +
          "suite runs again without a verification round; the second no-change answer in a " +
          "row stops the run instead.",
        "preverify",
      );
      return;
    }
    this.setPhase("land");
  }

  /**
   * Whether this repository declares the candidate gate: `release.gate:
   * candidate` in `dabbler.yaml`. Read raw and defensively -- an absent or
   * unreadable declaration is today's direct land, so nothing changes under
   * anyone silently.
   */
  private gateIsCandidate(): boolean {
    try {
      const text = readFileSync(join(this.repoRoot, "dabbler.yaml"), "utf8");
      const match = /^release:\s*$[\s\S]*?^\s+gate:\s*candidate\s*$/m.exec(text);
      return match !== null;
    } catch {
      return false;
    }
  }

  /**
   * What the land judges: the suites it owes with their latest run of
   * record and their surfaces now, the whole tree now, the paths that moved
   * since the verified tree.
   */
  private landFacts(): LandFacts {
    const loaded = checkedSuites(this.config());
    const owed = loaded.suites.filter((suite) => suite.expensive && suiteRequiredForClose(suite));
    const runs = readRecords(this.repoRoot);
    const sessionSeconds = closedSessionSeconds(readSessionState(this.sessionsDir));
    const suites: LandSuiteFact[] = owed.map((suite) => {
      const stage = runsWholeAtClose(suite, runs, sessionSeconds, this.sessionNumber).whole
        ? STAGE_FINAL_FULL
        : STAGE_FINAL_TARGETED;
      const latest = runs.filter((row) => row.suite === suite.name && row.stage === stage).at(-1);
      return {
        name: suite.name,
        latest:
          latest === undefined
            ? null
            : {
                outcome: latest.outcome,
                treeDigest: latest.treeDigest,
                surfaceDigest: latest.surfaceDigest,
                recordedAt: latest.recordedAt,
              },
        surfaceNow: surfaceDigest(this.repoRoot, suite.covers, { sessionsDir: this.sessionsDir }),
      };
    });
    // A standing waiver holds the land to the tree the person let through:
    // a verification's to that tree rather than the round's, a red run of
    // record by leaving its suite's runs red and unheld. One that no longer
    // stands -- the tree moved since -- is no waiver here.
    const verification = standingWaivers(this.sessionsDir)
      .map(({ row }) => row)
      .find((row) => (row["stop"] as Row)["kind"] === "verification");
    return {
      treeNow: treeDigest(this.repoRoot, { sessionsDir: this.sessionsDir }),
      suites: suitesTheLandHolds(suites, this.waivedRuns(runs)),
      moved: this.movedSinceVerified(typeof verification?.["tree"] === "string" ? verification["tree"] : null),
    };
  }

  /** The red runs of record this session's standing waivers of tests stops let through. */
  private waivedRuns(records: readonly TestRunRecord[]): WaivedRun[] {
    const stopsAt = standingWaivers(this.sessionsDir)
      .map(({ row }) => row["stop"] as Row)
      .filter((stop) => stop["kind"] === "tests")
      .map((stop) => String(stop["at"]));
    if (stopsAt.length === 0) return [];
    return waivedRedRuns(records, stopsAt, treeDigest(this.repoRoot, { sessionsDir: this.sessionsDir }));
  }

  /**
   * The paths that moved since the tree the latest round verified -- or the
   * tree a person's waiver of the verification let through -- the session's
   * bookkeeping left out; null when neither names a tree or the diff could
   * not be taken.
   */
  private movedSinceVerified(letThrough: string | null = null): string[] | null {
    const round = latestRound(this.repoRoot, this.sessionNumber);
    const verifiedTree = letThrough ?? (typeof round?.["completion_tree"] === "string" ? round["completion_tree"] : null);
    if (verifiedTree === null) return null;
    const now = snapshotWorktreeTree(this.repoRoot);
    if (now === null) return null;
    const diff = changedPathsBetween(this.repoRoot, verifiedTree, now);
    return diff === null ? null : stepChangedPaths(diff, repoRelativePath(this.repoRoot, this.sessionsDir));
  }

  private phaseLand(): void {
    const rows = readSessionState(this.sessionsDir)?.["sessions"];
    const row = (Array.isArray(rows) ? rows : []).find(
      (entry): entry is Record<string, unknown> =>
        typeof entry === "object" && entry !== null && (entry as Record<string, unknown>)["number"] === this.sessionNumber,
    );
    const message = landCommitMessage(
      this.sessionNumber,
      typeof row?.["title"] === "string" ? (row["title"] as string) : null,
      this.requirePlan().task,
      typeof row?.["refs"] === "string" ? (row["refs"] as string) : null,
    );
    // Tested bytes are the landed bytes, and verified bytes too: judged
    // before anything is added or committed, and refused by name -- the
    // paths that moved, and the suite whose run the tree moved after.
    const refusal = judgeLandReadiness(this.landFacts());
    if (refusal !== null) {
      // A path no round saw goes back to verification, which is followed by
      // the run of record; a tree a round saw but the suite did not is a
      // suite to run again rather than a person to fetch. Bounded like every
      // rewind -- the same refusal twice is a loop.
      this.rewindOrStop(
        refusal.rewindTo,
        `land: ${refusal.reason}`,
        "land",
        `the tree is not the tree that was verified and tested: ${refusal.reason}`,
      );
      return;
    }
    // Read again at the last moment before each act that cannot be taken
    // back: a cancelled session's work is never added, committed or pushed.
    this.refuseIfEnded();
    // A commit runs the repository's hooks and a push waits on the network:
    // each is said as it starts, so neither is a silence in the land.
    this.log("committing", { subject: message.subject });
    runGit(this.repoRoot, ["add", "-A", "--", "."]);
    // Two `-m`s: git joins them with the blank line a subject and a body
    // are separated by, and quotes nothing on the way.
    const committed = runGit(this.repoRoot, ["commit", "-m", message.subject, "-m", message.body]);
    if (committed.code !== 0) {
      // git says "nothing to commit" on stdout and exits 1; that is a session
      // whose work is already committed, which is not a failure to land.
      const output = `${committed.stdout}\n${committed.stderr}`.toLowerCase();
      if (!output.includes("nothing to commit")) {
        throw new Stop("land", `git commit failed: ${tail(committed.stderr || committed.stdout, 300)}`);
      }
    }
    this.refuseIfEnded();
    if (!existsSync(join(this.repoRoot, ".dabbler", "local-only"))) {
      // Asked before the push rather than read out of its failure. git
      // answers a repository with no remote with `fatal: No configuration
      // push destination`, and that is two wrong words in one line: nothing
      // was fatal -- the commit landed and the session is intact -- and the
      // problem is not a missing configuration but a repository nobody has
      // given anywhere to push to, which is the ordinary state of a
      // repository on its first day. A session stopped by it should be told
      // what to do, not handed git's diagnosis of its own internals.
      const remotes = runGit(this.repoRoot, ["remote"]);
      if (remotes.code !== 0 || remotes.stdout.trim() === "") {
        throw new Stop(
          "land",
          "this repository has no remote, so there is nowhere to push. The " +
            "commit landed and nothing is lost. Either add a remote (`git " +
            "remote add origin <url>` and push once to set the upstream), " +
            "or say the repository is local by creating the empty file " +
            "`.dabbler/local-only`, which makes the land commit and stop " +
            "there.",
        );
      }
      if (this.gateIsCandidate()) {
        // The merge gate: master only moves to a full-check-green exact
        // SHA, so the land pushes candidate/s<N> at the tested SHA and the
        // gate workflow fast-forwards master on green. The receipt is the
        // record the delegation stands on.
        const trunkRead = candidateTrunk(this.repoRoot);
        if (trunkRead.trunk === null) {
          throw new Stop("land", `no candidate can be pushed: ${trunkRead.refusal}`);
        }
        const trunk = trunkRead.trunk;
        const tested = runGit(this.repoRoot, ["rev-parse", "HEAD"]).stdout;
        const base = runGit(this.repoRoot, ["rev-parse", `origin/${trunk}`]).stdout;
        const branch = `candidate/s${this.sessionNumber}`;
        this.log("pushing", { branch });
        const pushed = runGit(this.repoRoot, ["push", "origin", `HEAD:refs/heads/${branch}`]);
        if (pushed.code !== 0) {
          throw new Stop("land", `the candidate push was refused: ${tail(pushed.stderr, 300)}`);
        }
        const receipt = {
          mode: "candidate",
          branch,
          trunk,
          base_sha: base,
          tested_sha: tested,
          executor: "ci",
          pushed_at: nowIso(),
          landed_sha: tested,
        };
        const receiptPath = join(
          this.repoRoot, ".dabbler", "runs", `s${this.sessionNumber}`, "driver", "gate-receipt.json",
        );
        mkdirSync(dirname(receiptPath), { recursive: true });
        writeFileSync(receiptPath, `${JSON.stringify(receipt, null, 2)}\n`, "utf8");
        this.log("candidate-pushed", { branch, tested: tested.slice(0, 12) });
        this.setPhase("gate-wait");
        return;
      }
      this.log("pushing");
      pushLanded(this.repoRoot);
    }
    const local = localGateReceipt(this.repoRoot);
    if (local.receipt === null) {
      throw new Stop("land", `no gate receipt can be written: ${local.refusal}`);
    }
    const localReceipt = {
      ...local.receipt,
      landed_sha: local.receipt["tested_sha"],
    };
    const localReceiptPath = join(
      this.repoRoot, ".dabbler", "runs", `s${this.sessionNumber}`, "driver", "gate-receipt.json",
    );
    mkdirSync(dirname(localReceiptPath), { recursive: true });
    writeFileSync(localReceiptPath, `${JSON.stringify(localReceipt, null, 2)}\n`, "utf8");
    this.log("landed", landedFields(this.repoRoot));
    this.setPhase("publish");
  }

  /**
   * Wait for the gate to move the trunk to the tested SHA, then act on it.
   *
   * The poll is git-only -- `merge-base --is-ancestor tested origin/<trunk>`
   * needs no CI vendor's API -- so the same wait works against any host the
   * gate workflow runs on. Green pulls the trunk forward and the lifecycle
   * proceeds; a poll that runs out says where to look and stops, which
   * routes the red run's failures into remediation the way every stop does.
   */
  private async phaseGateWait(): Promise<void> {
    const receiptPath = join(
      this.repoRoot, ".dabbler", "runs", `s${this.sessionNumber}`, "driver", "gate-receipt.json",
    );
    const receipt = JSON.parse(readFileSync(receiptPath, "utf8")) as {
      tested_sha: string;
      trunk?: string;
    };
    // The receipt names the trunk it was pushed against; a receipt written
    // before it did is read the way it was written, from HEAD.
    const trunk = receipt.trunk ?? candidateTrunk(this.repoRoot).trunk;
    if (trunk === null) {
      throw new Stop("land", "the candidate gate has no trunk to watch: HEAD is detached");
    }
    const script =
      "const {execFileSync}=require('node:child_process');" +
      "const sha=process.argv[1];const trunk=process.argv[2];const until=Date.now()+25*60*1000;" +
      "const tick=()=>{try{execFileSync('git',['fetch','origin',trunk],{stdio:'ignore'});" +
      "execFileSync('git',['merge-base','--is-ancestor',sha,'origin/'+trunk],{stdio:'ignore'});" +
      "process.exit(0);}catch{}" +
      "if(Date.now()>until){console.error('the gate did not move '+trunk+' to '+sha+' in 25 minutes; read the candidate-gate run');process.exit(3);}" +
      "setTimeout(tick,30000);};tick();";
    const code = await this.longWork({
      name: "candidate gate",
      argv: [process.execPath, "-e", script, receipt.tested_sha, trunk],
      retryAfterSeconds: 60,
      stopKind: "land",
    });
    if (code !== EXIT_OK) {
      throw new Stop(
        "land",
        "the candidate gate did not go green; the run's failure list is the " +
          "remediation input, and the branch is still standing with it.",
      );
    }
    const pulled = runGit(this.repoRoot, ["pull", "--ff-only"]);
    if (pulled.code !== 0) {
      throw new Stop("land", `master moved but the pull was refused: ${tail(pulled.stderr, 300)}`);
    }
    this.log("landed", landedFields(this.repoRoot));
    this.setPhase("publish");
  }

  /**
   * Step (f), for a session that declared it may publish.
   *
   * **Between the land and the close, and it cannot be anywhere else.**
   * `packageSession` asks the close's own gates before it packs, and two of
   * them -- `working_tree_clean` and `pushed_to_remote` -- are false until
   * the commit and the push have happened. The field report from csv-model
   * proposed putting this before the land; there it would refuse every
   * time. After the close is no good either: `packaging` requires a session
   * in flight, and the close ends the flight. One window exists, and this
   * is it.
   *
   * Until now nothing occupied that window under the driven lifecycle. The
   * verb existed, the declaration was accepted, the gates passed, and no
   * phase ever called it -- so a session that declared itself releasable
   * landed, closed `VERIFIED` and shipped nothing, while the guidance told
   * the engine the framework had done the publishing. That is the defect
   * this phase closes, and `published_when_releasable` is what stops it
   * reopening quietly the next time this phase does not run.
   *
   * Only a release session publishes. An ordinary session, and a release a
   * person has held, pass straight through to the close.
   *
   * What the pack writes lands in `.dabbler/runs/s<N>/package/`, which is
   * inside the ignored run directory -- so the artifact cannot dirty the
   * tree the gates just called clean. That is a property of where the
   * output goes rather than of this phase, and it is stated here because
   * this is the phase that would break if it ever changed.
   */
  private async phasePublish(): Promise<void> {
    // The DECLARATION, which is what `packageSession` and the close gate
    // both read: a release session is declared releasable from its heading,
    // and a person's hold is on the declaration too.
    const version = releaseSessionVersion(this.sessionsDir, this.sessionNumber);
    if (version === null || !sessionIsReleasable(this.sessionsDir, this.sessionNumber)) {
      const releasability = releasabilityOf(this.sessionsDir, this.sessionNumber);
      this.log("publish-skipped", {
        reason: releasability.hold ?? "an ordinary session never publishes",
      });
      this.setPhase("close");
      return;
    }
    // Already published -- by `dabbler packaging` run directly, or by a job
    // this run no longer holds -- is collected, never published again: a
    // second push of the same version is refused by every feed, on every call.
    if ((this.run.job ?? null) === null) {
      const last = readPackaging(this.repoRoot, this.sessionNumber).at(-1);
      if (last?.["outcome"] === OUTCOME_PUBLISHED) {
        this.log("published", { session: sessionDisplayNumber(this.sessionNumber), collected: true });
        this.setPhase("close");
        return;
      }
    }
    await this.wholeRunsBeforeRelease(version);
    const code = await this.longWork({
      name: "publish",
      argv: [...selfArgv(), "packaging", "--sessions-dir", this.sessionsDir, "--version", version],
      retryAfterSeconds: PUBLISH_RETRY_SECONDS,
      stopKind: "publish",
    });
    if (code !== EXIT_OK) {
      // A stop, and it says WHICH refusal -- read from the publish job's own
      // log, the way `phaseVerify` reads verification's.
      //
      // What stood here was a string literal, on the reasoning that
      // packaging had already written its refusal to its own log and its own
      // record, so restating it would be a second copy that drifts. The
      // reasoning is sound about AUTHORING a second sentence and wrong about
      // this: quoting the one source at throw time is not a copy of it.
      //
      // The cost of the literal was not the wording: six distinct refusals
      // read as one, and the rewind below keys on the refusal too.
      // The tag is on origin and the Marketplace does not serve the release:
      // its own stop, whose ways on are asking again and a person's waiver.
      const unserved = unservedStopReason(readPackaging(this.repoRoot, this.sessionNumber).at(-1));
      if (unserved !== null) throw new Stop("unserved", unserved);
      const refused = jobLogTail(this.repoRoot, this.sessionNumber, "publish");
      // A release session changed nothing and has no earlier phase to go
      // back to, and a stopped run resumes in the phase it stopped in: a
      // cause outside the repository is fixed and the publish asked again,
      // and only a cause in the code needs sessions of its own.
      const failed = refused.split(/\r?\n/).filter((line) => line.trimStart().startsWith("✗"));
      const onlyUnpushed = failed.length === 1 && /^\s*✗\s+pushed_to_remote\b/.test(failed[0]!);
      const waysOn = onlyUnpushed
        ? " Nothing was published and no version is spent. Push the branch (`git push`), then ask " +
          "for the next instruction: the release resumes at publish."
        : " A version is spent only by a push that succeeded. Where the cause is outside the repository -- a " +
          "credential, a login, a feed that was down -- fix it, then ask for the next instruction: the release " +
          "resumes at publish. Where the code must change, cancel this release session " +
          `(\`dabbler session cancel ${sessionDisplayNumber(this.sessionNumber)} --reason "<why>"\`), then plan a ` +
          "session that fixes it and a new release session after it.";
      throw new Stop(
        "publish",
        `the packaging run did not publish: ${
          refused ||
          "it wrote no reason; its log is under the run's jobs directory and " +
            "the attempt is in the session's packaging record"
        }.${waysOn}`,
      );
    }
    this.log("published", { session: sessionDisplayNumber(this.sessionNumber) });
    this.setPhase("close");
  }

  /**
   * Every expensive suite, whole, before anything is packaged -- except one
   * a passing whole run already proves against the tree being released,
   * which is not run again. A red one stops the release. CI's full run after
   * the push is not this; it is unchanged.
   */
  private async wholeRunsBeforeRelease(version: string): Promise<void> {
    for (const suite of this.expensiveSuites()) {
      const name = suite.name;
      const standing = evaluateFreshness(this.sessionsDir, null, [suite], {
        repoRoot: this.repoRoot,
        driven: true,
        beforeRelease: true,
      }).find((verdict) => verdict.suite === name);
      if (standing?.passed) {
        this.log("whole-run-standing", { suite: name, reason: standing.reason });
        continue;
      }
      const whole = () =>
        readRecords(this.repoRoot)
          .filter((row) => row.sessionNumber === this.sessionNumber && row.suite === name && row.stage === STAGE_FINAL_FULL)
          .at(-1);
      if (whole() === undefined) await this.wholeRunBeforeRelease(name, suite.command);
      const outcome = whole()?.outcome;
      if (outcome !== OUTCOME_PASSED) {
        throw new Stop(
          "tests",
          `the whole ${name} run before the release of ${version} ${outcome === undefined ? "was not recorded" : "failed"}, ` +
            "and a release publishes only what its whole suites pass. Cancel this release session " +
            `(\`dabbler session cancel ${sessionDisplayNumber(this.sessionNumber)} --reason "<why>"\`), then plan a ` +
            "session that fixes it and a new release session after it.",
        );
      }
    }
  }

  /** One suite, whole, recorded as the release session's run; a red run (exit 1) is on the record for the caller to read. */
  private async wholeRunBeforeRelease(name: string, command: string): Promise<void> {
    this.log("whole-run-before-release", { suite: name, command });
    const records = readRecords(this.repoRoot);
    const code = await this.longWork({
      name: `whole run before release: ${name}`,
      argv: [...selfArgv(), "test-evidence", "run", "--sessions-dir", this.sessionsDir, "--suite", name, "--stage", STAGE_FINAL_FULL],
      retryAfterSeconds: suiteRetrySeconds(records, name),
      stopKind: "tests",
      usualSeconds: usualSuiteSeconds(records, name, STAGE_FINAL_FULL),
    });
    if (code !== EXIT_OK && code !== 1) {
      throw new Stop("tests", `the whole run of ${name} before the release could not be recorded (exit ${code})`);
    }
  }

  private async phaseClose(): Promise<void> {
    // Already closed -- by `dabbler session close` run directly, or by a job
    // this run no longer holds -- is collected, never closed again: the verb
    // refuses a session that is not in flight, on every call.
    if ((this.run.job ?? null) === null) {
      const rows = readSessionState(this.sessionsDir)?.["sessions"];
      const row = (Array.isArray(rows) ? rows : []).find(
        (entry): entry is Record<string, unknown> =>
          typeof entry === "object" && entry !== null && (entry as Record<string, unknown>)["number"] === this.sessionNumber,
      );
      if (row?.["status"] === "complete") {
        this.log("close-collected", { session: sessionDisplayNumber(this.sessionNumber) });
        this.setPhase("log");
        return;
      }
    }
    const code = await this.longWork({
      name: "close",
      argv: [...selfArgv(), "session", "close", "--sessions-dir", this.sessionsDir],
      retryAfterSeconds: CLOSE_RETRY_SECONDS,
      stopKind: "close",
    });
    if (code !== EXIT_OK) {
      // The same literal, in the same place, for the same reason as publish's
      // -- and the same fix. The close prints its gate rows and their
      // remediations before it refuses, so its log tail is the list of what
      // failed; carrying it makes two unlike close refusals two stops rather
      // than one impasse, and gives each its own triage.
      const refused = jobLogTail(this.repoRoot, this.sessionNumber, "close");
      // The close refuses on evidence EARLIER phases make, exactly as the
      // publish does -- and a session that publishes nothing (every
      // consumer's) meets those gates here first, where nothing used to
      // rewind. The same gates are asked, in the same words, and the phase
      // that remakes what failed is `gates.ts`'s to name.
      const gates = runGates(this.sessionsDir, {
        noChange: sessionChangedNothing(this.sessionsDir),
      });
      const rewind = rewindPhaseFor(gates);
      if (rewind !== null) {
        this.rewindOrStop(rewind, gateSetBound(gates), "close", refused);
        return;
      }
      throw new Stop(
        "close",
        `the close refused: ${
          refused || "it wrote no reason; its log is under the run's jobs directory"
        }`,
      );
    }
    // Every Mechanic's fix this session took, said where the session ends.
    const closing = interventionsClosing(sessionDisplayNumber(this.sessionNumber), this.run.interventions);
    if (closing !== "") writeOut(closing);
    // No `done` yet: an author told the session is over never calls again,
    // so a phase after the `done` would never run. It is issued at
    // `complete`, once the Log phase has written the record.
    this.setPhase("log");
  }

  /**
   * The record of the session, written after the session.
   *
   * A phase of its own rather than part of the close, and the order is the
   * whole reason: a transcript describes a tree that has been verified,
   * committed and pushed, so it cannot be written until that has happened.
   * Its commit is its own for the same reason -- the land's commit is the
   * WORK, and a record of the work does not belong inside it.
   *
   * **It cannot stop a session.** A render that throws or a commit that
   * refuses is said in a line and the phase moves on. The transcript is the
   * record of the run and not the run, and a session that had passed every
   * gate must not end un-closed because a page could not be written.
   * `docs/transcripts/` is excluded from the digests by
   * `isSessionRecordPath`, which is what makes this commit safe to make
   * after the run of record that those digests are stamped on.
   *
   * Every way out reaches `complete`, and `complete` issues the `done`: the
   * session is told it is over once, after its record exists.
   */
  private phaseLog(): void {
    let carry: TranscriptCarry;
    try {
      carry = transcriptCarry(this.repoRoot);
    } catch (error) {
      // A malformed settings file refuses every other choice this framework
      // makes, and correctly. Here it must not: the session is closed, and
      // the only question left is whether to write a page about it.
      this.log("transcript-skipped", {
        why: error instanceof Error ? error.message : String(error),
      });
      this.setPhase("complete");
      return;
    }
    if (carry === "off") {
      this.log("transcript-skipped", { why: `${SETTING_TRANSCRIPT} is off` });
      this.setPhase("complete");
      return;
    }
    // A page already there is kept, unless it is the cancelled page of a
    // session that was restored and has now closed: one rule, wherever a
    // transcript is written.
    this.log("transcript-rendering", { carry });
    const page = commitSessionTranscript(this.repoRoot, this.sessionNumber, {
      jobs: carry === "full" ? "all" : "failed",
      sessionsDir: this.sessionsDir,
    });
    if (page.outcome === "kept") {
      this.log("transcript-kept", { path: page.path, why: "a page is already there" });
    } else if (page.outcome !== "committed") {
      this.log(`transcript-${page.outcome}`, { path: page.path, why: page.why });
    } else {
      this.log("transcript-committed", { path: page.path, carry });
      // And PUSHED, which is the whole point of committing it. The land's
      // push is already done by the time this phase runs, so a transcript
      // left on this machine would sit here until some later session's push
      // happened to carry it -- and the last session of a repository would
      // leave its page nowhere a second clone could ever see. `pushLanded`
      // is reused rather than restated, so the upstream rule has one home;
      // its refusal is a Stop, and this is the one phase that may not stop,
      // so the Stop is caught and said instead.
      try {
        this.log("pushing", { path: page.path });
        pushLanded(this.repoRoot);
        this.log("transcript-pushed", { path: page.path });
      } catch (error) {
        this.log("transcript-unpushed", {
          path: page.path,
          why: error instanceof Error ? error.message : String(error),
        });
      }
    }
    this.setPhase("complete");
  }

  // --- the loop --------------------------------------------------------------

  /**
   * The one loop, under both modes. It runs phase by phase and ends when
   * the session is over, when a Stop lands, or -- under the pull only --
   * when a phase unwinds with something to ask for.
   */
  private async loop(): Promise<number> {
    try {
      for (;;) {
        // A stop asked for while the framework's own phase was running (a
        // verification round, the suite) takes effect at this boundary.
        if (this.run.phase !== "complete") this.honourPendingStop();
        try {
          // Every phase boundary: a session cancelled or force-closed from
          // another process is not driven one phase further.
          this.refuseIfEnded();
          // A synthesised step whose answer is outstanding is judged before
          // the phase it was issued from does anything else.
          const pending = this.run.pending_step ?? null;
          if (pending !== null && this.run.phase !== "complete") {
            await this.runSynthesisedStep(pending.id, pending.ask, pending.then);
            continue;
          }
          this.takeIntervention();
          // Dispatched on the canonical name, so a run recorded under the old
          // one resumes into the phase it stopped in without its record being
          // rewritten to be readable. `isWorkPhase` is the only place either
          // name is recognised.
          switch (isWorkPhase(this.run.phase) ? PHASE_WORK : this.run.phase) {
            case "plan":
              await this.phasePlan();
              break;
            case PHASE_WORK:
              await this.phaseSteps();
              break;
            case "preverify":
              await this.phasePreverify();
              break;
            case "verify":
              await this.phaseVerify();
              break;
            case "dispositions":
              await this.phaseDispositions();
              break;
            case "fix":
              await this.phaseFix();
              break;
            case "run-of-record":
              await this.phaseRunOfRecord();
              break;
            case "land":
              this.phaseLand();
              break;
            case "gate-wait":
              await this.phaseGateWait();
              break;
            case "publish":
              await this.phasePublish();
              break;
            case "close":
              await this.phaseClose();
              break;
            case "log":
              this.phaseLog();
              break;
            case "complete":
              this.log("session-complete", {
                session: sessionDisplayNumber(this.sessionNumber),
                invocations: this.run.invocations,
              });
              // The invocation count is the framework's own spending, and
              // under the pull it spent none: the engine was the person's CLI
              // and its bill is theirs. Saying "0 engine invocations" there
              // would read as a session that did nothing.
              writeOut(
                `dabbler: session ${sessionDisplayNumber(this.sessionNumber)} complete` +
                  (this.pull ? ".\n" : ` after ${this.run.invocations} engine invocation(s).\n`),
              );
              // Nothing more is expected, and it is said in the one shape
              // everything is said: the `done`, issued here the first time --
              // after the Log phase, under both modes, since a waiter ends on
              // it -- and re-read on every call after.
              {
                const last = readInstruction(this.repoRoot, this.sessionNumber);
                const done = last?.kind === "done" ? last : this.issueDone();
                if (this.pull) throw new Awaiting(done);
              }
              return EXIT_OK;
          }
        } catch (error) {
          // A cure found inside a phase: the rewind is already on the
          // record and the phase is already set, so the loop simply goes
          // round into it.
          if (error instanceof Rewound) continue;
          if (!(error instanceof ConfigError)) throw error;
          this.pendConfigurationFix(error);
        }
      }
    } catch (error) {
      if (error instanceof LeaseLost) return this.endWithoutTheLease(error);
      if (error instanceof SessionEnded) return this.endWithItsSession(error);
      if (!(error instanceof Stop)) throw error;
      // A stop abandons the run, and a job still running under it -- the
      // suite, a verification round, the close -- is abandoned with it. It
      // is ended here, in the one place every Stop passes through, rather
      // than at each site that can throw one: a `session interrupt --stop`
      // read while the pull was waiting on the job is the common case, and
      // the job it would otherwise leave behind is exactly the tree found
      // squatting on the operator's machine 38 hours later.
      const abandoned = this.run.job ?? null;
      if (abandoned !== null) {
        endJob(abandoned);
        this.run = { ...this.run, job: null };
        this.log("job-ended", { name: abandoned.name, pid: abandoned.pid, reason: error.message });
      }
      const entry = {
        kind: error.kind,
        code: error.code,
        reason: error.message,
        at: nowIso(),
        step_id: this.currentStep,
      };
      const history = this.run.stop_history ?? [];
      this.run = {
        ...this.run,
        // A stop is a person's wait: whatever the loop was waiting on, it is
        // waiting on them now, and the record says so in the stop's own
        // first sentence rather than leaving the last wait standing.
        waiting: this.waiting("person", firstSentence(entry.reason), null),
        stop: {
          kind: entry.kind,
          code: entry.code,
          reason: entry.reason,
          at: entry.at,
          step_id: entry.step_id,
        },
        stop_history: [...history, entry].slice(-STOP_HISTORY_CAP),
        // A stop landing before the phase moved on is the replacement that
        // silences "progress resumed": this pause is spoken, and it says
        // all there is to say.
        resumed_from: null,
      };
      this.save();
      // On the record first, because the Mechanic's brief is read from it.
      const called = await this.callInTheMechanic(error);
      if ("resumed" in called) return this.loop();
      const memo = called.memo === null ? null : `The Mechanic's memo:\n${called.memo}`;
      const brief = [error.brief, memo].filter((part) => part !== null && part !== "").join("\n\n");
      // A Mechanic that worked and handed back leaves the wait the person's again.
      this.run = { ...this.run, waiting: this.waiting("person", firstSentence(entry.reason), null) };
      this.save();
      // The words are the router's one rendering of a stop, shared with the
      // status row and the terminal; what is on disk is the record above.
      const words = renderStop(this.run.stop as NonNullable<DriverRun["stop"]>, {
        ...this.run,
        mechanic: mechanicModeOrDefault(this.repoRoot),
      });
      // The whole rendering, ways on included. The command that met the
      // stop is the surface a person is already looking at, and printing
      // three of the four things it knows sent one operator to look for
      // the fourth in a record they had no reason to know existed.
      writeErr(
        `dabbler: ${words.headline} in phase '${this.run.phase}' after ` +
          `${this.run.invocations} invocation(s).\n${words.happened}\n` +
          // The stop's own substance -- the findings a dispute stands over,
          // their grounds, what they cite -- printed where the person is.
          (brief ? `\n${brief}\n\n` : "") +
          `${words.ended} ${words.next}${words.ways}\n`,
      );
      return EXIT_GATE_FAILED;
    }
  }

  /**
   * One move: the loop, run until it has something to ask for, handing back
   * the instruction rather than invoking anybody with it.
   */
  async advance(): Promise<{ code: number; instruction: DriverInstruction | null }> {
    try {
      return { code: await this.loop(), instruction: null };
    } catch (error) {
      if (!(error instanceof Awaiting)) throw error;
      return { code: EXIT_OK, instruction: error.instruction };
    }
  }

  /**
   * Push: the same move, with the engine invoked between phases instead of
   * a person's CLI calling back.
   *
   * There is deliberately nothing to iterate here. The engine's invocation
   * is inside `converse` and a job's poll is inside `longWork`, so under
   * the push a move only ends when the session does -- `drive` is one call
   * of exactly what `next` calls, and that is what makes them one loop
   * rather than two that agree.
   */
  async drive(): Promise<number> {
    return (await this.advance()).code;
  }
}

/** Everything both entry points do before the loop: the repository and its config. */
async function withDriver(
  sessionsDir: string,
  options: DriverOptions,
  run: (driver: Driver) => Promise<number>,
): Promise<number> {
  const repoRoot = repoRootFor(sessionsDir);
  if (repoRoot === null) {
    writeErr(`dabbler: not inside a git repository: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  try {
    // Read here only to refuse a malformed configuration before anything is
    // registered; the driver reads it again wherever it acts on it. Always
    // the repository under `--sessions-dir`, never the one the command was
    // typed in: a config resolved from the working directory would run
    // another repository's suite against this tree and record it as this
    // session's evidence.
    loadConfig(undefined, repoRoot);
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    writeErr(`dabbler: ${error.message}\n`);
    return EXIT_USAGE;
  }
  const driver = new Driver(sessionsDir, options, repoRoot);
  try {
    const registered = await driver.register();
    if (registered !== EXIT_OK) return registered;
    return await run(driver);
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
    writeErr(`dabbler: refused -- ${error.message}\n`);
    return EXIT_BOUNDARY;
  }
}

/**
 * Drive the session that is next, from registration to close. The exit
 * code is the close's when the loop reaches it, and a gate failure when it
 * stops short -- the stop is on `run.json`, in words.
 */
export async function driveSession(sessionsDir: string, options: DriveOptions): Promise<number> {
  return withDriver(sessionsDir, { ...options, mode: "push" }, (driver) => driver.drive());
}

/**
 * Advance the session one move and print the instruction to answer.
 *
 * The same loop `driveSession` runs, with the engine on the other side of
 * the call: this returns as soon as it has something to ask for, and the
 * person's own CLI does the work and calls it again. Stdout carries exactly
 * one thing -- the instruction, as `driver-instruction` JSON -- so a
 * parser reads it; everything the verbs on the way there would have printed
 * is diverted to stderr, where the person still sees it.
 *
 * The invocation budget is not counted here. `driver.max_invocations`
 * bounds what the FRAMEWORK spends invoking an engine, and under the pull
 * it is the person's own CLI spending. The three-rejection bound stays:
 * that one is about an answer that is not getting better.
 */
export async function sessionNext(sessionsDir: string, options: NextOptions): Promise<number> {
  const held = holdAnswerCommand(repoRootFor(sessionsDir), readSessionState(sessionsDir)?.["currentSession"]);
  if (typeof held === "number") return held;
  try {
    return await advanceAndPrint(sessionsDir, options);
  } finally {
    held();
  }
}

/** The folder of answer-command beacons: one `<turn>.json` per command that took a turn, naming its pid and start. */
export function answerCommandDir(repoRoot: string, sessionNumber: number): string {
  return join(driverDir(repoRoot, sessionNumber), "next");
}

/** The beacon this process holds, so the `next` inside a chained answer does not take a second turn. */
let answerCommandHeld: string | null = null;

/**
 * Take a turn as the session's one running answer command, or refuse where
 * another that is still running has it.
 *
 * The managed instructions tell an AI whose answer command was cut off to
 * start it again, and where the first was still alive the second took the
 * session from it while its checks ran, so both judged one tree.
 *
 * Each command creates the next turn's file exclusively, writes its pid into
 * it, and only then looks at the others: it stands down where a later turn
 * exists, or an earlier one names a process still running. Of any two, the
 * one that looks last sees the other's file, written, so both never go on.
 * Nothing is removed to take a turn, so an ended holder needs no recovery: a
 * file whose process has ended, or that was never written, holds nothing --
 * its writer, if it is only slow, sees the later turn and stands down.
 * Returns the release, or the exit code of the refusal it wrote.
 */
export function holdAnswerCommand(repoRoot: string | null, current: unknown): (() => void) | number {
  if (repoRoot === null || typeof current !== "number" || answerCommandHeld !== null) return () => {};
  const dir = answerCommandDir(repoRoot, current);
  const refuse = (who: string): number => {
    writeErr(
      `dabbler: refused -- an answer command is already running for session ` +
        `${sessionDisplayNumber(current)} (${who}). ` +
        "Nothing was taken from it; wait for it to exit and act on what it prints.\n",
    );
    return EXIT_BOUNDARY;
  };
  try {
    mkdirSync(dir, { recursive: true });
  } catch {
    // The create below says whether the folder is there.
  }
  const turn = Math.max(0, ...answerCommandTurns(dir)) + 1;
  const mine = join(dir, `${turn}.json`);
  try {
    const handle = openSync(mine, "wx");
    try {
      writeSync(handle, `${JSON.stringify({ pid: process.pid, at: new Date().toISOString() })}\n`);
    } finally {
      closeSync(handle);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") return refuse("another took it as this one started");
    return () => {}; // A beacon that cannot be written at all guards nothing, and stops nothing.
  }
  for (const other of answerCommandTurns(dir)) {
    if (other === turn) continue;
    const holder = other > turn ? null : answerCommandHolder(join(dir, `${other}.json`));
    if (other > turn || holder !== null) {
      rmSync(mine, { force: true });
      return refuse(holder === null ? "another took it as this one started" : `process ${holder.pid}, since ${holder.at}`);
    }
  }
  // Every earlier turn has ended or was never written: cleared, as this one will be.
  for (const other of answerCommandTurns(dir)) {
    if (other < turn) rmSync(join(dir, `${other}.json`), { force: true });
  }
  answerCommandHeld = mine;
  return () => {
    answerCommandHeld = null;
    rmSync(mine, { force: true });
  };
}

/** The turns taken in a beacon folder, by number. */
function answerCommandTurns(dir: string): number[] {
  try {
    return readdirSync(dir)
      .map((name) => /^(\d+)\.json$/.exec(name)?.[1])
      .filter((turn): turn is string => turn !== undefined)
      .map(Number);
  } catch {
    return [];
  }
}

/** The process a written turn names, where it is another and still running; null otherwise. */
function answerCommandHolder(path: string): { pid: number; at: string } | null {
  try {
    const held = JSON.parse(readFileSync(path, "utf8")) as { pid?: unknown; at?: unknown };
    if (typeof held.pid !== "number" || held.pid === process.pid || !pidRunning(held.pid)) return null;
    return { pid: held.pid, at: String(held.at) };
  } catch {
    return null;
  }
}

/** Write a beat file naming this process, now. An unwritten one is a holder nobody sees. */
function beatAt(path: string): void {
  try {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `${JSON.stringify({ pid: process.pid, at: new Date().toISOString() })}\n`, "utf8");
  } catch {
    // Nothing to say: see above.
  }
}

async function advanceAndPrint(sessionsDir: string, options: NextOptions): Promise<number> {
  // A live loop holds the lease, and registering here would take it: the
  // loop's next save is refused, the save in its own stop handler is refused
  // too, and it dies with no stop recorded and the answer it had just accepted
  // lost. Four of the framework's own messages used to send a reader here.
  const driving = liveLoopSession(sessionsDir);
  if (driving !== null) {
    writeErr(
      `dabbler: refused -- a loop is driving session ${sessionDisplayNumber(driving)} ` +
        "(`dabbler session run --mailbox`), and `session next` would take its lease and end it. " +
        `${WAITER_IS_WHAT_IS_RUN}\n`,
    );
    return EXIT_BOUNDARY;
  }
  let instruction: DriverInstruction | null = null;
  const code = await divertOut(() =>
    withDriver(
      sessionsDir,
      {
        engine: options.engine ?? null,
        provider: options.provider ?? null,
        model: options.model ?? null,
        effort: options.effort ?? null,
        contextSize: options.contextSize ?? null,
        adapter: null,
        transport: options.transport ?? null,
        mode: "pull",
        waitInCallMs: options.waitInCallMs ?? null,
      },
      async (driver) => {
        // Nothing in flight and nothing asked for: answer `done` without
        // advancing. There is no run behind this driver to advance.
        if (driver.isIdle()) {
          instruction = idleInstruction(nowIso());
          return EXIT_OK;
        }
        const outcome = await driver.advance();
        instruction = outcome.instruction;
        return outcome.code;
      },
    ),
  );
  if (instruction !== null) {
    writeOut(`${JSON.stringify(instruction, null, 2)}\n`);
    // Printed to the engine that asked is delivered: the same stamp a waiter
    // makes as it hands one over, so an instruction this call printed is not
    // read afterwards as one nothing has received.
    const delivered = (instruction as DriverInstruction).session_number;
    const repoRoot = repoRootFor(sessionsDir);
    if (delivered > 0 && repoRoot !== null) beatWaiter(repoRoot, delivered);
  }
  return code;
}

/**
 * `session report --next`: the answer, and then whatever follows it.
 *
 * The report is the ordinary one, with its confirmation on stderr, and
 * nothing advances unless it was taken. What follows is `sessionNext` itself
 * with no bound on the wait inside the call: the engine started this as a
 * background command and is free meanwhile, so the call stays open across
 * every job the framework runs and hands back an instruction somebody can
 * act on, never the `wait` a bounded call returns. No process is left behind
 * it: once the instruction is printed this one exits, and a command repeated
 * after its process died re-enters the same phases from the record.
 */
export async function reportAndNext(sessionsDir: string, options: ReportCliOptions): Promise<number> {
  // Held before the report: a second answer command writes nothing while the first runs.
  const held = holdAnswerCommand(repoRootFor(sessionsDir), readSessionState(sessionsDir)?.["currentSession"]);
  if (typeof held === "number") return held;
  try {
    return await reportThenNext(sessionsDir, options);
  } finally {
    held();
  }
}

async function reportThenNext(sessionsDir: string, options: ReportCliOptions): Promise<number> {
  const reported = await divertOut(async () => report(sessionsDir, { ...options, chained: true }));
  if (reported !== EXIT_OK) return reported;
  if (typeof readSessionState(sessionsDir)?.["currentSession"] !== "number") {
    // The last answer of a session, repeated after it ended: told that
    // session's own `done` again. The idle instruction names `session start`,
    // and a reader that follows instructions would begin the next session.
    const ended = lastSessionDone(sessionsDir) ?? waiterIdleInstruction(nowIso());
    writeOut(`${JSON.stringify(ended, null, 2)}\n`);
    return EXIT_OK;
  }
  return sessionNext(sessionsDir, { waitInCallMs: Number.POSITIVE_INFINITY });
}

// --- wait: the AI's side of the mailbox ------------------------------------------

/** How often `session wait` looks at the session's files: a local read, no model called. */
export const SESSION_WAIT_POLL_MS = 1000;

/** How many polls a waiter gives a session that left flight to write its own `done`. */
const DONE_GRACE_POLLS = 10;

/**
 * Whether `instruction` has its answer on disk. A plan is answered by the work
 * plan being there (a refused one is removed and asked for afresh), a
 * verification rejection by dispositions carrying its seq, and every other
 * instruction by a report carrying its seq. A file caught mid-write, or one
 * that does not validate, is no answer yet: the driver judges whatever is there
 * once one lands.
 */
export function instructionAnswered(
  repoRoot: string,
  sessionNumber: number,
  instruction: DriverInstruction,
): boolean {
  try {
    if (instruction.answer_schema === WORK_PLAN_SCHEMA) {
      return readWorkPlan(repoRoot, sessionNumber) !== null;
    }
    // The answer to THIS instruction: its own seq, never merely a later one.
    if (instruction.answer_schema === DISPOSITION_SCHEMA) {
      return readDispositions(repoRoot, sessionNumber)?.seq === instruction.seq;
    }
    return readReport(repoRoot, sessionNumber)?.seq === instruction.seq;
  } catch {
    return false;
  }
}

/**
 * The instruction owed an answer, or null. A `done` is owed nothing and is
 * returned so a waiter can end; a pull's `wait` is not the AI's to answer.
 * Nothing is consumed: until its answer is on disk, every reader is owed the
 * same instruction, so an AI that loses a step loses nothing.
 */
export function owedInstruction(repoRoot: string, sessionNumber: number): DriverInstruction | null {
  let instruction: DriverInstruction | null;
  try {
    instruction = readInstruction(repoRoot, sessionNumber);
  } catch {
    return null;
  }
  if (instruction === null || instruction.kind === "wait") return null;
  if (instruction.kind === "done") return instruction;
  return instructionAnswered(repoRoot, sessionNumber, instruction) ? null : instruction;
}

/** How often the mailbox loop refreshes its heartbeat. */
export const LOOP_HEARTBEAT_MS = 5000;

export { LOOP_STALE_MS, loopAlive };

/**
 * What a waiter that began at `since` reads now: the instruction owed, or
 * `no-loop` once the grace is spent with no loop driving -- nothing will
 * write an instruction then, and waiting on would wait forever -- or null to
 * keep waiting.
 */
export function waiterReading(
  repoRoot: string,
  sessionNumber: number,
  since: number,
  now: number = Date.now(),
  graceMs: number = LOOP_STALE_MS,
): DriverInstruction | "no-loop" | null {
  const owed = owedInstruction(repoRoot, sessionNumber);
  if (owed !== null) return owed;
  return now - since >= graceMs && !loopAlive(repoRoot, sessionNumber, now) ? "no-loop" : null;
}

/**
 * What a waiter says when no loop is driving. A recorded stop is why the loop
 * ended, so it is said in `renderStop`'s own words, after the restart: the
 * stop's moves are answered once a loop is driving again. With no stop, the
 * restart alone.
 */
export function noLoopMessage(
  sessionsDir: string,
  sessionNumber: number,
  run: Pick<DriverRun, "stop" | "phase" | "engine"> | null,
): string {
  const opening =
    `wait: no loop is driving session ${sessionDisplayNumber(sessionNumber)}, so no instruction is coming. `;
  const restart = `dabbler session run --mailbox --sessions-dir ${sessionsDir}`;
  const stop = run?.stop ?? null;
  if (stop === null) {
    return `${opening}Tell the operator; in a terminal of its own: ${restart}\n`;
  }
  const words = renderStop(stop, {
    session_number: sessionNumber,
    phase: run!.phase,
    engine: run!.engine,
    mechanic: mechanicModeOrDefault(repoRootFromSessionsDir(sessionsDir)),
  });
  return (
    `${opening}${words.headline}. ${words.happened}\n` +
    "Tell the operator. The ways on:\n" +
    `  - In a terminal of its own: ${restart}\n` +
    `    The loop starts again from phase '${run!.phase}'.` +
    `${words.ways}\n`
  );
}

/**
 * How many times a waiter starts a loop that died again at one progress
 * point -- the phase and the seq last issued -- before it records a `crash`
 * stop instead. Progress moves the point, so the count starts afresh there.
 */
export const LOOP_RESTARTS = 2;

/** Starts the mailbox loop; the seam a test replaces so nothing is spawned. */
export type LoopStarter = (sessionsDir: string) => void;

/** Start `dabbler session run --mailbox` detached, owing this waiter nothing. */
export const startLoopDetached: LoopStarter = (sessionsDir) => {
  const argv = [...selfArgv(), "session", "run", "--mailbox", "--sessions-dir", sessionsDir];
  const child = spawn(argv[0]!, argv.slice(1), { detached: true, stdio: "ignore", windowsHide: true });
  child.unref();
};

/** The `loop-restarted` rows for one progress point: how many, and when the last was. */
function restartsAt(
  repoRoot: string,
  sessionNumber: number,
  phase: string,
  seq: number,
): { readonly count: number; readonly last: number | null } {
  let text: string;
  try {
    text = readFileSync(supervisionPath(repoRoot, sessionNumber), "utf8");
  } catch {
    return { count: 0, last: null };
  }
  let count = 0;
  let last: number | null = null;
  for (const line of text.split("\n")) {
    try {
      const row = JSON.parse(line) as Record<string, unknown>;
      if (row["event"] === "loop-restarted" && row["phase"] === phase && row["seq"] === seq) {
        count += 1;
        last = Date.parse(String(row["at"]));
      }
    } catch {
      // A torn line is no restart.
    }
  }
  return { count, last };
}

/**
 * A waiter that finds no loop driving: start a loop that died with no stop
 * recorded, or -- once it has been started LOOP_RESTARTS times at this point
 * and died again -- record the `crash` stop. A recorded stop was meant, and
 * nothing starts a loop over it. "restarted" means go on waiting; "stop"
 * means say why no loop is driving.
 *
 * Two waiters can read "no loop" at once, so the reading, the start and its
 * row are one act under the lifecycle lock, and a restart younger than
 * LOOP_STALE_MS is a replacement still owed its grace: the later waiter waits
 * on it rather than starting a second or spending the budget twice.
 */
export function reviveLoop(
  sessionsDir: string,
  repoRoot: string,
  sessionNumber: number,
  start: LoopStarter = startLoopDetached,
  now: number = Date.now(),
): "restarted" | "stop" {
  let lock: string;
  try {
    lock = acquireLockWithTimeout(sessionsDir, `waiter-revive/${process.pid}`);
  } catch {
    // Another writer holds the lifecycle; whatever it is doing, waiting on
    // loses nothing, and the next reading decides again.
    return "restarted";
  }
  try {
    let run: DriverRun | null;
    try {
      run = readRun(repoRoot, sessionNumber);
    } catch {
      run = null;
    }
    if (run === null || run.stop) return "stop";
    const restarts = restartsAt(repoRoot, sessionNumber, run.phase, run.seq);
    if (restarts.last !== null && now - restarts.last < LOOP_STALE_MS) return "restarted";
    if (restarts.count < LOOP_RESTARTS) {
      start(sessionsDir);
      appendSupervision(repoRoot, sessionNumber, {
        event: "loop-restarted",
        attempt: restarts.count + 1,
        phase: run.phase,
        seq: run.seq,
      });
      return "restarted";
    }
    const log = relative(repoRoot, loopLogPath(repoRoot, sessionNumber)).split("\\").join("/");
    const entry = {
      kind: "crash" as const,
      code: null,
      reason:
        `the loop died at phase '${run.phase}' (seq ${run.seq}) after it was started ` +
        `again ${LOOP_RESTARTS} times; its log is ${log}`,
      at: nowIso(),
      step_id: null,
    };
    writeRun(repoRoot, sessionNumber, {
      ...run,
      stop: entry,
      stop_history: [...(run.stop_history ?? []), entry].slice(-STOP_HISTORY_CAP),
      resumed_from: null,
      updated_at: nowIso(),
    });
    return "stop";
  } finally {
    releaseLock(lock);
  }
}

/**
 * What a waiter says on a repository where nothing is in flight and nothing
 * ever was under this waiter.
 *
 * The idle instruction's own ask names `dabbler session start`, which is
 * right for the reader it was written for -- a person who typed `session
 * next` on an idle repository -- and is an invitation when a LOOP reads it.
 * A waiter is a loop, so this one names no command at all: whether a session
 * runs the next one is the operator's decision to make by typing it.
 *
 * Session 0 and seq 0 for the same reason the idle instruction uses them:
 * there is no session behind this, and a reader that treats 0 as one will
 * find no record for it.
 */
export function waiterIdleInstruction(now: string): DriverInstruction {
  return {
    schema_version: DRIVER_SCHEMA_VERSION,
    seq: 0,
    session_number: 0,
    issued_at: now,
    kind: "done",
    ask:
      "Nothing is in flight in this repository and there is nothing to wait " +
      "for. Stop, and tell the operator.",
  };
}

/**
 * The last thing a waiter prints when the session it was watching is gone.
 *
 * A waiter HOLDS the session it has been watching, so a close that lands
 * under it is not the same event as an empty repository: the close wrote a
 * `done` into that session's run directory, and that instruction -- with its
 * own ask -- is what ends this waiter. Only a waiter that never saw a
 * session, or one whose session left no readable `done`, reports an idle
 * repository.
 */
export function waiterEnd(repoRoot: string, watching: number | null, now: string): DriverInstruction {
  if (watching === null) return waiterIdleInstruction(now);
  let closed: DriverInstruction | null;
  try {
    closed = readInstruction(repoRoot, watching);
  } catch {
    closed = null;
  }
  return closed?.kind === "done" ? closed : waiterIdleInstruction(now);
}

/**
 * Wait for the instruction owed an answer, print it as JSON, and return. The AI
 * runs this in the background, so its chat stays free while it waits, and runs
 * it again after each answer. A session that closes under the waiter ends it
 * with that session's own `done`; with nothing in flight and no session ever
 * watched it says so. With no loop driving the session, one that died with no
 * stop is started again and the wait goes on (`reviveLoop`); a recorded stop,
 * or a loop that keeps dying at one point, is said with the command that
 * starts one.
 */
export async function sessionWait(
  sessionsDir: string,
  pollMs: number = SESSION_WAIT_POLL_MS,
  start: LoopStarter = startLoopDetached,
): Promise<number> {
  const repoRoot = repoRootFor(sessionsDir);
  if (repoRoot === null) {
    writeErr(`dabbler: not inside a git repository: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  let since = Date.now();
  let watching: number | null = null;
  // The beacon says a waiter has been here, and the loop's waiting record
  // carries the reading against the wait it belongs to. Stamped on a
  // cadence while waiting and again at the hand-over below.
  let beatAt = 0;
  try {
  for (;;) {
    const current = readSessionState(sessionsDir)?.["currentSession"];
    if (typeof current !== "number") {
      // The ledger moves a moment before the loop writes the session's own
      // `done` -- at a close, and at a cancellation it has to notice first --
      // so a watched session is given a bounded grace to say how it ended
      // before this reports an idle repository.
      let end = waiterEnd(repoRoot, watching, nowIso());
      for (let waited = 0; watching !== null && end.session_number === 0 && waited < DONE_GRACE_POLLS; waited += 1) {
        await new Promise((resolve) => setTimeout(resolve, pollMs));
        end = waiterEnd(repoRoot, watching, nowIso());
      }
      writeOut(`${JSON.stringify(end, null, 2)}\n`);
      return EXIT_OK;
    }
    watching = current;
    if (Date.now() - beatAt >= LOOP_HEARTBEAT_MS) {
      beatAt = Date.now();
      beatWaiter(repoRoot, current);
    }
    const reading = waiterReading(repoRoot, current, since);
    if (reading === "no-loop") {
      if (reviveLoop(sessionsDir, repoRoot, current, start) === "stop") {
        let run: DriverRun | null;
        try {
          run = readRun(repoRoot, current);
        } catch {
          run = null;
        }
        writeErr(noLoopMessage(sessionsDir, current, run));
        return EXIT_BOUNDARY;
      }
      // The replacement has the grace to write its first heartbeat.
      since = Date.now();
    } else if (reading !== null) {
      // Stamped as it is handed over: this is the moment the AI receives
      // the instruction, and it is what the loop reads to tell an answer
      // being worked on from one nothing has picked up.
      beatWaiter(repoRoot, current);
      writeOut(`${JSON.stringify(reading, null, 2)}\n`);
      return EXIT_OK;
    }
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
  } finally {
    // Nothing is removed: the beacon is evidence that a waiter READ what
    // was owed, and a waiter that has exited does not unsay it.
  }
}

// --- run: one command, the whole session --------------------------------------

/**
 * The beacon a waiter stamps -- while it waits, and again as it hands an
 * instruction over -- beside the loop's own heartbeat.
 *
 * A missed stamp reads as nobody having read it, which is the safe way
 * round: the answer this exists to give is "did the AI ever pick this up",
 * and a guess on the optimistic side is the guess that cost the second
 * beta test six hours.
 */
export function beatWaiter(repoRoot: string, sessionNumber: number): void {
  beatAt(waiterPath(repoRoot, sessionNumber));
}

/**
 * Remove a beat file, and only where the pid in it is this process's.
 *
 * Two loops ran on one session for five hours in the second beta test, and
 * the first to exit deleted the other's heartbeat under it -- so the loop
 * still driving read as no loop at all, and a waiter started a third. A
 * beat says WHICH process is alive, and only that process may say it
 * stopped.
 */
export function clearBeatIfMine(path: string): void {
  try {
    const held = JSON.parse(readFileSync(path, "utf8")) as { pid?: unknown };
    if (held.pid !== process.pid) return;
  } catch {
    return;
  }
  try {
    unlinkSync(path);
  } catch {
    // Already gone.
  }
}

/** The loop's own copy of what it wrote, beside its heartbeat. */
export function loopLogPath(repoRoot: string, sessionNumber: number): string {
  return join(dirname(loopPath(repoRoot, sessionNumber)), "loop.log");
}

/**
 * Run the mailbox loop with its output copied to `loop.log`, and leave
 * evidence if it dies. A `Stop` never escapes the drive -- it is written to
 * `run.json` where it is met -- so what escapes is a crash: nobody meant it,
 * and the record says so by carrying `loop-crashed` on `supervision.jsonl`
 * and no stop. A waiter reads that absence as a loop worth starting again.
 */
export async function superviseLoop<T>(
  repoRoot: string,
  sessionNumber: number,
  drive: () => Promise<T>,
): Promise<T> {
  const log = loopLogPath(repoRoot, sessionNumber);
  try {
    mkdirSync(dirname(log), { recursive: true });
    teeOutput(log);
  } catch {
    // No copy, and the loop runs regardless.
  }
  try {
    return await drive();
  } catch (error) {
    if (error instanceof Stop) throw error;
    const message = error instanceof Error ? error.message : String(error);
    appendSupervision(repoRoot, sessionNumber, { event: "loop-crashed", message });
    try {
      const detail = error instanceof Error && error.stack ? error.stack : message;
      appendFileSync(log, `${nowIso()} loop-crashed: ${detail}\n`, "utf8");
    } catch {
      // supervision.jsonl already carries it.
    }
    throw error;
  } finally {
    teeOutput(null);
  }
}

export interface RunCliOptions {
  readonly maxInvocations: number | null;
  readonly showEngine: string | null;
  /**
   * The AI answers from its own CLI through `session wait`: the loop waits for
   * each report through the mailbox engine, whatever engine is registered.
   */
  readonly mailbox?: boolean;
}

/**
 * Drive the in-flight session to `done` in one command, identity from the
 * record. The developer's vocabulary is start, interact, cancel: `run` is
 * what makes the middle word optional. A registered built-in engine is
 * invoked per instruction through the same adapter machinery the push has
 * always had; an engine the framework cannot invoke non-interactively
 * degrades to watcher-only -- the loop waits, renders the clock readings
 * with their recommended actions, and never pretends a liveness it cannot
 * provide.
 */
export async function runWholeSession(
  sessionsDir: string,
  options: RunCliOptions,
): Promise<number> {
  const state = readRawSessionState(sessionsDir);
  const sessions = Array.isArray(state?.["sessions"])
    ? (state?.["sessions"] as Array<Record<string, unknown>>)
    : [];
  const inFlight = sessions.find((row) => row["status"] === "in-progress");
  if (inFlight === undefined) {
    writeErr(
      "run: no session is in flight. Register one first -- `dabbler session " +
        "start --sessions-dir <dir> --engine <engine> --provider <provider>` " +
        "-- and `run` takes it from there.\n",
    );
    return EXIT_BOUNDARY;
  }
  const orchestrator = typeof inFlight["orchestrator"] === "object" && inFlight["orchestrator"] !== null && !Array.isArray(inFlight["orchestrator"])
    ? (inFlight["orchestrator"] as Record<string, unknown>)
    : {};
  const engine = typeof orchestrator["engine"] === "string" ? orchestrator["engine"] : "";
  const sessionNumber = Number(inFlight["number"]);
  const repoRoot = repoRootFromSessionsDir(sessionsDir);

  if (options.mailbox === true) {
    appendSupervision(repoRoot, sessionNumber, { event: "session-run-started", engine, mode: "mailbox" });
    const adapter = mailboxEngine((invocation) =>
      instructionAnswered(invocation.repoRoot, invocation.sessionNumber, invocation.instruction),
    );
    // The heartbeat is how a waiter and Resume know a loop is driving.
    const heartbeat = loopPath(repoRoot, sessionNumber);
    const beat = (): void => {
      try {
        mkdirSync(dirname(heartbeat), { recursive: true });
        writeFileSync(heartbeat, `${JSON.stringify({ pid: process.pid, at: new Date().toISOString() })}\n`, "utf8");
      } catch {
        // A missed beat reads as a stale heartbeat, which is what it is.
      }
    };
    beat();
    const timer = setInterval(beat, LOOP_HEARTBEAT_MS);
    timer.unref();
    try {
      return await superviseLoop(repoRoot, sessionNumber, () =>
        driveSession(sessionsDir, {
          engine,
          provider: typeof orchestrator["provider"] === "string" ? orchestrator["provider"] : null,
          model: typeof orchestrator["model"] === "string" ? orchestrator["model"] : null,
          effort: typeof orchestrator["effort"] === "string" ? orchestrator["effort"] : null,
          adapter,
          maxInvocations: options.maxInvocations,
        }),
      );
    } finally {
      clearInterval(timer);
      // Only this loop's own beat: a loop that lost the lease and stood
      // down must not take the live loop's heartbeat with it.
      clearBeatIfMine(heartbeat);
    }
  }

  if ((BUILT_IN_ENGINES as readonly string[]).includes(engine)) {
    const adapter = builtInEngine(
      engine,
      typeof orchestrator["model"] === "string" ? orchestrator["model"] : null,
      {
        dials: dialsInUse(
          launchDials(sessionsDir, engine, typeof orchestrator["model"] === "string" ? orchestrator["model"] : null),
        ),
      },
    );
    if (typeof adapter === "string") {
      writeErr(`run: ${adapter}\n`);
      return EXIT_USAGE;
    }
    appendSupervision(repoRoot, sessionNumber, {
      event: "session-run-started",
      engine,
      mode: "invoke",
      max_invocations: options.maxInvocations ?? null,
    });
    return driveSession(sessionsDir, {
      engine,
      provider: typeof orchestrator["provider"] === "string" ? orchestrator["provider"] : null,
      model: typeof orchestrator["model"] === "string" ? orchestrator["model"] : null,
      effort: typeof orchestrator["effort"] === "string" ? orchestrator["effort"] : null,
      adapter,
      engineOutput:
        options.showEngine === null ? null : (options.showEngine as "stream" | "quiet"),
      maxInvocations: options.maxInvocations,
    });
  }

  // Watcher-only: this engine answers in a CLI the framework does not
  // invoke. The loop still owns the waiting -- wait instructions sleep
  // their own retry, and an outstanding step renders the clock reading so
  // the silence is at least named.
  appendSupervision(repoRoot, sessionNumber, {
    event: "session-run-started",
    engine,
    mode: "watcher-only",
  });
  const threshold = 120;
  for (;;) {
    const code = await sessionNext(sessionsDir, { waitInCallMs: WAIT_IN_CALL_MS });
    let instruction;
    try {
      instruction = readInstruction(repoRoot, sessionNumber);
    } catch {
      return code;
    }
    if (instruction === null) return code;
    if (instruction.kind === "done") return EXIT_OK;
    if (instruction.kind === "wait") {
      const retry = Number(instruction.retry_after_seconds ?? 60);
      await new Promise((resolve) => setTimeout(resolve, Math.max(5, retry) * 1000));
      continue;
    }
    const reading = readWatcher(repoRoot, sessionNumber, threshold);
    if (reading.state !== "quiet") {
      writeErr(
        `run: [${reading.clock ?? "watch"}] ${reading.state} for ` +
          `${reading.sinceSeconds}s -- ${reading.recommended_action ?? ""}\n`,
      );
    }
    await new Promise((resolve) => setTimeout(resolve, threshold * 1000));
  }
}


/**
 * What a call site does about a standing job under another name.
 *
 * "behind": the job is still running, so this site is earlier in the same
 * walk than the site that started it -- answer EXIT_OK and let the walk
 * catch up. "stale": the job has exited (or vanished) uncollected, which is
 * cross-phase leftover state; collect it, clear it, and do your own work.
 * Pure so the rule is testable without a driver.
 */
export function staleJobDisposition(
  standingName: string,
  requestedName: string,
  polledState: string,
): "behind" | "stale" {
  if (standingName === requestedName) return "behind";
  return polledState === "running" ? "behind" : "stale";
}
