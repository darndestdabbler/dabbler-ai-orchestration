// The declared-check grammar and the executor: how a declaration is refused,
// what a path prefix means, and what a spawned process is allowed to see.
//
// The grammar is a function of strings and is asserted from literals. The
// executor is not: what a child process inherits, what a timeout does to it
// and what a tree kill reaches are claims about real processes, so those
// tests spawn Node. The selector that decides WHICH checks run is
// selection.test.ts, beside the policy in preverify.test.ts.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  CheckConfigError,
  STAGE_TARGETED,
  coversAny,
  displayCommand,
  endLiveChildren,
  execute,
  fnmatchCase,
  forThisShell,
  judgeCheckPrograms,
  loadChecks,
  makeCheck,
  matchingPrefixes,
  materialPaths,
  programIsRunnable,
  normaliseRel,
  parsePorcelain,
  readVsTools,
  isEditorLauncherFolder,
  resolveProgram,
  shlexSplit,
  spawnOptionsFor,
  setTreeKiller,
  setVsToolsAsk,
  spawnProgram,
  terminateTree,
  treeKillCommand,
  unquotePorcelainPath,
  vsToolsRefusal,
  withVsTools,
} from "../src/checks.ts";
import { hiddenSpawn, snapshotWorktreeTree } from "../src/journal.ts";
import { makeAnsweredRepo, tempDir } from "./support/answers.ts";

const onWindows = process.platform === "win32";

