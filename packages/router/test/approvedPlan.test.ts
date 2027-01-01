// `approvedPlan` -- what the plan the person approved lets a session change.
//
// The one behavior here is the human way out of the build contract: a
// target change named in the session's section of the session plan, as
// committed at HEAD, releases that file and no other.
import assert from "node:assert/strict";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  approvePlan,
  approvedContractChange,
  computePlanHash,
  contractChangeOf,
  newPlan,
  planDigest,
  planMovedSinceReview,
  planTexts,
  sessionChange,
  sessionStartCommit,
  withoutOwnPlanEdit,
  writePlan,
} from "../src/approvedPlan.ts";
import { sessionRunDir } from "../src/ledger.ts";
import { STATUS_FAIL, contractFact } from "../src/facts.ts";
import { gitAnswers, seed, tempDir } from "./support/answers.ts";

const PLAN = [
  "### Session 4 of 5: Move the web service to 4.8",
  "",
  "**What.** The shop moves Web to 4.8.",
  "",
  "**Contract change.** `Web/Web.csproj` -- the shop moves this service",
  "from 4.5.1 to 4.8.",
  "",
  "### Session 5 of 5: Something else",
  "",
  "**Contract change.** `Api/Api.csproj` -- not this session's.",
  "",
].join("\n");

const CLASSIC = (version: string): string =>
  `<Project ToolsVersion="15.0"><PropertyGroup><TargetFrameworkVersion>${version}</TargetFrameworkVersion></PropertyGroup></Project>`;

