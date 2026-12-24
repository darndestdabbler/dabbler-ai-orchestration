// `dabbler configure` -- what the NEXT session is run with.
//
// The settings a person chooses and the framework cannot work out for
// itself: the VEHICLE each role is reached through, and which model reviews.
// Each is checked against the rules selection already owns before anything is
// written.
//
// **One rule for where a choice lands.** Every choice is this CHECKOUT's,
// written to its own `.vscode/settings.json`, and `--mine` makes it this
// machine's default instead -- the value a checkout that names none falls
// back to. A choice that lived only on the machine was one choice for every
// repository on it: changed in one window it changed in all of them, and two
// repositories whose authors are different vendors had no reviewer both
// could start under. A machine with no default for a choice takes the first
// one a checkout is given. The answer says which file it wrote, every time,
// because a setting whose home is a guess is a setting somebody will look
// for in the wrong place.
//
// **A vehicle belongs to a role.** `--transport` is the machine's own, used
// where no role says otherwise; `--reviewer-transport` is the Primary
// Reviewer's, for the case this framework has stated since the transport
// reading was written and no surface could act on -- a review that needs the
// other transport because provider independence requires it.
//
// **It sets a default and never a session.** Engine identity is recorded per
// session at `session start` and is on the record from that moment; a control
// that appeared to change a session in flight would be offering something the
// ledger will not honour. The engine is not here for the same reason from the
// other side: `session start` takes it as an argument, so the default belongs
// to whichever surface offers to start one.
//
// **Both reviewing roles are set here, through one check.** The Primary
// Reviewer returns the verdict and the Auxiliary Reviewer is the third voice
// at a disputed impasse; what separates them is read at the round -- every
// provider that has already reviewed one -- and cannot be checked against a
// preference written between sessions, so the rule this verb applies is one
// rule and lives here once.
//
// **It offers from the list it checks against.** Both come from
// `projection.roleReading`, the one transport-scoped reading of the
// catalog, so the models this verb accepts are exactly the models the pane
// offered on the same machine. They used to be two lists: this verb walked
// the model registry whatever the transport was, and on a seat -- whose
// models were never in that registry -- it refused every model the pane had
// just listed.
//
// The refusal is read from selection rather than restated, so the operator
// reads the rule's own words and not this file's paraphrase of them.

import { resolve } from "node:path";

import {
  ConfigError,
  ENGINE_SOURCE_SETTINGS,
  MECHANIC_MODES,
  VALID_TRANSPORTS,
  explainReviewingTransport,
  explainAuthoringModel,
  explainEngine,
  explainRoleModel,
  explainTransport,
  loadConfig,
  writeConfigurationChoice,
  type ConfigurationChoice,
} from "../config.ts";
import { AUTHOR_DIALS, BUILT_IN_ENGINES, DIAL_WORDS, dialCost } from "../engines.ts";
import { sessionsDirFor } from "../evidence.ts";
import { repoRootFor, runGit, treeWithPaths } from "../journal.ts";
import { readRun, readWorkPlan, writeRun } from "../driver.ts";
import { LedgerError } from "../ledger.ts";
import { readRawSessionState } from "../sessionState.ts";
import { authorDials, configuredModelRefusal } from "../session.ts";
import {
  PREFERENCES_FILENAME,
  readPreferences,
  writePreferences,
  type Preferences,
} from "../preferences.ts";
import { credentialProvider, holdsCredential, looksLikeASecret } from "../credentials.ts";
import { inFlightSessions, vehicleRefusal } from "../discovery.ts";
import {
  CREDENTIAL_SETTING_BY_PROVIDER,
  MINE_FLAG,
  SETTINGS_RELPATH,
} from "../settings.ts";
import { workingDirectory } from "../workdir.ts";
import {
  authoringNode,
  orchestratorOf,
  roleReading,
  tryWriteProjection,
  type RoleReading,
} from "../projection.ts";
import {
  ROLE_AUXILIARY_REVIEWER,
  ROLE_PRIMARY_REVIEWER,
  reviewerRefusal,
  vendorConflict,
} from "../selection.ts";
import { normalizeModelToken } from "../contracts/models.ts";
import { writeErr, writeOut } from "./output.ts";

// The flag's one spelling lives beside the settings file it keeps a choice
// out of; the declaration's refusal reads the same constant.
export { MINE_FLAG };

/** No repository: the call writes this machine's default and nothing else. */
export const NO_REPO_FLAG = "--no-repo";

const EXIT_OK = 0;
const EXIT_REFUSED = 1;
const EXIT_USAGE = 2;

