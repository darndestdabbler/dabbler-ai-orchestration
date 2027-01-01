// The test run of record: what proves "the suite was green on this code".
//
// Freshness is a content digest over each suite's declared surfaces, never an
// mtime -- checkouts, stash pops and no-op saves rewrite mtimes without
// changing content, and both error directions (stale-looks-fresh,
// fresh-looks-stale) are unacceptable in a gate. Records append to
// `.dabbler/runs/test-runs.jsonl` (machine-side, gitignored), so recording a
// run can never stale the very surfaces it just digested.
//
// Suites are declared by the repository in `dabbler.yaml` under
// `testing.suites`. A suite's `covers` is its complete input allowlist --
// product source, tests, fixtures, lockfiles, test config. A session runs only
// the suites that cover what it changed (`suitesOwed`), so a file left out of
// every allowlist runs nothing. A change that cannot be read runs them all.

import { createHash, randomUUID } from "node:crypto";
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";

import { SESSION_PLAN_FILENAME, repoRootFromSessionsDir } from "./evidence.ts";

// One vocabulary for what a suite may declare, imported rather than
// restated: two lists that disagree make a valid declaration read as a typo
// in whichever module holds the shorter one. The prefix rule comes from the
// same place, for the same reason.
import { SUITE_FIELDS, matchingPrefixes, normaliseRel, vsToolsDetail } from "./checks.ts";
import {
  isSessionRecordPath,
  nowIso,
  platformNewlines,
  repoRelativePath,
  repoRootFor,
  runGit,
  runGitOnPaths,
} from "./journal.ts";
import { PROJECT_CONFIG_FILENAME } from "./config.ts";
import { LIFECYCLE_WRITTEN_FILES, RUNS_DIRNAME } from "./ledger.ts";
import { PythonFloat, dumps, pythonFloatRepr, pythonRepr } from "./pythonJson.ts";

export { matchingPrefixes } from "./checks.ts";
import { refuseIfResolvingFromSource } from "./resolution.ts";
import { SETTINGS_RELPATH, settingsWithoutChoices } from "./settings.ts";
import { readRawSessionState } from "./sessionState.ts";


export const OUTCOME_PASSED = "passed";
export const OUTCOME_FAILED = "failed";
export const OUTCOME_ABORTED = "aborted";
/**
 * The selector ran and correctly chose nothing.
 *
 * The three outcomes above are all claims about a suite that RAN, so a
 * docs-only change had no honest row to write: `passed` asserts a green run
 * that never happened, and recording nothing leaves the ledger silent about a
 * step that did happen and reached a legitimate conclusion. Evidence that the
 * selector ran is worth more than an absent row, because it distinguishes "no
 * tests were needed" from "nobody looked".
 *
 * It is not a claim a caller can simply make: `recordRun` re-runs the
 * selection and refuses the row if anything is in fact selected. The check is
 * a file scan, so verifying the claim costs less than trusting it.
 */
export const OUTCOME_NONE_SELECTED = "none-selected";
export const OUTCOMES: readonly string[] = [
  OUTCOME_PASSED, OUTCOME_FAILED, OUTCOME_ABORTED, OUTCOME_NONE_SELECTED,
];

/**
 * A run's stage says what it is evidence *of*, and the two are not
 * interchangeable.
 *
 * `preverify-targeted` is the affected-test run that precedes verification;
 * it is never proof that the suite is green. `final-full` is the one complete
 * run, taken against the final verified tree, and it alone can satisfy the
 * close gate. A record with neither stage satisfies nothing -- the safe
 * direction when a row predates the vocabulary.
 */
export const STAGE_PREVERIFY_TARGETED = "preverify-targeted";
export const STAGE_FINAL_FULL = "final-full";
/**
 * The run of record of a suite whose whole run costs more than a session
 * should spend on it: the tests the session's changes select, bound to the
 * tree as `final-full` is, and naming what it selected. `runsWholeAtClose`
 * says which of the two a suite owes.
 */
export const STAGE_FINAL_TARGETED = "final-targeted";
export const STAGES: readonly string[] = [
  STAGE_PREVERIFY_TARGETED, STAGE_FINAL_FULL, STAGE_FINAL_TARGETED,
];

/** A whole run this short is always affordable, however short the sessions are. */
export const WHOLE_RUN_FLOOR_SECONDS = 60;
/** The share of a session's wall-clock time a whole run may take. */
export const WHOLE_RUN_SHARE = 0.05;
/** How many of the last closed sessions the median is taken over. */
const WHOLE_RUN_SESSIONS = 5;

/** The middle of `values`, or null where there are none. */
function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[middle] as number)
    : ((sorted[middle - 1] as number) + (sorted[middle] as number)) / 2;
}

/** How many of a suite's last passing runs its usual time is taken over. */
const USUAL_RUNS = 5;

/**
 * How long `suite` usually takes at `stage`, in seconds: the median of its
 * last passing runs here, or null where none is on record. The stage counts
 * because a selected run and a whole one are different lengths of work.
 */
export function usualSuiteSeconds(
  records: readonly TestRunRecord[],
  suite: string,
  stage: string,
): number | null {
  const took = records
    .filter((row) => row.suite === suite && row.stage === stage && row.outcome === OUTCOME_PASSED)
    .flatMap((row) => (row.durationSeconds === null ? [] : [row.durationSeconds]));
  return median(took.slice(-USUAL_RUNS));
}

/**
 * Whether `suite` runs whole at the end of session `sessionNumber`, and why.
 *
 * Whole when it declares `whole_at_close` or no `select`, when no earlier
 * session recorded a whole run of it, or when the last such run took no more than the longer of
 * a minute and 5% of the median wall-clock time of the last five closed
 * sessions. The session's own runs are not read: a whole run it makes before
 * a release must not change, at the close, which run of record it owed.
 */
export function runsWholeAtClose(
  suite: SuiteSpec,
  records: readonly TestRunRecord[],
  sessionSeconds: readonly number[],
  sessionNumber: number | null,
): { readonly whole: boolean; readonly reason: string } {
  if (suite.wholeAtClose === true) {
    return { whole: true, reason: `${suite.name} declares whole_at_close` };
  }
  if (suite.select === undefined) {
    return { whole: true, reason: `${suite.name} declares no select` };
  }
  const last = records
    .filter(
      (row) =>
        row.suite === suite.name &&
        row.stage === STAGE_FINAL_FULL &&
        row.durationSeconds !== null &&
        row.sessionNumber !== sessionNumber,
    )
    .at(-1);
  if (last === undefined) {
    return { whole: true, reason: `no earlier whole run of ${suite.name} is on record` };
  }
  const typical = median(sessionSeconds.slice(-WHOLE_RUN_SESSIONS)) ?? 0;
  const limit = Math.max(WHOLE_RUN_FLOOR_SECONDS, WHOLE_RUN_SHARE * typical);
  const took = last.durationSeconds as number;
  return took <= limit
    ? { whole: true, reason: `the last whole run of ${suite.name} took ${took}s, within ${Math.round(limit)}s` }
    : { whole: false, reason: `the last whole run of ${suite.name} took ${took}s, past ${Math.round(limit)}s` };
}

/**
 * Each suite this session ran targeted, mapped to the outcome of the whole
 * run it made after that -- null while it has made none.
 */
