// `dabbler packaging` -- step (f): pack the session's work and push it to the
// declared feed.
//
// Only a session that declared itself releasable at step (a) may publish, and
// only after the evidence for (a) through (e) exists. `--dry-run` shows the
// gates and stops: it is a rehearsal, so it is never filed. `--rehearse` runs
// the pack itself into a scratch output, and pushes and files nothing.

import { detectPackaging } from "../bootstrap/detect.ts";
import { loadConfig } from "../config.ts";
import { repoRootFor, resolveSessionsDir } from "../evidence.ts";
import { renderGateRow } from "../gates.ts";
import { packagingPath, readPackaging } from "../ledger.ts";
import {
  type PackagingRun,
  type Rehearsal,
  PackagingConfigError,
  PackagingError,
  confirmServed,
  feedTakesCredential,
  loadDeclaration,
  packageSession,
  record,
  rehearsalPassed,
  rehearsePack,
  runAsRecord,
  runIsPublished,
} from "../packaging.ts";
import { readSessionState } from "../progress.ts";
import { dumps } from "../pythonJson.ts";
import { writeErr, writeOut } from "./output.ts";

const EXIT_OK = 0;
const EXIT_ERROR = 1;
const EXIT_USAGE = 2;

function usage(): string {
  return [
    "usage: dabbler packaging [-h] [--sessions-dir SESSIONS_DIR] [--dry-run] [--rehearse]",
    "                         [--show-record] [--json] [--version VERSION]",
    "",
    "`--version` is the release's version, substituted for `{version}` in the",
    "pack; the publish phase of a release session passes its heading's.",
    "",
    "Step (f): pack the session's work and push it to the declared feed.",
    "Only a session that declared itself releasable at step (a) may publish,",
    "and only after the evidence for (a) through (e) exists.",
    "",
    "A feed that is a folder on disk -- a drive path, a UNC path, a POSIX path",
    "or file:// -- takes no credential: leave `secret` out of the declaration",
    "and the push runs without one. `--dry-run` rehearses: it says what would",
    "pack and where it would push, runs nothing, files nothing, and exits 0",
    "when the declaration loads -- in a session that may not publish too, so",
    "a plan check can name it.",
    "",
    "`--rehearse` runs the declared pack into a scratch output and pushes",
    "nothing and files nothing, in any session: it exits 0 when the pack",
    "exits 0, makes a file and leaves the repository as it found it. It is",
    "the check a packaging session names.",
    "",
  ].join("\n");
}

const VALUE_FLAGS = new Set(["--sessions-dir", "--version"]);
const BARE_FLAGS = new Set(["--dry-run", "--rehearse", "--show-record", "--json"]);

interface Parsed {
  readonly sessionsDir?: string;
  readonly version?: string;
  readonly dryRun: boolean;
  readonly rehearse: boolean;
  readonly showRecord: boolean;
  readonly json: boolean;
}

function parseArgs(argv: readonly string[]): Parsed | string {
  const values = new Map<string, string>();
  let dryRun = false;
  let rehearse = false;
  let showRecord = false;
  let json = false;
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index] as string;
    const equals = token.indexOf("=");
    const name = equals === -1 ? token : token.slice(0, equals);
    if (BARE_FLAGS.has(name)) {
      if (equals !== -1) return `argument ${name}: ignored explicit argument`;
      if (name === "--dry-run") dryRun = true;
      else if (name === "--rehearse") rehearse = true;
      else if (name === "--show-record") showRecord = true;
      else json = true;
      continue;
    }
    if (!VALUE_FLAGS.has(name)) return `unrecognized arguments: ${token}`;
    if (equals !== -1) {
      values.set(name, token.slice(equals + 1));
      continue;
    }
    const next = argv[index + 1];
    if (next === undefined) return `argument ${name}: expected one argument`;
    values.set(name, next);
    index += 1;
  }
  // A dry run runs nothing, and a rehearsal runs the pack: asked for both,
  // neither promise can be kept.
  if (dryRun && rehearse) return "argument --rehearse: not allowed with argument --dry-run";
  return { sessionsDir: values.get("--sessions-dir"), version: values.get("--version"), dryRun, rehearse, showRecord, json };
}

/**
 * What a dry run would do, said in sentences rather than in a config dump.
 *
 * The operator is not reading this to audit argv. They are reading it to
 * answer three questions -- what gets built, where it goes, and what is
 * standing in the way -- and a rehearsal that printed the gate rows alone
 * answered only the third. A repository that declares no packaging says so as
 * a DECLARATION here, with what was detected and what is missing, because
 * "publishes nothing" and "you have not told me how to publish" are the same
 * silence and not the same fact.
 */
