// One session, driven from `next` to `done`.
//
// One repository, one plan, one step -- reported wrongly once and then
// rightly -- the framework's own long work waited on, verification over the
// offline transport's scripted answers, the land, the run of record and the
// close. Every transition is a milestone asserted in order, because what
// this file is for is the ORDER: each of the pieces has its own test, and
// what none of them can show is that the loop goes through them once, in
// this sequence, leaving the record it leaves.
//
// No engine binary, no vendor call, no hand-written record: the step
// answers come from the verbs an engine would run, and the verifier answers
// from files the config names.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { after, afterEach, beforeEach, describe, it } from "node:test";

import { CONFIG_ENV_VAR } from "../src/config.ts";
import { keepLine } from "../src/journal.ts";
import { driveSession, reportAndNext, sessionNext, type Engine } from "../src/drive.ts";
import { mailboxEngine } from "../src/engines.ts";
import { readDriverEvents, readInstruction, readReport, readRun, readWorkPlan, writeRun, writeWorkPlan } from "../src/driver.ts";
import { EXIT_UNAVAILABLE } from "../src/contracts/exitCodes.ts";
import { beginJobRecord, jobRecord, setJobStarter } from "../src/jobs.ts";
import { flipStateToClosed, registerSessionStart } from "../src/writers.ts";
import { checkPushedToRemote, judgeSuiteDeclaration } from "../src/gates.ts";
import type { DriverInstruction } from "../src/generated/index.ts";
import { appendPackaging, appendRound, readPackaging, readRounds } from "../src/ledger.ts";
import { setServedAsking } from "../src/packaging.ts";
import { capture } from "../src/output.ts";
import { detectOutOfBandWrite } from "../src/evidence.ts";
import { readRawSessionState, readSessionState } from "../src/progress.ts";
import { resetForTests as resetRouter } from "../src/route.ts";
import { resetForTests as resetRuntimeMode } from "../src/runtimeMode.ts";
import { createInProcessRouter } from "../src/inProcess.ts";
import { bootstrapVerb } from "../src/cli/bootstrap.ts";
import { heldForAPerson, heldPush, lookForOutsideCommits } from "../src/land.ts";
import { shownMark } from "../src/approvedPlan.ts";
import { owedView } from "../src/views/owed.ts";
import { workExplorerRepository } from "../src/views/workExplorer.ts";
import { buildProjection } from "../src/progress.ts";
import { EXIT_OK, EXIT_USAGE, RELEASE_ENGINE, cancel, declare, holdRelease, interrupt, planAmend, releasePreflight, report, restore, rollback, start, waiveStop } from "../src/session.ts";
import { loadSuitesChecked, readRecords, recordRun } from "../src/testEvidence.ts";
import { amendmentEntries, readTaskDeclaration } from "../src/writers.ts";
import { makeConfig, seed, setProviderKeys, tempDir } from "./support/answers.ts";
import { OfflineTransport } from "../src/transports/offline.ts";
import { settleJobs, useInProcessJobs } from "./support/inProcessJobs.ts";
import { git, gitOut, makeRepo, makeSandbox } from "./support/repo.ts";

const NODE = process.execPath;
const WIDGET_V3 = "def widget():\n    return 3\n";
const VERIFIED = "VERIFIED\n\nThe widget is real.\n";

const SEED: Record<string, string> = {
  "docs/sessions/session-plan.md":
    "### Session 1 of 2: The widget\nRefs: REQ-12, #340\n\n1. Register.\n2. Make `widget()` return 2.\n" +
    "3. Verify; close.\n\n### Session 2 of 2: Later\n1. Polish.\n",
  "dabbler.yaml": "schema_version: 1\n",
  "src/widget.py": "def widget():\n    return 1\n",
  "tests/test_widget.py": "def test_widget():\n    assert True\n",
  // The suite: red while the widget says it is broken, green otherwise.
  "tests/run.mjs":
    "import { readFileSync } from 'node:fs';\n" +
    "const widget = readFileSync('src/widget.py', 'utf8');\n" +
    "process.exit(widget.includes('broken') ? 1 : 0);\n",
  ".gitignore": ".dabbler/\n",
};

const TESTING = {
  // Two expensive suites, because one is the shape that hid the run of
  // record's livelock for ninety sessions: with a second suite the walk's
  // first site always found the second suite's job and, until the phase
  // learned to read its own records, discarded it as stale and ran the
  // first suite again.
  suites: [
    {
      name: "unit",
      command: "node tests/run.mjs",
      expensive: true,
      covers: ["src/", "tests/"],
      test_roots: ["tests"],
      test_glob: "test_*.py",
      test_name: "test_{name}.py",
    },
    {
      name: "integration",
      command: "node tests/run.mjs",
      expensive: true,
      covers: ["src/", "tests/"],
      test_roots: ["tests"],
      test_glob: "check_*.py",
    },
  ],
  selection: {
    smoke: ["tests/test_widget.py"],
  },
};

const PLAN = {
  session_number: 1,
  task: "Make widget() return 2.",
  steps: [
    {
      id: "widget",
      ask: "Make widget() return 2.",
    },
  ],
};

/** The verifier's scripted answers, and the transport that serves them. */
function configure(
  responses: readonly string[],
  testing: unknown = TESTING,
  extra: Record<string, unknown> = {},
): void {
  const dir = tempDir("responses-");
  const files: Record<string, string> = {};
  responses.forEach((text, index) => {
    files[`${String(index + 1).padStart(2, "0")}.md`] = text;
  });
  seed(dir, files);
  const configDir = tempDir("config-");
  seed(configDir, {
    "router-config.yaml": JSON.stringify(
      makeConfig({
        transports: { offline: { responses_dir: dir } },
        transport: { profile: "offline" },
        testing,
        ...extra,
      }),
    ),
  });
  process.env[CONFIG_ENV_VAR] = join(configDir, "router-config.yaml");
}

/** One `next`, and the instruction it printed on stdout. */
async function next(
  sessionsDir: string,
  options: { engine?: string; provider?: string } = {},
): Promise<{ code: number; instruction: DriverInstruction | null; err: string }> {
  const collected = await capture(() => sessionNext(sessionsDir, options));
  return {
    code: collected.value,
    err: collected.stderr,
    instruction:
      collected.stdout.trim() === ""
        ? null
        : (JSON.parse(collected.stdout) as DriverInstruction),
  };
}

/** The verb an engine runs to answer a plan instruction. */
async function answerPlan(sessionsDir: string, seq: number, body: unknown): Promise<number> {
  const path = join(tempDir("answer-"), "answer.json");
  writeFileSync(path, JSON.stringify(body), "utf8");
  return (await capture(() => Promise.resolve(report(sessionsDir, { seq, answerFile: path }))))
    .value;
}

/** The verb an engine runs to answer a step instruction. */
async function answerStep(
  sessionsDir: string,
  seq: number,
  stepId: string,
): Promise<{ code: number; err: string }> {
  const collected = await capture(() =>
    Promise.resolve(
      report(sessionsDir, {
        seq,
        stepId,
        status: "done",
        testsRun: null,
        notes: "walked",
      }),
    ),
  );
  return { code: collected.value, err: collected.stderr };
}

// The framework's own long work runs here rather than in a child per job:
// this file drives four whole sessions, and what it is about is the ORDER
// the phases go through, not the process each one is spawned into. The
// driver still starts a job, waits on it and collects an exit code from a
// status file -- `settleJobs` is called where the loop below would have
// slept, and runs the verb the driver asked for. `test/walk-jobs.test.ts`
// keeps the real spawn, because that one IS about the child.
let restoreJobs = useInProcessJobs();

after(() => {
  restoreJobs();
  delete process.env[CONFIG_ENV_VAR];
  resetRouter();
  resetRuntimeMode();
});

describe("one session, walked from next to done", () => {
  it("goes through every phase once, in order, and leaves the record each one owns", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);

    const milestones: string[] = [];

    // --- `start` registers; the first `next` asks for a plan ------------------
    // Identity goes on `start` and nowhere else. `next` advances a session and
    // never creates one, so the flags an engine was launched with do not start
    // a second session when it re-runs its command line after `done`.
    // No settings file is seeded uncommitted: `configure` commits a choice as
    // it is made, and one still uncommitted at Start is refused like any other.
    assert.equal(
      (await capture(() =>
        Promise.resolve(
          start(sessionsDir, { engine: "claude-code", provider: "anthropic", effort: "high", contextSize: "long_context" }),
        ),
      )).value,
      EXIT_OK,
    );
    const plan = await next(sessionsDir);
    assert.equal(plan.code, EXIT_OK);
    assert.equal(plan.instruction?.kind, "step");
    assert.equal(plan.instruction?.step_id, "plan");
    // The line the session opens on names what its author runs with, and what was left out.
    const opened = readDriverEvents(repo, 1).find((event) => event.event === "run-started")?.fields;
    assert.equal(opened?.["effort"], "high");
    assert.equal(opened?.["context_size"], "engine default");
    assert.match(String(opened?.["left_out"]), /long_context/);
    // The session's own text reaches the engine, so the plan is of THIS work.
    assert.match(String(plan.instruction?.ask), /Make `widget\(\)` return 2\./);
    // And the author's own way to change what remains, once accepted.
    assert.match(String(plan.instruction?.ask), /dabbler session plan amend .*--remaining-file/);
    // Stdout is the instruction and nothing else -- a parser reads it -- and
    // everything the verbs said on the way is on stderr, where the person is.
    assert.match(plan.err, /dabbler \[/);
    assert.equal(readRun(repo, 1)?.phase, "plan");
    milestones.push("registered and asked to plan");

    assert.equal(await answerPlan(sessionsDir, plan.instruction?.seq ?? 0, PLAN), EXIT_OK);

    // --- the plan is accepted, declared, and becomes the step ----------------
    const step = await next(sessionsDir);
    assert.equal(step.instruction?.step_id, "widget");
    assert.equal(readRun(repo, 1)?.phase, "work");
    // Accepting a plan declares the session's task: the record says what this
    // session is for before any of it is done.
    assert.equal(readTaskDeclaration(sessionsDir, 1)?.["task"], PLAN.task);
    assert.equal(readTaskDeclaration(sessionsDir, 1)?.["releasable"], false);
    milestones.push("planned and declared");

    // --- an answer to a question nobody asked is the one thing refused --------
    assert.equal((await answerStep(sessionsDir, step.instruction?.seq ?? 0, "gadget")).code, EXIT_OK);
    const rejection = await next(sessionsDir);
    assert.equal(rejection.instruction?.kind, "rejection");
    assert.match(String(rejection.instruction?.reasons?.join(" ")), /\[report-step\]/);
    milestones.push("refused an answer to another step");

    // --- a call with nothing new to judge reprints the same instruction ------
    const again = await next(sessionsDir);
    assert.equal(again.instruction?.kind, "rejection");
    assert.equal(again.instruction?.seq, rejection.instruction?.seq);

    // --- the author changes what remains, with no stop and no person ----------
    const remaining = join(tempDir("amend-"), "steps.json");
    writeFileSync(
      remaining,
      JSON.stringify([
        { id: "widget", ask: "Make widget() return 3." },
        { id: "polish", ask: "Say so in its docstring." },
      ]),
      "utf8",
    );
    const amended = await capture(() =>
      Promise.resolve(
        planAmend(sessionsDir, {
          remainingFile: remaining,
          reason: "the plan guessed the value the work needs",
        }),
      ),
    );
    assert.equal(amended.value, EXIT_OK, amended.stderr);
    assert.equal(readRun(repo, 1)?.stop, null);
    const folded = amendmentEntries(sessionsDir, 1);
    assert.equal(folded.length, 1);
    assert.match(String(folded[0]?.["what"]), /the remaining steps, replaced: widget -> widget, polish/);
    assert.match(String(folded[0]?.["reason"]), /the plan guessed the value/);
    const tasks = (buildProjection(sessionsDir)["sessions"] as Array<{ tasks: Array<{ stepId: string; intent: string }> }>)[0]!.tasks;
    assert.deepEqual(tasks.filter((task) => task.stepId.startsWith("work:")).map((task) => task.intent), [
      "Make widget() return 3.",
      "Say so in its docstring.",
    ]);
    const afresh = await next(sessionsDir);
    assert.equal(afresh.instruction?.kind, "step");
    assert.match(String(afresh.instruction?.ask), /return 3/);
    milestones.push("changed the steps that remained");

    // --- each step reported, and nothing run at either ------------------------
    writeFileSync(join(repo, "src", "widget.py"), WIDGET_V3, "utf8");
    assert.equal((await answerStep(sessionsDir, afresh.instruction?.seq ?? 0, "widget")).code, EXIT_OK);
    assert.equal(readReport(repo, 1)?.step_id, "widget");
    const polish = await next(sessionsDir);
    assert.equal(polish.instruction?.step_id, "polish");
    assert.ok(!existsSync(join(repo, ".dabbler", "runs", "s1", "driver", "jobs")), "a report started a job");
    assert.equal((await answerStep(sessionsDir, polish.instruction?.seq ?? 0, "polish")).code, EXIT_OK);
    milestones.push("reported the steps it did");

    // --- from here the framework works, and a call is a poll ----------------
    // Never two at once: the walk answers a wait by letting the job the
    // driver started run to completion (`settleJobs`) and then asking again,
    // and gives up loudly on a deadline. Sixty calls with no pause between
    // them outran the framework's own jobs on a loaded machine and failed a
    // walk whose every phase was fine; settling is that pause, made exact.
    let instruction: DriverInstruction | null = null;
    let last = { code: EXIT_OK, err: "" };
    const deadline = Date.now() + 180_000;
    for (;;) {
      const move = await next(sessionsDir);
      instruction = move.instruction;
      last = { code: move.code, err: move.err };
      if (instruction === null) break;
      if (instruction.kind === "done") break;
      if (instruction.kind === "wait") {
        // A wait owes nothing but another call: no answer, no sleep held.
        assert.ok(Number(instruction.retry_after_seconds) > 0);
        if (!milestones.includes("waited on the framework's own job")) {
          milestones.push("waited on the framework's own job");
        }
        if (Date.now() > deadline) assert.fail("the framework's own jobs never finished");
        await settleJobs();
        continue;
      }
      assert.fail(
        `the framework asked for ${instruction.kind} ${String(instruction.step_id)} after the step was done`,
      );
    }
    // A `next` that printed no instruction exited with its reason on stderr,
    // and the framework's own jobs say why they stopped in their logs; a
    // failure here that hid both was undiagnosable once (session 104's run
    // of record, on a twenty-worker machine), so both are the message.
    const jobsDir = join(repo, ".dabbler", "runs", "s1", "driver", "jobs");
    const jobLogs = existsSync(jobsDir)
      ? readdirSync(jobsDir)
          .filter((name) => name.endsWith(".log"))
          .map((name) => `--- ${name}\n${readFileSync(join(jobsDir, name), "utf8").split("\n").slice(-12).join("\n")}`)
          .join("\n")
      : "";
    assert.equal(
      instruction?.kind,
      "done",
      `next printed no instruction (exit ${last.code}); stderr:\n${last.err}\n${jobLogs}`,
    );
    milestones.push("done");
    // The close said what this session stepped over: the one amendment,
    // with its reason, so a person reading the close does not have to know
    // the driver's journal exists. The close is a job, so its words are in
    // its log.
    const closeLog = readFileSync(join(repo, ".dabbler", "runs", "s1", "driver", "jobs", "close.log"), "utf8");
    assert.match(closeLog, /close: amended the remaining steps, replaced: widget -> widget, polish: the plan guessed the value/);

    // --- and what each phase left behind ------------------------------------
    // Verification: one round, recorded by the verifier and nobody else.
    const rounds = readRounds(repo, 1);
    assert.equal(rounds.length, 1);
    assert.equal(rounds[0]?.["verdict"], "VERIFIED");

    // The run of record: every complete suite, over the verified tree --
    // and the second one collected by the site that owns it, never read as
    // a stale leftover by the first. The phase knows which suites it has
    // run from the record, not from which job happens to be standing.
    const records = readRecords(repo);
    for (const suite of ["unit", "integration"]) {
      assert.ok(
        records.some(
          (row) => row.suite === suite && row.stage === "final-full" && row.outcome === "passed",
        ),
        `no green final-full record for ${suite}`,
      );
    }
    const supervisionPath = join(repo, ".dabbler", "runs", "s1", "driver", "supervision.jsonl");
    const supervised = existsSync(supervisionPath)
      ? readFileSync(supervisionPath, "utf8")
          .split("\n")
          .filter((line) => line.trim() !== "")
          .map((line) => JSON.parse(line) as Record<string, unknown>)
      : [];
    assert.deepEqual(supervised.filter((row) => row["event"] === "stale-job-collected"), []);

    // The land: the work is committed, the tree is clean, and the branch is
    // ahead of nothing -- it was pushed.
    assert.match(readFileSync(join(repo, "src", "widget.py"), "utf8"), /return 3/);
    assert.equal(gitOut(repo, "status", "--porcelain").trim(), "");
    assert.equal(gitOut(repo, "rev-list", "--count", "@{upstream}..HEAD").trim(), "0");

    // The plan section's `Refs:` text went onto the row at the start and from there into the commit.
    assert.match(gitOut(repo, "log", "-1", "--format=%b", "--grep=^Session 1: "), /\n\nRefs: REQ-12, #340\nDabbler-Commit: framework\s*$/);

    // The close: the session is complete, and its verdict is on the record.
    const state = readSessionState(sessionsDir);
    const session = ((state?.["sessions"] ?? []) as Array<Record<string, unknown>>).find(
      (row) => row["number"] === 1,
    );
    assert.equal(session?.["status"], "complete");
    assert.equal(session?.["verificationVerdict"], "VERIFIED");

    // Nothing is outstanding: the conversation is closed, and the last
    // instruction names no answer because there is none to give.
    assert.equal(readInstruction(repo, 1)?.kind, "done");
    assert.equal(readInstruction(repo, 1)?.answer_command, undefined);
    assert.ok(existsSync(join(repo, ".dabbler", "runs", "s1", "driver", "run.json")));

    // The record was written before `done` was issued: an author that obeys
    // `done` never calls again, so a page written after it never is.
    assert.equal(readRun(repo, 1)?.phase, "complete");
    assert.ok(existsSync(join(repo, "docs", "transcripts", "session-001.html")));
    assert.ok(existsSync(join(repo, ".dabbler", "runs", "s1", "driver", "events.jsonl")));

    // --- a run left standing at the close of a session already closed -------
    // The state `dabbler session close` run directly leaves behind: the
    // ledger says complete and the run still says close. The next call
    // collects the close instead of running a close that would refuse.
    const closed = readRun(repo, 1);
    writeRun(repo, 1, { ...closed, phase: "close", job: null });
    const collected = await next(sessionsDir);
    assert.equal(collected.instruction?.kind, "done", collected.err);
    assert.equal(readRun(repo, 1)?.phase, "complete");
    assert.equal(
      readFileSync(join(repo, ".dabbler", "runs", "s1", "driver", "jobs", "close.log"), "utf8"),
      closeLog,
      "no second close ran",
    );
    milestones.push("collected a close already made");

    assert.deepEqual(milestones, [
      "registered and asked to plan",
      "planned and declared",
      "refused an answer to another step",
      "changed the steps that remained",
      "reported the steps it did",
      "waited on the framework's own job",
      "done",
      "collected a close already made",
    ]);
  });
});

