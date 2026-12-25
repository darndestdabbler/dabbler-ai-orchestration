// The two verbs that read what `configure` writes.
//
// `options` answers "what could I put here" with local availability on each
// choice; `explain` answers "why is it this" by naming the layer that
// decided. Both render one reading, so what the pane shows and what a
// terminal prints cannot come apart.

import assert from "node:assert/strict";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { SOURCE_API, TRANSPORT_API, writeBlock, type CatalogModel } from "../src/catalog.ts";
import { configurationVerb, renderExplain } from "../src/cli/configuration.ts";
import { configure } from "../src/cli/configure.ts";
import { currentCredentialsPath, setCredentialsPath } from "../src/credentials.ts";
import { configurationNode } from "../src/projection.ts";
import { explainAuthoringModel, loadConfig, resetProjectRootCache } from "../src/config.ts";
import { readPreferences, writePreferences } from "../src/preferences.ts";
import { ROLE_AUXILIARY_REVIEWER } from "../src/selection.ts";
import {
  SETTING_AUTHORING_MODEL,
  SETTING_ENGINE,
  SETTING_MECHANIC,
  SETTING_MECHANIC_MODEL,
  SETTING_REVIEWER_MODEL,
  SETTING_CREDENTIAL_ANTHROPIC,
  SETTING_CREDENTIAL_OPENAI,
  SETTING_TRANSPORT,
  settingValue,
  writeSettings,
} from "../src/settings.ts";
import {
  configuredModelRefusal,
  reviewingVehicleRefusal,
  setSessionUseReading,
  start,
} from "../src/session.ts";
import { cleanRepoAnswers, gitAnswers, seed, tempDir } from "./support/answers.ts";
import { SESSION_USE_STAND_IN } from "./support/repo.ts";
import { capture } from "../src/output.ts";

// Back to the path the suite armed at load, never to null: the arming is
// what keeps every test in this worker off the operator's own store.
const ARMED_CREDENTIALS = currentCredentialsPath();

