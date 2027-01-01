// The first day of a project, walked.
//
// One directory that has nothing but a git repository and the two build
// files a real project would already have. It is bootstrapped, and then
// every question the framework can answer about it is asked in the order a
// project meets them: what guidance the engines read, what git ignores, what
// guards a commit, what the repository says its tests are, what it says it
// publishes, what the Solution Explorer renders, and what a release would
// tag.
//
// Each of those has its own test elsewhere. What none of them can show is
// that ONE directory answers all of them, from nothing, in one pass -- which
// is what a person setting up a project actually does.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  MANAGED_START,
  declaresPackaging,
  detectEcosystems,
  detectPackaging,
} from "../src/bootstrap/index.ts";
import { bootstrapVerb } from "../src/cli/bootstrap.ts";
import { reconcileWithOrigin } from "../src/journal.ts";
import { lookForOutsideCommits } from "../src/land.ts";
import { canonicalVersion, packageVersion, releaseVersion, tagsFor } from "../src/packaging.ts";
import { capture } from "../src/output.ts";
import { CATALOG_FILENAME } from "../src/catalog.ts";
import { RECORD_CATALOG } from "../src/discovery.ts";
import { git, gitOut, makeRepo, scratchDir, writeFiles } from "./support/repo.ts";

/**
 * A .NET library that means to be published, and a Python suite beside it:
 * two ecosystems, so what is detected is a reading rather than a guess at
 * the one language a fixture happened to use.
 */
const PROJECT: Record<string, string> = {
  "Acme.Csv.csproj":
    '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><PackageId>Acme.Csv</PackageId>' +
    "<TargetFramework>net8.0</TargetFramework></PropertyGroup></Project>",
  "pytest.ini": "[pytest]\n",
  "src/acme/__init__.py": "VALUE = 1\n",
  "README.md": "# acme-csv\n\nThe operator's own words, which nothing may touch.\n",
};

