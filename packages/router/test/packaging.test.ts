// Step (f): who may publish, what actually runs, and what the record keeps.
//
// The pack and push commands are `node -e` scripts rather than a real build
// tool: the behaviours under test are how the framework spawns a command and
// what it does with the result, and a repository that shipped dotnet would be
// testing dotnet. The declaration's own rules need no repository and are
// asserted from literals.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { beforeEach, describe, it } from "node:test";

import { canonicalPath, snapshotWorktreeTree } from "../src/journal.ts";
import {
  appendRound,
  packageOutputDir,
  packagingPath,
  readPackaging,
  validatePackaging,
} from "../src/ledger.ts";
import {
  OUTCOME_FAILED,
  OUTCOME_PUBLISHED,
  OUTCOME_REFUSED,
  PackagingConfigError,
  confirmServed,
  ensureFolderFeed,
  feedAsPushed,
  feedTakesCredential,
  headUnreleased,
  isNewerVersion,
  loadDeclaration,
  loadTagRelease,
  packageSession,
  record,
  redact,
  rehearsalPassed,
  rehearsePack,
  runAsRecord,
  runStep,
  servedAs,
  servedVersions,
  setScratchRemover,
  stampRelease,
  taggedCommit,
  type PackagingRun,
} from "../src/packaging.ts";
import { packagingVerb, renderRun } from "../src/cli/packaging.ts";
import { capture } from "../src/output.ts";
import { declareSessionTask, registerSessionStart } from "../src/writers.ts";
import { EARLIER_COMMIT, makeAnsweredSandbox, makeConfig, tempDir } from "./support/answers.ts";

// Writes one file into whatever directory the framework hands it, named by
// the arguments after it.
const PACK_SRC =
  "const fs=require('fs'),p=require('path');" +
  "const out=process.argv[1];fs.mkdirSync(out,{recursive:true});" +
  "for(const n of process.argv.slice(2))fs.writeFileSync(p.join(out,n),'artifact');";

// Succeeds at its own job and leaves a build intermediate in the repository
// on the way past -- the ordinary shape of `dotnet pack` writing obj/ beside
// the code.
const DIRTY_PACK_SRC =
  "const fs=require('fs'),p=require('path');" +
  "const out=process.argv[1];fs.mkdirSync(out,{recursive:true});" +
  "fs.writeFileSync(p.join(out,'thing-1.0.nupkg'),'artifact');" +
  "fs.writeFileSync(process.argv[2],'intermediate');";

// Records the argv it received and the environment it was given, then echoes
// the credential back on stdout the way a chatty tool does.
const PUSH_SRC =
  "const fs=require('fs');const log=process.argv[1];" +
  "const rows=fs.existsSync(log)?JSON.parse(fs.readFileSync(log,'utf8')):[];" +
  "rows.push({argv:process.argv.slice(2),env:Object.keys(process.env).sort()});" +
  "fs.writeFileSync(log,JSON.stringify(rows));" +
  "console.log('pushing with token '+process.argv[4]);" +
  "process.exit(Number(process.env.CI||'0'));";

const FEED = "https://pkgs.dev.azure.test/org/_packaging/feed/nuget/v3/index.json";
const SECRET_ENV = "DABBLER_FEED_PAT_TEST";
const SECRET_VALUE = "pat-0123456789abcdef";

function packagingConfig(
  pushLog: string,
  options: { artifacts?: readonly string[]; packArgv?: readonly string[] } = {},
): Record<string, unknown> {
  const artifacts = options.artifacts ?? ["thing-1.0.nupkg"];
  return makeConfig({
    packaging: {
      pack: {
        argv: options.packArgv ?? [process.execPath, "-e", PACK_SRC, "{output}", ...artifacts],
      },
      push: {
        argv: [process.execPath, "-e", PUSH_SRC, pushLog, "{artifact}", "{feed}", "{secret}"],
        feed: FEED,
        secret: SECRET_ENV,
      },
    },
  });
}

function pushes(pushLog: string): Array<{ argv: string[]; env: string[] }> {
  return JSON.parse(readFileSync(pushLog, "utf8")) as Array<{ argv: string[]; env: string[] }>;
}

/** The `packaging` half of a config, so a test can break one field of it. */
function half(config: Record<string, unknown>, which: string): Record<string, unknown> {
  return (config["packaging"] as Record<string, Record<string, unknown>>)[which] as Record<
    string,
    unknown
  >;
}

/**
 * A session that may publish: declared releasable before the work, then
 * verified, and -- as git tells it -- committed, pushed and left with a
 * clean tree. `ahead` is how a test takes the push back.
 */
function publishable(): {
  repo: string;
  sessionsDir: string;
  pushLog: string;
  ahead: (count: number) => void;
  /** Every git argv asked, in order. */
  calls: string[][];
} {
  const { repo, sessionsDir, ahead, calls } = makeAnsweredSandbox({ "widget.py": "WIDGET = 1\n" });
  registerSessionStart(sessionsDir, 1, { engine: "claude-code", provider: "anthropic" });
  declareSessionTask(sessionsDir, { sessionNumber: 1, task: "ship the widget", releasable: true });
  appendRound(repo, 1, {
    round: 1,
    verdict: "VERIFIED",
    blocking: false,
    verifier_model: "gpt-5-4",
    verifier_provider: "openai",
    findings: [],
    completion_tree: snapshotWorktreeTree(repo),
    recorded_at: new Date().toISOString(),
  });
  process.env[SECRET_ENV] = SECRET_VALUE;
  return { repo, sessionsDir, pushLog: join(repo, "..", "pushes.json"), ahead, calls };
}

beforeEach(() => {
  delete process.env["CI"];
  delete process.env[SECRET_ENV];
});

// --- The declaration ------------------------------------------------------------

