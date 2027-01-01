// The round's own rules: which findings block, when no further round may
// open, and what the run of record asks for. Rows in a temp directory.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { cardedRuns } from "../src/land.ts";
import { appendJudgment, appendRound, readRounds } from "../src/ledger.ts";
import {
  DRIVER_RUNS_THE_REST,
  EmptyReplyError,
  NO_ROUND_CAP,
  NO_ROUND_TERMINAL,
  answeredNothing,
  blockingFindings,
  dispatchVerification,
  droppedParams,
  findingRows,
  holdForAPerson,
  noRoundReason,
  readReply,
  reportedInputTokens,
  runOfRecordLines,
  substitutionNote,
  turnCount,
  verificationUnavailable,
} from "../src/verify/rounds.ts";
import {
  CAUSE_VENDOR_CONFLICT,
  DispatchError,
  NoCandidateError,
  setRouteSource,
  type RouteResult,
} from "../src/route.ts";
import { planDigest } from "../src/approvedPlan.ts";
import { registerSessionStart } from "../src/writers.ts";
import { gitAnswers, makeAnsweredSandbox, seed, tempDir } from "./support/answers.ts";

// A directory with no repository holds no object, so a round's tree is never
// anchored: that is what git said of a temp directory before, and it is fed
// here so nothing is spawned to say it again.
gitAnswers([[(args) => args[0] === "cat-file" && args[1] === "-e", { code: 128 }]]);

const finding = (blocking: boolean) => ({ severity: blocking ? "major" : "minor", description: "d", blocking });

describe("what a round says it cost", () => {
  const base = {
    round: 1,
    verdict: "VERIFIED",
    blocking: false,
    findings: [],
    completion_tree: "a".repeat(40),
    recorded_at: "2026-09-05T12:00:00.000000-04:00",
  };

  it("carries what was asked for, what answered, and what it cost", () => {
    // The 364-request session charged a personal seat and its record could
    // say only which model answered: no requested id, no escalation
    // history, no turn count. Each of these was in the dispatch result and
    // was dropped at the append.
    const repo = tempDir();
    appendRound(repo, 7, {
      ...base,
      verifier_model: "gemini-3.5-flash",
      verifier_provider: "google",
      requested_model: "gemini-3.5-flash",
      served_model: null,
      escalation_history: [["gpt-5.4", "empty_response"]],
      input_tokens: 12000,
      output_tokens: 900,
      premium_requests: 14,
      tool_calls: 26,
    });
    const [row] = readRounds(repo, 7);
    assert.equal(row["requested_model"], "gemini-3.5-flash");
    // The provider said nothing, which is not the same as "it served what
    // was asked" and must stay distinguishable.
    assert.equal(row["served_model"], null);
    assert.deepEqual(row["escalation_history"], [["gpt-5.4", "empty_response"]]);
    assert.equal(row["premium_requests"], 14);
    // The multiplier a round count cannot show.
    assert.equal(row["tool_calls"], 26);
  });

  it("records every generation param the vendor refused and the call ran without", () => {
    const repo = tempDir();
    const dropped = [
      { param: "effort", reason: "This model does not support the effort parameter." },
      { param: "thinking", reason: "adaptive thinking is not supported on this model" },
    ];
    appendRound(repo, 9, {
      ...base,
      verifier_model: "claude-haiku-4-5",
      verifier_provider: "anthropic",
      dropped_params: droppedParams({ dropped_params: dropped }),
    });
    const [row] = readRounds(repo, 9);
    assert.deepEqual(row["dropped_params"], dropped);
    assert.deepEqual(droppedParams({}), []);
  });

  it("still reads a round from before it counted, and does not call its silence zero", () => {
    // A row without these is not a free round; it is a round from before
    // the framework counted, and reading absence as 0 would understate
    // exactly the sessions this record exists to explain.
    const repo = tempDir();
    appendRound(repo, 7, { ...base, verifier_model: "gpt-5.4", verifier_provider: "openai" });
    const [row] = readRounds(repo, 7);
    assert.equal(row["premium_requests"], undefined);
    assert.equal(row["tool_calls"], undefined);
    assert.equal(row["escalation_history"], undefined);
  });

  it("counts the seat's turns and does not call its unreported prompt zero", () => {
    // Both from round 1 of this session's own verification. The seat
    // reports its turns as the LIST of tool calls, so a reader expecting a
    // number wrote null and lost the multiplier it was added to capture;
    // and it reports no prompt count at all, so copying the result type's 0
    // would read as a round that sent no prompt.
    const repo = tempDir();
    appendRound(repo, 8, {
      ...base,
      verifier_model: "claude-sonnet-4.6",
      verifier_provider: "anthropic",
      tool_calls: turnCount([{ id: "t1" }, { id: "t2" }, { id: "t3" }]),
      input_tokens: reportedInputTokens(0, { input_tokens_reported: false }),
    });
    const [row] = readRounds(repo, 8);
    assert.equal(row["tool_calls"], 3);
    assert.equal(row["input_tokens"], null);
  });

  it("refuses a cost that is not a number, rather than storing whatever arrived", () => {
    const repo = tempDir();
    assert.throws(() =>
      appendRound(repo, 7, { ...base, premium_requests: "fourteen" }),
    );
  });
});

