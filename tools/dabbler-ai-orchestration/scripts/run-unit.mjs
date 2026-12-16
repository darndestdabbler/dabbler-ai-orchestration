// The extension's mocha suite, as argv.
//
// `npm run test:unit` is the door CI uses, and it stays exactly as it is.
// This is a second door, for the one caller that cannot use the first: a
// work plan's check is argv spawned with NO shell, and on Windows `npm` is
// a `.cmd` shim that argv cannot reach. Without this a step that changes
// only extension sources has no mechanical check, which is a step the
// driver would close on the engine's word.
//
// **Neither door configures the suite.** How it runs -- the compiler hook,
// the vscode stub, the arming that keeps the suite off this machine's own
// records, the ui and the timeout -- is `.mocharc.json` beside the
// package's manifest, which mocha finds from the package directory whoever
// invoked it. It used to be flags here and flags in the npm script, two
// copies of one list, and the copies drifted: the arming existed in this
// one alone, so CI ran the suite unarmed for eleven consecutive red runs.
// A door names its spec paths and nothing else.
//
// Two things it must still do that a bare mocha argv cannot. It runs from
// the extension package's own directory, because `ts-node/register` and the
// config lookup both resolve from the working directory and the repository
// root's `tsconfig.json` is not the extension's -- pointed at the wrong
// one, every spec fails to compile on `suite` and `test` being undeclared.
// And it finds that directory from its own location rather than from where
// it was invoked, so the caller may name it from anywhere.
//
// Spec paths may be written either way, because two callers write them
// differently and both are right where they stand. A person copying the
// package.json form names `src/test/suite/x.test.ts`, relative to the
// package; the framework's targeted form appends the paths the selector
// chose, which are relative to the REPOSITORY. Each is resolved where it
// was written and handed to mocha absolute, so neither caller has to know
// which directory the runner works in. With no specs at all it runs the
// whole suite.
//
// It builds nothing. The specs link against the router's built bundle,
// `packages/router/dist/index.cjs`: `scripts/suite.mjs extension` builds it on
// the host before running this in the container, and CI's workflow builds it
// before `npm run test:unit`.

import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * One spec path, made absolute.
 *
 * Where the caller stood decides it: a path that exists from the working
 * directory is that file, and one that does not is tried against the
 * package. A path that is neither is passed through unchanged so mocha
 * reports the miss -- silently dropping it would turn a typo into a green
 * run of nothing.
 */
function specPath(spec) {
  if (isAbsolute(spec)) return spec;
  const fromCwd = resolve(spec);
  if (existsSync(fromCwd)) return fromCwd;
  const fromPackage = resolve(packageRoot, spec);
  return existsSync(fromPackage) ? fromPackage : spec;
}

const specs = process.argv.slice(2).map(specPath);

const result = spawnSync(
  process.execPath,
  [
    join(packageRoot, "node_modules", "mocha", "bin", "mocha.js"),
    ...(specs.length > 0 ? specs : ["src/test/suite/**/*.test.ts"]),
  ],
  { cwd: packageRoot, stdio: "inherit" },
);

// A signal is not an exit code, and a run that was killed did not pass.
process.exit(result.status ?? 1);
