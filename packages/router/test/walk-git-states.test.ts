// One repository, walked through the states the gates and the evidence
// readers care about. Each milestone reads real git through the thin
// readers and judges it with the pure judges; the walk stops at the first
// wrong fact, because every later milestone stands on the earlier ones.
//
// This file is the contract band -- the git behaviours the router relies on,
// pinned against a real repository -- and the gates' integration tests, in
// one place. Everything else in the suite feeds facts to the judges.
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, type TestContext } from "node:test";

import { STAGE_TARGETED, displayCommand, execute, makeCheck, materialPaths } from "../src/checks.ts";
import { sessionRoundRefs, treePaths } from "../src/evidence.ts";
import {
  judgePushState,
  readPushFacts,
  readWorktreeStatus,
} from "../src/gates.ts";
import {
  changedPathsBetween,
  objectExists,
  remoteBranches,
  remoteDefaultBranch,
  roundRef,
  runGit,
  runGitBinary,
  snapshotWorktreeTree,
} from "../src/journal.ts";
import { candidateTrunk, localGateReceipt } from "../src/drive.ts";
import { retrunk } from "../src/cli/repo.ts";
import { git, gitOut, makeRepo, writeFiles } from "./support/repo.ts";

const SESSIONS = "docs/sessions";
const HEX40 = /^[0-9a-f]{40}$/;

// Fail-first: a milestone that fails marks the walk broken, and every later
// milestone is skipped rather than failing for the earlier reason.
let broken: string | null = null;
function milestone(name: string, body: () => void): void {
  it(name, (t: TestContext) => {
    if (broken !== null) {
      t.skip(`not reached: '${broken}' failed first`);
      return;
    }
    try {
      body();
    } catch (error) {
      broken = name;
      throw error;
    }
  });
}

const repo = makeRepo(
  {
    "a.txt": "one\n",
    "b.txt": "two\n",
    "dir/nested.txt": "n\n",
    "a b.txt": "s\n",
    "crlf.txt": "a\r\nb\r\n",
    "lf.txt": "a\nb\n",
  },
  { origin: true },
);
const headTree = (): string => gitOut(repo, "rev-parse", "HEAD^{tree}");
const seedTree = headTree();

