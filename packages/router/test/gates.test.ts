// The close gates' judges, with literal facts. No repository, no setup: a
// judge takes what a reader would have returned and answers the row. The
// readers themselves are exercised in walk-git-states.test.ts.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  GATE_FAIL_MARK,
  GATE_NOT_APPLICABLE,
  GATE_PASS_MARK,
  GATE_WAIVED_MARK,
  type GateResult,
  renderGateRow,
  EVIDENCE_GATES,
  GATE_CHECKS,
  GATE_EVIDENCE_PHASE,
  classifyPushFailure,
  checkTestRunFresh,
  judgeFreshness,
  judgeLatestRound,
  addsNothing,
  judgeNoChange,
  judgePackagingRecord,
  judgePushState,
  judgeSuiteDeclaration,
  judgeTreeSinceRound,
  judgeVerdictTokens,
  judgeVerification,
  judgeWorktree,
  parseRevListCount,
  previewPaths,
  rewindPhaseFor,
  runGates,
  sessionChangedNothing,
  waivedGates,
  type NoChangeFacts,
  type PushFacts,
  type VerificationFacts,
} from "../src/gates.ts";
import { writeRun } from "../src/driver.ts";
import { LEDGER_ABSENT } from "../src/evidence.ts";
import { snapshotWorktreeTree } from "../src/journal.ts";
import { appendException } from "../src/ledger.ts";
import { underRule } from "../src/rules.ts";
import { declareSessionTask, registerSessionStart } from "../src/writers.ts";
import type { RouterConfig } from "../src/config.ts";
import { type Answer, cleanRepoAnswers, makeAnsweredSandbox, seed } from "./support/answers.ts";
import { type SuiteLoadResult, type SuiteSpec, freshnessVerdict } from "../src/testEvidence.ts";

const SESSIONS = "docs/sessions";

describe("working_tree_clean: the judge over a read worktree", () => {
  it("answers the working-tree question from the facts alone", () => {
    assert.deepEqual(judgeWorktree({ root: null, porcelain: "", error: "", setRel: SESSIONS }, SESSIONS), {
      paths: [],
      error: "not inside a git repository: docs/sessions",
    });
    assert.deepEqual(judgeWorktree({ root: "/r", porcelain: "", error: "git status failed: boom", setRel: SESSIONS }, SESSIONS), {
      paths: [],
      error: "git status failed: boom",
    });
    assert.deepEqual(judgeWorktree({ root: "/r", porcelain: " M a.txt\n", error: "", setRel: SESSIONS }, SESSIONS), {
      paths: ["a.txt"],
      error: "",
    });
  });

  it("reads a rev-list count as an integer and anything else as none", () => {
    assert.equal(parseRevListCount("3"), 3);
    assert.equal(parseRevListCount(" 12\n"), 12);
    assert.equal(parseRevListCount("fatal: bad revision"), 0);
    assert.equal(parseRevListCount(""), 0);
  });

  it("previews the first five paths and counts the rest", () => {
    assert.equal(previewPaths(["a", "b", "c", "d", "e", "f", "g"]), "a, b, c, d, e (+2 more)");
    assert.equal(previewPaths(["a"]), "a");
  });
});

function pushFacts(overrides: Partial<PushFacts>): PushFacts {
  return {
    branch: "main",
    upstream: "origin/main",
    hasRemote: true,
    ahead: 0,
    dryRunError: null,
    ...overrides,
  };
}