describe("a session on a person's own line", () => {
  it("closes under the line's name, and changes no file of the main line", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(
      {
        ...SEED,
        "docs/sessions/sessions.json": '{ "schemaVersion": 5, "sessions": [] }\n',
        "docs/sessions/josé-núñez/session-plan.md": "### Session 1 of 1: Return two\n\nMake `widget()` return 2.\n",
      },
      { origin: true },
    );
    keepLine(repo, { gitName: "José Núñez", line: "josé-núñez" });
    const sessionsDir = join(repo, "docs", "sessions", "josé-núñez");
    configure([VERIFIED]);
    const before = gitOut(repo, "rev-parse", "HEAD").trim();
    const started = await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })));
    assert.equal(started.value, EXIT_OK, started.stderr);
    const plan = await next(sessionsDir);
    assert.match(String(plan.instruction?.ask), /Plan session josé-núñez-1 /);
    assert.equal(await answerPlan(sessionsDir, plan.instruction?.seq ?? 0, PLAN), EXIT_OK);
    const step = await next(sessionsDir);
    writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n", "utf8");
    assert.equal((await answerStep(sessionsDir, step.instruction?.seq ?? 0, "widget")).code, EXIT_OK);
    const deadline = Date.now() + 120_000;
    let move = await next(sessionsDir);
    while (move.instruction?.kind === "wait" && Date.now() < deadline) {
      await settleJobs();
      move = await next(sessionsDir);
    }
    assert.equal(move.instruction?.kind, "done", move.err);

    assert.deepEqual(gitOut(repo, "-c", "core.quotepath=false", "diff", "--name-only", before, "HEAD").trim().split("\n"), [
      "docs/sessions/josé-núñez/activity-log.json",
      "docs/sessions/josé-núñez/sessions.json",
      "docs/transcripts/josé-núñez/session-001.html",
      "src/widget.py",
    ]);
    assert.deepEqual(gitOut(repo, "log", "--format=%s", `${before}..HEAD`).trim().split("\n"), [
      "Transcript for session josé-núñez-1",
      "Close session josé-núñez-1 of sessions",
      "Session josé-núñez-1: Return two",
    ]);
    assert.ok(!existsSync(join(repo, ".dabbler", "runs", "s1")), "the main line's record was written to");
    const refs = gitOut(repo, "ls-remote", "origin", "refs/dabbler/*");
    assert.match(refs, /refs\/dabbler\/rounds\/josé-núñez\/s1\/r1/);
    assert.doesNotMatch(refs, /rounds\/s1\//);
  });
});

/** A repository whose first session is a release of 1.0.0, packed with `{version}` and pushed nowhere. */
const RELEASE_SEED: Record<string, string> = {
  ...SEED,
  "docs/sessions/session-plan.md":
    "### Session 1 of 2: Release 1.0.0 (release: 1.0.0)\n\n### Session 2 of 2: Later\n1. Polish.\n",
};
const PACK = {
  packaging: {
    pack: {
      argv: [
        NODE,
        "-e",
        "require('fs').writeFileSync(require('path').join(process.argv[1], 'widget-' + process.argv[2] + '.tgz'), 'x')",
        "{output}",
        "{version}",
      ],
    },
  },
};

/** Register the release session; no engine is named, because none runs it. */
async function startRelease(sessionsDir: string): Promise<void> {
  const started = await capture(() => Promise.resolve(start(sessionsDir, { engine: RELEASE_ENGINE })));
  assert.equal(started.value, EXIT_OK, started.stderr);
  assert.match(started.stdout, /a release of 1\.0\.0/);
}

describe("a release session", () => {
  it("stamps an older version file at its start, then asks nothing, runs the whole suites, packs its version, publishes and closes", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    // The repository's own stamp writes a manifest from the version it was given.
    const stamp = [NODE, "-e", "require('fs').writeFileSync('manifest.json', JSON.stringify({version: require('./version.json').version}))"];
    const repo = makeRepo(
      {
        ...RELEASE_SEED,
        "version.json": JSON.stringify({ version: "0.9.0", stamp }),
        "manifest.json": '{"version":"0.9.0"}',
        "CHANGELOG.md": "# Changelog\n\n## [Unreleased]\n\n- A thing.\n",
      },
      { origin: true },
    );
    const sessionsDir = join(repo, "docs", "sessions");
    configure([], TESTING, PACK);
    const tryStart = () => capture(() => Promise.resolve(start(sessionsDir, { engine: RELEASE_ENGINE })));
    // A commit git refuses leaves nothing of the stamp behind, and registers nothing.
    const hook = join(repo, ".git", "hooks", "pre-commit");
    writeFileSync(hook, "#!/bin/sh\nexit 1\n", { encoding: "utf8", mode: 0o755 });
    const refused = await tryStart();
    assert.equal(refused.value, EXIT_USAGE, refused.stdout);
    assert.match(refused.stderr, /git commit failed.*the stamp was put back/s);
    assert.equal(gitOut(repo, "status", "--porcelain"), "");
    assert.equal(readSessionState(sessionsDir)?.["currentSession"] ?? null, null);
    rmSync(hook);
    // A held index lock refuses the put-back too: what is left is named, and
    // the next start refuses it until it is undone, so no half stamp is committed.
    const lock = join(repo, ".git", "index.lock");
    writeFileSync(lock, "", "utf8");
    const locked = await tryStart();
    assert.equal(locked.value, EXIT_USAGE, locked.stdout);
    assert.match(locked.stderr, /git add failed.*could not be put back in manifest\.json/s);
    rmSync(lock);
    const leftover = await tryStart();
    assert.equal(leftover.value, EXIT_USAGE, leftover.stdout);
    assert.match(leftover.stderr, /haven't been committed: .*manifest\.json/);
    assert.equal(gitOut(repo, "log", "-1", "--format=%s"), "seed");
    git(repo, "checkout", "HEAD", "--", "manifest.json");
    await startRelease(sessionsDir);
    // The stamp is its own commit, pushed, before anything of the release runs.
    assert.equal(gitOut(repo, "log", "-1", "--format=%s"), "Stamp 1.0.0");
    assert.deepEqual(gitOut(repo, "show", "--name-only", "--format=", "HEAD").split("\n").sort(), [
      "CHANGELOG.md",
      "manifest.json",
      "version.json",
    ]);
    assert.equal(readFileSync(join(repo, "manifest.json"), "utf8"), '{"version":"1.0.0"}');
    assert.match(readFileSync(join(repo, "CHANGELOG.md"), "utf8"), /## \[Unreleased\]\n\n## \[1\.0\.0\] — \d{4}-\d{2}-\d{2}\n\n- A thing\./);
    assert.equal(gitOut(join(repo, "..", "remote.git"), "rev-parse", "HEAD"), gitOut(repo, "rev-parse", "HEAD"));
    assert.equal((JSON.parse(readFileSync(join(repo, "version.json"), "utf8")) as { version: string }).version, "1.0.0");
    assert.equal(readRecords(repo).length, 0, "no suite has run yet");
    // Started again, it finds the version set and stamps nothing.
    const stamped = gitOut(repo, "rev-parse", "HEAD");
    await startRelease(sessionsDir);
    assert.equal(gitOut(repo, "rev-parse", "HEAD"), stamped);
    // Real children, as `session start` meets them: one call carries the
    // release from its declaration to `done`, and no plan is ever asked for.
    restoreJobs();
    try {
      const collected = await capture(() => sessionNext(sessionsDir, { waitInCallMs: 120_000 }));
      const instruction = JSON.parse(collected.stdout) as DriverInstruction;
      assert.equal(instruction.kind, "done", collected.stderr);
    } finally {
      restoreJobs = useInProcessJobs();
    }
    assert.equal(readWorkPlan(repo, 1), null);
    assert.equal(readTaskDeclaration(sessionsDir, 1)?.["releasable"], true);
    const published = readPackaging(repo, 1).at(-1);
    assert.equal(published?.["outcome"], "published");
    assert.match(JSON.stringify(published?.["artifacts"]), /widget-1\.0\.0\.tgz/);
    const whole = readRecords(repo).filter((row) => row.sessionNumber === 1 && row.stage === "final-full");
    assert.deepEqual(whole.map((row) => row.suite).sort(), ["integration", "unit"]);
  });

  it("runs whole the suites a session before it left out, which changed only a document and closed with none run", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(
      {
        ...SEED,
        "docs/sessions/session-plan.md":
          "### Session 1 of 2: Say what it does\n1. Write it down.\n\n### Session 2 of 2: Release 1.0.0 (release: 1.0.0)\n",
      },
      { origin: true },
    );
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED], TESTING, PACK);
    // Each suite was green, whole, before the document was written.
    for (const suite of loadSuitesChecked({ testing: TESTING }).suites) {
      recordRun(sessionsDir, suite, "passed", { stage: "final-full", durationSeconds: 1 });
    }
    const toDone = async (): Promise<void> => {
      const deadline = Date.now() + 180_000;
      for (;;) {
        const move = await next(sessionsDir);
        if (move.instruction?.kind === "done") return;
        assert.equal(move.instruction?.kind, "wait", move.err);
        if (Date.now() > deadline) assert.fail("the framework's own jobs never finished");
        await settleJobs();
      }
    };
    assert.equal(
      (await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })))).value,
      EXIT_OK,
    );
    const plan = await next(sessionsDir);
    assert.equal(await answerPlan(sessionsDir, plan.instruction?.seq ?? 0, PLAN), EXIT_OK);
    const step = await next(sessionsDir);
    writeFileSync(join(repo, "src", "README.md"), "widget() returns 1.\n", "utf8");
    assert.equal((await answerStep(sessionsDir, step.instruction?.seq ?? 0, "widget")).code, EXIT_OK);
    await toDone();

    const row = (readSessionState(sessionsDir)?.["sessions"] as Array<Record<string, unknown>>)[0];
    assert.deepEqual([row?.["status"], row?.["verificationVerdict"]], ["complete", "VERIFIED"]);
    assert.deepEqual(readRecords(repo).filter((run) => run.sessionNumber === 1), []);
    const notRun = readDriverEvents(repo, 1).filter((event) => event.event === "suite-not-run");
    assert.deepEqual(notRun.map((event) => event.fields["suite"]), ["unit", "integration"]);
    assert.match(String(notRun[0]?.fields["reason"]), /only documents/);
    assert.equal(readDriverEvents(repo, 1).filter((event) => event.event === "run-of-record-none").length, 1);

    await startRelease(sessionsDir);
    await toDone();
    assert.deepEqual(
      readRecords(repo).filter((run) => run.sessionNumber === 2).map((run) => [run.suite, run.stage, run.outcome]),
      [["unit", "final-full", "passed"], ["integration", "final-full", "passed"]],
    );
    assert.equal(readPackaging(repo, 2).at(-1)?.["outcome"], "published");
  });

  it("is judged on what the start pulled, and refuses before registering when origin's version is not older", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    // Locally the release agrees with version.json; origin has since moved it.
    const repo = makeRepo({ ...RELEASE_SEED, "version.json": '{"version": "1.0.0"}\n' }, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([], TESTING, PACK);
    const other = join(tempDir("clone-"), "other");
    git(join(repo, ".."), "clone", "-q", join(repo, "..", "remote.git"), other);
    writeFileSync(join(other, "version.json"), '{"version": "1.1.0"}\n', "utf8");
    git(other, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-am", "version moved on origin");
    git(other, "push", "-q", "origin", "HEAD");

    const started = await capture(() => Promise.resolve(start(sessionsDir, { engine: RELEASE_ENGINE })));
    assert.equal(started.value, EXIT_USAGE, started.stdout);
    assert.match(started.stderr, /version\.json says 1\.1\.0, and session 001 releases 1\.0\.0, which is not newer/);
    assert.equal(readSessionState(sessionsDir)?.["currentSession"] ?? null, null);
  });

  it("moves to the close without publishing a second time when it is already published", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(RELEASE_SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([], TESTING, PACK);
    await startRelease(sessionsDir);
    // The state `dabbler packaging` run directly leaves behind.
    appendPackaging(repo, 1, {
      outcome: "published",
      session_number: 1,
      releasable: true,
      recorded_at: "2026-09-14T12:00:00-04:00",
      feed: "",
      secret_name: "",
      artifacts: ["widget-1.0.0.tgz"],
      steps: [{ step: "pack", command: "pack", exit_code: 0, duration_seconds: 1 }],
    });
    const move = await next(sessionsDir);
    assert.equal(readRun(repo, 1)?.phase, "close", move.err);
    assert.equal(
      existsSync(join(repo, ".dabbler", "runs", "s1", "driver", "jobs", "publish.status.json")),
      false,
      "no second publish ran",
    );
    await settleJobs();
  });

  it("moves to the close without publishing once a person has held it", async () => {
    // `hold-release` is a person's way to stop a release that cannot or
    // should not happen, and the publish phase reads it off the declaration.
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(RELEASE_SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([], TESTING, PACK);
    await startRelease(sessionsDir);
    assert.equal((await capture(() => Promise.resolve(declare(sessionsDir, { task: "Release 1.0.0", releasable: true })))).value, EXIT_OK);
    const held = await capture(() =>
      Promise.resolve(holdRelease(sessionsDir, { reason: "the feed's credential is not issued", engine: false })),
    );
    assert.equal(held.value, EXIT_OK, held.stderr);
    const move = await next(sessionsDir);
    assert.equal(readRun(repo, 1)?.phase, "close", move.err);
    assert.equal(
      existsSync(join(repo, ".dabbler", "runs", "s1", "driver", "jobs", "publish.status.json")),
      false,
      "a held release published",
    );
    await settleJobs();
  });

  it("stops where the Marketplace does not serve its second identity, records no published row, and closes once it is served", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const servedAs = [
      { identity: "pub.code", workflow: ".github/workflows/code.yml" },
      { identity: "pub.studio", workflow: ".github/workflows/studio.yml" },
    ];
    const repo = makeRepo(
      { ...RELEASE_SEED, "version.json": JSON.stringify({ version: "1.0.0", served_as: servedAs }) },
      { origin: true },
    );
    const sessionsDir = join(repo, "docs", "sessions");
    configure([], TESTING, PACK);
    await startRelease(sessionsDir);
    // The gallery and its clock, as the publish job meets them.
    let studioServed = false;
    let clock = 0;
    const unsetAsking = setServedAsking({
      ask: async (identity) =>
        identity === "pub.code" || studioServed ? { kind: "served" } : { kind: "not-served", newest: null },
      waitSeconds: 120,
      everySeconds: 60,
      now: () => clock,
      sleep: async (ms) => void (clock += ms),
    });
    try {
      let driven = await next(sessionsDir);
      for (let call = 0; call < 6 && readRun(repo, 1)?.stop == null; call += 1) {
        await settleJobs();
        driven = await next(sessionsDir);
      }
      const stop = readRun(repo, 1)?.stop;
      assert.equal(stop?.kind, "unserved", driven.err);
      assert.ok(String(stop?.reason).includes("pub.studio, published by .github/workflows/studio.yml"), stop?.reason);
      assert.ok(!String(stop?.reason).includes("pub.code, published by"), stop?.reason);
      assert.ok(!readPackaging(repo, 1).some((row) => row["outcome"] === "published"), "a published row before it was served");

      // Served now -- the job was approved, or re-run -- and asked again, it publishes and closes.
      studioServed = true;
      for (let call = 0; call < 6 && driven.instruction?.kind !== "done"; call += 1) {
        await settleJobs();
        driven = await next(sessionsDir);
      }
      assert.equal(driven.instruction?.kind, "done", driven.err);
      assert.equal(readPackaging(repo, 1).at(-1)?.["outcome"], "published");
    } finally {
      unsetAsking();
      await settleJobs();
    }
  });
});

describe("a pulled session whose framework jobs end inside the call", () => {
  it("answers with what comes after them, never a wait", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);
    assert.equal(
      (await capture(() =>
        Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })),
      )).value,
      EXIT_OK,
    );
    const plan = await next(sessionsDir);
    assert.equal(await answerPlan(sessionsDir, plan.instruction?.seq ?? 0, PLAN), EXIT_OK);
    const step = await next(sessionsDir);
    writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n", "utf8");
    assert.equal((await answerStep(sessionsDir, step.instruction?.seq ?? 0, "widget")).code, EXIT_OK);

    // Real children, as an engine's own call meets them: verification, both
    // suites and the close each end inside the bound, so one call carries
    // the session from the accepted step to `done`.
    restoreJobs();
    try {
      const collected = await capture(() => sessionNext(sessionsDir, { waitInCallMs: 120_000 }));
      const instruction = JSON.parse(collected.stdout) as DriverInstruction;
      assert.equal(instruction.kind, "done", collected.stderr);
    } finally {
      restoreJobs = useInProcessJobs();
    }
  });
});