function wholeRunsAfterTargeted(
  records: readonly TestRunRecord[],
  sessionNumber: number,
): Map<string, string | null> {
  const after = new Map<string, string | null>();
  for (const row of records) {
    if (row.sessionNumber !== sessionNumber) continue;
    if (row.stage === STAGE_FINAL_TARGETED) {
      // Every targeted run of record owes a whole run before a release, one
      // that selected nothing included: a change that selects no test of a
      // suite -- a lockfile, a declaration, another ecosystem's source -- is
      // still what the whole run before a release is there to catch.
      after.set(row.suite, null);
    } else if (row.stage === STAGE_FINAL_FULL && after.has(row.suite)) {
      after.set(row.suite, row.outcome);
    }
  }
  return after;
}

/**
 * Whether a whole run of `suite` already proves the tree a release would
 * package: the close's own final-full judge -- green, over the covered
 * surfaces as they are, against a tree that has not moved -- and no targeted
 * run of record of it since. A passing verdict names the run that proved it.
 */
export function wholeRunStandsForRelease(suite: SuiteSpec, facts: FreshnessFacts): FreshnessVerdict {
  const verdict = freshnessVerdict(suite, { ...facts, wholeAtClose: true });
  if (!verdict.passed) return verdict;
  const rows = facts.records.filter((row) => row.suite === suite.name);
  let lastWhole = rows.length - 1;
  while (lastWhole >= 0 && (rows[lastWhole] as TestRunRecord).stage !== STAGE_FINAL_FULL) lastWhole -= 1;
  if (rows.slice(lastWhole + 1).some((row) => row.stage === STAGE_FINAL_TARGETED)) {
    return { ...verdict, passed: false, reason: `${suite.name} ran targeted after its last whole run` };
  }
  const proof = rows[lastWhole] as TestRunRecord;
  const by = proof.sessionNumber === null ? "" : ` by session ${proof.sessionNumber}`;
  return { ...verdict, reason: `proved by the whole run recorded ${proof.recordedAt}${by}` };
}

/**
 * What holds a release on its tests, in words naming the suites, or null: a
 * red whole run after a targeted run of record. The session still closes,
 * with the failure on its record for the next session to fix.
 */
export function releaseTestsHold(
  records: readonly TestRunRecord[],
  sessionNumber: number,
): string | null {
  const red = [...wholeRunsAfterTargeted(records, sessionNumber)]
    .filter(([, outcome]) => outcome !== null && outcome !== OUTCOME_PASSED)
    .map(([suite]) => suite);
  if (red.length === 0) return null;
  return (
    `held by its tests: the whole ${red.join(" and ")} run before the release failed, ` +
    "and a session publishes only what its whole suites pass"
  );
}

/** The wall-clock seconds of each closed session, in the order they closed. */
export function closedSessionSeconds(state: Record<string, unknown> | null): number[] {
  const rows = state !== null && Array.isArray(state["sessions"]) ? (state["sessions"] as unknown[]) : [];
  return rows
    .filter((row): row is Record<string, unknown> => isRecord(row) && row["status"] === "complete")
    .map((row) => {
      const closed = Date.parse(String(row["completedAt"]));
      return { closed, seconds: (closed - Date.parse(String(row["startedAt"]))) / 1000 };
    })
    .filter((row) => Number.isFinite(row.seconds) && row.seconds > 0)
    .sort((left, right) => left.closed - right.closed)
    .map((row) => row.seconds);
}

/**
 * The number of the session in flight, read from the raw rows: the ledger
 * file carries no `currentSession` -- that is the derived view's, and this
 * module cannot import the view without a cycle. Read off the raw state it
 * was always null, so the close gate counted the session's own whole runs
 * in deciding what it owed while the run-of-record phase did not: a whole
 * run that took longer than the last one flipped the gate to a targeted
 * record nobody had made, and the close refused (session 240).
 */
export function inFlightSession(state: Record<string, unknown> | null): number | null {
  const rows = state !== null && Array.isArray(state["sessions"]) ? (state["sessions"] as unknown[]) : [];
  const row = rows.find((candidate): candidate is Record<string, unknown> =>
    isRecord(candidate) && candidate["status"] === "in-progress",
  );
  return row !== undefined && typeof row["number"] === "number" ? row["number"] : null;
}

// What made a pre-verification command acceptable, or what made it invalid.
// `final-full` runs carry none of these: the complete suite IS the declared
// command, so the vocabulary cannot apply to it.
export const POLICY_TARGETED = "targeted";
export const POLICY_ALL_TESTS_AFFECTED = "all-tests-affected";
export const POLICY_OPERATOR_OVERRIDE = "operator-override";
/**
 * The suite declared it has no targeted form, so its complete run is the
 * smallest honest evidence for this change. Recorded under its own name
 * rather than as `targeted`, because a reader has to be able to tell a run
 * narrowed to the selected tests from one that could not be narrowed.
 */
export const POLICY_SUITE_WHOLE = "suite-runs-whole";
/**
 * The selector ran and named no test of this suite.
 *
 * A policy, not a violation: the row records that selection happened and
 * reached a legitimate conclusion. It is only ever written beside
 * `OUTCOME_NONE_SELECTED`.
 */
export const POLICY_NONE_SELECTED = "none-selected";
export const POLICY_VIOLATION = "policy_violation";
export const POLICIES: readonly string[] = [
  POLICY_TARGETED, POLICY_ALL_TESTS_AFFECTED, POLICY_OPERATOR_OVERRIDE,
  POLICY_SUITE_WHOLE, POLICY_NONE_SELECTED, POLICY_VIOLATION,
];
export const TEST_RUNS_FILENAME = "test-runs.jsonl";

/**
 * What stands between a verified tree and a close.
 *
 * A verified session is not a closeable one: the complete suite has not yet
 * run against the tree that was verified, and nothing has been pushed.
 */
export function runOfRecordRecipe(sessionsDir: string, suites: readonly string[]): string {
  return (
    "The run of record and the push remain:\n" +
    suites
      .map((suite) => `  dabbler test-evidence run --sessions-dir ${sessionsDir} --suite ${suite} --stage ${STAGE_FINAL_FULL}\n`)
      .join("") +
    "  git commit, then git push -- once, here\n" +
    `  dabbler session close --sessions-dir ${sessionsDir}`
  );
}

/**
 * Sessions-root files that must not count as "the covered surfaces changed":
 * those the sanctioned writers own, and the session plan, which no suite
 * tests and a person may edit while one runs.
 */
export const SESSION_BOOKKEEPING_BASENAMES: ReadonlySet<string> = new Set([
  ...LIFECYCLE_WRITTEN_FILES,
  SESSION_PLAN_FILENAME,
  ".lifecycle.lock",
]);

/**
 * What a suite is to the module it proves. `unit` is the module's own
 * tests; `provider-contract` is the contract-test package run against the
 * module's abstractions; `consumer-contract` is a consumer's compatibility
 * suite, run against the provider it names in `against`.
 */
export const SUITE_ROLES = ["unit", "provider-contract", "consumer-contract"] as const;
export type SuiteRole = (typeof SUITE_ROLES)[number];

