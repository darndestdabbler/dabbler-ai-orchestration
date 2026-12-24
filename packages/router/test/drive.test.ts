// The drive loop's refusal vocabulary: whether a report answers the
// instruction it was handed, and whether it names exactly what the tree
// moved.
//
// Both are functions of a report, a step spec and a change set, so the tests
// hand them all three; the tree snapshot and the file probe are the readers
// the loop composes around them. The loop itself, driven from next to done,
// is walk-session.test.ts.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { describe, it } from "node:test";

import {
  ACCEPTED_CHECK_WAYS,
  WATCHER_OUTSTANDING,
  amendPlanStep,
  instructionPath,
  loopPath,
  readRun,
  renderStop,
  replaceRemainingSteps,
  reportPath,
  runPath,
  appendSupervision,
  writeInstruction,
  readDriverEvents,
  appendDriverEvent,
  waiterSeenSince,
  watcherReading,
  writeRun,
  writeDispositions,
  writeWorkPlan,
} from "../src/driver.ts";
import { capture, writeErr, writeOut } from "../src/output.ts";
import {
  LOOP_STALE_MS,
  MAX_REJECTIONS,
  REFUSE_START_REASON,
  REGISTER_COLLECT,
  REGISTER_CONTINUE,
  REGISTER_IDLE,
  REGISTER_REFUSE_START,
  REGISTER_START,
  acceptanceMarks,
  afterRunOfRecordFix,
  failingTestsIn,
  alreadyRewoundFor,
  closedAsk,
  answerCommandDir,
  reportAndNext,
  sessionNext,
  endedAsk,
  judgeSessionEnded,
  disputedFindingsBrief,
  dispositionRefusals,
  dispositionsAcceptedFields,
  reportAcceptedFields,
  idleInstruction,
  judgeRegistration,
  COMMIT_SUBJECT_WIDTH,
  landCommitMessage,
  judgeIgnoredFiles,
  judgeReportFiles,
  judgeReportShape,
  reportIsSpent,
  localGateReceipt,
  landedFields,
  loopAlive,
  loopLogPath,
  superviseLoop,
  namedTestCommands,
  overdueMultiple,
  owedInstruction,
  pushLanded,
  QUIET_TREE_SECONDS,
  quietTreeProbeDue,
  reportedFiles,
  refusalFirst,
  suiteRetrySeconds,
  staleJobDisposition,
  stepChangedPaths,
  existingStructureLine,
  rootFilesFor,
  stepFilesLine,
  judgeIntervention,
  interventionsClosing,
  mechanicHandsBack,
  setMechanicLauncher,
  setAuxiliaryDispatch,
  unchangedStepFiles,
  checkFailedRefusal,
  keepCheckOutput,
  contractRefusal,
  runStepChecks,
  CHECK_FAILED_WAYS,
  noLoopMessage,
  reviveLoop,
  waiterEnd,
  waiterReading,
  waitingRecord,
  waitingForInstruction,
  gateSetBound,
  recordDisputesFor,
  dispositionAsk,
  jobDeadlineSeconds,
  jobDurations,
  jobIsADeadlineRetry,
  judgeJobDeadline,
  JOB_DEADLINE_SECONDS,
  JOB_DEADLINE_DEFAULT_SECONDS,
  JOB_DEADLINE_FLOOR_SECONDS,
  JOB_DEADLINE_EXCEEDED,
  beatWaiter,
  clearBeatIfMine,
  redSuitesOwingAFix,
  phasePastWaiver,
  waivedRedRuns,
  isWaivedRun,
  unservedStopReason,
  suitesTheLandHolds,
  type RegistrationFacts,
  type StepSpec,
} from "../src/drive.ts";
import { type SuiteSpec, type TestRunRecord, treeDigest } from "../src/testEvidence.ts";
import { beginJobRecord, jobRecord, jobStatusPath, setJobStarter } from "../src/jobs.ts";
import { EXIT_BLOCKING, EXIT_FUNDS, EXIT_RED_CONTROLS } from "../src/contracts/exitCodes.ts";
import { appendDispute, appendException, appendJudgment, appendReopen, appendRound, readDisputes, readJudgments, readRounds } from "../src/ledger.ts";
import type { AuxiliaryDispatch } from "../src/verify/disputes.ts";
import { NoCandidateError, RouterError, type RouteResult } from "../src/route.ts";
import { SANDBOX_SEED } from "./support/repo.ts";
import { rewindPhaseFor } from "../src/gates.ts";
import { judgeLandReadiness, type LandSuiteFact } from "../src/land.ts";
import { snapshotWorktreeTree } from "../src/journal.ts";
import { readProjectGraph } from "../src/projectGraph.ts";
import { checkRunGreen } from "../src/checks.ts";
import { SERVED_WAIT_SECONDS } from "../src/packaging.ts";
import type { RouterConfig } from "../src/config.ts";
import { PHASE_CAP_REVIEW, capDisputedRefusal } from "../src/verify/rounds.ts";
import type { DriverInstruction, DriverReport } from "../src/generated/index.ts";
import { gitAnswers, makeAnsweredSandbox, seed, tempDir } from "./support/answers.ts";
import { recordHandover, registerSessionStart } from "../src/writers.ts";
import { SETTING_AUTHORING_MODEL, SETTING_MECHANIC, SETTING_TRANSCRIPT, writeSettings } from "../src/settings.ts";
import { report as reportStep } from "../src/session.ts";
const INSTRUCTION = {
  schema_version: 1,
  seq: 4,
  kind: "step",
  session_number: 1,
  issued_at: "2026-09-01T10:00:00-04:00",
  step_id: "widget",
  ask: "Make the widget real.",
  answer_schema: "driver-report.schema.json",
  answer_command: "dabbler session report --seq 4 --step widget ...",
} as unknown as DriverInstruction;

describe("the instruction owed an answer, which `session wait` prints", () => {
  function writeInstruction(root: string, instruction: DriverInstruction): void {
    mkdirSync(dirname(instructionPath(root, 1)), { recursive: true });
    writeFileSync(instructionPath(root, 1), JSON.stringify(instruction));
  }

  it("is owed to every reader until a report carries its seq, and then the next one is", () => {
    const root = tempDir("owed-");
    writeInstruction(root, INSTRUCTION);
    // Nothing is consumed: a second waiter is owed the same instruction.
    assert.equal(owedInstruction(root, 1)?.seq, 4);
    assert.equal(owedInstruction(root, 1)?.seq, 4);
    // A later report is not this instruction's answer.
    writeFileSync(reportPath(root, 1), JSON.stringify(report({ seq: 5 })));
    assert.equal(owedInstruction(root, 1)?.seq, 4);
    writeFileSync(reportPath(root, 1), JSON.stringify(report({ seq: 4 })));
    assert.equal(owedInstruction(root, 1), null);
    writeInstruction(root, { ...INSTRUCTION, seq: 5 });
    assert.equal(owedInstruction(root, 1)?.seq, 5);
  });
});

describe("whether a loop is driving the session", () => {
  const now = Date.parse("2026-09-15T12:00:00Z");

  it("is a heartbeat younger than the staleness bound, and nothing else", () => {
    const root = tempDir("loop-");
    assert.equal(loopAlive(root, 1, now), false);
    mkdirSync(dirname(loopPath(root, 1)), { recursive: true });
    writeFileSync(loopPath(root, 1), JSON.stringify({ pid: 1, at: new Date(now - 5000).toISOString() }));
    assert.equal(loopAlive(root, 1, now), true);
    assert.equal(loopAlive(root, 1, now + LOOP_STALE_MS), false);
  });

  it("tells a waiter with nothing owed and no loop that none is coming once the grace is spent, and prints what is owed regardless", () => {
    const root = tempDir("noloop-");
    assert.equal(waiterReading(root, 1, now, now + 1000), null);
    assert.equal(waiterReading(root, 1, now, now + LOOP_STALE_MS), "no-loop");
    mkdirSync(dirname(instructionPath(root, 1)), { recursive: true });
    writeFileSync(instructionPath(root, 1), JSON.stringify(INSTRUCTION));
    assert.equal((waiterReading(root, 1, now, now + LOOP_STALE_MS) as DriverInstruction).seq, 4);
  });

  it("says why no loop is driving in the stop's own words, the restart first, and only the restart with no stop", () => {
    const stop = { kind: "close" as const, reason: "the close refused: verification_clean failed", at: "2026-09-17T11:00:00-04:00" };
    const run = { stop, phase: "close" as const, engine: "cli" };
    const said = noLoopMessage("docs/sessions", 1, run);
    const words = renderStop(stop, { session_number: 1, phase: "close", engine: "cli" });
    assert.ok(said.includes(words.happened), said);
    assert.ok(said.includes(words.ways), said);
    // This waiter's loop is one a person started by hand, and starts again by hand.
    const resume = said.indexOf("dabbler session run --mailbox --sessions-dir docs/sessions");
    assert.ok(resume > said.indexOf(words.happened), said);
    assert.ok(resume < said.indexOf(words.ways), said);
    assert.doesNotMatch(said, /Resume Session/);
    const idle = noLoopMessage("docs/sessions", 1, { stop: null, phase: "work", engine: "cli" });
    assert.doesNotMatch(idle, /paused/);
    assert.match(idle, /dabbler session run --mailbox --sessions-dir docs\/sessions/);
  });
});

describe("a mailbox loop that dies", () => {
  function supervision(root: string): Array<Record<string, unknown>> {
    const text = readFileSync(join(root, ".dabbler", "runs", "s1", "driver", "supervision.jsonl"), "utf8");
    return text.trim().split("\n").map((line) => JSON.parse(line) as Record<string, unknown>);
  }

  it("leaves loop-crashed on supervision.jsonl and in its log, and no stop on run.json", async () => {
    const root = tempDir("crash-");
    await assert.rejects(
      superviseLoop(root, 1, async () => {
        throw new Error("boom");
      }),
      /boom/,
    );
    assert.deepEqual(supervision(root).map((row) => [row["event"], row["message"]]), [["loop-crashed", "boom"]]);
    assert.equal(existsSync(runPath(root, 1)), false);
    assert.match(readFileSync(loopLogPath(root, 1), "utf8"), /loop-crashed: Error: boom/);
  });

  it("copies what the loop writes to driver/loop.log, and nothing after it ends", async () => {
    const root = tempDir("looplog-");
    await capture(() =>
      superviseLoop(root, 1, async () => {
        writeOut("to stdout\n");
        writeErr("to stderr\n");
      }),
    );
    await capture(async () => writeErr("after the loop\n"));
    const log = readFileSync(loopLogPath(root, 1), "utf8");
    assert.match(log, /to stdout/);
    assert.match(log, /to stderr/);
    assert.doesNotMatch(log, /after the loop/);
  });

  function crashedRun(stop: unknown = null): { root: string; sessionsDir: string } {
    const root = tempDir("revive-");
    const sessionsDir = join(root, "docs", "sessions");
    mkdirSync(sessionsDir, { recursive: true });
    mkdirSync(dirname(runPath(root, 1)), { recursive: true });
    writeRun(root, 1, {
      schema_version: 1,
      session_number: 1,
      engine: "cli",
      phase: "plan",
      seq: 1,
      invocations: 0,
      max_invocations: 24,
      accepted_steps: [],
      baseline_tree: null,
      stop,
      started_at: "2026-09-17T19:50:00-04:00",
      updated_at: "2026-09-17T19:52:20-04:00",
    });
    return { root, sessionsDir };
  }

  it("is started again by a waiter when no stop is recorded, and the restart is on the record", () => {
    const { root, sessionsDir } = crashedRun();
    const started: string[] = [];
    assert.equal(reviveLoop(sessionsDir, root, 1, (dir) => started.push(dir)), "restarted");
    assert.deepEqual(started, [sessionsDir]);
    const row = supervision(root).at(-1)!;
    assert.deepEqual([row["event"], row["attempt"], row["phase"], row["seq"]], ["loop-restarted", 1, "plan", 1]);
    assert.equal(readRun(root, 1)?.stop, null);
  });

  it("is never started over a recorded stop", () => {
    const { root, sessionsDir } = crashedRun({ kind: "interrupted", reason: "stop", at: "2026-09-17T20:00:00-04:00" });
    const started: string[] = [];
    assert.equal(reviveLoop(sessionsDir, root, 1, (dir) => started.push(dir)), "stop");
    assert.deepEqual(started, []);
    assert.equal(readRun(root, 1)?.stop?.kind, "interrupted");
  });

  it("is started once when two waiters find it dead before the replacement's heartbeat", () => {
    const { root, sessionsDir } = crashedRun();
    const started: string[] = [];
    const outcomes = [1, 2].map(() => reviveLoop(sessionsDir, root, 1, (dir) => started.push(dir)));
    assert.deepEqual(outcomes, ["restarted", "restarted"]);
    assert.equal(started.length, 1);
    assert.equal(supervision(root).filter((row) => row["event"] === "loop-restarted").length, 1);
  });

  it("becomes a crash stop the third time it dies at one point, and the waiter says its ways on", () => {
    const { root, sessionsDir } = crashedRun();
    const started: string[] = [];
    // Each death is read once the replacement before it has had its grace.
    const outcomes = [1, 2, 3].map((n) =>
      reviveLoop(sessionsDir, root, 1, (dir) => started.push(dir), Date.now() + n * LOOP_STALE_MS),
    );
    assert.deepEqual(outcomes, ["restarted", "restarted", "stop"]);
    assert.equal(started.length, 2);
    const run = readRun(root, 1)!;
    assert.equal(run.stop?.kind, "crash");
    assert.match(run.stop?.reason ?? "", /\.dabbler\/runs\/s1\/driver\/loop\.log/);
    const said = noLoopMessage("docs/sessions", 1, run);
    assert.ok(said.includes(renderStop(run.stop!, run).ways), said);
    // A recorded crash is a stop like any other: nothing starts a loop over it.
    assert.equal(reviveLoop(sessionsDir, root, 1, (dir) => started.push(dir)), "stop");
    assert.equal(started.length, 2);
  });
});

describe("a verification stop's reason", () => {
  it("begins with the refusal that ended the round, ahead of any notice before it", () => {
    const refusal = "API call failed after 2 attempts: HTTP 400: adaptive thinking is not supported on this model";
    const tail = `dabbler: the 'reviewer' role fell past its preference order\n${refusal}`;
    assert.ok(refusalFirst(tail).startsWith(refusal));
    assert.equal(refusalFirst(""), "");
  });
});

describe("a verification call refused for funds", () => {
  it("stops as a wait for funds, and the next instruction makes the same call again", async () => {
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "verify", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-10-21T10:00:00-04:00", updated_at: "2026-10-21T10:00:00-04:00",
    });
    // verify, as it answers an empty account: its own line last, and EXIT_FUNDS.
    const started: string[] = [];
    const restore = setJobStarter((root, session, options) => {
      started.push(options.name);
      const { log, status } = beginJobRecord(root, session, options.name);
      writeFileSync(log, "verify: nothing was written and no round was spent.\nwaiting for funds: openai. Add funds.\n");
      writeFileSync(status, JSON.stringify({ exit: EXIT_FUNDS, ended_at: new Date().toISOString() }));
      return jobRecord(root, session, options, process.pid);
    });
    try {
      await capture(() => sessionNext(sessionsDir, {}));
      const stopped = readRun(repo, 1)!;
      assert.equal(stopped.stop?.kind, "funds");
      assert.match(stopped.stop?.reason ?? "", /^waiting for funds: openai/);
      assert.equal(stopped.phase, "verify");

      await capture(() => sessionNext(sessionsDir, {}));
      assert.deepEqual(started, ["verification", "verification"]);
    } finally {
      restore();
    }
  });
});

describe("a verification refused over a red required control", () => {
  const lint = (status: string) => ({ kind: "lint", status, required: true, command: "npm run lint", detail: "exit 1: src/a.ts:3 unused import" });
  const collection = (status: string) =>
    JSON.stringify({ recordedAt: "2026-12-20T10:00:00-05:00", sessionNumber: 1, round: 1, controls: [lint(status)], changedLines: null }) + "\n";

  /**
   * A run at verify whose verification job writes `before` then a red
   * collection to the facts record; `fixed` records a `fix-controls` step
   * already asked for the control.
   */
  async function verifyWithFacts(before: string, fixed = false): Promise<{ run: ReturnType<typeof readRun>; stdout: string }> {
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    if (fixed) appendDriverEvent(repo, 1, "controls-red", { controls: ["lint npm run lint"] });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [{ id: "one", ask: "Make it.", files: ["src/widget.py"], checks: [{ argv: ["node", "-e", "0"] }] }],
      recorded_at: "2026-12-20T10:00:00-05:00",
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "verify", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-10-21T10:00:00-04:00", updated_at: "2026-10-21T10:00:00-04:00",
    });
    const restore = setJobStarter((root, session, options) => {
      const { log, status } = beginJobRecord(root, session, options.name);
      mkdirSync(join(root, ".dabbler", "runs"), { recursive: true });
      writeFileSync(join(root, ".dabbler", "runs", "deterministic-facts.jsonl"), before + collection("fail"));
      writeFileSync(log, "verify: refused -- 1 required deterministic control(s) are not green:\n");
      writeFileSync(status, JSON.stringify({ exit: EXIT_RED_CONTROLS, ended_at: new Date().toISOString() }));
      return jobRecord(root, session, options, process.pid);
    });
    try {
      const { stdout } = await capture(() => sessionNext(sessionsDir, {}));
      return { run: readRun(repo, 1), stdout };
    } finally {
      restore();
    }
  }

  it("goes back to the author as a step carrying the control's output, and stops no one", async () => {
    const { run, stdout } = await verifyWithFacts(collection("pass"));
    assert.equal(run?.stop ?? null, null);
    assert.equal(run?.pending_step?.id, "fix-controls");
    const issued = JSON.parse(stdout) as DriverInstruction;
    assert.equal(issued.kind, "step");
    assert.match(String((issued as { ask?: string }).ask), /`npm run lint` is FAIL[\s\S]*src\/a\.ts:3 unused import/);
  });

  it("still asks the author when the control was red before but no fix was asked for it", async () => {
    // A session stopped on a red control before the step existed, resumed.
    const { run } = await verifyWithFacts(collection("fail"));
    assert.equal(run?.stop ?? null, null);
    assert.equal(run?.pending_step?.id, "fix-controls");
  });

  it("stops for a person when the same control is red again after the author's fix", async () => {
    const { run } = await verifyWithFacts(collection("fail"), true);
    assert.equal(run?.stop?.kind, "verification");
    assert.equal(run?.stop?.code, "no-verdict");
    assert.equal(run?.pending_step ?? null, null);
  });
});

