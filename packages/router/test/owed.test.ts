// What a person owes: the list built from the stop standing over a session.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { statusVerb } from "../src/cli/status.ts";
import { viewVerb } from "../src/cli/view.ts";
import { readRun, renderStop, writeRun } from "../src/driver.ts";
import type { Owed, OwedWay } from "../src/generated/owed.ts";
import { loadSchemaFile, schemaFailure } from "../src/schema/validate.ts";
import { registerSessionStart } from "../src/writers.ts";
import { gitAnswers, seed, tempDir } from "./support/answers.ts";

gitAnswers([
  [["rev-parse", "--show-toplevel"], (_args, root) => ({ stdout: root.split("\\").join("/") })],
  [["status", "--porcelain"], { stdout: "" }],
  [(args) => args[0] === "cat-file" && args[1] === "-e", { code: 0 }],
  [["commit-tree"], { stdout: "c".repeat(40) }],
  [["update-ref"], { code: 0 }],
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
  seed(root, { "docs/sessions/session-plan.md": "# Plan\n\n### Session 1 of 1: Build\n\nDo it.\n", ".gitignore": ".dabbler/\n" });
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

  it("says which ways the AI runs, which the Work Explorer has, and what is read first", async () => {
    const root = inFlight();
    writeRun(root, 1, { ...RUN, stop: { kind: "verification", code: "no-verdict", reason: "No verdict.", at: AT, step_id: null } });
    const ways = (await owedIn(root)).groups[1]!.items[0]!.ways;
    assert.equal(wayTo(ways, "dabbler session next")?.by, "ai");
    assert.equal(wayTo(ways, "dabbler session cancel")?.action, "dabblerSessionSets.cancel");
    assert.equal(wayTo(ways, "dabbler session rollback")?.action, "dabblerSessionSets.rollback");
    assert.equal(wayTo(ways, "dabbler session waive")?.action, "dabbler.reviewException");
    const review = wayTo(ways, "dabbler verify person-review");
    assert.deepEqual([review?.by, review?.action, review?.preview], ["person", null, ["dabbler", "verify", "person-review"]]);
  });

  it("is in what `dabbler status` prints", async () => {
    const root = inFlight();
    writeRun(root, 1, { ...RUN, stop: { kind: "blocked", reason: "No key.", at: AT, step_id: "widget" } });
    const status = (await printed(() => statusVerb(["--sessions-dir", join(root, "docs", "sessions")]))) as { owed: Owed };
    assert.deepEqual(status.owed, await owedIn(root));
  });
});