export interface SuiteSpec {
  readonly name: string;
  readonly command: string;
  readonly covers: readonly string[];
  readonly expensive: boolean;
  /** The runner takes no subset, so a run of it is the complete suite. */
  readonly runsWhole: boolean;
  /**
   * The command that runs a selection of this suite's tests: `{paths}` for
   * the selected test files, `{names}` for their names without extension.
   * Absent where the suite declares no way to run part of itself.
   */
  readonly select?: string;
  /** What joins `{names}`; a comma unless the suite says otherwise. */
  readonly selectSeparator?: string;
  /**
   * Whether the close demands a fresh green record of this suite. Absent
   * means "the same as `expensive`", which is what the one flag used to
   * mean; `false` on an expensive suite is a suite that runs and is recorded
   * as information without being the close's obligation.
   */
  readonly requiredForClose?: boolean;
  readonly role?: SuiteRole;
  /**
   * The close runs this suite whole whatever its last whole run cost: a
   * repository's answer where a test reaches code through a file named after
   * something else, which only a whole run selects.
   */
  readonly wholeAtClose?: boolean;
}

/** The close's obligation, read through the one rule for the absent field. */
export function suiteRequiredForClose(suite: SuiteSpec): boolean {
  return suite.requiredForClose ?? suite.expensive;
}

export interface SuiteLoadResult {
  readonly suites: readonly SuiteSpec[];
  readonly errors: readonly string[];
  readonly ok: boolean;
}

export interface TestRunRecord {
  readonly suite: string;
  readonly command: string;
  readonly outcome: string;
  readonly surfaceDigest: string;
  readonly recordedAt: string;
  readonly stage: string;
  readonly treeDigest: string;
  readonly policy: string;
  readonly policyReason: string;
  readonly selectedTests: ReadonlyArray<readonly [string, string]>;
  readonly sessionNumber: number | null;
  readonly detail: string;
  readonly durationSeconds: number | null;
  /**
   * The paths this run left in the working tree that were not there when it
   * started: a suite writing into the tree, which the run of record stops at.
   */
  readonly wrote?: readonly string[];
}

/** What the name of a declared command's run begins with, so no suite's name can be one. */
export const CONTROL_RUN = "control:";

/** Whether a run of record by this name is of a declared build, type-check or lint command, not of a suite. */
export function isControlRun(name: string): boolean {
  return name.startsWith(CONTROL_RUN);
}

/** What a run of record by this name ran, in words: "unit suite", "declared lint command". */
export function runInWords(name: string): string {
  return isControlRun(name) ? `declared ${name.slice(CONTROL_RUN.length)} command` : `${name} suite`;
}

/** The row as it is written, in the key order Python inserts them. */
export function recordToDict(record: TestRunRecord): Record<string, unknown> {
  const out: Record<string, unknown> = {
    suite: record.suite,
    command: record.command,
    outcome: record.outcome,
    surfaceDigest: record.surfaceDigest,
    recordedAt: record.recordedAt,
  };
  if (record.stage) out["stage"] = record.stage;
  if (record.treeDigest) out["treeDigest"] = record.treeDigest;
  if (record.policy) out["policy"] = record.policy;
  if (record.policyReason) out["policyReason"] = record.policyReason;
  if (record.selectedTests.length > 0) {
    out["selectedTests"] = record.selectedTests.map(([path, reason]) => ({
      path,
      reason,
    }));
  }
  if (record.sessionNumber !== null) out["sessionNumber"] = record.sessionNumber;
  if (record.detail) out["detail"] = record.detail;
  if (record.durationSeconds !== null) {
    // The Python twin stores `float(duration_seconds)`, so `1` is written
    // `1.0`; an unmarked number would write `1` and drift on the first row.
    out["durationSeconds"] = new PythonFloat(record.durationSeconds);
  }
  if (record.wrote !== undefined && record.wrote.length > 0) out["wrote"] = [...record.wrote];
  return out;
}

export interface FreshnessVerdict {
  readonly suite: string;
  readonly required: boolean;
  readonly passed: boolean;
  readonly reason: string;
  readonly changedInputs: readonly string[];
}

/** A refusal at the write boundary, or a surface that could not be measured. */
export class RecordError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RecordError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// --- Suite declarations ---------------------------------------------------------

/**
 * Suites plus every declaration error.
 *
 * The gate must block on errors: "no expensive suites declared" and "every
 * declared suite was a typo and got silently dropped" must never be
 * indistinguishable.
 *
 * This reader and `checks.loadChecks` share `SUITE_FIELDS` but not their
 * requirements, and that is a real inconsistency carried over from Python:
 * `loadChecks` accepts a suite declaring `argv` and no `command`, and this
 * one refuses it, so such a suite would run under `checks` and be
 * unrecordable here. No repository declares one -- `argv` is used for
 * controls, which this reader never sees -- and resolving it means deciding
 * whether a suite may be argv at all, which is a design question rather than
 * a translation. It is recorded as owed rather than repaired on one side.
 */
export function loadSuitesChecked(
  config: unknown,
): SuiteLoadResult {
  const done = (
    suites: readonly SuiteSpec[],
    errors: readonly string[],
  ): SuiteLoadResult => ({ suites, errors, ok: errors.length === 0 });
  if (!isRecord(config)) return done([], []);
  const testing = isRecord(config["testing"]) ? config["testing"] : {};
  const raw = testing["suites"];
  if (raw === null || raw === undefined) return done([], []);
  if (!Array.isArray(raw)) return done([], ["testing.suites must be a list"]);

  const suites: SuiteSpec[] = [];
  const errors: string[] = [];
  raw.forEach((entry, index) => {
    const label = `testing.suites[${index}]`;
    if (!isRecord(entry)) {
      errors.push(`${label} must be a mapping`);
      return;
    }
    const unknown = Object.keys(entry)
      .filter((key) => !SUITE_FIELDS.has(key))
      .sort();
    if (unknown.length > 0) {
      errors.push(`${label} has unknown key(s) ${pythonRepr(unknown)}`);
    }
    const name = entry["name"];
    const command = entry["command"];
    const covers = entry["covers"];
    if (typeof name !== "string" || name.trim() === "") {
      errors.push(`${label}.name must be a non-empty string`);
      return;
    }
    if (typeof command !== "string" || command.trim() === "") {
      errors.push(`${label}.command must be a non-empty string`);
      return;
    }
    if (!Array.isArray(covers) || !covers.every((c) => typeof c === "string")) {
      errors.push(`${label}.covers must be a list of path prefixes`);
      return;
    }
    const expensive = Boolean(entry["expensive"]);
    const roleRaw = entry["role"] ?? "unit";
    if (typeof roleRaw !== "string" || !(SUITE_ROLES as readonly string[]).includes(roleRaw)) {
      errors.push(`${label}.role must be one of ${SUITE_ROLES.join(", ")}`);
      return;
    }
    const role = roleRaw as SuiteRole;
    // `module` and `against` named a declared module and are read and
    // ignored: nothing selects, scopes or judges by module any more.
    const required = entry["required_for_close"];
    if (required !== undefined && required !== null && typeof required !== "boolean") {
      errors.push(`${label}.required_for_close must be true or false`);
      return;
    }
    const select = entry["select"];
    if (select !== undefined && (typeof select !== "string" || !/\{(paths|names)\}/.test(select))) {
      errors.push(`${label}.select must be a command naming {paths} or {names}`);
      return;
    }
    const separator = entry["select_separator"];
    if (separator !== undefined && (typeof separator !== "string" || separator === "")) {
      errors.push(`${label}.select_separator must be a non-empty string`);
      return;
    }
    suites.push({
      name: name.trim(),
      command: command.trim(),
      covers: [...(covers as string[])],
      expensive,
      runsWhole: Boolean(entry["runs_whole"]),
      ...(typeof select === "string" ? { select: select.trim() } : {}),
      ...(typeof separator === "string" ? { selectSeparator: separator } : {}),
      requiredForClose: typeof required === "boolean" ? required : expensive,
      role,
      ...(entry["whole_at_close"] === true ? { wholeAtClose: true } : {}),
    });
  });
  // A suite that is not expensive is never the run of record, and the
  // freshness gate never asks about it: the run and the gate that would
  // notice the run was missing are keyed to one flag. So a path only a
  // cheap suite covers is a path nothing proves. Session 88 retired the
  // expensive tier beside the router's suite and the survivor kept a flag
  // whose meaning died with that tier; sessions 90 and 91 changed router
  // source and closed green over 1117 tests nobody ran. A cheap tier is
  // welcome BESIDE an expensive suite whose covers reach everything it
  // covers; alone over a path, it is refused by name.
  const expensiveCovers = suites.filter((suite) => suite.expensive).flatMap((suite) => suite.covers);
  for (const suite of suites) {
    if (suite.expensive) continue;
    for (const cover of suite.covers) {
      if (matchingPrefixes(cover, expensiveCovers).length > 0) continue;
      errors.push(
        `testing.suites '${suite.name}' is not expensive and covers ${pythonRepr(cover)}, ` +
          "which no expensive suite covers: its run would never be the run of record, " +
          "and nothing would notice the run was missing. Declare it expensive, or cover " +
          `${pythonRepr(cover)} from a suite that is.`,
      );
    }
  }
  return done(suites, errors);
}

