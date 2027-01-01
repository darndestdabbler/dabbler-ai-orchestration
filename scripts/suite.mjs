#!/usr/bin/env node
// The doors into this repository's suites.
//
//   node scripts/suite.mjs container [test paths...]
//   node scripts/suite.mjs host      [test paths...]
//   node scripts/suite.mjs extension [spec paths...]
//
// `extension` runs the VS Code extension's mocha suite in the same container,
// through the package's own `run-unit.mjs`. It is there for what the container
// does NOT have: no `claude`, no Copilot login and no provider keys, which is
// the GitHub runner's environment. On this host the operator's own machine
// answered for tests that CI then failed. Those tests link against the
// router's built bundle, `packages/router/dist/index.cjs`, and not its source,
// so this door builds that bundle from the tree first -- on the host, because
// the container never writes the operator's `dist`.
//
// `container` runs the platform-independent tests in a CPU-bounded Podman
// container, which is where nearly all of them belong: 360 seconds on this
// Windows host against 17.7 seconds there, and the cost is not the clock but
// the keyboard -- six minutes of relentless spawning on the scheduler the
// editor shares leaves the operator typing one character every two or three
// seconds. `host` runs the few that prove something about Windows and cannot
// be proved anywhere else.
//
// Both are declared as suites in `dabbler.yaml` and both are the run of
// record. `docs/design/suite-runners.md` carries the measurement, says why CI
// stays on `windows-latest`, and names every test that is on the host.
//
// Plain JavaScript, like `run-ts.mjs`: this runs the suite, so it cannot need
// the suite's toolchain to start.

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const IMAGE = "dabbler-suite:local";
/** Where the image records the Containerfile it was built from. */
const LABEL = "dabbler.containerfile.sha256";
const TEST_ROOT = "packages/router/test";
const EXTENSION_PACKAGE = "tools/dabbler-ai-orchestration";
export const EXTENSION_TEST_ROOT = `${EXTENSION_PACKAGE}/src/test/suite`;
const MEMBERSHIP = join(ROOT, "scripts", "suite-membership.json");

/**
 * The three dependency volumes. They hold Linux `node_modules` and are
 * mounted OVER the three directories the bind mount exposes, so the
 * operator's Windows `node_modules` is never read and never written -- the
 * two trees are different builds of the same dependencies and sharing one
 * would corrupt both.
 */
const VOLUMES = [
  { name: "dabbler-nm-root", mount: "/repo/node_modules" },
  { name: "dabbler-nm-router", mount: "/repo/packages/router/node_modules" },
  { name: "dabbler-nm-ext", mount: "/repo/tools/dabbler-ai-orchestration/node_modules" },
];

/**
 * Where the volumes record WHICH install they hold. See `ensureVolumes`: the
 * question is never "is something installed" but "is what is installed the
 * install this lockfile asks for".
 */
const STAMP = "/repo/node_modules/.dabbler-install";

/**
 * What runs, in both doors, so the two cannot drift into running the suite
 * differently. `--test-concurrency=4` is D246 and is a different protection
 * from the container: it bounds the workers inside whichever machine is
 * running them. The `--import` preload is `no-git.ts`, which fails a worker
 * that spawns git outside the walkthroughs and names the test file.
 */
const NODE_TEST = [
  "--test",
  "--test-concurrency=4",
  // TAP, asked for rather than inherited. `node --test` picks its reporter
  // from whether stdout is a terminal, and the two doors run different Node
  // versions -- the host answered `spec` here even through a pipe, which
  // carries no `failureType`, so the cancelled-test guard below was reading a
  // format that cannot say a test was cancelled. A guard that silently sees
  // nothing is the defect it exists to catch.
  "--test-reporter=tap",
  "--import",
  "./packages/router/test/support/no-git.ts",
];

/**
 * The host-only test files, by repository-relative path, from the manifest
 * that carries the reason each one is there. Exported so
 * `check-suite-membership.mjs` reads the same list the runner runs: two
 * readings of which tests are where is how a suite quietly stops proving
 * something.
 */
