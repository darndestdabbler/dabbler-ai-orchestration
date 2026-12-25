// `dabbler test-evidence run` -- the run of record.
//
// The command spawns the declared suite, or the declared build, type-check or
// lint command (`--suite control:lint`), itself and records what it exited
// with, so no result on the record was typed: a caller who names an outcome
// has described a run rather than made one.

import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { nowIso } from "../journal.ts";
import { readerFor, said } from "../testOutput.ts";
import { loadConfig } from "../config.ts";
import { SessionsRootNotFoundError, repoRootFor, resolveSessionsDir } from "../evidence.ts";
import { loadSelectionConfig, spawnCommand, targetedCommand } from "../checks.ts";
import {
  OUTCOME_PASSED,
  OUTCOME_FAILED,
  OUTCOME_NONE_SELECTED,
  RecordError,
  STAGE_FINAL_FULL,
  STAGE_FINAL_TARGETED,
  appendSeals,
  intendToAdd,
  isControlRun,
  loadSuitesChecked,
  recordRun,
  untrackedPaths,
  withdrawIntent,
  type IndexIntent,
} from "../testEvidence.ts";
import { controlSuites } from "../facts.ts";
import {
  sessionSelection,
  workingTreeChanges,
} from "../affected.ts";
import { readSessionState } from "../progress.ts";
import { writeErr, writeOut } from "./output.ts";
import { outsideCommitsBase } from "../land.ts";
import { underRule } from "../rules.ts";

/** The stages a run of record is taken at; any other is history the record still reads. */
const RUN_STAGES: readonly string[] = [STAGE_FINAL_FULL, STAGE_FINAL_TARGETED];

/** The session in flight, stamped on the row. */
function currentSessionNumber(sessionsDir: string): number | null {
  const state = readSessionState(sessionsDir);
  const current = state ? state["currentSession"] : null;
  return typeof current === "number" ? current : null;
}

const EXIT_OK = 0;
const EXIT_USAGE = 2;

interface Parsed {
  readonly values: Map<string, string>;
}

const FLAGS = new Set(["--sessions-dir", "--suite", "--stage"]);

function parseArgs(argv: readonly string[]): Parsed | string {
  const values = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index] as string;
    const equals = token.indexOf("=");
    const name = equals === -1 ? token : token.slice(0, equals);
    if (!FLAGS.has(name)) return `unrecognized arguments: ${token}`;
    if (equals !== -1) {
      values.set(name, token.slice(equals + 1));
      continue;
    }
    const next = argv[index + 1];
    if (next === undefined) return `argument ${name}: expected one argument`;
    values.set(name, next);
    index += 1;
  }
  return { values };
}

/**
 * Run a declared suite here, and record it with a start this framework saw.
 *
 * The reason it exists is provenance, not convenience. A caller that runs the
 * suite and then reports how long it took has described a window rather than
 * evidenced one -- restore a reference, read the output, record a minute
 * later, and the inferred start lands after the restore for a run that
 * happened before it. Spawning the command here makes the start a fact, which
 * is the only thing that lets a run of record be accepted in a repository
 * that has used source mode at all.
 *
 * It also removes a step the operator should never have been doing by hand:
 * the command is the one the repository declares, so there is nothing to
 * mistype.
 */