describe("a repository walked through the states the close gates read", () => {
  milestone("a fresh checkout is clean, on main, tracking its origin, and its identifiers are bare hex", () => {
    assert.equal(readWorktreeStatus(repo).text, "");
    assert.deepEqual(materialPaths(readWorktreeStatus(repo).text, SESSIONS), []);
    // affected.ts and drive.ts read rev-parse output as an identifier with
    // no framing: bare hex after journal's newline strip, no CR on Windows.
    assert.match(runGit(repo, ["rev-parse", "HEAD"]).stdout, HEX40);
    assert.match(seedTree, HEX40);
    assert.equal(runGit(repo, ["symbolic-ref", "--short", "-q", "HEAD"]).stdout, "main");
    assert.equal(runGit(repo, ["remote"]).stdout, "origin");
    assert.equal(runGit(repo, ["remote", "get-url", "origin"]).code, 0);
    assert.deepEqual(judgePushState(readPushFacts(repo)), [true, ""]);
    // The worktree snapshot of a clean checkout is HEAD's own tree.
    assert.equal(snapshotWorktreeTree(repo), seedTree);
  });

  milestone("an untracked file is work, a quoted name is decoded, and the snapshot captures both where a tree diff would not", () => {
    writeFileSync(join(repo, "new.txt"), "n\n", "utf8");
    writeFileSync(join(repo, "café menu.txt"), "c\n", "utf8");
    const status = readWorktreeStatus(repo).text;
    assert.ok(status.split("\n").includes("?? new.txt"), status);
    // git quotes a name with a space in it, and leaves its letters as they are.
    assert.ok(status.includes('"café menu.txt"'), status);
    assert.deepEqual(materialPaths(status, SESSIONS), ["café menu.txt", "new.txt"]);
    const snapshot = snapshotWorktreeTree(repo);
    assert.ok(snapshot !== null && HEX40.test(snapshot));
    assert.deepEqual(changedPathsBetween(repo, seedTree, snapshot), ["café menu.txt", "new.txt"]);
    // The snapshot borrows a temporary index and leaves the real one alone.
    assert.equal(runGit(repo, ["diff", "--cached", "--quiet"]).code, 0);
  });

  milestone("a modified tracked file is work, first porcelain line included, and staging shows in the exit code", () => {
    writeFileSync(join(repo, "a.txt"), "two\n", "utf8");
    const status = readWorktreeStatus(repo).text;
    const lines = status.split("\n");
    assert.ok(lines.includes(" M a.txt"), status);
    assert.ok(lines.includes("?? new.txt"), status);
    assert.deepEqual(materialPaths(status, SESSIONS), ["a.txt", "café menu.txt", "new.txt"]);
    // bootstrap.ts reads staged-ness from `diff --cached --quiet` alone.
    assert.equal(runGit(repo, ["diff", "--cached", "--quiet", "--", "a.txt"]).code, 0);
    git(repo, "add", "a.txt");
    assert.equal(runGit(repo, ["diff", "--cached", "--quiet", "--", "a.txt"]).code, 1);
  });

  milestone("a staged deletion is work, and the deleted file's bytes are still readable at HEAD, CRLF intact", () => {
    git(repo, "rm", "-q", "crlf.txt");
    const status = readWorktreeStatus(repo).text;
    assert.ok(status.split("\n").includes("D  crlf.txt"), status);
    assert.ok(materialPaths(status, SESSIONS).includes("crlf.txt"));
    // evidence.ts reads file content at a tree through the binary path:
    // exact bytes, no newline translation.
    const blob = runGitBinary(repo, ["cat-file", "blob", `${seedTree}:crlf.txt`]);
    assert.equal(blob.code, 0);
    assert.equal(blob.stdout.toString("utf8"), "a\r\nb\r\n");
  });

  milestone("a commit ahead of its upstream is refused by the push gate with the count, and the diff names exactly the change", () => {
    git(repo, "add", "-A");
    git(repo, "commit", "-q", "-m", "work");
    assert.equal(readWorktreeStatus(repo).text, "");
    const facts = readPushFacts(repo);
    assert.equal(facts.ahead, 1);
    assert.deepEqual(judgePushState(facts), [
      false,
      "branch 'main' is 1 commit(s) ahead of origin/main; run: git push",
    ]);
    // facts.ts and the selector diff trees NUL-separated with no quoting;
    // evidence.ts enumerates a tree the same way, nested paths with forward
    // slashes and spaces raw; facts.ts enumerates tracked files likewise.
    assert.deepEqual(changedPathsBetween(repo, seedTree, headTree()), ["a.txt", "café menu.txt", "crlf.txt", "new.txt"]);
    const paths = treePaths(repo, headTree());
    assert.ok(paths.includes("dir/nested.txt") && paths.includes("a b.txt"), paths.join(","));
    const tracked = runGit(repo, ["ls-files"]).stdout.split("\n");
    assert.ok(tracked.includes("dir/nested.txt") && tracked.includes("a b.txt"));
  });

  milestone("a round ref anchors a tree and reads back under its prefix, with internal newlines kept", () => {
    const tree = headTree();
    assert.equal(objectExists(repo, tree), true);
    assert.equal(objectExists(repo, "0123456789012345678901234567890123456789"), false);
    git(repo, "update-ref", roundRef(repo, 1, 1), gitOut(repo, "rev-parse", "HEAD"));
    git(repo, "update-ref", roundRef(repo, 1, 2), gitOut(repo, "rev-parse", "HEAD"));
    assert.deepEqual(sessionRoundRefs(repo, 1), [roundRef(repo, 1, 1), roundRef(repo, 1, 2)]);
    // journal strips only the OUTER newlines of what git printed.
    const listing = runGit(repo, ["for-each-ref", "--format=%(refname)", "refs/dabbler/"]).stdout;
    assert.equal(listing, `${roundRef(repo, 1, 1)}\n${roundRef(repo, 1, 2)}`);
  });

  milestone("pushed, the gate passes again", () => {
    git(repo, "push", "-q", "origin", "main");
    assert.deepEqual(judgePushState(readPushFacts(repo)), [true, ""]);
  });

  milestone("with the upstream unset, the gate names the command that sets one", () => {
    git(repo, "branch", "--unset-upstream");
    const facts = readPushFacts(repo);
    assert.equal(facts.upstream, null);
    assert.deepEqual(judgePushState(facts), [
      false,
      "branch 'main' has no upstream; run: git push --set-upstream <remote> main",
    ]);
  });

  milestone("with the remote gone, the repository is local-only by that fact and the gate waives itself", () => {
    git(repo, "remote", "remove", "origin");
    assert.equal(runGit(repo, ["remote"]).stdout, "");
    assert.notEqual(runGit(repo, ["remote", "get-url", "origin"]).code, 0);
    const facts = readPushFacts(repo);
    assert.equal(facts.hasRemote, false);
    const row = judgePushState(facts);
    assert.equal(row[0], true);
    assert.match(row[1], /git remote add origin/);
  });

  milestone("a detached HEAD is refused", () => {
    git(repo, "checkout", "-q", "--detach");
    const detached = runGit(repo, ["symbolic-ref", "--short", "-q", "HEAD"]);
    assert.notEqual(detached.code, 0);
    assert.equal(detached.stdout, "");
    assert.deepEqual(judgePushState(readPushFacts(repo)), [
      false,
      "HEAD is detached; check out a branch before close-out",
    ]);
    git(repo, "checkout", "-q", "main");
  });

  milestone("autocrlf=true rewrites checkout bytes while status stays clean, and a -text attribute defeats it", () => {
    // The session-66 class: content changed on disk, record silent. This is
    // the incident that hid a red CI suite for weeks.
    git(repo, "config", "core.autocrlf", "true");
    rmSync(join(repo, "lf.txt"));
    git(repo, "checkout", "--", "lf.txt");
    assert.equal(readFileSync(join(repo, "lf.txt"), "utf8"), "a\r\nb\r\n");
    const status = readWorktreeStatus(repo).text;
    assert.ok(!status.includes("lf.txt"), status);
    assert.deepEqual(materialPaths(status, SESSIONS), []);
    // And the fix that ended it. Only the attribute is staged: `add -A` here
    // would commit the CRLF working copy as the blob and prove nothing.
    writeFileSync(join(repo, ".gitattributes"), "* -text\n", "utf8");
    git(repo, "add", ".gitattributes");
    git(repo, "commit", "-q", "-m", "attributes");
    rmSync(join(repo, "lf.txt"));
    git(repo, "checkout", "--", "lf.txt");
    assert.equal(readFileSync(join(repo, "lf.txt"), "utf8"), "a\nb\n");
  });
});

