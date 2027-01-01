// What a person owes: the list built from the stop standing over a session.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { statusVerb } from "../src/cli/status.ts";
import { viewVerb } from "../src/cli/view.ts";
import { appendDriverEvent, readRun, renderStop, writeRun } from "../src/driver.ts";
import type { Owed, OwedWay } from "../src/generated/owed.ts";
import { keepLine } from "../src/journal.ts";
import { loadSchemaFile, schemaFailure } from "../src/schema/validate.ts";
import { registerSessionStart } from "../src/writers.ts";
import { gitAnswers, seed, tempDir } from "./support/answers.ts";

const PLAN = "# Plan\n\n### Session 1 of 1: Build\n\nDo it.\n";

gitAnswers([
  [["rev-parse", "--show-toplevel"], (_args, root) => ({ stdout: root.split("\\").join("/") })],
  [["status", "--porcelain"], { stdout: "" }],
  [(args) => args[0] === "cat-file" && args[1] === "-e", { code: 0 }],
  [["commit-tree"], { stdout: "c".repeat(40) }],
  [["update-ref"], { code: 0 }],
  [["log", "-1", "--format=%H"], { stdout: "d".repeat(40) }],
  [["show"], { stdout: PLAN }],
]);

const AT = "2026-12-24T10:00:00-05:00";
const RUN = {
  schema_version: 1, session_number: 1, engine: "cli", phase: "verify", seq: 3, invocations: 2,
  max_invocations: 24, accepted_steps: [], baseline_tree: null, stop: null,
  started_at: AT, updated_at: AT,
};
const { $defs } = JSON.parse(
  readFileSync(new URL("../schemas/driver-run.schema.json", import.meta.url), "utf8"),
) as { $defs: { stopKind: { enum: string[] }; stopCode: { enum: Array<string | null> } } };
const STOPS = [
  ...$defs.stopKind.enum.map((kind) => ({ kind, code: null })),
  ...$defs.stopCode.enum.filter((code) => code !== null).map((code) => ({ kind: "verification", code })),
];

/** A repository with session 1 in flight. */
function inFlight(): string {
  const root = tempDir("owed-");
  seed(root, { "docs/sessions/session-plan.md": PLAN, ".gitignore": ".dabbler/\n" });
  registerSessionStart(join(root, "docs", "sessions"), 1, { engine: "claude-code" });
  return root;
}

async function printed(verb: () => Promise<number>): Promise<unknown> {
  const out: string[] = [];
  const write = process.stdout.write.bind(process.stdout);
  process.stdout.write = ((chunk: unknown) => (out.push(String(chunk)), true)) as typeof process.stdout.write;
  try {
    assert.equal(await verb(), 0);
  } finally {
    process.stdout.write = write;
  }
  return JSON.parse(out.join(""));
}

const owedIn = async (root: string): Promise<Owed> => (await printed(() => viewVerb(["owed", "--repo-root", root]))) as Owed;
const wayTo = (ways: readonly OwedWay[], command: string): OwedWay | undefined => ways.find((way) => way.command.startsWith(command));

describe("dabbler view owed", () => {
  it("lists nothing while a session runs, with both groups there", async () => {
    const root = inFlight();
    writeRun(root, 1, RUN);
    const owed = await owedIn(root);
    assert.equal(owed.count, 0);
    assert.deepEqual(owed.groups.map((group) => [group.id, group.items.length]), [["decisions", 0], ["blocked-work", 0]]);
  });

  it("lists every kind of stop with exactly the ways on its message names", async () => {
    const root = inFlight();
    for (const { kind, code } of STOPS) {
      const reason = "The widget is load-bearing. More follows.";
      writeRun(root, 1, { ...RUN, stop: { kind, code, reason, at: AT, step_id: "widget" } });
      const owed = await owedIn(root);
      assert.equal(schemaFailure(owed, loadSchemaFile("owed.schema.json"), "the list"), null);
      assert.equal(owed.count, 1, code ?? kind);
      assert.match(owed.title, /Session 001/);
      const [decisions, blocked] = owed.groups;
      assert.equal(decisions!.items.length, 0);
      const item = blocked!.items[0]!;
      assert.deepEqual([item.sessionNumber, item.kind, item.since], [1, code ?? kind, AT]);
      assert.equal(item.sentence, "The widget is load-bearing.");
      const run = readRun(root, 1)!;
      assert.deepEqual(item.ways.map((way) => way.command), renderStop(run.stop!, run).choices.map((choice) => choice.command));
      for (const way of item.ways) {
        assert.equal(way.argv[0], "dabbler");
        // Everything in angle brackets is asked for, or a person runs a placeholder.
        assert.deepEqual(way.blanks.map((blank) => blank.token), way.argv.filter((element) => element.startsWith("<")), way.command);
        assert.ok(!way.blanks.some((blank) => blank.prompt.startsWith("What goes")), way.command);
      }
    }
  });

  it("says which ways the AI runs, and which the Work Explorer has", async () => {
    const root = inFlight();
    writeRun(root, 1, { ...RUN, stop: { kind: "verification", code: "no-verdict", reason: "No verdict.", at: AT, step_id: null } });
    const ways = (await owedIn(root)).groups[1]!.items[0]!.ways;
    assert.equal(wayTo(ways, "dabbler session next")?.by, "ai");
    assert.equal(wayTo(ways, "dabbler session cancel")?.action, "dabblerSessionSets.cancel");
    assert.equal(wayTo(ways, "dabbler session rollback")?.action, "dabblerSessionSets.rollback");
    assert.equal(wayTo(ways, "dabbler session waive")?.action, "dabbler.reviewException");
  });

  it("is in what `dabbler status` prints", async () => {
    const root = inFlight();
    writeRun(root, 1, { ...RUN, stop: { kind: "blocked", reason: "No key.", at: AT, step_id: "widget" } });
    const status = (await printed(() => statusVerb(["--sessions-dir", join(root, "docs", "sessions")]))) as { owed: Owed };
    assert.deepEqual(status.owed, await owedIn(root));
  });
});

