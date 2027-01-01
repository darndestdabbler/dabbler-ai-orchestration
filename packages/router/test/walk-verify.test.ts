// One repository, walked through the verification loop over scripted
// responses. Session 1 is the loop entire: a round that finds a Major, a dispute filed from the record, the fix at the
// cited site, and the second round that presents the rebuttal, verifies,
// and stamps the session. The two ways a dispute is judged -- UPHOLD keeping
// a finding, OVERRULE clearing one -- are walked in sessions 2 and 3 of the
// same repository and plan, and a session that uses its rounds up in 7 and 8. Beside them: the
// approved plan's envelope over a real change set. Every model
// answer is a file; every milestone stops the walk when it fails.
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, type TestContext } from "node:test";
import { stringify as stringifyYaml } from "yaml";

import { approvePlan, compareToEnvelope, needsAmendment, newPlan, writePlan } from "../src/approvedPlan.ts";
import { testEvidenceVerb } from "../src/cli/testEvidence.ts";
import { CONFIG_ENV_VAR } from "../src/config.ts";
import { EXIT_BLOCKING, EXIT_CALL_FAILED, EXIT_UNAVAILABLE } from "../src/contracts/exitCodes.ts";
import { assembleEvidence } from "../src/facts.ts";
import { checkVerificationClean } from "../src/gates.ts";
import { snapshotWorktreeTree } from "../src/journal.ts";
import { appendRound, readDisputes, readJudgments, readRounds } from "../src/ledger.ts";
import { readSessionState } from "../src/progress.ts";
import { resetForTests } from "../src/route.ts";
import { resetForTests as resetRuntimeMode } from "../src/runtimeMode.ts";
import { EXIT_OK, EXIT_USAGE } from "../src/session.ts";
import { readRecords, recordRun, type SuiteSpec } from "../src/testEvidence.ts";
import { recordDispute, runAdjudication } from "../src/verify/disputes.ts";
import { splitDisputes } from "../src/verify/prompts.ts";
import { runRound } from "../src/verify/rounds.ts";
import { setHttpSource } from "../src/transports/api.ts";
import { flipStateToClosed, registerSessionStart } from "../src/writers.ts";
import { makeConfig, routeAnswers, seedApiCatalog, setProviderKeys, tempDir, type RoutedCall } from "./support/answers.ts";
import { git, gitOut, makeRepo, writeFiles } from "./support/repo.ts";

let broken: string | null = null;
function milestone(name: string, body: () => void | Promise<void>): void {
  it(name, async (t: TestContext) => {
    if (broken !== null) {
      t.skip(`not reached: '${broken}' failed first`);
      return;
    }
    try {
      await body();
    } catch (error) {
      broken = name;
      throw error;
    }
  });
}

/** Everything a verb printed, so a refusal can be read rather than inferred. */
async function captured(run: () => Promise<number> | number): Promise<{ code: number; out: string; err: string }> {
  const out: string[] = [];
  const err: string[] = [];
  const stdoutWrite = process.stdout.write.bind(process.stdout);
  const stderrWrite = process.stderr.write.bind(process.stderr);
  process.stdout.write = ((chunk: unknown) => { out.push(String(chunk)); return true; }) as typeof process.stdout.write;
  process.stderr.write = ((chunk: unknown) => { err.push(String(chunk)); return true; }) as typeof process.stderr.write;
  try {
    return { code: await run(), out: out.join(""), err: err.join("") };
  } finally {
    process.stdout.write = stdoutWrite;
    process.stderr.write = stderrWrite;
  }
}

const TESTING = {
  suites: [{ name: "unit", command: "python -m pytest", expensive: true, covers: ["src/", "tests/"], test_roots: ["tests"], test_glob: "test_*.py", test_name: "test_{name}.py" }],
  selection: { smoke: ["tests/test_widget.py"] },
};
const UNIT: SuiteSpec = { name: "unit", command: "python -m pytest", covers: ["src/", "tests/"], expensive: true, runsWhole: false };
const RED = "============ FAILURES ============\nsrc/widget.py:2: in widget\nE   assert 2 == 1\nFAILED tests/test_widget.py::test_widget - assert 2 == 1\n";
const ISSUE = "ISSUES FOUND\n\nIssue 1: the widget returns the wrong number.\nSeverity: Major\nEvidence paths: src/widget.py\n";
// An answer that grades the change AND asks for a file it may not have.
// `runner.js` exists in the fixture and is outside the round's scope, so
// the refusal is the boundary rather than the filesystem.
const ASKS =
  "VERIFIED\n\nI would have liked the runner as well, but what I was shown is enough.\n\n" +
  "```file-request\nrunner.js\n```\n\nNothing here blocks.\n";
