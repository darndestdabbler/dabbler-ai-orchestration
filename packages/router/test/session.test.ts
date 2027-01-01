// The session lifecycle's judgement half: which session a `start` may have
// and under whose identity, what a cancellation records and a restoration
// puts back, and the plan prose.
//
// Every rule here is a function of a record, so the tests hand it one. The
// three verbs that write go through the state directory with git answering
// from a table -- no checkout, no process. The close is the whole pipeline
// and belongs to walk-session.test.ts.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { capture } from "../src/output.ts";
import { sessionVerb } from "../src/cli/session.ts";
import { asFrameworkMessage, keepLine, keptLine, platformNewlines } from "../src/journal.ts";
import { checkPublishedWhenReleasable } from "../src/gates.ts";
import { appendAdvice, appendPackaging, readExceptions } from "../src/ledger.ts";
import {
  SOURCE_API,
  SOURCE_SEAT,
  TRANSPORT_API,
  TRANSPORT_SEAT,
  writeBlock,
  type CatalogModel,
} from "../src/catalog.ts";
import {
  TRANSPORT_COPILOT_CLI,
  TRANSPORT_OFFLINE,
  loadConfig,
  withSessionReviewers,
  withSessionVehicle,
  resetProjectRootCache,
} from "../src/config.ts";
import { currentPreferencesPath, setPreferencesPath, writePreferences } from "../src/preferences.ts";
import { setSeatIdentity } from "../src/transports/copilot.ts";
import {
  SETTING_AUTHORING_MODEL,
  SETTING_REVIEWER_MODEL,
  SETTING_REVIEWER_TRANSPORT,
  SETTING_TRANSPORT,
  settingValue,
  writeSettings,
} from "../src/settings.ts";
import { readRawSessionState } from "../src/progress.ts";
import {
  EXIT_BOUNDARY,
  EXIT_OK,
  EXIT_USAGE,
  ENGINE_MARKERS,
  applyCancellation,
  applyRestoration,
  asAPersonsClick,
  callerIsEngine,
  cancel,
  carryForward,
  close,
  configuredModelRefusal,
  authorDials,
  authorInFlight,
  dialsInUse,
  launchDials,
  identityClash,
  judgeCancellation,
  judgeRestoration,
  cardsSection,
  decideCards,
  insertSession,
  judgeCardsAtStart,
  judgeStartBoundary,
  judgeReleasePreflight,
  MalformedSlugError,
  parseSessionPlans,
  releaseSessionVersion,
  declare,
  handover,
  holdRelease,
  interrupt,
  personIsPresent,
  plan,
  report,
  judgeRollback,
  rollback,
  restore,
  reviewingVehicleRefusal,
  setSessionUseReading,
  STARTING_POINT,
  cardUnacceptedWork,
  lineToStartOn,
  missingSectionRefusal,
  start,
  steppedOverLines,
  waiveCard,
  waiveStop,
  defectReport,
  type SequenceFacts,
} from "../src/session.ts";
import { shownMark } from "../src/approvedPlan.ts";
import { OUTSIDE_COMMITS_ITEM, type OutsideCommits } from "../src/land.ts";
import { underRule } from "../src/rules.ts";
import { dispositionsPath, loopPath, planPath, readInstruction, readReport, writeInstruction, writeRun, writeWorkPlan } from "../src/driver.ts";
import {
  amendmentEntries,
  readTaskDeclaration,
  recordAmendment,
  recordSessionVerification,
  registerSessionStart,
  releasabilityOf,
  sessionIsReleasable,
  workBegunRefusal,
} from "../src/writers.ts";
import { cleanRepoAnswers, gitAnswers, makeAnsweredSandbox, seed, tempDir } from "./support/answers.ts";
import { SESSION_USE_STAND_IN } from "./support/repo.ts";

/** One verb's exit code and everything it wrote, so a refusal can be read. */
async function run(
  verb: () => number | Promise<number>,
): Promise<{ code: number; out: string; err: string }> {
  const collected = await capture(() => Promise.resolve(verb()));
  return { code: collected.value, out: collected.stdout, err: collected.stderr };
}

const SEED: Record<string, string> = {
  "docs/sessions/session-plan.md":
    "### Session 1 of 2: First things\n1. Register.\n2. **Build the widget.** Make it real.\n" +
    "3. Cross-provider verification.\n4. Close-out.\n\n" +
    "### Session 2 of 2: Second things\n1. Register.\n2. Polish it.\n",
  "dabbler.yaml":
    "schema_version: 1\n\ntesting:\n  suites:\n    - name: unit\n" +
    "      command: python -m pytest\n      expensive: true\n" +
    "      covers:\n        - src/\n        - tests/\n" +
    "      test_roots:\n        - tests\n      test_glob: \"test_*.py\"\n",
  "src/widget.py": "def widget():\n    return 1\n",
};

/** A state directory the writers can use, with git answering from a table. */
function stateDir(): { repo: string; sessionsDir: string; restore: () => void } {
  const repo = tempDir("state-");
  seed(repo, SEED);
  return {
    repo,
    sessionsDir: join(repo, "docs", "sessions"),
    restore: cleanRepoAnswers(repo),
  };
}

function sessionOf(sessionsDir: string, index = 0): Record<string, unknown> {
  const record = readRawSessionState(sessionsDir)!;
  return (record["sessions"] as Record<string, unknown>[])[index]!;
}

// --- Which session a start may have -------------------------------------------

