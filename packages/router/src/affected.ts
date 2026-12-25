// Which tests a change makes necessary, and the named reason for each.
//
// The declaration and the selector themselves live in `checks.ts` and are
// re-exported here -- one repository, one answer to what a test is.
//
// Selection is deterministic: the same changed paths against the same tree
// always yield the same tests, in the same order, with the same reasons. A
// selection record is evidence, and evidence that varies between runs proves
// nothing.
//
// Every selected test carries the reason that pulled it in, so a reader can
// tell "the selector understood this change" from "the selector gave up". A
// source file's tests are the tests named after it; one with none is never
// widened into a full-suite run: it records `selection_unknown`, pulls in the
// configured smoke tests, and is shown to the reviewer.
//
// A remediation is measured against the previous round's snapshot, not the
// session's start. Otherwise one repository-wide edit early in a session makes
// every later round demand the whole suite again, and the stage that exists to
// delete that run becomes the thing prescribing it.

import { PROJECT_CONFIG_FILENAME } from "./config.ts";
import {
  SelectionResult,
  posixPath,
  REASON_DEPENDENT_PROJECT,
  selectTests,
  testFilesUnder,
  type SelectionConfig,
  targetedCommand,
} from "./checks.ts";
import { readRounds } from "./ledger.ts";
import { changedPathsBetween, objectExists, runGit, snapshotWorktreeTree } from "./journal.ts";
import { readSessionState } from "./progress.ts";
import { readProjectGraph, usedBy } from "./projectGraph.ts";
import { type SuiteSpec } from "./testEvidence.ts";

// Both live in `checks`. A repository has one answer to "which tests does this
// change make necessary", and the copy that used to sit beside this one was
// byte-identical until the day the declaration changed shape in one of them.
// Re-exported because this module is the lifecycle-facing name for them.
export {
  REASON_CHANGED_TEST,
  REASON_NAMED_TEST,
  REASON_PRECEDENCE,
  REASON_SMOKE,
  RISK_SELECTION_UNKNOWN,
  SELECTION_FIELDS,
  SelectionResult,
  isTestFile,
  loadSelectionConfig,
  namesATest,
  selectTests,
  targetedCommand,
} from "./checks.ts";
export type {
  SelectedTest,
  SelectionConfig,
  SelectionConfigResult,
  SelectionRisk,
  SuiteScope,
} from "./checks.ts";

// --- The pre-verification policy --------------------------------------------------

/**
 * The tree a pre-verification run is judged against.
 *
 * Before the first round that is `HEAD`: all of the session's work is new.
 * Once a round exists it is that round's recorded snapshot, because a
 * remediation answers for what the fix changed and nothing else. Measuring
 * every round against `HEAD` instead is what lets one repository-wide edit
 * early in a session demand a full suite before every later round -- the exact
 * ceremony the stage exists to remove.
 */
export function preverifyBaseline(
  repoRoot: string,
  sessionsDir: string,
): string | null {
  const state = readSessionState(sessionsDir);
  const current = state ? state["currentSession"] : null;
  if (current === null || current === undefined) return null;
  const rounds = readRounds(repoRoot, Number(current));
  for (let index = rounds.length - 1; index >= 0; index -= 1) {
    const row = rounds[index] as Record<string, unknown>;
    if (row["completion_tree"]) {
      // A session moved between machines may arrive without the snapshot.
      // HEAD is the wider answer, and selects at least what the fix needs.
      const tree = String(row["completion_tree"]);
      return objectExists(repoRoot, tree) ? tree : null;
    }
  }
  return null;
}

/**
 * Paths this working tree changes against `baselineTree`, or against HEAD
 * when none is given. Tracked or not. Null when git cannot answer -- an
 * unmeasurable change set is never "empty".
 */
export function workingTreeChanges(
  repoRoot: string,
  baselineTree?: string | null,
): string[] | null {
  const current = snapshotWorktreeTree(repoRoot);
  if (current === null) return null;
  let baseline = baselineTree;
  if (!baseline) {
    const head = runGit(repoRoot, ["rev-parse", "HEAD^{tree}"]);
    if (head.code !== 0 || !head.stdout) return null;
    baseline = head.stdout;
  }
  return changedPathsBetween(repoRoot, baseline, current);
}

/**
 * What a session's changes select at its end: the tests named after each
 * changed file, and every test under a project that references -- directly
 * or through another -- a project holding a changed file, read from the
 * build files for .NET and Maven alike.
 */
export function sessionSelection(
  repoRoot: string,
  changed: readonly string[],
  selection: SelectionConfig,
): SelectionResult {
  const named = selectTests(repoRoot, changed, selection);
  const graph = readProjectGraph(repoRoot);
  if (graph.ecosystem === null) return named;
  const dirOf = (buildFile: string): string =>
    buildFile.includes("/") ? buildFile.slice(0, buildFile.lastIndexOf("/")) : "";
  const holds = (dir: string, rel: string): boolean =>
    dir === "" || rel === dir || rel.startsWith(`${dir}/`);
  const reached = new Set<string>();
  for (const project of graph.projects) {
    const dir = dirOf(project.path);
    if (!changed.some((rel) => holds(dir, posixPath(rel)))) continue;
    for (const name of usedBy(graph, project.name)) reached.add(name);
  }
  const selected = [...named.selected];
  const seen = new Set(selected.map((entry) => entry.path));
  for (const project of graph.projects) {
    if (!reached.has(project.name)) continue;
    for (const test of testFilesUnder(repoRoot, dirOf(project.path), selection)) {
      if (seen.has(test.path)) continue;
      seen.add(test.path);
      selected.push({ path: test.path, reason: REASON_DEPENDENT_PROJECT, selectedBy: project.name, suite: test.suite });
    }
  }
  return new SelectionResult({ selected, risks: named.risks });
}

/**
 * One command per declared suite, each naming only the tests that suite owns
 * -- or, where the repository declared no suite, the declaration to make
 * instead of a command to run.
 *
 * A repository that is Java and .NET at once has two runners, and a single
 * line naming both ecosystems' tests would fail in whichever of them was asked
 * to run the other's. Where nothing is declared there is nothing to print:
 * improvising `pytest` teaches an orchestrator in a Java repository to paste
 * a runner nobody declared, and the run of record would then cite it.
 */
export function runnableCommands(
  suites: readonly SuiteSpec[],
  result: SelectionResult,
  declared = suites.length,
): string[] {
  if (suites.length === 0) {
    // Two different repositories reach this line and they need two
    // different sentences. The caller filters on `expensive` before it gets
    // here, so a repository that HAS declared a suite and merely not
    // flagged it was being told its suite did not exist -- which sends an
    // operator to write a declaration that is already in the file. What
    // `declared` carries is the only thing this function cannot see for
    // itself: how many there were before the filter.
    if (declared > 0) {
      return [
        "no suite is marked expensive, so there is no command to run here. " +
          `The suite is declared; add \`expensive: true\` to it under ` +
          `testing.suites in ${PROJECT_CONFIG_FILENAME}. Only an expensive ` +
          "suite is worth selecting a subset of -- a cheap one is run whole.",
      ];
    }
    return [
      "no suite is declared, so there is no command to run. Declare one under " +
        `testing.suites in ${PROJECT_CONFIG_FILENAME}: a name, the command ` +
        "that runs it, and the paths it covers.",
    ];
  }
  return suites
    .map((suite) =>
      targetedCommand(suite.command, result.forSuite(suite.name), suite),
    )
    .filter((command) => command !== "");
}
