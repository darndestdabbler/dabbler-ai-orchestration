// Setting a consumer project up: the instruction fence, the ignore rule, the
// commit guard, the scaffolded declaration, and the transport preference.
//
// Which branch runs, what is left alone, and what a second run does. The
// scope decision takes its writer as a parameter, so it is asserted from
// literals; the rest reads and writes files in a directory, and the two that
// commit ask git, which answers from a table.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { delimiter, join } from "node:path";
import { afterEach, describe, it } from "node:test";

import { SOURCE_API, TRANSPORT_API, writeBlock } from "../src/catalog.ts";
import { bootstrapVerb } from "../src/cli/bootstrap.ts";
import {
  MANAGED_END,
  MANAGED_START,
  appendSuitesToProjectConfig,
  detectEcosystems,
  ensureCommitGuard,
  ensureGitignore,
  existingBuildFiles,
  removeGeminiInstructions,
  renderProjectConfig,
  scaffoldBootstrapSessions,
  scaffoldProjectConfig,
  writeInstructionFiles,
} from "../src/bootstrap/index.ts";
import {
  TRANSPORT_COPILOT_CLI,
  TRANSPORT_ENV_VAR,
} from "../src/config.ts";
import { EXIT_BLOCKING } from "../src/contracts/exitCodes.ts";
import { parseStepTexts } from "../src/session.ts";
import { SETTINGS_RELPATH } from "../src/settings.ts";
import { capture } from "../src/output.ts";
import { writePreferences } from "../src/preferences.ts";
import { declareSessionTask, registerSessionStart } from "../src/writers.ts";
import { gitAnswers, makeAnsweredRepo, makeAnsweredSandbox, seed, tempDir } from "./support/answers.ts";
import { parse as parseYaml } from "yaml";

const savedTransport = process.env[TRANSPORT_ENV_VAR];
afterEach(() => {
  if (savedTransport === undefined) delete process.env[TRANSPORT_ENV_VAR];
  else process.env[TRANSPORT_ENV_VAR] = savedTransport;
});

/** A directory answering as a repository with nothing in it, and no remote: a project the moment before setup. */
function emptyRepo(): string {
  return makeAnsweredRepo({}).repo;
}

/**
 * The transport a bootstrap run names is written to the CHECKOUT's own
 * settings file and nothing outside it.
 *
 * `bootstrap` used to persist `DABBLER_TRANSPORT` at user scope. That
 * variable outranked every config layer, so the one thing it reliably did
 * was shadow whatever a later `dabbler configure` set -- for every
 * repository on the machine, from a per-project action. It is not written,
 * and it is not read.
 */
describe("where a bootstrap run's transport lands", () => {
  it("writes the checkout's own settings and never the operator's environment", async () => {
    const repo = emptyRepo();
    const before = process.env[TRANSPORT_ENV_VAR];
    const run = await capture(() =>
      bootstrapVerb(["--project-dir", repo, "--transport", TRANSPORT_COPILOT_CLI]),
    );
    assert.equal(run.value, 0, run.stderr);
    assert.match(
      readFileSync(join(repo, SETTINGS_RELPATH), "utf8"),
      new RegExp(TRANSPORT_COPILOT_CLI),
    );
    // The account is untouched, whatever it held before.
    assert.equal(process.env[TRANSPORT_ENV_VAR], before);
  });

  it("changes nothing at all when no transport is named", async () => {
    const repo = emptyRepo();
    const run = await capture(() => bootstrapVerb(["--project-dir", repo]));
    assert.equal(run.value, 0, run.stderr);
    assert.ok(!existsSync(join(repo, SETTINGS_RELPATH)));
  });
});