function usage(): string {
  return [
    "usage: dabbler configure [-h] [--engine E] [--transport T]",
    "                         [--reviewer-transport T] [--authoring-model M]",
    "                         [--authoring-effort E] [--authoring-context-size S]",
    "                         [--reviewer-model M] [--auxiliary-model M]",
    "                         [--mechanic MODE] [--mechanic-model M]",
    "                         [--credential PROVIDER=NAME]",
    `                         [${MINE_FLAG}] [--repo-root PATH | ${NO_REPO_FLAG}]`,
    "",
    "  what the NEXT session is run with",
    "",
    "options:",
    `  --engine E              ${BUILT_IN_ENGINES.join(" | ")}; which engine`,
    "                          authors the next session here. Like every choice",
    `                          it is written to ${SETTINGS_RELPATH} in this`,
    "                          checkout, which a terminal and a pane both read.",
    "                          An empty value clears it",
    `  --transport T           ${VALID_TRANSPORTS.join(" | ")}; the machine's own`,
    "                          vehicle -- how a provider is reached where no role",
    `                          says otherwise. Written to ${SETTINGS_RELPATH}`,
    "                          in this checkout, which a --transport flag is the",
    "                          only thing above",
    `  --reviewer-transport T  ${VALID_TRANSPORTS.join(" | ")}; the vehicle BOTH`,
    "                          reviewing roles are dispatched over, where it",
    "                          differs from the machine's. A review may need the",
    "                          other transport when provider independence",
    "                          requires it",
    "  --authoring-model M     the model the engine's CLI is launched on, named",
    "                          as the transport in force lists it. It is what",
    "                          `session start` offers and what the engine is",
    "                          asked for; an empty value clears it",
    "  --authoring-effort E    how hard the author thinks: low, medium, high, xhigh,",
    "                          max, or what a seat lists for the model. From high",
    "                          up, turns take longer and cost more. A value the",
    "                          engine or the model does not take is left out of the",
    "                          launch and said; an empty value clears it",
    "  --authoring-context-size S  default | long_context, on a Copilot seat: with",
    "                          the larger window turns take longer and cost more.",
    "                          Claude Code has no such option. An empty value",
    "                          clears it",
    "  --reviewer-model M      the model that reviews the next session, named as",
    "                          the reviewer's own transport lists it. The one",
    "                          refusal is the AUTHORING model itself -- which is",
    "                          the engine's, declared at `session start`. A",
    "                          model from the authoring vendor is accepted with",
    "                          a warning: review is cross-vendor, so a session",
    "                          with that author would not start",
    "  --mechanic MODE         unattended | attended | off; whether the framework",
    "                          calls in the Mechanic on a stop without you",
    "                          (unattended), only names it among a stop's",
    "                          ways on (attended), or not at all (off, the",
    "                          default)",
    "  --mechanic-model M      the model the Mechanic is launched on, on the",
    "                          authoring engine's CLI; never the Primary",
    "                          Reviewer's. Unset, it is the authoring model",
    "  --auxiliary-model M     the model that adjudicates a disputed finding,",
    "                          named as the auxiliary role's own transport lists",
    "                          it. Checked by the same rule; the round excludes",
    "                          every provider that has already reviewed it, and a",
    "                          selection it excludes is a stop and never a",
    "                          substitution",
    "  --credential P=N        which stored credential this solution uses for",
    "                          provider P. A NAME and never a key: the value is",
    "                          in this machine's own store, put there by `dabbler",
    "                          auth set`. An empty name clears the reference",
    `  ${MINE_FLAG}                  keep this as YOUR default rather than this`,
    `                          checkout's: the choice goes to the user-level`,
    `                          ${PREFERENCES_FILENAME} instead of`,
    `                          ${SETTINGS_RELPATH}, which is committed and`,
    "                          travels to everyone who clones. The same checks",
    "                          run and the same refusals come back; only where",
    "                          it lands changes. It holds for every choice alike:",
    "                          the engine and the two reviewing models as well",
    "  --repo-root PATH        the repository; derived from the cwd when absent",
    `  ${NO_REPO_FLAG}               no repository at all: with ${MINE_FLAG}, write this`,
    "                          machine's default and read nothing in the cwd.",
    "                          A machine default applies where a repository has",
    "                          no choice of its own and replaces none saved in one",
    "  -h, --help              show this message",
    "",
  ].join("\n");
}

/**
 * Every model the transport in force lists, in the order a role prefers.
 *
 * **`applySelection: false`, and the flag is the whole of this function.**
 * The default applies the selection already stored, which collapses the list
 * to the one model that is pinned -- so the verb that EXISTS to change a
 * selection checked every new name against a list containing only the old
 * one. The first choice was accepted and every choice after it was refused,
 * including plainly-listed models and an empty value, with `It lists: <the
 * model you already chose>`. A selection became unchangeable from every
 * surface the framework offers, and the only way out was hand-editing the
 * preferences file.
 *
 * `roleNode` in `../projection.ts` passes the same flag for the same reason
 * and says so; this is the other half of that sentence. The pane's own pick
 * list is built from that reading, marks the current model `what you chose`,
 * and is documented as "a place to CHANGE a choice" -- so before this, the
 * pane offered the change and the router refused it.
 */
function offered(reading: RoleReading, role: string): Array<readonly [string, string]> {
  return reading.resolve(role, null, { applySelection: false }).candidates;
}

/** What each personal default is called in the sentence that reports it. */
const WORDS: Record<string, string> = {
  transport: "vehicle",
  reviewerTransport: "reviewing vehicle",
  authoringModel: "authoring model",
  authoringEffort: "authoring effort",
  authoringContextSize: "authoring context size",
  engine: "engine",
  reviewerModel: "Primary Reviewer's model",
  auxiliaryModel: "Auxiliary Reviewer's model",
  mechanic: "Mechanic delegation",
  mechanicModel: "Mechanic Model",
};

/** Every choice a person makes here, by the name `configure` knows it by. */
type ChoiceKey =
  | "transport"
  | "reviewerTransport"
  | "authoringModel"
  | "authoringEffort"
  | "authoringContextSize"
  | "engine"
  | "reviewerModel"
  | "auxiliaryModel"
  | "mechanic"
  | "mechanicModel";

/** The two choices the machine keeps as a role's selection rather than as a field of its own. */
const ROLE_OF_CHOICE: Partial<Record<ChoiceKey, string>> = {
  reviewerModel: ROLE_PRIMARY_REVIEWER,
  auxiliaryModel: ROLE_AUXILIARY_REVIEWER,
};
const CHOICE_OF_ROLE: Record<string, ChoiceKey> = {
  [ROLE_PRIMARY_REVIEWER]: "reviewerModel",
  [ROLE_AUXILIARY_REVIEWER]: "auxiliaryModel",
};

/** The machine's file as it stands, or nothing where it cannot be read: an unreadable file holds no default. */
function heldPreferences(): Partial<Preferences> {
  try {
    return readPreferences();
  } catch {
    return {};
  }
}

/** What the machine already holds for one choice, or null where it holds none. */
function machineHolds(held: Partial<Preferences>, key: ChoiceKey): string | null {
  const role = ROLE_OF_CHOICE[key];
  if (role !== undefined) return held.selected?.[role] ?? null;
  if (key === "transport") return held.transport ?? null;
  if (key === "reviewerTransport") return held.reviewer_transport ?? null;
  if (key === "authoringModel") return held.authoring_model ?? null;
  if (key === "authoringEffort") return held.authoring_effort ?? null;
  if (key === "authoringContextSize") return held.authoring_context_size ?? null;
  if (key === "mechanic") return held.mechanic ?? null;
  if (key === "mechanicModel") return held.mechanic_model ?? null;
  return held.engine ?? null;
}

