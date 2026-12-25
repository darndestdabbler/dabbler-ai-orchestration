// The dispute channel's rules: which cited paths a dispute may name, which
// providers an adjudication excludes, and which blocking findings stand
// undisputed. Path arithmetic against a temp directory, and the one git
// question a config load asks is answered from a table rather than spawned.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";

import {
  adjudicationExclusions,
  judgeDisputeEvidence,
  resolveRepoRelative,
  runAdjudication,
  runPersonJudgment,
  undisputedBlockingIndices,
} from "../src/verify/disputes.ts";
import { appendDispute, appendRound, readJudgments, readRounds } from "../src/ledger.ts";
import { capture } from "../src/output.ts";
import { verifyVerb } from "../src/cli/verify.ts";
import { EXIT_CALL_FAILED, EXIT_USAGE } from "../src/verify/errors.ts";
import { asAPersonsClick } from "../src/session.ts";
import type { RouteResult } from "../src/route.ts";
import type { AnswerRow } from "./support/answers.ts";
import { DISPUTE_EVIDENCE_INLINE_CAP } from "../src/verify/prompts.ts";
import { writePreferences } from "../src/preferences.ts";
import { seatLadder } from "../src/route.ts";
import { ROLE_AUXILIARY_REVIEWER } from "../src/selection.ts";
import { gitAnswers, routeAnswers, seed, tempDir, type RoutedCall } from "./support/answers.ts";
import { loadConfig, resetProjectRootCache } from "../src/config.ts";
import type { CatalogModel } from "../src/catalog.ts";

describe("resolving a cited path", () => {
  it("refuses a path outside the repository even when it exists, a missing one, and a directory, and spells a real one with forward slashes", () => {
    const repo = tempDir();
    seed(repo, { "a.txt": "one\n", "src/a.py": "x\n" });
    assert.deepEqual(resolveRepoRelative(repo, "../elsewhere.py"), [null, "outside"]);
    assert.deepEqual(resolveRepoRelative(repo, "nope.py"), [null, "missing"]);
    assert.deepEqual(resolveRepoRelative(repo, "src"), [null, "missing"]);
    assert.deepEqual(resolveRepoRelative(repo, "a.txt"), ["a.txt", null]);
    assert.deepEqual(resolveRepoRelative(repo, join(repo, "src", "a.py")), ["src/a.py", null]);
  });
});

describe("judging a dispute's evidence", () => {
  it("refuses a bare cite over the inline cap naming the range form, accepts the range, and refuses a missing or outside path", () => {
    const repo = tempDir();
    seed(repo, { "big.md": "x".repeat(DISPUTE_EVIDENCE_INLINE_CAP + 1), "a.txt": "one\n" });
    assert.match(judgeDisputeEvidence(repo, ["big.md"]).refusal, /cite the relevant passage as big\.md:START-END/);
    assert.deepEqual(judgeDisputeEvidence(repo, ["big.md:1-1", "a.txt"]), { cited: ["big.md:1-1", "a.txt"], refusal: "" });
    assert.match(judgeDisputeEvidence(repo, ["nope.py"]).refusal, /does not name a file in the repository/);
    assert.match(judgeDisputeEvidence(repo, ["../elsewhere.py"]).refusal, /outside the repository/);
    assert.notEqual(judgeDisputeEvidence(repo, []).refusal, "");
  });
});

describe("who an adjudication excludes", () => {
  it("excludes the author's provider and every reviewer that has spoken, in either spelling, sorted, once each", () => {
    // Both spellings, because archived rows are not rewritten: a ledger
    // that predates the rename still names a provider that must not review
    // this session again, and a reader that took only the new key would let
    // it back in at the one point with no appeal.
    const identity = { effectiveProvider: "anthropic", provenance: null, source: "record", model: null, engine: "claude-code" };
    assert.deepEqual(adjudicationExclusions(identity, [{ reviewer_provider: "openai" }, { verifier_provider: "openai" }, { verifier_provider: "google" }, {}]), ["anthropic", "google", "openai"]);
  });
});