describe("the declaration", () => {
  // A repository publishes because it said how. Nothing here is inferred
  // from a language nobody named.

  it("loads nothing for a repository that declares nothing", () => {
    assert.equal(loadDeclaration(makeConfig()), null);
    assert.equal(loadTagRelease(makeConfig()), null);
  });

  // The other kind of answer, and it is an answer rather than an absence: a
  // repository that releases by tag has no pack and no push to declare,
  // because the credential that publishes lives in CI and never here.
  it("reads a tag release, which declares no pack and no push", () => {
    const config = makeConfig({ packaging: { release: "tag" } });
    assert.deepEqual(loadTagRelease(config), { kind: "tag" });
    assert.equal(loadDeclaration(config), null);
  });

  // A block claiming both leaves the record unable to say which one it is
  // describing, and the record is the whole point of step (f).
  it("refuses a block that declares a tag release and a pack/push pair", () => {
    const config = makeConfig({
      packaging: { release: "tag", pack: { argv: ["true"] }, push: { argv: ["true"] } },
    });
    assert.throws(() => loadTagRelease(config), PackagingConfigError);
    assert.throws(() => loadDeclaration(config), PackagingConfigError);
  });

  it("refuses a release this framework does not know how to make", () => {
    const config = makeConfig({ packaging: { release: "npm" } });
    assert.throws(() => loadTagRelease(config), PackagingConfigError);
  });

  // Each placeholder is the framework's only route for one fact. A command
  // missing one takes that fact from somewhere the record cannot see -- an
  // ambient credential, a stale output directory, a feed the record names
  // but the command never used.
  for (const [step, placeholder] of [
    ["pack", "{output}"],
    ["push", "{artifact}"],
    ["push", "{feed}"],
    ["push", "{secret}"],
  ] as const) {
    it(`refuses a ${step} command that takes ${placeholder} from elsewhere`, () => {
      const config = packagingConfig("log.json");
      const block = half(config, step);
      block["argv"] = (block["argv"] as string[]).filter((token) => token !== placeholder);
      assert.throws(() => loadDeclaration(config), PackagingConfigError);
      assert.throws(() => loadDeclaration(config), new RegExp(placeholder.replace(/[{}]/g, "\\$&")));
    });
  }

  it("answers a module's own packaging block for its slug, and the root block for a slug without one", () => {
    // One feed declared once at the root; a module with its own feed says
    // so beside its slug under `modules:`. `{version}` is the pack's to
    // name, and a pack that names it says so on the declaration.
    const root = packagingConfig("log.json");
    const config = makeConfig({
      packaging: root["packaging"],
      modules: {
        persister: {
          packaging: {
            pack: { argv: ["dotnet", "pack", "modules/persister", "-o", "{output}", "-p:PackageVersion={version}"] },
            push: { argv: ["dotnet", "nuget", "push", "{artifact}", "--source", "{feed}"], feed: "D:\\feeds\\local" },
          },
        },
        model: {},
      },
    });
    const own = loadDeclaration(config, "persister");
    assert.deepEqual(own?.pack.argv.slice(0, 3), ["dotnet", "pack", "modules/persister"]);
    assert.equal(own?.pack.usesVersion, true);
    assert.equal(own?.push?.feed, "D:\\feeds\\local");
    const inherited = loadDeclaration(config, "model");
    assert.deepEqual(inherited?.push?.feed, FEED);
    assert.equal(inherited?.pack.usesVersion, false);
    assert.deepEqual(loadDeclaration(config, null)?.push?.feed, FEED);
  });

  it("loads a pack with no push, and refuses a push with nothing to send", () => {
    // A pack alone hands its artifacts over from the run's package folder.
    const packOnly = loadDeclaration(makeConfig({ packaging: { pack: { argv: ["x", "{output}"] } } }));
    assert.equal(packOnly?.push, null);
    assert.throws(
      () => loadDeclaration(makeConfig({ packaging: { push: { argv: ["x"], feed: FEED } } })),
      /pack must be a mapping/,
    );
  });

  it("refuses a push that names no feed and one that names no credential", () => {
    for (const [field, message] of [
      ["feed", /must name the feed/],
      ["secret", /must name the credential/],
    ] as const) {
      const config = packagingConfig("log.json");
      half(config, "push")[field] = "";
      assert.throws(() => loadDeclaration(config), message);
    }
  });

  it("refuses a timeout that is not a positive number", () => {
    for (const value of ["soon", 0, -1]) {
      const config = packagingConfig("log.json");
      half(config, "pack")["timeout_seconds"] = value;
      assert.throws(() => loadDeclaration(config), PackagingConfigError, String(value));
    }
  });
});

describe("a feed that takes no credential", () => {
  // csv-model, 2026-09-01: a folder-based NuGet source needs no PAT --
  // `dotnet nuget push … --api-key x` to a directory ignores the key -- but
  // the declaration demanded one anyway, so the operator declared
  // DABBLER_FEED_PAT and exported a placeholder value for a folder on their
  // own disk. The redactor then blanked that word wherever it appeared in
  // captured output, which is the second bite: pick a natural word and watch
  // every occurrence of it vanish from the transcript.

  it("knows a path on disk from a feed on the network, and is unsure in the repository's favour", () => {
    for (const local of [
      "D:/Projects/dabbler-local-feed",
      "C:\\feeds\\local",
      "file:///d/feeds/local",
      "/var/feeds/local",
      "\\\\build\\artifacts",
      "./feed",
      "../shared-feed",
      // Drive-relative, and plainly relative: both name a directory, and
      // neither was recognised until the verifier asked why not.
      "C:feeds\\local",
      "feeds/local",
      "feeds\\local",
    ]) {
      assert.equal(feedTakesCredential(local), false, local);
    }
    for (const remote of [
      "https://pkgs.dev.azure.test/org/_packaging/feed/nuget/v3/index.json",
      "http://nuget.internal/v3/index.json",
      // Ambiguous, and therefore treated as needing one: the only way to
      // drop the requirement is to name something unmistakably local.
      "internal-feed",
      "",
    ]) {
      assert.equal(feedTakesCredential(remote), true, remote);
    }
    // A folder feed spelled relative to the repository reaches the push
    // tool absolute: `dotnet nuget push --source ../feed` answered "The
    // specified source '../feed' is invalid" in the sample, where the same
    // path absolute is taken. Everything else passes as declared.
    const root = process.platform === "win32" ? "D:\\repo" : "/srv/repo";
    assert.equal(feedAsPushed(root, "../shared-feed"), resolve(root, "../shared-feed"));
    assert.equal(feedAsPushed(root, "feeds/local"), resolve(root, "feeds/local"));
    for (const asDeclared of ["file:///d/feeds/local", "/var/feeds/local", "\\\\build\\artifacts", "D:\\feed", "https://nuget.internal/v3/index.json", "internal-feed"]) {
      assert.equal(feedAsPushed(root, asDeclared), asDeclared, asDeclared);
    }
  });

  it("loads a folder feed with no secret and no {secret} placeholder", () => {
    const config = packagingConfig("log.json");
    const push = half(config, "push");
    push["feed"] = "D:/Projects/dabbler-local-feed";
    delete push["secret"];
    push["argv"] = (push["argv"] as string[]).filter((token) => token !== "{secret}");
    assert.equal(loadDeclaration(config)?.push?.secret, "");
  });

  it("still refuses an http feed that names no credential", () => {
    // The requirement is dropped for a folder and for nothing else.
    const config = packagingConfig("log.json");
    delete half(config, "push")["secret"];
    assert.throws(() => loadDeclaration(config), /must name the credential/);
  });
});

