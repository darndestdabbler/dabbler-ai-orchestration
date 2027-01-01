// The atomic land: the judge of whether the tested bytes are the landed
// bytes, from facts alone.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  type LandFacts,
  type OutsideCommit,
  heldBy,
  judgeLandReadiness,
  lookForOutsideCommits,
  openCards,
  openOutsideCommits,
  outsideCommitsBase,
  outsideCommitsAfterRollback,
} from "../src/land.ts";
import { stepChangedPaths } from "../src/drive.ts";
import { accountForOwnCommit } from "../src/writers.ts";
import { gitAnswers, seed, tempDir } from "./support/answers.ts";

const GREEN = { outcome: "passed", treeDigest: "tree-a", surfaceDigest: "surface-a", recordedAt: "2026-09-07T00:00:00Z" };

describe("the land", () => {
  it("refuses a tree that moved after a green run of record, naming the path, and lands the tree the run tested", () => {
    const moved: LandFacts = {
      treeNow: "tree-b",
      suites: [{ name: "persister-unit", latest: GREEN, surfaceNow: "surface-a" }],
      moved: [],
    };
    const refusal = judgeLandReadiness(moved);
    assert.match(refusal?.reason ?? "", /the tree moved after persister-unit's run of record/);
    assert.equal(refusal?.rewindTo, "run-of-record");

    // The same facts with the digest matching: nothing to refuse.
    assert.equal(judgeLandReadiness({ ...moved, treeNow: "tree-a" }), null);
    // A targeted run of record that selected nothing is not red, and lands the tree it was bound to.
    assert.equal(
      judgeLandReadiness({ ...moved, treeNow: "tree-a", suites: [{ name: "persister-unit", latest: { ...GREEN, outcome: "none-selected" }, surfaceNow: "surface-a" }] }),
      null,
    );

    // A red or missing run refuses too, and a stale surface says so.
    assert.match(judgeLandReadiness({ ...moved, treeNow: "tree-a", suites: [{ name: "x", latest: null, surfaceNow: null }] })?.reason ?? "", /x has no run of record/);
    assert.match(
      judgeLandReadiness({ ...moved, treeNow: "tree-a", suites: [{ name: "x", latest: { ...GREEN, surfaceDigest: "old" }, surfaceNow: "new" }] })?.reason ?? "",
      /x is stale/,
    );
  });

  it("refuses a path that moved since the verified tree, naming it, and sends it back to verification; a session record alone does not", () => {
    // The run of record was taken after the path appeared, so its digest matches.
    const facts: LandFacts = {
      treeNow: "tree-a",
      suites: [{ name: "unit", latest: GREEN, surfaceNow: "surface-a" }],
      moved: ["assets/logo.png"],
    };
    const refusal = judgeLandReadiness(facts);
    assert.match(refusal?.reason ?? "", /assets\/logo\.png/);
    assert.equal(refusal?.rewindTo, "verify");

    assert.equal(judgeLandReadiness({ ...facts, moved: ["docs/transcripts/session-001.html"] }), null);
  });

  it("lands a tree that differs from the verified one only by the lifecycle lock", () => {
    const moved = stepChangedPaths(["docs/sessions/.lifecycle.lock"], "docs/sessions");
    const facts: LandFacts = { treeNow: "tree-a", suites: [{ name: "unit", latest: GREEN, surfaceNow: "surface-a" }], moved };
    assert.equal(judgeLandReadiness(facts), null);
  });
});

describe("held work", () => {
  const card = (decision?: Record<string, unknown>) => ({
    id: "s7-r1-f0", question: "q", plan: "", concern: "c", reason: "r", where: [], ...(decision ? { decision } : {}),
  });
  const left = (decision?: Record<string, unknown>) => ({ number: 7, status: "complete", cards: [card(decision)] });
  const sent = { choice: "insert", by: "Pat", at: "2026-12-24", session: 8 };
  const states = (...rows: Record<string, unknown>[]) => openCards(rows).map((item) => item.state);

  it("is held while a card is undecided, and not once a person approved it", () => {
    assert.deepEqual(states(left()), ["undecided"]);
    assert.match(heldBy([left()]) ?? "", /^1 card of session 7 waits for a person's decision$/);
    assert.equal(heldBy([left({ choice: "approve", by: "Pat", at: "2026-12-24" })]), null);
    assert.equal(heldBy([{ number: 7, status: "complete" }]), null);
  });

  it("follows the session a card was sent to: waiting until it passes, and back to the person where it closed without passing", () => {
    const to = (row: Record<string, unknown>) => states(left(sent), { number: 8, ...row });
    assert.deepEqual(to({ status: "not-started" }), ["waiting"]);
    assert.deepEqual(to({ status: "in-progress", verificationVerdict: null }), ["waiting"]);
    // Reviewed is not closed: its tests are still to run. Only its own land counts it as passed.
    const reviewed = [left(sent), { number: 8, status: "in-progress", verificationVerdict: "VERIFIED" }];
    assert.deepEqual(states(...reviewed), ["waiting"]);
    assert.equal(heldBy(reviewed, 8), null);
    assert.notEqual(heldBy([left(sent), { number: 8, status: "in-progress", verificationVerdict: "LEFT_TO_A_PERSON" }], 8), null);
    for (const passed of ["VERIFIED", "REVIEWED_BY_PERSON"]) {
      assert.deepEqual(to({ status: "complete", verificationVerdict: passed }), []);
    }
    assert.deepEqual(to({ status: "complete", verificationVerdict: "LEFT_TO_A_PERSON" }), ["undecided"]);
    assert.deepEqual(to({ status: "cancelled" }), []);
    assert.deepEqual(to({ status: "complete", verificationVerdict: "ISSUES_FOUND" }), ["undecided"]);
    assert.deepEqual(to({ status: "complete", verificationVerdict: null, noChange: true }), ["undecided"]);
  });
});

describe("commits made outside a session", () => {
  const found = (commit: string, decision?: OutsideCommit["decision"]): OutsideCommit => ({
    commit, by: "Pat", at: "2026-12-24T09:00:00-05:00", subject: `Commit ${commit}`, files: ["src/a.ts"], ...(decision ? { decision } : {}),
  });
  const logged = (commit: string, files: string[], trailer = ""): string =>
    `\x1e${commit}\x1fPat\x1f2026-12-24T09:00:00-05:00\x1fCommit ${commit}\x1fCommit ${commit}\n${trailer}\x1f\n\n${files.join("\n")}\n`;
  const LINE = "\nDabbler-Commit: framework\n";
  const look = (log: { code?: number; stdout?: string; stderr?: string }, before: Parameters<typeof lookForOutsideCommits>[2], repo = "/repo", line = "") => {
    const restore = gitAnswers([[(args) => args.includes("log") && args.includes("old..head"), log], [["cat-file", "-e"], {}]]);
    try {
      return lookForOutsideCommits(repo, join(repo, "docs", "sessions", line), before, "head");
    } finally {
      restore();
    }
  };

  it("are those after the mark that change a file outside the sessions root and the records, added to the ones known", () => {
    const stdout = [
      logged("theirs", ["src/a.ts", "docs/sessions/session-plan.md"]),
      logged("close", ["docs/sessions/sessions.json"], LINE),
      logged("plan", ["docs/sessions/session-plan.md"]),
      logged("page", ["docs/transcripts/session-001.html"]),
      logged("merge", []),
      logged("prose", ["docs/notes.md"]),
    ].join("");
    const looked = look({ stdout }, { lookedAt: "old", commits: [found("known")] });
    assert.equal(looked.record.lookedAt, "head");
    assert.deepEqual(looked.record.commits.map((item) => item.commit), ["known", "theirs", "prose"]);
    assert.deepEqual(looked.record.commits[1], { ...found("theirs"), files: ["src/a.ts", "docs/sessions/session-plan.md"] });
  });

  it("are cleared by a row that names them, and not by the framework's line alone", () => {
    const repo = tempDir("outside-named-");
    const sessions = [
      { number: 1, orchestrator: { engine: "claude-code" }, startCommit: "begun", outcome: { committed: "landed" } },
      { number: 2, orchestrator: { engine: "framework" }, startCommit: "stamp", outcome: { committed: null } },
      { number: 3, orchestrator: null },
    ];
    seed(repo, { "docs/sessions/sessions.json": JSON.stringify({ schemaVersion: 5, sessions }) });
    const stdout = [
      logged("landed", ["src/a.ts"], LINE),
      logged("stamp", ["version.json"], LINE),
      logged("fork", ["src/b.ts"], LINE),
      // Where an ordinary session began says nothing of who made the commit.
      logged("begun", ["src/c.ts"], LINE),
    ].join("");
    assert.deepEqual(look({ stdout }, { lookedAt: "old", commits: [] }, repo).record.commits.map((item) => item.commit), ["fork", "begun"]);
  });

  it("are, on a person's own line, cleared by the main line's rows too, and not the other way round", () => {
    const repo = tempDir("outside-line-");
    const row = (committed: string) => JSON.stringify({ schemaVersion: 5, sessions: [{ number: 1, outcome: { committed } }] });
    seed(repo, { "docs/sessions/sessions.json": row("main"), "docs/sessions/kim-mills/sessions.json": row("kim") });
    const stdout = [
      logged("main", ["src/a.ts"], LINE),
      logged("main-close", ["docs/sessions/sessions.json"], LINE),
      logged("kim", ["src/b.ts"], LINE),
    ].join("");
    const listed = (line: string) => look({ stdout }, { lookedAt: "old", commits: [] }, repo, line).record.commits.map((item) => item.commit);
    assert.deepEqual(listed("kim-mills"), []);
    assert.deepEqual(listed(""), ["kim"]);
  });

  it("are not the changes a person had committed at a start, which the record accounts for with what came before them", () => {
    const at = (state: Record<string, unknown>) => {
      const repo = tempDir("outside-own-");
      const sessionsDir = join(repo, "docs", "sessions");
      seed(repo, { "docs/sessions/sessions.json": JSON.stringify({ schemaVersion: 5, sessions: [{ number: 1, title: "One", status: "not-started" }], ...state }) });
      const commits: string[] = [];
      const restore = gitAnswers([
        [["rev-parse", "--verify", "-q", "HEAD^"], { stdout: "before-own" }],
        [["rev-parse", "--verify", "-q", "HEAD"], { stdout: "own" }],
        [(args) => args.includes("log") && args.includes("old..before-own"), { stdout: logged("theirs", ["src/a.ts"]) }],
        [(args) => args.includes("log") && args.includes("own..head"), { stdout: logged("record", ["docs/sessions/sessions.json"], LINE) }],
        [["add"], {}],
        [(args) => args[0] === "commit" && commits.push(args.slice(args.indexOf("--") + 1).join(" ")) > 0, {}],
        [() => true, { code: 1 }],
      ]);
      try {
        accountForOwnCommit(repo, sessionsDir);
        const record = JSON.parse(readFileSync(join(sessionsDir, "sessions.json"), "utf8")).outsideCommits;
        return { record, commits, next: record && lookForOutsideCommits(repo, sessionsDir, record, "head").record };
      } finally {
        restore();
      }
    };
    const mark = { lookedAt: "old", commits: [] };
    const accounted = at({ outsideCommits: mark });
    assert.deepEqual(accounted.record, { lookedAt: "own", commits: [found("theirs")] });
    assert.deepEqual(accounted.commits, ["docs/sessions/sessions.json"]);
    assert.deepEqual(accounted.next, { lookedAt: "head", commits: [found("theirs")] });

    assert.deepEqual(at({}).commits, [], "no start has looked yet");
    const running = at({ outsideCommits: mark, sessions: [{ number: 1, title: "One", status: "in-progress" }] });
    assert.deepEqual([running.record, running.commits], [mark, []]);
  });

  it("are none at the first look, which only sets the mark, and are read again at the next where git could not read them", () => {
    assert.deepEqual(look({ code: 1 }, null).record, { lookedAt: "head", commits: [] });
    const lost = look({ code: 128, stderr: "fatal: bad object old" }, { lookedAt: "old", commits: [found("known")] });
    assert.deepEqual([lost.record.lookedAt, lost.record.commits.length, lost.unread], ["old", 1, "fatal: bad object old"]);
  });

  it("are looked for from the oldest framework commit where history no longer holds the mark, and not at all in a shallow clone", () => {
    const before = { lookedAt: "gone", commits: [found("known")] };
    const at = (shallow: string) => {
      const restore = gitAnswers([
        [(args) => args.includes("gone..head"), { code: 128, stderr: "fatal: bad object gone" }],
        [["cat-file", "-e"], { code: 1 }],
        [["rev-parse", "--is-shallow-repository"], { stdout: shallow }],
        [["rev-list"], { stdout: "ours\nlater\n" }],
        [(args) => args.includes("ours..head"), { stdout: logged("rewritten", ["src/b.ts"], LINE) + logged("theirs", ["src/a.ts"]) }],
      ]);
      try {
        return lookForOutsideCommits("/repo", "/repo/docs/sessions", before, "head");
      } finally {
        restore();
      }
    };
    assert.deepEqual(at("false"), { record: { lookedAt: "head", commits: [found("known"), found("theirs")] }, unread: null });
    assert.equal(at("true").record, before);
    assert.match(at("true").unread ?? "", /--unshallow/);
  });

  it("wait for a person until approved, and for a session they were sent to only until it ends", () => {
    const sent = found("a", { choice: "insert", by: "Pat", at: "t", session: 4 });
    const waits = (item: OutsideCommit, ...sessions: Record<string, unknown>[]) =>
      openOutsideCommits({ sessions, outsideCommits: { lookedAt: "x", commits: [item] } }).map((open) => open.waits);
    assert.deepEqual(waits(found("a")), ["person"]);
    assert.deepEqual(waits(found("a", { choice: "approve", by: "Pat", at: "t", reason: "A typo." })), []);
    assert.deepEqual(waits(sent, { number: 4, status: "in-progress", verificationVerdict: "VERIFIED" }), ["session"]);
    assert.deepEqual(waits(sent, { number: 4, status: "complete", verificationVerdict: "VERIFIED" }), []);
    // Ended without a pass, or cancelled: the commit is on the branch all the same.
    assert.deepEqual(waits(sent, { number: 4, status: "complete", verificationVerdict: "LEFT_TO_A_PERSON" }), ["person"]);
    assert.deepEqual(waits(sent, { number: 4, status: "cancelled" }), ["person"]);
    assert.deepEqual(openOutsideCommits(null), []);
  });

  it("are reviewed from the commit before the oldest one sent to the session, and no other session is", () => {
    const repo = tempDir("outside-base-");
    const sent = { choice: "insert", by: "Pat", at: "t", session: 4 } as const;
    const commits = [found("a", { choice: "approve", by: "Pat", at: "t", reason: "r" }), found("b", sent), found("c", sent)];
    seed(repo, { "docs/sessions/sessions.json": JSON.stringify({ schemaVersion: 5, sessions: [], outsideCommits: { lookedAt: "c", commits } }) });
    const restore = gitAnswers([[["rev-parse", "--verify", "-q", "b^"], { stdout: "before-b" }]]);
    try {
      assert.equal(outsideCommitsBase(repo, join(repo, "docs", "sessions"), 4), "before-b");
      assert.equal(outsideCommitsBase(repo, join(repo, "docs", "sessions"), 5), null);
    } finally {
      restore();
    }
  });

  it("keep their approvals through a rollback, which drops the ones it undid and a session it took out of the plan", () => {
    const approved = found("a", { choice: "approve", by: "Pat", at: "t", reason: "A typo." });
    const sent = found("b", { choice: "insert", by: "Pat", at: "t", session: 4 });
    const before = { lookedAt: "x", commits: [approved, sent, found("undone")] };
    const after = outsideCommitsAfterRollback(before, { lookedAt: "w", commits: [found("b")] }, new Set(["undone"]), "new");
    assert.deepEqual(after, { lookedAt: "new", commits: [approved, found("b")] });
    assert.deepEqual(outsideCommitsAfterRollback(before, before, new Set(["undone"]), "new").commits, [approved, sent]);
  });
});