// --- Digesting the covered surfaces ---------------------------------------------

function gitZ(repoRoot: string, args: readonly string[]): string[] | null {
  const result = runGit(repoRoot, ["-c", "core.quotepath=false", ...args]);
  if (result.code !== 0) return null;
  return result.stdout.split("\0").filter((path) => path !== "");
}

function sessionsRelFor(repoRoot: string, sessionsDir?: string | null): string | null {
  if (sessionsDir === null || sessionsDir === undefined) return null;
  let rel: string;
  try {
    // Both sides canonical: the digest decides which paths are the
    // session's bookkeeping, and two spellings of one directory made it
    // decide wrongly on every CI runner.
    rel = repoRelativePath(repoRoot, sessionsDir);
  } catch {
    return null;
  }
  const normalized = normaliseRel(rel);
  return normalized.startsWith("..") ? null : normalized;
}

/**
 * Only the sessions root, and only basenames the sanctioned writers own.
 *
 * The session plan is deliberately not here: editing the plan the session is
 * running against still stales its run.
 */
export function isSessionBookkeeping(
  rel: string,
  sessionsRel: string | null,
): boolean {
  if (!sessionsRel) return false;
  const relN = normaliseRel(rel);
  if (!relN.startsWith(sessionsRel + "/")) return false;
  return SESSION_BOOKKEEPING_BASENAMES.has(relN.slice(relN.lastIndexOf("/") + 1));
}

/**
 * Whether a path can be part of a suite's surface at all: never the session's
 * bookkeeping, and never its record. A digest is recorded and then its caller
 * appends a row to `.dabbler/runs/`, so counting that would make the digest
 * wrong the instant it is stored; the transcript is committed after the close,
 * and a release reads the digest back. Both are written AFTER the tree they
 * describe, which is the whole of why neither counts.
 */
function isSurfacePath(rel: string, sessionsRel: string | null): boolean {
  return !isSessionBookkeeping(rel, sessionsRel) && !isSessionRecordPath(rel);
}

/** Every tracked or untracked non-ignored path a suite could cover. Null when git is unavailable. */
function surfacePaths(repoRoot: string, sessionsRel: string | null): string[] | null {
  const tracked = gitZ(repoRoot, ["ls-files", "-z", "--"]);
  const untracked = gitZ(repoRoot, [
    "ls-files", "--others", "--exclude-standard", "-z", "--",
  ]);
  if (tracked === null || untracked === null) return null;
  return [...new Set([...tracked, ...untracked])].filter((rel) => isSurfacePath(rel, sessionsRel));
}

/**
 * SHA-256 over the sorted (path, content-hash) pairs of every tracked or
 * untracked non-ignored file under the covered prefixes. Null when git is
 * unavailable -- an unmeasurable surface is never "unchanged".
 */
export function surfaceDigest(
  repoRoot: string,
  covers: readonly string[],
  options: { sessionsDir?: string | null } = {},
): string | null {
  const entries = enumerateSurface(repoRoot, covers, options);
  return entries === null ? null : digestOfEntries(entries);
}

/** One file of a covered surface: its repository-relative path and its bytes. */
export type SurfaceEntry = readonly [path: string, bytes: Buffer];

/**
 * The thin reader: every tracked or untracked non-ignored file under the
 * covered prefixes, with its bytes. Null when git is unavailable.
 *
 * A path `ls-files` names but the disk no longer holds is omitted, not
 * marked: a tracked file deleted and not yet committed would otherwise put a
 * marker line in the digest that leaves the moment the deletion is committed
 * and `ls-files` stops naming it -- moving the digest across a commit in
 * which no file's content changed, and making the freshness gate demand a
 * second full run to prove nothing happened. Omitting it moves the digest
 * once, when the file actually goes.
 *
 * The checkout's settings file is read without the keys `configure` writes:
 * a model chosen after a run of record says nothing about what that run proved.
 */
export function enumerateSurface(
  repoRoot: string,
  covers: readonly string[],
  options: { sessionsDir?: string | null } = {},
): SurfaceEntry[] | null {
  const paths = surfacePaths(repoRoot, sessionsRelFor(repoRoot, options.sessionsDir));
  if (paths === null) return null;
  const entries: SurfaceEntry[] = [];
  for (const rel of paths) {
    if (matchingPrefixes(rel, covers).length === 0) continue;
    let bytes: Buffer | null;
    try {
      bytes = readFileSync(join(repoRoot, ...rel.split("/")));
    } catch {
      continue;
    }
    if (rel === normaliseRel(SETTINGS_RELPATH)) bytes = settingsWithoutChoices(bytes);
    if (bytes !== null) entries.push([rel, bytes]);
  }
  return entries;
}

/**
 * The untracked files no ignore rule covers, the session's record left out:
 * what the land's `git add -A` will commit that `git ls-files` does not yet
 * name. Null when git is unavailable.
 */
export function untrackedPaths(repoRoot: string): string[] | null {
  const listed = gitZ(repoRoot, ["ls-files", "--others", "--exclude-standard", "-z", "--"]);
  // Never the lifecycle lock: it is the framework's, nothing commits it, and
  // it can be released between this listing and the add that names it.
  return listed === null
    ? null
    : listed.filter((rel) => !isSessionRecordPath(rel) && !rel.endsWith("/.lifecycle.lock") && rel !== ".lifecycle.lock");
}

/** What `intendToAdd` changed, for `withdrawIntent` to put back. */
export interface IndexIntent {
  /** The paths made known to the index. */
  readonly paths: readonly string[];
  /** The index file, and a copy of it as it was -- null where there was none. */
  readonly index: string | null;
  readonly saved: string | null;
}