describe("a session whose answers chain (`report --next`)", () => {
  /** One chained answer, and the one instruction it printed on stdout. */
  async function chained(
    sessionsDir: string,
    options: Parameters<typeof reportAndNext>[1],
  ): Promise<{ code: number; instruction: DriverInstruction | null; out: string; err: string }> {
    const collected = await capture(() => reportAndNext(sessionsDir, options));
    const out = collected.stdout.trim();
    return {
      code: collected.value,
      out,
      err: collected.stderr,
      // Parsed whole: stdout is the instruction and nothing beside it.
      instruction: out === "" ? null : (JSON.parse(out) as DriverInstruction),
    };
  }

  async function begun(): Promise<{ repo: string; sessionsDir: string; plan: DriverInstruction; planFile: string }> {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);
    assert.equal(
      (await capture(() =>
        Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })),
      )).value,
      EXIT_OK,
    );
    const plan = (await next(sessionsDir)).instruction as DriverInstruction;
    const planFile = join(tempDir("answer-"), "answer.json");
    writeFileSync(planFile, JSON.stringify(PLAN), "utf8");
    return { repo, sessionsDir, plan, planFile };
  }

  const lands = (repo: string): number =>
    gitOut(repo, "log", "--format=%s").split("\n").filter((subject) => /^Session 1\b/.test(subject)).length;

  it("goes from an accepted answer through the framework's jobs to the next instruction, never a wait, and answers nothing twice", async () => {
    const { repo, sessionsDir, plan, planFile } = await begun();
    assert.match(String(plan.answer_command), / --next /, "a pulled instruction's answer asks for what follows it");

    // A report that is refused chains nothing, and the instruction is still owed.
    const wrong = await chained(sessionsDir, { seq: plan.seq + 5, answerFile: planFile });
    assert.notEqual(wrong.code, EXIT_OK);
    assert.equal(wrong.out, "");
    assert.equal(readInstruction(repo, 1)?.seq, plan.seq);
    assert.equal(readWorkPlan(repo, 1), null);

    const step = await chained(sessionsDir, { seq: plan.seq, answerFile: planFile });
    assert.equal(step.instruction?.step_id, "widget", step.err);

    // The process that printed that died before anyone read it, and the same
    // command is run again: the plan is not taken twice, and what is owed is
    // the instruction already issued, under the seq it was issued with.
    const again = await chained(sessionsDir, { seq: plan.seq, answerFile: planFile });
    assert.equal(again.code, EXIT_OK, again.err);
    assert.equal(again.instruction?.seq, step.instruction?.seq);
    assert.equal(again.instruction?.step_id, "widget");

    writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n", "utf8");
    const answer = { seq: step.instruction?.seq ?? 0, stepId: "widget", status: "done", notes: "walked" };
    // The answer is durable and its process dies before it asks for anything.
    assert.equal((await answerStep(sessionsDir, answer.seq, "widget")).code, EXIT_OK);

    // Real children: the checks, verification, both suites, the land, the
    // push and the close all run inside the one repeated call.
    restoreJobs();
    try {
      const done = await chained(sessionsDir, answer);
      assert.equal(done.instruction?.kind, "done", done.err);
      assert.equal(readRun(repo, 1)?.accepted_steps.length, 1);
      assert.equal(readRounds(repo, 1).length, 1);
      assert.equal(lands(repo), 1);

      // Repeated once more, after the close: told that session's own `done`
      // again -- never the idle one, which names `session start` -- and
      // nothing moves.
      const after = await chained(sessionsDir, answer);
      assert.equal(after.code, EXIT_OK, after.err);
      assert.deepEqual([after.instruction?.kind, after.instruction?.session_number], ["done", 1]);
      assert.doesNotMatch(String(after.instruction?.ask), /session start/);
      assert.equal(lands(repo), 1);
    } finally {
      restoreJobs = useInProcessJobs();
    }
  });

  it("goes on from an answer it already wrote when run again after its answer file was spent", async () => {
    const { repo, sessionsDir, plan } = await begun();
    const planFile = join(repo, ".dabbler", "scratch", "plan-s1.json");
    mkdirSync(join(repo, ".dabbler", "scratch"), { recursive: true });
    writeFileSync(planFile, JSON.stringify(PLAN), "utf8");
    // The answer is written and its file spent, and the process dies before
    // anything judges it.
    const written = await capture(() =>
      Promise.resolve(report(sessionsDir, { seq: plan.seq, answerFile: planFile, chained: true })),
    );
    assert.equal(written.value, EXIT_OK, written.stderr);
    assert.equal(existsSync(planFile), false);

    const again = await chained(sessionsDir, { seq: plan.seq, answerFile: planFile });
    assert.equal(again.code, EXIT_OK, again.err);
    assert.equal(again.instruction?.step_id, "widget");
    assert.equal(readRun(repo, 1)?.phase, "work");
  });

  it("stands a chained call down before the land once another has taken the lease", async () => {
    const { repo, sessionsDir, plan, planFile } = await begun();
    const step = await chained(sessionsDir, { seq: plan.seq, answerFile: planFile });
    writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n", "utf8");
    const answer = { seq: step.instruction?.seq ?? 0, stepId: "widget", status: "done", notes: "walked" };

    restoreJobs();
    try {
      const first = chained(sessionsDir, answer);
      // A second exchange registers while the first waits on a job, which is
      // what taking the lease is.
      const deadline = Date.now() + 60_000;
      while ((readRun(repo, 1)?.job ?? null) === null && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      const held = readRun(repo, 1);
      assert.notEqual(held?.job ?? null, null, "the first call never reached a job");
      writeRun(repo, 1, { ...held!, lease_epoch: (held!.lease_epoch ?? 1) + 1 });

      const stood = await first;
      assert.notEqual(stood.code, EXIT_OK);
      assert.equal(stood.out, "");
      assert.match(stood.err, /stood down/);
      assert.equal(lands(repo), 0);

      // The exchange that holds the lease re-enters the same job and finishes.
      const done = await chained(sessionsDir, answer);
      assert.equal(done.instruction?.kind, "done", done.err);
      assert.equal(lands(repo), 1);
    } finally {
      restoreJobs = useInProcessJobs();
    }
  });
});

describe("a driven session whose steps change nothing", () => {
  /** The one step of a session whose work was already done, handed over. */
  async function atTheStep(): Promise<{ repo: string; sessionsDir: string; seq: number }> {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(
      {
        ...SEED,
        "docs/sessions/activity-log.json": '{ "totalSessions": 2, "entries": [] }\n',
        "docs/sessions/project-work-plan.md": "# Work plan\n",
      },
      { origin: true },
    );
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);
    assert.equal(
      (await capture(() =>
        Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })),
      )).value,
      EXIT_OK,
    );
    // The framework's own files are already tracked, as in any repository past
    // its first session: what the session writes to them later is bookkeeping,
    // never work.
    gitOut(repo, "add", "--", "docs/sessions");
    gitOut(repo, "commit", "-q", "-m", "Record the registration");
    gitOut(repo, "push", "-q");
    // The work was already done.
    const already = {
      ...PLAN,
      task: "Confirm widget() returns 1.",
      steps: [
        {
          id: "widget",
          ask: "Confirm widget() returns 1.",
        },
      ],
    };
    const plan = await next(sessionsDir);
    assert.equal(await answerPlan(sessionsDir, plan.instruction?.seq ?? 0, already), EXIT_OK);
    const step = await next(sessionsDir);
    assert.equal(step.instruction?.step_id, "widget");
    return { repo, sessionsDir, seq: step.instruction?.seq ?? 0 };
  }

  it("closes without a verification round, a stop or a run of record, and says it changed nothing", async () => {
    const { repo, sessionsDir, seq } = await atTheStep();
    assert.equal((await answerStep(sessionsDir, seq, "widget")).code, EXIT_OK);
    // Tracked and changed since HEAD: the plan's declaration rewrote them.
    const tracked = gitOut(repo, "status", "--porcelain", "--", "docs/sessions");
    assert.match(tracked, /^ M docs\/sessions\/activity-log\.json$/m);
    assert.match(tracked, /^ M docs\/sessions\/project-work-plan\.md$/m);

    let instruction: DriverInstruction | null = null;
    let err = "";
    for (let call = 0; call < 10 && instruction?.kind !== "done"; call += 1) {
      await settleJobs();
      ({ instruction, err } = await next(sessionsDir));
    }
    assert.equal(instruction?.kind, "done", err);
    const run = readRun(repo, 1);
    assert.equal(run?.phase, "complete");
    assert.equal(run?.stop, null);
    assert.deepEqual(run?.stop_history ?? [], []);
    const jobs = readdirSync(join(repo, ".dabbler", "runs", "s1", "driver", "jobs"));
    assert.deepEqual(
      jobs.filter((name) => !name.startsWith("close")),
      [],
      "the close is the only framework job",
    );
    assert.deepEqual(readRounds(repo, 1), []);
    const sessions = readSessionState(sessionsDir)?.["sessions"] as Record<string, unknown>[];
    const record = sessions.find((row) => row["number"] === 1);
    assert.equal(record?.["status"], "complete");
    assert.equal(record?.["noChange"], true);
  });

  it("stops for the person where its steps were blocked, and asks them again when carried on", async () => {
    const { repo, sessionsDir, seq } = await atTheStep();
    await capture(() =>
      Promise.resolve(report(sessionsDir, { seq, stepId: "widget", status: "blocked", testsRun: null, notes: "no database" })),
    );
    await next(sessionsDir);
    const stopped = readRun(repo, 1);
    assert.deepEqual([stopped?.stop?.kind, stopped?.stop?.step_id, stopped?.phase], ["blocked", "widget", "work"]);
    const again = await next(sessionsDir);
    assert.equal(again.instruction?.step_id, "widget", again.err);
    assert.equal(readRun(repo, 1)?.stop, null);
  });
});

describe("a red run of record, fixed, verified again, then run again", () => {
  it("judges the fix before the suite runs again, and in that order: a second round, the suite", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED, VERIFIED]);
    await capture(() =>
      Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })),
    );
    const plan = await next(sessionsDir);
    assert.equal(await answerPlan(sessionsDir, plan.instruction?.seq ?? 0, PLAN), EXIT_OK);
    const step = await next(sessionsDir);
    assert.equal(step.instruction?.step_id, "widget");

    // The step is done and its own check passes -- the widget returns 2 --
    // and the suite is red, which only the run of record can see.
    writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2  # broken\n", "utf8");
    assert.equal(
      (await answerStep(sessionsDir, step.instruction?.seq ?? 0, "widget")).code,
      EXIT_OK,
    );

    // What the record says happened, in the order it happened. Read after
    // every call rather than from timestamps, because the order IS the
    // assertion: a fix judged after the suite re-ran would still leave the
    // same records, in a different order.
    const milestones: string[] = [];
    const observe = (): void => {
      const rounds = readRounds(repo, 1).length;
      const unit = readRecords(repo).filter((row) => row.suite === "unit" && row.stage === "final-full");
      const mark = (milestone: string): void => {
        if (!milestones.includes(milestone)) milestones.push(milestone);
      };
      if (rounds >= 1) mark("round 1 recorded");
      if (unit.some((row) => row.outcome !== "passed")) mark("run of record red");
      if (rounds >= 2) mark("round 2 recorded");
      if (unit.some((row) => row.outcome === "passed")) mark("run of record green");
    };
    const walk = async (
      until: (instruction: DriverInstruction) => boolean,
    ): Promise<DriverInstruction | null> => {
      const deadline = Date.now() + 180_000;
      for (;;) {
        const move = await next(sessionsDir);
        observe();
        const instruction = move.instruction;
        if (instruction === null) {
          // The reason is on stderr and in the jobs' own logs; both are the message.
          const jobsDir = join(repo, ".dabbler", "runs", "s1", "driver", "jobs");
          const logs = existsSync(jobsDir)
            ? readdirSync(jobsDir)
                .filter((name) => name.endsWith(".log"))
                .map((name) => `--- ${name}\n${readFileSync(join(jobsDir, name), "utf8").split("\n").slice(-12).join("\n")}`)
                .join("\n")
            : "";
          assert.fail(`next printed no instruction (exit ${move.code}); stderr:\n${move.err}\n${logs}`);
        }
        if (until(instruction)) return instruction;
        if (instruction.kind !== "wait") {
          assert.fail(`the framework asked for ${instruction.kind} ${String(instruction.step_id)}`);
        }
        if (Date.now() > deadline) assert.fail("the framework's own jobs never finished");
        await settleJobs();
      }
    };

    // --- verification passes, the run of record fails, the fix is asked ------
    const fix = await walk((instruction) => instruction.kind === "step");
    assert.equal(fix?.step_id, "fix-run-of-record");
    milestones.push("fix asked");
    const waiting = readRun(repo, 1);
    assert.equal(waiting?.phase, "run-of-record");
    assert.equal(waiting?.pending_step?.id, "fix-run-of-record");
    assert.equal(waiting?.pending_step?.then, "preverify");

    // --- the fix, reported; the resuming call judges it first ----------------
    writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n", "utf8");
    assert.equal(
      (await answerStep(sessionsDir, fix?.seq ?? 0, "fix-run-of-record")).code,
      EXIT_OK,
    );
    const judged = await next(sessionsDir);
    observe();
    // Accepted: the step is off the run, the phase is the one it named --
    // and the same call has gone on through it to start the second round,
    // not the suite.
    const accepted = readRun(repo, 1);
    assert.equal(accepted?.pending_step, null);
    assert.equal(accepted?.phase, "verify");
    assert.equal(judged.instruction?.kind, "wait");
    assert.equal(accepted?.job?.name, "verification");

    // --- round two, the suite green, the close -------------------------------
    const done = await walk((instruction) => instruction.kind === "done");
    assert.equal(done?.kind, "done");
    milestones.push("done");
    assert.deepEqual(milestones, [
      "round 1 recorded",
      "run of record red",
      "fix asked",
      "round 2 recorded",
      "run of record green",
      "done",
    ]);
    assert.equal(readRounds(repo, 1).length, 2);
    for (const suite of ["unit", "integration"]) {
      assert.ok(
        readRecords(repo).some(
          (row) => row.suite === suite && row.stage === "final-full" && row.outcome === "passed",
        ),
        `no green final-full record for ${suite}`,
      );
    }
    assert.doesNotMatch(readFileSync(join(repo, "src", "widget.py"), "utf8"), /broken/);
    assert.equal(gitOut(repo, "status", "--porcelain").trim(), "");
    const state = readSessionState(sessionsDir);
    const session = ((state?.["sessions"] ?? []) as Array<Record<string, unknown>>).find(
      (row) => row["number"] === 1,
    );
    assert.equal(session?.["status"], "complete");
    assert.equal(session?.["verificationVerdict"], "VERIFIED");
  });

  it("answered with no change, over a suite red once and green after, runs the suite again and opens no second round", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    // Red the first time it runs and green after: a flaky test, which no
    // change to the session's work can fix. The marker is ignored, so the
    // tree does not move when it is written.
    const repo = makeRepo(
      {
        ...SEED,
        "tests/flaky.mjs":
          "import { existsSync, mkdirSync, writeFileSync } from 'node:fs';\n" +
          "if (existsSync('.dabbler/flaky-once')) process.exit(0);\n" +
          "mkdirSync('.dabbler', { recursive: true });\n" +
          "writeFileSync('.dabbler/flaky-once', '');\n" +
          "process.exit(1);\n",
      },
      { origin: true },
    );
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED, VERIFIED], {
      ...TESTING,
      suites: TESTING.suites.map((suite) =>
        suite.name === "unit" ? { ...suite, command: "node tests/flaky.mjs" } : suite,
      ),
    });
    await capture(() =>
      Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })),
    );
    const plan = await next(sessionsDir);
    assert.equal(await answerPlan(sessionsDir, plan.instruction?.seq ?? 0, PLAN), EXIT_OK);
    const step = await next(sessionsDir);
    writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n", "utf8");
    assert.equal(
      (await answerStep(sessionsDir, step.instruction?.seq ?? 0, "widget")).code,
      EXIT_OK,
    );

    const unitRuns = (): number =>
      readRecords(repo).filter((row) => row.suite === "unit" && row.stage === "final-full").length;
    const walk = async (until: (instruction: DriverInstruction) => boolean): Promise<DriverInstruction> => {
      const deadline = Date.now() + 180_000;
      for (;;) {
        const move = await next(sessionsDir);
        const instruction = move.instruction;
        if (instruction === null) assert.fail(`next printed no instruction (exit ${move.code}); stderr:\n${move.err}`);
        if (until(instruction)) return instruction;
        if (instruction.kind !== "wait") assert.fail(`the framework asked for ${instruction.kind} ${String(instruction.step_id)}`);
        if (Date.now() > deadline) assert.fail("the framework's own jobs never finished");
        await settleJobs();
      }
    };

    const fix = await walk((instruction) => instruction.kind === "step");
    assert.equal(fix.step_id, "fix-run-of-record");
    assert.equal(readRounds(repo, 1).length, 1);
    assert.equal(unitRuns(), 1);

    // Answered with nothing changed.
    assert.equal((await answerStep(sessionsDir, fix.seq, "fix-run-of-record")).code, EXIT_OK);
    const done = await walk((instruction) => instruction.kind === "done");
    assert.equal(done.kind, "done");
    // Nothing for a round to review: the suite ran again, and green, with no
    // second round. Before, an unchanged tree opened round 2 anyway.
    assert.equal(readRounds(repo, 1).length, 1);
    assert.equal(unitRuns(), 2);
  });
});

describe("a session paused, then moving again", () => {
  it("says progress resumed once, and only once the phase has moved past the pause", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);
    await capture(() =>
      Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })),
    );

    // --- three refused plans stop the loop -----------------------------------
    // Asking again with no answer written is no refusal: the same instruction
    // is handed out. Each plan the judge refuses is one, and the third stops
    // the session.
    let asked = await next(sessionsDir);
    assert.equal(asked.instruction?.step_id, "plan");
    assert.equal((await next(sessionsDir)).instruction?.seq, asked.instruction?.seq);
    const refused = { ...PLAN, hold_release: "later" };
    for (let refusal = 0; refusal < 3; refusal += 1) {
      assert.equal(await answerPlan(sessionsDir, asked.instruction?.seq ?? 0, refused), EXIT_OK, asked.err);
      asked = await next(sessionsDir);
    }
    assert.equal(asked.instruction, null, "a stop prints no instruction");
    const paused = readRun(repo, 1)?.stop;
    assert.equal(paused?.kind, "rejected-thrice");
    // The record keeps its vocabulary; the person is told it is paused, that
    // this command has ended, that the session has not, and who acts next.
    assert.match(asked.err, /Session 001 paused \(rejected-thrice\) in phase 'plan'/);
    assert.match(asked.err, /has ended; session 001 remains in flight/);
    assert.match(asked.err, /Next: /);
    assert.doesNotMatch(asked.err, /STOPPED|progress-resumed/);

    // --- the next call resumes it, and says nothing green yet -----------------
    // The stop is cleared by the resume itself, which is not progress: the
    // plan is merely asked again.
    const again = await next(sessionsDir);
    assert.equal(again.instruction?.step_id, "plan");
    assert.equal(readRun(repo, 1)?.stop, null);
    assert.match(again.err, /run-resumed .*after=rejected-thrice/);
    assert.doesNotMatch(again.err, /progress-resumed/);

    // --- a plan accepted moves the phase, and THAT is progress resumed --------
    assert.equal(await answerPlan(sessionsDir, again.instruction?.seq ?? 0, PLAN), EXIT_OK);
    const moved = await next(sessionsDir);
    assert.equal(readRun(repo, 1)?.phase, "work");
    const said = moved.err.match(/progress-resumed[^\n]*/g) ?? [];
    assert.equal(said.length, 1, moved.err);
    assert.match(said[0] ?? "", /past=rejected-thrice/);
    assert.match(said[0] ?? "", /from=plan/);
    const supervision = readFileSync(
      join(repo, ".dabbler", "runs", "s1", "driver", "supervision.jsonl"),
      "utf8",
    )
      .split("\n")
      .filter((line) => line.trim() !== "")
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    assert.equal(supervision.filter((row) => row["event"] === "progress-resumed").length, 1);
  });
});

