// `dabbler terminal`: the verb that prints the Dabbler Terminal's lines.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";

import { terminalVerb } from "../src/cli/terminal.ts";
import { capture } from "../src/output.ts";
import { standIn } from "../src/workdir.ts";
import { gitAnswers, tempDir } from "./support/answers.ts";

describe("dabbler terminal", () => {
  it("answers in a repository whose sessions root Set Up has not written yet", async () => {
    const root = tempDir("terminal-");
    // Git cannot run in a folder that is not there, which is what
    // `docs/sessions` is before Set Up.
    const restore = gitAnswers([
      [["rev-parse", "--show-toplevel"], (_args, at) => (existsSync(at) ? { stdout: root } : { code: 128 })],
    ]);
    try {
      const collected = await standIn(root, () => capture(() => terminalVerb([])));
      assert.equal(collected.value, 0, collected.stderr);
      assert.match(collected.stdout, /no session is registered/);
    } finally {
      restore();
    }
  });
});