/** How many names to spell before a refusal stops being readable. */
const NAMES_IN_A_REFUSAL = 12;

/**
 * What the transport offers, as a sentence a person can act on.
 *
 * The direct-API path offers 125 models on this machine. Spelling all of them
 * makes the refusal a wall that scrolls the refusal itself off the screen, so
 * the count leads and the names follow up to a limit.
 */
function namesOffered(ids: readonly string[]): string {
  const sorted = [...ids].sort();
  if (sorted.length === 0) return "It offers none.";
  const shown = sorted.slice(0, NAMES_IN_A_REFUSAL);
  const rest = sorted.length - shown.length;
  return (
    `It offers ${sorted.length}: ${shown.join(", ")}` +
    (rest > 0 ? `, and ${rest} more.` : ".")
  );
}


export interface ConfigureOptions {
  /**
   * The checkout, or null for none: a choice made before any folder is open.
   * Null is accepted only with `mine`, since a repository's choice needs one.
   */
  readonly repoRoot: string | null;
  /** The engine the next session is offered; an empty value clears it. */
  readonly engine?: string;
  readonly transport?: string;
  /** The vehicle both reviewing roles are dispatched over. */
  readonly reviewerTransport?: string;
  /** The model the engine's own CLI is launched on. */
  readonly authoringModel?: string;
  /** The effort and the context size the author is launched with; an empty value clears each. */
  readonly authoringEffort?: string;
  readonly authoringContextSize?: string;
  readonly reviewerModel?: string;
  /** The Auxiliary Reviewer's model: the third voice at a disputed impasse. */
  readonly auxiliaryModel?: string;
  /** Whether the framework may call in the Mechanic: unattended, attended or off. */
  readonly mechanic?: string;
  /** The model the Mechanic is launched on, on the authoring engine's CLI; empty clears it. */
  readonly mechanicModel?: string;
  /**
   * Keep the vehicle and the authoring model as THIS PERSON's default.
   *
   * The difference is who else gets it. `.vscode/settings.json` is committed
   * and reaches everyone who clones -- which is right for a solution's
   * policy and wrong for a preference, and a right-click that published one
   * into somebody else's repository would be a control doing more than it
   * said. The checks are identical either way; only the file changes.
   */
  readonly mine?: boolean;
  /**
   * `provider=name`: which stored credential this solution uses.
   *
   * A name, never a key. An empty name clears the reference, which sends
   * the provider back to its environment variable.
   */
  readonly credential?: string;
}

export interface ConfigureOutcome {
  readonly refusal: string | null;
  readonly changed: readonly string[];
  readonly path: string | null;
  /**
   * A stored model choice the next `session start` would refuse, read after
   * the write through the one reading the start refuses on.
   *
   * A catalog moves under a preference: an id a vendor stopped serving, or
   * renamed, stays in `preferences.json` until somebody changes it, and the
   * sample's first `session start` was where an operator learned that. Said
   * here, by the verb that changes it, with the layer and the command -- and
   * generically, because an alias for one retired id is a second catalog.
   */
  readonly stale: string | null;
  /**
   * A reviewer chosen from the vendor that authors today. Said and never
   * refused: the author is chosen at each Start, so the next one may differ.
   */
  readonly warnings: readonly string[];
}

/**
 * What `session start` would refuse over this checkout's stored choices, as
 * a sentence naming the layer and the fix, or null where it would refuse
 * nothing. The authoring model is the one this checkout resolves for the
 * next session, so a setting an older catalog accepted is met here too.
 */
export function staleModelChoice(repoRoot: string): string | null {
  return configuredModelRefusal(repoRoot, explainAuthoringModel(null, repoRoot).transport || null);
}

/**
 * Apply one choice: check it, write it, and re-derive the projection the
 * pane renders so the row the operator clicked says the new thing.
 */
