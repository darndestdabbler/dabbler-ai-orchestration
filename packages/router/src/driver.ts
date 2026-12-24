// The driver's ledger: `.dabbler/runs/s<N>/driver/`.
//
// A driven session is a conversation of files. The driver writes
// `instruction.json` -- the one thing it is asking for now -- and the
// engine answers with the file the instruction names: `report.json` for a
// step, `plan.json` for the session's work plan, `dispositions.json` for a
// verifier's findings. Each is a whole-file artifact replaced atomically,
// so a reader never sees half of one, and each is the CURRENT answer: the
// history of a run is its transcripts (one per invocation) and the
// lifecycle's own records, not a stack of superseded answers.
//
// Machine-owned like the rest of `.dabbler/runs/`. The engine reaches this
// directory through `dabbler session report` and never writes it by hand;
// a file that fails schema validation on read is a refusal, not a skip,
// because a hand-written answer is exactly what validation exists to
// catch. A reader is forgiving about ONE thing -- a member it has never
// heard of, which is what a record written by a newer build looks like and
// is not damage. Everything else still refuses, and an unknown member buys
// a smuggler nothing: no reader here looks for one. What is validated here
// is the SHAPE. The substance -- is this the
// outstanding seq, the step that was asked for, do the files exist, does
// the check pass -- is the driver's judgment, and it lives in one place.

import { existsSync, readFileSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";

import type {
  DriverDisposition,
  DriverEvent,
  DriverInstruction,
  DriverReport,
  DriverRun,
  DriverWorkPlan,
  Triage,
} from "./generated/index.ts";
import { judgeCheckPrograms } from "./checks.ts";
import { MACHINE_DIRNAME, runGit } from "./journal.ts";
import {
  LedgerError,
  TERMINAL_ROW_TYPES,
  type Row,
  appendJsonl,
  atomicWriteJsonIndented,
  readJsonl,
  readRounds,
  sessionRunDir,
} from "./ledger.ts";
import { loadSchemaFile, schemaFailure, tolerantSchemaFailure } from "./schema/validate.ts";

export const DRIVER_DIRNAME = "driver";
export const DRIVER_SCHEMA_VERSION = 1;

export const INSTRUCTION_FILENAME = "instruction.json";
export const REPORT_FILENAME = "report.json";
export const PLAN_FILENAME = "plan.json";
export const DISPOSITIONS_FILENAME = "dispositions.json";

export const RUN_FILENAME = "run.json";
/**
 * Every amendment ever made to this session's work plan, in order.
 *
 * `plan.json` carries the plan as it now stands, because that is what the
 * driver measures the next report against. What changed, why, and who said
 * so belongs where nothing overwrites it -- an amendment whose only trace
 * was the amended plan would be a bar moved by nobody.
 */
export const AMENDMENTS_FILENAME = "amendments.jsonl";
/**
 * Every repair made to the tree while the run was stopped, in order.
 *
 * The state this file exists for is real and had no edge out of it:
 * *halted, being repaired*. A stop is answered by a person, the answer is
 * often a file, and the next report is measured against a tree the
 * framework snapshotted before that file existed -- so the report omits it
 * and is refused, correctly, forever.
 *
 * It is a record rather than a permission. The tree diff is the framework's
 * strongest edge, and moving the baseline by hand is a hole in it; what
 * makes the hole honest is that the paths and the reason are written down
 * where nothing overwrites them, and that the round and the run of record
 * both still bind to a tree this moves -- so a repair after verification is
 * refused by the same machinery as any other post-verification change.
 */
export const REPAIRS_FILENAME = "repairs.jsonl";
/**
 * A request to end the running invocation, written by `session interrupt`
 * and consumed by the driver -- the one file here that is a message rather
 * than a record, which is why it is removed the moment it is read.
 */
export const INTERRUPT_FILENAME = "interrupt.json";

export const INSTRUCTION_SCHEMA = "driver-instruction.schema.json";
export const REPORT_SCHEMA = "driver-report.schema.json";
export const WORK_PLAN_SCHEMA = "driver-work-plan.schema.json";
export const DISPOSITION_SCHEMA = "driver-disposition.schema.json";
export const RUN_SCHEMA = "driver-run.schema.json";

/**
 * The phase in which the plan's own steps are walked.
 *
 * `work` is the name the record carries and the name the Work Explorer has
 * always shown; the two were one string in the terminal, which printed the
 * record's word straight, and they disagreed until session 140 made the
 * record say what the reader reads.
 */
export const PHASE_WORK = "work";

/**
 * The name that phase was written under before session 140.
 *
 * Every run recorded until then carries it, so it stays readable forever:
 * no writer emits it, every reader accepts it, and nothing rewrites a
 * record that exists. That is exactly what was done with `ROW_WAIVE`, and
 * `isWorkPhase` is the one place either name is recognised -- a second
 * `=== "steps"` anywhere is the drift this shape exists to prevent.
 */
export const PHASE_WORK_LEGACY = "steps";

/** Whether a phase names the walk of the plan's steps, under either name. */
export function isWorkPhase(phase: string | null | undefined): boolean {
  return phase === PHASE_WORK || phase === PHASE_WORK_LEGACY;
}

// --- Paths -------------------------------------------------------------------

export function driverDir(repoRoot: string, sessionNumber: number): string {
  return join(sessionRunDir(repoRoot, sessionNumber), DRIVER_DIRNAME);
}

export function instructionPath(repoRoot: string, sessionNumber: number): string {
  return join(driverDir(repoRoot, sessionNumber), INSTRUCTION_FILENAME);
}

export function reportPath(repoRoot: string, sessionNumber: number): string {
  return join(driverDir(repoRoot, sessionNumber), REPORT_FILENAME);
}

export function planPath(repoRoot: string, sessionNumber: number): string {
  return join(driverDir(repoRoot, sessionNumber), PLAN_FILENAME);
}

export function dispositionsPath(repoRoot: string, sessionNumber: number): string {
  return join(driverDir(repoRoot, sessionNumber), DISPOSITIONS_FILENAME);
}

export function runPath(repoRoot: string, sessionNumber: number): string {
  return join(driverDir(repoRoot, sessionNumber), RUN_FILENAME);
}

/** The heartbeat `session run --mailbox` refreshes while it drives the session. */
export const LOOP_FILENAME = "loop.json";

export function loopPath(repoRoot: string, sessionNumber: number): string {
  return join(driverDir(repoRoot, sessionNumber), LOOP_FILENAME);
}

/** The beacon `session wait` refreshes while it listens for an instruction. */
export const WAITER_FILENAME = "waiter.json";

export function waiterPath(repoRoot: string, sessionNumber: number): string {
  return join(driverDir(repoRoot, sessionNumber), WAITER_FILENAME);
}

/**
 * How old a heartbeat may be and still say a loop is driving. Well past the
 * refresh, because the loop's short synchronous git calls can delay a beat.
 */
export const LOOP_STALE_MS = 60_000;

/**
 * Whether a loop is driving this session: its heartbeat is younger than
 * LOOP_STALE_MS. A terminal's name is not an answer -- one can outlive its
 * process or be a different run's.
 */
export function loopAlive(repoRoot: string, sessionNumber: number, now: number = Date.now()): boolean {
  return beating(loopPath(repoRoot, sessionNumber), now);
}

/**
 * Whether a waiter has READ what this session is waiting on: `session
 * wait`'s beacon has been stamped since the wait began.
 *
 * The question the second beta test could not answer. Six hours of
 * `instruction-overdue` say an instruction went unanswered and cannot say
 * whether anybody ever picked it up -- and "the AI is working on it" and
 * "nothing has read it" are two different problems with two different
 * moves.
 *
 * Delivery and not presence, because presence is the wrong question: a
 * waiter prints the instruction it finds and exits, so "a waiter is
 * listening right now" is false for every step an AI is busy answering,
 * and a sentence that fired there would cry wolf on the ordinary case.
 * `session wait` stamps this beacon while it waits and again as it hands an
 * instruction over, so a stamp later than the wait's start is the AI having
 * received it.
 */
export function waiterSeenSince(
  repoRoot: string,
  sessionNumber: number,
  since: string | number,
): boolean {
  const from = typeof since === "string" ? Date.parse(since) : since;
  if (!Number.isFinite(from)) return false;
  try {
    const beat = JSON.parse(readFileSync(waiterPath(repoRoot, sessionNumber), "utf8")) as {
      at?: unknown;
    };
    const at = typeof beat.at === "string" ? Date.parse(beat.at) : Number.NaN;
    return Number.isFinite(at) && at >= from;
  } catch {
    return false;
  }
}

/** A beat file younger than the staleness bound. Unreadable is not beating. */
function beating(path: string, now: number): boolean {
  try {
    const beat = JSON.parse(readFileSync(path, "utf8")) as { at?: unknown };
    const at = typeof beat.at === "string" ? Date.parse(beat.at) : Number.NaN;
    return Number.isFinite(at) && now - at < LOOP_STALE_MS;
  } catch {
    return false;
  }
}

/**
 * What a reader is told to run while a loop is driving. Never `session
 * next`: it registers, takes the lease, and the loop dies with no stop
 * recorded and the answer it had just accepted lost.
 */
export const WAITER_IS_WHAT_IS_RUN =
  "Run `dabbler session wait` again and answer what it prints: under a loop the waiter is " +
  "what the AI runs, and it takes nothing from anybody.";

export function amendmentsPath(repoRoot: string, sessionNumber: number): string {
  return join(driverDir(repoRoot, sessionNumber), AMENDMENTS_FILENAME);
}

export function repairsPath(repoRoot: string, sessionNumber: number): string {
  return join(driverDir(repoRoot, sessionNumber), REPAIRS_FILENAME);
}

export function interruptPath(repoRoot: string, sessionNumber: number): string {
  return join(driverDir(repoRoot, sessionNumber), INTERRUPT_FILENAME);
}

export interface InterruptRequest {
  readonly reason: string;
  readonly requested_at: string;
  /**
   * End the loop as well as the invocation. A plain request is answered by
   * re-invoking the engine with the reason; a stop is answered by halting
   * with `interrupted` on `run.json`, which is what a person pressing Stop
   * means -- and it is honoured wherever the driver next looks, so one that
   * arrives between invocations stops the loop rather than being discarded.
   */
  readonly stop: boolean;
}

/** Ask the driver to end the running invocation; it re-invokes with the reason, or stops. */
export function requestInterrupt(
  repoRoot: string,
  sessionNumber: number,
  reason: string,
  requestedAt: string,
  stop = false,
): InterruptRequest {
  const request: InterruptRequest = { reason, requested_at: requestedAt, stop };
  atomicWriteJsonIndented(interruptPath(repoRoot, sessionNumber), request);
  return request;
}

/** The pending request, removed as it is read; null when there is none. */
export function takeInterrupt(repoRoot: string, sessionNumber: number): InterruptRequest | null {
  const path = interruptPath(repoRoot, sessionNumber);
  let raw: string;
  try {
    raw = readFileSync(path, "utf8");
  } catch {
    return null;
  }
  try {
    unlinkSync(path);
  } catch {
    /* removed between the read and here; the request was still read once */
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    const row = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
    const reason = typeof row["reason"] === "string" ? row["reason"].trim() : "";
    return {
      reason: reason === "" ? "no reason was given" : reason,
      requested_at: typeof row["requested_at"] === "string" ? row["requested_at"] : "",
      stop: row["stop"] === true,
    };
  } catch {
    return { reason: "an interrupt request that could not be read", requested_at: "", stop: false };
  }
}

/**
 * One transcript per engine invocation, numbered by invocation rather than
 * by seq: a rejected step and an interrupted one are each re-invoked under
 * a new seq, and a re-run continues the count, so the seq is not the number
 * of times the engine ran.
 */
export function transcriptPath(
  repoRoot: string,
  sessionNumber: number,
  invocation: number,
): string {
  return join(
    driverDir(repoRoot, sessionNumber),
    `engine-${String(Math.trunc(invocation)).padStart(2, "0")}.log`,
  );
}

// --- Validation --------------------------------------------------------------

/**
 * How hard a schema is held to, and which side of the record is asking.
 *
 * `strict` is every WRITER: what this build writes fits the schema exactly,
 * or the reader's forbearance below would be a licence to be sloppy.
 * `tolerant` is every READER: a member this build has never heard of is
 * read past, because a record written by a newer build is not damage and
 * refusing it costs the reader everything the file does say. Nothing else
 * is relaxed -- a wrong type, a missing required member and a file that is
 * not JSON are refusals either way.
 */
export type Strictness = "strict" | "tolerant";

function validateAgainst<T>(
  record: unknown,
  schemaName: string,
  noun: string,
  strictness: Strictness = "strict",
): T {
  const schema = loadSchemaFile(schemaName);
  const failure =
    strictness === "tolerant"
      ? tolerantSchemaFailure(record, schema, noun)
      : schemaFailure(record, schema, noun);
  if (failure) throw new LedgerError(failure);
  return record as T;
}

export function validateInstruction(
  record: unknown,
  strictness: Strictness = "strict",
): DriverInstruction {
  return validateAgainst<DriverInstruction>(
    record,
    INSTRUCTION_SCHEMA,
    "driver instruction",
    strictness,
  );
}

export function validateReport(record: unknown, strictness: Strictness = "strict"): DriverReport {
  return validateAgainst<DriverReport>(record, REPORT_SCHEMA, "driver report", strictness);
}

/**
 * A work plan's step ids are unique, which a schema cannot say of one
 * member across items: two steps with one id would make a report for
 * either one a report for both.
 */
export function validateWorkPlan(
  record: unknown,
  strictness: Strictness = "strict",
): DriverWorkPlan {
  const plan = validateAgainst<DriverWorkPlan>(
    record,
    WORK_PLAN_SCHEMA,
    "driver work plan",
    strictness,
  );
  const seen = new Set<string>();
  for (const step of plan.steps) {
    if (seen.has(step.id)) {
      throw new LedgerError(
        `driver work plan declares step '${step.id}' twice; step ids are unique within a plan`,
      );
    }
    seen.add(step.id);
  }
  return plan;
}

/**
 * An ordinary session never publishes, so a plan answered now says nothing
 * about releasing. `release` and `hold_release` are refused here, at
 * acceptance; a plan recorded before this rule still carries them and is
 * read as recorded, with both ignored.
 */
export function judgeWorkPlanRelease(plan: DriverWorkPlan): string[] {
  const named = (["release", "hold_release"] as const).filter((key) => plan[key] !== undefined);
  if (named.length === 0) return [];
  return [
    `the plan names ${named.map((key) => `\`${key}\``).join(" and ")}: an ordinary session never ` +
      "publishes, and a release is a session of its own, headed `(release: <version>)` in the " +
      "session plan. Leave the member out",
  ];
}

/**
 * A disposition set names each finding once. The schema cannot say that of
 * one member across items; two entries for one finding would leave the
 * driver to choose which the engine meant.
 */
export function validateDispositions(
  record: unknown,
  strictness: Strictness = "strict",
): DriverDisposition {
  const set = validateAgainst<DriverDisposition>(
    record,
    DISPOSITION_SCHEMA,
    "driver disposition",
    strictness,
  );
  const seen = new Set<number>();
  for (const entry of set.dispositions) {
    if (seen.has(entry.finding_index)) {
      throw new LedgerError(
        `driver disposition answers finding ${entry.finding_index} of round ${set.round} twice; ` +
          "a finding is disposed once",
      );
    }
    seen.add(entry.finding_index);
  }
  return set;
}

export function validateRun(record: unknown, strictness: Strictness = "strict"): DriverRun {
  return validateAgainst<DriverRun>(record, RUN_SCHEMA, "driver run", strictness);
}

/**
 * The set held against the round it answers: the round is recorded, every
 * index names one of its findings, and every finding the round marked
 * blocking is answered. A missing answer is how a finding disappears --
 * the engine fixed two of three and the third was never mentioned -- and
 * the record refuses it rather than leaving the driver to notice.
 */
export function holdDispositionsAgainstRound(
  set: DriverDisposition,
  rounds: readonly Row[],
): DriverDisposition {
  const round = rounds.find((row) => row["round"] === set.round);
  if (round === undefined) {
    throw new LedgerError(
      `driver disposition answers round ${set.round}, which the rounds ledger has not recorded`,
    );
  }
  const findings = Array.isArray(round["findings"]) ? (round["findings"] as Row[]) : [];
  for (const entry of set.dispositions) {
    if (entry.finding_index >= findings.length) {
      throw new LedgerError(
        `driver disposition answers finding ${entry.finding_index} of round ${set.round}, ` +
          `which has ${findings.length} finding(s)`,
      );
    }
  }
  const answered = new Set(set.dispositions.map((entry) => entry.finding_index));
  const unanswered = findings
    .map((finding, index) => (finding["blocking"] === true && !answered.has(index) ? index : -1))
    .filter((index) => index >= 0);
  if (unanswered.length > 0) {
    throw new LedgerError(
      `driver disposition leaves blocking finding(s) ${unanswered.join(", ")} of round ` +
        `${set.round} unanswered; every blocking finding is fixed or rejected`,
    );
  }
  return set;
}

// --- Whole-file reads --------------------------------------------------------

/**
 * One artifact, validated. Absent is null -- a legitimate state, before the
 * answer exists. Unparseable or invalid is a refusal: nothing but the
 * framework writes here, so a bad file is a hand in the record.
 *
 * Read TOLERANTLY, and this is the one place that decides it: every
 * whole-file read goes through here, and every writer is elsewhere. A
 * record carrying a member this build does not know is read for what it
 * does carry, which is what an installed extension needs to survive a
 * newer driver -- and it pays from the next driver-changing session on,
 * because the reader it repairs is the reader that ships.
 */
function readArtifact<T>(
  path: string,
  validate: (record: unknown, strictness: Strictness) => T,
): T | null {
  if (!existsSync(path)) return null;
  let record: unknown;
  try {
    record = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new LedgerError(
      `${path} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return validate(record, "tolerant");
}

