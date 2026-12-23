// `dabbler configuration` -- what may be chosen, and what decided each
// value that is.
//
// **Two subcommands and no third.** `options` answers "what could I put
// here", and it carries LOCAL AVAILABILITY with each choice so there is no
// second command asking the same question a different way. `explain` answers
// "why is it this", by naming the layer that decided each value -- read off
// the layer list `explainTransport` already returns, so a value and its
// reason cannot come apart.
//
// **Neither reads anything twice.** Both render `configurationNode`, which
// is the one reading of what a session would be run with; a verb that folded
// the catalog and the preferences again would be a second implementation of
// it, and the two would disagree the first time one of them changed.
//
// **Nothing here writes, and nothing here reaches a vendor.** `configure`
// writes; a refresh is asked for. A verb that enumerated a vendor to answer
// "what could I choose" would charge a question for being asked.

import { resolve } from "node:path";

import { AUTHOR_DIALS, DIAL_WORDS, ENGINE_DEFAULT, dialCost, dialValues } from "../engines.ts";
import { authorDials, listedDials } from "../session.ts";
import { ConfigError, explainAuthorDial, explainMechanic, explainMechanicModel, type TransportReading } from "../config.ts";
import { repoRootFor } from "../journal.ts";
import { configurationNode } from "../projection.ts";
import { configurationContext, configurationView, settableRows, type ProjectionConfiguration } from "../views/configuration.ts";
import { workingDirectory } from "../workdir.ts";
import { writeErr, writeOut } from "./output.ts";

const EXIT_OK = 0;
const EXIT_USAGE = 2;

const COMMANDS = ["options", "explain"] as const;

function usage(): string {
  return [
    "usage: dabbler configuration [-h] {options,explain} [--repo-root PATH] [--json]",
    "",
    "what the next session may be run with, and what decided what it is",
    "",
    "commands:",
    "  options     every choice each participant could be given, with whether",
    "              this machine can actually reach it. A vehicle nothing here",
    "              can reach is listed with the reason and never silently",
    "              dropped, because a list that hid it reads as a broken pane",
    "  explain     each resolved value with the LAYER that decided it, in",
    "              precedence order: a typed flag, this checkout's",
    "              .vscode/settings.json, the user-level preferences.json, then",
    "              the configuration the distribution ships",
    "",
    "options:",
    "  --repo-root PATH  the repository; derived from the cwd when absent",
    "  --json            options only: each row that can be set, with its choices",
    "                    and the `dabbler configure` command each one runs, as",
    "                    `dabbler view configuration` carries them",
    "  -h, --help        show this message",
    "",
  ].join("\n");
}

type Node = Record<string, unknown>;

function node(value: unknown): Node {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Node)
    : {};
}

