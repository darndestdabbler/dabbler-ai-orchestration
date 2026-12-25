// What a verification round is shown: the cited evidence, the prior findings
// and their rebuttals, the task block, the adjudicator's brief, and the
// auto-verification template. Files in a temp directory where a citation
// has to resolve; no git.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";

import { grantForTransport } from "../src/agency.ts";
import {
  adjudicationPrompt,
  buildTaskBlock,
  citedEvidenceLines,
  planChangeBlock,
  cardsOwed,
  priorFindingsBlock,
  reviewerWarnings,
  splitDisputes,
  splitEvidenceRange,
  splitLines,
} from "../src/verify/prompts.ts";
import { appendDriverEvent, replaceRemainingSteps, writeRun, writeWorkPlan } from "../src/driver.ts";
import { loadSelectionConfig } from "../src/checks.ts";
import { roundCards } from "../src/land.ts";
import { controlFact } from "../src/facts.ts";
import type { DriverEvent } from "../src/generated/index.ts";
import { appendDecision, registerSessionStart } from "../src/writers.ts";
import { buildVerificationPrompt } from "../src/verifyjob.ts";
import { gitAnswers, seed, tempDir } from "./support/answers.ts";

describe("an evidence citation", () => {
  it("reads a bare path, a single line, and a range", () => {
    assert.deepEqual(splitEvidenceRange("src/a.py"), { path: "src/a.py", start: null, end: null });
    assert.deepEqual(splitEvidenceRange("src/a.py:12"), { path: "src/a.py", start: 12, end: 12 });
    assert.deepEqual(splitEvidenceRange("src/a.py:12-40"), { path: "src/a.py", start: 12, end: 40 });
  });

  it("renders exactly the cited passage and says which lines they were", () => {
    const repo = tempDir();
    seed(repo, { "big.py": "a\nb\nc\nd\ne\n" });
    const lines = citedEvidenceLines(repo, "big.py:2-4");
    assert.equal(lines[0], "  - Cited evidence `big.py` lines 2-4:");
    assert.equal(lines[3], "b\nc\nd");
  });

  it("says a path is missing, says how many lines a file has when the range is empty, and truncates a whole-file cite at the cap", () => {
    const repo = tempDir();
    seed(repo, { "short.py": "one\n", "huge.py": "x".repeat(17 * 1024) });
    assert.deepEqual(citedEvidenceLines(repo, "gone.py"), ["  - Cited evidence `gone.py`: (missing at render time)"]);
    assert.deepEqual(citedEvidenceLines(repo, "short.py:5-9"), [
      "  - Cited evidence `short.py:5-9`: (the file has only 1 line(s); the cited range is empty)",
    ]);
    const rendered = citedEvidenceLines(repo, "huge.py").join("\n");
    assert.ok(rendered.includes("truncated at the inline cap") && rendered.includes("`huge.py:START-END`"));
  });
});

describe("Python's line splitting", () => {
  it("takes CRLF as one boundary and drops a single trailing terminator", () => {
    assert.deepEqual(splitLines("a\r\nb\r\n"), ["a", "b"]);
    assert.deepEqual(splitLines("a\nb"), ["a", "b"]);
    assert.deepEqual(splitLines(""), []);
  });
});

describe("the dispute split", () => {
  it("keeps a dispute pending until a later round has presented it", () => {
    const dispute = { round: 1, finding_index: 0, filed_after_round: 1 };
    const { pending, settled } = splitDisputes([{ round: 1 }, { round: 2 }], [dispute]);
    assert.equal(pending.size, 0);
    assert.equal(settled.get("1:0"), 2);
    const fresh = splitDisputes([{ round: 1 }], [dispute]);
    assert.equal(fresh.pending.get("1:0"), dispute);
    assert.equal(fresh.settled.size, 0);
  });
});