describe("a round past the cap that still blocks", () => {
  it("stops for the person with code cap-reviewed, never sending its findings to dispositions", async () => {
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "verify", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1, verification: { max_rounds: 1, transport: null },
      started_at: "2026-10-21T10:00:00-04:00", updated_at: "2026-10-21T10:00:00-04:00",
    });
    const held = { description: "the widget still returns 3", severity: "major", blocking: true };
    const row = (round: number, phase: string) => ({
      round, phase, verdict: "ISSUES_FOUND", blocking: true, findings: [held],
      reviewer_model: "o-gpt", reviewer_provider: "openai", orchestrator_provider: "anthropic",
      completion_tree: "a".repeat(40), recorded_at: "2026-10-21T10:00:00.000000-04:00",
      ...(round > 1 ? { previous_tree: "a".repeat(40) } : {}),
    });
    appendRound(repo, 1, row(1, "full"));
    // verify, as the round past the cap answers: its row, and EXIT_BLOCKING.
    const restore = setJobStarter((root, session, options) => {
      appendRound(root, session, row(2, PHASE_CAP_REVIEW));
      const { log, status } = beginJobRecord(root, session, options.name);
      writeFileSync(log, "verify: round 2 reviewed the fix made at the cap and still holds 1 blocking finding(s)\n");
      writeFileSync(status, JSON.stringify({ exit: EXIT_BLOCKING, ended_at: new Date().toISOString() }));
      return jobRecord(root, session, options, process.pid);
    });
    try {
      await capture(() => sessionNext(sessionsDir, {}));
    } finally {
      restore();
    }
    const stopped = readRun(repo, 1)!;
    assert.equal(stopped.stop?.code, "cap-reviewed");
    assert.match(stopped.stop?.reason ?? "", /still holds 1 blocking finding\(s\): the widget still returns 3/);
    assert.equal(stopped.phase, "verify");
  });

  it("sends its findings to the author once a person buys rounds past it, before any round opens", async () => {
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "verify", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1, verification: { max_rounds: 1, transport: null },
      started_at: "2026-10-21T10:00:00-04:00", updated_at: "2026-10-21T10:00:00-04:00",
    });
    const row = (round: number, phase: string) => ({
      round, phase, verdict: "ISSUES_FOUND", blocking: true,
      findings: [{ description: "the widget still returns 3", severity: "major", blocking: true }],
      reviewer_model: "o-gpt", reviewer_provider: "openai", orchestrator_provider: "anthropic",
      completion_tree: "a".repeat(40), recorded_at: "2026-10-21T10:00:00.000000-04:00",
      ...(round > 1 ? { previous_tree: "a".repeat(40) } : {}),
    });
    appendRound(repo, 1, row(1, "full"));
    appendRound(repo, 1, row(2, PHASE_CAP_REVIEW));
    appendReopen(repo, 1, {
      schema_version: 1, session_number: 1, after_round: 2, terminal: "cap-reviewed", cap: 3,
      reason: "one more", by: "a person", recorded_at: "2026-10-21T10:05:00-04:00",
    });
    const started: string[] = [];
    const restore = setJobStarter((root, session, options) => {
      started.push(options.name);
      return jobRecord(root, session, options, process.pid);
    });
    try {
      await capture(() => sessionNext(sessionsDir, {}));
    } finally {
      restore();
    }
    assert.deepEqual(started, []);
    assert.equal(readRun(repo, 1)!.phase, "dispositions");
  });
});

describe("an author's request to have a dispute judged before the cap", () => {
  /** Round 1 of 3 holds one blocking finding, and the stored answer rejects it asking for judgment. */
  function requested(
    findings: readonly Record<string, unknown>[] = [{ description: "the widget must return 2", severity: "major", blocking: true }],
    plan: string | null = null,
  ): { repo: string; sessionsDir: string } {
    const { repo, sessionsDir } = makeAnsweredSandbox();
    if (plan !== null) seed(repo, { "docs/sessions/session-plan.md": plan });
    registerSessionStart(sessionsDir, 1, { engine: "claude-code", provider: "anthropic", model: "claude-sonnet-5-5" });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [{ id: "one", ask: "Make it.", files: ["src/widget.py"], checks: [{ argv: ["node", "-e", "0"] }] }],
      recorded_at: "2026-11-29T09:00:00-05:00",
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "dispositions", seq: 3,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1, verification: { max_rounds: 3, transport: null },
      started_at: "2026-11-29T10:00:00-05:00", updated_at: "2026-11-29T10:00:00-05:00",
    });
    appendRound(repo, 1, {
      round: 1, verdict: "ISSUES_FOUND", blocking: true,
      findings,
      reviewer_model: "o-gpt", reviewer_provider: "openai", orchestrator_provider: "anthropic",
      completion_tree: snapshotWorktreeTree(repo), recorded_at: "2026-11-29T10:00:00.000000-05:00",
    });
    writeDispositions(repo, 1, {
      schema_version: 1, session_number: 1, seq: 3, round: 1,
      dispositions: findings.map((_finding, index) => (
        { finding_index: index, action: "reject", reason: "the plan asks for 1", evidence_paths: ["src/widget.py"], judge: true }
      )),
      recorded_at: "2026-11-29T10:05:00-05:00",
    });
    return { repo, sessionsDir };
  }
  const judged = (repo: string, outcome: string) =>
    appendJudgment(repo, 1, {
      round: 1, finding_index: 0, outcome, judged_by: "person", by: "Pat",
      ...(outcome === "DECLINED" ? {} : { reasons: "read it" }),
      recorded_at: "2026-11-29T10:10:00-05:00",
    });
  const next = async (sessionsDir: string): Promise<string> => {
    const restore = setJobStarter((root, session, options) => jobRecord(root, session, options, process.pid));
    try {
      const run = await capture(() => sessionNext(sessionsDir, {}));
      return run.stdout + run.stderr;
    } finally {
      restore();
    }
  };

  /** The Auxiliary Reviewer, answering every dispute with `verb`, and the prompts it was sent. */
  const auxiliary = (verb: "UPHOLD" | "OVERRULE") => {
    const asked: string[] = [];
    const restore = setAuxiliaryDispatch((async (prompt: string) => {
      asked.push(prompt);
      return {
        content: `Dispute 1: ${verb} — read the plan`,
        model_name: "gemini-3.1-pro",
        provider: "google",
        transport: "api",
        truncated: false,
      } as unknown as RouteResult;
    }) as unknown as AuxiliaryDispatch);
    return { asked, restore };
  };

  it("has a dispute the author asked about judged at once, with no stop", async () => {
    const { repo, sessionsDir } = requested();
    const judge = auxiliary("UPHOLD");
    let said: string;
    try {
      said = await next(sessionsDir);
    } finally {
      judge.restore();
    }
    const run = readRun(repo, 1)!;
    assert.equal(run.stop, null, said);
    assert.equal(judge.asked.length, 1);
    assert.deepEqual(
      readJudgments(repo, 1).map((row) => [row["round"], row["finding_index"], row["outcome"], row["judged_by"], row["by"]]),
      [[1, 0, "UPHELD", "auxiliary", "gemini-3.1-pro/google"]],
    );
    assert.match(said, /judgment-given round=1 by=gemini-3\.1-pro\/google/);
    const instruction = JSON.parse(readFileSync(instructionPath(repo, 1), "utf8")) as { step_id: string };
    assert.equal(instruction.step_id, "fix-round-1");
  });

  it("has a blocking finding the reviewer kept after the author's dispute judged at once, unasked", async () => {
    const { repo, sessionsDir } = requested();
    const round2 = {
      round: 2, verdict: "ISSUES_FOUND", blocking: true,
      findings: [{ description: "the widget must still return 2", severity: "major", blocking: true }],
      reviewer_model: "o-gpt", reviewer_provider: "openai", orchestrator_provider: "anthropic",
      completion_tree: snapshotWorktreeTree(repo), previous_tree: "a".repeat(40), recorded_at: "2026-11-29T10:20:00.000000-05:00",
    };
    appendDispute(repo, 1, {
      round: 1, finding_index: 0, filed_after_round: 1, grounds: "the plan asks for 1",
      evidence_paths: ["src/widget.py"], recorded_at: "2026-11-29T10:06:00.000000-05:00",
    });
    appendRound(repo, 1, round2);
    writeDispositions(repo, 1, {
      schema_version: 1, session_number: 1, seq: 3, round: 2,
      dispositions: [{ finding_index: 0, action: "reject", reason: "the plan still asks for 1", evidence_paths: ["src/widget.py"] }],
      recorded_at: "2026-11-29T10:25:00-05:00",
    });
    const judge = auxiliary("OVERRULE");
    let said: string;
    try {
      said = await next(sessionsDir);
    } finally {
      judge.restore();
    }
    assert.equal(readRun(repo, 1)!.stop, null, said);
    assert.equal(judge.asked.length, 1);
    assert.equal(readDisputes(repo, 1).find((row) => row["round"] === 2)?.["judgment_requested"], true);
    assert.deepEqual(
      readJudgments(repo, 1).map((row) => [row["round"], row["finding_index"], row["outcome"]]),
      [[2, 0, "OVERRULED"]],
    );
  });

  it("stops for a person, saying why, where no third vendor is reachable or the call fails", async () => {
    const cases = [
      [new NoCandidateError("no eligible model"), /no third vendor/],
      [new RouterError("fetch failed"), /the call to the Auxiliary Reviewer failed/],
    ] as const;
    for (const [error, why] of cases) {
      const { repo, sessionsDir } = requested();
      const restore = setAuxiliaryDispatch((async () => {
        throw error;
      }) as unknown as AuxiliaryDispatch);
      let said: string;
      try {
        said = await next(sessionsDir);
      } finally {
        restore();
      }
      const run = readRun(repo, 1)!;
      assert.equal(run.stop?.code, "judgment-requested");
      assert.match(run.stop?.reason ?? "", why);
      assert.match(said, /Disputed on: the plan asks for 1/);
      assert.deepEqual(readJudgments(repo, 1), []);
    }
  });

  it("stops for a person over a finding that reports a change to the plan, and judges the rest", async () => {
    const changed = SANDBOX_SEED["docs/sessions/session-plan.md"]!.replace("Make it real.", "Make it real, or not.");
    const { repo, sessionsDir } = requested(
      [
        { description: "the plan was weakened", severity: "major", blocking: true, evidencePaths: ["docs/sessions/session-plan.md:2"] },
        { description: "the widget must return 2", severity: "major", blocking: true, evidencePaths: ["src/widget.py"] },
      ],
      changed,
    );
    const judge = auxiliary("OVERRULE");
    let said: string;
    try {
      said = await next(sessionsDir);
    } finally {
      judge.restore();
    }
    const run = readRun(repo, 1)!;
    assert.equal(run.stop?.code, "judgment-requested", said);
    assert.match(run.stop?.reason ?? "", /plan section changed during the session/);
    assert.match(said, /the plan was weakened/);
    assert.equal(judge.asked.length, 1);
    assert.deepEqual(
      readJudgments(repo, 1).map((row) => [row["finding_index"], row["outcome"]]),
      [[1, "OVERRULED"]],
    );
    // The plan finding still stands unjudged, so nothing is VERIFIED yet.
    assert.deepEqual(readRounds(repo, 1).map((row) => row["type"] ?? null), [null]);
  });

  it("judges nothing at the author's first reject where it did not ask", async () => {
    const { repo, sessionsDir } = requested();
    writeDispositions(repo, 1, {
      schema_version: 1, session_number: 1, seq: 3, round: 1,
      dispositions: [{ finding_index: 0, action: "reject", reason: "the plan asks for 1", evidence_paths: ["src/widget.py"] }],
      recorded_at: "2026-11-29T10:05:00-05:00",
    });
    const judge = auxiliary("OVERRULE");
    try {
      await next(sessionsDir);
    } finally {
      judge.restore();
    }
    const run = readRun(repo, 1)!;
    assert.equal(run.stop, null);
    assert.equal(run.phase, "verify");
    assert.equal(judge.asked.length, 0);
    assert.deepEqual(readJudgments(repo, 1), []);
  });

  it("carries on to the next round once the person declines, the dispute still in front of the reviewer", async () => {
    const { repo, sessionsDir } = requested();
    judged(repo, "DECLINED");
    await next(sessionsDir);
    const run = readRun(repo, 1)!;
    assert.equal(run.stop, null);
    assert.equal(run.phase, "verify");
  });

  it("owes an upheld finding as a fix the author may not dispute again", async () => {
    const { repo, sessionsDir } = requested();
    judged(repo, "UPHELD");
    const said = await next(sessionsDir);
    const instruction = JSON.parse(readFileSync(instructionPath(repo, 1), "utf8")) as { step_id: string; ask: string };
    assert.equal(instruction.step_id, "fix-round-1", `${JSON.stringify(readRun(repo, 1))}\n${said}`);
    assert.match(instruction.ask, /UPHELD each: each is owed as a fix, and may not be disputed again/);
    assert.match(instruction.ask, /the widget must return 2/);
  });
});

describe("a fix that landed at the cap unread", () => {
  it("is logged as ended at the cap, unreviewed, never as settled or passed", async () => {
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "verify", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1, verification: { max_rounds: 1, transport: null },
      started_at: "2026-10-21T10:00:00-04:00", updated_at: "2026-10-21T10:00:00-04:00",
    });
    const tree = snapshotWorktreeTree(repo) ?? "a".repeat(40);
    const finding = { description: "the widget still returns 3", severity: "major", blocking: true };
    appendRound(repo, 1, {
      round: 1, phase: "full", verdict: "ISSUES_FOUND", blocking: true, findings: [finding],
      reviewer_model: "o-gpt", reviewer_provider: "openai", orchestrator_provider: "anthropic",
      completion_tree: tree, recorded_at: "2026-10-21T10:00:00.000000-04:00",
    });
    appendRound(repo, 1, {
      round: 2, type: "remediated_at_cap", verdict: "REMEDIATED_AT_CAP", blocking: false, findings: [],
      remediated: { reviewed_round: 1, findings: [finding], fix_paths: ["src/widget.ts"] },
      completion_tree: tree, previous_tree: tree, recorded_at: "2026-10-21T10:05:00.000000-04:00",
    });
    const restore = setJobStarter((root, session, options) => jobRecord(root, session, options, process.pid));
    try {
      await capture(() => sessionNext(sessionsDir, {}));
    } finally {
      restore();
    }
    const events = readDriverEvents(repo, 1).map((event) => String(event["event"]));
    assert.ok(events.includes("verification-unreviewed"), events.join(" "));
    assert.ok(!events.includes("verification-settled") && !events.includes("verification-passed"), events.join(" "));
  });
});

describe("a person's review", () => {
  it("takes the session on to the run of record, logged as the person's, never as settled", async () => {
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "verify", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1, verification: { max_rounds: 3, transport: null },
      started_at: "2026-11-20T10:00:00-05:00", updated_at: "2026-11-20T10:00:00-05:00",
    });
    const tree = snapshotWorktreeTree(repo) ?? "a".repeat(40);
    appendRound(repo, 1, {
      round: 1, phase: "full", verdict: "ISSUES_FOUND", blocking: true,
      findings: [{ description: "the widget still returns 3", severity: "major", blocking: true }],
      reviewer_model: "o-gpt", reviewer_provider: "openai", orchestrator_provider: "anthropic",
      completion_tree: tree, recorded_at: "2026-11-20T10:00:00.000000-05:00",
    });
    appendRound(repo, 1, {
      round: 2, type: "person_review", verdict: "REVIEWED_BY_PERSON", blocking: false, findings: [],
      reviewed_by: "Pat", reason: "3 is right here", completion_tree: tree, previous_tree: tree,
      recorded_at: "2026-11-20T10:05:00.000000-05:00",
    });
    const started: string[] = [];
    const restore = setJobStarter((root, session, options) => {
      started.push(options.name);
      return jobRecord(root, session, options, process.pid);
    });
    try {
      await capture(() => sessionNext(sessionsDir, {}));
    } finally {
      restore();
    }
    const events = readDriverEvents(repo, 1);
    const reviewed = events.find((event) => event["event"] === "verification-reviewed");
    assert.equal((reviewed?.["fields"] as Record<string, unknown> | undefined)?.["by"], "Pat");
    assert.ok(!events.some((event) => event["event"] === "verification-settled"));
    assert.ok(!started.some((name) => /verif/.test(name)), started.join(" "));
  });
});