describe("the boundary a start has to clear", () => {
  function facts(overrides: Partial<SequenceFacts> = {}): SequenceFacts {
    return {
      current: null,
      completed: [],
      cancelled: new Set<number>(),
      requested: null,
      ...overrides,
    };
  }

  it("takes the next sequential session when the caller names none", () => {
    assert.equal(judgeStartBoundary(facts()).requested, 1);
    assert.equal(judgeStartBoundary(facts({ completed: [1, 2] })).requested, 3);
  });

  it("takes the session in flight when one is, so a second start continues it", () => {
    // The ordinary way a pull continues: `session next --engine ...` called
    // again in the same session re-registers it.
    const ruling = judgeStartBoundary(facts({ current: 4, completed: [1, 2, 3] }));
    assert.deepEqual([ruling.requested, ruling.refusal], [4, null]);
  });

  it("refuses another session while one is in flight", () => {
    const ruling = judgeStartBoundary(facts({ current: 2, requested: 3, completed: [1] }));
    assert.match(String(ruling.refusal), /session 002 is still in flight/);
    assert.equal(ruling.exitCode, EXIT_BOUNDARY);
  });

  it("never re-opens a closed session", () => {
    const ruling = judgeStartBoundary(facts({ completed: [1, 2], requested: 1 }));
    assert.match(String(ruling.refusal), /already closed/);
  });

  it("refuses to start a cancelled session, naming the verb that undoes it", () => {
    // Starting it would erase the cancellation and the reason somebody
    // recorded for it.
    const ruling = judgeStartBoundary(facts({ cancelled: new Set([1]), requested: 1 }));
    assert.match(String(ruling.refusal), /dabbler session restore 1/);
  });

  it("steps over a cancelled session rather than leaving a hole", () => {
    // Cancelled work is settled, so "next" is the first session still
    // available to run rather than one past the highest closed number.
    assert.equal(
      judgeStartBoundary(facts({ completed: [1], cancelled: new Set([2, 3]) })).requested,
      4,
    );
  });

  it("refuses one out of sequence, naming the one it expected", () => {
    const ruling = judgeStartBoundary(facts({ completed: [1], requested: 5 }));
    assert.match(String(ruling.refusal), /not the next sequential session \(expected 2/);
  });
});

// --- Whose session it is ------------------------------------------------------

describe("whose line a start is on", () => {
  /** A repository whose main line's last session Dennis landed, asked about by `name`. */
  function asked(name: string, line: string | null, kept?: Parameters<typeof keepLine>[1]) {
    const repo = tempDir("line-");
    const main = join(repo, "docs", "sessions");
    seed(repo, {
      "docs/sessions/sessions.json": JSON.stringify({
        schemaVersion: 1, sessions: [{ number: 1, title: "Work", status: "complete", outcome: { committed: "c0ffee", pushed: true } }],
      }),
    });
    if (kept !== undefined) keepLine(repo, kept);
    const restore = gitAnswers([
      [["config", "user.name"], { stdout: name }],
      [(args) => args[0] === "log" && args.includes("c0ffee"), { stdout: "Dennis" }],
    ]);
    return run(() => {
      const on = lineToStartOn(kept?.line ? join(main, kept.line) : main, line);
      restore();
      return on === null ? 2 : on === main ? 0 : on === join(main, "kim-mills") ? 1 : 9;
    }).then((said) => ({ ...said, repo, main }));
  }

  it("is the main line for the person who landed its last session, who is asked nothing and has nothing kept", async () => {
    const said = await asked("Dennis", null);
    assert.equal(said.code, 0);
    assert.equal(said.err, "");
    assert.equal(keptLine(said.repo), null);
  });

  it("is the line of whoever closed its last session, where that session landed nothing", async () => {
    const repo = tempDir("line-last-");
    const main = join(repo, "docs", "sessions");
    const row = (number: number, committed: string | null) => ({ number, title: "Work", status: "complete", outcome: { committed, pushed: true } });
    seed(repo, { "docs/sessions/sessions.json": JSON.stringify({ schemaVersion: 5, sessions: [row(1, "c0ffee"), row(2, null)] }) });
    const restore = gitAnswers([
      [["config", "user.name"], { stdout: "Kim Mills" }],
      [(args) => args[0] === "log" && args.includes("c0ffee"), { stdout: "Dennis" }],
      [(args) => args[0] === "log" && args.includes("--grep=^Close session 2 of "), { stdout: "Kim Mills" }],
    ]);
    try {
      const said = await run(() => (lineToStartOn(main, null) === main ? 0 : 2));
      assert.equal(said.code, 0, said.err);
    } finally {
      restore();
    }
  });

  it("is asked of a git name the repository does not know, and said with both answers", async () => {
    const said = await asked("Kim Mills", null);
    assert.equal(said.code, 2);
    assert.match(said.err, /the main line of sessions in this repository is Dennis's/);
    assert.match(said.err, /--line own.*docs\/sessions\/kim-mills\/.*--line main/);
    assert.equal(keptLine(said.repo), null);
  });

  it("is asked under --json with both answers as the arguments that take them, in words that name no option", async () => {
    const repo = tempDir("line-json-");
    const main = join(repo, "docs", "sessions");
    seed(repo, {
      "docs/sessions/sessions.json": JSON.stringify({
        schemaVersion: 1, sessions: [{ number: 1, title: "Work", status: "complete", outcome: { committed: "c0ffee", pushed: true } }],
      }),
    });
    const restore = gitAnswers([
      [["config", "user.name"], { stdout: "Kim Mills" }],
      [(args) => args[0] === "log" && args.includes("c0ffee"), { stdout: "Dennis" }],
    ]);
    try {
      const argv = ["start", "--sessions-dir", main, "--json"];
      const answer = JSON.parse((await run(() => sessionVerb(argv))).out);
      assert.deepEqual(answer.ways_on, [
        { way: "own", args: ["session", ...argv, "--line=own"] },
        { way: "main", args: ["session", ...argv, "--line=main"] },
      ]);
      assert.match(answer.refusal, /Dennis's.*Kim Mills\?[^]*docs\/sessions\/kim-mills\//);
      assert.doesNotMatch(answer.refusal, /--line/);
      // What each answer does, from its own arguments; the plan it then wants is another refusal.
      await run(() => sessionVerb(answer.ways_on[0].args.slice(1)));
      assert.deepEqual(keptLine(repo), { gitName: "Kim Mills", line: "kim-mills" });
    } finally {
      restore();
    }
  });

  it("is what the person answered, kept for the next start, which asks nothing", async () => {
    const own = await asked("Kim Mills", "own");
    assert.equal(own.code, 1);
    assert.deepEqual(keptLine(own.repo), { gitName: "Kim Mills", line: "kim-mills" });
    const main = await asked("Kim Mills", "main");
    assert.equal(main.code, 0);
    assert.deepEqual(keptLine(main.repo), { gitName: "Kim Mills", line: null });
    assert.equal((await asked("Kim Mills", null, { gitName: "Kim Mills", line: "kim-mills" })).code, 1);
  });

  /** A main line whose session 1 Alice has in flight, with no session finished, started on by Bob. */
  function withAlicesSession(line: string | null, kept?: Parameters<typeof keepLine>[1], startedBy = "Alice", hasFolder = false) {
    const repo = tempDir("line-theirs-");
    const main = join(repo, "docs", "sessions");
    seed(repo, {
      "docs/sessions/sessions.json": JSON.stringify({ schemaVersion: 5, sessions: [{ number: 1, title: "Work", status: "in-progress", startedBy }] }),
    });
    if (hasFolder) mkdirSync(join(main, "bob"));
    if (kept !== undefined) keepLine(repo, kept);
    const restore = gitAnswers([[["config", "user.name"], { stdout: "Bob" }]]);
    return run(() => {
      const on = lineToStartOn(main, line);
      restore();
      return on === null ? 2 : on === main ? 0 : on === join(main, "bob") ? 1 : 9;
    }).then((said) => ({ ...said, kept: keptLine(repo) }));
  }

  it("is asked where somebody else's session is in flight, even of a person who answered before", async () => {
    for (const kept of [undefined, { gitName: "Bob", line: null }]) {
      const said = await withAlicesSession(null, kept);
      assert.equal(said.code, 2);
      assert.match(said.err, /session 1 is in flight on the main line, and Alice started it/);
      assert.match(said.err, /--line own.*docs\/sessions\/bob\/.*--line main/);
      assert.equal((await withAlicesSession("own", kept)).code, 1);
      assert.equal((await withAlicesSession("main", kept)).code, 0);
    }
    // A folder of their own from earlier work is no answer either, and none is kept for them.
    const established = await withAlicesSession(null, undefined, "Alice", true);
    assert.equal(established.code, 2);
    assert.equal(established.kept, null);
  });

  it("is not asked where the session in flight is the person's own, or names nobody", async () => {
    assert.equal((await withAlicesSession(null, undefined, "bob")).code, 0);
    const repo = tempDir("line-unnamed-");
    seed(repo, { "docs/sessions/sessions.json": JSON.stringify({ schemaVersion: 5, sessions: [{ number: 1, title: "Work", status: "in-progress" }] }) });
    const restore = gitAnswers([[["config", "user.name"], { stdout: "Bob" }]]);
    try {
      const main = join(repo, "docs", "sessions");
      assert.equal(lineToStartOn(main, null), main);
    } finally {
      restore();
    }
  });

  it("starts a new line at number 1, once its plan has that session", async () => {
    const state = stateDir();
    try {
      const line = join(state.sessionsDir, "kim-mills");
      mkdirSync(line);
      assert.match(String(missingSectionRefusal(line, 1)), /session 1 has no section in .*kim-mills/);
      keepLine(state.repo, { gitName: "Kim Mills", line: "kim-mills" });
      writeFileSync(join(line, "session-plan.md"), SEED["docs/sessions/session-plan.md"]!, "utf8");
      const started = await run(() => start(line, { engine: "claude-code", provider: "anthropic", refresh: async () => [] }));
      assert.equal(started.code, EXIT_OK, started.err);
      assert.equal(sessionOf(line)["number"], 1);
      assert.equal(sessionOf(line)["status"], "in-progress");
      assert.equal(existsSync(join(state.sessionsDir, "sessions.json")), false);
    } finally {
      state.restore();
    }
  });
});

describe("a release on a line that is not the main one", () => {
  it("is refused before anything is written, with where a release is run", async () => {
    const state = stateDir();
    try {
      keepLine(state.repo, { gitName: "Kim Mills", line: "kim-mills" });
      const line = join(state.sessionsDir, "kim-mills");
      seed(line, { "session-plan.md": "### Session 1 of 1: Release 1.0.0 (release: 1.0.0)\n" });
      const refused = await run(() => start(line, { engine: "framework", refresh: async () => [] }));
      assert.equal(refused.code, EXIT_BOUNDARY);
      assert.match(refused.err, /a release is run on the main line.*\(rule 10/s);
      assert.equal(readRawSessionState(line), null);
    } finally {
      state.restore();
    }
  });
});

describe("the identity a session in flight was registered under", () => {
  const asking = (overrides: Record<string, unknown> = {}) => ({
    engine: "claude-code",
    provider: null,
    model: null,
    effort: null,
    ...overrides,
  });
  const recorded = (block: Record<string, unknown> | null): Record<string, unknown> | null =>
    block === null ? null : { orchestrator: block };

  it("says nothing when the call agrees with the record", () => {
    assert.equal(
      identityClash(recorded({ engine: "claude-code", provider: "anthropic" }), asking()),
      null,
    );
  });

  it("refuses a value that contradicts the record", () => {
    // Start pressed a second time with a different engine picked: the block
    // is rewritten whole, so the ledger would then say this session was run
    // by an engine that ran only part of it.
    const clash = identityClash(
      recorded({ engine: "claude-code" }),
      asking({ engine: "codex" }),
    );
    assert.match(String(clash), /registered with engine 'claude-code', not 'codex'/);
  });

  it("reads an omission on either side as not stated, never as a difference", () => {
    // A seat's identity resolves only with a model, so continuing without
    // repeating `--model` has to be a continuation.
    assert.equal(
      identityClash(recorded({ engine: "copilot", model: "gpt-5-6-luna" }), asking({ engine: "copilot" })),
      null,
    );
  });

  it("authorDials takes a flag over the checkout, and leaves out what the engine has no way to take", () => {
    const root = tempDir("session-dials-");
    writeSettings(root, { "dabbler.authoringEffort": "low", "dabbler.authoringContextSize": "long_context" });
    const chosen = authorDials(root, "claude-code", "claude-opus-5-6");
    assert.equal(chosen.effort.used, "low");
    assert.deepEqual([chosen.contextSize.asked, chosen.contextSize.used], ["long_context", null]);
    assert.equal(authorDials(root, "claude-code", null, { effort: "max" }).effort.used, "max");
  });

  it("ignores effort, which is a dial on the same worker", () => {
    assert.equal(
      identityClash(
        recorded({ engine: "copilot", effort: "high" }),
        asking({ engine: "copilot", effort: "low" }),
      ),
      null,
    );
  });

  it("keeps a field the continuing call did not state instead of erasing it", () => {
    // The half the guard alone got wrong: it let the omission THROUGH, and
    // the write then assigned the block whole from what it was given -- so a
    // seat's session continued without `--model` lost the model it was
    // registered with, the record then saying a seat ran it with no seat.
    const kept = carryForward(
      recorded({ engine: "copilot", provider: "openai", model: "gpt-5-6-luna", effort: "high" }),
      asking({ engine: "copilot", provider: "openai" }),
    );
    assert.deepEqual(kept, {
      engine: "copilot",
      provider: "openai",
      model: "gpt-5-6-luna",
      effort: "high",
    });
  });

  it("takes what the call states over what the record holds", () => {
    const stated = carryForward(
      recorded({ engine: "copilot", model: "old" }),
      asking({ engine: "copilot", model: "new" }),
    );
    assert.equal(stated.model, "new");
  });
});

describe("what a start refuses before a session exists", () => {
  it("refuses Gemini CLI as an engine, names the ones that remain, and writes nothing", async () => {
    const state = stateDir();
    try {
      const refused = await run(() =>
        start(state.sessionsDir, { engine: "gemini", provider: "google" }),
      );
      assert.equal(refused.code, EXIT_USAGE);
      assert.match(refused.err, /Gemini CLI is no longer a supported engine/);
      assert.match(refused.err, /claude-code or copilot/);
      assert.match(refused.err, /Google models still review/);
      assert.equal(readRawSessionState(state.sessionsDir), null);
    } finally {
      state.restore();
    }
  });

  it("refuses a session the plan has no section for, naming the heading to add", async () => {
    const state = stateDir();
    writeFileSync(join(state.sessionsDir, "session-plan.md"), "### Session 2 of 2: Second things\n1. Polish it.\n", "utf8");
    try {
      const refused = await run(() => start(state.sessionsDir, { engine: "claude-code", provider: "anthropic" }));
      assert.equal(refused.code, EXIT_USAGE);
      assert.match(refused.err, /session 1 has no section in .*session-plan\.md/);
      assert.match(refused.err, /### Session 1: <title>/);
      assert.match(refused.err, /a planned session is committed before it starts/);
      assert.equal(readRawSessionState(state.sessionsDir), null);
    } finally {
      state.restore();
    }
  });

  it("refuses a tree that already carries work, in the declaration's own words", async () => {
    // The sample's session 1 registered over a change, answered its plan,
    // and was paused inside the same `next` when the declaration refused the
    // tree -- a condition fully known at `start`. So `start` asks the same
    // question, with the same sentence, before any work and before the pull.
    const state = stateDir();
    const dirty = gitAnswers([
      [["rev-parse", "--show-toplevel"], { stdout: state.repo.split("\\").join("/") }],
      [["status", "--porcelain"], { stdout: "?? .vscode/launch.json\n" }],
    ]);
    try {
      const refused = await run(() =>
        start(state.sessionsDir, { engine: "claude-code", provider: "anthropic" }),
      );
      assert.notEqual(refused.code, EXIT_OK);
      assert.ok(refused.err.includes(`start: refused -- ${workBegunRefusal(1, [".vscode/launch.json"])}`), refused.err);
      assert.match(refused.err, /--commit-changes .*--undo-changes/);
      // Session 1's leavings are a new project's own files, and it says so.
      assert.ok(refused.err.includes(STARTING_POINT), refused.err);
      assert.equal(readRawSessionState(state.sessionsDir), null);
    } finally {
      dirty();
      state.restore();
    }
  });

  it("answers a start refused over uncommitted changes with both ways on as data, under --json", async () => {
    // An interface offers the ways on from fields, never by searching what
    // the start printed for a flag.
    const state = stateDir();
    const dirty = gitAnswers([
      [["rev-parse", "--show-toplevel"], { stdout: state.repo.split("\\").join("/") }],
      [["config", "user.name"], { stdout: "Dennis" }],
      [["status", "--porcelain"], { stdout: "?? .vscode/launch.json\n" }],
    ]);
    try {
      const argv = ["start", "--engine", "claude-code", "--provider", "anthropic", "--sessions-dir", state.sessionsDir, "--json"];
      const refused = await run(() => sessionVerb(argv));
      assert.notEqual(refused.code, EXIT_OK);
      assert.deepEqual(JSON.parse(refused.out), {
        registered: false,
        session: null,
        refusal: underRule(1, workBegunRefusal(1, [".vscode/launch.json"])),
        starting_point: true,
        ways_on: [
          { way: "commit", args: ["session", ...argv, "--commit-changes"] },
          { way: "undo", args: ["session", ...argv, "--undo-changes"] },
        ],
      });
      // The person reading a terminal is told what they always were.
      assert.match(refused.err, /start: refused -- /);
      assert.equal(readRawSessionState(state.sessionsDir), null);
    } finally {
      dirty();
      state.restore();
    }
  });

  it("copies the plan section's Refs: line onto the session's row, and writes none for a section without one", async () => {
    const starting = async (plan: string): Promise<Record<string, unknown>> => {
      const state = stateDir();
      try {
        writeFileSync(join(state.sessionsDir, "session-plan.md"), plan, "utf8");
        const started = await run(() => start(state.sessionsDir, { engine: "claude-code", provider: "anthropic" }));
        assert.equal(started.code, EXIT_OK, started.err);
        return sessionOf(state.sessionsDir);
      } finally {
        state.restore();
      }
    };
    const plan = "### Session 1 of 2: First\n\nRefs: REQ-12, #340 (partly)  \n\nBuild it.\n\n### Session 2 of 2: Second\n";
    assert.equal((await starting(plan))["refs"], "REQ-12, #340 (partly)");
    // Another section's line, and one quoted in a fence, are not this session's.
    const none = "### Session 1 of 2: First\n\n```\nRefs: REQ-1\n```\n\n### Session 2 of 2: Second\n\nRefs: REQ-13\n";
    assert.equal("refs" in (await starting(none)), false);
  });

  it("says a start that wrote its record is registered, and which session, under --json, with nothing else on stdout", async () => {
    const state = stateDir();
    try {
      const argv = ["start", "--engine", "claude-code", "--provider", "anthropic", "--sessions-dir", state.sessionsDir, "--json"];
      const started = await run(() => sessionVerb(argv));
      assert.equal(started.code, EXIT_OK, started.err);
      assert.deepEqual(JSON.parse(started.out), { registered: true, session: 1, refusal: null, starting_point: false, ways_on: [] });
      assert.equal(sessionOf(state.sessionsDir)["status"], "in-progress");
    } finally {
      state.restore();
    }
  });

  it("keeps the start commit of the session in flight when a second start continues it", async () => {
    // Session 391's walk: Start Session pressed again mid-session moved the
    // anchor onto a commit the person had made, and the reviewer never saw
    // the work before it.
    const state = stateDir();
    state.restore();
    let head = "1".repeat(40);
    const restore = cleanRepoAnswers(state.repo, [[["rev-parse", "HEAD"], () => ({ stdout: head })]]);
    try {
      const options = { engine: "claude-code", provider: "anthropic" };
      assert.equal((await run(() => start(state.sessionsDir, options))).code, EXIT_OK);
      assert.equal(sessionOf(state.sessionsDir)["startCommit"], "1".repeat(40));
      head = "2".repeat(40);
      const again = await run(() => start(state.sessionsDir, options));
      assert.equal(again.code, EXIT_OK, again.err);
      assert.equal(sessionOf(state.sessionsDir)["startCommit"], "1".repeat(40));
    } finally {
      restore();
    }
  });

  it("refuses an engine's --commit-changes and --undo-changes, naming the person, and commits nothing", async () => {
    // 2026-10-02: an engine answered --commit-changes at a start and a
    // cancelled session's never-verified skeleton landed on the trunk. What
    // becomes of a dead session's work is the person's to say; the start
    // itself stays the engine's.
    const state = stateDir();
    const calls: string[][] = [];
    const answers = cleanRepoAnswers(state.repo, [
      [(args) => { calls.push([...args]); return false; }, {}],
      [["status", "--porcelain"], { stdout: " M src/widget.py\n" }],
    ]);
    try {
      for (const flag of ["commitChanges", "undoChanges"] as const) {
        const refused = await run(() =>
          start(state.sessionsDir, { engine: "claude-code", provider: "anthropic", [flag]: true, byEngine: true }),
        );
        assert.equal(refused.code, EXIT_BOUNDARY, flag);
        assert.match(refused.err, /is a person's verb, never the engine's: it decides what becomes of a cancelled session's uncommitted work/);
        assert.match(refused.err, /--commit-changes or --undo-changes/);
      }
      assert.ok(!calls.some((args) => args[0] === "commit" || args[0] === "checkout"), JSON.stringify(calls));
      assert.equal(readRawSessionState(state.sessionsDir), null);
      // With neither flag an engine's start is refused over the changes as before, and told who answers.
      const plain = await run(() => start(state.sessionsDir, { engine: "claude-code", provider: "anthropic", byEngine: true }));
      assert.notEqual(plain.code, EXIT_OK);
      assert.match(plain.err, /a person runs the same start with --commit-changes/);
    } finally {
      answers();
      state.restore();
    }
  });

  it("commits and pushes the uncommitted changes with --commit-changes, then registers", async () => {
    const state = stateDir();
    const calls: string[][] = [];
    let committed = false;
    const answers = cleanRepoAnswers(state.repo, [
      [(args) => { calls.push([...args]); return false; }, {}],
      [["status", "--porcelain"], () => ({ stdout: committed ? "" : " M src/widget.py\n?? notes.txt\n" })],
      [["commit"], () => { committed = true; return { code: 0 }; }],
      [["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"], { stdout: "origin/main" }],
      [["push"], { code: 0 }],
    ]);
    try {
      const started = await run(() =>
        start(state.sessionsDir, { engine: "claude-code", provider: "anthropic", commitChanges: true }),
      );
      assert.equal(started.code, EXIT_OK, started.err);
      assert.ok(calls.some((args) => args.join(" ") === "add -- src/widget.py notes.txt"), JSON.stringify(calls));
      // Session 1's are what the project began from, and the commit says so.
      assert.ok(calls.some((args) => args[0] === "commit" && String(args[2]) === asFrameworkMessage("Starting point")));
      assert.ok(calls.some((args) => args[0] === "push"));
      assert.equal(sessionOf(state.sessionsDir)["status"], "in-progress");
    } finally {
      answers();
      state.restore();
    }
  });

  it("undoes the uncommitted changes with --undo-changes, keeping a copy outside the repository, then registers", async () => {
    const state = stateDir();
    seed(state.repo, { "src/widget.py": "def widget():\n    return 2\n", "notes.txt": "keep me\n" });
    const calls: string[][] = [];
    const answers = cleanRepoAnswers(state.repo, [
      [(args) => { calls.push([...args]); return false; }, {}],
      [["status", "--porcelain"], () => ({ stdout: existsSync(join(state.repo, "notes.txt")) ? " M src/widget.py\n?? notes.txt\n" : "" })],
      [["cat-file", "-e", "HEAD:src/widget.py"], { code: 0 }],
      [["cat-file", "-e"], { code: 128 }],
      [["checkout", "HEAD", "--"], { code: 0 }],
    ]);
    try {
      const started = await run(() =>
        start(state.sessionsDir, { engine: "claude-code", provider: "anthropic", undoChanges: true }),
      );
      assert.equal(started.code, EXIT_OK, started.err);
      const folder = /a copy of each file is in (.+)$/m.exec(started.out)?.[1] ?? "";
      assert.ok(folder !== "" && !folder.startsWith(state.repo), started.out);
      assert.equal(readFileSync(join(folder, "notes.txt"), "utf8"), "keep me\n");
      assert.equal(readFileSync(join(folder, "src", "widget.py"), "utf8"), "def widget():\n    return 2\n");
      assert.equal(existsSync(join(state.repo, "notes.txt")), false);
      assert.ok(calls.some((args) => args.join(" ") === "checkout HEAD -- src/widget.py"), JSON.stringify(calls));
      assert.equal(sessionOf(state.sessionsDir)["status"], "in-progress");
    } finally {
      answers();
      state.restore();
    }
  });

  it("is refused where its own pull brings in a session somebody else has in flight, and leaves that row as it came", async () => {
    const state = stateDir();
    const alices = { schemaVersion: 5, sessions: [{ number: 1, title: "Work", status: "in-progress", startedBy: "Alice" }] };
    const answers = cleanRepoAnswers(state.repo, [
      [["remote", "get-url", "origin"], { stdout: "https://example.invalid/team/work.git" }],
      [["ls-remote"], { code: 0 }],
      [["symbolic-ref", "--short", "HEAD"], { stdout: "main" }],
      [["fetch"], { code: 0 }],
      [["merge-base", "--is-ancestor"], { code: 1 }],
      [["merge-base"], { stdout: "a".repeat(40) }],
      [["merge", "--ff-only"], () => {
        seed(state.repo, { "docs/sessions/sessions.json": JSON.stringify(alices) });
        return { code: 0 };
      }],
      [["branch"], { code: 0 }],
    ]);
    try {
      const refused = await run(() => start(state.sessionsDir, { engine: "claude-code", provider: "anthropic" }));
      assert.notEqual(refused.code, EXIT_OK);
      assert.match(refused.err, /session 1 is in flight on the main line, and Alice started it/);
      assert.deepEqual(readRawSessionState(state.sessionsDir), alices);
    } finally {
      answers();
      state.restore();
    }
  });

  it("says in one line when the origin does not answer, and registers anyway", async () => {
    // The tutorial's origin was a hosting page's address, and the push at
    // the land was the first thing to meet it -- after all the work. With an
    // upstream set, the pull is not attempted against it either.
    const state = stateDir();
    const unanswered = cleanRepoAnswers(state.repo, [
      [["remote", "get-url", "origin"], { stdout: "https://dev.azure.com/org/project/_settings/repositories?repo=abc" }],
      [["ls-remote", "--heads", "origin"], { code: 128, stderr: "fatal: unable to update url base from redirection" }],
      [["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"], { stdout: "origin/main" }],
      [["pull"], { code: 1, stderr: "fatal: unable to update url base from redirection" }],
    ]);
    try {
      const started = await run(() =>
        start(state.sessionsDir, { engine: "claude-code", provider: "anthropic" }),
      );
      assert.equal(started.code, EXIT_OK, started.err);
      // Exactly one line about the remote: the origin's, and no pull line
      // after it, whatever words a pull line would use.
      const lines = started.out.split("\n").filter((line) => /origin|remote|pull/i.test(line));
      assert.equal(lines.length, 1, started.out);
      assert.match(lines[0] ?? "", /did not answer as a git remote \(fatal: unable to update url base from redirection\)/);
      assert.match(lines[0] ?? "", /git remote set-url origin/);
      assert.equal(sessionOf(state.sessionsDir)["status"], "in-progress");
    } finally {
      unanswered();
      state.restore();
    }
  });

  it("starts on a machine vehicle it cannot reach when the reviewing vehicle does not use it", async () => {
    // Authoring runs through the engine's own CLI and the reviewers resolve
    // their own vehicle, so the machine value decides nothing for this
    // session unless it is also the reviewing one.
    const state = stateDir();
    setSessionUseReading((config, checkout, _engine, provider) =>
      reviewingVehicleRefusal(config, checkout, provider),
    );
    try {
      writeSettings(state.repo, {
        [SETTING_TRANSPORT]: TRANSPORT_COPILOT_CLI,
        [SETTING_REVIEWER_TRANSPORT]: TRANSPORT_OFFLINE,
      });
      resetProjectRootCache();
      const started = await run(() =>
        start(state.sessionsDir, { engine: "claude-code", provider: "anthropic" }),
      );
      assert.equal(started.code, EXIT_OK, started.err);
      assert.ok(!started.err.includes("copilot-cli"), started.err);
    } finally {
      setSessionUseReading(SESSION_USE_STAND_IN);
      resetProjectRootCache();
      state.restore();
    }
  });

  it("starts with the vehicle and reviewer the START names, where the repository's saved reviewer could not review this author", async () => {
    // Through `start` itself, every check in its order. The saved reviewer is
    // the worst case -- the authoring model itself, on the direct API -- and
    // the start names the seat and a reviewer only the seat lists.
    const state = stateDir();
    // Exactly these two keys and no third: a catalog block is believed only
    // for the key set it was read with, and a suite that left the developer's
    // own third key in place would judge nothing and pass.
    const every = ["DABBLER_ANTHROPIC_API_KEY", "DABBLER_OPENAI_API_KEY", "DABBLER_GEMINI_API_KEY"];
    const held = every.map((name) => [name, process.env[name]] as const);
    for (const name of every) delete process.env[name];
    for (const name of every.slice(0, 2)) process.env[name] = "k";
    const seat = { host: "https://github.com", login: "someone" };
    const model = (id: string, provider: string): CatalogModel => ({
      id,
      provider,
      provider_source: "vendor-endpoint",
      display_name: id,
      enabled: true,
      price_category: null,
      cost: null,
      listed_at: "2026-09-11T00:00:00Z",
    });
    setSessionUseReading((config, checkout, _engine, provider) => reviewingVehicleRefusal(config, checkout, provider));
    try {
      setSeatIdentity(seat);
      writeBlock(TRANSPORT_API, {
        refreshed_at: "2026-09-11T00:00:00Z",
        source: SOURCE_API,
        scope: { providers: ["anthropic", "openai"] },
        models: [model("claude-opus-5", "anthropic"), model("gpt-5.6-sol", "openai")],
        retired: [],
      });
      writeBlock(TRANSPORT_SEAT, {
        refreshed_at: "2026-09-11T00:00:00Z",
        source: SOURCE_SEAT,
        scope: { seat_host: seat.host, seat_login: seat.login },
        models: [model("gpt-5.6-luna", "openai")],
        retired: [],
      });
      writeSettings(state.repo, {
        [SETTING_REVIEWER_TRANSPORT]: TRANSPORT_API,
        [SETTING_REVIEWER_MODEL]: "claude-opus-5",
      });
      resetProjectRootCache();
      const author = { engine: "claude-code", provider: "anthropic", model: "claude-opus-5", refresh: async () => [] };

      // As the repository is saved, this author cannot be reviewed: refused.
      const refused = await run(() => start(state.sessionsDir, author));
      assert.notEqual(refused.code, EXIT_OK);

      // With the vehicle and the reviewer the start names, it registers, and
      // the session's row carries them -- the repository's settings untouched.
      const started = await run(() =>
        start(state.sessionsDir, { ...author, reviewerTransport: TRANSPORT_COPILOT_CLI, reviewerModel: "gpt-5.6-luna" }),
      );
      assert.equal(started.code, EXIT_OK, started.err);
      const row = sessionOf(state.sessionsDir);
      assert.equal(row["reviewerTransport"], TRANSPORT_COPILOT_CLI);
      assert.equal(row["reviewerModel"], "gpt-5.6-luna");
      assert.equal(settingValue(state.repo, SETTING_REVIEWER_MODEL), "claude-opus-5");

      // **A continuation names none of them, and that is "not stated".**
      // Re-registering the session in flight is how a pull carries on: it is
      // judged on what the session's START named, not on the repository's
      // saved reviewer it never used, and its row keeps what it carried.
      const continued = await run(() => start(state.sessionsDir, author));
      assert.equal(continued.code, EXIT_OK, continued.err);
      const after = sessionOf(state.sessionsDir);
      assert.equal(after["reviewerTransport"], TRANSPORT_COPILOT_CLI);
      assert.equal(after["reviewerModel"], "gpt-5.6-luna");
    } finally {
      setSeatIdentity(null);
      setSessionUseReading(SESSION_USE_STAND_IN);
      resetProjectRootCache();
      for (const [name, value] of held) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
      state.restore();
    }
  });

  it("reads the catalog before any check that can refuse", async () => {
    // A machine that had never read its catalog refused a seat's model the
    // refresh would have recorded, and told the operator to run it by hand.
    const state = stateDir();
    setSessionUseReading((config, checkout, _engine, provider) =>
      reviewingVehicleRefusal(config, checkout, provider),
    );
    try {
      writeSettings(state.repo, { [SETTING_REVIEWER_TRANSPORT]: TRANSPORT_COPILOT_CLI });
      resetProjectRootCache();
      let refreshed = false;
      const refused = await run(() =>
        start(state.sessionsDir, {
          engine: "claude-code",
          provider: "anthropic",
          refresh: async () => {
            refreshed = true;
            return [];
          },
        }),
      );
      assert.notEqual(refused.code, EXIT_OK);
      assert.equal(refreshed, true);
    } finally {
      setSessionUseReading(SESSION_USE_STAND_IN);
      resetProjectRootCache();
      state.restore();
    }
  });

  it("takes the authoring model this checkout chose when the call names none", async () => {
    // The other half of the same rule: a setting no reader consumes is a
    // control that reports success and changes nothing.
    const state = stateDir();
    try {
      writeSettings(state.repo, { [SETTING_AUTHORING_MODEL]: "claude-opus-5" });
      resetProjectRootCache();
      const started = await run(() =>
        start(state.sessionsDir, { engine: "claude-code", provider: "anthropic" }),
      );
      assert.equal(started.code, EXIT_OK, started.err);
      assert.equal(
        (sessionOf(state.sessionsDir)["orchestrator"] as Record<string, unknown>)["model"],
        "claude-opus-5",
      );
    } finally {
      resetProjectRootCache();
      state.restore();
    }
  });
});

describe("the model of a session in flight", () => {
  it("is kept when the session is started again after the default model changed, and another named is refused", async () => {
    // 2026-12-24: a repository with no choice of its own, its session in
    // flight, and the machine's default model changed under it.
    const state = stateDir();
    const model = (): unknown => (sessionOf(state.sessionsDir)["orchestrator"] as Record<string, unknown>)["model"];
    const author = { engine: "claude-code", provider: "anthropic" };
    try {
      writePreferences({ engine: "claude-code", authoringModel: "claude-opus-5" });
      const started = await run(() => start(state.sessionsDir, author));
      assert.equal(started.code, EXIT_OK, started.err);
      assert.equal(model(), "claude-opus-5");

      writePreferences({ authoringModel: "claude-sonnet-5" });
      const again = await run(() => start(state.sessionsDir, author));
      assert.equal(again.code, EXIT_OK, again.err);
      assert.equal(model(), "claude-opus-5");

      const another = await run(() => start(state.sessionsDir, { ...author, model: "claude-sonnet-5" }));
      assert.equal(another.code, EXIT_BOUNDARY);
      assert.match(another.err, /registered with model 'claude-opus-5'/);
      assert.equal(model(), "claude-opus-5");
    } finally {
      writePreferences({ engine: "", authoringModel: "" });
      state.restore();
    }
  });
});

describe("why a start cannot reach its reviewer, and only the ways forward that fix it", () => {
  const KEYS = ["DABBLER_ANTHROPIC_API_KEY", "DABBLER_OPENAI_API_KEY", "DABBLER_GEMINI_API_KEY"];
  const SEAT = { host: "https://github.com", login: "someone" };

  function row(id: string, provider: string): CatalogModel {
    return {
      id,
      provider,
      provider_source: "vendor-endpoint",
      display_name: id,
      enabled: true,
      price_category: null,
      cost: null,
      listed_at: "2026-09-11T00:00:00Z",
    };
  }

  /** A checkout whose reviewing vehicle is `vehicle`, with only these keys set. */
  function checkout(vehicle: string, keys: string[]): { root: string; restore: () => void } {
    const root = tempDir("reviewer-stop-");
    const held = KEYS.map((name) => [name, process.env[name]] as const);
    for (const name of KEYS) delete process.env[name];
    for (const name of keys) process.env[name] = "k";
    const ungit = gitAnswers([[["rev-parse", "--show-toplevel"], { stdout: root.split("\\").join("/") }]]);
    writeSettings(root, { [SETTING_REVIEWER_TRANSPORT]: vehicle });
    resetProjectRootCache();
    return {
      root,
      restore: () => {
        writePreferences({ role: "reviewer", selected: "" });
        ungit();
        resetProjectRootCache();
        for (const [name, value] of held) {
          if (value === undefined) delete process.env[name];
          else process.env[name] = value;
        }
      },
    };
  }

  it("offers another vendor on either side for a vendor conflict, and no key or vehicle", () => {
    const { root, restore } = checkout(TRANSPORT_API, ["DABBLER_OPENAI_API_KEY"]);
    try {
      writeBlock(TRANSPORT_API, {
        refreshed_at: "2026-09-11T00:00:00Z",
        source: SOURCE_API,
        scope: { providers: ["openai"] },
        models: [row("gpt-5.6-sol", "openai")],
        retired: [],
      });
      writePreferences({ role: "reviewer", selected: "gpt-5.6-sol" });
      const refusal = String(reviewingVehicleRefusal(loadConfig(undefined, root), root, "openai").refusal);
      assert.match(refusal, /never from the author's vendor/);
      assert.equal(refusal, underRule(2, refusal.replace(/ \(rule 2: .*$/s, "")));
      assert.match(refusal, /--reviewer-model/);
      assert.match(refusal, /--authoring-model/);
      assert.doesNotMatch(refusal, /auth set|--reviewer-transport|transport\.profile|\['/);
    } finally {
      restore();
    }
  });

  it("tells a seat never read from a seat that lists nothing, and offers signing in only for the first", () => {
    const { root, restore } = checkout(TRANSPORT_COPILOT_CLI, []);
    try {
      setSeatIdentity(SEAT);
      writeBlock(TRANSPORT_SEAT, {
        refreshed_at: "2026-09-11T00:00:00Z",
        source: SOURCE_SEAT,
        scope: { seat_host: SEAT.host, seat_login: SEAT.login },
        models: [],
        retired: [],
      });
      const empty = String(reviewingVehicleRefusal(loadConfig(undefined, root), root, "anthropic").refusal);
      assert.match(empty, /lists no model/);
      // A block recorded for another seat is a seat this machine has not read.
      setSeatIdentity({ host: SEAT.host, login: "someone-else" });
      const unread = String(reviewingVehicleRefusal(loadConfig(undefined, root), root, "anthropic").refusal);
      assert.match(unread, /has not read/);
      // Neither is a conflict of vendors, so neither is said as a rule.
      assert.doesNotMatch(`${empty} ${unread}`, /\(rule \d+: /);
      assert.match(unread, /dabbler discovery refresh/);
      assert.match(unread, /copilot login/);
      assert.doesNotMatch(unread, /auth set|--reviewer-model/);
      assert.notEqual(empty, unread);
    } finally {
      setSeatIdentity(null);
      restore();
    }
  });

  it("says which reason keeps a chosen reviewer off its list", () => {
    const { root, restore } = checkout(TRANSPORT_API, ["DABBLER_ANTHROPIC_API_KEY", "DABBLER_OPENAI_API_KEY"]);
    try {
      writeBlock(TRANSPORT_API, {
        refreshed_at: "2026-09-11T00:00:00Z",
        source: SOURCE_API,
        scope: { providers: ["anthropic", "openai"] },
        models: [row("claude-opus-5", "anthropic"), row("gpt-5.6-terra", "openai")],
        retired: [],
      });
      writePreferences({ role: "reviewer", selected: "claude-opus-5" });
      assert.match(
        String(configuredModelRefusal(root, "claude-opus-5", "claude-code")),
        /the authoring model itself.*\(rule 2: /s,
      );
      writePreferences({ role: "reviewer", selected: "no-such-model" });
      assert.match(
        String(configuredModelRefusal(root, "claude-opus-5", "claude-code")),
        /vehicle does not list it(?!.*\(rule )/s,
      );
      const unlisted = String(reviewingVehicleRefusal(loadConfig(undefined, root), root, "anthropic").refusal);
      assert.match(unlisted, /no vendor's list on this machine names it(?!.*\(rule )/s);
    } finally {
      restore();
    }
  });

  it("says a chosen reviewer with no key on this machine as a missing key, and no rule", () => {
    const { root, restore } = checkout(TRANSPORT_API, ["DABBLER_ANTHROPIC_API_KEY"]);
    try {
      writeBlock(TRANSPORT_API, {
        refreshed_at: "2026-09-11T00:00:00Z",
        source: SOURCE_API,
        scope: { providers: ["anthropic"] },
        models: [row("claude-opus-5", "anthropic"), row("gpt-5.6-terra", "openai")],
        retired: [],
      });
      writePreferences({ role: "reviewer", selected: "gpt-5.6-terra" });
      const keyless = String(reviewingVehicleRefusal(loadConfig(undefined, root), root, "anthropic").refusal);
      assert.match(keyless, /holds no \S+ key(?!.*\(rule )/s);
    } finally {
      restore();
    }
  });

  it("names where a refused authoring model was chosen: the machine's default, this checkout, or this call", () => {
    // The operator's machine held Claude Code as its default engine and a
    // Copilot model as its default model. A repository naming neither was
    // refused -- and sent to its own settings file, which it does not have.
    const { root, restore } = checkout(TRANSPORT_API, ["DABBLER_ANTHROPIC_API_KEY", "DABBLER_OPENAI_API_KEY"]);
    try {
      writeBlock(TRANSPORT_API, {
        refreshed_at: "2026-09-11T00:00:00Z",
        source: SOURCE_API,
        scope: { providers: ["anthropic", "openai"] },
        models: [row("claude-opus-5", "anthropic"), row("gpt-5.6-terra", "openai")],
        retired: [],
      });
      writePreferences({ engine: "claude-code", authoringModel: "gpt-5.6-luna" });
      const machine = String(configuredModelRefusal(root, "gpt-5.6-luna", "claude-code"));
      assert.match(machine, /preferences\.json/);
      assert.match(machine, /--mine/);
      assert.doesNotMatch(machine, /settings\.json/);
      // The same model in this checkout's own file is this checkout's.
      mkdirSync(join(root, ".vscode"), { recursive: true });
      writeFileSync(join(root, ".vscode", "settings.json"), JSON.stringify({ "dabbler.authoringModel": "gpt-5.6-sol" }));
      const here = String(configuredModelRefusal(root, "gpt-5.6-sol", "claude-code"));
      assert.match(here, /settings\.json/);
      assert.doesNotMatch(here, /preferences\.json/);
      // One no saved layer holds was typed on this call.
      const typed = String(configuredModelRefusal(root, "gpt-5.6-typed", "claude-code"));
      assert.match(typed, /--model/);
      assert.doesNotMatch(typed, /settings\.json|preferences\.json/);
    } finally {
      writePreferences({ engine: "", authoringModel: "" });
      restore();
    }
  });

  it("judges a start on the reviewing vehicle IT names, whose list is where its reviewers were chosen from", () => {
    // The reviewers a session is started with are picked from a vehicle's
    // list. Judged on the repository's saved vehicle instead, a reviewer only
    // the seat lists is "not listed" -- refused for being chosen correctly.
    const { root, restore } = checkout(TRANSPORT_API, ["DABBLER_ANTHROPIC_API_KEY", "DABBLER_OPENAI_API_KEY"]);
    try {
      setSeatIdentity(SEAT);
      writeBlock(TRANSPORT_API, {
        refreshed_at: "2026-09-11T00:00:00Z",
        source: SOURCE_API,
        scope: { providers: ["anthropic", "openai"] },
        models: [row("claude-haiku-4.5", "anthropic"), row("gpt-5.6-sol", "openai")],
        retired: [],
      });
      writeBlock(TRANSPORT_SEAT, {
        refreshed_at: "2026-09-11T00:00:00Z",
        source: SOURCE_SEAT,
        scope: { seat_host: SEAT.host, seat_login: SEAT.login },
        models: [row("gpt-5.6-luna", "openai")],
        retired: [],
      });
      const named = withSessionReviewers(loadConfig(undefined, root), { reviewer: "gpt-5.6-luna" });
      // On the repository's own vehicle, the direct API, nothing lists it.
      assert.match(String(reviewingVehicleRefusal(named, root, "anthropic").refusal), /reviewing vehicle 'api'/);
      // On the vehicle the start names, the seat, it is the seat's own model.
      assert.equal(reviewingVehicleRefusal(withSessionVehicle(named, TRANSPORT_COPILOT_CLI), root, "anthropic").refusal, null);
    } finally {
      setSeatIdentity(null);
      restore();
    }
  });

  it("judges the reviewers THIS start names, the auxiliary included, over the repository's saved ones", () => {
    // The operator started one session with a Claude author in a repository
    // whose saved Primary Reviewer is Claude's, and was refused with no way
    // to name another for that session. And a one-session author and primary
    // routinely land on the saved auxiliary's vendor, which nothing said
    // until the first dispute.
    const { root, restore } = checkout(TRANSPORT_API, [
      "DABBLER_ANTHROPIC_API_KEY",
      "DABBLER_OPENAI_API_KEY",
      "DABBLER_GEMINI_API_KEY",
    ]);
    try {
      writeBlock(TRANSPORT_API, {
        refreshed_at: "2026-09-11T00:00:00Z",
        source: SOURCE_API,
        scope: { providers: ["anthropic", "google", "openai"] },
        models: [
          row("claude-haiku-4.5", "anthropic"),
          row("gpt-5.6-terra", "openai"),
          row("gpt-5.6-sol", "openai"),
          row("gemini-3.8-flash", "google"),
        ],
        retired: [],
      });
      writePreferences({ role: "reviewer", selected: "claude-haiku-4.5" });
      const config = loadConfig(undefined, root);
      const refusalFor = (named: Record<string, string>): string | null =>
        reviewingVehicleRefusal(withSessionReviewers(config, named), root, "anthropic").refusal;

      // The saved reviewer is the author's vendor: refused, as it always was.
      assert.match(String(refusalFor({})), /never from the author's vendor/);
      // A primary named for this session is the one judged.
      assert.equal(refusalFor({ reviewer: "gpt-5.6-terra" }), null);
      assert.match(String(refusalFor({ reviewer: "claude-haiku-4.5" })), /never from the author's vendor/);
      // A named auxiliary is judged at the start: a third vendor passes, the
      // named primary's and the author's are refused AS the auxiliary.
      assert.equal(refusalFor({ reviewer: "gpt-5.6-terra", "auxiliary-reviewer": "gemini-3.8-flash" }), null);
      for (const taken of ["gpt-5.6-sol", "claude-haiku-4.5"]) {
        const refused = String(refusalFor({ reviewer: "gpt-5.6-terra", "auxiliary-reviewer": taken }));
        assert.match(refused, /^the Auxiliary Reviewer cannot be reached/, refused);
        assert.match(refused, /third voice/, refused);
      }

      // **An auxiliary NOBODY named is not judged at a start, whatever is
      // saved.** A machine that reaches two vendors has no third voice for any
      // session, and every ordinary start there registers: the auxiliary is
      // resolved, and refused, at a dispute. So a start that names a primary
      // and no auxiliary registers too -- with the repository's saved
      // auxiliary on the author's vendor, and again on the named primary's.
      for (const saved of ["claude-haiku-4.5", "gpt-5.6-sol"]) {
        writePreferences({ role: "auxiliary-reviewer", selected: saved });
        const unnamed = withSessionReviewers(loadConfig(undefined, root), { reviewer: "gpt-5.6-terra" });
        assert.equal(reviewingVehicleRefusal(unnamed, root, "anthropic").refusal, null, saved);
        // The same saved auxiliary, NAMED for the session, is what is refused.
        assert.match(String(refusalFor({ reviewer: "gpt-5.6-terra", "auxiliary-reviewer": saved })), /third voice/);
      }
    } finally {
      writePreferences({ role: "reviewer", selected: "" });
      writePreferences({ role: "auxiliary-reviewer", selected: "" });
      restore();
    }
  });

  it("reads a chosen reviewer by the model it names, whichever spelling of it the list uses", () => {
    // The operator picked a vendor's dated id on a machine whose list spells
    // the same model its own way. The pane, `configuration explain` and the
    // dispatch all took it; the start alone compared the strings.
    const { root, restore } = checkout(TRANSPORT_API, ["DABBLER_ANTHROPIC_API_KEY", "DABBLER_OPENAI_API_KEY"]);
    try {
      writeBlock(TRANSPORT_API, {
        refreshed_at: "2026-09-11T00:00:00Z",
        source: SOURCE_API,
        scope: { providers: ["anthropic", "openai"] },
        models: [row("claude-haiku-4.5", "anthropic"), row("gpt-5.6-terra", "openai")],
        retired: [],
      });
      writePreferences({ role: "reviewer", selected: "claude-haiku-4-5-20251001" });
      assert.equal(configuredModelRefusal(root, "gpt-5.6-terra", "codex"), null);
      // A model no spelling of which is listed is still refused.
      writePreferences({ role: "reviewer", selected: "claude-haiku-9-20251001" });
      assert.match(String(configuredModelRefusal(root, "gpt-5.6-terra", "codex")), /does not list it/);
    } finally {
      restore();
    }
  });
});

describe("registering a session", () => {
  it("moves an earlier run's record for the same number under superseded-runs, and names it", async () => {
    // A reset or a renumbering reuses a number, and the loop took the old
    // completed run over as the new session's.
    const state = stateDir();
    seed(state.repo, {
      ".dabbler/runs/s1/driver/run.json": '{"phase": "complete"}\n',
      ".dabbler/runs/s1/rounds.jsonl": "{}\n",
    });
    try {
      const started = await run(() =>
        start(state.sessionsDir, { engine: "claude-code", provider: "anthropic" }),
      );
      assert.equal(started.code, EXIT_OK, started.err);
      const folder = /record for session \d+ was moved to (.+)$/m.exec(started.out)?.[1] ?? "";
      assert.ok(folder.startsWith(join(state.repo, ".dabbler", "superseded-runs", "s1-")), started.out);
      assert.equal(readFileSync(join(folder, "driver", "run.json"), "utf8"), '{"phase": "complete"}\n');
      assert.equal(existsSync(join(state.repo, ".dabbler", "runs", "s1")), false);
    } finally {
      state.restore();
    }
  });

  it("records the provider resolved from the model, not the one the flag named", async () => {
    // The field's sessions.json carried `provider: openai` beside a Claude
    // model for sixteen sessions, while the change log named Anthropic.
    const state = stateDir();
    const every = ["DABBLER_ANTHROPIC_API_KEY", "DABBLER_OPENAI_API_KEY", "DABBLER_GEMINI_API_KEY"];
    const held = every.map((name) => [name, process.env[name]] as const);
    for (const name of every) delete process.env[name];
    process.env["DABBLER_ANTHROPIC_API_KEY"] = "k";
    try {
      writeBlock(TRANSPORT_API, {
        refreshed_at: "2026-09-11T00:00:00Z",
        source: SOURCE_API,
        scope: { providers: ["anthropic"] },
        models: [
          {
            id: "claude-opus-5",
            provider: "anthropic",
            provider_source: "vendor-endpoint",
            display_name: "claude-opus-5",
            enabled: true,
            price_category: null,
            cost: null,
            listed_at: "2026-09-11T00:00:00Z",
          },
        ],
        retired: [],
      });
      const asking = { engine: "claude-code", provider: "openai", model: "claude-opus-5", refresh: async () => [] };
      const started = await run(() => start(state.sessionsDir, asking));
      assert.equal(started.code, EXIT_OK, started.err);
      assert.equal((sessionOf(state.sessionsDir)["orchestrator"] as Record<string, unknown>)["provider"], "anthropic");
      // A pull repeats the same flags, and the label it repeats is not a clash.
      const continued = await run(() => start(state.sessionsDir, asking));
      assert.equal(continued.code, EXIT_OK, continued.err);
    } finally {
      for (const [name, value] of held) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
      state.restore();
    }
  });

  it("continues silently under the identity on the record, twice over", async () => {
    // A pull sends the identity on every registering call, and an idempotent
    // path has to stay idempotent.
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, {
        engine: "claude-code",
        provider: "anthropic",
      });
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const again = await run(() =>
          start(state.sessionsDir, { engine: "claude-code", provider: "anthropic" }),
        );
        assert.equal(again.code, EXIT_OK);
      }
      assert.deepEqual(sessionOf(state.sessionsDir)["orchestrator"], {
        engine: "claude-code",
        provider: "anthropic",
        identityProvenance: "direct",
      });
    } finally {
      state.restore();
    }
  });

  it("refuses a different engine and leaves the record exactly as it was", async () => {
    // A refusal that half-wrote the identity would be worse than the
    // overwrite it replaces.
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, {
        engine: "claude-code",
        provider: "anthropic",
      });
      const other = await run(() =>
        start(state.sessionsDir, { engine: "codex", provider: "openai" }),
      );
      assert.equal(other.code, EXIT_BOUNDARY);
      assert.match(other.err, /claude-code/);
      assert.match(other.err, /codex/);
      assert.deepEqual(sessionOf(state.sessionsDir)["orchestrator"], {
        engine: "claude-code",
        provider: "anthropic",
        identityProvenance: "direct",
      });
    } finally {
      state.restore();
    }
  });

  it("records the effort and context size asked for and used, says once what is left out, and never refuses", async () => {
    const state = stateDir();
    try {
      const args = { engine: "claude-code", provider: "anthropic", model: "claude-opus-5-6" };
      const started = await run(() =>
        start(state.sessionsDir, { ...args, effort: "high", contextSize: "long_context" }),
      );
      assert.equal(started.code, EXIT_OK);
      assert.match(started.out, /claude-code on claude-opus-5-6, effort high, context size engine default\./);
      assert.equal(started.out.match(/is left out/g)?.length, 1);
      const recorded = sessionOf(state.sessionsDir)["orchestrator"] as Record<string, unknown>;
      assert.deepEqual(
        [recorded["effort"], recorded["effortUsed"], recorded["contextSize"], recorded["contextSizeUsed"]],
        ["high", "high", "long_context", "engine default"],
      );
      assert.equal(authorInFlight(state.sessionsDir)?.["effortUsed"], "high");
      // A session in flight is launched as its start recorded it, whatever is chosen since.
      writeSettings(state.repo, { "dabbler.authoringEffort": "low" });
      assert.deepEqual(dialsInUse(launchDials(state.sessionsDir, "claude-code", "claude-opus-5-6")), {
        effort: "high",
        contextSize: null,
      });
      assert.equal((await run(() => start(state.sessionsDir, args))).code, EXIT_OK);
      assert.deepEqual(sessionOf(state.sessionsDir)["orchestrator"], recorded);
    } finally {
      state.restore();
    }
  });

  it("records an undocumented engine exactly as it was given", async () => {
    // Session 137 took `codex` out of every engine list a reader picks from
    // and left the name working: the documents say untested, not
    // unsupported. Refusing it would strand whoever is already mid-plan on
    // it for no gain, and the identity machinery does not care which name it
    // stores -- so the one thing that must hold is that the ledger says what
    // it was told, with no substitution and no silent promotion.
    const state = stateDir();
    try {
      const registered = await run(() =>
        start(state.sessionsDir, { engine: "codex", provider: "openai" }),
      );
      assert.equal(registered.code, EXIT_OK);
      assert.deepEqual(sessionOf(state.sessionsDir)["orchestrator"], {
        engine: "codex",
        provider: "openai",
        effortUsed: "engine default",
        contextSizeUsed: "engine default",
        identityProvenance: "direct",
      });
    } finally {
      state.restore();
    }
  });

  it("says what drives a session next -- the loop, then the waiter -- and never `session next`, the declaration or the affected tests", async () => {
    // The declaration and the affected tests were the typed lifecycle's
    // recipe, printed at the one moment an engine had just read the managed
    // body saying the framework does them. `session next` was worse: under a
    // live loop it takes the lease and ends it.
    const state = stateDir();
    try {
      const registered = await run(() =>
        start(state.sessionsDir, { engine: "codex", provider: "openai" }),
      );
      assert.equal(registered.code, EXIT_OK);
      assert.match(registered.out, /Next: the AI runs `dabbler session next --sessions-dir/);
      assert.match(registered.out, /`answer_command`.*background/);
      assert.doesNotMatch(registered.out, /session wait|run --mailbox|declare|affected/);
    } finally {
      state.restore();
    }
  });

  it("names each declaration nothing reads any more, and registers anyway", async () => {
    const state = stateDir();
    const machine = join(tempDir("retired-preferences-"), "preferences.json");
    const before = currentPreferencesPath();
    try {
      setPreferencesPath(machine);
      writeFileSync(machine, '{"schema_version":1,"mechanic":"unattended","mechanic_model":"m"}', "utf8");
      seed(state.repo, {
        ".vscode/settings.json": '{ "dabbler.mechanic": "unattended", "dabbler.mechanicModel": "m" }\n',
        "docs/modules.yaml": "modules:\n- slug: model\n",
        "dabbler.yaml":
          "schema_version: 1\ntesting:\n  suites:\n  - name: unit\n    command: npm test\n    covers: ['.']\n    expensive: true\n    module: model\n" +
          "  selection:\n    repo_wide: ['.']\n" +
          "modules:\n  model:\n    sharedFiles: [build.props]\n",
      });
      resetProjectRootCache();
      const registered = await run(() => start(state.sessionsDir, { engine: "codex", provider: "openai" }));
      assert.equal(registered.code, EXIT_OK, registered.err);
      assert.match(registered.out, /docs\/modules\.yaml is no longer read/);
      assert.match(registered.out, /sharedFiles in dabbler\.yaml is no longer read/);
      assert.match(registered.out, /module and against in dabbler\.yaml are no longer read/);
      assert.match(registered.out, /testing\.selection rules and repo_wide in dabbler\.yaml are no longer read/);
      for (const key of ["dabbler\\.mechanic", "dabbler\\.mechanicModel", "mechanic", "mechanic_model"]) {
        assert.equal(registered.out.match(new RegExp(`^start: ${key} in .* is retired`, "gm"))?.length, 1, key);
      }
    } finally {
      setPreferencesPath(before);
      state.restore();
      resetProjectRootCache();
    }
  });

  it("removes the Stop hook an earlier framework installed, leaves another hook alone, and installs none", async () => {
    // Every repository where a Claude Code session ever registered carries
    // the entry, and a hook whose verb no longer exists exits 2 -- a block
    // on every end of turn. The removal runs where the install ran; a
    // registration under another engine touches nothing.
    const stale = {
      hooks: {
        Stop: [
          { hooks: [{ type: "command", command: "dabbler session hook-stop --sessions-dir docs/sessions" }] },
          { hooks: [{ type: "command", command: "echo the operator's own" }] },
        ],
        PreToolUse: [{ hooks: [{ type: "command", command: "echo keep" }] }],
      },
      theme: "dark",
    };
    const codex = stateDir();
    try {
      mkdirSync(join(codex.repo, ".claude"), { recursive: true });
      writeFileSync(join(codex.repo, ".claude", "settings.json"), JSON.stringify(stale), "utf8");
      const registered = await run(() =>
        start(codex.sessionsDir, { engine: "codex", provider: "openai" }),
      );
      assert.equal(registered.code, EXIT_OK);
      assert.deepEqual(JSON.parse(readFileSync(join(codex.repo, ".claude", "settings.json"), "utf8")), stale);
    } finally {
      codex.restore();
    }
    const claude = stateDir();
    try {
      mkdirSync(join(claude.repo, ".claude"), { recursive: true });
      writeFileSync(join(claude.repo, ".claude", "settings.json"), JSON.stringify(stale), "utf8");
      const registered = await run(() =>
        start(claude.sessionsDir, { engine: "claude-code", provider: "anthropic" }),
      );
      assert.equal(registered.code, EXIT_OK);
      assert.match(registered.out, /removed the stop gate from/);
      // On the row, so the declaration gate exempts this edit and no other.
      assert.equal((sessionOf(claude.sessionsDir)["orchestrator"] as Record<string, unknown>)["hookRemoved"], true);
      const settings = JSON.parse(readFileSync(join(claude.repo, ".claude", "settings.json"), "utf8"));
      // Only the framework's entry went; the operator's hooks and keys are as written.
      assert.deepEqual(settings, {
        hooks: {
          Stop: [{ hooks: [{ type: "command", command: "echo the operator's own" }] }],
          PreToolUse: stale.hooks.PreToolUse,
        },
        theme: "dark",
      });
      // Registering again writes nothing: there is nothing left to remove.
      const again = await run(() =>
        start(claude.sessionsDir, { engine: "claude-code", provider: "anthropic" }),
      );
      assert.equal(again.code, EXIT_OK);
      assert.doesNotMatch(again.out, /stop gate/);
      // And a repository that never had the entry gets no file at all.
      const fresh = stateDir();
      try {
        await run(() => start(fresh.sessionsDir, { engine: "claude-code", provider: "anthropic" }));
        assert.equal(existsSync(join(fresh.repo, ".claude")), false);
      } finally {
        fresh.restore();
      }
    } finally {
      claude.restore();
    }
  });
});

// --- Cancel and restore -------------------------------------------------------

describe("what a cancellation is allowed to say", () => {
  it("refuses one already cancelled", () => {
    const ruling = judgeCancellation({ status: "cancelled" }, 1);
    assert.match(String(ruling.refusal), /already cancelled/);
  });

  it("refuses an engine's unforced cancel of the session it is working, names the blocked report, and writes nothing", async () => {
    // Session 213 made every in-flight cancel a forced one; the author's own
    // unforced cancel was added so a session that should not go on had an
    // exit. On 2026-10-02 an engine used it over a check it could have
    // amended, then started and cancelled the five sessions after it. The
    // exit is the blocked report, which leaves the session in flight and
    // names the person; cancelling is theirs, forced or not.
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, { engine: "claude-code" });
      const unfinished = join(state.repo, "half-written.txt");
      writeFileSync(unfinished, "work in progress\n", "utf8");

      const result = await run(() => cancel(state.sessionsDir, 1, { reason: "the plan names a file that does not exist", engine: true }));
      assert.equal(result.code, EXIT_BOUNDARY);
      assert.match(result.err, /`session cancel` is a person's verb, never the engine's/);
      assert.match(result.err, /Report the step blocked and say why; a person cancels from the Work Explorer/);
      assert.equal(sessionOf(state.sessionsDir)["status"], "in-progress");
      assert.equal(sessionOf(state.sessionsDir)["cancelledReason"], undefined);
      assert.equal(readFileSync(unfinished, "utf8"), "work in progress\n");

      // A person's, unforced, by number: taken, and the tree left alone.
      const person = await run(() => cancel(state.sessionsDir, 1, { reason: "the objective moved to session 3", engine: false }));
      assert.equal(person.code, EXIT_OK, person.err);
      assert.equal(sessionOf(state.sessionsDir)["status"], "cancelled");
      assert.equal(sessionOf(state.sessionsDir)["cancelledReason"], "the objective moved to session 3");
      assert.equal(readFileSync(unfinished, "utf8"), "work in progress\n");
    } finally {
      state.restore();
    }
  });

  it("keeps the status it had, so a restore has something to go back to", () => {
    const record: Record<string, unknown> = { status: "in-progress" };
    applyCancellation(record, "stop", "2026-09-03T00:00:00Z");
    assert.deepEqual(record, {
      status: "cancelled",
      preCancelStatus: "in-progress",
      cancelledReason: "stop",
      cancelledAt: "2026-09-03T00:00:00Z",
    });
  });

  it("keeps no prior status that a restore could not put back", () => {
    const record: Record<string, unknown> = { status: "something-else" };
    applyCancellation(record, "stop", "2026-09-03T00:00:00Z");
    assert.ok(!("preCancelStatus" in record));
  });
});

describe("what a restoration puts back", () => {
  it("refuses a session that was never cancelled", () => {
    assert.match(
      String(judgeRestoration({ status: "in-progress" }, 1).refusal),
      /nothing to restore/,
    );
    assert.equal(judgeRestoration({ status: "cancelled" }, 1).refusal, null);
  });

  it("puts back the status the session actually carried, and clears the rest", () => {
    const record: Record<string, unknown> = {
      status: "cancelled",
      preCancelStatus: "in-progress",
      cancelledReason: "stop",
      cancelledAt: "2026-09-03T00:00:00Z",
    };
    assert.equal(applyRestoration(record, "resumed"), "in-progress");
    assert.deepEqual(record, { status: "in-progress", restoredReason: "resumed" });
  });

  it("falls back to not-started when the record kept no prior status", () => {
    const record: Record<string, unknown> = { status: "cancelled" };
    assert.equal(applyRestoration(record, ""), "not-started");
    assert.ok(!("restoredReason" in record));
  });
});

describe("cancelling and restoring through the verb", () => {
  it("rolls back only for a person, and rules which session it returns to the start of", async () => {
    // The refusals, each writing nothing: an engine (cancelling and rolling
    // back are a person's); a session not on record, one that has not
    // started, and a cancelled one (restore's). A session in flight or
    // completed is the target, and everything after it goes with it. What
    // a rollback does when allowed is walked over a real repository.
    const rows = [
      { number: 1, status: "complete" },
      { number: 2, status: "cancelled" },
      { number: 3, status: "in-progress" },
      { number: 4, status: "not-started" },
    ];
    assert.deepEqual(judgeRollback(rows, null), { target: 3, through: 3, refusal: null });
    assert.deepEqual(judgeRollback(rows, 1), { target: 1, through: 3, refusal: null });
    assert.match(String(judgeRollback(rows, 2).refusal), /session 002 is cancelled.*dabbler session restore 2/);
    assert.match(String(judgeRollback(rows, 4).refusal), /session 004 has not started; there is nothing to roll back/);
    assert.match(String(judgeRollback(rows, 9).refusal), /no session 009 on record/);
    assert.match(String(judgeRollback([{ number: 1, status: "complete" }], null).refusal), /nothing is in flight; name the session/);

    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, { engine: "claude-code" });
      const engine = await run(() => rollback(state.sessionsDir, { reason: "x", engine: true }));
      assert.equal(engine.code, EXIT_BOUNDARY);
      assert.match(engine.err, /`session rollback` is a person's verb, never the engine's/);
      assert.match(engine.err, /Report the step blocked and say why; a person rolls back from the Work Explorer/);
      const planned = await run(() => rollback(state.sessionsDir, { reason: "x", sessionNumber: 2, engine: false }));
      assert.equal(planned.code, EXIT_BOUNDARY);
      assert.match(planned.err, /session 002 has not started/);
      assert.equal(sessionOf(state.sessionsDir)["status"], "in-progress");
      assert.equal(sessionOf(state.sessionsDir)["cancelledReason"], undefined);

      // The hard line: a session that released is never reached or passed. A
      // tag and a listing cannot be unpublished, and the release run again
      // would collide with its own tag.
      writeFileSync(
        join(state.sessionsDir, "session-plan.md"),
        "### Session 1 of 2: First things\n1. Register.\n\n### Session 2 of 2: Release 1.0.0 (release: 1.0.0)\n1. Register.\n",
        "utf8",
      );
      const path = join(state.sessionsDir, "sessions.json");
      const closed = JSON.parse(readFileSync(path, "utf8"));
      closed.sessions[0].status = "complete";
      closed.sessions[1].status = "complete";
      writeFileSync(path, JSON.stringify(closed), "utf8");
      for (const target of [1, 2]) {
        const refused = await run(() => rollback(state.sessionsDir, { reason: "x", sessionNumber: target, engine: false }));
        assert.equal(refused.code, EXIT_BOUNDARY, String(target));
        assert.match(refused.err, /session 002 released 1\.0\.0, and a rollback cannot reach or pass a session that released/);
        assert.match(refused.err, /Nothing was changed/);
      }
      assert.equal(sessionOf(state.sessionsDir, 1)["status"], "complete");
    } finally {
      state.restore();
    }
  });

  it("refuses an engine's forced cancel by name and writes nothing, and takes a person's", async () => {
    // The proof of 2026-09-08: the AI cancelled its own registration with
    // --force and drove another folder's session from the wrong window.
    assert.equal(callerIsEngine({}), false);
    // Every engine, not one: the measured markers and the framework's own. A
    // person's own COPILOT_* variable is not a marker.
    for (const name of ENGINE_MARKERS) assert.equal(callerIsEngine({ [name]: "1" }), true, name);
    assert.deepEqual(
      ["CLAUDECODE", "COPILOT_CLI", "COPILOT_AGENT_SESSION_ID", "DABBLER_ENGINE_TERMINAL"].filter(
        (name) => !ENGINE_MARKERS.includes(name),
      ),
      [],
    );
    assert.equal(callerIsEngine({ COPILOT_OTEL_FILE_EXPORTER_PATH: "C:/logs" }), false);
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, { engine: "claude-code" });
      const engine = await run(() => cancel(state.sessionsDir, 1, { reason: "wrong window", force: true, engine: true }));
      assert.equal(engine.code, EXIT_BOUNDARY);
      assert.match(engine.err, /`session cancel --force` is a person's verb, never the engine's/);
      // And the engine's way is the blocked report: it has no cancel of its own.
      assert.match(engine.err, /Report the step blocked and say why; a person cancels from the Work Explorer/);
      assert.equal(sessionOf(state.sessionsDir)["status"], "in-progress");
      const person = await run(() => cancel(state.sessionsDir, 1, { reason: "stop", force: true, engine: false }));
      assert.equal(person.code, EXIT_OK);
      assert.equal(sessionOf(state.sessionsDir)["status"], "cancelled");
    } finally {
      state.restore();
    }
  });

  it("refuses an engine's forced close in the same words and writes nothing", async () => {
    // The beta of 2026-09-20 ended with uncommitted code by an engine's own
    // hand: a forced close skips the working-tree gate and closes the plan.
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, { engine: "copilot" });
      const before = readFileSync(join(state.sessionsDir, "sessions.json"), "utf8");
      const engine = await run(() => close(state.sessionsDir, { forced: true, engine: true }));
      assert.equal(engine.code, EXIT_BOUNDARY);
      assert.match(engine.err, /`session close --force` is a person's verb, never the engine's/);
      assert.match(engine.err, /Report the step blocked/);
      assert.equal(readFileSync(join(state.sessionsDir, "sessions.json"), "utf8"), before);
    } finally {
      state.restore();
    }
  });

  it("finds a person at a click or wherever no engine marker is, terminal or not", async () => {
    // A VS Code terminal on Windows may report no interactive stdin, and the
    // person typing in it is still a person.
    assert.equal(personIsPresent({}), true);
    for (const name of ENGINE_MARKERS) assert.equal(personIsPresent({ [name]: "1" }), false, name);
    // A click is a person, whatever the editor's own environment carries.
    assert.equal(await asAPersonsClick(() => personIsPresent({ CLAUDECODE: "1" })), true);
  });

  it("refuses an engine at each of a person's three verbs in one sentence, the verb and what it does apart", async () => {
    // One sentence, so an AI is told the same thing -- and the same thing to
    // do instead -- wherever it reaches for a verb that is not its own.
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, { engine: "codex" });
      const refusals = [
        await run(() => cancel(state.sessionsDir, 1, { reason: "x", force: true, engine: true })),
        await run(() => close(state.sessionsDir, { forced: true, engine: true })),
        await run(() => holdRelease(state.sessionsDir, { reason: "x", engine: true })),
      ];
      const verbs = ["cancel --force", "close --force", "hold-release"];
      for (const [index, refusal] of refusals.entries()) {
        assert.equal(refusal.code, EXIT_BOUNDARY, verbs[index]);
        assert.ok(
          refusal.err.includes(`refused -- \`session ${verbs[index]}\` is a person's verb, never the engine's: it `),
          refusal.err,
        );
        assert.ok(refusal.err.includes(", and that judgement is not the engine's to make. "), refusal.err);
        // What to do instead is the same at all three: an engine has no
        // cancel, close or hold of its own.
        assert.ok(refusal.err.includes("Report the step blocked and say why; a person "), refusal.err);
      }
      assert.equal(sessionOf(state.sessionsDir)["status"], "in-progress");
    } finally {
      state.restore();
    }
  });

  it("writes the cancellation and answers with the status", async () => {
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, { engine: "claude-code" });
      const result = await run(() =>
        cancel(state.sessionsDir, 1, { reason: "stop", force: true }),
      );
      assert.equal(result.code, EXIT_OK);
      assert.equal(result.out, platformNewlines('{"session": 1, "status": "cancelled"}\n'));
      const record = sessionOf(state.sessionsDir);
      assert.equal(record["status"], "cancelled");
      assert.equal(record["cancelledReason"], "stop");

      const back = await run(() => restore(state.sessionsDir, 1, { reason: "resumed" }));
      assert.equal(back.out, platformNewlines('{"session": 1, "status": "in-progress"}\n'));
      assert.equal(sessionOf(state.sessionsDir)["status"], "in-progress");
    } finally {
      state.restore();
    }
  });

  it("commits the framework's own three files under its message, and leaves every other change uncommitted", async () => {
    const repo = tempDir("cancel-commit-");
    seed(repo, {
      ...SEED,
      "docs/sessions/project-work-plan.md": "# Work plan\n",
      "docs/sessions/activity-log.json": '{ "entries": [] }\n',
    });
    const sessionsDir = join(repo, "docs", "sessions");
    const calls: string[][] = [];
    const recorded = (answer: { stdout?: string; code?: number }) => (args: readonly string[]) => {
      calls.push([...args]);
      return answer;
    };
    const restoreGit = cleanRepoAnswers(repo, [
      // The three framework files are changed, and so is src/widget.py.
      [
        (args) => args[0] === "status" && args.includes("--"),
        recorded({
          stdout:
            " M docs/sessions/activity-log.json\n M docs/sessions/project-work-plan.md\n?? docs/sessions/sessions.json\n",
        }),
      ],
      [(args) => ["add", "commit", "push", "stash", "checkout", "reset", "restore"].includes(args[0]!), recorded({})],
    ]);
    try {
      registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
      writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 2\n", "utf8");

      const result = await run(() => cancel(sessionsDir, 1, { reason: "stop", force: true }));
      assert.equal(result.code, EXIT_OK, result.err);

      const named = (args: readonly string[]): string[] =>
        args.slice(args.indexOf("--") + 1).map((path) => path.split("\\").join("/").split("/").slice(-1)[0]!).sort();
      const THREE = ["activity-log.json", "project-work-plan.md", "sessions.json"];
      const commit = calls.find((args) => args[0] === "commit");
      assert.ok(commit, JSON.stringify(calls));
      assert.equal(commit[commit.indexOf("-m") + 1], asFrameworkMessage("Cancel session 1 of sessions"));
      // By pathspec, so nothing else staged rides along.
      assert.deepEqual(named(commit), THREE);
      assert.deepEqual(named(calls.find((args) => args[0] === "add")!), THREE);
      // The unrelated change is never named, and nothing is unwound; the
      // transcript's own commit follows (its test is below), and with no
      // upstream nothing is pushed.
      assert.ok(!calls.some((args) => args.some((arg) => arg.includes("widget.py"))), JSON.stringify(calls));
      assert.deepEqual(calls.slice(0, 3).map((args) => args[0]), ["status", "add", "commit"]);
      assert.ok(!calls.some((args) => args[0] === "push"), JSON.stringify(calls));
      assert.equal(readFileSync(join(repo, "src", "widget.py"), "utf8"), "def widget():\n    return 2\n");
    } finally {
      restoreGit();
    }
  });

  it("commits a page that says cancelled, after the cancellation's own commit", async () => {
    // `.dabbler/runs/` is this machine's: the page is the one record of a
    // cancelled session a second developer can read.
    const repo = tempDir("cancel-page-");
    seed(repo, SEED);
    const sessionsDir = join(repo, "docs", "sessions");
    const calls: string[][] = [];
    const restoreGit = cleanRepoAnswers(repo, [
      [["rev-parse", "HEAD"], { stdout: "a".repeat(40) }],
      [
        (args) => ["add", "commit"].includes(args[0]!),
        (args) => {
          calls.push([...args]);
          return {};
        },
      ],
    ]);
    try {
      registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
      const result = await run(() => cancel(sessionsDir, 1, { reason: "the publish failed", force: true }));
      assert.equal(result.code, EXIT_OK, result.err);
      const page = readFileSync(join(repo, "docs", "transcripts", "session-001.html"), "utf8");
      assert.match(page, /CANCELLED/);
      assert.match(page, /the publish failed/);
      const commits = calls.filter((args) => args[0] === "commit");
      assert.equal(commits.at(-1)![commits.at(-1)!.indexOf("-m") + 1], asFrameworkMessage("Transcript for session 001"));
      assert.deepEqual(commits.at(-1)!.slice(-1), ["docs/transcripts/session-001.html"]);
    } finally {
      restoreGit();
    }
  });

  it("refuses a session number the record does not carry", async () => {
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, { engine: "claude-code" });
      const result = await run(() => cancel(state.sessionsDir, 9, { reason: "stop" }));
      assert.equal(result.code, EXIT_USAGE);
      assert.match(result.err, /no session 009 on record/);
    } finally {
      state.restore();
    }
  });
});

// --- The plan prose -----------------------------------------------------------

describe("recording the plan prose", () => {
  it("renders the work plan around the prose it was handed when no session is in progress", async () => {
    const state = stateDir();
    try {
      const result = await run(() =>
        plan(state.sessionsDir, { body: "Two sessions, then stop." }),
      );
      assert.equal(result.code, EXIT_OK);
      assert.match(
        readFileSync(join(state.sessionsDir, "project-work-plan.md"), "utf8"),
        /Two sessions, then stop\./,
      );
    } finally {
      state.restore();
    }
  });

  it("refuses when neither the prose nor a file carrying it was given", async () => {
    const state = stateDir();
    try {
      const result = await run(() => plan(state.sessionsDir, {}));
      assert.equal(result.code, EXIT_USAGE);
      assert.match(result.err, /inline or from a file/);
    } finally {
      state.restore();
    }
  });
});

// --- A row the focused checkout wrote ----------------------------------------

describe("a ledger row the retired focused checkout wrote", () => {
  it("is still read: a row carrying its checkout declares like any other", async () => {
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, { engine: "claude-code" });
      const path = join(state.sessionsDir, "sessions.json");
      const raw = JSON.parse(readFileSync(path, "utf8")) as { sessions: Record<string, unknown>[] };
      raw.sessions[0]!["checkout"] = { module: "persister", path: join(state.repo, "..", "repo.persister") };
      writeFileSync(path, JSON.stringify(raw, null, 2), "utf8");
      const declared = await run(() => declare(state.sessionsDir, { task: "Do it.", releasable: false }));
      assert.equal(declared.code, EXIT_OK, declared.err);
      assert.notEqual(readTaskDeclaration(state.sessionsDir, 1), null);
    } finally {
      state.restore();
    }
  });
});

// --- A report that answers an instruction already replaced -----------------------

describe("a report that answers an instruction already replaced", () => {
  it("names the waiter under a live loop, and `session next` only where no loop is driving", async () => {
    // A stale seq is ordinary under a loop: an operator's Send re-issues the
    // instruction while the AI works. The refusal used to send its reader to
    // `session next`, which takes the live loop's lease and ends it.
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, { engine: "claude-code" });
      writeInstruction(state.repo, 1, {
        schema_version: 1, seq: 5, kind: "step", session_number: 1,
        issued_at: "2026-09-20T10:00:00-04:00", step_id: "widget", ask: "Make the widget real.",
        answer_schema: "driver-report.schema.json",
        answer_command: "dabbler session report --seq 5 --step widget ...",
      });
      const stale = { seq: 4, stepId: "widget", status: "done", notes: "made it real" };

      const alone = await run(() => report(state.sessionsDir, stale));
      assert.equal(alone.code, EXIT_BOUNDARY);
      assert.match(alone.err, /outstanding instruction is 5 and this report answers 4/);
      assert.match(alone.err, /`dabbler session next`/);

      mkdirSync(join(state.repo, ".dabbler", "runs", "s1", "driver"), { recursive: true });
      writeFileSync(loopPath(state.repo, 1), JSON.stringify({ pid: 1, at: new Date().toISOString() }));
      const driven = await run(() => report(state.sessionsDir, stale));
      assert.equal(driven.code, EXIT_BOUNDARY);
      assert.match(driven.err, /Run `dabbler session wait` again and answer what it prints/);
      assert.doesNotMatch(driven.err, /session next/);
    } finally {
      state.restore();
    }
  });
});

// --- An answer file that says whose it is ----------------------------------------

describe("an answer file, which says whose it is", () => {
  const PLAN_BODY = {
    task: "Make the widget real.",
    steps: [{ id: "widget", ask: "Make the widget real.", files: ["src/widget.py"], checks: [{ argv: [process.execPath, "-e", "0"] }] }],
  };

  /** A sandbox with session 1 registered and the instruction `fields` outstanding. */
  function owing(fields: Record<string, unknown>): { repo: string; sessionsDir: string; restore: () => void } {
    const state = stateDir();
    registerSessionStart(state.sessionsDir, 1, { engine: "claude-code" });
    writeInstruction(state.repo, 1, {
      schema_version: 1, seq: 1, session_number: 1, issued_at: "2026-11-16T10:00:00-05:00",
      answer_command: "dabbler session report --seq 1 --answer-file <path>",
      ...fields,
    } as Parameters<typeof writeInstruction>[2]);
    return state;
  }

  function answerWith(state: { repo: string; sessionsDir: string }, body: unknown): Promise<{ code: number; out: string; err: string }> {
    const path = join(tempDir("answer-"), "answer.json");
    writeFileSync(path, JSON.stringify(body), "utf8");
    return run(() => report(state.sessionsDir, { seq: 1, answerFile: path }));
  }

  const PLAN_STEP = { kind: "step", step_id: "plan", ask: "Plan session 1.", answer_schema: "driver-work-plan.schema.json" };

  it("refuses a plan that leaves out session_number, naming what to add, and records nothing", async () => {
    // A leftover file from an earlier session carried no number, and was
    // declared as this session's plan.
    const state = owing(PLAN_STEP);
    try {
      const answered = await answerWith(state, PLAN_BODY);
      assert.equal(answered.code, EXIT_USAGE);
      assert.match(answered.err, /refused -- the answer file does not say whose it is; add "session_number": 1/);
      assert.equal(existsSync(planPath(state.repo, 1)), false);
    } finally {
      state.restore();
    }
  });

  it("accepts a plan carrying this session's number", async () => {
    const state = owing(PLAN_STEP);
    try {
      const answered = await answerWith(state, { session_number: 1, ...PLAN_BODY });
      assert.equal(answered.code, EXIT_OK, answered.err);
      assert.equal(existsSync(planPath(state.repo, 1)), true);
    } finally {
      state.restore();
    }
  });

  it("refuses dispositions carrying another round's number", async () => {
    const state = owing({
      kind: "rejection", round: 2, ask: "Dispose of round 2.", reasons: ["[1] blocking: x"],
      answer_schema: "driver-disposition.schema.json",
    });
    try {
      const answered = await answerWith(state, {
        session_number: 1, round: 1, dispositions: [{ finding_index: 1, action: "fix" }],
      });
      assert.equal(answered.code, EXIT_USAGE);
      assert.match(answered.err, /round=1, and this session's is 2/);
      assert.equal(existsSync(dispositionsPath(state.repo, 1)), false);
    } finally {
      state.restore();
    }
  });

  /** Write `body` to `path` and answer the outstanding plan instruction with it. */
  function answerFrom(state: { sessionsDir: string }, path: string, body: unknown): Promise<{ code: number; out: string; err: string }> {
    mkdirSync(join(path, ".."), { recursive: true });
    writeFileSync(path, JSON.stringify(body), "utf8");
    return run(() => report(state.sessionsDir, { seq: 1, answerFile: path }));
  }

  it("removes an accepted answer under .dabbler/scratch/, so a later session cannot answer with it", async () => {
    const state = owing(PLAN_STEP);
    try {
      const path = join(state.repo, ".dabbler", "scratch", "plan-s1.json");
      const answered = await answerFrom(state, path, { session_number: 1, ...PLAN_BODY });
      assert.equal(answered.code, EXIT_OK, answered.err);
      assert.equal(existsSync(path), false);
    } finally {
      state.restore();
    }
  });

  it("takes a chained answer run again after its file was spent for the repeat it is, and goes on", async () => {
    // The process died after writing the plan and before `next` judged it;
    // the same command, run again, found its answer file already removed.
    const state = owing(PLAN_STEP);
    try {
      const path = join(state.repo, ".dabbler", "scratch", "plan-s1.json");
      mkdirSync(join(state.repo, ".dabbler", "scratch"), { recursive: true });
      writeFileSync(path, JSON.stringify({ session_number: 1, ...PLAN_BODY }), "utf8");
      const first = await run(() => report(state.sessionsDir, { seq: 1, answerFile: path, chained: true }));
      assert.equal(first.code, EXIT_OK, first.err);
      assert.equal(existsSync(path), false);
      const again = await run(() => report(state.sessionsDir, { seq: 1, answerFile: path, chained: true }));
      assert.equal(again.code, EXIT_OK, again.err);
      assert.match(again.err, /instruction 1 was answered already; nothing is accepted twice/);
      assert.equal(existsSync(planPath(state.repo, 1)), true);
    } finally {
      state.restore();
    }
  });

  it("leaves an accepted answer anywhere else, because that file is the engine's own", async () => {
    const state = owing(PLAN_STEP);
    try {
      const path = join(tempDir("answer-"), "plan.json");
      const answered = await answerFrom(state, path, { session_number: 1, ...PLAN_BODY });
      assert.equal(answered.code, EXIT_OK, answered.err);
      assert.equal(existsSync(path), true);
    } finally {
      state.restore();
    }
  });

  it("leaves a refused answer under .dabbler/scratch/, to be corrected", async () => {
    const state = owing(PLAN_STEP);
    try {
      const path = join(state.repo, ".dabbler", "scratch", "plan-s1.json");
      const answered = await answerFrom(state, path, PLAN_BODY);
      assert.equal(answered.code, EXIT_USAGE);
      assert.equal(existsSync(path), true);
    } finally {
      state.restore();
    }
  });
});

describe("a chained report (`--next`) that is not the answer owed", () => {
  /** A step instruction for the widget, under `seq`. */
  const widget = (seq: number) => ({
    schema_version: 1 as const, seq, kind: "step" as const, session_number: 1,
    issued_at: "2026-09-20T10:00:00-04:00", step_id: "widget", ask: "Make the widget real.",
    answer_schema: "driver-report.schema.json",
    answer_command: `dabbler session report --seq ${seq} --next --step widget ...`,
  });
  const answer = { stepId: "widget", status: "done", notes: "made it real", chained: true };

  it("takes nothing for an instruction already answered and lets the caller ask, and still refuses one that was never issued", async () => {
    // A chained command repeated after its process died names an instruction
    // the run is past. Refusing it left the AI with no instruction at all.
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, { engine: "claude-code" });
      writeInstruction(state.repo, 1, widget(4));
      assert.equal((await run(() => report(state.sessionsDir, { ...answer, seq: 4 }))).code, EXIT_OK);
      writeInstruction(state.repo, 1, widget(5));

      const repeated = await run(() => report(state.sessionsDir, { ...answer, seq: 4 }));
      assert.equal(repeated.code, EXIT_OK, repeated.err);
      assert.match(repeated.err, /nothing is accepted twice/);
      assert.equal(readReport(state.repo, 1)?.seq, 4);

      // Malformed, or ahead of anything issued: refused, and 5 is still owed.
      const ahead = await run(() => report(state.sessionsDir, { ...answer, seq: 6 }));
      assert.equal(ahead.code, EXIT_BOUNDARY);
      const malformed = await run(() => report(state.sessionsDir, { ...answer, seq: 5, status: "finished" }));
      assert.notEqual(malformed.code, EXIT_OK);
      assert.equal(readReport(state.repo, 1)?.seq, 4);
      assert.equal(readInstruction(state.repo, 1)?.seq, 5);
    } finally {
      state.restore();
    }
  });

  it("refuses an answer behind an instruction never answered, naming the one owed, and writes nothing", async () => {
    // Issue 29: the instruction was issued again under a later number, and the
    // real answer to the earlier one was taken for a repeat and dropped.
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, { engine: "claude-code" });
      writeInstruction(state.repo, 1, widget(5));
      const dropped = await run(() => report(state.sessionsDir, { ...answer, seq: 4 }));
      assert.equal(dropped.code, EXIT_BOUNDARY);
      assert.match(dropped.err, /instruction 4 was never answered, and instruction 5 is owed now/);
      assert.match(dropped.err, /--seq 5 --next/);
      assert.equal(readReport(state.repo, 1), null);
      assert.equal(readInstruction(state.repo, 1)?.seq, 5);
    } finally {
      state.restore();
    }
  });
});