const TARGETED = { stage: "preverify-targeted", durationSeconds: 1, command: "python -m pytest tests/test_widget.py", policy: "targeted" };

const repo = makeRepo(
  {
    "docs/sessions/session-plan.md":
      "### Session 1 of 6: The widget\n1. Register.\n2. Make `widget()` return 2.\n3. Verify; close.\n\n" +
      "### Session 2 of 6: Again\n1. Register.\n2. Polish.\n\n### Session 3 of 6: Once more\n1. Register.\n2. Finish.\n\n" +
      "### Session 4 of 6: The reviewer asks\n1. Register.\n2. Change the widget.\n\n" +
      "### Session 5 of 6: And asks with nothing granted\n1. Register.\n2. Change it again.\n\n" +
      "### Session 6 of 6: And is given what it asked for\n1. Register.\n2. Change it once more.\n",
    "dabbler.yaml": "schema_version: 1\n",
    "src/widget.py": "def widget():\n    return 1\n",
    // The plan's step asks for 2; the session's first attempt returns 3,
    // which is the defect the round finds, and the fix returns 2.
    "tests/test_widget.py": "from src.widget import widget\n\n\ndef test_widget():\n    assert widget() == 2\n",
    "legacy/Legacy.csproj": "<Project ToolsVersion=\"15.0\"><PropertyGroup><TargetFrameworkVersion>v4.5.1</TargetFrameworkVersion></PropertyGroup></Project>\n",
    "runner.js": `process.stdout.write(${JSON.stringify(RED)});\nprocess.exit(1);\n`,
    ".gitignore": ".dabbler/\n",
  },
  { origin: true },
);
const sessionsDir = join(repo, "docs", "sessions");
const responses = tempDir("responses-");
const config = makeConfig({ transports: { offline: { responses_dir: responses } }, transport: { profile: "offline" }, testing: TESTING });

function script(...bodies: string[]): void {
  bodies.forEach((body, index) => writeFileSync(join(responses, `${String(index + 1).padStart(2, "0")}.md`), body, "utf8"));
}

/**
 * Further answers, placed where the cursor will next look.
 *
 * `script` writes from 01 and the cursor never rewinds, so a milestone that
 * needs answers after earlier ones have been served appends rather than
 * re-scripts -- otherwise it would overwrite responses already consumed and
 * still be served nothing.
 */
function queue(...bodies: string[]): void {
  const served = dispatches();
  bodies.forEach((body, index) =>
    writeFileSync(join(responses, `${String(served + index + 1).padStart(2, "0")}.md`), body, "utf8"),
  );
}

/** How many scripted responses have been served: the honest count of dispatches. */
function dispatches(): number {
  return Number(readFileSync(join(responses, ".cursor"), "utf8").trim());
}

/** The config on disk, so a milestone can change one setting between rounds. */
function reconfigure(overrides: Record<string, unknown>): void {
  writeFileSync(
    process.env[CONFIG_ENV_VAR] as string,
    stringifyYaml({ ...config, ...overrides }),
    "utf8",
  );
  resetForTests();
}

/** The agency block of a session's last round. */
function agencyOf(session: number): Record<string, unknown> {
  const rows = readRounds(repo, session);
  return (rows[rows.length - 1] as Record<string, unknown>)["agency"] as Record<string, unknown>;
}

async function adjudicate(judgment: string): Promise<{ code: number; out: string; err: string }> {
  // The auxiliary reviewer is a third provider: it cannot be the offline one,
  // so its one answer comes through the route seam.
  const restore = routeAnswers([["google", judgment]]);
  try {
    return await captured(() => runAdjudication(sessionsDir));
  } finally {
    restore();
  }
}

const verdictOf = (session: number): unknown =>
  ((readSessionState(sessionsDir)?.["sessions"] as Record<string, unknown>[])[session - 1] ?? {})["verificationVerdict"];

function widget(returns: number): void {
  writeFileSync(join(repo, "src", "widget.py"), `def widget():\n    return ${returns}\n`, "utf8");
}