export function readInstruction(repoRoot: string, sessionNumber: number): DriverInstruction | null {
  return readArtifact(instructionPath(repoRoot, sessionNumber), validateInstruction);
}

export function readReport(repoRoot: string, sessionNumber: number): DriverReport | null {
  return readArtifact(reportPath(repoRoot, sessionNumber), validateReport);
}

export function readWorkPlan(repoRoot: string, sessionNumber: number): DriverWorkPlan | null {
  return readArtifact(planPath(repoRoot, sessionNumber), validateWorkPlan);
}

export function readDispositions(
  repoRoot: string,
  sessionNumber: number,
): DriverDisposition | null {
  const set = readArtifact(dispositionsPath(repoRoot, sessionNumber), validateDispositions);
  return set === null ? null : holdDispositionsAgainstRound(set, readRounds(repoRoot, sessionNumber));
}

export function readRun(repoRoot: string, sessionNumber: number): DriverRun | null {
  return readArtifact(runPath(repoRoot, sessionNumber), validateRun);
}

// --- Whole-file writes -------------------------------------------------------

// Each writer validates before it writes, so the file on disk is by
// construction one the reader accepts; a writer that trusted its caller
// would be the path by which an invalid answer reached the record.

export function writeInstruction(
  repoRoot: string,
  sessionNumber: number,
  record: unknown,
): DriverInstruction {
  const valid = validateInstruction(record);
  atomicWriteJsonIndented(instructionPath(repoRoot, sessionNumber), valid);
  return valid;
}

export function writeReport(repoRoot: string, sessionNumber: number, record: unknown): DriverReport {
  const valid = validateReport(record);
  atomicWriteJsonIndented(reportPath(repoRoot, sessionNumber), valid);
  return valid;
}

export function writeWorkPlan(
  repoRoot: string,
  sessionNumber: number,
  record: unknown,
): DriverWorkPlan {
  const valid = validateWorkPlan(record);
  atomicWriteJsonIndented(planPath(repoRoot, sessionNumber), valid);
  return valid;
}

export function writeDispositions(
  repoRoot: string,
  sessionNumber: number,
  record: unknown,
): DriverDisposition {
  const valid = holdDispositionsAgainstRound(
    validateDispositions(record),
    readRounds(repoRoot, sessionNumber),
  );
  atomicWriteJsonIndented(dispositionsPath(repoRoot, sessionNumber), valid);
  return valid;
}

/**
 * Forget the disposition set, once the driver has acted on it.
 *
 * An answer here is the CURRENT answer, and a set that has already produced
 * its fix step is a spent one. Left in place it is read again the next time
 * the loop passes through dispositions — and if the round it names has not
 * moved, which is exactly the case when the cap refused to write one, the
 * driver re-issues the same fix without asking anybody. That is a cycle
 * costing an engine turn and a suite run per lap, in the colours of ordinary
 * progress.
 *
 * Removing rather than superseding: the file's whole meaning is "what the
 * engine says to do about the round in hand", and there is no such thing as
 * a stale one worth keeping. The history of a run is its transcripts.
 */
export function clearDispositions(repoRoot: string, sessionNumber: number): void {
  try {
    unlinkSync(dispositionsPath(repoRoot, sessionNumber));
  } catch {
    // Never written, or already gone. Both are the state this asks for.
  }
}

export function writeRun(repoRoot: string, sessionNumber: number, record: unknown): DriverRun {
  const valid = validateRun(record);
  atomicWriteJsonIndented(runPath(repoRoot, sessionNumber), valid);
  return valid;
}

// --- Amending a step ---------------------------------------------------------

export interface AmendInput {
  readonly stepId: string;
  /** The step's files as they should now read, whole. Null leaves them alone. */
  readonly files: readonly string[] | null;
  /** The step's checks as they should now read, whole. Null leaves them alone. */
  readonly checks: readonly { readonly argv: readonly string[] }[] | null;
  readonly reason: string;
  /** Who was working when it was amended, as the record from `start` says. */
  readonly by: string;
  /** Whether a person asked, rather than an engine: an accepted step's checks are a person's to move. */
  readonly byPerson: boolean;
  /** The sessions directory as the person's command names it, for the refusal that prints it. */
  readonly sessionsDir: string;
}

/**
 * Every amendment made to this session's plan, oldest first.
 *
 * There is no schema over these rows and deliberately not: what an
 * amendment records is the step as it stood and as it now stands, and both
 * halves are already validated -- the before by the reader that accepted
 * the plan, the after by `writeWorkPlan` on the way out.
 */
export function readAmendments(repoRoot: string, sessionNumber: number): Row[] {
  return readJsonl(amendmentsPath(repoRoot, sessionNumber), (record) => record);
}

export function readRepairs(repoRoot: string, sessionNumber: number): Row[] {
  return readJsonl(repairsPath(repoRoot, sessionNumber), (record) => record);
}

/** What one repair absorbed, and who says why. */
export interface RepairInput {
  readonly reason: string;
  readonly by: string;
  readonly paths: readonly string[];
  readonly baselineTree: string;
  readonly recordedAt: string;
}

/**
 * Move the baseline the next report is measured against, and say so.
 *
 * The whole of the mechanism: `run.json`'s `baseline_tree` becomes the tree
 * as it now stands, and a row goes to `repairs.jsonl` naming what that
 * absorbed. Nothing else changes -- not the phase, not the stop, not a
 * verdict, not a gate. The stop the operator is repairing under is still
 * there to be re-run.
 */