describe("a report that arrives after its session was cancelled", () => {
  it("is told what the session's own done said, and is never told to start a session", async () => {
    // Found by failure injection in session 213: an AI still working when a
    // person cancelled answered, and was told to "Run `session start` first"
    // -- an invitation, to a loop, to start a session nobody asked for. With
    // an earlier session on the ledger the answer was aimed at THAT one.
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, { engine: "claude-code" });
      writeInstruction(state.repo, 1, {
        schema_version: 1, seq: 3, kind: "done", session_number: 1,
        issued_at: "2026-09-20T10:00:00-04:00",
        ask: "Session 001 was cancelled by a person, who said: wrong repository. Stop, and tell the operator.",
      });
      await run(() => cancel(state.sessionsDir, 1, { reason: "wrong repository", force: true, engine: false }));
      const late = await run(() =>
        report(state.sessionsDir, { seq: 2, stepId: "widget", status: "done", notes: "made it real" }),
      );
      assert.equal(late.code, EXIT_BOUNDARY);
      assert.match(late.err, /no session is in flight/);
      assert.match(late.err, /was cancelled by a person, who said: wrong repository/);
      assert.doesNotMatch(late.err, /session start/);
    } finally {
      state.restore();
    }
  });
});

// --- What a declaration holds ------------------------------------------------------