export function configure(options: ConfigureOptions): ConfigureOutcome {
  const empty = { changed: [], path: null, stale: null, warnings: [] };
  const repoRoot = options.repoRoot;
  if (repoRoot === null && options.mine !== true) {
    return {
      ...empty,
      refusal:
        `a choice for a repository needs one, and none was named. ${MINE_FLAG} ` +
        "makes it this machine's default instead, which applies where a " +
        "repository has no choice of its own and replaces none saved in one.",
    };
  }
  const config = loadConfig(undefined, repoRoot);
  const choice: ConfigurationChoice = {};
  const named: Record<string, string> = {};
  if (
    options.reviewerTransport !== undefined &&
    !(VALID_TRANSPORTS as readonly string[]).includes(options.reviewerTransport)
  ) {
    return {
      ...empty,
      refusal:
        `'${options.reviewerTransport}' is not a vehicle this framework has. ` +
        `It is one of: ${VALID_TRANSPORTS.join(", ")}.`,
    };
  }
  // **A vehicle this machine cannot reach is a stop, at the moment it is
  // chosen.** Writing it and discovering it at the round would spend a
  // session's setup to learn something knowable now -- and silently using a
  // different one would change which account is billed and make every later
  // account of what ran untrue, which is the shadowing this framework
  // deleted `DABBLER_TRANSPORT` for. The reading is named so the operator
  // knows which file to fix.
  for (const [flag, wanted] of [
    ["--transport", options.transport],
    ["--reviewer-transport", options.reviewerTransport],
  ] as const) {
    if (wanted === undefined) continue;
    const refusal = vehicleRefusal(config, {
      transport: wanted.trim().toLowerCase(),
      decidedBy: `${flag} on this call`,
      layers: [],
    });
    if (refusal !== null) return { ...empty, refusal };
  }
  // Each reviewing role is checked against ITS OWN vehicle, because that is
  // the transport its round will be dispatched over -- ONE reviewing
  // vehicle, shared by both reviewing roles. The machine's own stands in
  // where none is named, and where this same call is SETTING a vehicle it is
  // the one being set that decides: checking the outgoing vehicle would
  // refuse `--reviewer-transport copilot-cli --reviewer-model <a seat
  // model>` for naming a model the transport it is leaving does not list,
  // which is the one pair of flags a person switching machines would type
  // together.
  // Read for the checkout this call NAMES, as `configuration options` reads
  // it: the pane always calls with `--repo-root` from elsewhere, and a
  // reading of the working directory's settings judged the pick against a
  // vehicle the named checkout does not use.
  const transportFor = (roleOverride?: string): string =>
    roleOverride ??
    (options.transport !== undefined
      ? explainTransport(config, options.transport, options.repoRoot).transport
      : explainReviewingTransport(config, null, options.repoRoot).transport);
  const readings = new Map<string, RoleReading>();
  const readingFor = (name: string): RoleReading => {
    const held = readings.get(name);
    if (held !== undefined) return held;
    const made = roleReading(config, name);
    readings.set(name, made);
    return made;
  };
  // The one rule, against the model that ACTUALLY authors: the engine's,
  // declared at `session start` and on the record from that moment. The pane
  // used to filter this list against a role nothing dispatched, so it was
  // checking the choice against the wrong author.
  const author = orchestratorOf(options.repoRoot).model;
  /**
   * One named model, checked for one reviewing role: the catalog id to
   * write, or the refusal to return.
   *
   * Both reviewing roles come through here rather than through two copies of
   * it. They differ in the vehicle their list is read from and in nothing
   * else -- the rule each is held to at this point is the same rule, since
   * what makes the auxiliary a THIRD voice is read from the session's record
   * at the round and cannot be checked against a preference written between
   * sessions.
   */
  const checkedModel = (
    role: string,
    transport: string,
    value: string,
  ): { modelId: string; provider: string } | { refusal: string } => {
    const reading = readingFor(transport);
    const match = offered(reading, role).find(([id]) => id === value);
    if (match === undefined) {
      // THREE problems, not two, and each has a different remedy:
      //
      //   - the transport has read nothing, which is free to fix;
      //   - the transport lists this model and no role may draw on it,
      //     because nothing here can place its provider; and
      //   - the name is simply not in the record.
      //
      // The middle one used to be told as the third, so an operator was
      // informed that their seat does not list `grok-4.6` while their seat
      // was listing it. Saying "not a model this registry declares" over the
      // first is what sent an operator looking for a registry that no longer
      // decides anything.
      if (reading.unavailable !== null) {
        return { refusal: `'${value}' cannot be checked: ${reading.unavailable}.` };
      }
      if (reading.listed.has(value)) {
        return {
          refusal:
            `'${value}' is listed by the ${transport} transport and cannot be ` +
            "chosen for a role: nothing here can say which vendor is behind it, " +
            "and an adjudication excludes every provider that has already " +
            "reviewed a round -- an unplaceable one cannot be excluded. It is " +
            "a limit of this framework and not of your seat.",
        };
      }
      return {
        refusal:
          `'${value}' is not a model the ${transport} transport lists. ` +
          namesOffered(offered(reading, role).map(([id]) => id)),
      };
    }
    const [modelId, provider] = match;
    const refusal = author === null ? null : reviewerRefusal(author, modelId);
    return refusal === null ? { modelId, provider } : { refusal };
  };
  const warnings: string[] = [];
  /** Review is cross-vendor (D281): a reviewer from today's authoring vendor is named, not refused. */
  const warnIfSameVendor = (what: string, checked: { modelId: string; provider: string }): void => {
    const authorProvider = authoringNode(options.repoRoot, readingFor)["provider"];
    const conflict = vendorConflict(
      config,
      typeof authorProvider === "string" ? authorProvider : null,
      checked.provider,
    );
    if (conflict === null) return;
    warnings.push(
      `${what} '${checked.modelId}' is ${conflict}: a reviewer is never from the authoring ` +
        "model's vendor, so a session started with today's author would not start.",
    );
  };
  if (options.reviewerModel !== undefined) {
    const checked = checkedModel(
      ROLE_PRIMARY_REVIEWER,
      transportFor(options.reviewerTransport),
      options.reviewerModel,
    );
    if ("refusal" in checked) return { ...empty, refusal: checked.refusal };
    named["reviewerModel"] = checked.modelId;
    warnIfSameVendor("The Primary Reviewer", checked);
  }
  if (options.auxiliaryModel !== undefined) {
    const checked = checkedModel(
      ROLE_AUXILIARY_REVIEWER,
      transportFor(options.reviewerTransport),
      options.auxiliaryModel,
    );
    if ("refusal" in checked) return { ...empty, refusal: checked.refusal };
    // **Not the primary either, where the primary is pinned.**
    //
    // The rest of the auxiliary's definition is read at the round -- every
    // provider that has already reviewed -- and cannot be checked against a
    // preference written between sessions. This one part can: "not the
    // primary" is the role's own definition, and the primary's pin is in the
    // same file this command is about to write. Accepting the pair produced a
    // configuration guaranteed to stop: the primary reviews round 1, its
    // provider is excluded at the adjudication, and an auxiliary pinned to its
    // model is excluded with it -- every time, and the operator was told so in
    // the abstract while being allowed to do it.
    const primary =
      named["reviewerModel"] ?? (explainRoleModel(ROLE_PRIMARY_REVIEWER, options.repoRoot).transport || null);
    if (
      primary !== null &&
      primary !== undefined &&
      normalizeModelToken(String(primary)) === normalizeModelToken(checked.modelId)
    ) {
      return {
        ...empty,
        refusal:
          `'${checked.modelId}' is already the Primary Reviewer, and the ` +
          "Auxiliary Reviewer is the THIRD voice at an impasse: it is not the " +
          "author and not the primary. An adjudication excludes every provider " +
          "that has already reviewed a round, so this pair would stop every " +
          "adjudication rather than settle one. Choose a different model, or " +
          "change the Primary Reviewer first.",
      };
    }
    named["auxiliaryModel"] = checked.modelId;
    warnIfSameVendor("The Auxiliary Reviewer", checked);
  }
  // **The authoring model: checked against what the transport LISTS.**
  //
  // Not against a reviewing role's candidates -- those are narrowed by a
  // reviewing role's preference order, its provider set and its pin, none of
  // which has anything to do with what the engine may be launched on. The
  // undeclared role is the whole enumeration in the order the transport
  // listed it, which is what "a model this machine could author with" means.
  // The Mechanic runs on the authoring engine's CLI, so its model is checked
  // against the same list. An engine this call names is the one that will run
  // the model, so its list is the one read; the engine in force is read where
  // the call names none.
  const namedEngine = options.engine?.trim() || null;
  const engineListRefusal = (wanted: string): { modelId: string } | { refusal: string } => {
      // **The list the PANE offers, so the offer and the acceptance cannot
      // disagree.** `authoringNode` reads the ENGINE's own record and narrows
      // it to the providers that CLI can run, and a verb that checked some
      // other transport instead would accept a model the launch then refuses.
      // Session 156's first defect was this shape the other way round; the
      // reading is handed in as a factory for the same reason it is there --
      // which record the engine's list comes from is the engine's answer and
      // not this caller's.
      const listed = (
        authoringNode(options.repoRoot, readingFor, namedEngine)["candidates"] as Array<
          Record<string, unknown>
        >
      ).map((candidate) => String(candidate["model"]));
      const modelId = listed.find((id) => id === wanted) ?? null;
      if (modelId === null) {
        return {
          refusal:
            `'${wanted}' is not a model this engine's own list names. ` +
            `${namesOffered(listed)} The list is what this machine has read ` +
            "and the CLI is the authority: it validates against its own " +
            "bundled catalog and refuses what it does not know.",
        };
      }
      return { modelId };
  };
  if (options.authoringModel !== undefined) {
    const wanted = options.authoringModel.trim();
    if (wanted === "") named["authoringModel"] = "";
    else {
      const checked = engineListRefusal(wanted);
      if ("refusal" in checked) return { ...empty, refusal: checked.refusal };
      named["authoringModel"] = checked.modelId;
    }
  }
  if (options.mechanic !== undefined) {
    const mode = options.mechanic.trim().toLowerCase();
    if (mode !== "" && !(MECHANIC_MODES as readonly string[]).includes(mode)) {
      return { ...empty, refusal: `'${options.mechanic}' is not a Mechanic delegation. It is one of: ${MECHANIC_MODES.join(", ")}.` };
    }
    named["mechanic"] = mode;
  }
  if (options.mechanicModel !== undefined) {
    const wanted = options.mechanicModel.trim();
    if (wanted === "") named["mechanicModel"] = "";
    else {
      const checked = engineListRefusal(wanted);
      if ("refusal" in checked) return { ...empty, refusal: checked.refusal };
      // The Mechanic is never the Primary Reviewer: its fix is that reviewer's to review.
      const primary = named["reviewerModel"] ?? explainRoleModel(ROLE_PRIMARY_REVIEWER, options.repoRoot).transport;
      if (primary !== "" && normalizeModelToken(primary) === normalizeModelToken(checked.modelId)) {
        return {
          ...empty,
          refusal:
            `'${checked.modelId}' is the Primary Reviewer's model, and the Mechanic is never the Primary ` +
            "Reviewer: the fix it makes is that reviewer's to review. Choose a different model.",
        };
      }
      named["mechanicModel"] = checked.modelId;
    }
  }
  // **Where the three checkout-level settings land.**
  //
  // The same value, the same checks, the same refusals -- one file or the
  // other. `--mine` keeps it on this machine; without it the choice is this
  // checkout's and is committed, which is what a solution's policy has to
  // be and what a personal preference must never become.
  // **A credential reference: a provider and a NAME, checked as a pair.**
  //
  // It is not refused for naming a credential this machine does not hold.
  // A committed setting is the solution's policy and the people it is
  // committed for are the ones who hold the key -- refusing here would make
  // it impossible to configure a repository for a team from a machine that
  // is not one of theirs. The enforcement is at use: `session start` stops
  // and the dispatch stops, both naming the layer.
  let credentialNote: string | null = null;
  if (options.credential !== undefined) {
    const [rawProvider, ...rest] = options.credential.split("=");
    const provider = (rawProvider ?? "").trim().toLowerCase();
    const reference = rest.join("=").trim();
    if (provider === "" || rest.length === 0) {
      return {
        ...empty,
        refusal:
          "--credential takes PROVIDER=NAME, for example " +
          "`--credential openai=client-a`. An empty name clears the reference.",
      };
    }
    const providers = config["providers"];
    const known =
      typeof providers === "object" && providers !== null && !Array.isArray(providers)
        ? Object.keys(providers as Record<string, unknown>).sort()
        : [];
    if (!known.includes(provider)) {
      return {
        ...empty,
        refusal:
          `'${provider}' is not a provider this distribution reaches. ` +
          `It knows ${known.join(", ")}.`,
      };
    }
    if (
      (CREDENTIAL_SETTING_BY_PROVIDER as Record<string, string | undefined>)[provider] ===
      undefined
    ) {
      return {
        ...empty,
        refusal:
          `there is no settings key for '${provider}', so a credential ` +
          "cannot be named for it in this checkout. Supply its key through " +
          "its environment variable instead.",
      };
    }
    // **A key pasted where a name goes is refused, not stored.** The
    // settings file is committed, so writing it would publish the key to
    // everyone who clones; and the refusal does not echo it back, because
    // a refusal that quotes the value puts it in a scrollback and a
    // terminal's buffer.
    if (looksLikeASecret(reference)) {
      return {
        ...empty,
        refusal:
          "that looks like a KEY rather than the name of one, and it was " +
          "not written -- the file it would go in is committed. Store the " +
          `key with \`dabbler auth set ${provider} --name <name>\`, which ` +
          "asks for it without echoing it, and then name it here with " +
          `\`dabbler configure --credential ${provider}=<name>\`.`,
      };
    }
    // **A credential belongs to the vendor that issued it.** Naming one
    // stored for another provider would send that vendor's key to this
    // one's endpoint -- an authentication failure three layers from the
    // setting that caused it, on an account nobody chose.
    const storedFor = reference === "" ? null : credentialProvider(reference);
    if (storedFor !== null && storedFor !== provider) {
      return {
        ...empty,
        refusal:
          `'${reference}' is a credential stored for ${storedFor}, so it is ` +
          `not ${provider}'s to use and nothing was written. Store ` +
          `${provider}'s own with \`dabbler auth set ${provider} --name ` +
          "<name>`, or name one that was stored for it; `dabbler auth " +
          "list` says which provider each credential here belongs to.",
      };
    }
    named["credentialProvider"] = provider;
    named["credential"] = reference;
    if (reference !== "" && !holdsCredential(reference)) {
      credentialNote =
        `this machine holds no credential called '${reference}' -- the ` +
        "setting is written and the next session that needs " +
        `${provider} will stop until \`dabbler auth set ${provider} --name ` +
        `${reference}\` has been run here.`;
    }
  }
  // **One rule for every choice.** It is this CHECKOUT's, written to its own
  // settings file, unless `--mine` makes it this machine's default and
  // nothing else. A choice kept only on the machine was one choice for every
  // repository on it: changed in one window, it changed in all of them.
  //
  // A choice written to the checkout also becomes the machine's default WHERE
  // THE MACHINE HAS NONE: the first repository a person configures is how a
  // machine comes to have defaults at all, and every later one leaves them
  // as they are.
  const held = heldPreferences();
  const personal: Record<string, string> = {};
  const roles: Array<readonly [string, string]> = [];
  const seeded: string[] = [];
  /** The engine in force here: the one whose list a model was checked against. */
  const engineHere = (): string => String(authoringNode(options.repoRoot, readingFor)["engine"] ?? "");
  // **An authoring model is saved with its engine.** Alone in a checkout, it
  // was read beside whatever engine the machine's default became next.
  const engine =
    options.engine?.trim() ??
    (options.mine !== true &&
    (named["authoringModel"] ?? "") !== "" &&
    explainEngine(null, repoRoot).decidedBy !== ENGINE_SOURCE_SETTINGS
      ? engineHere() || undefined
      : undefined);
  // **A model is a default only beside the engine that runs it.** Seeded one
  // choice at a time, a machine whose default engine was Claude Code took a
  // Copilot repository"s model as its default model, and every repository
  // opened afterwards fell back to a pair no session could start on.
  let unseededModel: readonly [ChoiceKey, string] | null = null;
  const besideItsEngine = (): boolean => {
    const machine = machineHolds(held, "engine") ?? (engine || null);
    return machine !== null && machine === (engine || engineHere());
  };
  const settle = (key: ChoiceKey, value: string): void => {
    const role = ROLE_OF_CHOICE[key];
    const keepOnMachine = (): void => {
      if (role === undefined) personal[key] = value;
      else roles.push([role, value]);
    };
    if (options.mine === true) return keepOnMachine();
    Object.assign(choice, { [key]: value });
    if (value === "" || machineHolds(held, key) !== null) return;
    if ((key === "authoringModel" || key === "mechanicModel") && !besideItsEngine()) {
      unseededModel = [key, value];
      return;
    }
    keepOnMachine();
    seeded.push(key);
  };
  if (options.transport !== undefined) settle("transport", options.transport);
  if (options.reviewerTransport !== undefined) {
    settle("reviewerTransport", options.reviewerTransport);
  }
  // **Every refusal comes before every write.** One call may set several
  // things, and a call that wrote the acceptable half before refusing the
  // rest would leave the operator's own preferences half-changed by a
  // command that reported failure -- so the checks run first and the writes
  // run only once nothing is left to refuse.
  if (
    engine !== undefined &&
    engine !== "" &&
    !(BUILT_IN_ENGINES as readonly string[]).includes(engine)
  ) {
    return {
      ...empty,
      refusal:
        `'${engine}' is not an engine this framework has a launch for. ` +
        `It is one of: ${BUILT_IN_ENGINES.join(", ")}.`,
    };
  }
  if (engine !== undefined) settle("engine", engine);
  if (named["authoringModel"] !== undefined) settle("authoringModel", named["authoringModel"]);
  // Never refused: a value the engine or the model does not take is left out
  // of the launch, and the warning below says so now.
  const dials = { effort: options.authoringEffort, contextSize: options.authoringContextSize };
  for (const dial of AUTHOR_DIALS) {
    const value = dials[dial]?.trim().toLowerCase();
    if (value !== undefined) settle(dial === "effort" ? "authoringEffort" : "authoringContextSize", value);
  }
  // The id the catalog lists is what was checked and is what is written:
  // there is no second name for a model to be translated into on the way to
  // the file, which is the round trip `aliasFor` and `modelIdOf` existed for.
  if (named["reviewerModel"] !== undefined) settle("reviewerModel", named["reviewerModel"]);
  if (named["mechanic"] !== undefined) settle("mechanic", named["mechanic"]);
  if (named["mechanicModel"] !== undefined) settle("mechanicModel", named["mechanicModel"]);
  if (named["auxiliaryModel"] !== undefined) settle("auxiliaryModel", named["auxiliaryModel"]);
  const preferenceLines: string[] = [];
  const launched = authorDials(
    repoRoot,
    engine || explainEngine(null, repoRoot).transport || null,
    named["authoringModel"] || explainAuthoringModel(null, repoRoot, engine).transport || null,
    dials,
  );
  for (const dial of AUTHOR_DIALS) {
    const value = dials[dial]?.trim().toLowerCase() ?? "";
    if (value === "") continue;
    const { leftOut } = launched[dial];
    if (leftOut !== null) {
      warnings.push(`${DIAL_WORDS[dial]} '${value}' would be left out of the author's launch: ${leftOut}.`);
    }
    const cost = dialCost(dial, value);
    if (cost !== null) preferenceLines.push(`with ${DIAL_WORDS[dial]} '${value}', ${cost}`);
  }
  // The machine's half, written as the one preferences write it is: one
  // file, one read-modify-write, so a call setting two of them cannot leave
  // the file holding half of them. A role's selection is a write of its own.
  if (Object.keys(personal).length > 0) writePreferences(personal);
  for (const [role, selected] of roles) writePreferences({ role, selected });
  const kept: Array<readonly [ChoiceKey, string]> = [
    ...(Object.entries(personal) as Array<[ChoiceKey, string]>),
    ...roles.map(([role, value]) => [CHOICE_OF_ROLE[role] as ChoiceKey, value] as const),
  ];
  for (const [key, value] of kept) {
    preferenceLines.push(
      seeded.includes(key)
        ? `${PREFERENCES_FILENAME} named no ${WORDS[key]}, so '${value}' is this machine's default too; ` +
          "it applies wherever a checkout names none"
        : value === ""
          ? `${PREFERENCES_FILENAME} no longer carries your own ${WORDS[key]}`
          : `${PREFERENCES_FILENAME} keeps '${value}' as your own ${WORDS[key]}, ` +
            `which applies wherever a checkout names none`,
    );
  }
  if (unseededModel !== null) {
    preferenceLines.push(
      `${PREFERENCES_FILENAME} names no ${WORDS[unseededModel[0]]} and still names none: '${unseededModel[1]}' is a default only beside the ` +
        "engine that runs it, and this machine's default engine is not this repository's. `--mine` makes it one anyway",
    );
  }
  if (named["reviewerModel"] !== undefined && named["reviewerModel"] !== "") {
    preferenceLines.push(
      `the Primary Reviewer is '${named["reviewerModel"]}'; it is used and ` +
        "never silently substituted",
    );
  }
  if (named["auxiliaryModel"] !== undefined && named["auxiliaryModel"] !== "") {
    preferenceLines.push(
      `the Auxiliary Reviewer is '${named["auxiliaryModel"]}'; an ` +
        "adjudication still excludes every provider that has already " +
        "reviewed a round, and a selection it excludes stops the round " +
        "rather than being substituted",
    );
  }
  if (named["credentialProvider"] !== undefined) {
    const provider = named["credentialProvider"] as string;
    const reference = named["credential"] as string;
    if (options.mine === true) {
      writePreferences({ credentialProvider: provider, credential: reference });
      preferenceLines.push(
        reference === ""
          ? `${PREFERENCES_FILENAME} no longer names your own credential for ${provider}`
          : `${PREFERENCES_FILENAME} keeps '${reference}' as your own credential ` +
            `for ${provider}, which applies wherever a checkout names none`,
      );
    } else {
      Object.assign(choice, { credentialProvider: provider, credential: reference });
    }
  }
  if (Object.keys(choice).length === 0 && preferenceLines.length === 0) {
    return {
      ...empty,
      refusal: "nothing to set: name an engine, a vehicle, a model or a credential.",
    };
  }
  const written =
    Object.keys(choice).length === 0
      ? { path: null, changed: [] as readonly string[] }
      : writeConfigurationChoice(repoRoot as string, choice);
  const landed = written.path === null ? null : commitChoice(repoRoot as string, Object.keys(choice));
  // The pane reads the projection, and the projection is derived. Without
  // this the operator's own change is the one thing the surface does not
  // show until something unrelated moves a declaration.
  if (repoRoot !== null) tryWriteProjection(repoRoot);
  return {
    refusal: null,
    changed: [
      ...written.changed,
      ...preferenceLines,
      ...(credentialNote === null ? [] : [credentialNote]),
      ...(landed === null ? [] : [landed]),
    ],
    path: written.path,
    // Read AFTER the write, so a call that fixes the stale choice reports
    // nothing, and a call that sets something else beside it reports it.
    stale: repoRoot === null ? null : staleModelChoice(repoRoot),
    warnings,
  };
}