export function recordRepair(
  repoRoot: string,
  sessionNumber: number,
  input: RepairInput,
): Row {
  const run = readRun(repoRoot, sessionNumber);
  if (run === null) {
    throw new LedgerError(`session ${sessionNumber} was never driven; there is no baseline to move`);
  }
  if (!run.stop) {
    throw new LedgerError(
      `session ${sessionNumber}'s run has not stopped. A running loop reports work through ` +
        "its steps, and moving the baseline under one would hide a step's own change from " +
        "the comparison that judges it",
    );
  }
  const row: Row = {
    schema_version: DRIVER_SCHEMA_VERSION,
    session_number: sessionNumber,
    stop_kind: run.stop.kind,
    step_id: run.stop.step_id ?? null,
    reason: input.reason,
    by: input.by,
    paths: [...input.paths],
    from_baseline: run.baseline_tree,
    to_baseline: input.baselineTree,
    recorded_at: input.recordedAt,
  };
  appendJsonl(repairsPath(repoRoot, sessionNumber), row);
  writeRun(repoRoot, sessionNumber, {
    ...run,
    baseline_tree: input.baselineTree,
    updated_at: input.recordedAt,
  });
  return row;
}

/**
 * What an engine is told at a verb that is a person's: a forced cancel, a
 * forced close, a held release, an accepted step's checks. One sentence for
 * all of them, so the AI is told the same thing wherever it reaches for one,
 * and told what to do instead. Here rather than in session.ts because this
 * module is the one the other imports.
 */
export function personsVerb(
  verb: string,
  does: string,
  how: string,
  instead = "Report the step blocked and say why",
): string {
  return (
    `\`session ${verb}\` is a person's verb, never the engine's: it ` +
    `${does}, and that judgement is not the engine's to make. ${instead}; ${how}.`
  );
}

/**
 * Change what ONE step is measured against.
 *
 * Session 62 asked for exactly this and nothing in the framework could do
 * it: an engine that had correctly diagnosed a step it could not satisfy
 * had no way to say so except by failing three times. So the step's `files`
 * and its `checks` are amendable, with a reason, and the
 * amended plan goes back through `writeWorkPlan` -- an amendment that could
 * write a plan the reader refuses would break the session it meant to save.
 *
 * An accepted step is different in one way and not another. Its report was
 * measured against the step as it stood, and nothing rewrites that -- but
 * its checks are run again against every fix, so a bar still being applied
 * has to be movable by someone. A person may move it: the row says the step
 * had been accepted, and its `before` is what the accepted report was
 * measured against. An engine may not, and is told to hand the proposal to
 * the person. An accepted step's `files` were measured once and nothing
 * measures them again, so they move for nobody.
 *
 * `task` and `releasable` are the declaration, and a step's `id` and `ask`
 * are the work itself -- a session that wants to do different work replans,
 * and replanning is a thing the record can show.
 */
export function amendPlanStep(
  repoRoot: string,
  sessionNumber: number,
  input: AmendInput,
  acceptedSteps: readonly string[],
  amendedAt: string,
): DriverWorkPlan {
  const reason = input.reason.trim();
  if (reason === "") {
    throw new LedgerError(
      "an amendment carries a reason; a bar moved for no stated reason is a bar " +
        "nobody can hold anyone to",
    );
  }
  if (input.files === null && input.checks === null) {
    throw new LedgerError("an amendment changes the step's files, its checks, or both");
  }
  const plan = readWorkPlan(repoRoot, sessionNumber);
  if (plan === null) {
    throw new LedgerError(
      `session ${sessionNumber} has no work plan; there is no step here to amend`,
    );
  }
  const before = plan.steps.find((step) => step.id === input.stepId);
  if (before === undefined) {
    throw new LedgerError(
      `the work plan declares no step '${input.stepId}'; its steps are ` +
        plan.steps.map((step) => `'${step.id}'`).join(", "),
    );
  }
  const afterAcceptance = acceptedSteps.includes(input.stepId);
  if (afterAcceptance && input.files !== null) {
    throw new LedgerError(
      `step '${input.stepId}' has already been accepted, and its files were measured once, ` +
        "when it was; nothing measures them again, so they are not amended. Its checks are " +
        "a person's to amend",
    );
  }
  if (afterAcceptance && !input.byPerson) {
    throw new LedgerError(
      personsVerb(
        "plan amend",
        `moves the checks of step '${input.stepId}', which was accepted and is measured ` +
          "again against every fix",
        `the person runs: dabbler session plan amend --sessions-dir ${input.sessionsDir.replace(/\\/g, "/")} ` +
          `--step ${input.stepId} --checks-file <path> --reason "<why>"`,
        "Report the step blocked, with the proposed checks and the reason in --notes",
      ),
    );
  }
  const after = {
    ...before,
    ...(input.files === null ? {} : { files: [...input.files] }),
    ...(input.checks === null ? {} : { checks: input.checks.map((check) => ({ argv: [...check.argv] })) }),
  };
  // The plan phase's own judge: an amendment is not a way around it.
  const refused = input.checks === null ? [] : judgeCheckPrograms({ steps: [after] });
  if (refused.length > 0) throw new LedgerError(refused.join("\n"));
  const amended = writeWorkPlan(repoRoot, sessionNumber, {
    ...plan,
    steps: plan.steps.map((step) => (step.id === input.stepId ? after : step)),
  });
  appendJsonl(amendmentsPath(repoRoot, sessionNumber), {
    schema_version: DRIVER_SCHEMA_VERSION,
    session_number: sessionNumber,
    step_id: input.stepId,
    reason,
    by: input.by,
    amended_at: amendedAt,
    ...(afterAcceptance ? { after_acceptance: true } : {}),
    before: { files: [...before.files], checks: before.checks },
    after: { files: after.files, checks: after.checks },
  });
  return amended;
}

/** Who replaces a stopped session's remaining steps: a person, and nobody else. */
export const REMAINDER_REPLACED_BY = "the operator";

export interface RemainderInput {
  /** The steps that replace every step not yet accepted, as the person's file holds them. */
  readonly steps: unknown;
  readonly reason: string;
  /** Whether a person asked; only a person may, so the row names the operator. */
  readonly byPerson: boolean;
  /** The sessions directory as the person's command names it, for the refusal that prints it. */
  readonly sessionsDir: string;
}

/**
 * Replace every step a stopped session has not yet done.
 *
 * A plan found wrong partway had two ways on: run it to its end, or roll the
 * whole session back. This is the third, and it is a person's: what the
 * session will do next is changing, so an engine drafts the file and the
 * person runs the verb. Accepted steps were measured as they stood and stay
 * where they are; the new steps follow them. Only at a stop in the work
 * phase -- a running loop is asking for a step, and past the work phase
 * there is no remainder left to replace.
 */
export function replaceRemainingSteps(
  repoRoot: string,
  sessionNumber: number,
  input: RemainderInput,
  amendedAt: string,
): DriverWorkPlan {
  if (!input.byPerson) {
    throw new LedgerError(
      personsVerb(
        "plan amend --remaining-file",
        "replaces the steps this session has not yet done",
        `the person runs: dabbler session plan amend --sessions-dir ${input.sessionsDir.replace(/\\/g, "/")} ` +
          '--remaining-file <path> --reason "<why>"',
        "Write the steps to a file and give the person its path and the reason",
      ),
    );
  }
  const reason = input.reason.trim();
  if (reason === "") {
    throw new LedgerError("an amendment carries a reason; steps replaced for no stated reason are steps nobody can hold anyone to");
  }
  const run = readRun(repoRoot, sessionNumber);
  if (run === null || !run.stop) {
    throw new LedgerError(
      `session ${sessionNumber} has not stopped. Its remaining steps are replaced at a stop, ` +
        "while no step is being asked for",
    );
  }
  if (run.phase !== "work" && run.phase !== "steps") {
    throw new LedgerError(
      `session ${sessionNumber} stopped in its '${run.phase}' phase, past its steps: there are ` +
        "no remaining steps to replace",
    );
  }
  const plan = readWorkPlan(repoRoot, sessionNumber);
  if (plan === null) {
    throw new LedgerError(`session ${sessionNumber} has no work plan; there are no steps here to replace`);
  }
  if (!Array.isArray(input.steps) || input.steps.length === 0) {
    throw new LedgerError(
      'the file holds the steps that replace the remainder: a list of at least one ' +
        '{"id", "ask", "files", "checks"}',
    );
  }
  // The steps alone first, so a refusal names the file's own indices.
  const replacing = validateWorkPlan({ ...plan, steps: input.steps }).steps;
  const accepted = plan.steps.filter((step) => run.accepted_steps.includes(step.id));
  const named = replacing.filter((step) => run.accepted_steps.includes(step.id)).map((step) => `'${step.id}'`);
  if (named.length > 0) {
    throw new LedgerError(
      `the file names ${named.join(", ")}, already accepted: an accepted step is measured as it ` +
        "stood and is not replaced. Leave it out, and give a new step another id",
    );
  }
  const refused = judgeCheckPrograms({ steps: replacing });
  if (refused.length > 0) throw new LedgerError(refused.join("\n"));
  const replaced = plan.steps.filter((step) => !run.accepted_steps.includes(step.id));
  const amended = writeWorkPlan(repoRoot, sessionNumber, { ...plan, steps: [...accepted, ...replacing] });
  appendJsonl(amendmentsPath(repoRoot, sessionNumber), {
    schema_version: DRIVER_SCHEMA_VERSION,
    session_number: sessionNumber,
    step_id: null,
    remaining: true,
    reason,
    // Not who was working: the engine the session started with did not do this.
    by: REMAINDER_REPLACED_BY,
    amended_at: amendedAt,
    stop_at: run.stop.at,
    before: { steps: replaced },
    after: { steps: replacing },
  });
  return amended;
}

export interface RoundCapInput {
  readonly cap: number;
  readonly reason: string;
  /** Who was working when it was amended, as the record from `start` says. */
  readonly by: string;
}

/**
 * Move the verification round cap this run verifies under.
 *
 * The cap used to come off any `next` call -- `--max-rounds` always won over
 * the persisted value and recorded nothing -- and it moves in BOTH
 * directions: a cap at or below the rounds already run ends the loop on the
 * spot, which is a verification-reducing act. Reachable by anyone who typed
 * a command, attributable to nobody.
 *
 * So it moves here, where the change carries a reason and who was working,
 * read from the record `start` wrote rather than typed: a name an engine
 * types proves nothing, and asking for one was a question whose answer
 * changed nothing. No gate reads either. What the row buys is that the
 * reason EXISTS, next to the rounds already run, reviewable at the close,
 * instead of a bare number appearing on `run.json` with no reason at all.
 */
export function amendRoundCap(
  repoRoot: string,
  sessionNumber: number,
  input: RoundCapInput,
  amendedAt: string,
): DriverRun {
  const reason = input.reason.trim();
  if (reason === "") {
    throw new LedgerError(
      "an amendment carries a reason; a cap moved for no stated reason is the bare " +
        "number this replaces",
    );
  }
  if (!Number.isInteger(input.cap) || input.cap < 1) {
    throw new LedgerError(
      `a round cap is a whole number of rounds, at least one; '${input.cap}' is not`,
    );
  }
  const run = readRun(repoRoot, sessionNumber);
  if (run === null) {
    throw new LedgerError(
      `session ${sessionNumber} was never driven; there is no run whose cap this could move`,
    );
  }
  // A cap the operator believes they set is worse than one they were told
  // they cannot -- the rule this file already states about `--max-rounds` on
  // a driving call, and this is the other place it applies. Once the loop
  // has written a cap terminal, `noRoundReason` reads that row ahead of the
  // cap, so a raised number here is accepted, recorded in `amendments.jsonl`
  // and inert. Session 137, 2026-09-09, raised the cap from 3 to 5 twenty
  // seconds after the terminal was written and never opened round 5.
  const terminal = readRounds(repoRoot, sessionNumber).find((row) =>
    TERMINAL_ROW_TYPES.has(String(row["type"])),
  );
  if (terminal !== undefined) {
    throw new LedgerError(
      `session ${sessionNumber} already carries its terminal ` +
        `'${String(terminal["type"])}' row at round ${String(terminal["round"])}, and ` +
        "a cap raised past a terminal changes nothing: the terminal is read " +
        "before the cap is. Rounds past a terminal are BOUGHT, with a reason as " +
        'this amendment carries one: `dabbler verify reopen --rounds <N> --reason "<why>"`',
    );
  }
  const before = run.verification?.max_rounds ?? null;
  const amended = writeRun(repoRoot, sessionNumber, {
    ...run,
    verification: {
      max_rounds: input.cap,
      transport: run.verification?.transport ?? null,
    },
    updated_at: amendedAt,
  });
  appendJsonl(amendmentsPath(repoRoot, sessionNumber), {
    schema_version: DRIVER_SCHEMA_VERSION,
    session_number: sessionNumber,
    step_id: null,
    reason,
    by: input.by,
    amended_at: amendedAt,
    // Beside the change, because a cap is only readable against the rounds
    // it is being moved past: 4 after three rounds buys a review, and 1
    // after three ends one.
    rounds_run: readRounds(repoRoot, sessionNumber).length,
    before: { max_rounds: before },
    after: { max_rounds: input.cap },
  });
  return amended;
}