describe("the Mechanic, called in without the person", () => {
  it("hands back a funds wait, an interrupt, an unreachable provider, a release past its publish, and a spent budget without calling one", () => {
    const stop = { kind: "verification", reason: "the round failed" };
    const attempt = (outcome: "open" | "cleared" | "failed", reason = "an earlier stop") => ({
      at: "2026-10-21T10:00:00-04:00", kind: "verification", reason, phase: "verify", model: null, before_tree: "abc", outcome,
    });
    assert.equal(mechanicHandsBack(stop, "unattended", false, []), null);
    assert.match(String(mechanicHandsBack({ kind: "funds", reason: "no balance" }, "unattended", false, [])), /funds/);
    assert.match(String(mechanicHandsBack({ kind: "interrupted", reason: "stop" }, "unattended", false, [])), /asked/);
    // A retry, not an edit, is what recovers an unreachable provider.
    assert.match(
      String(mechanicHandsBack({ ...stop, code: "provider-unreachable" }, "unattended", false, [])),
      /unreachable provider is retried/,
    );
    assert.match(String(mechanicHandsBack(stop, "unattended", true, [])), /release/);
    // A refused publish is the one release stop a Mechanic is called in on, to diagnose.
    assert.equal(mechanicHandsBack({ kind: "publish", reason: "401" }, "unattended", true, []), null);
    assert.match(String(mechanicHandsBack(stop, "attended", false, [])), /'attended'/);
    assert.match(String(mechanicHandsBack(stop, "unattended", false, [attempt("open")])), /never calls a Mechanic/);
    assert.match(String(mechanicHandsBack(stop, "unattended", false, [attempt("failed", "the round failed")])), /one attempt/);
    assert.match(
      String(mechanicHandsBack(stop, "unattended", false, [attempt("cleared"), attempt("cleared", "another")])),
      /spent its 2 attempts/,
    );
  });

  it("hands a stop only a person can decide back", () => {
    const disputed = { kind: "verification", reason: "disputed" };
    assert.match(
      String(mechanicHandsBack({ ...disputed, code: "judgment-requested" }, "unattended", false, [])),
      /a person's: an edit gives neither/,
    );
    assert.match(String(mechanicHandsBack({ ...disputed, code: "cap-disputed" }, "unattended", false, [])), /round limit/);
    const blocked = { kind: "blocked", reason: "asked to cancel", step_id: "two" };
    assert.match(
      String(mechanicHandsBack(blocked, "unattended", false, [], { kind: "interrupted", step_id: "two" })),
      /a person stopped the session at this step/,
    );
    // A step accepted since the person's stop: the block is the author's, and the Mechanic is called.
    assert.equal(mechanicHandsBack(blocked, "unattended", false, [], { kind: "interrupted", step_id: "one" }), null);
    // Two stops that name no step are not known to be at the same one.
    assert.equal(
      mechanicHandsBack({ ...blocked, step_id: null }, "unattended", false, [], { kind: "interrupted", step_id: null }),
      null,
    );
  });

  it("an engine that ends at once spends no attempt", async () => {
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code", provider: "anthropic", model: "claude-sonnet-5-5" });
    // A saved Authoring Model the session was not started on: the session's own is the one launched.
    writeSettings(repo, { [SETTING_MECHANIC]: "unattended", [SETTING_AUTHORING_MODEL]: "gpt-5.6-sol" });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [{ id: "one", ask: "Make it.", files: ["src/widget.py"], checks: [{ argv: [process.execPath, "-e", "0"] }] }],
      recorded_at: "2026-12-10T10:00:00-05:00",
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "work", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: [], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-12-10T10:00:00-05:00", updated_at: "2026-12-10T10:00:00-05:00",
    });
    const step = JSON.parse((await capture(() => sessionNext(sessionsDir, {}))).stdout) as DriverInstruction;
    const blocked = await capture(() =>
      Promise.resolve(
        reportStep(sessionsDir, { seq: step.seq, stepId: "one", status: "blocked", files: [], testsRun: null, notes: "cannot" }),
      ),
    );
    assert.equal(blocked.value, 0, blocked.stderr);
    const launched: Array<string | null> = [];
    const unset = setMechanicLauncher((_engine, model) => {
      launched.push(model);
      return { name: "stand-in-mechanic", invoke: () => Promise.resolve({ exitCode: 0 }) };
    });
    try {
      const stopped = await capture(() => sessionNext(sessionsDir, {}));
      const run = readRun(repo, 1)!;
      assert.deepEqual(launched, ["claude-sonnet-5-5"]);
      assert.equal(run.stop?.kind, "blocked", stopped.stderr);
      assert.equal(run.mechanic_attempts?.length ?? 0, 0);
      assert.match(stopped.stderr, /ended at once[\s\S]*dabbler configure --mechanic-model/);
      assert.ok(readDriverEvents(repo, 1).some((event) => event["event"] === "mechanic-not-started"));
    } finally {
      unset();
    }
  });

  it("keeps the readable form of each line beside the raw log", async () => {
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code", provider: "anthropic", model: "claude-sonnet-5-5" });
    writeSettings(repo, { [SETTING_MECHANIC]: "unattended" });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [{ id: "one", ask: "Make it.", files: ["src/widget.py"], checks: [{ argv: [process.execPath, "-e", "0"] }] }],
      recorded_at: "2026-12-10T10:00:00-05:00",
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "work", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: [], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-12-10T10:00:00-05:00", updated_at: "2026-12-10T10:00:00-05:00",
    });
    const step = JSON.parse((await capture(() => sessionNext(sessionsDir, {}))).stdout) as DriverInstruction;
    await capture(() =>
      Promise.resolve(
        reportStep(sessionsDir, { seq: step.seq, stepId: "one", status: "blocked", files: [], testsRun: null, notes: "cannot" }),
      ),
    );
    const unset = setMechanicLauncher(() => ({
      name: "stand-in-mechanic",
      invoke: (invocation) => {
        invocation.emit('{"type":"assistant"}', "engine: reading the stop");
        invocation.emit('{"type":"thinking"}', null);
        invocation.emit("plain words");
        return Promise.resolve({ exitCode: 0 });
      },
    }));
    try {
      await capture(() => sessionNext(sessionsDir, {}));
      const called = readDriverEvents(repo, 1).find((event) => event["event"] === "mechanic-called");
      const fields = called?.["fields"] as Record<string, unknown> | undefined;
      assert.equal(fields?.["lines"], ".dabbler/runs/s1/driver/mechanic-1.txt");
      const driver = join(repo, ".dabbler", "runs", "s1", "driver");
      assert.equal(
        readFileSync(join(driver, "mechanic-1.log"), "utf8"),
        '{"type":"assistant"}\n{"type":"thinking"}\nplain words\n',
      );
      assert.equal(readFileSync(join(driver, "mechanic-1.txt"), "utf8"), "engine: reading the stop\nplain words\n");
    } finally {
      unset();
    }
  });
});

describe("when an outstanding instruction is recorded as overdue", () => {
  it("is nothing before the threshold, once per multiple past it, and never the same multiple twice", () => {
    const issued = Date.parse("2026-09-15T10:00:00Z");
    const at = (seconds: number): number => issued + seconds * 1000;
    assert.equal(overdueMultiple(issued, at(1800), 1800, 0), null);
    assert.equal(overdueMultiple(issued, at(1801), 1800, 0), 1);
    assert.equal(overdueMultiple(issued, at(2500), 1800, 1), null);
    assert.equal(overdueMultiple(issued, at(3601), 1800, 1), 2);
  });
});

describe("the one answer to who a session is waiting on", () => {
  const author = {
    schema_version: 1,
    seq: 4,
    session_number: 1,
    issued_at: "2026-09-20T12:00:00Z",
    kind: "step",
    step_id: "one-answer",
    ask: "do the thing",
  } as unknown as DriverInstruction;

  it("names the author, a job and a person in turn, carrying the last real progress across all three", () => {
    // The wait moves from one owner to the next; what the session last
    // ACTUALLY did does not move with it. Six hours of waiting on nobody
    // and six hours of a job that is working look identical on a clock
    // that restarts whenever the framework writes something down.
    const owed = waitingRecord(null, { owner: "author", for: "step one-answer", by: null, waiter: false }, null, "12:00");
    assert.deepEqual(
      { ...owed },
      { owner: "author", for: "step one-answer", since: "12:00", by: null, last_progress: "12:00", waiter: false },
    );
    const working = waitingRecord(owed, { owner: "job", for: "verification round 2", by: "12:20" }, "12:10", "12:10");
    assert.equal(working.last_progress, "12:10");
    assert.equal(working.by, "12:20");
    assert.equal("waiter" in working, false);
    // No milestone between the job and the stop: the record still says when
    // the session last moved, which is what makes the stop's age readable.
    const theirs = waitingRecord(working, { owner: "person", for: "the reviewer is unreachable.", by: null }, null, "12:31");
    assert.equal(theirs.owner, "person");
    assert.equal(theirs.since, "12:31");
    assert.equal(theirs.last_progress, "12:10");
  });

  it("says no waiter has read the instruction until one has, measured against this wait", () => {
    const root = tempDir("waiting-waiter-");
    const began = new Date().toISOString();
    // A new wait starts unread, whatever a beacon left by the last one says.
    beatWaiter(root, 1);
    const owed = waitingRecord(
      null,
      { owner: "author", for: waitingForInstruction(author), by: null, waiter: false },
      null,
      began,
    );
    assert.equal(owed.waiter, false);
    assert.equal(owed.for, "step one-answer");
    // The waiter stamps the beacon as it hands the instruction over, and
    // that stamp is later than the wait began: the AI has it.
    beatWaiter(root, 1);
    assert.equal(waiterSeenSince(root, 1, began), true);
    // A stamp from before this wait answers for the last instruction, not
    // for this one.
    assert.equal(waiterSeenSince(root, 1, new Date(Date.now() + 60_000).toISOString()), false);
    // A stamp is not progress: nothing a process writes to say it was here
    // touches the clock that says the work moved.
    assert.equal(
      waitingRecord(owed, { owner: "author", for: owed.for, by: null, waiter: true }, null, "12:02").last_progress,
      began,
    );
  });

  it("names what an answer is owed for: the step, a round's dispositions, or the instruction itself", () => {
    assert.equal(waitingForInstruction(author), "step one-answer");
    assert.equal(
      waitingForInstruction({ ...author, step_id: undefined, round: 2 } as unknown as DriverInstruction),
      "dispositions of round 2",
    );
    assert.equal(
      waitingForInstruction({ ...author, step_id: undefined } as unknown as DriverInstruction),
      "instruction 4",
    );
  });
});

describe("whose beat a loop or a waiter may clear", () => {
  it("removes only the beat whose pid is its own", () => {
    // Two loops ran on one session for five hours and the first to exit
    // deleted the other's heartbeat under it: the loop still driving read
    // as no loop at all, and a waiter started a third.
    const root = tempDir("beat-");
    const path = loopPath(root, 1);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify({ pid: process.pid + 1, at: new Date().toISOString() }));
    clearBeatIfMine(path);
    assert.equal(existsSync(path), true);
    writeFileSync(path, JSON.stringify({ pid: process.pid, at: new Date().toISOString() }));
    clearBeatIfMine(path);
    assert.equal(existsSync(path), false);
    // A beat that is already gone, or that will not parse, is nobody's to
    // remove and no error either.
    clearBeatIfMine(path);
    writeFileSync(path, "half a line");
    clearBeatIfMine(path);
    assert.equal(existsSync(path), true);
  });
});

describe("a stop the framework can cure", () => {
  it("sends a close refused on test_run_fresh back to the phase that remakes it, and knows the same set twice", () => {
    // A session that publishes nothing meets the close's gates FIRST at
    // the close, where nothing used to go back: the same gate refused
    // every re-run and the stop named no command anybody may run.
    const gates = [
      { name: "verification_clean", passed: true },
      { name: "test_run_fresh", passed: false },
      { name: "changelog_updated", passed: false },
    ];
    assert.equal(rewindPhaseFor(gates), "run-of-record");
    // The bound is the SET of gates that failed, sorted -- never the
    // refusal's own words, which carry the moment the evidence was
    // measured and so never match themselves twice.
    const bound = gateSetBound(gates);
    assert.equal(bound, "gates: changelog_updated, test_run_fresh");
    assert.equal(gateSetBound([...gates].reverse()), bound);
    assert.equal(alreadyRewoundFor([], bound), false);
    assert.equal(alreadyRewoundFor([{ reason: bound }], bound), true);
    // A different set is a different problem, and going back for it is
    // progress rather than the same loop.
    assert.equal(
      alreadyRewoundFor([{ reason: bound }], gateSetBound([{ name: "pushed_to_remote", passed: false }])),
      false,
    );
  });

  it("hands a dispute the ledger refuses back as a refusal of the answer, and records the rest", () => {
    // It used to be a stop written AFTER the set was accepted, so every
    // restart met it again and nobody could clear it. The author wrote the
    // grounds and can write them again.
    const root = tempDir("dispute-refused-");
    const set = {
      round: 2,
      seq: 7,
      dispositions: [
        { finding_index: 0, action: "reject", reason: "not a defect", evidence_paths: [] },
        { finding_index: 1, action: "reject", reason: "cited", evidence_paths: ["docs/big.md"] },
        { finding_index: 2, action: "fix", reason: "real" },
      ],
    } as unknown as Parameters<typeof recordDisputesFor>[3];
    const written = recordDisputesFor(join(root, "docs", "sessions"), root, 1, set, 2, (_dir, request) =>
      request.findingIndex === 1
        ? { exit: 2, refusal: "the evidence file is over the inline cap" }
        : { exit: 0, refusal: "" },
    );
    assert.deepEqual([...written.recorded], [0]);
    assert.equal(written.refusals.length, 1);
    assert.match(String(written.refusals[0]), /finding 1 was refused \(exit 2\)/);
    assert.match(String(written.refusals[0]), /over the inline cap/);
  });

  it("hands the author's request for judgment to the dispute it writes", () => {
    const root = tempDir("dispute-judge-");
    const set = {
      round: 2,
      seq: 7,
      dispositions: [
        { finding_index: 0, action: "reject", reason: "wrong", evidence_paths: ["a.md"], judge: true },
        { finding_index: 1, action: "reject", reason: "wrong", evidence_paths: ["a.md"] },
      ],
    } as unknown as Parameters<typeof recordDisputesFor>[3];
    const asked: Array<[number, boolean | undefined]> = [];
    recordDisputesFor(join(root, "docs", "sessions"), root, 1, set, 2, (_dir, request) => {
      asked.push([request.findingIndex, request.judgmentRequested]);
      return { exit: 0, refusal: "" };
    });
    assert.deepEqual(asked, [
      [0, true],
      [1, false],
    ]);
  });

  it("asks for dispositions naming the inline cap a bare cite is refused over, and a person's judgment for an approved plan change", () => {
    // Sessions 33 and 57 were refused twice each: the ask called the range
    // optional, and the ledger refused a large file cited without one.
    const ask = dispositionAsk(2, 7);
    assert.match(ask, /A cited file over 16,384 bytes is cited as path:START-END/);
    assert.match(ask, /change to the session plan that a person approved is answered by rejecting it with "judge": true/);
  });

  it("names a file of this session and round, and asks the answer to say both", () => {
    // A leftover file from an earlier round or session was answered as this one's.
    const ask = dispositionAsk(2, 7);
    assert.match(ask, /\.dabbler\/scratch\/dispositions-s7-r2\.json/);
    assert.match(ask, /"session_number": 7, "round": 2/);
  });
});

describe("the deadline every framework job runs against", () => {
  it("is that job's own longest run, three times over, and the declared default where it has none", () => {
    // History beats the declaration because the declaration is a guess.
    assert.equal(jobDeadlineSeconds([], "verification"), JOB_DEADLINE_SECONDS["verification"]);
    assert.equal(jobDeadlineSeconds([], "run of record: typescript"), JOB_DEADLINE_SECONDS["run of record"]);
    assert.equal(jobDeadlineSeconds([], "something nobody declared"), JOB_DEADLINE_DEFAULT_SECONDS);
    assert.equal(jobDeadlineSeconds([600, 200], "verification"), 1800);
    // A job that usually takes four seconds is not hung at twelve.
    assert.equal(jobDeadlineSeconds([4], "close"), JOB_DEADLINE_FLOOR_SECONDS);
    // A publish waits on a person and the Marketplace, however quick its tag push was.
    assert.ok(jobDeadlineSeconds([4], "publish") > SERVED_WAIT_SECONDS);
    // A record that could not say says nothing.
    assert.equal(jobDeadlineSeconds([0, Number.NaN], "close"), JOB_DEADLINE_SECONDS["close"]);
  });

  it("reads what jobs of that name have actually taken, from the status files the runner leaves", () => {
    const root = tempDir("job-history-");
    const write = (session: number, name: string, status: Record<string, unknown>): void => {
      const path = jobStatusPath(root, session, name);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, JSON.stringify(status));
    };
    assert.deepEqual(jobDurations(root, "verification"), []);
    write(1, "verification", { exit: 0, started_at: "2026-09-20T10:00:00Z", ended_at: "2026-09-20T10:02:00Z" });
    // A status written before the runner recorded its start says nothing.
    write(2, "verification", { exit: 0, ended_at: "2026-09-20T11:00:00Z" });
    write(3, "close", { exit: 0, started_at: "2026-09-20T12:00:00Z", ended_at: "2026-09-20T12:00:30Z" });
    assert.deepEqual(jobDurations(root, "verification"), [120]);
    assert.deepEqual(jobDurations(root, "close"), [30]);
  });

  it("leaves a job inside its deadline alone, buys one retry past it, and stops on the second", () => {
    const at = Date.parse("2026-09-20T12:00:00Z");
    assert.equal(judgeJobDeadline(at - 1, at, false), "wait");
    assert.equal(judgeJobDeadline(at, at, false), "retry");
    // The retry gets its own deadline, and meeting that one is the stop:
    // whatever this is, it is not finishing.
    assert.equal(judgeJobDeadline(at, at, true), "stop");
  });

  it("knows the retry it already bought from the record, by the restarted job's own start", () => {
    const root = tempDir("job-retry-");
    const job = { name: "verification", started_at: "2026-09-20T12:30:00Z" };
    assert.equal(jobIsADeadlineRetry(root, 1, job), false);
    appendSupervision(root, 1, {
      event: JOB_DEADLINE_EXCEEDED,
      name: "verification",
      ran_seconds: 1800,
      deadline_seconds: 1800,
      restarted_at: job.started_at,
    });
    assert.equal(jobIsADeadlineRetry(root, 1, job), true);
    // Round 2 runs under the same name and is owed its own retry.
    assert.equal(jobIsADeadlineRetry(root, 1, { ...job, started_at: "2026-09-20T13:00:00Z" }), false);
  });
});

describe("when a step sits unanswered over a quiet tree", () => {
  it("is said just past the quiet threshold, once, and not over a moving tree", () => {
    const issuedAt = "2026-09-18T08:23:23Z";
    const issued = Date.parse(issuedAt);
    const at = (seconds: number): number => issued + seconds * 1000;
    const step = { seq: 2, kind: "step", step_id: "s", issued_at: issuedAt } as unknown as DriverInstruction;
    const reading = (touchedAt: string | null, seconds: number) =>
      watcherReading(
        { instruction: step, run: null, answeredAt: null, treeTouchedAt: () => touchedAt },
        QUIET_TREE_SECONDS,
        new Date(at(seconds)),
      );

    // Quiet: files written at +41 s, then nothing.
    assert.equal(quietTreeProbeDue("s", issued, at(QUIET_TREE_SECONDS), null, false), false);
    assert.equal(quietTreeProbeDue("s", issued, at(QUIET_TREE_SECONDS + 1), null, false), true);
    assert.equal(reading(new Date(at(41)).toISOString(), 345).state, WATCHER_OUTSTANDING);
    assert.equal(quietTreeProbeDue("s", issued, at(400), at(345), true), false);

    // A plan is asked to change nothing: its quiet tree is not a hang.
    assert.equal(quietTreeProbeDue("plan", issued, at(QUIET_TREE_SECONDS + 1), null, false), false);

    // Moving: touched a minute ago, so the quiet rule says nothing.
    assert.equal(reading(new Date(at(1200)).toISOString(), 1260).state, "quiet");
  });
});

