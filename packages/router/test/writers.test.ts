// The session record's writers and the grammar they read: the serialiser,
// the vocabulary, the plan's headings and steps, and the state file's
// sanctioned writes. The record lives in a temp directory; git's two
// questions (where is the root, is the tree clean) are answered from a table.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { materialWorktreeChanges } from "../src/gates.ts";
import {
  SessionStateInvariantError,
  canonicalizeStatus,
  derivedView,
  getProgress,
  healTitle,
  sessionDisplayNumber,
  sessionHasHistory,
} from "../src/progress.ts";
import { PythonFloat, dumps } from "../src/pythonJson.ts";
import {
  DuplicateSlugError,
  MalformedSlugError,
  parseSessionPlans,
  parseStepTexts,
  splitSlugMarker,
} from "../src/session.ts";
import { namedReviewers, namedReviewingVehicle } from "../src/sessionState.ts";
import { VERSION } from "../src/version.ts";
import {
  cardUnapprovedPlan,
  KIND_AMENDMENT,
  KIND_ROLLBACK,
  SanctionedWriteError,
  amendmentEntries,
  appendChangeLogBlock,
  recordRollback,
  rollbackEntries,
  appendDecision,
  decisionEntries,
  buildOrchestratorBlock,
  dialFields,
  commitBeforeDeclaring,
  declareSessionTask,
  planStepKey,
  recordAmendment,
  recordHandover,
  recordReleaseHold,
  recordSessionVerification,
  flipStateToClosed,
  releaseHold,
  recordProjectPlan,
  registerSessionStart,
  renderDecisionsLog,
  renderProjectWorkPlan,
  stateAfterStart,
  undeclaredSessionInFlight,
} from "../src/writers.ts";
import { appendRound } from "../src/ledger.ts";
import { gitAnswers, seed, tempDir } from "./support/answers.ts";

const PLAN =
  "### Session 1 of 2: First\n1. Register.\n2. Build it.\n\n### Session 2 of 2: Second\n1. Register.\n";

// One table for the file: the root is whichever directory asked, the tree is
// clean unless a test says otherwise through `dirty`.
let dirty = "";
gitAnswers([
  [["rev-parse", "--show-toplevel"], (_args, root) => ({ stdout: root.split("\\").join("/") })],
  [["status", "--porcelain", "-uall"], () => ({ stdout: dirty })],
  [["status", "--porcelain"], () => ({ stdout: dirty })],
  [(args) => args[0] === "cat-file", { code: 128 }],
]);

function makeSessionsDir(): { repo: string; sessionsDir: string } {
  const repo = tempDir();
  seed(repo, { "docs/sessions/session-plan.md": PLAN });
  dirty = "";
  return { repo, sessionsDir: join(repo, "docs", "sessions") };
}

describe("serializing a value the way json.dumps does", () => {
  it("puts a space after the comma when there is no indent, and drops it under one", () => {
    assert.equal(dumps({ a: 1, b: 2 }), '{"a": 1, "b": 2}');
    assert.equal(dumps({ a: 1, b: 2 }, { indent: 2 }), '{\n  "a": 1,\n  "b": 2\n}');
  });

  it("escapes non-ASCII by default and writes it through when ensure_ascii is off", () => {
    assert.equal(dumps({ dash: "—" }), '{"dash": "\\u2014"}');
    assert.equal(dumps({ dash: "—" }, { ensureAscii: false }), '{"dash": "—"}');
  });

  it("escapes an astral character as its surrogate pair, and DEL as CPython does", () => {
    assert.equal(dumps("🎯"), '"\\ud83c\\udfaf"');
    assert.equal(dumps("\u007f"), '"\\u007f"');
  });

  it("leaves an empty container on one line under an indent", () => {
    assert.equal(dumps({ a: {}, b: [] }, { indent: 2 }), '{\n  "a": {},\n  "b": []\n}');
  });

  it("keeps a float a float, so 1.0 does not become 1", () => {
    assert.equal(dumps({ seconds: new PythonFloat(1) }), '{"seconds": 1.0}');
  });
});

describe("the session record's vocabulary", () => {
  it("folds a drifted synonym onto the canonical status and passes an unknown one through", () => {
    assert.equal(canonicalizeStatus("completed"), "complete");
    assert.equal(canonicalizeStatus("half-done"), "half-done");
  });

  it("pads a session number to three digits without truncating a wider one or inventing one", () => {
    assert.equal(sessionDisplayNumber(15), "015");
    assert.equal(sessionDisplayNumber(1234), "1234");
    assert.equal(sessionDisplayNumber(12, "kim-mills"), "kim-mills-12");
    assert.equal(sessionDisplayNumber(0), "0");
  });
});