/**
 * Commit the checkout's settings file, that path alone, and push it where the
 * branch tracks an upstream: the file is committed so a choice travels, and
 * left uncommitted it is work no session declared -- a release session has
 * no land to commit it, and its publish gate counts it. With a session in
 * flight the land commits it instead. A failure is said and refuses nothing:
 * the next Start meets the file and offers Commit and Push. Answers the line
 * to report, or null where there is nothing to say.
 */
function commitChoice(repoRoot: string, keys: readonly string[]): string | null {
  const top = repoRootFor(repoRoot);
  if (top === null || !sameFolder(top, repoRoot)) return null;
  const path = SETTINGS_RELPATH.split("\\").join("/");
  const inFlight = inFlightSessions(readRawSessionState(sessionsDirFor(repoRoot)));
  if (inFlight.length > 0) {
    for (const label of inFlight) advanceBaselineOver(repoRoot, Number(label.replace("session ", "")), path);
    return `${path} is left for ${inFlight.join(", ")} to commit when it lands`;
  }
  if (runGit(repoRoot, ["status", "--porcelain", "--", path]).stdout === "") return null;
  const added = runGit(repoRoot, ["add", "--", path]);
  const committed =
    added.code === 0
      ? runGit(repoRoot, ["commit", "-m", `Configure ${keys.join(", ")}`, "--", path])
      : added;
  if (committed.code !== 0) {
    return `${path} was not committed (${firstLine(committed.stderr || committed.stdout)}); the next Start offers to commit and push it`;
  }
  if (runGit(repoRoot, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]).code !== 0) {
    return `${path} is committed`;
  }
  const pushed = runGit(repoRoot, ["push"]);
  return pushed.code === 0
    ? `${path} is committed and pushed`
    : `${path} is committed, but git push failed (${firstLine(pushed.stderr)})`;
}