const NO_INTENT: IndexIntent = { paths: [], index: null, saved: null };

/**
 * Make the session's new files known to the index as intent-to-add, so a
 * suite that lists `git ls-files` sees the files the land will commit.
 * The index is copied first and `withdrawIntent` puts the copy back: an add
 * can displace an entry -- a tracked file a new directory replaced -- that
 * withdrawing the new entries alone would not restore. Neither moves a
 * digest: the surface is tracked and untracked files together. Throws a
 * RecordError where git refuses, rather than run against an index without
 * the files.
 */
export function intendToAdd(repoRoot: string): IndexIntent {
  const paths = untrackedPaths(repoRoot) ?? [];
  if (paths.length === 0) return NO_INTENT;
  const located = runGit(repoRoot, ["rev-parse", "--git-path", "index"]);
  if (located.code !== 0) {
    throw new RecordError(`the session's new files could not be made known to git: ${located.stderr.trim()}`);
  }
  const index = resolve(repoRoot, located.stdout.trim());
  let saved: string | null = null;
  if (existsSync(index)) {
    saved = join(tmpdir(), `dabbler-index-${randomUUID()}`);
    copyFileSync(index, saved);
    const { atime, mtime } = statSync(index);
    utimesSync(saved, atime, mtime);
  }
  const added = runGitOnPaths(repoRoot, ["add", "-N"], paths);
  if (added.code !== 0) {
    withdrawIntent({ paths, index, saved });
    throw new RecordError(
      `the session's new files could not be made known to git's index, so the suite would not see them: ` +
        `${added.stderr.trim() || `git add exited ${added.code}`}`,
    );
  }
  return { paths, index, saved };
}

/**
 * Put the index back as `intendToAdd` found it, byte for byte, so a cancel
 * or a rollback after the run finds what it would have found without one.
 * Where there was no index, there is none again.
 */
export function withdrawIntent(intent: IndexIntent): void {
  if (intent.index === null) return;
  if (intent.saved === null) {
    rmSync(intent.index, { force: true });
    return;
  }
  const { atime, mtime } = statSync(intent.saved);
  copyFileSync(intent.saved, intent.index);
  utimesSync(intent.index, atime, mtime);
  rmSync(intent.saved, { force: true });
}

/**
 * The digest of a surface: SHA-256 over the sorted (path, content-hash)
 * pairs. Pure -- the same entries in any order digest the same, and only
 * bytes move it, never a timestamp.
 */
export function digestOfEntries(entries: readonly SurfaceEntry[]): string {
  const lines = [...entries]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([rel, bytes]) => `${normaliseRel(rel)}\0${createHash("sha256").update(bytes).digest("hex")}`);
  return createHash("sha256").update(Buffer.from(lines.join("\n"), "utf8")).digest("hex");
}

/**
 * The digest of the whole tree a run was taken against.
 *
 * A `final-full` record binds to this, so a suite that ran and was then
 * followed by an edit anywhere -- including outside the suite's own `covers`
 * -- is no longer proof about the tree being closed.
 */
export function treeDigest(
  repoRoot: string,
  options: { sessionsDir?: string | null } = {},
): string | null {
  return surfaceDigest(repoRoot, [""], options);
}

// --- Records ----------------------------------------------------------------------

function runsPath(repoRoot: string): string {
  return join(repoRoot, ...RUNS_DIRNAME.split("/"), TEST_RUNS_FILENAME);
}

/**
 * Drop the rows of the sessions `undone` names, as a rollback does: the
 * runs they recorded were taken against trees that no longer exist. Every
 * other line, a bad one included, is kept as it was. Answers how many rows
 * went.
 */
export function dropSessionRecords(repoRoot: string, undone: (sessionNumber: number) => boolean): number {
  const path = runsPath(repoRoot);
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return 0;
  }
  const kept: string[] = [];
  let dropped = 0;
  for (const line of text.split(/\r\n|\r|\n/)) {
    if (line.trim() === "") continue;
    let row: unknown = null;
    try {
      row = JSON.parse(line);
    } catch {
      row = null;
    }
    if (isRecord(row) && typeof row["sessionNumber"] === "number" && undone(row["sessionNumber"])) {
      dropped += 1;
      continue;
    }
    kept.push(line);
  }
  if (dropped > 0) {
    writeFileSync(path, platformNewlines(kept.length > 0 ? `${kept.join("\n")}\n` : ""), { encoding: "utf8" });
  }
  return dropped;
}

/**
 * Lenient by design: one bad line must not blind the gate to the good ones.
 * A missing file is an empty history.
 */
export function readRecords(repoRoot: string): TestRunRecord[] {
  const records: TestRunRecord[] = [];
  let text: string;
  try {
    text = readFileSync(runsPath(repoRoot), "utf8");
  } catch {
    return records;
  }
  for (const rawLine of text.split(/\r\n|\r|\n/)) {
    const line = rawLine.trim();
    if (line === "") continue;
    let row: unknown;
    try {
      row = JSON.parse(line);
    } catch {
      continue;
    }
    if (!isRecord(row)) continue;
    const suite = row["suite"];
    const digest = row["surfaceDigest"];
    if (typeof suite !== "string" || typeof digest !== "string") continue;

    const rawSession = row["sessionNumber"];
    const sessionNumber =
      typeof rawSession === "number" && Number.isInteger(rawSession)
        ? rawSession
        : null;
    const rawDuration = row["durationSeconds"];
    const duration =
      typeof rawDuration === "number" && Number.isFinite(rawDuration)
        ? rawDuration
        : null;
    // An unrecognised stage is dropped rather than carried: it must not be
    // mistaken for `final-full` downstream.
    const rawStage = row["stage"];
    const stage = typeof rawStage === "string" && STAGES.includes(rawStage) ? rawStage : "";
    // Same for the policy: an unknown token is no exception at all.
    const rawPolicy = row["policy"];
    const policy =
      typeof rawPolicy === "string" && POLICIES.includes(rawPolicy) ? rawPolicy : "";

    const selected: Array<readonly [string, string]> = [];
    const rawSelected = row["selectedTests"];
    for (const entry of Array.isArray(rawSelected) ? rawSelected : []) {
      if (isRecord(entry) && typeof entry["path"] === "string") {
        selected.push([entry["path"], String(entry["reason"] ?? "")]);
      }
    }

    records.push({
      suite,
      command: String(row["command"] ?? ""),
      outcome: String(row["outcome"] ?? ""),
      surfaceDigest: digest,
      recordedAt: String(row["recordedAt"] ?? ""),
      stage,
      treeDigest: String(row["treeDigest"] ?? ""),
      policy,
      policyReason: String(row["policyReason"] ?? ""),
      selectedTests: selected,
      sessionNumber,
      detail: String(row["detail"] ?? ""),
      durationSeconds: duration,
      ...(Array.isArray(row["wrote"])
        ? { wrote: row["wrote"].filter((path): path is string => typeof path === "string") }
        : {}),
    });
  }
  return records;
}