describe("a second driver taking the lease mid-run", () => {
  it("stops the stale one before it advances the run, and says which epoch lost", async () => {
    // Two drivers wrote one run on 2026-09-02 and phases were skipped
    // silently. The fence is inside `save()`, so proving it means DRIVING a
    // session whose lease moves under it: the scripted engine stands in for
    // the second driver, taking the lease through the sanctioned writer
    // while the first is mid-invocation. Nothing here hand-edits the record.
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);

    let stolenFrom: number | null = null;
    // The run exactly as the holder left it. Everything the losing driver
    // could advance -- the phase, the seq, the invocation count, the
    // accepted steps, the baseline -- is in here, so comparing the whole
    // record is the strongest form of "it wrote nothing".
    let held: Record<string, unknown> | null = null;
    const thief: Engine = {
      name: "lease-thief",
      invoke: (invocation) => {
        // The engine is called inside the driver's own lifetime, which is
        // the only place a save can go stale.
        const run = readRun(repo, 1);
        if (stolenFrom === null && run !== null) {
          stolenFrom = run.lease_epoch ?? 1;
          held = writeRun(repo, 1, {
            ...run,
            lease_epoch: stolenFrom + 5,
          }) as unknown as Record<string, unknown>;
        }
        invocation.emit("scripted: the lease moved");
        return Promise.resolve({ exitCode: 0 });
      },
    };

    const driven = await capture(() =>
      driveSession(sessionsDir, {
        engine: "claude-code",
        provider: "anthropic",
        adapter: thief,
        maxInvocations: 2,
      }),
    ).then(
      () => null,
      (error: unknown) => error,
    );

    assert.notEqual(stolenFrom, null, "the engine never got to take the lease");
    const taken = stolenFrom as unknown as number;
    // The stale driver does not carry on: it ends where the fence is, with
    // both epochs in the words.
    assert.match(
      String(driven),
      new RegExp(
        `another driver holds the lease \\(epoch ${taken + 5}; this process took ${taken}\\)`,
      ),
    );
    assert.equal((driven as { kind?: string }).kind, "interrupted");

    // And it advanced NOTHING. Not the epoch alone: the record on disk is
    // the one the holder wrote, field for field. A save that preserved the
    // winner's epoch while flushing the loser's phase, seq, invocation
    // count or accepted steps is the same incident wearing a different
    // field, and this is what refuses it.
    assert.deepEqual(readRun(repo, 1), held);
    const record = readRun(repo, 1) as unknown as Record<string, unknown>;
    const holder = held as unknown as Record<string, unknown>;
    for (const field of [
      "phase",
      "seq",
      "invocations",
      "accepted_steps",
      "baseline_tree",
      "lease_epoch",
      "updated_at",
      "stop",
    ]) {
      assert.deepEqual(record[field], holder[field], field);
    }

    // And the refusal is a supervision event before it is a stop, so the
    // record says which epoch lost.
    const supervision = readFileSync(
      join(repo, ".dabbler", "runs", "s1", "driver", "supervision.jsonl"),
      "utf8",
    )
      .split("\n")
      .filter((line) => line.trim() !== "")
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    const refused = supervision.find((row) => row["event"] === "stale-save-refused");
    assert.ok(refused, "no stale-save-refused row was written");
    assert.equal(refused?.["my_epoch"], stolenFrom);
    assert.equal(refused?.["disk_epoch"], (stolenFrom as unknown as number) + 5);
  });
});

describe("a session cancelled underneath its loop", () => {
  it("ends the loop with a done that says so, records no stop, and commits nothing of the session's", async () => {
    // A beta session of 2026-09-20: the session was cancelled from another
    // process, the loop never read the ledger again, and it waited on a
    // session that no longer existed -- or, cancelled during a framework
    // phase, went on to commit and push its work. The scripted engine stands
    // in for the person: it changes a file, then cancels through the verb.
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);
    const headBefore = gitOut(repo, "rev-parse", "HEAD").trim();

    let cancelled = false;
    const person: Engine = {
      name: "cancelling-person",
      invoke: (invocation) => {
        if (!cancelled) {
          cancelled = true;
          writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n", "utf8");
          // Written into the drive's own capture: one buffer, one verb at a time.
          assert.equal(cancel(sessionsDir, 1, { reason: "wrong repository", force: true, engine: false }), 0);
        }
        invocation.emit("scripted: the session was cancelled");
        return Promise.resolve({ exitCode: 0 });
      },
    };

    const driven = await capture(() =>
      driveSession(sessionsDir, { engine: "claude-code", provider: "anthropic", adapter: person, maxInvocations: 4 }),
    );
    assert.equal(driven.value, 0, driven.stderr);
    // What the cancel left is said where the person who cancelled is looking.
    assert.match(driven.stderr, /left uncommitted, exactly as it was: src\/widget\.py/);
    assert.match(driven.stdout, /was cancelled while this loop was driving it \(wrong repository\)/);

    const instruction = JSON.parse(
      readFileSync(join(repo, ".dabbler", "runs", "s1", "driver", "instruction.json"), "utf8"),
    ) as { kind: string; ask: string };
    assert.equal(instruction.kind, "done");
    assert.match(instruction.ask, /was cancelled by a person, who said: wrong repository/);
    assert.match(instruction.ask, /start no waiter/);
    // Not a stop: nothing offers a way on, and no waiter revives a loop over it.
    assert.equal(readRun(repo, 1)?.stop ?? null, null);
    // Only the cancellation's own record and its page were committed; the
    // work is where it was.
    const log = gitOut(repo, "log", "--format=%s", headBefore + "..HEAD").trim();
    assert.equal(log, "Transcript for session 001\nCancel session 1 of sessions");
    assert.match(gitOut(repo, "status", "--porcelain"), / M src\/widget\.py/);
  });

  it("ends a mailbox loop that is waiting for an answer nobody will write", async () => {
    // The mailbox looks only for an answer file. The second beta failure's
    // likeliest shape: the session is gone, the loop's heartbeat is live, and
    // it waits for ever. Here the wait is the real one -- `mailboxEngine`,
    // answered by nothing -- and what ends it is the driver's own poll
    // reading the ledger, not an answer and not a timeout.
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);
    const headBefore = gitOut(repo, "rev-parse", "HEAD").trim();

    // Asked until the loop has something to wait on: a slow machine may not have registered the session yet.
    const person = setInterval(() => {
      if (readInstruction(repo, 1) === null) return;
      clearInterval(person);
      cancel(sessionsDir, 1, { reason: "the operator changed their mind", force: true, engine: false });
    }, 400);
    const started = Date.now();
    const driven = await capture(() =>
      driveSession(sessionsDir, {
        engine: "claude-code",
        provider: "anthropic",
        adapter: mailboxEngine(() => false, 20),
      }),
    );
    clearInterval(person);
    assert.equal(driven.value, 0, driven.stderr);
    assert.ok(Date.now() - started < 30_000, "the loop went on waiting");
    const instruction = JSON.parse(
      readFileSync(join(repo, ".dabbler", "runs", "s1", "driver", "instruction.json"), "utf8"),
    ) as { kind: string; ask: string };
    assert.equal(instruction.kind, "done");
    assert.match(instruction.ask, /was cancelled by a person, who said: the operator changed their mind/);
    assert.equal(readRun(repo, 1)?.stop ?? null, null);
    assert.equal(
      gitOut(repo, "log", "--format=%s", headBefore + "..HEAD").trim(),
      "Transcript for session 001\nCancel session 1 of sessions",
    );
  });

  it("ends the job when a person stops the session while one is running", async () => {
    // Stop Session is a person asking for the machine back. The pull
    // honours a stop inside `longWork`; under the mailbox it used to wait
    // for the phase boundary -- which is the end of the very job being
    // asked to end, and a verification round or a whole suite is minutes.
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);

    let stepped = false;
    const author: Engine = {
      name: "scripted-author",
      invoke: (invocation) => {
        const seq = invocation.instruction.seq;
        if (invocation.instruction.step_id === "plan") {
          const path = join(tempDir("answer-"), "answer.json");
          writeFileSync(path, JSON.stringify(PLAN), "utf8");
          // Written into the drive's own capture: one buffer, one verb at a time.
          assert.equal(report(sessionsDir, { seq, answerFile: path }), EXIT_OK);
        } else {
          writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n", "utf8");
          assert.equal(
            report(sessionsDir, {
              seq,
              stepId: "widget",
              status: "done",
              testsRun: null,
              notes: "walked",
            }),
            EXIT_OK,
          );
          stepped = true;
        }
        invocation.emit("scripted: answered");
        return Promise.resolve({ exitCode: 0 });
      },
    };

    // The person, once the framework's own work has started: the step is
    // answered, so the loop is inside a job and no instruction is owed.
    const asking = setInterval(() => {
      if (!stepped || !readRun(repo, 1)?.job) return;
      clearInterval(asking);
      interrupt(sessionsDir, { reason: "I need the machine back", stop: true });
    }, 25);

    // A real child: what the stop ends is the job's own process.
    restoreJobs();
    let driven;
    try {
      driven = await capture(() =>
        driveSession(sessionsDir, {
          engine: "claude-code",
          provider: "anthropic",
          adapter: author,
          maxInvocations: 6,
        }),
      );
    } finally {
      restoreJobs = useInProcessJobs();
      clearInterval(asking);
    }

    // The stop is recorded with the person's reason, and the job the loop
    // was waiting on is not left running behind it.
    const run = readRun(repo, 1);
    assert.equal(run?.stop?.kind, "interrupted", driven.stderr);
    assert.match(String(run?.stop?.reason), /I need the machine back/);
    assert.equal(run?.job ?? null, null);
    // And the session stays in flight, which is what Resume comes back to.
    assert.equal(run?.phase === "complete", false);
  });

  it("ends a mailbox loop whose lease another loop has taken, and writes nothing over it", async () => {
    // Two loops drove one session for five hours in the second beta test:
    // epoch 6 went on waiting on an instruction epoch 7 had replaced, each
    // logging its own overdue on its own clock. A loop learns it lost the
    // lease in `save()`, and a loop waiting on an answer never saves -- so
    // the poll that watches for a cancellation reads the lease too.
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);

    const headBefore = gitOut(repo, "rev-parse", "HEAD").trim();
    // The other loop: it takes the lease while this one waits for an answer.
    let taken: number | null = null;
    const other = setInterval(() => {
      const run = readRun(repo, 1);
      if (run === null || readInstruction(repo, 1) === null) return;
      clearInterval(other);
      taken = (run.lease_epoch ?? 1) + 5;
      writeRun(repo, 1, { ...run, lease_epoch: taken });
    }, 400);
    const started = Date.now();
    const driven = await capture(() =>
      driveSession(sessionsDir, {
        engine: "claude-code",
        provider: "anthropic",
        adapter: mailboxEngine(() => false, 20),
      }),
    );
    clearInterval(other);
    assert.ok(Date.now() - started < 30_000, "the loop went on waiting");
    assert.match(driven.stderr, /this loop has stood down/);
    assert.match(driven.stderr, /another driver holds the lease/);
    // Nothing is written over the loop that holds it: no stop, and the
    // epoch on disk is still the one the other loop took.
    const after = readRun(repo, 1);
    assert.equal(after?.stop ?? null, null);
    assert.equal(after?.lease_epoch, taken);
    assert.equal(gitOut(repo, "log", "--format=%s", headBefore + "..HEAD").trim(), "");
  });
});

describe("what actually answered, on the run's own record", () => {
  it("records the model the engine named, and records an alias as a resolution", async () => {
    // The question is whether the model an operator picked is the model that
    // ran, and it is answered from what the ENGINE said about itself. The
    // alias case is the trap: `--model haiku` comes back
    // `claude-haiku-4-5-20251001`, and a string comparison calls the most
    // routine thing a CLI does a substitution.
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);

    const answered: Engine = {
      name: "claude-code",
      invoke: (invocation) => {
        invocation.emit("scripted: answered");
        return Promise.resolve({
          exitCode: 0,
          servedModel: {
            id: "claude-haiku-4-5-20251001",
            canonical: "claude-haiku-4-5",
            named: ["claude-haiku-4-5-20251001"],
          },
        });
      },
    };

    await capture(() =>
      driveSession(sessionsDir, {
        engine: "claude-code",
        provider: "anthropic",
        model: "haiku",
        adapter: answered,
        maxInvocations: 1,
      }),
    );

    const evidence = (readRun(repo, 1) as unknown as {
      model_evidence?: Array<Record<string, unknown>>;
    } | null)?.model_evidence;
    assert.ok(evidence && evidence.length > 0, "no model evidence was recorded");
    const first = evidence[0] as Record<string, unknown>;
    assert.equal(first["invocation"], 1);
    assert.equal(first["requested"], "haiku");
    assert.equal(first["served"], "claude-haiku-4-5-20251001");
    assert.equal(first["canonical"], "claude-haiku-4-5");
    // Not a substitution: the CLI resolved its own name. Not honoured
    // either: an alias names no specific model to have been honoured.
    assert.equal(first["fidelity"], "not-known");
  });

  it("records an engine that said nothing as having said nothing, never as agreement", async () => {
    // The Copilot seat is the live case: it reports no conversation id, so
    // its own events file cannot be tied to the invocation this process just
    // made -- and the newest file on disk is the wrong one whenever two
    // sessions run. Its shape therefore states nothing, which is what is
    // driven here. (The seat itself is not driven: a seat identity resolves
    // through this machine's catalog, and seeding one would be arranging a
    // seat to prove a rule that is not about seats.)
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);

    const silent: Engine = {
      name: "claude-code",
      invoke: () => Promise.resolve({ exitCode: 0 }),
    };

    const run = await capture(() =>
      driveSession(sessionsDir, {
        engine: "claude-code",
        provider: "anthropic",
        model: "claude-opus-5",
        adapter: silent,
        maxInvocations: 1,
      }),
    );

    const evidence = (readRun(repo, 1) as unknown as {
      model_evidence?: Array<Record<string, unknown>>;
    } | null)?.model_evidence;
    assert.ok(evidence && evidence.length > 0, `no model evidence: ${run.stderr}${run.stdout}`);
    const first = evidence[0] as Record<string, unknown>;
    assert.equal(first["requested"], "claude-opus-5");
    assert.equal(first["served"], null);
    assert.equal(first["fidelity"], "not-known");
    assert.match(String(first["note"]), /states no model/);
    // And nothing claims it was an echo that agreed: `evidence` is absent
    // rather than "served", because there was no statement to grade.
    assert.equal(first["evidence"], undefined);
  });
});

describe("an engine that refuses the model it was given", () => {
  it("stops the run on the refusal, whatever the exit code said", async () => {
    // `claude` prints `[claude-code:unrecognized_model]` on stderr, answers
    // with an ordinary message explaining the problem, and EXITS 0 -- its
    // own `result` event even carries `subtype: "success"` beside
    // `is_error: true`. So every status a driver could read says the run
    // went fine, and a driver that read one would carry on into a session
    // authored by whatever the CLI fell back to: a model the operator did
    // not choose, on a ledger naming the one they did.
    //
    // The adapter here is the measured outcome and nothing more -- exit 0,
    // a refusal reported. What is under test is what the LOOP does with it.
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);

    let invoked = 0;
    const refuses: Engine = {
      // Named as the engine, because `builtInEngine` names an adapter after
      // the engine it is: the stop says what refused, in the words a person
      // would read in production.
      name: "claude-code",
      invoke: (invocation) => {
        invoked += 1;
        invocation.emit("stderr: [claude-code:unrecognized_model] {\"model\":\"claude-not-a-model\"}");
        return Promise.resolve({ exitCode: 0, refusedModel: "claude-not-a-model" });
      },
    };

    const driven = await capture(() =>
      driveSession(sessionsDir, {
        engine: "claude-code",
        provider: "anthropic",
        adapter: refuses,
        maxInvocations: 3,
      }),
    );

    // Once, and then stopped. A loop that read exit 0 as an answer would
    // have spent the whole invocation budget on a CLI doing no work.
    assert.equal(invoked, 1);
    assert.notEqual(driven.value, 0);
    const stop = (readRun(repo, 1) as unknown as {
      stop?: { kind?: string; reason?: string };
    } | null)?.stop;
    assert.ok(stop, "the run recorded no stop");
    assert.equal(stop?.kind, "engine");
    // The three things a stop has to say to be actionable: what refused,
    // which model, and the command that changes it.
    assert.match(String(stop?.reason), /claude-code refused the model/);
    assert.match(String(stop?.reason), /claude-not-a-model/);
    assert.match(String(stop?.reason), /dabbler configure --authoring-model/);
    // And why an exit code was not enough, so the next reader does not go
    // looking for a failure the status never reported.
    assert.match(String(stop?.reason), /its own bundled catalog/);
  });
});