describe("healing a session's title", () => {
  const spec = new Map([[3, "The plan's words"]]);

  it("keeps a real title on a session that has run, and takes the plan's over a generic one", () => {
    assert.equal(healTitle("What happened", 3, spec, { hasHistory: true }), "What happened");
    assert.equal(healTitle("Session 3", 3, spec, { hasHistory: true }), "The plan's words");
  });

  it("does not treat another session's number as generic", () => {
    // `Session 5` stored on session 3 is drift or operator words.
    assert.equal(healTitle("Session 5", 3, spec, { hasHistory: true }), "Session 5");
  });

  it("lets the plan rewrite a historyless session, and counts a mere stamp as history", () => {
    assert.equal(healTitle("Old words", 3, spec, { hasHistory: false }), "The plan's words");
    assert.equal(sessionHasHistory({ status: "not-started", startedAt: "2026-01-01" }), true);
  });
});

describe("the derived view and its invariants", () => {
  const progress = (sessions: unknown[]): unknown => getProgress({ schemaVersion: 5, sessions });

  it("computes currentSession rather than trusting a stored one, and reads a closed record as closed", () => {
    const view = derivedView({
      schemaVersion: 5, currentSession: 99,
      sessions: [{ number: 1, status: "complete" }, { number: 2, status: "in-progress" }],
    });
    assert.equal(view["currentSession"], 2);
    assert.equal(derivedView({ schemaVersion: 5, sessions: [{ number: 1, status: "complete" }] })["lifecycleState"], "closed");
  });

  it("refuses two sessions in flight at once", () => {
    assert.throws(() => progress([{ number: 1, status: "in-progress" }, { number: 2, status: "in-progress" }]), SessionStateInvariantError);
  });

  it("refuses a complete session sitting behind an open one, and numbering that is not contiguous", () => {
    assert.throws(() => progress([{ number: 1, status: "not-started" }, { number: 2, status: "complete" }]), /follows an open one/);
    assert.throws(() => progress([{ number: 1, status: "complete" }, { number: 3, status: "not-started" }]), /contiguous/);
  });

  it("lets a cancelled session sit behind an open one, because cancelled is closed", () => {
    const view = progress([{ number: 1, status: "cancelled" }, { number: 2, status: "in-progress" }]) as { currentSession: number };
    assert.equal(view.currentSession, 2);
  });
});

describe("the session plan's grammar", () => {
  it("takes top-level ordered items as steps and leaves nested ones and fenced blocks alone", () => {
    assert.deepEqual(parseStepTexts("1. First thing\n   1. Not a step\n2. Second thing\n\n**Creates:** a file\n"), [
      "First thing 1. Not a step",
      "Second thing",
    ]);
    assert.deepEqual(parseSessionPlans("### Session 1 of 1: Title\n1. Real\n\n```\n2. Fake\n```\n")[0].steps, ["Real"]);
  });

  it("splits an authored slug off a heading and refuses a marker that is nearly the literal form", () => {
    // A typo must not fall back to "no marker", which would silently give
    // the step a different, unannounced identity.
    assert.deepEqual(splitSlugMarker("Do the thing (slug: do-thing)"), ["Do the thing", "do-thing"]);
    assert.throws(() => splitSlugMarker("Do the thing (Slug: do-thing)"), MalformedSlugError);
    assert.throws(() => splitSlugMarker("Do the thing (slug: do-thing"), MalformedSlugError);
  });

  it("refuses two sessions declaring the same slug", () => {
    assert.throws(
      () => parseSessionPlans("### Session 1 of 2: One (slug: same)\n1. a\n\n### Session 2 of 2: Two (slug: same)\n1. b\n"),
      DuplicateSlugError,
    );
  });

  it("derives a step key from the first sentence, six words at most, or the ordinal", () => {
    assert.equal(planStepKey("Port the three modules of the record. Then rest.", 1), "port-the-three-modules-of-the");
    assert.equal(planStepKey("!!!", 4), "step-4");
  });
});

describe("the orchestrator block", () => {
  it("omits a key rather than writing a null placeholder", () => {
    const block = buildOrchestratorBlock("claude-code", "anthropic", null, "  ");
    assert.equal("model" in block, false);
    assert.equal("effort" in block, false);
  });
});

describe("the author's effort and context size on the record", () => {
  it("dialFields says what was asked for and what was used, and 'engine default' where that is not known", () => {
    const none = { asked: null, used: null, leftOut: null };
    assert.deepEqual(dialFields({ effort: { asked: "max", used: null, leftOut: "it takes low" }, contextSize: none }), {
      effort: "max",
      effortUsed: "engine default",
      contextSizeUsed: "engine default",
    });
  });
});