describe("the check executor over a real index", () => {
  it("leaves the real index alone across a run", async () => {
    // The executor snapshots the tree before and after the check through a
    // temporary index; what the operator has (or has not) staged is theirs.
    const project = makeRepo({ "a.txt": "one\n" });
    writeFileSync(join(project, "untracked.txt"), "x\n", "utf8");
    const check = makeCheck({ name: "noop", argv: [process.execPath, "-e", "0"] });
    await execute(project, check, displayCommand(check), {
      stage: STAGE_TARGETED,
      treeDigest: snapshotWorktreeTree(project) as string,
      timeoutSeconds: 60,
    });
    assert.match(gitOut(project, "status", "--porcelain"), /\?\? untracked\.txt/);
  });
});

/**
 * The trap, built for real: a repository whose work is on one branch and
 * whose origin calls another its default -- created by the host with a
 * README, sharing no history with anything here.
 *
 * A walkthrough rather than a scripted git, for the same reason the focused
 * checkout's is one: what is under test IS git's own refusal to delete the
 * branch a remote's HEAD points at, which is the constraint the whole verb
 * is shaped around.
 */
function repoWithPlaceholderDefault(): { repo: string; remote: string; work: string; placeholder: string } {
  const repo = makeRepo({ "a.txt": "one\n" }, { origin: true });
  const remote = join(repo, "..", "remote.git");
  const work = gitOut(repo, "rev-parse", "--abbrev-ref", "HEAD");
  const placeholder = "host-placeholder";
  git(repo, "checkout", "-q", "--orphan", placeholder);
  git(repo, "rm", "-rqf", ".");
  writeFiles(repo, { "README.md": "created by the host\n" });
  git(repo, "add", "-A");
  git(repo, "commit", "-q", "-m", "Add README.md");
  git(repo, "push", "-q", "origin", placeholder);
  git(repo, "checkout", "-q", work);
  git(repo, "branch", "-qD", placeholder);
  // What the host does when it creates the repository and nobody revisits it.
  git(remote, "symbolic-ref", "HEAD", `refs/heads/${placeholder}`);
  git(repo, "fetch", "-q", "--prune", "origin");
  return { repo, remote, work, placeholder };
}

