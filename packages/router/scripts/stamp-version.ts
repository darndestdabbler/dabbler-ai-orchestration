// One version, stamped into every manifest that has to carry it.
//
// npm and the VS Code Marketplace each require a literal `version` in their
// own `package.json`, the extension names the router as a dependency, and the
// Visual Studio extension's `source.extension.vsixmanifest` carries one in its
// `<Identity>`, so four literals have to agree. Keeping them in step by hand is what put an
// install of router 2.0.0 beside extension 2.7.0 in front of the operator --
// two things where they have one.
//
// So `version.json` is the source and nothing else is authored: this script
// writes it into the manifests and the lock file, and `--check` reports what
// is stale without writing. It is the same shape as `check:types` beside it,
// for the same reason: a rule that only refuses tells you late, and a
// generator that nothing checks drifts.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// `--root <folder>` stamps or checks a copy of the repository instead of this
// one, which is how its test runs it.
const rootFlag = process.argv.indexOf("--root");
const repoRoot =
  rootFlag !== -1 && process.argv[rootFlag + 1]
    ? process.argv[rootFlag + 1]
    : join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const check = process.argv.includes("--check");

const ROUTER_MANIFEST = "packages/router/package.json";
const EXTENSION_MANIFEST = "tools/dabbler-ai-orchestration/package.json";
const VISUAL_STUDIO_MANIFEST =
  "tools/dabbler-visual-studio/Dabbler.VisualStudio/source.extension.vsixmanifest";
const LOCKFILE = "package-lock.json";
const ROUTER_PACKAGE = "dabbler-ai-router";

function read(relPath: string): string {
  return readFileSync(join(repoRoot, relPath), "utf8");
}

/** The one version, from the one file that declares it. */
export function canonicalVersion(root: string = repoRoot): string {
  const declared = (
    JSON.parse(readFileSync(join(root, "version.json"), "utf8")) as {
      version?: unknown;
    }
  ).version;
  if (typeof declared !== "string" || !/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(declared)) {
    throw new Error(`version.json declares ${JSON.stringify(declared)}, which is not a version`);
  }
  return declared;
}

/** Replace one manifest's own `"version"`, which is always its first. */
function stampVersionField(text: string, version: string): string {
  return text.replace(/("version":\s*")[^"]+(")/, `$1${version}$2`);
}

function stampDependency(text: string, version: string): string {
  return text.replace(
    new RegExp(`("${ROUTER_PACKAGE}":\\s*")[^"]+(")`),
    `$1${version}$2`,
  );
}

/**
 * The Visual Studio extension's version: the `Version` of its `<Identity>`.
 * The `<PackageManifest Version="2.0.0">` above it is the manifest schema's
 * own version, and stamping that would make the file unreadable to Visual
 * Studio.
 */
function stampIdentityVersion(text: string, version: string): string {
  // Either quote: XML allows both, and a check that read only one would pass
  // a stale manifest written with the other.
  return text.replace(
    /(<Identity\b[^>]*?\bVersion=)(["'])[^"']+\2/,
    (_whole, head: string, quote: string) => `${head}${quote}${version}${quote}`,
  );
}

/**
 * The lock file, whose two workspace entries carry the versions npm resolved.
 *
 * Parsed and re-serialised rather than patched by regex: npm writes it with
 * two-space indent and a trailing newline, and a lock file that disagrees
 * with the manifests is an `npm ci` that installs the wrong thing.
 *
 * The router is a DEV dependency of the extension -- esbuild takes it in at
 * build time and nothing under `node_modules/` is loaded at runtime -- so
 * npm records it under `devDependencies` here. Both fields are stamped
 * because which one holds it is the manifest's business and not this
 * script's: reading only one is how the lock's copy of the version went
 * quietly stale the moment the declaration moved.
 */
function stampLock(text: string, version: string): string {
  const lock = JSON.parse(text) as {
    packages?: Record<
      string,
      { version?: string; dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
    >;
  };
  const router = lock.packages?.["packages/router"];
  const extension = lock.packages?.["tools/dabbler-ai-orchestration"];
  if (router) router.version = version;
  if (extension) {
    extension.version = version;
    for (const declared of [extension.dependencies, extension.devDependencies]) {
      if (declared?.[ROUTER_PACKAGE] !== undefined) declared[ROUTER_PACKAGE] = version;
    }
  }
  return `${JSON.stringify(lock, null, 2)}\n`;
}

/**
 * The Visual Studio manifest's tags that VsixPublisher would refuse.
 *
 * The VSIX 2.0 schema separates `<Tags>` with semicolons, and VsixPublisher
 * refuses any one tag longer than 50 characters (VsixPub0023). A
 * comma-separated line is read as ONE tag, so it is caught here as one too
 * long -- on every push, rather than by the publish.
 */
const MAX_TAG_LENGTH = 50;

function overlongTags(manifest: string): string[] {
  const line = /<Tags>([^<]*)<\/Tags>/.exec(manifest)?.[1] ?? "";
  return line
    .split(";")
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > MAX_TAG_LENGTH);
}

// `process.exitCode`, never `process.exit()`: this runs through `run-ts.mjs`'s
// dynamic import, and exiting from inside one while stdout is still draining
// crashes on Windows with libuv's `UV_HANDLE_CLOSING` assertion -- a control
// that printed its pass and then failed the step.
function main(): number {
  const version = canonicalVersion();
  const stamped: { readonly path: string; readonly text: string }[] = [
    { path: ROUTER_MANIFEST, text: stampVersionField(read(ROUTER_MANIFEST), version) },
    {
      path: EXTENSION_MANIFEST,
      text: stampDependency(stampVersionField(read(EXTENSION_MANIFEST), version), version),
    },
    {
      path: VISUAL_STUDIO_MANIFEST,
      text: stampIdentityVersion(read(VISUAL_STUDIO_MANIFEST), version),
    },
    { path: LOCKFILE, text: stampLock(read(LOCKFILE), version) },
  ];

  const stale = stamped.filter((file) => file.text !== read(file.path));

  if (check) {
    const overlong = overlongTags(read(VISUAL_STUDIO_MANIFEST));
    for (const tag of overlong) {
      process.stderr.write(
        `  tag        ${JSON.stringify(tag)} is ${tag.length} characters in ${VISUAL_STUDIO_MANIFEST}; ` +
          `the Marketplace refuses a tag longer than ${MAX_TAG_LENGTH}, and tags are separated by semicolons\n`,
      );
    }
    if (overlong.length > 0) return 1;
    if (stale.length === 0) {
      process.stdout.write(`check:version: ${stamped.length} manifest(s) carry ${version}\n`);
      return 0;
    }
    for (const file of stale) process.stderr.write(`  stale      ${file.path}\n`);
    process.stderr.write(
      `check:version: ${stale.length} file(s) do not carry ${version}, the version ` +
        "declared in version.json. Run 'npm run stamp:version'.\n",
    );
    return 1;
  }

  for (const file of stale) writeFileSync(join(repoRoot, file.path), file.text, "utf8");
  process.stdout.write(
    stale.length === 0
      ? `stamp:version: every manifest already carries ${version}\n`
      : `stamp:version: wrote ${version} into ${stale.map((f) => f.path).join(", ")}\n`,
  );
  return 0;
}

process.exitCode = main();
