// `dabbler configure`, judged the way the pane calls it: with `--repo-root`
// naming a checkout that is not the directory the call stands in.
//
// What the pane OFFERS is `configurationNode` for that checkout, and every
// offer must be accepted by `configure` for the same checkout. The sweep is
// kept as a test so a reading that drifts from its root fails here rather
// than at an operator's click.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  SOURCE_API,
  SOURCE_SEAT,
  TRANSPORT_API,
  TRANSPORT_SEAT,
  writeBlock,
  type CatalogModel,
} from "../src/catalog.ts";
import { configure } from "../src/cli/configure.ts";
import { resetProjectRootCache } from "../src/config.ts";
import { readPreferences, writePreferences } from "../src/preferences.ts";
import { configurationNode } from "../src/projection.ts";
import { ROLE_AUXILIARY_REVIEWER, ROLE_PRIMARY_REVIEWER } from "../src/selection.ts";
import {
  CONFIGURE_KEYS,
  SETTING_AUXILIARY_MODEL,
  SETTING_AUTHORING_MODEL,
  SETTING_ENGINE,
  SETTING_REVIEWER_MODEL,
  SETTING_REVIEWER_TRANSPORT,
  SETTING_TRANSPORT,
  readSettings,
  settingValue,
  writeSettings,
} from "../src/settings.ts";
import { setSeatIdentity } from "../src/transports/copilot.ts";
import { type AnswerRow, gitAnswers, seed, tempDir } from "./support/answers.ts";

const SEAT = { host: "https://github.com", login: "someone" };

const KEYS = [
  "DABBLER_ANTHROPIC_API_KEY",
  "DABBLER_OPENAI_API_KEY",
  "DABBLER_GEMINI_API_KEY",
] as const;

function row(id: string, provider: string): CatalogModel {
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

type Node = Record<string, unknown>;

function node(value: unknown): Node {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Node) : {};
}

function offeredIds(participant: unknown): string[] {
  const candidates = node(participant)["candidates"];
  return Array.isArray(candidates) ? candidates.map((candidate) => String(node(candidate)["model"])) : [];
}

/**
 * Both transports read, every key present, and the call standing in a
 * directory whose own settings name nothing -- so a reading that ignored the
 * named checkout would fall to the distribution's vehicle, which is exactly
 * what the pane met.
 */
function machine(): () => void {
  const held = KEYS.map((name) => [name, process.env[name]] as const);
  for (const name of KEYS) process.env[name] = "k";
  const elsewhere = tempDir("configure-elsewhere-");
  const ungit = gitAnswers([
    [["rev-parse", "--show-toplevel"], { stdout: elsewhere.split("\\").join("/") }],
  ]);
  resetProjectRootCache();
  setSeatIdentity(SEAT);
  writeBlock(TRANSPORT_SEAT, {
    refreshed_at: "2026-09-11T00:00:00Z",
    source: SOURCE_SEAT,
    scope: { seat_host: SEAT.host, seat_login: SEAT.login },
    models: [
      row("claude-haiku-4.5", "anthropic"),
      row("claude-opus-5", "anthropic"),
      row("gpt-5.6-sol", "openai"),
      row("gemini-3.1-pro-preview", "google"),
    ],
    retired: [],
  });
  writeBlock(TRANSPORT_API, {
    refreshed_at: "2026-09-11T00:00:00Z",
    source: SOURCE_API,
    scope: { providers: ["anthropic", "google", "openai"] },
    models: [
      row("claude-haiku-4-5-20251001", "anthropic"),
      row("claude-opus-5", "anthropic"),
      row("gpt-5.6-sol", "openai"),
      row("gemini-3.1-pro", "google"),
    ],
    retired: [],
  });
  return () => {
    clearSelections();
    writePreferences({ engine: "", transport: "", reviewerTransport: "", authoringModel: "", authoringEffort: "", authoringContextSize: "" });
    setSeatIdentity(null);
    ungit();
    resetProjectRootCache();
    for (const [name, value] of held) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  };
}

/** Nobody has selected a reviewer: not this machine, and not the checkout named. */
function clearSelections(root?: string): void {
  writePreferences({ role: ROLE_PRIMARY_REVIEWER, selected: "" });
  writePreferences({ role: ROLE_AUXILIARY_REVIEWER, selected: "" });
  if (root !== undefined) writeSettings(root, { [SETTING_REVIEWER_MODEL]: "", [SETTING_AUXILIARY_MODEL]: "" });
}