describe("a session with no suite declared", () => {
  it("says so on the run of record, rather than leaving a gate's dash to be read as green", async () => {
    // The sample's first session closed VERIFIED with `test_run_fresh (N/A)`
    // and nothing in the record saying the suite was absent rather than
    // green. The phase says why it ran nothing, in its own log.
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED], { suites: [] });
    assert.equal(
      (await capture(() =>
        Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })),
      )).value,
      EXIT_OK,
    );
    const plan = await next(sessionsDir);
    assert.equal(await answerPlan(sessionsDir, plan.instruction?.seq ?? 0, PLAN), EXIT_OK);
    const step = await next(sessionsDir);
    assert.equal(step.instruction?.step_id, "widget");
    writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n", "utf8");
    assert.equal(
      (await answerStep(sessionsDir, step.instruction?.seq ?? 0, "widget")).code,
      EXIT_OK,
    );
    const said: string[] = [];
    const deadline = Date.now() + 180_000;
    for (;;) {
      const move = await next(sessionsDir);
      said.push(move.err);
      if (move.instruction === null || move.instruction.kind === "done") break;
      assert.equal(move.instruction.kind, "wait", said.join("\n"));
      if (Date.now() > deadline) assert.fail("the framework's own jobs never finished");
      await settleJobs();
    }
    assert.match(said.join("\n"), /run-of-record-none reason=no suite is declared, so none ran/);
  });

  it("asks no plan for a suite in a repository holding only an empty solution", async () => {
    // GitHub issue 15: Visual Studio's `<Solution />` asked session 1 for a
    // suite its own section forbids.
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo({ ...SEED, "App.slnx": "<Solution />\n" }, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED], { suites: [] });
    await capture(() =>
      Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })),
    );
    const plan = await next(sessionsDir);
    assert.equal(plan.instruction?.step_id, "plan", plan.err);
    assert.doesNotMatch(String(plan.instruction?.ask), /declares no test suite/);
  });

  it("stops a repository that builds code at the run of record, before the land, and the declared suite closes it", async () => {
    // A .NET project and no suite used to land and push, then refuse at the
    // close on test_run_fresh with nothing left that kept the tree verified.
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(
      { ...SEED, "App.csproj": '<Project Sdk="Microsoft.NET.Sdk"></Project>\n' },
      { origin: true },
    );
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED, VERIFIED], { suites: [] });
    await capture(() =>
      Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })),
    );
    const plan = await next(sessionsDir);
    // The plan is told first, while a step can still declare the suite.
    assert.match(String(plan.instruction?.ask), /builds dotnet code and dabbler\.yaml declares no test suite/);
    assert.match(String(plan.instruction?.ask), /is `expensive: true`/);
    assert.equal(await answerPlan(sessionsDir, plan.instruction?.seq ?? 0, PLAN), EXIT_OK);
    const step = await next(sessionsDir);
    writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n", "utf8");
    assert.equal((await answerStep(sessionsDir, step.instruction?.seq ?? 0, "widget")).code, EXIT_OK);
    const head = gitOut(repo, "rev-parse", "HEAD").trim();

    const walk = async (kind: DriverInstruction["kind"]): Promise<DriverInstruction> => {
      const deadline = Date.now() + 180_000;
      for (;;) {
        const move = await next(sessionsDir);
        if (move.instruction?.kind === kind) return move.instruction;
        assert.equal(move.instruction?.kind, "wait", move.err);
        if (Date.now() > deadline) assert.fail("the framework's own jobs never finished");
        await settleJobs();
      }
    };

    // --- the stop: the gate's own words, and nothing landed -----------------
    const fix = await walk("step");
    assert.equal(fix.step_id, "fix-run-of-record");
    const refusal = judgeSuiteDeclaration({ suites: [], errors: [], ok: true }, ["dotnet"]);
    assert.ok(String(fix.ask).includes(String(refusal?.[1])), String(fix.ask));
    const waiting = readRun(repo, 1);
    assert.equal(waiting?.phase, "run-of-record");
    assert.equal(waiting?.pending_step?.then, "preverify");
    assert.equal(gitOut(repo, "rev-parse", "HEAD").trim(), head);

    // --- the suite declared in the fix; verified again, run, closed ----------
    writeFileSync(
      join(repo, "dabbler.yaml"),
      JSON.stringify({ schema_version: 1, testing: { suites: [TESTING.suites[0]] } }) + "\n",
      "utf8",
    );
    // A test's config file replaces every layer, dabbler.yaml among them, so
    // the declaration the fix wrote is handed to the router the same way.
    configure([VERIFIED, VERIFIED], { suites: [TESTING.suites[0]] });
    assert.equal((await answerStep(sessionsDir, fix.seq, "fix-run-of-record")).code, EXIT_OK);
    await walk("done");
    assert.equal(readRounds(repo, 1).length, 2);
    assert.ok(
      readRecords(repo).some((row) => row.suite === "unit" && row.stage === "final-full" && row.outcome === "passed"),
      "no green final-full record for the declared suite",
    );
  });
});

describe("one loop, and a suite a step declares while it runs", () => {
  it("runs the suite the step declared at the run of record, without asking for it again", async () => {
    // `session run --mailbox` is ONE driveSession for the whole session. A
    // test that builds a driver per move reloads the configuration on every
    // move, and so cannot see what one long-lived driver remembers.
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(
      { ...SEED, "App.csproj": '<Project Sdk="Microsoft.NET.Sdk"></Project>\n' },
      { origin: true },
    );
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED, VERIFIED], { suites: [] });
    const configPath = String(process.env[CONFIG_ENV_VAR]);

    const asked: string[] = [];
    const engine: Engine = {
      name: "claude-code",
      invoke: ({ instruction }) => {
        const stepId = String(instruction.step_id);
        asked.push(stepId);
        if (stepId === "plan") {
          const path = join(tempDir("answer-"), "answer.json");
          writeFileSync(path, JSON.stringify(PLAN), "utf8");
          report(sessionsDir, { seq: instruction.seq, answerFile: path });
        } else {
          writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n", "utf8");
          // The step declares the suite in the configuration the loop has
          // already loaded: no fresh driver, no second configure().
          const config = JSON.parse(readFileSync(configPath, "utf8")) as Record<string, unknown>;
          writeFileSync(
            configPath,
            JSON.stringify({ ...config, testing: { suites: [TESTING.suites[0]] } }),
            "utf8",
          );
          report(sessionsDir, {
            seq: instruction.seq,
            stepId,
            status: "done",
            testsRun: null,
            notes: "walked",
          });
        }
        return Promise.resolve({ exitCode: 0 });
      },
    };

    // Real jobs: the in-process starter runs a job only when a walkthrough
    // settles it, and nothing can while one driveSession call is in flight.
    restoreJobs();
    let drive;
    try {
      drive = await capture(() =>
        driveSession(sessionsDir, {
          engine: "claude-code",
          provider: "anthropic",
          adapter: engine,
          maxInvocations: 4,
        }),
      );
    } finally {
      restoreJobs = useInProcessJobs();
    }

    assert.ok(!asked.includes("fix-run-of-record"), `asked: ${asked.join(", ")}\n${drive.stderr}`);
    assert.equal(drive.value, EXIT_OK, drive.stderr);
    assert.ok(
      readRecords(repo).some((row) => row.suite === "unit" && row.stage === "final-full" && row.outcome === "passed"),
      "no green final-full record for the suite the step declared",
    );
  });

  it("asks for the steps as the author changed them while one was in hand, reworded or gone, and never refuses the old one", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);
    const change = (steps: unknown): void => {
      const path = join(tempDir("amend-"), "steps.json");
      writeFileSync(path, JSON.stringify(steps), "utf8");
      assert.equal(planAmend(sessionsDir, { remainingFile: path, reason: "it was wrong" }), EXIT_OK);
    };
    const asked: string[] = [];
    const engine: Engine = {
      name: "claude-code",
      invoke: ({ instruction }) => {
        const stepId = String(instruction.step_id);
        asked.push(`${instruction.kind}:${stepId}:${String(instruction.ask).split("\n")[0]}`);
        if (stepId === "plan") {
          const path = join(tempDir("answer-"), "answer.json");
          writeFileSync(path, JSON.stringify(PLAN), "utf8");
          report(sessionsDir, { seq: instruction.seq, answerFile: path });
        } else if (asked.length === 2) {
          change([{ id: "widget", ask: "Make it another way." }]);
        } else if (asked.length === 3) {
          change([{ id: "gadget", ask: "Make the gadget." }]);
        }
        return Promise.resolve({ exitCode: 0 });
      },
    };
    await capture(() =>
      driveSession(sessionsDir, { engine: "claude-code", provider: "anthropic", adapter: engine, maxInvocations: 4 }),
    );
    assert.deepEqual(asked.slice(1), [
      "step:widget:Make widget() return 2.",
      "step:widget:Make it another way.",
      "step:gadget:Make the gadget.",
    ]);
  });

  it("asks for a configuration a step broke to be repaired, again while it stays broken, then carries on from preverify", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED, VERIFIED], { suites: [TESTING.suites[0]] });
    const configPath = String(process.env[CONFIG_ENV_VAR]);
    const good = readFileSync(configPath, "utf8");

    const asked: string[] = [];
    let fix: { ask: string; then: unknown } | null = null;
    let askedAgain = "";
    const engine: Engine = {
      name: "claude-code",
      invoke: ({ instruction }) => {
        const stepId = String(instruction.step_id);
        asked.push(`${instruction.kind}:${stepId}`);
        if (stepId === "plan") {
          const path = join(tempDir("answer-"), "answer.json");
          writeFileSync(path, JSON.stringify(PLAN), "utf8");
          report(sessionsDir, { seq: instruction.seq, answerFile: path });
          return Promise.resolve({ exitCode: 0 });
        }
        if (stepId === "widget") {
          writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n", "utf8");
          writeFileSync(configPath, "{ this is not: [valid", "utf8");
        } else if (fix === null) {
          // The first repair parses, and still declares no suite that can run.
          fix = { ask: String(instruction.ask), then: readRun(repo, 1)?.pending_step?.then };
          const config = JSON.parse(good) as Record<string, unknown>;
          writeFileSync(configPath, JSON.stringify({ ...config, testing: { suites: [{ name: "unit" }] } }), "utf8");
        } else {
          askedAgain = String(instruction.ask);
          writeFileSync(configPath, good, "utf8");
        }
        report(sessionsDir, {
          seq: instruction.seq,
          stepId,
          status: "done",
          testsRun: null,
          notes: "walked",
        });
        return Promise.resolve({ exitCode: 0 });
      },
    };

    restoreJobs();
    let drive;
    try {
      drive = await capture(() =>
        driveSession(sessionsDir, {
          engine: "claude-code",
          provider: "anthropic",
          adapter: engine,
          maxInvocations: 5,
        }),
      );
    } finally {
      writeFileSync(configPath, good, "utf8");
      restoreJobs = useInProcessJobs();
    }

    assert.deepEqual(
      asked,
      ["step:plan", "step:widget", "step:fix-configuration", "step:fix-configuration"],
      drive.stderr,
    );
    const issued = fix as { ask: string; then: unknown } | null;
    assert.ok(String(issued?.ask).includes("does not parse"), String(issued?.ask));
    assert.ok(String(issued?.ask).includes(configPath), String(issued?.ask));
    assert.equal(issued?.then, "preverify");
    assert.match(askedAgain, /testing\.suites is malformed/);
    assert.equal(drive.value, EXIT_OK, drive.stderr);
    assert.ok(
      readRecords(repo).some((row) => row.suite === "unit" && row.stage === "final-full" && row.outcome === "passed"),
      "no green final-full record after the repair",
    );
  });
});


describe("a session rolled back to where it started", () => {
  /** Drive the session in flight from its first `next` to `done`, answering its one step. */
  async function driveToDone(repo: string, sessionsDir: string, sessionNumber: number, plan: unknown, work: string): Promise<void> {
    const planned = await next(sessionsDir);
    assert.equal(planned.instruction?.step_id, "plan", planned.err);
    assert.equal(await answerPlan(sessionsDir, planned.instruction?.seq ?? 0, plan), EXIT_OK);
    const step = await next(sessionsDir);
    assert.equal(step.instruction?.kind, "step", step.err);
    writeFileSync(join(repo, "src", "widget.py"), work, "utf8");
    assert.equal((await answerStep(sessionsDir, step.instruction?.seq ?? 0, String(step.instruction?.step_id))).code, EXIT_OK);
    const deadline = Date.now() + 180_000;
    for (;;) {
      const move = await next(sessionsDir);
      if (move.instruction?.kind === "done") break;
      assert.equal(move.instruction?.kind, "wait", `session ${sessionNumber}: ${move.err}`);
      if (Date.now() > deadline) assert.fail("the framework's own jobs never finished");
      await settleJobs();
    }
  }

  it("returns the tree and the ledger row to the start commit before the land, keeps what is ignored, and leaves a record the integrity axis accepts", async () => {
    // The recovery a cancel never was: session 1 has landed and closed, so
    // the ledger is committed with session 2 at not-started; session 2 is
    // in flight with a step's work in the tree. A hand `git checkout` of the
    // older ledger was refused as hand-edited every time (state-writes.jsonl
    // chains every sanctioned write), and the run record resumed the run.
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED, VERIFIED]);
    assert.equal((await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })))).value, EXIT_OK);
    await driveToDone(repo, sessionsDir, 1, PLAN, "def widget():\n    return 2\n");
    assert.equal(readSessionState(sessionsDir)?.["currentSession"], null);
    const anchor = gitOut(repo, "rev-parse", "HEAD").trim();
    assert.deepEqual(gitOut(repo, "log", "-2", "--format=%s").trim().split("\n"), [
      "Transcript for session 001",
      "Close session 1 of sessions",
    ]);

    // Session 2 in flight: planned, a step issued, the work in the tree, an
    // ignored file beside it, and a test run on the record.
    assert.equal((await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })))).value, EXIT_OK);
    const planned = await next(sessionsDir);
    assert.equal(await answerPlan(sessionsDir, planned.instruction?.seq ?? 0, {
      ...PLAN,
      session_number: 2,
      task: "Make widget() return 3.",
      steps: [{ ...PLAN.steps[0], ask: "Make widget() return 3." }],
    }), EXIT_OK);
    const step = await next(sessionsDir);
    assert.equal(step.instruction?.step_id, "widget", step.err);
    assert.equal(readRun(repo, 2)?.plan_head, anchor);
    writeFileSync(join(repo, "src", "widget.py"), WIDGET_V3, "utf8");
    writeFileSync(join(repo, "src", "extra.py"), "x = 1\n", "utf8");
    mkdirSync(join(repo, ".dabbler", "notes"), { recursive: true });
    writeFileSync(join(repo, ".dabbler", "notes", "scratch.txt"), "kept\n", "utf8");
    const before = readRecords(repo);
    assert.ok(before.length > 0 && before.every((row) => row.sessionNumber === 1));

    const engine = await capture(() => Promise.resolve(rollback(sessionsDir, { reason: "x", engine: true })));
    assert.notEqual(engine.value, EXIT_OK);
    assert.equal(readSessionState(sessionsDir)?.["currentSession"], 2);
    // The dry run says what would go -- nothing landed, two files in the tree -- and changes nothing.
    const dry = await capture(() => Promise.resolve(rollback(sessionsDir, { reason: "x", engine: false, dryRun: true })));
    assert.equal(dry.value, EXIT_OK, dry.stderr);
    const facts = JSON.parse(dry.stdout) as Record<string, unknown>;
    assert.equal(facts["session"], 2);
    assert.equal(facts["through"], 2);
    assert.equal(facts["commits"], 0);
    assert.equal(facts["uncommitted"], 2);
    assert.equal(facts["head"], anchor);
    assert.equal(readSessionState(sessionsDir)?.["currentSession"], 2);
    assert.equal(readFileSync(join(repo, "src", "widget.py"), "utf8"), WIDGET_V3);
    // A confirm bound to facts the repository has moved past is refused, and changes nothing.
    const stale = await capture(() =>
      Promise.resolve(rollback(sessionsDir, { reason: "x", engine: false, asOf: "0000000000000000000000000000000000000000" })),
    );
    assert.equal(stale.value, 3, stale.stderr);
    assert.match(stale.stderr, /the repository moved since the facts were read: HEAD was 000000000000, and is .{12}\. Ask again/);
    assert.equal(readSessionState(sessionsDir)?.["currentSession"], 2);
    assert.equal(readFileSync(join(repo, "src", "widget.py"), "utf8"), WIDGET_V3);
    const done = await capture(() =>
      Promise.resolve(rollback(sessionsDir, { reason: "the step plan guessed a package", engine: false, asOf: String(facts["head"]) })),
    );
    assert.equal(done.value, EXIT_OK, done.stderr);
    assert.match(done.stderr, /rollback: session 002 undone; the repository is back at .{12}, where session 002 started: the working tree was reset and the record pushed, discarding/);
    assert.match(done.stderr, /src\/extra\.py/);
    // Nothing is gone: the work no commit held is one commit on a safety branch.
    assert.match(done.stderr, /Uncommitted work \(2 file\(s\)\) is kept on branch dabbler\/rolled-back\/s2-/);
    const safety = gitOut(repo, "branch", "--list", "dabbler/rolled-back/s2-*").replace(/^\*?\s*/, "").trim();
    assert.ok(safety.startsWith("dabbler/rolled-back/s2-"), safety);
    assert.equal(gitOut(repo, "show", `${safety}:src/widget.py`).trim(), WIDGET_V3.trim());
    assert.equal(gitOut(repo, "show", `${safety}:src/extra.py`).trim(), "x = 1");

    // The tree: the work gone, the ignored file kept; the ledger: row 2 back
    // at not-started, nothing in flight, and the integrity axis content.
    assert.equal(readFileSync(join(repo, "src", "widget.py"), "utf8"), "def widget():\n    return 2\n");
    assert.equal(existsSync(join(repo, "src", "extra.py")), false);
    assert.equal(readFileSync(join(repo, ".dabbler", "notes", "scratch.txt"), "utf8"), "kept\n");
    const rows = readRawSessionState(sessionsDir)?.["sessions"] as Array<Record<string, unknown>>;
    assert.equal(rows[1]?.["status"], "not-started");
    assert.equal(rows[1]?.["cancelledReason"], undefined);
    assert.equal(readSessionState(sessionsDir)?.["currentSession"], null);
    assert.equal(detectOutOfBandWrite(sessionsDir, repo, { requireRecord: true }), null);
    // The framework's own records: the run moved aside, session 2's test
    // runs gone and session 1's kept, the rollback on the activity log and
    // in the work plan, and only those files committed.
    assert.equal(existsSync(join(repo, ".dabbler", "runs", "s2")), false);
    assert.ok(readdirSync(join(repo, ".dabbler", "superseded-runs")).some((name) => name.startsWith("s2-")));
    assert.deepEqual(readRecords(repo).map((row) => row.sessionNumber), before.map((row) => row.sessionNumber));
    assert.match(readFileSync(join(sessionsDir, "project-work-plan.md"), "utf8"), /\*\*Rolled back:\*\*\n\n- \d{4}-\d{2}-\d{2} — session 2 — the step plan guessed a package \(operator\)/);
    assert.equal(gitOut(repo, "log", "--format=%s", `${anchor}..HEAD`).trim(), "Roll back to the start of session 2 of sessions");
    // Nothing was reverted, and the record's commit is on origin all the same.
    assert.equal(gitOut(repo, "rev-parse", "origin/main").trim(), gitOut(repo, "rev-parse", "HEAD").trim());
    assert.equal(gitOut(repo, "status", "--porcelain").trim(), "");
    assert.equal(gitOut(repo, "diff", "--name-only", anchor, "HEAD").trim().split("\n").sort().join(","), "docs/sessions/activity-log.json,docs/sessions/project-work-plan.md");

    // And the same number starts afresh.
    const again = await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })));
    assert.equal(again.value, EXIT_OK, again.stderr);
    assert.equal(readSessionState(sessionsDir)?.["currentSession"], 2);
    assert.equal(readRun(repo, 2), null);
  });

  it("reverts every commit since the start after the land, pushes, and the same number starts afresh", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);
    const anchor = gitOut(repo, "rev-parse", "HEAD").trim();
    assert.equal((await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })))).value, EXIT_OK);
    const planned = await next(sessionsDir);
    assert.equal(await answerPlan(sessionsDir, planned.instruction?.seq ?? 0, PLAN), EXIT_OK);
    const step = await next(sessionsDir);
    assert.equal(step.instruction?.step_id, "widget", step.err);
    assert.equal(readRun(repo, 1)?.plan_head, anchor);
    // The land, as the framework makes it: the work and the ledger in one
    // commit, pushed. Two commits, because a re-land after a rewind is two.
    writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n", "utf8");
    git(repo, "add", "-A");
    git(repo, "commit", "-q", "-m", "Session 1: The widget");
    writeFileSync(join(repo, "src", "widget.py"), WIDGET_V3, "utf8");
    git(repo, "add", "-A");
    git(repo, "commit", "-q", "-m", "Session 1: The widget, again");
    git(repo, "push", "-q");
    const landed = gitOut(repo, "rev-parse", "HEAD").trim();

    const done = await capture(() => Promise.resolve(rollback(sessionsDir, { reason: "verification found the design wrong", engine: false })));
    assert.equal(done.value, EXIT_OK, done.stderr);
    assert.match(done.stderr, /2 commit\(s\) were reverted and pushed/);
    assert.deepEqual(gitOut(repo, "log", "--format=%s", `${landed}..HEAD`).trim().split("\n"), [
      "Roll back to the start of session 1 of sessions",
      "Undo everything since session 1 started",
    ]);
    const undo = gitOut(repo, "log", "-1", "--format=%b", "HEAD~1");
    assert.match(undo, /^- \w+ Session 1: The widget, again\n- \w+ Session 1: The widget\n/);
    assert.match(undo, /^Dabbler-Commit: framework$/m);
    // The tree the reverts leave is the start commit's, and it is on origin.
    assert.equal(gitOut(repo, "rev-parse", "HEAD~1^{tree}").trim(), gitOut(repo, "rev-parse", `${anchor}^{tree}`).trim());
    assert.equal(gitOut(repo, "rev-parse", "origin/main").trim(), gitOut(repo, "rev-parse", "HEAD").trim());
    assert.equal(readFileSync(join(repo, "src", "widget.py"), "utf8"), "def widget():\n    return 1\n");
    assert.equal(existsSync(join(repo, ".dabbler", "runs", "s1")), false);
    // No ledger was landed before session 1, so none is where it started.
    assert.equal(readRawSessionState(sessionsDir), null);
    assert.match(readFileSync(join(sessionsDir, "project-work-plan.md"), "utf8"), /### Session 1 — Session 1\n\n\*\*Rolled back:\*\*/);
    const again = await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })));
    assert.equal(again.value, EXIT_OK, again.stderr);
    assert.equal(readSessionState(sessionsDir)?.["currentSession"], 1);
  });

  it("rolls back to the start of a closed session while a later one is in flight, undoing both, and the closed number starts afresh", async () => {
    // The operator's case, 2026-10-05: a sample re-run from a chosen
    // session, or a problem that spans several. Session 1 has landed and
    // closed; session 2 is in flight with work in the tree. The rollback is
    // to the start of session 1, so session 2 goes with it.
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED, VERIFIED]);
    const seed = gitOut(repo, "rev-parse", "HEAD").trim();
    const rows = () => (readRawSessionState(sessionsDir)?.["sessions"] ?? null) as Array<Record<string, unknown>> | null;

    assert.equal((await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })))).value, EXIT_OK);
    // The anchor rides on the row from the start, before anything lands.
    assert.equal(rows()?.[0]?.["startCommit"], seed);
    await driveToDone(repo, sessionsDir, 1, PLAN, "def widget():\n    return 2\n");
    const closed = gitOut(repo, "rev-parse", "HEAD").trim();
    assert.equal(rows()?.[0]?.["status"], "complete");
    assert.equal(rows()?.[0]?.["startCommit"], seed);

    assert.equal((await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })))).value, EXIT_OK);
    assert.equal(rows()?.[1]?.["startCommit"], closed);
    const planned = await next(sessionsDir);
    assert.equal(await answerPlan(sessionsDir, planned.instruction?.seq ?? 0, { ...PLAN, session_number: 2, task: "Make widget() return 3." }), EXIT_OK);
    const step = await next(sessionsDir);
    assert.equal(step.instruction?.step_id, "widget", step.err);
    writeFileSync(join(repo, "src", "widget.py"), WIDGET_V3, "utf8");
    assert.ok(readRecords(repo).some((row) => row.sessionNumber === 1));

    // The facts a dialog states: two sessions, session 1's three commits --
    // land, close, transcript -- by one author, and the one file session 2
    // has in the tree.
    const dry = await capture(() => Promise.resolve(rollback(sessionsDir, { sessionNumber: 1, reason: "x", engine: false, dryRun: true })));
    assert.equal(dry.value, EXIT_OK, dry.stderr);
    const facts = JSON.parse(dry.stdout) as Record<string, unknown>;
    assert.equal(facts["through"], 2);
    assert.equal(facts["commits"], 3);
    assert.equal((facts["authors"] as string[]).length, 1);
    assert.match(String(facts["oldest"]), /^\d{4}-\d{2}-\d{2}T/);
    assert.equal(facts["uncommitted"], 1);

    const done = await capture(() =>
      Promise.resolve(rollback(sessionsDir, { sessionNumber: 1, reason: "the model was wrong from the first session", engine: false })),
    );
    assert.equal(done.value, EXIT_OK, done.stderr);
    assert.match(done.stderr, /rollback: sessions 001 to 002 undone; the repository is back at .{12}, where session 001 started: 3 commit\(s\) were reverted and pushed/);
    assert.match(done.stderr, /2 run record\(s\) moved aside/);

    // The reverts undo session 1's land, close and transcript and nothing
    // else; the tree they leave is the seed's, and origin has it.
    const log = gitOut(repo, "log", "--format=%s", `${closed}..HEAD`).trim().split("\n");
    assert.equal(log[0], "Roll back to the start of session 1 of sessions");
    assert.deepEqual(log.slice(1), ["Undo everything since session 1 started"]);
    assert.equal(gitOut(repo, "rev-parse", "HEAD~1^{tree}").trim(), gitOut(repo, "rev-parse", `${seed}^{tree}`).trim());
    assert.equal(gitOut(repo, "rev-parse", "origin/main").trim(), gitOut(repo, "rev-parse", "HEAD").trim());
    assert.equal(readFileSync(join(repo, "src", "widget.py"), "utf8"), "def widget():\n    return 1\n");
    // Where session 1 started there was no ledger yet, so there is none; the
    // framework's own records are gone with the sessions.
    assert.equal(rows(), null);
    assert.equal(existsSync(join(repo, ".dabbler", "runs", "s1")), false);
    assert.equal(existsSync(join(repo, ".dabbler", "runs", "s2")), false);
    const aside = readdirSync(join(repo, ".dabbler", "superseded-runs"));
    assert.ok(aside.some((name) => name.startsWith("s1-")) && aside.some((name) => name.startsWith("s2-")), aside.join(","));
    assert.deepEqual(readRecords(repo), []);
    assert.match(readFileSync(join(sessionsDir, "project-work-plan.md"), "utf8"), /\*\*Rolled back:\*\*\n\n- \d{4}-\d{2}-\d{2} — sessions 1 to 2 — the model was wrong from the first session \(operator\)/);
    assert.equal(gitOut(repo, "status", "--porcelain").trim(), "");

    // And session 1 starts afresh, on the commit the rollback left.
    const again = await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })));
    assert.equal(again.value, EXIT_OK, again.stderr);
    assert.equal(readSessionState(sessionsDir)?.["currentSession"], 1);
    assert.equal(rows()?.[0]?.["startCommit"], gitOut(repo, "rev-parse", "HEAD").trim());
  });

  it("keeps a cancelled page through a rollback to the start of that session", async () => {
    // Cancelled, restored, then rolled back: the reverts would take the
    // page's commit with them, and the page is the one record of the cancel.
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    assert.equal((await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })))).value, EXIT_OK);
    const cancelled = await capture(() => Promise.resolve(cancel(sessionsDir, 1, { reason: "wrong objective", engine: false })));
    assert.equal(cancelled.value, EXIT_OK, cancelled.stderr);
    assert.equal((await capture(() => Promise.resolve(restore(sessionsDir, 1, { reason: "back" })))).value, EXIT_OK);
    const rolled = await capture(() => Promise.resolve(rollback(sessionsDir, { reason: "start over", engine: false })));
    assert.equal(rolled.value, EXIT_OK, rolled.stderr);
    assert.match(
      readFileSync(join(repo, "docs", "transcripts", "session-001.html"), "utf8"),
      /CANCELLED[\s\S]*wrong objective/,
    );
    assert.match(gitOut(repo, "ls-files", "--", "docs/transcripts"), /session-001\.html/);
    assert.equal(gitOut(repo, "status", "--porcelain", "--", "docs/transcripts").trim(), "");
  });
});