describe("what the loop's declaration records about a release", () => {
  it("ships where packaging is declared, and holds in its own words where none is", async () => {
    // The loop is the one caller, and a release session is declared
    // releasable. What `declare` adds is the one fact a heading cannot know:
    // a repository that declares no packaging has nothing to publish.
    const ships = makeAnsweredSandbox({ "dabbler.yaml": "schema_version: 1\npackaging:\n  release: tag\n" });
    registerSessionStart(ships.sessionsDir, 1, { engine: "claude-code" });
    const shipsResult = await run(() => declare(ships.sessionsDir, { task: "Do it.", releasable: true }));
    assert.equal(shipsResult.code, EXIT_OK, shipsResult.err);
    assert.match(shipsResult.out, /releasable=yes/);

    const bare = makeAnsweredSandbox();
    registerSessionStart(bare.sessionsDir, 1, { engine: "claude-code" });
    const nothing = await run(() => declare(bare.sessionsDir, { task: "Do it.", releasable: true }));
    assert.equal(nothing.code, EXIT_OK, nothing.err);
    assert.match(nothing.out, /releasable=no; held: this repository declares no packaging/);
  });

  it("refuses a releasable declaration over a packaging block it cannot read", async () => {
    // Read as declared, a malformed block made a releasable session that
    // could never publish.
    const broken = makeAnsweredSandbox({ "dabbler.yaml": "schema_version: 1\npackaging:\n  pack:\n    argv: [make]\n" });
    registerSessionStart(broken.sessionsDir, 1, { engine: "claude-code" });
    const refused = await run(() => declare(broken.sessionsDir, { task: "Release it.", releasable: true }));
    assert.equal(refused.code, EXIT_USAGE);
    assert.match(refused.err, /packaging block in dabbler\.yaml cannot be read/);
    assert.equal(readTaskDeclaration(broken.sessionsDir, 1), null);
  });
});

