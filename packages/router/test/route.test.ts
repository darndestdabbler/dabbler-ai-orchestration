// The router's dispatch: which candidates a call may take, when the ladder
// takes another step, what the answer and the telemetry row say, and the
// refusals that fail closed.
//
// Every decision here is a function of facts, so most of the file hands it
// literals. The two dispatches that run end to end take the transports that
// need no network and no process: the offline transport, which answers from
// scripted files, and the seat with its spawner seam filled by a fake
// process. Nothing is mocked.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Readable } from "node:stream";
import { afterEach, beforeEach, describe, it } from "node:test";

import { parse, stringify } from "yaml";

import { deliverFileRequests, grantForTransport } from "../src/agency.ts";
import { CONFIG_ENV_VAR } from "../src/config.ts";
import { loadMetrics } from "../src/metrics.ts";
import { ASSET_DIR } from "../src/paths.ts";
import { writePreferences } from "../src/preferences.ts";
import {
  CAUSE_NO_KEY,
  CAUSE_NOT_LISTED,
  CAUSE_VENDOR_CONFLICT,
  DispatchError,
  ExcludedProviderError,
  NoCandidateError,
  PromptTooLargeError,
  apiLadder,
  assertNotExcluded,
  assertNotTheAuthor,
  buildPrompt,
  classifyEscalationReason,
  detectTruncation,
  escalationStep,
  installCopilotForTests,
  normalizeExclusions,
  resetForTests,
  route,
  routeCallRecordOf,
  routeResultOf,
  seatLadder,
  shouldAutoVerify,
  shouldEscalate,
  type Candidate,
  type DispatchOutcome,
} from "../src/route.ts";
import { resetForTests as resetRuntimeMode } from "../src/runtimeMode.ts";
import { CopilotCliTransport } from "../src/transports/copilot.ts";
import { type CatalogModel } from "../src/catalog.ts";
import { setHttpSource } from "../src/transports/api.ts";
import type { APIResult } from "../src/transports/base.ts";
import { gitAnswers, makeConfig, seed, seedApiCatalog, setProviderKeys, tempDir } from "./support/answers.ts";

/** A catalog entry, as the seat's own free reading records one. */
function seatEntry(
  id: string,
  provider: string,
  overrides: Partial<CatalogModel> = {},
): CatalogModel {
  return {
    id,
    provider,
    provider_source: "name-prefix-heuristic",
    display_name: id,
    enabled: true,
    price_category: null,
    cost: null,
    listed_at: "2026-09-11T00:00:00Z",
    ...overrides,
  };
}

const KEYS = ["TEST_ANTHROPIC_KEY", "TEST_GOOGLE_KEY", "TEST_OPENAI_KEY"];

let configPath = "";
let configDir = "";

// The config loader asks git for the toplevel of the working directory to
// find the project's overlay files. Answered from THIS repository, a test
// here read the router's own layers; the project is the directory the test
// wrote its config into, and before one exists there is no repository.
gitAnswers([
  [
    ["rev-parse", "--show-toplevel"],
    () => (configDir === "" ? { code: 128, stderr: "fatal: not a git repository" } : { stdout: configDir }),
  ],
]);

/**
 * The config on disk with `AI_ROUTER_CONFIG` pointing at it, so `route`'s
 * lazy load resolves hermetically -- and the metrics land beside it.
 */
function configOnDisk(config: Record<string, unknown> = makeConfig()): void {
  const directory = tempDir("route-");
  seed(directory, { "router-config.yaml": stringify(config) });
  configDir = directory.split("\\").join("/");
  configPath = `${directory}/router-config.yaml`;
  process.env[CONFIG_ENV_VAR] = configPath;
}

function metricRows(): Array<Record<string, unknown>> {
  return loadMetrics({ _config_path: configPath });
}

beforeEach(() => {
  setProviderKeys();
  // What this machine's vendors listed. The direct-API ladder is the catalog
  // now, as the seat's already was, so a test that expects to dispatch has to
  // say what the machine was told it could dispatch to.
  seedApiCatalog(makeConfig());
  // `bootstrap` persists this at user scope on a seat machine, and it
  delete process.env["DABBLER_NO_ROUTER"];
  resetForTests();
  resetRuntimeMode();
});

afterEach(() => {
  for (const name of KEYS) delete process.env[name];
  // Back to a machine that has chosen nothing: a selection is a file, so it
  // outlives the test that wrote it unless the test takes it back.
  writePreferences({ role: "reviewer", selected: "" });
  delete process.env[CONFIG_ENV_VAR];
  delete process.env["DABBLER_NO_ROUTER"];
  resetForTests();
  resetRuntimeMode();
});

function apiResult(overrides: Partial<APIResult> = {}): APIResult {
  return {
    content: "a fine, sufficiently long answer ".repeat(4),
    input_tokens: 10,
    output_tokens: 100,
    stop_reason: "end_turn",
    metadata: {},
    ...overrides,
  };
}