export interface RecordRunOptions {
  readonly stage: string;
  readonly durationSeconds: unknown;
  readonly command?: string | null;
  readonly policy?: string;
  readonly policyReason?: string;
  readonly selectedTests?: ReadonlyArray<readonly [string, string]>;
  readonly sessionNumber?: number | null;
  readonly detail?: string;
  readonly repoRoot?: string | null;
  /**
   * When the framework watched this run start, for callers that ran it.
   *
   * Set only by `test-evidence run`, which spawns the suite here. A caller
   * that ran the suite itself has nothing trustworthy to put here, and the
   * source-mode refusal treats its absence as an unproven window rather than
   * a clear one.
   */
  readonly observedStart?: string | null;
  /** The paths the run left in the tree that were not there when it started. */
  readonly wrote?: readonly string[];
}

/**
 * Append one run record.
 *
 * Strict at the write boundary (an optional field never gets populated);
 * `readRecords` stays lenient for old rows. An unrecordable run is an error,
 * not a silently-empty record.
 *
 * `stage` is required and closed: what a run proves depends entirely on when
 * it was taken, so it can never be inferred at read time.
 *
 * A `preverify-targeted` run must name the command that actually ran and the
 * policy that judged it -- the whole point is that the command is evidence,
 * not a formality. A `final-full` run may name neither: it is the declared
 * suite command by definition, and a caller-supplied one would let the run of
 * record be something other than the suite.
 */
export function recordRun(
  sessionsDir: string,
  suite: SuiteSpec,
  outcome: string,
  options: RecordRunOptions,
): TestRunRecord {
  const { stage } = options;
  const command = options.command ?? null;
  const policy = options.policy ?? "";
  if (!OUTCOMES.includes(outcome)) {
    throw new RecordError(
      `outcome must be one of ${pyTuple(OUTCOMES)}, got ${pythonRepr(outcome)}`,
    );
  }
  if (!STAGES.includes(stage)) {
    throw new RecordError(
      `stage must be one of ${pyTuple(STAGES)}, got ${pythonRepr(stage)}`,
    );
  }
  if (outcome === OUTCOME_NONE_SELECTED && stage === STAGE_FINAL_FULL) {
    throw new RecordError(
      `${OUTCOME_NONE_SELECTED} is a selection's outcome; a final-full run ` +
        "is the whole suite and cannot be a run that did not happen",
    );
  }
  if (outcome === OUTCOME_NONE_SELECTED) {
    // A pre-verification selection, or a targeted run of record, that chose
    // no test of this suite: nothing ran, so nothing is named as having run.
    if (command !== null) {
      throw new RecordError(
        `a ${OUTCOME_NONE_SELECTED} record names no command, because nothing ran`,
      );
    }
    if (stage === STAGE_FINAL_TARGETED && policy) {
      throw new RecordError(
        "the pre-verification policy vocabulary does not apply to a final-targeted run",
      );
    }
  } else if (stage === STAGE_PREVERIFY_TARGETED) {
    if (String(command ?? "").trim() === "") {
      throw new RecordError(
        "a preverify-targeted record must name the command that ran",
      );
    }
    if (!POLICIES.includes(policy)) {
      throw new RecordError(
        `policy must be one of ${pyTuple(POLICIES)}, got ${pythonRepr(policy)}`,
      );
    }
  } else if (stage === STAGE_FINAL_TARGETED) {
    if (String(command ?? "").trim() === "") {
      throw new RecordError("a final-targeted record must name the command that ran");
    }
    if (policy) {
      throw new RecordError(
        "the pre-verification policy vocabulary does not apply to a final-targeted run",
      );
    }
  } else {
    if (command !== null) {
      throw new RecordError(
        "a final-full run is the declared suite command; a caller-supplied " +
          "command does not apply",
      );
    }
    if (policy) {
      throw new RecordError(
        "the pre-verification policy vocabulary does not apply to a final-full run",
      );
    }
  }
  const duration = options.durationSeconds;
  if (
    typeof duration !== "number" ||
    !Number.isFinite(duration) ||
    duration <= 0
  ) {
    throw new RecordError(
      "duration_seconds must be a positive finite number, got " +
        // Every command line parses this as a float, and the field is one, so
        // a rejected `0` reads `0.0` here as it does in the Python refusal.
        (typeof duration === "number" ? pythonFloatRepr(duration) : pythonRepr(duration)),
    );
  }
  const root = options.repoRoot ?? repoRootFor(sessionsDir);
  if (root === null || root === undefined) {
    throw new RecordError(`no git repository found above ${sessionsDir}`);
  }
  const digest = surfaceDigest(root, suite.covers, { sessionsDir });
  if (digest === null) throw new RecordError("could not digest the covered surfaces");
  let wholeTree = "";
  if (stage === STAGE_FINAL_FULL || stage === STAGE_FINAL_TARGETED) {
    // The run of record is the claim that this tree is proved. A tree with a
    // dependency resolving from a sibling checkout is not the tree that
    // ships, and a green suite against it proves something about a
    // repository nobody published.
    // Only a start this framework watched counts. `options.observedStart` is
    // set by `test-evidence run`, which spawns the suite itself; a caller
    // reporting a duration after the fact supplies none, and an unproven
    // window is then refused rather than inferred.
    // A PASSING run only. A failed run of record proves nothing and is not
    // reusable evidence, so letting one move the cutoff would hide the swaps
    // before it from the next recording.
    const previous = readRecords(root)
      .filter(
        (row) =>
          row.suite === suite.name &&
          row.stage === STAGE_FINAL_FULL &&
          row.outcome === OUTCOME_PASSED,
      )
      .map((row) => row.recordedAt)
      .sort()
      .pop();
    const switched = refuseIfResolvingFromSource(root, "the run of record", {
      observedStart: options.observedStart ?? null,
      since: previous ?? null,
    });
    if (switched !== null) throw new RecordError(switched);
    wholeTree = treeDigest(root, { sessionsDir }) ?? "";
    if (!wholeTree) throw new RecordError("could not digest the tree");
  }
  const record: TestRunRecord = {
    suite: suite.name,
    // Empty for a run that did not happen. Falling back to the declared
    // command would put a command in the record beside an outcome saying
    // nothing ran, and a reader would have every reason to believe the first.
    command:
      outcome === OUTCOME_NONE_SELECTED ? "" : String(command || suite.command),
    outcome,
    surfaceDigest: digest,
    recordedAt: nowIso("microseconds"),
    stage,
    treeDigest: wholeTree,
    policy,
    policyReason: options.policyReason ?? "",
    selectedTests: (options.selectedTests ?? []).map(
      ([path, reason]) => [String(path), String(reason)] as const,
    ),
    sessionNumber: options.sessionNumber ?? null,
    // Which MSBuild and vstest ran, where the command names them, ahead of
    // anything the caller says: a run's own diagnostics never hide its tools.
    detail: [
      outcome === OUTCOME_NONE_SELECTED ? "" : vsToolsDetail(String(command || suite.command)),
      options.detail ?? "",
    ]
      .filter(Boolean)
      .join("\n"),
    durationSeconds: duration,
    ...(options.wrote !== undefined && options.wrote.length > 0 ? { wrote: [...options.wrote] } : {}),
  };
  const path = runsPath(root);
  mkdirSync(dirname(path), { recursive: true });
  appendFileSync(
    path,
    platformNewlines(dumps(recordToDict(record), { ensureAscii: false }) + "\n"),
    { encoding: "utf8" },
  );
  return record;
}

/** Python's `repr` of a tuple of strings, which the refusals interpolate. */
function pyTuple(values: readonly string[]): string {
  const body = values.map((value) => `'${value}'`).join(", ");
  return values.length === 1 ? `(${body},)` : `(${body})`;
}