describe("the findings a round records", () => {
  it("stores each finding's acceptance criterion, and invents none", () => {
    const asked = { description: "d", severity: "major", acceptanceCriterion: "does it exit 0?" };
    const silent = { description: "e", severity: "minor" };
    const [first, second] = findingRows([asked, silent], [asked]);
    assert.equal(first?.["acceptanceCriterion"], "does it exit 0?");
    assert.equal(first?.["blocking"], true);
    assert.equal("acceptanceCriterion" in (second ?? {}), false);
  });
});

describe("which findings block", () => {
  it("counts every finding not marked non-blocking, and none of an empty or absent list", () => {
    assert.equal(blockingFindings({ findings: [finding(true), finding(false), { description: "unmarked" }] }).length, 2);
    assert.deepEqual(blockingFindings({}), []);
  });
});

describe("whether another round may open", () => {
  const round = (n: number, blocking: boolean) => ({ round: n, blocking, findings: blocking ? [finding(true)] : [] });

  it("opens every round under the cap, and none once they are used, whatever the last one found", () => {
    assert.equal(noRoundReason([], 3), null);
    assert.equal(noRoundReason([round(1, true), round(2, true)], 3), null);
    for (const blocking of [true, false]) {
      assert.equal(noRoundReason([round(1, true), round(2, true), round(3, blocking)], 3), NO_ROUND_CAP);
    }
  });

  it("opens none after a held row, and counts no judgment as a round", () => {
    assert.equal(noRoundReason([round(1, true), { round: 2, type: "held", blocking: false }], 3), NO_ROUND_TERMINAL);
    assert.equal(noRoundReason([round(1, true), { round: 2, type: "adjudication", blocking: false }], 2), null);
  });
});