describe("the files a report stands for", () => {
  it("is the diff when the report named none, and the report's own list when it named some", () => {
    const changed = ["src/widget.py", "tests/test_widget.py"];
    assert.deepEqual(reportedFiles(report({ files_changed: [], files_from_diff: true }), changed), changed);
    // A report that names files is still held to them: omitting a change is refused.
    const named = report({ files_changed: ["src/widget.py"] });
    assert.deepEqual(reportedFiles(named, changed), ["src/widget.py"]);
    assert.equal(judgeReportFiles(named, changed, () => true).length, 1);
    // The flag does not excuse a list: a flagged report that names files is judged on them.
    const flaggedAndNamed = report({ files_changed: ["src/widget.py"], files_from_diff: true });
    assert.deepEqual(reportedFiles(flaggedAndNamed, changed), ["src/widget.py"]);
  });
});

describe("what the accepted rows keep of an answer", () => {
  it("carries each disposition with its reason, and a report's notes", () => {
    // dispositions.json is deleted once spent; these rows are what the transcript reads.
    const fields = dispositionsAcceptedFields({
      schema_version: 1, session_number: 1, seq: 7, round: 2, recorded_at: "2026-10-16T10:00:00-04:00",
      dispositions: [
        { finding_index: 0, action: "fix" },
        { finding_index: 1, action: "reject", reason: "out of scope", evidence_paths: ["src/a.ts"] },
      ],
    });
    assert.deepEqual(fields, {
      round: 2,
      fix: [0],
      reject: [1],
      answers: [
        { finding: 0, action: "fix" },
        { finding: 1, action: "reject", reason: "out of scope" },
      ],
    });
    assert.deepEqual(reportAcceptedFields(4, "fix-round-2", report()), {
      seq: 4, step: "fix-round-2", files: ["src/widget.py"], notes: "made it real",
    });
  });
});

describe("the structure a plan ask names", () => {
  it("names the solution and build files at the root, and nothing where there are none", () => {
    const root = tempDir();
    assert.equal(existingStructureLine(root), "");
    seed(root, { "Acme.sln": "\n", "Acme.Api.csproj": "<Project/>\n" });
    assert.match(existingStructureLine(root), /at its root: Acme\.Api\.csproj, Acme\.sln\./);
    assert.match(existingStructureLine(root), /never re-creating one/);
  });
});

describe("the root files written before a step's checks", () => {
  it("writes none under maintenance, not even a rule in the repository's .gitignore, where greenfield writes the solution and the rules", () => {
    const ownIgnore = "[Bb]in/\n[Oo]bj/\n";
    const solution = (): string => {
      const root = tempDir();
      seed(root, {
        ".gitignore": ownIgnore,
        "src/Model/Model.csproj": '<Project Sdk="Microsoft.NET.Sdk"></Project>\n',
        "src/Web/Web.csproj": '<Project Sdk="Microsoft.NET.Sdk.Web"><ItemGroup><ProjectReference Include="../Model/Model.csproj" /></ItemGroup></Project>\n',
      });
      return root;
    };
    const kept = solution();
    assert.equal(rootFilesFor(kept, readProjectGraph(kept), "maintenance"), null);
    assert.deepEqual(readdirSync(kept).sort(), [".gitignore", "src"]);
    assert.equal(readFileSync(join(kept, ".gitignore"), "utf8"), ownIgnore);
    const laidOut = solution();
    const scaffold = rootFilesFor(laidOut, readProjectGraph(laidOut), "greenfield");
    assert.ok(scaffold?.written.some((file) => file.endsWith(".slnx")));
    assert.deepEqual(scaffold?.changed, [".gitignore"]);
  });
});

describe("the files a step's instruction names", () => {
  it("marks each declared file as existing or new from the tree, and says so when none was declared", () => {
    const root = tempDir();
    seed(root, { "src/widget.ts": "export {};\n" });
    const line = stepFilesLine(root, ["src/widget.ts", "test/widget.test.ts"]);
    assert.match(line, /src\/widget\.ts \(exists\)/);
    assert.match(line, /test\/widget\.test\.ts \(new\)/);
    assert.match(stepFilesLine(root, []), /declared no files/);
  });
});

const SPEC: StepSpec = {
  id: "widget",
  ask: "Make it.",
  files: ["src/widget.py"],
  checks: [{ argv: ["node", "--test"] }],
  fromPlan: true,
};

function report(overrides: Partial<DriverReport> = {}): DriverReport {
  return {
    schema_version: 1,
    seq: 4,
    session_number: 1,
    step_id: "widget",
    status: "done",
    files_changed: ["src/widget.py"],
    tests_run: null,
    notes: "made it real",
    reported_at: "2026-09-01T10:05:00-04:00",
    ...overrides,
  } as DriverReport;
}

/** The rule name a refusal carries, which is how the log and the words agree. */
function rules(reasons: string[] | "blocked" | "ok"): string[] {
  if (!Array.isArray(reasons)) return [];
  return reasons.map((reason) => /^\[([^\]]+)]/.exec(reason)?.[1] ?? reason);
}

describe("whether a report answers the instruction at all", () => {
  it("passes a report that answers the outstanding step", () => {
    assert.equal(judgeReportShape(report(), INSTRUCTION, SPEC), "ok");
  });

  it("refuses a step that was never answered, naming the command that answers it", () => {
    const refused = judgeReportShape(null, INSTRUCTION, SPEC);
    assert.deepEqual(rules(refused), ["no-report"]);
    assert.match(String((refused as string[])[0]), /dabbler session report --seq 4/);
  });

  it("refuses a report ahead of the instruction, or for a different step", () => {
    assert.deepEqual(rules(judgeReportShape(report({ seq: 5 }), INSTRUCTION, SPEC)), [
      "report-seq",
    ]);
    assert.deepEqual(
      rules(judgeReportShape(report({ step_id: "other" }), INSTRUCTION, SPEC)),
      ["report-step"],
    );
  });

  it("reads a report that answered an earlier instruction as no report at all", () => {
    // It was judged when it was written and is on disk only because nothing
    // removes it; charging a refusal for it charges the engine for a report
    // it did not write.
    assert.ok(reportIsSpent(report({ seq: 3 }), INSTRUCTION));
    assert.deepEqual(rules(judgeReportShape(report({ seq: 3 }), INSTRUCTION, SPEC)), ["no-report"]);
  });

  it("reads blocked as an answer rather than as a refusal", () => {
    // The engine saying it cannot be done is a fact the loop acts on, not a
    // report it sends back.
    assert.equal(judgeReportShape(report({ status: "blocked" }), INSTRUCTION, SPEC), "blocked");
  });

  it("decides the shape before the tree is read at all", () => {
    // A report about something else cannot be measured against this change
    // set, so reading the tree to say so would be work spent on an answer
    // already known to be the wrong one. Both wrong at once, both named.
    assert.deepEqual(
      rules(judgeReportShape(report({ seq: 5, step_id: "other" }), INSTRUCTION, SPEC)),
      ["report-seq", "report-step"],
    );
  });
});

describe("whether the report names what the tree moved", () => {
  const present = (): boolean => true;
  const absent = (): boolean => false;

  it("passes when the two sets agree", () => {
    assert.deepEqual(judgeReportFiles(report(), ["src/widget.py"], present), []);
  });

  it("refuses a named file the tree did not change", () => {
    assert.deepEqual(rules(judgeReportFiles(report(), [], present)), [
      "files-changed-unchanged",
    ]);
  });

  it("tells an unchanged file from one that is not there at all", () => {
    assert.deepEqual(rules(judgeReportFiles(report(), [], absent)), [
      "files-changed-missing-file",
    ]);
  });

  it("refuses a change the report left out, naming the way out", () => {
    // A change made while the loop was stopped -- a repair somebody did by
    // hand -- belongs to no step, and reporting it inside one is what this
    // rule refuses. Session 66 met this and folded the repair into a step it
    // was not part of.
    const refused = judgeReportFiles(report(), ["src/widget.py", "src/other.py"], present);
    assert.deepEqual(rules(refused), ["files-changed-omits"]);
    assert.match(String(refused[0]), /dabbler session rebaseline/);
  });

  it("names every disagreement at once rather than one per round trip", () => {
    const refused = judgeReportFiles(
      report({ files_changed: ["src/named.py"] }),
      ["src/moved.py"],
      present,
    );
    assert.deepEqual(rules(refused), ["files-changed-unchanged", "files-changed-omits"]);
  });
});

describe("a step file git will not commit", () => {
  it("refuses an ignored, untracked file with its rule, and not a tracked file or a `!` exception", () => {
    // check-ignore without --no-index leaves tracked files out of its answer:
    // `bin/Keep.dll` is tracked under the same rule and is not reported. With
    // -v it does report a path a negated pattern matched, which is kept.
    const asked: string[][] = [];
    const restore = gitAnswers([
      [
        ["check-ignore"],
        (args) => {
          asked.push([...args]);
          return { stdout: ".gitignore\u00003\u0000bin/\u0000bin/Notes.md\u0000.gitignore\u00005\u0000!keep.log\u0000keep.log\u0000" };
        },
      ],
    ]);
    try {
      const refused = judgeIgnoredFiles("repo", ["bin/Notes.md", "bin/Keep.dll", "keep.log", "bin/Notes.md"]);
      assert.deepEqual(rules(refused), ["step-file-ignored"]);
      assert.match(String(refused[0]), /'bin\/Notes\.md' is ignored by git \(\.gitignore:3:bin\/\)/);
      assert.deepEqual(asked, [["check-ignore", "-v", "-z", "--", "bin/Notes.md", "bin/Keep.dll", "keep.log"]]);
    } finally {
      restore();
    }
  });

  it("refuses a work plan naming an ignored, untracked step file, naming its rule", async () => {
    const sandbox = makeAnsweredSandbox();
    const { repo, sessionsDir } = sandbox;
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "plan", seq: 1,
      invocations: 0, max_invocations: 24, accepted_steps: [], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-12-10T10:00:00-05:00", updated_at: "2026-12-10T10:00:00-05:00",
    });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [{ id: "one", ask: "Make it.", files: ["bin/Notes.md"], checks: [{ argv: ["node", "-v"] }] }],
      recorded_at: "2026-12-10T10:00:00-05:00",
    });
    sandbox.ignore("bin/Notes.md", ".gitignore:3:bin/");
    await capture(() => sessionNext(sessionsDir, {}));
    const rejected = readDriverEvents(repo, 1).find((event) => event.event === "plan-rejected");
    assert.deepEqual(rules(rejected?.fields["reasons"] as string[]), ["step-file-ignored"]);
    assert.match(String((rejected?.fields["reasons"] as string[])[0]), /\.gitignore:3:bin\//);
  });

  it("refuses a report of a step whose file became ignored after the plan, though --files leaves it out", async () => {
    const sandbox = makeAnsweredSandbox();
    const { repo, sessionsDir } = sandbox;
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [{ id: "one", ask: "Make it.", files: ["src/widget.py"], checks: [{ argv: ["node", "-v"] }] }],
      recorded_at: "2026-12-10T10:00:00-05:00",
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "work", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: [], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-12-10T10:00:00-05:00", updated_at: "2026-12-10T10:00:00-05:00",
    });
    await capture(() => sessionNext(sessionsDir, {}));
    const seq = owedInstruction(repo, 1)?.seq ?? 0;
    sandbox.ignore("src/widget.py", ".gitignore:1:*.py");
    writeFileSync(reportPath(repo, 1), JSON.stringify(report({ seq, step_id: "one", files_changed: [] })));
    await capture(() => sessionNext(sessionsDir, {}));
    const rejected = readDriverEvents(repo, 1).find((event) => event.event === "report-rejected");
    assert.deepEqual(rules(rejected?.fields["reasons"] as string[]), ["step-file-ignored"]);
    assert.match(String((rejected?.fields["reasons"] as string[])[0]), /\.gitignore:1:\*\.py/);
  });
});

describe("the step baseline, taken at plan acceptance", () => {
  it("leaves a file written before step 1 out of the baseline, so step 1 is measured against it", () => {
    // Taken lazily before step 1, the baseline absorbed what the author wrote
    // after the plan was accepted, and step 1 was refused for naming it.
    const { repo } = makeAnsweredSandbox();
    const marks = acceptanceMarks(repo);
    assert.match(marks.plan_head ?? "", /^[0-9a-f]{40}$/);
    assert.equal(marks.baseline_tree, snapshotWorktreeTree(repo));
    writeFileSync(join(repo, "early.txt"), "written before step 1\n");
    assert.notEqual(snapshotWorktreeTree(repo), marks.baseline_tree);
  });
});

describe("a step's answer, taken up", () => {
  it("is said before it is judged, with the wait moved off the author", async () => {
    // Session 334, 2026-11-16: half an hour of checks under a line saying
    // the author owed the answer the author had already given.
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    const owner = `const w=JSON.parse(require('fs').readFileSync(${JSON.stringify(runPath(repo, 1))},'utf8')).waiting;` +
      "process.exit(w.owner==='job'?0:1)";
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [{ id: "one", ask: "Make it.", files: ["src/widget.py"], checks: [{ argv: ["node", "-e", owner] }] }],
      recorded_at: "2026-11-16T10:00:00-05:00",
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "work", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: [], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-11-16T10:00:00-05:00", updated_at: "2026-11-16T10:00:00-05:00",
    });
    await capture(() => sessionNext(sessionsDir, {}));
    const seq = owedInstruction(repo, 1)?.seq ?? 0;
    writeFileSync(reportPath(repo, 1), JSON.stringify(report({ seq, step_id: "one", files_changed: [] })));
    await capture(() => sessionNext(sessionsDir, {}));
    const said = readDriverEvents(repo, 1).map((event) => event.event);
    const taken = readDriverEvents(repo, 1).find((event) => event.event === "answer-taken");
    assert.deepEqual(taken?.fields, { seq, step: "one", status: "done", notes: "made it real" });
    assert.ok(said.indexOf("answer-taken") < said.indexOf("report-accepted"), said.join(" "));
    assert.ok(said.includes("report-accepted"), said.join(" "));
  });
});

describe("the first instruction after a handover", () => {
  it("carries the accepted steps and the person's reason, and the one after it does not", async () => {
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code", provider: "anthropic", model: "claude-sonnet-5" });
    const step = (id: string) => ({ id, ask: `Do ${id}.`, files: ["src/widget.py"], checks: [{ argv: ["node", "-v"] }] });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [step("one"), step("two"), step("three")],
      recorded_at: "2026-12-09T10:00:00-05:00",
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "work", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: { kind: "interrupted", reason: "the person stopped it", at: "2026-12-09T10:30:00-05:00" }, lease_epoch: 1,
      started_at: "2026-12-09T10:00:00-05:00", updated_at: "2026-12-09T10:30:00-05:00",
    });
    recordHandover(sessionsDir, 1, {
      engine: "copilot", provider: "openai", model: "gpt-5.6-sol", effort: null,
      fromStep: "two", reason: "Sonnet could not finish it",
    });
    await capture(() => sessionNext(sessionsDir, {}));
    const first = owedInstruction(repo, 1);
    assert.equal(first?.step_id, "two");
    assert.match(first?.ask ?? "", /from claude-code \(anthropic, claude-sonnet-5\) to you, copilot \(openai, gpt-5\.6-sol\)/);
    assert.match(first?.ask ?? "", /Sonnet could not finish it/);
    assert.match(first?.ask ?? "", /Task: Make the widget real\./);
    assert.match(first?.ask ?? "", /- one -- accepted: Do one\.\n {2}files: src\/widget\.py\n {2}checks: node -v/);
    assert.match(first?.ask ?? "", /- two -- owed: Do two\.\n {2}files: src\/widget\.py\n {2}checks: node -v/);
    writeFileSync(reportPath(repo, 1), JSON.stringify(report({ seq: first?.seq ?? 0, step_id: "two", files_changed: [] })));
    await capture(() => sessionNext(sessionsDir, {}));
    const second = owedInstruction(repo, 1);
    assert.equal(second?.step_id, "three");
    assert.doesNotMatch(second?.ask ?? "", /handed this session over/);
  });
});

describe("a stopped session whose remaining steps a person replaced", () => {
  it("is asked the first new step afresh, even under a replaced step's id, and its accepted steps stay accepted", async () => {
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    const step = (id: string, ask = `Do ${id}.`) => ({ id, ask, files: ["src/widget.py"], checks: [{ argv: ["node", "-v"] }] });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [step("one"), step("two"), step("three")],
      recorded_at: "2026-12-09T10:00:00-05:00",
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "work", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: { kind: "interrupted", reason: "the person stopped it", at: "2026-12-09T10:30:00-05:00" }, lease_epoch: 1,
      started_at: "2026-12-09T10:00:00-05:00", updated_at: "2026-12-09T10:30:00-05:00",
    });
    writeInstruction(repo, 1, { ...INSTRUCTION, seq: 2, step_id: "two", ask: "Do two." });
    replaceRemainingSteps(
      repo,
      1,
      { steps: [step("two", "Do two another way."), step("four")], reason: "two was wrong", byPerson: true, sessionsDir: "docs/sessions" },
      "2026-12-09T10:31:00-05:00",
    );
    // An answer to the replaced step, written before the replacement: never judged against the new one.
    writeFileSync(reportPath(repo, 1), JSON.stringify(report({ seq: 2, step_id: "two", files_changed: [] })));
    await capture(() => sessionNext(sessionsDir, {}));
    assert.ok(!readDriverEvents(repo, 1).some((event) => event.event === "answer-taken"));
    const asked = owedInstruction(repo, 1);
    assert.equal(asked?.step_id, "two");
    assert.ok((asked?.seq ?? 0) > 2);
    assert.match(asked?.ask ?? "", /^Do two another way\./);
    assert.deepEqual(readRun(repo, 1)?.accepted_steps, ["one"]);
  });
});

