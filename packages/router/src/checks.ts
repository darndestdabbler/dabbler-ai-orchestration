// Declared checks: what a repository says its suites and controls are, which
// tests a change makes necessary, and how one check is run.
//
// Two stages name what a run is evidence of -- `targeted` runs the tests a
// change makes necessary, `final-full` runs the complete suites once -- and
// the separation exists to delete one specific expense: a full suite bought
// before anyone knows whether the change is right.
//
// Every check is judged against a Git tree id, not against "the worktree". A
// command that changes the tree it was measuring has invalidated its own
// result, and that is recorded rather than rounded off.
//
// What is NOT here is the run core's half. Python's `checks.plan` and the
// `CheckPlan` it returns are called from `runcli` alone -- measured, not
// assumed -- and the run core is retired and deleted in session 35 (D88,
// D130). Porting the planner would have carried a defect into a module
// nothing calls: it appends the whole selection to every suite's command
// where the suite owns only part of it. Session 35's `testphase` and
// `fixloop` reach for `execute`, `targetedCommand`, `loadChecks`,
// `loadSelectionConfig`, `scopeForTest`, `selectionPayload`, `coversAny` and
// `timeoutFor`, and those are what is here. `execute` takes no run id for
// the same reason: the heartbeat it wrote is a run-core file.

import {
  spawn,
  spawnSync,
  type ChildProcess,
  type SpawnOptions,
  type SpawnSyncOptions,
  type SpawnSyncOptionsWithStringEncoding,
  type SpawnSyncReturns,
} from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { hiddenSpawn, isSessionRecordPath, snapshotWorktreeTree } from "./journal.ts";
import { LIFECYCLE_WRITTEN_FILES } from "./ledger.ts";
import { pythonRepr } from "./pythonJson.ts";
import { VERBS, findVerb } from "./contracts/verbs.ts";

export const STAGE_TARGETED = "targeted";
export const STAGE_FINAL_FULL = "final-full";
export const STAGES: readonly string[] = [STAGE_TARGETED, STAGE_FINAL_FULL];

export const OUTCOME_PASSED = "passed";
export const OUTCOME_FAILED = "failed";

export const CONTROL_KINDS: ReadonlySet<string> = new Set([
  "compile",
  "typecheck",
  "lint",
  "analyzer",
]);

/**
 * What a suite may declare. One list, imported by every module that parses a
 * suite: a second copy is a second opinion about whether `argv` is a typo.
 * `test_roots` and `test_glob` are per suite rather than per repository
 * because a repository that is Java and .NET at once has two of each, and one
 * glob cannot say both `*Test.java` and `*Tests.cs`.
 */
export const SUITE_FIELDS: ReadonlySet<string> = new Set([
  "name", "command", "argv", "covers", "cwd", "expensive", "small",
  "timeout_seconds", "test_roots", "test_glob", "runs_whole", "whole_at_close",
  // A suite's tests are named after what they test: `test_name` is the
  // basename a source file's tests take, `{name}` standing for its stem, and
  // `select` is the command that runs a selection of them.
  "test_name", "select", "select_separator",
  // What a suite is (unit, provider-contract, consumer-contract) and whether
  // the close demands it -- a word of its own beside `expensive`, which had
  // meant both "the run of record" and "required for close". `module` and
  // `against` named a declared module; they are read and ignored, so a
  // repository that still carries them is not refused for it.
  "module", "role", "against", "required_for_close",
]);
export const CONTROL_FIELDS: ReadonlySet<string> = new Set([
  "name", "kind", "command", "argv", "covers", "cwd", "required",
  "timeout_seconds",
]);

// --- The repository's own declarations ----------------------------------------
//
// Selection is deterministic: the same changed paths against the same tree
// always yield the same tests, in the same order, with the same reasons. A
// source file's tests are the tests named after it, in its suite's own form
// (`test_name`), so selection reads file names and never the code. A source
// file with no test named after it is never widened into a full-suite run:
// it records `selection_unknown`, pulls in the configured smoke tests, and
// is shown to the reviewer.

export const REASON_CHANGED_TEST = "changed-test";
export const REASON_NAMED_TEST = "named-test";
/** A test of a project that references a project the change is in. */
export const REASON_DEPENDENT_PROJECT = "dependent-project";
export const REASON_SMOKE = "selection-unknown-smoke";
/**
 * Strongest first. A test selected by several routes is recorded once, under
 * the most specific reason that reached it.
 */
export const REASON_PRECEDENCE: readonly string[] = [
  REASON_CHANGED_TEST, REASON_NAMED_TEST, REASON_DEPENDENT_PROJECT, REASON_SMOKE,
];

export const RISK_SELECTION_UNKNOWN = "selection_unknown";

/**
 * `rules` and `repo_wide` were hand-written maps from a path to its tests.
 * They are read and ignored, so a repository that still carries them is not
 * refused for it; `session start` says they are no longer read.
 */
export const SELECTION_FIELDS: ReadonlySet<string> = new Set([
  "smoke", "repo_wide", "rules",
]);

/**
 * Where they went. Named in the refusal so a config written against the old
 * shape says so instead of reporting a typo.
 */
const MOVED_TO_SUITES: readonly string[] = ["test_roots", "test_glob"];

// --- Python spellings this module needs ----------------------------------------

/**
 * `shlex.split` in POSIX mode, which is what both routers parse a declared
 * command string with.
 *
 * Whitespace splits; a backslash escapes the next character; single quotes
 * are literal; inside double quotes a backslash escapes only itself and the
 * quote. An unterminated quote and a trailing lone backslash are errors, as
 * they are in Python -- a caller that swallowed them would run a command it
 * had silently rewritten.
 */
export function shlexSplit(text: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let started = false;
  let index = 0;
  while (index < text.length) {
    const char = text[index] as string;
    if (/\s/.test(char)) {
      if (started) {
        tokens.push(current);
        current = "";
        started = false;
      }
      index += 1;
      continue;
    }
    started = true;
    if (char === "\\") {
      if (index + 1 >= text.length) throw new Error("No escaped character");
      current += text[index + 1] as string;
      index += 2;
      continue;
    }
    if (char === "'") {
      const close = text.indexOf("'", index + 1);
      if (close === -1) throw new Error("No closing quotation");
      current += text.slice(index + 1, close);
      index = close + 1;
      continue;
    }
    if (char === '"') {
      index += 1;
      let closed = false;
      while (index < text.length) {
        const inner = text[index] as string;
        if (inner === '"') {
          closed = true;
          index += 1;
          break;
        }
        if (inner === "\\") {
          const next = text[index + 1];
          if (next === undefined) throw new Error("No escaped character");
          // Python keeps the backslash unless it escapes itself or the quote.
          current += next === "\\" || next === '"' ? next : inner + next;
          index += 2;
          continue;
        }
        current += inner;
        index += 1;
      }
      if (!closed) throw new Error("No closing quotation");
      continue;
    }
    current += char;
    index += 1;
  }
  if (started) tokens.push(current);
  return tokens;
}

/**
 * `fnmatch.fnmatchcase`: `*`, `?` and `[seq]`, case-sensitive on every
 * platform.
 *
 * Case-sensitive is the point. Selection is evidence, and evidence that
 * depends on which filesystem produced it proves nothing -- which is why
 * this is `fnmatchcase` and not `fnmatch`.
 */
export function fnmatchCase(name: string, pattern: string): boolean {
  const out: string[] = [];
  let index = 0;
  while (index < pattern.length) {
    const char = pattern[index] as string;
    index += 1;
    if (char === "*") {
      out.push(".*");
    } else if (char === "?") {
      out.push(".");
    } else if (char === "[") {
      let close = index;
      if (pattern[close] === "!") close += 1;
      if (pattern[close] === "]") close += 1;
      while (close < pattern.length && pattern[close] !== "]") close += 1;
      if (close >= pattern.length) {
        out.push("\\[");
      } else {
        let body = pattern.slice(index, close).replace(/\\/g, "\\\\");
        index = close + 1;
        if (body.startsWith("!")) body = "^" + body.slice(1);
        else if (body.startsWith("^")) body = "\\" + body;
        out.push(`[${body}]`);
      }
    } else {
      out.push(char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    }
  }
  return new RegExp(`^${out.join("")}$`, "s").test(name);
}

/**
 * Forward slashes, with no leading or trailing separator.
 *
 * Every platform, never `path.sep`: a Windows-authored path evaluated
 * elsewhere must still match.
 */
export function posixPath(path: unknown): string {
  return String(path).replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
}

/**
 * The repository-relative spelling every prefix question is asked about.
 *
 * Python states this twice -- `checks` and `test_evidence` carry
 * byte-identical copies whose only difference is whether their `_posix`
 * strips separators first. The two answers can differ only for a path
 * beginning `/./`, which nothing git emits, so the rule is stated once here
 * and both readers ask it.
 */
export function normaliseRel(path: unknown): string {
  let rel = posixPath(path).trim();
  // A "./" PREFIX loop, never a character-set strip: stripping "./" as a set
  // would eat the leading dot of ".github/".
  while (rel.startsWith("./")) rel = rel.slice(2);
  rel = rel.replace(/^\/+|\/+$/g, "");
  // "." is the whole-repo prefix; it must match everything, not nothing.
  return rel === "." ? "" : rel;
}

/**
 * Which declared prefixes cover `rel`, anchored at path boundaries --
 * `a/tests_helper.py` does not match prefix `a/tests/`. A prefix that
 * normalises to '' (a whole-repo suite) matches everything.
 */
export function matchingPrefixes(
  rel: string,
  prefixes: readonly string[],
): string[] {
  const relN = normaliseRel(rel);
  const hits: string[] = [];
  for (const prefix of prefixes) {
    const prefixN = normaliseRel(prefix);
    if (prefixN === "" || relN === prefixN || relN.startsWith(prefixN + "/")) {
      hits.push(prefix);
    }
  }
  return hits;
}

// --- Selection ------------------------------------------------------------------

export interface SelectedTest {
  readonly path: string;
  readonly reason: string;
  readonly selectedBy: string;
  /**
   * The suite whose declaration claims this file. Carried rather than
   * recomputed: a repository running two ecosystems has two runners, and a
   * path set that has forgotten which suite owns each entry cannot be handed
   * to either one without guessing.
   */
  readonly suite: string;
}

export interface SelectionRisk {
  readonly kind: string;
  readonly path: string;
  readonly detail: string;
}

/**
 * One suite's answer to "what is a test here": where they live and what this
 * repository calls them. Both are declared, because guessing either one is
 * guessing an ecosystem's convention, and they are declared per suite
 * because a repository may run more than one ecosystem.
 */
export interface SuiteScope {
  readonly suite: string;
  readonly roots: readonly string[];
  /** One pattern or several: a file matching any of them is a test (`*Test.java`, `*Tests.java`). */
  readonly glob: string | readonly string[];
  /**
   * The basename a source file's tests take, `{name}` standing for the
   * source file's stem: `{name}Tests.cs`, `{name}Test.java`,
   * `{name}.test.ts`. Several where a repository uses more than one -- the
   * singular and the plural both occur, sometimes in one repository. Absent
   * where the suite names no tests after anything.
   */
  readonly testName?: string | readonly string[];
}

/** A scope field that may be one string or several, as a list. */
export function patternsOf(value: string | readonly string[] | undefined): readonly string[] {
  if (value === undefined) return [];
  return (typeof value === "string" ? [value] : value).filter((pattern) => pattern !== "");
}

export function scopeIsComplete(scope: SuiteScope): boolean {
  return scope.roots.length > 0 && patternsOf(scope.glob).length > 0;
}

/**
 * Whether any file under `dir` matches the suite's test glob, by basename.
 * The one question the run of record asks of a focused folder: a reached
 * suite whose tests are not on this disk cannot be run here, whatever its
 * command says.
 */
export function anyTestFileUnder(dir: string, glob: string): boolean {
  const pattern = new RegExp(
    `^${glob
      .split("*")
      .map((part) => part.split("?").map((piece) => piece.replace(/[.+^${}()|[\]\\]/g, "\\$&")).join("."))
      .join(".*")}$`,
  );
  const walk = (folder: string): boolean => {
    let entries: import("node:fs").Dirent[];
    try {
      entries = readdirSync(folder, { withFileTypes: true });
    } catch {
      return false;
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || entry.name === ".git") continue;
        if (walk(join(folder, entry.name))) return true;
      } else if (pattern.test(entry.name)) {
        return true;
      }
    }
    return false;
  };
  return walk(dir);
}