describe("a stored model choice the catalog no longer lists", () => {
  it("is reported at set-up, with the layer and the fix, rather than at the first start", async () => {
    const repo = emptyRepo();
    const keys = ["DABBLER_ANTHROPIC_API_KEY", "DABBLER_OPENAI_API_KEY", "DABBLER_GEMINI_API_KEY"];
    const held = keys.map((name) => [name, process.env[name]] as const);
    for (const name of keys) process.env[name] = "k";
    // Two models, so the reviewing role has a list to be held to once the
    // author is excluded from it: the reading refuses on knowledge and never
    // on the absence of it.
    writeBlock(TRANSPORT_API, {
      refreshed_at: "2026-09-11T00:00:00Z",
      source: SOURCE_API,
      scope: { providers: ["anthropic", "google", "openai"] },
      models: [
        ["claude-opus-5", "anthropic"],
        ["gpt-5.6-terra", "openai"],
      ].map(([id, provider]) => ({
        id: id as string,
        provider: provider as string,
        provider_source: "vendor-endpoint",
        display_name: id as string,
        enabled: true,
        price_category: null,
        cost: null,
        listed_at: "2026-09-11T00:00:00Z",
      })),
      retired: [],
    });
    writePreferences({ role: "reviewer", selected: "gemini-flash-latest" });
    try {
      // The vehicle this run names is written before the reading, so the
      // reviewing role is held to the direct-API list just written.
      const run = await capture(() => bootstrapVerb(["--project-dir", repo, "--transport", TRANSPORT_API]));
      assert.equal(run.value, 0, run.stderr);
      assert.match(run.stdout, /bootstrap: the next `session start` would refuse -- The Primary Reviewer's model/);
      assert.match(run.stdout, /gemini-flash-latest/);
      assert.match(run.stdout, /dabbler configure --reviewer-model/);
    } finally {
      writePreferences({ role: "reviewer", selected: "" });
      for (const [name, value] of held) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
    }
  });
});

describe("the ignore rule", () => {
  it("creates the file with the rule when there is none", () => {
    const project = tempDir("bootstrap-");
    assert.equal(ensureGitignore(project), true);
    assert.match(readFileSync(join(project, ".gitignore"), "utf8"), /\.dabbler\//);
  });

  it("appends without disturbing what is already there", () => {
    const project = tempDir("bootstrap-");
    seed(project, { ".gitignore": "node_modules/\n" });
    assert.equal(ensureGitignore(project), true);
    const text = readFileSync(join(project, ".gitignore"), "utf8");
    assert.match(text, /node_modules\//);
    assert.match(text, /\.dabbler\//);
  });

  it("ignores Visual Studio's .vs/ where the root holds a solution, and only there", () => {
    // GitHub issue 15: `.vs/` beside a new solution dirtied the tree at
    // session 1's declaration.
    const project = tempDir("bootstrap-");
    seed(project, { "Acme.slnx": "<Solution />\n" });
    ensureGitignore(project);
    assert.match(readFileSync(join(project, ".gitignore"), "utf8"), /^\.vs\/$/m);
    const plain = tempDir("bootstrap-");
    ensureGitignore(plain);
    assert.doesNotMatch(readFileSync(join(plain, ".gitignore"), "utf8"), /\.vs\//);
    // Set up before the solution existed: `.dabbler/` is there, `.vs/` is not.
    const later = tempDir("bootstrap-");
    seed(later, { "Acme.slnx": "<Solution />\n", ".gitignore": ".dabbler/\n" });
    assert.equal(ensureGitignore(later), true);
    const text = readFileSync(join(later, ".gitignore"), "utf8");
    assert.match(text, /^\.vs\/$/m);
    assert.equal(text.split(".dabbler/").length - 1, 1);
    assert.equal(ensureGitignore(later), false);
    // `.vs/*` with a re-inclusion is left alone, as `.dabbler/*` is.
    const kept = tempDir("bootstrap-");
    seed(kept, { "Acme.slnx": "<Solution />\n", ".gitignore": ".dabbler/\n.vs/*\n!.vs/config/\n" });
    assert.equal(ensureGitignore(kept), false);
    assert.doesNotMatch(readFileSync(join(kept, ".gitignore"), "utf8"), /^\.vs\/$/m);
  });

  it("adds the rule once however many times it runs", () => {
    const project = tempDir("bootstrap-");
    ensureGitignore(project);
    assert.equal(ensureGitignore(project), false);
    const text = readFileSync(join(project, ".gitignore"), "utf8");
    assert.equal(text.split(".dabbler/").length - 1, 1);
  });

  it("leaves an equivalent rule someone already wrote alone", () => {
    const project = tempDir("bootstrap-");
    seed(project, { ".gitignore": ".dabbler\n" });
    assert.equal(ensureGitignore(project), false);
  });

  it("does not blunt a rule written to re-include something underneath", () => {
    // `.dabbler/*` governs the same directory but leaves the parent
    // traversable. Adding `.dabbler/` after it would exclude the parent
    // outright, and git cannot re-include through an excluded parent -- so a
    // ledger the project deliberately tracks would silently stop being added.
    const project = tempDir("bootstrap-");
    seed(project, { ".gitignore": ".dabbler/*\n!.dabbler/runs/\n" });
    assert.equal(ensureGitignore(project), false);
    assert.ok(!readFileSync(join(project, ".gitignore"), "utf8").includes("\n.dabbler/\n"));
  });
});

describe("the instruction files", () => {
  it("writes two files, each with a managed section inside its budget", () => {
    const project = tempDir("bootstrap-");
    const written = writeInstructionFiles(project, "acme-app");
    assert.deepEqual(
      written.map((path) => path.split(/[\\/]/).pop()),
      ["AGENTS.md", "CLAUDE.md"],
    );
    for (const path of written) {
      const text = readFileSync(path, "utf8");
      assert.match(text, new RegExp(MANAGED_START.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      assert.match(text, new RegExp(MANAGED_END.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      // A fence an orchestrator loads every session is a budget, not just a
      // document.
      assert.ok(text.replace(/\n$/, "").split("\n").length <= 155, path);
    }
  });

  it("puts the body in AGENTS.md alone and imports it from CLAUDE.md", () => {
    // Copilot loads both at once and de-duplicates nothing, so exactly one
    // file may hold the body.
    const project = tempDir("bootstrap-");
    writeInstructionFiles(project, "acme-app");
    const agents = readFileSync(join(project, "AGENTS.md"), "utf8");
    assert.match(agents, /`acme-app`/);
    assert.match(agents, /dabbler session next/);
    const claude = readFileSync(join(project, "CLAUDE.md"), "utf8");
    assert.match(claude, /@AGENTS\.md/);
    assert.ok(!claude.includes("dabbler session next"));
  });

  it("takes the retired Gemini fence out, deleting a file that held nothing else", () => {
    const fence = `${MANAGED_START}\n@AGENTS.md\n\n---\n\n## Engine tail (Gemini CLI)\n${MANAGED_END}\n`;
    const bare = tempDir("bootstrap-");
    seed(bare, { "GEMINI.md": fence });
    assert.equal(removeGeminiInstructions(bare), join(bare, "GEMINI.md"));
    assert.ok(!existsSync(join(bare, "GEMINI.md")));

    const mine = tempDir("bootstrap-");
    seed(mine, { "GEMINI.md": `# My notes\nKeep this line.\n\n${fence}    indented code\n` });
    assert.equal(removeGeminiInstructions(mine), join(mine, "GEMINI.md"));
    const left = readFileSync(join(mine, "GEMINI.md"), "utf8");
    assert.equal(left, "# My notes\nKeep this line.\n\n    indented code\n");
    assert.ok(!left.includes(MANAGED_START) && !left.includes("Gemini CLI"));
    // Nothing of ours is left, so a second run changes nothing.
    assert.equal(removeGeminiInstructions(mine), null);
  });

  it("tells the engine to call the framework rather than typing the lifecycle out", () => {
    // The engine used to read nine numbered steps and execute them. It now
    // reads one verb, because a list an engine can follow is a list it will
    // follow whether or not the framework is already doing the work.
    const project = tempDir("bootstrap-");
    writeInstructionFiles(project, "acme-app");
    const agents = readFileSync(join(project, "AGENTS.md"), "utf8");
    assert.match(agents, /dabbler session next/);
    for (const verb of [
      "session declare",
      "dabbler affected",
      "test-evidence record",
      "dabbler verify",
      "dabbler packaging",
      "session close",
    ]) {
      assert.ok(!agents.includes(verb), verb);
    }
    // What stays is what is still the engine's to honour.
    assert.match(agents, /DABBLER_ANTHROPIC_API_KEY/);
    assert.match(agents, /never by hand/);
  });

  it("names every kind an answer prints, and what an answer command that prints none means", () => {
    // The body said "three kinds and no fourth" while a fourth was printed;
    // it said a rejection is FIXED while a dispositions rejection says to
    // change no file; and it said nothing about a command that prints no
    // instruction, so an obedient AI ran it again every minute over a session
    // nothing was moving. Killed is the one case a repeat cures.
    const project = tempDir("bootstrap-");
    writeInstructionFiles(project, "acme-app");
    const agents = readFileSync(join(project, "AGENTS.md"), "utf8");
    for (const kind of ["`step`", "`rejection`", "`interrupt`", "`done`"]) {
      assert.ok(agents.includes(kind), kind);
    }
    assert.ok(!agents.includes("Three kinds"), "the body still says three kinds");
    assert.match(agents, /ANSWERED rather\s+than fixed/);
    // The rule turns on what the output ENDS with. It used to turn on whether
    // anything was printed at all, and a killed answer command has printed the
    // report's confirmation and the framework's progress: walked on the
    // installed extension, a seat read that, decided the framework would
    // finish the job by itself, and ended its turn over a session nothing
    // would ever move again.
    assert.match(agents, /ended on progress\s+lines, or printed nothing/);
    assert.match(agents, /start that exact command\s+again at once/);
    assert.match(agents, /the framework does not finish a session by itself/);
    // A stop is a person's, and a repeat would carry on past it.
    assert.match(agents, /never repeat a stop/);
  });

  it("asks for an instruction once, answers in the background, and leaves no waiter to re-arm", () => {
    // The interactive AI never re-armed a one-shot waiter after its first
    // answer, and the loop waited on it for hours. An answer that is also the
    // request for what follows leaves nothing to remember.
    const project = tempDir("bootstrap-");
    writeInstructionFiles(project, "acme-app");
    const agents = readFileSync(join(project, "AGENTS.md"), "utf8");
    assert.equal(agents.match(/dabbler session next/g)?.length, 1);
    assert.match(agents, /`answer_command`[^.]*as a background\s+command/);
    assert.match(agents, /what it prints when it exits is your next instruction/);
    assert.doesNotMatch(agents, /session wait|waiter|Resume/);
    // The older loop is named once, as what it is.
    assert.match(agents, /`dabbler session run --mailbox` is the older loop, a\s+fallback a person starts by hand/);
  });

  it("says publishing is the framework's, and says which sessions it is true of", () => {
    // The sentence claimed publishing happened inside the framework's own
    // calls while nothing in the driven lifecycle called packaging, so a
    // csv-model orchestrator following it exactly waited for a step that
    // never came and the session shipped nothing.
    const project = tempDir("bootstrap-");
    writeInstructionFiles(project, "acme-app");
    const agents = readFileSync(join(project, "AGENTS.md"), "utf8");
    assert.match(agents, /A release is a session of its own\*\*, headed `\(release: <version>\)`/);
    assert.match(agents, /no other session\s+publishes/);
    assert.match(agents, /Never add a\s+`packaging:` block to `dabbler\.yaml` until the next session is the packaging\s+session/);
    assert.doesNotMatch(agents, /dabbler\.release|hold_release/);
    assert.match(agents.toLowerCase(), /the close refuses/);
  });

  it("tells every project the two things that corrupt work silently", () => {
    // Both were learned here and neither reached the body a project gets: a
    // csv-model session lost JSON backslash escapes to a Git Bash heredoc,
    // and a report was refused for a tree that moved under its own check.
    // Asserted by meaning rather than by wording.
    const project = tempDir("bootstrap-");
    writeInstructionFiles(project, "acme-app");
    const agents = readFileSync(join(project, "AGENTS.md"), "utf8");
    assert.match(agents, /heredoc/);
    assert.match(agents.toLowerCase(), /backslash/);
    assert.match(agents, /editing tools/);
    assert.match(agents.toLowerCase(), /working tree/);
  });

  it("names the exception to the editing-tools rule: a binary document is written by document tooling", () => {
    const project = tempDir("bootstrap-");
    writeInstructionFiles(project, "acme-app");
    const agents = readFileSync(join(project, "AGENTS.md"), "utf8");
    assert.match(agents, /never with a shell heredoc\*\*, and a\s+binary document -- `\.docx`[^]*with document tooling/);
  });

  it("tells the engine the clock is the framework's, not a thing to re-engineer", () => {
    // The body said "a call you make later, never a sleep you hold", and a
    // capable model read it and built a background poll on `run.json`'s job
    // field -- which only `next` clears, so the callback was its own
    // precondition and a finished verification sat uncollected for three
    // hours. The sentence ruled out a sleep and left a mechanism open; the
    // rule now names the mechanism, and the one thing that may be waited on.
    const project = tempDir("bootstrap-");
    writeInstructionFiles(project, "acme-app");
    const agents = readFileSync(join(project, "AGENTS.md"), "utf8").toLowerCase();
    assert.match(agents, /owns the clock/);
    assert.match(agents, /never by watching `run\.json`/);
    assert.match(agents, /the answer command you started is the one thing you wait on/);
  });

  it("gives each engine its own tail", () => {
    const project = tempDir("bootstrap-");
    writeInstructionFiles(project, "x");
    assert.match(readFileSync(join(project, "CLAUDE.md"), "utf8"), /Claude Code/);
    assert.match(readFileSync(join(project, "AGENTS.md"), "utf8"), /Copilot/);
    assert.ok(!existsSync(join(project, "GEMINI.md")));
  });

  it("never touches user content outside the fence, and replaces only the fence", () => {
    const project = tempDir("bootstrap-");
    const mine = join(project, "CLAUDE.md");
    seed(project, { "CLAUDE.md": "# My own rules\nNever delete this line.\n" });
    writeInstructionFiles(project, "x");
    assert.match(readFileSync(mine, "utf8"), /Never delete this line\./);

    const target = join(project, "AGENTS.md");
    const first = readFileSync(target, "utf8");
    writeFileSync(target, `above\n\n${first}\nbelow\n`, "utf8");
    writeInstructionFiles(project, "x");
    const text = readFileSync(target, "utf8");
    assert.ok(text.startsWith("above\n"));
    assert.ok(text.trimEnd().endsWith("below"));
    assert.equal(text.split(MANAGED_START).length - 1, 1);
  });

  it("names the project after its directory when nothing else does", () => {
    const project = tempDir("bootstrap-");
    writeInstructionFiles(project);
    assert.match(
      readFileSync(join(project, "AGENTS.md"), "utf8"),
      new RegExp(project.split(/[\\/]/).pop() as string),
    );
  });
});

describe("the Stop hook, at bootstrap", () => {
  it("removes the entry the framework installed under Claude Code, keeps the operator's, and writes none", async () => {
    // Bootstrap knows only the host it runs under: the CLAUDECODE marker.
    // The start path has the same removal and its own case.
    const { repo } = makeAnsweredSandbox({
      ".claude/settings.json": JSON.stringify({
        hooks: {
          Stop: [
            { hooks: [{ type: "command", command: "dabbler session hook-stop --sessions-dir docs/sessions" }] },
            { hooks: [{ type: "command", command: "echo the operator's own" }] },
          ],
        },
        theme: "dark",
      }),
    });
    const saved = process.env["CLAUDECODE"];
    process.env["CLAUDECODE"] = "1";
    try {
      const run = await capture(() => bootstrapVerb(["--project-dir", repo]));
      assert.equal(run.value, 0, run.stderr);
      assert.match(run.stdout, /removed the stop gate from/);
      assert.deepEqual(JSON.parse(readFileSync(join(repo, ".claude", "settings.json"), "utf8")), {
        hooks: { Stop: [{ hooks: [{ type: "command", command: "echo the operator's own" }] }] },
        theme: "dark",
      });
      // Nothing left to remove: the second run says nothing of it.
      const again = await capture(() => bootstrapVerb(["--project-dir", repo]));
      assert.doesNotMatch(again.stdout, /stop gate/);
    } finally {
      if (saved === undefined) delete process.env["CLAUDECODE"];
      else process.env["CLAUDECODE"] = saved;
    }
  });
});

describe("the commit guard", () => {
  it("installs a hook that invokes the router by name, once", () => {
    // There is no interpreter to bake in: a consumer repository is not
    // required to contain the thing that guards it.
    const project = emptyRepo();
    const hook = ensureCommitGuard(project);
    assert.notEqual(hook, null);
    const text = readFileSync(hook as string, "utf8");
    assert.match(text, /dabbler verify step guard-commit/);
    assert.ok(!text.includes("python"));
    assert.equal(ensureCommitGuard(project), null);
  });

  it("never clobbers a hook it did not write", () => {
    // A project's own pre-commit checks are not ours to delete, and a guard
    // that silently ate them would be worse than no guard.
    const project = emptyRepo();
    const path = join(project, ".git", "hooks", "pre-commit");
    mkdirSync(join(project, ".git", "hooks"), { recursive: true });
    writeFileSync(path, "#!/bin/sh\nmake lint\n", "utf8");
    assert.equal(ensureCommitGuard(project), null);
    assert.match(readFileSync(path, "utf8"), /make lint/);
  });

  it("declines a directory that is not a repository", () => {
    assert.equal(ensureCommitGuard(tempDir("bootstrap-")), null);
  });

  it("blocks on the guard's verdict, blocks a router that ran and failed, and lets an absent one through", () => {
    // The hook is run under sh with a fake `dabbler` first on PATH, because
    // the verdicts are the shell's arithmetic and nothing else. A router that
    // crashed used to be let through with its stack trace, which is how a
    // bundle that died on every verb shipped with every commit landing.
    const hook = ensureCommitGuard(emptyRepo()) as string;
    const shell = shellDir();
    const runHook = (fake: string | null): { status: number | null; stderr: string } => {
      const bin = tempDir("bootstrap-hook-bin-");
      if (fake !== null) {
        const path = join(bin, "dabbler");
        writeFileSync(path, `#!/bin/sh\n${fake}\n`, "utf8");
        chmodSync(path, 0o755);
      }
      const result = spawnSync("sh", [hook], {
        encoding: "utf8",
        env: { PATH: [bin, shell].join(delimiter) },
      });
      return { status: result.status, stderr: result.stderr };
    };

    const verdict = runHook(`exit ${EXIT_BLOCKING}`);
    assert.equal(verdict.status, 1);
    assert.ok(!verdict.stderr.includes("could not judge"));

    const crashed = runHook("exit 1");
    assert.equal(crashed.status, 1);
    assert.match(crashed.stderr, /could not judge this commit \(exit 1\)/);
    assert.match(crashed.stderr, /dabbler version/);
    assert.match(crashed.stderr, /git commit --no-verify/);

    assert.equal(runHook("exit 0").status, 0);
    assert.equal(runHook(null).status, 0);
  });
});

/**
 * The directory `sh` lives in, so a PATH of one fake binary can still find the
 * shell. A Windows PATH often carries only Git's `cmd`, so each entry's sibling
 * `usr/bin` -- where Git keeps its `sh` -- is asked after PATH itself.
 */
function shellDir(): string {
  const executable = process.platform === "win32" ? "sh.exe" : "sh";
  const path = (process.env["PATH"] ?? "").split(delimiter).filter((dir) => dir !== "");
  for (const dir of [...path, ...path.map((entry) => join(entry, "..", "usr", "bin"))]) {
    if (existsSync(join(dir, executable))) return dir;
  }
  throw new Error("no sh on PATH or beside it: the hook test needs a POSIX shell");
}

describe("the scaffolded setup sessions", () => {
  it("writes two numbered sessions into a project with no plan", () => {
    const project = tempDir("bootstrap-");
    const written = scaffoldBootstrapSessions(project);
    assert.equal(written.length, 1);
    const text = readFileSync(written[0] as string, "utf8");
    assert.match(text, /### Session 1:/);
    assert.match(text, /### Session 2:/);
    assert.match(text, /Do NOT hand-author `sessions\.json`/);
    // The brief is read from a path; a missing one is asked for and written
    // there, because the report verb cannot answer a plan step `blocked`.
    assert.match(text, /docs\/planning\/brief\.md/);
    assert.match(text, /ask the person\s+who started the session/);
    assert.doesNotMatch(text, /`blocked`/);
    assert.doesNotMatch(text, /Ask the operator/);
  });

  it("asks how production is split in session 1, and has session 2 plan the skeleton rather than build it", () => {
    const text = readFileSync(scaffoldBootstrapSessions(tempDir("bootstrap-"))[0] as string, "utf8");
    const [first, second] = text.split("### Session 2:") as [string, string];
    // Asked before any module is proposed.
    assert.match(first, /what runs separately in production, and which part may talk to the\s+database\?/);
    assert.ok(first.indexOf("production is split") < first.indexOf("the modules, with"), first);
    assert.match(first, /\*Production split\*/);
    assert.match(first, /\*Handoff artifacts\*/);
    assert.match(first, /dotnet ef migrations script --idempotent/);
    // Neither setup session creates anything but a plan: no step of either
    // opens with a verb that builds.
    for (const session of [first, second]) {
      const steps = parseStepTexts(session.slice(session.indexOf("\n1. ")));
      assert.ok(steps.length > 0, session);
      for (const step of steps) assert.doesNotMatch(step, /^(Create|Write|Add|Declare)\b/, step);
      assert.match(session, /creates, edits or\s+deletes no code, project, build file, test/);
    }
    // The skeleton is an instruction for the first numbered session, carrying
    // the projects and the suite. The pack is a packaging session's, and a
    // release a session of its own.
    const skeleton = parseStepTexts(second.slice(second.indexOf("\n1. "))).find((step) =>
      /first numbered session is the skeleton/.test(step),
    );
    assert.ok(skeleton, second);
    assert.match(skeleton, /solution file/);
    assert.match(skeleton, /`testing\.suites`/);
    assert.doesNotMatch(skeleton, /`packaging\.pack`/);
    assert.match(second, /packaging session[^]*`packaging:` block/);
    assert.match(second, /\(release:\s+<version>\)/);
    assert.doesNotMatch(second, /\*\*Creates:\*\*[^\n]*projects/);
  });

  it("never overwrites a plan the repository already has", () => {
    // A repository that already has a plan has its own numbering and its own
    // history.
    const project = tempDir("bootstrap-");
    seed(project, { "docs/sessions/session-plan.md": "# Ours\n" });
    assert.deepEqual(scaffoldBootstrapSessions(project), []);
    assert.equal(
      readFileSync(join(project, "docs", "sessions", "session-plan.md"), "utf8"),
      "# Ours\n",
    );
  });
});

describe("what a repository declares about its tests", () => {
  it("answers the suite decision in a repository with no config, and never declares the same suite twice", () => {
    // Both states the Java walk met. The recommended answer refused in a
    // fresh Maven repository because there was no dabbler.yaml to write
    // into; then, once bootstrap had written one WITH a maven suite,
    // answering again appended a second, identical suite.
    const project = tempDir("suite-answer-");
    seed(project, { "pom.xml": "<project/>\n" });
    const ecosystems = detectEcosystems(project);
    const created = appendSuitesToProjectConfig(project, ecosystems);
    assert.deepEqual([created?.created, [...(created?.added ?? [])]], [true, ["maven"]]);
    const written = readFileSync(join(project, "dabbler.yaml"), "utf8");
    assert.match(written, /name: maven/);

    const again = appendSuitesToProjectConfig(project, ecosystems);
    assert.deepEqual([again?.created, [...(again?.added ?? [])], [...(again?.alreadyDeclared ?? [])]], [
      false,
      [],
      ["maven"],
    ]);
    // The file is byte-for-byte what it was: one suite, not two.
    assert.equal(readFileSync(join(project, "dabbler.yaml"), "utf8"), written);
    assert.equal((written.match(/name: maven/g) ?? []).length, 1);
  });

  it("gives each detected ecosystem its own suite", () => {
    const project = tempDir("bootstrap-");
    seed(project, { "pytest.ini": "[pytest]\n", "pom.xml": "<project/>\n" });
    const config = renderProjectConfig(detectEcosystems(project));
    assert.match(config, /name: python/);
    assert.match(config, /name: maven/);
  });

  it("declares nothing from a build file that declares no test command", () => {
    // `pyproject.toml` says this is a Python project; it says nothing about
    // how the tests run, and plenty of them use unittest or nox.
    const project = tempDir("bootstrap-");
    seed(project, { "pyproject.toml": "[project]\nname='x'\n" });
    assert.deepEqual(detectEcosystems(project), []);
  });

  it("declares nothing from a script that exists in order to fail", () => {
    // `npm init` writes the placeholder, and a repository that has not
    // replaced it has said the opposite of "my tests run this way".
    const project = tempDir("bootstrap-");
    seed(project, {
      "package.json": JSON.stringify({
        scripts: { test: 'echo "Error: no test specified" && exit 1' },
      }),
    });
    assert.deepEqual(detectEcosystems(project), []);
  });

  it("survives a manifest that parses but does not conform", () => {
    // A shape error must leave node undetected rather than end the whole
    // bootstrap.
    const project = tempDir("bootstrap-");
    seed(project, { "package.json": '{"scripts": "not a map"}' });
    assert.deepEqual(detectEcosystems(project), []);
  });

  it("uses the committed wrapper as the entry point it was committed to be", () => {
    // `gradle test` on a machine that has only `gradlew` fails for a reason
    // the repository already solved.
    const project = tempDir("bootstrap-");
    seed(project, { "build.gradle": "" });
    assert.equal(detectEcosystems(project)[0]?.command, "gradle test");
    seed(project, { gradlew: "#!/bin/sh\n" });
    assert.equal(detectEcosystems(project)[0]?.command, "./gradlew test");
  });

  it("names a .NET and a Maven suite's tests after what they test, and runs a selection in each ecosystem's own form", () => {
    const project = tempDir("bootstrap-");
    seed(project, { "Csv.slnx": '<Solution>\n  <Project Path="Csv/Csv.csproj" />\n</Solution>\n', "pom.xml": "<project/>\n" });
    const config = renderProjectConfig(detectEcosystems(project));
    assert.match(config, /test_name: \["\{name\}Test\.cs", "\{name\}Tests\.cs"\]\n {6}select: dotnet test --filter \{names\}\n {6}select_separator: "\|"/);
    assert.match(config, /test_name: \["\{name\}Test\.java", "\{name\}Tests\.java"\]\n {6}select: mvn -q test -Dtest=\{names\} -Dsurefire\.failIfNoSpecifiedTests=false/);
    assert.doesNotMatch(config, /repo_wide|runs_whole/);
    // Loaded the way the router loads it: YAML 1.1 reads a bare `.` as null,
    // and a null test root selected no named test in any Maven repository.
    const suites = (parseYaml(config, { version: "1.1" }) as { testing: { suites: Array<{ name: string; test_roots: unknown }> } }).testing.suites;
    assert.deepEqual(suites.find((suite) => suite.name === "maven")?.test_roots, ["."]);
  });

  it("declares no suite for a repository that says nothing", () => {
    // That is a declaration, not an omission. The block it shows is an
    // example, and every line of it is commented: a scaffold that emitted a
    // live `testing:` key would hand the repository a suite it never
    // declared.
    const config = renderProjectConfig([]);
    assert.match(config, /No suite is declared/);
    assert.deepEqual(
      config.split("\n").filter((line) => line.startsWith("testing:")),
      [],
    );
  });

  it("writes maintenance where the repository already tracks code, with the reason beside it", () => {
    const project = tempDir("bootstrap-");
    seed(project, { "src/Thing.sln": 'Project("{FAE04EC0}") = "Thing.Web", "Thing.Web\\Thing.Web.csproj", "{1}"\nEndProject\n' });
    const restore = gitAnswers([
      [["ls-files"], { stdout: "README.md\0src/Thing.Web/HomeController.cs\0src/Thing.sln\0" }],
    ]);
    try {
      scaffoldProjectConfig(project);
    } finally {
      restore();
    }
    const text = readFileSync(join(project, "dabbler.yaml"), "utf8");
    assert.match(text, /^posture: maintenance {2}# 2 tracked source or build file\(s\) when bootstrap ran \(src\/Thing\.sln\)/m);
    assert.equal((parseYaml(text, { version: "1.1" }) as { posture: string }).posture, "maintenance");
  });

  it("writes greenfield where the repository tracks no code", () => {
    const project = tempDir("bootstrap-");
    const restore = gitAnswers([[["ls-files"], { stdout: "" }]]);
    try {
      scaffoldProjectConfig(project);
    } finally {
      restore();
    }
    const text = readFileSync(join(project, "dabbler.yaml"), "utf8");
    assert.match(text, /^posture: greenfield {2}# no tracked source or build file/m);
  });

  it("never overwrites a declaration the repository already made", () => {
    const project = tempDir("bootstrap-");
    seed(project, { "dabbler.yaml": "schema_version: 1\n" });
    assert.equal(scaffoldProjectConfig(project), null);
    assert.equal(readFileSync(join(project, "dabbler.yaml"), "utf8"), "schema_version: 1\n");
  });

  it("declares .NET from a solution or project file at the root", () => {
    const project = tempDir("bootstrap-");
    seed(project, { "Acme.csproj": '<Project Sdk="Microsoft.NET.Sdk"/>\n' });
    assert.equal(detectEcosystems(project)[0]?.key, "dotnet");
  });

  it("names the solution and build files at the root and below it, and nothing else", () => {
    const project = tempDir("bootstrap-");
    seed(project, {
      "pom.xml": "<project/>\n",
      "Acme.sln": "\n",
      "README.md": "# Acme\n",
      "package.json": "{}\n",
      "service/build.gradle": "\n",
    });
    assert.deepEqual(existingBuildFiles(project), ["Acme.sln", "pom.xml", "service/build.gradle"]);
  });

  it("scaffolds a setup plan fitted to the solution already there", () => {
    const project = tempDir("bootstrap-");
    seed(project, { "Acme.csproj": "<Project/>\n" });
    const text = readFileSync(scaffoldBootstrapSessions(project)[0] as string, "utf8");
    assert.match(text, /`Acme\.csproj`/);
    assert.match(text, /adopts the solution already there/);
  });
});

describe("what setup does about the operator's typing", () => {
  // That setup commits its own files and only those, and leaves the
  // operator's work in progress alone, is walk-bootstrap's: it is a claim
  // about what git holds afterwards, and it is made against a real one.

  it("leaves its files uncommitted while a session is in flight, and says so", async () => {
    // Session 94 re-ran bootstrap mid-session to regenerate the managed
    // body, and the fresh-project guard committed AGENTS.md by itself as
    // "Set up Dabbler" -- a commit outside the framework's own land phase.
    // With a session in flight, the land's `git add -A` is what commits
    // the files, so bootstrap writes them and leaves them.
    const { repo, sessionsDir, calls } = makeAnsweredSandbox();
    registerSessionStart(sessionsDir, 1, { engine: "claude-code" });
    const run = await capture(() =>
      bootstrapVerb(["--project-dir", repo]),
    );
    assert.equal(run.value, 0, run.stderr);
    assert.ok(existsSync(join(repo, "AGENTS.md")));
    assert.ok(!calls.some((argv) => argv[0] === "commit" || argv[0] === "add"), "git was asked to commit");
    // Before the declaration, the land is NOT what commits them: the
    // declaration refuses a tree carrying changes, and refuses it again,
    // which is a deadlock. The Java walk sat in exactly that.
    assert.match(run.stdout, /has not declared its task yet/);
    assert.match(run.stdout, /git add -A && git commit/);
    assert.doesNotMatch(run.stdout, /committed \d+ file/);

    // Once it has declared, the land is what commits them, and the message
    // says so again.
    declareSessionTask(sessionsDir, { sessionNumber: 1, task: "the work", releasable: false });
    const after = await capture(() =>
      bootstrapVerb(["--project-dir", repo]),
    );
    assert.match(after.stdout, /its land is what commits them/);
  });

  it("with --refuse-uncommitted, refuses uncommitted work before writing anything", async () => {
    const answered = makeAnsweredRepo({ "App.cs": "class App {}\n" });
    answered.status(" M App.cs\n");
    const run = await capture(() => bootstrapVerb(["--project-dir", answered.repo, "--refuse-uncommitted"]));
    assert.equal(run.value, 1);
    assert.match(run.stderr, /refused -- working tree has uncommitted changes: App\.cs/);
    assert.ok(!existsSync(join(answered.repo, "AGENTS.md")));

    answered.status("");
    const clean = await capture(() => bootstrapVerb(["--project-dir", answered.repo, "--refuse-uncommitted"]));
    assert.equal(clean.value, 0, clean.stderr);
    assert.ok(existsSync(join(answered.repo, "AGENTS.md")));
  });

  it("says a repository with no remote is local-only, and asks nobody", async () => {
    // The close used to print `git push --set-upstream <remote> main` for a
    // remote nobody had created; then setup asked where to push. Now the
    // fact is the answer: no remote is local-only, said once here and at
    // every close by the push gate.
    const repo = emptyRepo();
    const out = await capture(() => bootstrapVerb(["--project-dir", repo]));
    assert.match(out.stdout, /local-only/);
    assert.match(out.stdout, /git remote add origin/);
    assert.equal(existsSync(join(repo, ".dabbler", "runs", "owed-decisions.jsonl")), false);
  });

  it("pushes the commit it made where the repository has an origin", async () => {
    const answered = makeAnsweredRepo({}, { origin: true });
    const out = await capture(() => bootstrapVerb(["--project-dir", answered.repo]));
    assert.equal(out.value, 0, out.stderr);
    const commit = answered.calls.findIndex((args) => args[0] === "commit");
    assert.ok(commit >= 0);
    assert.ok(answered.calls.slice(commit).some((args) => args[0] === "push"));
    assert.match(out.stdout, /pushed that commit to origin/);
  });

  it("pushes it to the upstream the branch tracks when that remote is not origin, and names it", async () => {
    const answered = makeAnsweredRepo({}, { remote: "upstream" });
    const out = await capture(() => bootstrapVerb(["--project-dir", answered.repo]));
    assert.equal(out.value, 0, out.stderr);
    const commit = answered.calls.findIndex((args) => args[0] === "commit");
    assert.deepEqual(answered.calls.slice(commit).find((args) => args[0] === "push"), ["push"]);
    assert.match(out.stdout, /pushed that commit to upstream\/main/);
  });
});

describe("what setup says about publishing", () => {
  it("names the packaging block a publishing repository lacks, and asks nobody", async () => {
    // Build files that say a repository publishes used to raise two
    // questions; the fact is printed once, and every session is held with
    // nothing to publish until the block exists.
    const repo = emptyRepo();
    seed(repo, { "Acme.Csv.csproj": "<Project><PropertyGroup><PackageId>Acme.Csv</PackageId></PropertyGroup></Project>\n" });
    const out = await capture(() => bootstrapVerb(["--project-dir", repo]));
    assert.match(out.stdout, /meant to be published \(dotnet\)/);
    assert.match(out.stdout, /`packaging:` block/);
    assert.equal(existsSync(join(repo, ".dabbler", "runs", "owed-decisions.jsonl")), false);
  });
});

describe("what the Solution Explorer has to render", () => {
  it("scaffolds a plan that names the solution plan, and no modules manifest", () => {
    const repo = emptyRepo();
    for (const path of scaffoldBootstrapSessions(repo)) {
      if (!path.endsWith("session-plan.md")) continue;
      assert.match(readFileSync(path, "utf8"), /docs\/planning\/solution-plan\.md/);
    }
    assert.equal(existsSync(join(repo, "docs", "modules.yaml")), false);
  });

  it("writes the first projection, so the tree has content before any verb", async () => {
    const repo = emptyRepo();
    await bootstrapVerb(["--project-dir", repo]);
    assert.ok(existsSync(join(repo, ".dabbler", "solution", "solution.json")));
  });

  it("describes the remote without the focused checkout it no longer clones", async () => {
    const run = await capture(() => bootstrapVerb(["--help"]));
    assert.equal(run.value, 0, run.stderr);
    assert.match(run.stdout, /--remote URL/);
    assert.doesNotMatch(run.stdout, /focused checkout/);
  });
});