describe("what a release session's start refuses", () => {
  const CLEAR = {
    packagingDeclared: true,
    versionFile: { path: "version.json", version: "2.0.0", reason: "", declared: "2.0.0" },
    rehearsal: null,
  };

  it("starts a release whose packaging is declared and whose version file agrees", () => {
    assert.equal(judgeReleasePreflight(7, "2.0.0", CLEAR), null);
    // A version kept in no file is passed to the pack alone, and agrees with nothing.
    assert.equal(judgeReleasePreflight(7, "2.0.0", { ...CLEAR, versionFile: null }), null);
  });

  it("refuses each of the two, naming the cause and the session that fixes it", () => {
    assert.match(
      String(judgeReleasePreflight(7, "2.0.0", { ...CLEAR, packagingDeclared: false })),
      /no `packaging:` block.*Plan a packaging session before it/,
    );
    assert.match(
      String(judgeReleasePreflight(7, "1.9.0", CLEAR)),
      /version\.json says 2\.0\.0, and session 007 releases 1\.9\.0, which is not newer.*change the version in the heading/,
    );
  });

  it("starts a release whose version file is older, because the release stamps it", () => {
    assert.equal(judgeReleasePreflight(7, "2.0.1", CLEAR), null);
    assert.equal(judgeReleasePreflight(7, "2.1.0", { ...CLEAR, versionFile: { ...CLEAR.versionFile, version: null, reason: "stale" } }), null);
  });

  it("puts a card on each session no review accepted since the last release, once, and refuses the start until it is decided", async () => {
    const state = stateDir();
    try {
      writeFileSync(join(state.sessionsDir, "session-plan.md"), "### Session 5 of 5: Release 1.0.0 (release: 1.0.0)\n", "utf8");
      const row = (number: number, verificationVerdict: string | null, extra: Record<string, unknown> = {}) => ({
        number, title: "Work", status: "complete", verificationVerdict, ...extra,
      });
      writeFileSync(
        join(state.sessionsDir, "sessions.json"),
        JSON.stringify({
          schemaVersion: 5,
          sessions: [
            row(1, "REMEDIATED_AT_CAP"),
            row(2, "REVIEWED_BY_PERSON"),
            row(3, null, { noChange: true }),
            row(4, "VERIFIED"),
            { number: 5, title: "Release", status: "not-started" },
          ],
        }),
        "utf8",
      );
      const refused = await run(() => start(state.sessionsDir, { engine: "claude-code", provider: "anthropic" }));
      assert.equal(refused.code, EXIT_BOUNDARY, refused.err);
      assert.match(refused.err, /no session starts past an undecided card/);
      const rows = JSON.parse(readFileSync(join(state.sessionsDir, "sessions.json"), "utf8")).sessions as Array<Record<string, unknown>>;
      assert.deepEqual(rows.map((entry) => (entry["cards"] as unknown[] | undefined)?.length ?? 0), [1, 0, 0, 0, 0]);
      // The verdict it closed with stays as it was written.
      assert.equal(rows[0]!["verificationVerdict"], "REMEDIATED_AT_CAP");
      assert.equal(cardUnacceptedWork(state.sessionsDir, 5), false);
    } finally {
      state.restore();
    }
  });

  it("refuses a release whose pack failed its rehearsal, with the pack's last lines and its log", () => {
    const failed = { passed: false, tail: "pack.ps1: unexpected token '//'", log: ".dabbler/release-rehearsal.log" };
    const refused = String(judgeReleasePreflight(7, "2.0.0", { ...CLEAR, rehearsal: failed }));
    assert.match(refused, /the declared pack failed when it was rehearsed/);
    assert.match(refused, /unexpected token '\/\/'/);
    assert.match(refused, /\.dabbler\/release-rehearsal\.log.*Plan a session before session 007 that fixes the pack/s);
    assert.equal(judgeReleasePreflight(7, "2.0.0", { ...CLEAR, rehearsal: { ...failed, passed: true } }), null);
  });

  it("refuses the start of a release whose pack fails, and registers nothing", async () => {
    const state = stateDir();
    try {
      writeFileSync(join(state.sessionsDir, "session-plan.md"), "### Session 1 of 1: Release 1.0.0 (release: 1.0.0)\n", "utf8");
      const node = JSON.stringify(process.execPath);
      const yaml = join(state.repo, "dabbler.yaml");
      writeFileSync(
        yaml,
        readFileSync(yaml, "utf8") +
          "\npackaging:\n  pack:\n" +
          `    argv: [${node}, "-e", "console.error('appsettings.json: comment not allowed'); process.exit(3)", "{output}"]\n` +
          `  push:\n    argv: [${node}, "-e", "process.exit(0)", "{artifact}", "{feed}", "{secret}"]\n` +
          "    feed: https://example.invalid/feed\n    secret: DABBLER_TEST_FEED_PAT\n",
        "utf8",
      );
      const refused = await run(() => start(state.sessionsDir, { engine: "claude-code" }));
      assert.equal(refused.code, EXIT_USAGE, refused.err);
      assert.match(refused.err, /the declared pack failed when it was rehearsed/);
      assert.match(refused.err, /appsettings\.json: comment not allowed/);
      assert.match(readFileSync(join(state.repo, ".dabbler", "release-rehearsal.log"), "utf8"), /comment not allowed/);
      assert.equal(readRawSessionState(state.sessionsDir)?.["currentSession"] ?? null, null);
    } finally {
      state.restore();
    }
  });
});