describe("pushed_to_remote: the row from the push facts", () => {
  it("refuses a detached HEAD", () => {
    assert.deepEqual(judgePushState(pushFacts({ branch: null })), [
      false,
      "HEAD is detached; check out a branch before close-out",
    ]);
  });

  it("waives the gate for a repository with no remote, by that fact, and names the command that adds one", () => {
    // Nobody is asked whether a repository with no remote is local-only: it is.
    const row = judgePushState(pushFacts({ upstream: null, hasRemote: false }));
    assert.equal(row[0], true);
    assert.match(row[1], /local-only/);
    assert.match(row[1], /git remote add origin/);
  });

  it("refuses a branch with no upstream and names the command that sets one", () => {
    assert.deepEqual(judgePushState(pushFacts({ upstream: null })), [
      false,
      "branch 'main' has no upstream; run: git push --set-upstream <remote> main",
    ]);
  });

  it("passes a branch its upstream has fully seen", () => {
    assert.deepEqual(judgePushState(pushFacts({ ahead: 0 })), [true, ""]);
  });

  it("refuses commits the upstream has not seen and says how many", () => {
    assert.deepEqual(judgePushState(pushFacts({ ahead: 2 })), [
      false,
      "branch 'main' is 2 commit(s) ahead of origin/main; run: git push",
    ]);
  });

  it("names a non-fast-forward when the dry run says so", () => {
    const row = judgePushState(pushFacts({ ahead: 1, dryRunError: "! [rejected] non-fast-forward" }));
    assert.deepEqual(row, [false, "non-fast-forward; rebase or pull --rebase first"]);
  });

  it("falls back to the first line of an unrecognised dry-run failure", () => {
    assert.equal(classifyPushFailure("ssh: could not resolve\nsecond line"), "git push --dry-run failed: ssh: could not resolve");
    assert.equal(classifyPushFailure(""), "git push --dry-run failed: unknown error");
  });
});

describe("verification_clean: the rounds, then the tree", () => {
  it("refuses a session with no round and names the command that opens one", () => {
    const row = judgeLatestRound([], 7, SESSIONS);
    assert.equal(row?.[0], false);
    assert.match(row?.[1] ?? "", /no verification round is recorded for session 7/);
    assert.match(row?.[1] ?? "", /dabbler verify --sessions-dir docs\/sessions/);
  });

  it("refuses while the latest round is blocking", () => {
    const rounds = [{ round: 1, blocking: false }, { round: 2, blocking: true, verdict: "ISSUES_FOUND" }];
    const row = judgeLatestRound(rounds, 7, SESSIONS);
    assert.match(row?.[1] ?? "", /round 2 ended with blocking findings \(ISSUES_FOUND\)/);
  });

  it("hands over to the tree when the latest round is not blocking", () => {
    assert.equal(judgeLatestRound([{ round: 1, blocking: false }], 7, SESSIONS), null);
  });

  it("refuses when the work changed after the round that verified it", () => {
    const row = judgeTreeSinceRound({ round: 3 }, ["src/a.ts"], SESSIONS, SESSIONS);
    assert.deepEqual(row, [
      false,
      "the working tree changed after verification round 3: src/a.ts. Re-run: dabbler verify --sessions-dir docs/sessions",
    ]);
  });

  it("allows the session's own bookkeeping to move after the round", () => {
    const changed = ["docs/sessions/sessions.json", "docs/sessions/activity-log.json"];
    assert.deepEqual(judgeTreeSinceRound({ round: 3 }, changed, SESSIONS, SESSIONS), [true, ""]);
  });

  it("previews five changed paths and counts the rest", () => {
    const changed = ["a", "b", "c", "d", "e", "f"];
    assert.match(judgeTreeSinceRound({ round: 1 }, changed, SESSIONS, SESSIONS)[1], /a, b, c, d, e \(\+1 more\)/);
  });

  it("refuses, in order, a missing repository, a hand edit, no session, an unreadable ledger, and a tree it cannot measure", () => {
    const facts = (overrides: Partial<VerificationFacts>): VerificationFacts => ({
      root: "/r",
      outOfBand: null,
      current: 7,
      rounds: [{ round: 1, blocking: false, completion_tree: "t" }],
      ledgerError: null,
      currentTree: "u",
      changedSinceLatest: [],
      planMoved: false,
      setRel: SESSIONS,
      ...overrides,
    });
    assert.equal(judgeVerification(facts({ root: null }), SESSIONS)[1], "not inside a git repository: docs/sessions");
    assert.match(judgeVerification(facts({ outOfBand: "sessions.json edited" }), SESSIONS)[1], /^session-state integrity: sessions\.json edited\./);
    // Run records deleted by hand: no forward exit but a person's rollback, and the refusal says so.
    assert.match(judgeVerification(facts({ outOfBand: LEDGER_ABSENT }), SESSIONS)[1], /ledger absent.*dabbler session rollback/);
    assert.equal(judgeVerification(facts({ current: null }), SESSIONS)[1], "no session is in flight under docs/sessions");
    assert.match(judgeVerification(facts({ rounds: null, ledgerError: "bad row" }), SESSIONS)[1], /unreadable or invalid \(bad row\)/);
    assert.match(judgeVerification(facts({ rounds: [] }), SESSIONS)[1], /no verification round is recorded/);
    assert.match(judgeVerification(facts({ planMoved: true }), SESSIONS)[1], /approved after its last review.*does not stand/);
    assert.match(judgeVerification(facts({ currentTree: null }), SESSIONS)[1], /could not snapshot/);
    assert.match(judgeVerification(facts({ changedSinceLatest: null }), SESSIONS)[1], /could not diff/);
    assert.deepEqual(judgeVerification(facts({}), SESSIONS), [true, ""]);
  });

  it("passes a cap remediation and says out loud that nobody reviewed it", () => {
    const latest = {
      round: 4,
      type: "remediated_at_cap",
      remediated: { reviewed_round: 3, findings: [{}, {}] },
    };
    const row = judgeTreeSinceRound(latest, [], SESSIONS, SESSIONS);
    assert.equal(row[0], true);
    assert.match(row[1], /ended at the cap, unreviewed: the fix to 2 blocking finding\(s\) from round 3/);
    assert.match(row[1], /no reviewer read it\. This is not a pass/);
  });

  it("passes a session held for a person, saying it is not a pass, and refuses once the tree moves", () => {
    const latest = { round: 4, type: "held", verdict: "LEFT_TO_A_PERSON", blocking: false, cards: [{}, {}] };
    assert.equal(judgeLatestRound([latest], 7, SESSIONS), null);
    const row = judgeTreeSinceRound(latest, [], SESSIONS, SESSIONS);
    assert.equal(row[0], true);
    assert.match(row[1], /left to a person: 2 card\(s\).*not a pass/);
    assert.equal(judgeTreeSinceRound(latest, ["src/a.ts"], SESSIONS, SESSIONS)[0], false);
  });

  it("passes a person's review over the tree it reviewed, naming the person, and refuses once the tree moves", () => {
    const latest = { round: 11, type: "person_review", verdict: "REVIEWED_BY_PERSON", blocking: false, reviewed_by: "Pat" };
    assert.equal(judgeLatestRound([latest], 7, SESSIONS), null);
    assert.deepEqual(judgeTreeSinceRound(latest, [], SESSIONS, SESSIONS), [true, "reviewed by a person: Pat, at round 11"]);
    assert.equal(judgeTreeSinceRound(latest, ["src/a.ts"], SESSIONS, SESSIONS)[0], false);
  });
});