describe("runStepChecks", () => {
  it("says each check as it starts and as it ends, in order, the second start after the first end", async () => {
    const repo = tempDir("checks-told-");
    const restore = gitAnswers([
      [["read-tree"], {}],
      [["add"], {}],
      [["rm"], {}],
      [["write-tree"], { stdout: "tree" }],
    ]);
    try {
      const config = { run_policy: { check_timeout_seconds: 60 } } as unknown as RouterConfig;
      const told: string[] = [];
      await runStepChecks(repo, "widget", [
        { argv: ["node", "-e", ""] },
        { argv: ["node", "-e", "process.exit(1)"] },
      ], "tree", config, {
        started: (check, index, timeoutSeconds) => told.push(`start ${index} ${check.argv[2]} ${timeoutSeconds}`),
        ended: (check, run, seconds) =>
          told.push(`end ${check.argv[2]} ${checkRunGreen(run) ? "passed" : "failed"} ${typeof seconds}`),
      });
      assert.deepEqual(told, [
        "start 0  60",
        "end  passed number",
        "start 1 process.exit(1) 60",
        "end process.exit(1) failed number",
      ]);
    } finally {
      restore();
    }
  });
});

describe("a check that fails", () => {
  it("names the step that declared it when that is another step, and ends with the way past a wrong check", () => {
    // The fix round runs every plan step's checks. An engine whose fix
    // outgrew a check an earlier step declared diagnosed exactly that and,
    // with no verb named, cancelled the session (2026-10-02). The refusal
    // says whose check it was and how a wrong one is amended.
    const run = { exitCode: 1, timedOut: false, treeMutated: false, output: "" };
    const inherited = checkFailedRefusal("fix-round-1", { argv: ["grep", "ArchUnitNET", "x.csproj"], owner: "add-architecture-test" }, run);
    assert.match(inherited, /^\[check-failed\] check failed: grep ArchUnitNET x.csproj -> exit 1 \(declared by step 'add-architecture-test'\)/);
    // An earlier step's check is the operator's to amend, and that verb
    // refuses an engine: the refusal says to report blocked instead.
    assert.ok(inherited.endsWith(ACCEPTED_CHECK_WAYS), inherited);
    assert.match(ACCEPTED_CHECK_WAYS, /operator's to amend.*--status blocked, with the proposed checks/);
    assert.match(CHECK_FAILED_WAYS, /dabbler session plan amend --step <id> --checks-file <path> --reason/);
    assert.match(CHECK_FAILED_WAYS, /--status blocked/);
    const own = checkFailedRefusal("add-architecture-test", { argv: ["grep", "ArchUnitNET", "x.csproj"], owner: "add-architecture-test" }, run);
    assert.ok(!own.includes("declared by step"), own);
    assert.ok(own.endsWith(CHECK_FAILED_WAYS), own);
    const timedOut = checkFailedRefusal("widget", { argv: ["sleep"] }, { exitCode: null, timedOut: true, treeMutated: true, output: "tick\n" });
    assert.match(timedOut, /-> exit none \(timed out\) \(the check changed the tree\)\ntick\n/);
  });

  it("measures a fix step against an earlier step's check as a person amended it", async () => {
    // From the field, 2026-11-10: a fix is measured against every accepted
    // step's checks, and one the later work outgrew could not be moved.
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [
        { id: "one", ask: "Make it.", files: ["src/widget.py"], checks: [{ argv: ["node", "-e", "process.exit(1)"] }] },
        { id: "two", ask: "Polish it.", files: ["src/widget.py"], checks: [{ argv: ["node", "-e", "0"] }] },
      ],
      recorded_at: "2026-11-10T10:00:00-05:00",
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "work", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1,
      pending_step: { id: "fix-configuration", ask: "Fix it.", then: "work" },
      started_at: "2026-11-10T10:00:00-05:00", updated_at: "2026-11-10T10:00:00-05:00",
    });
    const asked = await capture(() => sessionNext(sessionsDir, {}));
    const seq = owedInstruction(repo, 1)?.seq ?? 0;
    assert.match(asked.stdout, /"step_id": "fix-configuration"/);
    amendPlanStep(
      repo,
      1,
      {
        stepId: "one", files: null, checks: [{ argv: ["node", "-e", "0"] }],
        reason: "the later work outgrew it", by: "operator", byPerson: true, sessionsDir: "docs/sessions",
      },
      ["one"],
      "2026-11-10T10:01:00-05:00",
    );
    // The fix moves nothing: what is under test is the check it is measured against.
    writeFileSync(
      reportPath(repo, 1),
      JSON.stringify(report({ seq, step_id: "fix-configuration", files_changed: [] })),
    );
    const answered = await capture(() => sessionNext(sessionsDir, {}));
    const events = readDriverEvents(repo, 1);
    assert.ok(
      events.some((event) => event.event === "report-accepted" && event.fields["step"] === "fix-configuration"),
      JSON.stringify(events),
    );
    assert.ok(
      events.some((event) => event.event === "check-ended" && event.fields["owner"] === "one" && event.fields["outcome"] === "passed"),
      JSON.stringify(events),
    );
    assert.ok(!events.some((event) => event.event === "check-ended" && event.fields["outcome"] === "failed"), answered.stdout);
    assert.match(answered.stdout, /"step_id": "two"/);
  });

  /** A run past every plan step with a fix outstanding, its two steps' checks as given. */
  function fixAfterAcceptedSteps(one: string, two: string) {
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [
        { id: "one", ask: "Make it.", files: ["src/widget.py"], checks: [{ argv: [process.execPath, "-e", one] }] },
        { id: "two", ask: "Tidy up.", files: ["src/widget.py"], checks: [{ argv: [process.execPath, "-e", two] }] },
      ],
      recorded_at: "2026-12-22T10:00:00-05:00",
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "preverify", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one", "two"], baseline_tree: null,
      stop: null, lease_epoch: 1,
      pending_step: { id: "fix-configuration", ask: "Fix it.", then: "preverify" },
      started_at: "2026-12-22T10:00:00-05:00", updated_at: "2026-12-22T10:00:00-05:00",
    });
    return { repo, sessionsDir };
  }
  /** Answers the outstanding fix, and lets whatever follows end where it ends: the record is what is read. */
  async function answerFix(repo: string, sessionsDir: string, filesChanged: string[]): Promise<void> {
    const seq = owedInstruction(repo, 1)?.seq ?? 0;
    writeFileSync(reportPath(repo, 1), JSON.stringify(report({ seq, step_id: "fix-configuration", files_changed: filesChanged })));
    const restore = setJobStarter((root, session, options) => {
      const { status } = beginJobRecord(root, session, options.name);
      writeFileSync(status, JSON.stringify({ exit: 1, ended_at: new Date().toISOString() }));
      return jobRecord(root, session, options, process.pid);
    });
    try {
      await capture(() => sessionNext(sessionsDir, {}));
    } catch {
      // Past the fix, which is what is under test.
    } finally {
      restore();
    }
  }

  it("sets aside, once, a check a later accepted step broke, and accepts the fix without it", async () => {
    // Issue 78: one step checked a working file exists, a later one that it is gone.
    const { repo, sessionsDir } = fixAfterAcceptedSteps(
      "process.exit(require('fs').existsSync('work/a.txt')?0:1)",
      "process.exit(require('fs').existsSync('work/a.txt')?1:0)",
    );
    const asked = await capture(() => sessionNext(sessionsDir, {}));
    assert.match(asked.stdout, /"step_id": "fix-configuration"/);
    const aside = readDriverEvents(repo, 1).find((event) => event.event === "check-set-aside");
    assert.equal(aside?.fields["step"], "one");
    assert.match(String(aside?.fields["command"]), /work\/a\.txt/);
    assert.match(String(aside?.fields["why"]), /failing on the accepted work before any fix/);
    assert.deepEqual(readRun(repo, 1)?.set_aside_checks?.map((entry) => entry.owner), ["one"]);
    await answerFix(repo, sessionsDir, []);
    const events = readDriverEvents(repo, 1);
    assert.ok(events.some((event) => event.event === "report-accepted" && event.fields["step"] === "fix-configuration"), JSON.stringify(events));
    assert.equal(events.filter((event) => event.event === "check-set-aside").length, 1);
    assert.ok(events.some((event) => event.event === "check-ended" && event.fields["owner"] === "two" && event.fields["outcome"] === "passed"));
  });

  it("still refuses a fix that breaks a check which passed before it", async () => {
    const { repo, sessionsDir } = fixAfterAcceptedSteps(
      "process.exit(require('fs').readFileSync('src/widget.py','utf8').includes('return 1')?0:1)",
      "0",
    );
    await capture(() => sessionNext(sessionsDir, {}));
    assert.deepEqual(readRun(repo, 1)?.set_aside_checks, []);
    // This sandbox's git is answered, not real: the diff is not what is under test.
    writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n");
    await answerFix(repo, sessionsDir, []);
    const rejected = readDriverEvents(repo, 1).find((event) => event.event === "report-rejected");
    assert.match(JSON.stringify(rejected?.fields["reasons"]), /check failed: .*return 1.*declared by step 'one'/);
  });

  it("is judged on what it changed: a read-only check after a writer passes, and the writer's refusal names its path", async () => {
    // Session 80 of a field report: the sixth of twelve checks wrote a file,
    // and the six read-only checks after it were all refused for it.
    const repo = tempDir("checks-");
    const restore = gitAnswers([
      [["read-tree"], {}],
      [["add"], {}],
      [["rm"], {}],
      [["write-tree"], () => ({ stdout: existsSync(join(repo, "made.txt")) ? "tree-after" : "tree-before" })],
      [["diff", "--name-only"], (args) => ({ stdout: args.includes("tree-after") ? "made.txt\0" : "" })],
    ]);
    try {
      const config = { run_policy: { check_timeout_seconds: 60 } } as unknown as RouterConfig;
      const results = await runStepChecks(repo, "widget", [
        { argv: ["node", "-e", "require('fs').writeFileSync('made.txt', 'x')"] },
        { argv: ["node", "-e", ""] },
      ], "tree-before", config);
      assert.equal(checkRunGreen(results[0].run), false);
      assert.equal(checkRunGreen(results[1].run), true);
      const refused = checkFailedRefusal("widget", results[0].check, results[0].run, results[0].moved);
      assert.match(refused, /\(the check changed the tree: made\.txt\)/);
    } finally {
      restore();
    }
  });

  it("says a program that could not spawn failed to start, not that it timed out", () => {
    const unstarted = checkFailedRefusal("widget", { argv: ["no-such-program"] }, {
      exitCode: null,
      timedOut: false,
      treeMutated: false,
      output: "no-such-program could not be executed: spawn no-such-program ENOENT",
    });
    assert.match(unstarted, /-> exit none \(failed to start\)\n.*ENOENT/);
    assert.ok(!unstarted.includes("timed out"), unstarted);
  });

  it("keeps its whole output in a file the refusal names", () => {
    // Issue 18: Maven's last 600 characters are fixed help text, so the
    // author ran the check again by hand to learn which test failed.
    const repo = tempDir("kept-");
    const output = `Tests run: 3, Failures: 1\nFAILED WidgetTest.renders\n${"help text ".repeat(200)}`;
    const kept = keepCheckOutput(repo, 7, "check-widget-1", output);
    assert.equal(kept, ".dabbler/runs/s7/driver/check-widget-1.log");
    assert.equal(readFileSync(join(repo, kept), "utf8"), output);
    const refused = checkFailedRefusal("widget", { argv: ["mvn", "test"] }, { exitCode: 1, timedOut: false, treeMutated: false, output }, [], kept);
    assert.ok(!refused.includes("FAILED WidgetTest"), refused);
    assert.match(refused, /\n\(the whole output is in \.dabbler\/runs\/s7\/driver\/check-widget-1\.log\)\n/);
    assert.equal(keepCheckOutput(repo, 7, "check-widget-2", "  \n"), null);
  });
});

describe("the build contract at a step", () => {
  it("is among a maintained repository's step checks, and a moved target refuses the report naming the element", () => {
    const project = (version: string): string =>
      `<Project ToolsVersion="15.0"><PropertyGroup><TargetFrameworkVersion>${version}</TargetFrameworkVersion></PropertyGroup></Project>`;
    const repo = tempDir();
    seed(repo, { "Web/Web.csproj": project("v4.8") });
    const restore = gitAnswers([
      [["ls-tree"], { stdout: "Web/Web.csproj" }],
      [["ls-files"], { stdout: "Web/Web.csproj" }],
      [["show", "HEAD:Web/Web.csproj"], { stdout: project("v4.5.1") }],
      // No session plan at HEAD: nothing approved.
      [["show"], { code: 128, stderr: "fatal: path does not exist" }],
    ]);
    try {
      const refused = contractRefusal(repo, join(repo, "docs", "sessions"), 1, "maintenance");
      assert.match(refused ?? "", /^\[contract-moved\] /);
      assert.match(refused ?? "", /Web\/Web\.csproj: TargetFrameworkVersion at HEAD v4\.5\.1, in the tree v4\.8/);
      assert.equal(contractRefusal(repo, join(repo, "docs", "sessions"), 1, "greenfield"), null);
    } finally {
      restore();
    }
  });
});

describe("judgeIntervention", () => {
  it("takes a fix after the land by its newest log entry, and refuses one with no entry", () => {
    const log =
      "# Mechanic log\n\n```markdown\n## Session <N> -- <the stop>\n```\n\n" +
      "## Session 7 -- SQLite has no JPA dialect\n\n- **Diagnosis:** ...\n\n" +
      "## Session 7 -- the plan now names H2\n";
    const landed = "# Mechanic log\n\n## Session 7 -- SQLite has no JPA dialect\n";
    assert.deepEqual(
      judgeIntervention(["docs/sessions/session-plan.md", "docs/sessions/mechanic-log.md"], "docs/sessions", log, landed),
      { reason: "Session 7 -- the plan now names H2" },
    );
    const noEntry = judgeIntervention(["pom.xml"], "docs/sessions", log, landed);
    assert.ok("refusal" in noEntry && /docs\/sessions\/mechanic-log\.md/.test(noEntry.refusal));
    // An entry the landed log already carries, edited, is not a new one.
    const edited = judgeIntervention(["docs/sessions/mechanic-log.md"], "docs/sessions", `${landed}\n- **Diagnosis:** more\n`, landed);
    assert.ok("refusal" in edited);
    // The fenced shape is documentation, never an entry.
    const onlyShape = judgeIntervention(["docs/sessions/mechanic-log.md"], "docs/sessions", "```\n## Session <N>\n```\n", null);
    assert.ok("refusal" in onlyShape);
  });
});

describe("interventionsClosing", () => {
  it("names every fix the close took, and says nothing when it took none", () => {
    assert.equal(interventionsClosing("7", undefined), "");
    const closing = interventionsClosing("7", [
      { at: "2026-10-21T12:00:00-04:00", phase: "publish", reason: "Session 7 -- the plan now names H2", files: ["pom.xml", "docs/sessions/mechanic-log.md"] },
    ]);
    assert.match(closing, /session 7 closed after 1 intervention\(s\)/);
    assert.match(closing, /Session 7 -- the plan now names H2 \(in 'publish': pom\.xml, docs\/sessions\/mechanic-log\.md\)/);
  });
});

describe("afterRunOfRecordFix", () => {
  it("runs the suite again over the verified tree once, and stops at the second no-change fix in a row", () => {
    assert.deepEqual(afterRunOfRecordFix([], "preverify", 0), { phase: "run-of-record", noChangeFixes: 1 });
    assert.deepEqual(afterRunOfRecordFix([], "preverify", 1), { phase: "stop", noChangeFixes: 2 });
  });

  it("sends a moved or unmeasured tree through verification and resets the count", () => {
    assert.deepEqual(afterRunOfRecordFix(["src/widget.py"], "preverify", 1), { phase: "preverify", noChangeFixes: 0 });
    assert.deepEqual(afterRunOfRecordFix(null, "preverify", 1), { phase: "preverify", noChangeFixes: 0 });
  });
});