/**
 * `root` as a checkout on a branch with an upstream, holding the settings
 * file uncommitted and nothing else asked about; every git call is recorded.
 */
function checkout(root: string, first: readonly AnswerRow[] = []): { calls: string[][]; restore: () => void } {
  const calls: string[][] = [];
  const restore = gitAnswers([
    [(args) => { calls.push([...args]); return false; }, {}],
    ...first,
    [["rev-parse", "--show-toplevel"], { stdout: root.split("\\").join("/") }],
    [["status", "--porcelain", "--", ".vscode/settings.json"], { stdout: "?? .vscode/settings.json" }],
    [["add"], {}],
    [["commit"], {}],
    [["rev-parse", "--abbrev-ref"], { stdout: "origin/main" }],
    [["push"], {}],
    [() => true, { code: 128, stderr: "not a git repository" }],
  ]);
  resetProjectRootCache();
  return { calls, restore: () => { restore(); resetProjectRootCache(); } };
}

describe("configure, called for a checkout it is not standing in", () => {
  it("accepts every model the configuration offers that checkout, for every role and vehicle", () => {
    const restore = machine();
    try {
      let picks = 0;
      for (const engine of ["claude-code", "copilot"]) {
        for (const vehicle of [TRANSPORT_API, TRANSPORT_SEAT]) {
          for (const reviewing of [null, TRANSPORT_API, TRANSPORT_SEAT]) {
            const root = tempDir("configure-sweep-");
            writePreferences({ engine });
            writeSettings(root, {
              [SETTING_TRANSPORT]: vehicle,
              ...(reviewing === null ? {} : { [SETTING_REVIEWER_TRANSPORT]: reviewing }),
            });
            const configuration = configurationNode(root);
            const where = `${engine} on ${vehicle}, reviewing ${reviewing ?? "unset"}`;
            const flags = [
              ["authoring", "authoringModel"],
              ["primaryReviewer", "reviewerModel"],
              ["auxiliaryReviewer", "auxiliaryModel"],
            ] as const;
            for (const [participant, flag] of flags) {
              const offered = offeredIds(configuration[participant]);
              assert.ok(offered.length > 0, `${where}: ${participant} offers nothing`);
              for (const model of offered) {
                clearSelections(root);
                const outcome = configure({ repoRoot: root, [flag]: model });
                assert.equal(outcome.refusal, null, `${where}: ${participant} '${model}'`);
                picks += 1;
              }
            }
          }
        }
      }
      assert.ok(picks > 0);
    } finally {
      restore();
    }
  });

  it("refuses a model only the seat lists in a checkout that reviews on api, and names api", () => {
    const restore = machine();
    try {
      const root = tempDir("configure-api-");
      writePreferences({ engine: "claude-code" });
      writeSettings(root, { [SETTING_TRANSPORT]: TRANSPORT_API });
      const outcome = configure({ repoRoot: root, reviewerModel: "claude-haiku-4.5" });
      assert.match(String(outcome.refusal), /the api transport/);
      assert.deepEqual(outcome.changed, []);
    } finally {
      restore();
    }
  });
});

