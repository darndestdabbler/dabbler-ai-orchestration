// Step (f) of the lifecycle: pack the session's work, then push it to the
// declared feed.
//
// A repository publishes because it said how. There is no build to infer
// from a language nobody named, so an absent `packaging` block is an answer
// rather than a gap -- and a block that cannot be run as written is refused
// at load, because a repository that declares nothing and one that declares
// something broken must never produce the same silence.
//
// The credential is named in configuration and never held there. It resolves
// at spawn into one argv element, is placed in no environment, and the
// command written to the record still carries the placeholder -- so the
// recorded command is the declared command, which is the thing anyone
// reading it wants.

import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { join, relative, resolve, sep } from "node:path";

import { childEnv, isSetBookkeeping, replaceAll, spawnSyncProgram, substitute } from "./checks.ts";
import { type RouterConfig, loadConfig } from "./config.ts";
import { sessionsDirFor } from "./evidence.ts";
import { GATE_PUBLISHED_WHEN_RELEASABLE, type GateResult, runGates, sessionChangedNothing } from "./gates.ts";
import { refuseIfResolvingFromSource } from "./resolution.ts";
import { commitAsFramework, repoRelativePath, repoRootFor, runGit, snapshotWorktreeTree } from "./journal.ts";
import {
  OUTCOME_FAILED,
  OUTCOME_PUBLISHED,
  OUTCOME_REFUSED,
  type Row,
  appendPackaging,
  packageOutputDir,
} from "./ledger.ts";
import { accountForOwnCommit } from "./land.ts";
import { readSessionState, sessionDisplayNumber } from "./progress.ts";
import { resolveSecret } from "./secretResolver.ts";
import { readText } from "./textfile.ts";
import { sessionIsReleasable } from "./writers.ts";
import { underRule } from "./rules.ts";

/**
 * What the framework supplies, and the only tokens it will substitute. A
 * placeholder outside this set is left alone: it is either the tool's own
 * syntax or a typo, and silently emptying it would be the worse of the two.
 */
export const PLACEHOLDER_OUTPUT = "{output}";
export const PLACEHOLDER_ARTIFACT = "{artifact}";
export const PLACEHOLDER_FEED = "{feed}";
export const PLACEHOLDER_SECRET = "{secret}";
/**
 * The version a module's pack is given (session 103 computes it: an
 * immutable dev version from the module's tree). A pack that names it and
 * runs where no version is known is refused rather than run with the
 * placeholder left in.
 */
export const PLACEHOLDER_VERSION = "{version}";

/**
 * What stands in the record where the value was. Deliberately the
 * placeholder itself rather than a row of asterisks: the recorded command is
 * then the declared command, which is what anyone reading it wants.
 */
export const REDACTION = PLACEHOLDER_SECRET;

// The record's own vocabulary, which `ledger.ts` owns: the close's gate must
// ask whether a row says `published`, and this module borrows that gate.
// Re-exported here because this is where a reader of packaging looks for it.
export { OUTCOME_FAILED, OUTCOME_PUBLISHED, OUTCOME_REFUSED };

export const STEP_PACK = "pack";
export const STEP_PUSH = "push";

export const DEFAULT_TIMEOUT_SECONDS = 900;

/**
 * How much of a command's output the record keeps. The tail, because that is
 * where a build tool puts the reason it stopped.
 */
export const MAX_OUTPUT_CHARS = 20_000;

/**
 * Below this a scrub is refused rather than performed. A one- or two-
 * character "secret" would match everywhere in ordinary output and turn the
 * record into redaction confetti; a credential that short is a
 * misconfiguration to surface, not something to publish with.
 */
export const MIN_SECRET_CHARS = 8;

/**
 * The declaration cannot be run as written. Refused at load, because a
 * repository that declares nothing and one that declares something broken
 * must never produce the same silence.
 */
export class PackagingConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PackagingConfigError";
  }
}

/**
 * Packaging could not proceed. Never an outcome: a publication that was
 * refused and one that failed at the feed are different facts, and both are
 * recorded as themselves.
 */
export class PackagingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PackagingError";
  }
}

export interface PackStep {
  readonly argv: readonly string[];
  readonly cwd: string;
  readonly timeoutSeconds: number;
  /** The argv names `{version}`, so the caller must supply one. */
  readonly usesVersion: boolean;
}

export interface PushStep {
  readonly argv: readonly string[];
  readonly feed: string;
  readonly secret: string;
  readonly secretSource: string;
  readonly cwd: string;
  readonly timeoutSeconds: number;
}

/**
 * A repository whose release is a TAG, not a pack and a push.
 *
 * Some repositories do not publish from the session's own machine, and
 * saying so is a declaration rather than an absence. This one is the
 * example: it releases the extension to the Marketplace from
 * `.github/workflows/publish-vscode.yml`, which fires on a `vsix-v*` tag
 * and authenticates with an environment secret that is not on any
 * developer's box. A `pack`/`push` block here would have to name a
 * credential this machine cannot hold and a feed this machine never
 * reaches, and the record would say a session published when a workflow
 * did.
 *
 * **The framework's act is the tag**, and the publish phase makes it once
 * the session has verified and landed: publication is preapproved after
 * the first release, a hold is declared before the work and never decided
 * here, and the CI environment's own approval is the consent this
 * framework does not remove. `dabbler release` is the same act by hand.
 * Nothing about the `published_when_releasable` gate moves -- it still
 * asks for a `published` row and this still has to earn one.
 */
export interface TagRelease {
  readonly kind: "tag";
}

export interface Declaration {
  readonly pack: PackStep;
  /**
   * Null for a block that declares a pack and no push: the artifacts stay in
   * the run's package folder, the handoff to whoever deploys them, and the
   * release is the tag.
   */
  readonly push: PushStep | null;
}

/**
 * One command that ran. `command` is what the record shows, so the secret
 * placeholder is still in it.
 */
export interface StepRun {
  readonly step: string;
  readonly command: string;
  readonly exitCode: number | null;
  readonly durationSeconds: number;
  readonly timedOut: boolean;
  readonly output: string;
  readonly artifact: string;
}

export function stepIsGreen(step: StepRun): boolean {
  return step.exitCode === 0;
}

export function stepAsRow(step: StepRun): Row {
  const row: Row = {
    step: step.step,
    command: step.command,
    exit_code: step.exitCode,
    duration_seconds: roundHalfEven(step.durationSeconds, 3),
    timed_out: step.timedOut,
    output: step.output,
  };
  if (step.artifact) row["artifact"] = step.artifact;
  return row;
}

/** What one attempt did, and why. This is the record. */
export interface PackagingRun {
  readonly outcome: string;
  readonly sessionNumber: number;
  readonly releasable: boolean;
  readonly refusal: string;
  readonly feed: string;
  readonly secretName: string;
  readonly treeDigest: string | null;
  readonly postTreeDigest: string | null;
  readonly treeMutated: boolean;
  readonly artifacts: readonly string[];
  readonly gates: readonly GateResult[];
  readonly steps: readonly StepRun[];
  readonly recordedAt: string;
  /**
   * A dry run that got all the way to the point where a real one would have
   * started packing. Never serialized and never filed: a rehearsal is not an
   * attempt, and a ledger that carried them could not be read as a history of
   * what was released.
   */
  readonly ready: boolean;
  /**
   * A dry run in a session that may not publish, whose packaging block
   * nonetheless loaded: the rehearsal proved the declaration and could go no
   * further. Never serialized, for the same reason as `ready`. It is the fact
   * a plan check can stand on -- "the declaration parses" is answerable
   * before the one session that publishes, and a rehearsal that exited 1 on
   * releasability alone told a check nothing it could use.
   */
  readonly declared: boolean;
  /**
   * What this attempt did beside its commands, one line each -- a folder
   * feed made because it was declared and not there. Never serialised: the
   * record is the commands and their outcome, and a line for a reader
   * beside them is not a fact the ledger answers for.
   */
  readonly notes: readonly string[];
  /** The identities the Marketplace did not serve when the asking ran out; only on a refusal. */
  readonly unserved?: readonly ServedAs[];
}

export function runIsPublished(run: PackagingRun): boolean {
  return run.outcome === OUTCOME_PUBLISHED;
}

export function runAsRecord(run: PackagingRun): Row {
  const record: Row = {
    outcome: run.outcome,
    session_number: run.sessionNumber,
    releasable: run.releasable,
    recorded_at: run.recordedAt || nowIso(),
  };
  if (run.refusal) record["refusal"] = run.refusal;
  if (run.feed) record["feed"] = run.feed;
  // Keyed on the FEED, not on the name. A run that reached a feed always
  // says which credential published it, and for an unauthenticated feed the
  // answer is the empty string -- which is a claim ("nothing authenticated
  // this") rather than the absence of one. Omitting it would also break the
  // schema outright: a `published` row requires `secret_name`, so a folder
  // feed would write a row nothing could read back.
  if (run.feed) record["secret_name"] = run.secretName;
  if (run.treeDigest !== null) record["tree_digest"] = run.treeDigest;
  if (run.treeMutated) {
    record["tree_mutated"] = true;
    record["post_tree_digest"] = run.postTreeDigest;
  }
  if (run.artifacts.length > 0) record["artifacts"] = [...run.artifacts];
  if (run.unserved !== undefined && run.unserved.length > 0) {
    record["unserved"] = run.unserved.map(({ identity, workflow }) => ({ identity, workflow }));
  }
  if (run.gates.length > 0) {
    record["gates"] = run.gates.map((gate) => ({
      name: gate.name,
      passed: gate.passed,
      remediation: gate.remediation,
    }));
  }
  // Keyed on the OUTCOME for the same reason `secret_name` is keyed on the
  // feed: a published row always says what ran, and for a tag release the
  // honest answer is nothing. `dabbler release` pushed the tag, CI holds the
  // credential, and no command ran in this process -- an empty list is that
  // claim, where an omitted key is the absence of one. The schema requires
  // `steps` of every publication, so omitting it wrote a row nothing could
  // read back: session 137 published 2.0.16 and 2.0.17 to the Marketplace
  // and could record neither, because the tag path had never once reached
  // this line until the tag check stopped demanding equality with HEAD.
  if (run.steps.length > 0 || run.outcome === OUTCOME_PUBLISHED) {
    record["steps"] = run.steps.map(stepAsRow);
  }
  return record;
}