describe("a red run of record and what the close demands of the suite", () => {
  const NOT_REQUIRED_YAML =
    "schema_version: 1\n\ntesting:\n  suites:\n    - name: unit\n" +
    "      command: python -m pytest\n      expensive: true\n      required_for_close: false\n" +
    "      covers:\n        - src/\n        - tests/\n" +
    "      test_roots:\n        - tests\n      test_glob: \"test_*.py\"\n" +
    "      test_name: \"test_{name}.py\"\n";

  /**
   * A sandbox at the run of record whose suite job ends red: what the call
   * printed, and the events the driver recorded. The land past it asks git
   * what this sandbox does not answer, so a call that reaches it ends there.
   */
  async function redRunOfRecord(extra: Record<string, string>): Promise<{ repo: string; stdout: string; events: string[] }> {
    const { repo, sessionsDir } = makeAnsweredSandbox(extra);
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [{ id: "one", ask: "Make it.", files: ["src/widget.py"], checks: [{ argv: ["node", "-e", "0"] }] }],
      recorded_at: "2026-11-09T10:00:00-05:00",
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "run-of-record", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-11-09T10:00:00-05:00", updated_at: "2026-11-09T10:00:00-05:00",
    });
    const restore = setJobStarter((root, session, options) => {
      const { log, status } = beginJobRecord(root, session, options.name);
      writeFileSync(log, "1 failed\n");
      writeFileSync(status, JSON.stringify({ exit: 1, ended_at: new Date().toISOString() }));
      return jobRecord(root, session, options, process.pid);
    });
    let stdout = "";
    try {
      stdout = (await capture(() => sessionNext(sessionsDir, {}))).stdout;
    } catch {
      // The land's own git, which is not what is under test.
    } finally {
      restore();
    }
    return { repo, stdout, events: readDriverEvents(repo, 1).map((event) => event.event) };
  }

  it("records a red suite the close does not demand, asks no fix, and goes on to the land", async () => {
    const { repo, stdout, events } = await redRunOfRecord({ "dabbler.yaml": NOT_REQUIRED_YAML });
    assert.ok(events.includes("run-of-record-red-not-required"), events.join(", "));
    assert.ok(!events.includes("tests-failed"), events.join(", "));
    assert.doesNotMatch(stdout, /fix-run-of-record/);
    assert.equal(readRun(repo, 1)?.pending_step ?? null, null);
    assert.equal(readRun(repo, 1)?.phase, "land");
    // No fix, so no reading of the plan's checks either.
    assert.equal(readRun(repo, 1)?.set_aside_checks ?? null, null);
    assert.ok(!events.includes("check-started"), events.join(", "));
  });

  it("still asks for a fix when the red suite is one the close demands", async () => {
    const { repo, stdout, events } = await redRunOfRecord({});
    assert.match(stdout, /"step_id": "fix-run-of-record"/);
    assert.ok(events.includes("tests-failed"), events.join(", "));
    assert.ok(!events.includes("run-of-record-red-not-required"), events.join(", "));
    assert.equal(readRun(repo, 1)?.pending_step?.id, "fix-run-of-record");
  });

  it("steps over the waived red suite, runs the other two, and reaches the land", async () => {
    const yaml =
      "schema_version: 1\n\ntesting:\n  suites:\n" +
      ["unit", "contract", "e2e"]
        .map((name) => `    - name: ${name}\n      command: run ${name}\n      expensive: true\n      covers:\n        - src/\n`)
        .join("");
    const { repo, sessionsDir } = makeAnsweredSandbox({ "dabbler.yaml": yaml });
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [{ id: "one", ask: "Make it.", files: ["src/widget.py"], checks: [{ argv: ["node", "-e", "0"] }] }],
      recorded_at: "2026-11-09T10:00:00-05:00",
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "run-of-record", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-11-09T10:00:00-05:00", updated_at: "2026-11-09T10:00:00-05:00",
    });
    // The first suite's red run of this tree made the stop a person waived.
    // The second went red earlier on the same tree: not the run waived.
    const red = (suite: string, tree: string, recordedAt: string) => JSON.stringify({
      suite, command: `run ${suite}`, outcome: "failed", surfaceDigest: "s", treeDigest: tree,
      recordedAt, stage: "final-full", sessionNumber: 1,
      policy: "", policyReason: "", selectedTests: [], detail: "", durationSeconds: 3,
    });
    const now = treeDigest(repo, { sessionsDir });
    assert.ok(now !== null);
    seed(repo, {
      ".dabbler/runs/test-runs.jsonl":
        `${red("contract", now, "2026-11-09T10:00:30-05:00")}\n${red("unit", now, "2026-11-09T10:01:00-05:00")}\n`,
    });
    appendException(repo, 1, {
      schema_version: 1, session_number: 1,
      stop: { kind: "tests", code: null, step_id: null, reason: "unit is red", at: "2026-11-09T10:02:00-05:00" },
      reason: "unit's clock test is flaky on this host", by: "the operator",
      recorded_at: "2026-11-09T10:03:00-05:00", commit: "a".repeat(40), tree: snapshotWorktreeTree(repo),
    });
    const started: string[] = [];
    const restore = setJobStarter((root, session, options) => {
      started.push(options.name);
      const { status } = beginJobRecord(root, session, options.name);
      writeFileSync(status, JSON.stringify({ exit: 0, ended_at: new Date().toISOString() }));
      return jobRecord(root, session, options, process.pid);
    });
    try {
      await capture(() => sessionNext(sessionsDir, {}));
    } catch {
      // The land's own git, which is not what is under test.
    } finally {
      restore();
    }
    const events = readDriverEvents(repo, 1);
    assert.ok(events.some((event) => event.event === "run-of-record-waived"), events.map((event) => event.event).join(", "));
    // Not run again, however many times the run of record is entered.
    assert.ok(!started.includes("run of record: unit"), started.join(", "));
    assert.ok(started.includes("run of record: contract") && started.includes("run of record: e2e"), started.join(", "));
    assert.ok(
      events.some((event) => event.event === "phase" && (event["fields"] as Record<string, unknown> | undefined)?.["phase"] === "land"),
      events.map((event) => event.event).join(", "),
    );
  });

  it("stops at a suite that wrote into the tree, naming the file, before the next suite and with no rewind", async () => {
    const yaml =
      "schema_version: 1\n\ntesting:\n  suites:\n" +
      ["unit", "e2e"]
        .map((name) => `    - name: ${name}\n      command: run ${name}\n      expensive: true\n      covers:\n        - src/\n`)
        .join("");
    const { repo, sessionsDir } = makeAnsweredSandbox({ "dabbler.yaml": yaml });
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [{ id: "one", ask: "Make it.", files: ["src/widget.py"], checks: [{ argv: ["node", "-e", "0"] }] }],
      recorded_at: "2026-11-09T10:00:00-05:00",
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "run-of-record", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-11-09T10:00:00-05:00", updated_at: "2026-11-09T10:00:00-05:00",
    });
    const started: string[] = [];
    const restore = setJobStarter((root, session, options) => {
      started.push(options.name);
      // The verb's record of a green run that left a file behind.
      const stage = options.argv[options.argv.indexOf("--stage") + 1];
      seed(root, {
        ".dabbler/runs/test-runs.jsonl": `${JSON.stringify({
          suite: "unit", command: "run unit", outcome: "passed", surfaceDigest: "s", treeDigest: "t",
          recordedAt: "2026-11-09T10:01:00-05:00", stage, sessionNumber: 1, durationSeconds: 3,
          wrote: ["src/coverage.xml"],
        })}\n`,
      });
      const { status } = beginJobRecord(root, session, options.name);
      writeFileSync(status, JSON.stringify({ exit: 0, ended_at: new Date().toISOString() }));
      return jobRecord(root, session, options, process.pid);
    });
    try {
      await capture(() => sessionNext(sessionsDir, {}));
    } finally {
      restore();
    }
    const run = readRun(repo, 1);
    assert.equal(run?.stop?.kind, "tests");
    assert.match(run?.stop?.reason ?? "", /the unit suite left files in the working tree .*src\/coverage\.xml/);
    assert.match(run?.stop?.reason ?? "", /outside the tree or at a path git ignores, or name the files as the session's work/);
    assert.deepEqual(started, ["run of record: unit"]);
    assert.equal(run?.pending_step ?? null, null);
    assert.deepEqual(run?.rewinds ?? [], []);
  });

  it("names only the suites the close demands among those still red", () => {
    const suite = (name: string, requiredForClose?: boolean): SuiteSpec => ({
      name, command: `run ${name}`, covers: [], expensive: true, runsWhole: true,
      ...(requiredForClose === undefined ? {} : { requiredForClose }),
    });
    const record = (name: string, outcome: string): TestRunRecord => ({
      suite: name, command: `run ${name}`, outcome, surfaceDigest: "s", recordedAt: "2026-11-09T10:00:00-05:00",
      stage: "final-full", treeDigest: "t", policy: "", policyReason: "", selectedTests: [],
      sessionNumber: 1, detail: "", durationSeconds: null,
    });
    const suites = [suite("unit"), suite("e2e", false), suite("contract")];
    const records = [record("unit", "failed"), record("e2e", "failed"), record("contract", "passed")];
    assert.deepEqual(redSuitesOwingAFix(suites, records).map((owed) => owed.name), ["unit"]);
  });
});

describe("failingTestsIn", () => {
  it("names each test the run's log says failed, once", () => {
    const log = [
      "dabbler [13:00:01] project-running project=Widgets.Tests",
      "dabbler [13:00:09] test-failed test=Widgets.Tests.Spins message=expected 1",
      "dabbler [13:00:09] test-failed test=Widgets.Tests.Stops",
      "dabbler [13:00:09] test-failed test=Widgets.Tests.Spins",
    ].join("\n");
    assert.deepEqual(failingTestsIn(log), ["Widgets.Tests.Spins", "Widgets.Tests.Stops"]);
    assert.deepEqual(failingTestsIn("npm ERR! Test failed."), []);
  });
});

describe("what belongs to a step and what does not", () => {
  it("leaves the ledger's own bookkeeping out of a step's change set", () => {
    // Written by the lifecycle on the way past: counting it would make every
    // step's report omit a file it never touched.
    const diff = [
      "src/widget.py",
      "docs/sessions/sessions.json",
      "docs/sessions/activity-log.json",
      "docs/sessions/session-plan.md",
    ];
    assert.deepEqual(stepChangedPaths(diff, "docs/sessions"), [
      "src/widget.py",
      "docs/sessions/session-plan.md",
    ]);
  });

  it("never counts the lifecycle lock as a path that moved", () => {
    assert.deepEqual(stepChangedPaths(["docs/sessions/.lifecycle.lock"], "docs/sessions"), []);
  });

  it("keeps a bookkeeping basename that lives somewhere else", () => {
    // The rule is a path under the sessions directory, not a file name: a
    // repository with its own `sessions.json` elsewhere still owns it.
    assert.deepEqual(stepChangedPaths(["src/sessions.json"], "docs/sessions"), [
      "src/sessions.json",
    ]);
  });

  it("passes over a step file the tree left byte-identical", () => {
    // The work can be done and the diff empty -- session 62's managed body,
    // where bootstrap rewrote two files with content identical to what
    // stood. Refusing made the step unanswerable.
    assert.deepEqual(
      unchangedStepFiles(SPEC, report({ files_changed: [] }), []),
      ["src/widget.py"],
    );
    // Named or moved, it is not one of these.
    assert.deepEqual(unchangedStepFiles(SPEC, report(), []), []);
    assert.deepEqual(
      unchangedStepFiles(SPEC, report({ files_changed: [] }), ["src/widget.py"]),
      [],
    );
  });

  it("counts a timestamped migration as its declared file", () => {
    // EF Core writes Migrations/<timestamp>_0002_X.cs for a declared Migrations/0002_X.cs.
    const spec = { ...SPEC, files: ["Data/Migrations/0002_AddRows.cs"] };
    const empty = report({ files_changed: [] });
    assert.deepEqual(unchangedStepFiles(spec, empty, ["Data/Migrations/20261027120000_0002_AddRows.cs"]), []);
    assert.deepEqual(unchangedStepFiles(spec, empty, ["Data/Migrations/2026_0002_AddRows.cs"]), spec.files);
  });
});

describe("what a running job of another name means", () => {
  it("reads a running job as this site being behind the walk", () => {
    assert.equal(
      staleJobDisposition("run of record: extension", "run of record: typescript", "running"),
      "behind",
    );
    // The job this phase asked for, whatever it is doing, is this phase's
    // own work to wait on rather than anything to clear.
    for (const status of ["running", "exited", "vanished"]) {
      assert.equal(staleJobDisposition("verification", "verification", status), "behind");
    }
  });

  it("reads an exited job of another name as stale, never as proof of completion", () => {
    // Sessions 78 and 81 both slid through the run of record and the close:
    // an uncollected verification job after an adjudication answered for
    // every later phase. Exited-and-mismatched must always read as stale.
    for (const status of ["exited", "vanished"]) {
      assert.equal(staleJobDisposition("verification", "close", status), "stale");
    }
  });
});

describe("the tests a step's change runs", () => {
  it("names the selecting suite's command for the tests named after the changed source, and nothing for a suite with no select or a change no test is named after", () => {
    const repo = tempDir();
    seed(repo, { "src/widget.py": "x\n", "tests/test_widget.py": "x\n", "tests/check_widget.py": "x\n" });
    const config = {
      testing: {
        suites: [
          { name: "unit", command: "node tests/run.mjs", covers: ["src/"], expensive: true, test_roots: ["tests"], test_glob: "test_*.py", test_name: "test_{name}.py", select: "node tests/run.mjs {paths}" },
          { name: "integration", command: "node tests/all.mjs", covers: ["src/"], expensive: true, test_roots: ["tests"], test_glob: "check_*.py", test_name: "check_{name}.py" },
        ],
      },
    };
    assert.deepEqual(namedTestCommands(repo, config, ["src/widget.py"]), [
      { suite: "unit", command: "node tests/run.mjs tests/test_widget.py" },
    ]);
    assert.deepEqual(namedTestCommands(repo, config, ["docs/notes.md"]), []);
  });
});

describe("how many times one step may be refused", () => {
  it("stops the session at three", () => {
    // A loop that refuses forever spends an engine's budget on the same
    // misunderstanding.
    assert.equal(MAX_REJECTIONS, 3);
  });
});

describe("what a registration call is, from the facts it can read", () => {
  const facts = (over: Partial<RegistrationFacts> = {}): RegistrationFacts => ({
    engineNamed: false,
    inFlight: false,
    closing: false,
    pull: true,
    ...over,
  });

  it("refuses to start when an identity is named and nothing is in flight", () => {
    // The defect this session exists for. The extension hands the engine one
    // command line carrying --engine; an engine that re-runs it once after
    // `done` used to register and start the NEXT session unasked.
    assert.equal(
      judgeRegistration(facts({ engineNamed: true })),
      REGISTER_REFUSE_START,
    );
  });

  it("starts under a push, where registering is the launcher's job", () => {
    // `session drive` is how a person BEGINS work; the same facts under a
    // pull are an engine's leftover launch flags, not a request for a new
    // session. The mode is the whole difference between the two.
    assert.equal(
      judgeRegistration(facts({ engineNamed: true, pull: false })),
      REGISTER_START,
    );
  });

  it("continues the session in flight when an identity is named", () => {
    // Re-registering the session in flight under the same identity is silent
    // and idempotent, and is how a pull legitimately continues.
    assert.equal(
      judgeRegistration(facts({ engineNamed: true, inFlight: true })),
      REGISTER_CONTINUE,
    );
  });

  it("continues the session in flight when no identity is named", () => {
    assert.equal(judgeRegistration(facts({ inFlight: true })), REGISTER_CONTINUE);
  });

  it("is idle when nothing is named and nothing is in flight", () => {
    assert.equal(judgeRegistration(facts()), REGISTER_IDLE);
  });

  it("collects a standing close before anything else", () => {
    // Precedence, and it matters: registering underneath an uncollected close
    // would start the next session while this one's close is in flight.
    for (const over of [{}, { engineNamed: true }, { inFlight: true }]) {
      assert.equal(
        judgeRegistration(facts({ ...over, closing: true })),
        REGISTER_COLLECT,
      );
    }
  });

  it("names the door in when it refuses", () => {
    // The refusal has to say what to do instead, or it strands the loop it
    // just stopped.
    assert.match(REFUSE_START_REASON, /session start/);
  });
});

describe("what `next` answers when nothing is in flight", () => {
  it("is a done, so a loop told to run until done can end", () => {
    // The other half of the same defect: an engine that correctly dropped its
    // launch flags used to get a usage refusal, so both ways out of the
    // documented loop were wrong.
    const instruction = idleInstruction("2026-09-05T03:00:00-04:00");
    assert.equal(instruction.kind, "done");
    assert.equal(instruction.schema_version, 1);
  });

  it("names no session, because there is none", () => {
    // Every other kind carries a real session number; this is the only
    // instruction that can honestly name none.
    assert.equal(idleInstruction("2026-09-05T03:00:00-04:00").session_number, 0);
    assert.equal(idleInstruction("2026-09-05T03:00:00-04:00").seq, 0);
  });

  it("says how to begin the next one", () => {
    assert.match(String(idleInstruction("2026-09-05T03:00:00-04:00").ask), /session start/);
  });
});

describe("waiterEnd", () => {
  const now = "2026-09-17T12:00:00-04:00";

  it("ends a waiter whose session closed under it with that session's own done", () => {
    // The chaining defect, in one call: the close set `currentSession` to
    // null, and a waiter that answered "nothing in flight" printed the idle
    // instruction -- whose ask is `session start`. The session it was
    // watching wrote a `done` of its own, and that is the honest end.
    const root = tempDir("waiter-end-");
    const done = {
      schema_version: 1,
      seq: 9,
      session_number: 1,
      issued_at: "2026-09-17T11:59:00-04:00",
      kind: "done",
      ask: closedAsk(1),
    } as unknown as DriverInstruction;
    mkdirSync(dirname(instructionPath(root, 1)), { recursive: true });
    writeFileSync(instructionPath(root, 1), JSON.stringify(done));
    assert.equal(waiterEnd(root, 1, now).seq, 9);
    assert.equal(waiterEnd(root, 1, now).ask, closedAsk(1));
  });

  it("names no command on a repository this waiter never saw a session on", () => {
    // A waiter is a loop, and a loop handed `session start` starts one.
    const idle = waiterEnd(tempDir("waiter-idle-"), null, now);
    assert.equal(idle.kind, "done");
    assert.equal(idle.session_number, 0);
    assert.doesNotMatch(String(idle.ask), /session start/);
  });
});

describe("`session next` under a live loop", () => {
  it("refuses, names the waiter, and leaves the loop's lease where it was", async () => {
    // Registering takes the lease. Under a mailbox loop that ends the loop:
    // its next save is refused, the save in its own stop handler is refused
    // too, and it dies with no stop recorded and the accepted answer lost.
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    const held = writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "steps", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: [], baseline_tree: null, stop: null,
      lease_epoch: 3, started_at: "2026-09-20T10:00:00-04:00", updated_at: "2026-09-20T10:00:00-04:00",
    });
    writeFileSync(loopPath(repo, 1), JSON.stringify({ pid: 1, at: new Date().toISOString() }));

    const asked = await capture(() => sessionNext(sessionsDir, {}));
    assert.equal(asked.value, 3);
    assert.match(asked.stderr, /a loop is driving session 001/);
    assert.match(asked.stderr, /Run `dabbler session wait` again/);
    assert.equal(asked.stdout, "");
    assert.deepEqual(readRun(repo, 1), held);
  });
});

describe("judgeSessionEnded", () => {
  it("reads a cancelled session as over in every phase, a forced close as over outside the loop's own, a row back at not-started as rolled back, and a session in flight as the loop's", () => {
    // The loop never re-read the ledger: cancelled underneath it, it waited
    // on a session that did not exist, or went on to commit its work. A
    // rollback returns the row to not-started after its cancel, and a loop
    // that reads that has no run left to drive.
    assert.deepEqual(judgeSessionEnded("cancelled", " wrong repository ", "work"), { status: "cancelled", why: "wrong repository" });
    assert.deepEqual(judgeSessionEnded("cancelled", undefined, "close"), { status: "cancelled", why: null });
    assert.deepEqual(judgeSessionEnded("complete", null, "verify"), { status: "closed", why: null });
    assert.deepEqual(judgeSessionEnded("not-started", undefined, "work"), { status: "rolled-back", why: null });
    // The loop's own close flips the status while the loop is closing, and
    // is collected where it always was -- and the Log phase after it is the
    // same loop recording that close, not a close made underneath it.
    assert.equal(judgeSessionEnded("complete", null, "close"), null);
    assert.equal(judgeSessionEnded("complete", null, "log"), null);
    assert.equal(judgeSessionEnded("complete", null, "complete"), null);
    assert.equal(judgeSessionEnded("in-progress", null, "land"), null);
  });
});