// --- Judging freshness ------------------------------------------------------------

/** A file of prose. */
const DOCUMENT = /\.(md|markdown|rst|adoc)$/i;
const PICTURE = /\.(png|jpe?g|gif|svg|webp|bmp|ico|avif|tiff?)$/i;

/** Whether a session owes a suite a run of record, and why where it does not. */
export interface SuiteOwed {
  readonly owed: boolean;
  /** The changed files the suite is owed for; empty where the change was not read. */
  readonly changed: readonly string[];
  /** Empty where the suite is owed. */
  readonly reason: string;
}

/**
 * Whether `suite` is owed for a change, given the repository's own `files`.
 *
 * A changed file counts where the suite covers it, and the project's
 * configuration counts for every suite, because it can change what any suite
 * is. A document counts only where the suite covers it by its own name or
 * covers a folder of documents and pictures alone: a suite over a whole
 * source folder does not read the prose in it. A change nothing could read is
 * never "no change", and a declared build or lint is not a suite: both are owed.
 */
export function judgeSuiteOwed(
  suite: SuiteSpec,
  filesChanged: readonly string[] | null,
  files: readonly string[],
  sessionsRel: string | null = null,
): SuiteOwed {
  if (filesChanged === null || isControlRun(suite.name)) return { owed: true, changed: [], reason: "" };
  const prose = (cover: string): boolean =>
    files
      .filter((rel) => matchingPrefixes(rel, [cover]).length > 0)
      .every((rel) => DOCUMENT.test(rel) || PICTURE.test(rel));
  const covered = filesChanged.filter(
    (rel) =>
      isSurfacePath(rel, sessionsRel) &&
      (rel === PROJECT_CONFIG_FILENAME || matchingPrefixes(rel, suite.covers).length > 0),
  );
  const changed = covered.filter(
    (rel) =>
      !DOCUMENT.test(rel) ||
      matchingPrefixes(rel, suite.covers).some((cover) => normaliseRel(cover) === rel || prose(cover)),
  );
  if (changed.length > 0) return { owed: true, changed, reason: "" };
  return {
    owed: false,
    changed,
    reason:
      covered.length > 0
        ? "the session changed only documents among the files it covers"
        : "the session changed no file it covers",
  };
}

/**
 * Each suite by name, and whether the session's change owes it a run. The run
 * of record, the land and the close all read this.
 */
export function suitesOwed(
  repoRoot: string,
  sessionsDir: string,
  filesChanged: readonly string[] | null,
  suites: readonly SuiteSpec[],
): Map<string, SuiteOwed> {
  const sessionsRel = sessionsRelFor(repoRoot, sessionsDir);
  const files = filesChanged === null ? null : surfacePaths(repoRoot, sessionsRel);
  return new Map(
    suites.map((suite) => [
      suite.name,
      judgeSuiteOwed(suite, files === null ? null : filesChanged, files ?? [], sessionsRel),
    ]),
  );
}

/**
 * Every expensive suite must have a green record whose digest still matches
 * the covered surfaces.
 *
 * `filesChanged` is the session's change, and only the suites it owes are
 * required; null asks it of every suite, as a release does. No timestamps are
 * compared anywhere.
 */
export function evaluateFreshness(
  sessionsDir: string,
  filesChanged: readonly string[] | null,
  suites: readonly SuiteSpec[],
  options: { repoRoot?: string | null; driven?: boolean; beforeRelease?: boolean } = {},
): FreshnessVerdict[] {
  const driven = options.driven === true;
  const root = options.repoRoot ?? repoRootFor(sessionsDir);
  const owing = root ? suitesOwed(root, sessionsDir, filesChanged, suites) : null;
  const records = root ? readRecords(root) : [];
  const state = readRawSessionState(sessionsDir);
  const sessionSeconds = closedSessionSeconds(state);
  const inFlight = inFlightSession(state);
  const verdicts: FreshnessVerdict[] = [];

  for (const suite of suites) {
    if (!suite.expensive) continue;
    const owed = owing?.get(suite.name);
    const changed = owed?.changed ?? [];
    if (root === null || root === undefined) {
      verdicts.push({
        suite: suite.name,
        required: true,
        passed: false,
        reason:
          "no git repository found; cannot digest the covered surfaces " +
          "(failing closed)",
        changedInputs: [],
      });
      continue;
    }
    if (owed?.owed === false) {
      verdicts.push({
        suite: suite.name,
        required: false,
        passed: true,
        reason: owed.reason,
        changedInputs: [],
      });
      continue;
    }
    const current = surfaceDigest(root, suite.covers, { sessionsDir });
    // The tree digest is read only when a run of record exists to bind to;
    // the judge asks for it through the thunk.
    const facts: FreshnessFacts = {
      changed,
      current,
      records,
      currentTree: () => treeDigest(root, { sessionsDir }),
      driven,
    };
    verdicts.push(
      options.beforeRelease === true
        ? wholeRunStandsForRelease(suite, facts)
        : freshnessVerdict(suite, {
            ...facts,
            wholeAtClose: runsWholeAtClose(suite, records, sessionSeconds, inFlight).whole,
            session: inFlight,
          }),
    );
  }
  return verdicts;
}

/** What the freshness judge is handed for one suite. */
export interface FreshnessFacts {
  /** The session's changed inputs under this suite's covers. */
  readonly changed: readonly string[];
  /** The covered surfaces' digest now; null when it could not be taken. */
  readonly current: string | null;
  /** Every run record in the repository. */
  readonly records: readonly TestRunRecord[];
  /** The whole tree's digest now, read on demand; null when unmeasurable. */
  readonly currentTree: () => string | null;
  /**
   * A driven session is in flight: the framework runs the suite itself
   * after verification, so the row says what it measured and nothing about
   * how to satisfy it. Advice to run the suite, read by an engine mid-session, is an
   * invitation to do the framework's part. Outside a session the advice stands, because a person driving by
   * hand is who it was written for.
   */
  readonly driven: boolean;
  /**
   * Whether the suite owed a whole run (`final-full`) or the tests the
   * session's changes select (`final-targeted`), as `runsWholeAtClose`
   * decided it. Absent means whole.
   */
  readonly wholeAtClose?: boolean;
  /**
   * The session in flight. A targeted run is the tests one session's changes
   * select, so another session's never stands in for this one's.
   */
  readonly session?: number | null;
}

/**
 * One expensive suite's freshness, from the facts alone: no run of record,
 * a record that predates the surfaces, a red one, one whose tree moved, or
 * fresh and green. Only the stage the suite owed is read, so a whole run
 * taken before a release neither stands in for a targeted run of record nor
 * refuses one.
 */