// --- Shaping a report --------------------------------------------------------

/**
 * The paths an engine types, made into the paths the schema admits: trimmed,
 * forward slashes, no leading `./`, no blanks, each once. Anything the
 * schema still refuses after this -- an absolute path, a `..` -- is refused
 * with the schema's own sentence rather than repaired, because a path that
 * needs repairing is a path the engine did not mean.
 */
export function normalizeChangedFiles(raw: readonly string[]): string[] {
  const seen = new Set<string>();
  const files: string[] = [];
  for (const entry of raw) {
    const path = entry.trim().replace(/\\/g, "/").replace(/^(\.\/)+/, "");
    if (!path || seen.has(path)) continue;
    seen.add(path);
    files.push(path);
  }
  return files;
}

export interface ReportInput {
  readonly sessionNumber: number;
  readonly seq: number;
  readonly stepId: string;
  readonly status: string;
  /** Null when the report named none: the driver takes the step's files from the diff. */
  readonly files: readonly string[] | null;
  readonly testsRun: string | null;
  readonly notes: string;
}

/** The flags of `dabbler session report`, as the record the schema judges. */
export function shapeReport(input: ReportInput, reportedAt: string): Record<string, unknown> {
  return {
    schema_version: DRIVER_SCHEMA_VERSION,
    seq: input.seq,
    session_number: input.sessionNumber,
    step_id: input.stepId,
    status: input.status,
    files_changed: normalizeChangedFiles(input.files ?? []),
    ...(input.files === null ? { files_from_diff: true } : {}),
    tests_run: input.testsRun,
    notes: input.notes,
    reported_at: reportedAt,
  };
}

// --- The watcher -------------------------------------------------------------
//
// Two silences look identical from outside: an engine thinking, and an
// engine that has stopped. Nothing here observes the engine -- it is the
// person's own CLI, which is the property the pull was built for -- so the
// rule is read from the three things the conversation of files already
// says: an instruction was issued, nothing answered it, and the tree has
// not moved since. Past the threshold, that is the second silence.
//
// It is stated ONCE, here, and rendered by whoever is watching: the Dabbler
// terminal under the pull, the driver's own log under the push. A second
// statement of it in a renderer is the drift this file's own header
// forbids.

/** The engine is thinking, or nobody is owed anything. Nothing to say. */
/**
 * How many liveness thresholds a job may run, still writing, before the
 * progress clock names it anyway. Five: the configured threshold governs
 * both clocks, and a job five thresholds deep whose only signal is that
 * its log grows is the semantic-spin case the liveness clock is blind to.
 */
export const JOB_SPIN_MULTIPLIER = 5;

export const WATCHER_QUIET = "quiet";
/** An instruction is outstanding, unanswered, over a tree that has not moved. */
export const WATCHER_OUTSTANDING = "instruction-outstanding";
/**
 * A job is running, past the threshold, and writing nothing.
 *
 * The second counterparty, and the one the first rule is structurally blind
 * to: it is quiet whenever `run.job` is set, and under the pull the
 * outstanding instruction during long work is a `wait` re-issued with a
 * fresh stamp on every call — so a wedged verification round reads as the
 * healthiest thing in the record for as long as the engine keeps polling.
 */
export const WATCHER_JOB_OUTSTANDING = "job-outstanding";

export type WatcherState =
  | typeof WATCHER_QUIET
  | typeof WATCHER_OUTSTANDING
  | typeof WATCHER_JOB_OUTSTANDING;

export interface WatcherReading {
  readonly state: WatcherState;
  /** Seconds the instruction or the job has been outstanding; zero when quiet. */
  readonly sinceSeconds: number;
  /** The job being watched, on `job-outstanding` only. */
  readonly job?: string;
  /**
   * Which clock expired: acknowledgment (nothing observed since the
   * instruction), liveness (a job stopped writing), or progress (edits
   * happened, then stopped, and no answer came). Null when quiet.
   * Separate clocks because responsiveness is not progress: an engine can
   * look alive forever while advancing nothing.
   */
  readonly clock?: "acknowledgment" | "liveness" | "progress";
  /** What a supervisor should DO about it, in words the record can carry. */
  readonly recommended_action?: string;
}

export interface WatcherInputs {
  readonly instruction: DriverInstruction | null;
  readonly run: DriverRun | null;
  /**
   * When this conversation was last answered, or null when it never was.
   *
   * The answer FILES, not the run record. `issue` writes the instruction and
   * saves the run a millisecond later, so a run stamped after the issuing is
   * every outstanding instruction there has ever been -- a signal that reads
   * "answered" always is worse than none.
   */
  readonly answeredAt: string | null;
  /**
   * When the working tree was last touched, or null when that is unknown.
   *
   * A thunk rather than a value because it costs a `git status`, and the
   * cheap tests above it settle most polls: a probe run on a poll that could
   * not have used its answer is a git call per 500ms for nothing.
   */
  readonly treeTouchedAt: () => string | null;
  /**
   * Whether the running job's log has grown since the last look, or null
   * when nothing has looked yet.
   *
   * A thunk for the same reason as the tree probe, and the same
   * discrimination: a growing log is a job working, exactly as a moved tree
   * is an engine working. `null` on a first look is not silence — nothing
   * has been compared — so the rule waits for a second one.
   */
  readonly jobLogGrew?: () => boolean | null;
}

/** The instruction kinds that expect an engine answer. `wait` and `done` do not. */
const ANSWERABLE_KINDS: readonly string[] = ["step", "rejection", "interrupt"];

const QUIET: WatcherReading = { state: WATCHER_QUIET, sinceSeconds: 0 };

/**
 * Which silence this is, from the records alone.
 *
 * Quiet through every one of the ordinary ones: nothing asked for; an
 * instruction that expects no answer; a run that has stopped, which is a
 * row of its own and not this one; a job running, which is the framework
 * working rather than the engine; an answer written after the instruction
 * was issued, whether or not the driver has read it yet; a tree touched
 * since, which is the engine editing; and anything inside the threshold.
 */
export function watcherReading(
  inputs: WatcherInputs,
  thresholdSeconds: number,
  now: Date = new Date(),
): WatcherReading {
  const run = inputs.run;
  // A stop is a row of its own and not this one, whichever counterparty is
  // silent behind it.
  if (run?.stop) return QUIET;

  // The framework's own work first, because while a job runs the engine
  // owes nothing: the instruction in hand is a `wait`, which by
  // construction expects no written answer, and under the pull it is
  // re-issued with a fresh stamp on every call. Every test the engine rule
  // makes would read healthy for as long as the operator kept polling a
  // wedged round.
  const job = run?.job ?? null;
  if (job) {
    const started = Date.parse(job.started_at);
    if (!Number.isFinite(started)) return QUIET;
    const running = Math.trunc((now.getTime() - started) / 1000);
    if (running <= thresholdSeconds) return QUIET;
    // A growing log is a job working -- up to a point. JOB_SPIN_MULTIPLIER
    // thresholds past
    // its start, output that only ever grows is the semantic-spin case, and
    // the progress clock names it even while the bytes flow.
    if (inputs.jobLogGrew?.() !== false) {
      if (running <= thresholdSeconds * JOB_SPIN_MULTIPLIER) return QUIET;
      return {
        state: WATCHER_JOB_OUTSTANDING,
        sinceSeconds: running,
        job: job.name,
        clock: "progress",
        recommended_action:
          `the job has run ${Math.trunc(running / Math.max(1, thresholdSeconds))}x past its threshold and is still writing; ` +
          `read ${job.log} -- output that only grows can be a spin, and ending it is the operator's call.`,
      };
    }
    return {
      state: WATCHER_JOB_OUTSTANDING,
      sinceSeconds: running,
      job: job.name,
      clock: "liveness",
      recommended_action:
        `read the tail of ${job.log}; a finished job is collected by the ` +
        "next `session next`, and ending a wedged one is the operator's call.",
    };
  }

  const instruction = inputs.instruction;
  if (instruction === null) return QUIET;
  if (!ANSWERABLE_KINDS.includes(instruction.kind)) return QUIET;
  const issued = Date.parse(instruction.issued_at);
  if (!Number.isFinite(issued)) return QUIET;
  const answered = Date.parse(inputs.answeredAt ?? "");
  if (Number.isFinite(answered) && answered > issued) return QUIET;
  const elapsed = Math.trunc((now.getTime() - issued) / 1000);
  if (elapsed <= thresholdSeconds) return QUIET;
  const touched = Date.parse(inputs.treeTouchedAt() ?? "");
  if (Number.isFinite(touched) && touched > issued) {
    // Edits happened -- responsiveness -- but responsiveness is not
    // progress. Recent edits are an engine working and say nothing; edits
    // that STOPPED, with the answer still owed, are the progress clock,
    // and the old rule read them as healthy forever.
    const sinceTouch = Math.trunc((now.getTime() - touched) / 1000);
    if (sinceTouch <= thresholdSeconds) return QUIET;
    return {
      state: WATCHER_OUTSTANDING,
      sinceSeconds: sinceTouch,
      clock: "progress",
      recommended_action:
        "edits happened and stopped without a report; the outstanding " +
        "instruction's answer_command is what is owed.",
    };
  }
  // Nothing observed at all since the instruction: the acknowledgment
  // clock, and past five thresholds it stops being "slow to start" and
  // becomes the progress clock's problem too.
  return {
    state: WATCHER_OUTSTANDING,
    sinceSeconds: elapsed,
    clock: elapsed > thresholdSeconds * 5 ? "progress" : "acknowledgment",
    recommended_action:
      "nothing has been observed since the instruction was issued; " +
      "re-invoke the engine -- `dabbler session next` prints the " +
      "outstanding instruction again.",
  };
}

/**
 * When the working tree was last touched, or null.
 *
 * The mtime of the newest path `git status --porcelain` names -- the files
 * an engine's edits show up in. A tree with nothing changed answers null,
 * which is not "long ago": it is "this signal has nothing to say", and the
 * rule above treats it as such rather than as evidence of a stall.
 *
 * A path git had to quote is read as it was written, quotes and all, and
 * fails to stat. That costs the probe one path and never the reverse: the
 * watcher speaks one silence too many, it does not miss one.
 *
 * `.dabbler/` is skipped whatever the repository's ignore rules say. The
 * question is whether the ENGINE is editing, and the framework's own record
 * -- this very instruction, written a moment ago -- is not an answer to it.
 * A project that has not ignored the machine directory would otherwise
 * report a tree touched by the act of asking.
 */