async function runSuite(argv: readonly string[]): Promise<number> {
  if (argv.includes("--help") || argv.includes("-h")) {
    writeOut(runUsage());
    return EXIT_OK;
  }
  const parsed = parseArgs(argv);
  if (typeof parsed === "string") {
    writeErr(`dabbler test-evidence run: ${parsed}\n`);
    return EXIT_USAGE;
  }
  const { values } = parsed;
  const missing = ["--suite", "--stage"].filter((flag) => !values.has(flag));
  if (missing.length > 0) {
    writeErr(
      "dabbler test-evidence run: the following arguments are required: " +
        `${missing.join(", ")}\n`,
    );
    return EXIT_USAGE;
  }
  const stage = values.get("--stage") as string;
  if (!RUN_STAGES.includes(stage)) {
    writeErr(
      "dabbler test-evidence run: argument --stage: invalid choice: " +
        `'${stage}' (choose from ${RUN_STAGES.map((entry) => `'${entry}'`).join(", ")})\n`,
    );
    return EXIT_USAGE;
  }

  let sessionsDir: string;
  try {
    sessionsDir = resolveSessionsDir(values.get("--sessions-dir"));
  } catch (error) {
    if (!(error instanceof SessionsRootNotFoundError)) throw error;
    writeErr(`test_evidence: ${error.message}\n`);
    return EXIT_USAGE;
  }
  const loaded = loadSuitesChecked(loadConfig());
  if (loaded.errors.length > 0) {
    writeErr(`test_evidence: testing.suites is malformed: ${loaded.errors.join("; ")}\n`);
    return EXIT_USAGE;
  }
  const suiteName = values.get("--suite") as string;
  const declaredRuns = [...controlSuites(loadConfig()).suites, ...loaded.suites];
  const suite = declaredRuns.find((entry) => entry.name === suiteName);
  if (suite === undefined) {
    writeErr(
      `test_evidence: unknown suite '${suiteName}'; declared: ` +
        `${declaredRuns.map((entry) => `'${entry.name}'`).join(", ") || "(none)"}\n`,
    );
    return EXIT_USAGE;
  }
  const root = repoRootFor(sessionsDir);
  if (root === null) {
    writeErr(`test_evidence: no git repository found above ${sessionsDir}\n`);
    return EXIT_USAGE;
  }

  let command = suite.command;
  let selected: ReadonlyArray<readonly [string, string]> = [];
  if (stage === STAGE_FINAL_TARGETED) {
    // The tests the session's changes select, named here from the tree in
    // hand rather than by the caller.
    const selecting = Date.now();
    const declared = loadSelectionConfig(loadConfig());
    const current = currentSessionNumber(sessionsDir);
    const changed = workingTreeChanges(root, current === null ? null : outsideCommitsBase(root, sessionsDir, current));
    if (!declared.ok || changed === null) {
      writeErr(
        `test_evidence: no ${suite.name} selection can be made: ` +
          (declared.ok ? "the change set could not be determined" : declared.errors.join("; ")) +
          "\n",
      );
      return EXIT_USAGE;
    }
    const mine = sessionSelection(root, changed, declared.config).forSuite(suite.name);
    const targeted = targetedCommand(suite.command, mine, suite);
    if (targeted === "") {
      // The session's changes select none of this suite's tests. Nothing
      // runs and the record says so: a whole run recorded as targeted would
      // spend what the threshold exists to save, under a name that hides it.
      try {
        const record = recordRun(sessionsDir, suite, OUTCOME_NONE_SELECTED, {
          stage,
          durationSeconds: Math.max(1, Math.round((Date.now() - selecting) / 1000)),
          sessionNumber: currentSessionNumber(sessionsDir),
          repoRoot: root,
        });
        writeOut(
          `recorded ${record.suite} [${record.stage}]: ${record.outcome} -- ` +
            "the session's changes select none of its tests\n",
        );
      } catch (error) {
        if (!(error instanceof RecordError)) throw error;
        writeErr(`test_evidence: ${error.message}\n`);
        return EXIT_USAGE;
      }
      return EXIT_OK;
    }
    command = targeted;
    selected = mine.selected.map((entry) => [entry.path, entry.reason] as const);
  }
  const observedStart = nowIso("microseconds");
  writeOut(`running ${suiteName}: ${command}\n`);
  const started = Date.now();
  // Through the same spawn path as a declared check: tracked, so the suite
  // ends with this process; its own group on POSIX and hidden on Windows.
  // Asynchronous rather than a blocking spawnSync because a process blocked
  // in one cannot observe the signal that would let it end its child.
  // A run of record tests what the land will commit: the session's new files
  // are known to the index while the suite runs, so a rule over `git
  // ls-files` sees them, and taken back out after it.
  // What was in the tree before is read first, so a file the suite writes
  // there is named on its record: the run of record stops at that suite.
  const before = new Set(untrackedPaths(root) ?? []);
  let intended: IndexIntent;
  try {
    intended = intendToAdd(root);
  } catch (error) {
    if (!(error instanceof RecordError)) throw error;
    writeErr(`test_evidence: ${error.message}\n`);
    return EXIT_USAGE;
  }
  let status: number | null;
  try {
    status = await spawnSuite(command, root, `${suiteName}-${stage}`);
  } finally {
    withdrawIntent(intended);
  }
  const wrote = (untrackedPaths(root) ?? []).filter((path) => !before.has(path));
  const durationSeconds = Math.max(1, Math.round((Date.now() - started) / 1000));
  const outcome = status === 0 ? OUTCOME_PASSED : OUTCOME_FAILED;

  try {
    const record = recordRun(sessionsDir, suite, outcome, {
      stage,
      durationSeconds,
      command: stage === STAGE_FINAL_FULL ? null : command,
      selectedTests: selected,
      sessionNumber: currentSessionNumber(sessionsDir),
      observedStart,
      repoRoot: root,
      wrote,
    });
    writeOut(
      `recorded ${record.suite} [${record.stage}]: ${record.outcome} ` +
        `in ${durationSeconds}s (timed here)\n`,
    );
    if (stage === STAGE_FINAL_FULL && outcome === OUTCOME_PASSED && !isControlRun(suite.name)) {
      const sealed = appendSeals(
        sessionsDir,
        (record as unknown as Record<string, unknown>)["surfaceDigest"] as string | null,
        (record as unknown as Record<string, unknown>)["sessionNumber"] as number | null,
      );
      if (sealed > 0) writeOut(`sealed ${sealed} scope(s) beside the run of record\n`);
    }
  } catch (error) {
    if (!(error instanceof RecordError)) throw error;
    writeErr(`test_evidence: ${error.message}\n`);
    return EXIT_USAGE;
  }
  return outcome === OUTCOME_PASSED ? EXIT_OK : 1;
}

/** How many failing tests are named before the rest are only counted. */
const FAILURES_NAMED = 10;