// --- Who may publish ------------------------------------------------------------

describe("who may publish", () => {
  // Step (a) decides, step (f) reads. The order is the point: a session that
  // declares after the work is a model choosing in hindsight.

  // Two shapes of the same answer: a session that declared `no`, and one
  // that never declared at all. The read fails closed, so the absent
  // declaration is a refusal rather than an unknown.
  for (const [label, declaration] of [
    ["never declared", null],
    ["declared no", false],
  ] as const) {
    it(`refuses a session that ${label}`, () => {
      const { repo, sessionsDir } = makeAnsweredSandbox();
      const pushLog = join(repo, "..", "pushes.json");
      registerSessionStart(sessionsDir, 1, { engine: "claude-code", provider: "anthropic" });
      if (declaration !== null) {
        declareSessionTask(sessionsDir, {
          sessionNumber: 1,
          task: "refactor only",
          releasable: declaration,
        });
      }
      const run = packageSession(sessionsDir, { config: packagingConfig(pushLog) });
      assert.equal(run.outcome, OUTCOME_REFUSED);
      assert.equal(run.releasable, false);
      assert.match(String(run.refusal), /releasable/);
      assert.equal(existsSync(pushLog), false);
    });
  }

  it("refuses a releasable session in a repository with no feed", () => {
    const { sessionsDir } = publishable();
    const run = packageSession(sessionsDir, { config: makeConfig() });
    assert.equal(run.outcome, OUTCOME_REFUSED);
    assert.match(String(run.refusal), /publishes nothing/);
  });

  it("proves the order by the gates, not by the command sequence", () => {
    // Step (f) runs after (e). "After" means the evidence exists, so work
    // left unpushed refuses the publication rather than shipping a tree the
    // remote has never seen.
    const { sessionsDir, pushLog, ahead } = publishable();
    ahead(1);
    const run = packageSession(sessionsDir, { config: packagingConfig(pushLog) });
    assert.equal(run.outcome, OUTCOME_REFUSED);
    assert.match(String(run.refusal), /pushed_to_remote/);
    assert.equal(existsSync(pushLog), false);
  });

  it("refuses a missing credential before anything is built", () => {
    const { repo, sessionsDir, pushLog } = publishable();
    delete process.env[SECRET_ENV];
    const run = packageSession(sessionsDir, { config: packagingConfig(pushLog) });
    assert.equal(run.outcome, OUTCOME_REFUSED);
    assert.match(String(run.refusal), new RegExp(SECRET_ENV));
    assert.equal(existsSync(packageOutputDir(repo, 1)), false);
  });
});

// --- The publication ------------------------------------------------------------

