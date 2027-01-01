import * as assert from "assert";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import * as vscode from "vscode";
import type { SessionsRepository } from "dabbler-ai-router";
import { OWED_CONTEXT, OwedTreeProvider, type OwedPanel } from "../../providers/OwedTreeProvider";
import { openPage } from "../../commands/owedCommands";
import { makeRepository, makeSession } from "./helpers";

const AT = "2026-12-24T10:00:00-05:00";

/** A repository whose session 7 is in flight, stopped on a blocked step where `stopped`. */
export function repositoryWithStop(stopped = true): SessionsRepository {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "owed-"));
  const driver = path.join(root, ".dabbler", "runs", "s7", "driver");
  fs.mkdirSync(driver, { recursive: true });
  const stop = { kind: "blocked", reason: "The feed needs a key. Nobody here has one.", at: AT, step_id: "widget" };
  fs.writeFileSync(
    path.join(driver, "run.json"),
    JSON.stringify({
      schema_version: 1, session_number: 7, engine: "cli", phase: "work", seq: 3, invocations: 1, max_invocations: 24,
      accepted_steps: [], baseline_tree: null, stop: stopped ? stop : null, started_at: AT, updated_at: AT,
    }),
  );
  const session = makeSession({ number: 7, status: "in-progress", ...(stopped ? { stopActor: "operator" as const, stopKind: "blocked" } : {}) });
  return makeRepository({ root, currentSession: 7, sessions: [session] });
}

