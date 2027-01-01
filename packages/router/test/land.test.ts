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
    `\x1e${commit}\x1fparent\x1fPat\x1f2026-12-24T09:00:00-05:00\x1fCommit ${commit}\x1fCommit ${commit}\n${trailer}\x1f\n\n${files.join("\n")}\n`;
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
    // Another line's row is evidence and is judged: this one records no review.
    assert.deepEqual(listed(""), ["kim"]);
  });

  it("are, on a person's own line, not those the main line's record has looked at, where git still has its mark", () => {
    const repo = tempDir("outside-settled-");
    seed(repo, {
      "docs/sessions/sessions.json": JSON.stringify({ schemaVersion: 5, sessions: [], outsideCommits: { lookedAt: "settled", commits: [] } }),
      "docs/sessions/kim-mills/sessions.json": JSON.stringify({ schemaVersion: 5, sessions: [] }),
    });
    const listed = (line: string, held = true, before: OutsideCommit[] = []) => {
      const restore = gitAnswers([
        [(args) => args.includes("log"), (args) => ({
          stdout: (args.includes("^settled") ? "" : logged("stamp", ["version.json"], LINE)) + logged("by-hand", ["src/a.ts"]),
        })],
        [["cat-file", "-e"], { code: held ? 0 : 128 }],
        [["merge-base", "--is-ancestor"], (args) => ({ code: args[2] === "unmerged" ? 1 : 0 })],
      ]);
      try {
        return lookForOutsideCommits(repo, join(repo, "docs", "sessions", line), { lookedAt: "old", commits: before }, "head").record.commits.map((item) => item.commit);
      } finally {
        restore();
      }
    };
    assert.deepEqual(listed("kim-mills"), ["by-hand"]);
    assert.deepEqual(listed("kim-mills", false), ["stamp", "by-hand"]);
    assert.deepEqual(listed(""), ["stamp", "by-hand"]);
    // One listed here before it was merged is the main line's too, once a start there has looked at it.
    const approved = found("decided", { choice: "approve", by: "Kim", at: "2026-12-24T10:00:00-05:00" } as OutsideCommit["decision"]);
    assert.deepEqual(listed("kim-mills", true, [found("merged"), found("unmerged"), approved]), ["unmerged", "decided", "by-hand"]);
  });

  describe("that another line brought", () => {
    const passed = (number: number, committed: string | null, more: Record<string, unknown> = {}) =>
      ({ number, status: "complete", verificationVerdict: "VERIFIED", outcome: { committed }, ...more });
    const state = (sessions: unknown[], commits: unknown[] = []) => JSON.stringify({ schemaVersion: 5, sessions, outsideCommits: { lookedAt: "x", commits } });
    /** A checkout of the main line with a line of Kim's merged in: its rows, the sessions that have a page, and what git says. */
    const merged = (rows: unknown[], pages: number[], stdout: string, shown: Record<string, string> = {}) => {
      const repo = tempDir("outside-brought-");
      seed(repo, {
        "docs/sessions/sessions.json": state([]),
        "docs/sessions/kim/sessions.json": state(rows),
        ...Object.fromEntries(pages.map((number) => [`docs/transcripts/kim/session-00${number}.html`, "page"])),
      });
      const restore = gitAnswers([
        [(args) => args.includes("log"), { stdout }],
        [["show"], (args) => (shown[args[1]!] === undefined ? { code: 128 } : { stdout: shown[args[1]!] })],
      ]);
      try {
        return lookForOutsideCommits(repo, join(repo, "docs", "sessions"), { lookedAt: "old", commits: [] }, "head").record;
      } finally {
        restore();
      }
    };
    const landed = logged("k1", ["src/a.ts", "docs/sessions/kim/sessions.json"], LINE);

    it("is accepted where the row that names it passed and its page is there, and the record keeps whose it is", () => {
      const record = merged([passed(1, "k1")], [1], landed);
      assert.deepEqual(record, { lookedAt: "head", commits: [], accepted: [{ commit: "k1", sessions: ["kim-1"], as: "commit" }] });
      const rolled = (undone: string[]) => outsideCommitsAfterRollback(record, null, new Set(undone), "new").accepted;
      assert.deepEqual([rolled([]), rolled(["k1"])], [record.accepted, undefined]);
    });

    it("is listed with its session and the reason where no reviewer's pass can be shown", () => {
      const why = (row: unknown, pages = [1], stdout = landed) => {
        const record = merged([row], pages, stdout);
        assert.equal(record.accepted, undefined);
        assert.deepEqual(record.commits.map((item) => [item.commit, item.bypassed?.map((each) => each.session)]), [["k1", ["kim-1"]]]);
        return record.commits[0]!.bypassed![0]!.reason;
      };
      assert.match(why(passed(1, "k1", { verificationVerdict: "LEFT_TO_A_PERSON" })), /did not pass all of it/);
      assert.match(why(passed(1, "k1", { verificationVerdict: "REVIEWED_BY_PERSON" })), /a person passed it/);
      assert.match(why(passed(1, "k1", { verificationVerdict: "ISSUES_FOUND" })), /no reviewer passed it/);
      assert.match(why(passed(1, "k1"), []), /no transcript page/);
      // Closed by force, a row names no commit: only the subject says whose it is.
      assert.match(why(passed(1, null), [1], landed.replaceAll("Commit k1", "Session kim-1: Build")), /closed by force/);
    });

    it("is accepted as a squash where every session that arrived with the code passed, and not where one did not", () => {
      const path = "docs/sessions/kim/sessions.json";
      const squash = (after: string, before: string, stdout = logged("sq", ["src/a.ts", path])) =>
        merged([], [1, 2, 3], stdout, { [`sq:${path}`]: after, [`sq^:${path}`]: before });
      const both = [passed(1, "k1"), passed(2, "k2"), passed(3, null, { noChange: true })];
      assert.deepEqual(squash(state(both), state([])), { lookedAt: "head", commits: [], accepted: [{ commit: "sq", sessions: ["kim-1", "kim-2"], as: "squash" }] });
      // Only what it brought is judged: a session already there is not its doing.
      assert.deepEqual(squash(state(both), state([passed(1, "k1")])).accepted?.[0]?.sessions, ["kim-2"]);
      const short = squash(state([passed(1, "k1"), passed(2, null)]), state([]));
      assert.deepEqual([short.accepted, short.commits[0]?.bypassed?.map((each) => each.session)], [undefined, ["kim-2"]]);

      // Code that arrived with no session, or that the line itself says no session made, is nobody's pass.
      const plain = (record: ReturnType<typeof squash>) => assert.deepEqual([record.accepted, record.commits.map((item) => [item.commit, item.bypassed])], [undefined, [["sq", undefined]]]);
      plain(squash(state(both), state(both)));
      plain(squash(state(both, [found("by-hand")]), state([])));
      // A merge that changed files of its own is a resolution somebody made by hand.
      plain(squash(state(both), state([]), logged("sq", ["src/a.ts", path]).replace("parent", "one two")));
    });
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