export function treeTouchedAt(repoRoot: string): string | null {
  const status = runGit(repoRoot, ["status", "--porcelain"]);
  if (status.code !== 0) return null;
  let newest = 0;
  for (const line of status.stdout.split("\n")) {
    if (line.length < 4) continue;
    const named = line.slice(3);
    // A rename reports `old -> new`; the new name is the one that was written.
    const path = named.includes(" -> ") ? named.slice(named.indexOf(" -> ") + 4) : named;
    if (path === MACHINE_DIRNAME || path.startsWith(`${MACHINE_DIRNAME}/`)) continue;
    try {
      const at = statSync(join(repoRoot, path)).mtimeMs;
      if (at > newest) newest = at;
    } catch {
      // Gone between the status and the stat, or a name git quoted. Either
      // way it contributes nothing rather than failing the probe.
    }
  }
  return newest === 0 ? null : new Date(newest).toISOString();
}

/**
 * The rule, applied to one session's driver directory.
 *
 * A record that will not parse is quiet: the watcher is a courtesy, and a
 * courtesy that threw would take the terminal with it.
 */
export function readWatcher(
  repoRoot: string,
  sessionNumber: number,
  thresholdSeconds: number,
  now: Date = new Date(),
  jobLogGrew?: () => boolean | null,
): WatcherReading {
  let instruction: DriverInstruction | null;
  let run: DriverRun | null;
  let answeredAt: string | null;
  try {
    instruction = readInstruction(repoRoot, sessionNumber);
    run = readRun(repoRoot, sessionNumber);
    answeredAt = lastAnsweredAt(repoRoot, sessionNumber);
  } catch {
    return QUIET;
  }
  return watcherReading(
    {
      instruction,
      run,
      answeredAt,
      treeTouchedAt: () => treeTouchedAt(repoRoot),
      // A caller that has been reading the log already knows whether it
      // grew -- the terminal drains it every 500ms -- so it supplies the
      // answer. One that has not compares sizes itself, here.
      jobLogGrew: jobLogGrew ?? (() => jobLogGrewSince(repoRoot, sessionNumber, run)),
    },
    thresholdSeconds,
    now,
  );
}

/**
 * Whether the running job's log is bigger than the last time this asked.
 *
 * The size is remembered in this process, not on disk: the question is "has
 * it moved since I last looked", and a value on disk would answer a
 * different one and would be a record the machine owns for nobody.
 *
 * Keyed on the job's IDENTITY -- its name, its log path and the moment it
 * started -- rather than on the path alone. A re-run starts a new job under
 * the same name, which truncates and re-uses the same log; compared against
 * the last one's size it would read as "shrunk, therefore silent" on its
 * first look, and warn about a job that had barely begun.
 */
const jobLogSizes = new Map<string, number>();

function jobLogGrewSince(
  repoRoot: string,
  sessionNumber: number,
  run: DriverRun | null,
): boolean | null {
  const job = run?.job;
  const log = job?.log;
  if (!job || !log) return null;
  const path = join(repoRoot, ...log.split("/"));
  const identity = `${sessionNumber}\0${job.name}\0${log}\0${job.started_at}`;
  let size: number;
  try {
    size = statSync(path).size;
  } catch {
    // No log yet is not silence: the runner creates it as it starts.
    return null;
  }
  const seen = jobLogSizes.get(identity);
  jobLogSizes.set(identity, size);
  return seen === undefined ? null : size > seen;
}

/**
 * The newest stamp on any of the three files an instruction is answered
 * with, or null when none has been written.
 *
 * All three, because an instruction names one of them and the watcher does
 * not care which: a work plan, a step report and a disposition set are the
 * same event as far as "the engine came back" is concerned.
 */
function lastAnsweredAt(repoRoot: string, sessionNumber: number): string | null {
  const stamps = [
    readReport(repoRoot, sessionNumber)?.reported_at,
    readWorkPlan(repoRoot, sessionNumber)?.recorded_at,
    readDispositions(repoRoot, sessionNumber)?.recorded_at,
  ].filter((at): at is string => typeof at === "string" && at !== "");
  return stamps.length === 0 ? null : stamps.reduce((latest, at) => (at > latest ? at : latest));
}

// --- Rendering a stop for a person -------------------------------------------
//
// The record keeps `kind`, `class`, `reason` and `step_id`, and gates and
// tests read those. A person reads words, and the words are made here and
// nowhere else: the driver's stderr line, the
// `dabbler status` task row and the Dabbler terminal all call this, so none
// of them can word a stop differently from the others.
//
// What the words may say is bounded by what the framework can see. It can
// say the session is paused, which bound the loop met, that the command
// which met it has ended while the session stays in flight, and who is
// expected to act next. It may NOT say the engine is working on it: under
// the pull the framework cannot see the engine at all, and a sentence that
// claimed otherwise would have a person waiting on a process that is gone.

/** The parts of a stop the rendering reads. Every one is on `run.json`. */
export interface StopRecord {
  readonly kind: string;
  /**
   * Which refusal this was, where the kind is too coarse to act on.
   *
   * A kind is the bound the loop met, and four unlike things meet the
   * `verification` bound: a round that ended without a verdict, a dispute
   * the framework refused to write, a cap reached over findings that
   * cannot be shown remediated, and a cap terminal met by a tree that has
   * moved. They have four actors and four next moves, and keying the
   * words on the kind alone is what printed one sentence for all of them.
   * Absent is not a fifth situation: it means the kind is the whole of
   * what this stop is, which is true of every run written before this.
   */
  readonly code?: string | null;
  readonly reason: string;
  readonly step_id?: string | null;
  readonly at?: string;
}

/** The parts of the run the rendering reads beside the stop. */
export interface StopContext {
  readonly session_number: number;
  readonly phase: string;
  /** The adapter the run names. `cli` is the pull: the framework invokes no engine. */
  readonly engine?: string;
  /** The Mechanic's delegation in force: only `unattended` and `attended` name a Mechanic among the ways on. */
  readonly mechanic?: string;
  /** The run's stops so far: one that recurs on its step leads its ways on with the check. */
  readonly stop_history?: readonly {
    readonly kind: string;
    readonly code?: string | null;
    readonly step_id?: string | null;
    readonly at?: string;
  }[];
}

/**
 * Who the framework expects to make the next move.
 *
 * `either` is the pull's honest answer and not a hedge: the framework
 * cannot see the engine, so the next call comes from the engine if its loop
 * is still going and from the person if it is not. Under the push nothing
 * calls back but a person, and `either` is a person.
 */
export type StopActor = "engine" | "operator" | "either";

/** One way on from a stop: what it is, what it costs, and the command that makes it. */
export interface StopChoice {
  /** The move, imperative and short: "Buy another verification round". */
  readonly label: string;
  /** What choosing it costs or gives up -- a provider call, a repair, the session. */
  readonly cost: string;
  /** The exact command that carries it out. A person may run it, or an engine may. */
  readonly command: string;
}

export interface StopRendering {
  /** "Session 094 paused (verification)". */
  readonly headline: string;
  /** What happened in plain words, then the stop's own reason. */
  readonly happened: string;
  /** That the command which met the stop has ended, and the session has not. */
  readonly ended: string;
  /** Who acts next, as a sentence. The field beside it is the fact. */
  readonly next: string;
  readonly actor: StopActor;
  /**
   * The ways on, best first -- the first is what the framework would
   * choose. Never fewer than two: a question with one answer is a
   * notification -- except the wait for funds, which is one.
   */
  readonly choices: readonly StopChoice[];
  /**
   * The choices as lines under the sentence that named them, formatted
   * once. Every surface that prints a stop prints these; a second
   * spelling beside them is a second thing to keep in step.
   */
  readonly ways: string;
  /** All of it, for a surface that renders one string. */
  readonly text: string;
}

/** The engine name a pulled run records: nothing invokes the engine. */
export const PULL_ENGINE = "cli";

/**
 * The way on when the AI answers from its own CLI: the pull it began with.
 * It re-enters the phase the stop was in, and what it prints is the AI's next
 * instruction -- so it is the AI that runs it, in the chat the person is
 * already talking to. Nothing waits for it and there is no button for it.
 */
const PULL_RESUME = "dabbler session next";

/** How a person carries a pulled run on: by saying so, to the AI. */
const RESUME_SESSION = `ask your AI to run \`${PULL_RESUME}\` in its chat`;

/**
 * What a stop IS, per situation: the sentence that opens it, who acts, and
 * the ways on.
 *
 * Keyed on the stop's `code` where it has one and its `kind` where it does
 * not, because a kind is the bound the loop met and not the situation a
 * person is in. Four unlike things meet the `verification` bound -- a round
 * that ended without a verdict, a dispute the framework refused to write, a
 * cap reached over findings that cannot be shown remediated, and a cap
 * terminal met by a tree that has moved -- and one sentence for all four is
 * what the operator called clear as mud.
 *
 * `moves` is handed the parts a command is spelled out of rather than
 * building them itself: the resume verb is the mode's, and a sentence
 * written here that named the other one would be wrong for every session
 * run the other way.
 */
interface StopSituation {
  /** What happened, before the record's own reason is added to it. */
  readonly what: string;
  /** Who the framework expects to act, before the mode collapses `either`. */
  readonly actor: StopActor;
  readonly moves: (parts: MoveParts) => readonly StopChoice[];
}

/** The pieces every situation's commands are spelled out of. */
interface MoveParts {
  /** `dabbler session next` under the pull, `dabbler session drive` under the push. */
  readonly resume: string;
  /** The phase a resume re-enters. */
  readonly phase: string;
  /** " 'widget'" when the stop was on a step, empty when it was not. */
  readonly step: string;
  /** The session's number, as its run folder names it. */
  readonly session: number;
}

/**
 * Ending it, which is a way on from every stop a person owns and never the
 * first one. It names no session, because the one in flight is the one it
 * means, and it carries --force because a stop is the person's to answer:
 * that form is refused to an engine, which has its own -- the session's
 * number and a reason -- for a session it is working and should not go on.
 */
function cancelChoice(): StopChoice {
  return {
    label: "Cancel the session -- yours to run, never the engine's",
    cost:
      "The session ends with your reason on the record. What the working " +
      "tree already carries stays where it is; nothing is unwound.",
    command: "dabbler session cancel --force --reason \"<why>\"",
  };
}

/**
 * The verb that changes a step's checks on the record, as a refusal and a
 * stop name it. Here rather than in drive.ts because this module is the
 * one the other imports.
 */
export const AMEND_CHECKS_COMMAND =
  'dabbler session plan amend --step <id> --checks-file <path> --reason "<why>"';

/**
 * The way past a check an earlier, accepted step declared: that amendment
 * refuses an engine, so naming the verb to it would send it to a refusal.
 */
export const ACCEPTED_CHECK_WAYS =
  "A check an earlier, accepted step declared is the operator's to amend, never the " +
  "engine's: report the step --status blocked, with the proposed checks and the reason in --notes.";

/**
 * The third way to end a session, beside carrying on and cancelling: back to
 * where it started. A person's, because what a cancel leaves in the tree
 * was how unverified work reached a trunk, and an engine cannot judge that
 * a session's objectives still stand.
 */
function rollbackChoice(): StopChoice {
  return {
    label:
      "Roll back to the start of this session -- yours to run, never the " +
      "engine's: the tree back where it started, the work kept, the session plan kept",
    cost:
      "The work is kept: what no commit holds as one commit on the local branch " +
      "dabbler/rolled-back/s<N>-<time>, and a landed commit in history under its revert. " +
      "Discarded are the session's place in the run, its rounds and its test runs; it goes " +
      "back to not-started with your reason on the record. Amend the plan, then start it again.",
    command: 'dabbler session rollback --reason "<why>"',
  };
}

/**
 * Going past the stop on a person's authority: a rule may be waived and a
 * record may never be falsified, so the cost says what is let through and
 * what the record will say. Of a release session's stops, only `unserved`:
 * the verb refuses the rest.
 */