describe("a repository walked through the verification loop", () => {
  milestone("the router is pointed at scripted responses and session 1 is registered with its work changed", () => {
    // The reviewer's answers in dispatch order: session 1's two rounds, then
    // one round each for the two adjudication sessions.
    script(ISSUE, "VERIFIED\n\nThe fix is right and the rebuttal was answered.\n", ISSUE, ISSUE, ASKS, ASKS);
    process.env[CONFIG_ENV_VAR] = join(tempDir("config-"), "router-config.yaml");
    writeFileSync(process.env[CONFIG_ENV_VAR], stringifyYaml(config), "utf8");
    setProviderKeys();
    resetForTests();
    resetRuntimeMode();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code", provider: "anthropic" });
    widget(3);
    assert.equal(readSessionState(sessionsDir)?.["currentSession"], 1);
  });

  milestone("round 1 finds a Major, blocks, and records the finding with its evidence and the raw answer", async () => {
    const reviewed = snapshotWorktreeTree(repo);
    const { code, out } = await captured(() => runRound(sessionsDir));
    assert.equal(code, EXIT_BLOCKING, out);
    assert.match(out, /1 blocking finding\(s\)/);
    const [row] = readRounds(repo, 1);
    assert.equal(row["blocking"], true);
    assert.equal(row["phase"], "full");
    assert.equal(row["completion_tree"], reviewed);
    assert.equal(row["reviewer_provider"], "offline");
    const [finding] = row["findings"] as Record<string, unknown>[];
    assert.equal(finding["severity"], "major");
    assert.deepEqual(finding["evidencePaths"], ["src/widget.py"]);
    assert.ok(readFileSync(join(repo, ".dabbler", "runs", "s1", "round-1-verifier-output.md"), "utf8").includes("wrong number"));
    assert.equal(verdictOf(1), null);
  });

  milestone("a dispute argues from the record: prose alone is refused, a bad index lists the findings, a cited one is filed once", async () => {
    let handedBack = "";
    const prose = await captured(() => {
      const outcome = recordDispute(sessionsDir, { roundNumber: 1, findingIndex: 0, grounds: "I disagree", evidence: [] });
      handedBack = outcome.refusal;
      return outcome.exit;
    });
    assert.equal(prose.code, EXIT_USAGE);
    assert.match(prose.err, /prose-only disputes are refused/);
    // The refusal travels beside the exit, and it is the same refusal: the
    // driver files the engine's disputes, and an exit code on its own put
    // `refused (exit 2)` on the record while the sentence that refused it
    // went to a stream nothing kept.
    assert.equal(handedBack, prose.err.replace(/\r\n/g, "\n").trim());
    const wrong = await captured(() => recordDispute(sessionsDir, { roundNumber: 1, findingIndex: 7, grounds: "g", evidence: ["src/widget.py"] }).exit);
    assert.match(wrong.err, /Its findings, by 0-based index:/);
    const filed = await captured(() => recordDispute(sessionsDir, { roundNumber: 1, findingIndex: 0, grounds: "the test covers it", evidence: ["src/widget.py"] }).exit);
    assert.equal(filed.code, EXIT_OK, filed.err);
    assert.equal(readDisputes(repo, 1).length, 1);
    assert.equal(readDisputes(repo, 1)[0]["filed_after_round"], 1);
    let refusedTwice = false;
    try {
      const again = await captured(() => recordDispute(sessionsDir, { roundNumber: 1, findingIndex: 0, grounds: "again", evidence: ["src/widget.py"] }).exit);
      refusedTwice = again.code !== EXIT_OK;
    } catch {
      refusedTwice = true;
    }
    assert.equal(refusedTwice, true, "a finding is disputed at most once");
  });

  milestone("the fix changes the cited site to the value the test expects, and round 2 presents the rebuttal, verifies against round 1's tree, and stamps the session", async () => {
    widget(2);
    assert.match(readFileSync(join(repo, "tests", "test_widget.py"), "utf8"), /widget\(\) == 2/);
    const { code, out } = await captured(() => runRound(sessionsDir));
    assert.equal(code, EXIT_OK, out);
    assert.match(out, /round 2 — VERIFIED/);
    const rounds = readRounds(repo, 1);
    assert.equal(rounds.length, 2);
    assert.equal(rounds[1]["phase"], "full");
    assert.equal(rounds[1]["previous_tree"], rounds[0]["completion_tree"]);
    assert.equal(rounds[1]["blocking"], false);
    // The dispute was presented by round 2 and is settled by it.
    const { pending, settled } = splitDisputes(rounds, readDisputes(repo, 1));
    assert.equal(pending.size, 0);
    assert.equal(settled.get("1:0"), 2);
    assert.equal(verdictOf(1), "VERIFIED");
  });

  /** The cards on a session's own row, which is where a person decides them. */
  const cardsOf = (session: number): Record<string, unknown>[] =>
    (((readSessionState(sessionsDir)?.["sessions"] as Record<string, unknown>[])[session - 1] ?? {})["cards"] as Record<string, unknown>[] | undefined) ?? [];
  const disputeJudged = async (grounds: string, answer: string): Promise<{ code: number; out: string; err: string }> => {
    const filed = await captured(() =>
      recordDispute(sessionsDir, { roundNumber: 1, findingIndex: 0, grounds, evidence: ["tests/test_widget.py"], judgmentRequested: true }).exit,
    );
    assert.equal(filed.code, EXIT_OK, filed.err);
    return adjudicate(answer);
  };

  milestone("session 2: UPHOLD keeps a disputed Major, and with no round left the finding is a card that carries the judgment", async () => {
    flipStateToClosed(sessionsDir, { verdict: "VERIFIED" });
    registerSessionStart(sessionsDir, 2, { engine: "claude-code", provider: "anthropic" });
    reconfigure({ verification: { settings: { max_rounds: 1 } } });
    widget(4);
    recordRun(sessionsDir, UNIT, "passed", { ...TARGETED, sessionNumber: 2 });
    assert.equal((await captured(() => runRound(sessionsDir))).code, EXIT_BLOCKING);
    const judged = await disputeJudged("the test proves it", "Dispute 1: UPHOLD — the widget still returns the wrong number and the cite shows it\n");
    assert.equal(judged.code, EXIT_OK, judged.err);
    assert.deepEqual(readJudgments(repo, 2).map((row) => row["outcome"]), ["UPHELD"]);
    assert.equal(readRounds(repo, 2).length, 1, "a judgment is not a round");

    const before = dispatches();
    const held = await captured(() => runRound(sessionsDir));
    assert.equal(held.code, EXIT_OK, held.err);
    assert.equal(dispatches(), before, "nothing is asked of a reviewer once the rounds are used");
    assert.equal(readRounds(repo, 2).at(-1)!["type"], "held");
    assert.equal(verdictOf(2), "LEFT_TO_A_PERSON");
    assert.equal(cardsOf(2).length, 1);
    assert.match(JSON.stringify(cardsOf(2)[0]), /still returns the wrong number and the cite shows it/);
  });

  milestone("session 3: the same dispute, OVERRULED by the adjudicator, clears the finding and verifies the session", async () => {
    flipStateToClosed(sessionsDir, { verdict: "LEFT_TO_A_PERSON" });
    registerSessionStart(sessionsDir, 3, { engine: "claude-code", provider: "anthropic" });
    widget(5);
    recordRun(sessionsDir, UNIT, "passed", { ...TARGETED, sessionNumber: 3 });
    assert.equal((await captured(() => runRound(sessionsDir))).code, EXIT_BLOCKING);
    const judged = await disputeJudged("the test proves it", "Dispute 1: OVERRULE — the cited test proves the widget right\n");
    assert.equal(judged.code, EXIT_OK, judged.out + judged.err);
    assert.deepEqual(readJudgments(repo, 3).map((row) => row["outcome"]), ["OVERRULED"]);
    assert.equal(readRounds(repo, 3).at(-1)!["blocking"], false);
    assert.equal(verdictOf(3), "VERIFIED");
    assert.deepEqual(cardsOf(3), []);
  });

  milestone("session 4: the setting is on, the reviewer asks for a file outside its scope, and the refusal is on the record while its verdict still stands", async () => {
    // The one exposure this surface has: the block is parsed on every
    // round, so the case that matters is the one where the answer asks for
    // something it may not have. Nothing is delivered, so nothing is worth
    // a second turn -- the answer that carried the request is the verdict.
    flipStateToClosed(sessionsDir, { verdict: "VERIFIED" });
    registerSessionStart(sessionsDir, 4, { engine: "claude-code", provider: "anthropic" });
    widget(6);
    recordRun(sessionsDir, UNIT, "passed", { ...TARGETED, sessionNumber: 4 });
    reconfigure({ verification: { settings: { api_file_requests: true } } });
    const before = dispatches();

    const { code, out } = await captured(() => runRound(sessionsDir));
    assert.equal(code, EXIT_OK, out);
    assert.equal(dispatches() - before, 1, "a refused request buys no further turn");

    const agency = agencyOf(4);
    // Offered the read and given nothing by it: this round saw the evidence
    // bundle and no more, which is what a blind round sees, so `mode` says
    // so. `operations_granted` is where the offer it declined is recorded.
    assert.equal(agency["mode"], "none");
    assert.deepEqual(agency["operations_granted"], ["read"]);
    assert.match(String(agency["reason"]), /nothing that could be delivered/);
    const [operation] = agency["operations"] as Record<string, unknown>[];
    // `runner.js` is on disk and is still not opened: the boundary is the
    // scope, not the filesystem.
    assert.deepEqual([operation?.["kind"], operation?.["target"], operation?.["in_scope"]], ["read", "runner.js", false]);
    assert.match(String(operation?.["detail"]), /outside the scope/);
    assert.equal(agency["out_of_scope"], 1);
    assert.equal(verdictOf(4), "VERIFIED");
  });

  milestone("session 5: with the setting off the same block is recorded, refused for want of a granted read, and ignored", async () => {
    flipStateToClosed(sessionsDir, { verdict: "VERIFIED" });
    registerSessionStart(sessionsDir, 5, { engine: "claude-code", provider: "anthropic" });
    widget(7);
    recordRun(sessionsDir, UNIT, "passed", { ...TARGETED, sessionNumber: 5 });
    reconfigure({});
    const before = dispatches();

    const { code, out } = await captured(() => runRound(sessionsDir));
    assert.equal(code, EXIT_OK, out);
    assert.equal(dispatches() - before, 1, "the round is one turn, as every round is today");

    const agency = agencyOf(5);
    // Nothing was granted, so nothing changed about what this round could
    // see -- and the ask is on the record all the same, because a request
    // that vanishes silently looks like one that was never made.
    assert.equal(agency["mode"], "none");
    assert.deepEqual(agency["operations_granted"], []);
    const [operation] = agency["operations"] as Record<string, unknown>[];
    assert.match(String(operation?.["detail"]), /granted no read operation/);
    assert.equal(verdictOf(5), "VERIFIED");
  });

  milestone("session 6: with the setting on and an in-scope request, `runRound` delivers the file on a second turn and records the round as one that looked", async () => {
    // The whole wiring, driven by `runRound` and not by a hand-built grant:
    // the setting is read from the config on disk, the follow-up is the
    // round's own, and the wire is what says how many turns there were and
    // what the second one carried. The API transport is used here rather
    // than the offline one because only the wire can show the request.
    flipStateToClosed(sessionsDir, { verdict: "VERIFIED" });
    registerSessionStart(sessionsDir, 6, { engine: "claude-code", provider: "anthropic" });
    // Three trailing newlines, so what arrives proves nothing was trimmed.
    writeFileSync(join(repo, "src", "widget.py"), "def widget():\n    return 8\n\n\n", "utf8");
    recordRun(sessionsDir, UNIT, "passed", { ...TARGETED, sessionNumber: 6 });
    // A maintained repository whose target moved, and a required lint that
    // could only fail: neither refuses the round, and the lint is not run.
    writeFileSync(join(repo, "legacy", "Legacy.csproj"), "<Project ToolsVersion=\"15.0\"><PropertyGroup><TargetFrameworkVersion>v4.8</TargetFrameworkVersion></PropertyGroup></Project>\n", "utf8");
    reconfigure({
      posture: "maintenance",
      testing: {
        ...TESTING,
        controls: [{ kind: "lint", command: "node -e \"require('fs').writeFileSync('linted','');process.exit(1)\"", required: true }],
      },
      transport: { profile: "api" },
      verification: { settings: { api_file_requests: true } },
    });
    // The direct-API ladder is this machine's catalog, so a walk that
    // dispatches over the wire has to say what its vendors listed.
    seedApiCatalog(config);

    const bodies: Array<Record<string, unknown>> = [];
    const restoreHttp = setHttpSource((_url, init) => {
      bodies.push(JSON.parse(String(init.body ?? "{}")) as Record<string, unknown>);
      const first = bodies.length === 1;
      return Promise.resolve(
        new Response(
          JSON.stringify({
            output_text: first
              ? "Show me the source before I grade it.\n\n```file-request\nsrc/widget.py\n```\n"
              : "VERIFIED\n\nThe source says what the change claims. Nothing blocks.\n",
            usage: { input_tokens: 100, output_tokens: 120 },
            status: "completed",
            model: "o-gpt",
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );
    });
    let code: number;
    let out: string;
    try {
      ({ code, out } = await captured(() => runRound(sessionsDir)));
    } finally {
      restoreHttp();
    }

    assert.equal(code, EXIT_OK, out);
    assert.equal(bodies.length, 2, "the delivered request bought exactly one further turn");
    assert.equal(existsSync(join(repo, "linted")), false, "no declared command runs before a round");
    const brief = String(bodies[0]?.["input"] ?? "");
    assert.match(brief, /#### The build contract[^]*The comparison: \*\*fail\*\*[^]*v4\.5\.1[^]*v4\.8/);
    const second = String(bodies[1]?.["input"] ?? "");
    // The contents as they are: three trailing newlines, none trimmed, and
    // no fourth added because the file already ends in one.
    assert.ok(second.includes("def widget():\n    return 8\n\n\n```"), second.slice(-400));
    assert.match(second, /Show me the source before I grade it/, "its own first answer travelled too");

    const agency = agencyOf(6);
    assert.equal(agency["mode"], "tools");
    assert.equal(agency["reads"], 1);
    const [operation] = agency["operations"] as Record<string, unknown>[];
    assert.deepEqual(
      [operation?.["kind"], operation?.["target"], operation?.["in_scope"], operation?.["fidelity"]],
      ["read", "src/widget.py", true, "verbatim"],
    );
    assert.equal(verdictOf(6), "VERIFIED");
  });

  milestone("the declared lint is run and recorded by the run of record's own verb, green and red, its output kept", async () => {
    const lint = (exit: number): void =>
      reconfigure({
        // The trailing words are what a test-output reader is chosen by, so the run keeps a log.
        testing: { ...TESTING, controls: [{ kind: "lint", command: `node -e "process.exit(${exit})" dotnet test`, required: true }] },
      });
    // Not captured: the run waits on a real process, and what the test runner
    // reports in that time would be captured with it and lost.
    const run = () => testEvidenceVerb(["run", "--sessions-dir", sessionsDir, "--suite", "control:lint", "--stage", "final-full"]);
    lint(0);
    assert.equal(await run(), EXIT_OK);
    lint(1);
    assert.equal(await run(), 1);
    assert.deepEqual(
      readRecords(repo).filter((row) => row.suite === "control:lint").map((row) => [row.stage, row.outcome, row.sessionNumber]),
      [["final-full", "passed", 6], ["final-full", "failed", 6]],
    );
    assert.ok(existsSync(join(repo, ".dabbler", "test-output", "control_lint-final-full.log")));
  });

  milestone("session 7: work that changes after the last round passed it is a card, never a silent pass and never another round", async () => {
    // Session 137, 2026-09-09: a repair made after the last round landed
    // unread, under an ending no verb could move past.
    flipStateToClosed(sessionsDir, { verdict: "VERIFIED" });
    registerSessionStart(sessionsDir, 7, { engine: "claude-code", provider: "anthropic" });
    reconfigure({ verification: { settings: { max_rounds: 2 } } });
    queue(ISSUE, "VERIFIED\n\nThe fix answers the finding.\n");
    widget(9);
    recordRun(sessionsDir, UNIT, "passed", { ...TARGETED, sessionNumber: 7 });
    assert.equal((await captured(() => runRound(sessionsDir))).code, EXIT_BLOCKING);
    widget(2);
    recordRun(sessionsDir, UNIT, "passed", { ...TARGETED, sessionNumber: 7 });
    assert.equal((await captured(() => runRound(sessionsDir))).code, EXIT_OK);
    assert.equal(verdictOf(7), "VERIFIED");
    assert.ok(checkVerificationClean(sessionsDir)[0], "the tree it reviewed closes");

    widget(3);
    recordRun(sessionsDir, UNIT, "passed", { ...TARGETED, sessionNumber: 7 });
    const [clean, why] = checkVerificationClean(sessionsDir);
    assert.equal(clean, false);
    assert.match(why, /the working tree changed after verification round 2/);
    const held = await captured(() => runRound(sessionsDir));
    assert.equal(held.code, EXIT_OK, held.err);
    assert.equal(verdictOf(7), "LEFT_TO_A_PERSON");
    assert.deepEqual(cardsOf(7).map((card) => card["where"]), [["src/widget.py"]]);
    const [passes, says] = checkVerificationClean(sessionsDir);
    assert.ok(passes, says);
    assert.match(says, /This is not a pass/);
  });

  milestone("session 8: three rounds by default; a third that still blocks leaves its finding on one card, and no fourth opens", async () => {
    flipStateToClosed(sessionsDir, { verdict: "LEFT_TO_A_PERSON" });
    registerSessionStart(sessionsDir, 8, { engine: "claude-code", provider: "anthropic" });
    reconfigure({});
    queue(ISSUE, ISSUE, ISSUE);
    for (const returns of [5, 6, 7]) {
      widget(returns);
      recordRun(sessionsDir, UNIT, "passed", { ...TARGETED, sessionNumber: 8 });
      assert.equal((await captured(() => runRound(sessionsDir))).code, EXIT_BLOCKING);
    }
    const before = dispatches();
    const held = await captured(() => runRound(sessionsDir));
    assert.equal(held.code, EXIT_OK, held.err);
    assert.deepEqual(readRounds(repo, 8).map((row) => row["type"] ?? "round"), ["round", "round", "round", "held"]);
    assert.equal(cardsOf(8).length, 1);
    assert.match(String(cardsOf(8)[0]!["question"]), /the widget returns the wrong number/);
    // Asked again, it writes nothing more.
    const again = await captured(() => runRound(sessionsDir));
    assert.equal(again.code, EXIT_USAGE, again.out);
    assert.equal(readRounds(repo, 8).length, 4);
    assert.equal(dispatches(), before);
  });

  milestone("session 9: an empty reply is asked for again, and twice is a stop with no round and no finding; the next answer is round 1, over the whole diff", async () => {
    flipStateToClosed(sessionsDir, { verdict: "VERIFIED" });
    registerSessionStart(sessionsDir, 9, { engine: "claude-code", provider: "anthropic" });
    reconfigure({});
    widget(41);
    const calls: RoutedCall[] = [];
    const restore = routeAnswers([["google", ""], ["google", ""], ["google", ""], ["google", "VERIFIED"]], { calls });
    try {
      const nothing = await captured(() => runRound(sessionsDir));
      assert.equal(nothing.code, EXIT_CALL_FAILED);
      assert.match(nothing.err, /the reviewer answered nothing: 'x' was asked for/);
      assert.match(nothing.err, /dabbler configure --reviewer-model/);
      assert.equal(calls.length, 2);
      assert.deepEqual(readRounds(repo, 9), []);

      const reviewed = await captured(() => runRound(sessionsDir));
      assert.equal(reviewed.code, EXIT_OK, reviewed.err);
    } finally {
      restore();
    }
    const rows = readRounds(repo, 9);
    assert.deepEqual(rows.map((row) => [row["round"], row["phase"], row["verdict"]]), [[1, "full", "VERIFIED"]]);
    assert.equal(calls.length, 4);
    assert.match(calls[3]!.content, /return 41/);
  });

  milestone("session 10: every later round carries the whole change since the session's start, a commit between rounds included, after rounds an older router recorded", async () => {
    flipStateToClosed(sessionsDir, { verdict: "VERIFIED" });
    registerSessionStart(sessionsDir, 10, { engine: "claude-code", provider: "anthropic", startCommit: gitOut(repo, "rev-parse", "HEAD") });
    reconfigure({ verification: { settings: { max_rounds: 4 } } });
    widget(51);
    // A round of changes and an empty reply, as older builds wrote them.
    const older = {
      verdict: "ISSUES_FOUND", blocking: true,
      reviewer_model: "gemini-4-argon", reviewer_provider: "google", orchestrator_provider: "anthropic",
      completion_tree: snapshotWorktreeTree(repo), recorded_at: "2026-12-23T01:00:00.000000-05:00", output_tokens: 0,
    };
    appendRound(repo, 10, {
      ...older, round: 1, phase: "full",
      findings: [{ description: "(unparseable verifier response)", severity: "major", category: "unknown", blocking: true, section: "body" }],
    });
    appendRound(repo, 10, {
      ...older, round: 2, phase: "fix-delta", previous_tree: older.completion_tree,
      findings: [{ description: "the setting is missing", severity: "major", blocking: true, section: "body" }],
    });
    const recorded = readRounds(repo, 10);
    writeFiles(repo, { "setting.txt": "the setting, committed between two rounds\n" });
    git(repo, "add", "setting.txt");
    git(repo, "commit", "-q", "-m", "the setting");
    const calls: RoutedCall[] = [];
    const restore = routeAnswers([["google", ISSUE], ["google", "VERIFIED"]], { calls });
    try {
      assert.equal((await captured(() => runRound(sessionsDir))).code, EXIT_BLOCKING);
      writeFiles(repo, { "notes.txt": "the fix\n" });
      const fixed = await captured(() => runRound(sessionsDir));
      assert.equal(fixed.code, EXIT_OK, fixed.err);
    } finally {
      restore();
    }
    for (const { content } of calls) {
      assert.match(content, /return 51/);
      assert.match(content, /the setting, committed between two rounds/);
      assert.match(content, /\[major\] the setting is missing/);
      assert.doesNotMatch(content, /unparseable verifier response/);
    }
    // The last round is shown the finding of the round before it, too.
    assert.match(calls[1]!.content, /\*\*Round 3\*\* — ISSUES_FOUND/);
    const rows = readRounds(repo, 10);
    assert.deepEqual(rows.map((row) => row["phase"]), ["full", "fix-delta", "full", "full"]);
    assert.deepEqual(rows.slice(0, 2), recorded);
  });

  milestone("session 11: a change whose prompt is over the reviewer's window is sent with less code around it, and every changed line", async () => {
    flipStateToClosed(sessionsDir, { verdict: "VERIFIED" });
    // Over the wire, because only the wire shows what was sent.
    reconfigure({
      transport: { profile: "api" },
      provider_defaults: { openai: { max_context_tokens: 200000, max_output_tokens: 32000 } },
    });
    seedApiCatalog(config);
    const plan = join(sessionsDir, "session-plan.md");
    // The instructions around the evidence are what takes the prompt over.
    const asked = "Keep every line of the table. ".repeat(2000);
    writeFileSync(plan, `${readFileSync(plan, "utf8")}\n### Session 11 of 11: The table\n${asked}\n`, "utf8");
    const lines = Array.from({ length: 980 }, (_, index) => `row ${index} `.padEnd(599, "."));
    writeFiles(repo, { "table.txt": `${lines.join("\n")}\n` });
    git(repo, "add", "-A");
    git(repo, "commit", "-q", "-m", "a long table");
    registerSessionStart(sessionsDir, 11, { engine: "claude-code", provider: "anthropic", startCommit: gitOut(repo, "rev-parse", "HEAD") });
    for (let index = 20; index < lines.length; index += 40) lines[index] = `CHANGED ${lines[index]}`;
    writeFiles(repo, { "table.txt": `${lines.join("\n")}\n` });
    // The evidence alone fits the 640,000 characters the whole prompt may be.
    assert.ok(assembleEvidence(repo, "HEAD").length < 640_000);

    const sent: string[] = [];
    const restoreHttp = setHttpSource((_url, init) => {
      sent.push(String((JSON.parse(String(init.body ?? "{}")) as Record<string, unknown>)["input"]));
      return Promise.resolve(
        new Response(
          JSON.stringify({ output_text: "VERIFIED\n\nEvery row that changed is there, and nothing blocks.\n", usage: { input_tokens: 100, output_tokens: 120 }, status: "completed", model: "o-gpt" }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );
    });
    try {
      // Every row changed is too large at any width: a stop, and nothing sent.
      const changed = [...lines];
      writeFiles(repo, { "table.txt": `${lines.map((line) => `CHANGED ${line}`).join("\n")}\n` });
      const stopped = await captured(() => runRound(sessionsDir));
      assert.equal(stopped.code, EXIT_UNAVAILABLE, stopped.err);
      assert.match(stopped.err, /too large for this reviewer.*the prompt is \d{7} characters and may be at most 640000\..*table\.txt.*make the session smaller.*larger window/);
      assert.doesNotMatch(stopped.err, /call failed|service answers/);
      assert.equal(sent.length, 0);
      assert.deepEqual(readRounds(repo, 11), []);

      writeFiles(repo, { "table.txt": `${changed.join("\n")}\n` });
      const { code, err } = await captured(() => runRound(sessionsDir));
      assert.equal(code, EXIT_OK, err);
    } finally {
      restoreHttp();
    }
    assert.equal(sent.length, 1, "a prompt that does not fit is never sent");
    // One rung narrower, the first that fits, with every changed line in it.
    assert.match(sent[0]!, /@@ -\d+,25 \+\d+,25 @@/);
    assert.equal([...sent[0]!.matchAll(/^\+CHANGED row \d+ /gm)].length, 24);
    assert.equal([...sent[0]!.matchAll(/^-row \d+ /gm)].length, 24);
  });

  milestone("the approved plan's envelope is compared against what git says changed: inside, outside, and a dependency change named as its own kind", () => {
    git(repo, "add", "-A");
    git(repo, "commit", "-q", "-m", "work");
    const directory = join(repo, ".dabbler", "runs", "s3");
    writePlan(directory, newPlan(3, "fixture", [{ step_id: "finish", intent: "Finish", file_envelope: ["tests/test_widget.py"], evidence_contract: [{ kind: "deterministic", description: "pytest passes" }] }]));
    const plan = approvePlan(directory);
    // The change set the envelope is compared against: one file inside it,
    // one outside it, and a new dependency file.
    writeFiles(repo, { "tests/test_widget.py": "from src.widget import widget\n\n\ndef test_widget():\n    assert widget() == 1\n", "notes.md": "scratch\n" });
    writeFileSync(join(repo, "pyproject.toml"), "[project]\n", "utf8");
    const comparison = compareToEnvelope(repo, plan, sessionsDir);
    assert.equal(comparison.measured, true);
    assert.deepEqual(comparison.inside, ["tests/test_widget.py"]);
    assert.deepEqual(comparison.outside, [
      { path: "notes.md", reason: "outside-envelope" },
      { path: "pyproject.toml", reason: "new-dependency" },
    ]);
    assert.equal(needsAmendment(comparison), true);
    assert.equal(existsSync(join(repo, ".dabbler", "runs", "s3", "approved-plan.json")), true);
  });
});