function node(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

const KEYS = [
  "DABBLER_ANTHROPIC_API_KEY",
  "DABBLER_OPENAI_API_KEY",
  "DABBLER_GEMINI_API_KEY",
] as const;

function catalogRow(id: string, provider: string): CatalogModel {
  return {
    id,
    provider,
    provider_source: "vendor-endpoint",
    display_name: id,
    enabled: true,
    price_category: null,
    cost: null,
    listed_at: "2026-09-11T00:00:00Z",
  };
}

/**
 * A checkout on the direct-API path with two models this machine can reach.
 *
 * Every input is arranged: the keys that decide reachability, the vehicle
 * (a file now, not a variable), and the catalog. A test that left any of
 * them to the machine would be reading the developer's own setup.
 */
function machine(): { root: string; restore: () => void } {
  const root = tempDir("configuration-verb-");
  const held = KEYS.map((name) => [name, process.env[name]] as const);
  for (const name of KEYS) process.env[name] = "k";
  const ungit = gitAnswers([
    [["rev-parse", "--show-toplevel"], { stdout: root.split("\\").join("/") }],
    // `configure` commits the settings file it writes; nothing to commit here.
    [["status", "--porcelain", "--", ".vscode/settings.json"], { stdout: "" }],
  ]);
  resetProjectRootCache();
  writeSettings(root, { [SETTING_TRANSPORT]: TRANSPORT_API });
  writePreferences({ engine: "claude-code" });
  writeBlock(TRANSPORT_API, {
    refreshed_at: "2026-09-11T00:00:00Z",
    source: SOURCE_API,
    scope: { providers: ["anthropic", "google", "openai"] },
    models: [catalogRow("claude-opus-5", "anthropic"), catalogRow("gpt-5.6-terra", "openai")],
    retired: [],
  });
  return {
    root,
    restore: () => {
      // Every default, not only the engine: a choice written to a checkout
      // seeds a machine that has none, and the next test's machine has none.
      writePreferences({ engine: "", transport: "", reviewerTransport: "", authoringModel: "" });
      for (const role of ["reviewer", "auxiliary-reviewer"]) writePreferences({ role, selected: "" });
      ungit();
      resetProjectRootCache();
      for (const [name, value] of held) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
    },
  };
}

describe("what may be chosen, and what decided what is", () => {
  it("offers each participant's choices with whether this machine can reach them", async () => {
    const { root, restore } = machine();
    try {
      const run = await capture(() => configurationVerb(["options", "--repo-root", root]));
      assert.equal(run.value, 0, run.stderr);
      // The vehicle this machine has, and the one it does not -- NAMED, with
      // the reason. A list that silently dropped it reads as a broken pane.
      assert.match(run.stdout, /Primary Reviewer/);
      assert.match(run.stdout, /\* api/);
      assert.match(run.stdout, /x offline — not reachable here/);
      // And the authoring list is the engine's: Claude Code runs Anthropic
      // models and nothing else, so the openai id is not on that row.
      const authoring = run.stdout.slice(0, run.stdout.indexOf("Primary Reviewer"));
      assert.match(authoring, /claude-opus-5/);
      assert.ok(!authoring.includes("gpt-5.6-terra"), authoring);
    } finally {
      restore();
    }
  });

  it("names the layer that decided each value, and the ones it shadows", async () => {
    const { root, restore } = machine();
    try {
      // Two layers naming a vehicle: the checkout's file decides and the
      // person's default is shadowed. A value alone cannot tell an operator
      // that the setting they are looking at is outranked by one above it.
      writePreferences({ transport: "offline" });
      const run = await capture(() => configurationVerb(["explain", "--repo-root", root]));
      assert.equal(run.value, 0, run.stderr);
      assert.match(run.stdout, /machine vehicle: api/);
      assert.match(run.stdout, /decides: \.vscode/);
      assert.match(run.stdout, /shadowed: preferences\.json = offline/);
    } finally {
      writePreferences({ transport: "" });
      restore();
    }
  });

  it("names the layer of the root it was ASKED about, not the one it is standing in", async () => {
    // Found by driving the walk. `configurationNode` read the machine
    // vehicle with no root, so it fell back to the cwd's repository -- and a
    // reading taken for repository B reported repository A's vehicle and
    // named A's layer as the one that decided. That is the verb whose whole
    // job is answering "why is it this".
    const { root, restore } = machine();
    const elsewhere = tempDir("configuration-elsewhere-");
    try {
      // A second checkout, naming the other vehicle, asked about from here.
      writeSettings(elsewhere, { [SETTING_TRANSPORT]: "offline" });
      const reading = node(configurationNode(elsewhere)["transport"]);
      assert.equal(reading["effective"], "offline");
      assert.match(String(reading["decidedBy"]), /settings\.json/);
      // And this checkout still reads as its own.
      assert.equal(node(configurationNode(root)["transport"])["effective"], TRANSPORT_API);
    } finally {
      restore();
    }
  });

  it("says the authoring model was chosen, rather than that nobody chose one", async () => {
    // Two false sentences on one line, found by driving the walk: the
    // authoring role carries no `selected` and has no preference order, so
    // reading the reviewing roles' fields for it printed "nobody chose one"
    // beside the model the operator had just chosen.
    const { root, restore } = machine();
    try {
      configure({ repoRoot: root, authoringModel: "claude-opus-5" });
      const run = await capture(() => configurationVerb(["explain", "--repo-root", root]));
      assert.equal(run.value, 0, run.stderr);
      const line = run.stdout
        .split("\n")
        .find((row) => row.startsWith("Authoring AI model:")) as string;
      assert.match(line, /claude-opus-5/);
      assert.doesNotMatch(line, /nobody chose one/);
      assert.match(line, /you chose it/);
    } finally {
      writeSettings(root, { [SETTING_AUTHORING_MODEL]: "" });
      restore();
    }
  });

  it("names the author's effort and context size with the layer that decided each, and what is left out", async () => {
    const { root, restore } = machine();
    try {
      writeSettings(root, {
        "dabbler.engine": "claude-code",
        "dabbler.authoringEffort": "xhigh",
        "dabbler.authoringContextSize": "long_context",
      });
      const explained = await capture(() => configurationVerb(["explain", "--repo-root", root]));
      assert.equal(explained.value, 0, explained.stderr);
      assert.match(explained.stdout, /^Authoring AI effort: xhigh \(decided by .*dabbler\.authoringEffort/m);
      assert.match(explained.stdout, /^Authoring AI context size: long_context [^]*?^ {2}left out of the launch: /m);
      const options = await capture(() => configurationVerb(["options", "--repo-root", root]));
      assert.match(options.stdout, /^ {2}\* xhigh — .*cost more/m);
    } finally {
      writeSettings(root, { "dabbler.engine": "", "dabbler.authoringEffort": "", "dabbler.authoringContextSize": "" });
      restore();
    }
  });

  it("names the Mechanic and its model with the layer that decided each, the authoring model where none is named", async () => {
    const { root, restore } = machine();
    try {
      writeSettings(root, { [SETTING_AUTHORING_MODEL]: "claude-opus-5" });
      const unset = await capture(() => configurationVerb(["explain", "--repo-root", root]));
      assert.equal(unset.value, 0, unset.stderr);
      assert.match(unset.stdout, /^Mechanic: off \(decided by the built-in default\)/m);
      assert.match(unset.stdout, /^Mechanic Model: claude-opus-5 \(decided by .*dabbler\.authoringModel/m);

      writeSettings(root, { [SETTING_MECHANIC]: "attended", [SETTING_MECHANIC_MODEL]: "claude-fable-5-1" });
      const set = await capture(() => configurationVerb(["explain", "--repo-root", root]));
      assert.match(set.stdout, /^Mechanic: attended \(decided by .*dabbler\.mechanic\)/m);
      assert.match(set.stdout, /^Mechanic Model: claude-fable-5-1 \(decided by .*dabbler\.mechanicModel/m);
    } finally {
      writeSettings(root, { [SETTING_AUTHORING_MODEL]: "", [SETTING_MECHANIC]: "", [SETTING_MECHANIC_MODEL]: "" });
      restore();
    }
  });

  it("says a chosen model the vehicle in force does not list is not listed there, and keeps it", async () => {
    // Chosen under one vehicle, then the vehicle moved: "it is used" was
    // said of a model the next session or the first dispute will stop on.
    const { root, restore } = machine();
    try {
      writeSettings(root, { [SETTING_AUTHORING_MODEL]: "gpt-5.6-terra" });
      writePreferences({ role: ROLE_AUXILIARY_REVIEWER, selected: "gemini-3.8-flash" });
      const run = await capture(() => configurationVerb(["explain", "--repo-root", root]));
      assert.equal(run.value, 0, run.stderr);
      const line = (label: string): string =>
        run.stdout.split("\n").find((row) => row.startsWith(`${label} model:`)) as string;
      assert.match(line("Authoring AI"), /'gpt-5\.6-terra', which claude-code does not list/);
      assert.match(line("Auxiliary Reviewer"), /'gemini-3\.8-flash', which api does not list; the first dispute/);
      assert.doesNotMatch(line("Auxiliary Reviewer"), /it is used/);
      // A counterpart spelled the list's way is listed, not reported.
      writeSettings(root, { [SETTING_AUTHORING_MODEL]: "claude-opus.5" });
      const again = await capture(() => configurationVerb(["explain", "--repo-root", root]));
      const authoring = again.stdout.split("\n").find((row) => row.startsWith("Authoring AI model:")) as string;
      assert.doesNotMatch(authoring, /does not list/);
    } finally {
      writePreferences({ role: ROLE_AUXILIARY_REVIEWER, selected: "" });
      writeSettings(root, { [SETTING_AUTHORING_MODEL]: "" });
      restore();
    }
  });

  it("refuses an unknown subcommand rather than guessing one", async () => {
    const run = await capture(() => configurationVerb(["explainn"]));
    assert.equal(run.value, 2);
    assert.match(run.stderr, /unknown command/);
  });

  it("counts the engines a machine has when none is chosen, rather than saying none is installed", () => {
    // The walk's two-CLI machine: the pane read "2 installed, none chosen"
    // while this line read "none installed" beside a reason naming both.
    const rendered = renderExplain({
      engines: {
        chosen: null,
        reason: "`claude` and `copilot` are on PATH, so which one runs a session is a choice rather than a default.",
        installed: [
          { engine: "claude-code", program: "claude", path: "C:/bin/claude.exe" },
          { engine: "copilot", program: "copilot", path: "C:/bin/copilot.exe" },
          { engine: "codex", program: "codex", path: null },
        ],
      },
    });
    const line = rendered.split("\n").find((row) => row.startsWith("engine:")) as string;
    assert.match(line, /^engine: 2 installed, none chosen — /);
  });
});

describe("the authoring model an operator may name", () => {
  it("accepts one this engine could author with and writes it to the checkout", () => {
    const { root, restore } = machine();
    try {
      const outcome = configure({ repoRoot: root, authoringModel: "claude-opus-5" });
      assert.equal(outcome.refusal, null);
      assert.ok(
        outcome.changed.some((line) => line.includes("claude-opus-5")),
        outcome.changed.join(" | "),
      );
      assert.match(String(outcome.path), /settings\.json/);
    } finally {
      restore();
    }
  });

  it("is what the reading reports for the next session, so the write is consumed", () => {
    // A setting no reader consumes is a control that reports success and
    // changes nothing, which is the failure this whole block exists to
    // delete. The row REPORTS while a session in flight declared a model --
    // the ledger already carries that and nothing may override it -- and
    // otherwise shows what this checkout chose for the next one.
    const { root, restore } = machine();
    try {
      const before = node(configurationNode(root)["authoring"]);
      assert.equal(node(before["chosen"])["model"], undefined);
      assert.equal(before["declaredAtStart"], false);
      configure({ repoRoot: root, authoringModel: "claude-opus-5" });
      const after = node(configurationNode(root)["authoring"]);
      assert.equal(node(after["chosen"])["model"], "claude-opus-5");
      assert.equal(after["declaredAtStart"], false, "nothing declared it at a start");
    } finally {
      restore();
    }
  });

  it("refuses one the engine's own list does not offer, and says what it offers", () => {
    // The offer and the acceptance are one list. A verb that checked the
    // whole transport instead would accept a model the launch then refuses,
    // which is session 156's first defect in the other direction.
    const { root, restore } = machine();
    try {
      const outcome = configure({ repoRoot: root, authoringModel: "gpt-5.6-terra" });
      assert.match(String(outcome.refusal), /gpt-5\.6-terra/);
      assert.match(String(outcome.refusal), /claude-opus-5/);
      assert.deepEqual(outcome.changed, []);
    } finally {
      restore();
    }
  });
});

describe("the start boundary, over a configuration that was typed into", () => {
  // `dabbler configuration options` filters a list and enforces nothing, and
  // both files a choice lives in are text. So the boundary before anything
  // is billed asks once more -- through the same reading every surface uses,
  // because a second copy of the rule is what would let the pane offer a
  // choice the start then refused.

  it("refuses an authoring model the engine's own list does not name", () => {
    const { root, restore } = machine();
    try {
      // Hand-written, exactly as an operator editing the file would leave
      // it: `configure` would have refused this, and nothing makes an
      // operator go through `configure`.
      writeSettings(root, { [SETTING_AUTHORING_MODEL]: "gpt-5.6-terra" });
      const refusal = configuredModelRefusal(root, "gpt-5.6-terra", "claude-code");
      assert.match(String(refusal), /authoring model/);
      assert.match(String(refusal), /gpt-5\.6-terra/);
      // What it offers instead, which file chose it, and the command that
      // changes it: the three things session 147 said a stop has to carry.
      assert.match(String(refusal), /claude-opus-5/);
      assert.match(String(refusal), /settings\.json/);
      assert.match(String(refusal), /dabbler configure --authoring-model/);
      // And nothing was billed, said in the refusal itself.
      assert.match(String(refusal), /nothing was billed/);
    } finally {
      writeSettings(root, { [SETTING_AUTHORING_MODEL]: "" });
      restore();
    }
  });

  it("lets through a model the engine's list does name, and a machine that chose nothing", () => {
    const { root, restore } = machine();
    try {
      assert.equal(configuredModelRefusal(root, "claude-opus-5", "claude-code"), null);
      // A name the CLI always takes is not an enumerated id, and is not refused for it.
      assert.equal(configuredModelRefusal(root, "sonnet", "claude-code"), null);
      // A first-run machine is not refused: refusing it would refuse the
      // setup that fixes it.
      assert.equal(configuredModelRefusal(root, null, "claude-code"), null);
    } finally {
      restore();
    }
  });

  it("refuses a reviewing model this machine's reviewing vehicle does not list", () => {
    const { root, restore } = machine();
    try {
      // Written straight into the preferences, which is the file a person
      // edits when a pane will not offer what they want.
      writePreferences({ role: "reviewer", selected: "not-a-model-here" });
      const refusal = configuredModelRefusal(root, "claude-opus-5", "claude-code");
      assert.match(String(refusal), /Primary Reviewer/);
      assert.match(String(refusal), /not-a-model-here/);
      assert.match(String(refusal), /preferences\.json/);
      assert.match(String(refusal), /dabbler configure --reviewer-model/);
    } finally {
      writePreferences({ role: "reviewer", selected: "" });
      restore();
    }
  });

  it("is reported by `configure` before a start meets it, and fixing it is the same call", () => {
    // A catalog moves under a stored choice -- the sample's auxiliary model
    // was a name its vendor stopped serving -- and the first `session start`
    // was where the operator learned it. The verb that changes the choice
    // says so, with the same sentence, whatever else the call set.
    const { root, restore } = machine();
    try {
      writePreferences({ role: "reviewer", selected: "gemini-flash-latest" });
      const outcome = configure({ repoRoot: root, engine: "claude-code" });
      assert.equal(outcome.refusal, null);
      assert.match(String(outcome.stale), /Primary Reviewer/);
      assert.match(String(outcome.stale), /gemini-flash-latest/);
      assert.match(String(outcome.stale), /dabbler configure --reviewer-model/);
      // Read after the write: the call that fixes it reports nothing.
      assert.equal(configure({ repoRoot: root, reviewerModel: "gpt-5.6-terra" }).stale, null);
    } finally {
      writePreferences({ role: "reviewer", selected: "" });
      restore();
    }
  });

  it("accepts a reviewer from today's authoring vendor, and warns once naming the conflict", () => {
    // Review is cross-vendor (D281), but the author is chosen at each Start:
    // `configure` says so and writes the choice rather than gating it.
    const { root, restore } = machine();
    try {
      const same = configure({ repoRoot: root, reviewerModel: "claude-opus-5" });
      assert.equal(same.refusal, null);
      assert.equal(same.warnings.length, 1);
      assert.match(String(same.warnings[0]), /claude-opus-5/);
      assert.match(String(same.warnings[0]), /not usable while authoring is/);
      assert.deepEqual(configure({ repoRoot: root, reviewerModel: "gpt-5.6-terra" }).warnings, []);
    } finally {
      writePreferences({ role: "reviewer", selected: "" });
      restore();
    }
  });

  it("refuses a reviewer that is the author, through the rule the reading already applies", () => {
    // The one rule, and it is NOT restated at the boundary: `roleNode` keeps
    // the author out of the candidates, so a selection equal to the author
    // simply is not among them and lands with the rest. A second copy here
    // could disagree with the list the pane offered.
    const { root, restore } = machine();
    try {
      writeSettings(root, { [SETTING_AUTHORING_MODEL]: "claude-opus-5" });
      writePreferences({ role: "reviewer", selected: "claude-opus-5" });
      const refusal = configuredModelRefusal(root, "claude-opus-5", "claude-code");
      assert.match(String(refusal), /Primary Reviewer/);
      assert.match(String(refusal), /claude-opus-5/);
    } finally {
      writePreferences({ role: "reviewer", selected: "" });
      writeSettings(root, { [SETTING_AUTHORING_MODEL]: "" });
      restore();
    }
  });

  it("is WIRED into `session start`, and refuses there before a session exists", async () => {
    // A control that is written and not wired is the shape this whole block
    // of sessions exists to delete, so the rule is proved where it is spent
    // rather than only where it is stated.
    const { root, restore } = machine();
    try {
      seed(root, {
        "docs/sessions/session-plan.md":
          "### Session 1 of 1: First things\n1. Register.\n2. Build it.\n",
      });
      writeSettings(root, { [SETTING_AUTHORING_MODEL]: "gpt-5.6-terra" });
      const started = await capture(() =>
        Promise.resolve(
          start(join(root, "docs", "sessions"), {
            engine: "claude-code",
            provider: "anthropic",
          }),
        ),
      );
      assert.notEqual(started.value, 0);
      assert.match(started.stderr, /start: refused/);
      assert.match(started.stderr, /gpt-5\.6-terra/);
      // And nothing was registered: the refusal is BEFORE the session exists.
      assert.equal(existsSync(join(root, "docs", "sessions", "sessions.json")), false);
    } finally {
      writeSettings(root, { [SETTING_AUTHORING_MODEL]: "" });
      restore();
    }
  });

  it("measures the reviewers against the model THIS CALL names, not the one on disk", () => {
    // Round 1's second blocking finding. A `--model` typed at `session start`
    // is the author of the session about to begin, and nothing on disk says
    // so until it has been registered -- so the reviewing roles were being
    // resolved against whatever the checkout had configured, and the one rule
    // a reviewer is held to was applied against the wrong author.
    const { root, restore } = machine();
    try {
      // The operator has chosen the openai model to review with.
      writePreferences({ role: "reviewer", selected: "gpt-5.6-terra" });
      // And this call names that same model as the AUTHOR.
      const refusal = configuredModelRefusal(root, "gpt-5.6-terra", "copilot");
      assert.match(String(refusal), /Primary Reviewer/);
      assert.match(String(refusal), /gpt-5\.6-terra/);
      // A different author leaves the same selection perfectly good.
      assert.equal(configuredModelRefusal(root, "claude-opus-5", "copilot"), null);
    } finally {
      writePreferences({ role: "reviewer", selected: "" });
      restore();
    }
  });

  it("never refuses over the alias floor, which is a reading that says it does not know", () => {
    // Where nothing could be enumerated for an engine the list is the CLI's
    // own always-accepted aliases -- three names so the pane is not empty,
    // on a machine that by definition does not know what its CLI accepts.
    // Holding a choice to that list would refuse every operator whose
    // machine cannot enumerate, which is an ordinary machine.
    const { root, restore } = machine();
    try {
      // No provider key resolves, so the Anthropic block cannot be read and
      // Claude Code's list falls to the floor.
      const held = KEYS.map((name) => [name, process.env[name]] as const);
      for (const name of KEYS) delete process.env[name];
      try {
        const authoring = node(
          node(configurationNode(root, { engine: "claude-code" }))["authoring"],
        );
        assert.deepEqual(
          (authoring["candidates"] as { model: string }[]).map((row) => row.model).sort(),
          ["haiku", "opus", "sonnet"],
        );
        assert.equal(configuredModelRefusal(root, "claude-opus-5-20260901", "claude-code"), null);
      } finally {
        for (const [name, value] of held) {
          if (value === undefined) delete process.env[name];
          else process.env[name] = value;
        }
      }
    } finally {
      restore();
    }
  });
});

describe("a choice kept as this person's rather than this checkout's", () => {
  // The difference is who else gets it. `.vscode/settings.json` is committed
  // and reaches everyone who clones; `preferences.json` is on this machine
  // and travels nowhere. A right-click that published a personal preference
  // into somebody else's repository would be a control doing more than it
  // said.

  it("writes the vehicle and the authoring model to the preferences, not the checkout", () => {
    const { root, restore } = machine();
    try {
      const outcome = configure({
        repoRoot: root,
        reviewerTransport: TRANSPORT_API,
        authoringModel: "claude-opus-5",
        mine: true,
      });
      assert.equal(outcome.refusal, null);
      // Nothing was written to the checkout at all -- not the file, not a key.
      assert.equal(outcome.path, null);
      assert.ok(
        outcome.changed.every((line) => line.includes("preferences.json")),
        outcome.changed.join(" | "),
      );
      const held = readPreferences();
      assert.equal(held.reviewer_transport, TRANSPORT_API);
      assert.equal(held.authoring_model, "claude-opus-5");
    } finally {
      writePreferences({ reviewerTransport: "", authoringModel: "" });
      restore();
    }
  });

  it("holds a personal default to the same checks, and refuses before it writes", () => {
    // The checks are identical either way; only where the value lands
    // changes. A `--mine` that skipped them would be a second door into the
    // same file with a different rule behind it.
    const { root, restore } = machine();
    try {
      const outcome = configure({
        repoRoot: root,
        authoringModel: "gpt-5.6-terra",
        mine: true,
      });
      assert.match(String(outcome.refusal), /gpt-5\.6-terra/);
      assert.equal(readPreferences().authoring_model, undefined);
    } finally {
      restore();
    }
  });

  it("is outranked by this checkout's own setting, which is what makes it a default", () => {
    const { root, restore } = machine();
    try {
      configure({ repoRoot: root, authoringModel: "claude-opus-5", mine: true });
      writeSettings(root, { [SETTING_AUTHORING_MODEL]: "gpt-5.6-terra" });
      // The committed setting decides; the personal default applies wherever
      // a checkout names none. Both are visible, which is the whole reason
      // the resolution order is a list of layers rather than one value.
      const reading = explainAuthoringModel(null, root);
      assert.equal(reading.transport, "gpt-5.6-terra");
      assert.match(String(reading.decidedBy), /settings\.json/);
      assert.equal(reading.layers.length, 2);
      assert.equal(reading.layers[1]?.value, "claude-opus-5");
    } finally {
      writeSettings(root, { [SETTING_AUTHORING_MODEL]: "" });
      writePreferences({ authoringModel: "" });
      restore();
    }
  });
});

describe("whose a choice is, as the configuration and `explain` say it", () => {
  it("names this checkout where it chose, the machine's default it shadows, and the default alone elsewhere", () => {
    // A person with two windows open has to be able to see which of the two
    // they are looking at: a value alone cannot say that.
    const { root, restore } = machine();
    try {
      writePreferences({ role: "reviewer", selected: "claude-opus-5" });
      const elsewhere = node(configurationNode(root)["primaryReviewer"]);
      assert.match(String(elsewhere["selectedBy"]), /preferences\.json/);

      writeSettings(root, { [SETTING_REVIEWER_MODEL]: "gpt-5.6-terra", [SETTING_ENGINE]: "copilot" });
      const configuration = configurationNode(root);
      const here = node(configuration["primaryReviewer"]);
      assert.equal(here["selected"], "gpt-5.6-terra");
      assert.match(String(here["selectedBy"]), /settings\.json/);
      // The engine is read the same way, and the machine's `claude-code` is shadowed.
      assert.equal(node(configuration["engines"])["chosen"], "copilot");
      assert.match(String(node(configuration["engines"])["decidedBy"]), /settings\.json/);

      // One closed word beside each sentence, under ONE name, for EVERY
      // choice -- `checkout`, `machine`, `shipped` or `default` and no fifth --
      // so a surface can behave differently for this repository's choice and
      // this machine's default without reading a sentence for a word.
      assert.equal(elsewhere["decidedLayer"], "machine");
      assert.equal(here["decidedLayer"], "checkout");
      assert.equal(node(configuration["engines"])["decidedLayer"], "checkout");
      assert.equal(node(configuration["auxiliaryReviewer"])["decidedLayer"], "default");
      assert.equal(node(configuration["transport"])["decidedLayer"], "checkout");
      assert.equal(node(node(configuration["primaryReviewer"])["vehicle"])["decidedLayer"], "checkout");
      // The authoring model too: nobody's, then the machine's beside the
      // machine's engine and not beside this checkout's own, then this checkout's.
      assert.equal(node(configuration["authoring"])["decidedLayer"], "default");
      writePreferences({ authoringModel: "claude-opus-5" });
      assert.equal(node(configurationNode(root)["authoring"])["decidedLayer"], "default");
      assert.equal(node(configurationNode(root, { engine: "claude-code" })["authoring"])["decidedLayer"], "machine");
      writeSettings(root, { [SETTING_AUTHORING_MODEL]: "claude-opus-5" });
      const authoring = node(configurationNode(root)["authoring"]);
      assert.equal(authoring["decidedLayer"], "checkout");
      assert.match(String(authoring["selectedBy"]), /settings\.json/);

      const said = renderExplain(configuration);
      assert.match(said, /decides: .*settings\.json.*= gpt-5\.6-terra/);
      assert.match(said, /shadowed: .*preferences\.json.*= claude-opus-5/);
      assert.match(said, /shadowed: .*preferences\.json.*= claude-code/);
    } finally {
      writeSettings(root, { [SETTING_REVIEWER_MODEL]: "", [SETTING_ENGINE]: "", [SETTING_AUTHORING_MODEL]: "" });
      restore();
    }
  });
});

describe("which credential a solution uses", () => {
  // A NAME in the committed settings and the value in this machine's own
  // store. The write does not ask whether this machine holds one, because a
  // repository is configured for the people who will clone it; the stop is
  // at use, where the key is actually needed.

  it("writes a name to the checkout, says the machine has none, and refuses an unknown provider", () => {
    const { root, restore } = machine();
    try {
      const outcome = configure({ repoRoot: root, credential: "openai=client-a" });
      assert.equal(outcome.refusal, null);
      assert.equal(settingValue(root, SETTING_CREDENTIAL_OPENAI), "client-a");
      // Written, and said plainly: the setting is right and this machine is
      // not ready, which are two different facts.
      assert.ok(
        outcome.changed.some((line) => /holds no credential called 'client-a'/.test(line)),
        outcome.changed.join(" | "),
      );

      // A key pasted where a name goes is refused, not written: the file it
      // would land in is committed, and the refusal does not echo it back
      // into a scrollback either.
      const key = "sk-ant-api03-159-DoNotEcho-7f3a9c2e";
      const pasted = configure({ repoRoot: root, credential: `openai=${key}` });
      assert.match(String(pasted.refusal), /looks like a KEY/);
      assert.ok(!String(pasted.refusal).includes(key), String(pasted.refusal));
      assert.equal(settingValue(root, SETTING_CREDENTIAL_OPENAI), "client-a");

      const unknown = configure({ repoRoot: root, credential: "acme=client-a" });
      assert.match(String(unknown.refusal), /not a provider this distribution reaches/);
      const malformed = configure({ repoRoot: root, credential: "openai" });
      assert.match(String(malformed.refusal), /PROVIDER=NAME/);
    } finally {
      writeSettings(root, { [SETTING_CREDENTIAL_OPENAI]: "" });
      restore();
    }
  });

  it("says which credential, from which layer, and never anything that could be a key", async () => {
    const { root, restore } = machine();
    const held = process.env["DABBLER_OPENAI_API_KEY"];
    try {
      writeSettings(root, { [SETTING_CREDENTIAL_OPENAI]: "client-a" });
      delete process.env["DABBLER_OPENAI_API_KEY"];
      resetProjectRootCache();
      const explained = await capture(() => configurationVerb(["explain", "--repo-root", root]));
      assert.match(explained.stdout, /openai key: the credential 'client-a'/);
      assert.match(explained.stdout, /settings\.json/);
      assert.match(explained.stdout, /DOES NOT HOLD IT/);
      // A provider that names no credential is supplied by its variable, the
      // floor beneath both references, and says so.
      assert.match(explained.stdout, /anthropic key: DABBLER_ANTHROPIC_API_KEY in this environment/);
      // Nothing in the rendering is the value or any part of one. The keys
      // this fixture sets are the single character 'k'; what must not appear
      // is any field that could carry a secret.
      assert.ok(!/\bk\b/.test(explained.stdout), explained.stdout);
    } finally {
      if (held === undefined) delete process.env["DABBLER_OPENAI_API_KEY"];
      else process.env["DABBLER_OPENAI_API_KEY"] = held;
      writeSettings(root, { [SETTING_CREDENTIAL_OPENAI]: "" });
      restore();
    }
  });

  it("reads the reference out of the checkout it was given, not out of git's answer", () => {
    // The walk found this one on its first reading: the stamp resolved the
    // checkout through `projectRoot`, which answers the GIT TOPLEVEL and
    // null outside a repository -- so a `dabbler.credentials.*` setting was
    // invisible in a directory git does not know, while the vehicle two
    // rows above was being rendered from the same file. Reading a settings
    // file has nothing to do with whether git knows about the directory.
    const root = tempDir("credential-root-");
    const elsewhere = tempDir("credential-elsewhere-");
    writeSettings(root, { [SETTING_CREDENTIAL_OPENAI]: "client-a" });
    // Git answers a DIFFERENT directory, which is the same shape as it
    // answering none at all.
    const ungit = gitAnswers([
      [["rev-parse", "--show-toplevel"], { stdout: elsewhere.split("\\").join("/") }],
    ]);
    resetProjectRootCache();
    try {
      const providers = node(loadConfig(undefined, root)["providers"]);
      assert.equal(node(providers["openai"])["credential_reference"], "client-a");
    } finally {
      ungit();
      resetProjectRootCache();
    }
  });

  it("names the provider it is not offering, instead of dropping its models silently", async () => {
    // A dangling reference took every one of that vendor's models off both
    // reviewing lists with nothing saying so -- the same defect the vehicle
    // rows carry `withheld` for, met again one layer along.
    const { root, restore } = machine();
    const held = process.env["DABBLER_OPENAI_API_KEY"];
    try {
      writeSettings(root, { [SETTING_CREDENTIAL_OPENAI]: "not-on-this-machine" });
      delete process.env["DABBLER_OPENAI_API_KEY"];
      resetProjectRootCache();
      const offered = await capture(() => configurationVerb(["options", "--repo-root", root]));
      assert.match(offered.stdout, /no openai model is listed/);
      assert.match(offered.stdout, /not-on-this-machine/);
    } finally {
      if (held === undefined) delete process.env["DABBLER_OPENAI_API_KEY"];
      else process.env["DABBLER_OPENAI_API_KEY"] = held;
      writeSettings(root, { [SETTING_CREDENTIAL_OPENAI]: "" });
      restore();
    }
  });

  it("refuses to name a credential that was stored for a different provider", () => {
    const { root, restore } = machine();
    const store = join(tempDir("credential-cross-"), "credentials.json");
    setCredentialsPath(store);
    writeFileSync(
      store,
      `${JSON.stringify({
        schema_version: 1,
        written_by: "a previous run",
        entries: {
          "the-anthropic-one": {
            provider: "anthropic",
            stored_at: "2026-09-12T00:00:00.000Z",
            sealed: "01000000d0",
          },
        },
      })}\n`,
      "utf8",
    );
    try {
      const outcome = configure({ repoRoot: root, credential: "openai=the-anthropic-one" });
      assert.match(String(outcome.refusal), /stored for anthropic/);
      assert.equal(settingValue(root, SETTING_CREDENTIAL_OPENAI), null);
    } finally {
      setCredentialsPath(ARMED_CREDENTIALS);
      restore();
    }
  });

  /** A `session start` in `root`, read through `reading` rather than the suite's stand-in. */
  async function startWith(
    root: string,
    reading: Parameters<typeof setSessionUseReading>[0],
  ): Promise<{ code: number; out: string; err: string }> {
    seed(root, {
      "docs/sessions/session-plan.md": "### Session 1 of 1: First things\n1. Register.\n2. Build it.\n",
    });
    resetProjectRootCache();
    setSessionUseReading(reading);
    const unanswer = cleanRepoAnswers(root);
    try {
      const started = await capture(() =>
        Promise.resolve(
          start(join(root, "docs", "sessions"), {
            engine: "claude-code",
            provider: "anthropic",
            refresh: async () => [],
          }),
        ),
      );
      return { code: started.value, out: started.stdout, err: started.stderr };
    } finally {
      unanswer();
      setSessionUseReading(SESSION_USE_STAND_IN);
    }
  }

  const reviewingOnly: Parameters<typeof setSessionUseReading>[0] = (config, checkout, _engine, provider) =>
    reviewingVehicleRefusal(config, checkout, provider);

  /** The `api` block the start's own refresh records for the keys a test left. */
  function keyedFor(providers: string[], models: CatalogModel[]): void {
    writeBlock(TRANSPORT_API, {
      refreshed_at: "2026-09-11T00:00:00Z",
      source: SOURCE_API,
      scope: { providers },
      models,
      retired: [],
    });
  }

  it("starts, saying nothing, over a reference that names nothing on a provider no role calls", async () => {
    // Claude Code authors through its own CLI and the reviewer is excluded
    // from the author's provider, so nothing in this session calls anthropic
    // on a key: its dangling reference is not this session's concern.
    const { root, restore } = machine();
    try {
      writeSettings(root, { [SETTING_CREDENTIAL_ANTHROPIC]: "client-a" });
      keyedFor(["google", "openai"], [catalogRow("gpt-5.6-terra", "openai")]);
      const started = await startWith(root, reviewingOnly);
      assert.equal(started.code, 0, started.err);
      assert.ok(!`${started.out}${started.err}`.includes("client-a"), started.err);
    } finally {
      writeSettings(root, { [SETTING_CREDENTIAL_ANTHROPIC]: "" });
      restore();
    }
  });

  it("refuses a start on the `api` reviewer with no key, naming both ways forward", async () => {
    // Found at the round it cost a session's authoring work; found here it
    // costs nothing.
    const { root, restore } = machine();
    try {
      for (const name of KEYS) delete process.env[name];
      keyedFor([], []);
      const refused = await startWith(root, reviewingOnly);
      assert.notEqual(refused.code, 0);
      assert.match(refused.err, /Primary Reviewer cannot be reached/);
      assert.match(refused.err, /dabbler auth set openai/);
      assert.match(refused.err, /dabbler configure --reviewer-transport/);
      assert.equal(existsSync(join(root, "docs", "sessions", "sessions.json")), false);
    } finally {
      restore();
    }
  });

  it("refuses a start whose only keyed provider is the author's own", async () => {
    const { root, restore } = machine();
    try {
      delete process.env["DABBLER_OPENAI_API_KEY"];
      delete process.env["DABBLER_GEMINI_API_KEY"];
      keyedFor(["anthropic"], [catalogRow("claude-opus-5", "anthropic")]);
      const refused = await startWith(root, reviewingOnly);
      assert.notEqual(refused.code, 0);
      assert.match(refused.err, /outside the author's provider \(anthropic\)/);
      assert.equal(existsSync(join(root, "docs", "sessions", "sessions.json")), false);
    } finally {
      restore();
    }
  });

  it("refuses a start over a key pasted into a setting for a provider no role calls", async () => {
    // The session would run; the key would be shared with everyone who clones.
    const { root, restore } = machine();
    const key = `sk-ant-${"x".repeat(40)}`;
    try {
      writeSettings(root, { [SETTING_CREDENTIAL_ANTHROPIC]: key });
      const refused = await startWith(root, null);
      assert.notEqual(refused.code, 0);
      assert.match(refused.err, /looks like a KEY/);
      assert.ok(!`${refused.out}${refused.err}`.includes(key), refused.err);
    } finally {
      writeSettings(root, { [SETTING_CREDENTIAL_ANTHROPIC]: "" });
      restore();
    }
  });
});