function waiveChoice(letThrough: string): StopChoice {
  return {
    label: "Go past this stop on your authority -- yours to run, never the engine's",
    cost:
      `${letThrough} What was unmet stays written as unmet, beside your reason and your ` +
      "name; the session closes complete with its verdict what it truly was, and the close " +
      "says it had an authorised exception. The waiver is of this stop only: a later stop, or " +
      "the same rule over a tree that has moved since, needs its own.",
    command: 'dabbler session waive --reason "<why>"',
  };
}

const WAIVE_STEP = waiveChoice(
  "The step is accepted where it stands, and its checks are run once more so its row carries each one's real result. Only a step of the work plan.",
);
const WAIVE_TESTS = waiveChoice(
  "The session goes back to the run of record still failed: the failed suite is left red and not run again, every other suite runs, and the close's suite gate reads the waiver instead of refusing.",
);
const WAIVE_VERIFICATION = waiveChoice(
  "The session goes on to the run of record with the verdict as it stands -- none, or the findings as they are -- and the close's verification gate reads the waiver instead of refusing.",
);
const WAIVE_CLOSE = waiveChoice(
  "The gates this close named are recorded as waived, and the close completes this session and no other.",
);
const WAIVE_UNSERVED = waiveChoice(
  "The release goes on to the close with its tag on origin and the identities the Marketplace did not serve named in the record, and the close's publication gate reads the waiver instead of refusing.",
);

/**
 * Reviewing the work yourself: a way on from a verification stop that costs
 * no model call and leaves the session one a release can carry. A person's,
 * because the verdict it records is theirs and names them.
 */
const PERSON_REVIEW: StopChoice = {
  label: "Review the work yourself -- yours to run, never the engine's",
  cost:
    "Your time: run it without --reason first, and it shows you what a reviewer would see -- the plan, " +
    "what changed, every finding and how it was answered -- and changes nothing. With your reason, the " +
    "verdict is REVIEWED_BY_PERSON with your name on the record, no model is called, and a release accepts it. " +
    "It never replaces a VERIFIED verdict: where the Primary Reviewer verified the session, it refuses and " +
    "a round reviews what changed since.",
  command: 'dabbler verify person-review --reason "<why>"',
};

/**
 * What the record will say once a stop of this kind is waived: the waiver's
 * own cost words, for the card a person reads before authorising. Null for a
 * kind with nothing to go past.
 */
export function waiverConsequence(kind: string): string | null {
  const choice = ({
    "rejected-thrice": WAIVE_STEP,
    tests: WAIVE_TESTS,
    verification: WAIVE_VERIFICATION,
    close: WAIVE_CLOSE,
    unserved: WAIVE_UNSERVED,
  } as Record<string, StopChoice>)[kind];
  return choice === undefined ? null : choice.cost;
}

/**
 * Opening a Mechanic: what a developer does when stuck -- another instance,
 * with a fresh context, told to get things going again. A way on from every
 * stop, ahead of ending it; the brief it reads says what it may touch.
 */
const MECHANIC_CHOICE: StopChoice = {
  label: "Open a Mechanic -- a fresh AI instance, at least as capable as the author, that diagnoses and recommends",
  cost:
    "One conversation on the model you pick. It acts only when you agree, makes the smallest fix " +
    "that lets the session carry on, and records it in the mechanic log for the reviewer to judge.",
  command: "dabbler consult --mechanic",
};

/**
 * An independent check of a stop that keeps coming back: asked for, never
 * run by the framework, and advice that never gates the person.
 */
const CHECK_CHOICE: StopChoice = {
  label: "Check this stop -- it has stopped this step before: a provider that is not the author's reads the record and says whose it is",
  cost:
    "One provider call. It is advice only: it names a way within the rules where it finds one, is kept in " +
    "the run's exceptions.jsonl, and refuses nothing.",
  command: "dabbler triage",
};

/**
 * A report for the framework's maintainers of a stop that keeps coming back:
 * written when asked for, read by the person, and sent by nobody else.
 */
const REPORT_CHOICE: StopChoice = {
  label: "Report this stop to Dabbler -- if the framework is the wall, a short report for its maintainers",
  cost:
    "One provider call. It writes a file under .dabbler/reports/ for you to read and send yourself; what it " +
    "recognises as this repository's is replaced, it may not catch everything, and nothing is sent.",
  command: "dabbler session defect-report",
};

/** Whether the run stopped the same way on the same step before this stop. */
function recurs(stop: StopRecord, run: StopContext): boolean {
  return (run.stop_history ?? []).some(
    (row) =>
      row.at !== stop.at &&
      row.kind === stop.kind &&
      (row.code ?? null) === (stop.code ?? null) &&
      (row.step_id ?? null) === (stop.step_id ?? null),
  );
}

/** Carrying on from where it stopped, which most situations spell their own way. */
function carryOn(parts: MoveParts, label: string, cost: string): StopChoice {
  return { label, cost, command: `${parts.resume}` };
}

/** The verb that buys a verification round a cap refused, with what it costs. */
const REOPEN_COMMAND = 'dabbler verify reopen --rounds 1 --reason "<why>"';
const REOPEN_COST =
  "One more verification round -- a provider call for the verifier and the " +
  "round's own clock -- recorded as your decision to spend it. It buys " +
  "rounds and never a verdict.";

