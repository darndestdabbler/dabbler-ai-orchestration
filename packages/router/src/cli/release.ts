// `dabbler release` -- the release tag, made by hand.
//
// The publish phase of a driven session makes the same tag itself: a
// session ships unless its plan held it, publication is preapproved after
// the first release, and the verb asks nobody. This is the same act for a
// typed session, or for an operator finishing a publish the phase could
// not: it holds the version, refuses a dirty tree, tags and pushes.
//
// **What it never does:** publish. It pushes an annotated tag, and CI's
// tag-driven workflow does the publishing with a credential this process
// never sees. There is no PAT here and no token; the only network call is
// the one `--verify-install` makes to ask what is actually served.
//
// **One artifact, since 2026-09-02.** There were two -- the router to npm
// and the extension to the Marketplace, in that order, because a Marketplace
// version whose npm half was missing is a broken half-release. npm is
// retired: the extension BUNDLES the router (`dist/dabbler.cjs` is the same
// command, and the terminal shim points at it), so `npm i -g` bought a CLI
// on a machine with no extension, which nothing here needs. In v1 the PyPI
// dependency was real, because a Python CLI had no other delivery route; the
// port removed it, and this verb stopped pretending otherwise.

import { repoRootFor, resolveSessionsDir, SessionsRootNotFoundError } from "../evidence.ts";
import { runGit } from "../journal.ts";
import {
  PackagingConfigError,
  marketplaceServes,
  pushReleaseTag,
  releaseVersion,
  servedAs,
  tagsFor,
} from "../packaging.ts";
import { writeErr, writeOut } from "./output.ts";
import { underRule } from "../rules.ts";

const EXIT_OK = 0;
const EXIT_REFUSED = 1;
const EXIT_USAGE = 2;

function usage(): string {
  return [
    "usage: dabbler release [-h] [--sessions-dir SESSIONS_DIR]",
    "                       [--dry-run] [--verify-install]",
    "",
    "  Tags the release: one tag, one artifact, and nobody is asked. A session",
    "  that must not ship says so in its plan, before the work.",
    "  CI publishes from the tag; no credential is read or written here.",
    "",
    "options:",
    "  --dry-run                print what it would tag and stop",
    "  --verify-install         ask the Marketplace whether it serves this version",
    "                           under each identity version.json's served_as names",
    "  --sessions-dir PATH      the sessions root; derived from the cwd when absent",
    "  -h, --help               show this message",
    "",
  ].join("\n");
}

export function releaseVerb(argv: string[]): Promise<number> {
  return run(argv);
}

// Async only because the Marketplace check is a network read; every other
// path answers without awaiting anything.
async function run(argv: string[]): Promise<number> {
  if (argv.includes("-h") || argv.includes("--help")) {
    writeOut(usage());
    return EXIT_OK;
  }
  let sessionsDirArg: string | undefined;
  let dryRun = false;
  let verifyInstall = false;
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--sessions-dir") {
      sessionsDirArg = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--dry-run") {
      dryRun = true;
      continue;
    }
    if (token === "--verify-install") {
      verifyInstall = true;
      continue;
    }
    writeErr(`${usage()}dabbler release: unrecognized arguments: ${token}\n`);
    return EXIT_USAGE;
  }

  let root: string | null;
  try {
    root = repoRootFor(resolveSessionsDir(sessionsDirArg));
  } catch (error) {
    if (!(error instanceof SessionsRootNotFoundError)) throw error;
    writeErr(`release: ${error.message}\n`);
    return EXIT_USAGE;
  }
  if (root === null) {
    writeErr("release: not inside a git repository\n");
    return EXIT_USAGE;
  }

  // One version, asked once. Both tags, the brief and the install check are
  // built from it, so a repository whose halves disagree gets no further
  // than this sentence.
  const agreed = releaseVersion(root);
  if (agreed.version === null) {
    writeErr(`release: refused -- ${agreed.reason}.\n`);
    return EXIT_REFUSED;
  }
  const version = agreed.version;

  if (verifyInstall) return checkInstall(root, version);

  const tags = tagsFor("publish", version);
  writeOut(`release: ${version} ships as, in order:\n`);
  for (const tag of tags) writeOut(`  ${tag}\n`);
  if (dryRun) {
    writeOut("\n(--dry-run: nothing was tagged or pushed)\n");
    return EXIT_OK;
  }

  // The tree must be exactly what was verified. A tag naming a commit that
  // is not what the suite ran against is a release of something nobody
  // tested, and it is the release that is hardest to reason about later.
  const dirty = runGit(root, ["status", "--porcelain"]);
  if (dirty.code !== 0 || dirty.stdout.trim() !== "") {
    writeErr(
      underRule(10, "release: refused -- the working tree is not clean, so a tag here " +
        "would name a commit that is not what was verified. Nothing was " +
        "tagged.\n"),
    );
    return EXIT_REFUSED;
  }

  for (const tag of tags) {
    const why = pushReleaseTag(root, tag);
    if (why !== null) {
      writeErr(`release: refused -- ${why}\n`);
      return EXIT_REFUSED;
    }
    writeOut(`release: ${tag} is on origin\n`);
  }
  writeOut(
    "\nCI publishes from this tag, and the `marketplace` environment asks a " +
      "person to approve the job before it runs. `dabbler release " +
      "--verify-install` then asks the Marketplace whether it serves this " +
      "version under each identity `version.json` names, which is the check " +
      "that a green workflow and a published extension are the same fact.\n",
  );
  return EXIT_OK;
}

/**
 * Ask the Marketplace whether it serves `version` under each identity this
 * repository names, one line each. Refused where any is not served, where
 * nothing was learned about one, or where the repository names none -- then
 * there is nothing to ask, and nothing asked is not a release confirmed.
 */
export async function checkInstall(root: string, version: string): Promise<number> {
  let identities;
  try {
    identities = servedAs(root);
  } catch (error) {
    if (!(error instanceof PackagingConfigError)) throw error;
    writeErr(`release: refused -- ${error.message}\n`);
    return EXIT_REFUSED;
  }
  if (identities.length === 0) {
    writeOut(
      "release: version.json names no identity under served_as, so there is " +
        "nothing to ask the Marketplace about.\n",
    );
    return EXIT_REFUSED;
  }
  let every = true;
  for (const { identity, workflow } of identities) {
    const served = await marketplaceServes(identity, version);
    if (served.kind === "served") {
      writeOut(`release: the Marketplace serves ${version} for ${identity}.\n`);
      continue;
    }
    every = false;
    writeOut(
      served.kind === "unknown"
        ? `release: ${served.why}, so nothing was learned about ${identity}. That is not the same as it serving nothing.\n`
        : `release: the Marketplace does not serve ${version} for ${identity}` +
            (served.newest === null ? ", nor any version of it" : `; the newest it serves is ${served.newest}`) +
            `. ${workflow} publishes it: it may not have finished, may be waiting for its approval, or may have failed.\n`,
    );
  }
  return every ? EXIT_OK : EXIT_REFUSED;
}