function loaded(errors: string[], expensive: boolean[]): SuiteLoadResult {
  return {
    errors,
    suites: expensive.map((flag, index) => ({ name: `s${index}`, expensive: flag })),
  } as unknown as SuiteLoadResult;
}

describe("test_run_fresh: the declaration, then the verdicts", () => {
  it("names the file the operator edits, and never the packaged layer beneath it", () => {
    const row = judgeSuiteDeclaration(loaded(["suite 0 has no command"], []));
    assert.equal(row?.[0], false);
    assert.match(row?.[1] ?? "", /fix testing\.suites in dabbler\.yaml/);
    assert.doesNotMatch(row?.[1] ?? "", /router-config\.yaml/);
  });

  it("reports inapplicable rather than passed when no expensive suite is declared", () => {
    assert.deepEqual(judgeSuiteDeclaration(loaded([], [false])), [
      true,
      "no suite is declared, so nothing was measured",
      true,
    ]);
  });

  it("refuses code with no suite, naming the file, and stays inapplicable for a repository of documents", () => {
    // The rule that used to be a question: code here and nothing to run it
    // is refused at the gate, and the plan ask says so before the work.
    const row = judgeSuiteDeclaration(loaded([], [false]), ["dotnet"]);
    assert.equal(row?.[0], false);
    assert.match(row?.[1] ?? "", /builds dotnet code/);
    assert.match(row?.[1] ?? "", /dabbler\.yaml under testing\.suites/);
    assert.equal(judgeSuiteDeclaration(loaded([], [false]), [])?.[2], true);
  });

  it("reads a repository holding only an empty solution as one of documents, so its close owes no suite", () => {
    // GitHub issue 15: `<Solution />` alone was refused here as .NET code.
    const { sessionsDir, repo, restore } = makeAnsweredSandbox({ "Acme.slnx": "<Solution />\n" });
    try {
      assert.deepEqual(checkTestRunFresh(sessionsDir, {}), [true, "no suite is declared, so nothing was measured", true]);
      seed(repo, { "Acme/Acme.csproj": '<Project Sdk="Microsoft.NET.Sdk" />\n' });
      const [passed, why] = checkTestRunFresh(sessionsDir, {});
      assert.equal(passed, false);
      assert.match(why, /builds dotnet code/);
    } finally {
      restore();
    }
  });

  it("holds a session in flight to its declared build and lint, with no suite declared, and nothing else to them", () => {
    const { sessionsDir, restore } = makeAnsweredSandbox({});
    const config = { testing: { controls: [{ kind: "lint", command: "npm run lint", required: true }] } } as unknown as RouterConfig;
    try {
      assert.equal(checkTestRunFresh(sessionsDir, config)[2], true);
      registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
      const [passed, why] = checkTestRunFresh(sessionsDir, config);
      assert.equal(passed, false);
      assert.match(why, /control:lint: .*no final-full run of record exists/);
    } finally {
      restore();
    }
  });

  it("holds a session to the suites that cover what it changed, and a release to every one", () => {
    const suite = (name: string) => ({ name, command: "x", expensive: true, covers: [`${name}/`] });
    const config = { testing: { suites: [suite("src"), suite("tests")] } } as unknown as RouterConfig;
    for (const releasable of [false, true]) {
      const { repo, sessionsDir, restore } = makeAnsweredSandbox({});
      try {
        registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
        declareSessionTask(sessionsDir, { sessionNumber: 1, task: "Make it.", releasable });
        seed(repo, { "README.md": "Read me.\n" });
        assert.equal(checkTestRunFresh(sessionsDir, config)[0], !releasable);
        seed(repo, { "src/widget.py": "def widget():\n    return 2\n" });
        const [passed, why] = checkTestRunFresh(sessionsDir, config);
        assert.equal(passed, false);
        assert.match(why, /src: /);
        assert.equal(/tests: /.test(why), releasable);
      } finally {
        restore();
      }
    }
  });

  it("hands over to the verdicts when an expensive suite is declared", () => {
    assert.equal(judgeSuiteDeclaration(loaded([], [false, true])), null);
  });

  it("names every required suite that is not fresh, and only those", () => {
    const verdicts = [
      { suite: "unit", required: true, passed: false, reason: "the tree moved", changedInputs: [] },
      { suite: "e2e", required: false, passed: false, reason: "never ran", changedInputs: [] },
      { suite: "lint", required: true, passed: true, reason: "", changedInputs: [] },
    ];
    assert.deepEqual(judgeFreshness(verdicts), [false, "unit: the tree moved"]);
    assert.deepEqual(judgeFreshness([verdicts[2]]), [true, ""]);
  });

  it("carries no by-hand recipe in the row while a driven session is in flight", () => {
    // The run of record is the framework's own phase in a driven session;
    // the row says what it measured, and an engine reading it mid-session
    // is told nothing to run and nothing to record.
    const unit: SuiteSpec = { name: "unit", command: "npm test", covers: ["src/"], expensive: true, runsWhole: false };
    const facts = { changed: ["src/a.ts"], current: "d1", records: [], currentTree: () => "t1" };
    const row = judgeFreshness([freshnessVerdict(unit, { ...facts, driven: true })]);
    assert.equal(row[0], false);
    assert.equal(row[1], "unit: this session changed unit's covered surfaces but no final-full run of record exists");
    // Outside a session the recipe is what a person driving by hand needs.
    assert.match(judgeFreshness([freshnessVerdict(unit, { ...facts, driven: false })])[1], /dabbler test-evidence run/);
  });
});