/** The file's content once it exists, or a loud failure. */
async function waitForFile(path: string): Promise<string> {
  const deadline = Date.now() + 20_000;
  for (;;) {
    if (existsSync(path)) return readFileSync(path, "utf8");
    if (Date.now() > deadline) throw new Error(`${path} never appeared`);
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

/** Whether the pid is dead, allowing the OS a moment to finish the kill. */
async function gone(pid: number): Promise<boolean> {
  const deadline = Date.now() + 10_000;
  for (;;) {
    try {
      process.kill(pid, 0);
    } catch {
      return true;
    }
    if (Date.now() > deadline) return false;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

// --- The path grammar ---------------------------------------------------------

describe("what a declared prefix covers", () => {
  it("anchors at a path boundary rather than at a character", () => {
    assert.deepEqual(matchingPrefixes("a/tests/x.py", ["a/tests/"]), ["a/tests/"]);
    assert.deepEqual(matchingPrefixes("a/tests_helper.py", ["a/tests/"]), []);
  });

  it("keeps the leading dot of a dotfile prefix", () => {
    // A character-set strip of "./" would eat the dot of ".github/" and the
    // rule would silently stop covering CI.
    assert.deepEqual(matchingPrefixes(".github/workflows/ci.yml", [".github/"]), [".github/"]);
  });

  it("reads a whole-repository prefix as covering everything", () => {
    assert.deepEqual(matchingPrefixes("anything/at/all.py", [""]), [""]);
    assert.equal(normaliseRel("."), "");
  });

  it("reads a Windows separator as the same path", () => {
    assert.deepEqual(matchingPrefixes("a\\win\\path.py", ["a/win/"]), ["a/win/"]);
  });
});

describe("matching a test-file glob", () => {
  it("is case-sensitive on every platform", () => {
    // Selection is evidence, and evidence that depends on which filesystem
    // produced it proves nothing.
    assert.equal(fnmatchCase("test_a.py", "test_*.py"), true);
    assert.equal(fnmatchCase("TEST_A.PY", "test_*.py"), false);
  });

  it("reads a character class the way fnmatch does", () => {
    assert.equal(fnmatchCase("a1.ts", "a[0-9].ts"), true);
    assert.equal(fnmatchCase("ax.ts", "a[!0-9].ts"), true);
    assert.equal(fnmatchCase("a1.ts", "a[!0-9].ts"), false);
  });
});

describe("splitting a declared command string", () => {
  it("keeps a quoted argument whole", () => {
    assert.deepEqual(shlexSplit('run --root "a b" x'), ["run", "--root", "a b", "x"]);
    assert.deepEqual(shlexSplit("a\\ b"), ["a b"]);
  });

  it("refuses an unterminated quote rather than guessing where it ends", () => {
    // The one caller falls back to a whitespace split -- a silent rewrite of
    // the command would run something the record does not name.
    assert.throws(() => shlexSplit('run "unterminated'));
  });
});

// --- Declarations -------------------------------------------------------------

describe("the Visual Studio tools a declared command names", () => {
  const MSBUILD = "C:\\Program Files\\Microsoft Visual Studio\\18\\Community\\MSBuild\\Current\\Bin\\MSBuild.exe";
  const VSTEST = "C:\\Program Files\\Microsoft Visual Studio\\18\\Community\\Common7\\IDE\\CommonExtensions\\Microsoft\\TestWindow\\vstest.console.exe";

  it("substitutes {msbuild} and {vstest} from what vswhere answers, and asks nothing of a command naming neither", () => {
    const asked: string[] = [];
    const restore = setVsToolsAsk((args) => {
      asked.push(args.at(-1) as string);
      return args.at(-1)?.endsWith("MSBuild.exe") ? `${MSBUILD}\r\n` : `${VSTEST}\r\n`;
    });
    try {
      assert.deepEqual(withVsTools(["dotnet", "test"]), ["dotnet", "test"]);
      assert.deepEqual(asked, []);
      assert.deepEqual(withVsTools(["{msbuild}", "Thing.sln"]), [MSBUILD, "Thing.sln"]);
      assert.deepEqual(withVsTools(["{vstest} a.dll"], (path) => `"${path}"`), [`"${VSTEST}" a.dll`]);
      assert.equal(asked.length, 2, "vswhere is asked once per tool for the whole run");
    } finally {
      restore();
    }
  });

  it("gives cmd.exe a wrapper beside the repository as .\\mvnw, and every other shell the committed ./mvnw", () => {
    assert.equal(forThisShell("./mvnw -q test -Dtest=A ./x", "win32"), ".\\mvnw -q test -Dtest=A ./x");
    assert.equal(forThisShell("./gradlew test", "linux"), "./gradlew test");
    assert.equal(forThisShell("mvn -q test", "win32"), "mvn -q test");
  });

  it("stops a machine whose vswhere answers nothing, naming the Build Tools, and asks nothing of a command naming neither tool", () => {
    const nothing = { platform: "win32" as const, tools: () => readVsTools(() => null), referenceRoot: null };
    assert.equal(vsToolsRefusal(["dotnet test"], ["v4.8"], nothing), null);
    const refusal = String(vsToolsRefusal(["{msbuild} T.sln", "{vstest} T.Tests.dll"], [], nothing));
    assert.match(refusal, /name MSBuild and vstest, and vswhere found none/);
    assert.match(refusal, /Visual Studio Build Tools, with the "ASP\.NET and web development" workload/);
    assert.match(String(vsToolsRefusal(["{msbuild} T.sln"], [], { ...nothing, platform: "linux" })), /this project builds on Windows\.$/);
  });

  it("stops a machine with no targeting pack for a project's TargetFrameworkVersion, naming its Developer Pack, where a folder of IntelliSense files is no pack", () => {
    const root = tempDir("reference-");
    mkdirSync(join(root, "v4.8", "RedistList"), { recursive: true });
    writeFileSync(join(root, "v4.8", "RedistList", "FrameworkList.xml"), "<FileList />\n");
    mkdirSync(join(root, "v4.5.1"));
    writeFileSync(join(root, "v4.5.1", "System.xml"), "<doc />\n");
    const machine = { platform: "win32" as const, tools: () => ({ msbuild: "MSBuild.exe", vstest: "vstest.console.exe" }), referenceRoot: root };
    assert.equal(vsToolsRefusal(["{msbuild} T.sln"], ["v4.8"], machine), null);
    assert.match(String(vsToolsRefusal(["{msbuild} T.sln"], ["v4.8", "v4.8.1"], machine)), /targets v4\.8\.1, .*Install the \.NET Framework 4\.8\.1 Developer Pack, or, where nothing can be installed, set TargetFrameworkRootPath/);
    assert.match(String(vsToolsRefusal(["{msbuild} T.sln"], ["v4.5.1"], machine)), /targets v4\.5\.1, .*Install the \.NET Framework 4\.5\.1 Developer Pack/);
  });

  it("reads the packs where MSBuild will when TargetFrameworkRootPath names a folder of them", () => {
    const folder = tempDir("reference-package-");
    mkdirSync(join(folder, ".NETFramework", "v4.5.1", "RedistList"), { recursive: true });
    writeFileSync(join(folder, ".NETFramework", "v4.5.1", "RedistList", "FrameworkList.xml"), "<FileList />\n");
    const machine = { platform: "win32" as const, tools: () => ({ msbuild: "MSBuild.exe", vstest: "vstest.console.exe" }) };
    const was = process.env["TargetFrameworkRootPath"];
    process.env["TargetFrameworkRootPath"] = folder;
    try {
      assert.equal(vsToolsRefusal(["{msbuild} T.sln"], ["v4.5.1"], machine), null);
      assert.match(String(vsToolsRefusal(["{msbuild} T.sln"], ["v4.8"], machine)), /targets v4\.8, .*under .*reference-package-/);
    } finally {
      if (was === undefined) delete process.env["TargetFrameworkRootPath"];
      else process.env["TargetFrameworkRootPath"] = was;
    }
  });
});

describe("refusing a broken check declaration at load", () => {
  const suite = { name: "unit", command: "x", covers: [] };
  const declare = (control: Record<string, unknown>): unknown => ({
    testing: { suites: [suite], controls: [control] },
  });

  it("refuses a control that declares no way to run, or two", () => {
    // Refused at load, with the declaration's own error type: a check nobody
    // can run and a check nobody declared must never look the same.
    assert.throws(
      () => loadChecks(declare({ name: "a", kind: "lint", covers: [] })),
      CheckConfigError,
    );
    assert.throws(() => loadChecks(declare({ name: "a", kind: "lint", covers: [] })), /neither/);
    assert.throws(
      () => loadChecks(declare({ name: "a", kind: "lint", command: "x", argv: ["y"], covers: [] })),
      /both/,
    );
  });

  it("refuses a kind outside the closed set, and a name a suite already has", () => {
    assert.throws(
      () => loadChecks(declare({ name: "a", kind: "nope", argv: ["y"], covers: [] })),
      /kind/,
    );
    assert.throws(
      () => loadChecks(declare({ name: "unit", kind: "lint", argv: ["y"], covers: [] })),
      /twice/,
    );
  });

  it("refuses a glob in covers, which is a prefix rule wearing a wildcard", () => {
    assert.throws(
      () =>
        loadChecks({
          testing: { suites: [{ name: "unit", command: "x", covers: ["src/**/*.py"] }] },
        }),
      /glob/,
    );
  });

  it("refuses an unknown key rather than dropping it", () => {
    // A silently dropped `expensive: true` is a suite the freshness gate
    // stops asking about.
    assert.throws(
      () =>
        loadChecks({
          testing: { suites: [{ name: "unit", command: "x", covers: [], expencive: true }] },
        }),
      /unknown key/,
    );
  });

  it("reads a suite as always required and a control as required by default", () => {
    const checks = loadChecks({
      testing: {
        suites: [{ name: "unit", command: "pytest", covers: ["src/"], whole_at_close: true }],
        controls: [
          { name: "lint", kind: "lint", argv: ["ruff"], covers: ["src/"] },
          { name: "types", kind: "typecheck", argv: ["mypy"], required: false, covers: [] },
        ],
      },
    });
    assert.deepEqual(
      checks.map((check) => check.required),
      [true, true, false],
    );
    assert.equal(displayCommand(checks[1]!), "ruff");
  });
});

describe("which changed paths a check covers", () => {
  it("reads a trailing slash as a prefix and everything else as an exact file", () => {
    const check = makeCheck({ name: "unit", covers: ["src/", "pytest.ini"] });
    assert.equal(coversAny(check, ["src/deep/a.py"]), true);
    assert.equal(coversAny(check, ["pytest.ini"]), true);
    assert.equal(coversAny(check, ["source/a.py"]), false);
    // An exact entry is not a prefix: `pytest.ini.bak` is a different file.
    assert.equal(coversAny(check, ["pytest.ini.bak"]), false);
  });
});

// --- Execution ----------------------------------------------------------------

/** A directory answering as a repository with one tracked file, which is all the executor needs. */
function seededRepo(): string {
  return makeAnsweredRepo({ "a.txt": "one\n" }).repo;
}

function options(repo: string): { stage: string; treeDigest: string; timeoutSeconds: number } {
  return {
    stage: STAGE_TARGETED,
    treeDigest: snapshotWorktreeTree(repo) as string,
    timeoutSeconds: 60,
  };
}

/** A script the check can run through either spawn branch. */
function withScript(repo: string, body: string): string {
  const path = join(repo, "probe.cjs");
  writeFileSync(path, body, "utf8");
  return path;
}

describe("running a declared check", () => {
  it("hands the child an allowlist, never the environment it was launched with", async () => {
    // The sentinel: a check command is repository configuration running on
    // the operator's machine, and it must not be handed the operator's keys.
    // Both spawn branches build the environment; neither inherits one.
    const repo = seededRepo();
    const script = withScript(
      repo,
      "require('fs').writeFileSync(process.argv[2], JSON.stringify(process.env));\n",
    );
    const parentTemp = join(repo, "parent-temp");
    mkdirSync(parentTemp, { recursive: true });
    const planted = {
      DABBLER_ANTHROPIC_API_KEY: "sk-planted-sentinel",
      GITHUB_TOKEN: "ghp-planted-sentinel",
      HTTPS_PROXY: "http://user:pw@proxy.invalid:8080",
      _JAVA_OPTIONS: "-javaagent:/tmp/evil.jar",
      TEMP: parentTemp,
    };
    Object.assign(process.env, planted);
    try {
      for (const shell of [false, true]) {
        const out = join(repo, `env-${String(shell)}.json`);
        const argv = [process.execPath, script, out];
        const check = makeCheck({
          name: "env-probe",
          command: shell ? argv.map((token) => `"${token}"`).join(" ") : "",
          argv: shell ? [] : argv,
        });
        const run = await execute(repo, check, displayCommand(check), options(repo));
        assert.equal(run.exitCode, 0, run.output);
        const child = JSON.parse(readFileSync(out, "utf8")) as Record<string, string>;
        assert.ok(!JSON.stringify(child).includes("planted-sentinel"));
        for (const name of Object.keys(planted)) {
          if (name === "TEMP") continue;
          assert.ok(!Object.hasOwn(child, name), name);
        }
        // TEMP is redirected to a scratch directory of the check's own, not
        // passed through, so a check reads neither the parent's temp
        // contents nor leaves anything there for the next one.
        assert.notEqual(child["TEMP"], planted.TEMP);
        assert.match(String(child["TEMP"]), /dabbler-check-/);
        assert.equal(child["TMP"], child["TEMP"]);
        // It is an allowlist, not a scrub: the toolchain still finds itself.
        assert.ok(child["PATH"]);
      }
    } finally {
      for (const name of Object.keys(planted)) delete process.env[name];
    }
  });

  it("fails a check that changed the tree it was measuring", async () => {
    const repo = seededRepo();
    const script = withScript(repo, "require('fs').writeFileSync(process.argv[2], 'mutated\\n');\n");
    const check = makeCheck({
      name: "mutator",
      argv: [process.execPath, script, join(repo, "a.txt")],
    });
    const run = await execute(repo, check, displayCommand(check), options(repo));
    assert.equal(run.exitCode, 0);
    assert.equal(run.treeMutated, true);
    assert.equal(run.outcome, "failed");
  });

  it("kills a check that outruns its timeout and records no exit code", async () => {
    const repo = seededRepo();
    const script = withScript(repo, "setTimeout(() => {}, 60000);\n");
    const check = makeCheck({ name: "sleeper", argv: [process.execPath, script] });
    const run = await execute(repo, check, displayCommand(check), {
      ...options(repo),
      timeoutSeconds: 1,
    });
    assert.equal(run.timedOut, true);
    assert.equal(run.exitCode, null);
    assert.equal(run.outcome, "failed");
  });

  it("names an over-long command line rather than reporting it as unknown", async () => {
    // Measured, not guessed: Node answers ENAMETOOLONG here (libuv's mapping
    // of ERROR_FILENAME_EXCED_RANGE), and POSIX answers E2BIG. The failure
    // spent a year wearing the generic-unknown mask.
    const repo = seededRepo();
    const check = makeCheck({
      name: "oversized",
      argv: [process.execPath, "-e", "0", "x".repeat(200000)],
    });
    const run = await execute(repo, check, displayCommand(check), options(repo));
    assert.equal(run.outcome, "failed");
    assert.match(run.output, /argv-too-large/);
  });

  it("collects what the child wrote to both of its streams", async () => {
    const repo = seededRepo();
    const script = withScript(
      repo,
      "process.stdout.write('out\\n'); process.stderr.write('err\\n');\n",
    );
    const check = makeCheck({ name: "talker", argv: [process.execPath, script] });
    const run = await execute(repo, check, displayCommand(check), options(repo));
    assert.match(run.output, /out/);
    assert.match(run.output, /err/);
    assert.equal(run.outcome, "passed");
  });
});

// --- Which program a name means -----------------------------------------------

describe("finding the program a name means", () => {
  // Windows only: everywhere else the name IS the program and there is
  // nothing to resolve.

  /** A PATH of two directories, and what each holds. */
  function pathWith(first: string[], second: string[]): [string, string] {
    const root = tempDir("path-");
    const one = join(root, "one");
    const two = join(root, "two");
    for (const [directory, names] of [
      [one, first],
      [two, second],
    ] as const) {
      mkdirSync(directory, { recursive: true });
      for (const name of names) writeFileSync(join(directory, name), "", "utf8");
    }
    return [one, two];
  }

  function withPath<T>(directories: string[], body: () => T): T {
    const previous = process.env["PATH"];
    const previousExt = process.env["PATHEXT"];
    process.env["PATH"] = directories.join(";");
    process.env["PATHEXT"] = ".COM;.EXE;.BAT;.CMD";
    try {
      return body();
    } finally {
      if (previous === undefined) delete process.env["PATH"];
      else process.env["PATH"] = previous;
      if (previousExt === undefined) delete process.env["PATHEXT"];
      else process.env["PATHEXT"] = previousExt;
    }
  }

  it("prefers an executable to a shim ahead of it on PATH", { skip: !onWindows }, () => {
    // Not cmd's rule -- cmd takes the first hit in the first directory -- but
    // neither caller is a shell. Both spawn without one, and that is
    // `CreateProcess`, which appends `.exe` and never considers `.cmd`.
    //
    // The cost of getting it wrong is not cosmetic: a shim has to be
    // interpreted by `cmd.exe`, whose command line stops at 8,191 characters
    // where `CreateProcess` allows 32,767 -- and the seat transport only
    // switches to its temp-file handoff at 24,000, so everything between
    // those two numbers would fail before the CLI ran.
    const [one, two] = pathWith(["tool.cmd"], ["tool.exe"]);
    withPath([one, two], () => {
      const resolved = resolveProgram("tool");
      assert.equal(resolved.path, join(two, "tool.EXE"));
      assert.equal(resolved.isBatch, false);
    });
  });

  it("passes over VS Code's Copilot launcher folder to the npm shim behind it", { skip: !onWindows }, () => {
    // Issue 29: the launcher's copilot.exe won over the npm copilot.cmd, so
    // the guard against a prompt cut at its first line break was skipped.
    const launcher = join(tempDir("path-"), "bin", "copilot-shim");
    mkdirSync(launcher, { recursive: true });
    writeFileSync(join(launcher, "copilot.exe"), "", "utf8");
    const [npm] = pathWith(["copilot.cmd"], []);
    assert.equal(isEditorLauncherFolder(launcher), true);
    assert.equal(isEditorLauncherFolder(npm), false);
    withPath([launcher, npm], () => {
      const resolved = resolveProgram("copilot");
      assert.equal(resolved.path, join(npm, "copilot.CMD"));
      assert.equal(resolved.isBatch, true);
    });
  });

  it("falls back to the shim when that is all there is", { skip: !onWindows }, () => {
    // Then `cmd.exe` is what can run it: `CreateProcess` special-cases a
    // batch file by launching `cmd /c` around it.
    const [one] = pathWith(["tool.cmd"], []);
    withPath([one], () => {
      const resolved = resolveProgram("tool");
      assert.equal(resolved.path, join(one, "tool.CMD"));
      assert.equal(resolved.isBatch, true);
    });
  });

  it("reaches a shim whose path holds a space", { skip: !onWindows }, async () => {
    // `npm` ships as `C:\Program Files\nodejs\npm.cmd`, so this is the
    // ordinary case. Quoting the path alone is not enough: `cmd /s` strips
    // the outer quote pair of the whole line, which takes the ones around
    // the path with it and cuts the program at the space.
    const directory = join(tempDir("path-"), "Program Files");
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, "tool.cmd"), "@echo reached %1\r\n", "utf8");
    const child = withPath([directory], () =>
      spawnProgram(["tool", "an argument"], { stdio: ["ignore", "pipe", "pipe"] }),
    );
    let seen = "";
    child.stdout?.on("data", (chunk: Buffer) => {
      seen += chunk.toString();
    });
    const code = await new Promise<number | null>((resolve) => child.on("close", resolve));
    assert.equal(code, 0);
    assert.match(seen, /reached/);
  });

  it("refuses an argument holding a line break rather than letting cmd cut it", { skip: !onWindows }, () => {
    // `cmd.exe` stops reading its /c line at the first break, so the argument
    // would arrive truncated and every argument after it would not arrive at
    // all -- at exit 0, which reads as a call that worked. A seat whose CLI is
    // only an npm `.cmd` shim met exactly that: the prompt's first line
    // reached the CLI and none of the flags did.
    const [one] = pathWith(["tool.cmd"], []);
    withPath([one], () => {
      assert.throws(
        () => spawnProgram(["tool", "first line\nsecond line"], { stdio: "ignore" }),
        (error: Error) =>
          error.message.includes(join(one, "tool.CMD")) && /line break/.test(error.message),
      );
    });
  });

  it("carries cmd's own metacharacters through a shim intact", { skip: !onWindows }, async () => {
    // The other half of the same question, and the reason the refusal above
    // is about line breaks ALONE: everything cmd otherwise treats as syntax
    // is already handled, because `quoteForCmd` quotes every argument. A
    // recorder rather than `echo`, because echoing these is its own puzzle
    // and would be testing batch instead of the router -- reached by its
    // absolute path, because `withPath` leaves the shim's own directory as
    // the whole of PATH and a bare `node` would not be found there.
    const directory = tempDir("cmd-meta-");
    const recorder = join(directory, "recorder.js");
    writeFileSync(
      recorder,
      "process.stdout.write(JSON.stringify(process.argv.slice(2)));\n",
      "utf8",
    );
    writeFileSync(
      join(directory, "tool.cmd"),
      `@echo off\r\n"${process.execPath}" "${recorder}" %*\r\n`,
      "utf8",
    );
    const argument = '& ( ) % ! ^ | < > "';
    const child = withPath([directory], () =>
      spawnProgram(["tool", argument], { stdio: ["ignore", "pipe", "pipe"] }),
    );
    let seen = "";
    child.stdout?.on("data", (chunk: Buffer) => {
      seen += chunk.toString();
    });
    const code = await new Promise<number | null>((resolve) => child.on("close", resolve));
    assert.equal(code, 0);
    assert.deepEqual(JSON.parse(seen), [argument]);
  });
});

describe("a check the machine cannot run, judged with the plan", () => {
  const step = (id: string, ...argv: string[][]) => ({ id, checks: argv.map((one) => ({ argv: one })) });

  it("refuses a check whose program is not a program here, and says what a check is", () => {
    // `Test-Path ...` arrives as `spawn Test-Path ENOENT`, which reads as a
    // failed check -- and it was charged to the author three times in the
    // second beta test, for a step whose work was done. An author cannot
    // amend a check while answering the step it belongs to; a plan they
    // have not had accepted yet is still theirs to rewrite.
    const reasons = judgeCheckPrograms({
      steps: [
        step("a", ["Test-Path", "docs/x.md"]),
        step("b", ["node", "-e", "process.exit(0)"], ["dabbler", "status"]),
      ],
    });
    assert.equal(reasons.length, 1);
    assert.match(String(reasons[0]), /step 'a'/);
    assert.match(String(reasons[0]), /'Test-Path' is not a program here/);
    assert.match(String(reasons[0]), /a check is a program and its arguments/);
    assert.match(String(reasons[0]), /powershell -NoProfile -Command/);
  });

  it("accepts `dabbler` wherever it is judged, and a step with no checks refuses nothing", () => {
    // The shim is on PATH where a session RUNS -- not necessarily in the
    // shell a plan is judged in -- and a plan that could not name `dabbler`
    // could not check the framework's own verbs.
    assert.equal(programIsRunnable("dabbler"), true);
    assert.equal(programIsRunnable("node"), true);
    assert.equal(programIsRunnable("definitely-not-a-program-here"), false);
    assert.equal(programIsRunnable(""), false);
    assert.deepEqual(judgeCheckPrograms({ steps: [{ id: "c" }] }), []);
  });

  it("refuses a `dabbler` check naming a verb the CLI does not have, such as `dabbler noop`", () => {
    // Any `dabbler` argv passed, and a planner wrote `dabbler noop` as the
    // check of steps that were the framework's own.
    const reasons = judgeCheckPrograms({ steps: [step("d", ["dabbler", "noop"], ["dabbler", "version"])] });
    assert.equal(reasons.length, 1);
    assert.match(String(reasons[0]), /step 'd' declares a check naming 'noop', which is not a `dabbler` verb/);
    assert.match(String(reasons[0]), /session, status/);
  });

  it("asks the filesystem about a program named by path, as a spawn does", () => {
    const root = tempDir("program-");
    const tool = join(root, "tool");
    writeFileSync(tool, "", "utf8");
    assert.equal(programIsRunnable(tool.split("\\").join("/")), true);
    assert.equal(programIsRunnable(join(root, "missing").split("\\").join("/")), false);
  });
});

describe("what a session started, a session ends", () => {
  it("ends every child it started that is still running, tree and all", async () => {
    // The trees left on the operator's machine were never the direct child
    // -- they were what the suite command, the engine or the seat had forked
    // under it, so ending the registry's children must reach the grandchild.
    const pidFile = join(tempDir("children-"), "grandchild.pid");
    const child = spawnProgram(
      [
        process.execPath,
        "-e",
        "const { spawn } = require('node:child_process');" +
          "const g = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });" +
          "require('node:fs').writeFileSync(process.argv[1], String(g.pid));" +
          "setInterval(() => {}, 1000);",
        pidFile,
      ],
      { stdio: "ignore" },
    );
    const closed = new Promise<void>((resolve) => child.once("close", () => resolve()));
    const grandchild = Number(await waitForFile(pidFile));

    assert.ok(endLiveChildren() >= 1);
    await closed;
    assert.equal(await gone(grandchild), true);
    // Idempotent: the registry forgot them, and nothing is ended twice --
    // the OS reuses pids.
    assert.equal(endLiveChildren(), 0);
  });

  it("hides the console window of the tree kill itself", () => {
    // The last visible window: `taskkill` is a console program, and the
    // engine's interrupt fallback reaches it often enough that a session
    // driven from the extension host flashed it in front of the operator
    // every time an invocation was ended.
    const kill = treeKillCommand(4242);
    assert.deepEqual(kill.argv, ["taskkill", "/F", "/T", "/PID", "4242"]);
    assert.equal(kill.options.windowsHide, true);
  });

  it("says when the tree kill could not be run, instead of answering as though it had", { skip: process.platform !== "win32" ? "the tree kill is taskkill" : false }, () => {
    // A job is ended from a router process that never held it, so the pid on
    // the record is the only handle there is: a kill that silently did
    // nothing is indistinguishable from one that worked, and the caller goes
    // on to report the job ended. The failure cannot be produced on demand
    // -- a machine that cannot spawn a process cannot be asked for one -- so
    // the spawn is the seam.
    const restore = setTreeKiller(() => ({
      error: Object.assign(new Error("spawn taskkill EAGAIN"), { code: "EAGAIN" }),
      status: null,
    }));
    try {
      const failed = terminateTree(4242);
      assert.equal(failed.ended, false);
      assert.match(String(failed.reason), /could not be started/);
    } finally {
      restore();
    }

    // taskkill that ran and refused is the other half, and it is not the
    // same as taskkill reporting a pid that had already gone.
    const refused = setTreeKiller(() => ({ status: 1, stderr: "ERROR: Access is denied." }));
    try {
      const failed = terminateTree(4242);
      assert.equal(failed.ended, false);
      assert.match(String(failed.reason), /Access is denied/);
    } finally {
      refused();
    }

    const already = setTreeKiller(() => ({
      status: 128,
      stderr: 'ERROR: The process "4242" not found.',
    }));
    try {
      assert.equal(terminateTree(4242).ended, true);
    } finally {
      already();
    }
  });

  it("hides the console window on every path a check is reached by", () => {
    // The extension host has no console of its own, so a console child gets
    // a window -- and Windows gives it the foreground, which took the
    // operator's caret out of whatever they were typing every time a
    // declared check ran.
    for (const mode of ["shell", "argv"] as const) {
      assert.equal(spawnOptionsFor({ cwd: "." }, mode).windowsHide, true);
    }
    // One answer, in one place: `spawnOptionsFor` composes `hiddenSpawn`
    // rather than restating it, so the checks path and the four `spawnSync`
    // sites -- git above all -- cannot drift into disagreeing.
    assert.equal(hiddenSpawn({ cwd: "." }).windowsHide, true);
    assert.equal(hiddenSpawn({ cwd: "." }).cwd, ".");
    // And the one thing the two modes disagree about is still theirs: an
    // argv never gets a shell, because which branch runs is
    // `resolveProgram`'s to decide.
    assert.equal(spawnOptionsFor({}, "shell").shell, true);
    assert.equal(spawnOptionsFor({}, "argv").shell, false);
  });
});

const SESSIONS = "docs/sessions";

describe("what counts as work in a porcelain status", () => {
  it("keeps modified and untracked paths, taking the new name of a rename", () => {
    const status = " M src/a.ts\n?? new.txt\nR  old.txt -> renamed.txt\n";
    assert.deepEqual(materialPaths(status, SESSIONS), ["src/a.ts", "new.txt", "renamed.txt"]);
  });

  it("decodes the C-quoting git puts around a path it had to escape", () => {
    // Octal bytes reassemble to UTF-8; the control escapes and the escaped
    // quote and backslash mean themselves.
    assert.equal(unquotePorcelainPath('"caf\\303\\251.txt"'), "café.txt");
    assert.equal(unquotePorcelainPath('"tab\\there"'), "tab\there");
    assert.equal(unquotePorcelainPath('"quo\\"te"'), 'quo"te');
    assert.equal(unquotePorcelainPath('"back\\\\slash"'), "back\\slash");
    assert.equal(unquotePorcelainPath("plain name.txt"), "plain name.txt");
    assert.deepEqual(parsePorcelain('?? "caf\\303\\251.txt"\n M a.txt\n'), [
      { code: "??", path: "café.txt" },
      { code: " M", path: "a.txt" },
    ]);
  });

  it("keeps a backslash that is part of a quoted name, and reads one in an unquoted path as a separator", () => {
    assert.deepEqual(materialPaths('?? "back\\\\slash"\n?? docs\\notes.md\n', SESSIONS), ["back\\slash", "docs/notes.md"]);
  });

  it("ignores editor droppings, which are nobody's work", () => {
    const status =
      "?? .DS_Store\n?? a.swp\n?? b~\n?? Thumbs.db\n?? desktop.ini\n?? docs/sessions/.lifecycle.lock\n";
    assert.deepEqual(materialPaths(status, SESSIONS), []);
  });

  it("ignores the session's own bookkeeping under the sessions root and nowhere else", () => {
    const status = " M docs/sessions/sessions.json\n M elsewhere/sessions.json\n";
    assert.deepEqual(materialPaths(status, SESSIONS), ["elsewhere/sessions.json"]);
  });

  it("ignores the run ledger, which is the record and not the work", () => {
    assert.deepEqual(materialPaths("?? .dabbler/runs/s1/rounds.jsonl\n", SESSIONS), []);
    // The hook file `session start` edits for a claude-code registration --
    // removing the Stop hook an earlier framework installed -- is the
    // framework's own doing, made before the declaration that would
    // otherwise refuse a tree already carrying a change. Exempted whether
    // the framework's action left it untracked (the install once did) or
    // modified (the removal does), and only when the question is whether
    // work has begun: at the close the file counts however it got there.
    // Exempted only when the in-flight row says the registration removed
    // the hook: an operator's own edit to the file before declaring is work.
    const removed = { beforeWork: true, hookRemoved: true };
    assert.deepEqual(materialPaths("?? .claude/settings.json\n", SESSIONS, removed), []);
    assert.deepEqual(materialPaths(" M .claude/settings.json\n", SESSIONS, removed), []);
    assert.deepEqual(materialPaths(" M .claude/settings.json\n", SESSIONS, { beforeWork: true }), [".claude/settings.json"]);
    assert.deepEqual(materialPaths(" M .claude/settings.json\n", SESSIONS), [".claude/settings.json"]);
    assert.deepEqual(materialPaths("?? .claude/settings.json\n", SESSIONS), [".claude/settings.json"]);
    assert.deepEqual(materialPaths("?? .claude/other.json\n", SESSIONS, removed), [".claude/other.json"]);
    // The settings file the Configuration pane and `dabbler configure` write
    // is committed as it is written, so one still uncommitted is work before
    // the declaration exactly as it is at the close.
    const before = { beforeWork: true };
    assert.deepEqual(materialPaths("?? .vscode/settings.json\n", SESSIONS, before), [".vscode/settings.json"]);
    assert.deepEqual(materialPaths(" M .vscode/settings.json\n", SESSIONS), [".vscode/settings.json"]);
  });

  it("leaves the Mechanic's log out before the work and counts it after", () => {
    const status = " M docs/sessions/mechanic-log.md\n";
    assert.deepEqual(materialPaths(status, SESSIONS, { beforeWork: true }), []);
    assert.deepEqual(materialPaths(status, SESSIONS), ["docs/sessions/mechanic-log.md"]);
  });

  it("skips a line too short to carry a path", () => {
    assert.deepEqual(materialPaths("??\n\n", SESSIONS), []);
  });
});
