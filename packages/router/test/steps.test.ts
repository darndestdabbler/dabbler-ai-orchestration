// The commit guard the pre-commit hook runs, and the step verbs that are gone.
// A seeded directory stands in for the checkout; git answers from a table.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { verifyVerb } from "../src/cli/verify.ts";
import { EXIT_BLOCKING, EXIT_USAGE } from "../src/contracts/exitCodes.ts";
import { writeRun, writeWorkPlan } from "../src/driver.ts";
import { capture } from "../src/output.ts";
import { EXIT_OK } from "../src/session.ts";
import { runStepGuardCommit } from "../src/verify/steps.ts";
import { gitAnswers, seed, tempDir } from "./support/answers.ts";

describe("the verify verbs that are gone", () => {
  it("are refused by name, each with what is done now", async () => {
    for (const verb of ["open", "close", "status", "amend"]) {
      const refused = await capture(() => verifyVerb(["step", verb]));
      assert.equal(refused.value, EXIT_USAGE);
      assert.match(refused.stderr, new RegExp(`verify step ${verb}: gone -- .*dabbler status`));
    }
    const prepare = await capture(() => verifyVerb(["prepare", "--claims", "c.json"]));
    assert.equal(prepare.value, EXIT_USAGE);
    assert.match(prepare.stderr, /verify prepare: gone --/);
  });
});

describe("the commit guard", () => {
  it("lets a commit through outside a repository entirely, and where no step is open", () => {
    const outside = gitAnswers([[() => true, { code: 128, stderr: "not a git repository" }]]);
    try {
      assert.equal(runStepGuardCommit(tempDir()), EXIT_OK);
    } finally {
      outside();
    }
    const repo = tempDir();
    const inside = gitAnswers([[["rev-parse", "--show-toplevel"], { stdout: repo.split("\\").join("/") }]]);
    try {
      assert.equal(runStepGuardCommit(repo), EXIT_OK);
    } finally {
      inside();
    }
  });

  it("refuses a commit while the driver has a step open, naming each in turn, and lets one through after a stop or once the last is accepted", async () => {
    const repo = tempDir();
    seed(repo, { "docs/sessions/sessions.json": JSON.stringify({ sessions: [{ number: 7, status: "in-progress" }] }) });
    const run = {
      schema_version: 1,
      session_number: 7,
      engine: "claude-code",
      phase: "work",
      seq: 3,
      invocations: 1,
      max_invocations: 24,
      accepted_steps: [] as string[],
      baseline_tree: null,
      stop: null,
      started_at: "2026-12-09T09:00:00-05:00",
      updated_at: "2026-12-09T09:00:00-05:00",
    };
    writeRun(repo, 7, run);
    writeWorkPlan(repo, 7, {
      schema_version: 1,
      session_number: 7,
      task: "Make the widget real.",
      steps: [
        { id: "widget", ask: "Make it.", files: ["src/widget.ts"], checks: [{ argv: ["node", "--test"] }] },
        { id: "docs", ask: "Say it.", files: ["README.md"], checks: [{ argv: ["node", "--test"] }] },
      ],
      recorded_at: "2026-12-09T09:00:00-05:00",
    });
    const restore = gitAnswers([[["rev-parse", "--show-toplevel"], { stdout: repo.split("\\").join("/") }]]);
    try {
      const refused = await capture(async () => runStepGuardCommit(repo));
      assert.equal(refused.value, EXIT_BLOCKING);
      assert.match(refused.stderr, /step widget of session 7 is open/);
      assert.match(refused.stderr, /Stop Session/);
      writeRun(repo, 7, { ...run, accepted_steps: ["widget"] });
      const next = await capture(async () => runStepGuardCommit(repo));
      assert.equal(next.value, EXIT_BLOCKING);
      assert.match(next.stderr, /step docs of session 7 is open/);
      const stop = { kind: "interrupted", code: null, reason: "Stop Session", at: "2026-12-09T09:30:00-05:00", step_id: "docs" };
      writeRun(repo, 7, { ...run, accepted_steps: ["widget"], stop });
      assert.equal(runStepGuardCommit(repo), EXIT_OK);
      writeRun(repo, 7, { ...run, accepted_steps: ["widget", "docs"] });
      assert.equal(runStepGuardCommit(repo), EXIT_OK);
    } finally {
      restore();
    }
  });
});