describe("published_when_releasable", () => {
  it("refuses a releasable session with no packaging run on its record", () => {
    const row = judgePackagingRecord([]);
    assert.equal(row[0], false);
    assert.match(row[1], /no packaging run is on its record/);
  });

  it("refuses a record of trying that shipped nothing", () => {
    const row = judgePackagingRecord([{ outcome: "refused" }, { outcome: "failed" }]);
    assert.match(row[1], /holds 2 run\(s\) and none of them published/);
  });

  it("passes once a run published", () => {
    assert.deepEqual(judgePackagingRecord([{ outcome: "failed" }, { outcome: "published" }]), [true, ""]);
  });
});

describe("verdict_vocabulary", () => {
  it("passes tokens the router writes", () => {
    assert.deepEqual(judgeVerdictTokens([["run ledger", "VERIFIED"], ["session-state", "ISSUES_FOUND"]]), [true, ""]);
  });

  it("refuses a token no writer of this router ever produced, naming its source", () => {
    const row = judgeVerdictTokens([["session-state", "manual-override-development"]]);
    assert.equal(row[0], false);
    assert.match(row[1], /^session-state carries verdict 'manual-override-development', which is not in the closed vocabulary/);
  });
});

describe("the driver", () => {
  const pass = (): readonly [boolean, string] => [true, ""];
  const fail = (): readonly [boolean, string] => [false, "no"];
  // A refusing gate reads the waivers; a test that hands in its gates hands in those too.
  const waived = new Map<string, string>();

  it("turns a gate that throws into a failed row rather than wedging the close", () => {
    const boom = (): never => {
      throw new Error("boom");
    };
    const rows = runGates(SESSIONS, { waived, gates: [["working_tree_clean", boom, 7]] });
    assert.deepEqual(rows, [
      {
        name: "working_tree_clean",
        passed: false,
        remediation: underRule(7, "gate crashed (Error: boom); failing closed"),
        inapplicable: false,
      },
    ]);
  });

  it("lets --force skip the bookkeeping gates and never the evidence ones", () => {
    const rows = runGates(SESSIONS, {
      waived,
      forced: true,
      gates: [["working_tree_clean", fail, 7], ["verdict_vocabulary", fail, 8]],
    });
    assert.deepEqual(rows.map((row) => [row.name, row.passed]), [
      ["working_tree_clean", true],
      ["verdict_vocabulary", false],
    ]);
    assert.equal(rows[0].remediation, "skipped by --force (bookkeeping gate)");
  });

  it("omits a named gate rather than passing it", () => {
    const rows = runGates(SESSIONS, {
      omit: ["published_when_releasable"],
      gates: [["published_when_releasable", pass, 10], ["verdict_vocabulary", pass, 8]],
    });
    assert.deepEqual(rows.map((row) => row.name), ["verdict_vocabulary"]);
  });

  it("passes a session that changed nothing on its verification and suite, never on its publish", () => {
    // A release session changes nothing by design; what it exists for is the
    // packaging run, so that gate is still asked.
    const rows = runGates(SESSIONS, {
      waived,
      noChange: true,
      gates: [["verification_clean", fail, 3], ["test_run_fresh", fail, 6], ["published_when_releasable", fail, 10]],
    });
    assert.deepEqual(rows.map((row) => [row.name, row.passed]), [
      ["verification_clean", true],
      ["test_run_fresh", true],
      ["published_when_releasable", false],
    ]);
  });

  it("reports a gate over waived evidence as waived, naming the row, and does not refuse", () => {
    const words = "by the operator (exceptions.jsonl row 1): the reviewer could not be reached";
    const rows = runGates(SESSIONS, {
      waived: new Map([["verification_clean", words]]),
      gates: [["verification_clean", () => [false, "no round has verified this tree"], 3], ["test_run_fresh", fail, 6]],
    });
    const [verification, tests] = rows;
    assert.equal(verification!.passed, true);
    assert.equal(verification!.waived, words);
    assert.equal(verification!.remediation, "no round has verified this tree");
    assert.equal(rewindPhaseFor(rows), "run-of-record");
    assert.equal(tests!.passed, false);
    assert.equal(tests!.waived, undefined);
    const shown = renderGateRow(verification!);
    assert.ok(shown.startsWith(`${GATE_WAIVED_MARK} verification_clean`), shown);
    assert.ok(!shown.includes(GATE_PASS_MARK));
    assert.match(shown, /waived -- by the operator \(exceptions\.jsonl row 1\)/);
  });

  it("marks an inapplicable row as such and not as a pass", () => {
    const skip = (): readonly [boolean, string, boolean] => [true, "nothing measured", true];
    const [row] = runGates(SESSIONS, { gates: [["test_run_fresh", skip, 6]] });
    assert.equal(row.inapplicable, true);
  });

  it("keeps the evidence gates to exactly the three that read the record", () => {
    // --force bypasses bookkeeping, never evidence.
    assert.deepEqual(
      [...EVIDENCE_GATES].sort(),
      ["published_when_releasable", "verdict_vocabulary", "verification_clean"],
    );
  });

  it("runs the six in the order the close prints them", () => {
    assert.deepEqual(GATE_CHECKS.map(([name]) => name), [
      "verification_clean",
      "working_tree_clean",
      "pushed_to_remote",
      "test_run_fresh",
      "published_when_releasable",
      "verdict_vocabulary",
    ]);
  });
});