/**
 * One folder however it is spelled. The extension passes `d:\x` and git
 * answers `D:/x`; Windows folders differ in neither case nor separator, and
 * compared as text the choice was taken for one made in another repository.
 */
function sameFolder(a: string, b: string): boolean {
  const spelled = (path: string): string =>
    process.platform === "win32" ? resolve(path).toLowerCase() : resolve(path);
  return spelled(a) === spelled(b);
}

/**
 * Move a driven run's step baseline over the settings file a choice just
 * wrote, so the step in flight is not refused for a file it did not write --
 * unless that step declares the file, and is then judged on it like any other.
 */
function advanceBaselineOver(repoRoot: string, sessionNumber: number, path: string): void {
  let run;
  try {
    run = readRun(repoRoot, sessionNumber);
  } catch (error) {
    if (error instanceof LedgerError) return;
    throw error;
  }
  if (run === null || !run.baseline_tree) return;
  const accepted = run.accepted_steps;
  const step = readWorkPlan(repoRoot, sessionNumber)?.steps.find((candidate) => !accepted.includes(candidate.id));
  if (step?.files.includes(path)) return;
  const tree = treeWithPaths(repoRoot, run.baseline_tree, [path]);
  if (tree !== null) writeRun(repoRoot, sessionNumber, { ...run, baseline_tree: tree });
}