function explain(sessionsDir: string, run: PackagingRun): string {
  const root = repoRootFor(sessionsDir);
  const lines: string[] = [];
  const declaration = root === null ? null : loadDeclaration(loadConfig());
  if (declaration === null) {
    const reading = root === null ? null : detectPackaging(root);
    if (reading?.recipe) {
      // NOT a declaration. A repository whose build files say they are meant
      // to be published, and whose dabbler.yaml declares no packaging block,
      // is held with nothing to publish -- and calling that "publishes
      // nothing" tells the operator the state is settled when it is not.
      lines.push(
        "This repository publishes nothing YET -- not as a declaration, but " +
          "because dabbler.yaml declares no `packaging:` block.",
      );
      lines.push(
        `Its build files say it is meant to: they look packable with ` +
          `\`${reading.recipe.pack.join(" ")}\`. Declare the feed and the NAME of the ` +
          "credential variable under `packaging:` in dabbler.yaml; the commented block " +
          "shows the shape.",
      );
    } else {
      lines.push("This repository publishes nothing today, and that is a declaration.");
      if (reading?.reason) lines.push(`Nothing was detected: ${reading.reason}`);
    }
    return lines.join("\n");
  }

  lines.push(`It would pack with:   ${declaration.pack.argv.join(" ")}`);
  const push = declaration.push;
  if (push === null) {
    lines.push(
      "It pushes nothing: the artifacts stay in the run's package folder, and " +
        "the release is the tag it makes.",
    );
  } else {
    lines.push(`It would push to:     ${push.feed}`);
    // A folder feed takes no credential, and the declaration loads with none;
    // the sentence for a name rendered that as a name that was missing.
    lines.push(
      feedTakesCredential(push.feed)
        ? `Using the credential named ${push.secret}, which is read ` +
            "at the moment of the push and written nowhere."
        : "No credential: the feed is a folder, and a folder takes none.",
    );
  }
  const failed = run.gates.filter((gate) => !gate.passed);
  if (run.gates.length === 0) {
    // Zero failed gates out of zero asked is not every gate passing. The
    // refusal that follows came before any gate was read -- releasability,
    // or a dependency resolving from source -- and the one thing this
    // rehearsal proved is the declaration itself.
    lines.push(
      "No gate was asked: the refusal below came before the gates were " +
        "read. The declaration itself loads, and that is what this " +
        "rehearsal proved.",
    );
  } else if (failed.length === 0) {
    lines.push("Every gate the close reads passes, so a real run would publish.");
  } else {
    lines.push(
      `Waiting on ${failed.length} gate(s): ` +
        failed.map((gate) => `${gate.name} (${gate.remediation})`).join("; "),
    );
  }
  if (run.refusal) lines.push(run.refusal);
  return lines.join("\n");
}

/**
 * The header a rehearsal prints. `refused` is a real run's outcome, and a
 * reader of a dry run that said it had to know the exit code was what the
 * check measured; a rehearsal that proved the declaration says that, and
 * what a real publish would meet.
 */
function rehearsalHeading(run: PackagingRun): string {
  if (run.ready) return "ready (dry run)";
  if (!run.declared) return run.outcome;
  const failed = run.gates.filter((gate) => !gate.passed).length;
  return run.gates.length === 0
    ? "dry run: the declaration loads; nothing past it was asked"
    : `dry run: the declaration loads; ${failed} gate(s) would refuse a real publish now`;
}

/** A run as the verb prints it: a real one headed by what it did, a rehearsal by what a real one would meet. */
export function renderRun(run: PackagingRun, dryRun: boolean): string {
  const lines = [`packaging: ${dryRun ? rehearsalHeading(run) : run.outcome}`];
  // The same row the close prints, from the same function -- which is what
  // this comment used to claim while spelling its own marks a line below.
  const width = Math.max(0, ...run.gates.map((gate) => gate.name.length));
  for (const gate of run.gates) lines.push(`  ${renderGateRow(gate, width)}`);
  if (run.refusal) lines.push(`  ${run.refusal}`);
  for (const note of run.notes) lines.push(`  ${note}`);
  for (const step of run.steps) {
    // A step with no exit code never ran to an end, and "exit null" is not a
    // reason: what it left in its output -- that the program could not be
    // started, and why -- is the one line that says what to fix.
    const unstarted = step.exitCode === null && !step.timedOut ? step.output.trim().split(/\r?\n/)[0] : "";
    const code = step.timedOut ? "timed out" : unstarted ? unstarted.replace(/^\[|\]$/g, "") : `exit ${step.exitCode}`;
    lines.push(`  ${step.step}: ${code} — ${step.command}`);
  }
  if (run.treeMutated) {
    lines.push(
      `  a declared command changed the repository while it ran ` +
        `(${run.treeDigest} -> ${run.postTreeDigest}). The artifacts ` +
        "were built from a tree nobody verified, so nothing was pushed. " +
        "Send the build's intermediates somewhere outside the " +
        "repository, or ignore them.",
    );
  }
  if (run.artifacts.length > 0) {
    lines.push(`  artifacts: ${run.artifacts.join(", ")}`);
  }
  if (runIsPublished(run)) lines.push(`  published to ${run.feed}`);
  return lines.join("\n");
}