describe("which phase makes a gate's evidence", () => {
  it("names only gates that exist, and leaves the ones no phase can remake unmapped", () => {
    // The map is what lets a refused publish send the run back to the phase
    // that makes the evidence it was refused on, instead of handing the
    // operator verify, both suites, test-evidence record, the commit and the
    // push -- which is what session 137's recovery actually cost. A rule
    // keyed to a gate name drifts the moment a gate is renamed, exactly as
    // the selection map did, so it is held to the registry.
    const registered = new Set(GATE_CHECKS.map(([name]) => name));
    for (const name of GATE_EVIDENCE_PHASE.keys()) {
      assert.ok(registered.has(name), `${name} is mapped to a phase and is not a gate`);
    }
    // The unmapped ones are unmapped deliberately: a verdict's vocabulary is
    // the verifier's, and a publication is about what landed rather than
    // about evidence a phase remakes. A publish refused on any of them
    // stops.
    const unmapped = [...registered].filter((name) => !GATE_EVIDENCE_PHASE.has(name));
    assert.deepEqual(unmapped.sort(), [
      "published_when_releasable",
      "verdict_vocabulary",
    ]);
  });
});

describe("the gate row every screen shows", () => {
  const row = (over: Partial<GateResult> = {}): GateResult => ({
    name: "working_tree_clean",
    passed: true,
    remediation: "",
    inapplicable: false,
    ...over,
  });

  it("marks a pass, marks a failure, and says (N/A) for a gate that judged nothing", () => {
    // The close and the packaging run each spelled their own marks -- `-
    // <name>  PASS` against `[PASS] <name>` -- under a comment in the second
    // one claiming they were already the same three marks. That they now
    // agree is not asserted by rendering the same row twice, which would
    // prove nothing; it is true because there is one function and neither
    // caller spells a mark. What IS asserted is what that function says.
    assert.equal(renderGateRow(row()), `${GATE_PASS_MARK} working_tree_clean`);
    assert.equal(
      renderGateRow(row({ passed: false, remediation: "run: git push" })),
      `${GATE_FAIL_MARK} working_tree_clean  run: git push`,
    );
    // A gate that judged nothing wears neither mark: the sample closed two
    // sessions behind nine ticks with no test run because the one that
    // judged nothing looked like the eight that judged.
    const judgedNothing = renderGateRow(row({ inapplicable: true, remediation: "no manifest" }));
    assert.ok(judgedNothing.endsWith(`working_tree_clean ${GATE_NOT_APPLICABLE}`), judgedNothing);
    assert.ok(!judgedNothing.includes(GATE_PASS_MARK), judgedNothing);
    assert.ok(!judgedNothing.includes(GATE_FAIL_MARK), judgedNothing);
  });

  it("drops the explanation for a non-event and keeps the one for an act", () => {
    // A gate that could not see its own precondition is saying "not
    // applicable"; WHY it could not is the longest text on the busiest
    // screen and it explains something that did not happen.
    assert.ok(!renderGateRow(row({ inapplicable: true, remediation: "no impact plan on the record" })).includes("plan"));
    // A remediation on a gate that DID judge is kept. On a failure it is the
    // operator's next action; on a pass it appears only under `--force`,
    // where it is the forensic note saying a bookkeeping gate was stepped
    // over -- and losing that would be losing the record of a force.
    assert.ok(
      renderGateRow(row({ remediation: "skipped by --force (bookkeeping gate)" })).includes("--force"),
    );
  });
});