/**
 * Python's `round()` is half-to-even, and JavaScript's `Math.round` is
 * half-away-from-zero. The recorded duration is compared byte for byte
 * against the Python router's, so the tie-breaking rule is ported rather
 * than approximated.
 */
function roundHalfEven(value: number, digits: number): number {
  const factor = 10 ** digits;
  const scaled = value * factor;
  const floored = Math.floor(scaled);
  const remainder = scaled - floored;
  let rounded: number;
  if (remainder > 0.5) rounded = floored + 1;
  else if (remainder < 0.5) rounded = floored;
  else rounded = floored % 2 === 0 ? floored : floored + 1;
  return rounded / factor;
}

/**
 * `datetime.now(timezone.utc).isoformat()`.
 *
 * Three differences from what `toISOString` gives, and each one is a byte
 * in a record other tools read. The offset is `+00:00`, never `Z`. The
 * fraction is six places, not three -- JavaScript's clock stops at
 * milliseconds, so the last three are the zeros Python would print. And a
 * whole-second value prints NO fraction at all, which is what `isoformat`
 * does and what a naive six-zero pad gets wrong.
 *
 * `journal.nowIso` states the same rule for local time; this one is UTC,
 * which is what the packaging record carries.
 */
function nowIso(date: Date = new Date()): string {
  const iso = date.toISOString();
  const base = iso.slice(0, 19);
  const millis = date.getUTCMilliseconds();
  const fraction = millis === 0 ? "" : `.${String(millis).padStart(3, "0")}000`;
  return `${base}${fraction}+00:00`;
}

// --- The declaration ---------------------------------------------------------

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function argvOf(block: Record<string, unknown>, label: string): string[] {
  const argv = block["argv"];
  if (!Array.isArray(argv) || argv.length === 0) {
    throw new PackagingConfigError(`${label}.argv must be a non-empty list`);
  }
  if (!argv.every((a) => typeof a === "string" && a.trim() !== "")) {
    throw new PackagingConfigError(`${label}.argv must be non-empty strings`);
  }
  return argv.map((a) => String(a));
}

function timeoutOf(block: Record<string, unknown>, label: string): number {
  const value = block["timeout_seconds"];
  if (value === undefined || value === null) return DEFAULT_TIMEOUT_SECONDS;
  // Python's `float()` takes a number or a numeric string and rejects
  // everything else; `Number()` would take `true` and the empty string, so
  // the accepted shapes are written out rather than delegated.
  const seconds =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(seconds)) {
    throw new PackagingConfigError(`${label}.timeout_seconds must be a number`);
  }
  if (seconds <= 0) {
    throw new PackagingConfigError(
      `${label}.timeout_seconds must be greater than zero`,
    );
  }
  return seconds;
}

/**
 * Whether pushing to this feed needs a credential at all.
 *
 * A folder is a NuGet source, an npm `file:` target and a Maven local
 * repository, and none of them authenticates anything -- `dotnet nuget push
 * … --api-key x` to a directory ignores the key entirely. Demanding one
 * anyway is what the csv-model trial hit: to satisfy this router the
 * operator had to declare `DABBLER_FEED_PAT` and export a placeholder value
 * for a folder on their own disk. It also had a second bite, because the
 * redactor blanks the resolved value wherever it appears in captured
 * output -- so an operator who picked a natural word watched every
 * occurrence of it disappear from the transcript.
 *
 * **It fails safe.** A value this cannot positively identify as a path on
 * disk is treated as a feed that needs a credential, so the only way to
 * lose the requirement is to name something that is unmistakably local. A
 * bare token with no scheme and no separator (`internal-feed`) is exactly
 * the ambiguous case, and it keeps the requirement -- that is the only
 * shape left ambiguous, because a network feed is named by a URL, a URL has
 * a scheme, and anything with a separator and no scheme is a directory.
 */
export function feedTakesCredential(feed: string): boolean {
  const value = feed.trim();
  if (value === "") return true;
  // `file://` is a filesystem path that happens to be spelled as a URL.
  if (/^file:\/\//i.test(value)) return false;
  // Any other scheme is a network feed: nuget.org, an Azure Artifacts URL,
  // a GitHub Packages registry.
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) return true;
  // `C:\feed`, `D:/feed`, and the drive-RELATIVE `C:feed\local`, which is
  // still unambiguously a path on disk -- it names a drive.
  if (/^[A-Za-z]:/.test(value)) return false;
  // A UNC share, and a POSIX absolute path.
  if (value.startsWith("\\\\") || value.startsWith("/")) return false;
  // Anything with a path separator and no scheme: `./feed`, `../feed`,
  // `feeds/local`, `feeds\local`. A network feed is named by a URL and a URL
  // has a scheme, which was ruled out above -- so a separator at this point
  // is a directory and not a host.
  if (/[\\/]/.test(value)) return false;
  return true;
}

/**
 * The feed as the push tool receives it: a folder feed spelled relative to
 * the repository is made absolute, because `dotnet nuget push` refuses
 * `../feed` as "invalid" where it takes `D:\feed`, and a declaration that
 * reads as a path to the credential rule above must reach the tool as one.
 * A URL, an absolute path, a UNC share or `file://` passes as declared.
 */