describe("the state a session start writes, from the state read and the plan's titles", () => {
  const titles = new Map([[1, "First"], [2, "Second"]]);
  const at = "2026-01-02T03:04:05-04:00";

  it("grows a fresh ledger to the plan, titles from it, and stamps only the registered row", () => {
    const state = stateAfterStart(null, titles, 1, { engine: "claude-code" }, at);
    const sessions = state["sessions"] as Record<string, unknown>[];
    assert.equal(sessions.length, 2);
    assert.deepEqual(sessions.map((s) => [s["number"], s["status"], s["title"]]), [[1, "in-progress", "First"], [2, "not-started", "Second"]]);
    assert.equal(sessions[0]["startedAt"], at);
    assert.equal(sessions[0]["frameworkVersion"], VERSION);
    assert.equal("frameworkVersion" in sessions[1], false);
  });

  it("refuses to re-open a closed session, carries an earlier stamp, and drops a stale verification summary", () => {
    const raw = {
      schemaVersion: 5,
      sessions: [
        { number: 1, title: "First", status: "complete", startedAt: at, completedAt: at, frameworkVersion: "1.1.0", verification: { rounds: 3 } },
        { number: 2, title: "Second", status: "not-started", verification: { rounds: 9 } },
      ],
    };
    assert.throws(() => stateAfterStart(raw, titles, 1, { engine: "claude-code" }, at), /already in completedSessions \[1\]/);
    const sessions = stateAfterStart(raw, titles, 2, { engine: "claude-code" }, at)["sessions"] as Record<string, unknown>[];
    assert.equal(sessions[0]["frameworkVersion"], "1.1.0");
    assert.equal(sessions[1]["frameworkVersion"], VERSION);
    assert.equal("verification" in sessions[1], false);
    assert.equal(sessions[1]["status"], "in-progress");
  });
});