function firstLine(text: string): string {
  return text.trim().split(/\r?\n/)[0] ?? "";
}

/**
 * `configure`'s arguments as the options it writes, or the one sentence
 * saying why they are not arguments. The configure command a row's choice
 * names is held to this, so a choice can never name a command the verb
 * would refuse to read.
 */
export function parseConfigureArgs(argv: readonly string[]): ConfigureOptions | string {
  const values = new Map<string, string>();
  const flags = [
    "--engine",
    "--transport",
    "--reviewer-transport",
    "--authoring-model",
    "--authoring-effort",
    "--authoring-context-size",
    "--reviewer-model",
    "--auxiliary-model",
    "--mechanic",
    "--mechanic-model",
    "--credential",
    "--repo-root",
  ];
  // A choice can be this CHECKOUT's or this PERSON's, and the difference is
  // who else gets it: `.vscode/settings.json` is committed and travels to
  // everyone who clones, `preferences.json` is on this machine and travels
  // nowhere. It takes no value, so it is read before the pairs are.
  let mine = false;
  let noRepo = false;
  const argvWithoutScope = argv.filter((entry) => {
    if (entry === NO_REPO_FLAG) {
      noRepo = true;
      return false;
    }
    if (entry !== MINE_FLAG) return true;
    mine = true;
    return false;
  });
  for (let index = 0; index < argvWithoutScope.length; index += 1) {
    const flag = argvWithoutScope[index] as string;
    if (!flags.includes(flag)) return `unexpected argument '${flag}'`;
    const value = argvWithoutScope[index + 1];
    if (value === undefined) return `${flag} needs a value`;
    values.set(flag, value);
    index += 1;
  }
  // The repository when this is one, and otherwise where we stand: a
  // configuration is a fact about a checkout, and a checkout that is not a
  // git repository still has one.
  if (noRepo && values.has("--repo-root")) return `--repo-root and ${NO_REPO_FLAG} name opposite things`;
  const here = workingDirectory();
  return {
    repoRoot: noRepo ? null : (values.get("--repo-root") ?? repoRootFor(here) ?? here),
    ...(values.has("--engine") ? { engine: values.get("--engine") as string } : {}),
    ...(values.has("--transport") ? { transport: values.get("--transport") as string } : {}),
    ...(values.has("--reviewer-transport")
      ? { reviewerTransport: values.get("--reviewer-transport") as string }
      : {}),
    ...(values.has("--authoring-model")
      ? { authoringModel: values.get("--authoring-model") as string }
      : {}),
    ...(values.has("--authoring-effort")
      ? { authoringEffort: values.get("--authoring-effort") as string }
      : {}),
    ...(values.has("--authoring-context-size")
      ? { authoringContextSize: values.get("--authoring-context-size") as string }
      : {}),
    ...(values.has("--reviewer-model")
      ? { reviewerModel: values.get("--reviewer-model") as string }
      : {}),
    ...(values.has("--auxiliary-model")
      ? { auxiliaryModel: values.get("--auxiliary-model") as string }
      : {}),
    ...(values.has("--mechanic") ? { mechanic: values.get("--mechanic") as string } : {}),
    ...(values.has("--mechanic-model")
      ? { mechanicModel: values.get("--mechanic-model") as string }
      : {}),
    ...(values.has("--credential")
      ? { credential: values.get("--credential") as string }
      : {}),
    ...(mine ? { mine: true } : {}),
  };
}