describe("what is still open when the rounds are used", () => {
  const TREE = "b".repeat(40);
  /** Session 1 in flight after one blocking round with two findings; `changed` is what moved since. */
  function repository(changed: () => string): { repo: string; sessionsDir: string; restore: () => void } {
    const repo = tempDir();
    seed(repo, {
      "docs/sessions/session-plan.md": "### Session 1 of 1: The fix\nMake it two.\n",
      "docs/sessions/sessions.json": JSON.stringify({
        schemaVersion: 5,
        sessions: [{ number: 1, title: "The fix", status: "in-progress", verificationVerdict: null }],
      }),
    });
    const restore = gitAnswers([
      [["rev-parse", "--show-toplevel"], { stdout: repo.split("\\").join("/") }],
      [["rev-parse", "--verify", "HEAD"], { stdout: "d".repeat(40) }],
      [(args) => args[0] === "cat-file", { code: 128 }],
      [["read-tree"], { code: 0 }],
      [["add"], { code: 0 }],
      [["rm", "--cached"], { code: 0 }],
      [["write-tree"], { stdout: TREE }],
      [["diff"], () => ({ stdout: changed() })],
      [["show"], { code: 128 }],
    ]);
    appendRound(repo, 1, {
      round: 1, verdict: "ISSUES_FOUND", blocking: true, reviewer_model: "m", reviewer_provider: "openai",
      orchestrator_provider: "anthropic", completion_tree: TREE, recorded_at: "2026-12-25T09:00:00.000000-05:00",
      findings: [{ ...finding(true), description: "a.ts says one" }, { ...finding(true), description: "no header" }, finding(false)],
    });
    return { repo, sessionsDir: join(repo, "docs", "sessions"), restore };
  }

  it("is one card for each blocking finding not overruled, on a held row and the session's own row", () => {
    const { repo, sessionsDir, restore } = repository(() => "");
    try {
      appendJudgment(repo, 1, {
        round: 1, finding_index: 1, outcome: "OVERRULED", reasons: "not asked for", judged_by: "auxiliary",
        by: "g/google", recorded_at: "2026-12-25T09:10:00.000000-05:00",
      });
      const held = holdForAPerson(sessionsDir, repo, 1);
      assert.ok(held !== null && typeof held !== "string", String(held));
      assert.equal(held.added, 1);
      const row = readRounds(repo, 1).at(-1)!;
      assert.deepEqual([row["type"], row["round"], row["verdict"], row["blocking"]], ["held", 2, "LEFT_TO_A_PERSON", false]);
      const [card] = row["cards"] as Record<string, unknown>[];
      assert.match(String(card!["question"]), /a\.ts says one/);
      const session = JSON.parse(readFileSync(join(sessionsDir, "sessions.json"), "utf8")).sessions[0];
      assert.equal(session.verificationVerdict, "LEFT_TO_A_PERSON");
      assert.equal(session.cards.length, 1);
      // Asked again with nothing new open, it writes nothing.
      assert.equal(holdForAPerson(sessionsDir, repo, 1), null);
      assert.equal(readRounds(repo, 1).length, 2);
    } finally {
      restore();
    }
  });

  it("is a card for a final run that failed, naming its command and its output, and one for work no review read", () => {
    let changed = "";
    const { repo, sessionsDir, restore } = repository(() => changed);
    try {
      holdForAPerson(sessionsDir, repo, 1);
      const failedRun = { suite: "unit", recordedAt: "2026-12-25T09:20:00.000000-05:00", command: "npm test", log: ".dabbler/unit.log" };
      const run = holdForAPerson(sessionsDir, repo, 1, { failedRun });
      assert.ok(run !== null && typeof run !== "string");
      assert.deepEqual([run.added, run.cards.length], [1, 3]);
      assert.match(String(run.cards.at(-1)!["concern"]), /npm test.*\.dabbler\/unit\.log/);
      assert.deepEqual(cardedRuns(readRounds(repo, 1)), [{ suite: "unit", recordedAt: failedRun.recordedAt }]);
      // The run was of the tree as it stood: once that moves its card goes, and the change is a card.
      changed = "src/a.ts";
      const moved = holdForAPerson(sessionsDir, repo, 1);
      assert.ok(moved !== null && typeof moved !== "string");
      assert.deepEqual(cardedRuns(readRounds(repo, 1)), []);
      assert.deepEqual(moved.cards.at(-1)!["where"], ["src/a.ts"]);
    } finally {
      restore();
    }
  });

  it("is a card, and no further round, where a person approved a plan change after the last review", () => {
    const { repo, sessionsDir, restore } = repository(() => "");
    try {
      appendRound(repo, 1, {
        round: 2, verdict: "VERIFIED", blocking: false, reviewer_model: "m", reviewer_provider: "openai", findings: [],
        orchestrator_provider: "anthropic", completion_tree: TREE, recorded_at: "2026-12-25T09:30:00.000000-05:00",
        previous_tree: TREE,
        plan_digest: planDigest("### Session 1 of 1: The fix\nMake it two."),
      });
      assert.equal(holdForAPerson(sessionsDir, repo, 1), null);
      const state = JSON.parse(readFileSync(join(sessionsDir, "sessions.json"), "utf8"));
      state.sessions[0].approvedPlan = { text: "### Session 1 of 1: The fix\nMake it three.", by: "Sam", at: "2026-12-25T09:20:00-05:00" };
      seed(repo, { "docs/sessions/sessions.json": JSON.stringify(state) });
      const held = holdForAPerson(sessionsDir, repo, 1);
      assert.ok(held !== null && typeof held !== "string");
      assert.match(String(held.cards[0]!["concern"]), /plan was approved after its last review/);
      // The held row is of the plan as approved, so it settles the question it asks.
      assert.equal(holdForAPerson(sessionsDir, repo, 1), null);
    } finally {
      restore();
    }
  });
});