describe("endedAsk", () => {
  it("says who ended it and why, that nothing landed, and hands back no command and no waiter", () => {
    const ask = endedAsk(7, "cancelled", "wrong repository");
    assert.match(ask, /007 was cancelled by a person, who said: wrong repository/);
    assert.match(ask, /start no waiter/);
    assert.match(ask, /tell the operator/);
    assert.doesNotMatch(ask, /landed, verified/);
    assert.doesNotMatch(ask, /dabbler session/);
    assert.match(endedAsk(7, "closed", null), /007 was closed by a person\./);
  });
});

describe("closedAsk", () => {
  it("says the session is closed, that the loop ends, and names no command to run", () => {
    // What the close's `done` used to carry was four fields and no `ask` at
    // all. An AI taught all session to read `ask`, do it, answer and wait
    // again re-armed its waiter to find out what that meant -- and the
    // waiter, with the session now closed, printed the idle instruction,
    // whose ask is `dabbler session start`. So the sentence has to state its
    // own meaning, and it has to hand back no command: a session that has
    // closed is owed no answer, and the next start is the operator's to type.
    const ask = closedAsk(7);
    assert.match(ask, /007 is closed/);
    assert.match(ask, /Stop/);
    assert.doesNotMatch(ask, /dabbler/);
  });
});

describe("a drive binds the session it registered, and only that one", () => {
  it("registers once under a push, and continues rather than starting again", () => {
    // `withDriver` registers a driver once and that driver drives one
    // session, so the binding is structural. What this pins is the decision
    // underneath it: a second push call against a session already in flight
    // continues it -- it does not start session N+1.
    assert.equal(
      judgeRegistration({
        engineNamed: true,
        inFlight: true,
        closing: false,
        pull: false,
      }),
      REGISTER_CONTINUE,
    );
  });

  it("never starts a second session while a close is being collected", () => {
    // Sessions 78 and 81 both slid through the run of record because an
    // uncollected job answered for a later phase; registering underneath a
    // standing close is the same shape of mistake.
    assert.equal(
      judgeRegistration({
        engineNamed: true,
        inFlight: false,
        closing: true,
        pull: false,
      }),
      REGISTER_COLLECT,
    );
  });
});

describe("what the local gate receipt names", () => {
  it("names the branch HEAD is on, and refuses a detached HEAD rather than guessing", () => {
    // Three receipts in a repository whose trunk is `main` once named a
    // `master` that did not exist: the branch was a literal.
    const onMain = gitAnswers([
      [["rev-parse", "--abbrev-ref", "HEAD"], { stdout: "main" }],
      [["rev-parse", "HEAD"], { stdout: "0123456789abcdef0123456789abcdef01234567" }],
    ]);
    try {
      const local = localGateReceipt("/repo");
      assert.equal(local.refusal, null);
      assert.equal(local.receipt?.["branch"], "main");
      assert.equal(local.receipt?.["mode"], "local");
      assert.equal(local.receipt?.["tested_sha"], "0123456789abcdef0123456789abcdef01234567");
      assert.equal(local.receipt?.["base_sha"], local.receipt?.["tested_sha"]);
    } finally {
      onMain();
    }
    const detached = gitAnswers([[["rev-parse", "--abbrev-ref", "HEAD"], { stdout: "HEAD" }]]);
    try {
      const local = localGateReceipt("/repo");
      assert.equal(local.receipt, null);
      assert.match(String(local.refusal), /detached/);
    } finally {
      detached();
    }
  });

  it("names a run-of-record wait from the suite's last recorded duration, within a floor and the old ceiling", () => {
    // csv-model's four-second suite was told to wait sixty, every time.
    const row = (suite: string, durationSeconds: number | null) => ({ suite, durationSeconds });
    assert.equal(suiteRetrySeconds([row("dotnet", 4)], "dotnet"), 10);
    assert.equal(suiteRetrySeconds([row("dotnet", 17)], "dotnet"), 22);
    assert.equal(suiteRetrySeconds([row("dotnet", 600)], "dotnet"), 60);
    assert.equal(suiteRetrySeconds([], "dotnet"), 60);
    // The newest row for the suite counts; another suite's and an undated one do not.
    assert.equal(
      suiteRetrySeconds([row("dotnet", 40), row("node", 4), row("dotnet", 16), row("dotnet", null)], "dotnet"),
      20,
    );
  });

  // `candidateTrunk` was asserted here against a scripted git, on the
  // reading it no longer makes: HEAD alone. It reads `resolveTrunk` now --
  // HEAD *when origin has it* -- and the ref it hands the poll has to be one
  // that can actually move, which is a fact about a real remote and not
  // about a script. The assertion lives in walk-git-states.test.ts, over a
  // real origin, beside the receipt's deliberate exception.
});

describe("the landed row", () => {
  it("carries the whole hash, which the transcript links the commit from", () => {
    const full = "0123456789abcdef0123456789abcdef01234567";
    const restore = gitAnswers([[["rev-parse", "HEAD"], { stdout: full }]]);
    try {
      assert.deepEqual(landedFields("/repo"), { commit: full });
    } finally {
      restore();
    }
  });
});

describe("the land's push on a branch with no upstream", () => {
  it("sets the upstream to the one remote, and stops naming the command when there are two", () => {
    // A new GitHub repository's first session stopped at the push, on the
    // one line git prints to cure it.
    const pushes: string[][] = [];
    const scripted = (remotes: string) =>
      gitAnswers([
        [["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"], { code: 128, stderr: "fatal: no upstream configured for branch 'master'" }],
        [["rev-parse", "--abbrev-ref", "HEAD"], { stdout: "master" }],
        [["remote"], { stdout: remotes }],
        [
          ["push"],
          (args) => {
            pushes.push([...args]);
            return {};
          },
        ],
      ]);
    const one = scripted("csv-parser\n");
    try {
      pushLanded("/repo");
    } finally {
      one();
    }
    assert.deepEqual(pushes, [["push", "--set-upstream", "csv-parser", "master"]]);

    const two = scripted("origin\nmirror\n");
    try {
      assert.throws(
        () => pushLanded("/repo"),
        (error: Error & { kind?: string }) =>
          error.kind === "land" && error.message.includes("git push --set-upstream <remote> master"),
      );
    } finally {
      two();
    }
    assert.equal(pushes.length, 1);
  });
});

describe("going on past a waived stop", () => {
  const AT = "2026-11-11T10:00:00-05:00";
  const waiverOf = (kind: string) => ({ stop: { kind, code: null, step_id: null, reason: "unmet", at: AT }, reason: "go on", by: "the operator" });

  it("goes on from a waived tests stop to the run of record, the failed run still failed", () => {
    assert.equal(phasePastWaiver({ kind: "tests", at: AT }, waiverOf("tests"), "run-of-record"), "run-of-record");
    const red: LandSuiteFact = {
      name: "unit",
      latest: { outcome: "failed", treeDigest: "tree-a", surfaceDigest: "surface-a", recordedAt: AT },
      surfaceNow: "surface-a",
    };
    const facts = { treeNow: "tree-a", suites: [red], moved: [] as string[] };
    assert.match(judgeLandReadiness(facts)?.reason ?? "", /unit's run of record is failed, not green/);
    assert.equal(judgeLandReadiness({ ...facts, suites: suitesTheLandHolds(facts.suites, [{ suite: "unit", recordedAt: AT }]) }), null);
    assert.equal(red.latest?.outcome, "failed");
    assert.deepEqual(suitesTheLandHolds(facts.suites, []), [red]);
    // Another run of the suite than the one waived is held to green.
    assert.deepEqual(suitesTheLandHolds(facts.suites, [{ suite: "unit", recordedAt: "2026-11-11T09:00:00-05:00" }]), [red]);
  });

  it("waives only the red run the stop was made by: the last before it, of this tree", () => {
    const run = (suite: string, outcome: string, recordedAt: string, tree = "tree-a"): TestRunRecord => ({
      suite, command: `run ${suite}`, outcome, surfaceDigest: "s", recordedAt, stage: "final-full",
      treeDigest: tree, policy: "", policyReason: "", selectedTests: [], sessionNumber: 1, detail: "", durationSeconds: 3,
    });
    const stopAt = "2026-11-11T10:00:00-05:00";
    // B went red earlier on this same tree; A's red run made the stop.
    const records = [run("b", "failed", "2026-11-11T09:00:00-05:00"), run("a", "failed", "2026-11-11T09:30:00-05:00")];
    assert.deepEqual(waivedRedRuns(records, [stopAt], "tree-a"), [{ suite: "a", recordedAt: "2026-11-11T09:30:00-05:00" }]);
    // A red run recorded after the stop -- B run and failing again -- is not waived.
    const later = [...records, run("b", "failed", "2026-11-11T10:30:00-05:00")];
    assert.deepEqual(waivedRedRuns(later, [stopAt], "tree-a").map((waived) => waived.suite), ["a"]);
    assert.equal(isWaivedRun("b", later.at(-1), waivedRedRuns(later, [stopAt], "tree-a")), false);
    // A tree that moved since, or a green last run, waives nothing.
    assert.deepEqual(waivedRedRuns(records, [stopAt], "tree-b"), []);
    assert.deepEqual(waivedRedRuns([run("a", "passed", "2026-11-11T09:30:00-05:00")], [stopAt], "tree-a"), []);
  });

  it("goes on from a waived verification stop to the run of record, a close's and a step's where they stand", () => {
    assert.equal(phasePastWaiver({ kind: "verification", at: AT }, waiverOf("verification"), "verify"), "run-of-record");
    assert.equal(phasePastWaiver({ kind: "close", at: AT }, waiverOf("close"), "close"), "close");
    assert.equal(phasePastWaiver({ kind: "rejected-thrice", at: AT }, waiverOf("rejected-thrice"), "work"), "work");
  });

  it("stops a release the Marketplace does not serve, naming each identity, and goes on from its waiver to the close", () => {
    const reason = unservedStopReason({
      outcome: "refused",
      refusal: "vsix-v3.1.4 is on origin, and the Marketplace does not serve 3.1.4.",
      unserved: [{ identity: "pub.studio", workflow: ".github/workflows/publish-studio.yml" }],
    });
    assert.ok((reason ?? "").includes("pub.studio, published by .github/workflows/publish-studio.yml"), reason ?? "");
    assert.match(reason ?? "", /dabbler session waive/);
    // A refusal of any other kind is the publish stop it always was.
    assert.equal(unservedStopReason({ outcome: "refused", refusal: "401" }), null);
    assert.equal(phasePastWaiver({ kind: "unserved", at: AT }, waiverOf("unserved"), "publish"), "close");
  });

  it("does not carry a waiver to the next stop", () => {
    assert.equal(phasePastWaiver({ kind: "tests", at: "2026-11-11T11:00:00-05:00" }, waiverOf("tests"), "run-of-record"), null);
    assert.equal(phasePastWaiver({ kind: "verification", at: AT }, waiverOf("tests"), "verify"), null);
    assert.equal(phasePastWaiver({ kind: "tests", at: AT }, null, "run-of-record"), null);
  });
});

describe("a close refused on an earlier phase's evidence", () => {
  it("goes back to the phase that makes it, and stops when no phase can", () => {
    const staleEvidence = [
      {
        gates: [
          { name: "verification_clean", passed: false },
          { name: "working_tree_clean", passed: false },
          { name: "pushed_to_remote", passed: true },
          { name: "test_run_fresh", passed: false },
          { name: "owed_decisions", passed: true },
          { name: "verdict_vocabulary", passed: true },
        ],
      },
    ];
    // The EARLIEST of the three, not the last one read: a tree that moved
    // after verification invalidates the suite and the push as well, and
    // rewinding only to the land would carry the stale round into the close.
    assert.equal(rewindPhaseFor(staleEvidence[0]?.gates ?? []), "verify");

    // Every gate green: no phase remakes whatever refused, so the run stops.
    assert.equal(
      rewindPhaseFor([
        { name: "verification_clean", passed: true },
        { name: "working_tree_clean", passed: true },
        { name: "pushed_to_remote", passed: true },
        { name: "test_run_fresh", passed: true },
      ]),
      null,
    );

    // Nor do the gates no phase owns: an owed decision is a person's to
    // answer and a verdict's vocabulary is the verifier's, so a close
    // refused on either stops rather than looping through a phase that
    // cannot change them.
    assert.equal(rewindPhaseFor([{ name: "owed_decisions", passed: false }]), null);

    assert.equal(rewindPhaseFor([]), null);

    // The suite alone sends it to the run of record, and the tree or the
    // push alone to the land.
    assert.equal(rewindPhaseFor([{ name: "test_run_fresh", passed: false }]), "run-of-record");
    assert.equal(rewindPhaseFor([{ name: "pushed_to_remote", passed: false }]), "land");
    assert.equal(rewindPhaseFor([{ name: "working_tree_clean", passed: false }]), "land");
    // And a gate that passed is not a reason to go anywhere.
    assert.equal(rewindPhaseFor([{ name: "verification_clean", passed: true }]), null);
  });

  it("goes back once per refusal, and stops rather than remaking the same evidence forever", () => {
    // A rewind throws no Stop, so `stop_history` gains no row: nothing else
    // notices a rewind that fixes nothing. Without this bound the loop
    // would return to the publish phase unchanged and go round for as long
    // as anyone kept calling `next`, paying for a verification round or a
    // whole suite each time.
    const stale =
      "the packaging run did not publish: step (f) runs after (e), and the evidence " +
      "for the earlier steps is not there: verification_clean: the working tree changed";
    const tag =
      "the packaging run did not publish: vsix-v2.0.15 is on origin but names an " +
      "earlier commit";

    // Nothing gone back for yet.
    assert.equal(alreadyRewoundFor([], stale), false);
    assert.equal(alreadyRewoundFor(null, stale), false);
    assert.equal(alreadyRewoundFor(undefined, stale), false);

    // Once the run has been sent back for it, going back again would not
    // fix what going back did not fix.
    const rewinds = [{ to: "verify", reason: stale, at: "2026-09-09T11:00:00-04:00" }];
    assert.equal(alreadyRewoundFor(rewinds, stale), true);
    // A different refusal is a different problem, and going back for it is
    // progress by the same definition the classifier reads.
    assert.equal(alreadyRewoundFor(rewinds, tag), false);
    assert.equal(
      alreadyRewoundFor([...rewinds, { to: "land", reason: tag, at: "later" }], tag),
      true,
    );
  });
});

describe("the question a standing dispute puts to the operator", () => {
  const ROUND = {
    round: 2,
    findings: [
      { severity: "major", blocking: true, description: "the widget is unreachable", evidencePaths: ["src/widget.ts"] },
      { severity: "minor", blocking: false, description: "a stale comment" },
    ],
  };
  const DISPUTES = [
    {
      round: 2,
      finding_index: 0,
      grounds: "the call site is the extension's, and the test covers it",
      evidence_paths: ["packages/router/test/widget.test.ts:12-40"],
    },
  ];

  it("carries the finding, the grounds and what the argument cites, and judges none of it", () => {
    // The operator is the tie-break between a verifier and an engine, and
    // until now they were told to "put it right" over a stop whose reason
    // named neither the finding nor the argument against it.
    const brief = disputedFindingsBrief(ROUND, DISPUTES);
    assert.match(brief, /1 dispute\(s\) standing over round 2/);
    assert.match(brief, /\[0\] major, blocking: the widget is unreachable/);
    assert.match(brief, /Disputed on: the call site is the extension's/);
    assert.match(brief, /Citing: packages\/router\/test\/widget\.test\.ts:12-40/);
    // The finding nobody disputed is not the question, and no word here
    // says which way the tie-break should go.
    assert.doesNotMatch(brief, /stale comment/);
    assert.doesNotMatch(brief, /UPHOLD|OVERRULE|should be|recommend/);
  });

  it("says nothing where nothing is disputed, or where the disputes belong to another round", () => {
    assert.equal(disputedFindingsBrief(ROUND, []), "");
    assert.equal(disputedFindingsBrief(ROUND, [{ ...DISPUTES[0]!, round: 1 }]), "");
  });

  it("is put in the words `verify` itself refuses in, from one sentence rather than two", () => {
    // The driver reads this state off the record before it spawns anything,
    // and `verify` run by hand reads it too. Two spellings of one refusal
    // is how a session ends up between two verbs that each name the other.
    const refusal = capDisputedRefusal("docs/sessions", 3, 2);
    assert.match(refusal, /the cap \(3\) is reached and round 2 carries disputed blocking finding\(s\)/);
    assert.match(refusal, /judged rather than terminated/);
    assert.match(refusal, /dabbler verify adjudicate --sessions-dir docs\/sessions/);
  });
});

describe("a disposition set judged before its disputes are written", () => {
  it("refuses a bare cite over the inline cap naming the range form, and accepts the same cite as a range", () => {
    // Session 198's dispute cited the session plan whole: the phase accepted
    // it, the write refused it, and the refusal was a stop the loop reused
    // on resume. New answer or stored one, the phase asks this first.
    const repo = tempDir();
    seed(repo, { "docs/plan.md": "x".repeat(16 * 1024 + 1) });
    const set = (evidence: string) => ({
      schema_version: 1 as const,
      session_number: 1,
      seq: 3,
      round: 1,
      dispositions: [
        { finding_index: 0, action: "fix" as const },
        { finding_index: 1, action: "reject" as const, reason: "not a defect", evidence_paths: [evidence] },
      ],
      recorded_at: "2026-09-17T09:00:00-04:00",
    });
    const blocking = [{ blocking: true }, { blocking: true }];
    const refusals = dispositionRefusals(repo, set("docs/plan.md"), blocking);
    assert.equal(refusals.length, 1);
    assert.match(refusals[0]!, /^finding 1: .*cite the relevant passage as docs\/plan\.md:START-END/);
    assert.deepEqual(dispositionRefusals(repo, set("docs/plan.md:1-1"), blocking), []);
  });

  it("refuses a request for judgment on a minor finding and takes one on a blocking finding", () => {
    // A minor finding never holds a session back, so a judge has nothing to release.
    const repo = tempDir();
    seed(repo, { "docs/plan.md": "the plan" });
    const set = {
      schema_version: 1 as const,
      session_number: 1,
      seq: 3,
      round: 1,
      dispositions: [
        { finding_index: 0, action: "reject" as const, reason: "wrong", evidence_paths: ["docs/plan.md"], judge: true },
        { finding_index: 1, action: "reject" as const, reason: "wrong", evidence_paths: ["docs/plan.md"], judge: true },
      ],
      recorded_at: "2026-11-29T09:00:00-05:00",
    };
    const refusals = dispositionRefusals(repo, set, [{ blocking: true }, { blocking: false }]);
    assert.equal(refusals.length, 1);
    assert.match(refusals[0]!, /^finding 1: refused -- a judgment is asked only of a blocking finding/);
  });

  it("refuses to dispute again a finding the reviewer re-raised as upheld", () => {
    const repo = tempDir();
    seed(repo, { "docs/plan.md": "the plan" });
    const set = {
      schema_version: 1 as const,
      session_number: 1,
      seq: 5,
      round: 2,
      dispositions: [{ finding_index: 0, action: "reject" as const, reason: "still wrong", evidence_paths: ["docs/plan.md"] }],
      recorded_at: "2026-11-29T09:00:00-05:00",
    };
    const reraised = [{ blocking: true, description: "**[UPHELD round 1, finding 0] the widget still returns 1" }];
    const upheld = [{ round: 1, finding_index: 0, outcome: "UPHELD", reasons: "it is wrong", judged_by: "person", by: "Pat" }];
    const refusals = dispositionRefusals(repo, set, reraised, [], upheld);
    assert.equal(refusals.length, 1);
    assert.match(refusals[0]!, /^finding 0: refused -- the reviewer re-raised it as \[UPHELD\].*Answer it "fix"/);
    assert.deepEqual(dispositionRefusals(repo, set, [{ blocking: true, description: "the widget returns 1" }], [], upheld), []);
    // An adjudication row, recorded as the round after the one it judged, backs the mark the same way.
    const adjudication = { round: 2, type: "adjudication", findings: [], outcomes: [{ finding_index: 0, outcome: "UPHELD", reasons: "it is wrong" }] };
    assert.equal(dispositionRefusals(repo, { ...set, round: 3 }, reraised, [adjudication], []).length, 1);
  });

  it("takes a dispute of a mark no upholding judgment of that finding backs", () => {
    const repo = tempDir();
    seed(repo, { "docs/plan.md": "the plan" });
    const set = {
      schema_version: 1 as const,
      session_number: 1,
      seq: 5,
      round: 3,
      dispositions: [{ finding_index: 0, action: "reject" as const, reason: "still wrong", evidence_paths: ["docs/plan.md"] }],
      recorded_at: "2026-11-29T09:00:00-05:00",
    };
    // Another finding was upheld; this one's mark names it wrongly, or names nothing.
    const unrelated = [{ round: 1, finding_index: 1, outcome: "UPHELD", reasons: "it is wrong", judged_by: "person", by: "Pat" }];
    assert.deepEqual(dispositionRefusals(repo, set, [{ blocking: true, description: "[UPHELD round 1, finding 0] x" }], [], unrelated), []);
    assert.deepEqual(dispositionRefusals(repo, set, [{ blocking: true, description: "[UPHELD] x" }], [], unrelated), []);
    // Only overruling judgments: nothing was upheld, so no mark is backed.
    const overruled = [{ round: 1, finding_index: 0, outcome: "OVERRULED", reasons: "out of scope", judged_by: "person", by: "Pat" }];
    assert.deepEqual(dispositionRefusals(repo, set, [{ blocking: true, description: "[UPHELD round 1, finding 0] x" }], [], overruled), []);
  });

});

describe("the landed commit's message", () => {
  it("puts the session's title in a subject under the width and the whole task in the body", () => {
    // The sample's first land had a 770-character subject: the task
    // paragraph on one line, which `git log --oneline` wrapped and every
    // hosting UI truncated.
    const task =
      "Session 1 authors the solution plan from the brief, declares the four modules " +
      "the console app is built from, and leaves the placeholder entry removed by hand.";
    const message = landCommitMessage(1, "Author or import the solution plan", task);
    assert.equal(message.subject, "Session 1: Author or import the solution plan");
    assert.ok(message.subject.length < COMMIT_SUBJECT_WIDTH);
    assert.equal(message.body, task);
    // No title on the row: the task's first line stands in, and is still cut
    // at the width, because the body carries the paragraph anyway.
    const untitled = landCommitMessage(12, null, task);
    assert.ok(untitled.subject.startsWith("Session 12: Session 1 authors"));
    assert.ok(untitled.subject.length <= COMMIT_SUBJECT_WIDTH);
    assert.equal(untitled.body, task);
    // A section's `Refs:` text is the body's own last paragraph.
    const referred = landCommitMessage(12, null, task, "REQ-12, #340");
    assert.equal(referred.body, `${task}\n\nRefs: REQ-12, #340`);
    assert.equal(referred.subject, untitled.subject);
  });
});

describe("the framework's own lines, printed and written down", () => {
  it("records every line it prints, in order, with the phase it stood in", async () => {
    // One call, two destinations, deliberately: a line printed and not
    // recorded -- or recorded and not printed -- is a divergence nobody
    // would notice until they went looking for a line that is in neither
    // place. The terminal's scrollback is capped and dies with the window;
    // this file is what a transcript quotes.
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });

    const asked = await capture(() => sessionNext(sessionsDir, {}));

    const printed = [...asked.stderr.matchAll(/^dabbler \[\d\d:\d\d:\d\d\] (\S+)/gm)].map(
      (match) => match[1],
    );
    const recorded = readDriverEvents(repo, 1);
    assert.ok(printed.length > 0, "the call said nothing to record");
    assert.deepEqual(recorded.map((event) => event.event), printed);
    assert.deepEqual(recorded.map((event) => event.sequence), printed.map((_, index) => index + 1));
    assert.deepEqual([...new Set(recorded.map((event) => event.phase))], ["plan"]);
    // The fields are the pairs the caller passed, so the printed form can
    // be made from the row and the row never has to be parsed back out.
    assert.equal(recorded[0].fields["mode"], "pull");
  });
});