describe("a project on its first day", () => {
  it("initialises the repository it needs when the folder has none, and commits its scaffold into it", async () => {
    // A folder that has not been `git init`ed is the ordinary state of a
    // project on its first day; three trial runs did the init by hand after
    // every verb had refused with a flag that could not help.
    const folder = scratchDir("fresh-");
    writeFiles(folder, { "README.md": PROJECT["README.md"]! });
    git(folder, "--version"); // pins the suite's git identity for the child
    assert.ok(!existsSync(join(folder, ".git")));

    const setup = await capture(() =>
      bootstrapVerb(["--project-dir", folder]),
    );
    assert.equal(setup.value, 0, setup.stderr);
    assert.match(setup.stdout, /initialised a git repository/);
    assert.match(setup.stdout, /remote/);
    assert.ok(existsSync(join(folder, ".git")));
    assert.match(gitOut(folder, "log", "--oneline"), /Set up Dabbler/);
    assert.equal(gitOut(folder, "status", "--porcelain", "--", "AGENTS.md"), "");
  });

  it("answers every question the framework can ask, from nothing, in one pass", async () => {
    const repo = makeRepo(PROJECT, { origin: true });
    const milestones: string[] = [];

    // --- before: the project is a repository and nothing else --------------
    assert.ok(!existsSync(join(repo, "AGENTS.md")));
    assert.ok(!existsSync(join(repo, ".gitignore")));
    assert.ok(!existsSync(join(repo, "dabbler.yaml")));
    assert.ok(!existsSync(join(repo, "docs", "modules.yaml")));
    // A clone made before round refs existed carries neither refspec; the
    // assertion after setup is then a claim about setup and not the fixture.
    assert.ok(
      !gitOut(repo, "config", "--get-all", "remote.origin.fetch").includes("dabbler/rounds"),
    );
    // And the operator has work of their own in progress, uncommitted.
    writeFileSync(join(repo, "mine.txt"), "the operator's own work\n", "utf8");
    milestones.push("nothing yet");

    // --- the bootstrap ------------------------------------------------------
    const setup = await capture(() =>
      bootstrapVerb(["--project-dir", repo]),
    );
    assert.equal(setup.value, 0, setup.stderr);
    milestones.push("bootstrapped");

    // --- what the engines read ---------------------------------------------
    // One body, in AGENTS.md, imported by CLAUDE.md: Copilot loads both at
    // once and de-duplicates nothing.
    for (const name of ["AGENTS.md", "CLAUDE.md"]) {
      assert.ok(existsSync(join(repo, name)), name);
      assert.ok(readFileSync(join(repo, name), "utf8").includes(MANAGED_START), name);
    }
    const agents = readFileSync(join(repo, "AGENTS.md"), "utf8");
    assert.match(agents, /dabbler session next/);
    assert.match(readFileSync(join(repo, "CLAUDE.md"), "utf8"), /@AGENTS\.md/);
    // And the operator's own file is exactly as they left it.
    assert.equal(
      readFileSync(join(repo, "README.md"), "utf8"),
      PROJECT["README.md"],
    );
    milestones.push("the engines have one body to read");

    // --- what git ignores, and what guards a commit ------------------------
    assert.match(readFileSync(join(repo, ".gitignore"), "utf8"), /\.dabbler\//);
    const hook = join(repo, ".git", "hooks", "pre-commit");
    assert.ok(existsSync(hook));
    assert.match(readFileSync(hook, "utf8"), /dabbler verify step guard-commit/);
    milestones.push("the machine's own files are ignored and commits are guarded");

    // --- what the repository says its tests are ----------------------------
    // Read from the build files that were already there, both of them.
    const ecosystems = detectEcosystems(repo).map((found) => found.key);
    assert.ok(ecosystems.includes("dotnet"), ecosystems.join(","));
    assert.ok(ecosystems.includes("python"), ecosystems.join(","));
    const declared = readFileSync(join(repo, "dabbler.yaml"), "utf8");
    assert.match(declared, /name: python/);
    // Its tests are named after what they test, and .NET runs a selection of
    // them by class name.
    assert.match(declared, /select: dotnet test --filter \{names\}/);
    milestones.push("its suites are declared from what it holds");

    // --- what it says it publishes -----------------------------------------
    // The .csproj declares package metadata, so there IS a recipe -- and it
    // is not written into the declaration, because which feed and which
    // credential is the operator's to say.
    const publishing = detectPackaging(repo);
    assert.equal(publishing.recipe?.key, "dotnet");
    assert.ok(publishing.recipe?.pack.includes("{output}"));
    assert.equal(declaresPackaging(repo), false);
    milestones.push("what it would publish is readable, and undeclared");

    // --- what the Solution Explorer renders --------------------------------
    // The view was empty in every new project and explained nothing. The
    // projection reads the build files from the first minute.
    assert.ok(existsSync(join(repo, ".dabbler", "solution", "solution.json")));
    milestones.push("the Explorer has something to render");

    // --- what setup left in git --------------------------------------------
    // It commits its own files and only those: the operator's README was
    // already committed, their work in progress is still theirs and
    // untracked, and nothing of theirs is staged. It used to print "commit
    // what this just wrote" -- asking the operator to run a command it
    // could run, knowing session 1 would be refused while the files sat.
    assert.equal(gitOut(repo, "status", "--porcelain", "-uall").trim(), "?? mine.txt");
    assert.equal(gitOut(repo, "log", "-1", "--format=%s").trim(), "Set up Dabbler");
    const committed = gitOut(repo, "show", "--name-only", "--format=", "HEAD");
    assert.match(committed, /AGENTS\.md/);
    assert.ok(!committed.includes("README.md"));
    assert.ok(!committed.includes("mine.txt"));
    // And the clone is taught to fetch and push round baselines: re-running
    // setup is the migration for a clone made before round refs existed.
    assert.match(
      gitOut(repo, "config", "--get-all", "remote.origin.fetch"),
      /refs\/dabbler\/rounds/,
    );
    milestones.push("setup committed its own work");

    // --- what a release would tag ------------------------------------------
    // Nothing here is a release: the project declares no version, so there
    // is no version to tag and the reason says so rather than inventing one.
    const planned = releaseVersion(repo);
    assert.equal(planned.version, null);
    assert.notEqual(planned.reason, "");
    assert.equal(packageVersion(repo, "package.json"), null);
    assert.equal(canonicalVersion(repo), null);
    // And an answer nobody gave tags nothing at all.
    assert.deepEqual(tagsFor("not yet", "2.0.0"), []);
    milestones.push("a release names nothing, because nothing declares a version");

    assert.deepEqual(milestones, [
      "nothing yet",
      "bootstrapped",
      "the engines have one body to read",
      "the machine's own files are ignored and commits are guarded",
      "its suites are declared from what it holds",
      "what it would publish is readable, and undeclared",
      "the Explorer has something to render",
      "setup committed its own work",
      "a release names nothing, because nothing declares a version",
    ]);
  });

  it("records the remote it is given and leaves the branch tracking it", async () => {
    // The one parameter the framework cannot determine. Nothing in the UI
    // asked for it, and the close's push, the close's pull-forward and
    // every focused clone all read it.
    const folder = scratchDir("remote-");
    writeFiles(folder, { "README.md": PROJECT["README.md"]! });
    const bare = join(scratchDir("bare-"), "origin.git");
    git(folder, "--version"); // pins the suite's git identity for the children
    git(folder, "init", "-q", "--bare", bare);

    const setup = await capture(() =>
      bootstrapVerb(["--project-dir", folder, "--remote", bare]),
    );
    assert.equal(setup.value, 0, setup.stderr);

    assert.equal(gitOut(folder, "remote", "get-url", "origin"), bare);
    const branch = gitOut(folder, "symbolic-ref", "--short", "HEAD");
    assert.equal(gitOut(folder, "rev-parse", "--abbrev-ref", `${branch}@{upstream}`), `origin/${branch}`);
    assert.equal(gitOut(bare, "rev-parse", `refs/heads/${branch}`), gitOut(folder, "rev-parse", "HEAD"));
  });

  it("puts the choice of trunk to the operator when the host's default is not the branch it just pushed", async () => {
    // The earliest this is visible: the host's answer and the operator's are
    // both known for the first time. A repository initialised on one branch
    // and filled on another leaves a default nobody re-points, and every
    // later reader of it -- the close's push, a focused clone -- inherits it.
    const folder = scratchDir("default-");
    writeFiles(folder, { "README.md": PROJECT["README.md"]! });
    const bare = join(scratchDir("bare-default-"), "origin.git");
    git(folder, "--version");
    git(folder, "init", "-q", "--bare", bare);
    // The host holds a branch of its own and calls it the default.
    const seed = scratchDir("seed-");
    writeFiles(seed, { "README.md": "# placeholder\n" });
    git(seed, "init", "-q", "-b", "placeholder");
    git(seed, "add", "-A");
    git(seed, "commit", "-q", "-m", "Added README.md");
    git(seed, "push", "-q", bare, "placeholder");
    git(bare, "symbolic-ref", "HEAD", "refs/heads/placeholder");

    const setup = await capture(() =>
      bootstrapVerb(["--project-dir", folder, "--remote", bare]),
    );
    assert.equal(setup.value, 0, setup.stderr);

    const branch = gitOut(folder, "symbolic-ref", "--short", "HEAD");
    assert.match(setup.stderr, /origin's default branch is 'placeholder'/);
    assert.match(setup.stderr, new RegExp(`this project is on '${branch}'`));
    // The two were never one history.
    assert.match(setup.stderr, /share no history/);
    // BOTH answers are offered, each with the command that carries it out:
    // which branch is the trunk is the operator's to say, and a framework
    // that picked would be spelling a branch name on their behalf.
    assert.match(setup.stderr, new RegExp(`retrunk --to ${branch} --approve`));
    assert.match(setup.stderr, /retrunk --to placeholder --approve/);
    // And they are not the same act: keeping the host's branch means the
    // work is force-pushed over it, which the prompt names rather than
    // leaving the operator to discover once approved.
    assert.match(setup.stderr, /FORCE-PUSH/);
    assert.match(setup.stderr, /--rewrite-history/);
  });

  it("names this machine's own catalog in the discovery line, and no project's", async () => {
    // D264 was this line naming the working directory's `.dabbler` on a
    // `--project-dir` run, reporting on a folder the command had been told
    // not to act on. The defect cannot recur: a catalog is a reading of the
    // MACHINE -- its seat, its keys -- and has no project directory to take
    // the wrong one of.
    const repo = makeRepo(PROJECT, { origin: true });

    const setup = await capture(() =>
      bootstrapVerb(["--project-dir", repo]),
    );
    assert.equal(setup.value, 0, setup.stderr);

    const line = setup.stdout
      .split(/\r?\n/)
      .find((each) => each.startsWith(`discovery: ${RECORD_CATALOG}:`));
    assert.ok(line !== undefined, `no api-enumeration line in:\n${setup.stdout}`);
    assert.ok(line.includes(CATALOG_FILENAME), `the line names no catalog: ${line}`);
    assert.ok(!line.includes(join(repo, ".dabbler")), line);
    assert.ok(!line.includes(join(process.cwd(), ".dabbler")), line);
  });
});

describe("a branch brought level with an origin the host created", () => {
  /** A checkout on `main` with its own work, and a bare origin whose `main` was committed elsewhere. */
  function unrelatedOrigin(remoteFiles: Record<string, string>): string {
    const repo = scratchDir("level-");
    const seed = scratchDir("level-seed-");
    const bare = join(scratchDir("level-bare-"), "origin.git");
    for (const [dir, files] of [[repo, { "README.md": "# ours\n", "app.txt": "work\n" }], [seed, remoteFiles]] as const) {
      writeFiles(dir, files);
      git(dir, "init", "-q", "-b", "main");
      git(dir, "add", "-A");
      git(dir, "commit", "-q", "-m", "init");
    }
    git(seed, "init", "-q", "--bare", bare);
    git(seed, "push", "-q", bare, "main");
    git(repo, "remote", "add", "origin", bare);
    return repo;
  }

  it("merges a host's starter files unasked, keeps this README, and leaves the branch pushable", () => {
    const repo = unrelatedOrigin({
      "README.md": "# placeholder\n",
      ".gitignore": "bin/\n",
      ".gitattributes": "* text=auto\n",
      LICENSE: "MIT\n",
    });
    const result = reconcileWithOrigin(repo, { allowUnrelated: false });
    assert.equal(result.held, null);
    assert.match(result.line ?? "", /starter files/);
    assert.match(readFileSync(join(repo, "LICENSE"), "utf8"), /^MIT\r?\n$/);
    assert.equal(gitOut(repo, "rev-parse", "--abbrev-ref", "@{u}"), "origin/main");
    assert.match(readFileSync(join(repo, "README.md"), "utf8"), /^# ours\r?\n$/);
    git(repo, "push", "-q");
  });

  it("starts an empty folder from origin's history with --from-origin, the scaffold on top and no merge", async () => {
    const seed = scratchDir("from-seed-");
    const bare = join(scratchDir("from-bare-"), "origin.git");
    writeFiles(seed, { "app.txt": "theirs\n" });
    git(seed, "init", "-q", "-b", "main");
    git(seed, "add", "-A");
    git(seed, "commit", "-q", "-m", "their work");
    git(seed, "init", "-q", "--bare", "-b", "main", bare);
    git(seed, "push", "-q", bare, "main");
    const folder = scratchDir("from-");

    const setup = await capture(() => bootstrapVerb(["--project-dir", folder, "--remote", bare, "--from-origin"]));
    assert.equal(setup.value, 0, setup.stderr);
    assert.match(readFileSync(join(folder, "app.txt"), "utf8"), /^theirs\r?\n$/);
    assert.equal(gitOut(folder, "rev-list", "--merges", "HEAD"), "");
    assert.match(gitOut(folder, "log", "--format=%s"), /^Set up Dabbler\r?\ntheir work$/);
    assert.equal(gitOut(folder, "rev-parse", "HEAD"), gitOut(folder, "rev-parse", "origin/main"));
  });

  it("merges origin's default branch into a folder with files on another branch name and a remote it already had", async () => {
    const seed = scratchDir("into-seed-");
    const bare = join(scratchDir("into-bare-"), "origin.git");
    writeFiles(seed, { "app.txt": "theirs\n" });
    git(seed, "init", "-q", "-b", "main");
    git(seed, "add", "-A");
    git(seed, "commit", "-q", "-m", "their work");
    git(seed, "init", "-q", "--bare", "-b", "main", bare);
    git(seed, "push", "-q", bare, "main");
    const folder = scratchDir("into-");
    writeFiles(folder, { "notes.txt": "mine\n" });
    git(folder, "init", "-q", "-b", "master");
    git(folder, "remote", "add", "origin", bare);

    const setup = await capture(() => bootstrapVerb(["--project-dir", folder, "--from-origin", "--commit-existing"]));
    assert.equal(setup.value, 0, setup.stderr);
    assert.equal(gitOut(folder, "symbolic-ref", "--short", "HEAD"), "main");
    git(folder, "merge-base", "--is-ancestor", "origin/main", "HEAD");
    assert.match(readFileSync(join(folder, "app.txt"), "utf8"), /^theirs\r?\n$/);
    assert.match(readFileSync(join(folder, "notes.txt"), "utf8"), /^mine\r?\n$/);
  });

  it("commits the files already in the folder as the starting point with --commit-existing, leaving the tree clean", async () => {
    const folder = scratchDir("existing-");
    writeFiles(folder, { "notes.txt": "mine\n", "src/a.txt": "a\n" });
    git(folder, "--version");

    const setup = await capture(() => bootstrapVerb(["--project-dir", folder, "--commit-existing"]));
    assert.equal(setup.value, 0, setup.stderr);
    assert.match(gitOut(folder, "log", "--format=%s"), /Starting point$/);
    assert.equal(gitOut(folder, "status", "--porcelain"), "");
  });

  it("accounts for what it commits in a repository already in use, so the next start lists none of it", async () => {
    const repo = makeRepo({ "README.md": "# acme-csv\n" });
    const again = () => capture(() => bootstrapVerb(["--project-dir", repo, "--commit-existing"]));
    assert.equal((await again()).value, 0);
    const sessionsDir = join(repo, "docs", "sessions");
    // In use: the guidance has moved on since the mark a start left.
    git(repo, "rm", "-q", "CLAUDE.md");
    git(repo, "commit", "-q", "-m", "No guidance");
    const mark = gitOut(repo, "rev-parse", "HEAD");
    writeFiles(repo, {
      "docs/sessions/sessions.json": JSON.stringify({ schemaVersion: 5, sessions: [{ number: 1, title: "One", status: "not-started" }], outsideCommits: { lookedAt: mark, commits: [] } }),
      "notes.txt": "Mine.\n",
    });
    assert.equal((await again()).value, 0);
    const subjects = gitOut(repo, "log", "--format=%s", `${mark}..HEAD`);
    assert.match(subjects, /Set up Dabbler/);
    assert.match(subjects, /Starting point/);
    const record = JSON.parse(readFileSync(join(sessionsDir, "sessions.json"), "utf8")).outsideCommits;
    assert.deepEqual(lookForOutsideCommits(repo, sessionsDir, record, gitOut(repo, "rev-parse", "HEAD")).record.commits, []);
    assert.equal(gitOut(repo, "status", "--porcelain"), "");
  });

  it("holds an unrelated origin carrying more than starter files and names its files, until told to merge", () => {
    const repo = unrelatedOrigin({ "README.md": "# theirs\n", "src/lib.txt": "theirs\n" });
    const head = gitOut(repo, "rev-parse", "HEAD");
    const held = reconcileWithOrigin(repo, { allowUnrelated: false });
    assert.deepEqual(held.held, { remote: "origin/main", files: ["README.md", "src/lib.txt"] });
    assert.equal(gitOut(repo, "rev-parse", "HEAD"), head);

    // Told to: their files arrive, and the README both sides have stays ours.
    const merged = reconcileWithOrigin(repo, { allowUnrelated: true });
    assert.equal(merged.held, null);
    assert.match(readFileSync(join(repo, "src", "lib.txt"), "utf8"), /^theirs\r?\n$/);
    assert.match(readFileSync(join(repo, "README.md"), "utf8"), /^# ours\r?\n$/);
    git(repo, "push", "-q");
  });
});

describe("a set-up on a branch of its own", () => {
  // A repository whose default branch takes changes only by pull request is
  // set up on a branch a person names, and nothing reaches the default.

  it("commits the scaffold on the named branch, pushes that branch alone, and leaves the one it was made from where it was", async () => {
    const repo = makeRepo({ "README.md": "# app\n" }, { origin: true });
    const before = gitOut(repo, "rev-parse", "HEAD");

    const setup = await capture(() => bootstrapVerb(["--project-dir", repo, "--branch", "remediation"]));
    assert.equal(setup.value, 0, setup.stderr);
    assert.equal(gitOut(repo, "symbolic-ref", "--short", "HEAD"), "remediation");
    assert.equal(gitOut(repo, "log", "-1", "--format=%s"), "Set up Dabbler");
    assert.equal(gitOut(repo, "rev-parse", "HEAD^"), before);
    assert.equal(gitOut(repo, "rev-parse", "main"), before);
    assert.equal(gitOut(repo, "rev-parse", "--abbrev-ref", "remediation@{upstream}"), "origin/remediation");
    const atOrigin = (branch: string) => gitOut(repo, "ls-remote", "origin", `refs/heads/${branch}`).split("\t")[0];
    assert.equal(atOrigin("remediation"), gitOut(repo, "rev-parse", "HEAD"));
    assert.equal(atOrigin("main"), before);
  });

  it("checks out a branch that already exists rather than making it again", async () => {
    const repo = makeRepo({ "README.md": "# app\n" });
    const before = gitOut(repo, "rev-parse", "HEAD");
    git(repo, "switch", "-q", "-c", "remediation");
    writeFiles(repo, { "fix.txt": "fix\n" });
    git(repo, "add", "-A");
    git(repo, "commit", "-q", "-m", "their fix");
    const fix = gitOut(repo, "rev-parse", "HEAD");
    git(repo, "switch", "-q", "main");

    const setup = await capture(() => bootstrapVerb(["--project-dir", repo, "--branch", "remediation"]));
    assert.equal(setup.value, 0, setup.stderr);
    assert.equal(gitOut(repo, "symbolic-ref", "--short", "HEAD"), "remediation");
    assert.equal(gitOut(repo, "rev-parse", "HEAD^"), fix);
    assert.equal(gitOut(repo, "rev-parse", "main"), before);
    assert.equal(gitOut(repo, "rev-list", "--merges", "HEAD"), "");
  });

  it("starts an empty folder from origin's default branch and pushes only the new branch", async () => {
    const seed = scratchDir("branch-seed-");
    const bare = join(scratchDir("branch-bare-"), "origin.git");
    writeFiles(seed, { "app.txt": "theirs\n" });
    git(seed, "init", "-q", "-b", "main");
    git(seed, "add", "-A");
    git(seed, "commit", "-q", "-m", "their work");
    git(seed, "init", "-q", "--bare", "-b", "main", bare);
    git(seed, "push", "-q", bare, "main");
    const theirs = gitOut(seed, "rev-parse", "HEAD");
    const folder = scratchDir("branch-from-");

    const setup = await capture(() =>
      bootstrapVerb(["--project-dir", folder, "--remote", bare, "--from-origin", "--branch", "remediation"]),
    );
    assert.equal(setup.value, 0, setup.stderr);
    assert.equal(gitOut(folder, "symbolic-ref", "--short", "HEAD"), "remediation");
    assert.equal(gitOut(folder, "rev-parse", "HEAD^"), theirs);
    assert.equal(gitOut(bare, "rev-parse", "refs/heads/main"), theirs);
    assert.equal(gitOut(bare, "rev-parse", "refs/heads/remediation"), gitOut(folder, "rev-parse", "HEAD"));
  });

  it("is refused, writing nothing, for a name git refuses, a repository with no commit, or one already set up", async () => {
    // Not even the repository: the name is refused before `git init`.
    const bare = scratchDir("badname-");
    const named = await capture(() => bootstrapVerb(["--project-dir", bare, "--branch", "bad..name"]));
    assert.equal(named.value, 2);
    assert.match(named.stderr, /'bad\.\.name'/);
    assert.deepEqual(readdirSync(bare), []);

    const unborn = scratchDir("unborn-");
    git(unborn, "init", "-q");
    const empty = await capture(() => bootstrapVerb(["--project-dir", unborn, "--branch", "remediation"]));
    assert.equal(empty.value, 2);
    assert.match(empty.stderr, /needs a commit to branch from/);
    assert.deepEqual(readdirSync(unborn), [".git"]);

    // Changing the branch of a repository already set up is git's.
    const repo = makeRepo({ "docs/sessions/session-plan.md": "### Session 1 of 1: Work\n" });
    const set = await capture(() => bootstrapVerb(["--project-dir", repo, "--branch", "remediation"]));
    assert.equal(set.value, 2);
    assert.match(set.stderr, /already is/);
    assert.equal(gitOut(repo, "symbolic-ref", "--short", "HEAD"), "main");
    assert.equal(gitOut(repo, "branch", "--list", "remediation"), "");
  });
});