describe("a session that changed nothing: the judge over its facts", () => {
  const HEAD = "a".repeat(40);
  const facts = (overrides: Partial<NoChangeFacts>): NoChangeFacts => ({
    rounds: 0,
    planHead: HEAD,
    committed: [],
    empty: true,
    ...overrides,
  });

  it("holds only with no round, no work committed since the plan, and an empty tree", () => {
    assert.equal(judgeNoChange(facts({})), true);
    // A round means something was reviewed.
    assert.equal(judgeNoChange(facts({ rounds: 1 })), false);
    assert.equal(judgeNoChange(facts({ rounds: null })), false);
    // Work was committed, or what was committed could not be read; no recorded commit, nothing to compare.
    assert.equal(judgeNoChange(facts({ committed: ["src/a.ts"] })), false);
    assert.equal(judgeNoChange(facts({ committed: null })), false);
    assert.equal(judgeNoChange(facts({ planHead: null })), false);
    // A tree that differs from HEAD is a change about to be made.
    assert.equal(judgeNoChange(facts({ empty: false })), false);
  });

  it("is still true after a commit of the framework's own record files, and of nothing else", () => {
    const { repo, sessionsDir, restore } = makeAnsweredSandbox();
    try {
      registerSessionStart(sessionsDir, 1, { engine: "claude-code", provider: "anthropic" });
      writeRun(repo, 1, {
        schema_version: 1,
        session_number: 1,
        engine: "claude-code",
        phase: "publish",
        seq: 0,
        invocations: 0,
        max_invocations: 9,
        accepted_steps: [],
        baseline_tree: null,
        plan_head: HEAD,
        stop: null,
        started_at: "2026-12-24T12:00:00-05:00",
        updated_at: "2026-12-24T12:00:00-05:00",
      });
      const after = (log: Answer, ancestry: Answer = { code: 0 }): boolean => {
        cleanRepoAnswers(repo, [
          [["merge-base", "--is-ancestor", HEAD, "HEAD"], ancestry],
          [["log"], log],
        ]);
        return sessionChangedNothing(sessionsDir);
      };
      const records = "docs/sessions/sessions.json\0docs/sessions/activity-log.json\0docs/transcripts/session-001.html\0";
      assert.equal(after({ stdout: "" }), true);
      assert.equal(after({ stdout: records }), true);
      assert.equal(after({ stdout: `${records}src/a.ts\0` }), false);
      // The plan is a person's file, not one the framework writes.
      assert.equal(after({ stdout: "docs/sessions/session-plan.md\0" }), false);
      assert.equal(after({ code: 128, stderr: "fatal: bad object" }), false);
      assert.equal(after({ stdout: records }, { code: 1 }), false);
      // One sent commits to review has them to review, though it changes nothing.
      const statePath = join(sessionsDir, "sessions.json");
      const state = JSON.parse(readFileSync(statePath, "utf8")) as Record<string, unknown>;
      const decision = { choice: "insert", by: "Pat", at: "t", session: 1 };
      state["outsideCommits"] = { lookedAt: "c", commits: [{ commit: "c", by: "Lee", at: "t", subject: "s", files: ["src/a.ts"], decision }] };
      writeFileSync(statePath, JSON.stringify(state), "utf8");
      cleanRepoAnswers(repo, [[["rev-parse", "--verify", "-q", "c^"], { stdout: "b" }]]);
      assert.equal(sessionChangedNothing(sessionsDir), false);
    } finally {
      restore();
    }
  });

  it("addsNothing: an uncommitted session-plan.md is a change, by the close's rule", () => {
    const tree = (porcelain: string) =>
      addsNothing(judgeWorktree({ root: "/r", porcelain, error: "", setRel: SESSIONS }, SESSIONS));
    assert.equal(tree(" M docs/sessions/session-plan.md\n"), false);
    assert.equal(tree(" M docs/sessions/sessions.json\n"), true);
    assert.equal(addsNothing({ paths: [], error: "git status failed: boom" }), false);
  });
});

describe("a waived release the Marketplace did not serve", () => {
  it("covers the publication gate, naming the person's row", () => {
    const { sessionsDir, repo, restore } = makeAnsweredSandbox({});
    try {
      registerSessionStart(sessionsDir, 1, { engine: "claude-code", provider: "anthropic" });
      appendException(repo, 1, {
        schema_version: 1,
        session_number: 1,
        stop: { kind: "unserved", code: null, step_id: null, reason: "pub.studio is not served", at: "2026-12-03T12:00:00-05:00" },
        reason: "the Marketplace is down; the tag is out",
        by: "the operator",
        recorded_at: "2026-12-03T12:05:00-05:00",
        commit: "a".repeat(40),
        tree: snapshotWorktreeTree(repo),
      });
      assert.match(waivedGates(sessionsDir).get("published_when_releasable") ?? "", /the Marketplace is down/);
    } finally {
      restore();
    }
  });
});
