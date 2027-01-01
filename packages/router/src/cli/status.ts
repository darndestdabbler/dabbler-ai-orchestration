// `dabbler status` -- where this repository is, from the lifecycle's own
// record.
//
// One output mode, so `--json` is accepted and changes nothing. The
// projection is JSON whoever asks: the extension renders it and
// re-implements none of it, and an operator reading it at a terminal is
// reading the same bytes the Work Explorer draws from. A second, prettier
// mode would be a second answer to "where is this repository".
//
// The verb was called `progress` for as long as the extension spawned it.
// It does not spawn anything now, so there is one name, and it is the one
// D88 and D130 promised the operator when the run core's `status` went
// away.
//
// `approvedPlan` is imported for its registration, not for a call: loading it
// fills the `ApprovedPlanReader` seam `progress` declares, which is what turns
// `tasksRefused` back into task rows. Without this import the projection is
// honest and empty, which is exactly the state D198 left session 31 in.

import "../approvedPlan.ts";
import { repoRelativePath } from "../journal.ts";
import { SessionsRootNotFoundError, lineOfSessionsDir, repoRootFromSessionsDir, resolveSessionsDir } from "../evidence.ts";
import type { ProgressProjection } from "../generated/progress-projection.ts";
import { buildProjection } from "../progress.ts";
import { dumps } from "../pythonJson.ts";
import { owedView } from "../views/owed.ts";
import { workExplorerRepository } from "../views/workExplorer.ts";
import { writeErr, writeOut } from "./output.ts";
import { statSync } from "node:fs";

const EXIT_OK = 0;
const EXIT_USAGE = 2;

function usage(): string {
  return [
    "usage: dabbler status [-h] [--sessions-dir SESSIONS_DIR] [--stalled-after-seconds N] [--json]",
    "",
    "Emit the Work Explorer projection for this repository, and under `owed`",
    "what a person owes it: the list `dabbler view owed` prints. A card in it",
    "is decided in the editor's Waiting on You list, and by no command.",
    "",
    "options:",
    "  -h, --help            show this help message and exit",
    "  --sessions-dir SESSIONS_DIR",
    "                        the repository's sessions root; derived from the",
    "                        working directory when omitted",
    "  --stalled-after-seconds N",
    "                        judge an outstanding instruction stalled after N",
    "                        seconds, rather than after the repository's own",
    "                        threshold",
    "  --json                emit the projection JSON (the only output mode)",
    "",
  ].join("\n");
}

/**
 * The stalled threshold a flag names: a positive number of seconds, or the
 * sentence saying why the value is not one.
 */
export function parseStalledAfterSeconds(value: string | undefined): number | string {
  const seconds = value === undefined || value.trim() === "" ? Number.NaN : Number(value);
  return Number.isFinite(seconds) && seconds > 0
    ? seconds
    : "--stalled-after-seconds takes a positive number of seconds";
}

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

export async function statusVerb(argv: string[]): Promise<number> {
  let explicit: string | undefined;
  let stalledAfterSeconds: number | undefined;
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--help" || token === "-h") {
      writeOut(usage());
      return EXIT_OK;
    }
    if (token === "--json") continue;
    if (token === "--stalled-after-seconds" || token.startsWith("--stalled-after-seconds=")) {
      const inline = token.includes("=");
      const seconds = parseStalledAfterSeconds(inline ? token.slice(token.indexOf("=") + 1) : argv[index + 1]);
      if (typeof seconds === "string") {
        writeErr(`dabbler status: ${seconds}\n`);
        return EXIT_USAGE;
      }
      stalledAfterSeconds = seconds;
      if (!inline) index += 1;
      continue;
    }
    if (token.startsWith("--sessions-dir=")) {
      explicit = token.slice("--sessions-dir=".length);
      continue;
    }
    if (token === "--sessions-dir") {
      const next = argv[index + 1];
      if (next === undefined || next.startsWith("--")) {
        writeErr("dabbler status: argument --sessions-dir: expected one argument\n");
        return EXIT_USAGE;
      }
      explicit = next;
      index += 1;
      continue;
    }
    writeErr(`dabbler status: unrecognized argument: ${token}\n\n${usage()}`);
    return EXIT_USAGE;
  }

  let sessionsDir: string;
  try {
    sessionsDir = resolveSessionsDir(explicit);
  } catch (error) {
    if (!(error instanceof SessionsRootNotFoundError)) throw error;
    writeErr(`status: ${error.message}\n`);
    return EXIT_USAGE;
  }
  if (!isDirectory(sessionsDir)) {
    writeErr(`status: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  const repoRoot = repoRootFromSessionsDir(sessionsDir);
  const projection = buildProjection(sessionsDir, { stalledAfterSeconds });
  const repository = workExplorerRepository(
    repoRoot,
    projection as unknown as ProgressProjection,
  );
  // Said on the main line too, so that a reader never has to infer which one it has.
  const line = { name: lineOfSessionsDir(sessionsDir) ?? "main line", sessionsRoot: repoRelativePath(repoRoot, sessionsDir) };
  writeOut(dumps({ line, ...projection, owed: owedView([repository]) }, { indent: 2 }) + "\n");
  return EXIT_OK;
}