describe("an approved contract change", () => {
  it("makes the file the plan names not_applicable and leaves the others held", () => {
    const repo = tempDir();
    const head: Record<string, string> = {
      "docs/sessions/session-plan.md": PLAN,
      "Web/Web.csproj": CLASSIC("v4.5.1"),
      "Api/Api.csproj": CLASSIC("v4.5.1"),
    };
    const tree = { "Web/Web.csproj": CLASSIC("v4.8"), "Api/Api.csproj": CLASSIC("v4.8") };
    seed(repo, tree);
    const restore = gitAnswers([
      [["ls-tree"], { stdout: Object.keys(head).join("\0") }],
      [["ls-files"], { stdout: Object.keys(tree).join("\0") }],
      [(args) => args[0] === "show", (args) => ({ stdout: head[(args[1] ?? "").slice("HEAD:".length)] ?? "" })],
    ]);
    try {
      const approved = approvedContractChange(repo, join(repo, "docs", "sessions"), 4);
      assert.deepEqual(approved?.files, ["Web/Web.csproj"]);
      const fact = contractFact(repo, "maintenance", approved);
      assert.equal(fact.status, STATUS_FAIL);
      assert.match(fact.detail, /Web\/Web\.csproj: not_applicable -- the approved plan changes its contract: the shop moves this service from 4\.5\.1 to 4\.8\./);
      assert.match(fact.detail, /Api\/Api\.csproj: TargetFrameworkVersion at HEAD v4\.5\.1, in the tree v4\.8/);
      assert.doesNotMatch(fact.detail, /Web\/Web\.csproj: TargetFrameworkVersion/);
    } finally {
      restore();
    }
  });

  it("approves nothing when the paragraph names a file and gives no reason, wherever a reason stands", () => {
    assert.equal(contractChangeOf("### Session 4 of 5: X\n\n**Contract change.** `Web/Web.csproj`\n"), null);
    assert.equal(contractChangeOf("**Contract change.** `Web/Web.csproj` --\n\n**Tests.** x"), null);
    assert.deepEqual(contractChangeOf("**Contract change.** Upgrade because vendor support ended: `Web/Web.csproj`"), {
      files: ["Web/Web.csproj"],
      reason: "Upgrade because vendor support ended",
    });
  });

  it("is the committed approval whatever an approved plan records, and a plan the engine writes or deletes changes nothing", () => {
    const steps = [
      { step_id: "move", intent: "Move Web to 4.8", file_envelope: ["Web/Web.csproj"], evidence_contract: [{ kind: "deterministic", description: "builds" }] },
    ];
    const withPlan = (sessionPlan: string): string => {
      const repo = tempDir();
      const runDir = sessionRunDir(repo, 4);
      mkdirSync(runDir, { recursive: true });
      writePlan(runDir, { ...newPlan(4, "fixture", steps), contract_change: { files: ["Web/Web.csproj"], reason: "Web moves to 4.8" } });
      const approved = approvePlan(runDir);
      assert.equal(approved["plan_hash"], computePlanHash(approved));
      seed(repo, { "Web/Web.csproj": CLASSIC("v4.8"), "Api/Api.csproj": CLASSIC("v4.8") });
      head = { "docs/sessions/session-plan.md": sessionPlan, "Web/Web.csproj": CLASSIC("v4.5.1"), "Api/Api.csproj": CLASSIC("v4.5.1") };
      return repo;
    };
    let head: Record<string, string> = {};
    const restore = gitAnswers([
      [["ls-tree"], () => ({ stdout: Object.keys(head).join("\0") })],
      [["ls-files"], { stdout: "Web/Web.csproj\0Api/Api.csproj" }],
      [(args) => args[0] === "show", (args) => ({ stdout: head[(args[1] ?? "").slice("HEAD:".length)] ?? "" })],
    ]);
    try {
      // Committed for Web, recorded for Web: Web is released, Api is held.
      const recorded = withPlan(PLAN);
      const approved = approvedContractChange(recorded, join(recorded, "docs", "sessions"), 4);
      assert.deepEqual(approved?.files, ["Web/Web.csproj"]);
      const fact = contractFact(recorded, "maintenance", approved);
      assert.equal(fact.status, STATUS_FAIL);
      assert.match(fact.detail, /Web\/Web\.csproj: not_applicable -- the approved plan changes its contract/);
      assert.match(fact.detail, /Api\/Api\.csproj: TargetFrameworkVersion at HEAD v4\.5\.1, in the tree v4\.8/);
      // The record deleted: the same approval, because the record never granted it.
      rmSync(sessionRunDir(recorded, 4), { recursive: true, force: true });
      assert.deepEqual(approvedContractChange(recorded, join(recorded, "docs", "sessions"), 4), approved);
      // Recorded with nothing committed -- a plan the engine wrote itself: nothing.
      const forged = withPlan("### Session 4 of 5: Move the web service\n\n**What.** Nothing approved.\n");
      assert.equal(approvedContractChange(forged, join(forged, "docs", "sessions"), 4), null);
    } finally {
      restore();
    }
  });

  it("is read at the commit the session started on, so a paragraph written or committed during the session approves nothing", () => {
    const repo = tempDir();
    const sessionsDir = join(repo, "docs", "sessions");
    seed(repo, {
      "docs/sessions/sessions.json": JSON.stringify({ sessions: [{ number: 4, startCommit: "a1b2c3d4e5f6a7b8" }] }),
      "docs/sessions/session-plan.md": PLAN,
    });
    const before = "### Session 4 of 5: Move the web service\n\n**What.** Nothing approved.\n";
    const at: Record<string, string> = {
      "a1b2c3d4e5f6a7b8:docs/sessions/session-plan.md": before,
      "HEAD:docs/sessions/session-plan.md": PLAN,
    };
    const restore = gitAnswers([[(args) => args[0] === "show", (args) => ({ stdout: at[args[1] ?? ""] ?? "" })]]);
    try {
      assert.equal(sessionStartCommit(sessionsDir, 4), "a1b2c3d4e5f6a7b8");
      assert.equal(approvedContractChange(repo, sessionsDir, 4), null);
      at["a1b2c3d4e5f6a7b8:docs/sessions/session-plan.md"] = PLAN;
      assert.deepEqual(approvedContractChange(repo, sessionsDir, 4)?.files, ["Web/Web.csproj"]);
    } finally {
      restore();
    }
  });

  it("grants nothing from a paragraph under a level-three heading of its own below the session's", () => {
    const repo = tempDir();
    const plan = [
      "### Session 4 of 5: Move the web service",
      "",
      "**What.** Nothing approved here.",
      "",
      "### Proposed follow-up",
      "",
      "**Contract change.** `Web/Web.csproj` -- the session appended this.",
      "",
    ].join("\n");
    const restore = gitAnswers([[(args) => args[0] === "show", () => ({ stdout: plan })]]);
    try {
      assert.equal(approvedContractChange(repo, join(repo, "docs", "sessions"), 4), null);
    } finally {
      restore();
    }
  });

  it("refuses an approved plan whose contract_change reason is only whitespace", () => {
    const runDir = sessionRunDir(tempDir(), 4);
    mkdirSync(runDir, { recursive: true });
    const plan = newPlan(4, "fixture", [
      { step_id: "move", intent: "Move", file_envelope: ["Web/Web.csproj"], evidence_contract: [{ kind: "deterministic", description: "builds" }] },
    ]);
    assert.throws(() => writePlan(runDir, { ...plan, contract_change: { files: ["Web/Web.csproj"], reason: "   " } }), /contract_change/);
  });
});

