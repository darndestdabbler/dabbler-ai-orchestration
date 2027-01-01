// The brief `dabbler consult` prints: read from the projection, so a fresh
// repository, a stopped session and a session in progress are records in a
// temp directory, and git is answered from a table.
import assert from "node:assert/strict";
import { join } from "node:path";
import { describe, it } from "node:test";

import { consultBrief } from "../src/cli/consult.ts";
import { writeRun, writeWorkPlan } from "../src/driver.ts";
import { appendAdvice } from "../src/ledger.ts";
import { registerSessionStart } from "../src/writers.ts";
import { gitAnswers, seed, tempDir } from "./support/answers.ts";

const PLAN = "### Session 1 of 2: First things\n1. Register.\n\n### Session 2 of 2: Second things\n1. Register.\n";

gitAnswers([
  [["rev-parse", "--show-toplevel"], (_args, root) => ({ stdout: root.split("\\").join("/") })],
  [["status", "--porcelain", "-uall"], { stdout: "" }],
  [["status", "--porcelain"], { stdout: "" }],
  [(args) => args[0] === "cat-file" && args[1] === "-e", { code: 0 }],
  [["commit-tree"], { stdout: "c".repeat(40) }],
  [["update-ref"], { code: 0 }],
]);

function repository(): { repo: string; sessionsDir: string } {
  const repo = tempDir("consult-");
  seed(repo, { "docs/sessions/session-plan.md": PLAN, ".gitignore": ".dabbler/\n" });
  return { repo, sessionsDir: join(repo, "docs", "sessions") };
}

const RUN = {
  schema_version: 1, session_number: 1, engine: "cli", phase: "steps", seq: 3, invocations: 1,
  max_invocations: 24, accepted_steps: [], baseline_tree: null,
  started_at: "2026-08-31T11:00:00-04:00", updated_at: "2026-08-31T12:00:00-04:00",
};