describe("the prior-findings block", () => {
  it("says nothing at all when there are no prior rounds", () => {
    assert.equal(priorFindingsBlock([]), "");
  });

  it("shows a later round what an earlier one asked for", () => {
    const rounds = [{ round: 1, verdict: "ISSUES_FOUND", findings: [{ severity: "major", description: "the widget is wrong", acceptanceCriterion: "does the widget print 3?" }] }];
    const block = priorFindingsBlock(rounds);
    assert.ok(block.includes("- [major] the widget is wrong\n  - Acceptance criterion: does the widget print 3?"));
    // A finding is closed by its own criterion, not re-raised with a harder one.
    assert.ok(block.includes("answer whether the acceptance criterion written then now passes"), block);
    assert.ok(!block.includes("if it persists"), block);
    // A round is shown everything, so a new finding is not confined to the fix.
    assert.ok(!block.includes("fix delta"), block);
    assert.ok(block.includes("may concern any part of the change"), block);
  });

  it("puts what the author answered beside each finding, and the rebuttal alone where one is pending", () => {
    const rounds = [{ round: 1, verdict: "ISSUES_FOUND", findings: [
      { severity: "major", description: "the widget is wrong", blocking: true },
      { severity: "major", description: "the gadget is wrong", blocking: true },
    ] }];
    const event = (name: string, fields: Record<string, unknown>): DriverEvent =>
      ({ schema_version: 1, at: "2026-12-24T01:00:00.000-05:00", event: name, fields }) as unknown as DriverEvent;
    const events = [
      event("dispositions-accepted", { round: 1, answers: [{ finding: 0, action: "fix" }, { finding: 1, action: "reject", reason: "the plan asks for it" }] }),
      event("report-accepted", { step: "fix-round-1", notes: "it returns 2 now", files: ["src/widget.py"] }),
    ];
    const disputes = [{ round: 1, finding_index: 1, filed_after_round: 1, grounds: "the plan asks for it", evidence_paths: [] }];
    const block = priorFindingsBlock(rounds, disputes, null, [], events);
    assert.ok(block.includes("the widget is wrong\n  - Author's answer: fixed — it returns 2 now — (src/widget.py)"), block);
    assert.ok(block.includes("the gadget is wrong\n  - Orchestrator's rebuttal (grounds): the plan asks for it"), block);
  });

  it("carries a pending rebuttal and its evidence beside the finding, and tells the verifier not to re-adjudicate a settled one", () => {
    const repo = tempDir();
    seed(repo, { "cite.py": "the line\n" });
    const rounds = [{ round: 1, verdict: "ISSUES_FOUND", findings: [{ severity: "major", description: "the widget is wrong", blocking: true }] }];
    const disputes = [{ round: 1, finding_index: 0, filed_after_round: 1, grounds: "the widget is right", evidence_paths: ["cite.py"] }];
    const pending = priorFindingsBlock(rounds, disputes, repo);
    assert.ok(pending.includes("- [major] [DISPUTED] the widget is wrong"));
    assert.ok(pending.includes("Orchestrator's rebuttal (grounds): the widget is right") && pending.includes("the line"));
    assert.ok(pending.includes("engage the rebuttal"));
    // A finding kept after the dispute names the one it keeps.
    assert.ok(pending.includes("(if you uphold it, begin it [KEPT round 1, finding 0])"), pending);
    const settled = priorFindingsBlock([...rounds, { round: 2, verdict: "VERIFIED", findings: [] }], disputes, null);
    assert.ok(settled.includes("the rebuttal was presented in round 2") && !settled.includes("engage the rebuttal"));
  });

  it("shows an overruled finding as closed to the round, and puts a declined dispute up as it always has", () => {
    const repo = tempDir();
    seed(repo, { "cite.py": "the line\n" });
    const rounds = [
      {
        round: 1,
        verdict: "ISSUES_FOUND",
        findings: [
          { severity: "major", description: "the widget is wrong", blocking: true },
          { severity: "major", description: "the gadget is wrong", blocking: true },
        ],
      },
    ];
    const disputes = [0, 1].map((index) => ({
      round: 1, finding_index: index, filed_after_round: 1, grounds: "it is right", evidence_paths: ["cite.py"], judgment_requested: true,
    }));
    const judgments = [
      { round: 1, finding_index: 0, outcome: "OVERRULED", reasons: "the plan excludes it", judged_by: "person", by: "Pat" },
      { round: 1, finding_index: 1, outcome: "DECLINED", judged_by: "person", by: "Pat" },
    ];
    const block = priorFindingsBlock(rounds, disputes, repo, judgments);
    assert.ok(block.includes("- [major] [OVERRULED] the widget is wrong"), block);
    assert.ok(block.includes("OVERRULED by a person, Pat: the plan excludes it — settled; do not raise it again"), block);
    assert.ok(block.includes("may not raise it again in any form"), block);
    // Nothing was upheld, so the reviewer is not told of the prefix.
    assert.ok(!block.includes("[UPHELD]"), block);
    // Declined decided nothing: the dispute is in front of the reviewer for UPHOLD or WITHDRAW.
    assert.ok(block.includes("- [major] [DISPUTED] the gadget is wrong"), block);
    assert.ok(block.includes("engage the rebuttal"), block);
    const { pending, judged } = splitDisputes(rounds, disputes, judgments);
    assert.deepEqual([...pending.keys()], ["1:1"]);
    assert.deepEqual([...judged.keys()], ["1:0"]);
  });

  it("asks for an upheld finding the fix did not resolve to be re-raised marked [UPHELD]", () => {
    const rounds = [{ round: 1, verdict: "ISSUES_FOUND", findings: [{ severity: "major", description: "the widget is wrong", blocking: true }] }];
    const judgments = [{ round: 1, finding_index: 0, outcome: "UPHELD", reasons: "it is wrong", judged_by: "auxiliary", by: "m/google" }];
    const block = priorFindingsBlock(rounds, [], null, judgments);
    assert.ok(block.includes("- [major] [UPHELD] the widget is wrong"), block);
    assert.ok(block.includes("UPHELD by the Auxiliary Reviewer, m/google: it is wrong"), block);
    assert.ok(block.includes("A judgment upheld round 1, finding 0"), block);
    assert.ok(block.includes("begins with its own mark, [UPHELD round 1, finding 0]"), block);
    assert.ok(block.includes("re-raise it beginning [UPHELD round 1, finding 0] if it does not"), block);
    assert.ok(!block.includes("marked OVERRULED"), block);
    // An adjudication is recorded as the round after the one it judged, and names that round's finding.
    const adjudicated = [...rounds, { round: 2, type: "adjudication", verdict: "VERIFIED", findings: [], outcomes: [{ finding_index: 0, outcome: "UPHELD" }] }];
    assert.ok(priorFindingsBlock(adjudicated, [], null, []).includes("[UPHELD round 1, finding 0]"));
  });
});