export interface SelectionConfig {
  /** One entry per suite that declares where its tests live. */
  readonly scopes: readonly SuiteScope[];
  /** What runs where a changed source file has no test named after it. */
  readonly smoke: readonly string[];
}

export function emptySelectionConfig(): SelectionConfig {
  return { scopes: [], smoke: [] };
}

/** Every declared test root, in declaration order, deduplicated. */
export function selectionTestRoots(config: SelectionConfig): string[] {
  const seen: string[] = [];
  for (const scope of config.scopes) {
    for (const root of scope.roots) if (!seen.includes(root)) seen.push(root);
  }
  return seen;
}

/**
 * Whether any suite said enough for a path to be confirmed a test. A
 * repository that declared nothing cannot have a file offered to it as a
 * test, and the refusal has to say so rather than write it.
 */
export function declaresTests(config: SelectionConfig): boolean {
  return config.scopes.some(scopeIsComplete);
}

export interface SelectionConfigResult {
  readonly config: SelectionConfig;
  readonly errors: readonly string[];
  readonly ok: boolean;
}

/** The selector's answer: what to run, what it could not map, and why. */
export class SelectionResult {
  readonly selected: readonly SelectedTest[];
  readonly risks: readonly SelectionRisk[];

  constructor(
    fields: {
      selected?: readonly SelectedTest[];
      risks?: readonly SelectionRisk[];
    } = {},
  ) {
    this.selected = fields.selected ?? [];
    this.risks = fields.risks ?? [];
  }

  get testPaths(): string[] {
    return [...new Set(this.selected.map((entry) => entry.path))].sort();
  }

  get unknownPaths(): string[] {
    return this.risks
      .filter((risk) => risk.kind === RISK_SELECTION_UNKNOWN)
      .map((risk) => risk.path);
  }

  /**
   * This selection as the named suite sees it: the tests it owns, plus the
   * ones no suite's declaration claims.
   *
   * Naming every selected test to every runner is how a Java test ends up in
   * a `dotnet test` command. An unclaimed path stays offered to all of them,
   * because "no suite declared this a test file" is not the same as "this
   * suite does not run it" -- the suite's `covers` may still say it does.
   */
  forSuite(name: string): SelectionResult {
    return new SelectionResult({
      selected: this.selected.filter(
        (entry) => entry.suite === "" || entry.suite === name,
      ),
      risks: this.risks,
    });
  }