describe("what stands between a verified tree and a close", () => {
  it("names the declared suite's run of record, and only the push when no expensive suite is declared", async () => {
    // The suite itself runs as a job the driver spawned, so the marker is
    // in this process's environment; the typed answer is the one WITHOUT it.
    const before = process.env["DABBLER_DRIVEN"];
    delete process.env["DABBLER_DRIVEN"];
    // No session is in flight here, so every suite is owed.
    const { sessionsDir, restore } = makeAnsweredSandbox();
    try {
      const generic = await runOfRecordLines(sessionsDir, { testing: {} } as never);
      assert.match(generic, /The run of record and the push remain before `dabbler session close`/);
      const named = await runOfRecordLines(sessionsDir, { testing: { suites: [{ name: "unit", command: "npm test", expensive: true, covers: ["."] }] } } as never);
      assert.ok(named.includes("dabbler test-evidence run") && named.includes("--suite unit"));
      const linted = await runOfRecordLines(sessionsDir, { testing: { controls: [{ kind: "lint", command: "x" }], suites: [{ name: "unit", command: "npm test", expensive: true, covers: ["."] }] } } as never);
      assert.match(linted, /--suite control:lint [^]*--suite unit /);
      // In a session, only the suites its change owes are named.
      registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
      const none = await runOfRecordLines(sessionsDir, { testing: { suites: [{ name: "unit", command: "npm test", expensive: true, covers: ["src/"] }] } } as never);
      assert.match(none, /^No suite covers what the session changed, so only the push remains/);
    } finally {
      restore();
      if (before !== undefined) process.env["DABBLER_DRIVEN"] = before;
    }
  });

  it("names nothing but the driver when the driver spawned it", async () => {
    // The job log is where the managed body sends an engine during a wait,
    // and a recipe there was read as an instruction.
    const before = process.env["DABBLER_DRIVEN"];
    process.env["DABBLER_DRIVEN"] = "1";
    try {
      const driven = await runOfRecordLines("docs/sessions", { testing: { suites: [{ name: "unit", command: "npm test", expensive: true, covers: ["."] }] } } as never);
      assert.equal(driven, DRIVER_RUNS_THE_REST);
      assert.doesNotMatch(driven, /npm test|test-evidence|session close/);
    } finally {
      if (before === undefined) delete process.env["DABBLER_DRIVEN"];
      else process.env["DABBLER_DRIVEN"] = before;
    }
  });
});

describe("what a round says about the model that answered", () => {
  it("says nothing when the provider did not name one, and nothing when it named the model asked for", () => {
    // "The provider did not say" and "it served what was asked" are two
    // facts, and the row's own comment says so. Neither is a substitution.
    assert.equal(substitutionNote("gpt-5.4", null), null);
    assert.equal(substitutionNote("gpt-5.4", ""), null);
    assert.equal(substitutionNote("gpt-5.4", "gpt-5.4"), null);
    // A dated snapshot pin is the model that was asked for. A round that
    // warned about one would make the warning that matters routine.
    assert.equal(substitutionNote("gpt-5.4", "gpt-5.4-20260901"), null);
  });

  it("names both models when a different one answered, and calls it a note rather than a failure", () => {
    const note = substitutionNote("gpt-5.4", "gpt-5-mini");
    assert.ok(note !== null);
    assert.match(note, /gpt-5\.4/);
    assert.match(note, /gpt-5-mini/);
    // A provider substituting a model is a fact about what was bought, not a
    // verification failure: the verdict stands and the round is not refused.
    assert.match(note, /verdict stands/);
  });
});