suite("OwedTreeProvider", () => {
  const commands = vscode.commands as unknown as { executeCommand: (...args: unknown[]) => Promise<unknown> };
  const original = commands.executeCommand;
  let shown: unknown;
  setup(() => {
    commands.executeCommand = async (command, key, value) => {
      if (command === "setContext" && key === OWED_CONTEXT) shown = value;
      return undefined;
    };
  });
  teardown(() => {
    commands.executeCommand = original;
  });

  test("the panel is hidden and the icon carries no count while nothing is owed", async () => {
    const panel: OwedPanel = {};
    let repository = repositoryWithStop();
    const provider = new OwedTreeProvider(async () => [repository]);
    provider.attach(panel);
    await provider.refresh();
    assert.strictEqual(shown, true);
    assert.strictEqual(panel.badge?.value, 1);
    assert.match(panel.title ?? "", /Session 007/);

    repository = repositoryWithStop(false);
    await provider.refresh();
    assert.strictEqual(shown, false);
    assert.strictEqual(panel.badge, undefined);
    assert.deepStrictEqual(provider.getChildren(), []);
    provider.dispose();
  });

  test("a card is undecided until a choice is picked, and Apply says how many are", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "owed-card-"));
    const sessionsDir = path.join(root, "docs", "sessions");
    fs.mkdirSync(sessionsDir, { recursive: true });
    const write = (concern: string): void =>
      fs.writeFileSync(path.join(sessionsDir, "sessions.json"), JSON.stringify({
        schemaVersion: 5,
        sessions: [{
          number: 7, title: "Build", status: "complete", startedAt: AT, completedAt: AT,
          outcome: { finished: true, passed: false, approved: false, committed: "abc", pushed: false },
          cards: ["a", "b"].map((id) => ({ id, question: `Keep ${id}?`, plan: "p", concern, reason: "r", where: [] })),
        }],
      }));
    write("c");
    const provider = new OwedTreeProvider(async () => [makeRepository({ root, sessionsDir, sessions: [makeSession({ number: 7, status: "complete" })] })]);
    await provider.refresh();
    const rows = () => provider.getChildren(provider.getChildren()[0]);
    const words = () => rows().map((row) => String(provider.getTreeItem(row).description).split(", ")[0]);
    assert.deepStrictEqual(words(), ["undecided", "undecided", "0 of 2 decided"]);
    assert.deepStrictEqual(provider.picked(), []);

    const [approve, insert] = provider.getChildren(rows()[0]);
    assert.ok(approve.kind === "choice" && insert.kind === "choice");
    provider.pick(approve.item, approve.choice.id);
    provider.pick(insert.item, insert.choice.id);
    assert.deepStrictEqual(words(), ["Insert session", "undecided", "1 of 2 decided"]);
    assert.deepStrictEqual(provider.picked()[0].decisions, [{ card: "a", choice: "insert" }]);
    provider.pick(insert.item, insert.choice.id);
    assert.deepStrictEqual(provider.picked(), []);

    // A pick is for the card as it read: one that changed is undecided again.
    provider.pick(approve.item, approve.choice.id);
    write("something else");
    await provider.refresh();
    assert.deepStrictEqual(provider.picked(), []);
    provider.dispose();
  });

  test("the commits made outside a session are a row that names no session, and approving them asks for a reason", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "owed-outside-"));
    const sessionsDir = path.join(root, "docs", "sessions");
    fs.mkdirSync(sessionsDir, { recursive: true });
    fs.writeFileSync(path.join(sessionsDir, "sessions.json"), JSON.stringify({
      schemaVersion: 5,
      sessions: [{ number: 7, title: "Build", status: "complete", startedAt: AT, completedAt: AT, cards: [{ id: "a", question: "Keep a?", plan: "p", concern: "c", reason: "r", where: [] }] }],
      outsideCommits: { lookedAt: "x", commits: [{ commit: "abcdef012", by: "Pat", at: AT, subject: "Fix a typo", files: ["src/a.ts"] }] },
    }));
    const provider = new OwedTreeProvider(async () => [makeRepository({ root, sessionsDir, sessions: [makeSession({ number: 7, status: "complete" })] })]);
    await provider.refresh();
    const [card, outside] = provider.getChildren(provider.getChildren()[0]);
    assert.match(String(provider.getTreeItem(card).description), /session 7/);
    assert.doesNotMatch(String(provider.getTreeItem(outside).description), /session/);
    assert.ok(outside.kind === "item");
    assert.match(provider.pageUri(outside.item).path, /Commits made outside a session/);
    provider.pick(outside.item, "approve");
    const [decision] = provider.picked()[0].decisions;
    assert.strictEqual(decision.card, "outside-commits");
    assert.match(decision.asks ?? "", /without a review/);
    provider.dispose();
  });

  test("a plan change opens the approved and the proposed text side by side", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "owed-change-"));
    const sessionsDir = path.join(root, "docs", "sessions");
    fs.mkdirSync(sessionsDir, { recursive: true });
    const change = { approved: "### Session 7 of 7: Build\n\nDo it.", proposed: "### Session 7 of 7: Build\n\nDo half." };
    fs.writeFileSync(path.join(sessionsDir, "sessions.json"), JSON.stringify({
      schemaVersion: 5,
      sessions: [{
        number: 7, title: "Build", status: "complete", startedAt: AT, completedAt: AT,
        outcome: { finished: true, passed: true, approved: false, committed: "abc", pushed: false },
        cards: [{ id: "plan", question: "Keep it?", plan: "p", concern: "c", reason: "r", where: [], change }],
      }],
    }));
    const provider = new OwedTreeProvider(async () => [makeRepository({ root, sessionsDir, sessions: [makeSession({ number: 7, status: "complete" })] })]);
    await provider.refresh();
    const [node] = provider.getChildren(provider.getChildren()[0]);
    assert.ok(node.kind === "item");
    const opened: unknown[][] = [];
    commands.executeCommand = async (...args) => void opened.push(args);
    await openPage(node.item, provider);
    const [[command, left, right]] = opened as [[string, vscode.Uri, vscode.Uri]];
    assert.strictEqual(command, "vscode.diff");
    assert.deepStrictEqual([left, right].map((uri) => provider.provideTextDocumentContent(uri).trimEnd()), [change.approved, change.proposed]);
    provider.dispose();
  });

  test("the manifest shows the panel below the Work Explorer, and only while something is owed", () => {
    const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, "..", "..", "..", "package.json"), "utf8")) as {
      contributes: { views: Record<string, Array<{ id: string; when?: string }>> };
    };
    const views = Object.values(manifest.contributes.views)[0];
    assert.deepStrictEqual(views.map((view) => view.id), ["dabblerSolutionTree", "dabblerWorkExplorerTree", OwedTreeProvider.viewType]);
    assert.strictEqual(views[2].when, OWED_CONTEXT);
  });

  test("an item shows its sentence, its detail on hover, its page on a click, and each way on beneath it", async () => {
    const provider = new OwedTreeProvider(async () => [repositoryWithStop()]);
    await provider.refresh();
    const [group] = provider.getChildren();
    assert.strictEqual(provider.getTreeItem(group).label, "Blocked work");
    const [node] = provider.getChildren(group);
    assert.ok(node.kind === "item");
    const row = provider.getTreeItem(node);
    assert.strictEqual(row.label, "The feed needs a key.");
    assert.match(String(row.description), /^since /);
    assert.match((row.tooltip as vscode.MarkdownString).value, /Nobody here has one\./);
    assert.strictEqual(row.command?.command, "dabblerOwed.openPage");
    assert.match(provider.provideTextDocumentContent(provider.pageUri(node.item)), /## Ways on/);

    const ways = provider.getChildren(node);
    assert.deepStrictEqual(ways.map((way) => way.kind === "way" && way.way.command), node.item.ways.map((way) => way.command));
    for (const way of ways) assert.strictEqual(provider.getTreeItem(way).command?.command, "dabblerOwed.takeWay");
    provider.dispose();
  });
});