  /**
   * The record's shape keeps `allTestsAffected` and its reason, which a
   * declared repository-wide path once set; nothing sets them now.
   */
  toDict(): Record<string, unknown> {
    return {
      selected: this.selected.map((entry) => ({
        path: entry.path,
        reason: entry.reason,
        selectedBy: entry.selectedBy,
        ...(entry.suite ? { suite: entry.suite } : {}),
      })),
      risks: this.risks.map((risk) => ({
        kind: risk.kind,
        path: risk.path,
        detail: risk.detail,
      })),
      allTestsAffected: false,
      allAffectedReason: "",
    };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function testingBlock(config: unknown): Record<string, unknown> | null {
  if (!isRecord(config)) return null;
  const testing = config["testing"];
  return isRecord(testing) ? testing : null;
}

/** `sorted(set(entry) - allowed)`, which is how every unknown-key message reads. */
function unknownKeys(
  entry: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  alsoAllowed: readonly string[] = [],
): string[] {
  return Object.keys(entry)
    .filter((key) => !allowed.has(key) && !alsoAllowed.includes(key))
    .sort();
}

/** A string or a list of strings, trimmed, as a list; null for anything else. */
function stringOrList(value: unknown): string[] | null {
  if (typeof value === "string") return [value.trim()];
  if (Array.isArray(value) && value.every((one) => typeof one === "string")) {
    return (value as string[]).map((one) => one.trim());
  }
  return null;
}

/**
 * `(scopes, errors)` from `testing.suites`.
 *
 * Errors are accumulated rather than thrown: this is the same declaration
 * `loadChecks` refuses outright, read here by the selector, and a selector
 * that threw would make one bad suite hide every good one. A suite that
 * declares neither key contributes no scope, which is how a repository says
 * "this suite runs something that is not a test file".
 */
export function loadTestScopes(config: unknown): {
  scopes: SuiteScope[];
  errors: string[];
} {
  const testing = testingBlock(config);
  const raw = testing ? testing["suites"] : undefined;
  if (raw === null || raw === undefined) return { scopes: [], errors: [] };
  if (!Array.isArray(raw)) {
    return { scopes: [], errors: ["testing.suites must be a list"] };
  }
  const scopes: SuiteScope[] = [];
  const errors: string[] = [];
  raw.forEach((entry, index) => {
    const label = `testing.suites[${index}]`;
    if (!isRecord(entry)) return; // loadChecks refuses it; one complaint is enough
    const name = String(entry["name"] ?? "").trim();
    const rootsRaw = entry["test_roots"];
    const globRaw = entry["test_glob"] ?? "";
    if ((rootsRaw === null || rootsRaw === undefined) && !globRaw) return;
    if (
      !Array.isArray(rootsRaw) ||
      !rootsRaw.every((value) => typeof value === "string")
    ) {
      errors.push(`${label}.test_roots must be a list of strings`);
      return;
    }
    const globs = stringOrList(globRaw);
    if (globs === null || globs.length === 0 || globs.some((glob) => glob === "")) {
      errors.push(
        `${label}.test_glob must be a non-empty string or a list of them: a root ` +
          "with no glob would make every file under it a test",
      );
      return;
    }
    const roots = (rootsRaw as string[])
      .map((value) => value.trim())
      .filter((value) => value !== "");
    if (roots.length === 0) {
      errors.push(
        `${label}.test_roots must name at least one root: a glob with no root ` +
          "would make a test of any file anywhere",
      );
      return;
    }
    const testNames = entry["test_name"] === undefined ? undefined : stringOrList(entry["test_name"]);
    if (testNames === null || (testNames !== undefined && (testNames.length === 0 || testNames.some((one) => !one.includes("{name}"))))) {
      errors.push(
        `${label}.test_name must be a file name containing {name}, or a list of them; ` +
          "{name} stands for the stem of the source file the test is named after",
      );
      return;
    }
    // One pattern stays a string, so a scope reads back exactly as declared.
    const one = (list: readonly string[]): string | readonly string[] => (list.length === 1 ? (list[0] as string) : list);
    scopes.push({
      suite: name,
      roots,
      glob: one(globs),
      ...(testNames !== undefined ? { testName: one(testNames) } : {}),
    });
  });
  return { scopes, errors };
}

/**
 * The suites' test scopes and the smoke tests, plus every declaration error.
 *
 * A silently dropped declaration and none at all must never look the same: a
 * typo that removes a test name turns real coverage into `selection_unknown`.
 */
export function loadSelectionConfig(config: unknown): SelectionConfigResult {
  const result = (
    selection: SelectionConfig,
    errors: readonly string[],
  ): SelectionConfigResult => ({
    config: selection,
    errors,
    ok: errors.length === 0,
  });
  if (!isRecord(config)) return result(emptySelectionConfig(), []);
  // Scopes come from the suites, so they are read whether or not this
  // repository declares a selection block at all.
  const { scopes, errors: scopeErrors } = loadTestScopes(config);
  const testing = testingBlock(config);
  const raw = testing ? testing["selection"] : undefined;
  if (raw === null || raw === undefined) {
    return result({ ...emptySelectionConfig(), scopes }, scopeErrors);
  }
  if (!isRecord(raw)) {
    return result({ ...emptySelectionConfig(), scopes }, [
      ...scopeErrors,
      "testing.selection must be a mapping",
    ]);
  }
  const errors = [...scopeErrors];
  const moved = MOVED_TO_SUITES.filter((key) => key in raw);
  if (moved.length > 0) {
    errors.push(
      `testing.selection declares ${pythonRepr(moved)}, which each suite now ` +
        "declares for itself under testing.suites. Left here they would be a " +
        "second answer to what a test is, and the two would disagree the " +
        "first time a repository ran two ecosystems.",
    );
  }
  const unknown = unknownKeys(raw, SELECTION_FIELDS, MOVED_TO_SUITES);
  if (unknown.length > 0) {
    errors.push(`testing.selection has unknown key(s) ${pythonRepr(unknown)}`);
  }

  const strList = (value: unknown, label: string): string[] => {
    if (value === null || value === undefined) return [];
    if (!Array.isArray(value) || !value.every((v) => typeof v === "string")) {
      errors.push(`${label} must be a list of strings`);
      return [];
    }
    return (value as string[]).map((v) => v.trim()).filter((v) => v !== "");
  };

  const smoke = strList(raw["smoke"], "testing.selection.smoke");
  return result({ scopes, smoke }, errors);
}

/**
 * The suite scope that claims `rel`, or null.
 *
 * The scope rather than a boolean, because "is this a test" and "whose test
 * is it" are one question asked twice. A repository running two ecosystems
 * has two runners, and an answer that collapses to yes/no leaves the caller
 * to guess which of them to hand the file to.
 *
 * The first claiming scope wins, in declaration order. Two suites that both
 * claim one path are a declaration this module cannot resolve, and picking
 * the first is at least a stable answer the record can name.
 *
 * Presence is deliberately not asked. This is the question a write has to
 * answer -- a test file being created does not exist yet -- and it is the
 * same declaration selection reads, so the test root is defined once.
 */
export function scopeForTest(
  rel: string,
  selection: SelectionConfig,
): SuiteScope | null {
  const name = rel.slice(rel.lastIndexOf("/") + 1);
  for (const scope of selection.scopes) {
    if (!scopeIsComplete(scope)) continue;
    if (matchingPrefixes(rel, scope.roots).length === 0) continue;
    if (patternsOf(scope.glob).some((glob) => fnmatchCase(name, glob))) return scope;
  }
  return null;
}

/** Whether any declared suite calls `rel` a test. */
export function namesATest(rel: string, selection: SelectionConfig): boolean {
  return scopeForTest(rel, selection) !== null;
}

/**
 * Whether `rel` is one of this repository's tests and is there.
 *
 * Presence is what keeps a deleted test out of the command -- naming it would
 * fail the very run it was meant to prove.
 */
export function isTestFile(
  repoRoot: string,
  rel: string,
  selection: SelectionConfig,
): boolean {
  if (!namesATest(rel, selection)) return false;
  try {
    return statSync(join(repoRoot, ...rel.split("/"))).isFile();
  } catch {
    return false;
  }
}

/**
 * The one file the framework touches in a repository on a session's behalf
 * and before the session's work: `.claude/settings.json`, where `session
 * start` for a claude-code registration removes the Stop hook an earlier
 * framework installed. Two readers ask: the declaration gate, which must
 * not refuse a session for it (whether the framework's own action left it
 * untracked, as the install once did, or modified, as the removal does; at
 * the close the file counts however it got there), and the selector, which
 * maps it to no test rather than to nobody. Defined here, below both, so
 * there is one.
 */
export function isFrameworkInstalledPath(path: string): boolean {
  return String(path).replace(/\\/g, "/").replace(/^\.\//, "") === ".claude/settings.json";
}

// --- What in a working tree is the operator's own work ------------------------
//
// One rule with four readers now: the close, which refuses to land
// uncommitted work; the task declaration, which refuses to be made after
// work exists; the driver, which asks what a step touched; and the focused
// checkout, which refuses to reset a clone somebody has work in.
//
// It lived in `gates.ts` while three of the four were close-out callers.
// The fourth is why it is here: `checkout.ts` importing `gates.ts` closes
// the knot `checkout -> gates -> exposure -> checkout`, which the boundary
// control refuses, and the alternative -- a second copy of the rule inside
// the checkout -- is the one thing that would make the two disagree. This
// module is the home both sides already import, and the judgement is the
// same kind as the two beside it: what a changed path MEANS, before
// anything is done about it.

/** Editor and platform droppings, plus the close machinery's own lock. */
const IGNORE_BASENAME_PATTERNS: readonly string[] = [
  ".DS_Store",
  "*.swp",
  "*~",
  "Thumbs.db",
  "desktop.ini",
  ".lifecycle.lock",
];

/**
 * What may legitimately be dirty in the session directory at close time:
 * the files the close will commit, plus the lock the close is holding.
 */
export const SET_BOOKKEEPING_BASENAMES: ReadonlySet<string> = new Set([
  ...LIFECYCLE_WRITTEN_FILES,
  ".lifecycle.lock",
]);

/** `fnmatch` over a basename: `*` and `?`, and nothing else these need. */
function matchesPattern(basename: string, pattern: string): boolean {
  const source =
    "^" +
    pattern
      .replace(/[.+^${}()|[\]\\]/g, "\\$&")
      .replace(/\*/g, ".*")
      .replace(/\?/g, ".") +
    "$";
  return new RegExp(source).test(basename);
}

/** A session-directory path the close itself will commit, or its lock. */
export function isSetBookkeeping(forwardPath: string, setRel: string): boolean {
  const basename = forwardPath.split("/").pop() ?? forwardPath;
  return forwardPath.startsWith(`${setRel}/`) && SET_BOOKKEEPING_BASENAMES.has(basename);
}

/** One porcelain status line: the two-character code and the path it names. */
export interface PorcelainEntry {
  readonly code: string;
  readonly path: string;
}

const C_ESCAPES: Readonly<Record<string, number>> = {
  a: 0x07, b: 0x08, f: 0x0c, n: 0x0a, r: 0x0d, t: 0x09, v: 0x0b,
  "\\": 0x5c, '"': 0x22,
};

/**
 * Git's C-style quoting, undone: a path git printed between double quotes
 * carries `\\`, `\"`, the C control escapes and `\ooo` octal BYTES, which
 * are UTF-8 once reassembled. An unquoted path is taken as written.
 */
export function unquotePorcelainPath(raw: string): string {
  if (!(raw.length >= 2 && raw.startsWith('"') && raw.endsWith('"'))) return raw;
  const inner = raw.slice(1, -1);
  const bytes: number[] = [];
  for (let index = 0; index < inner.length; index += 1) {
    const char = inner[index]!;
    if (char !== "\\") {
      bytes.push(...Buffer.from(char, "utf8"));
      continue;
    }
    const next = inner[index + 1] ?? "";
    const octal = /^[0-7]{1,3}/.exec(inner.slice(index + 1, index + 4))?.[0];
    if (octal !== undefined) {
      bytes.push(Number.parseInt(octal, 8));
      index += octal.length;
    } else if (next in C_ESCAPES) {
      bytes.push(C_ESCAPES[next]!);
      index += 1;
    } else {
      bytes.push(0x5c);
    }
  }
  return Buffer.from(bytes).toString("utf8");
}

/**
 * `git status --porcelain` parsed: two characters of code, a space, then
 * the path -- the NEW name of a rename, unquoted where git quoted it. A
 * line too short to carry a path is skipped.
 */
export function parsePorcelain(porcelain: string): PorcelainEntry[] {
  const entries: PorcelainEntry[] = [];
  for (const line of porcelain.split("\n")) {
    if (line.length < 4) continue;
    let path = line.slice(3);
    if (path.includes(" -> ")) path = path.split(" -> ", 2)[1];
    path = path.trim();
    // A quoted path is decoded exactly: a backslash inside it is a byte of
    // the name (POSIX allows one). Git spells every unquoted path with
    // forward slashes, so a backslash in one came from somewhere else and
    // is read as a separator.
    path = path.startsWith('"') ? unquotePorcelainPath(path) : path.replace(/\\/g, "/");
    entries.push({ code: line.slice(0, 2), path });
  }
  return entries;
}

/** How the worktree gate is being asked. */
export interface WorktreeGateOptions {
  /**
   * The question is "has the work begun?" (the task declaration), asked
   * right after a registration: `.claude/settings.json` is then the
   * registration's own doing -- once the install of a Stop hook, now its
   * removal, which edits a tracked file -- and not work. The close never
   * passes this: it asks "is everything committed?", and the file counts
   * there like any other, however it got there.
   */
  readonly beforeWork?: boolean;
  /**
   * The in-flight row says the registration removed the hook, so the edit
   * to `.claude/settings.json` is the framework's. Without it the file
   * counts like any other: an operator's own change to it before the
   * declaration is work, not the registration's doing.
   */
  readonly hookRemoved?: boolean;
}

/**
 * The paths in a porcelain status that are work: not editor noise, not the
 * session's own bookkeeping under `setRel`, not the run ledger.
 */
export function materialPaths(
  porcelain: string,
  setRel: string,
  options: WorktreeGateOptions = {},
): string[] {
  const blocking: string[] = [];
  for (const entry of parsePorcelain(porcelain)) {
    const path = entry.path;
    const basename = path.split("/").pop() ?? path;
    if (IGNORE_BASENAME_PATTERNS.some((pattern) => matchesPattern(basename, pattern))) {
      continue;
    }
    if (isSetBookkeeping(path, setRel)) {
      continue; // the close commits its own bookkeeping after the flip
    }
    if (isSessionRecordPath(path)) {
      continue; // the ledger and the transcript record the session; neither is it
    }
    if (options.beforeWork && options.hookRemoved === true && isFrameworkInstalledPath(path)) {
      continue; // the registration's own edit to the hook file, not work; the land commits it
    }
    if (options.beforeWork && path === `${setRel}/mechanic-log.md`) {
      continue; // the Mechanic's log, not work; the land commits it
    }
    blocking.push(path);
  }
  return blocking;
}

/** Directories no suite's tests live under, skipped when files are listed. */
const UNLISTED_DIRECTORIES: ReadonlySet<string> = new Set([
  "node_modules", ".git", ".dabbler", "bin", "obj", "target",
]);

/** Every file under `dir`, repository-relative and forward-slashed, sorted. */
function filesUnder(repoRoot: string, dir: string): string[] {
  const rootRel = normaliseRel(dir);
  const found: string[] = [];
  const walk = (folder: string, rel: string): void => {
    let entries: import("node:fs").Dirent[];
    try {
      entries = readdirSync(folder, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const child = rel === "" ? entry.name : `${rel}/${entry.name}`;
      if (entry.isDirectory()) {
        if (!UNLISTED_DIRECTORIES.has(entry.name)) walk(join(folder, entry.name), child);
      } else {
        found.push(child);
      }
    }
  };
  walk(join(repoRoot, ...rootRel.split("/").filter((part) => part !== "")), rootRel);
  return found.sort();
}

/**
 * The test files under `dir` -- every file there a suite's declaration
 * claims -- with the suite that claims each. A project's tests, where the
 * project is a directory.
 */
export function testFilesUnder(
  repoRoot: string,
  dir: string,
  selection: SelectionConfig,
): Array<{ readonly path: string; readonly suite: string }> {
  return filesUnder(repoRoot, dir).flatMap((path) => {
    const scope = scopeForTest(path, selection);
    return scope === null ? [] : [{ path, suite: scope.suite }];
  });
}

/**
 * A reader of tests by name: for a changed file, the files under each suite's
 * roots named that suite's `test_name` with `{name}` as the file's stem, and
 * owned by that suite. Null where no suite names tests after a file with that
 * extension -- a document or a manifest is not a source file here. Each root
 * is listed once, however many files changed.
 */
function namedTestReader(
  repoRoot: string,
  selection: SelectionConfig,
): (rel: string) => string[] | null {
  const listings = new Map<string, string[]>();
  const listed = (root: string): string[] => {
    const key = normaliseRel(root);
    let found = listings.get(key);
    if (found === undefined) {
      found = filesUnder(repoRoot, key);
      listings.set(key, found);
    }
    return found;
  };
  return (rel) => {
    const base = rel.slice(rel.lastIndexOf("/") + 1);
    let applies = false;
    const tests: string[] = [];
    for (const scope of selection.scopes) {
      if (!scopeIsComplete(scope)) continue;
      for (const testName of patternsOf(scope.testName)) {
        const dot = testName.lastIndexOf(".");
        if (dot < 0) continue;
        const extension = testName.slice(dot);
        if (base.length <= extension.length || !base.endsWith(extension)) continue;
        applies = true;
        const target = testName.split("{name}").join(base.slice(0, -extension.length));
        for (const root of scope.roots) {
          for (const file of listed(root)) {
            if (file.slice(file.lastIndexOf("/") + 1) !== target) continue;
            if (scopeForTest(file, selection)?.suite === scope.suite) tests.push(file);
          }
        }
      }
    }
    return applies ? [...new Set(tests)] : null;
  };
}

/**
 * The tests `changedPaths` make necessary, each with the reason that selected
 * it, plus the risks the selection raised.
 *
 * A changed test selects itself. A changed source file -- one whose
 * extension some suite's `test_name` carries -- selects the tests named after
 * it, and one with none is a risk that buys the smoke tests. Anything else
 * selects nothing. Reasons are assigned by precedence, so a test reachable by
 * several routes is recorded once under the most specific one.
 */
export function selectTests(
  repoRoot: string,
  changedPaths: readonly string[],
  selection: SelectionConfig,
): SelectionResult {
  const changed = changedPaths
    .filter((path) => String(path).trim() !== "")
    .map((path) => posixPath(path));

  // Best reason wins: {test path: [precedence index, reason, selectedBy]}
  const best = new Map<string, [number, string, string]>();
  const offer = (testPath: string, reason: string, selectedBy: string): void => {
    const key = posixPath(testPath);
    const rank = REASON_PRECEDENCE.indexOf(reason);
    const current = best.get(key);
    if (current === undefined || rank < current[0]) {
      best.set(key, [rank, reason, selectedBy]);
    }
  };

  const unknown: string[] = [];
  const namedTests = namedTestReader(repoRoot, selection);
  for (const rel of changed) {
    if (isTestFile(repoRoot, rel, selection)) {
      offer(rel, REASON_CHANGED_TEST, rel);
      continue;
    }
    // A test file that is gone has nothing left to run. A file the framework
    // itself installed at registration is not the session's change.
    if (namesATest(rel, selection) || isFrameworkInstalledPath(rel)) continue;
    // Everything else with a source extension -- a shared helper under a
    // test root included -- answers through the tests named after it, and
    // one with none is selection_unknown: treating it as covered would return
    // clean targeted evidence for a change that can break any test using it.
    const tests = namedTests(rel);
    if (tests === null) continue;
    if (tests.length === 0) unknown.push(rel);
    for (const test of tests) offer(test, REASON_NAMED_TEST, rel);
  }

  const risks: SelectionRisk[] = [...new Set(unknown)].sort().map((rel) => ({
    kind: RISK_SELECTION_UNKNOWN,
    path: rel,
    detail:
      "no test is named after this file; the configured smoke tests ran instead " +
      "and verification must judge the exposure. Add a test named after it " +
      "rather than widening the run.",
  }));
  if (unknown.length > 0) {
    for (const smoke of selection.smoke) offer(smoke, REASON_SMOKE, "selection_unknown");
  }

  // Ownership is resolved once, here, from the same declaration that decided
  // what a test is. A later caller that re-derived it would be a second
  // opinion about which runner answers for a file.
  const owner = (path: string): string => scopeForTest(path, selection)?.suite ?? "";

  const selected = [...best.entries()]
    .map(([path, [, reason, selectedBy]]) => ({
      path,
      reason,
      selectedBy,
      suite: owner(path),
    }))
    .sort(
      (left, right) =>
        REASON_PRECEDENCE.indexOf(left.reason) - REASON_PRECEDENCE.indexOf(right.reason) ||
        (left.path < right.path ? -1 : left.path > right.path ? 1 : 0),
    );

  return new SelectionResult({ selected, risks });
}

/**
 * The command this change set sanctions, or `""` when it sanctions none: a
 * change that selects no test has nothing to run, and naming the suite there
 * would be this module recommending the one run it exists to refuse.
 *
 * A suite that declares `select` is handed its own selection command:
 * `{paths}` the selected test files, `{names}` their file names without the
 * extension -- the class name in .NET and Java -- joined by
 * `selectSeparator`. A substitution a shell would split is quoted, because
 * `dotnet test --filter A|B` is a pipe. A suite that declares `runs_whole` is
 * handed its own command unchanged. Otherwise the selected paths are
 * appended, which is what pytest, jest and `go test` take. Guessing a
 * narrowing syntax per ecosystem is how this module would start emitting
 * commands nobody can run.
 */
export function targetedCommand(
  base: string,
  result: SelectionResult,
  options: { runsWhole?: boolean; select?: string; selectSeparator?: string } = {},
): string {
  const command = String(base ?? "").trim();
  const paths = result.testPaths;
  if (paths.length === 0) return "";
  if (options.select) {
    const names = [
      ...new Set(paths.map((path) => path.slice(path.lastIndexOf("/") + 1).replace(/\.[^.]*$/, ""))),
    ].sort();
    return options.select
      .split("{paths}")
      .join(paths.map(shellWord).join(" "))
      .split("{names}")
      .join(shellWord(names.join(options.selectSeparator ?? ",")));
  }
  if (options.runsWhole === true) return command;
  return [command, ...paths].join(" ");
}

/** One word for a shell, quoted only where it would otherwise be split or reinterpreted. */
function shellWord(value: string): string {
  return /^[\w./,:=@+-]+$/.test(value) ? value : `"${value}"`;
}

export const RECORD_PLACEHOLDER = "<the command you ran>";

/**
 * A declaration error. Refused at load: a check nobody can run and a check
 * nobody declared must never look the same.
 */
export class CheckConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CheckConfigError";
  }
}

export interface Check {
  readonly name: string;
  readonly argv: readonly string[];
  readonly command: string;
  readonly covers: readonly string[];
  readonly cwd: string;
  readonly required: boolean;
  readonly kind: string;
  readonly small: boolean;
  /**
   * The runner has no way to be asked for a subset of its tests, so a run of
   * it is the complete suite. Declared, never inferred: only the repository
   * knows whether its command takes a file list.
   */
  readonly runsWhole: boolean;
  readonly timeoutSeconds: number | null;
  /**
   * A suite's own answer to what a test file is here. Empty on a control: a
   * linter has no test files, and pretending otherwise would put a verifier's
   * writes under a root nothing runs.
   */
  readonly testRoots: readonly string[];
  readonly testGlob: string;
}

export function makeCheck(fields: Partial<Check> & { name: string }): Check {
  return {
    argv: [],
    command: "",
    covers: [],
    cwd: "",
    required: true,
    kind: "suite",
    small: false,
    runsWhole: false,
    timeoutSeconds: null,
    testRoots: [],
    testGlob: "",
    ...fields,
  };
}

export function isSuite(check: Check): boolean {
  return check.kind === "suite";
}

export function displayCommand(check: Check): string {
  return check.command || check.argv.join(" ");
}

export interface CheckRun {
  readonly check: Check;
  readonly stage: string;
  readonly command: string;
  readonly treeDigest: string;
  readonly postTreeDigest: string | null;
  readonly treeMutated: boolean;
  readonly exitCode: number | null;
  readonly durationSeconds: number;
  readonly timedOut: boolean;
  readonly outcome: string;
  readonly selection: Record<string, unknown>;
  readonly output: string;
}

export function checkRunGreen(run: CheckRun): boolean {
  return run.outcome === OUTCOME_PASSED && !run.treeMutated;
}

export function checkRunBlocks(run: CheckRun): boolean {
  return run.check.required && !checkRunGreen(run);
}

// --- Declarations ---------------------------------------------------------------

function normalizeCovers(entries: readonly unknown[], label: string): string[] {
  const covers: string[] = [];
  for (const entry of entries) {
    const normalized = String(entry).replace(/\\/g, "/").trim();
    if (normalized === "") {
      throw new CheckConfigError(`${label}.covers has an empty entry`);
    }
    if (normalized.includes("*") || normalized.includes("?")) {
      throw new CheckConfigError(
        `${label}.covers entry ${pythonRepr(entry)} uses a glob; v1 accepts a ` +
          "directory prefix ending in '/' or an exact file path.",
      );
    }
    // `lstrip("./")` strips a character SET, which is what Python does here.
    covers.push(normalized.replace(/^[./]+/, ""));
  }
  return covers;
}

function entryCommand(
  entry: Record<string, unknown>,
  label: string,
): [string[], string] {
  const rawCommand = entry["command"];
  const hasCommand = typeof rawCommand === "string" && rawCommand.trim() !== "";
  const argv = entry["argv"];
  const hasArgv = Array.isArray(argv) && argv.length > 0;
  if (hasCommand && hasArgv) {
    throw new CheckConfigError(
      `${label} declares both 'command' and 'argv'; a check has one way to run.`,
    );
  }
  if (!hasCommand && !hasArgv) {
    throw new CheckConfigError(`${label} declares neither 'command' nor 'argv'.`);
  }
  if (hasArgv && !argv.every((value) => typeof value === "string" && value !== "")) {
    throw new CheckConfigError(`${label}.argv must be non-empty strings`);
  }
  return [
    hasArgv ? ([...argv] as string[]) : [],
    hasCommand ? (rawCommand as string).trim() : "",
  ];
}

/**
 * Every declared suite and control, or a `CheckConfigError`.
 *
 * Repository configuration is trusted input, so a legacy `command` string
 * still runs through the platform shell; new declarations use `argv` and are
 * executed directly.
 */
export function loadChecks(config: unknown): Check[] {
  const testing = testingBlock(config) ?? {};
  const checks: Check[] = [];
  const names = new Set<string>();

  const suites = Array.isArray(testing["suites"]) ? testing["suites"] : [];
  suites.forEach((entry, index) => {
    const label = `testing.suites[${index}]`;
    if (!isRecord(entry)) throw new CheckConfigError(`${label} must be a mapping`);
    const unknown = unknownKeys(entry, SUITE_FIELDS);
    if (unknown.length > 0) {
      throw new CheckConfigError(`${label} has unknown key(s) ${pythonRepr(unknown)}`);
    }
    const name = String(entry["name"] ?? "").trim();
    if (name === "") {
      throw new CheckConfigError(`${label}.name must be a non-empty string`);
    }
    if (names.has(name)) {
      throw new CheckConfigError(`${label}.name ${pythonRepr(name)} is declared twice`);
    }
    names.add(name);
    const [argv, command] = entryCommand(entry, label);
    const timeout = entry["timeout_seconds"];
    checks.push(
      makeCheck({
        name,
        argv,
        command,
        covers: normalizeCovers(
          (entry["covers"] as unknown[] | null | undefined) ?? [],
          label,
        ),
        cwd: String(entry["cwd"] ?? ""),
        required: true, // a suite is always required
        kind: "suite",
        small: Boolean(entry["small"]),
        runsWhole: Boolean(entry["runs_whole"]),
        timeoutSeconds: typeof timeout === "number" ? timeout : null,
        testRoots: (entry["test_roots"] as string[] | null | undefined) ?? [],
        testGlob: String(entry["test_glob"] ?? ""),
      }),
    );
  });

  const controls = Array.isArray(testing["controls"]) ? testing["controls"] : [];
  controls.forEach((entry, index) => {
    const label = `testing.controls[${index}]`;
    if (!isRecord(entry)) throw new CheckConfigError(`${label} must be a mapping`);
    const unknown = unknownKeys(entry, CONTROL_FIELDS);
    if (unknown.length > 0) {
      throw new CheckConfigError(`${label} has unknown key(s) ${pythonRepr(unknown)}`);
    }
    const name = String(entry["name"] ?? "").trim();
    if (name === "") {
      throw new CheckConfigError(`${label}.name must be a non-empty string`);
    }
    if (names.has(name)) {
      throw new CheckConfigError(`${label}.name ${pythonRepr(name)} is declared twice`);
    }
    names.add(name);
    const kind = String(entry["kind"] ?? "").trim();
    if (!CONTROL_KINDS.has(kind)) {
      throw new CheckConfigError(
        `${label}.kind ${pythonRepr(kind)} is not one of ${pythonRepr([...CONTROL_KINDS].sort())}`,
      );
    }
    const [argv, command] = entryCommand(entry, label);
    const timeout = entry["timeout_seconds"];
    checks.push(
      makeCheck({
        name,
        argv,
        command,
        covers: normalizeCovers(
          (entry["covers"] as unknown[] | null | undefined) ?? [],
          label,
        ),
        cwd: String(entry["cwd"] ?? ""),
        required: entry["required"] === undefined ? true : Boolean(entry["required"]),
        kind,
        timeoutSeconds: typeof timeout === "number" ? timeout : null,
      }),
    );
  });

  return checks;
}

/** Prefix entries end in `/`; every other entry is an exact file. */
export function coversAny(check: Check, changed: readonly string[]): boolean {
  for (const path of changed) {
    for (const entry of check.covers) {
      if (entry.endsWith("/")) {
        if (matchingPrefixes(path, [entry.replace(/\/+$/, "")]).length > 0) return true;
      } else if (path === entry) {
        return true;
      }
    }
  }
  return false;
}

// --- Execution ---------------------------------------------------------------------

/**
 * The child environment is built, never inherited.
 *
 * A check command is repository-declared and runs on the router's own
 * machine, so inheriting the environment hands every vendor key, feed PAT and
 * git token to code the framework did not write and cannot audit. The names
 * below are what a toolchain needs to find its interpreter, its SDK and a
 * scratch directory.
 *
 * Nothing on this list carries a credential, and that is the property being
 * kept: vendor keys (DABBLER_*_API_KEY and the raw ANTHROPIC_, OPENAI_,
 * GEMINI_ forms), feed PATs (NUGET_*, NPM_TOKEN,
 * VSS_NUGET_EXTERNAL_FEED_ENDPOINTS), git tokens (GH_TOKEN, GITHUB_TOKEN,
 * GIT_ASKPASS) and proxy credentials (HTTP_PROXY / HTTPS_PROXY, whose URLs
 * routinely carry user:password) never reach a child because they were never
 * added -- not because a filter caught them on the way out.
 *
 * Option-injection variables are absent on the same terms: _JAVA_OPTIONS,
 * JAVA_TOOL_OPTIONS, JDK_JAVA_OPTIONS, NODE_OPTIONS, PYTHONPATH and
 * PYTHONSTARTUP all change what a runtime executes without changing the
 * command the record says ran.
 *
 * TEMP, TMP and TMPDIR are deliberately absent: they are always set to a
 * per-check scratch directory rather than passed through, so a check cannot
 * read what the parent left in its temp directory or leave something there
 * for the next one.
 */
export const CHILD_ENV_ALLOWLIST: readonly string[] = [
  // Where to find programs, and how to talk to the user's console.
  "PATH", "PATHEXT", "COMSPEC", "SHELL", "TERM",
  "LANG", "LC_ALL", "LC_CTYPE", "TZ",
  // Identity and home, which build tools use to locate their caches.
  "HOME", "USERPROFILE", "HOMEDRIVE", "HOMEPATH",
  "USER", "USERNAME", "LOGNAME",
  // Windows platform roots.
  "SYSTEMROOT", "WINDIR", "SYSTEMDRIVE", "PUBLIC", "ALLUSERSPROFILE",
  "PROGRAMFILES", "PROGRAMFILES(X86)", "PROGRAMW6432", "PROGRAMDATA",
  "COMMONPROGRAMFILES", "COMMONPROGRAMFILES(X86)",
  "APPDATA", "LOCALAPPDATA",
  "NUMBER_OF_PROCESSORS", "PROCESSOR_ARCHITECTURE", "OS",
  // Toolchain roots. Every one of these names a directory.
  "VIRTUAL_ENV", "JAVA_HOME",
  "DOTNET_ROOT", "DOTNET_ROOT(X86)",
  // Where MSBuild reads .NET Framework reference assemblies when no pack is installed.
  "TargetFrameworkRootPath",
  "DOTNET_CLI_TELEMETRY_OPTOUT", "DOTNET_NOLOGO",
  "GOROOT", "GOPATH", "GOCACHE", "GOMODCACHE",
  "CARGO_HOME", "RUSTUP_HOME",
  // A build that behaves differently under automation should know it is.
  "CI",
];

/**
 * The environment a check process gets: the allowlist, plus a scratch
 * directory of its own for TEMP/TMP/TMPDIR.
 *
 * Windows environment names are case-insensitive and `process.env` answers
 * them that way, so the allowlist is written in the one spelling Python uses
 * and the child is handed exactly those names.
 */
export function childEnv(scratch: string): Record<string, string> {
  const env: Record<string, string> = {};
  for (const name of CHILD_ENV_ALLOWLIST) {
    const value = process.env[name];
    if (value !== undefined) env[name] = value;
  }
  env["TEMP"] = scratch;
  env["TMP"] = scratch;
  env["TMPDIR"] = scratch;
  return env;
}

/**
 * Did the OS refuse this spawn for command-line size?
 *
 * Decided from the error code, not from message text, which is localized.
 * Measured on Windows 11 / Node 24: a `spawn` whose rendered command line
 * exceeds the ceiling fails with `ENAMETOOLONG` (libuv's mapping of
 * `ERROR_FILENAME_EXCED_RANGE`, 206) -- the same OS error Python's transport
 * classifier reads as `winerror == 206`. POSIX answers `E2BIG`, which is what
 * the Python side reads there. The Copilot transport's handoff exists to make
 * this unreachable; it is named anyway, because the failure spent a year
 * wearing the generic-unknown mask.
 */
export const ERROR_CLASS_ARGV_TOO_LARGE = "argv-too-large";

export function isArgvTooLarge(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException | null)?.code;
  return code === "ENAMETOOLONG" || code === "E2BIG";
}

/**
 * Kill the child -- or the process a pid names -- and everything it started.
 *
 * A pid rather than a handle is what a job is: started by one router
 * process and collected by another, so the process that ends it never held
 * the `ChildProcess`. `taskkill /T` walks the parent-child tree whatever
 * process asks; on POSIX the negative pid is the group `spawnOptionsFor`
 * gave the child, and a bare kill of the pid is the fallback for a child
 * that was never a group leader.
 */
export function terminateTree(target: ChildProcess | number): TreeKill {
  const pid = typeof target === "number" ? target : target.pid;
  if (pid === undefined) return { ended: true };
  if (process.platform === "win32") {
    const kill = treeKillCommand(pid);
    const result = treeKiller(kill.argv, kill.options);
    if (result.error) {
      // The spawn itself did not happen, which is what a machine out of
      // process slots answers. Nothing was killed and nothing said so.
      return { ended: false, reason: `the tree kill could not be started: ${result.error.message}` };
    }
    if (result.status !== 0 && result.status !== null) {
      // taskkill exits non-zero for a pid that is already gone as well as
      // for one it could not touch, and only its own words separate them.
      const said = String(result.stderr ?? result.stdout ?? "").trim().split("\n")[0] ?? "";
      if (/not found|no running instance|nicht gefunden/i.test(said)) return { ended: true };
      return { ended: false, reason: `taskkill exited ${result.status}${said ? `: ${said}` : ""}` };
    }
    return { ended: true };
  }
  try {
    process.kill(-pid, "SIGKILL");
    return { ended: true };
  } catch {
    try {
      process.kill(pid, "SIGKILL");
      return { ended: true };
    } catch (error) {
      // ESRCH is the process already being gone, which is the outcome asked
      // for; anything else is a kill that did not happen.
      if ((error as NodeJS.ErrnoException).code === "ESRCH") return { ended: true };
      return { ended: false, reason: `the kill was refused: ${(error as Error).message}` };
    }
  }
}

/**
 * What a tree kill did. `ended` false means the tree may still be running
 * and NOBODY ELSE WILL NOTICE: a job is ended from a process that never held
 * it, so the pid on the record is the only handle there is and a kill that
 * silently did nothing used to be indistinguishable from one that worked.
 * The trees found squatting on the operator's machine on 2026-09-02 are what
 * that costs.
 */
export interface TreeKill {
  readonly ended: boolean;
  readonly reason?: string;
}

type TreeKiller = (
  argv: readonly string[],
  options: SpawnSyncOptions,
) => { error?: Error; status: number | null; stdout?: unknown; stderr?: unknown };

const spawnTreeKill: TreeKiller = (argv, options) =>
  spawnSync(argv[0] as string, argv.slice(1), options);

let treeKiller: TreeKiller = spawnTreeKill;

/**
 * Swap how the Windows tree kill is spawned; the returned function restores
 * the previous one. The failure this exists to cover cannot be produced on
 * demand -- a machine that cannot spawn a process cannot be asked for one --
 * and it is the failure whose whole danger is that it is silent.
 */
export function setTreeKiller(killer: TreeKiller): () => void {
  const previous = treeKiller;
  treeKiller = killer;
  return () => {
    treeKiller = previous;
  };
}

// --- Substitution, and the Visual Studio tools ----------------------------------

/**
 * Replace placeholders element by element.
 *
 * Per element and never through a shell: a credential substituted into a
 * shell string can be re-split, re-quoted, or logged by the shell itself,
 * and none of those are things the framework can take back.
 */
export function substitute(
  argv: readonly string[],
  mapping: Readonly<Record<string, string>>,
): string[] {
  return argv.map((element) => {
    let text = String(element);
    for (const [token, value] of Object.entries(mapping)) {
      if (text.includes(token)) text = replaceAll(text, token, String(value));
    }
    return text;
  });
}

/**
 * `String.prototype.replace` with a string pattern replaces the FIRST match
 * only and reads `$&` and friends in the replacement as back-references.
 * A feed URL, a PAT or a path is exactly the kind of value that carries a `$`.
 */
export function replaceAll(text: string, needle: string, value: string): string {
  return text.split(needle).join(value);
}

/**
 * A .NET Framework project builds the way Visual Studio builds it, with the
 * MSBuild and vstest of an installation, and no path to either is stable
 * across machines or stored: a declared command names these, and each is
 * asked of `vswhere` when it is spawned.
 */
export const PLACEHOLDER_MSBUILD = "{msbuild}";
export const PLACEHOLDER_VSTEST = "{vstest}";

/**
 * What `vswhere` answered: each path, or null where it found none -- or where
 * there is no `vswhere` to ask, which needs the same installation.
 */
export interface VsTools {
  readonly msbuild: string | null;
  readonly vstest: string | null;
}

/** `vswhere`'s arguments for each tool; the first line it prints is the answer. */
const VSWHERE_FIND: Readonly<Record<"msbuild" | "vstest", readonly string[]>> = {
  msbuild: ["-latest", "-products", "*", "-requires", "Microsoft.Component.MSBuild", "-find", "MSBuild\\**\\Bin\\MSBuild.exe"],
  vstest: ["-latest", "-products", "*", "-find", "Common7\\IDE\\CommonExtensions\\Microsoft\\TestWindow\\vstest.console.exe"],
};

/** One question to `vswhere`: its stdout, or null where it could not be asked. */
export type VsWhereAsk = (args: readonly string[]) => string | null;

/** The one fixed place the Visual Studio installer puts `vswhere`, or null off Windows. */
export function vswherePath(): string | null {
  const base = process.env["ProgramFiles(x86)"];
  if (process.platform !== "win32" || !base) return null;
  return join(base, "Microsoft Visual Studio", "Installer", "vswhere.exe");
}

const spawnVsWhere: VsWhereAsk = (args) => {
  const program = vswherePath();
  if (program === null || !existsSync(program)) return null;
  const proc = spawnSync(program, [...args], hiddenSpawn({ encoding: "utf8" as const, timeout: 30_000 }));
  return proc.status === 0 ? proc.stdout : null;
};

/** What `vswhere` answers through `ask`: the first path each question prints. */
export function readVsTools(ask: VsWhereAsk): VsTools {
  const first = (out: string | null): string | null =>
    out?.split(/\r?\n/).map((line) => line.trim()).find((line) => line !== "") ?? null;
  return { msbuild: first(ask(VSWHERE_FIND.msbuild)), vstest: first(ask(VSWHERE_FIND.vstest)) };
}

let vsWhereAsk: VsWhereAsk = spawnVsWhere;
let vsToolsRead: VsTools | null = null;

/** The reading this process made, made once: every command of a run is built by the same tools. */
export function vsTools(): VsTools {
  vsToolsRead ??= readVsTools(vsWhereAsk);
  return vsToolsRead;
}

/** Swap how `vswhere` is asked and forget the reading; the returned function restores both. */
export function setVsToolsAsk(ask: VsWhereAsk): () => void {
  const previous = { ask: vsWhereAsk, read: vsToolsRead };
  vsWhereAsk = ask;
  vsToolsRead = null;
  return () => {
    vsWhereAsk = previous.ask;
    vsToolsRead = previous.read;
  };
}

/** Whether a declared command names either tool, so `vswhere` is asked only where it is needed. */
export function namesVsTool(command: string): boolean {
  return command.includes(PLACEHOLDER_MSBUILD) || command.includes(PLACEHOLDER_VSTEST);
}

/** Every command the repository's suites and controls declare, read leniently: an error is not this reader's to report. */
export function declaredCommands(config: unknown): string[] {
  const testing = testingBlock(config) ?? {};
  const entries = [testing["suites"], testing["controls"]].flatMap((list) => (Array.isArray(list) ? list : []));
  return entries.filter(isRecord).flatMap((entry) => {
    const argv = entry["argv"];
    const command = typeof entry["command"] === "string" ? entry["command"] : Array.isArray(argv) ? argv.join(" ") : "";
    const select = typeof entry["select"] === "string" ? [entry["select"]] : [];
    return [command, ...select];
  });
}

/** What the machine holds for a .NET Framework build; each part read where it is not given. */
export interface VsMachine {
  readonly platform: NodeJS.Platform;
  readonly tools: () => VsTools;
  /** `Reference Assemblies\Microsoft\Framework\.NETFramework`, or null where there is no such root. */
  readonly referenceRoot: string | null;
}

const VS_INSTALL =
  "Install Visual Studio, or the Visual Studio Build Tools, with the \"ASP.NET and web development\" " +
  "workload; the framework finds MSBuild and vstest through vswhere, and never runs `dotnet test` in their place.";

/**
 * Why this machine cannot build and test what the repository declares, or
 * null where it can. Read from the machine and never from a declaration: a
 * command that names `{msbuild}` or `{vstest}` needs Windows, a Visual
 * Studio installation that `vswhere` answers for, and the targeting pack for
 * each project's `TargetFrameworkVersion`. A command naming neither asks
 * nothing.
 */
export function vsToolsRefusal(
  commands: readonly string[],
  versions: readonly string[],
  given: Partial<VsMachine> = {},
): string | null {
  const msbuild = commands.some((command) => command.includes(PLACEHOLDER_MSBUILD));
  const vstest = commands.some((command) => command.includes(PLACEHOLDER_VSTEST));
  if (!msbuild && !vstest) return null;
  const platform = given.platform ?? process.platform;
  if (platform !== "win32") {
    return "this repository's .NET Framework projects build with MSBuild and vstest from a Visual Studio installation, which is on Windows: this project builds on Windows.";
  }
  const tools = (given.tools ?? vsTools)();
  const missing = [msbuild && tools.msbuild === null ? "MSBuild" : "", vstest && tools.vstest === null ? "vstest" : ""].filter(Boolean);
  if (missing.length > 0) {
    return `this repository's declared commands name ${missing.join(" and ")}, and vswhere found none on this machine. ${VS_INSTALL}`;
  }
  // MSBuild reads a pack under $(TargetFrameworkRootPath) when it is set -- the
  // way Microsoft's ReferenceAssemblies packages supply one with no install --
  // and under Program Files otherwise; the stop reads where MSBuild will.
  const base = process.env["ProgramFiles(x86)"];
  const override = process.env["TargetFrameworkRootPath"];
  const root =
    given.referenceRoot !== undefined
      ? given.referenceRoot
      : override
        ? join(override, ".NETFramework")
        : base
          ? join(base, "Reference Assemblies", "Microsoft", "Framework", ".NETFramework")
          : null;
  // A pack is its RedistList, which is what MSBuild reads to accept the folder:
  // a language pack leaves a version folder holding only IntelliSense `.xml`
  // files, and MSBuild answers that folder with MSB3644.
  const absent = versions.filter(
    (version) => root === null || !existsSync(join(root, version, "RedistList", "FrameworkList.xml")),
  );
  if (absent.length > 0) {
    const packs = absent.map((version) => `the .NET Framework ${version.replace(/^v/, "")} Developer Pack`);
    return (
      `this repository targets ${absent.join(", ")}, and this machine has no targeting pack for ` +
      `${absent.length === 1 ? "it" : "them"}${root === null ? "" : ` under ${root}`}. Install ${packs.join(" and ")}, ` +
      "or, where nothing can be installed, set TargetFrameworkRootPath to a folder holding `.NETFramework\\<version>`, " +
      "such as the `build` folder of Microsoft's Microsoft.NETFramework.ReferenceAssemblies package for it."
    );
  }
  return null;
}

/**
 * Which tool each placeholder the command names was, for the record: what
 * built the evidence is part of it. `""` for a command naming neither.
 */
export function vsToolsDetail(command: string): string {
  if (!namesVsTool(command)) return "";
  const tools = vsTools();
  const named: string[] = [];
  if (command.includes(PLACEHOLDER_MSBUILD)) named.push(`msbuild: ${tools.msbuild ?? "not found by vswhere"}`);
  if (command.includes(PLACEHOLDER_VSTEST)) named.push(`vstest: ${tools.vstest ?? "not found by vswhere"}`);
  return named.join("; ");
}

/**
 * Each placeholder in `argv` replaced by the tool's path, `quote`d. A tool
 * `vswhere` did not find is left as its placeholder: `session start` stops
 * on that machine before anything is run, and a command that still reaches
 * here fails naming what it lacked rather than running something else.
 */
export function withVsTools(argv: readonly string[], quote: (path: string) => string = (path) => path): string[] {
  if (!argv.some(namesVsTool)) return [...argv];
  const tools = vsTools();
  const mapping: Record<string, string> = {};
  if (tools.msbuild !== null) mapping[PLACEHOLDER_MSBUILD] = quote(tools.msbuild);
  if (tools.vstest !== null) mapping[PLACEHOLDER_VSTEST] = quote(tools.vstest);
  return substitute(argv, mapping);
}

/**
 * The Windows tree kill, as argv and options. Hidden like every other
 * spawn: this one fired often -- the engine's ten-second interrupt fallback
 * reaches it -- and was the last console window a session driven from the
 * console-less extension host still opened in front of the operator.
 */
export function treeKillCommand(pid: number): {
  readonly argv: readonly string[];
  readonly options: SpawnSyncOptions;
} {
  return {
    argv: ["taskkill", "/F", "/T", "/PID", String(pid)],
    options: hiddenSpawn({ stdio: "ignore" }),
  };
}

// --- What this process started, this process ends ----------------------------

/**
 * Every child this process spawned and has not yet seen close.
 *
 * The router's children are the longest-running things a session does --
 * an engine, a seat, a declared check, the complete suite -- and each of
 * them forks further. A router that ends while one is live, whether by a
 * signal, an uncaught throw or a tool's timeout, used to leave the whole
 * tree behind: on 2026-09-02 an extension `test:unit` tree 38 hours old
 * and a Playwright test-server 12.7 hours old were found idle on the
 * operator's machine, squatting on ~230 MB, and were reaped by hand. The
 * registry is the structural answer: every spawn path in this module
 * tracks its child, and the process's own end -- the first signal it can
 * observe, or a plain exit with a child still live -- ends every tracked
 * tree. A `taskkill /F` of the router itself is the one end nothing here
 * can observe; `jobs.endJob` and the extension's tree kill are what reach a
 * child then, from outside.
 */
const liveChildren = new Set<ChildProcess>();
let endsWithThisProcess = false;

const ENDING_SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

function track(child: ChildProcess): ChildProcess {
  liveChildren.add(child);
  const forget = (): void => {
    liveChildren.delete(child);
  };
  child.once("close", forget);
  child.once("error", forget);
  if (!endsWithThisProcess) {
    endsWithThisProcess = true;
    process.once("exit", () => {
      endLiveChildren();
    });
    // Installing a handler replaces the default action, so the exit is
    // ours to perform: the conventional code for the signal, after the
    // children are gone. `once`, because a second signal while the first
    // is being handled should get the default.
    for (const signal of ENDING_SIGNALS) {
      process.once(signal, () => {
        endLiveChildren();
        process.exit(128 + SIGNAL_NUMBERS[signal]);
      });
    }
  }
  return child;
}

const SIGNAL_NUMBERS: Record<(typeof ENDING_SIGNALS)[number], number> = {
  SIGHUP: 1,
  SIGINT: 2,
  SIGTERM: 15,
};

/** End every tracked child that is still live; returns how many there were. */
export function endLiveChildren(): number {
  const ended = [...liveChildren];
  liveChildren.clear();
  for (const child of ended) terminateTree(child);
  return ended.length;
}

/**
 * VS Code's Copilot launcher folder, which VS Code puts first on PATH in its
 * own process and its terminals. Its `copilot.exe` exists where the Copilot
 * CLI is not installed, and where the CLI is the npm `copilot.cmd` it hides
 * that shim, so every lookup of a program passes the folder over.
 */
export function isEditorLauncherFolder(directory: string): boolean {
  return /[\\/]bin[\\/]copilot-shim[\\/]?$/i.test(directory);
}

/**
 * A program name as the OS will resolve it, and whether it lands on a
 * Windows batch shim.
 *
 * Node refuses to `spawn` a `.cmd` or `.bat` without a shell (measured:
 * EINVAL), where Python's `CreateProcess` appears to run one directly. It
 * does not: `CreateProcess` special-cases a batch file by launching
 * `cmd.exe /c` around it, so the Python side already pays cmd's parsing on
 * exactly these programs. "Spawn the shim's target" is therefore not
 * available to either router -- a batch file IS a cmd script, and something
 * has to interpret it -- and parsing an npm-style shim to find the `node`
 * invocation inside it would be a guess about one package manager's
 * generated file.
 *
 * So the shim is handed to the interpreter that can run it, with each
 * declared argument quoted HERE rather than reassembled from a string:
 * `shell: true` would join the argv and let a shell re-split it, which is
 * exactly what an argv declaration exists to avoid. `/v:off` pins delayed
 * expansion off, so a machine whose registry enables it cannot make `!` in
 * an argument mean something -- a hole the Python side does leave open.
 * `%VAR%` is still expanded by cmd on both sides, and there is no command
 * line that prevents it.
 */
export function resolveProgram(program: string): { path: string; isBatch: boolean } {
  const batch = (path: string): boolean => /\.(cmd|bat)$/i.test(path);
  if (process.platform !== "win32") return { path: program, isBatch: false };
  if (/[\\/]/.test(program)) return { path: program, isBatch: batch(program) };

  const extensions = (process.env["PATHEXT"] ?? ".COM;.EXE;.BAT;.CMD").split(";");
  const directories = (process.env["PATH"] ?? "")
    .split(";")
    .filter((dir) => dir !== "" && !isEditorLauncherFolder(dir));
  const candidates = /\.[^\\/.]+$/.test(program)
    ? [program]
    : extensions.map((extension) => program + extension);

  // Two passes, and an executable anywhere on PATH beats a shim nearer the
  // front. That is not `cmd`'s rule -- `cmd` and `where` take the first hit in
  // the first directory, whatever its extension -- but neither caller here is
  // a shell: both `spawn` without one, and the OS rule for that is
  // `CreateProcess`, which appends `.exe` and never considers `.cmd` at all.
  // Matching it is what makes this router reach the SAME program Python's
  // `subprocess` reaches from the same PATH.
  //
  // On this machine that is the difference between the Copilot CLI's real
  // executable and a batch shim VS Code installs ahead of it -- and the shim
  // has to be interpreted by `cmd.exe`, whose command line stops at 8,191
  // characters where `CreateProcess` allows 32,767. Preferring the executable
  // is therefore not a tidiness: it is four times the room for a prompt.
  const search = (accept: (path: string) => boolean): string | null => {
    for (const directory of directories) {
      for (const candidate of candidates) {
        const full = join(directory, candidate);
        if (accept(full) && existsSync(full)) return full;
      }
    }
    return null;
  };
  const executable = search((path) => !batch(path));
  if (executable !== null) return { path: executable, isBatch: false };
  // No executable: a shim is what exists, so it is what runs -- and Python
  // pays exactly the same `cmd.exe` interpretation there, because
  // `CreateProcess` special-cases a batch file by launching `cmd /c` around
  // it. Equal, and equally bounded by cmd's shorter line.
  const shim = search(() => true);
  if (shim !== null) return { path: shim, isBatch: batch(shim) };
  return { path: program, isBatch: batch(program) };
}

/**
 * The one program a check may name that this machine need not have yet.
 *
 * The shim is on PATH wherever a session runs -- a terminal the extension
 * opened, and under a driver it started -- but not necessarily in the shell
 * a plan is being judged in, and a plan that could not name `dabbler` would
 * be a plan that cannot check the framework's own verbs.
 */
export const ALWAYS_A_PROGRAM = "dabbler";

/**
 * Whether this machine can spawn `program`, asked exactly as the spawn will
 * ask it: `resolveProgram`'s PATH rules on Windows, and PATH itself on
 * POSIX, where `CreateProcess`'s extension search does not apply.
 *
 * A path with a separator in it is asked of the filesystem rather than of
 * PATH, because that is what a spawn does with one.
 */
export function programIsRunnable(program: string): boolean {
  if (program === ALWAYS_A_PROGRAM) return true;
  if (program === "") return false;
  if (/[\\/]/.test(program)) return existsSync(program);
  if (process.platform === "win32") {
    // `resolveProgram` hands the name straight back when it found nothing.
    return resolveProgram(program).path !== program;
  }
  const directories = (process.env["PATH"] ?? "").split(":").filter((dir) => dir !== "");
  return directories.some((dir) => existsSync(join(dir, program)));
}

/**
 * What a work plan declares that this machine cannot run, one reason each.
 *
 * A check is argv the framework spawns with NO shell, so a shell builtin or
 * a PowerShell cmdlet is not a program: `Test-Path ...` arrives as `spawn
 * Test-Path ENOENT`, which `execute` reads as a failed check. In the second
 * beta test that cost the author three refusals of a step whose work was
 * done -- "file updated correctly, but check command fails in framework
 * environment" -- because an author cannot amend a check while answering
 * the step it belongs to. Asked of the PLAN, it is a rejection the author
 * can still act on: the plan is theirs to rewrite until it is accepted.
 */
export function judgeCheckPrograms(
  plan: {
    readonly steps: readonly {
      readonly id: string;
      readonly checks?: readonly { readonly argv: readonly string[] }[];
    }[];
  },
): string[] {
  const reasons: string[] = [];
  for (const step of plan.steps) {
    for (const check of step.checks ?? []) {
      const program = check.argv[0] ?? "";
      if (program === ALWAYS_A_PROGRAM) {
        // Any `dabbler` argv used to pass, so `dabbler noop` stood in for a
        // check and proved nothing. The verb is read from the CLI's own table.
        const verb = check.argv[1] ?? "";
        if (findVerb(verb) !== undefined) continue;
        reasons.push(
          `step '${step.id}' declares a check naming ${pythonRepr(verb)}, which is not a ` +
            `\`dabbler\` verb; its verbs are ${VERBS.map((spec) => spec.verb).join(", ")}.`,
        );
        continue;
      }
      if (programIsRunnable(program)) continue;
      reasons.push(
        `step '${step.id}' declares a check this machine cannot run: a check is a program ` +
          `and its arguments, spawned with no shell, and ${pythonRepr(program)} is not a ` +
          "program here. Name the interpreter that owns it (`powershell -NoProfile " +
          "-Command ...`, `cmd /c ...`, `sh -c ...`), or a program this machine has.",
      );
    }
  }
  return reasons;
}

/** `cmd.exe`'s quoting for one argument of a `/c` command line. */
export function quoteForCmd(argument: string): string {
  if (argument !== "" && !/[\s"^&|<>()%!]/.test(argument)) return argument;
  return `"${argument.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\*)$/, "$1$1")}"`;
}

/**
 * The one thing `quoteForCmd` cannot do for an argument: make a line break
 * survive. `cmd.exe` stops reading its `/c` string at the first `\r` or `\n`,
 * and no quoting changes that -- the argument does not arrive escaped or
 * rejected, it arrives CUT, with everything after the break gone and the
 * flags that followed it gone too. A call that would do that is refused here
 * rather than spawned, because `cmd` answers it with exit 0: the program runs,
 * on a command line nobody wrote.
 */
function refuseLineBreakForCmd(shimPath: string, argv: readonly string[]): void {
  for (const [index, argument] of argv.entries()) {
    if (!/[\r\n]/.test(String(argument))) continue;
    throw new Error(
      `cannot run ${shimPath} with argument ${index}, which holds a line break: it is a batch ` +
        "file, so `cmd.exe` is what interprets it, and `cmd.exe` stops reading its /c command " +
        "line at the first carriage return or line feed. The argument would arrive cut -- not " +
        "quoted, not refused -- and every argument after it would never arrive at all.",
    );
  }
}

/**
 * What every child spawned on these paths gets, whichever way it is reached.
 *
 * `windowsHide` is the one that has to be here rather than at a call site.
 * A console child of a parent that has no console -- which is what the
 * extension host is -- gets a console window of its own, and Windows gives
 * that window the foreground. Every declared check the extension ran
 * therefore flashed a `cmd` window in front of the operator and took the
 * caret out of whatever they were typing into. `jobs.ts` and `packaging.ts`
 * already passed it; these paths did not, and they are the ones a
 * repository's own suite runs through.
 *
 * `mode` is the only difference between the two. A declared `command`
 * string is trusted repository configuration and keeps its shell; an argv
 * never gets one, because which branch runs is `resolveProgram`'s to decide
 * and a shell shatters an argument that holds spaces. On POSIX both get
 * their own process group, so `terminateTree` reaches the grandchildren --
 * a tool the engine was running, a seat's helper -- and not the router that
 * spawned them. Windows needs no flag for that; `taskkill /T` has the same
 * reach.
 */
export function spawnOptionsFor(
  base: SpawnOptions,
  mode: "shell" | "argv",
): SpawnOptions {
  return hiddenSpawn({
    ...base,
    shell: mode === "shell",
    ...(process.platform === "win32" ? {} : { detached: true }),
  });
}

function spawnCheck(
  check: Check,
  command: string,
  cwd: string,
  env: Record<string, string>,
): ChildProcess {
  const options: SpawnOptions = {
    cwd,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  };
  if (check.command) {
    return spawnCommand(command, options);
  }
  const argv =
    command === check.argv.join(" ") ? [...check.argv] : shlexSplit(command);
  return spawnProgram(withVsTools(argv), options);
}

/**
 * Spawn a declared command string the way its declaration asks: through a
 * shell, because the string is trusted repository configuration. The one
 * implementation for every shell string the router runs -- a declared
 * check's `command`, and the suite `test-evidence run` starts -- so both
 * are tracked, grouped and hidden by the same options.
 */
export function spawnCommand(command: string, options: SpawnOptions): ChildProcess {
  // One string for a shell, so the substituted path is quoted for it.
  const [line] = withVsTools([forThisShell(command)], (path) => `"${path}"`);
  return track(spawn(line as string, spawnOptionsFor(options, "shell")));
}

/**
 * A committed command names a wrapper beside it as `./mvnw`, which every
 * POSIX shell runs and `cmd.exe` reads as a program called `.`; written
 * `.\mvnw`, cmd finds `mvnw.cmd` through PATHEXT. The declaration stays the
 * portable one, and only the shell that cannot read it is given the other.
 */
export function forThisShell(command: string, platform: NodeJS.Platform = process.platform): string {
  return platform === "win32" ? command.replace(/^\.\//, ".\\") : command;
}

/**
 * Spawn an argv the way `resolveProgram` says it must be reached: an
 * executable with no shell, or a batch shim through `cmd.exe` with every
 * argument quoted here. The one implementation for every argv the router
 * spawns -- a declared check, the Copilot seat, an engine under `session
 * drive` -- because the first Copilot prompt the driver spike sent through
 * a shell arrived shattered into its words, and the CLI exited 0 without
 * calling a model. `shell` in the options is ignored: which branch runs is
 * the program's to decide, never the caller's.
 *
 * The process group and the hidden window both come from
 * `spawnOptionsFor`, which states why each is there. They belong in one
 * place rather than at each call site because a caller that forgot the
 * first would hand `terminateTree` a child it cannot fully end, and a
 * caller that forgot the second would open a window in front of the
 * operator.
 */
export function spawnProgram(argv: readonly string[], options: SpawnOptions): ChildProcess {
  const [program, ...rest] = argv;
  const resolved = resolveProgram(String(program));
  const grouped: SpawnOptions = spawnOptionsFor(options, "argv");
  if (resolved.isBatch) {
    refuseLineBreakForCmd(resolved.path, rest);
    // The outer pair is `/s`'s own rule and not decoration: cmd strips the
    // first and last quote of everything after `/c` when the first character
    // is a quote. Without it a shim under `C:\Program Files` loses the quotes
    // that hold its path together and cmd answers `'C:\Program' is not
    // recognized`, which reads as a missing program rather than as quoting.
    const line = `"${[resolved.path, ...rest].map(quoteForCmd).join(" ")}"`;
    return track(
      spawn(process.env["COMSPEC"] ?? "cmd.exe", ["/d", "/s", "/v:off", "/c", line], {
        ...grouped,
        windowsVerbatimArguments: true,
      }),
    );
  }
  return track(spawn(resolved.path, rest, grouped));
}

/**
 * The synchronous twin, and the same rule: an executable with no shell, or a
 * batch shim handed to `cmd.exe` with every argument quoted here.
 *
 * `shell: resolved.isBatch` is not available to a router that declares argv.
 * Node deprecated passing arguments with `shell: true` (DEP0190) because the
 * arguments are concatenated rather than escaped, and the concatenation is
 * the same defect an argv declaration exists to prevent -- so the branch a
 * `.cmd` needs is the OS rule for a batch file, spelled out, and not a
 * preference for a shell. It was the two synchronous callers -- the pack's
 * default build and the checkout's timings -- that still carried it, and on
 * Windows `mvn` is `mvn.cmd`, so the pack printed a deprecation warning
 * about a security vulnerability into the middle of its own four lines.
 *
 * No `detached`: a synchronous child is waited for by definition, so there
 * is no tree for `terminateTree` to reach afterwards.
 */
export function spawnSyncProgram(
  argv: readonly string[],
  options: SpawnSyncOptionsWithStringEncoding,
): SpawnSyncReturns<string> {
  const [program, ...rest] = argv;
  const resolved = resolveProgram(String(program));
  const hidden = hiddenSpawn(options);
  if (resolved.isBatch) {
    const line = `"${[resolved.path, ...rest].map(quoteForCmd).join(" ")}"`;
    return spawnSync(
      process.env["COMSPEC"] ?? "cmd.exe",
      ["/d", "/s", "/v:off", "/c", line],
      { ...hidden, windowsVerbatimArguments: true },
    );
  }
  return spawnSync(resolved.path, rest, hidden);
}

export function emptySelection(): Record<string, unknown> {
  return new SelectionResult().toDict();
}

export function selectionPayload(
  result: SelectionResult,
  fullReason = "",
): Record<string, unknown> {
  const payload = result.toDict();
  if (fullReason) payload["policy"] = fullReason;
  return payload;
}

export function timeoutFor(check: Check, config: unknown): number {
  if (check.timeoutSeconds) return Number(check.timeoutSeconds);
  const runPolicy = (config as Record<string, Record<string, unknown>>)["run_policy"];
  return Number(runPolicy["check_timeout_seconds"]);
}

/**
 * Run one declared check and measure what it did to the tree.
 *
 * A command that mutates the candidate tree fails the check whatever its exit
 * code said: it did not measure the tree anyone is about to commit. Async
 * because the timeout has to be able to kill a live process tree, which a
 * blocking spawn cannot do -- Python polls its child for the same reason.
 */
export async function execute(
  root: string,
  check: Check,
  command: string,
  options: {
    stage: string;
    treeDigest: string;
    timeoutSeconds: number;
    selection?: Record<string, unknown> | null;
  },
): Promise<CheckRun> {
  const cwd = check.cwd ? join(root, check.cwd) : root;
  const started = performance.now();
  let timedOut = false;
  const chunks: Buffer[] = [];
  let spawnError: unknown = null;
  let exitCode: number | null = null;

  const scratch = mkdtempSync(join(tmpdir(), "dabbler-check-"));
  try {
    // A command line past the OS ceiling is refused HERE rather than on the
    // error event -- Node measures the rendered length before it asks the OS
    // -- so a handler-only path would let the throw escape as a crash of the
    // framework instead of a failed check.
    let child: ChildProcess | null = null;
    try {
      child = spawnCheck(check, command, cwd, childEnv(scratch));
    } catch (error) {
      spawnError = error;
    }

    if (child !== null) {
      const live = child;
      live.stdout?.on("data", (chunk: Buffer) => chunks.push(chunk));
      live.stderr?.on("data", (chunk: Buffer) => chunks.push(chunk));
      await new Promise<void>((resolve) => {
        const deadline = setTimeout(() => {
          timedOut = true;
          terminateTree(live);
        }, options.timeoutSeconds * 1000);
        let settled = false;
        const finish = (): void => {
          if (settled) return;
          settled = true;
          clearTimeout(deadline);
          resolve();
        };
        live.on("error", (error) => {
          spawnError = error;
          finish();
        });
        live.on("close", (code) => {
          exitCode = code;
          finish();
        });
      });
    }
  } finally {
    // A program the check started can outlive it and hold the scratch
    // directory open -- the .NET compiler server did, and the driver died
    // of it in the middle of a `next`. The check's result is what matters
    // here; a directory under TEMP is the OS's to reclaim, and is said so.
    try {
      rmSync(scratch, { recursive: true, force: true, maxRetries: 3 });
    } catch (error) {
      process.stderr.write(
        `dabbler: scratch ${scratch} is still held by a program the check started and is left ` +
          `for the OS: ${error instanceof Error ? error.message : String(error)}\n`,
      );
    }
  }

  const duration = (performance.now() - started) / 1000;
  const post = snapshotWorktreeTree(root);
  const mutated = post !== options.treeDigest;
  const failedToSpawn = spawnError !== null;
  const outcome =
    exitCode === 0 && !timedOut && !mutated && !failedToSpawn
      ? OUTCOME_PASSED
      : OUTCOME_FAILED;
  const output = failedToSpawn
    ? `${check.name} could not be executed: ${
        isArgvTooLarge(spawnError)
          ? `${ERROR_CLASS_ARGV_TOO_LARGE}: the rendered command line exceeds ` +
            "this operating system's ceiling"
          : String((spawnError as Error).message)
      }`
    : Buffer.concat(chunks).toString("utf8");

  return {
    check,
    stage: options.stage,
    command,
    treeDigest: options.treeDigest,
    postTreeDigest: post,
    treeMutated: mutated,
    exitCode: timedOut ? null : exitCode,
    durationSeconds: Math.round(duration * 1000) / 1000,
    timedOut,
    outcome,
    selection: options.selection ?? emptySelection(),
    output,
  };
}