export function hostOnly() {
  const manifest = JSON.parse(readFileSync(MEMBERSHIP, "utf8"));
  return manifest.host_only.map((entry) => entry.file);
}

/** The extension spec files kept off the container, from the same manifest. */
export function extensionHostOnly() {
  const manifest = JSON.parse(readFileSync(MEMBERSHIP, "utf8"));
  return (manifest.extension_host_only ?? []).map((entry) => entry.file);
}

/** Every test file under a root, in the one spelling the rest of this file uses. */
function testsUnder(root) {
  return readdirSync(join(ROOT, root), { recursive: true })
    .map((name) => `${root}/${String(name).split("\\").join("/")}`)
    .filter((path) => path.endsWith(".test.ts"))
    .sort();
}

/** Every router test file. */
export function allTests() {
  return testsUnder(TEST_ROOT);
}

/** Every extension spec file. */
export function allExtensionTests() {
  return testsUnder(EXTENSION_TEST_ROOT);
}

/** Paths as the selector appends them, in the one spelling to compare in. */
function normalize(path) {
  return path.split("\\").join("/").replace(/^\.\//, "");
}

/**
 * Which door a test file belongs to.
 *
 * Both suites declare the same `test_roots`, because both draw from the same
 * directory, so the selector offers each of them every changed test file --
 * and a runner that simply ran what it was handed would run `copilot.test.ts`
 * in the container, where it hangs. Each runner takes its own and says out
 * loud which paths it declined and to which suite they went, because a
 * silently dropped test is the failure this whole split exists to prevent.
 */
function partition(mode, paths) {
  const host = new Set(hostOnly().map(normalize));
  const mine = [];
  const theirs = [];
  for (const path of paths) {
    const owned = host.has(normalize(path)) === (mode === "host");
    (owned ? mine : theirs).push(path);
  }
  return { mine, theirs };
}

/**
 * The tests a selected test brings with it. The framework selects a source
 * file's tests by name, and the walk that drives a session end to end is
 * named after no file -- so a change to the phase machine (`drive.ts`,
 * `driver.ts`) was measured by a run that skipped the one suite that walks
 * it. Likewise the `configure` verb is exercised through the configuration
 * and projection suites, named after other files. This repository's rule,
 * applied to what the selector hands over.
 */
const COMPANIONS = {
  "packages/router/test/drive.test.ts": ["packages/router/test/walk-session.test.ts"],
  "packages/router/test/driver.test.ts": ["packages/router/test/walk-session.test.ts"],
  "packages/router/test/configure.test.ts": [
    "packages/router/test/configuration.test.ts",
    "packages/router/test/projection.test.ts",
  ],
};

/** `paths` with each one's companions added once, in the order first named. */
export function withCompanions(paths) {
  const out = [...paths];
  const have = new Set(paths.map(normalize));
  for (const path of paths) {
    for (const companion of COMPANIONS[normalize(path)] ?? []) {
      if (have.has(companion)) continue;
      have.add(companion);
      out.push(companion);
      note(`added ${companion}: ${normalize(path)} selects it`);
    }
  }
  return out;
}

/** Exit 2 is "could not run", the spelling `run-ts.mjs` already uses here. */
const CANNOT_RUN = 2;

function note(message) {
  process.stderr.write(`suite: ${message}\n`);
}

/** A stop a developer can act on: what refused, and the command that fixes it. */
function stop(what, remedy) {
  process.stderr.write(`suite: ${what}\n`);
  process.stderr.write(`suite: ${remedy}\n`);
  process.exit(CANNOT_RUN);
}

function podman(args, stdio = "pipe") {
  return spawnSync("podman", args, { cwd: ROOT, stdio, encoding: "utf8" });
}

/**
 * Podman answering, or a stop that names it.
 *
 * Never a fall back to the host. A runner that quietly ran somewhere else
 * would be the same defect as a runner that reads a cancelled test as a pass:
 * the suite would still be green and would have stopped proving what it says
 * it proves.
 */
function requirePodman() {
  const probe = podman(["info", "--format", "{{.Host.Arch}}"]);
  if (probe.error && probe.error.code === "ENOENT") {
    stop(
      "podman is not on PATH, and the container suite has no other door.",
      "Install Podman Desktop, or run the host suite instead: node scripts/suite.mjs host",
    );
  }
  if (probe.status !== 0) {
    stop(
      "podman is installed but its machine is not answering.",
      "Start it: podman machine start",
    );
  }
}

/**
 * The image, built from the `Containerfile` beside `dabbler.yaml` -- and
 * rebuilt when that file changes.
 *
 * The tag is not the identity. An image that merely EXISTS under this name
 * may have been built from an older Containerfile, and this repository has
 * already paid for that reading once: `git` and `procps` went into the image
 * because tests failed without them, and an image cached by tag alone would
 * have gone on failing those tests while the Containerfile said they were
 * fixed. So the build stamps the file's digest on the image as a label and
 * this compares it, which makes the Containerfile the thing that decides.
 */
function ensureImage() {
  const want = createHash("sha256")
    .update(readFileSync(join(ROOT, "Containerfile")))
    .digest("hex");
  const stamped = podman([
    "image",
    "inspect",
    IMAGE,
    "--format",
    `{{index .Labels "${LABEL}"}}`,
  ]);
  if (stamped.status === 0 && String(stamped.stdout).trim() === want) return;

  note(
    stamped.status === 0
      ? `Containerfile has changed since ${IMAGE} was built; rebuilding`
      : `building ${IMAGE} from Containerfile (first run only)`,
  );
  const built = podman(
    [
      "build",
      "--tag",
      IMAGE,
      "--label",
      `${LABEL}=${want}`,
      "--file",
      join(ROOT, "Containerfile"),
      ROOT,
    ],
    "inherit",
  );
  if (built.status !== 0) {
    stop(
      `podman could not build ${IMAGE} from Containerfile.`,
      "Read the build output above; it is podman's own account of what failed.",
    );
  }
}

function mountArgs() {
  const args = ["--volume", `${ROOT}:/repo`];
  for (const volume of VOLUMES) {
    args.push("--volume", `${volume.name}:${volume.mount}`);
  }
  return args;
}

/**
 * The dependency volumes, holding the install THIS lockfile asks for.
 *
 * A volume with nothing in it is populated rather than run against: `node
 * --test` over a tree with no `node_modules` does not fail loudly, it reports
 * the tests it could load, which is a suite with nothing in it reading as a
 * suite that passed.
 *
 * But presence is not the question, currency is. The volumes outlive the
 * checkout by design -- that is what makes them worth having -- so a branch
 * that adds or moves a dependency leaves them holding the previous install,
 * and a run against those is a green suite that proved the wrong tree. So the
 * volumes carry a stamp of the `package-lock.json` they were built from, and
 * a lockfile that does not match it is a reinstall. The stamp is written only
 * after `npm ci` succeeds, so an interrupted install is not mistaken for a
 * complete one.
 *
 * `dist` is the other point of care: the router's `prepare` builds
 * `packages/router/dist`, which is on the bind mount, and the container must
 * never write the operator's bundle. `--ignore-scripts` is not enough: npm 10
 * runs a workspace link's `prepare` even under it, and that is what rebuilt the
 * bundle in the middle of session 420. So the install also gets a throwaway
 * tmpfs over `dist`, and whatever `prepare` writes is discarded with the
 * container. Nothing the tests do needs a lifecycle script; the tests read
 * TypeScript sources directly, which Node strips itself.
 */
function ensureVolumes() {
  for (const volume of VOLUMES) {
    if (podman(["volume", "exists", volume.name]).status === 0) continue;
    note(`creating dependency volume ${volume.name}`);
    if (podman(["volume", "create", volume.name]).status !== 0) {
      stop(
        `podman could not create the dependency volume ${volume.name}.`,
        `Inspect it: podman volume inspect ${volume.name}`,
      );
    }
  }

  // The lockfile's own digest, compared with the one the volumes were built
  // from. Not directory emptiness: this is one workspace install across three
  // volumes and npm hoists the router's dependencies to the root, so
  // `packages/router/node_modules` is LEGITIMATELY empty afterwards -- read as
  // "empty means unpopulated", that volume asks for a fresh `npm ci` on every
  // run, forever. And not mere presence either: that answers "something is
  // installed" when the question is "is it this lockfile's install".
  const populate =
    `want=$(sha256sum /repo/package-lock.json | cut -d' ' -f1); ` +
    `have=$(cat ${STAMP} 2>/dev/null || true); ` +
    'if [ "$want" != "$have" ]; then ' +
    'if [ -n "$have" ]; then ' +
    'echo "suite: package-lock.json has moved since these volumes were built; npm ci into them" >&2; ' +
    "else " +
    'echo "suite: the dependency volumes carry no install for this lockfile; npm ci into them" >&2; ' +
    "fi; " +
    // The stamp follows a successful install and never precedes one: written
    // first, an interrupted `npm ci` would leave a half-populated volume
    // claiming to be this lockfile's, and every run after it would believe
    // the claim.
    `npm ci --ignore-scripts && printf %s "$want" > ${STAMP}; ` +
    "fi";
  const result = podman(
    [
      "run",
      "--rm",
      ...mountArgs(),
      "--tmpfs",
      "/repo/packages/router/dist",
      "--workdir",
      "/repo",
      IMAGE,
      "sh",
      "-c",
      populate,
    ],
    "inherit",
  );
  if (result.status !== 0) {
    stop(
      "the dependency volumes could not be populated.",
      "Read npm's output above; the volumes are podman's, and `podman volume rm dabbler-nm-root dabbler-nm-router dabbler-nm-ext` starts them over.",
    );
  }
}

// --- A cancelled test is not a pass -------------------------------------------
//
// `node --test` counts a cancelled test outside `# fail`. A file whose tests
// hang reports `# fail 0` with thirty-two of them `cancelledByParent`, and a
// runner reading the failure count calls that green -- having silently
// stopped proving whatever those tests proved. That is not hypothetical: it
// is `copilot.test.ts` on Linux, which is why one file is on the host.

/**
 * The cancelled tests in a TAP stream, each with the file it came from.
 *
 * Exported because `check-cancelled-guard.mjs` proves it against a canned
 * stream: a guard nobody exercises is a guard that can fail silently, which
 * is the defect it exists to catch.
 */
export function scanCancelled(tap) {
  const cancelled = [];
  let pending = null;
  for (const raw of String(tap).split(/\r?\n/)) {
    const line = raw.trim();
    const failed = /^not ok\s+\d+\s+-\s+(.*)$/.exec(line);
    if (failed !== null) {
      pending = { name: failed[1].trim(), file: null, type: null, cancelled: false };
      continue;
    }
    if (pending === null) continue;
    if (line === "...") {
      if (pending.cancelled) cancelled.push(pending);
      pending = null;
      continue;
    }
    const where = /^location:\s*'(.*?)(?::\d+)*'$/.exec(line);
    if (where !== null && pending.file === null) {
      // The container says `/repo/...`; the host says the path it was given.
      pending.file = where[1].replace(/^\/repo\//, "");
    }
    const kind = /^type:\s*'(\w+)'$/.exec(line);
    if (kind !== null) pending.type = kind[1];
    if (/^failureType:\s*'cancelledByParent'$/.test(line)) pending.cancelled = true;
  }
  return cancelled;
}

/** What `# cancelled N` said, or 0 where the stream carried no summary. */
export function cancelledCount(tap) {
  const summary = /^# cancelled (\d+)$/m.exec(String(tap));
  return summary === null ? 0 : Number(summary[1]);
}

/**
 * The verdict on a finished run: the child's own status, unless the run
 * carried a cancelled test and the child was about to call that a pass.
 */
export function verdict(tap, status) {
  const entries = scanCancelled(tap);
  const counted = cancelledCount(tap);
  if (entries.length === 0 && counted === 0) return { status, cancelled: [], counted: 0 };
  return { status: status === 0 ? 1 : status, cancelled: entries, counted };
}

/**
 * Say what stopped being proved, by name and by file. Exported with
 * `verdict`, because a guard that decided correctly and printed nothing
 * useful would leave the next reader with a red run and no name in it.
 */
export function announceCancelled({ cancelled, counted }) {
  if (cancelled.length === 0 && counted === 0) return;
  note(
    `${counted || cancelled.length} test(s) were CANCELLED and did not run. ` +
      "node --test counts these outside `# fail`, so a run read by its failure " +
      "count would call this green while it had stopped proving them:",
  );
  const tests = cancelled.filter((entry) => entry.type !== "suite");
  for (const entry of tests.length > 0 ? tests : cancelled) {
    note(`  ${entry.file ?? "(file not stated)"} :: ${entry.name}`);
  }
  if (cancelled.length === 0) {
    note("  the summary counted them; the stream named none, which is itself worth reading.");
  }
}

/**
 * Run a child, stream its output through untouched, and watch the TAP for
 * cancelled tests. Untouched matters: this output is the run of record, and a
 * runner that rewrote it would be recording its own account of the run rather
 * than the run. Resolves with the guarded status and the TAP it read.
 */
function runWatched(program, argv) {
  return new Promise((done) => {
    const child = spawn(program, argv, { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] });
    let tap = "";
    child.stdout.on("data", (chunk) => {
      tap += chunk.toString();
      process.stdout.write(chunk);
    });
    child.stderr.on("data", (chunk) => process.stderr.write(chunk));
    child.on("error", (error) => {
      process.stderr.write(`suite: ${error.message}\n`);
      done({ status: CANNOT_RUN, tap });
    });
    child.on("close", (status) => {
      const outcome = verdict(tap, status ?? CANNOT_RUN);
      announceCancelled(outcome);
      done({ status: outcome.status, tap });
    });
  });
}

// --- A long list says how far it has got --------------------------------------
//
// One `node --test` over seventy files says nothing until all seventy are
// done, which is minutes of a run nobody can tell from a hung one. The list
// runs in batches of whole files, one after another, and each batch's end is
// one line in the router's own format, so the Dabbler Terminal draws it as
// one of its own lines. Sequential on purpose: batches side by side would be
// the one silent run again.

/** Whole files per batch. */
export const BATCH_FILES = 10;

/** What a TAP stream's summary said for one counter, or 0 where it said nothing. */
function summaryCount(tap, counter) {
  const said = new RegExp(`^# ${counter} (\\d+)$`, "m").exec(String(tap));
  return said === null ? 0 : Number(said[1]);
}

function clock() {
  const now = new Date();
  return [now.getHours(), now.getMinutes(), now.getSeconds()].map((part) => String(part).padStart(2, "0")).join(":");
}

/**
 * `tests` in order, `size` whole files at a time, each batch awaited before
 * the next starts. `runOne(batch)` resolves with `{ status, tap }`; the run's
 * status is the worst batch's, so one red batch is a red run. `say` is where
 * the progress lines go.
 */
export async function runBatches(tests, runOne, size = BATCH_FILES, say = (line) => process.stdout.write(line)) {
  let worst = 0;
  let done = 0;
  let passed = 0;
  let failed = 0;
  for (let at = 0; at < tests.length; at += size) {
    const batch = tests.slice(at, at + size);
    const { status, tap } = await runOne(batch);
    if (status > worst) worst = status;
    done += batch.length;
    passed += summaryCount(tap, "pass");
    failed += summaryCount(tap, "fail");
    say(`dabbler [${clock()}] suite-batch files=${done}/${tests.length} passed=${passed} failed=${failed}\n`);
  }
  return worst;
}

/** `podman run` of one command in the suite's container, bounded and reaped. */
function containerArgv(command) {
  return [
    "run",
    "--rm",
    // An init as PID 1, and it is not hygiene -- it is what makes two tests
    // true. The suite kills a grandchild and then asks whether it is gone;
    // an orphan whose parent has died is reparented to PID 1, and a PID 1
    // that does not reap leaves it a zombie, which `process.kill(pid, 0)`
    // answers for exactly as it answers for a live process. Without this the
    // tests read a reaped tree as a tree that survived.
    "--init",
    // Four cores, which is what keeps the box the operator's while the run of
    // record runs. The container is not faster because it has more; it is
    // faster because a spawn inside it is eight and a half times cheaper.
    "--cpus",
    "4",
    ...mountArgs(),
    "--workdir",
    "/repo",
    IMAGE,
    ...command,
  ];
}

function prepareContainer() {
  requirePodman();
  ensureImage();
  ensureVolumes();
}

function runContainer(tests) {
  prepareContainer();
  return runBatches(tests, (batch) => runWatched("podman", containerArgv(["node", ...NODE_TEST, ...batch])));
}

function runHost(tests) {
  return runBatches(tests, (batch) => runWatched(process.execPath, [...NODE_TEST, ...batch]));
}

/**
 * The router's bundle, built on the host from the source in the tree. The
 * extension's specs link against `packages/router/dist/index.cjs`, and a
 * bundle built before a router change lets them pass against code that is no
 * longer there. A build that fails is a suite that could not run.
 */
function buildRouter() {
  const built = spawnSync(process.execPath, ["build.mjs"], {
    cwd: join(ROOT, "packages", "router"),
    stdio: "inherit",
  });
  if (built.status !== 0) {
    stop(
      "the router's bundle could not be built, and the extension's tests link against it.",
      "Read the build output above, or run it yourself: npm run build -w dabbler-ai-router",
    );
  }
}

/**
 * The extension's mocha suite, in the container, against a router bundle
 * built first on the host. Mocha's reporter is not TAP and counts nothing as
 * cancelled, so its own exit status is the verdict. With no specs asked for,
 * `run-unit.mjs` runs the whole suite -- unless the manifest keeps a spec on
 * the host, in which case the rest are named.
 */
function runExtension(asked) {
  const host = new Set(extensionHostOnly().map(normalize));
  const offered = asked.length === 0 && host.size > 0 ? allExtensionTests() : asked;
  const specs = [];
  for (const path of offered) {
    if (host.has(normalize(path))) note(`declined ${path}: it is kept on the host`);
    else specs.push(path);
  }
  if (offered.length > 0 && specs.length === 0) {
    note(`nothing for the extension suite among the ${offered.length} path(s) offered`);
    return 0;
  }
  buildRouter();
  prepareContainer();
  return new Promise((done) => {
    const child = spawn(
      "podman",
      containerArgv(["node", `${EXTENSION_PACKAGE}/scripts/run-unit.mjs`, ...specs]),
      { cwd: ROOT, stdio: "inherit" },
    );
    child.on("error", (error) => {
      note(error.message);
      done(CANNOT_RUN);
    });
    child.on("close", (status) => done(status ?? CANNOT_RUN));
  });
}

function main(argv) {
  const mode = argv[0];
  const asked = argv.slice(1);
  if (mode === "extension") return runExtension(asked);
  if (mode !== "container" && mode !== "host") {
    stop(
      `unknown mode ${mode === undefined ? "(none given)" : `'${mode}'`}.`,
      "Usage: node scripts/suite.mjs <container|host|extension> [test paths...]",
    );
  }
  const other = mode === "container" ? "host" : "container";
  const { mine, theirs } = partition(mode, asked.length > 0 ? withCompanions(asked) : allTests());
  for (const path of theirs) {
    note(`declined ${path}: it is the ${other} suite's, and runs there`);
  }
  if (mine.length === 0) {
    // Green, and said out loud. Every file the selector offered belongs to
    // the other door, which is an honest empty run -- unlike a suite that
    // found no tests, which this runner never reports as a pass.
    note(`nothing for the ${mode} suite among the ${asked.length} path(s) offered`);
    return 0;
  }
  return mode === "container" ? runContainer(mine) : runHost(mine);
}

// Only when run, never when imported: `check-suite-membership.mjs` and
// `check-cancelled-guard.mjs` read this file's exports, so that the list the
// checks hold to and the scanner they prove are the ones the runner uses.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(await main(process.argv.slice(2)));
}