describe("where a choice made with configure is kept", () => {
  // Two windows on two repositories: a reviewer changed in one changed in the
  // other, because it was kept on the machine and nowhere else.
  it("is the checkout's own, and also the machine's default only where the machine had none", () => {
    const restore = machine();
    try {
      const first = tempDir("configure-first-");
      const second = tempDir("configure-second-");
      for (const root of [first, second]) writeSettings(root, { [SETTING_TRANSPORT]: TRANSPORT_API });

      // The first repository a person configures is how a machine gets defaults.
      const seeded = configure({ repoRoot: first, engine: "claude-code", reviewerModel: "gpt-5.6-sol" });
      assert.equal(seeded.refusal, null);
      assert.equal(settingValue(first, SETTING_ENGINE), "claude-code");
      assert.equal(settingValue(first, SETTING_REVIEWER_MODEL), "gpt-5.6-sol");
      assert.equal(readPreferences().engine, "claude-code");
      assert.equal(readPreferences().selected?.[ROLE_PRIMARY_REVIEWER], "gpt-5.6-sol");
      assert.ok(seeded.changed.some((line) => /this machine's default too/.test(line)), seeded.changed.join("\n"));

      // The second repository's own choice is its own: the first keeps its
      // reviewer, and the machine keeps the default it already had.
      const own = configure({ repoRoot: second, reviewerModel: "gemini-3.1-pro" });
      assert.equal(own.refusal, null);
      assert.equal(settingValue(second, SETTING_REVIEWER_MODEL), "gemini-3.1-pro");
      assert.equal(settingValue(first, SETTING_REVIEWER_MODEL), "gpt-5.6-sol");
      assert.equal(readPreferences().selected?.[ROLE_PRIMARY_REVIEWER], "gpt-5.6-sol");
      assert.ok(!own.changed.some((line) => /this machine's default too/.test(line)), own.changed.join("\n"));
    } finally {
      restore();
    }
  });

  it("makes an authoring model the machine's default only beside the engine that runs it", () => {
    // The operator's machine: Claude Code as its default engine, and then a
    // Copilot repository's model seeded beside it as its default model.
    const restore = machine();
    try {
      const copilot = tempDir("configure-other-engine-");
      const claude = tempDir("configure-same-engine-");
      writePreferences({ engine: "claude-code" });
      writeSettings(copilot, { [SETTING_TRANSPORT]: TRANSPORT_SEAT, [SETTING_ENGINE]: "copilot" });
      writeSettings(claude, { [SETTING_TRANSPORT]: TRANSPORT_API });

      const other = configure({ repoRoot: copilot, authoringModel: "gpt-5.6-sol" });
      assert.equal(other.refusal, null);
      assert.equal(settingValue(copilot, SETTING_AUTHORING_MODEL), "gpt-5.6-sol");
      assert.equal(readPreferences().authoring_model, undefined);
      assert.ok(other.changed.some((line) => /only beside the engine/.test(line)), other.changed.join("\n"));

      const same = configure({ repoRoot: claude, authoringModel: "claude-opus-5" });
      assert.equal(same.refusal, null);
      assert.equal(readPreferences().authoring_model, "claude-opus-5");
    } finally {
      restore();
    }
  });

  it("saves an authoring model with the engine in force where the checkout names none, and leaves a named engine alone", () => {
    // 2026-12-24: three repositories each held a model and no engine, and the
    // machine's default engine changed under all of them.
    const restore = machine();
    try {
      const bare = tempDir("configure-model-alone-");
      const own = tempDir("configure-model-beside-");
      writePreferences({ engine: "claude-code" });
      writeSettings(bare, { [SETTING_TRANSPORT]: TRANSPORT_API });
      writeSettings(own, { [SETTING_TRANSPORT]: TRANSPORT_SEAT, [SETTING_ENGINE]: "copilot" });

      const both = configure({ repoRoot: bare, authoringModel: "claude-opus-5" });
      assert.equal(both.refusal, null);
      assert.equal(settingValue(bare, SETTING_AUTHORING_MODEL), "claude-opus-5");
      assert.equal(settingValue(bare, SETTING_ENGINE), "claude-code");
      const said = both.changed.join("\n");
      assert.ok(said.includes(SETTING_ENGINE) && said.includes(SETTING_AUTHORING_MODEL), said);

      const beside = configure({ repoRoot: own, authoringModel: "gpt-5.6-sol" });
      assert.equal(beside.refusal, null);
      assert.equal(settingValue(own, SETTING_ENGINE), "copilot");
      assert.ok(!beside.changed.join("\n").includes(SETTING_ENGINE), beside.changed.join("\n"));
    } finally {
      restore();
    }
  });

  it("checks the author's model against the engine the same call names", () => {
    const restore = machine();
    try {
      for (const mine of [false, true]) {
        const where = mine ? "with --mine" : "for the checkout";
        const root = tempDir("configure-named-engine-");
        writeSettings(root, { [SETTING_TRANSPORT]: TRANSPORT_API });
        writePreferences({ engine: "claude-code", authoringModel: "" });
        const engine = (): string | null | undefined => (mine ? readPreferences().engine : settingValue(root, SETTING_ENGINE));
        const model = (): string | null | undefined =>
          mine ? readPreferences().authoring_model : settingValue(root, SETTING_AUTHORING_MODEL);

        // Only the seat lists it, and Claude Code is the engine in force.
        const saved = configure({ repoRoot: root, engine: "copilot", authoringModel: "gpt-5.6-sol", mine });
        assert.equal(saved.refusal, null, where);
        assert.equal(engine(), "copilot", where);
        assert.equal(model(), "gpt-5.6-sol", where);

        // Now Copilot is in force and still lists it; Claude Code does not.
        const refused = configure({ repoRoot: root, engine: "claude-code", authoringModel: "gpt-5.6-sol", mine });
        assert.match(String(refused.refusal), /not a model this engine's own list names/, where);
        assert.deepEqual(refused.changed, [], where);
        assert.equal(engine(), "copilot", where);
        assert.equal(model(), "gpt-5.6-sol", where);
      }
    } finally {
      restore();
    }
  });

  it("writes the author's effort and context size with their cost, and warns without refusing what is not taken", () => {
    const restore = machine();
    try {
      const root = tempDir("configure-dials-");
      writeSettings(root, { [SETTING_TRANSPORT]: TRANSPORT_API, [SETTING_ENGINE]: "claude-code" });

      const higher = configure({ repoRoot: root, authoringEffort: "High" });
      assert.equal(higher.refusal, null);
      assert.equal(settingValue(root, "dabbler.authoringEffort"), "high");
      assert.ok(higher.changed.some((line) => /'high'.*cost more/.test(line)), higher.changed.join("\n"));
      assert.deepEqual(higher.warnings, []);

      const window = configure({ repoRoot: root, authoringContextSize: "long_context" });
      assert.equal(window.refusal, null);
      assert.equal(settingValue(root, "dabbler.authoringContextSize"), "long_context");
      assert.match(window.warnings.join("\n"), /left out of the author's launch: Claude Code has no option/);

      const cleared = configure({ repoRoot: root, authoringEffort: "" });
      assert.equal(cleared.refusal, null);
      assert.equal(settingValue(root, "dabbler.authoringEffort"), null);
    } finally {
      restore();
    }
  });

  it("writes exactly the keys a digest of the tree leaves out", () => {
    const restore = machine();
    try {
      const root = tempDir("configure-every-key-");
      const choices = [
        { transport: TRANSPORT_API, reviewerTransport: TRANSPORT_API, engine: "claude-code" },
        { authoringModel: "claude-opus-5", reviewerModel: "gpt-5.6-sol", auxiliaryModel: "gemini-3.1-pro" },
        { authoringEffort: "high", authoringContextSize: "long_context" },
        ...["anthropic", "openai", "google"].map((provider) => ({ credential: `${provider}=client-a` })),
      ];
      for (const choice of choices) assert.equal(configure({ repoRoot: root, ...choice }).refusal, null);
      assert.deepEqual(Object.keys(readSettings(root).values).sort(), [...CONFIGURE_KEYS].sort());
    } finally {
      restore();
    }
  });

  // survsys's release stopped at publish over a settings file the pane had
  // written fifteen seconds before and nothing had committed.
  it("is committed and pushed as it is made, and nothing else the tree holds is", () => {
    const root = tempDir("configure-commit-");
    const { calls, restore } = checkout(root);
    try {
      const outcome = configure({ repoRoot: root, engine: "claude-code" });
      assert.equal(outcome.refusal, null);
      assert.ok(outcome.changed.includes(".vscode/settings.json is committed and pushed"), outcome.changed.join("\n"));
      const writes = calls.filter((args) => args[0] === "add" || args[0] === "commit");
      assert.deepEqual(writes.map((args) => args.slice(args.indexOf("--") + 1)), [
        [".vscode/settings.json"],
        [".vscode/settings.json"],
      ]);
      assert.ok(calls.some((args) => args[0] === "push"));
    } finally {
      restore();
      writePreferences({ engine: "" });
    }
  });

  it("is accounted for in the record before it is pushed, so no start lists it", () => {
    const root = tempDir("configure-accounted-");
    seed(root, { "docs/sessions/sessions.json": JSON.stringify({ schemaVersion: 5, sessions: [{ number: 1, title: "One", status: "not-started" }], outsideCommits: { lookedAt: "choice^", commits: [] } }) });
    const { calls, restore } = checkout(root, [
      [["rev-parse", "--verify", "-q", "HEAD^"], { stdout: "choice^" }],
      [["rev-parse", "--verify", "-q", "HEAD"], { stdout: "choice" }],
    ]);
    try {
      assert.equal(configure({ repoRoot: root, engine: "claude-code" }).refusal, null);
      assert.equal(JSON.parse(readFileSync(join(root, "docs", "sessions", "sessions.json"), "utf8")).outsideCommits.lookedAt, "choice");
      const wrote = calls.filter((args) => args[0] === "commit" || args[0] === "push").map((args) => args.at(-1));
      assert.deepEqual(wrote, [".vscode/settings.json", "docs/sessions/sessions.json", "push"]);
    } finally {
      restore();
      writePreferences({ engine: "" });
    }
  });

  it("is left for the land while a session is in flight, and says so", () => {
    const root = tempDir("configure-in-flight-");
    seed(root, {
      "docs/sessions/sessions.json": JSON.stringify({ sessions: [{ number: 7, status: "in-progress" }] }),
    });
    const { calls, restore } = checkout(root);
    try {
      const outcome = configure({ repoRoot: root, engine: "claude-code" });
      assert.equal(outcome.refusal, null);
      assert.ok(outcome.changed.some((line) => /left for session 7 to commit when it lands/.test(line)), outcome.changed.join("\n"));
      assert.ok(!calls.some((args) => ["add", "commit", "push"].includes(args[0] as string)));
    } finally {
      restore();
      writePreferences({ engine: "" });
    }
  });

  it("is the machine's default and nothing else with --mine, for every choice alike", () => {
    const restore = machine();
    try {
      const root = tempDir("configure-mine-");
      writeSettings(root, { [SETTING_TRANSPORT]: TRANSPORT_API });
      const kept = configure({ repoRoot: root, engine: "claude-code", reviewerModel: "gpt-5.6-sol", mine: true });
      assert.equal(kept.refusal, null);
      assert.equal(readPreferences().engine, "claude-code");
      assert.equal(readPreferences().selected?.[ROLE_PRIMARY_REVIEWER], "gpt-5.6-sol");
      // Nothing of it is this checkout's, so the next clone is told nothing.
      assert.equal(settingValue(root, SETTING_ENGINE), null);
      assert.equal(settingValue(root, SETTING_REVIEWER_MODEL), null);
    } finally {
      restore();
    }
  });
});

describe("configure --desktop-notices", () => {
  it("is this machine's and never the checkout's, and takes on or off alone", () => {
    const restore = machine();
    try {
      const root = tempDir("configure-notices-");
      assert.match(String(configure({ repoRoot: root, desktopNotices: "loud" }).refusal), /on or off/);
      const off = configure({ repoRoot: root, desktopNotices: "off" });
      assert.equal(off.refusal, null);
      assert.equal(off.path, null);
      assert.equal(readPreferences().desktop_notices, "off");
      // A choice beside it keeps it, and turning it on leaves nothing stored.
      writePreferences({ engine: "" });
      assert.equal(readPreferences().desktop_notices, "off");
      assert.equal(configure({ repoRoot: root, desktopNotices: "on" }).refusal, null);
      assert.equal(readPreferences().desktop_notices, undefined);
    } finally {
      restore();
    }
  });
});

describe("configure with no repository, before any folder is open", () => {
  it("writes the machine's default with --mine and nothing else, and refuses without it", () => {
    const restore = machine();
    try {
      const unscoped = configure({ repoRoot: null, engine: "copilot" });
      assert.match(String(unscoped.refusal), /needs one/);
      assert.equal(readPreferences().engine, undefined);

      const kept = configure({ repoRoot: null, engine: "claude-code", reviewerModel: "gpt-5.6-sol", mine: true });
      assert.equal(kept.refusal, null);
      assert.equal(kept.path, null);
      assert.equal(kept.stale, null);
      assert.equal(readPreferences().engine, "claude-code");
      assert.equal(readPreferences().selected?.[ROLE_PRIMARY_REVIEWER], "gpt-5.6-sol");
      assert.ok(kept.changed.every((line) => /preferences\.json|Primary Reviewer/.test(line)), kept.changed.join("\n"));
    } finally {
      restore();
    }
  });

  it("leaves a repository's own choice standing when the machine's default changes", () => {
    const restore = machine();
    try {
      const root = tempDir("configure-own-");
      writeSettings(root, { [SETTING_TRANSPORT]: TRANSPORT_API, [SETTING_ENGINE]: "copilot" });
      assert.equal(configure({ repoRoot: null, engine: "claude-code", mine: true }).refusal, null);
      assert.equal(node(configurationNode(root)["engines"])["chosen"], "copilot");
      assert.equal(node(configurationNode(null)["engines"])["chosen"], "claude-code");
    } finally {
      restore();
    }
  });
});