describe("the plan ask's answer file", () => {
  it("names a file of this session's own and asks the plan to carry the session's number", async () => {
    const { sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });

    const asked = await capture(() => sessionNext(sessionsDir, {}));

    const ask = String(JSON.parse(asked.stdout).ask);
    assert.match(ask, /\.dabbler\/scratch\/plan-s1\.json/);
    assert.match(ask, /session_number {2}1 /);
    assert.doesNotMatch(ask, /Do not include[^\n]*session_number/);
  });

  it("says a check changes nothing, so a generator runs as the step's work", async () => {
    // A staff session was refused twice for a check that regenerated a tracked file.
    const { sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });

    const asked = await capture(() => sessionNext(sessionsDir, {}));

    const ask = String(JSON.parse(asked.stdout).ask);
    assert.match(ask, /one that writes a tracked file is refused, so a generator is run as the step's work and the check proves its output is current/);
  });

  it("says a document is written directly, its check proves it opens, and its finish was asked for", async () => {
    // A staff member's Word documents were a generator script's first draft.
    const { sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });

    const asked = await capture(() => sessionNext(sessionsDir, {}));

    const ask = String(JSON.parse(asked.stdout).ask);
    assert.match(ask, /the author writes the document directly/);
    assert.match(ask, /opens as the archive it is, not that a script reproduces it/);
    assert.match(ask, /Over-engineering is strictly forbidden\. The value AI brings/);
    assert.match(ask, /the finish of a user interface or a document [^]*is part of what was asked for/);
  });
});

describe("the Log phase, which records the session it cannot stop", () => {
  /** A sandbox whose run stands at the Log phase, with the close already done. */
  function atTheLogPhase(): { repo: string; sessionsDir: string } {
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "log", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-10-16T10:00:00-04:00", updated_at: "2026-10-16T10:00:00-04:00",
    });
    return { repo, sessionsDir };
  }

  it("renders the session's page, commits it on its own, and completes", async () => {
    const { repo, sessionsDir } = atTheLogPhase();
    const asked = await capture(() => sessionNext(sessionsDir, {}));

    const page = join(repo, "docs", "transcripts", "session-001.html");
    assert.ok(existsSync(page), "the Log phase wrote no page");
    assert.match(readFileSync(page, "utf8"), /^<!doctype html>/);
    assert.match(asked.stderr, /transcript-committed/);
    assert.equal(readRun(repo, 1)?.phase, "complete");
  });

  it("writes nothing when the checkout turned it off, and still completes", () => {
    const { repo, sessionsDir } = atTheLogPhase();
    writeSettings(repo, { [SETTING_TRANSCRIPT]: "off" });

    return capture(() => sessionNext(sessionsDir, {})).then((asked) => {
      assert.ok(!existsSync(join(repo, "docs", "transcripts", "session-001.html")));
      assert.match(asked.stderr, /transcript-skipped/);
      assert.equal(readRun(repo, 1)?.phase, "complete");
    });
  });

  it("pushes the commit, because a page only committed reaches no second clone", async () => {
    // The land pushed before this phase ran, so a transcript that was only
    // committed would wait for some later session to carry it -- and the
    // last session of a repository would leave its page nowhere.
    const { sessionsDir } = atTheLogPhase();
    const asked = await capture(() => sessionNext(sessionsDir, {}));
    assert.match(asked.stderr, /transcript-pushed/);
  });

  it("keeps a page already at that path rather than replacing it", async () => {
    // One rule wherever a transcript is written: the page carries the
    // commit it was rendered against, so replacing it would describe one
    // session under another session's stamp.
    const { repo, sessionsDir } = atTheLogPhase();
    const page = join(repo, "docs", "transcripts", "session-001.html");
    mkdirSync(dirname(page), { recursive: true });
    writeFileSync(page, "<!doctype html><p>the one that was there</p>", "utf8");

    const asked = await capture(() => sessionNext(sessionsDir, {}));
    assert.equal(readFileSync(page, "utf8"), "<!doctype html><p>the one that was there</p>");
    assert.match(asked.stderr, /transcript-kept/);
    assert.equal(readRun(repo, 1)?.phase, "complete");
  });
  it("completes even when the page cannot be written, because a record is not a gate", async () => {
    // A session that had passed every gate must not end un-closed because
    // a page could not be written. The directory is taken by a FILE here,
    // which is the cheapest way to make the write fail for real.
    const { repo, sessionsDir } = atTheLogPhase();
    mkdirSync(join(repo, "docs"), { recursive: true });
    writeFileSync(join(repo, "docs", "transcripts"), "not a directory", "utf8");

    const asked = await capture(() => sessionNext(sessionsDir, {}));
    assert.match(asked.stderr, /transcript-failed/);
    assert.equal(readRun(repo, 1)?.phase, "complete");
  });
});

describe("`session next` asked again before the answer", () => {
  /** Two calls of `next` and the instruction each printed. */
  async function askedTwice(sessionsDir: string): Promise<DriverInstruction[]> {
    const printed: DriverInstruction[] = [];
    for (let call = 0; call < 2; call += 1) {
      const asked = await capture(() => sessionNext(sessionsDir, {}));
      assert.equal(asked.value, 0, asked.stderr);
      printed.push(JSON.parse(asked.stdout) as DriverInstruction);
    }
    return printed;
  }

  it("hands an owed instruction out again: a work plan, the same seq, no refusal", async () => {
    // Issue 29: the second call was judged as an answer, found none, counted
    // a refusal and issued the plan again under a new seq.
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    const [first, second] = await askedTwice(sessionsDir);
    assert.equal(first!.step_id, "plan");
    assert.equal(second!.seq, first!.seq);
    assert.equal(readRun(repo, 1)?.rejections ?? 0, 0);
  });

  it("hands an owed instruction out again: a round's dispositions, the same seq, no refusal", async () => {
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "dispositions", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-12-10T10:00:00-05:00", updated_at: "2026-12-10T10:00:00-05:00",
    });
    appendRound(repo, 1, {
      round: 1, phase: "full", verdict: "ISSUES_FOUND", blocking: true,
      findings: [{ description: "the widget still returns 3", severity: "major", blocking: true }],
      reviewer_model: "o-gpt", reviewer_provider: "openai", orchestrator_provider: "anthropic",
      completion_tree: "a".repeat(40), recorded_at: "2026-12-10T10:00:00.000000-05:00",
    });
    const [first, second] = await askedTwice(sessionsDir);
    assert.equal(first!.round, 1);
    assert.equal(second!.seq, first!.seq);
    assert.equal(readRun(repo, 1)?.rejections ?? 0, 0);
  });
});

describe("a session owing a disposition of a reply that was empty", () => {
  it("goes to the next round on `session next`, asking the author for nothing", async () => {
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "dispositions", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-12-23T01:00:00-05:00", updated_at: "2026-12-23T01:00:00-05:00",
    });
    const owed = { round: 1, phase: "full", verdict: "ISSUES_FOUND", blocking: true,
      reviewer_model: "gemini-4-argon", reviewer_provider: "google", orchestrator_provider: "anthropic",
      completion_tree: "a".repeat(40), recorded_at: "2026-12-23T01:00:00.000000-05:00",
      findings: [{ description: "(unparseable verifier response)", severity: "major", category: "unknown", blocking: true, section: "body" }] };
    appendRound(repo, 1, owed);
    // The instruction already handed out, as the older router left it.
    writeInstruction(repo, 1, {
      schema_version: 1, seq: 2, session_number: 1, issued_at: "2026-12-23T01:00:00-05:00", kind: "rejection",
      round: 1, ask: "Dispose of each.", reasons: ["(unparseable verifier response)"],
      answer_schema: "driver-disposition.schema.json", answer_command: "dabbler session report --seq 2",
    } as DriverInstruction);
    const started: string[] = [];
    const restore = setJobStarter((root, session, options) => {
      started.push(options.name);
      const { log, status } = beginJobRecord(root, session, options.name);
      writeFileSync(log, "verify: stopped here by the test\n");
      writeFileSync(status, JSON.stringify({ exit: 3, ended_at: new Date().toISOString() }));
      return jobRecord(root, session, options, process.pid);
    });
    try {
      await capture(() => sessionNext(sessionsDir, {}));
    } finally {
      restore();
    }
    assert.deepEqual(started, ["verification"]);
    assert.equal(readRun(repo, 1)!.phase, "verify");
  });
});

describe("a second answer command for one session", () => {
  const DRIVE = new URL("../src/drive.ts", import.meta.url).href;
  /** Takes a turn in a process of its own, says what it got, and keeps it until killed. */
  const HOLD =
    "const [drive, repo] = process.argv.slice(1);" +
    "const m = await import(drive);" +
    "const held = m.holdAnswerCommand(repo, 1);" +
    "process.stdout.write(typeof held === 'number' ? 'refused\\n' : 'held\\n');" +
    "setTimeout(() => {}, 60000);";

  function contender(repo: string): { child: ChildProcess; said: Promise<string> } {
    const child = spawn(process.execPath, ["--input-type=module", "-e", HOLD, DRIVE, repo], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    const said = new Promise<string>((resolve) => {
      let out = "";
      child.stdout!.on("data", (chunk: Buffer) => {
        out += chunk.toString();
        if (out.includes("\n")) resolve(out.trim());
      });
      child.on("exit", () => resolve(out.trim()));
    });
    return { child, said };
  }

  const ended = (child: ChildProcess): Promise<unknown> =>
    new Promise((resolve) => (child.exitCode !== null || child.signalCode !== null ? resolve(null) : child.on("exit", resolve)));

  it("is refused while the first runs, saying since when, and takes nothing from it", async () => {
    // Issue 29: an answer command started again while the first was alive took
    // the session from it, and both ran checks against one tree.
    const { repo, sessionsDir } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    const dir = answerCommandDir(repo, 1);
    mkdirSync(dir, { recursive: true });
    // What an interrupted command leaves: a turn whose process has ended, and
    // one created and never written.
    const gone = spawnSync(process.execPath, ["-e", ""]).pid;
    writeFileSync(join(dir, "1.json"), JSON.stringify({ pid: gone, at: "2026-12-10T01:00:00.000Z" }));
    writeFileSync(join(dir, "2.json"), "");

    // Retries started together, over both: never more than one takes it. Two
    // that each see the other both stand down, and the next retry goes on.
    const all = [contender(repo), contender(repo), contender(repo), contender(repo)];
    try {
      const said = await Promise.all(all.map((one) => one.said));
      assert.ok(said.filter((word) => word === "held").length <= 1, said.join(" "));
      if (!said.includes("held")) {
        all.push(contender(repo));
        said.push(await all[all.length - 1]!.said);
        assert.equal(said[said.length - 1], "held");
      }
      const winner = all[said.indexOf("held")]!.child.pid;
      assert.deepEqual(readdirSync(dir).length, 1, "the ended turns are cleared, and the losers leave nothing");

      const asked = await capture(() => sessionNext(sessionsDir, {}));
      assert.equal(asked.value, 3);
      assert.match(asked.stderr, new RegExp(`an answer command is already running for session 001 \\(process ${winner}, since `));
      assert.equal(asked.stdout, "");
      const answered = await capture(() =>
        reportAndNext(sessionsDir, { seq: 1, stepId: "plan", status: "done", notes: "again" }),
      );
      assert.equal(answered.value, 3);
      assert.equal(readRun(repo, 1), null);
      assert.deepEqual(readdirSync(dir).length, 1);
    } finally {
      for (const one of all) one.child.kill();
    }
    await Promise.all(all.map((one) => ended(one.child)));

    // The holder has ended, and holds nothing: the next command goes on, and
    // leaves nothing behind it.
    const after = await capture(() => sessionNext(sessionsDir, {}));
    assert.equal(after.value, 0, after.stderr);
    assert.equal((JSON.parse(after.stdout) as DriverInstruction).step_id, "plan");
    assert.deepEqual(readdirSync(dir), []);
  });
});