describe("consultBrief", () => {
  it("names the plan files and the next free session number where nothing is in progress", () => {
    const { sessionsDir } = repository();
    const brief = consultBrief(sessionsDir);
    assert.match(brief, /docs\/sessions\/session-plan\.md/);
    assert.match(brief, /docs\/sessions\/project-work-plan\.md/);
    assert.match(brief, /next free number is 3\b/);
    assert.match(brief, /one line beginning `Refs:`/);
    assert.match(brief, /Line of sessions: the main line\./);
  });

  it("names a person's own line, the folder its sessions are planned in, and whose the project's work plan is", () => {
    const { repo, sessionsDir } = repository();
    seed(repo, { "docs/sessions/kim-mills/session-plan.md": PLAN });
    const brief = consultBrief(join(sessionsDir, "kim-mills"), 1);
    assert.match(brief, /Line of sessions: kim-mills,/);
    assert.match(brief, /docs\/sessions\/kim-mills\/session-plan\.md/);
    assert.match(brief, /Asked about: session kim-mills-1,/);
    assert.doesNotMatch(brief, /project-work-plan\.md/);
    // Taken before there is a plan, which is when a consult is opened to write one.
    assert.match(consultBrief(join(sessionsDir, "sam-lee")), /next free number is 1\b/);
  });

  it("names a stopped session's stop kind and its forward exits", () => {
    const { repo, sessionsDir } = repository();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeRun(repo, 1, { ...RUN, stop: { kind: "engine", reason: "it could not be done", at: "2026-08-31T12:30:00-04:00" } });
    const brief = consultBrief(sessionsDir, 1);
    assert.match(brief, /paused \(engine\)/);
    assert.match(brief, /it could not be done/i);
    assert.match(brief, /dabbler session plan amend/);
    assert.match(brief, /`dabbler session cancel --force` is the person's verb only/);
    assert.match(brief, /rollback` keeps the work: .*`dabbler\/rolled-back\/s<N>-<time>`.*git checkout <branch> -- <paths>/);
    // A stop that is the operator's says how a person carries it on: through the AI.
    writeRun(repo, 1, { ...RUN, stop: { kind: "verification", code: "reviewer-unreachable", reason: "no key", at: "2026-08-31T12:30:00-04:00" } });
    const operators = consultBrief(sessionsDir, 1);
    assert.match(operators, /Stopped for: operator\./);
    assert.match(operators, /ask the AI working the session to run `dabbler session next`/);
    // A stop that is the engine's to clear is cleared by its next answer.
    writeRun(repo, 1, { ...RUN, stop: { kind: "verification", code: "dispute-refused", reason: "over the inline cap", at: "2026-08-31T12:30:00-04:00" } });
    const engines = consultBrief(sessionsDir, 1);
    assert.match(engines, /clears this stop by answering again/);
    assert.doesNotMatch(engines, /Resume Session|ask the AI working the session to run/);
  });

  it("says where an exception to the standing stop is, and names its files", () => {
    const { repo, sessionsDir } = repository();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    const stop = { kind: "tests", reason: "the suite failed", at: "2026-08-31T12:30:00-04:00" };
    writeRun(repo, 1, { ...RUN, stop });
    const before = consultBrief(sessionsDir, 1);
    assert.match(before, /An exception to this stop: not checked, not authorised\./);
    assert.ok(before.includes("`.dabbler/runs/s1/exceptions.jsonl`"));
    assert.match(before, /`dabbler session waive` with no reason prints the card/);
    const row = {
      schema_version: 1, session_number: 1, advice: true, stop: { ...stop, code: null, step_id: null },
      adviser: null, simulated: false, answer: null, unreachable: "nobody", recorded_at: "2026-08-31T12:40:00-04:00",
    };
    appendAdvice(repo, 1, row);
    assert.match(
      consultBrief(sessionsDir, 1),
      /An exception to this stop: a check was asked for and the adviser could not be reached, not authorised\./,
    );
    appendAdvice(repo, 1, {
      ...row, adviser: { model: "gpt-x", provider: "openai" }, unreachable: null,
      answer: { classification: "framework-defect", reasoning: "r", recommendation: "s" }, recorded_at: "2026-08-31T12:50:00-04:00",
    });
    assert.match(consultBrief(sessionsDir, 1), /An exception to this stop: checked by an adviser, not authorised\./);
  });

  it("permits plan edits only while no session is in progress", () => {
    const { sessionsDir } = repository();
    assert.match(consultBrief(sessionsDir), /Edit and commit the plan files/);
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    const brief = consultBrief(sessionsDir);
    assert.doesNotMatch(brief, /Edit and commit the plan files/);
    assert.match(brief, /Do NOT edit the plan files now\. Session 1 is in progress/);
    assert.match(brief, /Draft the text in the chat/);
    assert.match(brief, /exception is session 1's own section.*a proposal/);
  });

  it("does not call a session stopped for a step reported blocked and gone past", () => {
    const { repo, sessionsDir } = repository();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Do it.", recorded_at: "2026-08-31T11:00:00-04:00",
      steps: [{ id: "widget", ask: "Make it." }, { id: "polish", ask: "Polish it." }],
    });
    const run = { ...RUN, phase: "work", accepted_steps: ["widget"], blocked_steps: ["widget"] };
    writeRun(repo, 1, { ...run, stop: null } as never);
    assert.doesNotMatch(consultBrief(sessionsDir), /It is stopped/);
    writeRun(repo, 1, { ...run, stop: { kind: "blocked", reason: "no database", at: "2026-08-31T12:00:00-04:00" } } as never);
    assert.match(consultBrief(sessionsDir), /It is stopped/);
  });

  it("says a consult does not carry a session in flight on, and that a person hands it over", () => {
    const { sessionsDir } = repository();
    assert.doesNotMatch(consultBrief(sessionsDir), /session handover/);
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    const brief = consultBrief(sessionsDir);
    assert.match(brief, /A consult never runs `dabbler session next` and never carries this session on/);
    assert.match(brief, /the person stops it and hands it over: `dabbler session handover --engine <engine> --model <model>/);
  });

  it("says every file a consult changes is committed and pushed before it ends", () => {
    const { sessionsDir } = repository();
    assert.match(consultBrief(sessionsDir), /committed and pushed before the consultation ends, never left in the tree/);
  });
});