export function freshnessVerdict(suite: SuiteSpec, facts: FreshnessFacts): FreshnessVerdict {
  const { changed, current, records } = facts;
  const stage = facts.wholeAtClose === false ? STAGE_FINAL_TARGETED : STAGE_FINAL_FULL;
  // Judged for every expensive suite, demanded only for the ones the close
  // requires: a suite run for information gets its verdict on the record
  // and never refuses the close.
  const verdict = (passed: boolean, reason: string): FreshnessVerdict => ({
    suite: suite.name,
    required: suiteRequiredForClose(suite),
    passed,
    reason,
    changedInputs: changed,
  });
  const runIt = `run \`dabbler test-evidence run --sessions-dir <dir> --suite ${suite.name} --stage ${stage}\``;
  if (current === null) {
    return verdict(false, "could not digest the covered surfaces (failing closed)");
  }
  const mine = records.filter(
    (row) =>
      row.suite === suite.name && row.stage === stage &&
      (stage === STAGE_FINAL_FULL || facts.session == null || row.sessionNumber === facts.session),
  );
  if (mine.length === 0) {
    const targeted = records.filter(
      (row) => row.suite === suite.name && row.stage === STAGE_PREVERIFY_TARGETED,
    );
    let preamble =
      `this session changed ${suite.name}'s covered surfaces but no ` +
      `${stage} run of record exists`;
    if (targeted.length > 0) {
      preamble +=
        ` (${targeted.length} preverify-targeted record(s) are present; a ` +
        "targeted run precedes verification and never proves the suite is " +
        "green)";
    }
    return verdict(
      false,
      facts.driven
        ? preamble
        : `${preamble}; after your last code change, ${runIt}`,
    );
  }
  const latest = mine[mine.length - 1] as TestRunRecord;
  if (latest.surfaceDigest !== current) {
    const measured =
      `the ${suite.name} run of record (recorded ` +
      `${latest.recordedAt || "at an unknown time"}) PREDATES a change to ` +
      "the surfaces it covers";
    return verdict(
      false,
      facts.driven
        ? measured
        : `${measured}; after your last code change, ${runIt}`,
    );
  }
  // A targeted run of record that selected nothing ran nothing: the session
  // touched none of this suite, and the record binding that to the tree is
  // what the close needs.
  const selectedNothing = stage === STAGE_FINAL_TARGETED && latest.outcome === OUTCOME_NONE_SELECTED;
  if (latest.outcome !== OUTCOME_PASSED && !selectedNothing) {
    return verdict(
      false,
      `the ${suite.name} run of record is fresh but its outcome is ` +
        `${pythonRepr(latest.outcome)}; a close needs a green run of record`,
    );
  }
  const currentTree = latest.treeDigest ? facts.currentTree() : null;
  if (latest.treeDigest && currentTree && latest.treeDigest !== currentTree) {
    const moved =
      `the ${suite.name} run of record is green but the tree moved under ` +
      "it: a final-full run binds to the tree it ran against, and this one " +
      "does not match";
    return verdict(
      false,
      facts.driven ? moved : `${moved}. Against the final tree, ${runIt}`,
    );
  }
  return verdict(true, `fresh, green, recorded ${latest.recordedAt}`);
}

// --- Seals ---------------------------------------------------------------------
//
// The blackbox rule made mechanical: one seal per declared library (its
// files hashed with normalized line endings, plus its direct dependencies'
// digests) and one per workflow context (over its members' seals), appended
// beside every run of record. Framework-owned hashing -- git never in the
// loop, so the session-66 CRLF class cannot move a seal -- and nothing
// gates on them yet: the ledger the merge gate will read accrues first,
// and the gate that cites a standing green seal instead of re-running
// arrives with per-library suites.

const SEALS_FILENAME = "seals.jsonl";

interface BoundariesDeclaration {
  readonly contexts: Record<string, { readonly members: readonly string[] }>;
}

function sealNodeOf(srcRoot: string, filePath: string): string {
  const rel = relative(srcRoot, filePath).split("\\").join("/");
  const seg = rel.split("/");
  return seg.length > 1 ? (seg[0] as string) : (seg[0] as string).replace(/\.ts$/, "");
}

/** sha256 over sorted (path, LF-normalized content) pairs. */
function digestFiles(files: ReadonlyArray<readonly [string, string]>): string {
  const hash = createHash("sha256");
  for (const [rel, text] of [...files].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    hash.update(rel);
    hash.update("\u0000");
    hash.update(text.split("\r\n").join("\n"));
    hash.update("\u0000");
  }
  return hash.digest("hex");
}

/**
 * Every declared library's seal and every context's seal over its members.
 * Returns null when the repository declares no boundaries -- a consumer
 * repository without a declaration simply has no seals yet, which is not
 * an error.
 */
export function computeSeals(repoRoot: string): Array<Record<string, unknown>> | null {
  const boundariesPath = join(repoRoot, "packages", "router", "boundaries.json");
  const srcRoot = join(repoRoot, "packages", "router", "src");
  let declaration: BoundariesDeclaration;
  try {
    declaration = JSON.parse(readFileSync(boundariesPath, "utf8"));
  } catch {
    return null;
  }
  const filesByModule = new Map<string, Array<readonly [string, string]>>();
  const edges = new Map<string, Set<string>>();
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(path);
        continue;
      }
      if (!entry.name.endsWith(".ts")) continue;
      const from = sealNodeOf(srcRoot, path);
      const text = readFileSync(path, "utf8");
      if (!filesByModule.has(from)) filesByModule.set(from, []);
      filesByModule.get(from)!.push([relative(srcRoot, path).split("\\").join("/"), text]);
      const specifiers = [
        ...text.matchAll(/from\s+["'](\.[^"']+)["']/g),
        ...text.matchAll(/import\(\s*["'](\.[^"']+)["']\s*\)/g),
      ];
      for (const match of specifiers) {
        const to = sealNodeOf(srcRoot, resolve(dirname(path), match[1] as string));
        if (to === from) continue;
        if (!edges.has(from)) edges.set(from, new Set());
        edges.get(from)!.add(to);
      }
    }
  };
  try {
    walk(srcRoot);
  } catch {
    return null;
  }
  const own = new Map<string, string>();
  for (const [name, files] of filesByModule) own.set(name, digestFiles(files));
  const seals: Array<Record<string, unknown>> = [];
  for (const [name, digest] of [...own.entries()].sort()) {
    const deps: Record<string, string> = {};
    for (const dep of [...(edges.get(name) ?? [])].sort()) {
      const depDigest = own.get(dep);
      if (depDigest !== undefined) deps[dep] = depDigest;
    }
    seals.push({ scope: "library", name, digest, deps });
  }
  for (const [context, block] of Object.entries(declaration.contexts).sort()) {
    const hash = createHash("sha256");
    for (const member of [...block.members].sort()) {
      const memberDigest = own.get(member);
      if (memberDigest === undefined) continue;
      hash.update(member);
      hash.update("\u0000");
      hash.update(memberDigest);
      hash.update("\u0000");
    }
    seals.push({ scope: "context", name: context, digest: hash.digest("hex") });
  }
  return seals;
}

/** Append the current seals beside a run of record; quietly no-op without a declaration. */
export function appendSeals(
  sessionsDir: string,
  runDigest: string | null,
  sessionNumber: number | null,
): number {
  const repoRoot = repoRootFromSessionsDir(sessionsDir);
  const seals = computeSeals(repoRoot);
  if (seals === null || seals.length === 0) return 0;
  const path = join(repoRoot, ...RUNS_DIRNAME.split("/"), SEALS_FILENAME);
  mkdirSync(dirname(path), { recursive: true });
  const recordedAt = nowIso("microseconds");
  const lines = seals
    .map((seal) =>
      dumps({ ...seal, recordedAt, runDigest, sessionNumber, stage: STAGE_FINAL_FULL }),
    )
    .join("\n");
  appendFileSync(path, lines + "\n", "utf8");
  return seals.length;
}
