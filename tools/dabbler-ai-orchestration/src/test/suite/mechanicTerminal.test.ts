import * as assert from "assert";
import * as fs from "fs";
import * as path from "path";
import * as vscode from "vscode";
import { disposeMechanicTerminals, revealMechanicTerminal } from "../../router/mechanicTerminal";
import { makeTempDir, rmrf } from "./helpers";

interface FakeTerminal {
  options: { name: string };
  shown: number;
  preserveFocus?: boolean;
}

function createdTerminals(): FakeTerminal[] {
  return (vscode.window as unknown as { __terminals: FakeTerminal[] }).__terminals;
}

/** A repository whose session 7 run record carries a Mechanic attempt with this outcome. */
function repoWithAttempt(outcome: string): string {
  const root = makeTempDir("mechanic-terminal-");
  const driver = path.join(root, ".dabbler", "runs", "s7", "driver");
  fs.mkdirSync(driver, { recursive: true });
  fs.writeFileSync(
    path.join(driver, "run.json"),
    JSON.stringify({ session_number: 7, phase: "work", mechanic_attempts: [{ kind: "blocked", outcome }] }),
  );
  return root;
}

suite("mechanicTerminal", () => {
  teardown(() => disposeMechanicTerminals().dispose());

  test("a Mechanic being called opens its terminal once, leaving the focus where it was", () => {
    const root = repoWithAttempt("open");
    const before = createdTerminals().length;
    revealMechanicTerminal(root, 7);
    revealMechanicTerminal(root, 7);
    const made = createdTerminals().slice(before);
    assert.strictEqual(made.length, 1);
    assert.strictEqual(made[0].options.name, `Mechanic — session 7 — ${path.basename(root)}`);
    assert.strictEqual(made[0].preserveFocus, true);
    rmrf(root);
  });

  test("no terminal opens where no Mechanic is working", () => {
    const root = repoWithAttempt("failed");
    const before = createdTerminals().length;
    revealMechanicTerminal(root, 7);
    revealMechanicTerminal(root, null);
    assert.strictEqual(createdTerminals().length, before);
    rmrf(root);
  });
});
