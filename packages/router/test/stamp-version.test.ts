// The one version, stamped into every manifest: run against a copy of the
// files it stamps, so nothing here touches this repository's own.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { seed, tempDir } from "./support/answers.ts";

const scripts = join(dirname(fileURLToPath(import.meta.url)), "..", "scripts");
const VS_MANIFEST =
  "tools/dabbler-visual-studio/Dabbler.VisualStudio/source.extension.vsixmanifest";

function vsManifest(version: string, quote = '"'): string {
  return (
    '<PackageManifest Version="2.0.0">\n' +
    `  <Metadata>\n    <Identity Id="X" Version=${quote}${version}${quote} Language="en-US" Publisher="P" />\n  </Metadata>\n` +
    "</PackageManifest>\n"
  );
}

/** A copy whose every manifest carries 3.37.0 except the Visual Studio one. */
function copyWithStaleVisualStudioManifest(quote = '"'): string {
  const root = tempDir("stamp-");
  seed(root, {
    "version.json": JSON.stringify({ version: "3.37.0" }),
    "packages/router/package.json": JSON.stringify({ name: "dabbler-ai-router", version: "3.37.0" }, null, 2),
    "tools/dabbler-ai-orchestration/package.json": JSON.stringify(
      { name: "e", version: "3.37.0", devDependencies: { "dabbler-ai-router": "3.37.0" } },
      null,
      2,
    ),
    "package-lock.json": `${JSON.stringify({ packages: {} }, null, 2)}\n`,
    [VS_MANIFEST]: vsManifest("3.36.0", quote),
  });
  return root;
}

function stamp(root: string, ...flags: string[]) {
  return spawnSync(
    process.execPath,
    [join(scripts, "run-ts.mjs"), join(scripts, "stamp-version.ts"), ...flags, "--root", root],
    { encoding: "utf8", timeout: 60_000 },
  );
}

describe("stamp-version", () => {
  it("fails the check on a stale Visual Studio manifest, and stamps only its Identity", () => {
    const root = copyWithStaleVisualStudioManifest();

    const checked = stamp(root, "--check");
    assert.equal(checked.status, 1, checked.stdout + checked.stderr);
    assert.match(checked.stderr, /stale\s+tools\/dabbler-visual-studio\/.*source\.extension\.vsixmanifest/);

    const stamped = stamp(root);
    assert.equal(stamped.status, 0, stamped.stdout + stamped.stderr);
    assert.equal(readFileSync(join(root, VS_MANIFEST), "utf8"), vsManifest("3.37.0"));
    assert.equal(stamp(root, "--check").status, 0);
  });

  it("reads and stamps a single-quoted Identity version as well", () => {
    const root = copyWithStaleVisualStudioManifest("'");

    assert.equal(stamp(root, "--check").status, 1);
    assert.equal(stamp(root).status, 0);
    assert.equal(readFileSync(join(root, VS_MANIFEST), "utf8"), vsManifest("3.37.0", "'"));
    assert.equal(stamp(root, "--check").status, 0);
  });

  it("fails the check on a manifest tag longer than the Marketplace takes", () => {
    const root = copyWithStaleVisualStudioManifest();
    assert.equal(stamp(root).status, 0);
    const commaJoined = "AI, agents, code review, Claude, Copilot, sessions, testing";
    const manifest = readFileSync(join(root, VS_MANIFEST), "utf8").replace(
      "</Metadata>",
      `  <Tags>${commaJoined}</Tags>\n  </Metadata>`,
    );
    seed(root, { [VS_MANIFEST]: manifest });

    const checked = stamp(root, "--check");
    assert.equal(checked.status, 1, checked.stdout + checked.stderr);
    assert.match(checked.stderr, new RegExp(`"${commaJoined}" is ${commaJoined.length} characters`));

    // One overlong tag among semicolon-separated ones is named alone.
    const overlong = "x".repeat(51);
    seed(root, { [VS_MANIFEST]: manifest.replace(commaJoined, `AI;${overlong};testing`) });
    const one = stamp(root, "--check");
    assert.equal(one.status, 1, one.stdout + one.stderr);
    assert.match(one.stderr, new RegExp(`"${overlong}" is 51 characters`));
    assert.doesNotMatch(one.stderr, /"AI"|"testing"/);
  });
});