describe("registering a session start", () => {
  it("grows the ledger to the plan and heals titles from it", () => {
    const { sessionsDir } = makeSessionsDir();
    const sessions = registerSessionStart(sessionsDir, 1, { engine: "claude-code" })["sessions"] as Record<string, unknown>[];
    assert.equal(sessions.length, 2);
    assert.equal(sessions[1]["title"], "Second");
  });

  it("records the commit the session started on, and null when the start had none to give", () => {
    // The anchor a rollback returns to, on the row the land commits: the run
    // record's plan_head is machine-side and may be gone by the time a
    // closed session is rolled back.
    const { sessionsDir } = makeSessionsDir();
    const started = registerSessionStart(sessionsDir, 1, { engine: "claude-code", startCommit: "c0b2b0dd4cecf78d248ae6a73573caee843bede3" })["sessions"] as Record<string, unknown>[];
    assert.equal(started[0]["startCommit"], "c0b2b0dd4cecf78d248ae6a73573caee843bede3");
    assert.equal("startCommit" in started[1], false);
    const path = join(sessionsDir, "sessions.json");
    const state = JSON.parse(readFileSync(path, "utf8"));
    state.sessions[0].status = "complete";
    writeFileSync(path, JSON.stringify(state), "utf8");
    const next = registerSessionStart(sessionsDir, 2, { engine: "claude-code" })["sessions"] as Record<string, unknown>[];
    assert.equal(next[1]["startCommit"], null);
    assert.equal(next[0]["startCommit"], "c0b2b0dd4cecf78d248ae6a73573caee843bede3");
  });

  it("records who started the session, keeps it through a later session's start, and names whoever carries one on", () => {
    const { sessionsDir } = makeSessionsDir();
    const rows = (number: number, startedBy: string) =>
      registerSessionStart(sessionsDir, number, { engine: "claude-code", startedBy })["sessions"] as Record<string, unknown>[];
    assert.equal(rows(1, "Alice")[0]!["startedBy"], "Alice");
    assert.equal(rows(1, "Bob")[0]!["startedBy"], "Bob");
    const path = join(sessionsDir, "sessions.json");
    const state = JSON.parse(readFileSync(path, "utf8"));
    state.sessions[0].status = "complete";
    writeFileSync(path, JSON.stringify(state), "utf8");
    assert.deepEqual(rows(2, "Alice").map((row) => row["startedBy"]), ["Bob", "Alice"]);
  });

  it("keeps a session's refs through a later session's start, and drops them where it starts again with none", () => {
    const { sessionsDir } = makeSessionsDir();
    const path = join(sessionsDir, "sessions.json");
    registerSessionStart(sessionsDir, 1, { engine: "claude-code", refs: "REQ-12" });
    const state = JSON.parse(readFileSync(path, "utf8"));
    state.sessions[0].status = "complete";
    writeFileSync(path, JSON.stringify(state), "utf8");
    const next = registerSessionStart(sessionsDir, 2, { engine: "claude-code", refs: "REQ-13" })["sessions"] as Record<string, unknown>[];
    assert.deepEqual([next[0]["refs"], next[1]["refs"]], ["REQ-12", "REQ-13"]);
    const again = registerSessionStart(sessionsDir, 2, { engine: "claude-code" })["sessions"] as Record<string, unknown>[];
    assert.equal("refs" in again[1], false);
  });

  it("appends a handover and rewrites nothing on the row, and a continuation keeps the author who began it", () => {
    const { sessionsDir } = makeSessionsDir();
    registerSessionStart(sessionsDir, 1, {
      engine: "claude-code", provider: "anthropic", model: "claude-sonnet-5",
      reviewerTransport: "api", reviewerModel: "gpt-5.6-sol", auxiliaryModel: "gemini-3-pro",
    });
    const before = JSON.parse(readFileSync(join(sessionsDir, "sessions.json"), "utf8")).sessions[0];
    const handed = { engine: "copilot", provider: "openai", model: "gpt-5.6-sol", effort: null, reason: "it is stuck" };
    recordHandover(sessionsDir, 1, { ...handed, fromStep: "build" });
    const none = { asked: null, used: null, leftOut: null };
    const dials = { effort: { asked: "high", used: "high", leftOut: null }, contextSize: none };
    recordHandover(sessionsDir, 1, { ...handed, fromStep: "docs", reason: "again", dials });
    const row = JSON.parse(readFileSync(join(sessionsDir, "sessions.json"), "utf8")).sessions[0];
    const { handovers, ...rest } = row;
    assert.deepEqual(rest, before);
    assert.deepEqual(
      handovers.map((entry: Record<string, unknown>) => [entry["fromStep"], entry["reason"], entry["model"]]),
      [["build", "it is stuck", "gpt-5.6-sol"], ["docs", "again", "gpt-5.6-sol"]],
    );
    assert.equal(handovers[1]["effortUsed"], "high");
    // Re-registered under the author it was handed to, naming no reviewer,
    // the session keeps both authors and the reviewers its start named.
    const continued = (registerSessionStart(sessionsDir, 1, { engine: "copilot", provider: "openai", model: "gpt-5.6-sol" })["sessions"] as Record<string, unknown>[])[0];
    assert.deepEqual(continued["orchestrator"], before.orchestrator);
    assert.equal((continued["handovers"] as unknown[]).length, 2);
    assert.deepEqual(
      [continued["reviewerTransport"], continued["reviewerModel"], continued["auxiliaryModel"]],
      ["api", "gpt-5.6-sol", "gemini-3-pro"],
    );
  });

  it("refuses to re-open a closed session at the writer, not only the CLI", () => {
    const { sessionsDir } = makeSessionsDir();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    const path = join(sessionsDir, "sessions.json");
    const state = JSON.parse(readFileSync(path, "utf8"));
    state.sessions[0].status = "complete";
    writeFileSync(path, JSON.stringify(state), "utf8");
    assert.throws(() => registerSessionStart(sessionsDir, 1, { engine: "claude-code" }), /already in completedSessions/);
  });

  it("stamps the framework version on the session it registers and carries an earlier stamp unchanged", () => {
    // The orchestrator block names the ENGINE; nothing else in the row says
    // which framework produced it. Only the registered row is stamped: a
    // rebuild that restamped every row would claim the framework that last
    // touched the file rather than the one that ran the session.
    const { sessionsDir } = makeSessionsDir();
    const first = registerSessionStart(sessionsDir, 1, { engine: "claude-code" })["sessions"] as Record<string, unknown>[];
    assert.equal(first[0]["frameworkVersion"], VERSION);
    assert.equal("frameworkVersion" in first[1], false);
    const path = join(sessionsDir, "sessions.json");
    const state = JSON.parse(readFileSync(path, "utf8"));
    state.sessions[0].status = "complete";
    state.sessions[0].frameworkVersion = "1.1.0";
    writeFileSync(path, JSON.stringify(state), "utf8");
    const rebuilt = registerSessionStart(sessionsDir, 2, { engine: "claude-code" })["sessions"] as Record<string, unknown>[];
    assert.equal(rebuilt[0]["frameworkVersion"], "1.1.0");
    assert.equal(rebuilt[1]["frameworkVersion"], VERSION);
  });

  it("records the reviewers a start named on that session's row, keeps an earlier session's, and clears them on a restart without them", () => {
    // A reviewer chosen for one session is that session's own: on its row and
    // written nowhere else, so the repository's choice and the machine's
    // default are as they were.
    const { repo, sessionsDir } = makeSessionsDir();
    const named = registerSessionStart(sessionsDir, 1, {
      engine: "claude-code",
      reviewerTransport: "copilot-cli",
      reviewerModel: "gpt-5.6-sol",
      auxiliaryModel: " gemini-3.8-flash ",
    })["sessions"] as Record<string, unknown>[];
    assert.equal(named[0]["reviewerModel"], "gpt-5.6-sol");
    assert.equal(named[0]["auxiliaryModel"], "gemini-3.8-flash");
    assert.equal("reviewerModel" in named[1], false);
    // And a round reads them back by role, for THAT session and no other:
    // it is how a dispatch finds them without being told.
    assert.deepEqual(namedReviewers(repo, 1), { reviewer: "gpt-5.6-sol", "auxiliary-reviewer": "gemini-3.8-flash" });
    assert.deepEqual(namedReviewers(repo, 2), {});
    assert.deepEqual(namedReviewers(null, 1), {});
    // The vehicle they are reached through is the session's own in the same way.
    assert.equal(named[0]["reviewerTransport"], "copilot-cli");
    assert.equal(namedReviewingVehicle(repo, 1), "copilot-cli");
    assert.equal(namedReviewingVehicle(repo, 2), null);

    // Started again with none named: the ordinary start, reviewed by the repository's own.
    const again = registerSessionStart(sessionsDir, 1, { engine: "claude-code" })["sessions"] as Record<string, unknown>[];
    assert.equal("reviewerModel" in again[0], false);
    assert.equal("auxiliaryModel" in again[0], false);
    assert.equal("reviewerTransport" in again[0], false);

    // A later session's registration leaves an earlier session's reviewers on its row.
    registerSessionStart(sessionsDir, 1, { engine: "claude-code", reviewerModel: "gpt-5.6-sol" });
    const path = join(sessionsDir, "sessions.json");
    const state = JSON.parse(readFileSync(path, "utf8"));
    state.sessions[0].status = "complete";
    writeFileSync(path, JSON.stringify(state), "utf8");
    const later = registerSessionStart(sessionsDir, 2, { engine: "claude-code" })["sessions"] as Record<string, unknown>[];
    assert.equal(later[0]["reviewerModel"], "gpt-5.6-sol");
    assert.equal("reviewerModel" in later[1], false);
  });

  it("drops a stale verification summary when a session is restarted", () => {
    const { sessionsDir } = makeSessionsDir();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    const path = join(sessionsDir, "sessions.json");
    const state = JSON.parse(readFileSync(path, "utf8"));
    state.sessions[0].verification = { rounds: 3 };
    writeFileSync(path, JSON.stringify(state), "utf8");
    const rebuilt = registerSessionStart(sessionsDir, 1, { engine: "claude-code" })["sessions"] as Record<string, unknown>[];
    assert.equal("verification" in rebuilt[0], false);
  });
});