describe("a stop, from its message to its way on", () => {
  beforeEach(() => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
  });

  it("is the person's where a review could not be made, and asking again carries on", async () => {
    configure([VERIFIED]);
    const { repo, sessionsDir } = makeSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code", provider: "anthropic" });
    writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n", "utf8");
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "verify", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-10-21T10:00:00-04:00", updated_at: "2026-10-21T10:00:00-04:00",
    });
    // The first round gives no verdict; from then on the round is the real one, run in this process.
    const unset = setJobStarter((root, session, options) => {
      unset();
      const { log, status } = beginJobRecord(root, session, options.name);
      writeFileSync(log, "verify: no reviewer gave a verdict.\n");
      writeFileSync(status, JSON.stringify({ exit: EXIT_UNAVAILABLE, ended_at: new Date().toISOString() }));
      return jobRecord(root, session, options, process.pid);
    });
    try {
      const stopped = await next(sessionsDir);
      assert.equal(readRun(repo, 1)?.stop?.kind, "verification");
      assert.match(stopped.err, /dabbler session next/);
      assert.doesNotMatch(stopped.err, /mechanic/i);
      writeFileSync(join(repo, "FIXED"), "the provider is routed elsewhere\n");
      await next(sessionsDir);
      await settleJobs();
      await next(sessionsDir);
      assert.equal(readRun(repo, 1)?.phase, "run-of-record");
      await settleJobs();
    } finally {
      unset();
    }
  });

  it("carries on from files that stopped the declaration once they are out of the way", async () => {
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);
    await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })));
    const plan = await next(sessionsDir);
    writeFileSync(join(repo, "stray.txt"), "left here\n");
    assert.equal(await answerPlan(sessionsDir, plan.instruction!.seq, PLAN), EXIT_OK);
    const stopped = await next(sessionsDir);
    assert.equal(readRun(repo, 1)?.stop?.kind, "tree");
    assert.match(stopped.err, /haven't been committed: stray\.txt/);
    assert.doesNotMatch(stopped.err, /mechanic/i);
    rmSync(join(repo, "stray.txt"));
    const resumed = await next(sessionsDir);
    assert.equal(resumed.instruction?.step_id, "widget", resumed.err);
  });

  it("carries on from an engine that could not be run once it can be", async () => {
    const { repo, sessionsDir } = makeSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code", provider: "anthropic" });
    configure([VERIFIED]);
    const drive = (invoke: Engine["invoke"]) =>
      capture(() =>
        driveSession(sessionsDir, {
          engine: "claude-code", provider: "anthropic", maxInvocations: 4,
          adapter: { name: "stand-in-engine", invoke },
        }),
      );
    const stopped = await drive(() => Promise.resolve({ exitCode: null, error: "spawn claude ENOENT" }));
    assert.equal(readRun(repo, 1)?.stop?.kind, "engine");
    assert.match(stopped.stderr, /spawn claude ENOENT/);
    assert.match(stopped.stderr, /dabbler session drive/);
    assert.doesNotMatch(stopped.stderr, /mechanic/i);
    // Installed, the same command asks it again; it answers the plan, then goes away.
    let asked = 0;
    const answerFile = join(tempDir("answer-"), "answer.json");
    writeFileSync(answerFile, JSON.stringify(PLAN), "utf8");
    await drive((invocation) => {
      asked += 1;
      if (asked > 1) return Promise.resolve({ exitCode: null, error: "gone again" });
      report(sessionsDir, { seq: invocation.instruction.seq, answerFile });
      return Promise.resolve({ exitCode: 0 });
    });
    assert.equal(readRun(repo, 1)?.phase, "work");
  });

  it("resumes a refused publish at publish once the feed takes it", async () => {
    const repo = makeRepo(RELEASE_SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([], TESTING, PACK);
    await startRelease(sessionsDir);
    configure([], TESTING, {
      packaging: { pack: { argv: [NODE, "-e", "console.error('feed: 401 Unauthorized'); process.exit(1)", "{output}", "{version}"] } },
    });
    let stopped = await next(sessionsDir);
    for (let call = 0; call < 6 && readRun(repo, 1)?.stop == null; call += 1) {
      await settleJobs();
      stopped = await next(sessionsDir);
    }
    assert.equal(readRun(repo, 1)?.stop?.kind, "publish", stopped.err);
    assert.match(stopped.err, /fix it, then ask for the next instruction: the release resumes at publish/);
    assert.doesNotMatch(stopped.err, /mechanic/i);
    configure([], TESTING, PACK);
    await next(sessionsDir);
    await settleJobs();
    const resumed = await next(sessionsDir);
    assert.equal(readPackaging(repo, 1).at(-1)?.["outcome"], "published", resumed.err);
    await settleJobs();
  });
});

describe("a step reported blocked with none that can follow, resumed past", () => {
  /** A session in its work phase whose one step was answered `blocked`; the next `next` stops on it. */
  async function answeredBlocked(): Promise<{ repo: string; sessionsDir: string; seq: number }> {
    setProviderKeys();
    configure([VERIFIED]);
    const { repo, sessionsDir } = makeSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code", provider: "anthropic" });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [{ id: "one", ask: "Make it." }],
      recorded_at: "2026-11-11T10:00:00-05:00",
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "work", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: [], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-11-11T10:00:00-05:00", updated_at: "2026-11-11T10:00:00-05:00",
    });
    const seq = (await next(sessionsDir)).instruction?.seq ?? 0;
    const blocked = await capture(() =>
      Promise.resolve(
        report(sessionsDir, { seq, stepId: "one", status: "blocked", noStepCanFollow: true, testsRun: null, notes: "the database is down" }),
      ),
    );
    assert.equal(blocked.value, EXIT_OK, blocked.stderr);
    return { repo, sessionsDir, seq };
  }

  it("is asked afresh under the pull, and does not stop again on the same report", async () => {
    const { repo, sessionsDir, seq } = await answeredBlocked();
    const stopped = await next(sessionsDir);
    assert.equal(stopped.instruction, null);
    assert.equal(readRun(repo, 1)?.stop?.kind, "blocked");

    // The person cleared what it was blocked on, and asks again.
    const resumed = await next(sessionsDir);
    const run = readRun(repo, 1)!;
    assert.equal(run.stop, null, resumed.err);
    assert.equal(resumed.instruction?.step_id, "one");
    assert.ok((resumed.instruction?.seq ?? 0) > seq, "the step is asked under a new seq");
    assert.equal(run.rejections ?? 0, 0, "a blocked report was never a refusal");
  });

});

describe("a tree that moved after the land", () => {
  afterEach(() => {
    restoreJobs();
    restoreJobs = useInProcessJobs();
  });
  /** Session 1 past its land, in the close, with a file changed since. */
  function changedAfterTheLand(plan: Record<string, string> = {}): { repo: string; sessionsDir: string } {
    setProviderKeys();
    configure([VERIFIED]);
    const repo = makeRepo({ ...SEED, ...plan }, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    registerSessionStart(sessionsDir, 1, { engine: "claude-code", provider: "anthropic" });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "close", seq: 4,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: null, lease_epoch: 1,
      started_at: "2026-11-11T10:00:00-05:00", updated_at: "2026-11-11T10:30:00-05:00",
    });
    writeFileSync(join(repo, "src", "widget.py"), WIDGET_V3);
    return { repo, sessionsDir };
  }

  it("goes back to verify with no log entry asked for, and the run says what changed", async () => {
    const { repo, sessionsDir } = changedAfterTheLand();
    const move = await next(sessionsDir);
    const run = readRun(repo, 1)!;
    assert.equal(run.stop, null, move.err);
    assert.equal(run.phase, "verify");
    assert.deepEqual(run.interventions?.map((row) => [row.phase, row.reason, row.files]), [
      ["close", "changed after the land: src/widget.py", ["src/widget.py"]],
    ]);
    assert.equal(run.rewinds?.[0]?.to, "verify");
  });

  it("stops a release, which has no review to take the change through, and carries on once it is reverted", async () => {
    const { repo, sessionsDir } = changedAfterTheLand({ "docs/sessions/session-plan.md": RELEASE_SEED["docs/sessions/session-plan.md"]! });
    const stopped = await next(sessionsDir);
    assert.equal(readRun(repo, 1)?.stop?.kind, "tree");
    assert.match(stopped.err, /src\/widget\.py.*Revert the change, then carry on/);
    writeFileSync(join(repo, "src", "widget.py"), SEED["src/widget.py"]!);
    await next(sessionsDir);
    assert.notEqual(readRun(repo, 1)?.stop?.kind, "tree");
  });
});

describe("a stop a person waived, gone past", () => {
  // Each case goes on into a phase that starts a job; what is asserted is
  // where it went, so the job is dropped unrun rather than settled.
  afterEach(() => {
    restoreJobs();
    restoreJobs = useInProcessJobs();
  });
  const AT = "2026-11-11T10:30:00-05:00";
  /** A session standing at `stop`. */
  function standingAt(
    stop: Record<string, unknown>,
    phase: string,
    accepted: string[],
  ): { repo: string; sessionsDir: string } {
    setProviderKeys();
    configure([VERIFIED]);
    const { repo, sessionsDir } = makeSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code", provider: "anthropic" });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      steps: [{ id: "one", ask: "Make it." }],
      recorded_at: "2026-11-11T10:00:00-05:00",
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase, seq: 4,
      invocations: 0, max_invocations: 24, accepted_steps: accepted, baseline_tree: null,
      stop, lease_epoch: 1,
      started_at: "2026-11-11T10:00:00-05:00", updated_at: AT,
    });
    return { repo, sessionsDir };
  }
  const waive = async (sessionsDir: string): Promise<void> => {
    const waived = await capture(() => Promise.resolve(waiveStop(sessionsDir, { reason: "the check is wrong here" })));
    assert.equal(waived.value, EXIT_OK, waived.stderr);
  };
  it("goes on from a waived verification to the run of record, what no review accepted left on cards beside the rounds as they stood", async () => {
    const { repo, sessionsDir } = standingAt(
      { kind: "verification", code: "no-verdict", reason: "the reply had no verdict", step_id: null, at: AT },
      "verify",
      ["one"],
    );
    appendRound(repo, 1, {
      round: 1, verdict: "ISSUES_FOUND", blocking: true,
      findings: [{ description: "the widget returns 1", severity: "major" }],
      completion_tree: "a".repeat(40), recorded_at: "2026-11-11T10:20:00-05:00",
      verifier_model: "gpt-5-4", verifier_provider: "openai",
    });
    const before = readRounds(repo, 1);
    await waive(sessionsDir);
    const resumed = await next(sessionsDir);
    const waived = readDriverEvents(repo, 1).find((event) => event.event === "stop-waived");
    assert.equal((waived?.fields as Record<string, unknown>)["goes_on_to"], "run-of-record", resumed.err);
    assert.notEqual(readRun(repo, 1)!.phase, "verify");
    // The review's own tree is not in this clone, which stops nothing either.
    const rows = readRounds(repo, 1);
    assert.deepEqual(rows.slice(0, -1), before);
    assert.equal(rows.at(-1)!["type"], "held");
    const cards = rows.at(-1)!["cards"] as Record<string, unknown>[];
    assert.equal(cards.length, 2);
    assert.match(String(cards[0]!["question"]), /the widget returns 1/);
    assert.match(String(cards[1]!["concern"]), /without a review it was owed: the reply had no verdict/);
  });
});