describe("an adjudication over a chosen third voice", () => {
  function catalogRow(id: string, provider: string): CatalogModel {
    return {
      id,
      provider,
      provider_source: "name-prefix-heuristic",
      display_name: id,
      enabled: true,
      price_category: null,
      cost: null,
      listed_at: "2026-09-11T00:00:00Z",
    };
  }

  it("stops on a selection the round excludes rather than adjudicating with the provider that already reviewed", () => {
    // Both halves of one rule, composed the way the adjudication composes
    // them. An operator may now choose the Auxiliary Reviewer, and a
    // selection NARROWS: it decides which of the eligible models answers,
    // and it can never put back a provider this round has already heard
    // from. A selection that overruled the exclusion would be a reviewer
    // marking their own homework at the one point in the lifecycle with no
    // appeal -- so what it buys is a stop that names the model, never a
    // quiet fall to the next candidate.
    const repo = tempDir();
    // The config is loaded from a temp root, and loading one asks git where
    // the repository is. The suite answers that rather than spawning it: a
    // test that shelled out would be reading the machine it runs on.
    const ungit = gitAnswers([
      [["rev-parse", "--show-toplevel"], { stdout: repo.split("\\").join("/") }],
    ]);
    resetProjectRootCache();
    const models = [catalogRow("gpt-5.6-terra", "openai"), catalogRow("claude-opus-5", "anthropic")];
    const identity = {
      effectiveProvider: "google",
      provenance: null,
      source: "record",
      model: "gemini-3.1-pro-preview",
      engine: "gemini",
    };
    try {
      writePreferences({ role: ROLE_AUXILIARY_REVIEWER, selected: "gpt-5.6-terra" });
      const config = loadConfig(undefined, repo);
      // Nothing has reviewed yet: the author's provider is out, and the
      // chosen model is what the round reaches.
      assert.deepEqual(
        seatLadder(config, models, ROLE_AUXILIARY_REVIEWER, adjudicationExclusions(identity, [])).map(
          (entry) => entry.model_id,
        ),
        ["gpt-5.6-terra"],
      );
      // Round 1 was OpenAI's: the selection is unmet and the round stops.
      assert.throws(
        () =>
          seatLadder(
            config,
            models,
            ROLE_AUXILIARY_REVIEWER,
            adjudicationExclusions(identity, [{ reviewer_provider: "openai" }]),
          ),
        /you chose 'gpt-5.6-terra'/,
      );
    } finally {
      writePreferences({ role: ROLE_AUXILIARY_REVIEWER, selected: "" });
      ungit();
      resetProjectRootCache();
    }
  });
});