describe("the reviewer a call that failed is retried against", () => {
  const answered = (provider: string): RouteResult => ({
    content: "VERDICT: VERIFIED",
    model_name: `${provider}-model`,
    model_id: "x",
    provider,
    input_tokens: 1,
    output_tokens: 1,
    escalated: false,
    escalation_history: [],
    elapsed_seconds: 0.1,
    transport: "offline",
    truncated: false,
    transport_session_id: null,
    served_model_id: null,
    metadata: {},
  });

  it("is the one the operator chose: the failed provider is not excluded, and the failure is said", async () => {
    // Excluding it is how a service that was briefly unavailable reached a
    // person as a vendor conflict -- "'gpt-5.6-terra' is OpenAI's, and so
    // is the authoring model" -- which was false, and which only the
    // operator could resolve.
    const exclusions: string[][] = [];
    const restore = setRouteSource((_content, options) => {
      exclusions.push([...(options.excludeProviders ?? [])]);
      if (exclusions.length === 1) {
        return Promise.reject(new DispatchError("503 from the provider", "openai", "gpt-5.6-sol"));
      }
      return Promise.resolve(answered("openai"));
    });
    const said: string[] = [];
    try {
      const result = await dispatchVerification("prompt", {
        excludeProviders: ["anthropic"],
        sessionNumber: 1,
        onFailed: (message, provider) => said.push(`${provider}: ${message}`),
      });
      assert.equal(result.provider, "openai");
    } finally {
      restore();
    }
    // The authoring vendor stays excluded on both attempts, and nothing else
    // is added to the exclusion.
    assert.deepEqual(exclusions, [["anthropic"], ["anthropic"]]);
    assert.deepEqual(said, ["openai: 503 from the provider"]);
  });

  it("ends on a failure that repeats, in the transport's own words", async () => {
    const restore = setRouteSource(() =>
      Promise.reject(new DispatchError("503 from the provider", "openai", "gpt-5.6-sol")),
    );
    try {
      await assert.rejects(
        dispatchVerification("prompt", { excludeProviders: ["anthropic"], sessionNumber: 1 }),
        (error: Error) => {
          assert.match(error.message, /503 from the provider/);
          // What failed, never that the choice was wrong.
          assert.doesNotMatch(error.message, /is OpenAI's/);
          return true;
        },
      );
    } finally {
      restore();
    }
  });
});

describe("a recorded round whose reviewer answered nothing", () => {
  const placeholder = { description: "(unparseable verifier response)", severity: "major", category: "unknown", blocking: true, section: "body" };
  const empty = (round: number, phase = "full") => ({ round, phase, blocking: true, findings: [placeholder] });
  const real = (round: number, phase: string, blocking = true) => ({ round, phase, blocking, findings: blocking ? [finding(true)] : [] });

  it("is known by the parser's placeholder standing alone, and no review with a finding of its own is", () => {
    assert.equal(answeredNothing(empty(1)), true);
    assert.equal(answeredNothing(real(1, "full")), false);
    assert.equal(answeredNothing(real(1, "full", false)), false);
    assert.equal(answeredNothing({ round: 1, findings: [placeholder, finding(true)] }), false);
  });

});

describe("a reviewer that answers nothing", () => {
  const reply = (content: string, extra: Partial<RouteResult> = {}): RouteResult => ({
    content, model_name: "argon", model_id: "gemini-4-argon", provider: "google",
    input_tokens: 30228, output_tokens: 0, escalated: false, escalation_history: [], elapsed_seconds: 0.1,
    transport: "api", truncated: false, transport_session_id: null, served_model_id: "gemini-4-carbon", metadata: {},
    ...extra,
  });
  async function dispatched(...replies: RouteResult[]) {
    const exclusions: string[][] = [];
    const said: string[] = [];
    const restore = setRouteSource((_content, options) => {
      exclusions.push([...(options.excludeProviders ?? [])]);
      return Promise.resolve(replies[exclusions.length - 1] as RouteResult);
    });
    try {
      const outcome = await dispatchVerification("prompt", {
        excludeProviders: ["anthropic"], sessionNumber: 1, onFailed: (message) => said.push(message),
      }).catch((error: unknown) => error);
      return { outcome, exclusions, said };
    } finally {
      restore();
    }
  }

  it("is asked once more, the same reviewer, and the second answer is the review", async () => {
    const { outcome, exclusions, said } = await dispatched(reply(""), reply("VERIFIED"));
    assert.equal((outcome as RouteResult).content, "VERIFIED");
    assert.deepEqual(exclusions, [["anthropic"], ["anthropic"]]);
    assert.equal(said.length, 1);
  });

  it("twice is a failure naming the model asked for and the one that answered", async () => {
    const { outcome, exclusions } = await dispatched(reply(""), reply(" \n"));
    assert.ok(outcome instanceof EmptyReplyError);
    assert.match(outcome.message, /'gemini-4-argon' was asked for and 'gemini-4-carbon' answered/);
    assert.equal(exclusions.length, 2);
  });

  it("leaves a truncated reply to its caller, empty or not", async () => {
    const { outcome, exclusions } = await dispatched(reply("", { truncated: true }));
    assert.equal((outcome as RouteResult).truncated, true);
    assert.equal(exclusions.length, 1);
  });
});

describe("what verify says when no reviewer can be dispatched", () => {
  it("carries the ladder's cause and ways forward, and never points at packaged configuration", () => {
    const stop = new NoCandidateError(
      "you chose 'gpt-5.6-sol' for the Primary Reviewer, and this call cannot dispatch to it: " +
        "'gpt-5.6-sol' is OpenAI's, and so is the authoring model.",
      CAUSE_VENDOR_CONFLICT,
    );
    const text = verificationUnavailable("docs/sessions", "openai", stop);
    assert.match(text, /VERIFICATION UNAVAILABLE/);
    assert.match(text, /is OpenAI's, and so is the authoring model/);
    assert.match(text, /dabbler verify --sessions-dir docs\/sessions/);
    assert.doesNotMatch(text, /router-config\.yaml/);
  });
});

describe("a reply that owes a card", () => {
  const owed = [{
    round: 1, findingIndex: 0,
    finding: { description: "an export nobody asked for", failureScenario: "nobody reviews it", evidencePaths: ["src/export.ts"], severity: "major" },
    reason: "staff asked for it",
  }];
  const standing = [{ round: 1, finding_index: 4, question: "q", plan: "", concern: "c", reason: "r", where: [] }];

  it("passes with the card the reviewer wrote and the author's reason on it", () => {
    const reply = readReply("ISSUES FOUND\n\nCard (round 1, finding 0)\n- Question: Keep the export?\n- Concern: Nobody asked.\n- Where: src/export.ts:1-9", [], owed);
    assert.deepEqual([reply.verdict, reply.issues], ["VERIFIED", []]);
    assert.deepEqual(reply.cards, [{ round: 1, finding_index: 0, question: "Keep the export?", plan: "", concern: "Nobody asked.", reason: "staff asked for it", where: ["src/export.ts:1-9"] }]);
  });

  it("makes the card from the finding where the reviewer is silent or raises it again", () => {
    for (const said of ["VERIFIED\nAll read.", "ISSUES FOUND\n- **Issue 1:** [KEPT round 1, finding 0] still not asked for\n  - **Severity:** Major"]) {
      const reply = readReply(said, [], owed);
      assert.deepEqual([reply.verdict, reply.issues.length, reply.cards.length], ["VERIFIED", 0, 1], said);
      assert.match(String(reply.cards[0]["question"]), /an export nobody asked for/);
      assert.deepEqual(reply.cards[0]["where"], ["src/export.ts"]);
    }
  });

  it("drops one only where the reviewer withdraws it, a standing one included", () => {
    assert.deepEqual(readReply("VERIFIED\nWithdrawn (round 1, finding 0)\nWithdrawn (round 1, finding 4)", standing, owed).cards, []);
    assert.equal(readReply("VERIFIED\nfine", standing, []).cards.length, 1);
  });

  it("still blocks on anything else: another Issue, no verdict at all, or a card nobody was asked for", () => {
    const card = "Card (round 1, finding 0)\n- Question: Keep the export?";
    assert.equal(readReply(`ISSUES FOUND\n${card}\n\n- **Issue 1:** it crashes\n  - **Severity:** Major`, [], owed).verdict, "ISSUES_FOUND");
    assert.equal(readReply(card, [], owed).verdict, "ISSUES_FOUND");
    assert.equal(readReply("VERIFIED\nCard (round 9, finding 9)\n- Question: And this?", [], owed).issues[0].severity, "major");
  });
});