describe("a card in the list", () => {
  /** Session 1 closed, held, with the given cards. */
  function held(...cards: Array<Record<string, unknown>>): string {
    const root = tempDir("owed-card-");
    seed(root, {
      "docs/sessions/session-plan.md": "# Plan\n\n### Session 1 of 2: Build\n\nDo it.\n\n### Session 2 of 2: More\n\nDo it.\n",
      "docs/sessions/sessions.json": JSON.stringify({
        schemaVersion: 5,
        sessions: [
          {
            number: 1, title: "Build", status: "complete", startedAt: AT, completedAt: AT,
            orchestrator: { engine: "claude-code", model: "claude-opus-5-6", effortUsed: "high" }, verificationVerdict: "LEFT_TO_A_PERSON",
            outcome: { finished: true, passed: false, approved: false, committed: "abcdef0123", pushed: false },
            cards: cards.map((extra, at) => ({ id: `s1-r1-f${at}`, question: `Keep part ${at}?`, plan: "Do it.", concern: "Nobody asked.", reason: "Staff did.", where: ["src/a.ts:1-9"], ...extra })),
          },
          { number: 2, title: "More", status: "not-started" },
        ],
      }),
    });
    return root;
  }

  it("is a decision with the whole card, the five facts and the author's model, two choices, and no command", async () => {
    const owed = await owedIn(held({}, {}));
    assert.equal(schemaFailure(owed, loadSchemaFile("owed.schema.json"), "the list"), null);
    assert.deepEqual([owed.title, owed.count], ["Waiting on You: Session 001", 2]);
    const [first, second] = owed.groups[0]!.items;
    assert.deepEqual([first!.sentence, first!.since, first!.ways], ["Keep part 0?", AT, []]);
    assert.deepEqual(first!.card!.choices.map((choice) => choice.title), ["Approve", "Insert session"]);
    assert.equal(first!.card!.asOf, second!.card!.asOf);
    for (const said of ["Do it.", "Nobody asked.", "Staff did.", "src/a.ts:1-9", "not passed by the reviewer", "not pushed", "claude-opus-5-6, effort high"]) {
      assert.ok(first!.page.includes(said), said);
    }
    assert.match(first!.detail, /No command decides it/);
  });

  it("is the line's own where a checkout is on one, and never the main line's", async () => {
    const root = held({ question: "The main line's?" });
    const state = readFileSync(join(root, "docs", "sessions", "sessions.json"), "utf8");
    seed(root, { "docs/sessions/kim-mills/session-plan.md": PLAN, "docs/sessions/kim-mills/sessions.json": state.replace("The main line's?", "Kim's?") });
    keepLine(root, { gitName: "Kim Mills", line: "kim-mills" });
    const status = (await printed(() => statusVerb(["--sessions-dir", join(root, "docs", "sessions")]))) as { owed: Owed };
    for (const owed of [status.owed, await owedIn(root)]) {
      assert.deepEqual(owed.groups[0]!.items.map((item) => item.sentence), ["Kim's?"]);
      assert.equal(owed.title, "Waiting on You: Session kim-mills-1");
    }
  });

  it("leaves the list once decided, and changes the mark of the others", async () => {
    const decided = { decision: { choice: "approve", by: "Pat", at: AT } };
    const before = (await owedIn(held({}, {}))).groups[0]!.items;
    const after = (await owedIn(held(decided, {}))).groups[0]!.items;
    assert.deepEqual(after.map((item) => item.sentence), ["Keep part 1?"]);
    assert.notEqual(after[0]!.card!.asOf, before[1]!.card!.asOf);
  });

  it("is a change to a closed session's plan with both texts, and says the work is not reviewed again", async () => {
    const change = { approved: "### Session 1 of 2: Build\n\nDo it.", proposed: "### Session 1 of 2: Build\n\nDo half." };
    const owed = await owedIn(held({ change }));
    assert.equal(schemaFailure(owed, loadSchemaFile("owed.schema.json"), "the list"), null);
    const item = owed.groups[0]!.items[0]!;
    assert.deepEqual(item.change, change);
    assert.ok(item.page.includes("> Do it.") && item.page.includes("> Do half."));
    assert.match(item.card!.choices[0]!.cost, /not reviewed again/);
    assert.match(item.card!.choices[1]!.cost, /back as it was last approved/);
  });
});