/** Where a read suite's own output is kept whole, relative to the repository. */
export const TEST_OUTPUT_REL = ".dabbler/test-output";

/**
 * Run the suite's command and say what it said; the exit code is returned
 * and is the only thing that decides the outcome.
 *
 * A suite no reader is for keeps the terminal, exactly as before. One a
 * reader is for is piped: every byte goes unchanged to a raw log as it
 * arrives, and what reaches the terminal is one line an event, said the
 * moment its line is read and never held to be put in order -- projects run
 * side by side, and a held line would make a hung project look like
 * silence.
 *
 * **The reader is a view, and a view that saw nothing shows everything.**
 * A run in which it recognised no project -- another output format, a build
 * that never reached its tests -- and a run that failed with no failing
 * project read both print the suite's own output whole, because the lines
 * that explain them are exactly the ones a reader does not know.
 */
export async function spawnSuite(command: string, root: string, label: string): Promise<number | null> {
  const reader = readerFor(command);
  if (reader === null) {
    return new Promise<number | null>((resolve) => {
      const child = spawnCommand(command, { cwd: root, stdio: "inherit" });
      child.on("error", () => resolve(null));
      child.on("close", (code) => resolve(code));
    });
  }
  const rawRel = `${TEST_OUTPUT_REL}/${label.replace(/[^\w.-]+/g, "_")}.log`;
  const rawPath = join(root, rawRel);
  mkdirSync(dirname(rawPath), { recursive: true });
  writeFileSync(rawPath, "");

  let projects = 0;
  let failedProjects = 0;
  let failures = 0;
  const say = (line: string): void => {
    for (const event of reader(line)) {
      if (event.kind === "result" || event.kind === "none") projects += 1;
      if (event.kind === "result" && event.failed > 0) failedProjects += 1;
      if (event.kind === "failure" && (failures += 1) > FAILURES_NAMED) continue;
      const { event: name, fields } = said(event);
      sayEvent(name, fields);
    }
  };
  // One pending line a stream: a chunk ends where the pipe cut it, not where a line does.
  const lines = (): ((chunk: Buffer | null) => void) => {
    let pending = "";
    return (chunk) => {
      if (chunk !== null) appendFileSync(rawPath, chunk);
      const text = pending + (chunk === null ? "\n" : chunk.toString("utf8"));
      const parts = text.split(/\r?\n/);
      pending = chunk === null ? "" : (parts.pop() ?? "");
      for (const line of parts) if (line !== "") say(line);
    };
  };
  const status = await new Promise<number | null>((resolve) => {
    const child = spawnCommand(command, {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
      // Another locale's words are lines no reader knows.
      env: { ...process.env, DOTNET_CLI_UI_LANGUAGE: "en" },
    });
    for (const stream of [child.stdout, child.stderr]) {
      const take = lines();
      stream?.on("data", take);
      stream?.on("end", () => take(null));
    }
    child.on("error", () => resolve(null));
    child.on("close", (code) => resolve(code));
  });

  if (failures > FAILURES_NAMED) sayEvent("tests-failed-unnamed", { count: failures - FAILURES_NAMED });
  if (projects === 0 || (status !== 0 && failedProjects === 0)) writeOut(readFileSync(rawPath, "utf8"));
  sayEvent("suite-output", { log: rawRel });
  return status;
}

/** One line in the router's own voice, which the Dabbler Terminal draws as it draws the driver's. */
function sayEvent(event: string, fields: Readonly<Record<string, string | number>>): void {
  const extra = Object.entries(fields)
    .map(([key, value]) => `${key}=${value}`)
    .join(" ");
  writeOut(`dabbler [${nowIso("seconds").slice(11, 19)}] ${event}${extra ? ` ${extra}` : ""}\n`);
}

function runUsage(): string {
  return [
    "usage: dabbler test-evidence run [-h] [--sessions-dir SESSIONS_DIR]",
    "                                 --suite SUITE",
    `                                 --stage {${RUN_STAGES.join(",")}}`,
    "",
    "  Runs the suite here and records it with a start this framework saw.",
    "  The outcome is the command's own exit code: none can be typed.",
    "",
  ].join("\n");
}

/** What a typed result is answered with: the outcome is the run's to say. */
const TYPED_RESULT_REFUSED =
  `${underRule(8, "dabbler test-evidence: refused -- a result cannot be typed.")} The framework runs the declared ` +
  "command and records what it exited with: dabbler test-evidence run --suite <name> --stage final-full\n";

export async function testEvidenceVerb(argv: string[]): Promise<number> {
  const [subcommand, ...rest] = argv;
  if (subcommand === undefined || subcommand === "--help" || subcommand === "-h") {
    writeOut(runUsage());
    return subcommand === undefined ? EXIT_USAGE : EXIT_OK;
  }
  if (subcommand === "record") {
    writeErr(TYPED_RESULT_REFUSED);
    return EXIT_USAGE;
  }
  if (subcommand !== "run") {
    writeErr(`dabbler test-evidence: argument command: invalid choice: '${subcommand}' (choose from 'run')\n`);
    return EXIT_USAGE;
  }
  return runSuite(rest);
}