describe("a line that is not the main one", () => {
  it("writes neither the project work plan nor the change log", () => {
    const { sessionsDir } = makeSessionsDir();
    const line = join(sessionsDir, "kim-mills");
    mkdirSync(line, { recursive: true });
    assert.match(renderProjectWorkPlan(line), /## Sessions/);
    appendChangeLogBlock(line, "## A session's verification");
    assert.deepEqual(readdirSync(line).filter((name) => name.endsWith(".md")), []);
  });
});

describe("recording a rollback", () => {
  it("folds it into the activity log and the work plan renders it under the session rolled back to, with the span undone", () => {
    // The rollback returned the log to the commit the session started on,
    // so the session has no declaration left; the entry is the one trace the
    // undone sessions leave and is shown under the session anyway.
    const { sessionsDir } = makeSessionsDir();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    const entry = recordRollback(sessionsDir, { sessionNumber: 1, through: 2, reason: "the step plan guessed a package", by: "operator" });
    assert.equal(entry["kind"], KIND_ROLLBACK);
    assert.equal(rollbackEntries(sessionsDir, 1).length, 1);
    assert.equal(rollbackEntries(sessionsDir, 2).length, 0);
    const rendered = renderProjectWorkPlan(sessionsDir);
    assert.match(rendered, /### Session 1 — /);
    assert.match(rendered, /\*\*Rolled back:\*\*/);
    assert.match(rendered, /— sessions 1 to 2 — the step plan guessed a package \(operator\)/);
    assert.doesNotMatch(rendered, /\*\*Releasable:/);
    recordRollback(sessionsDir, { sessionNumber: 1, through: 1, reason: "again", by: "operator" });
    assert.match(renderProjectWorkPlan(sessionsDir), /— session 1 — again \(operator\)/);
  });
});

describe("recording an amendment", () => {
  it("folds it into the activity log and the work plan renders it under its session", () => {
    // The driver's own journals live under `.dabbler/runs/`, which is not
    // pushed; the activity log is, so this is where a changed check or a
    // bought round becomes visible in the landed history.
    const { sessionsDir } = makeSessionsDir();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    declareSessionTask(sessionsDir, { sessionNumber: 1, task: "Do the thing.", releasable: false });
    const entry = recordAmendment(sessionsDir, {
      sessionNumber: 1,
      what: "step 'widget': its checks",
      reason: "the check named the value the plan guessed",
      by: "claude-code (anthropic)",
    });
    assert.equal(entry["kind"], KIND_AMENDMENT);
    const log = JSON.parse(readFileSync(join(sessionsDir, "activity-log.json"), "utf8"));
    assert.ok(log.entries.some((row: Record<string, unknown>) => row["kind"] === KIND_AMENDMENT && row["sessionNumber"] === 1));
    assert.equal(amendmentEntries(sessionsDir, 1).length, 1);
    assert.equal(amendmentEntries(sessionsDir, 2).length, 0);
    const rendered = renderProjectWorkPlan(sessionsDir);
    assert.match(rendered, /Amended after acceptance/);
    assert.match(rendered, /step 'widget': its checks: the check named the value the plan guessed \(claude-code \(anthropic\)\)/);
    assert.throws(() => recordAmendment(sessionsDir, { sessionNumber: 1, what: "x", reason: " ", by: "y" }), SanctionedWriteError);
  });

  it("records a person's hold on the release as one, read back in their words and by that session only", () => {
    // An amendment, so the close reads it out and every round is shown it
    // with no reader of its own.
    const { sessionsDir } = makeSessionsDir();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    declareSessionTask(sessionsDir, { sessionNumber: 1, task: "Ship the thing.", releasable: true });
    assert.equal(releaseHold(sessionsDir, 1), null);
    recordReleaseHold(sessionsDir, { sessionNumber: 1, reason: "the feed is not ready", by: "the operator" });
    assert.equal(releaseHold(sessionsDir, 1), "held by the operator: the feed is not ready");
    assert.equal(releaseHold(sessionsDir, 2), null);
    assert.match(renderProjectWorkPlan(sessionsDir), /the release, held: the feed is not ready \(the operator\)/);
  });
});

describe("appending a decision", () => {
  const common = { decider: "operator" as const, body: "Because." };

  it("assigns the identifier and the ordinal itself", () => {
    const { sessionsDir } = makeSessionsDir();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    const entry = appendDecision(sessionsDir, { ...common, sessionNumber: 1, headline: "A thing" });
    assert.equal(entry["decisionId"], "D1");
    assert.equal(entry["ordinal"], 1);
  });

  it("refuses a backdate without the reason that says it is one, and a decider outside the closed set", () => {
    const { sessionsDir } = makeSessionsDir();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    assert.throws(
      () => appendDecision(sessionsDir, { ...common, sessionNumber: 1, headline: "A thing", decidedOn: "2026-01-01" }),
      SanctionedWriteError,
    );
    assert.throws(
      () => appendDecision(sessionsDir, { sessionNumber: 1, decider: "the team", headline: "A thing", body: "Because." }),
      /decider must be one of/,
    );
  });

  it("emits a session heading again when a session receives a later decision", () => {
    // The file's whole claim is "in order": a session that comes back
    // appears twice rather than being grouped upward.
    const { sessionsDir } = makeSessionsDir();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    appendDecision(sessionsDir, { ...common, sessionNumber: 1, headline: "First" });
    appendDecision(sessionsDir, { ...common, sessionNumber: 2, headline: "Second" });
    appendDecision(sessionsDir, { ...common, sessionNumber: 1, headline: "Third" });
    assert.match(renderDecisionsLog(sessionsDir), /\(continued\)/);
  });

  it("reads back one session's decisions, oldest first, and not another session's", () => {
    // A verification round is shown the decisions of the session under
    // review; another session's are the repository's history, not this
    // review's.
    const { sessionsDir } = makeSessionsDir();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    appendDecision(sessionsDir, { ...common, sessionNumber: 1, headline: "First" });
    appendDecision(sessionsDir, { ...common, sessionNumber: 2, headline: "Second" });
    appendDecision(sessionsDir, { ...common, sessionNumber: 1, headline: "Third" });
    assert.deepEqual(
      decisionEntries(sessionsDir, 1).map((entry) => entry["headline"]),
      ["First", "Third"],
    );
    assert.deepEqual(decisionEntries(sessionsDir, 3), []);
  });
});

describe("declaring a session's task list", () => {
  it("renders the sessions and their declarations without claiming a plan prose nobody recorded, and shows one once it is", () => {
    // Under the pull nothing calls `session plan`, and the view used to say
    // "_No plan recorded yet._" for the life of the repository.
    const { sessionsDir } = makeSessionsDir();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    declareSessionTask(sessionsDir, { sessionNumber: 1, task: "Build the widget.", releasable: false });
    const without = renderProjectWorkPlan(sessionsDir);
    assert.doesNotMatch(without, /No plan recorded|## The plan/);
    assert.match(without, /\| 1 \| First \| no \|/);
    assert.match(without, /Build the widget\./);
    recordProjectPlan(sessionsDir, "Two sessions, then stop.");
    const withPlan = renderProjectWorkPlan(sessionsDir);
    assert.match(withPlan, /## The plan\n\nTwo sessions, then stop\./);
    assert.match(withPlan, /Build the widget\./);
  });

  it("refuses a second declaration", () => {
    const { sessionsDir } = makeSessionsDir();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    const declaration = { sessionNumber: 1, task: "Do it.", releasable: false };
    declareSessionTask(sessionsDir, declaration);
    assert.throws(() => declareSessionTask(sessionsDir, declaration), /already declared/);
  });

  it("refuses once the tree carries the session's work, and does not count the run ledger or editor droppings as work", () => {
    const { sessionsDir } = makeSessionsDir();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    dirty = "?? .dabbler/runs/state-writes.jsonl\n?? .DS_Store\n";
    assert.deepEqual(materialWorktreeChanges(sessionsDir).paths, []);
    dirty = "?? widget.py\n";
    assert.throws(
      () => declareSessionTask(sessionsDir, { sessionNumber: 1, task: "Do it.", releasable: true }),
      /haven't been committed: widget\.py\./,
    );
  });

});

describe("the window before a session declares", () => {
  it("names the undeclared session in flight, and nothing once it has declared", () => {
    // The window in which the framework's own writes are the operator's to
    // commit: `dabbler bootstrap` writes into it, and so does answering the
    // testing-suites decision `session start` itself raised. Both have to
    // say so, because the declaration refuses a tree carrying changes and
    // the same refusal twice is a deadlock.
    const { sessionsDir } = makeSessionsDir();
    assert.equal(undeclaredSessionInFlight(sessionsDir), null);

    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    assert.equal(undeclaredSessionInFlight(sessionsDir), 1);

    declareSessionTask(sessionsDir, { sessionNumber: 1, task: "Do it.", releasable: false });
    assert.equal(undeclaredSessionInFlight(sessionsDir), null);
  });

  it("says why the declaration is about to refuse, and the commit that clears it", () => {
    const sentence = commitBeforeDeclaring(1, "them");
    assert.match(sentence, /session 001 is in flight and has not declared its task yet/);
    assert.match(sentence, /refused while the tree carries changes/);
    assert.match(sentence, /git add -A && git commit -m/);
  });
});

describe("what a session's row says of its work", () => {
  const rows = (sessionsDir: string) =>
    JSON.parse(readFileSync(join(sessionsDir, "sessions.json"), "utf8")).sessions as Array<Record<string, unknown>>;
  const start = (sessionsDir: string, number = 1) => registerSessionStart(sessionsDir, number, { engine: "claude-code", provider: "anthropic" });
  const round = (cards: unknown[]) => ({
    round: 1, reviewer_model: "m", reviewer_provider: "google", transport: "api", orchestrator_provider: "anthropic", verdict: "VERIFIED", blocking: false, findings: [], completion_tree: "a".repeat(40), recorded_at: "2026-12-24T12:00:00-05:00", cards,
  });

  it("carries the cards its rounds left and is left to a person, then the five facts once closed", () => {
    const { repo, sessionsDir } = makeSessionsDir();
    start(sessionsDir);
    appendRound(repo, 1, round([{ round: 1, finding_index: 2, question: "Keep it?", plan: "", concern: "c", reason: "r", where: ["a.ts"] }]));
    recordSessionVerification(sessionsDir, 1, "VERIFIED");
    assert.equal(rows(sessionsDir)[0]["verificationVerdict"], "LEFT_TO_A_PERSON");
    assert.deepEqual(rows(sessionsDir)[0]["cards"], [{ id: "s1-r1-f2", question: "Keep it?", plan: "", concern: "c", reason: "r", where: ["a.ts"] }]);
    flipStateToClosed(sessionsDir, { verdict: "LEFT_TO_A_PERSON", work: { committed: "abc1234", pushed: false } });
    assert.deepEqual(rows(sessionsDir)[0]["outcome"], { finished: true, passed: false, approved: false, committed: "abc1234", pushed: false });
    // The session after it pushed the branch, and the held commit with it.
    start(sessionsDir, 2);
    flipStateToClosed(sessionsDir, { verdict: "VERIFIED", work: { committed: "def5678", pushed: true } });
    assert.deepEqual(rows(sessionsDir).map((row) => (row["outcome"] as Record<string, unknown>)["pushed"]), [true, true]);
    assert.equal((rows(sessionsDir)[1]["outcome"] as Record<string, unknown>)["passed"], true);
  });

  it("keeps the commits made outside a session, and moves the mark only to what a reviewed session landed", () => {
    const { sessionsDir } = makeSessionsDir();
    const outside = () => JSON.parse(readFileSync(join(sessionsDir, "sessions.json"), "utf8")).outsideCommits;
    const commits = [{ commit: "c1", by: "Pat", at: "2026-12-24T09:00:00-05:00", subject: "Fix a typo", files: ["src/a.ts"] }];
    registerSessionStart(sessionsDir, 1, { engine: "claude-code", provider: "anthropic", startCommit: "c1", outsideCommits: { lookedAt: "c1", commits } });
    flipStateToClosed(sessionsDir, { verdict: "VERIFIED", work: { committed: "c2", pushed: true } });
    assert.deepEqual(outside(), { lookedAt: "c2", commits });
    start(sessionsDir, 2);
    flipStateToClosed(sessionsDir, { work: { committed: "c3", pushed: true } });
    assert.deepEqual(outside(), { lookedAt: "c2", commits }, "no review, so what it holds is still to be looked at");
    // Its start could not read what came before it, and its review did not either.
    registerSessionStart(sessionsDir, 3, { engine: "claude-code", provider: "anthropic", startCommit: "c4", outsideCommits: { lookedAt: "c2", commits } });
    flipStateToClosed(sessionsDir, { verdict: "VERIFIED", work: { committed: "c5", pushed: true } });
    assert.deepEqual(outside(), { lookedAt: "c2", commits });
  });

  it("drops a card a later round withdrew", () => {
    const { repo, sessionsDir } = makeSessionsDir();
    start(sessionsDir);
    appendRound(repo, 1, round([{ round: 1, finding_index: 0, question: "Keep it?", plan: "", concern: "c", reason: "r", where: [] }]));
    recordSessionVerification(sessionsDir, 1, "VERIFIED");
    appendRound(repo, 1, { ...round([]), round: 2, previous_tree: "a".repeat(40) });
    recordSessionVerification(sessionsDir, 1, "VERIFIED");
    assert.equal(rows(sessionsDir)[0]["verificationVerdict"], "VERIFIED");
    assert.ok(!("cards" in rows(sessionsDir)[0]));
  });

  it("puts a plan change nobody approved on the session's row while the edit is there, beside its other cards, and off it once the edit is undone", () => {
    const { repo, sessionsDir } = makeSessionsDir();
    const plan = (body: string) => `### Session 1 of 1: Build\n\n${body}\n`;
    start(sessionsDir);
    appendRound(repo, 1, round([{ round: 1, finding_index: 0, question: "Keep it?", plan: "", concern: "c", reason: "r", where: [] }]));
    recordSessionVerification(sessionsDir, 1, "VERIFIED");
    const restore = gitAnswers([[["show"], { stdout: plan("Do it.") }], [["rev-parse", "--show-toplevel"], { stdout: repo }]]);
    try {
      const cards = () => (rows(sessionsDir)[0]["cards"] as Array<Record<string, unknown>>).map((card) => card["change"] ?? null);
      seed(sessionsDir, { "session-plan.md": plan("Do half.") });
      assert.equal(cardUnapprovedPlan(sessionsDir), true);
      assert.equal(cardUnapprovedPlan(sessionsDir), true);
      assert.deepEqual(cards(), [null, { approved: plan("Do it.").trim(), proposed: plan("Do half.").trim() }]);
      seed(sessionsDir, { "session-plan.md": plan("Do it.") });
      assert.equal(cardUnapprovedPlan(sessionsDir), false);
      assert.deepEqual(cards(), [null]);
    } finally {
      restore();
    }
  });
});

describe("verifying a session after its close", () => {

});