export function feedAsPushed(root: string, feed: string): string {
  const value = feed.trim();
  if (feedTakesCredential(value)) return feed;
  if (/^file:\/\//i.test(value) || /^[A-Za-z]:/.test(value)) return feed;
  if (value.startsWith("\\\\") || value.startsWith("/")) return feed;
  return resolve(root, value);
}

/**
 * A folder feed that is declared and not there is made, by whichever act
 * first needs it: the push, and the candidate's pack, whose restore reads
 * the feed as a package source and fails (NU1301) on a folder that does
 * not exist. The sample's engine made the folder by hand before declaring
 * its plan, because no step can name a path outside the tree. A feed with
 * a host is untouched, and so is a folder that exists. Returns the one
 * line that says what was made, or null.
 */
export function ensureFolderFeed(root: string, feed: string): string | null {
  const value = feed.trim();
  if (feedTakesCredential(value)) return null;
  const path = /^file:\/\//i.test(value) ? fileURLToPath(value) : feedAsPushed(root, value);
  if (existsSync(path)) return null;
  mkdirSync(path, { recursive: true });
  return `created the folder feed ${path}`;
}

/** The `packaging` block under `modules.<slug>`, or null when the slug has none. */
function moduleBlock(config: RouterConfig | null, module: string): unknown {
  const modules = asRecord((config ?? {})["modules"]);
  if (modules === null) return null;
  const entry = asRecord(modules[module]);
  if (entry === null) return null;
  const block = entry["packaging"];
  return block === undefined ? null : block;
}

function requirePlaceholders(
  argv: readonly string[],
  required: readonly string[],
  label: string,
): void {
  const joined = argv.join(" ");
  const missing = required.filter((token) => !joined.includes(token));
  if (missing.length > 0) {
    throw new PackagingConfigError(
      `${label}.argv is missing ${missing.join(", ")}. The framework ` +
        "supplies these, and a command that does not take them takes " +
        "them from somewhere the record cannot see.",
    );
  }
}

/**
 * This repository's packaging declaration, or `null` for one that declares
 * none.
 *
 * `null` is an answer, not a gap: a repository publishes because it said how,
 * and there is no build to infer from a language nobody named.
 */
/** The `release:` key of one already-parsed packaging block, validated. */
function readTagRelease(packaging: Record<string, unknown>): TagRelease | null {
  if (packaging["release"] === undefined) return null;
  if (packaging["release"] !== "tag") {
    throw new PackagingConfigError(
      'packaging.release must be "tag" -- the only release this framework ' +
        "makes without a feed of its own is an annotated tag that CI " +
        `publishes from; got ${JSON.stringify(packaging["release"])}`,
    );
  }
  // A repository releases ONE way. `release: tag` and a `pack`/`push` pair
  // are two different accounts of what step (f) does, and a block carrying
  // both would leave the record unable to say which one it describes.
  if (packaging["pack"] !== undefined || packaging["push"] !== undefined) {
    throw new PackagingConfigError(
      "packaging declares `release: tag` and a pack/push pair: a repository " +
        "releases one way, and a block that claims both leaves the record " +
        "unable to say which one it describes.",
    );
  }
  return { kind: "tag" };
}

/**
 * The tag-release declaration, where the block carries one.
 *
 * Read with the same module-then-root rule as `loadDeclaration`, because a
 * module publishes the way its own block says and the root answers
 * otherwise; the two readers are never both non-null for one block.
 */
export function loadTagRelease(
  config: RouterConfig | null,
  module: string | null = null,
): TagRelease | null {
  const perModule = module === null ? null : moduleBlock(config, module);
  const block = perModule ?? (config ?? {})["packaging"];
  if (block === undefined || block === null) return null;
  const packaging = asRecord(block);
  if (packaging === null) return null;
  return readTagRelease(packaging);
}

export function loadDeclaration(
  config: RouterConfig | null,
  module: string | null = null,
): Declaration | null {
  // A module's own block, when the root `modules:` mapping carries one for
  // its slug, answers for that module; the root block answers otherwise --
  // so a solution with one feed declares it once, and a module with its
  // own feed says so beside its slug. `moduleConfigs` (modules.ts) is what
  // holds the mapping to the manifest; here only the shape is read.
  const perModule = module === null ? null : moduleBlock(config, module);
  const block = perModule ?? (config ?? {})["packaging"];
  if (block === undefined || block === null) return null;
  const packaging = asRecord(block);
  if (packaging === null) {
    throw new PackagingConfigError(
      `${perModule === null ? "packaging" : `modules.${module}.packaging`} must be a mapping`,
    );
  }

  // A tag release declares no pack and no push, so this reader has nothing
  // to return for one. `loadTagRelease` is the reader that does, and it is
  // called here so that a malformed `release:` is refused by whichever of
  // the two a caller reaches first.
  if (readTagRelease(packaging) !== null) return null;

  const packBlock = asRecord(packaging["pack"]);
  if (packBlock === null) {
    throw new PackagingConfigError(
      "packaging.pack must be a mapping; a packaging block declares a pack, " +
        "and a push beside it where the artifacts go to a feed -- a push with " +
        "nothing to send is a typo.",
    );
  }
  const pack = packBlock;
  const packArgv = argvOf(pack, "packaging.pack");
  requirePlaceholders(packArgv, [PLACEHOLDER_OUTPUT], "packaging.pack");
  const packStep: PackStep = {
    argv: packArgv,
    cwd: String(pack["cwd"] ?? ""),
    timeoutSeconds: timeoutOf(pack, "packaging.pack"),
    usesVersion: packArgv.join(" ").includes(PLACEHOLDER_VERSION),
  };

  // No push: the artifacts are the handoff, and the release is the tag.
  if (packaging["push"] === undefined) return { pack: packStep, push: null };
  const pushBlock = asRecord(packaging["push"]);
  if (pushBlock === null) {
    throw new PackagingConfigError("packaging.push must be a mapping, or left out to push nothing.");
  }
  const push = pushBlock;

  const pushArgv = argvOf(push, "packaging.push");

  // The feed is read BEFORE the placeholders are required, because what the
  // feed IS decides whether one of them is required at all.
  const feed = String(push["feed"] ?? "").trim();
  if (!feed) {
    throw new PackagingConfigError(
      "packaging.push.feed must name the feed. It is substituted into " +
        "the command that runs, so the recorded destination is a fact " +
        "about what happened rather than a caption beside it.",
    );
  }
  const authenticated = feedTakesCredential(feed);
  requirePlaceholders(
    pushArgv,
    authenticated
      ? [PLACEHOLDER_ARTIFACT, PLACEHOLDER_FEED, PLACEHOLDER_SECRET]
      : [PLACEHOLDER_ARTIFACT, PLACEHOLDER_FEED],
    "packaging.push",
  );

  const secret = String(push["secret"] ?? "").trim();
  if (!secret && authenticated) {
    throw new PackagingConfigError(
      "packaging.push.secret must name the credential — the name, " +
        "never the value. Values live in the environment or a " +
        "registered secret backend, exactly as a provider's " +
        "api_key_env does.",
    );
  }

  return {
    pack: packStep,
    push: {
      argv: pushArgv,
      feed,
      secret,
      secretSource: String(push["secret_source"] ?? "") || "env",
      cwd: String(push["cwd"] ?? ""),
      timeoutSeconds: timeoutOf(push, "packaging.push"),
    },
  };
}

// --- Redaction, execution ------------------------------------------------------

/**
 * Remove the resolved value from anything about to be written down.
 *
 * A short value is left alone rather than scrubbed: it would match inside
 * ordinary words and bury the output under redactions, and a credential that
 * short is a misconfiguration the record should show plainly.
 */
export function redact(text: string, secret: string | null): string {
  if (!text || !secret || secret.length < MIN_SECRET_CHARS) return text;
  return replaceAll(text, secret, REDACTION);
}

function tail(text: string): string {
  if (text.length <= MAX_OUTPUT_CHARS) return text;
  return "...[truncated]...\n" + text.slice(-MAX_OUTPUT_CHARS);
}

/** Python's `%g`, for the one place the timeout is written into text. */
function formatG(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  if (value !== 0 && (Math.abs(value) < 1e-4 || Math.abs(value) >= 1e6)) {
    const [mantissa, exponent] = value.toExponential(5).split("e");
    const sign = exponent!.startsWith("-") ? "-" : "+";
    const digits = exponent!.replace(/^[+-]/, "").padStart(2, "0");
    return `${trimZeros(mantissa!)}e${sign}${digits}`;
  }
  return trimZeros(value.toPrecision(6));
}

function trimZeros(text: string): string {
  return text.includes(".") ? text.replace(/\.?0+$/, "") : text;
}

/** Remove a step's scratch folder; null when it is gone, else why it is not. */
type ScratchRemover = (path: string) => string | null;

let removeScratch: ScratchRemover = (path) => {
  try {
    rmSync(path, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
};

/** Stand in for the scratch folder's removal; returns the restore. */
export function setScratchRemover(remover: ScratchRemover): () => void {
  const held = removeScratch;
  removeScratch = remover;
  return () => {
    removeScratch = held;
  };
}

export interface RunStepOptions {
  readonly cwd: string;
  readonly timeoutSeconds: number;
  readonly secret?: string | null;
  readonly artifact?: string;
}

/**
 * Run one declared command and report what it did.
 *
 * `spawnArgv` carries the resolved credential; `recordArgv` carries the
 * placeholder, and it is the one that is written down. The environment is
 * `childEnv`, so the process inherits an allowlist rather than whatever the
 * operator's shell happened to hold.
 */
export function runStep(
  step: string,
  spawnArgv: readonly string[],
  recordArgv: readonly string[],
  options: RunStepOptions,
): StepRun {
  const command = recordArgv.join(" ");
  const started = process.hrtime.bigint();
  const secret = options.secret ?? null;
  const scratch = mkdtempSync(join(tmpdir(), "dabbler-package-"));
  let exitCode: number | null = null;
  let timedOut = false;
  let output = "";
  try {
    // Through the one door every argv goes through: on Windows `mvn`, `npm`
    // and `gradle` are `.cmd` shims, and a bare spawn cannot start one.
    const completed = spawnSyncProgram(spawnArgv, {
      cwd: options.cwd,
      env: childEnv(scratch),
      timeout: Math.round(options.timeoutSeconds * 1000),
      encoding: "utf8",
    });
    // Python merges the child's stderr into its stdout pipe. Node keeps two,
    // so they are concatenated in the order that merge would have produced
    // for a command that writes one stream and then the other.
    const merged = (completed.stdout ?? "") + (completed.stderr ?? "");
    if (completed.error !== undefined && isTimeout(completed)) {
      timedOut = true;
      output = merged + `\n[timed out after ${formatG(options.timeoutSeconds)}s]`;
    } else if (completed.error !== undefined) {
      // A command that could not start is a failed step, not a crash:
      // "dotnet is not installed on this machine" belongs in the record
      // beside the command that needed it.
      const error = completed.error as NodeJS.ErrnoException;
      output = `[could not start: ${error.code ?? error.name}: ${error.message}]`;
    } else {
      exitCode = completed.status;
      output = merged;
    }
  } finally {
    // The command's result is already decided. A build server that inherited
    // this TEMP can still hold files in it, and that is a folder left behind,
    // never a failed pack.
    const why = removeScratch(scratch);
    if (why !== null) output += `\n[warning: the scratch folder ${scratch} was left behind: ${why}]`;
  }
  return {
    step,
    command,
    exitCode,
    durationSeconds: Number(process.hrtime.bigint() - started) / 1e9,
    timedOut,
    output: tail(redact(output, secret)),
    artifact: options.artifact ?? "",
  };
}

function isTimeout(completed: {
  error?: Error;
  signal?: NodeJS.Signals | null;
}): boolean {
  const code = (completed.error as NodeJS.ErrnoException | undefined)?.code;
  return code === "ETIMEDOUT" || completed.signal === "SIGTERM";
}

// --- The output directory ----------------------------------------------------

/**
 * An empty directory of this run's own, replacing whatever was there.
 *
 * Replacing rather than reusing is the whole guarantee: everything found in
 * it afterwards was built by the command that just ran, so no stale artifact
 * can be swept into a push.
 */
export function prepareOutputDir(
  repoRoot: string,
  sessionNumber: number,
): string {
  const target = packageOutputDir(repoRoot, sessionNumber);
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  return target;
}

/**
 * Everything pack produced, named relative to the output directory and in a
 * stable order.
 */
export function artifactsIn(outputDir: string): string[] {
  try {
    if (!statSync(outputDir).isDirectory()) return [];
  } catch {
    return [];
  }
  const found: string[] = [];
  const walk = (directory: string): void => {
    let entries: string[];
    try {
      entries = readdirSync(directory);
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = join(directory, entry);
      let stats;
      try {
        stats = statSync(full);
      } catch {
        continue;
      }
      if (stats.isDirectory()) walk(full);
      else if (stats.isFile()) {
        found.push(relative(outputDir, full).split(sep).join("/"));
      }
    }
  };
  walk(outputDir);
  return found.sort();
}

// --- The repository's one version, and the tag that releases it ------------
//
// These live here rather than beside `dabbler release` because they are
// facts about what this repository RELEASES, and two callers need them: the
// verb that tags, and the packaging run that records whether the tag
// happened. A copy in each is how the tag shape and the stamping rule come
// to disagree.

/** The version a workspace package declares. */
export function packageVersion(repoRoot: string, relPath: string): string | null {
  try {
    const doc = JSON.parse(readText(`${repoRoot}/${relPath}`)) as { version?: string };
    return typeof doc.version === "string" ? doc.version : null;
  } catch {
    return null;
  }
}

/**
 * What the extension declares it takes from the router, or null.
 *
 * Read from either field, because which one holds it is the manifest's
 * business and not this check's. It is a DEV dependency: esbuild takes the
 * router into `dist/dabbler.cjs` at build time and nothing under
 * `node_modules/` is loaded at runtime, so declaring it as a runtime
 * dependency made a plain `vsce package` resolve a production tree the
 * extension does not have. What this function is for is unchanged and is
 * the reason it reads both -- the bundled router must be the version being
 * released, and a manifest that names another is a build wrapping
 * something else.
 */
export function declaredRouterDependency(repoRoot: string): string | null {
  try {
    const doc = JSON.parse(
      readText(`${repoRoot}/tools/dabbler-ai-orchestration/package.json`),
    ) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
    return (
      doc.dependencies?.["dabbler-ai-router"] ??
      doc.devDependencies?.["dabbler-ai-router"] ??
      null
    );
  } catch {
    return null;
  }
}

/** One version, or the sentence saying why this repository does not have one. */
export interface ReleaseVersion {
  readonly version: string | null;
  readonly reason: string;
}

/** What `version.json` declares, or null when it declares nothing usable. */
export function canonicalVersion(repoRoot: string): string | null {
  try {
    const doc = JSON.parse(readText(`${repoRoot}/version.json`)) as { version?: unknown };
    const declared = doc.version;
    return typeof declared === "string" && /^\d+\.\d+\.\d+(-[\w.]+)?$/.test(declared)
      ? declared
      : null;
  } catch {
    return null;
  }
}

/** An identity a release must be served under, and the workflow that publishes it. */
export interface ServedAs {
  /** `<publisher>.<name>`, as the Marketplace gallery knows the extension. */
  readonly identity: string;
  /** The repository-relative workflow file that publishes it, named in a stop. */
  readonly workflow: string;
}

/**
 * What `version.json`'s `served_as` says this repository's release is served
 * as -- empty where it names nothing, which is every repository that does
 * not publish to the Marketplace. A fact about the repository and not the
 * router, which ships to repositories that publish nothing.
 */
export function servedAs(repoRoot: string): ServedAs[] {
  let doc: Record<string, unknown>;
  try {
    doc = JSON.parse(readText(join(repoRoot, "version.json"))) as Record<string, unknown>;
  } catch {
    return [];
  }
  const declared = doc["served_as"];
  if (declared === undefined) return [];
  const malformed = () =>
    new PackagingConfigError(
      'version.json\'s served_as must be a list of {"identity": "<publisher>.<name>", "workflow": "<file>"}',
    );
  if (!Array.isArray(declared)) throw malformed();
  return declared.map((entry) => {
    const { identity, workflow } = (entry ?? {}) as Record<string, unknown>;
    if (typeof identity !== "string" || !/^[^.\s]+\.[^.\s]+$/.test(identity)) throw malformed();
    if (typeof workflow !== "string" || workflow.trim() === "") throw malformed();
    return { identity, workflow };
  });
}

const MARKETPLACE_QUERY =
  "https://marketplace.visualstudio.com/_apis/public/gallery/extensionquery";

/**
 * The versions the Marketplace says it serves, newest first, from its own
 * answer.
 *
 * Split out as a pure function so the SUITE can hold the parsing over a
 * canned payload while the check itself reaches the network: a test that
 * asked the Marketplace would be a test of the Marketplace.
 */
export function servedVersions(payload: unknown): string[] | null {
  const results = (payload as { results?: unknown[] })?.results;
  // Null and not an empty list: an answer this reader does not recognise
  // says nothing about what is published, and "the Marketplace serves no
  // version" is a claim. A changed schema would otherwise be reported as a
  // missing release, which is the wrong thing to tell somebody mid-release.
  if (!Array.isArray(results)) return null;
  const first = results[0];
  const extensions = (first as { extensions?: unknown[] })?.extensions;
  if (first !== undefined && !Array.isArray(extensions)) return null;
  const extension = Array.isArray(extensions) ? extensions[0] : undefined;
  const versions = (extension as { versions?: unknown[] })?.versions;
  // A query that matched no extension answers with no rows, and that IS
  // "serves nothing" rather than an unreadable answer.
  if (extension === undefined) return [];
  if (!Array.isArray(versions)) return null;
  return versions
    .map((entry) => (entry as { version?: unknown })?.version)
    .filter((version): version is string => typeof version === "string" && version !== "");
}

/**
 * What the Marketplace answered about one identity: the version is served;
 * it is not (with the newest it does serve, if any); or nothing was learned,
 * and why -- which is a different sentence from "not served".
 */
export type Served =
  | { readonly kind: "served" }
  | { readonly kind: "not-served"; readonly newest: string | null }
  | { readonly kind: "unknown"; readonly why: string };

/**
 * Ask the Marketplace whether it serves `version` of `identity`.
 *
 * A workflow reporting success and a registry serving the version are
 * different facts; set 133 found the gap once, and six releases of the
 * Visual Studio extension were refused by its publishing tool while every
 * release session recorded `published`. A read, and only a read.
 */
export async function marketplaceServes(identity: string, version: string): Promise<Served> {
  let payload: unknown;
  try {
    const response = await fetch(MARKETPLACE_QUERY, {
      method: "POST",
      headers: {
        // The gallery API answers only to a version it knows; 3.0-preview.1
        // is what `vsce` itself asks for.
        Accept: "application/json;api-version=3.0-preview.1",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        filters: [{ criteria: [{ filterType: 7, value: identity }], pageNumber: 1, pageSize: 1 }],
        // 0x1: include versions. The flags are a bitmask the gallery defines.
        flags: 0x1,
      }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!response.ok) return { kind: "unknown", why: `the Marketplace answered ${response.status}` };
    payload = await response.json();
  } catch (error) {
    return {
      kind: "unknown",
      why: `the Marketplace could not be reached: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
  const served = servedVersions(payload);
  if (served === null) return { kind: "unknown", why: "the Marketplace answered in a shape this reader does not recognise" };
  return served.includes(version) ? { kind: "served" } : { kind: "not-served", newest: served[0] ?? null };
}

/**
 * How long a release asks the Marketplace before it stops. The publish job
 * waits on a person's approval in GitHub and then takes minutes, so this is
 * a bound on a person and a gallery, not on a process. Measured on the
 * clock, not in asks: one ask that times out takes as long as the gallery's
 * own timeout, and the publish job's deadline is set from this number.
 */
export const SERVED_WAIT_SECONDS = 20 * 60;
const SERVED_ASK_EVERY_SECONDS = 60;

export interface ConfirmServedOptions {
  /** Asks one identity; the Marketplace unless a test answers instead. */
  readonly ask?: (identity: string, version: string) => Promise<Served>;
  readonly waitSeconds?: number;
  readonly everySeconds?: number;
  readonly sleep?: (ms: number) => Promise<void>;
  /** The clock the wait is measured on, in milliseconds. */
  readonly now?: () => number;
}

let servedAsking: ConfirmServedOptions = {};

/**
 * Stand in for the Marketplace and the clock wherever `confirmServed` is
 * reached without options -- the `packaging` verb a release session runs.
 * Returns the restore.
 */
export function setServedAsking(options: ConfirmServedOptions): () => void {
  const held = servedAsking;
  servedAsking = options;
  return () => {
    servedAsking = held;
  };
}

/**
 * A published release, kept published only once the Marketplace serves its
 * version under every identity `version.json` names.
 *
 * A tag on origin is what CI publishes FROM, not proof that it did: six
 * releases of the Visual Studio extension were refused by its publishing
 * tool while each session recorded `published`. So the row waits on the
 * question that is the fact. Where the wait runs out, the run becomes a
 * refusal naming each identity not found served and the workflow that
 * publishes it. A run that did not publish, or a repository that names no
 * identity, is returned as it came.
 */
export async function confirmServed(
  root: string,
  run: PackagingRun,
  options: ConfirmServedOptions = servedAsking,
): Promise<PackagingRun> {
  if (run.outcome !== OUTCOME_PUBLISHED) return run;
  const identities = servedAs(root);
  const version = canonicalVersion(root);
  if (identities.length === 0 || version === null) return run;
  const ask = options.ask ?? marketplaceServes;
  const waitSeconds = options.waitSeconds ?? SERVED_WAIT_SECONDS;
  const everySeconds = options.everySeconds ?? SERVED_ASK_EVERY_SECONDS;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((done) => setTimeout(done, ms)));
  const now = options.now ?? Date.now;
  const until = now() + waitSeconds * 1000;
  type NotServed = Exclude<Served, { readonly kind: "served" }>;
  let pending: readonly ServedAs[] = identities;
  let unanswered: readonly NotServed[] = [];
  for (;;) {
    const answers = await Promise.all(pending.map(({ identity }) => ask(identity, version)));
    pending = pending.filter((_, index) => answers[index]!.kind !== "served");
    unanswered = answers.filter((answer): answer is NotServed => answer.kind !== "served");
    if (pending.length === 0) return run;
    // No ask starts that the wait would end during its pause.
    if (now() + everySeconds * 1000 > until) break;
    await sleep(everySeconds * 1000);
  }
  // "Not served" is a fact the Marketplace stated; "unknown" is a question it
  // did not answer, and is never reported as the other.
  const each = pending.map(({ identity, workflow }, index) => {
    const answer = unanswered[index]!;
    const said =
      answer.kind === "unknown"
        ? `nothing was learned: ${answer.why}`
        : answer.newest === null
          ? "the Marketplace serves no version of it"
          : `the Marketplace serves ${answer.newest}, not ${version}`;
    return `${identity} (${said}; ${workflow} publishes it)`;
  });
  const minutes = Math.round(waitSeconds / 60);
  return {
    ...run,
    outcome: OUTCOME_REFUSED,
    refusal:
      `${run.artifacts.join(", ") || "the release"} went out, and after ${minutes} minute(s) of asking, ` +
      `${version} was not found served under ${each.join("; ")}. A publish that waits on its approval ` +
      "in GitHub, or failed and was re-run there, is asked about again by asking for the next instruction.",
    steps: [],
    unserved: pending,
  };
}


/**
 * The repository's ONE version, and whether every manifest carries it.
 *
 * The router used to carry its own number and the extension another -- an
 * install showed router 2.0.0 beside extension 2.7.0, which is two things
 * where the operator has one. `version.json` is now the source and nothing
 * else is authored: `npm run stamp:version` writes it into both manifests,
 * the extension's dependency on the router, and the lock file.
 *
 * This asks whether that stamping is current, and `dabbler release` asks it
 * before it tags -- because a stale manifest is exactly the thing that would
 * otherwise become public as two artifacts nobody can say the version of.
 * The remedy is named rather than left to be worked out: three literals
 * hand-synchronised is the state this replaced.
 */
export function releaseVersion(repoRoot: string): ReleaseVersion {
  const canonical = canonicalVersion(repoRoot);
  if (canonical === null) {
    return {
      version: null,
      reason:
        "version.json does not declare a version, and it is the one file that " +
        "does: every manifest is stamped from it by `npm run stamp:version`",
    };
  }
  const stale: string[] = [];
  const router = packageVersion(repoRoot, "packages/router/package.json");
  const extension = packageVersion(
    repoRoot,
    "tools/dabbler-ai-orchestration/package.json",
  );
  if (router !== canonical) stale.push(`packages/router/package.json declares ${router}`);
  if (extension !== canonical) {
    stale.push(`tools/dabbler-ai-orchestration/package.json declares ${extension}`);
  }
  // Exactly, and it must be there. The extension BUNDLES the router, so a
  // dependency naming any other version is a Marketplace build wrapping
  // something else -- and a range that merely contains the number ("^2.0.0"
  // for 2.8.0, or 12.8.0 for 2.8.0) is not this version being named.
  const dependency = declaredRouterDependency(repoRoot);
  if (dependency !== canonical) {
    stale.push(
      `the extension depends on dabbler-ai-router ${dependency ?? "nothing"}`,
    );
  }
  if (stale.length > 0) {
    return {
      version: null,
      reason:
        `version.json declares ${canonical}, and ${stale.join("; ")}. ` +
        "Run `npm run stamp:version` -- the manifests are stamped from that " +
        "file, never edited beside it",
    };
  }
  return { version: canonical, reason: "" };
}

// --- The stamp: a release sets its own version -------------------------------
//
// Setting the version is mechanical -- one file written, the manifests copied
// from it, the changelog's Unreleased entries given a heading -- so a release
// session does it itself rather than refusing until an ordinary session has.

const VERSION_PARTS = /^(\d+)\.(\d+)\.(\d+)(?:-([\w.]+))?$/;

/** Whether `candidate` is a later version than `current`; a prerelease is below its release. */
export function isNewerVersion(candidate: string, current: string): boolean {
  const a = VERSION_PARTS.exec(candidate);
  const b = VERSION_PARTS.exec(current);
  if (a === null || b === null) return false;
  for (let i = 1; i <= 3; i += 1) {
    const diff = Number(a[i]) - Number(b[i]);
    if (diff !== 0) return diff > 0;
  }
  const [preA, preB] = [a[4], b[4]];
  if (preA === undefined) return preB !== undefined;
  if (preB === undefined) return false;
  // Semver's order: identifier by identifier, a number numerically and below
  // any word, and a prerelease that is a prefix of another below it.
  const [idsA, idsB] = [preA.split("."), preB.split(".")];
  for (let i = 0; i < Math.min(idsA.length, idsB.length); i += 1) {
    const [x, y] = [idsA[i]!, idsB[i]!];
    if (x === y) continue;
    const [numX, numY] = [/^\d+$/.test(x), /^\d+$/.test(y)];
    if (numX && numY) return Number(x) > Number(y);
    if (numX !== numY) return numY;
    return x > y;
  }
  return idsA.length > idsB.length;
}

/**
 * How a repository stamps its version, declared in version.json beside the
 * version it stamps: `stamp`, the repository's own command run after the
 * version is written, and `changelog`, the file whose Unreleased entries get
 * the version's heading. Both are optional.
 */
export interface StampDeclaration {
  /** The repository's own stamp command, run from the root after version.json is written; null runs none. */
  readonly argv: readonly string[] | null;
  /** The changelog whose Unreleased entries get the version's heading, repository-relative. */
  readonly changelog: string;
}

/** What a parsed version.json declares of its own stamp. */
export function readStamp(doc: Record<string, unknown>): StampDeclaration {
  const changelog = doc["changelog"];
  if (changelog !== undefined && (typeof changelog !== "string" || changelog.trim() === "")) {
    throw new PackagingConfigError("version.json's changelog must name a file, relative to the repository");
  }
  return {
    argv: doc["stamp"] === undefined ? null : argvOf({ argv: doc["stamp"] }, "version.json's stamp"),
    changelog: typeof changelog === "string" ? changelog.trim() : "CHANGELOG.md",
  };
}

/** `## [Unreleased]` followed by a heading for `version`, or the text unchanged. */
export function headUnreleased(text: string, version: string, date: string): string {
  if (text.includes(`## [${version}]`)) return text;
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  return text.replace(/^## \[Unreleased\][ \t]*(?=\r?$)/m, (heading) => `${heading}${eol}${eol}## [${version}] — ${date}`);
}

/** The paths `git status` reports changed or untracked, in git's spelling. */
function changedPaths(root: string): Set<string> {
  const status = runGit(root, ["status", "--porcelain", "-z", "--untracked-files=all"]);
  const paths = new Set<string>();
  const entries = status.code === 0 ? status.stdout.split("\0") : [];
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i]!;
    if (entry.length < 4) continue;
    paths.add(entry.slice(3));
    // A rename or copy names its source in the entry after it.
    if (entry[0] === "R" || entry[0] === "C") i += 1;
  }
  return paths;
}

/**
 * Undo what a stamp wrote: version.json and the changelog as they were, and
 * each other path as HEAD has it. Answers the paths it could not put back --
 * a held index lock refuses every git act here -- which the next start then
 * finds uncommitted and refuses, naming them, until a person undoes them.
 */
function putBack(
  root: string,
  written: readonly { readonly path: string; readonly text: string }[],
  others: readonly string[],
  staged: boolean,
): string[] {
  const left: string[] = [];
  for (const path of others) {
    if (runGit(root, ["cat-file", "-e", `HEAD:${path}`]).code === 0) {
      if (runGit(root, ["checkout", "-q", "HEAD", "--", path]).code !== 0) left.push(path);
    } else {
      runGit(root, ["rm", "--cached", "-q", "--ignore-unmatch", "--", path]);
      rmSync(join(root, ...path.split("/")), { force: true });
    }
  }
  for (const file of written) {
    writeFileSync(join(root, ...file.path.split("/")), file.text, "utf8");
    // Unstaged as well where it was added, or the index still holds the stamp's version of it.
    if (staged && runGit(root, ["reset", "-q", "--", file.path]).code !== 0) left.push(file.path);
  }
  return left;
}

/**
 * Stamp `version` into the repository, as a release session's start does:
 * version.json, the repository's stamp command, the changelog's heading,
 * committed as `Stamp <version>` and pushed where the branch has an upstream.
 * Nothing is owed, and nothing is done, where version.json already says the
 * version. A stamp that cannot be committed is put back whole, so the next
 * start finds it still owed and stamps afresh. Returns null, or why the stamp
 * did not finish.
 */
export function stampRelease(root: string, version: string, date: string): string | null {
  const declared = canonicalVersion(root);
  if (declared === version) return null;
  if (declared === null || !isNewerVersion(version, declared)) {
    return `version.json says ${declared ?? "no version"}, and ${version} is not newer, so there is nothing to stamp`;
  }
  const original = readText(join(root, "version.json"));
  const doc = JSON.parse(original) as Record<string, unknown>;
  const stamp = readStamp(doc);
  // Only what the stamp itself changes is committed or put back; anything the
  // tree already held is left as it was.
  const before = changedPaths(root);
  const written = [{ path: "version.json", text: original }];
  const stampOwn = () => [...changedPaths(root)].filter((path) => !before.has(path) && !written.some((file) => file.path === path));
  const failed = (why: string, staged = false): string => {
    const left = putBack(root, written, stampOwn(), staged);
    if (left.length === 0) return `${why}; the stamp was put back, so starting the release again stamps ${version} afresh`;
    return (
      `${why}; the stamp could not be put back in ${left.join(", ")}. Starting the release again refuses ` +
      `while they are uncommitted: undo them (\`git checkout HEAD -- <path>\`), and the release stamps ${version} afresh`
    );
  };
  writeFileSync(join(root, "version.json"), `${JSON.stringify({ ...doc, version }, null, 2)}\n`, "utf8");
  if (stamp.argv !== null) {
    const ran = runStep("stamp", stamp.argv, stamp.argv, { cwd: root, timeoutSeconds: DEFAULT_TIMEOUT_SECONDS });
    if (ran.exitCode !== 0) {
      const said = ran.output.trim().split(/\r?\n/).slice(-5).join("\n");
      return failed(`the stamp command \`${ran.command}\` failed:\n${said}\n`);
    }
  }
  const changelogPath = join(root, ...stamp.changelog.split("/"));
  if (existsSync(changelogPath)) {
    const text = readText(changelogPath);
    const headed = headUnreleased(text, version, date);
    if (headed !== text) {
      written.push({ path: stamp.changelog, text });
      writeFileSync(changelogPath, headed, "utf8");
    }
  }
  const paths = [...written.map((file) => file.path), ...stampOwn()];
  const added = runGit(root, ["add", "--", ...paths]);
  if (added.code !== 0) return failed(`git add failed: ${added.stderr.trim()}`);
  const committed = commitAsFramework(root, `Stamp ${version}`, paths);
  if (committed.code !== 0) return failed(`git commit failed: ${(committed.stderr || committed.stdout).trim()}`, true);
  accountForOwnCommit(root, sessionsDirFor(root));
  if (runGit(root, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]).code !== 0) return null;
  const pushed = runGit(root, ["push"]);
  return pushed.code === 0
    ? null
    : `the stamp was committed as \`Stamp ${version}\` and the push was refused: ${pushed.stderr.trim()}. Push it, then start the release again`;
}

/**
 * The tag an answer means. One, because there is one artifact.
 *
 * There were two until 2026-09-02, and an ORDER between them: the router to
 * npm first and the extension after, because the extension bundles the
 * router and a Marketplace version whose npm half was missing would be the
 * broken half-release. npm is retired -- the extension IS the distribution,
 * and `dist/dabbler.cjs` ships inside it -- so there is no half that can be
 * missing and nothing left to sequence.
 */
export function tagsFor(answer: string, version: string): string[] {
  if (answer === "release-candidate") return [`vsix-v${version}-rc1`];
  if (answer === "publish") return [`vsix-v${version}`];
  return [];
}


// --- The run -----------------------------------------------------------------

function currentSession(sessionsDir: string): number | null {
  const state = readSessionState(sessionsDir);
  if (!state) return null;
  const number = state["currentSession"];
  return typeof number === "number" ? number : null;
}

function refusal(
  sessionNumber: number,
  releasable: boolean,
  reason: string,
  gates: readonly GateResult[] = [],
): PackagingRun {
  return {
    outcome: OUTCOME_REFUSED,
    sessionNumber,
    releasable,
    refusal: reason,
    feed: "",
    secretName: "",
    treeDigest: null,
    postTreeDigest: null,
    treeMutated: false,
    artifacts: [],
    gates,
    steps: [],
    recordedAt: nowIso(),
    ready: false,
    declared: false,
    notes: [],
  };
}

/**
 * The commit a `ls-remote --tags` answer says the tag names, or null.
 *
 * An annotated tag answers on two lines -- the tag object, and the commit
 * it peels to under `^{}` -- and the peeled line is the one that matters:
 * the tag object's own SHA is not a commit and comparing it to HEAD would
 * refuse every annotated tag ever made. A lightweight tag answers on one
 * line, which already is the commit.
 */
export function taggedCommit(lsRemote: string, tag: string): string | null {
  let plain: string | null = null;
  for (const line of lsRemote.split(/\r?\n/)) {
    const [sha, ref] = line.split("\t");
    if (!sha || !ref) continue;
    if (ref.trim() === `refs/tags/${tag}^{}`) return sha.trim();
    if (ref.trim() === `refs/tags/${tag}`) plain = sha.trim();
  }
  return plain;
}

/**
 * Make the release tag and push it: the one act that publishes, done by the
 * run once the session has verified and landed. A local tag that exists
 * already is pushed as it is, so a run that made the tag and lost the push
 * finishes on the next call; a push that fails takes the local tag with
 * it, so a retry is not refused by its own half-finished attempt. Returns
 * null when the tag is on origin, else why it is not.
 */
export function pushReleaseTag(root: string, tag: string): string | null {
  const already = runGit(root, ["tag", "--list", tag]).stdout.trim() === tag;
  if (!already) {
    const made = runGit(root, ["tag", "-a", tag, "-m", `Release ${tag}`]);
    if (made.code !== 0) return `could not create ${tag}: ${made.stderr.trim()}`;
  }
  const pushed = runGit(root, ["push", "origin", tag]);
  if (pushed.code !== 0) {
    if (!already) runGit(root, ["tag", "-d", tag]);
    return `could not push ${tag}: ${pushed.stderr.trim()}`;
  }
  return null;
}

/**
 * Step (f) where the release is a tag: the run makes the tag where origin
 * has none, and records `published` once origin carries it at the commit
 * this session landed.
 *
 * A tag push publishes to everyone the moment CI sees it, and that is the
 * rule rather than the risk: once new or fixed functionality can be
 * delivered it is delivered, publication is preapproved after the first
 * release, and a session that must not ship says so in its plan before
 * the work -- never here. `published_when_releasable` is untouched: it
 * still wants a `published` row, and a session that was supposed to ship
 * and did not still cannot close as one that did.
 */
function tagReleaseRun(
  sessionsDir: string,
  root: string,
  sessionNumber: number,
  gates: readonly GateResult[],
  options: PackageOptions,
): PackagingRun {
  const agreed = releaseVersion(root);
  if (agreed.version === null) {
    return refusal(sessionNumber, true, `the release version is not settled: ${agreed.reason}`, gates);
  }
  const tag = tagsFor("publish", agreed.version)[0]!;
  if (options.dryRun === true) {
    return { ...refusal(sessionNumber, true, "", gates), ready: true, declared: true, feed: tag };
  }
  // On the REMOTE, not merely local. A tag that exists only here publishes
  // nothing: the workflow fires on what origin received, so a local tag
  // would let the record say published while the Marketplace served the
  // version before it.
  // BOTH patterns, and the second is not decoration: `ls-remote` matches
  // the refs its patterns name and nothing else, so asking for the tag
  // alone returns the tag OBJECT's line and never the peeled `^{}` one.
  // Session 137 shipped exactly that mistake for one publish attempt --
  // the object SHA was compared to a commit and every annotated tag was
  // refused -- and the test did not catch it, because the fake answered
  // with both lines regardless of what was asked.
  const onRemote = runGit(root, ["ls-remote", "--tags", "origin", tag, `${tag}^{}`]);
  if (onRemote.code !== 0) {
    return refusal(
      sessionNumber,
      true,
      `could not ask origin whether ${tag} exists: ${onRemote.stderr.trim()}`,
      gates,
    );
  }
  let tagged = taggedCommit(onRemote.stdout, tag);
  if (tagged === null) {
    // Not on origin: make it, at HEAD, which the land has already pushed.
    const why = pushReleaseTag(root, tag);
    if (why !== null) {
      return refusal(sessionNumber, true, `${tag} is not on origin and could not be made: ${why}`, gates);
    }
    // The commit the tag NAMES, not HEAD: a local tag that already existed
    // may point elsewhere, and the ancestry check below judges it.
    const named = runGit(root, ["rev-list", "-n", "1", tag]);
    if (named.code !== 0) {
      return refusal(sessionNumber, true, `could not read what ${tag} names: ${named.stderr.trim()}`, gates);
    }
    tagged = named.stdout.trim();
  }
  // The NAME is not the evidence; the commit under it is. A session whose
  // version bump was missed still declares a version that was released
  // before, from an older commit -- an ordinary release mistake, not an
  // exotic one -- and matching on the name alone would file a `published`
  // row for work CI never saw, which is precisely the claim
  // `published_when_releasable` exists to make impossible. The land phase
  // has already committed and pushed this session, so the tag has to name
  // that commit.
  const head = runGit(root, ["rev-parse", "HEAD"]);
  if (head.code !== 0) {
    return refusal(sessionNumber, true, `could not read HEAD: ${head.stderr.trim()}`, gates);
  }
  const headSha = head.stdout.trim();
  if (tagged !== headSha) {
    // Not equality, and the difference is the framework's own commit.
    //
    // Equality was this check's first shape, and against round 3's finding
    // it was right: a tag matched by NAME alone would file a `published`
    // row for a release CI made from an earlier commit. But the land writes
    // the session's verification bookkeeping AFTER `dabbler release` has
    // tagged -- `release` is deliberately a person's act and not a phase
    // advancing -- so HEAD moves past the tag by a commit the framework
    // itself made, carrying nothing that ships. Session 137, 2026-09-09,
    // published 2.0.16 to the Marketplace and could then never record it:
    // eight lines of `change-log.md` and `sessions.json` stood between the
    // tag and HEAD, and the only remedy the refusal named -- bump the
    // version -- would have shipped a new number for an artifact already
    // built under the old one, after a round that would end in another
    // bookkeeping commit. A ratchet with no fixed point.
    //
    // So the question is the one the gates already ask: has anything
    // MATERIAL moved? `isSetBookkeeping` is their filter and it is reused
    // here rather than restated, because a tag check and a gate that
    // disagree about what counts as a change is the defect itself. The
    // ancestry test is what keeps round 3's finding answered: a tag off
    // this history, or ahead of it, is not an earlier state of this work.
    const ancestry = runGit(root, ["merge-base", "--is-ancestor", tagged, headSha]);
    const drift =
      ancestry.code === 0
        ? runGit(root, ["diff", "--name-only", `${tagged}..${headSha}`])
        : null;
    if (drift !== null && drift.code !== 0) {
      return refusal(
        sessionNumber,
        true,
        `could not diff ${tag} against HEAD: ${drift.stderr.trim()}`,
        gates,
      );
    }
    const setRel = repoRelativePath(root, sessionsDir);
    const material =
      drift === null
        ? null
        : drift.stdout
            .split("\n")
            .map((line) => line.trim().replace(/\\/g, "/"))
            .filter((line) => line !== "")
            .filter((line) => !isSetBookkeeping(line, setRel));
    if (material === null || material.length > 0) {
      const shown = material ?? [];
      const preview = shown.slice(0, 5).join(", ");
      const suffix = shown.length > 5 ? ` (+${shown.length - 5} more)` : "";
      return refusal(
        sessionNumber,
        true,
        underRule(10, `${tag} is on origin but names commit ${tagged.slice(0, 12)}, and this ` +
          `session landed ${headSha.slice(0, 12)}. ` +
          (material === null
            ? `${tag} is not an ancestor of HEAD, so it names a commit this ` +
              "work never passed through rather than an earlier state of it."
            : `${material.length} path(s) that ship changed after it: ` +
              `${preview}${suffix}.`) +
          " A tag that was made for an earlier commit released that commit, " +
          "not this one: the usual cause is a version that was not bumped, " +
          "so the manifests still name a version already published. Bump " +
          "`version.json`, run `npm run stamp:version`, and release the " +
          "version this work is."),
        gates,
      );
    }
  }
  return {
    ...refusal(sessionNumber, true, "", gates),
    outcome: OUTCOME_PUBLISHED,
    // The tag IS the artifact here: it is what a person can look up, what
    // CI consumed, and what the Marketplace version can be traced back to.
    feed: "origin",
    artifacts: [tag],
    treeDigest: snapshotWorktreeTree(root),
  };
}

export interface PackageOptions {
  readonly config?: RouterConfig | null;
  readonly dryRun?: boolean;
  /** The version substituted for `{version}`; a pack that names it is refused without one. */
  readonly version?: string | null;
}

/**
 * Run step (f) for the session in flight, or refuse and say why.
 *
 * The refusals are ordered by what they cost to discover. Releasability is
 * first because it is free and because it is the one the declaration exists
 * for; the credential resolves before `pack` runs, so a missing PAT is not
 * discovered after a build has been paid for.
 */
export function packageSession(
  sessionsDir: string,
  options: PackageOptions = {},
): PackagingRun {
  const root = repoRootFor(sessionsDir);
  if (root === null) {
    throw new PackagingError(`not inside a git repository: ${sessionsDir}`);
  }
  const sessionNumber = currentSession(sessionsDir);
  if (sessionNumber === null) {
    throw new PackagingError(`no session is in flight under ${sessionsDir}`);
  }

  // Resolved against the set's own repository, not the working directory. A
  // set in another checkout would otherwise be packaged under this one's
  // overlay -- which is where the feed and the credential's name live.
  const config =
    options.config === undefined || options.config === null
      ? loadConfig(undefined, root)
      : options.config;

  const releasable = sessionIsReleasable(sessionsDir, sessionNumber);
  if (!releasable) {
    const refused = refusal(
      sessionNumber,
      false,
      underRule(10, `session ${sessionNumber} did not declare itself releasable at ` +
        "step (a), so it cannot publish. An absent declaration is a " +
        "refusal, not an unknown: declaring after the work is done is a " +
        "model deciding in hindsight what may reach a feed."),
    );
    // A rehearsal still reads the declaration, because that is the one
    // thing it can prove here: the block parses, the feed and the
    // credential's name are what they should be. A malformed block throws
    // the same way it would on the real run.
    return options.dryRun === true
      ? { ...refused, declared: loadDeclaration(config, moduleOfSession(sessionsDir, sessionNumber)) !== null }
      : refused;
  }

  const switched = refuseIfResolvingFromSource(repoRootFor(sessionsDir), "packaging");
  if (switched !== null) return refusal(sessionNumber, true, switched);

  // The session's module's own block answers for a module session, the root
  // block otherwise -- the same rule `module pack` reads by.
  const module = moduleOfSession(sessionsDir, sessionNumber);
  const tagRelease = loadTagRelease(config, module);
  const declaration = tagRelease === null ? loadDeclaration(config, module) : null;
  if (tagRelease === null && declaration === null) {
    return refusal(
      sessionNumber,
      true,
      "this repository declares no packaging block, so it publishes " +
        "nothing. That is a declaration rather than a gap — there is no " +
        "build to infer for an ecosystem nobody named.",
    );
  }

  // The close gates, asked exactly as the close asks them: no config is
  // passed, because the close passes none, and a session that changed
  // nothing -- every release session -- is judged as one, as the close judges it. Handing them a different one is
  // how packaging and the close come to disagree about whether the same
  // session was ready.
  //
  // One is left unasked, and it is the one that is about this:
  // `published_when_releasable` fails a releasable session with no packaging
  // run on its record, and this IS that run. Asked here it answers itself
  // wrongly -- the first publication would be refused for not having
  // happened yet, and no session could ever publish. It is omitted rather
  // than passed, so no reader can mistake its absence for a question that
  // was asked and answered; the close asks it, after this has written the
  // record it looks for.
  const gates = runGates(sessionsDir, {
    omit: [GATE_PUBLISHED_WHEN_RELEASABLE],
    noChange: sessionChangedNothing(sessionsDir),
  });
  const failed = gates.filter((gate) => !gate.passed);
  if (failed.length > 0) {
    const refused = refusal(
      sessionNumber,
      true,
      "step (f) runs after (e), and the evidence for the earlier " +
        "steps is not there: " +
        failed.map((g) => `${g.name}: ${g.remediation}`).join("; "),
      gates,
    );
    // A rehearsal proves the one thing it can prove here, in a releasable
    // session as in one that may not publish: the block loads. The evidence
    // for (a) through (e) is the close's to demand, and mid-session it is
    // not there yet by design -- which is exactly when a plan check names
    // the rehearsal. The sample's first releasable session named it and
    // was refused for evidence it could not have had.
    return options.dryRun === true ? { ...refused, declared: true } : refused;
  }

  // A tag release runs no pack and no push: everything below this point is
  // about a feed, a credential and an artifact on disk, and a tag has none
  // of the three. It runs AFTER the gates above, for the same reason the
  // pack does -- step (f) follows (e), and a tag naming a commit that never
  // passed them would be the release this whole phase exists to prevent.
  if (tagRelease !== null) {
    return tagReleaseRun(sessionsDir, root, sessionNumber, gates, options);
  }
  if (declaration === null) throw new PackagingError("unreachable: no declaration");

  // An unauthenticated feed declares no credential, so there is none to
  // resolve and nothing to redact. The empty string travels on rather than
  // a null: `redact` already ignores anything shorter than its minimum, and
  // substitution has no `{secret}` to fill because the declaration was not
  // required to carry one.
  const push = declaration.push;
  const secretValue = push?.secret ? resolveSecret(push.secret, push.secretSource) : "";
  if (push?.secret && !secretValue) {
    return refusal(
      sessionNumber,
      true,
      `the credential '${push.secret}' is not set in the ` +
        `'${push.secretSource}' backend. Resolving it ` +
        "before pack means a missing PAT costs nothing but this " +
        "message, rather than a build that cannot be sent anywhere.",
      gates,
    );
  }

  if (options.dryRun === true) {
    return {
      ...refusal(
        sessionNumber,
        true,
        "dry run: every gate passed and nothing was run.",
        gates,
      ),
      feed: push?.feed ?? "",
      secretName: push?.secret ?? "",
      ready: true,
      declared: true,
    };
  }

  // Narrowed here rather than above: the guard proves a declared credential
  // resolved, and an undeclared one is the empty string by construction.
  return execute(root, sessionNumber, declaration, secretValue ?? "", gates, options.version ?? null);
}

/** What a rehearsal of the pack did: its one step, the files it made, and why it failed, if it did. */
export interface Rehearsal {
  readonly step: StepRun | null;
  readonly artifacts: readonly string[];
  readonly reason: string;
}

/** A rehearsal that passed: the pack exited 0, made a file, and left the tree alone. */
export function rehearsalPassed(rehearsal: Rehearsal): boolean {
  return rehearsal.reason === "" && rehearsal.step !== null && stepIsGreen(rehearsal.step);
}

/**
 * Run the declared pack into a scratch output, push nothing and file nothing.
 *
 * `--dry-run` runs no command, so a packaging session it passed could hand
 * the next release a pack that fails at once. This runs the one command a
 * packaging session writes, in any session, releasable or not.
 */
export function rehearsePack(
  sessionsDir: string,
  options: { readonly config?: RouterConfig | null; readonly version?: string | null } = {},
): Rehearsal {
  const root = repoRootFor(sessionsDir);
  if (root === null) {
    throw new PackagingError(`not inside a git repository: ${sessionsDir}`);
  }
  const config = options.config ?? loadConfig(undefined, root);
  const sessionNumber = currentSession(sessionsDir);
  const module = sessionNumber === null ? null : moduleOfSession(sessionsDir, sessionNumber);
  const failed = (reason: string, step: StepRun | null = null): Rehearsal => ({ step, artifacts: [], reason });
  if (loadTagRelease(config, module) !== null) {
    return failed("the declaration is a tag release, which runs no pack; `--dry-run` proves its block.");
  }
  const declaration = loadDeclaration(config, module);
  if (declaration === null) return failed("dabbler.yaml declares no `packaging:` block to rehearse.");
  const version = String(options.version ?? canonicalVersion(root) ?? "").trim();
  if (declaration.pack.usesVersion && version === "") {
    return failed(`the pack names ${PLACEHOLDER_VERSION} and neither --version nor version.json gives one.`);
  }
  const output = mkdtempSync(join(tmpdir(), "dabbler-rehearsal-"));
  try {
    const before = snapshotWorktreeTree(root);
    const argv = substitute(declaration.pack.argv, {
      [PLACEHOLDER_OUTPUT]: output,
      ...(version === "" ? {} : { [PLACEHOLDER_VERSION]: version }),
    });
    const step = runStep(STEP_PACK, argv, argv, {
      cwd: declaration.pack.cwd ? join(root, declaration.pack.cwd) : root,
      timeoutSeconds: declaration.pack.timeoutSeconds,
    });
    // What it made is reported whether or not it passed: a pack that wrote
    // half its output and then failed says where it stopped.
    const artifacts = artifactsIn(output);
    if (!stepIsGreen(step)) return { step, artifacts, reason: "" };
    if (snapshotWorktreeTree(root) !== before) {
      return {
        step,
        artifacts,
        reason: "the pack changed the repository while it ran, and a real publish would refuse it.",
      };
    }
    if (artifacts.length === 0) return failed("the pack exited 0 and produced no file.", step);
    return { step, artifacts, reason: "" };
  } finally {
    removeScratch(output);
  }
}

/**
 * The module a session is on, from its ledger row: the focused checkout's
 * module, else the declaration's first, else none -- the same reading the
 * run of record and the land make.
 */
function moduleOfSession(sessionsDir: string, sessionNumber: number): string | null {
  const rows = readSessionState(sessionsDir)?.["sessions"];
  for (const row of Array.isArray(rows) ? rows : []) {
    if (typeof row !== "object" || row === null || Array.isArray(row)) continue;
    const record = row as Record<string, unknown>;
    if (Number(record["number"]) !== sessionNumber) continue;
    const checkout = record["checkout"];
    if (typeof checkout === "object" && checkout !== null && !Array.isArray(checkout)) {
      const module = (checkout as Record<string, unknown>)["module"];
      if (typeof module === "string" && module.trim() !== "") return module.trim();
    }
    const modules = record["modules"];
    const first = Array.isArray(modules) ? modules.map(String).find((slug) => slug.trim() !== "") : undefined;
    return first ?? null;
  }
  return null;
}

function execute(
  root: string,
  sessionNumber: number,
  declaration: Declaration,
  secretValue: string,
  gates: readonly GateResult[],
  versionGiven: string | null = null,
): PackagingRun {
  const treeDigest = snapshotWorktreeTree(root);
  const outputDir = prepareOutputDir(root, sessionNumber);
  const push = declaration.push;
  const steps: StepRun[] = [];
  const notes: string[] = [];

  const outcome = (
    name: string,
    extra: {
      post?: string | null;
      mutated?: boolean;
      artifacts?: readonly string[];
    } = {},
  ): PackagingRun => ({
    outcome: name,
    sessionNumber,
    releasable: true,
    refusal: "",
    feed: push?.feed ?? "",
    secretName: push?.secret ?? "",
    treeDigest,
    postTreeDigest: extra.post ?? null,
    treeMutated: extra.mutated === true,
    artifacts: extra.artifacts ?? [],
    gates,
    steps: [...steps],
    recordedAt: nowIso(),
    ready: false,
    declared: true,
    notes: [...notes],
  });

  /**
   * The tree id now, if a command has changed it.
   *
   * Checked after every command on the same terms `checks.execute` applies to
   * a check: a command that changed the repository while it ran has
   * invalidated its own result, whatever its exit code said. A build that
   * leaves intermediates behind has produced artifacts from a tree nobody
   * verified, and the push would put them on a feed under a record naming a
   * tree that no longer exists on disk.
   */
  const movedTheTree = (): string | null => {
    const after = snapshotWorktreeTree(root);
    return after !== treeDigest ? after : null;
  };

  const pack = declaration.pack;
  const packCwd = pack.cwd ? join(root, pack.cwd) : root;
  const version = String(versionGiven ?? "").trim();
  if (pack.usesVersion && version === "") {
    return refusal(
      sessionNumber,
      true,
      `the pack names ${PLACEHOLDER_VERSION} and this run has no version to give it; ` +
        "a module pack supplies one, and a repository-wide publish declares a pack " +
        "that does not take it.",
      gates,
    );
  }
  const packArgv = substitute(pack.argv, {
    [PLACEHOLDER_OUTPUT]: outputDir,
    ...(version === "" ? {} : { [PLACEHOLDER_VERSION]: version }),
  });
  steps.push(
    runStep(STEP_PACK, packArgv, packArgv, {
      cwd: packCwd,
      timeoutSeconds: pack.timeoutSeconds,
    }),
  );
  if (!stepIsGreen(steps[steps.length - 1] as StepRun)) {
    return outcome(OUTCOME_FAILED);
  }
  let moved = movedTheTree();
  if (moved) return outcome(OUTCOME_FAILED, { post: moved, mutated: true });

  const artifacts = artifactsIn(outputDir);
  if (artifacts.length === 0) {
    return refusal(
      sessionNumber,
      true,
      "pack succeeded and produced no file, so there is nothing to " +
        "push. An empty output directory is a broken declaration " +
        "reporting success, and pushing nothing would record a " +
        "publication that did not happen.",
      gates,
    );
  }

  // Nothing to push: the artifacts stay in the run's package folder, and the
  // release is the tag, made the way a tag release makes it.
  if (push === null) {
    const version = canonicalVersion(root);
    const tag = version === null ? `session-${sessionDisplayNumber(sessionNumber)}` : `v${version}`;
    const why = pushReleaseTag(root, tag);
    if (why !== null) {
      return refusal(sessionNumber, true, `the pack produced its artifacts and ${why}`, gates);
    }
    return { ...outcome(OUTCOME_PUBLISHED, { artifacts: [...artifacts, tag] }), feed: "origin" };
  }

  const pushCwd = push.cwd ? join(root, push.cwd) : root;
  const made = ensureFolderFeed(root, push.feed);
  if (made !== null) notes.push(made);
  for (const artifact of artifacts) {
    const common = {
      [PLACEHOLDER_ARTIFACT]: join(outputDir, artifact),
      [PLACEHOLDER_FEED]: feedAsPushed(root, push.feed),
    };
    const spawnArgv = substitute(push.argv, {
      ...common,
      [PLACEHOLDER_SECRET]: secretValue,
    });
    const recordArgv = substitute(push.argv, {
      ...common,
      [PLACEHOLDER_SECRET]: REDACTION,
    });
    steps.push(
      runStep(STEP_PUSH, spawnArgv, recordArgv, {
        cwd: pushCwd,
        timeoutSeconds: push.timeoutSeconds,
        secret: secretValue,
        artifact,
      }),
    );
    if (!stepIsGreen(steps[steps.length - 1] as StepRun)) {
      // Stop at the first rejection. Pushing the rest would leave a feed
      // holding part of a release and a record claiming it published.
      return outcome(OUTCOME_FAILED, { artifacts });
    }
    moved = movedTheTree();
    if (moved) {
      return outcome(OUTCOME_FAILED, { post: moved, mutated: true, artifacts });
    }
  }

  return outcome(OUTCOME_PUBLISHED, { artifacts });
}

/** File the attempt. Machine-written, append-only, schema-validated. */
export function record(sessionsDir: string, run: PackagingRun): Row {
  if (run.ready) {
    throw new PackagingError(
      "a dry run has nothing to file: it is a rehearsal of the gates, " +
        "and a ledger carrying rehearsals cannot be read as a history of " +
        "what was released.",
    );
  }
  const root = repoRootFor(sessionsDir);
  if (root === null) {
    throw new PackagingError(`not inside a git repository: ${sessionsDir}`);
  }
  return appendPackaging(root, run.sessionNumber, runAsRecord(run));
}