describe("the trunk a candidate is gated onto", () => {
  it("resolves a local branch origin has never heard of to the branch origin does have", () => {
    // 141's nit, and the original bug in miniature: `headBranch` alone
    // answers with whatever HEAD is on, so a session branch that exists only
    // here sent `phaseGateWait` to poll `origin/<that>` -- a ref that will
    // never move -- for its whole budget. The clause that makes the rule
    // safe is *when origin has it*.
    const project = makeRepo({ "a.txt": "one\n" }, { origin: true });
    const trunk = gitOut(project, "rev-parse", "--abbrev-ref", "HEAD");
    git(project, "checkout", "-q", "-b", "session/9");
    assert.equal(gitOut(project, "rev-parse", "--abbrev-ref", "HEAD"), "session/9");
    const reading = candidateTrunk(project);
    assert.equal(reading.refusal, null);
    assert.equal(reading.trunk, trunk);
    // Which is the point: the ref the poll watches is one that can move.
    assert.ok(remoteBranches(project).includes(reading.trunk as string));
  });

  it("keeps the receipt on the branch the check actually ran on", () => {
    // The deliberate exception. A receipt that resolved its branch to the
    // trunk would name a branch the test did not run on, which is the one
    // thing a receipt exists not to do.
    const project = makeRepo({ "a.txt": "one\n" }, { origin: true });
    git(project, "checkout", "-q", "-b", "session/9");
    const { receipt, refusal } = localGateReceipt(project);
    assert.equal(refusal, null);
    assert.equal(receipt?.["branch"], "session/9");
  });
});