function escalationConfig(): Record<string, unknown> {
  return makeConfig()["escalation"] as Record<string, unknown>;
}

describe("normalizing the exclusion", () => {
  it("folds spelling, drops blanks and duplicates, and orders what is left", () => {
    // A caller's spelling must not decide whether a provider is excluded.
    assert.deepEqual(normalizeExclusions([" Google ", "google", "", "anthropic"]), [
      "anthropic",
      "google",
    ]);
    assert.deepEqual(normalizeExclusions(null), []);
  });
});

describe("the ladder a call may take", () => {
  it("is the role's order over what this machine's vendors listed", () => {
    assert.deepEqual(
      apiLadder(makeConfig(), "generator", "general", []).map((entry) => entry.model_id),
      ["g-flash", "g-pro", "a-opus", "a-sonnet", "o-gpt"],
    );
  });

  it("carries the id the vendor listed, which is the id that goes on the wire", () => {
    // There is no alias on either transport now: the catalog's id is what the
    // surface shows, what a choice is checked against, and what is dispatched.
    const [first] = apiLadder(makeConfig(), "generator", "general", []);
    assert.deepEqual([first?.model_id, first?.provider], ["g-flash", "google"]);
  });

  it("is not read at all when it was taken for a different set of keys", () => {
    // 150's round-one finding, on the dispatch path: a block recorded against
    // another machine's keys is unread rather than believed, so it can never
    // put a model on the wire that this machine cannot reach.
    delete process.env["TEST_OPENAI_KEY"];
    assert.throws(() => apiLadder(makeConfig(), "generator", "general", []), NoCandidateError);
  });

  it("stops visibly when a selected model cannot be dispatched, and substitutes nothing", () => {
    // A selection is an instruction rather than the head of a ladder. The
    // stop names the model the operator chose, why this call cannot reach
    // it, and the command that carries the way forward -- the shape session
    // 147 gave a stop -- because "no candidate survived the exclusion" would
    // leave out the half of the sentence they can act on.
    writePreferences({ role: "reviewer", selected: "o-nothing-lists-this" });
    const config = makeConfig();
    assert.throws(
      () => apiLadder(config, "reviewer", "general", []),
      /you chose 'o-nothing-lists-this'/,
    );
    assert.throws(
      () => apiLadder(config, "reviewer", "general", []),
      /Nothing was substituted for it/,
    );
    assert.throws(() => apiLadder(config, "reviewer", "general", []), /dabbler configure/);
  });

  /** The stop a selected Primary Reviewer meets, with the cause it carries. */
  function selectedStop(config: Record<string, unknown>, exclude: string[]): NoCandidateError {
    try {
      apiLadder(config, "reviewer", "general", exclude);
    } catch (error) {
      if (error instanceof NoCandidateError) return error;
      throw error;
    }
    throw new Error("the ladder did not stop");
  }

  it("names a vendor conflict as the cause, and offers another vendor on either side", () => {
    writePreferences({ role: "reviewer", selected: "o-gpt" });
    const stop = selectedStop(makeConfig(), ["openai"]);
    assert.equal(stop.stopCause, CAUSE_VENDOR_CONFLICT);
    assert.match(stop.message, /'o-gpt' is openai's/);
    assert.match(stop.message, /--reviewer-model/);
    assert.match(stop.message, /--authoring-model/);
    assert.doesNotMatch(stop.message, /auth set|discovery refresh|does not list/);
  });

  it("names a model no list holds as the cause, and offers the refresh", () => {
    writePreferences({ role: "reviewer", selected: "o-nothing-lists-this" });
    const stop = selectedStop(makeConfig(), ["anthropic"]);
    assert.equal(stop.stopCause, CAUSE_NOT_LISTED);
    assert.match(stop.message, /dabbler discovery refresh/);
    assert.doesNotMatch(stop.message, /auth set|author's vendor/);
  });

  it("names a provider with no key as the cause, and offers storing one", () => {
    // Read while the key was gone, so the block is this machine's and still lists o-gpt.
    delete process.env["TEST_OPENAI_KEY"];
    const config = makeConfig();
    seedApiCatalog(config);
    writePreferences({ role: "reviewer", selected: "o-gpt" });
    const stop = selectedStop(config, ["anthropic"]);
    assert.equal(stop.stopCause, CAUSE_NO_KEY);
    assert.match(stop.message, /no openai key/);
    assert.match(stop.message, /dabbler auth set openai/);
    assert.doesNotMatch(stop.message, /author's vendor|discovery refresh/);
  });

  it("names the Auxiliary Reviewer's own flag in its stop", () => {
    writePreferences({ role: "auxiliary-reviewer", selected: "o-gpt" });
    try {
      assert.throws(
        () => apiLadder(makeConfig(), "auxiliary-reviewer", "general", ["openai", "anthropic"]),
        (error: unknown) =>
          error instanceof NoCandidateError &&
          /--auxiliary-model/.test(error.message) &&
          !/--reviewer-model/.test(error.message),
      );
    } finally {
      writePreferences({ role: "auxiliary-reviewer", selected: "" });
    }
  });

  it("narrows to the selected model, and stops rather than widening past the exclusion", () => {
    // A selection NARROWS. It used to bypass the caller's exclusion, and
    // what that bought was a model that reviewed round 1 adjudicating its
    // own disputed finding -- a reviewer marking their own homework at the
    // one point in the lifecycle with no appeal.
    writePreferences({ role: "reviewer", selected: "o-gpt" });
    const config = makeConfig();
    assert.deepEqual(
      apiLadder(config, "reviewer", "general", []).map((entry) => entry.model_id),
      ["o-gpt"],
    );
    assert.throws(
      () => apiLadder(config, "reviewer", "general", ["openai"]),
      /you chose 'o-gpt'/,
    );
  });

  it("refuses the authoring model at the wire, however it got there", () => {
    // Round 1's blocking finding. A pin is honoured OVER the caller's
    // provider exclusion, deliberately -- a default does not overrule a
    // person -- and a pin outlives the session that set it: `configure`
    // could only check it against the author of the day it was written, so
    // the next session declares that same model at `session start` and the
    // pinned verifier is the author. The rule is asserted again here,
    // against the author this call actually has, because a rule the surface
    // keeps and the runtime does not is not a rule.
    const candidate = { model_id: "a-opus", provider: "anthropic" };
    assert.throws(() => assertNotTheAuthor(candidate, "a-opus"), /they are the same model/);
    // Under the framework's one spelling, so a dated pin of the same model
    // is caught rather than read as a second one.
    const dated = { model_id: "claude-opus-5", provider: "anthropic" };
    assert.throws(
      () => assertNotTheAuthor(dated, "claude-opus-5-20260101"),
      ExcludedProviderError,
    );
    // Another model is fine, including one on the author's own provider:
    // that pair is the developer's judgement and is labelled, not refused.
    assert.doesNotThrow(() => assertNotTheAuthor(candidate, "a-sonnet"));
    // And a caller that does not know the author asserts nothing.
    assert.doesNotThrow(() => assertNotTheAuthor(candidate, null));
  });

  it("drops a model whose provider this machine cannot reach", () => {
    // Round 1's second blocking finding. The registry enumeration checked
    // that a candidate's provider was enabled and keyed; the catalog one did
    // not, on the argument that an out-of-scope block reads as unread --
    // true, and not the same guarantee, because the scope moves all at once
    // and says nothing about THIS provider being reachable now. `buildPath`
    // asserts a candidate's provider has a rate limiter and calls the miss
    // unreachable; that is only true while this holds.
    delete process.env["TEST_OPENAI_KEY"];
    const config = makeConfig();
    // The block was read for all three, so it is still this machine's -- and
    // the one provider whose key has gone is not a candidate in it.
    seedApiCatalog(config);
    process.env["TEST_OPENAI_KEY"] = "test-key";
    (config["providers"] as Record<string, Record<string, unknown>>)["openai"]["enabled"] = false;
    const reached = apiLadder(config, "reviewer", "general", []).map((entry) => entry.provider);
    assert.ok(!reached.includes("openai"), reached.join(", "));
    assert.ok(reached.length > 0, "the reachable providers still resolve");
  });

  it("fails closed when the exclusion leaves no candidate", () => {
    // Never a silent same-provider pick: cross-provider review depends on
    // this refusal being louder than the fallback.
    assert.throws(
      () => apiLadder(makeConfig(), "generator", "general", ["google", "openai", "anthropic"]),
      NoCandidateError,
    );
  });

  it("fails closed on a keyless machine rather than dispatching to nothing", () => {
    for (const name of KEYS) delete process.env[name];
    assert.throws(() => apiLadder(makeConfig(), "generator", "general", []), NoCandidateError);
  });

  it("names the remedy in the refusal", () => {
    assert.throws(
      () => apiLadder(makeConfig(), "generator", "formatting", ["google", "openai", "anthropic"]),
      /dabbler discovery refresh/,
    );
  });

  it("says out loud when the role fell past its own preference order", () => {
    // The 364-request session had this fact at selection time and printed
    // nothing: a model no order named answered, and the first anyone could
    // have known was the bill. Said BEFORE the round is spent, on the same
    // channel the catalog's own warnings use, so it reaches the Dabbler
    // terminal while there is still someone who could stop it.
    const written: string[] = [];
    const original = process.stderr.write.bind(process.stderr);
    process.stderr.write = ((chunk: string) => {
      written.push(String(chunk));
      return true;
    }) as typeof process.stderr.write;
    try {
      // The order names google models only -- by model id, which is what it
      // ranks on -- and google is the excluded provider, so what answers is
      // a model the order never mentions.
      const config = makeConfig({ roles: { generator: { prefer: ["g-flash", "g-pro"] } } });
      const ladder = apiLadder(config, "generator", "general", ["google"]);
      assert.ok(ladder.length > 0, "a stranger is still reachable, which is the point");
      const warning = written.join("");
      assert.match(warning, /fell past its preference order/);
      // What answered, and why the named ones did not.
      assert.match(warning, new RegExp(ladder[0]!.model_id));
      assert.match(warning, /because this call excludes google/);
      assert.doesNotMatch(warning, /ai_router:|excluded-provider/);

      // Silence on an ordinary round: the order's own first choice answers.
      written.length = 0;
      apiLadder(config, "generator", "general", []);
      assert.strictEqual(written.join(""), "");
    } finally {
      process.stderr.write = original;
    }
  });
});

describe("the seat's ladder", () => {
  const CATALOG: readonly CatalogModel[] = [
    seatEntry("claude-x", "anthropic"),
    seatEntry("gpt-x", "openai"),
    seatEntry("withheld-x", "google", { enabled: false }),
  ];

  it("draws only on what the seat says it will dispatch", () => {
    // The seat's word is taken as readily when it withholds a model as when
    // it offers one, and dispatching to one it withheld would make its own
    // statement mean nothing.
    assert.deepEqual(
      seatLadder(makeConfig(), CATALOG, "generator", []).map((entry) => entry.model_id),
      ["claude-x", "gpt-x"],
    );
  });

  it("walks past the preferred provider when it is excluded", () => {
    assert.deepEqual(
      seatLadder(makeConfig(), CATALOG, "generator", ["anthropic"]).map((entry) => entry.model_id),
      ["gpt-x"],
    );
  });

  it("fails closed when the exclusion leaves no entry", () => {
    assert.throws(
      () => seatLadder(makeConfig(), CATALOG, "generator", ["anthropic", "openai", "google"]),
      NoCandidateError,
    );
  });
});

describe("the exclusion at the call site", () => {
  it("refuses a candidate the call excludes, wherever it came from", () => {
    // Asserted again immediately before the wire, because cross-provider
    // review is the one invariant a later preference path must not be able
    // to undo. No current path reaches it, which is the point.
    const candidate: Candidate = { model_id: "g-flash", provider: "google" };
    assert.throws(() => assertNotExcluded(candidate, ["google"]), ExcludedProviderError);
    assert.doesNotThrow(() => assertNotExcluded(candidate, ["openai"]));
  });
});

describe("deciding whether to escalate", () => {
  it("leaves a healthy response alone", () => {
    assert.equal(shouldEscalate(apiResult(), escalationConfig()), false);
  });

  it("escalates an empty response, a max_tokens stop, and a short answer", () => {
    const config = escalationConfig();
    assert.equal(shouldEscalate(apiResult({ content: "  \n" }), config), true);
    assert.equal(shouldEscalate(apiResult({ stop_reason: "max_tokens" }), config), true);
    assert.equal(shouldEscalate(apiResult({ output_tokens: 5 }), config), true);
  });

  it("does not treat an unreported token count as a short response", () => {
    // The Copilot CLI omits the count on some events, and unmeasured is not
    // "short".
    assert.equal(shouldEscalate(apiResult({ output_tokens: 0 }), escalationConfig()), false);
  });

  it("escalates a refusal phrase", () => {
    assert.equal(
      shouldEscalate(
        apiResult({ content: "I can't help with that request here today, sorry" }),
        escalationConfig(),
      ),
      true,
    );
  });

  it("names the trigger that fired", () => {
    const config = escalationConfig();
    assert.equal(classifyEscalationReason(apiResult({ content: "" }), config), "empty_response");
    assert.equal(
      classifyEscalationReason(apiResult({ stop_reason: "max_tokens" }), config),
      "truncated",
    );
    assert.equal(classifyEscalationReason(apiResult({ output_tokens: 3 }), config), "too_short");
    assert.equal(
      classifyEscalationReason(
        apiResult({ content: "i'm unable to comply with this ".repeat(3) }),
        config,
      ),
      "refusal",
    );
  });
});

describe("the ladder's next step", () => {
  const POSITION = {
    escalates: true,
    index: 0,
    ladderLength: 3,
    escalationsSoFar: 0,
    maxEscalations: 2,
  };

  it("takes the next model and records why it left the last one", () => {
    assert.deepEqual(escalationStep(apiResult({ content: "" }), escalationConfig(), POSITION), {
      escalate: true,
      reason: "empty_response",
    });
  });

  it("stops at max_escalations even with candidates left", () => {
    // Two independent limits bound the ladder, and a run that escalated past
    // either would spend a call the operator capped.
    const step = escalationStep(apiResult({ content: "" }), escalationConfig(), {
      ...POSITION,
      escalationsSoFar: 2,
    });
    assert.deepEqual(step, { escalate: false, reason: null });
  });

  it("stops at the end of the ladder", () => {
    const step = escalationStep(apiResult({ content: "" }), escalationConfig(), {
      ...POSITION,
      index: 2,
    });
    assert.equal(step.escalate, false);
  });

  it("stops on a path that does not escalate at all", () => {
    // The offline transport is one: escalating between scripted responses
    // would consume the queue to hide a script the operator wrote on
    // purpose.
    const step = escalationStep(apiResult({ content: "" }), escalationConfig(), {
      ...POSITION,
      escalates: false,
    });
    assert.equal(step.escalate, false);
  });

  it("stops when escalation is switched off in the config", () => {
    const step = escalationStep(
      apiResult({ content: "" }),
      { ...escalationConfig(), enabled: false },
      POSITION,
    );
    assert.equal(step.escalate, false);
  });
});

describe("detecting a truncated response", () => {
  it("takes the provider's own signal as authoritative", () => {
    assert.equal(detectTruncation("complete text.", "max_tokens"), true);
  });

  it("flags an unclosed code fence and an abrupt brace imbalance", () => {
    assert.equal(detectTruncation("```python\nprint(1)", "end_turn"), true);
    assert.equal(detectTruncation('var sql = {"SELECT Reports', "end_turn"), true);
  });

  it("does not flag prose about braces that ends in a full sentence", () => {
    // A complete review of brace-matching code: unbalanced braces in prose,
    // but it stops at a full stop. The abrupt-ending condition is what
    // separates the two, and without it a real verdict was discarded.
    assert.equal(
      detectTruncation(
        "`_opens_a_body` treats any `{` following `):` as a body, but " +
          "the file has an inline object return type `{ path: string } " +
          "before the real body, so the body is not elided.",
        "end_turn",
      ),
      false,
    );
  });
});

describe("what one dispatch becomes", () => {
  const CANDIDATE: Candidate = { model_id: "claude-x", provider: "anthropic" };

  function outcome(overrides: Partial<DispatchOutcome> = {}): DispatchOutcome {
    return {
      candidate: CANDIDATE,
      result: apiResult({ served_model_id: "claude-x-2026", metadata: { session_id: "conv-42" } }),
      elapsedSeconds: 1.5,
      generationParams: {},
      escalationHistory: [],
      transport: "api",
      taskType: "general",
      sessionNumber: 3,
      ...overrides,
    };
  }

  it("answers with the model that actually served it", () => {
    const result = routeResultOf(outcome());
    assert.deepEqual([result.model_name, result.model_id, result.provider], [
      "claude-x",
      "claude-x",
      "anthropic",
    ]);
    assert.equal(result.served_model_id, "claude-x-2026");
    assert.equal(result.escalated, false);
  });

  it("reports an escalation and the ladder it walked", () => {
    const result = routeResultOf(outcome({ escalationHistory: [["flash", "empty_response"]] }));
    assert.equal(result.escalated, true);
    assert.deepEqual(result.escalation_history, [["flash", "empty_response"]]);
  });

  it("carries the seat's conversation id only on the seat", () => {
    // It is the join key that makes a seat call's real cost recoverable, and
    // on the API path there is no such thing to carry.
    assert.equal(routeResultOf(outcome({ transport: "copilot-cli" })).transport_session_id, "conv-42");
    assert.equal(routeResultOf(outcome()).transport_session_id, null);
  });

  it("writes a telemetry row that says whether the spend is visible here", () => {
    const seat = routeCallRecordOf(outcome({ transport: "copilot-cli" }));
    assert.equal(seat.billedUsageUnavailable, true);
    assert.equal(seat.transportSessionId, "conv-42");
    // On the API path the spend is attributable, so the flag is not raised
    // and the tri-state stays null rather than false.
    const api = routeCallRecordOf(outcome());
    assert.equal(api.billedUsageUnavailable, null);
    assert.deepEqual([api.model, api.requestedModelId, api.sessionNumber], [
      "claude-x",
      "claude-x",
      3,
    ]);
  });
});

describe("whether an answer is reviewed before it is returned", () => {
  it("verifies a listed task type when verification is on", () => {
    const config = { verification: { enabled: true, auto_verify_task_types: ["code-review"] } };
    assert.equal(shouldAutoVerify(config, "code-review"), true);
    assert.equal(shouldAutoVerify(config, "formatting"), false);
  });

  it("never verifies a verification, which would recurse", () => {
    const config = {
      verification: {
        enabled: true,
        auto_verify_task_types: ["verification", "session-verification"],
      },
    };
    assert.equal(shouldAutoVerify(config, "verification"), false);
    assert.equal(shouldAutoVerify(config, "session-verification"), false);
  });

  it("verifies nothing when verification is off", () => {
    assert.equal(
      shouldAutoVerify(
        { verification: { enabled: false, auto_verify_task_types: ["code-review"] } },
        "code-review",
      ),
      false,
    );
  });
});

describe("a prompt over the model's input budget", () => {
  it("is refused with the overrun and the remedy, never trimmed", () => {
    // Tail-chopping a review bundle drops the end of the diff while the
    // handoff acknowledgement still validates, so a truncated review returns
    // a clean-looking verdict.
    const failing = (): unknown =>
      buildPrompt("x".repeat(5000), "", "code-review", { max_context_tokens: 1000 }, {});
    assert.throws(failing, PromptTooLargeError);
    assert.throws(failing, /an overrun of 450 tokens/);
    assert.throws(failing, { chars: 5000, limit: 3200 });
    assert.throws(failing, /split the session/);
  });

  it("stops the call before anything is dispatched", async () => {
    // The budget is checked where the prompt is built, which is before the
    // transport is reached at all.
    // The window is the provider's smallest now rather than a named model's,
    // because a dispatch reads what this framework sends a VENDOR and the
    // catalog says only which models that vendor lists.
    configOnDisk(
      makeConfig({
        provider_defaults: {
          google: { max_context_tokens: 1000, max_output_tokens: 100 },
        },
        roles: { generator: { prefer: ["g-flash"] } },
      }),
    );
    await assert.rejects(() => route("x".repeat(5000), { role: "generator" }), PromptTooLargeError);
  });
});

describe("--no-router mode", () => {
  it("short-circuits before the config is even loaded", async () => {
    // No config, no keys, no network -- and it must still answer.
    process.env["DABBLER_NO_ROUTER"] = "1";
    resetRuntimeMode();
    const result = await route("anything", { role: "generator" });
    assert.equal(result.model_name, "no-router-mode");
    assert.equal(result.transport, "none");
  });
});

describe("dispatching over the direct-API transport", () => {
  // The seam is the wire (`setHttpSource`), so everything above it is the
  // shipping path: the ladder built from the registry, the rate limiter
  // looked up per provider, the generation params resolved per task type,
  // the escalation walked, and the telemetry row written. The pure tests
  // above cover each decision; this covers that the loop composes them.
  let restoreHttp: (() => void) | null = null;

  afterEach(() => {
    restoreHttp?.();
    restoreHttp = null;
  });

  /** A Google answer, which is what `roles.generator.prefer` reaches first. */
  function googleAnswer(text: string, outputTokens = 100): Response {
    return new Response(
      JSON.stringify({
        candidates: [{ content: { parts: [{ text }] }, finishReason: "STOP" }],
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: outputTokens },
        modelVersion: "g-served",
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  }

  it("records the tokens and the telemetry row end to end", async () => {
    configOnDisk();
    const urls: string[] = [];
    restoreHttp = setHttpSource((url) => {
      urls.push(String(url));
      return Promise.resolve(googleAnswer("the answer"));
    });

    const result = await route("say hi", { role: "generator", taskType: "formatting", sessionNumber: 3 });
    assert.equal(result.content, "the answer");
    assert.equal(result.model_name, "g-flash"); // roles.generator.prefer[0]
    assert.equal(result.transport, "api");
    assert.deepEqual([result.input_tokens, result.output_tokens], [10, 100]);
    assert.equal(result.served_model_id, "g-served");

    const [row] = metricRows();
    assert.equal(row?.["session_number"], 3);
    assert.equal(row?.["transport"], "api");
    // The spend is attributable here, so the seat's flag stays unraised.
    assert.equal(row?.["billed_usage_unavailable"], null);
    assert.equal(row?.["requested_model_id"], "g-flash");
    assert.equal(row?.["served_model_id"], "g-served");
  });

  it("dispatches a role over the role's OWN vehicle, not the machine's", async () => {
    // What step three of session 152 is for, and round 1 found missing: the
    // per-role vehicle was projected and written and nothing read it at
    // dispatch, so the machine's transport decided every round. A role that
    // declares none still resolves exactly as the machine does.
    configOnDisk(
      makeConfig({
        transport: { profile: "offline" },
        roles: { generator: { prefer: ["g-flash"], transport: "api" } },
      }),
    );
    restoreHttp = setHttpSource(() => Promise.resolve(googleAnswer("the answer")));

    // The machine is on the scripted transport, which needs a response
    // directory it has not been given; the role is on the direct API, and
    // that is the one the call takes.
    const own = await route("say hi", { role: "generator", taskType: "formatting" });
    assert.equal(own.transport, "api");

    // And a role that names no vehicle follows the machine, which here is
    // an offline transport with nowhere to read from.
    await assert.rejects(() => route("say hi", { role: "nobody-declared-me" }));
  });

  it("walks the role order on an escalation and records the history", async () => {
    configOnDisk();
    restoreHttp = setHttpSource((url) =>
      Promise.resolve(
        String(url).includes("g-flash")
          ? googleAnswer("", 0) // empty -> escalate
          : googleAnswer("recovered ".repeat(20), 200),
      ),
    );

    const result = await route("say hi", { role: "generator", taskType: "formatting" });
    assert.equal(result.escalated, true);
    assert.deepEqual(result.escalation_history, [["g-flash", "empty_response"]]);
    assert.equal(result.model_name, "g-pro");
    const [row] = metricRows();
    assert.equal(row?.["escalated"], true);
    assert.equal(row?.["model"], "g-pro");
  });

  it("fails a call that never got an answer as a dispatch failure, naming the provider and model", async () => {
    // What `verify` reads as the call failing -- try again -- and not as a
    // round that could not be put right.
    configOnDisk();
    restoreHttp = setHttpSource(() => Promise.reject(new TypeError("fetch failed")));
    await assert.rejects(
      () => route("say hi", { role: "generator", taskType: "formatting" }),
      (thrown: unknown) =>
        thrown instanceof DispatchError &&
        thrown.provider === "google" &&
        thrown.model === "g-flash" &&
        /fetch failed/.test(thrown.message),
    );
  });

  it("stops at max_escalations even with candidates left", async () => {
    // The ladder is bounded by two independent limits -- how many models
    // remain, and how many escalations the config allows -- and a run that
    // escalated past the second would spend a call the operator capped.
    configOnDisk(
      makeConfig({
        escalation: {
          enabled: true,
          max_escalations: 1,
          triggers: { empty_response: true, min_output_tokens: 30 },
          refusal_phrases: [],
        },
      }),
    );
    const urls: string[] = [];
    restoreHttp = setHttpSource((url) => {
      urls.push(String(url));
      return Promise.resolve(googleAnswer("", 0)); // every model empties
    });

    const result = await route("say hi", { role: "generator" });
    assert.equal(result.escalation_history.length, 1);
    assert.equal(urls.length, 2);
  });

  it("honours an exclusion end to end, and fails closed when it leaves nothing", async () => {
    configOnDisk();
    const urls: string[] = [];
    restoreHttp = setHttpSource((url) => {
      urls.push(String(url));
      return Promise.resolve(
        new Response(
          JSON.stringify({
            content: [{ type: "text", text: "from anthropic ".repeat(5) }],
            usage: { input_tokens: 5, output_tokens: 50 },
            stop_reason: "end_turn",
            model: "a-sonnet",
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );
    });

    const result = await route("say hi", { role: "generator", excludeProviders: ["google", "openai"] });
    assert.equal(result.provider, "anthropic");
    assert.ok(!urls.join(" ").includes("google"));

    await assert.rejects(
      () => route("say hi", { role: "generator", excludeProviders: ["google", "openai", "anthropic"] }),
      NoCandidateError,
    );
  });

  it("sends one further turn carrying the bytes of the file the answer asked for, on the same model, and bills both", async () => {
    // The seat has read files since it existed; this is the direct-API
    // path's version of it, and the whole of the mechanism is here: a
    // fenced request block in an ordinary answer, the framework opening
    // what the grant allows, and ONE more turn whose answer is the verdict.
    configOnDisk();
    const tree = tempDir("requested-");
    seed(tree, { "src/widget.py": "def widget():\n    return 2\n" });
    const grant = grantForTransport("api", {
      scope: ["src"],
      readBudget: 5,
      allowFileRequests: true,
    });

    const bodies: Array<Record<string, unknown>> = [];
    restoreHttp = setHttpSource((url, init) => {
      bodies.push(JSON.parse(String(init.body ?? "{}")) as Record<string, unknown>);
      const first = bodies.length === 1;
      return Promise.resolve(
        new Response(
          JSON.stringify({
            output_text: first
              ? "Before I grade this I need the source.\n\n```file-request\nsrc/widget.py\n```\n"
              : "VERIFIED. ".repeat(10),
            usage: { input_tokens: first ? 100 : 400, output_tokens: first ? 100 : 60 },
            status: "completed",
            model: "o-gpt",
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );
    });

    // Only the OpenAI candidate survives, so both turns are its own and the
    // ladder has no step to take: what the wire sees is the two turns.
    const result = await route("review this", {
      role: "generator",
      excludeProviders: ["google", "anthropic"],
      followUp: (answer) => {
        const outcome = deliverFileRequests(tree, grant, answer);
        if (outcome.files.length === 0) return null;
        return `## The files you asked for\n\n${outcome.files
          .map((file) => `### ${file.path}\n\n${file.content}`)
          .join("\n\n")}`;
      },
    });

    assert.equal(result.provider, "openai");
    assert.deepEqual(result.escalation_history, [], "the two calls are the two turns, not a ladder step");
    assert.equal(bodies.length, 2, "the request block bought exactly one further turn");
    // The same model answered both turns: a continuation that changed
    // models would be a second opinion wearing the first one's record.
    assert.equal(bodies[0]?.["model"], bodies[1]?.["model"]);
    const second = String(bodies[1]?.["input"] ?? "");
    assert.match(second, /def widget\(\):\n {4}return 2/, "the file's bytes travelled");
    assert.match(second, /Before I grade this I need the source/, "so did its own first answer");
    // The second answer is the verdict, and the bill is both turns.
    assert.match(result.content, /^VERIFIED\./);
    assert.deepEqual([result.input_tokens, result.output_tokens], [500, 160]);
  });
});

describe("dispatching over the offline transport", () => {
  it("takes one scripted response and does not escalate", async () => {
    const responses = tempDir("offline-");
    // "short" would escalate on any other path -- it is under the trigger's
    // floor and there is a second response to walk to.
    seed(responses, { "01.md": "short\n", "02.md": "the second, never reached\n" });
    configOnDisk(
      makeConfig({
        transports: { offline: { responses_dir: responses } },
        transport: { profile: "offline" },
      }),
    );
    const result = await route("say hi", { role: "generator" });
    assert.equal(result.content, "short\n");
    assert.equal(result.provider, "offline");
    assert.equal(result.escalated, false);
    assert.equal(result.served_model_id, "offline:01.md");
  });
});

describe("dispatching over the seat", () => {
  const SEAT_ANSWER = [
    JSON.stringify({
      type: "assistant.message",
      data: { content: "seat answer", model: "claude-x", outputTokens: 64 },
    }),
    JSON.stringify({ type: "result", sessionId: "conv-42", usage: { premiumRequests: 1 } }),
    "",
  ].join("\n");

  /** A fake seat and a synthetic catalog, bypassing lockfile discovery. */
  function installFakeSeat(stdout: string, exitCode = 0): void {
    installCopilotForTests(
      new CopilotCliTransport({
        spawner: () => ({
          stdout: Readable.from([stdout]),
          stderr: Readable.from([""]),
          kill: () => {
            /* nothing to kill: the streams end on their own */
          },
          wait: () => Promise.resolve(exitCode),
        }),
      }),
      [seatEntry("claude-x", "anthropic"), seatEntry("gpt-x", "openai"), seatEntry("mai-x", "microsoft")],
    );
  }

  it("records the conversation id and that the spend is not visible here", async () => {
    configOnDisk();
    installFakeSeat(SEAT_ANSWER);
    const result = await route("do a thing", { role: "generator", transport: "copilot-cli", sessionNumber: 3 });
    assert.equal(result.content, "seat answer");
    assert.equal(result.transport, "copilot-cli");
    assert.equal(result.transport_session_id, "conv-42");
    // No prefer entry names a seat id, so the catalog order stands.
    assert.equal(result.model_name, "claude-x");
    const [row] = metricRows();
    assert.equal(row?.["billed_usage_unavailable"], true);
    assert.equal(row?.["transport_session_id"], "conv-42");
    assert.equal(row?.["session_number"], 3);
  });

  it("budgets a seat model's prompt against its provider's window", async () => {
    // Every seat model used to get the 200,000 fallback, so switching the
    // reviewer to a vendor with a larger window changed nothing.
    configOnDisk(makeConfig({ roles: { generator: { prefer: ["gpt-x"] } } }));
    installFakeSeat(SEAT_ANSWER);
    await assert.rejects(
      () => route("x".repeat(272000 * 4), { role: "generator", transport: "copilot-cli" }),
      /input budget of 217600 tokens/,
    );
  });

  it("holds a Microsoft model to the window the shipped configuration states, not the default", async () => {
    const shipped = parse(readFileSync(join(ASSET_DIR, "router-config.yaml"), "utf8")) as Record<string, unknown>;
    configOnDisk(
      makeConfig({
        provider_defaults: shipped["provider_defaults"],
        roles: { generator: { prefer: ["mai-x"] } },
      }),
    );
    installFakeSeat(SEAT_ANSWER);
    await assert.rejects(
      () => route("x".repeat(922_000 * 4), { role: "generator", transport: "copilot-cli" }),
      /input budget of 737600 tokens/,
    );
  });

  it("raises a dispatch failure rather than returning empty content", async () => {
    configOnDisk();
    installFakeSeat("not json at all\n");
    await assert.rejects(() => route("x", { role: "generator", transport: "copilot-cli" }), /generic-unknown/);
  });

  it("says the exit code and the end of standard output when a failed dispatch wrote no error output", async () => {
    // Issue 19: three failures each read `generic-unknown ()`, and a session
    // waited half an hour on them.
    configOnDisk();
    installFakeSeat("model gpt-x is not available on this seat\n", 6);
    await assert.rejects(
      () => route("x", { role: "generator", transport: "copilot-cli" }),
      (error: Error) => {
        assert.match(error.message, /generic-unknown \(exit 6: model gpt-x is not available on this seat\)/);
        assert.ok(!error.message.includes("()"), error.message);
        return true;
      },
    );
  });

  it("stops on a catalog this machine has not read instead of falling back to the API", async () => {
    // The alternative that looks harmless is the worst option available: it
    // would put a cross-provider verification on the provider the operator
    // was routing away from, and nothing downstream could tell. The message
    // names the command that rebuilds the file, because an operator told a
    // file is wrong and handed no verb edits the file.
    configOnDisk();
    await assert.rejects(
      () => route("say hi", { role: "generator", transport: "copilot-cli" }),
      /catalog holds nothing for it/,
    );
  });
});