describe("a judgment before the cap", () => {
  // Session 2 is in flight after one blocking round with two findings, each
  // disputed by the author with a request to have it judged now.
  function repository(beyondPlan: readonly number[] = []): string {
    const repo = tempDir();
    seed(repo, {
      "docs/sessions/session-plan.md": "### Session 2 of 2: The fix\nMake a.ts say two.\n",
      "docs/sessions/sessions.json": JSON.stringify({
        schemaVersion: 5,
        sessions: [
          { number: 1, title: "Before", status: "complete", verificationVerdict: "VERIFIED" },
          {
            number: 2,
            title: "The fix",
            status: "in-progress",
            verificationVerdict: null,
            startCommit: "5".repeat(40),
            orchestrator: { engine: "claude-code", provider: "anthropic", model: "claude-opus-5-5" },
          },
        ],
      }),
      "src/a.ts": "two\n",
    });
    const finding = (description: string) => ({
      severity: "major",
      description,
      evidencePaths: ["src/a.ts"],
      blocking: true,
    });
    appendRound(repo, 2, {
      round: 1,
      verdict: "ISSUES_FOUND",
      blocking: true,
      reviewer_model: "m",
      reviewer_provider: "openai",
      orchestrator_provider: "anthropic",
      findings: [finding("a.ts says one"), finding("a.ts lacks a header")].map((entry, index) =>
        beyondPlan.includes(index) ? { ...entry, category: "Beyond the plan" } : entry,
      ),
      completion_tree: "b".repeat(40),
      recorded_at: "2026-11-29T09:30:00.000000-05:00",
    });
    for (const index of [0, 1]) {
      appendDispute(repo, 2, {
        round: 1,
        finding_index: index,
        filed_after_round: 1,
        grounds: "the plan does not ask for it",
        evidence_paths: ["src/a.ts"],
        judgment_requested: true,
        recorded_at: "2026-11-29T09:40:00.000000-05:00",
      });
    }
    return repo;
  }

  const sessions = (repo: string) => join(repo, "docs", "sessions");
  const verdictOf = (repo: string) =>
    (JSON.parse(readFileSync(join(sessions(repo), "sessions.json"), "utf8")).sessions[1] as Record<string, unknown>)[
      "verificationVerdict"
    ];

  let restore: () => void = () => {};
  /** What changed since round 1, as the fix delta reads it. */
  let changedSinceRound = "";
  before(() => {
    const answers: AnswerRow[] = [
      [(args) => args[0] === "cat-file" && args[1] === "-e", { code: 128 }],
      [["rev-parse", "--show-toplevel"], (_args, at) => ({ stdout: at.endsWith("sessions") ? join(at, "..", "..") : at })],
      [["config", "user.name"], { stdout: "Pat Reviewer\n" }],
      [["rev-parse", "--verify", "HEAD"], { stdout: "d".repeat(40) }],
      [["read-tree"], { code: 0 }],
      [["add"], { code: 0 }],
      [["rm", "--cached"], { code: 0 }],
      [["write-tree"], { stdout: "e".repeat(40) }],
      [["diff", "--no-color"], () => ({ stdout: changedSinceRound })],
    ];
    restore = gitAnswers(answers);
    resetProjectRootCache();
  });
  after(() => {
    restore();
    resetProjectRootCache();
  });

  it("has the Auxiliary Reviewer judge only what the author asked, as judgments rather than a round, and refuses an engine", async () => {
    const repo = repository();
    const excludedSeen: string[][] = [];
    const dispatch = (async (_prompt: string, options: { excludeProviders: readonly string[] }) => {
      excludedSeen.push([...options.excludeProviders]);
      return {
        content: "Dispute 1: UPHOLD — a.ts still says one\nDispute 2: OVERRULE — no header is asked for",
        model_name: "gemini-3.1-pro",
        provider: "google",
        transport: "api",
        truncated: false,
      } as unknown as RouteResult;
    }) as unknown as NonNullable<Parameters<typeof runAdjudication>[1]>["dispatch"];

    const refused = await capture(() => runAdjudication(sessions(repo), { engine: true, dispatch }));
    assert.notEqual(refused.value, 0);
    assert.match(refused.stderr, /a person's permission, never the engine's/);
    // A --max-rounds the engine types cannot lower the session's cap past the request.
    const lowered = await capture(() => runAdjudication(sessions(repo), { engine: true, maxRounds: 1, dispatch }));
    assert.notEqual(lowered.value, 0);
    assert.match(lowered.stderr, /a person's permission, never the engine's/);
    assert.deepEqual(excludedSeen, []);
    assert.deepEqual(readJudgments(repo, 2), []);

    const run = await capture(() => runAdjudication(sessions(repo), { engine: false, dispatch }));
    assert.equal(run.value, 0, run.stderr);
    assert.deepEqual(excludedSeen, [["anthropic", "openai"]]);
    assert.deepEqual(
      readJudgments(repo, 2).map((row) => [row["finding_index"], row["outcome"], row["judged_by"], row["by"]]),
      [
        [0, "UPHELD", "auxiliary", "gemini-3.1-pro/google"],
        [1, "OVERRULED", "auxiliary", "gemini-3.1-pro/google"],
      ],
    );
    // A judgment is not a round: nothing is added to the rounds, and one upheld finding leaves the session unverified.
    assert.equal(readRounds(repo, 2).length, 1);
    assert.equal(verdictOf(repo), null);
    // A finding is judged once.
    const again = await capture(() => runAdjudication(sessions(repo), { engine: false, dispatch }));
    assert.notEqual(again.value, 0);
  });

  it("never judges work beyond the plan, before the cap or at it: a person decides it, from its card", async () => {
    const prompts: string[] = [];
    const dispatch = (async (prompt: string) => {
      prompts.push(prompt);
      return { content: "Dispute 1: OVERRULE — it says two", model_name: "g", provider: "google", transport: "api", truncated: false } as unknown as RouteResult;
    }) as unknown as NonNullable<Parameters<typeof runAdjudication>[1]>["dispatch"];
    for (const maxRounds of [null, 1]) {
      // Nothing else is contested: no call is made, and nothing is recorded.
      const only = repository([0, 1]);
      const refused = await capture(() => runAdjudication(sessions(only), { engine: false, maxRounds, dispatch }));
      assert.notEqual(refused.value, 0);
      assert.equal(prompts.length, 0);
      assert.equal(readRounds(only, 2).length, 1);
      if (maxRounds === 1) assert.match(refused.stderr, /which a person decides[^]*dabbler verify --sessions-dir/);

      // Beside a contested finding, that one is judged and this one is not.
      const beside = repository([1]);
      const run = await capture(() => runAdjudication(sessions(beside), { engine: false, maxRounds, dispatch }));
      assert.equal(run.value, 0, run.stderr);
      const asked: string[] = prompts.splice(0);
      assert.equal(asked.length, 1);
      assert.ok(asked[0]!.includes("a.ts says one") && !asked[0]!.includes("a.ts lacks a header"));
      if (maxRounds === null) {
        assert.deepEqual(readJudgments(beside, 2).map((row) => row["finding_index"]), [0]);
        assert.equal(verdictOf(beside), null);
      } else {
        const row = readRounds(beside, 2).at(-1)!;
        assert.deepEqual((row["outcomes"] as Array<Record<string, unknown>>).map((outcome) => outcome["finding_index"]), [0]);
        assert.deepEqual((row["cards"] as Array<Record<string, unknown>>).map((card) => card["finding_index"]), [1]);
        assert.equal(verdictOf(beside), "LEFT_TO_A_PERSON");
      }
    }
  });

  it("takes an empty reply from the Auxiliary Reviewer as a failed call, before the cap and at it, and never as UPHELD", async () => {
    for (const maxRounds of [null, 1]) {
      const repo = repository();
      const calls: RoutedCall[] = [];
      const restoreRoute = routeAnswers([["google", ""], ["google", ""]], { calls });
      try {
        const run = await capture(() => runAdjudication(sessions(repo), { engine: false, maxRounds }));
        assert.equal(run.value, EXIT_CALL_FAILED, run.stderr);
        assert.match(run.stderr, /the reviewer answered nothing/);
      } finally {
        restoreRoute();
      }
      assert.deepEqual(calls.map((call) => call.role), [ROLE_AUXILIARY_REVIEWER, ROLE_AUXILIARY_REVIEWER]);
      assert.deepEqual(readJudgments(repo, 2), []);
      assert.equal(readRounds(repo, 2).length, 1);
    }
  });

  it("records a person's judgment with who and why, refuses an engine, and is VERIFIED when every finding is overruled", async () => {
    const repo = repository();
    const judge = (finding: number, engine: boolean) =>
      capture(() =>
        runPersonJudgment(sessions(repo), { finding, outcome: "OVERRULED", reason: "the plan excludes it", engine }),
      );
    const refused = await judge(0, true);
    assert.notEqual(refused.value, 0);
    assert.match(refused.stderr, /never the engine's/);
    assert.deepEqual(readJudgments(repo, 2), []);

    const first = await judge(0, false);
    assert.equal(first.value, 0, first.stderr);
    const row = readJudgments(repo, 2)[0] as Record<string, unknown>;
    assert.equal(row["judged_by"], "person");
    assert.equal(row["by"], "Pat Reviewer");
    assert.equal(row["reasons"], "the plan excludes it");
    assert.equal(readRounds(repo, 2).length, 1);

    const second = await judge(1, false);
    assert.equal(second.value, 0, second.stderr);
    const terminal = readRounds(repo, 2).at(-1) as Record<string, unknown>;
    assert.equal(terminal["type"], "adjudication");
    assert.equal(terminal["verdict"], "VERIFIED");
    assert.equal(terminal["reviewed_by"], "Pat Reviewer");
    assert.equal(verdictOf(repo), "VERIFIED");
  });

  it("leaves a tree that moved after the round to the next round, every finding overruled or not", async () => {
    const repo = repository();
    changedSinceRound = "diff --git a/src/a.ts b/src/a.ts\n-two\n+three\n";
    try {
      for (const finding of [0, 1]) {
        const run = await capture(() =>
          runPersonJudgment(sessions(repo), { finding, outcome: "OVERRULED", reason: "the plan excludes it", engine: false }),
        );
        assert.equal(run.value, 0, run.stderr);
      }
    } finally {
      changedSinceRound = "";
    }
    assert.equal(readRounds(repo, 2).length, 1);
    assert.equal(verdictOf(repo), null);
  });

  it("refuses a finding number that is not wholly a number", async () => {
    const run = await capture(() =>
      asAPersonsClick(() => verifyVerb(["judge", "--uphold", "1junk", "--reason", "x", "--sessions-dir", "nowhere"])),
    );
    assert.equal(run.value, EXIT_USAGE);
    assert.match(run.stderr, /say one of --uphold <finding>/);
  });
});

describe("which blocking findings stand undisputed", () => {
  it("indexes the blocking findings of the round no dispute names, by round and index", () => {
    const latest = { round: 2, findings: [{ blocking: true }, { blocking: false }, { blocking: true }, {}] };
    assert.deepEqual(undisputedBlockingIndices(latest, []), [0, 2, 3]);
    assert.deepEqual(undisputedBlockingIndices(latest, [{ round: 2, finding_index: 0 }, { round: 1, finding_index: 2 }]), [2, 3]);
  });
});