describe("a release that is a tag", () => {
  // Session 137 landed its work, wrote its release notes, and then could not
  // publish: this repository releases from a tag-driven workflow whose
  // credential is not on any developer's machine, so it declares no pack and
  // no push -- and the publish phase read that as "nothing to publish" while
  // `published_when_releasable` demanded a run. A repository has to be able
  // to SAY that its release is a tag.
  const RELEASING = "3.1.4";

  /** A publishable sandbox whose manifests all carry one stamped version. */
  function taggable(routerVersion = RELEASING): ReturnType<typeof makeAnsweredSandbox> {
    const sandbox = makeAnsweredSandbox({
      "version.json": `{"version": "${RELEASING}"}\n`,
      "packages/router/package.json": `{"version": "${routerVersion}"}\n`,
      "tools/dabbler-ai-orchestration/package.json":
        `{"version": "${RELEASING}", "dependencies": {"dabbler-ai-router": "${RELEASING}"}}\n`,
    });
    registerSessionStart(sandbox.sessionsDir, 1, {
      engine: "claude-code",
      provider: "anthropic",
    });
    declareSessionTask(sandbox.sessionsDir, {
      sessionNumber: 1,
      task: "ship it",
      releasable: true,
    });
    appendRound(sandbox.repo, 1, {
      round: 1,
      verdict: "VERIFIED",
      blocking: false,
      verifier_model: "gpt-5-4",
      verifier_provider: "openai",
      findings: [],
      completion_tree: snapshotWorktreeTree(sandbox.repo),
      recorded_at: new Date().toISOString(),
    });
    return sandbox;
  }

  const TAG_CONFIG = () => makeConfig({ packaging: { release: "tag" } });

  it("makes the tag when origin has none, and records published", () => {
    // Nobody is asked: a session ships unless its plan held it, and the
    // publish phase makes the tag itself once the session verified and landed.
    const { sessionsDir, restore } = taggable();
    try {
      const run = packageSession(sessionsDir, { config: TAG_CONFIG() });
      assert.equal(run.outcome, OUTCOME_PUBLISHED, String(run.refusal));
      assert.deepEqual(run.artifacts, [`vsix-v${RELEASING}`]);
    } finally {
      restore();
    }
  });

  it("records published once origin carries the tag at the commit this session landed", () => {
    const { sessionsDir, remoteTag, restore } = taggable();
    try {
      remoteTag(`vsix-v${RELEASING}`);
      const run = packageSession(sessionsDir, { config: TAG_CONFIG() });
      assert.equal(run.outcome, OUTCOME_PUBLISHED);
      // The tag IS the artifact: it is what CI consumed and what a served
      // version can be traced back to.
      assert.deepEqual(run.artifacts, [`vsix-v${RELEASING}`]);
    } finally {
      restore();
    }
  });

  // The name is not the evidence. A session whose version bump was missed
  // declares a version that was already released FROM AN EARLIER COMMIT --
  // an ordinary release mistake -- and matching on the name alone would file
  // a `published` row for work CI never saw, which is the one claim
  // `published_when_releasable` exists to make impossible.
  it("refuses a tag that names an earlier commit than the one this session landed", () => {
    const { sessionsDir, remoteTag, landedSince, restore } = taggable();
    try {
      remoteTag(`vsix-v${RELEASING}`, EARLIER_COMMIT);
      landedSince(EARLIER_COMMIT, ["packages/router/src/packaging.ts"]);
      const run = packageSession(sessionsDir, { config: TAG_CONFIG() });
      assert.equal(run.outcome, OUTCOME_REFUSED);
      assert.match(String(run.refusal), /released that commit, not this one/);
      assert.match(String(run.refusal), /stamp:version/);
      // The refusal names what shipped-and-changed, rather than prescribing
      // a bump for every reason a tag might not be HEAD.
      assert.match(String(run.refusal), /packages\/router\/src\/packaging\.ts/);
    } finally {
      restore();
    }
  });

  // `dabbler release` is a person's act placed by hand, and the land writes
  // the session's verification bookkeeping AFTER it -- so HEAD moves past
  // the tag by a commit the framework itself made, carrying nothing that
  // ships. Session 137 published 2.0.16 to the Marketplace and could then
  // never record it: eight lines of `change-log.md` and `sessions.json`
  // stood in the way, and the only remedy offered was a version bump that
  // would have shipped a new number for an artifact already built.
  it("records published when only the lifecycle's own bookkeeping followed the tag", () => {
    const { sessionsDir, remoteTag, landedSince, restore } = taggable();
    try {
      remoteTag(`vsix-v${RELEASING}`, EARLIER_COMMIT);
      landedSince(EARLIER_COMMIT, [
        "docs/sessions/change-log.md",
        "docs/sessions/sessions.json",
      ]);
      const run = packageSession(sessionsDir, { config: TAG_CONFIG() });
      assert.equal(run.outcome, OUTCOME_PUBLISHED, String(run.refusal));
      assert.deepEqual(run.artifacts, [`vsix-v${RELEASING}`]);
      // And the row it becomes is one the ledger will take. Asserting the
      // outcome alone is what let 2.0.16 and 2.0.17 reach the Marketplace
      // and be recorded as neither: `packageSession` answered `published`
      // and the append then refused the row for want of `steps`, which a
      // tag release has none of because no command runs in this process.
      assert.doesNotThrow(() => validatePackaging(runAsRecord(run)));
      assert.deepEqual(runAsRecord(run)["steps"], []);
    } finally {
      restore();
    }
  });

  // Ancestry is what keeps round 3's finding answered once equality is
  // relaxed: a tag off this history is not an earlier state of this work,
  // however little appears to have changed since it.
  it("refuses a tag on a commit this work never passed through", () => {
    const { sessionsDir, remoteTag, restore } = taggable();
    try {
      remoteTag(`vsix-v${RELEASING}`, EARLIER_COMMIT);
      const run = packageSession(sessionsDir, { config: TAG_CONFIG() });
      assert.equal(run.outcome, OUTCOME_REFUSED);
      assert.match(String(run.refusal), /not an ancestor of HEAD/);
    } finally {
      restore();
    }
  });

  // An annotated tag -- the kind `dabbler release` makes -- answers on two
  // lines, and only the peeled one is a commit. A reader that took the first
  // would compare a tag object to HEAD and refuse every real release.
  it("reads the commit off an annotated tag's peeled ref", () => {
    const answer = [
      `${"f0f0f0f0".repeat(5)}\trefs/tags/vsix-v1.0.0`,
      `${EARLIER_COMMIT}\trefs/tags/vsix-v1.0.0^{}`,
    ].join("\n");
    assert.equal(taggedCommit(answer, "vsix-v1.0.0"), EARLIER_COMMIT);
    // A lightweight tag answers on one line, which already is the commit.
    assert.equal(
      taggedCommit(`${EARLIER_COMMIT}\trefs/tags/vsix-v1.0.0`, "vsix-v1.0.0"),
      EARLIER_COMMIT,
    );
    assert.equal(taggedCommit("", "vsix-v1.0.0"), null);
  });

  // There is one version and a tag names it, so a repository whose manifests
  // disagree has no version to tag. It is refused before origin is asked at
  // all: the alternative is a tag that names one of two numbers.
  it("refuses when the manifests do not agree on a version", () => {
    const { sessionsDir, remoteTag, restore } = taggable("9.9.9");
    try {
      remoteTag(`vsix-v${RELEASING}`);
      const run = packageSession(sessionsDir, { config: TAG_CONFIG() });
      assert.equal(run.outcome, OUTCOME_REFUSED);
      assert.match(String(run.refusal), /stamp:version/);
    } finally {
      restore();
    }
  });

  it("is published only once the Marketplace serves every identity version.json names", async () => {
    // Six releases of the Visual Studio extension were refused by its
    // publishing tool while each one recorded `published` from its tag.
    const { sessionsDir, repo, restore } = taggable();
    try {
      const tagged = packageSession(sessionsDir, { config: TAG_CONFIG() });
      assert.equal(tagged.outcome, OUTCOME_PUBLISHED, String(tagged.refusal));
      // Named nothing: published by its tag, as before.
      assert.equal(await confirmServed(repo, tagged, { ask: async () => ({ kind: "not-served", newest: null }) }), tagged);

      writeFileSync(
        join(repo, "version.json"),
        JSON.stringify({
          version: RELEASING,
          served_as: [
            { identity: "pub.code", workflow: "publish-code.yml" },
            { identity: "pub.studio", workflow: "publish-studio.yml" },
          ],
        }),
      );
      let studioServed = false;
      const ask = async (identity: string) =>
        identity === "pub.code" || studioServed
          ? ({ kind: "served" } as const)
          : ({ kind: "not-served", newest: "3.1.3" } as const);
      // A clock the pauses move, so the wait is measured as it is in a release.
      let clock = 0;
      const timed = { waitSeconds: 120, everySeconds: 60, now: () => clock, sleep: async (ms: number) => void (clock += ms) };
      const quick = { ...timed, ask };

      const refused = await confirmServed(repo, tagged, quick);
      assert.equal(refused.outcome, OUTCOME_REFUSED);
      assert.deepEqual(refused.unserved, [{ identity: "pub.studio", workflow: "publish-studio.yml" }]);
      assert.match(refused.refusal, /pub\.studio \(the Marketplace serves 3\.1\.3, not 3\.1\.4; publish-studio\.yml publishes it\)/);
      assert.doesNotMatch(refused.refusal, /pub\.code/);
      assert.deepEqual(validatePackaging(runAsRecord(refused))["unserved"], refused.unserved);

      // Asks that time out every time end on the clock, and say nothing was learned rather than "not served".
      clock = 0;
      let asks = 0;
      const timingOut = async () => {
        asks += 1;
        clock += 60_000;
        return { kind: "unknown", why: "the Marketplace could not be reached: timeout" } as const;
      };
      const unknown = await confirmServed(repo, tagged, { ...timed, ask: timingOut });
      assert.ok(clock <= 180_000 && asks <= 4, `asked ${asks} times over ${clock} ms`);
      assert.match(unknown.refusal, /pub\.studio \(nothing was learned: the Marketplace could not be reached: timeout;/);
      assert.doesNotMatch(unknown.refusal, /serves no version|serves [\d.]+, not/);

      // Asked again once it is served, the release is published.
      studioServed = true;
      assert.equal((await confirmServed(repo, tagged, quick)).outcome, OUTCOME_PUBLISHED);
    } finally {
      restore();
    }
  });
});

describe("the publication", () => {
  it("packs once and pushes once per artifact, into the run directory", () => {
    const { repo, sessionsDir, pushLog } = publishable();
    const run = packageSession(sessionsDir, {
      config: packagingConfig(pushLog, { artifacts: ["a-1.0.nupkg", "b-1.0.nupkg"] }),
    });
    assert.equal(run.outcome, OUTCOME_PUBLISHED, String(run.refusal));
    assert.deepEqual(run.artifacts, ["a-1.0.nupkg", "b-1.0.nupkg"]);
    // The same files, compared as the filesystem names them: the push is
    // handed the path the framework resolved, and a fixture that reached its
    // repository through an alias spells the same directory another way.
    assert.deepEqual(
      pushes(pushLog).map((row) => canonicalPath(row.argv[0] as string)),
      run.artifacts.map((name) => canonicalPath(join(packageOutputDir(repo, 1), name))),
    );
    assert.deepEqual(
      run.steps.map((step) => step.step),
      ["pack", "push", "push"],
    );
    // The tree that was verified stays the tree that was verified.
    assert.equal(run.treeDigest, snapshotWorktreeTree(repo));
  });

  it("packs a block with no push into the run directory, pushes nothing, and makes the release tag", () => {
    const { repo, sessionsDir, pushLog, calls } = publishable();
    const run = packageSession(sessionsDir, {
      config: makeConfig({
        packaging: { pack: { argv: [process.execPath, "-e", PACK_SRC, "{output}", "site.zip"] } },
      }),
    });
    assert.equal(run.outcome, OUTCOME_PUBLISHED, String(run.refusal));
    // No version.json here, so the tag is named for the session.
    assert.equal(run.artifacts[0], "site.zip");
    assert.match(String(run.artifacts[1]), /^session-0*1$/);
    assert.ok(existsSync(join(packageOutputDir(repo, 1), "site.zip")));
    assert.deepEqual(run.steps.map((step) => step.step), ["pack"]);
    assert.equal(existsSync(pushLog), false);
    // The tag was made and pushed to origin, not only named in the record.
    const tag = String(run.artifacts[1]);
    assert.ok(calls.some((argv) => argv[0] === "tag" && argv[1] === "-a" && argv[2] === tag), JSON.stringify(calls));
    assert.ok(calls.some((argv) => argv.join(" ") === `push origin ${tag}`), JSON.stringify(calls));
  });

  it("makes a declared folder feed that is not there before the push, and touches a feed with a host not at all", () => {
    // The sample's engine ran mkdir on the feed by hand before declaring
    // its plan: NuGet fails restore on a package source that is a missing
    // folder, and no step can name a path outside the tree.
    const { repo, sessionsDir, pushLog } = publishable();
    const folder = join(repo, "..", `feed-${Date.now()}`);
    const config = packagingConfig(pushLog);
    const push = half(config, "push");
    push["feed"] = folder;
    delete push["secret"];
    push["argv"] = (push["argv"] as string[]).filter((token) => token !== "{secret}");
    assert.equal(existsSync(folder), false);
    const run = packageSession(sessionsDir, { config });
    assert.equal(run.outcome, OUTCOME_PUBLISHED, String(run.refusal));
    assert.ok(existsSync(folder), "the folder feed was made");
    assert.deepEqual(run.notes, [`created the folder feed ${folder}`]);
    // Made before the push, so the push found it there.
    assert.equal(pushes(pushLog)[0]?.argv[1], folder);
    assert.equal(ensureFolderFeed(repo, folder), null);
    assert.equal(ensureFolderFeed(repo, FEED), null);
  });

  it("does not publish a stale artifact from a previous run", () => {
    const { repo, sessionsDir, pushLog } = publishable();
    const output = packageOutputDir(repo, 1);
    mkdirSync(output, { recursive: true });
    writeFileSync(join(output, "last-week-9.9.nupkg"), "old", "utf8");
    const run = packageSession(sessionsDir, { config: packagingConfig(pushLog) });
    assert.deepEqual(run.artifacts, ["thing-1.0.nupkg"]);
    assert.equal(existsSync(join(output, "last-week-9.9.nupkg")), false);
  });

  it("refuses a pack that produced nothing rather than reporting published", () => {
    const { sessionsDir, pushLog } = publishable();
    const run = packageSession(sessionsDir, {
      config: packagingConfig(pushLog, { artifacts: [] }),
    });
    assert.equal(run.outcome, OUTCOME_REFUSED);
    assert.match(String(run.refusal), /nothing to push/);
    assert.equal(existsSync(pushLog), false);
  });

  it("publishes nothing from a pack that dirtied the repository", () => {
    // A build that leaves intermediates behind has produced artifacts from a
    // tree nobody verified. The exit code says it worked; the tree says the
    // result is not about the code that was reviewed, and the tree wins --
    // the same rule a check that mutates its own subject gets.
    const { repo, sessionsDir, pushLog } = publishable();
    const run = packageSession(sessionsDir, {
      config: packagingConfig(pushLog, {
        packArgv: [process.execPath, "-e", DIRTY_PACK_SRC, "{output}", join(repo, "obj.log")],
      }),
    });
    assert.equal(run.outcome, OUTCOME_FAILED);
    assert.equal(run.treeMutated, true);
    assert.notEqual(run.postTreeDigest, run.treeDigest);
    assert.equal(existsSync(pushLog), false);
  });

  it("stops the release at the first rejected push", () => {
    // A feed holding half a release beside a record claiming it published is
    // worse than a failure that stopped where it stopped. CI is on the
    // child-environment allowlist, so the stub exits on it.
    process.env["CI"] = "1";
    const { sessionsDir, pushLog } = publishable();
    const run = packageSession(sessionsDir, {
      config: packagingConfig(pushLog, { artifacts: ["a-1.0.nupkg", "b-1.0.nupkg"] }),
    });
    assert.equal(run.outcome, OUTCOME_FAILED);
    assert.deepEqual(
      run.steps.map((step) => step.step),
      ["pack", "push"],
    );
    assert.equal(pushes(pushLog).length, 1);
  });

  it("records a command that could not start as a failed step", () => {
    // "dotnet is not installed on this machine" belongs in the record beside
    // the command that needed it, not as a crash.
    const { sessionsDir, pushLog } = publishable();
    const run = packageSession(sessionsDir, {
      config: packagingConfig(pushLog, { packArgv: ["definitely-not-a-program-here", "{output}"] }),
    });
    assert.equal(run.outcome, OUTCOME_FAILED);
    assert.equal(run.steps[0]?.exitCode, null);
    assert.match(String(run.steps[0]?.output), /could not start/);
  });

  it("warns when its scratch folder cannot be removed, and the pack's result stands", () => {
    // A .NET build server that inherited TEMP still holds files in it.
    const restore = setScratchRemover(() => "EPERM: operation not permitted");
    try {
      const argv = [process.execPath, "-e", "console.log('packed')"];
      const step = runStep("pack", argv, argv, { cwd: process.cwd(), timeoutSeconds: 30 });
      assert.equal(step.exitCode, 0);
      assert.match(step.output, /packed/);
      assert.match(step.output, /warning: the scratch folder .*dabbler-package-.* was left behind: EPERM/);
    } finally {
      restore();
    }
  });
});

// --- The credential -------------------------------------------------------------

describe("the credential", () => {
  it("reaches the command and no environment", () => {
    // The PAT is substituted into one argv element. The child's environment
    // is the allowlist, so neither the credential nor the operator's other
    // secrets are inherited.
    process.env["DABBLER_ANTHROPIC_API_KEY"] = "sk-should-not-travel";
    try {
      const { sessionsDir, pushLog } = publishable();
      const run = packageSession(sessionsDir, { config: packagingConfig(pushLog) });
      assert.equal(run.outcome, OUTCOME_PUBLISHED, String(run.refusal));
      const row = pushes(pushLog)[0]!;
      assert.equal(row.argv[2], SECRET_VALUE);
      assert.ok(!row.env.includes(SECRET_ENV));
      assert.ok(!row.env.includes("DABBLER_ANTHROPIC_API_KEY"));
    } finally {
      delete process.env["DABBLER_ANTHROPIC_API_KEY"];
    }
  });

  it("keeps the placeholder in the record and scrubs the output", () => {
    // A credential that reaches a log has leaked whether or not it reached an
    // environment, so the recorded command still says `{secret}` and the
    // tool's own echo of it is scrubbed.
    const { sessionsDir, pushLog } = publishable();
    const run = packageSession(sessionsDir, { config: packagingConfig(pushLog) });
    const pushStep = run.steps[run.steps.length - 1];
    assert.match(String(pushStep?.command), /\{secret\}/);
    assert.match(String(pushStep?.output), /pushing with token \{secret\}/);
    assert.ok(!JSON.stringify(runAsRecord(run)).includes(SECRET_VALUE));
  });

  it("leaves a credential too short to scrub in the output as itself", () => {
    // A one- or two-character "secret" would match inside ordinary words and
    // turn the record into redaction confetti. A credential that short is a
    // misconfiguration the record should show plainly.
    assert.equal(redact("a short pat", "short"), "a short pat");
    assert.equal(redact(`echo ${SECRET_VALUE}`, SECRET_VALUE), "echo {secret}");
  });
});

// --- The record -----------------------------------------------------------------

describe("the record", () => {
  it("appends refusals and publications to one validated ledger", () => {
    // A record holding only the successes cannot be read as a history of what
    // was released, so a refusal files beside a publication.
    const { repo, sessionsDir, pushLog } = publishable();
    delete process.env[SECRET_ENV];
    record(sessionsDir, packageSession(sessionsDir, { config: packagingConfig(pushLog) }));
    process.env[SECRET_ENV] = SECRET_VALUE;
    record(sessionsDir, packageSession(sessionsDir, { config: packagingConfig(pushLog) }));
    const rows = readPackaging(repo, 1);
    assert.deepEqual(
      rows.map((row) => row["outcome"]),
      [OUTCOME_REFUSED, OUTCOME_PUBLISHED],
    );
    assert.equal(rows[rows.length - 1]?.["feed"], FEED);
    assert.equal(rows[rows.length - 1]?.["secret_name"], SECRET_ENV);
  });

  it("shows the gates, runs nothing, and refuses to file a dry run", () => {
    // A rehearsal is not an attempt, and a ledger that carried them could not
    // be read as a history of what was released.
    const { repo, sessionsDir, pushLog } = publishable();
    const run = packageSession(sessionsDir, {
      config: packagingConfig(pushLog),
      dryRun: true,
    });
    assert.equal(run.ready, true);
    // Every close gate but published_when_releasable, which the rehearsal
    // leaves unasked: five.
    assert.deepEqual(
      run.gates.map((gate) => gate.passed),
      [true, true, true, true, true],
    );
    assert.equal(existsSync(pushLog), false);
    assert.equal(existsSync(packagingPath(repo, 1)), false);
    assert.throws(() => record(sessionsDir, run), /nothing to file/);
  });

  it("says the block loads on a dry run whose evidence is not there yet, in a releasable session too", () => {
    // The help promises a plan check can name the rehearsal in any session.
    // A releasable session mid-work has no push and no run of record yet by
    // design, and the sample's first releasable session was refused for
    // exactly that when its plan named the rehearsal as a check.
    const { sessionsDir, pushLog, ahead } = publishable();
    ahead(1);
    const rehearsed = packageSession(sessionsDir, { config: packagingConfig(pushLog), dryRun: true });
    assert.equal(rehearsed.ready, false);
    assert.equal(rehearsed.declared, true);
    assert.ok(rehearsed.gates.some((gate) => !gate.passed));
    // The real run keeps refusing: nothing about the gates moved.
    const attempted = packageSession(sessionsDir, { config: packagingConfig(pushLog) });
    assert.equal(attempted.declared, false);
    assert.equal(existsSync(pushLog), false);
  });
});

describe("a rehearsal of the pack", () => {
  it("runs the pack into a scratch output, pushes nothing and files nothing", () => {
    // `--dry-run` runs nothing, so a packaging session it passed handed the
    // next release a pack that failed at once on NETSDK1152.
    const { repo, sessionsDir, pushLog } = publishable();
    const rehearsal = rehearsePack(sessionsDir, { config: packagingConfig(pushLog) });
    assert.equal(rehearsalPassed(rehearsal), true);
    assert.equal(rehearsal.step?.exitCode, 0);
    assert.deepEqual(rehearsal.artifacts, ["thing-1.0.nupkg"]);
    assert.equal(existsSync(pushLog), false);
    assert.equal(existsSync(packagingPath(repo, 1)), false);
    assert.equal(existsSync(packageOutputDir(repo, 1)), false);

    // A pack that wrote part of its output and failed says what it made.
    const partial = `${PACK_SRC}process.exit(3);`;
    const broken = rehearsePack(sessionsDir, {
      config: packagingConfig(pushLog, { packArgv: [process.execPath, "-e", partial, "{output}", "partial.nupkg"] }),
    });
    assert.equal(rehearsalPassed(broken), false);
    assert.equal(broken.step?.exitCode, 3);
    assert.deepEqual(broken.artifacts, ["partial.nupkg"]);
  });

  it("refuses --rehearse beside --dry-run, which runs nothing", async () => {
    const asked = await capture(() => packagingVerb(["--dry-run", "--rehearse"]));
    assert.equal(asked.value, 2);
    assert.match(asked.stderr, /--rehearse: not allowed with argument --dry-run/);
  });
});

describe("the heading a packaging run prints", () => {
  it("names a real run by its outcome, and only a rehearsal as a dry run", () => {
    // A pack-only publish, as the walk's CSV session 3 recorded it.
    const run: PackagingRun = {
      outcome: OUTCOME_PUBLISHED,
      sessionNumber: 3,
      releasable: true,
      refusal: "",
      feed: "origin",
      secretName: "",
      treeDigest: null,
      postTreeDigest: null,
      treeMutated: false,
      artifacts: ["people-api/People.Api.dll", "v0.1.0"],
      gates: [],
      steps: [],
      recordedAt: "2026-09-15T00:51:33.000-04:00",
      ready: false,
      declared: true,
      notes: [],
    };
    const real = renderRun(run, false);
    assert.match(real, new RegExp(`^packaging: ${OUTCOME_PUBLISHED}`));
    assert.doesNotMatch(real, /dry run/);
    assert.match(renderRun(run, true), /^packaging: dry run/);
  });

  it("says why a step that cannot start did not run, rather than that its exit was null", () => {
    // csv-parser's session 4: three packaging runs said `pack: exit null`, the
    // AI ran the same Maven command by hand, saw it work, and cancelled.
    const cannotStart = runStep("pack", ["no-such-packager-anywhere", "package"], ["no-such-packager-anywhere", "package"], {
      cwd: tempDir("pack-"),
      timeoutSeconds: 30,
    });
    assert.equal(cannotStart.exitCode, null);
    const run: PackagingRun = {
      outcome: OUTCOME_FAILED,
      sessionNumber: 4,
      releasable: true,
      refusal: "",
      feed: "",
      secretName: "",
      treeDigest: null,
      postTreeDigest: null,
      treeMutated: false,
      artifacts: [],
      gates: [],
      steps: [cannotStart],
      recordedAt: "2026-09-21T03:31:20.000-04:00",
      ready: false,
      declared: true,
      notes: [],
    };
    const said = renderRun(run, false);
    assert.match(said, /pack: could not start/);
    assert.doesNotMatch(said, /exit null/);
  });
});

describe("a declared command", () => {
  it("runs when its program is a batch shim, as `mvn` and `npm` are on Windows", () => {
    // A `.cmd` cannot be started by a bare spawn: it is `cmd.exe`'s to run.
    // `dotnet` is an executable, so a .NET release never met this and every
    // releasing Maven session on Windows did.
    const dir = tempDir("pack-");
    const windows = process.platform === "win32";
    const shim = join(dir, windows ? "packager.cmd" : "packager");
    writeFileSync(shim, windows ? "@echo packed %1\r\n@exit /b 3\r\n" : "#!/bin/sh\necho packed $1\nexit 3\n", {
      encoding: "utf8",
      mode: 0o755,
    });
    const ran = runStep("pack", [shim, "console-app"], [shim, "console-app"], { cwd: dir, timeoutSeconds: 60 });
    assert.equal(ran.exitCode, 3, ran.output);
    assert.match(ran.output, /packed console-app/);
  });
});

describe("a release stamping its own version", () => {
  it("orders versions as semver does, and heads a CRLF changelog in CRLF", () => {
    assert.equal(isNewerVersion("1.0.0-rc.10", "1.0.0-rc.9"), true);
    assert.equal(isNewerVersion("1.0.0", "1.0.0-rc.10"), true);
    assert.equal(isNewerVersion("1.0.0-rc.1", "1.0.0"), false);
    assert.equal(isNewerVersion("1.10.0", "1.9.9"), true);
    assert.equal(isNewerVersion("1.0.0", "1.0.0"), false);
    const headed = headUnreleased("# Changelog\r\n\r\n## [Unreleased]\r\n\r\n- A thing.\r\n", "2.0.0", "2026-11-29");
    assert.equal(headed, "# Changelog\r\n\r\n## [Unreleased]\r\n\r\n## [2.0.0] — 2026-11-29\r\n\r\n- A thing.\r\n");
  });

  it("writes version.json, runs the stamp, heads the changelog and commits it once; again, it stamps nothing", () => {
    // The repository's own stamp, which reads the version.json written before it.
    const stamp = [process.execPath, "-e", "require('fs').writeFileSync('stamped.txt', require('./version.json').version)"];
    const sandbox = makeAnsweredSandbox({
      "version.json": JSON.stringify({ "//": "the one version", version: "1.2.0", stamp, changelog: "docs/CHANGELOG.md" }),
      "docs/CHANGELOG.md": "# Changelog\n\n## [Unreleased]\n\n### Added\n\n- A thing.\n\n## [1.2.0] — 2026-11-01\n",
      "docs/sessions/sessions.json": JSON.stringify({ schemaVersion: 5, sessions: [{ number: 1, title: "One", status: "not-started" }], outsideCommits: { lookedAt: "old", commits: [] } }),
    });
    try {
      assert.equal(stampRelease(sandbox.repo, "1.3.0", "2026-11-29"), null);
      // Accounted for before the push: a release refused after this starts again without its stamp being listed.
      const wrote = sandbox.calls.filter((args) => args[0] === "commit" || args[0] === "push").map((args) => (args[0] === "push" ? "push" : args.at(-1)));
      assert.deepEqual(wrote.slice(-2), ["docs/sessions/sessions.json", "push"]);
      const version = JSON.parse(readFileSync(join(sandbox.repo, "version.json"), "utf8")) as Record<string, unknown>;
      assert.deepEqual(version, { "//": "the one version", version: "1.3.0", stamp, changelog: "docs/CHANGELOG.md" });
      assert.equal(readFileSync(join(sandbox.repo, "stamped.txt"), "utf8"), "1.3.0");
      assert.match(
        readFileSync(join(sandbox.repo, "docs", "CHANGELOG.md"), "utf8"),
        /## \[Unreleased\]\n\n## \[1\.3\.0\] — 2026-11-29\n\n### Added\n\n- A thing\./,
      );
      const stamps = () => sandbox.calls.filter((args) => args[0] === "commit" && args[2]!.startsWith("Stamp 1.3.0\n"));
      assert.equal(stamps().length, 1);
      assert.ok(sandbox.calls.some((args) => args[0] === "push"));

      assert.equal(stampRelease(sandbox.repo, "1.3.0", "2026-11-30"), null);
      assert.equal(stamps().length, 1, "run again, it commits nothing");
      assert.doesNotMatch(readFileSync(join(sandbox.repo, "docs", "CHANGELOG.md"), "utf8"), /2026-11-30/);
      assert.match(String(stampRelease(sandbox.repo, "1.2.9", "2026-11-30")), /1\.2\.9 is not newer/);
    } finally {
      sandbox.restore();
    }
  });
});

describe("what the Marketplace says it serves", () => {
  it("reads the versions out of a gallery answer, newest first", () => {
    // The parsing is here and the network call is not: a test that asked the
    // Marketplace would be a test of the Marketplace, green or red for
    // reasons that have nothing to do with this repository.
    assert.deepEqual(
      servedVersions({
        results: [
          {
            extensions: [
              {
                extensionName: "dabbler-ai-orchestration",
                versions: [{ version: "2.0.0" }, { version: "1.0.4" }],
              },
            ],
          },
        ],
      }),
      ["2.0.0", "1.0.4"],
    );
  });

  it("separates a query that matched nothing from an answer it cannot read", () => {
    // Two different facts, and only one of them is about the release. A
    // query that matched no extension IS "the Marketplace serves nothing";
    // an answer in a shape this reader does not recognise says nothing at
    // all, and reporting it as a missing version would tell an operator
    // mid-release that their publish failed on the evidence of a schema
    // change.
    assert.deepEqual(servedVersions({ results: [] }), []);
    assert.deepEqual(servedVersions({ results: [{ extensions: [] }] }), []);
    for (const unreadable of [{}, null, { results: {} }, { results: [{}] }]) {
      assert.deepEqual(servedVersions(unreadable), null);
    }
    // A recognised shape whose version entries are not versions is empty,
    // not unreadable: the rows are there and none of them names one.
    assert.deepEqual(servedVersions({ results: [{ extensions: [{ versions: [{}, 3] }] }] }), []);
  });
});

describe("what a release is served as", () => {
  it("reads version.json's served_as, names none where it says nothing, and refuses a malformed entry", () => {
    const root = tempDir("served-as-");
    const write = (doc: unknown) => writeFileSync(join(root, "version.json"), JSON.stringify(doc));
    write({ version: "1.0.0" });
    assert.deepEqual(servedAs(root), []);
    write({ version: "1.0.0", served_as: [{ identity: "pub.ext", workflow: "publish.yml" }] });
    assert.deepEqual(servedAs(root), [{ identity: "pub.ext", workflow: "publish.yml" }]);
    write({ version: "1.0.0", served_as: [{ identity: "no-publisher", workflow: "publish.yml" }] });
    assert.throws(() => servedAs(root), PackagingConfigError);
  });
});