// --- What the close says was stepped over ----------------------------------------

describe("what the close says was stepped over", () => {
  it("is one line per amendment with its reason, and nothing for a session with none", () => {
    // Nobody is asked about an amendment, so the close is where a person
    // reads that it happened.
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, { engine: "claude-code" });
      assert.deepEqual(steppedOverLines(state.sessionsDir, 1), []);

      recordAmendment(state.sessionsDir, {
        sessionNumber: 1,
        what: "the remaining steps, replaced: widget -> gadget",
        reason: "the check named the value the plan guessed",
        by: "claude-code (anthropic)",
      });
      const lines = steppedOverLines(state.sessionsDir, 1);
      assert.equal(lines.length, 1);
      assert.match(lines[0] ?? "", /^close: amended the remaining steps, replaced: widget -> gadget: the check named the value the plan guessed \(claude-code \(anthropic\)\)$/);
      // Another session's record says nothing about this one.
      assert.deepEqual(steppedOverLines(state.sessionsDir, 2), []);
    } finally {
      state.restore();
    }
  });
});

// --- What becomes of a message sent with `session interrupt` ----------------------

describe("what `session interrupt` says becomes of a message", () => {
  /** A driven session at `phase`, and what the verb said about a message sent to it. */
  async function said(phase: "work" | "verify", loopDriving = false): Promise<string> {
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, { engine: "claude-code" });
      writeRun(state.repo, 1, {
        schema_version: 1,
        session_number: 1,
        engine: "claude-code",
        phase,
        seq: 3,
        invocations: 0,
        max_invocations: 24,
        accepted_steps: [] as string[],
        baseline_tree: null,
        stop: null,
        started_at: "2026-09-13T09:00:00-04:00",
        updated_at: "2026-09-13T10:00:00-04:00",
      });
      if (loopDriving) {
        mkdirSync(join(state.repo, ".dabbler", "runs", "s1", "driver"), { recursive: true });
        writeFileSync(loopPath(state.repo, 1), JSON.stringify({ pid: 1, at: new Date().toISOString() }));
      }
      const result = await run(() => interrupt(state.sessionsDir, { reason: "begin with a comment" }));
      assert.equal(result.code, EXIT_OK, result.err);
      // Whatever it says, it names the instruction the message was filed against.
      assert.match(result.out, /instruction 3/);
      return result.out;
    } finally {
      state.restore();
    }
  }

  it("with a step still owed, that it arrives with the next instruction and ends nothing", async () => {
    const out = await said("work");
    assert.match(out, /next instruction/);
    assert.doesNotMatch(out, /re-invokes|never read/);
  });

  it("with every step answered, that it may never be read and where to say it instead", async () => {
    const out = await said("verify");
    assert.match(out, /never read/);
    assert.match(out, /chat/);
    assert.doesNotMatch(out, /re-invokes/);
  });

  it("under the fallback loop, that the loop ends the invocation and re-invokes the engine", async () => {
    assert.match(await said("work", true), /re-invokes/);
  });
});