describe("the trunk a host answered for, set by the verb that owns the git", () => {
  it("refuses a branch this repository does not have, and refuses without an approver", () => {
    const { repo, work } = repoWithPlaceholderDefault();
    const unknown = retrunk(repo, { to: "no-such-branch", approver: "the operator" });
    assert.match(unknown.refusal ?? "", /no branch 'no-such-branch'/);
    assert.deepEqual(unknown.commands, [], "nothing is run before the target is known");
    const unapproved = retrunk(repo, { to: work, approver: "" });
    assert.match(unapproved.refusal ?? "", /--approve is required/);
    assert.deepEqual(unapproved.commands, [], "nothing is run without a name against it");
  });

  it("refuses to hand the trunk to a branch the work would have to be force-pushed over", () => {
    // The two answers are not the same act, and a prompt that offered them as
    // though they were would be collecting consent for something it had not
    // described. This is the second answer, unacknowledged.
    const { repo, placeholder, work } = repoWithPlaceholderDefault();
    const out = retrunk(repo, { to: placeholder, approver: "the operator" });
    assert.match(out.refusal ?? "", /share no history/);
    assert.match(out.refusal ?? "", /--rewrite-history/);
    assert.deepEqual(out.commands, [], "a refusal moves nothing");
    assert.equal(gitOut(repo, "rev-parse", "--abbrev-ref", "HEAD"), work);
  });

  it("refuses to force over a target that has moved, and refuses a local branch already holding the name", () => {
    // Round 1's two findings. Shared history is not safety: a target a team
    // has moved on since has commits the work does not, and an
    // unacknowledged run must let git refuse rather than discard them.
    const { repo, remote, work } = repoWithPlaceholderDefault();
    git(repo, "checkout", "-q", "-b", "shared-target");
    writeFiles(repo, { "theirs.txt": "someone else's commit\n" });
    git(repo, "add", "-A");
    git(repo, "commit", "-q", "-m", "theirs");
    git(repo, "push", "-q", "origin", "shared-target");
    git(repo, "checkout", "-q", work);
    git(repo, "branch", "-qD", "shared-target");
    git(repo, "fetch", "-q", "--prune", "origin");

    const moved = retrunk(repo, { to: "shared-target", approver: "the operator" });
    assert.match(moved.refusal ?? "", /not a fast-forward/);
    assert.match(moved.refusal ?? "", /--rewrite-history/);
    // git refused, so the target still carries what was on it.
    assert.equal(
      gitOut(remote, "rev-parse", "refs/heads/shared-target"),
      gitOut(repo, "rev-parse", "origin/shared-target"),
    );

    // And a local branch already holding the target's name is refused
    // BEFORE anything reaches the remote -- a refusal after the push would
    // report failure over a change that stands.
    git(repo, "branch", "-q", "shared-target", "origin/shared-target");
    const taken = retrunk(repo, {
      to: "shared-target",
      approver: "the operator",
      rewriteHistory: true,
    });
    assert.match(taken.refusal ?? "", /already has a local branch 'shared-target'/);
    assert.deepEqual(taken.commands, [], "nothing reaches the remote");
  });

  it("rewrites the target when the operator has approved a rewrite, and records that it did", () => {
    // The other answer, taken: the host's branch is kept and the work
    // becomes it, over a history they do not share.
    const { repo, remote, work, placeholder } = repoWithPlaceholderDefault();
    const carried = gitOut(repo, "rev-parse", "HEAD");
    const out = retrunk(repo, {
      to: placeholder,
      approver: "the operator",
      rewriteHistory: true,
    });
    assert.equal(out.refusal, null);
    assert.equal(out.rewrote, true);
    assert.deepEqual(out.outstanding, []);
    // The target carries the work, the branch that carried it is gone at
    // origin, and the local branch went with it.
    assert.equal(gitOut(remote, "rev-parse", `refs/heads/${placeholder}`), carried);
    assert.deepEqual(remoteBranches(repo), [placeholder]);
    assert.equal(out.deleted, work);
    assert.equal(gitOut(repo, "rev-parse", "--abbrev-ref", "HEAD"), placeholder);
    // Origin already called the target its default, so nothing is left for a
    // person to do on the host.
    assert.equal(out.pending, null);
    const rows = readFileSync(join(repo, ".dabbler", "runs", "retrunk.jsonl"), "utf8")
      .trim()
      .split(/\r?\n/)
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.["rewrote_history"], true);
    assert.equal(rows[0]?.["approver"], "the operator");
  });

  it("makes the branch carrying the work the trunk, and clears the placeholder once a person has moved the default", () => {
    const { repo, remote, work, placeholder } = repoWithPlaceholderDefault();
    const first = retrunk(repo, { to: work, approver: "the operator" });
    assert.equal(first.refusal, null);
    // git will not delete the branch the remote's HEAD names, and neither
    // will a host -- so the placeholder stays and the operator is told what
    // is theirs to do rather than told it went fine.
    assert.equal(first.deleted, null);
    assert.equal(first.pending, placeholder);
    assert.equal(remoteDefaultBranch(repo), placeholder);
    assert.ok(remoteBranches(repo).includes(work));

    // The person does the one part no git command can: the host's setting.
    git(remote, "symbolic-ref", "HEAD", `refs/heads/${work}`);
    const second = retrunk(repo, { to: work, approver: "the operator" });
    assert.equal(second.refusal, null);
    assert.equal(second.deleted, placeholder);
    assert.equal(second.pending, null);
    assert.deepEqual(remoteBranches(repo), [work]);
    assert.equal(second.rewrote, false);

    // Both runs are on the record, with the approver and what was run.
    const rows = readFileSync(join(repo, ".dabbler", "runs", "retrunk.jsonl"), "utf8")
      .trim()
      .split(/\r?\n/)
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    assert.equal(rows.length, 2);
    for (const row of rows) {
      assert.equal(row["approver"], "the operator");
      assert.equal(row["to"], work);
      assert.equal(row["carried_record"], work);
    }
    assert.deepEqual(rows[0]?.["deleted_at_origin"], []);
    assert.deepEqual(rows[1]?.["deleted_at_origin"], [placeholder]);
    assert.ok(
      (rows[1]?.["commands"] as string[]).some((command) => command.includes("--delete")),
      "the record names the git that deleted it",
    );
  });
});