function showRecorded(sessionsDir: string, json: boolean): number {
  const root = repoRootFor(sessionsDir);
  const state = readSessionState(sessionsDir);
  const number =
    state && typeof state["currentSession"] === "number"
      ? (state["currentSession"] as number)
      : null;
  if (root === null || number === null) {
    writeErr("no session is in flight\n");
    return EXIT_ERROR;
  }
  const rows = readPackaging(root, number);
  if (json) {
    writeOut(dumps(rows, { indent: 2 }) + "\n");
    return EXIT_OK;
  }
  const text =
    rows
      .map(
        (row) =>
          `${String(row["recorded_at"])}  ${String(row["outcome"])}  ` +
          `${String(row["refusal"] ?? row["feed"] ?? "")}`,
      )
      .join("\n") ||
    `no packaging attempt recorded; see ${packagingPath(root, number)}`;
  writeOut(text + "\n");
  return EXIT_OK;
}

/** A rehearsal as the verb prints it: what ran, what it made, and on a failure what the pack said. */
function renderRehearsal(rehearsal: Rehearsal): string {
  const passed = rehearsalPassed(rehearsal);
  const lines = [`packaging: rehearsal ${passed ? "passed" : "failed"}; nothing was pushed or filed`];
  const step = rehearsal.step;
  if (step !== null) {
    const code = step.timedOut ? "timed out" : `exit ${step.exitCode}`;
    lines.push(`  ${step.step}: ${code} — ${step.command}`);
  }
  if (rehearsal.artifacts.length > 0) lines.push(`  artifacts: ${rehearsal.artifacts.join(", ")}`);
  if (rehearsal.reason) lines.push(`  ${rehearsal.reason}`);
  if (!passed && step !== null && step.output.trim() !== "") lines.push("", step.output.trimEnd());
  return lines.join("\n");
}

function rehearse(sessionsDir: string, version: string | null): number {
  let rehearsal: Rehearsal;
  try {
    rehearsal = rehearsePack(sessionsDir, { version });
  } catch (error) {
    if (error instanceof PackagingError || error instanceof PackagingConfigError) {
      writeErr(`packaging: ${error.message}\n`);
      return EXIT_ERROR;
    }
    throw error;
  }
  writeOut(renderRehearsal(rehearsal) + "\n");
  return rehearsalPassed(rehearsal) ? EXIT_OK : EXIT_ERROR;
}

export async function packagingVerb(argv: string[]): Promise<number> {
  if (argv.includes("-h") || argv.includes("--help")) {
    writeOut(usage());
    return EXIT_OK;
  }
  const parsed = parseArgs(argv);
  if (typeof parsed === "string") {
    writeErr(`${usage()}dabbler packaging: error: ${parsed}\n`);
    return EXIT_USAGE;
  }

  const sessionsDir = resolveSessionsDir(parsed.sessionsDir);

  if (parsed.showRecord) return showRecorded(sessionsDir, parsed.json);
  if (parsed.rehearse) return rehearse(sessionsDir, parsed.version ?? null);

  let run: PackagingRun;
  try {
    run = packageSession(sessionsDir, { dryRun: parsed.dryRun, version: parsed.version ?? null });
    // Before the record: a `published` row is earned by the Marketplace
    // serving the release under every identity version.json names.
    const root = repoRootFor(sessionsDir);
    if (!parsed.dryRun && root !== null) run = await confirmServed(root, run);
  } catch (error) {
    if (error instanceof PackagingError || error instanceof PackagingConfigError) {
      writeErr(`packaging: ${error.message}\n`);
      return EXIT_ERROR;
    }
    throw error;
  }

  if (!parsed.dryRun) record(sessionsDir, run);

  writeOut(
    (parsed.json
      ? dumps(runAsRecord(run), { indent: 2 })
      : parsed.dryRun
        ? `${explain(sessionsDir, run)}\n\n${renderRun(run, true)}`
        : renderRun(run, false)) + "\n",
  );
  // A rehearsal that reached the point of packing, or one that proved the
  // declaration in a session that may not publish, both answer 0: each is
  // the rehearsal saying "nothing is wrong with what you declared".
  const rehearsed = parsed.dryRun && (run.ready || run.declared);
  return runIsPublished(run) || rehearsed ? EXIT_OK : EXIT_ERROR;
}