function rows(value: unknown): Node[] {
  return Array.isArray(value) ? (value as Node[]) : [];
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

/** The three participants, in the order the pane shows them. */
const PARTICIPANTS: ReadonlyArray<readonly [string, string]> = [
  ["authoring", "Authoring AI"],
  ["primaryReviewer", "Primary Reviewer"],
  ["auxiliaryReviewer", "Auxiliary Reviewer"],
];

/**
 * A selection the vehicle in force does not list, said as the stop it will
 * be -- or null. The selection is kept: a person changes it, nothing else.
 */
function notListed(participant: Node, key: string): string | null {
  const by = text(participant["notListedBy"]);
  if (by === null) return null;
  const model = text(participant["selected"]) ?? text(node(participant["chosen"])["model"]) ?? "";
  const stop =
    key === "auxiliaryReviewer" ? "the first dispute will stop on it" : "the next session will stop on it";
  return `you chose '${model}', which ${by} does not list; ${stop} until it is changed`;
}

/**
 * What each participant could be given, with what reaching it would take.
 *
 * Availability travels WITH each choice rather than in a separate listing,
 * because the two questions -- what exists and what works here -- are asked
 * together every time and answered from one reading.
 */
function renderOptions(configuration: Node): string {
  const lines: string[] = [];
  const unavailable = text(configuration["unavailable"]);
  if (unavailable !== null) {
    return `configuration: this configuration could not be read: ${unavailable}\n`;
  }
  for (const [key, label] of PARTICIPANTS) {
    const participant = node(configuration[key]);
    lines.push(`${label}`);
    const vehicle = node(participant["vehicle"]);
    const chosenVehicle = text(vehicle["chosen"]) ?? "nothing chosen";
    lines.push(`  vehicle: ${chosenVehicle}`);
    for (const option of rows(vehicle["options"])) {
      const id = text(option["id"]) ?? "";
      lines.push(`    ${id === chosenVehicle ? "*" : "-"} ${id} — ${text(option["means"]) ?? ""}`);
    }
    // Named, with the reason. "Not offered" with no reason is how an
    // operator comes to believe the pane is broken rather than honest.
    for (const held of rows(vehicle["withheld"])) {
      lines.push(
        `    x ${text(held["id"]) ?? ""} — not reachable here: ${text(held["note"]) ?? "no reason recorded"}`,
      );
    }
    const chosenModel = text(node(participant["chosen"])["model"]);
    lines.push(`  model: ${chosenModel ?? "nothing resolves"}`);
    const unlisted = notListed(participant, key);
    if (unlisted !== null) lines.push(`    ! ${unlisted}`);
    const candidates = rows(participant["candidates"]);
    if (candidates.length === 0) {
      lines.push(`    (none: ${text(participant["unavailable"]) ?? "no model qualifies here"})`);
    }
    for (const candidate of candidates) {
      const id = text(candidate["model"]) ?? "";
      const price = text(candidate["priceCategory"]);
      lines.push(
        `    ${id === chosenModel ? "*" : "-"} ${id} (${text(candidate["provider"]) ?? "provider unknown"}` +
          `${price === null ? "" : `, ${price} price`})`,
      );
    }
    for (const held of rows(participant["withheld"])) {
      const since = text(node(held["retired"])["since"]) ?? "unknown";
      lines.push(`    x ${text(held["model"]) ?? ""} — withdrawn by its vendor, gone since ${since}`);
    }
    // **A provider whose key does not resolve drops out of the list, and a
    // list that hid the reason reads as a broken pane.** Found by walking
    // it: a reference naming a credential this machine does not hold took
    // every one of that vendor's models off the list with nothing saying
    // so, which is the same defect the vehicle rows carry `withheld` for.
    for (const credential of rows(configuration["credentials"])) {
      const stop = text(credential["stop"]);
      if (stop === null) continue;
      lines.push(`    ! no ${text(credential["provider"]) ?? ""} model is listed: ${stop}`);
    }
    lines.push("");
  }
  // What a key could come from, per provider. It is one list and not one
  // per participant: a credential belongs to a vendor, and whichever
  // participant is on that vendor uses it.
  const credentials = rows(configuration["credentials"]);
  if (credentials.length > 0) {
    lines.push("Provider keys");
    for (const credential of credentials) {
      const provider = text(credential["provider"]) ?? "";
      const reference = text(credential["reference"]);
      lines.push(
        `  ${provider}: ${
          credential["fromEnvironment"] === true
            ? `${text(credential["variable"]) ?? ""} is set in this environment`
            : reference === null
              ? "nothing resolves"
              : `the credential '${reference}'${credential["held"] === true ? "" : ", which this machine does not hold"}`
        }`,
      );
      lines.push(`    - a stored credential: ${text(credential["choose"]) ?? ""}`);
      lines.push(`      store one first with ${text(credential["store"]) ?? ""}`);
      lines.push(`    - ${text(credential["variable"]) ?? ""} in the environment, where no credential is named`);
    }
    lines.push("");
  }
  return `${lines.join("\n")}\n`;
}

/** One resolved value, with every layer that named one and which decided. */
function layerLines(label: string, reading: Node): string[] {
  const lines = [
    `${label}: ${text(reading["chosen"]) ?? text(reading["effective"]) ?? "nothing chosen"}` +
      ` (decided by ${text(reading["decidedBy"]) ?? "the built-in default"})`,
  ];
  const layers = rows(reading["layers"]);
  layers.forEach((layer, index) => {
    // The shadowed ones are the point: a value alone cannot tell an operator
    // that the setting they are looking at is outranked by one above it.
    lines.push(
      `  ${index === 0 ? "decides" : "shadowed"}: ${text(layer["source"]) ?? ""} = ${text(layer["value"]) ?? ""}`,
    );
  });
  return lines;
}

export function renderExplain(configuration: Node): string {
  const unavailable = text(configuration["unavailable"]);
  if (unavailable !== null) {
    return `configuration: this configuration could not be read: ${unavailable}\n`;
  }
  const lines: string[] = [];
  lines.push(...layerLines("machine vehicle", node(configuration["transport"])));
  const engines = node(configuration["engines"]);
  const installed = Array.isArray(engines["installed"])
    ? engines["installed"].filter((entry) => text(node(entry)["path"]) !== null).length
    : 0;
  // The Configuration pane's words for the same reading: a machine with engines
  // and no choice has not got "none installed".
  const engine = text(engines["chosen"]) ?? (installed > 0 ? `${installed} installed, none chosen` : "none installed");
  lines.push(`engine: ${engine} — ${text(engines["reason"]) ?? ""}`);
  rows(engines["layers"]).forEach((layer, index) => {
    lines.push(
      `  ${index === 0 ? "decides" : "shadowed"}: ${text(layer["source"]) ?? ""} = ${text(layer["value"]) ?? ""}`,
    );
  });
  for (const [key, label] of PARTICIPANTS) {
    const participant = node(configuration[key]);
    lines.push(...layerLines(`${label} vehicle`, node(participant["vehicle"])));
    const selected = text(participant["selected"]);
    const chosen = text(node(participant["chosen"])["model"]);
    // **The authoring role has no preference order and no `selected`.** A
    // model there is chosen or it is not: the choice is this checkout's
    // setting or this person's default, and `chosen` reports it. Reading
    // the reviewing roles' fields for it printed two false sentences on one
    // line -- "nobody chose one" beside the model they had just chosen, and
    // "the preference order decides" about an order that does not exist.
    const authoring = key === "authoring";
    const unlisted = notListed(participant, key);
    const why = unlisted !== null
      ? ` (${unlisted})`
      : authoring
      ? chosen === null
        ? " (nobody has chosen one, so the engine's own default runs and no --model is passed)"
        : " (you chose it; it is what the engine's CLI is launched on)"
      : selected === null
        ? " (nobody chose one, so the preference order decides)"
        : ` (you chose '${selected}'; it is used and never silently substituted)`;
    lines.push(`${label} model: ${chosen ?? (unlisted === null ? "nothing resolves" : selected ?? "")}${why}`);
    // Whose the selection is, and what it shadows: this checkout's choice
    // outranks this machine's default, and a row that showed only the value
    // could not say which of the two a person is looking at.
    rows(participant["selectionLayers"]).forEach((layer, index) => {
      lines.push(
        `  ${index === 0 ? "decides" : "shadowed"}: ${text(layer["source"]) ?? ""} = ${text(layer["value"]) ?? ""}`,
      );
    });
  }
  for (const credential of rows(configuration["credentials"])) {
    const provider = text(credential["provider"]) ?? "";
    const reference = text(credential["reference"]);
    const variable = text(credential["variable"]) ?? "";
    // A named credential decides; the variable supplies the key only where
    // none is named, so `fromEnvironment` is never true beside a reference.
    if (credential["fromEnvironment"] === true) {
      lines.push(`${provider} key: ${variable} in this environment (no credential is named)`);
      continue;
    }
    if (reference === null) {
      lines.push(
        `${provider} key: nothing resolves (set ${variable}, or name a stored ` +
          `credential with \`${text(credential["choose"]) ?? ""}\`)`,
      );
      continue;
    }
    lines.push(
      `${provider} key: the credential '${reference}'` +
        ` (decided by ${text(credential["decidedBy"]) ?? "a configured layer"})` +
        (credential["held"] === true
          ? " — this machine holds it"
          : " — THIS MACHINE DOES NOT HOLD IT"),
    );
  }
  for (const record of rows(configuration["records"])) {
    lines.push(
      `record ${text(record["record"]) ?? ""}: ${text(record["path"]) ?? "no path"}` +
        ` — ${record["stale"] === true ? "stale" : "current"}, ${text(record["command"]) ?? ""}`,
    );
  }
  return `${lines.join("\n")}\n`;
}

/**
 * The author's effort and context size: under `options` what the engine
 * takes, and under `explain` which layer decided each and what of it the
 * launch leaves out.
 */
export function authorDialLines(command: "options" | "explain", repoRoot: string, configuration: Node): string[] {
  const authoring = node(configuration["authoring"]);
  const engine = text(authoring["engine"]) ?? text(node(configuration["engines"])["chosen"]);
  const model = text(node(authoring["chosen"])["model"]);
  return AUTHOR_DIALS.flatMap((dial) => {
    const label = `Authoring AI ${DIAL_WORDS[dial]}`;
    const { asked, leftOut } = authorDials(repoRoot, engine, model)[dial];
    const note = leftOut === null ? [] : [`  left out of the launch: ${leftOut}; the engine's default is used`];
    if (command === "explain") {
      const reading = explainAuthorDial(dial, null, repoRoot);
      return [
        `${label}: ${asked ?? ENGINE_DEFAULT} (decided by ${reading.decidedBy ?? "nobody, so the engine's own default runs"})`,
        ...reading.layers.map((layer, index) => `  ${index === 0 ? "decides" : "shadowed"}: ${layer.source} = ${layer.value}`),
        ...note,
      ];
    }
    const values = dialValues(engine, dial, listedDials(engine, model));
    return [
      `${label}: ${asked ?? ENGINE_DEFAULT}`,
      ...(typeof values === "string"
        ? [`  (none: ${values})`]
        : values.map((value) => {
            const cost = dialCost(dial, value);
            return `  ${value === asked ? "*" : "-"} ${value}${cost === null ? "" : ` — ${cost}`}`;
          })),
      ...note,
    ];
  });
}

/**
 * The Mechanic's delegation and its model, each with the layer that decided
 * it. A model no layer names is the authoring model's reading, and said so.
 */
export function mechanicExplainLines(repoRoot: string): string[] {
  const lines: string[] = [];
  const reading = (label: string, read: () => TransportReading, unset: string): void => {
    try {
      const value = read();
      lines.push(`${label}: ${value.transport || "nothing chosen"} (decided by ${value.decidedBy ?? unset})`);
      value.layers.forEach((layer, index) => {
        lines.push(`  ${index === 0 ? "decides" : "shadowed"}: ${layer.source} = ${layer.value}`);
      });
    } catch (error) {
      if (!(error instanceof ConfigError)) throw error;
      lines.push(`${label}: refused -- ${error.message}`);
    }
  };
  reading("Mechanic", () => explainMechanic(repoRoot), "the built-in default");
  reading(
    "Mechanic Model",
    () => explainMechanicModel(repoRoot),
    "nobody -- the authoring model is unset too, so the engine's own default runs",
  );
  return lines;
}

export async function configurationVerb(argv: string[]): Promise<number> {
  if (argv.length === 0 || argv.includes("-h") || argv.includes("--help")) {
    writeOut(usage());
    return argv.length === 0 ? EXIT_USAGE : EXIT_OK;
  }
  const [command, ...rest] = argv as [string, ...string[]];
  if (!(COMMANDS as readonly string[]).includes(command)) {
    writeErr(`dabbler configuration: unknown command '${command}'\n\n${usage()}`);
    return EXIT_USAGE;
  }
  let root: string | null = null;
  let json = false;
  for (let index = 0; index < rest.length; index += 1) {
    if (rest[index] === "--json" && command === "options") {
      json = true;
      continue;
    }
    if (rest[index] !== "--repo-root") {
      writeErr(`dabbler configuration: unexpected argument '${rest[index]}'\n\n${usage()}`);
      return EXIT_USAGE;
    }
    const value = rest[index + 1];
    if (value === undefined) {
      writeErr(`dabbler configuration: --repo-root needs a value\n\n${usage()}`);
      return EXIT_USAGE;
    }
    root = value;
    index += 1;
  }
  const here = workingDirectory();
  const repoRoot = root ?? repoRootFor(here) ?? here;
  // Never throws: a configuration this router cannot load is a real state,
  // and it carries its own sentence saying how to fix it.
  const reading = configurationNode(repoRoot);
  if (json) {
    // Absolute, because every command a choice names carries it.
    const at = resolve(repoRoot);
    const config = reading as ProjectionConfiguration;
    const view = configurationView(at, config, { ...configurationContext(at, config), everyRow: true });
    writeOut(`${JSON.stringify({ schemaVersion: 1, rows: settableRows(view) }, null, 2)}\n`);
    return EXIT_OK;
  }
  const configuration = node(reading);
  writeOut(
    command === "options"
      ? `${renderOptions(configuration)}${authorDialLines("options", repoRoot, configuration).join("\n")}\n`
      : `${renderExplain(configuration)}${[...authorDialLines("explain", repoRoot, configuration), ...mechanicExplainLines(repoRoot)].join("\n")}\n`,
  );
  return EXIT_OK;
}