describe("an edit of a running session's plan", () => {
  const edit = (root: string, body: string) => seed(root, { "docs/sessions/session-plan.md": PLAN.replace("Do it.", body) });

  it("is one card with both texts and one choice, whose mark changes with the text, and none once it is undone", async () => {
    const root = inFlight();
    edit(root, "Do half.");
    const owed = await owedIn(root);
    assert.equal(schemaFailure(owed, loadSchemaFile("owed.schema.json"), "the list"), null);
    const [item, ...rest] = owed.groups[0]!.items;
    assert.deepEqual([owed.count, rest.length], [1, 0]);
    assert.deepEqual(item!.change, { approved: "### Session 1 of 1: Build\n\nDo it.", proposed: "### Session 1 of 1: Build\n\nDo half." });
    assert.deepEqual(item!.card!.choices.map((choice) => choice.id), ["approve"]);
    edit(root, "Do none.");
    assert.notEqual((await owedIn(root)).groups[0]!.items[0]!.card!.asOf, item!.card!.asOf);
    edit(root, "Do it.");
    assert.equal((await owedIn(root)).count, 0);
  });

  it("waits for the close once the final run has started, and still does where that run failed and a fix is under way", async () => {
    for (const phase of ["run-of-record", "verify"] as const) {
      const root = inFlight();
      edit(root, "Do half.");
      writeRun(root, 1, { ...RUN, phase });
      if (phase === "verify") appendDriverEvent(root, 1, "phase", { phase: "run-of-record" });
      const item = (await owedIn(root)).groups[0]!.items[0]!;
      assert.equal(item.card, undefined);
      assert.match(item.detail, /final run has started.*once the session has closed/);
    }
  });
});

describe("commits made outside a session", () => {
  const commit = (id: string, decision?: Record<string, unknown>) => ({
    commit: `${id}00000000`, by: "Pat", at: AT, subject: `Fix ${id}`, files: [`src/${id}.ts`], ...(decision ? { decision } : {}),
  });
  function repository(status: string, ...commits: unknown[]): string {
    const root = tempDir("owed-outside-");
    seed(root, {
      "docs/sessions/session-plan.md": PLAN,
      "docs/sessions/sessions.json": JSON.stringify({
        schemaVersion: 5,
        sessions: [{ number: 1, title: "Build", status }],
        outsideCommits: { lookedAt: "x", commits },
      }),
    });
    return root;
  }

  it("are one item of the repository's, naming each undecided one, and approving it asks for a reason", async () => {
    const approved = commit("old", { choice: "approve", by: "Pat", at: AT, reason: "A typo." });
    const owed = await owedIn(repository("not-started", approved, commit("a"), commit("b")));
    assert.equal(schemaFailure(owed, loadSchemaFile("owed.schema.json"), "the list"), null);
    assert.deepEqual([owed.title, owed.count], ["Waiting on You", 1]);
    const item = owed.groups[0]!.items[0]!;
    assert.deepEqual([item.sessionNumber, item.ways], [null, []]);
    for (const said of ["Fix a", "a000000", "src/a.ts", "Fix b", "by Pat"]) assert.ok(item.page.includes(said), said);
    assert.ok(!item.page.includes("Fix old"));
    assert.deepEqual(item.card!.choices.map((choice) => [choice.id, choice.reason !== undefined]), [["approve", true], ["insert", false]]);
  });

  it("name each session of another line that is not accepted, with the reason, and keep the two choices", async () => {
    const brought = { ...commit("k"), bypassed: [{ session: "kim-2", reason: "it was closed by force" }] };
    const item = (await owedIn(repository("not-started", brought))).groups[0]!.items[0]!;
    for (const text of [item.page, item.detail]) assert.match(text, /session kim-2: it was closed by force/);
    assert.match(item.sentence, /1 commit no review has passed/);
    assert.deepEqual(item.card!.choices.map((choice) => choice.id), ["approve", "insert"]);
  });

  it("can only be approved while a session runs", async () => {
    const owed = await owedIn(repository("in-progress", commit("a")));
    const item = owed.groups[0]!.items.find((each) => each.sessionNumber === null)!;
    assert.deepEqual(item.card!.choices.map((choice) => choice.id), ["approve"]);
    assert.match(item.detail, /Session 001 is running/);
  });
});