describe("a person's decisions on held work", () => {
  const card = (id: string) => ({ id, question: `Keep ${id}?`, plan: "Make widget() return 2.", concern: "Nobody asked.", reason: "It is useful.", where: ["src/widget.py:1-2"] });

  /** Session 1 closed with these cards: its commit is here and not at origin. */
  function heldRepo(...ids: string[]): { repo: string; sessionsDir: string; origin: () => string; rows: () => Array<Record<string, unknown>> } {
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    writeFileSync(join(repo, "src", "widget.py"), WIDGET_V3, "utf8");
    git(repo, "add", "-A");
    git(repo, "commit", "-q", "-m", "Session 1: The widget");
    const committed = gitOut(repo, "rev-parse", "HEAD").trim();
    seed(repo, {
      "docs/sessions/sessions.json": JSON.stringify({
        schemaVersion: 5,
        sessions: [
          {
            number: 1, title: "The widget", status: "complete", startedAt: "2026-12-24T09:00:00-05:00", completedAt: "2026-12-24T10:00:00-05:00",
            orchestrator: { engine: "claude-code" }, verificationVerdict: "LEFT_TO_A_PERSON",
            outcome: { finished: true, passed: false, approved: false, committed, pushed: false },
            cards: ids.map(card),
          },
          { number: 2, title: "Later", status: "not-started" },
        ],
      }),
    });
    git(repo, "add", "-A");
    git(repo, "commit", "-q", "-m", "Close session 1 of sessions");
    return {
      repo,
      sessionsDir,
      origin: () => gitOut(repo, "ls-remote", "origin", "refs/heads/main").split(/\s/)[0]!,
      rows: () => readRawSessionState(sessionsDir)?.["sessions"] as Array<Record<string, unknown>>,
    };
  }
  const head = (repo: string) => gitOut(repo, "rev-parse", "HEAD").trim();
  const mark = (at: { repo: string; rows: () => Array<Record<string, unknown>> }) => shownMark(at.repo, { sessions: at.rows() });

  const BEYOND =
    "ISSUES FOUND\n\n- **Issue 1:** the widget also prints its value\n  - **Category:** Beyond the plan\n  - **Severity:** Major\n" +
    "  - **Evidence paths:** src/widget.py\n  - **Failure scenario:** nobody read it as part of the task.\n";
  const CARD =
    "VERIFIED\n\nCard (round 1, finding 0)\n- Question: Should the widget print its value?\n- Plan: Make `widget()` return 2.\n" +
    "- Concern: Nobody asked for it. It writes to every caller's output.\n- Where: src/widget.py:2-2\n";

  /** Drive a started session to its `done`, writing `text` as its work and keeping whatever the reviewer raises. */
  async function drive(repo: string, sessionsDir: string, session: number, text: string): Promise<DriverInstruction> {
    const deadline = Date.now() + 180_000;
    for (;;) {
      assert.ok(Date.now() < deadline, "the session never finished");
      const { instruction, err } = await next(sessionsDir);
      assert.ok(instruction !== null, err);
      if (instruction.kind === "done") return instruction;
      if (instruction.kind === "wait") {
        await settleJobs();
      } else if (instruction.step_id === "plan") {
        assert.equal(await answerPlan(sessionsDir, instruction.seq, { ...PLAN, session_number: session }), EXIT_OK);
      } else if (instruction.kind === "step") {
        writeFileSync(join(repo, "src", "widget.py"), text, "utf8");
        assert.equal((await answerStep(sessionsDir, instruction.seq, String(instruction.step_id))).code, EXIT_OK);
      } else {
        const answerFile = join(tempDir("answer-"), "answer.json");
        writeFileSync(answerFile, JSON.stringify({
          session_number: session,
          round: 1,
          dispositions: [{ finding_index: 0, action: "reject", reason: "staff asked for it", evidence_paths: ["src/widget.py"] }],
        }), "utf8");
        const answered = await capture(() => Promise.resolve(report(sessionsDir, { seq: instruction.seq, answerFile })));
        assert.equal(answered.value, EXIT_OK, `${answered.stderr}\n${JSON.stringify(instruction)}`);
      }
    }
  }

  for (const choice of ["approve", "insert"] as const) {
    it(`goes from a card to a push, ${choice === "approve" ? "approved" : "by the session it was sent to"}, and starts nothing past it undecided`, async () => {
      setProviderKeys();
      resetRouter();
      resetRuntimeMode();
      const repo = makeRepo(SEED, { origin: true });
      const sessionsDir = join(repo, "docs", "sessions");
      configure([BEYOND, CARD, VERIFIED]);
      const begin = async (): Promise<{ code: number; err: string }> => {
        const started = await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })));
        return { code: started.value, err: started.stderr };
      };
      const origin = (): string => gitOut(repo, "ls-remote", "origin", "refs/heads/main").split(/\s/)[0]!;
      const rows = (): Array<Record<string, unknown>> => readRawSessionState(sessionsDir)?.["sessions"] as Array<Record<string, unknown>>;

      assert.equal((await begin()).code, EXIT_OK);
      const before = origin();
      const done = await drive(repo, sessionsDir, 1, "def widget():\n    print(2)\n    return 2\n");
      assert.match(String(done.ask), /not pushed/);
      assert.equal(readRounds(repo, 1).length, 2);
      const held = rows()[0]!;
      assert.deepEqual([held["status"], held["verificationVerdict"]], ["complete", "LEFT_TO_A_PERSON"]);
      const outcome = held["outcome"] as Record<string, unknown>;
      assert.deepEqual([outcome["finished"], outcome["passed"], outcome["approved"], outcome["pushed"]], [true, false, false, false]);
      assert.equal(origin(), before);
      assert.equal(gitOut(repo, "status", "--porcelain").trim(), "");

      const past = await begin();
      assert.notEqual(past.code, EXIT_OK);
      assert.match(past.err, /1 card of session 1 waits for a person's decision/);

      const item = owedView([workExplorerRepository(repo, buildProjection(sessionsDir) as never)]).groups[0]!.items[0]!;
      assert.equal(item.sentence, "Should the widget print its value?");
      const decided = await createInProcessRouter().session.decide({
        repoRoot: repo, sessionsDir, asOf: item.card!.asOf, decisions: [{ card: item.card!.id, choice }],
      });
      assert.ok(decided.ok, JSON.stringify(decided));
      if (choice === "insert") {
        assert.equal(origin(), before);
        const started = await begin();
        assert.equal(started.code, EXIT_OK, started.err);
        await drive(repo, sessionsDir, 2, "def widget():\n    return 2\n");
        assert.equal(rows()[1]!["verificationVerdict"], "VERIFIED");
        assert.deepEqual((rows()[0]!["outcome"] as Record<string, unknown>)["approved"], false);
      }
      assert.equal((rows()[0]!["outcome"] as Record<string, unknown>)["pushed"], true);
      assert.equal(origin(), gitOut(repo, "rev-parse", "HEAD").trim());
      assert.equal(gitOut(repo, "status", "--porcelain").trim(), "");
      // The next session is free to start.
      const free = await begin();
      assert.equal(free.code, EXIT_OK, free.err);
    });
  }

  it("finishes held after three rounds with a finding open and its final runs red, and is pushed once a person approves each card", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    const WRONG = "ISSUES FOUND\n\nIssue 1: the widget returns the wrong number.\nSeverity: Major\nEvidence paths: src/widget.py\n";
    const REASON = "It should return 2, and callers read a word until it does.";
    // A fourth answer that would pass: it is never asked for.
    configure([WRONG, WRONG, WRONG, VERIFIED]);
    const started = await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })));
    assert.equal(started.value, EXIT_OK, started.stderr);
    const origin = (): string => gitOut(repo, "ls-remote", "origin", "refs/heads/main").split(/\s/)[0]!;
    const before = origin();

    const asked: string[] = [];
    const deadline = Date.now() + 180_000;
    for (;;) {
      assert.ok(Date.now() < deadline, asked.join(", "));
      const { instruction, err } = await next(sessionsDir);
      assert.ok(instruction !== null, err);
      if (instruction.kind === "done") {
        assert.match(String(instruction.ask), /not pushed/);
        break;
      }
      if (instruction.kind === "wait") {
        await settleJobs();
        continue;
      }
      asked.push(String(instruction.step_id ?? instruction.kind));
      if (instruction.step_id === "plan") {
        assert.equal(await answerPlan(sessionsDir, instruction.seq, PLAN), EXIT_OK);
      } else if (instruction.kind === "step") {
        writeFileSync(join(repo, "src", "widget.py"), `def widget():\n    return "broken ${asked.length}"\n`, "utf8");
        assert.equal((await answerStep(sessionsDir, instruction.seq, String(instruction.step_id))).code, EXIT_OK);
      } else {
        const answerFile = join(tempDir("answer-"), "answer.json");
        writeFileSync(answerFile, JSON.stringify({
          session_number: 1, round: readRounds(repo, 1).length,
          dispositions: [{ finding_index: 0, action: "fix", ...(readRounds(repo, 1).length === 3 ? { reason: REASON } : {}) }],
        }), "utf8");
        const answered = await capture(() => Promise.resolve(report(sessionsDir, { seq: instruction.seq, answerFile })));
        assert.equal(answered.value, EXIT_OK, answered.stderr);
      }
    }
    // The third round is answered and not fixed, and no red run asks for a fix nobody could review.
    assert.deepEqual(asked, ["plan", "widget", "rejection", "fix-round-1", "rejection", "fix-round-2", "rejection"]);
    assert.equal(readRounds(repo, 1).filter((row) => !row["type"]).length, 3);
    const row = (): Record<string, unknown> => (readRawSessionState(sessionsDir)?.["sessions"] as Array<Record<string, unknown>>)[0]!;
    assert.deepEqual([row()["status"], row()["verificationVerdict"]], ["complete", "LEFT_TO_A_PERSON"]);
    const cards = row()["cards"] as Array<Record<string, unknown>>;
    assert.equal(cards.length, 3, JSON.stringify(cards));
    assert.match(String(cards[0]!["question"]), /the widget returns the wrong number/);
    assert.equal(cards[0]!["reason"], REASON);
    assert.deepEqual(cards.slice(1).map((entry) => /unit|integration/.exec(String(entry["question"]))?.[0]), ["unit", "integration"]);
    assert.equal(origin(), before);
    assert.equal(gitOut(repo, "status", "--porcelain").trim(), "");

    const decided = await createInProcessRouter().session.decide({
      repoRoot: repo, sessionsDir, asOf: shownMark(repo, { sessions: [row()] }),
      decisions: cards.map((entry) => ({ card: String(entry["id"]), choice: "approve" as const })),
    });
    assert.ok(decided.ok && decided.value.pushed, JSON.stringify(decided));
    assert.equal(origin(), gitOut(repo, "rev-parse", "HEAD").trim());
  });

  const WEAKER = SEED["docs/sessions/session-plan.md"]!.replace("2. Make `widget()` return 2.", "2. Leave `widget()` as it is.");
  const planOf = (repo: string): string => readFileSync(join(repo, "docs", "sessions", "session-plan.md"), "utf8").replace(/\r\n/g, "\n");
  const owedNow = (repo: string, sessionsDir: string) =>
    owedView([workExplorerRepository(repo, buildProjection(sessionsDir) as never)]).groups[0]!.items;
  const begun = async (sessionsDir: string): Promise<void> => {
    const started = await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })));
    assert.equal(started.value, EXIT_OK, started.stderr);
  };

  for (const choice of ["approve", "insert"] as const) {
    it(`ends an author's own weakening of the plan with a card and no push, then ${choice === "approve" ? "keeps the edit once approved" : "puts the plan back and asks it in a session"}`, async () => {
      setProviderKeys();
      resetRouter();
      resetRuntimeMode();
      const repo = makeRepo(SEED, { origin: true });
      const sessionsDir = join(repo, "docs", "sessions");
      configure([VERIFIED, VERIFIED]);
      const origin = (): string => gitOut(repo, "ls-remote", "origin", "refs/heads/main").split(/\s/)[0]!;
      const before = origin();
      await begun(sessionsDir);
      writeFileSync(join(sessionsDir, "session-plan.md"), WEAKER, "utf8");
      const done = await drive(repo, sessionsDir, 1, "def widget():\n    return 2\n");
      assert.match(String(done.ask), /not pushed/);
      assert.equal(origin(), before);
      assert.equal(gitOut(repo, "status", "--porcelain").trim(), "");
      const row = (n: number) => (readRawSessionState(sessionsDir)?.["sessions"] as Array<Record<string, unknown>>)[n - 1]!;
      // The reviewer passed the work against the plan as approved, which is not the edit's approval.
      assert.equal(row(1)["verificationVerdict"], "VERIFIED");
      assert.equal("approvedPlan" in row(1), false);
      const [item, ...rest] = owedNow(repo, sessionsDir);
      assert.equal(rest.length, 0);
      assert.match(item!.change!.approved, /return 2/);
      assert.match(item!.change!.proposed, /Leave `widget\(\)` as it is/);

      const decided = await createInProcessRouter().session.decide({
        repoRoot: repo, sessionsDir, asOf: item!.card!.asOf, decisions: [{ card: item!.card!.id, choice }],
      });
      assert.ok(decided.ok, JSON.stringify(decided));
      const plan = planOf(repo);
      if (choice === "approve") {
        assert.equal(plan, WEAKER);
      } else {
        assert.equal(origin(), before);
        assert.match(plan, /### Session 1 of 3: The widget[\s\S]*2\. Make `widget\(\)` return 2\.[\s\S]*### Session 2 of 3: Settle what session 1/);
        assert.match(plan, /^> 2\. Leave `widget\(\)` as it is\.$/m);
        assert.match(plan, /^### Session 3 of 3: Later$/m);
        assert.equal(gitOut(repo, "status", "--porcelain").trim(), "");
        await begun(sessionsDir);
        await drive(repo, sessionsDir, 2, "def widget():\n    return 1\n\n\n");
      }
      assert.equal(origin(), gitOut(repo, "rev-parse", "HEAD").trim());
      assert.equal(gitOut(repo, "status", "--porcelain").trim(), "");
    });
  }

  it("holds a running session to an edit from the moment it is approved, tells the author the difference, and takes no approval of a later one", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([VERIFIED]);
    await begun(sessionsDir);
    await next(sessionsDir);
    writeFileSync(join(sessionsDir, "session-plan.md"), WEAKER, "utf8");
    const { session } = createInProcessRouter();
    const [first] = owedNow(repo, sessionsDir);
    const approve = (asOf: string, choice: "approve" | "insert" = "approve") =>
      session.decide({ repoRoot: repo, sessionsDir, asOf, decisions: [{ card: first!.card!.id, choice }] });
    // An edit after the card was shown: that approval is of a text no longer there.
    writeFileSync(join(sessionsDir, "session-plan.md"), WEAKER.replace("Leave", "Delete"), "utf8");
    const stale = await approve(first!.card!.asOf);
    assert.ok(!stale.ok && /changed since this was shown/.test(stale.message), JSON.stringify(stale));
    writeFileSync(join(sessionsDir, "session-plan.md"), WEAKER, "utf8");
    const early = await approve(first!.card!.asOf, "insert");
    assert.ok(!early.ok && /until it has closed/.test(early.message), JSON.stringify(early));
    const run = readRun(repo, 1)!;
    writeRun(repo, 1, { ...run, phase: "run-of-record" });
    const late = await approve(first!.card!.asOf);
    assert.ok(!late.ok && /final run of session .* has started/.test(late.message), JSON.stringify(late));
    writeRun(repo, 1, run);

    assert.equal((await capture(() => Promise.resolve(interrupt(sessionsDir, { reason: "Mind the callers." })))).value, EXIT_OK);
    const approved = await approve(first!.card!.asOf);
    assert.ok(approved.ok && !approved.value.pushed, JSON.stringify(approved));
    assert.deepEqual(owedNow(repo, sessionsDir), []);
    // The plan is answered over the edit: a proposal is not work begun before the declaration.
    const waiting = readInstruction(repo, 1)!;
    assert.equal(await answerPlan(sessionsDir, waiting.seq, PLAN), EXIT_OK);
    const { instruction } = await next(sessionsDir);
    const told = String(instruction?.reasons?.[0]);
    assert.match(told, /Mind the callers\.[\s\S]*approved a change to this session's section/);
    assert.match(told, /^- 2\. Make `widget\(\)` return 2\.$/m);
    assert.match(told, /^\+ 2\. Leave `widget\(\)` as it is\.$/m);

    const done = await drive(repo, sessionsDir, 1, "def widget():\n    return 1\n\n");
    assert.doesNotMatch(String(done.ask), /not pushed/);
    assert.equal(gitOut(repo, "ls-remote", "origin", "refs/heads/main").split(/\s/)[0], gitOut(repo, "rev-parse", "HEAD").trim());
    const row = (readRawSessionState(sessionsDir)?.["sessions"] as Array<Record<string, unknown>>)[0]!;
    assert.match(String((row["approvedPlan"] as Record<string, unknown>)["text"]), /Leave/);
    assert.equal(row["cards"], undefined);
    assert.equal(amendmentEntries(sessionsDir, 1).length, 1);
  });

  it("pushes once every card is approved, records who approved, and only says so when asked to preview", async () => {
    const at = heldRepo("a", "b");
    const before = at.origin();
    const session = createInProcessRouter().session;
    const target = { repoRoot: at.repo, sessionsDir: at.sessionsDir };
    // One of two: recorded, and nothing goes anywhere.
    const first = await session.decide({ ...target, asOf: mark(at), decisions: [{ card: "a", choice: "approve" }] });
    assert.ok(first.ok, JSON.stringify(first));
    assert.match(first.value.says, /1 card still undecided, so nothing is pushed/);
    assert.equal(at.origin(), before);

    const both = { ...target, asOf: mark(at), decisions: [{ card: "b", choice: "approve" as const }] };
    const local = head(at.repo);
    const preview = await session.decidePreview(both);
    assert.ok(preview.ok && /session 001/.test(preview.value.says), JSON.stringify(preview));
    assert.equal(head(at.repo), local);
    const done = await session.decide(both);
    assert.ok(done.ok && done.value.pushed, JSON.stringify(done));
    assert.equal(at.origin(), head(at.repo));
    const row = at.rows()[0]!;
    assert.deepEqual(row["outcome"], { finished: true, passed: false, approved: true, committed: (row["outcome"] as Record<string, unknown>)["committed"], pushed: true });
    assert.equal(row["verificationVerdict"], "LEFT_TO_A_PERSON");
    const name = gitOut(at.repo, "config", "user.name").trim();
    assert.deepEqual((row["cards"] as Array<Record<string, Record<string, unknown>>>).map((entry) => entry["decision"]!["by"]), [name, name]);
    assert.equal(gitOut(at.repo, "status", "--porcelain").trim(), "");
  });

  it("sends approved work up for the gate where one moves the trunk, and the record says so until the trunk has it", async () => {
    const at = heldRepo("a");
    seed(at.repo, { "dabbler.yaml": "schema_version: 1\nrelease:\n  gate: candidate\n" });
    git(at.repo, "commit", "-q", "-am", "Gate the trunk");
    const before = at.origin();
    const session = createInProcessRouter().session;
    const request = (): Parameters<typeof session.decide>[0] => ({
      repoRoot: at.repo, sessionsDir: at.sessionsDir, asOf: mark(at), decisions: [{ card: "a", choice: "approve" }],
    });
    const outcome = (): Record<string, unknown> => at.rows()[0]!["outcome"] as Record<string, unknown>;
    const preview = await session.decidePreview(request());
    assert.ok(preview.ok && /goes up as candidate\/s1/.test(preview.value.says), JSON.stringify(preview));
    const done = await session.decide(request());
    assert.ok(done.ok && !done.value.pushed, JSON.stringify(done));
    // What the gate will move the trunk to is the commit that says it was sent.
    assert.equal(gitOut(at.repo, "ls-remote", "origin", "refs/heads/candidate/s1").split(/\s/)[0], head(at.repo));
    assert.equal(at.origin(), before);
    assert.deepEqual([outcome()["approved"], outcome()["pushed"], outcome()["sentTo"]], [true, false, "candidate/s1"]);
    assert.equal(gitOut(at.repo, "status", "--porcelain").trim(), "");

    // Until the trunk moves, no push of the framework's own puts it there past the gate.
    assert.match(heldPush(at.sessionsDir) ?? "", /session 1 is at candidate\/s1, and the gate has not moved the trunk/);
    // A land is not held by it: that one goes up as a candidate too, on top of this.
    assert.equal(heldForAPerson(at.sessionsDir), null);
    assert.match(checkPushedToRemote(at.sessionsDir)[1], /committed and not pushed: the approved work of session 1/);
    assert.equal(at.origin(), before);

    // Nor does a release, whose stamp is a commit and a push of its own.
    const stampFrom = gitOut(at.repo, "rev-parse", "HEAD");
    assert.match(releasePreflight(at.sessionsDir, 2, "1.0.0") ?? "", /candidate\/s1.*nothing is released over held work/);
    assert.deepEqual([gitOut(at.repo, "rev-parse", "HEAD"), at.origin()], [stampFrom, before]);

    // The gate moves it at the remote, which this checkout has not fetched.
    const bare = resolve(at.repo, gitOut(at.repo, "remote", "get-url", "origin").trim());
    git(bare, "update-ref", "refs/heads/main", "refs/heads/candidate/s1");
    assert.equal(heldPush(at.sessionsDir), null);

    // The next session to close with it at origin says so.
    registerSessionStart(at.sessionsDir, 2, { engine: "claude-code", provider: "anthropic" });
    flipStateToClosed(at.sessionsDir, { verdict: "VERIFIED", work: { committed: head(at.repo), pushed: true } });
    assert.deepEqual([outcome()["pushed"], "sentTo" in outcome()], [true, false]);
  });

  it("takes back that approved work was sent up where the push is refused, and says what to run", async () => {
    const at = heldRepo("a");
    seed(at.repo, { "dabbler.yaml": "schema_version: 1\nrelease:\n  gate: candidate\n" });
    git(at.repo, "commit", "-q", "-am", "Gate the trunk");
    git(at.repo, "remote", "set-url", "origin", join(at.repo, "..", "gone.git"));
    const done = await createInProcessRouter().session.decide({
      repoRoot: at.repo, sessionsDir: at.sessionsDir, asOf: mark(at), decisions: [{ card: "a", choice: "approve" }],
    });
    assert.ok(!done.ok && /nothing went up.*git push origin HEAD:refs\/heads\/candidate\/s1/.test(done.message), JSON.stringify(done));
    const outcome = at.rows()[0]!["outcome"] as Record<string, unknown>;
    assert.deepEqual([outcome["approved"], outcome["pushed"], "sentTo" in outcome], [true, false, false]);
    assert.match(heldPush(at.sessionsDir) ?? "", /session 1 has not gone up as a candidate, and the gate has not moved the trunk/);
    assert.equal(gitOut(at.repo, "status", "--porcelain").trim(), "");
  });

  it("sends no held work to a remote or a branch that Set Up is given", async () => {
    const at = heldRepo("a");
    const bare = resolve(at.repo, gitOut(at.repo, "remote", "get-url", "origin").trim());
    const branches = () => gitOut(bare, "for-each-ref", "--format=%(refname) %(objectname)");
    const before = branches();
    git(at.repo, "remote", "remove", "origin");
    const ran = await capture(() => bootstrapVerb(["--project-dir", at.repo, "--remote", bare]));
    assert.equal(ran.value, EXIT_OK, ran.stderr);
    assert.match(ran.stdout, /nothing was pushed: 1 card of session 1 waits/);
    assert.equal(branches(), before);
  });

  it("inserts one section for the cards sent to a session, commits it, and pushes nothing", async () => {
    const at = heldRepo("a", "b");
    const before = at.origin();
    const done = await createInProcessRouter().session.decide({
      repoRoot: at.repo, sessionsDir: at.sessionsDir, asOf: mark(at),
      decisions: [{ card: "a", choice: "insert" }, { card: "b", choice: "insert" }],
    });
    assert.ok(done.ok, JSON.stringify(done));
    assert.equal(done.value.inserted, 2);
    assert.equal(at.origin(), before);
    assert.equal(gitOut(at.repo, "status", "--porcelain").trim(), "");
    const plan = readFileSync(join(at.sessionsDir, "session-plan.md"), "utf8");
    assert.deepEqual(plan.match(/^### .*$/gm), ["### Session 1 of 3: The widget", "### Session 2 of 3: Settle what session 1 left to a person", "### Session 3 of 3: Later"]);
    assert.ok(plan.includes("Keep a?") && plan.includes("Keep b?"), plan);
    assert.deepEqual(at.rows().map((row) => [row["number"], row["title"], row["status"]]), [
      [1, "The widget", "complete"], [2, "Settle what session 1 left to a person", "not-started"], [3, "Later", "not-started"],
    ]);
    assert.equal(detectOutOfBandWrite(at.sessionsDir, at.repo, { requireRecord: true }), null);
  });

  for (const choice of ["approve", "insert"] as const) {
    it(`lists a commit made by hand between two sessions, and ${choice === "approve" ? "records who approved it and why" : "has the session it is sent to review it"}, before any release`, async (t) => {
      setProviderKeys();
      resetRouter();
      resetRuntimeMode();
      const plan = SEED["docs/sessions/session-plan.md"]!.replace(/of 2/g, "of 3") + "\n### Session 3 of 3: Release 1.0.0 (release: 1.0.0)\n";
      const repo = makeRepo({ ...SEED, "docs/sessions/session-plan.md": plan }, { origin: true });
      const sessionsDir = join(repo, "docs", "sessions");
      configure([VERIFIED, VERIFIED, VERIFIED]);
      const begin = async () => {
        const started = await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })));
        return { code: started.value, said: started.stdout + started.stderr };
      };
      const clean = () => assert.equal(gitOut(repo, "status", "--porcelain").trim(), "");
      const recorded = () => (readRawSessionState(sessionsDir)?.["outsideCommits"] as { commits: Record<string, any>[] }).commits;

      await begun(sessionsDir);
      await drive(repo, sessionsDir, 1, "def widget():\n    return 2\n");
      seed(repo, { "src/helper.py": "def helper():\n    return 1\n" });
      git(repo, "add", "src/helper.py");
      git(repo, "commit", "-q", "-m", "A helper, by hand");
      const byHand = head(repo);

      const second = await begin();
      assert.equal(second.code, EXIT_OK, second.said);
      assert.match(second.said, /1 commit was made outside a session/);
      await drive(repo, sessionsDir, 2, WIDGET_V3);
      clean();
      assert.deepEqual(recorded().map((row) => [row["commit"], row["subject"], row["files"]]), [[byHand, "A helper, by hand", ["src/helper.py"]]]);

      const early = await begin();
      assert.notEqual(early.code, EXIT_OK);
      assert.match(early.said, /not been reviewed[\s\S]*rule 10/);
      const [item, ...rest] = owedNow(repo, sessionsDir);
      assert.equal(rest.length, 0);
      assert.equal(item!.sessionNumber, null);
      const decided = await createInProcessRouter().session.decide({
        repoRoot: repo, sessionsDir, asOf: item!.card!.asOf,
        decisions: [{ card: item!.card!.id, choice, ...(choice === "approve" ? { reason: "A one-line helper I read." } : {}) }],
      });
      assert.ok(decided.ok, JSON.stringify(decided));
      clean();
      if (choice === "approve") {
        assert.equal(recorded()[0]!["decision"].reason, "A one-line helper I read.");
        assert.ok(recorded()[0]!["decision"].by);
      } else {
        assert.match(planOf(repo), new RegExp(`### Session 3 of 4: [^\\n]*outside a session[\\s\\S]*${byHand.slice(0, 7)}[\\s\\S]*### Session 4 of 4: Release`));
        const third = await begin();
        assert.equal(third.code, EXIT_OK, third.said);
        // It changes nothing itself, and what the reviewer reads starts before the commit.
        const asked = t.mock.method(OfflineTransport.prototype, "dispatch").mock;
        await drive(repo, sessionsDir, 3, WIDGET_V3);
        assert.equal(asked.callCount(), 1);
        const prompt = asked.calls[0]!.arguments[0].user_message;
        assert.match(prompt, /^\+def helper\(\):$/m);
        assert.match(prompt, /^\+ {4}return 3$/m);
        // Session 2 ran every suite whole over these very files, so those runs stand.
        assert.equal(readDriverEvents(repo, 3).filter((row) => row.event === "run-of-record-standing").length, 2);
        clean();
      }
      // The release is no longer held for it; what stops it here is that this repository publishes nothing.
      const release = await begin();
      assert.doesNotMatch(release.said, /outside a session/);
      assert.equal(owedView([workExplorerRepository(repo, buildProjection(sessionsDir) as never)]).count, 0);
    });
  }

  for (const how of ["merge", "squash"] as const) {
    it(`refuses a release while a session of a line that arrived as a ${how} is not accepted, and not where each one passed`, async () => {
      setProviderKeys();
      resetRouter();
      resetRuntimeMode();
      const release = async (secondHasPage: boolean) => {
        const plan = "# Plan\n\n### Session 1 of 2: The widget\n\n### Session 2 of 2: Release 1.0.0 (release: 1.0.0)\n";
        const repo = makeRepo({ ...SEED, "docs/sessions/session-plan.md": plan }, { origin: true });
        const sessionsDir = join(repo, "docs", "sessions");
        const commit = (files: Record<string, string>, message: string): string => {
          seed(repo, files);
          git(repo, "add", ".");
          git(repo, "commit", "-q", "-m", message);
          return head(repo);
        };
        const sessions = [{ number: 1, title: "The widget", status: "complete", verificationVerdict: "VERIFIED" }, { number: 2, title: "Release 1.0.0", status: "not-started" }];
        commit({ "docs/sessions/sessions.json": JSON.stringify({ schemaVersion: 5, sessions, outsideCommits: { lookedAt: head(repo), commits: [] } }) }, "In use");
        git(repo, "checkout", "-q", "-b", "kim");
        const rows: Record<string, unknown>[] = [];
        for (const number of [1, 2]) {
          const landed = commit({ [`src/k${number}.py`]: `K = ${number}\n` }, `Session kim-${number}: Part ${number}\n\nDabbler-Commit: framework`);
          rows.push({ number, title: `Part ${number}`, status: "complete", verificationVerdict: "VERIFIED", outcome: { finished: true, passed: true, approved: false, committed: landed, pushed: true } });
          commit({
            "docs/sessions/kim/sessions.json": JSON.stringify({ schemaVersion: 5, sessions: rows }),
            ...(number === 1 || secondHasPage ? { [`docs/transcripts/kim/session-00${number}.html`]: "page" } : {}),
          }, `Close session kim-${number} of sessions\n\nDabbler-Commit: framework`);
        }
        git(repo, "checkout", "-q", "main");
        if (how === "merge") git(repo, "merge", "-q", "--no-ff", "--no-edit", "kim");
        else {
          git(repo, "merge", "-q", "--squash", "kim");
          git(repo, "commit", "-q", "-m", "Kim's work (#1)");
        }
        git(repo, "push", "-q");
        const started = await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic" })));
        return { code: started.value, said: started.stdout + started.stderr };
      };
      const held = await release(false);
      assert.notEqual(held.code, EXIT_OK);
      assert.match(held.said, /1 commit has not been reviewed and passed \(session kim-2: it has no transcript page\)[\s\S]*rule 10/);
      // What stops this one is that the repository publishes nothing.
      const clear = await release(true);
      assert.doesNotMatch(clear.said, /not been reviewed|no review has passed/);
      assert.match(clear.said, how === "merge" ? /brought kim-2, which a reviewer passed: its record names this commit/ : /brought kim-1, kim-2, which a reviewer passed: a squash/);
    });
  }

  it("does not list the changes a start commits for a person, and still says what was committed by hand before them", async () => {
    setProviderKeys();
    resetRouter();
    resetRuntimeMode();
    const repo = makeRepo(SEED, { origin: true });
    const sessionsDir = join(repo, "docs", "sessions");
    configure([]);
    const sessions = [{ number: 1, title: "One", status: "not-started" }, { number: 2, title: "Two", status: "not-started" }];
    seed(repo, { "docs/sessions/sessions.json": JSON.stringify({ schemaVersion: 5, sessions, outsideCommits: { lookedAt: head(repo), commits: [] } }) });
    git(repo, "add", "."); git(repo, "commit", "-q", "-m", "In use");
    seed(repo, { "src/helper.py": "def helper():\n    return 1\n" });
    git(repo, "add", "."); git(repo, "commit", "-q", "-m", "A helper, by hand");
    const byHand = head(repo);
    seed(repo, { "src/other.py": "OTHER = 1\n" });
    const started = await capture(() => Promise.resolve(start(sessionsDir, { engine: "claude-code", provider: "anthropic", commitChanges: true })));
    assert.equal(started.value, EXIT_OK, started.stdout + started.stderr);
    assert.equal(started.stdout.match(/1 commit was made outside a session/g)?.length, 1, started.stdout);
    const record = readRawSessionState(sessionsDir)?.["outsideCommits"] as { lookedAt: string; commits: { commit: string }[] };
    assert.deepEqual([record.lookedAt, record.commits.map((item) => item.commit)], [head(repo), [byHand]]);
    assert.equal(gitOut(repo, "rev-parse", "@{u}"), head(repo));
  });

  it("lists a merge made by hand for what its resolution changed, and not one that only joins two sides", () => {
    const repo = makeRepo(SEED);
    const sessionsDir = join(repo, "docs", "sessions");
    const mark = head(repo);
    const side = (branch: string, path: string, theirs: string, ours: string): void => {
      git(repo, "checkout", "-q", "-b", branch);
      seed(repo, { [path]: theirs });
      git(repo, "add", "."); git(repo, "commit", "-q", "-m", `On ${branch}`);
      git(repo, "checkout", "-q", "main");
      seed(repo, { "src/widget.py": ours });
      git(repo, "commit", "-q", "-am", `Beside ${branch}`);
    };
    side("one", "src/one.py", "one = 1\n", "def widget():\n    return 4\n");
    git(repo, "merge", "-q", "--no-edit", "one");
    const joined = head(repo);
    side("two", "src/widget.py", "def widget():\n    return 5\n", "def widget():\n    return 6\n");
    assert.throws(() => git(repo, "merge", "-q", "--no-edit", "two"));
    seed(repo, { "src/widget.py": "def widget():\n    return 7\n" });
    git(repo, "commit", "-q", "-am", "Merge two by hand");
    const { record, unread } = lookForOutsideCommits(repo, sessionsDir, { lookedAt: mark, commits: [] }, head(repo));
    assert.equal(unread, null);
    assert.equal(record.commits.length, 5);
    assert.ok(!record.commits.some((item) => item.commit === joined));
    assert.deepEqual(record.commits.at(-1)!.files, ["src/widget.py"]);
    assert.equal(record.commits.at(-1)!.subject, "Merge two by hand");
  });

  it("does nothing where the work or the cards moved since they were shown, or no card is named", async () => {
    const at = heldRepo("a");
    const session = createInProcessRouter().session;
    const target = { repoRoot: at.repo, sessionsDir: at.sessionsDir };
    const shown = mark(at);
    writeFileSync(join(at.repo, "src", "widget.py"), "def widget():\n    return 4\n", "utf8");
    git(at.repo, "commit", "-q", "-am", "By hand");
    const local = head(at.repo);
    const stale = await session.decide({ ...target, asOf: shown, decisions: [{ card: "a", choice: "approve" }] });
    assert.ok(!stale.ok && stale.outcome === "refused" && /changed since these were shown/.test(stale.message), JSON.stringify(stale));
    const none = await session.decide({ ...target, asOf: mark(at), decisions: [] });
    assert.ok(!none.ok && /no card was decided/.test(none.message), JSON.stringify(none));
    assert.equal(head(at.repo), local);
    assert.ok(!("decision" in (at.rows()[0]!["cards"] as Record<string, unknown>[])[0]!));
  });

  it("keeps a held commit off origin when its session is rolled back, and keeps it on a local branch", async () => {
    const at = heldRepo("a");
    const held = head(at.repo);
    const before = at.origin();
    const rows = at.rows();
    rows[0]!["startCommit"] = before;
    writeFileSync(join(at.sessionsDir, "sessions.json"), JSON.stringify({ schemaVersion: 5, sessions: rows }), "utf8");
    git(at.repo, "commit", "-q", "-am", "The start commit on the row");
    const done = await capture(() => Promise.resolve(rollback(at.sessionsDir, { sessionNumber: 1, reason: "wrong", engine: false })));
    assert.equal(done.value, EXIT_OK, done.stderr);
    assert.match(done.stderr, /never pushed are kept on branch dabbler\/rolled-back\/held-s1-/);
    assert.equal(readFileSync(join(at.repo, "src", "widget.py"), "utf8"), "def widget():\n    return 1\n");
    assert.equal(at.origin(), head(at.repo));
    assert.doesNotMatch(gitOut(at.repo, "log", "--format=%H", "origin/main"), new RegExp(held));
    assert.match(gitOut(at.repo, "branch", "--contains", held), /held-s1-/);
  });
});