export async function configureVerb(argv: string[]): Promise<number> {
  if (argv.includes("-h") || argv.includes("--help")) {
    writeOut(usage());
    return EXIT_OK;
  }
  const options = parseConfigureArgs(argv);
  if (typeof options === "string") {
    writeErr(`dabbler configure: ${options}\n\n${usage()}`);
    return EXIT_USAGE;
  }
  let outcome: ConfigureOutcome;
  try {
    outcome = configure(options);
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    writeErr(`dabbler configure: ${error.message}\n`);
    return EXIT_REFUSED;
  }
  if (outcome.refusal !== null) {
    writeErr(`dabbler configure: ${outcome.refusal}\n`);
    return EXIT_REFUSED;
  }
  for (const warning of outcome.warnings) writeErr(`dabbler configure: warning: ${warning}\n`);
  writeOut(
    [
      ...outcome.changed.map((line) => `configure: ${line}`),
      // Two files, and the line names the one that was actually written:
      // the repository's overlay holds what a repository's session is run
      // with, and the user-level preferences hold what this operator chose.
      outcome.path === null
        ? "configure: written to this machine's preferences; it is the " +
          "default for the NEXT session."
        : `configure: written to ${outcome.path}; it is the default for the NEXT session.`,
      ...(outcome.stale === null
        ? []
        : [`configure: the next \`session start\` would refuse -- ${outcome.stale}`]),
      "",
    ].join("\n"),
  );
  return EXIT_OK;
}