describe("a session's three plan texts", () => {
  const text = (body: string, of = 5) => `# Plan\n\n### Session 4 of ${of}: Move it\n\n${body}\n\n### Session 5 of ${of}: Later\n\nMore.\n`;
  const own = (body: string) => `### Session 4 of 5: Move it\n\n${body}`;

  /** Session 4 started on `start`, with the file as `tree`, and `approvedPlan` on its row where one is given. */
  function read<T>(start: string | null, tree: string, approvedPlan: object | undefined, asked: (repo: string, sessionsDir: string) => T): T {
    const repo = tempDir();
    seed(repo, {
      "docs/sessions/sessions.json": JSON.stringify({ sessions: [{ number: 4, startCommit: "a1b2c3d4", approvedPlan }] }),
      "docs/sessions/session-plan.md": tree,
    });
    const restore = gitAnswers([[(args) => args[0] === "show", () => (start === null ? { code: 128, stdout: "" } : { stdout: start })]]);
    try {
      return asked(repo, join(repo, "docs", "sessions"));
    } finally {
      restore();
    }
  }
  const texts = (start: string | null, tree: string, approvedPlan?: object) => read(start, tree, approvedPlan, (repo, dir) => planTexts(repo, dir, 4));

  it("holds the session to the start until a person approves the edit, and an edit after that is a new proposal", () => {
    assert.deepEqual(texts(text("Do all."), text("Do half.")), {
      start: own("Do all."), approved: own("Do all."), proposed: own("Do half."), approval: null,
    });
    const approvedPlan = { text: own("Do half."), by: "Sam", at: "2026-12-25T10:00:00-05:00" };
    const approved = texts(text("Do all."), text("Do half."), approvedPlan);
    assert.deepEqual([approved.start, approved.approved, approved.proposed, approved.approval?.by], [own("Do all."), own("Do half."), null, "Sam"]);
    assert.equal(texts(text("Do all."), text("Do none."), approvedPlan).proposed, own("Do none."));
  });

  it("lets no review stand that was made before an approval, one that names no text included", () => {
    const approvedPlan = { text: own("Do half."), by: "Sam", at: "2026-12-25T10:00:00-05:00" };
    const moved = (rounds: object[], approval?: object) =>
      read(text("Do all."), text("Do half."), approval, (repo, dir) => planMovedSinceReview(repo, dir, 4, rounds as never));
    const [before, after] = [{ plan_digest: planDigest(own("Do all.")) }, { plan_digest: planDigest(own("Do half.")) }];
    assert.deepEqual([moved([{}]), moved([before]), moved([])], [false, false, false]);
    assert.deepEqual([moved([{}], approvedPlan), moved([before], approvedPlan), moved([before, after], approvedPlan)], [true, true, false]);
  });

  it("counts no difference in the number of sessions, and a section taken out as one", () => {
    assert.equal(texts(text("Do all."), text("Do all.", 6)).proposed, null);
    assert.equal(planDigest(own("Do all.")), planDigest(own("Do all.").replace("of 5", "of 6")));
    assert.notEqual(planDigest(own("Do all.")), planDigest(own("Do half.")));
    assert.equal(texts(text("Do all."), "# Plan\n").proposed, "");
  });

  it("holds a session whose start has no plan to the file, with nothing proposed", () => {
    const { approved, proposed } = texts(null, text("Do all."));
    assert.deepEqual([approved, proposed], [own("Do all."), null]);
  });

  it("lets a target change through once a person approved the text that names it", () => {
    const named = own("**Contract change.** `Web/Web.csproj` -- the shop moves this service.");
    const tree = text("**Contract change.** `Web/Web.csproj` -- the shop moves this service.");
    assert.equal(read(text("Do all."), tree, undefined, (repo, dir) => approvedContractChange(repo, dir, 4)), null);
    assert.deepEqual(
      read(text("Do all."), tree, { text: named, by: "Sam", at: "2026-12-25T10:00:00-05:00" }, (repo, dir) => approvedContractChange(repo, dir, 4))?.files,
      ["Web/Web.csproj"],
    );
  });

  it("is not work that moved where the session's own section is all that changed", () => {
    const plan = "docs/sessions/session-plan.md";
    const at: Record<string, string> = { a: text("Do all."), own: text("Do half."), other: text("Do all.").replace("More.", "Less.") };
    const repo = tempDir();
    const restore = gitAnswers([[(args) => args[0] === "show", (args) => ({ stdout: at[String(args[1]).split(":")[0]!] ?? "" })]]);
    try {
      const moved = (to: string) => withoutOwnPlanEdit(repo, join(repo, "docs", "sessions"), 4, [plan, "src/a.ts"], "a", to);
      assert.deepEqual(moved("own"), ["src/a.ts"]);
      assert.deepEqual(moved("other"), [plan, "src/a.ts"]);
    } finally {
      restore();
    }
  });
});

describe("what a session changed", () => {
  it("is read from the commit it started on to the tree as it stands, a renamed file under both its names, and is unknown where git cannot say", () => {
    const repo = tempDir();
    const sessionsDir = join(repo, "docs", "sessions");
    seed(repo, { "docs/sessions/sessions.json": JSON.stringify({ sessions: [{ number: 4, startCommit: "a1b2c3d4e5f6a7b8" }] }) });
    let code = 0;
    const restore = gitAnswers([
      [(args) => ["read-tree", "add", "rm"].includes(args[0] ?? ""), { code: 0 }],
      [["write-tree"], { stdout: "the-tree-now" }],
      [
        (args) => args[0] === "diff" && args.includes("--no-renames") && args.at(-2) === "a1b2c3d4e5f6a7b8" && args.at(-1) === "the-tree-now",
        () => ({ code, stdout: "src/new.ts\0src/old.ts\0" }),
      ],
    ]);
    try {
      assert.deepEqual(sessionChange(repo, sessionsDir, 4), ["src/new.ts", "src/old.ts"]);
      code = 128;
      assert.equal(sessionChange(repo, sessionsDir, 4), null);
    } finally {
      restore();
    }
  });
});