// --- Withdrawing a declared releasability ---------------------------------------

describe("a session that publishes nothing", () => {
  it("is held by its declaration or by its verdict, and the gate says which", async () => {
    // A session ships unless held, and it publishes only what verified: a
    // cap terminal ships nothing and the close reads as held, not shipped.
    const held = stateDir();
    try {
      registerSessionStart(held.sessionsDir, 1, { engine: "claude-code" });
      const declared = await run(() =>
        declare(held.sessionsDir, { task: "Do it.", releasable: false, holdReason: "session 2 lands the consumer" }),
      );
      assert.equal(declared.code, EXIT_OK);
      assert.equal(sessionIsReleasable(held.sessionsDir, 1), false);
      assert.match(String(releasabilityOf(held.sessionsDir, 1).hold), /held by its declaration: session 2/);
      const gate = checkPublishedWhenReleasable(held.sessionsDir);
      assert.equal(gate[0], true);
      assert.match(gate[1], /held by its declaration/);
    } finally {
      held.restore();
    }
    const capped = stateDir();
    try {
      registerSessionStart(capped.sessionsDir, 1, { engine: "claude-code" });
      const yaml = join(capped.repo, "dabbler.yaml");
      writeFileSync(yaml, readFileSync(yaml, "utf8") + "\npackaging:\n  release: tag\n");
      await run(() => declare(capped.sessionsDir, { task: "Ship it.", releasable: true }));
      recordSessionVerification(capped.sessionsDir, 1, "REMEDIATED_AT_CAP");
      assert.equal(sessionIsReleasable(capped.sessionsDir, 1), false);
      const gate = checkPublishedWhenReleasable(capped.sessionsDir);
      assert.equal(gate[0], true);
      assert.match(gate[1], /held by its verdict: the last verification round said REMEDIATED_AT_CAP/);
      recordSessionVerification(capped.sessionsDir, 1, "VERIFIED");
      assert.equal(sessionIsReleasable(capped.sessionsDir, 1), true);
      assert.equal(checkPublishedWhenReleasable(capped.sessionsDir)[0], false);
    } finally {
      capped.restore();
    }
  });

  it("is held by a person's hold-release, which an engine and a published session are refused", async () => {
    // A release that cannot succeed left a session two exits, publish or
    // cancel. The hold is the third: VERIFIED and releasable, it closes as held.
    const state = stateDir();
    try {
      registerSessionStart(state.sessionsDir, 1, { engine: "claude-code" });
      const yaml = join(state.repo, "dabbler.yaml");
      writeFileSync(yaml, readFileSync(yaml, "utf8") + "\npackaging:\n  release: tag\n");
      await run(() => declare(state.sessionsDir, { task: "Ship it.", releasable: true }));
      recordSessionVerification(state.sessionsDir, 1, "VERIFIED");
      assert.equal(sessionIsReleasable(state.sessionsDir, 1), true);

      const engine = await run(() => holdRelease(state.sessionsDir, { reason: "no feed yet", engine: true }));
      assert.equal(engine.code, EXIT_BOUNDARY);
      assert.match(engine.err, /a person's verb, never the engine's/);
      assert.equal(sessionIsReleasable(state.sessionsDir, 1), true);

      const held = await run(() => holdRelease(state.sessionsDir, { reason: "the feed's credential is not issued yet" }));
      assert.equal(held.code, EXIT_OK, held.err);
      assert.equal(sessionIsReleasable(state.sessionsDir, 1), false);
      const gate = checkPublishedWhenReleasable(state.sessionsDir);
      assert.equal(gate[0], true);
      assert.match(gate[1], /held by the operator: the feed's credential is not issued yet/);
      // Said once: a second hold changes nothing and is not a second entry.
      const again = await run(() => holdRelease(state.sessionsDir, { reason: "another reason" }));
      assert.equal(again.code, EXIT_OK);
      assert.match(again.out, /already held by the operator: the feed's credential/);
      assert.equal(amendmentEntries(state.sessionsDir, 1).length, 1);
    } finally {
      state.restore();
    }

    const published = stateDir();
    try {
      registerSessionStart(published.sessionsDir, 1, { engine: "claude-code" });
      appendPackaging(published.repo, 1, {
        recorded_at: "2026-01-01T00:00:00+00:00", session_number: 1, releasable: true,
        outcome: "published", tree_mutated: false, feed: "internal",
        secret_name: "FEED_PAT", steps: [], artifacts: ["widget-1.0.0.tgz"],
      });
      const late = await run(() => holdRelease(published.sessionsDir, { reason: "too late" }));
      assert.equal(late.code, EXIT_BOUNDARY);
      assert.match(late.err, /has already published/);
      assert.deepEqual(amendmentEntries(published.sessionsDir, 1), []);
    } finally {
      published.restore();
    }
  });
});

describe("a person's waiver of a stop", () => {
  const HEAD = "a1".repeat(20);
  function stopped(
    stop: Record<string, unknown> | null,
    first: Parameters<typeof cleanRepoAnswers>[1] = [],
  ): { repo: string; sessionsDir: string; restore: () => void } {
    const repo = tempDir("waive-");
    seed(repo, SEED);
    const restore = cleanRepoAnswers(repo, [[["rev-parse", "HEAD"], { stdout: HEAD }], ...first]);
    const sessionsDir = join(repo, "docs", "sessions");
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "claude-code", phase: "run-of-record",
      seq: 5, invocations: 0, max_invocations: 24, accepted_steps: [] as string[], baseline_tree: null,
      stop, started_at: "2026-11-11T09:00:00-05:00", updated_at: "2026-11-11T10:00:00-05:00",
    });
    return { repo, sessionsDir, restore };
  }
  const TESTS_STOP = { kind: "tests", reason: "the suite 'unit' failed", class: "first", step_id: null, at: "2026-11-11T10:00:00-05:00" };

  it("writes one row with the stop as the framework wrote it and the person's reason", async () => {
    const state = stopped(TESTS_STOP);
    try {
      const waived = await run(() => waiveStop(state.sessionsDir, { reason: "a known flaky clock test" }));
      assert.equal(waived.code, EXIT_OK, waived.err);
      const [row, ...more] = readExceptions(state.repo, 1);
      assert.deepEqual(more, []);
      assert.deepEqual(row!["stop"], { kind: "tests", code: null, step_id: null, reason: "the suite 'unit' failed", at: TESTS_STOP.at });
      assert.equal(row!["reason"], "a known flaky clock test");
      assert.equal(row!["commit"], HEAD);
      assert.match(String(row!["tree"]), /^\S{7,}$/);
      assert.match(String(amendmentEntries(state.sessionsDir, 1)[0]!["what"]), /'tests' stop, waived/);
      // The moment a person has said a rule was wrong here is when the report is offered.
      assert.match(waived.out, /`dabbler session defect-report` writes a short report .*Nothing is sent/);
    } finally {
      state.restore();
    }
  });

  it("refuses where the tree it would let through cannot be read, and writes no row", async () => {
    const state = stopped(TESTS_STOP, [[["write-tree"], { code: 1, stderr: "fatal: index unreadable" }]]);
    try {
      const refused = await run(() => waiveStop(state.sessionsDir, { reason: "go on" }));
      assert.equal(refused.code, EXIT_BOUNDARY);
      assert.match(refused.err, /the working tree could not be read/);
      assert.deepEqual(readExceptions(state.repo, 1), []);
      assert.deepEqual(amendmentEntries(state.sessionsDir, 1), []);
    } finally {
      state.restore();
    }
  });

  it("refuses an engine, naming what it should report instead", async () => {
    const state = stopped(TESTS_STOP);
    try {
      const engine = await run(() => waiveStop(state.sessionsDir, { reason: "x", engine: true }));
      assert.equal(engine.code, EXIT_BOUNDARY);
      assert.match(engine.err, /a person's verb, never the engine's/);
      assert.match(engine.err, /Report the step blocked and say what should be waived and why/);
      assert.deepEqual(readExceptions(state.repo, 1), []);
    } finally {
      state.restore();
    }
  });

  it("prints the card in its order, each part attributed, says where no check was run, and changes nothing", async () => {
    const state = stopped(TESTS_STOP);
    try {
      const bare = await run(() => waiveCard(state.sessionsDir));
      assert.equal(bare.code, EXIT_OK, bare.err);
      assert.match(bare.out, /Nothing has changed/);
      assert.match(bare.out, /no independent check was run/);
      // A check whose answer could not be used is said as that, and is not "no check".
      const unusable = {
        schema_version: 1, session_number: 1, advice: true,
        stop: { kind: "tests", code: null, step_id: null, reason: TESTS_STOP.reason, at: TESTS_STOP.at },
        adviser: { model: "gpt-x", provider: "openai" }, simulated: false, answer: null,
        unreachable: "the adviser's answer could not be used: not JSON", recorded_at: "2026-11-11T10:02:00-05:00",
      };
      appendAdvice(state.repo, 1, unusable);
      const spoiled = await run(() => waiveCard(state.sessionsDir));
      assert.match(spoiled.out, /a check was run and gpt-x \(openai\) answered, but its answer could not be used/);
      assert.doesNotMatch(spoiled.out, /no independent check was run/);
      appendAdvice(state.repo, 1, {
        schema_version: 1, session_number: 1, advice: true,
        stop: { kind: "tests", code: null, step_id: null, reason: TESTS_STOP.reason, at: TESTS_STOP.at },
        adviser: { model: "gpt-x", provider: "openai" }, simulated: false,
        answer: {
          classification: "framework-defect", reasoning: "the test reads the wall clock", recommendation: "waive it once",
        },
        unreachable: null, recorded_at: "2026-11-11T10:05:00-05:00",
      });
      const card = await run(() => waiveCard(state.sessionsDir));
      assert.equal(card.code, EXIT_OK, card.err);
      const at = (text: string): number => card.out.indexOf(text);
      const order = [
        "1. The rule, and what was unmet -- the framework's words",
        "the suite 'unit' failed",
        "2. The advice, in the adviser's words -- gpt-x (openai)",
        "the test reads the wall clock",
        "waive it once",
        "3. What the record will say once you authorise -- the framework's words",
        "the run of record still failed",
      ].map(at);
      assert.ok(order.every((index) => index >= 0), card.out);
      assert.deepEqual([...order].sort((a, b) => a - b), order);
      assert.deepEqual(readExceptions(state.repo, 1), []);
      assert.deepEqual(amendmentEntries(state.sessionsDir, 1), []);
    } finally {
      state.restore();
    }
  });

  it("refuses where there is no stop, or one with nothing to go past", async () => {
    for (const [stop, words] of [
      [null, /stands at no stop/],
      [{ ...TESTS_STOP, kind: "land" }, /a 'land' stop has nothing to go past/],
    ] as const) {
      const state = stopped(stop);
      try {
        const refused = await run(() => waiveStop(state.sessionsDir, { reason: "go on" }));
        assert.equal(refused.code, EXIT_BOUNDARY);
        assert.match(refused.err, words);
        assert.deepEqual(readExceptions(state.repo, 1), []);
      } finally {
        state.restore();
      }
    }
  });
});

describe("a person hands a stopped session to another AI", () => {
  const KEYS = ["DABBLER_ANTHROPIC_API_KEY", "DABBLER_OPENAI_API_KEY", "DABBLER_GEMINI_API_KEY"];
  const model = (id: string, provider: string): CatalogModel => ({
    id, provider, provider_source: "vendor-endpoint", display_name: id, enabled: true,
    price_category: null, cost: null, listed_at: "2026-09-11T00:00:00Z",
  });
  /** Session 1 begun by Claude Opus, reviewed by GPT-5.6 Sol, stopped after step `build`. */
  function stopped(): { repo: string; sessionsDir: string; restore: () => void } {
    const repo = tempDir("handover-");
    seed(repo, SEED);
    const restoreGit = cleanRepoAnswers(repo);
    const held = KEYS.map((name) => [name, process.env[name]] as const);
    for (const name of KEYS) delete process.env[name];
    for (const name of KEYS.slice(0, 2)) process.env[name] = "k";
    writeBlock(TRANSPORT_API, {
      refreshed_at: "2026-09-11T00:00:00Z",
      source: SOURCE_API,
      scope: { providers: ["anthropic", "openai"] },
      models: [
        model("claude-opus-5", "anthropic"),
        model("claude-sonnet-5", "anthropic"),
        model("gpt-5.6-sol", "openai"),
        model("gpt-5.6-luna", "openai"),
      ],
      retired: [],
    });
    resetProjectRootCache();
    const sessionsDir = join(repo, "docs", "sessions");
    registerSessionStart(sessionsDir, 1, {
      engine: "claude-code", provider: "anthropic", model: "claude-opus-5",
      reviewerTransport: TRANSPORT_API, reviewerModel: "gpt-5.6-sol",
    });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, recorded_at: "2026-12-09T09:05:00-05:00", task: "Build the widget.",
      steps: [
        { id: "build", ask: "Build it.", files: ["src/widget.py"], checks: [{ argv: ["node", "-v"] }] },
        { id: "polish", ask: "Polish it.", files: ["src/widget.py"], checks: [{ argv: ["node", "-v"] }] },
      ],
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "claude-code", phase: "work",
      seq: 4, invocations: 0, max_invocations: 24, accepted_steps: ["build"], baseline_tree: null,
      stop: { kind: "interrupted", reason: "the person stopped it", class: "first", step_id: null, at: "2026-12-09T10:00:00-05:00" },
      started_at: "2026-12-09T09:00:00-05:00", updated_at: "2026-12-09T10:00:00-05:00",
    });
    return {
      repo,
      sessionsDir,
      restore: () => {
        restoreGit();
        resetProjectRootCache();
        for (const [name, value] of held) {
          if (value === undefined) delete process.env[name];
          else process.env[name] = value;
        }
      },
    };
  }

  it("records the second author from the next step and leaves the first in place", async () => {
    const state = stopped();
    try {
      const before = sessionOf(state.sessionsDir)["orchestrator"];
      const handed = await run(() =>
        handover(state.sessionsDir, { engine: "claude-code", model: "claude-sonnet-5", reason: "Opus could not finish" }),
      );
      assert.equal(handed.code, EXIT_OK, handed.err);
      assert.match(handed.out, /from step 'polish'/);
      const row = sessionOf(state.sessionsDir);
      assert.deepEqual(row["orchestrator"], before);
      const [only, ...more] = row["handovers"] as Record<string, unknown>[];
      assert.deepEqual(more, []);
      assert.deepEqual(
        [only!["engine"], only!["provider"], only!["model"], only!["fromStep"], only!["reason"]],
        ["claude-code", "anthropic", "claude-sonnet-5", "polish", "Opus could not finish"],
      );
    } finally {
      state.restore();
    }
  });

  it("refuses an author of the Primary Reviewer's vendor, naming the reviewer", async () => {
    const state = stopped();
    try {
      const refused = await run(() =>
        handover(state.sessionsDir, { engine: "copilot", model: "gpt-5.6-luna", reason: "a bigger model" }),
      );
      assert.equal(refused.code, EXIT_USAGE);
      assert.match(refused.err, /the Primary Reviewer, gpt-5\.6-sol \(openai\)/);
      assert.equal("handovers" in sessionOf(state.sessionsDir), false);
    } finally {
      state.restore();
    }
  });

  it("refuses an engine: a handover is a person's", async () => {
    const state = stopped();
    try {
      const refused = await run(() =>
        handover(state.sessionsDir, { engine: "claude-code", model: "claude-sonnet-5", reason: "x", byEngine: true }),
      );
      assert.equal(refused.code, EXIT_BOUNDARY);
      assert.match(refused.err, /a person's verb, never the engine's/);
      assert.equal("handovers" in sessionOf(state.sessionsDir), false);
    } finally {
      state.restore();
    }
  });
});