const SITUATIONS: Readonly<Record<string, StopSituation>> = {
  budget: {
    what: "The loop reached its invocation bound.",
    actor: "operator",
    moves: (parts) => [
      {
        label: "Raise the bound and carry on",
        cost:
          "A decision to spend more: the invocations you name, and the " +
          "provider calls the phases still to run make. Nothing already " +
          "accepted is asked for again.",
        // The bound is on a run that invokes its engine, and `session next` invokes nobody.
        command: `${parts.resume === PULL_RESUME ? "dabbler session run" : parts.resume} --max-invocations <larger>`,
      },
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  "rejected-thrice": {
    what: "An answer was refused three times running.",
    actor: "either",
    moves: (parts) => [
      carryOn(
        parts,
        `Read the last rejection's reasons and answer step${parts.step} again`,
        "The step is asked afresh. Nothing already accepted is re-asked, and " +
          "no provider call is made by asking. A check of the step in hand that was " +
          `wrong is amended first, not fought: ${AMEND_CHECKS_COMMAND}. ${ACCEPTED_CHECK_WAYS}`,
      ),
      WAIVE_STEP,
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  blocked: {
    what: "The engine reported its step blocked.",
    actor: "operator",
    moves: (parts) => [
      carryOn(
        parts,
        `Clear what step${parts.step} is blocked on, then carry on`,
        "Whatever the blocker itself costs; the step's report says what it is. The step " +
          "is then asked again, under a new instruction, and the engine answers it: the " +
          "blocked report is left behind.",
      ),
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  tree: {
    what: "The working tree carried changes the declaration would not accept.",
    actor: "operator",
    moves: (parts) => [
      carryOn(
        parts,
        `Commit or revert them, then carry on from '${parts.phase}'`,
        "The declaration is made again over a clean tree. No provider call, " +
          "and the plan already answered is not re-asked.",
      ),
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  engine: {
    what: "The engine could not be run, or what it gave back could not be used.",
    actor: "either",
    moves: (parts) => [
      carryOn(
        parts,
        `Run it again from '${parts.phase}'`,
        "One more invocation of the engine, and whatever the phase it " +
          "re-enters spends.",
      ),
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  // A wait, not a failure: one way on, because an empty account has one
  // answer and nothing done so far is in question.
  funds: {
    what: "A provider refused the call because the account has no funds left; nothing done so far is lost.",
    actor: "operator",
    moves: (parts) => [
      carryOn(
        parts,
        `Add funds, then carry on from '${parts.phase}'`,
        "The same call is made again, at that provider's price; nothing already done is redone.",
      ),
    ],
  },
  tests: {
    what: "A test run could not be handed back.",
    actor: "either",
    moves: (parts) => [
      carryOn(
        parts,
        "Put right what stopped the run, then carry on",
        "The suite runs again -- your machine's time, and no provider call.",
      ),
      WAIVE_TESTS,
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  land: {
    what: "The commit or the push did not go through.",
    actor: "either",
    moves: (parts) => [
      carryOn(
        parts,
        "Put right what git refused, then carry on",
        "The commit and the push are made again. No provider call, and " +
          "nothing already verified is re-verified.",
      ),
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  publish: {
    what: "Packaging did not publish.",
    actor: "operator",
    moves: (parts) => [
      carryOn(
        parts,
        "Read the publish job's log, put it right, then carry on",
        "The packaging run is made again. What it pushes is outward-facing; " +
          "nothing else moves.",
      ),
      {
        label: "Hold this release and close the session",
        cost:
          "Nothing ships from this release session, and nothing releases a hold: " +
          "the work stays on the trunk, and a later release session ships it. " +
          "Carry on afterwards and the session closes as held.",
        command: "dabbler session hold-release --reason \"<why>\"",
      },
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  unserved: {
    what: "The release tag is on origin, and the Marketplace does not serve the release under every identity version.json names.",
    actor: "operator",
    moves: (parts) => [
      carryOn(
        parts,
        "Approve the publish job in GitHub, or re-run it there if it failed, then carry on",
        "The Marketplace is asked again, for the same bounded time; nothing is pushed or tagged again.",
      ),
      WAIVE_UNSERVED,
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  close: {
    what: "The close's gates refused.",
    actor: "operator",
    moves: (parts) => [
      carryOn(
        parts,
        "Satisfy the gate the close named, then carry on",
        "Whatever the gate demands; its row names it, and the close is run again.",
      ),
      WAIVE_CLOSE,
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  crash: {
    what:
      "The loop died with no stop recorded, and starting it again twice did " +
      "not get it past this point.",
    actor: "operator",
    moves: (parts) => [
      {
        label:
          `Read .dabbler/runs/s${parts.session}/driver/loop.log, put right what ` +
          "it names, then start the loop again",
        cost:
          `Nothing but the restart: the loop re-enters '${parts.phase}' and ` +
          "nothing already accepted is asked for again.",
        command: "dabbler session run --mailbox",
      },
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  interrupted: {
    what: "Somebody asked it to stop.",
    actor: "either",
    moves: (parts) => [
      carryOn(
        parts,
        `Carry on from '${parts.phase}'`,
        "The session resumes where it stopped. Nothing accepted is re-asked.",
      ),
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  // The `verification` bound, which is four situations rather than one.
  verification: {
    what: "A verification round ended without a verdict the framework could act on.",
    actor: "either",
    moves: (parts) => [
      carryOn(
        parts,
        "Put right what `verify` refused over, then run the round again",
        "One more verification round: a provider call for the verifier, and " +
          "the round's own clock.",
      ),
      PERSON_REVIEW,
      WAIVE_VERIFICATION,
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  "no-verdict": {
    what: "A verification round ended without a verdict the framework could act on.",
    actor: "either",
    moves: (parts) => [
      carryOn(
        parts,
        "Put right what `verify` refused over, then run the round again",
        "One more verification round: a provider call for the verifier, and " +
          "the round's own clock. Nothing already verified is re-verified.",
      ),
      PERSON_REVIEW,
      WAIVE_VERIFICATION,
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  "provider-unreachable": {
    what:
      "The verification call could not be completed: the provider was not " +
      "reached, or it answered with nothing, so no round was written.",
    actor: "either",
    moves: (parts) => [
      carryOn(
        parts,
        "Ask for the round again",
        "One more attempt at the same round -- a provider call if it " +
          "connects, and nothing at all if it does not. The tree is not the " +
          "problem and nothing about it needs changing first.",
      ),
      {
        label: "Route the round somewhere else",
        cost:
          "Verification stays cross-provider either way. What changes is " +
          "which provider answers, and the next round is charged to that " +
          "one; a key that is missing rather than unreachable is set in the " +
          "environment, never in a file.",
        command: "dabbler configure --reviewer-model <id>",
      },
      PERSON_REVIEW,
      WAIVE_VERIFICATION,
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  "reviewer-unreachable": {
    what:
      "The Primary Reviewer cannot be reached on the reviewing vehicle, so no " +
      "round was asked for and none was written.",
    actor: "operator",
    moves: (parts) => [
      carryOn(
        parts,
        "Make the reviewer reachable, as the reason names, then ask for the round again",
        "One verification round once a reviewer is reachable. The tree is not " +
          "the problem and nothing about it needs changing first.",
      ),
      {
        label: "Read the seat's model list",
        cost: "Nothing: a seat states its models without a prompt, and no token is billed.",
        command: "dabbler discovery refresh",
      },
      {
        label: "Give a provider other than the author's a key",
        cost:
          "The next round is charged to that provider. The key is kept in this " +
          "machine's store or its variable, never in a file.",
        command: "dabbler auth set <provider>",
      },
      {
        label: "Review on a vehicle this machine has",
        cost: "Verification stays cross-provider on every vehicle; what changes is how the round is reached.",
        command: "dabbler configure --reviewer-transport <vehicle>",
      },
      PERSON_REVIEW,
      WAIVE_VERIFICATION,
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  "dispute-refused": {
    what: "The framework refused to write a dispute of the round's finding.",
    actor: "engine",
    moves: (parts) => [
      carryOn(
        parts,
        "File the dispute again, as the refusal asks",
        "No provider call: the round is unchanged and its dispositions are " +
          "answered again.",
      ),
      carryOn(
        parts,
        "Dispose the finding `fix` instead of disputing it",
        "The fix becomes a step, and the next round reviews it -- one more " +
          "verification round when that step is done.",
      ),
      {
        label: "Where nothing is driving it, have the AI ask again",
        cost:
          "Nothing but the call: the framework asks the engine for the " +
          "dispositions again, with the refusal as a reason.",
        command: PULL_RESUME,
      },
      WAIVE_VERIFICATION,
      // No cancel: this stop is the engine's to clear, and ending a session is
      // never the engine's.
    ],
  },
  "cap-unresolved": {
    what:
      "The verification cap is reached and blocking findings cannot be shown " +
      "remediated, so nothing lands but the record.",
    actor: "operator",
    moves: () => [
      {
        label: "Buy the review this change has not had",
        cost: REOPEN_COST,
        command: REOPEN_COMMAND,
      },
      PERSON_REVIEW,
      WAIVE_VERIFICATION,
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  "cap-disputed": {
    what:
      "The verification cap is reached with blocking findings still disputed. " +
      "A dispute says a finding is wrong rather than fixed, so it is judged " +
      "rather than terminated -- and the judgment is not the engine's to make.",
    actor: "operator",
    moves: () => [
      {
        label: "Route the disputes to a third provider",
        cost:
          "One adjudication call to a provider that has neither orchestrated " +
          "nor verified this session. It judges the disputes it is given and " +
          "may raise no new finding; its outcome is terminal.",
        command: "dabbler verify adjudicate",
      },
      // No second move: a dispute is never withdrawn -- the ledger keeps it --
      // and `verify reopen` refuses a cap reached over disputes, so offering
      // either would print a command that refuses.
      PERSON_REVIEW,
      WAIVE_VERIFICATION,
      rollbackChoice(),
      cancelChoice(),
    ],
  },
  "cap-reviewed": {
    what:
      "The round past the cap reviewed the fix made at the cap and still found it " +
      "blocking. That round sends nothing back, so what follows is a person's.",
    actor: "operator",
    moves: (parts) => [
      {
        label: "Have the Auxiliary Reviewer judge the findings",
        cost:
          "One call to a provider that has neither written nor reviewed this session, " +
          "once a dispute is recorded against each finding with `dabbler verify dispute`. " +
          "Its judgment ends the loop either way: every finding overruled is VERIFIED, " +
          "any upheld stands.",
        command: "dabbler verify adjudicate",
      },
      {
        label: "Buy further rounds",
        cost:
          `${REOPEN_COST} The findings go back to the author, and reaching the new cap ` +
          "stops the session again.",
        command: REOPEN_COMMAND,
      },
      PERSON_REVIEW,
      waiveChoice(
        "The session closes as it is, its verdict ISSUES_FOUND. No release can include it " +
          "until it has been reviewed again, which once it is closed is " +
          `\`dabbler verify reopen --session-number ${parts.session} --reason "<why>"\`.`,
      ),
    ],
  },
  "judgment-requested": {
    what:
      "A disputed blocking finding is to be judged before the round cap, and the framework could " +
      "not have the Auxiliary Reviewer judge it: no third vendor is reachable, the call failed or " +
      "the account has no funds, or the finding is about a change to this session's plan, which only " +
      "a person can judge -- the reason above says which. Running one of these is your decision, and " +
      "the author runs none of them.",
    actor: "operator",
    moves: (parts) => [
      {
        label: "Have the Auxiliary Reviewer judge the findings",
        cost:
          "One call to a provider that has neither written nor reviewed this session. It judges " +
          "only the findings the author asked about and raises none of its own. An upheld finding " +
          "goes back to the author as a fix it may not dispute again; an overruled one is closed " +
          "to every later round; every blocking finding overruled is VERIFIED. It is not a round " +
          `and does not count toward the cap. Then carry on: \`${parts.resume}\`.`,
        command: "dabbler verify adjudicate",
      },
      {
        label: "Judge them yourself -- yours to run, never the engine's",
        cost:
          "Your time and no model call: one finding at a time, upheld as here or overruled with " +
          "`--overrule <F>`, with your reason and your name on the record, to the same effect as " +
          `the Auxiliary Reviewer's judgment. Then carry on: \`${parts.resume}\`.`,
        command: 'dabbler verify judge --uphold <F> --reason "<why>"',
      },
      {
        label: "Judge nothing now",
        cost:
          "Nothing. The session carries on, and the next round takes the dispute up beside the " +
          `reviewer's findings, as it always has. Then carry on: \`${parts.resume}\`.`,
        command: "dabbler verify judge --decline",
      },
    ],
  },
  "cap-terminal-tree-moved": {
    what:
      "A terminal verification row stands, and this is not the tree that was " +
      "verified. A cap terminal is a spent round budget rather than a judgment.",
    actor: "operator",
    moves: (parts) => [
      {
        label: "Buy the review this change has not had",
        cost: REOPEN_COST,
        command: REOPEN_COMMAND,
      },
      carryOn(
        parts,
        "Put the tree back to the one that was verified, then carry on",
        "The repair is given up. Nothing is spent, and the session closes on " +
          "the tree the round actually saw.",
      ),
      // Offered: the terminal here is most often a cap ending that no one
      // reviewed. Where it is a VERIFIED round the verb refuses, and its
      // cost says so.
      PERSON_REVIEW,
      WAIVE_VERIFICATION,
      rollbackChoice(),
      cancelChoice(),
    ],
  },
};

/** Every bound with no situation of its own, which is a bug in this table rather than a state. */
const UNNAMED: StopSituation = {
  what: "The loop met a bound it could not pass.",
  actor: "operator",
  moves: (parts) => [
    carryOn(
      parts,
      `Read the reason, put it right, then carry on from '${parts.phase}'`,
      "Whatever the phase it re-enters spends.",
    ),
    rollbackChoice(),
    cancelChoice(),
  ],
};

/** A reason as a sentence of its own: a capital to start, a stop to end. */
function asSentence(text: string): string {
  const trimmed = text.trim();
  if (trimmed === "") return "";
  const capitalised = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return /[.!?]$/.test(capitalised) ? capitalised : `${capitalised}.`;
}

/**
 * Which mode the run is in, and the verb that carries it on.
 *
 * Under the pull the framework invokes nobody: the next move is made by
 * whoever calls `next`, and which of them that is the framework cannot see.
 * Under the push it drives the engine itself, so the only caller left is a
 * person.
 */
function nextActor(run: StopContext): { readonly pull: boolean; readonly resume: string } {
  const pull = (run.engine ?? PULL_ENGINE) === PULL_ENGINE;
  // `session drive` requires its engine, and the record has it.
  return { pull, resume: pull ? PULL_RESUME : `dabbler session drive --engine ${String(run.engine)}` };
}

/** The situation this stop is, by its code where it has one and its kind where it does not. */
function situationFor(stop: StopRecord): StopSituation {
  return SITUATIONS[stop.code ?? ""] ?? SITUATIONS[stop.kind] ?? UNNAMED;
}

/**
 * Who acts, once the mode has had its say.
 *
 * `either` is only ever true of the pull. Under the push nothing calls back
 * but a person, and telling them the engine might is how a person comes to
 * wait on a loop that is not running.
 */
function actorFor(stop: StopRecord, run: StopContext): StopActor {
  const declared = situationFor(stop).actor;
  if (declared === "either" && !nextActor(run).pull) return "operator";
  return declared;
}

/** Who acts, as the sentence a person reads. */
function actorSentence(actor: StopActor, resume: string, resumable = true): string {
  const pull = resume === PULL_RESUME;
  if (actor === "operator") {
    // Carrying on leads wherever it is a way on; a stop whose moves do not
    // include it (a disputed cap is adjudicated) says only who.
    return pull && resumable ? `Next: you -- once it is put right, ${RESUME_SESSION}.` : "Next: you.";
  }
  if (actor === "engine") {
    return pull
      ? "Next: the engine -- this is its to clear, by answering again with it " +
          `put right. If it has gone quiet, ${RESUME_SESSION}.`
      : "Next: the engine -- this is its to clear, and it clears it by calling " +
          `\`${resume}\` with the answer put right. If its loop has stopped, that ` +
          "call is yours to make.";
  }
  return pull
    ? `Next: the engine if it is still answering; otherwise you -- ${RESUME_SESSION}.`
    : `Next: whoever calls \`${resume}\` -- the engine if its loop is still running, otherwise you.`;
}

/** The choices as lines a person reads, under the sentence that named them. */
function choiceLines(choices: readonly StopChoice[]): string {
  return choices.map((choice) => `\n  - ${choice.label}: ${choice.command}\n    ${choice.cost}`).join("");
}

/**
 * An adviser's proposal to amend a step, as the thing a person would type.
 *
 * The framework applies nothing an adviser proposed, so the stop and the
 * owed row both hand over what would have been applied -- otherwise "Amend
 * step 'widget'" asks somebody to agree to a change nobody has shown them.
 * Pure: the proposal and the sessions directory in, the command out.
 */
export function renderAmendmentProposal(
  amendment: NonNullable<Triage["amendment"]>,
  sessionsDirRel: string,
): string {
  const parts = [
    `dabbler session plan amend --sessions-dir ${sessionsDirRel.replace(/\\/g, "/")}`,
    `    --step ${amendment.step_id}`,
  ];
  if (amendment.files) parts.push(`    --files ${amendment.files.join(",")}`);
  if (amendment.checks) {
    parts.push(`    --checks-file <a file holding> ${JSON.stringify(amendment.checks)}`);
  }
  parts.push('    --reason "<why>"');
  return `The proposal, which is yours to make or to refuse:\n${parts.join("\n")}`;
}

/** The stops a person may authorise going past: each has something to go past. */
export const WAIVABLE_STOP_KINDS: ReadonlySet<string> = new Set([
  "rejected-thrice",
  "tests",
  "verification",
  "close",
  "unserved",
]);

/**
 * A stop, as a person reads it. Pure: the record is the input and words are
 * the output, and nothing here reads a file or decides a lifecycle rule.
 */
export function renderStop(stop: StopRecord, run: StopContext): StopRendering {
  const session = `Session ${String(run.session_number).padStart(3, "0")}`;
  const headline = stop.kind === "funds" ? `${session} waiting for funds` : `${session} paused (${stop.kind})`;
  const situation = situationFor(stop);
  const reason = asSentence(stop.reason);
  // The stop's own words first, the kind's sentence after: a toast shows
  // only the first sentence, and "The engine could not be run, or what it
  // gave back could not be used." is a category, not a reason.
  const happened = reason === "" ? situation.what : `${reason} ${situation.what}`;
  const ended = `The dabbler command that met it has ended; ${session.toLowerCase()} remains in flight.`;
  const { resume } = nextActor(run);
  const actor = actorFor(stop, run);
  const moves = situation.moves({
    resume,
    phase: run.phase,
    step: stop.step_id ? ` '${stop.step_id}'` : "",
    session: run.session_number,
  });
  // Where the Mechanic is on, every stop's ways on name it, ahead of ending
  // the session where ending it is one: stated here once rather than in every
  // situation.
  // The wait for funds is not a stop and keeps its one way: nothing in the
  // tree can pay for a round. Off, or with no mode told, it is named nowhere.
  const ending = new Set([cancelChoice().command, rollbackChoice().command]);
  const endAt = moves.findIndex((choice) => ending.has(choice.command));
  const offered =
    stop.kind === "funds" || (run.mechanic ?? "off") === "off"
      ? moves
      : endAt === -1
        ? [...moves, MECHANIC_CHOICE]
        : [...moves.slice(0, endAt), MECHANIC_CHOICE, ...moves.slice(endAt)];
  const choices = stop.kind !== "funds" && recurs(stop, run) ? [CHECK_CHOICE, ...offered, REPORT_CHOICE] : offered;
  const next = actorSentence(
    actor,
    resume,
    choices.some((choice) => choice.command.startsWith(resume)),
  );
  return {
    headline,
    happened,
    ended,
    next,
    actor,
    choices,
    ways: choiceLines(choices),
    text: `${headline}. ${happened} ${ended} ${next}${choiceLines(choices)}`,
  };
}

// --- A job finished and nobody collected ---------------------------------------
//
// The other thing a session can be doing that looks like working and is
// not. Session 91's verification job finished at 07:43 with its exit code
// in `jobs/<name>.status.json`, `run.json` kept naming it, and every
// surface that read the record said "working" until the operator asked at
// 11:03. The rule and the words are here for the same reason a stop's are:
// the status row, the Work Explorer and the terminal all read them, and
// none of them may say "working" over a process that has exited.

/** A job that finished and nobody collected, as the record and its status file say. */
export interface UncollectedJob {
  readonly name: string;
  readonly log: string;
  readonly exit: number | null;
  readonly ended_at: string | null;
}

/** What a poll of the job said, as far as the rule reads it. */
export interface JobPoll {
  readonly state: string;
  readonly exitCode?: number | null;
  readonly endedAt?: string | null;
}

/**
 * The rule: a job on the record whose poll says it exited, under no stop.
 *
 * A stop is a row of its own, and the job under it was ended by the stop
 * rather than left behind. A job still running is the framework working.
 * A job that vanished -- no process, no status -- is the driver's to
 * report when it collects, and it reports it as a stop; nothing here
 * dresses it up as finished.
 */
export function uncollectedJob(
  run: {
    readonly stop?: unknown;
    readonly job?: { readonly name: string; readonly log: string } | null;
  },
  polled: JobPoll | null,
): UncollectedJob | null {
  if (run.stop) return null;
  const job = run.job ?? null;
  if (job === null || polled === null || polled.state !== "exited") return null;
  return {
    name: job.name,
    log: job.log,
    exit: polled.exitCode ?? null,
    ended_at: polled.endedAt ?? null,
  };
}

/**
 * The one wording of an uncollected job, for a person.
 *
 * It says which job, when it finished and with what, that nothing is
 * running, and who is expected to make the call that collects it -- in
 * the same mode-aware words a stop's next move uses. It never says the
 * engine is working on it, for the reason `renderStop` never does.
 */
export function renderUncollected(job: UncollectedJob, run: StopContext): string {
  const session = `Session ${String(run.session_number).padStart(3, "0")}`;
  const { pull, resume } = nextActor(run);
  const finished =
    `finished${job.ended_at ? ` at ${job.ended_at}` : ""}` +
    `${job.exit === null ? "" : ` (exit ${job.exit})`}`;
  // Whose call it is comes from the same rule a stop's does: an uncollected
  // job is nobody's fault and everybody's to collect, and under the pull
  // the framework cannot see which of them will.
  const next = pull
    ? `${actorSentence("either", resume)} That collects the result and ` +
      `carries on from '${run.phase}'.`
    : `Next: you. \`${resume}\` collects the result first and carries on from '${run.phase}'.`;
  return (
    `${session}: the framework's job '${job.name}' ${finished} and its result has ` +
    `not been collected. Nothing is running, and collecting it takes a moment. ${next}`
  );
}

/**
 * One reading of a run: whether a stop stood (its kind is all the rule
 * needs, so `run.resumed_from` reads here as readily as `run.stop`), and
 * the phase it stood in.
 */
export interface PhaseReading {
  readonly stop: { readonly kind: string } | null | undefined;
  readonly phase: string;
}

/**
 * The first honest green event: a standing stop is gone AND the phase moved
 * on, with nothing standing in its place.
 *
 * A stop merely gone is not progress -- a resume clears it before anything
 * has happened -- and a stop replaced by another is the opposite of
 * progress. Only the phase advancing past the one it paused in says the
 * loop is moving again, and that is the one thing the framework can vouch
 * for from its own record. The driver says it at the phase change; the
 * terminal says it from two polls. One rule, so they cannot disagree.
 */
export function progressResumed(before: PhaseReading, after: PhaseReading): boolean {
  if (!before.stop) return false;
  if (after.stop) return false;
  return after.phase !== before.phase;
}

// --- Shaping an answer file --------------------------------------------------

/**
 * The engine's answer to a plan or a disposition instruction carries the
 * substance -- the steps, the actions -- and the framework stamps what is its
 * to say: the schema version, the session, the seq and round it answers, the
 * time. An engine that typed one of those and disagreed is refused rather
 * than corrected, because a stamp that can be argued with is not a stamp;
 * one that typed it and agreed is let through, because the record ends up
 * identical either way.
 */
export function stampAnswer(
  answer: unknown,
  stamps: Readonly<Record<string, unknown>>,
  noun: string,
): Record<string, unknown> {
  if (answer === null || typeof answer !== "object" || Array.isArray(answer)) {
    throw new LedgerError(`${noun} must be a JSON object`);
  }
  const record = answer as Record<string, unknown>;
  for (const [key, value] of Object.entries(stamps)) {
    if (key in record && JSON.stringify(record[key]) !== JSON.stringify(value)) {
      throw new LedgerError(
        `${noun} carries ${key}=${JSON.stringify(record[key])}, and this session's is ` +
          `${JSON.stringify(value)}; the framework stamps it -- leave it out`,
      );
    }
  }
  return { ...record, ...stamps };
}

// --- Supervision --------------------------------------------------------------
//
// The append-only record of every supervision act: a lease taken, a stale
// save refused, a stale report refused, a paid continuation spent. One
// file per session beside the driver's own records, because "who was
// allowed to move the run, and when" is evidence the way a test run is --
// the 2026-09-02 two-driver incident had no record at all, and the repair
// began by admitting that.

import { appendFileSync as supAppend, mkdirSync as supMkdir } from "node:fs";
import { dirname as supDirname } from "node:path";

const SUPERVISION_FILENAME = "supervision.jsonl";

export function appendSupervision(
  repoRoot: string,
  sessionNumber: number,
  event: Record<string, unknown>,
): void {
  const path = join(
    repoRoot, ".dabbler", "runs", `s${sessionNumber}`, "driver", SUPERVISION_FILENAME,
  );
  supMkdir(supDirname(path), { recursive: true });
  supAppend(
    path,
    `${JSON.stringify({ at: new Date().toISOString(), ...event })}\n`,
    "utf8",
  );
}

// --- The framework's own lines ------------------------------------------------
//
// `drive.ts`'s `log` writes one line to stdout for every move the framework
// makes -- the phase it reached, the step it accepted, the rejection and its
// reasons -- and stdout is a terminal's scrollback: capped, held in memory,
// and gone when the window closes. Every one of those lines is written here
// as well, one row each, so that what the framework SAID outlives the
// terminal it was said in. A transcript then QUOTES these rows rather than
// reconstructing a session's shape from the modification times of files.
//
// It is the record OF a run and never the run itself. An append that cannot
// be made is dropped and the session goes on: a run that died of its own
// logging would be a worse outcome than a transcript with a hole in it, and
// the hole is visible anyway -- `sequence` is dense, so a reader can see
// that something is missing rather than being told a tidy lie.

const EVENTS_FILENAME = "events.jsonl";

export function eventsPath(repoRoot: string, sessionNumber: number): string {
  return join(driverDir(repoRoot, sessionNumber), EVENTS_FILENAME);
}

/**
 * The next sequence number for one events file, per process.
 *
 * Seeded once from the rows already on disk and counted in memory after
 * that. Under the pull every `dabbler session next` is a fresh process, so
 * the file has to be consulted at least once; counting it on every line
 * would make the cost of logging grow with the length of the session.
 * Two drivers cannot both be appending to one run -- the lease fence in
 * `drive.ts` settles that -- so one counter per path is the whole of it.
 */
const eventSequences = new Map<string, number>();

function nextEventSequence(path: string): number {
  const known = eventSequences.get(path);
  const next = known === undefined ? countEventRows(path) + 1 : known + 1;
  eventSequences.set(path, next);
  return next;
}

function countEventRows(path: string): number {
  if (!existsSync(path)) return 0;
  try {
    return readFileSync(path, "utf8").split("\n").filter((line) => line.trim() !== "").length;
  } catch {
    return 0;
  }
}

/**
 * Write down one line the framework said.
 *
 * `fields` arrives as the caller passed it and is recorded as such, before
 * it is flattened into `key=value` for printing: the row is the line's
 * meaning, and a renderer that wanted the printed form could always make it
 * from this and never the other way round.
 */
export function appendDriverEvent(
  repoRoot: string,
  sessionNumber: number,
  event: string,
  fields: Record<string, unknown> = {},
  phase?: string | null,
): void {
  const path = eventsPath(repoRoot, sessionNumber);
  try {
    appendJsonl(path, {
      schema_version: DRIVER_SCHEMA_VERSION,
      sequence: nextEventSequence(path),
      event,
      at: new Date().toISOString(),
      session_number: sessionNumber,
      ...(phase ? { phase } : {}),
      fields,
    });
  } catch {
    // Deliberately silent: see the note above. There is nowhere to report a
    // failure to report, and a throw here would unwind a phase that had
    // nothing wrong with it.
  }
}

export const EVENT_SCHEMA = "driver-event.schema.json";

export function validateDriverEvent(record: unknown): DriverEvent {
  return validateAgainst<DriverEvent>(record, EVENT_SCHEMA, "driver event");
}

/**
 * Every line this session's driver said, in the order it said them.
 *
 * Tolerant where the rest of the ledger refuses, and for a reason the rest
 * of the ledger does not have: the last row of this file is written by a
 * process that may be killed between the newline and the next byte, and
 * the file is read by a transcript rather than by a gate. Nothing here is
 * evidence anything passed, so a half-written row costs the reader that
 * row and not the session's whole account of itself. The rows that survive
 * carry their own `sequence`, so a gap SHOWS -- which is the honest form of
 * "say what was absent rather than infer it".
 */
export function readDriverEvents(repoRoot: string, sessionNumber: number): DriverEvent[] {
  const path = eventsPath(repoRoot, sessionNumber);
  if (!existsSync(path)) return [];
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return [];
  }
  const events: DriverEvent[] = [];
  for (const line of text.split(/\r\n|\r|\n/)) {
    if (!line.trim()) continue;
    try {
      events.push(validateDriverEvent(JSON.parse(line)));
    } catch {
      continue;
    }
  }
  return events;
}