describe("the task block a round opens with", () => {
  // The task block reads the plan as committed at the session's start; a
  // fixture with no commit answers that it has none, and the tree is read.
  let restoreGit: () => void = () => {};
  before(() => {
    restoreGit = gitAnswers([[["show"], { code: 128 }]]);
  });
  after(() => restoreGit());

  it("carries the session's own plan verbatim and the round number, says when the plan is unavailable, and appends the briefing only when a grant was made", () => {
    const repo = tempDir();
    seed(repo, { "docs/sessions/session-plan.md": "### Session 1 of 1: First things\n1. Register.\n2. **Build the widget.** Make it real.\n" });
    const sessionsDir = join(repo, "docs", "sessions");
    const block = buildTaskBlock(sessionsDir, 1, 1, []);
    assert.ok(block.includes("Session 1 of the active session set (verification round 1)") && block.includes("**Build the widget.**"));
    assert.ok(buildTaskBlock(tempDir(), 1, 1, []).includes("(session plan unavailable)"));
    const seat = grantForTransport("copilot-cli", { scope: ["src/widget.py"] });
    assert.notEqual(buildTaskBlock(sessionsDir, 1, 1, [], null, null, seat), block);
  });

  it("says the plan has no section for a session it does not name, and carries no other session's text", () => {
    const repo = tempDir();
    seed(repo, { "docs/sessions/session-plan.md": "### Session 1 of 2: First things\n1. Build the widget.\n" });
    const block = buildTaskBlock(join(repo, "docs", "sessions"), 2, 1, []);
    assert.ok(block.includes("(the session plan has no section for session 2)"));
    assert.ok(!block.includes("Build the widget."));
  });

  it("carries the section as committed at the session's start, and both versions, each named, where the tree's differs", () => {
    const repo = tempDir();
    const sessionsDir = join(repo, "docs", "sessions");
    const atStart = "### Session 1 of 1: First things\n1. Build the widget, with tests.\n";
    seed(repo, { "docs/sessions/session-plan.md": atStart });
    const restore = gitAnswers([[(args) => args[0] === "show", () => ({ stdout: atStart })]]);
    try {
      const same = buildTaskBlock(sessionsDir, 1, 1, [], null, repo);
      assert.ok(same.includes("Build the widget, with tests.") && !same.includes("As committed at the session's start"));
      seed(repo, { "docs/sessions/session-plan.md": "### Session 1 of 1: First things\n1. Build the widget.\n" });
      const block = buildTaskBlock(sessionsDir, 1, 1, [], null, repo);
      const held = block.indexOf("As committed at the session's start -- the text this session is held to:");
      const now = block.indexOf("As the section reads in the working tree now:");
      assert.ok(held >= 0 && now > held);
      assert.ok(block.slice(held, now).includes("Build the widget, with tests."));
      assert.ok(block.slice(now).includes("1. Build the widget.\n"));
      assert.ok(block.includes("relaxes nothing") && block.includes("dabbler verify judge"));
      assert.ok(!/contract control/.test(block), block);
    } finally {
      restore();
    }
  });

  it("carries the section's non-goals and the work plan's task, and no list of the author's", () => {
    // A session's non-goals are the person's, in the session plan. A plan
    // recorded while the author still named its own, and dropped one, has
    // neither list shown; a typed session has no plan and the block is as before.
    const repo = tempDir();
    seed(repo, {
      "docs/sessions/session-plan.md":
        "### Session 1 of 1: First things\n1. Build the widget.\n\n**Non-goals.** A second widget.\n",
    });
    const sessionsDir = join(repo, "docs", "sessions");
    assert.ok(!buildTaskBlock(sessionsDir, 1, 1, [], null, repo).includes("work plan"));
    writeWorkPlan(repo, 1, {
      schema_version: 1,
      session_number: 1,
      task: "Make the widget real.",
      non_goals: ["The author's own boundary."],
      dropped_non_goals: [{ text: "The persistence module.", reason: "the app cannot run without it" }],
      recorded_at: "2026-09-14T05:00:00-04:00",
      steps: [{ id: "widget", ask: "Make it.", files: ["src/w.ts"], checks: [{ argv: ["true"] }] }],
    });
    const block = buildTaskBlock(sessionsDir, 1, 1, [], null, repo);
    assert.ok(block.includes("**Non-goals.** A second widget."), block);
    assert.ok(block.includes("Task: Make the widget real."), block);
    assert.ok(!block.includes("The author's own boundary.") && !block.includes("The persistence module."), block);
  });

  it("shows a round after the author replaced the remaining steps the steps as amended and why", () => {
    const repo = tempDir();
    seed(repo, { "docs/sessions/session-plan.md": "### Session 1 of 1: First things\n1. Build the widget.\n" });
    const sessionsDir = join(repo, "docs", "sessions");
    const step = (id: string) => ({ id, ask: `Do ${id}.`, files: ["src/w.ts"], checks: [{ argv: ["node", "-v"] }] });
    writeWorkPlan(repo, 1, {
      schema_version: 1, session_number: 1, task: "Make the widget real.",
      recorded_at: "2026-12-09T10:00:00-05:00", steps: [step("one"), step("two")],
    });
    writeRun(repo, 1, {
      schema_version: 1, session_number: 1, engine: "cli", phase: "work", seq: 2,
      invocations: 0, max_invocations: 24, accepted_steps: ["one"], baseline_tree: null,
      stop: { kind: "interrupted", reason: "stopped", at: "2026-12-09T10:30:00-05:00" },
      started_at: "2026-12-09T10:00:00-05:00", updated_at: "2026-12-09T10:30:00-05:00",
    });
    assert.ok(!buildTaskBlock(sessionsDir, 1, 1, [], null, repo).includes("steps as amended"));
    replaceRemainingSteps(
      repo, 1,
      { steps: [step("three")], reason: "two was the wrong part", by: "claude-code" },
      "2026-12-09T10:31:00-05:00",
    );
    const block = buildTaskBlock(sessionsDir, 1, 1, [], null, repo);
    assert.ok(
      block.includes(
        "The steps as amended:\n- one: Do one.\n- three: Do three.",
      ),
      block,
    );
    assert.ok(block.includes("Replaced by claude-code: two was the wrong part"), block);
    assert.ok(block.includes("is still what the work is held to"), block);
  });

  it("tells the reviewer of a session with a work plan that the session plan outranks it", () => {
    // A downstream session declared "no new Domain model fields" against a
    // plan that required ~64 of them, and nothing said which one governed.
    const repo = tempDir();
    seed(repo, { "docs/sessions/session-plan.md": "### Session 1 of 1: First things\n1. Build the widget.\n" });
    const sessionsDir = join(repo, "docs", "sessions");
    writeWorkPlan(repo, 1, {
      schema_version: 1,
      session_number: 1,
      task: "Make the widget real.",
      recorded_at: "2026-10-27T05:00:00-04:00",
      steps: [{ id: "widget", ask: "Make it.", files: ["src/w.ts"], checks: [{ argv: ["true"] }] }],
    });
    const template = readFileSync(join(import.meta.dirname, "..", "prompt-templates", "verification.md"), "utf8");
    const prompt = buildVerificationPrompt(template, buildTaskBlock(sessionsDir, 1, 1, [], null, repo), "code-review", "done");
    assert.match(prompt, /Work the section requires and the work lacks is a blocking \*\*Completeness\*\* finding, whatever the task paragraph says/);
    assert.match(prompt, /Work that the section's \*\*Non-goals\*\* paragraph covers is a blocking finding/);
    assert.match(prompt, /Substantial work that serves nothing the section asks for\*\* is a blocking finding/);
    assert.match(prompt, /quotes what the section asks for beside the part of the change that goes past it/);
    assert.match(prompt, /\*\*Not findings:\*\* supporting work the asked-for work needs [^]*tidying inside the files the work touched/);
    assert.doesNotMatch(prompt, /It never opens a round by itself, and it never changes the verdict/);
    assert.match(prompt, /Deferral is acceptable only to a later session the plan names/);
    assert.match(prompt, /replaces a boundary — an in-memory database, a stubbed client, a partial seed — ask for evidence that the shipped configuration and the real path are exercised at least once/);
  });

  it("holds the finish of what a person sees to the task, and reads a Word document's text as content, not appearance", () => {
    // A document's headings and tables, and an interface's layout, were read
    // as work beyond the task beside the operator's sentence.
    const template = readFileSync(join(import.meta.dirname, "..", "prompt-templates", "verification.md"), "utf8");
    const prompt = buildVerificationPrompt(template, "Write the user guide.", "code-review", "done");
    assert.match(prompt, /Over-engineering is strictly forbidden\. The value AI brings/);
    assert.match(prompt, /the finish of a user interface or a document [^]*is part of what was asked for, and is never work beyond the task/);
    assert.match(prompt, /A block headed \*\*Word document text\*\* is that document's content [^]*and not its appearance/);
    assert.match(prompt, /a person judges how the document looks/);
  });

  it("names the files the framework wrote for the build as the framework's, and nothing where it wrote none", () => {
    // A greenfield session's reviewer raised the framework's own .gitignore
    // rules as work outside the session.
    const repo = tempDir();
    seed(repo, { "docs/sessions/session-plan.md": "### Session 1 of 1: First things\n1. Build the widget.\n" });
    const sessionsDir = join(repo, "docs", "sessions");
    assert.ok(!buildTaskBlock(sessionsDir, 1, 1, [], null, repo).includes("Files the framework wrote"));
    appendDriverEvent(repo, 1, "root-files", { wrote: [".gitignore", "Acme.slnx"] });
    appendDriverEvent(repo, 1, "root-files", { wrote: [".gitignore"] });
    const block = buildTaskBlock(sessionsDir, 1, 1, [], null, repo);
    assert.match(block, /Files the framework wrote for the build[\s\S]*not the author's[\s\S]*- \.gitignore\n- Acme\.slnx/);
    assert.equal(block.split("- .gitignore").length, 2);
  });

  it("carries the decisions recorded during this session, and not another session's", () => {
    // A decision recorded between two rounds used to change nothing about
    // what the next round was told: the verifier read no part of the log.
    const repo = tempDir();
    seed(repo, { "docs/sessions/session-plan.md": "### Session 1 of 2: First things\n1. Build the widget.\n\n### Session 2 of 2: Second\n1. Again.\n" });
    const sessionsDir = join(repo, "docs", "sessions");
    // The record's writers ask git where the root is and whether the tree is
    // clean; this file otherwise runs without it.
    const restore = gitAnswers([
      [["rev-parse", "--show-toplevel"], (_args, root) => ({ stdout: root.split("\\").join("/") })],
      [["status", "--porcelain", "-uall"], { stdout: "" }],
      [["status", "--porcelain"], { stdout: "" }],
      [["show"], { code: 128 }],
    ]);
    try {
      registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
      assert.ok(!buildTaskBlock(sessionsDir, 1, 1, [], null, repo).includes("Decisions recorded"));
      appendDecision(sessionsDir, {
        sessionNumber: 1,
        decider: "operator",
        headline: "The persistence non-goal gives way",
        body: "The console app cannot meet its own contract without the one line.",
      });
      appendDecision(sessionsDir, {
        sessionNumber: 2,
        decider: "operator",
        headline: "Another session's business",
        body: "Not this review's.",
      });
      const block = buildTaskBlock(sessionsDir, 1, 1, [], null, repo);
      assert.ok(block.includes("Decisions recorded during this session"), block);
      assert.ok(block.includes("The persistence non-goal gives way"), block);
      assert.ok(!block.includes("Another session's business"), block);
    } finally {
      restore();
    }
  });

  it("shows the round past the cap a plan-only answer as a plan change, and nothing for a fix that touches the cited code", () => {
    const repo = tempDir();
    const before = "### Session 1 of 1: First things\n1. Build the widget, and dock its pane.\n";
    const after = "### Session 1 of 1: First things\n1. Build the widget.\n";
    seed(repo, { "docs/sessions/session-plan.md": after });
    const sessionsDir = join(repo, "docs", "sessions");
    const restore = gitAnswers([
      [["rev-parse", "--show-toplevel"], (_args, root) => ({ stdout: root.split("\\").join("/") })],
      [["status", "--porcelain", "-uall"], { stdout: "" }],
      [["status", "--porcelain"], { stdout: "" }],
      [(args) => args[0] === "show" && String(args[1]).startsWith(`${"a".repeat(40)}:`), { stdout: before }],
    ]);
    try {
      registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
      const previous = {
        round: 3,
        recorded_at: "2000-01-01T00:00:00.000000+00:00",
        completion_tree: "a".repeat(40),
        findings: [{ description: "the pane never docks", severity: "major", blocking: true, evidencePaths: ["src/pane.ts"] }],
      };
      appendDecision(sessionsDir, {
        sessionNumber: 1,
        decider: "operator",
        headline: "Docking moves to a later session",
        body: "The pane docks in session 2.",
      });
      const shown = planChangeBlock(sessionsDir, 1, repo, previous, ["docs/sessions/session-plan.md"]);
      assert.match(shown, /answered by changing the plan/);
      assert.ok(shown.includes("1. Build the widget, and dock its pane."), shown);
      assert.ok(shown.indexOf("The section now:") < shown.lastIndexOf("1. Build the widget.\n"), shown);
      assert.match(shown, /Docking moves to a later session/);
      assert.equal(planChangeBlock(sessionsDir, 1, repo, previous, ["docs/sessions/session-plan.md", "src/pane.ts"]), "");
      assert.equal(planChangeBlock(sessionsDir, 1, repo, previous, ["src/pane.ts"]), "");
      // Two findings, one fixed in its own code: the other, answered by the
      // plan alone, is still shown as a plan change, and only it is named.
      const two = {
        ...previous,
        findings: [
          ...previous.findings,
          { description: "the title is wrong", severity: "major", blocking: true, evidencePaths: ["src/title.ts"] },
        ],
      };
      const mixed = planChangeBlock(sessionsDir, 1, repo, two, ["docs/sessions/session-plan.md", "src/title.ts"]);
      assert.match(mixed, /answered by changing the plan/);
      assert.match(mixed, /- the pane never docks/);
      assert.doesNotMatch(mixed, /the title is wrong/);
    } finally {
      restore();
    }
  });

  it("shows the warnings above the change, a line each, and nothing where none applies", () => {
    const repo = tempDir();
    seed(repo, { "docs/sessions/session-plan.md": "### Session 1 of 1: First things\n1. Build the widget.\n" });
    const sessionsDir = join(repo, "docs", "sessions");
    const block = buildTaskBlock(sessionsDir, 1, 1, [], null, repo, null, ["Code files changed that no test is named after: src/widget.py."]);
    assert.ok(block.includes("#### Warnings") && block.includes("- Code files changed that no test is named after: src/widget.py."));
    assert.ok(!buildTaskBlock(sessionsDir, 1, 1, [], null, repo, null, []).includes("#### Warnings"));
  });

  it("says which run of record failed after the previous round and that the framework asked for the fix, and nothing when none did", () => {
    const repo = tempDir();
    seed(repo, { "docs/sessions/session-plan.md": "### Session 1 of 1: First things\n1. Build the widget.\n" });
    const sessionsDir = join(repo, "docs", "sessions");
    const block = buildTaskBlock(sessionsDir, 1, 2, [], null, repo, null, [], { suite: "unit", command: "npm test" });
    assert.ok(block.includes("The unit suite failed its run of record (`npm test`)"));
    assert.ok(block.includes("the framework asked the author to fix the cause"));
    const lint = buildTaskBlock(sessionsDir, 1, 2, [], null, repo, null, [], { suite: "control:lint", command: "npm run lint" });
    assert.ok(lint.includes("The declared lint command failed its run of record"));
    assert.ok(!buildTaskBlock(sessionsDir, 1, 2, [], null, repo).includes("run of record failed"));
  });

  it("tells a maintained repository's reviewer its posture and the contract result, and a greenfield one nothing", () => {
    const repo = tempDir();
    seed(repo, { "docs/sessions/session-plan.md": "### Session 1 of 1: First things\n1. Build the widget.\n" });
    const sessionsDir = join(repo, "docs", "sessions");
    const fact = controlFact("contract", "fail", "", true, "Web/Web.csproj: TargetFrameworkVersion at HEAD v4.5.1, in the tree v4.8");
    const block = buildTaskBlock(sessionsDir, 1, 1, [], null, repo, null, [], null, fact);
    assert.ok(block.includes("`posture: maintenance`") && block.includes("refuses nothing over it") && block.includes("The comparison: **fail**"), block);
    assert.ok(block.includes("TargetFrameworkVersion at HEAD v4.5.1, in the tree v4.8"));
    assert.ok(!buildTaskBlock(sessionsDir, 1, 1, [], null, repo, null, [], null, null).includes("The build contract"));
  });
});

describe("what the reviewer is warned of", () => {
  const PLAN = "### Session 1 of 1: First things\n1. Build the widget.\n";
  const PROJECT = (framework: string, extra = "") =>
    `<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><TargetFramework>${framework}</TargetFramework></PropertyGroup>${extra}</Project>`;
  const suite = (glob: string) =>
    `testing:\n  suites:\n    - name: unit\n      command: npm test\n      covers: [src/]\n      test_roots: [test]\n      test_glob: "${glob}"\n      test_name: "{name}.test.ts"\n`;
  const selection = loadSelectionConfig({
    testing: {
      suites: [{ name: "unit", command: "npm test", covers: ["src/"], test_roots: ["test"], test_glob: "*.test.ts", test_name: "{name}.test.ts" }],
    },
  }).config;
  /** The warnings of a session that began with the files of `before` and now has those of `now`. */
  const warned = (before: Record<string, string>, now: Record<string, string>, changed: string[]): string[] => {
    const repo = tempDir();
    seed(repo, { "docs/sessions/session-plan.md": PLAN, ...now });
    const held: Record<string, string> = { "docs/sessions/session-plan.md": PLAN, ...before };
    const restore = gitAnswers([
      [
        (args) => args[0] === "show",
        (args) => {
          const text = held[String(args[1]).split(":").slice(1).join(":")];
          return text === undefined ? { code: 128 } : { stdout: text };
        },
      ],
    ]);
    try {
      return reviewerWarnings(repo, join(repo, "docs", "sessions"), 1, changed, selection);
    } finally {
      restore();
    }
  };

  it("is nothing for a change none of the five describes", () => {
    const same = { "dabbler.yaml": suite("*.test.ts"), "App/App.csproj": PROJECT("net8.0") };
    const now = { ...same, "dabbler.yaml": "# a comment\n" + suite("*.test.ts"), "src/a.ts": "", "test/a.test.ts": "", "New/New.csproj": PROJECT("net9.0") };
    assert.deepEqual(warned(same, now, ["dabbler.yaml", "src/a.ts", "New/New.csproj"]), []);
  });

  it("is test files or test settings that changed, a deleted test among them", () => {
    assert.deepEqual(
      warned({ "dabbler.yaml": suite("*.test.ts") }, { "dabbler.yaml": suite("*.spec.ts") }, ["dabbler.yaml", "test/gone.test.ts"]),
      ["Test files or test settings changed: test/gone.test.ts, dabbler.yaml (the test settings)."],
    );
  });

  it("is code files no test is named after", () => {
    assert.deepEqual(warned({}, { "src/widget.ts": "" }, ["src/widget.ts"]), [
      "Code files changed that no test is named after: src/widget.ts.",
    ]);
  });

  it("is this session's plan section changed during the session, and not another's", () => {
    const plan = "docs/sessions/session-plan.md";
    assert.match(warned({}, { [plan]: PLAN + "2. And more.\n" }, [plan]).join("\n"), /^The plan section for this session changed/);
    assert.deepEqual(warned({}, { [plan]: PLAN + "### Session 2 of 2: Later\n" }, [plan]), []);
  });

  it("is what a project builds for, and a shared target file added over it", () => {
    assert.deepEqual(
      warned(
        { "App/App.csproj": PROJECT("net8.0") },
        { "App/App.csproj": PROJECT("net9.0"), "global.json": '{"sdk":{"version":"9.0.100"}}' },
        ["App/App.csproj", "global.json"],
      ),
      [
        "What the project builds for changed: App/App.csproj: TargetFramework at the start net8.0, in the tree net9.0; " +
          "global.json: sdk version at the start (absent), in the tree 9.0.100.",
      ],
    );
  });

  it("is a dependency on a source folder beside the repository, and not on a project inside it", () => {
    const reference = (path: string) => PROJECT("net8.0", `<ItemGroup><ProjectReference Include="${path}" /></ItemGroup>`);
    assert.deepEqual(warned({}, { "App/App.csproj": reference("..\\..\\billing\\Billing.csproj") }, []), [
      "The project depends on a neighbouring source folder, not a published package: Billing.csproj (in App/App.csproj).",
    ]);
    assert.deepEqual(warned({}, { "App/App.csproj": reference("..\\Core\\Core.csproj") }, []), []);
  });
});

describe("the adjudicator's brief", () => {
  it("hands over the complete finding row, never a projection, and says what the fix delta is", () => {
    const prompt = adjudicationPrompt(
      [{ round: 3, index: 1, finding: { severity: "major", description: "d", evidencePaths: ["a.py"] }, dispute: { grounds: "g", evidence_paths: [] } }],
      "diff --git a/a.py",
      null,
    );
    assert.ok(prompt.includes("#### Dispute 1 — round 3, finding 1"));
    assert.ok(prompt.includes('"evidencePaths": [\n    "a.py"\n  ]'));
    assert.ok(prompt.includes("You may NOT raise new findings"));
    assert.ok(adjudicationPrompt([], "", null).includes("(no changes since the last round)"));
  });

  it("tells the adjudicator that UPHOLD keeps the FINDING and OVERRULE clears it, which is how the parser reads the verbs", () => {
    // The prompt used to say only "judge each dispute", and a judge siding
    // with the dispute could write UPHOLD -- which the parser reads as the
    // finding upheld. The words now agree with the parser.
    const prompt = adjudicationPrompt([], "", null);
    assert.ok(prompt.includes("UPHOLD keeps the finding standing, so the dispute fails"));
    assert.ok(prompt.includes("OVERRULE clears the finding, so the dispute succeeds"));
    assert.ok(prompt.includes("A dispute you do not clearly judge leaves its finding UPHELD."));
  });
});

describe("the auto-verification prompt", () => {
  it("fills the configured template, falls back when there is none, substitutes every occurrence, and never expands the response's own text", () => {
    assert.equal(buildVerificationPrompt("T:{original_task} K:{task_type} R:{original_response}", "the task", "code-review", "the answer"), "T:the task K:code-review R:the answer");
    const fallback = buildVerificationPrompt("", "", "code-review", "the answer");
    assert.ok(fallback.includes("Start your response with VERIFIED or ISSUES FOUND") && fallback.includes("(not provided)"));
    assert.equal(buildVerificationPrompt("{task_type}/{task_type}", "", "code-review", ""), "code-review/code-review");
    assert.equal(buildVerificationPrompt("R:{original_response}", "", "t", "cost $& and $` and $1"), "R:cost $& and $` and $1");
  });
});

describe("work beyond the plan the author wants to keep", () => {
  const rounds = [{ round: 1, verdict: "ISSUES_FOUND", findings: [{ severity: "major", category: "Beyond the plan", description: "an export nobody asked for", blocking: true }] }];
  const disputes = [{ round: 1, finding_index: 0, filed_after_round: 1, grounds: "staff asked for it", evidence_paths: [] }];

  it("is put to the next round as a card owed, never as a dispute to uphold", () => {
    assert.deepEqual(cardsOwed(rounds, disputes).map((owed) => [owed.round, owed.findingIndex]), [[1, 0]]);
    const block = priorFindingsBlock(rounds, disputes);
    assert.ok(block.includes("[CARD OWED] an export nobody asked for"), block);
    assert.ok(block.includes("staff asked for it"), block);
    assert.ok(!block.includes("UPHOLD the finding") && !block.includes("[KEPT"), block);
  });

  it("is closed to every round after its card is written, which reads the latest row that carries cards", () => {
    const carded = [...rounds, { round: 2, verdict: "ISSUES_FOUND", findings: [], cards: [{ round: 1, finding_index: 0 }] }, { round: 3, type: "adjudication", verdict: "VERIFIED", findings: [] }];
    assert.equal(roundCards(carded).length, 1);
    assert.deepEqual(cardsOwed(carded, disputes), []);
    assert.ok(priorFindingsBlock(carded, disputes).includes("[WITH A PERSON] an export nobody asked for"));
  });
});