describe("a defect report of a stop the framework caused", () => {
  const STOP = {
    kind: "verification",
    code: "no-verdict",
    reason:
      "[no-verdict-at-terminal] C:\\Users\\alice\\work\\src\\widget.py still fails; " +
      "remote https://git.example.org/alice/secret.git; reviewed for Alice Example",
    class: "first",
    step_id: null,
    at: "2026-11-11T10:00:00-05:00",
  };
  function stopped(stop: Record<string, unknown> | null, history: Record<string, unknown>[] = []) {
    const repo = tempDir("report-");
    seed(repo, SEED);
    const restore = cleanRepoAnswers(repo);
    const sessionsDir = join(repo, "docs", "sessions");
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "claude-code", phase: "verify",
      seq: 5, invocations: 0, max_invocations: 24, accepted_steps: [] as string[], baseline_tree: null,
      stop, stop_history: history as never, started_at: "2026-11-11T09:00:00-05:00", updated_at: "2026-11-11T10:00:00-05:00",
    });
    return { repo, sessionsDir, restore };
  }
  /** An extension's own manifest above a stand-in package root, as the VSIX lays it out. */
  function extensionRoot(): string {
    const extension = tempDir("ext-");
    writeFileSync(
      join(extension, "package.json"),
      JSON.stringify({ name: "dabbler-ai-orchestration", version: "9.9.9", engines: { vscode: "^1.90.0" }, bugs: { url: "https://example.com/dabbler/issues" } }),
    );
    mkdirSync(join(extension, "dist"));
    return join(extension, "dist");
  }

  it("carries its four sections with the stop's framework values and none of the repository's", async () => {
    const state = stopped(STOP);
    try {
      const made = await run(() => defectReport(state.sessionsDir, { packageRoot: extensionRoot() }));
      assert.equal(made.code, EXIT_OK, made.err);
      const path = /written to (\S+)/.exec(made.out)![1]!;
      assert.match(path, /^\.dabbler\/reports\/s1-.*\.md$/);
      const report = readFileSync(join(state.repo, path), "utf8");
      assert.deepEqual(
        [...report.matchAll(/^## (.+)$/gm)].map((found) => found[1]),
        ["Where", "Problem", "Suggested fix", "Example"],
      );
      for (const value of ["`verification`", "`no-verdict`", "`verify`", "`no-verdict-at-terminal`", "dabbler-ai-orchestration 9.9.9", "claude-code"]) {
        assert.ok(report.includes(value), value);
      }
      assert.match(report, /Nothing has been sent/);
      for (const leak of ["widget.py", "C:\\Users", "git.example.org", "Alice", state.repo]) {
        assert.ok(!report.includes(leak), leak);
      }
      assert.match(made.out.trim().split("\n").at(-1)!, /^Reports go to https:\/\/example\.com\/dabbler\/issues -- .*Nothing has been sent\.$/);
    } finally {
      state.restore();
    }
  });

  it("says in Where that the person chose to roll back, only with rollingBack, and nothing else of it", async () => {
    const state = stopped(STOP);
    try {
      const report = async (rollingBack: boolean): Promise<string> => {
        const made = await run(() => defectReport(state.sessionsDir, { packageRoot: extensionRoot(), rollingBack }));
        assert.equal(made.code, EXIT_OK, made.err);
        return readFileSync(join(state.repo, /written to (\S+)/.exec(made.out)![1]!), "utf8");
      };
      const plain = await report(false);
      const rolling = await report(true);
      const line = "- Then: the person chose to roll the session back rather than go on\n";
      assert.ok(!plain.includes("roll the session back"));
      assert.equal(rolling.replace(line, ""), plain);
      const where = rolling.slice(rolling.indexOf("## Where"), rolling.indexOf("## Problem"));
      assert.ok(where.includes(line));
    } finally {
      state.restore();
    }
  });

  it("refuses a session that met no stop, and reports a named session's last one", async () => {
    const clear = stopped(null);
    try {
      const refused = await run(() => defectReport(clear.sessionsDir));
      assert.equal(refused.code, EXIT_BOUNDARY);
      assert.match(refused.err, /stands at no stop/);
      const none = await run(() => defectReport(clear.sessionsDir, { sessionNumber: 1 }));
      assert.equal(none.code, EXIT_BOUNDARY);
      assert.match(none.err, /met no stop the framework recorded/);
      assert.ok(!existsSync(join(clear.repo, ".dabbler", "reports")));
    } finally {
      clear.restore();
    }
    const past = stopped(null, [{ kind: STOP.kind, code: STOP.code, reason: STOP.reason, at: STOP.at, step_id: null }]);
    try {
      const made = await run(() => defectReport(past.sessionsDir, { sessionNumber: 1 }));
      assert.equal(made.code, EXIT_OK, made.err);
      assert.match(made.out, /session 001's 'verification' stop/);
    } finally {
      past.restore();
    }
  });

});

describe("a release session is declared in its heading", () => {
  it("parses the release marker alone, beside a slug in either order, and refuses a malformed one", () => {
    const plans = parseSessionPlans(
      "### Session 1 of 3: Release 1.2.0 (release: 1.2.0)\n\n" +
        "### Session 2 of 3: Ship it (slug: ship) (release: 1.3.0-rc.1)\n\n" +
        "### Session 3 of 3: Ship again (release: 1.4.0) (slug: again)\n",
    );
    assert.deepEqual(
      plans.map(({ title, slug, release }) => ({ title, slug, release })),
      [
        { title: "Release 1.2.0", slug: null, release: "1.2.0" },
        { title: "Ship it", slug: "ship", release: "1.3.0-rc.1" },
        { title: "Ship again", slug: "again", release: "1.4.0" },
      ],
    );
    assert.throws(() => parseSessionPlans("### Session 1: Release (release: next)\n"), MalformedSlugError);
  });

  it("reads the version a session releases from the plan, and null for an ordinary session", () => {
    const dir = tempDir();
    writeFileSync(join(dir, "session-plan.md"), "### Session 1: Work\n\n### Session 2: Release (release: 2.0.0)\n");
    assert.equal(releaseSessionVersion(dir, 1), null);
    assert.equal(releaseSessionVersion(dir, 2), "2.0.0");
    assert.equal(releaseSessionVersion(join(dir, "absent"), 2), null);
  });
});

describe("a session inserted for the cards a person sent to one", () => {
  const plan =
    "# Plan\n\n### Session 1 of 4: First\n\nUntil session 2 lands.\n\n### Session 2 of 4: Second\n\nAfter sessions 1 and\n4, before Sessions 3 to 4.\n\n" +
    "### Session 3 of 4: Dropped\n\n### Session 4 of 4: Release 1.0.0 (release: 1.0.0)\n\nPublishes session 2.\n";
  const rows = [
    { number: 1, status: "complete" },
    { number: 2, status: "not-started" },
    { number: 3, status: "cancelled" },
    { number: 4, status: "not-started" },
  ];

  it("comes next, and moves up only the sessions still to run, and what names them", () => {
    const result = insertSession(plan, rows, "Settle it", "**Why.** Because.");
    assert.equal(result.number, 2);
    assert.deepEqual([...result.moved], [[2, 4], [4, 5]]);
    assert.deepEqual(result.plan.match(/^### .*$/gm), [
      "### Session 1 of 5: First",
      "### Session 2 of 5: Settle it",
      "### Session 4 of 5: Second",
      "### Session 3 of 5: Dropped",
      "### Session 5 of 5: Release 1.0.0 (release: 1.0.0)",
    ]);
    assert.match(result.plan, /Until session 4 lands/);
    assert.match(result.plan, /After sessions 1 and\n5, before Sessions 3 to 5\./);
    assert.match(result.plan, /Publishes session 4\./);
  });

  it("goes at the end where nothing is left to run", () => {
    const result = insertSession("### Session 1 of 1: Only\n\nBody.\n", [{ number: 1, status: "complete" }], "Settle it", "Why.");
    assert.equal(result.plan, "### Session 1 of 2: Only\n\nBody.\n\n### Session 2 of 2: Settle it\n\nWhy.\n");
  });

  it("lists every card in full, on lines no plan can read as a heading", () => {
    const card = {
      id: "s1-r1-f0", question: "Keep the export?\n### Session 9: Mine", plan: "The page lists orders.", concern: "Nobody asked.", reason: "Staff did.", where: ["src/a.ts:1-9"],
    };
    const { title, body } = cardsSection([{ session: 1, card }, { session: 1, card: { ...card, question: "And this?" } }], "Pat", "2026-12-24");
    assert.equal(title, "Settle what session 1 left to a person");
    for (const said of ["Keep the export?", "And this?", "The page lists orders.", "Nobody asked.", "Staff did.", "src/a.ts:1-9", "Pat"]) assert.ok(body.includes(said), said);
    assert.doesNotMatch(body, /^###/m);
  });
});

describe("a person's decision on the commits made outside a session", () => {
  const AT = "2026-12-24T09:00:00-05:00";
  const commits = ["aaaaaaaaa", "bbbbbbbbb"].map((commit) => ({ commit, by: "Lee", at: AT, subject: `Fix ${commit[0]}`, files: [`src/${commit[0]}.ts`] }));
  const card = { id: "s1-r1-f0", question: "Keep it?", plan: "", concern: "Nobody asked.", reason: "Staff did.", where: ["src/a.ts"] };
  const planText = "# Plan\n\n### Session 1 of 3: First\n\n### Session 2 of 3: Second\n\n### Session 3 of 3: Release 1.0.0 (release: 1.0.0)\n";

  function at(second: string, first: Record<string, unknown> = {}, listed: readonly unknown[] = commits) {
    const repo = tempDir("outside-");
    const sessionsDir = join(repo, "docs", "sessions");
    seed(repo, {
      "docs/sessions/session-plan.md": planText,
      "docs/sessions/sessions.json": JSON.stringify({
        schemaVersion: 5,
        sessions: [
          { number: 1, title: "First", status: "complete", ...first },
          { number: 2, title: "Second", status: second },
          { number: 3, title: "Release 1.0.0", status: "not-started" },
        ],
        outsideCommits: { lookedAt: "x", commits: listed },
      }),
    });
    const committed: string[] = [];
    const restore = cleanRepoAnswers(repo, [
      [["config", "user.name"], { stdout: "Pat" }],
      [["log", "-1", "--format=%H"], { stdout: "work" }],
      [["show"], { stdout: planText }],
      [["status", "--porcelain", "--"], (args) => ({ stdout: args.some((arg) => arg.endsWith("sessions.json")) ? " M x" : "" })],
      [["commit"], (args) => (committed.push(args[2]!.split("\n")[0]!), {})],
    ]);
    const state = () => JSON.parse(readFileSync(join(sessionsDir, "sessions.json"), "utf8")) as { sessions: Record<string, unknown>[]; outsideCommits: OutsideCommits };
    const decide = (choice: "approve" | "insert", reason?: string, others: { card: string; choice: "approve" | "insert" }[] = []) =>
      decideCards(sessionsDir, {
        asOf: shownMark(repo, state()),
        decisions: [...others, { card: OUTSIDE_COMMITS_ITEM, choice, ...(reason === undefined ? {} : { reason }) }],
      });
    return { sessionsDir, committed, restore, state, decide, plan: () => readFileSync(join(sessionsDir, "session-plan.md"), "utf8") };
  }

  it("approves them all with a reason, by name, and without one does nothing", () => {
    const on = at("not-started");
    try {
      const refused = on.decide("approve", "  ");
      assert.notEqual(refused.exitCode, EXIT_OK);
      assert.match(refused.says, /needs your reason/);
      const done = on.decide("approve", "Four typos.");
      assert.equal(done.exitCode, EXIT_OK, done.says);
      const decisions = on.state().outsideCommits.commits.map((item) => item.decision);
      assert.deepEqual(decisions.map((decision) => [decision?.choice, decision?.by, decision?.reason]), Array(2).fill(["approve", "Pat", "Four typos."]));
      assert.deepEqual(on.committed, ["Pat let 2 commits made outside a session through"]);
      assert.equal(on.plan(), planText);
      assert.match(on.decide("approve", "Again.").says, /no commit made outside a session is undecided/);
    } finally {
      on.restore();
    }
  });

  it("sends them to one session, inserted next, that names each of them", () => {
    const on = at("not-started");
    try {
      const done = on.decide("insert");
      assert.deepEqual([done.exitCode, done.inserted], [EXIT_OK, 2], done.says);
      assert.deepEqual(on.plan().match(/^### .*$/gm), [
        "### Session 1 of 4: First",
        "### Session 2 of 4: Review 2 commits made outside a session",
        "### Session 3 of 4: Second",
        "### Session 4 of 4: Release 1.0.0 (release: 1.0.0)",
      ]);
      for (const said of ["`aaaaaaa` Fix a, by Lee", "`src/b.ts`", "Pat"]) assert.ok(on.plan().includes(said), said);
      assert.deepEqual(on.state().outsideCommits.commits.map((item) => item.decision?.session), [2, 2]);
      assert.deepEqual(on.state().sessions.map((row) => [row["number"], row["title"]]), [
        [1, "First"], [2, "Review 2 commits made outside a session"], [3, "Second"], [4, "Release 1.0.0"],
      ]);
    } finally {
      on.restore();
    }
  });

  it("sends a session of another line that was not accepted to one that names it and why", () => {
    const on = at("not-started", {}, [{ ...commits[0], bypassed: [{ session: "kim-2", reason: "it has no transcript page" }] }]);
    try {
      assert.equal(on.decide("insert").exitCode, EXIT_OK);
      assert.match(on.plan(), /^### Session 2 of 4: Review a commit no review has passed$/m);
      assert.match(on.plan(), /`aaaaaaa`.*session kim-2: it has no transcript page/);
    } finally {
      on.restore();
    }
  });

  it("while a session runs takes an approval, which that session's commit carries, and inserts nothing", () => {
    const on = at("in-progress");
    try {
      assert.match(on.decide("insert").says, /only between sessions/);
      assert.equal(on.plan(), planText);
      assert.equal(on.decide("approve", "A typo.").exitCode, EXIT_OK);
      assert.equal(on.state().outsideCommits.commits[0]!.decision?.reason, "A typo.");
      assert.deepEqual(on.committed, []);
    } finally {
      on.restore();
    }
  });

  it("is taken with the cards decided beside it, each sent to its own session", () => {
    const on = at("not-started", { verificationVerdict: "LEFT_TO_A_PERSON", cards: [card] });
    try {
      // An unknown card is refused before the commits are decided.
      assert.match(on.decide("approve", "A typo.", [{ card: "none", choice: "approve" }]).says, /no undecided card is called none/);
      assert.equal(on.state().outsideCommits.commits[0]!.decision, undefined);
      const done = on.decide("insert", undefined, [{ card: card.id, choice: "insert" }]);
      assert.equal(done.exitCode, EXIT_OK, done.says);
      const { sessions, outsideCommits } = on.state();
      const titled = (number: unknown) => sessions.find((row) => row["number"] === number)?.["title"];
      assert.equal(titled(outsideCommits.commits[0]!.decision?.session), "Review 2 commits made outside a session");
      const sent = (sessions[0]!["cards"] as { decision: { session: number } }[])[0]!.decision.session;
      assert.equal(titled(sent), "Settle what session 1 left to a person");
    } finally {
      on.restore();
    }
  });
});

describe("a start past a card", () => {
  const card = (decision?: Record<string, unknown>) => ({ id: "c", question: "q", plan: "", concern: "c", reason: "r", where: [], ...(decision ? { decision } : {}) });
  const row = (decision?: Record<string, unknown>) => [{ number: 1, status: "complete", cards: [card(decision), card(decision)] }];

  it("is refused while one is undecided, saying how many and where", () => {
    const refusal = judgeCardsAtStart(row(), 2, null) ?? "";
    assert.match(refusal, /2 cards of session 1 wait for a person's decision/);
    assert.match(refusal, /Waiting on You panel/);
  });

  it("is let through once they were sent to a session, except for a release", () => {
    const sent = [...row({ choice: "insert", by: "Pat", at: "x", session: 2 }), { number: 2, status: "not-started" }];
    assert.equal(judgeCardsAtStart(sent, 2, null), null);
    assert.match(judgeCardsAtStart(sent, 3, "1.0.0") ?? "", /nothing is released over held work/);
    assert.equal(judgeCardsAtStart(row({ choice: "approve", by: "Pat", at: "x" }), 3, "1.0.0"), null);
  });
});
