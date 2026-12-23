// How `session drive` reaches an engine: the spawn that does not shatter,
// the argv shapes measured against the CLIs, what of the engine's output a
// person is shown, and the two ways an invocation is ended early.
//
// The CLIs themselves are stood in for by scripts that speak their protocol
// -- no model, no seat, no network. The argv shapes and the renderers are
// pure and are asserted from literals.
import assert from "node:assert/strict";
import { type ChildProcess } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { delimiter, join } from "node:path";
import { describe, it } from "node:test";

import { spawnProgram } from "../src/checks.ts";
import { sessionVerb } from "../src/cli/session.ts";
import {
  REFUSED_MODEL_UNNAMED,
  builtInEngine,
  claudeCodeRefusedModel,
  claudeCodeServedModel,
  copilotRefusedModel,
  engineAliases,
  engineListsModel,
  preflightRefusedModel,
  ENGINE_PLACE_MARKER,
  commandEngine,
  enginePrompt,
  engineShape,
  installedEngines,
  dialArgs,
  dialCost,
  dialValues,
  engineTakes,
  useDial,
  launchLine,
  LAUNCH_PURPOSES,
  mailboxEngine,
  renderClaudeCodeEvent,
  renderCodexEvent,
  type EngineInvocation,
} from "../src/engines.ts";
import { capture } from "../src/output.ts";
import { ENGINE_MARKERS, EXIT_USAGE, callerIsEngine } from "../src/session.ts";
import { seed, tempDir } from "./support/answers.ts";

const NODE = process.execPath;

function collect(child: ChildProcess): Promise<{ code: number | null; out: string }> {
  return new Promise((settle) => {
    let out = "";
    child.stdout?.on("data", (chunk: Buffer) => {
      out += chunk.toString("utf8");
    });
    child.on("close", (code) => settle({ code, out }));
  });
}

interface Emitted {
  readonly line: string;
  readonly display: string | null | undefined;
}

/** An invocation whose transcript is the `emitted` list. */
function invocation(
  overrides: Partial<EngineInvocation>,
  emitted: Emitted[],
): EngineInvocation {
  return {
    instruction: {
      schema_version: 1,
      seq: 1,
      kind: "step",
      session_number: 1,
      issued_at: "2026-08-31T10:00:00-04:00",
      step_id: "widget",
      ask: "Make the widget real.",
      answer_schema: "driver-report.schema.json",
      answer_command: "dabbler session report --seq 1 --step widget ...",
    },
    instructionPath: join(tempDir("engine-"), "instruction.json"),
    repoRoot: tempDir("engine-"),
    sessionsDir: tempDir("engine-"),
    sessionNumber: 1,
    invocation: 1,
    first: true,
    resumeId: null,
    signal: new AbortController().signal,
    emit: (line, display) => emitted.push({ line, display }),
    ...overrides,
  } as EngineInvocation;
}

describe("the mailbox engine", () => {
  it("returns once the report answering its instruction is written, not an older one", async () => {
    let seq: number | null = null;
    const engine = mailboxEngine((answering) => seq !== null && seq >= answering.instruction.seq, 10);
    const pending = engine.invoke(invocation({ instruction: { ...invocation({}, []).instruction, seq: 4 } }, []));
    let settled = false;
    void pending.then(() => {
      settled = true;
    });
    seq = 3;
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(settled, false);
    seq = 4;
    assert.deepEqual(await pending, { exitCode: 0 });
    assert.equal(engine.metered, false);
  });

  it("returns interrupted when the driver aborts the wait", async () => {
    const controller = new AbortController();
    const engine = mailboxEngine(() => false, 10);
    const pending = engine.invoke(invocation({ signal: controller.signal }, []));
    controller.abort("stop");
    assert.deepEqual(await pending, { exitCode: null, interrupted: true });
  });
});

// A stand-in for Claude Code's `-p --input-format stream-json`: reads user
// messages from stdin, prints the events the real CLI prints, answers a
// control_request by ending the turn, and exits when stdin closes. What it
// was invoked with is written where the test can read it.
const FAKE_CLAUDE = `
const fs = require("node:fs");
const out = (o) => process.stdout.write(JSON.stringify(o) + "\\n");
let buf = "";
let ticks = 0;
let timer = null;
let done = false;
function finish(subtype) {
  if (done) return;
  done = true;
  clearInterval(timer);
  out({ type: "result", subtype, duration_ms: 5, total_cost_usd: 0.0123 });
}
process.stdin.on("data", (chunk) => {
  buf += chunk.toString("utf8");
  let i;
  while ((i = buf.indexOf("\\n")) >= 0) {
    const line = buf.slice(0, i);
    buf = buf.slice(i + 1);
    if (!line.trim()) continue;
    const m = JSON.parse(line);
    if (m.type === "user") {
      fs.writeFileSync(process.env.FAKE_SEEN, JSON.stringify({ argv: process.argv.slice(2), prompt: m.message.content }));
      // What the installed CLI actually does with an unknown --model,
      // measured on Claude Code 2.1.269 (2026-09-12): the marker on STDERR,
      // an ordinary message explaining it, a result carrying
      // subtype "success" beside is_error, and EXIT 0.
      if (process.env.FAKE_REFUSE) {
        process.stderr.write('[claude-code:unrecognized_model] {"model":"' + process.env.FAKE_REFUSE + '","query_source":"sdk"}\\n');
        out({ type: "system", subtype: "init", model: process.env.FAKE_REFUSE, session_id: "conv-refused" });
        out({ type: "result", subtype: "success", is_error: true, api_error_status: 404 });
        return;
      }
      out({ type: "system", subtype: "init", model: "fake-model", session_id: process.env.FAKE_SESSION_ID || "conv-first" });
      timer = setInterval(() => {
        ticks += 1;
        out({ type: "system", subtype: "thinking_tokens" });
        out({ type: "assistant", message: { content: [{ type: "text", text: "tick " + ticks }] } });
        if (ticks >= 3 && process.env.FAKE_TICKS !== "forever") finish("success");
      }, 40);
    }
    if (m.type === "control_request") {
      out({ type: "control_response", response: { subtype: "success", request_id: m.request_id } });
      finish("error_during_execution");
    }
  }
});
process.stdin.on("end", () => process.exit(0));
`;

// What `claude -p --model <id>` with NO prompt was measured to do on
// 2026-09-12 (Claude Code 2.1.269): it validates the id against its own
// bundled catalog, complains on stderr if it does not know it, and then
// stops because it was given nothing to do. Nothing is sent either way.
const FAKE_CLAUDE_PREFLIGHT = `
const m = process.argv[process.argv.indexOf("--model") + 1];
if (m === "unknown-to-this-build") {
  process.stderr.write(
    '"' + m + '" isn\\'t described by this version\\'s model catalog; update Claude Code.\\n',
  );
}
process.stderr.write("Error: Input must be provided\\n");
process.exit(1);
`;

/** A fake Claude Code on disk, and where it records what it was asked. */
function fakeClaude(): { engine: ReturnType<typeof builtInEngine>; seenPath: string } {
  const dir = tempDir("engine-");
  const script = join(dir, "claude.cjs");
  writeFileSync(script, FAKE_CLAUDE, "utf8");
  const seenPath = join(dir, "seen.json");
  process.env["FAKE_SEEN"] = seenPath;
  delete process.env["FAKE_TICKS"];
  delete process.env["FAKE_SESSION_ID"];
  delete process.env["FAKE_REFUSE"];
  return {
    engine: builtInEngine("claude-code", "fake-model", { program: NODE, leadingArgs: [script] }),
    seenPath,
  };
}

function clearFakeEnv(): void {
  for (const name of ["FAKE_SEEN", "FAKE_TICKS", "FAKE_SESSION_ID", "FAKE_REFUSE"]) {
    delete process.env[name];
  }
}

describe("spawning an engine", () => {
  it("does not shatter an argument, through an executable or a shim", async () => {
    const dir = tempDir("engine-");
    const script = join(dir, "args.cjs");
    writeFileSync(script, "process.stdout.write(JSON.stringify(process.argv.slice(2)));\n", "utf8");
    const args = ["two words", 'say "hi"', "plain", "a%b!c"];

    const direct = await collect(
      spawnProgram([NODE, script, ...args], { stdio: ["ignore", "pipe", "pipe"] }),
    );
    assert.equal(direct.code, 0);
    assert.deepEqual(JSON.parse(direct.out), args);

    if (process.platform !== "win32") return;
    const shim = join(dir, "engine.cmd");
    writeFileSync(shim, `@"${NODE}" "${script}" %*\r\n`, "utf8");
    const through = await collect(
      spawnProgram([shim, ...args], { stdio: ["ignore", "pipe", "pipe"] }),
    );
    assert.equal(through.code, 0);
    assert.deepEqual(JSON.parse(through.out), args);
  });
});

describe("the argv each engine is measured to take", () => {
  const prompt = "read the file";
  const fresh = { resumeId: null };
  const again = { resumeId: "conv-1" };

  it("puts Claude Code's prompt on stdin and resumes after the first", () => {
    const claude = engineShape("claude-code", "claude-haiku-4-5-20251001");
    assert.notEqual(typeof claude, "string");
    if (typeof claude === "string") return;
    assert.equal(claude.program, "claude");
    assert.equal(claude.input, "stdin");
    assert.deepEqual(claude.argv(fresh, prompt), [
      "-p",
      "--input-format",
      "stream-json",
      "--output-format",
      "stream-json",
      "--verbose",
      "--dangerously-skip-permissions",
      "--model",
      "claude-haiku-4-5-20251001",
    ]);
    assert.deepEqual(claude.argv(again, prompt).slice(-2), ["--resume", "conv-1"]);
  });

  it("starts the seat fresh every time, because it reports no id to resume", () => {
    // What it must never do is continue whatever ran in this directory last.
    const copilot = engineShape("copilot", "gpt-5.6-luna");
    if (typeof copilot === "string") throw new Error(copilot);
    assert.deepEqual(copilot.argv(fresh, prompt), [
      "-p",
      prompt,
      "--model",
      "gpt-5.6-luna",
      "--allow-all-tools",
      "--allow-all-paths",
      "--no-ask-user",
    ]);
    assert.deepEqual(copilot.argv(again, prompt), copilot.argv(fresh, prompt));
    assert.ok(!copilot.argv(again, prompt).includes("--continue"));
    assert.equal(copilot.sessionId('{"session_id":"anything"}'), null);
    assert.match(String(engineShape("copilot", null)), /--model/);
  });

  it("resumes Codex by the thread it started, and only from the start event", () => {
    const codex = engineShape("codex", null);
    if (typeof codex === "string") throw new Error(codex);
    assert.deepEqual(codex.argv(fresh, prompt), [
      "exec",
      "--json",
      "--dangerously-bypass-approvals-and-sandbox",
      prompt,
    ]);
    assert.deepEqual(codex.argv(again, prompt).slice(0, 3), ["exec", "resume", "conv-1"]);
    assert.equal(codex.sessionId('{"type":"thread.started","thread_id":"t-9"}'), "t-9");
    assert.equal(codex.sessionId('{"type":"turn.completed","thread_id":"t-later"}'), null);
  });

  it("has no built-in command for an engine nobody measured", () => {
    assert.match(String(engineShape("aider", null)), /--engine-argv/);
  });

  it("tells the engine to read the instruction and run its answer command", () => {
    assert.match(
      enginePrompt("D:/repo/.dabbler/runs/s1/driver/instruction.json"),
      /^Read D:\/repo.*answer_command.*stop\.$/s,
    );
  });
});

describe("engineListsModel", () => {
  it("holds a seat to its own spelling, another engine to the model, and refuses nothing on an empty list", () => {
    const seat = ["claude-opus-5.5", "claude-fable-5.1"];
    assert.equal(engineListsModel("copilot", seat, "claude-fable-5.1"), true);
    assert.equal(engineListsModel("copilot", seat, "claude-fable-5-1"), false);
    assert.equal(engineListsModel("claude-code", ["claude-opus-5-5-20261101"], "claude-opus-5.5"), true);
    assert.equal(engineListsModel("claude-code", ["claude-opus-5-5"], "claude-sonnet-5-5"), false);
    assert.equal(engineListsModel("copilot", [], "anything"), true);
  });
});

describe("copilotRefusedModel", () => {
  it("reads the seat's refusal of its model, as the Copilot shape does, and nothing out of an ordinary line", () => {
    const refusal = 'stderr: Execution failed: Model "claude-fable-5-1" is not available.';
    assert.equal(copilotRefusedModel(refusal), "claude-fable-5-1");
    const shape = engineShape("copilot", "claude-fable-5-1");
    if (typeof shape === "string") throw new Error(shape);
    assert.equal(shape.refusedModel(refusal), "claude-fable-5-1");
    assert.equal(copilotRefusedModel("stderr: AI Credits 0 (1s)"), null);
  });
});

describe("launchLine", () => {
  const repoRoot = join("D:", "repos", "csv-app");

  it("carries the model and the sentence where each engine takes them, for each purpose", () => {
    const sentences = { session: /dabbler session next --sessions-dir docs\/sessions/, consult: /dabbler consult --sessions-dir docs\/sessions --session 7/, mechanic: /--mechanic/ };
    for (const purpose of LAUNCH_PURPOSES) {
      const request = { purpose, repoRoot, session: 7 };
      const claude = launchLine({ ...request, engine: "claude-code", model: "claude-opus-5-20260901" });
      const copilot = launchLine({ ...request, engine: "copilot", model: "gpt-5.6-luna" });
      const codex = launchLine({ ...request, engine: "codex", model: "anything" });
      if (typeof claude === "string" || typeof copilot === "string" || typeof codex === "string") {
        throw new Error("a launch was refused");
      }
      // The flag before the prompt: Claude Code's prompt is a positional.
      assert.deepEqual(claude.args.slice(0, 2), ["--model", "claude-opus-5-20260901"]);
      assert.match(claude.args[2] ?? "", sentences[purpose]);
      // Copilot may run dabbler's own commands and edit files without asking
      // a person, and is never offered a subagent.
      assert.deepEqual(copilot.args.slice(0, 9), [
        "--model",
        "gpt-5.6-luna",
        "--allow-tool",
        "shell(dabbler:*)",
        "--allow-tool",
        "write",
        "--excluded-tools",
        "task,list_agents,read_agent,write_agent,run_dynamic_workflow,dynamic_workflows_manage,search_code_subagent",
        "-i",
      ]);
      assert.match(copilot.args[9] ?? "", sentences[purpose]);
      // Codex's help was never read: no argv it may not take, and the sentence is typed.
      assert.deepEqual(codex.args, []);
      assert.match(codex.typed ?? "", sentences[purpose]);
      for (const line of [claude, copilot, codex]) {
        assert.equal(line.cwd, repoRoot);
        assert.deepEqual(line.env, { [ENGINE_PLACE_MARKER]: "1" });
      }
      assert.equal(claude.program, "claude");
      assert.equal(claude.typed, null);
      assert.match(copilot.title, purpose === "session" ? /^GitHub Copilot$/ : purpose === "consult" ? /^Consult — GitHub Copilot — csv-app \(session 7\)$/ : /^Mechanic — GitHub Copilot — csv-app$/);
    }
  });

  it("refuses a seat with no model, and passes no flag for the engine's default", () => {
    assert.match(String(launchLine({ purpose: "session", engine: "copilot", model: " ", repoRoot })), /needs a model/);
    const bare = launchLine({ purpose: "session", engine: "claude-code", model: "", repoRoot });
    if (typeof bare === "string") throw new Error(bare);
    assert.ok(!bare.args.includes("--model"));
    assert.match(String(launchLine({ purpose: "session", engine: "aider", model: "", repoRoot })), /no known CLI/);
  });

  it("refuses a model the engine's list does not name, naming the row, and an empty list refuses nothing", () => {
    const listed = ["claude-opus-5.5", "claude-fable-5.1"];
    const mechanic = launchLine({ purpose: "mechanic", engine: "copilot", model: "claude-fable-5-1", listed, modelRow: "mechanic", repoRoot });
    assert.equal(typeof mechanic, "string");
    assert.match(String(mechanic), /^Mechanic Model is set to 'claude-fable-5-1', which GitHub Copilot does not list\..*dabbler configure --mechanic-model.*Nothing was opened\.$/);
    for (const purpose of ["session", "consult"] as const) {
      assert.match(String(launchLine({ purpose, engine: "copilot", model: "claude-opus-5-5", listed, repoRoot })), /^Authoring Model is set to .*--authoring-model/);
    }
    assert.notEqual(typeof launchLine({ purpose: "mechanic", engine: "copilot", model: "claude-fable-5.1", listed, repoRoot }), "string");
    assert.notEqual(typeof launchLine({ purpose: "session", engine: "copilot", model: "claude-fable-5-1", listed: [], repoRoot }), "string");
  });
});

describe("the author's effort and context size", () => {
  const seat = { reasoning_efforts: ["low", "high"], context_sizes: ["default", "long_context"] };

  it("dialArgs spells each measured engine's own flags, and nothing for an engine with none", () => {
    const used = { effort: "high", contextSize: "long_context" };
    assert.deepEqual(dialArgs("claude-code", used), ["--effort", "high"]);
    assert.deepEqual(dialArgs("copilot", used), ["--reasoning-effort", "high", "--context", "long_context"]);
    assert.deepEqual(dialArgs("codex", used), []);
    assert.deepEqual(dialArgs("copilot", { effort: null }), []);
  });

  it("reaches the author's launch, by hand and unattended, and never a consult's or a Mechanic's", () => {
    const dials = { effort: "high", contextSize: "long_context" };
    const args = (purpose: (typeof LAUNCH_PURPOSES)[number], engine: string): string => {
      const line = launchLine({ purpose, engine, model: "m", dials, repoRoot: tempDir("dial-launch-") });
      if (typeof line === "string") throw new Error(line);
      return line.args.join(" ");
    };
    assert.match(args("session", "claude-code"), /^--model m --effort high /);
    assert.match(args("session", "copilot"), /^--model m --reasoning-effort high --context long_context /);
    for (const purpose of ["consult", "mechanic"] as const) assert.doesNotMatch(args(purpose, "copilot"), /high|long_context/);
    const shape = engineShape("claude-code", "m", dials);
    if (typeof shape === "string") throw new Error(shape);
    assert.match(shape.argv({ resumeId: null }, "p").join(" "), /--model m --effort high$/);
  });

  it("engineTakes says which engine is offered which choice", () => {
    assert.deepEqual(
      ["claude-code", "copilot", "codex", null].map((engine) => [engineTakes(engine, "effort"), engineTakes(engine, "contextSize")]),
      [[true, false], [true, true], [false, false], [false, false]],
    );
  });

  it("dialValues reads a seat's from the model, and says why where the list is silent", () => {
    assert.deepEqual(dialValues("copilot", "effort", seat), ["low", "high"]);
    assert.match(String(dialValues("copilot", "effort", null)), /discovery refresh/);
    assert.match(String(dialValues("copilot", "effort", { reasoning_efforts: [] })), /takes none/);
  });

  it("useDial leaves out what is not taken and keeps what was asked for", () => {
    assert.deepEqual(useDial("copilot", "effort", seat, "High"), { asked: "high", used: "high", leftOut: null });
    assert.deepEqual(useDial("copilot", "effort", seat, "max"), { asked: "max", used: null, leftOut: "it takes low, high" });
    assert.equal(useDial("claude-code", "contextSize", null, "long_context").used, null);
    assert.deepEqual(useDial("codex", "effort", null, null), { asked: null, used: null, leftOut: null });
  });

  it("dialCost speaks only beside a higher effort and the larger window", () => {
    assert.deepEqual(["low", "medium", "high"].map((level) => dialCost("effort", level) === null), [true, true, false]);
    assert.equal(dialCost("contextSize", "default"), null);
    assert.match(String(dialCost("contextSize", "long_context")), /cost more/);
  });
});

describe("what of an engine's stream a person is shown", () => {
  it("shows only the init system event of Claude's stream", () => {
    assert.equal(
      renderClaudeCodeEvent('{"type":"system","subtype":"init","model":"claude-haiku-4-5-20251001"}'),
      "engine session started (claude-haiku-4-5-20251001)",
    );
    assert.equal(renderClaudeCodeEvent('{"type":"system","subtype":"thinking_tokens"}'), null);
    assert.equal(
      renderClaudeCodeEvent(
        '{"type":"assistant","message":{"content":[{"type":"thinking","thinking":"hm"},{"type":"tool_use","name":"Bash","input":{"command":"ls"}},{"type":"text","text":"done"}]}}',
      ),
      'thinking: hm\ntool Bash  {"command":"ls"}\nengine: done',
    );
    assert.equal(
      renderClaudeCodeEvent('{"type":"result","subtype":"success","duration_ms":120,"total_cost_usd":0.0388}'),
      "result: success in 120 ms, $0.0388",
    );
    // A line that is not the protocol at all is still the engine talking.
    assert.equal(renderClaudeCodeEvent("not json"), "not json");
  });

  it("shows only a completed item of Codex's", () => {
    assert.equal(renderCodexEvent('{"type":"thread.started","thread_id":"t-1"}'), "engine session started (t-1)");
    assert.equal(renderCodexEvent('{"type":"item.started","item":{"type":"agent_message","text":"half"}}'), null);
    assert.equal(
      renderCodexEvent('{"type":"item.completed","item":{"type":"command_execution","command":"npm test","exit_code":0}}'),
      "tool command  npm test -> exit 0",
    );
    assert.equal(renderCodexEvent('{"type":"turn.completed","usage":{}}'), "result: turn completed");
  });

  it("leaves no escape behind in a coloured line it has to truncate", () => {
    // Session 61, watched in a real terminal: a green checkmark at the end
    // of a tool result left every line after it green. The result is quoted
    // at 120 characters, so the reset was cut away and the opener was not.
    const ESC = "\u001b";
    const line = renderClaudeCodeEvent(
      JSON.stringify({
        type: "user",
        message: {
          content: [
            {
              type: "tool_result",
              content: `${ESC}]0;vitest${ESC}\\${ESC}[32m✓ ${"tests passed ".repeat(20)}${ESC}[0m`,
            },
          ],
        },
      }),
    );
    assert.notEqual(line, null);
    assert.ok(!String(line).includes(ESC));
    // What the engine actually said survives, cut to the same length it
    // would have been cut to with the escapes still counted against it.
    assert.match(String(line), /✓ tests passed/);
    assert.ok(String(line).includes("  ← "));
  });
});

describe("driving a built-in engine", () => {
  it("speaks stream-json, resumes after the first, and ends the turn on an interrupt", async () => {
    const { engine, seenPath } = fakeClaude();
    if (typeof engine === "string") throw new Error(engine);
    try {
      const first: Emitted[] = [];
      const outcome = await engine.invoke(invocation({ first: true }, first));
      assert.deepEqual(outcome, {
        exitCode: 0,
        interrupted: false,
        sessionId: "conv-first",
        refusedModel: null,
        // The fake's result event carries no `modelUsage`, so the engine
        // said nothing about what ran -- which is recorded as nothing, and
        // never read as agreement.
        servedModel: null,
      });
      const seen = JSON.parse(readFileSync(seenPath, "utf8")) as { argv: string[]; prompt: string };
      assert.ok(!seen.argv.includes("--resume"));
      assert.match(seen.prompt, /^Read .*instruction\.json and do exactly/);
      // Every event is on the transcript; the display drops what is not
      // worth showing.
      assert.ok(first.some((entry) => entry.line.includes('"thinking_tokens"')));
      assert.equal(first.find((entry) => entry.line.includes('"thinking_tokens"'))?.display, null);
      assert.ok(first.some((entry) => entry.display === "engine session started (fake-model)"));
      assert.ok(first.some((entry) => entry.display === "engine: tick 1"));

      process.env["FAKE_TICKS"] = "forever";
      const controller = new AbortController();
      const second: Emitted[] = [];
      const started = Date.now();
      setTimeout(() => controller.abort("the plan changed"), 250);
      const ended = await engine.invoke(
        invocation(
          { first: false, invocation: 2, resumeId: "conv-first", signal: controller.signal },
          second,
        ),
      );
      assert.equal(ended.exitCode, 0);
      assert.equal(ended.interrupted, true);
      assert.ok(Date.now() - started < 5_000);
      assert.ok((JSON.parse(readFileSync(seenPath, "utf8")) as { argv: string[] }).argv.includes("--resume"));
      assert.ok(second.some((entry) => entry.display === "interrupt acknowledged"));
      assert.ok(
        second.some((entry) => entry.display === "result: error_during_execution in 5 ms, $0.0123"),
      );
    } finally {
      clearFakeEnv();
    }
  });

  it("tells a fresh conversation the prompt it is given, in place of the instruction sentence", async () => {
    const { engine, seenPath } = fakeClaude();
    if (typeof engine === "string") throw new Error(engine);
    try {
      await engine.invoke(invocation({ first: true, prompt: "Read the Mechanic brief and unblock the session." }, []));
      const seen = JSON.parse(readFileSync(seenPath, "utf8")) as { argv: string[]; prompt: string };
      assert.equal(seen.prompt, "Read the Mechanic brief and unblock the session.");
      assert.ok(!seen.argv.includes("--resume"));
    } finally {
      clearFakeEnv();
    }
  });

  it("reads a refused model off stderr, where the CLI exits 0 and says it went fine", async () => {
    // The whole of the defect, in one invocation. `claude` prints its marker
    // on STDERR, answers with an ordinary message, and exits 0 -- and its
    // own `result` event carries `subtype: "success"` beside `is_error`. A
    // driver reading exit status, or the protocol on stdout alone, sees a
    // run that went fine and carries on into a session authored by whatever
    // the CLI fell back to.
    process.env["FAKE_REFUSE"] = "claude-not-a-model";
    const { engine } = fakeClaude();
    process.env["FAKE_REFUSE"] = "claude-not-a-model";
    if (typeof engine === "string") throw new Error(engine);
    try {
      const lines: Emitted[] = [];
      const outcome = await engine.invoke(invocation({ first: true }, lines));
      assert.equal(outcome.exitCode, 0);
      assert.equal(outcome.refusedModel, "claude-not-a-model");
      // On the transcript as the engine's own words, prefixed as stderr.
      assert.ok(lines.some((entry) => entry.line.includes("[claude-code:unrecognized_model]")));
    } finally {
      clearFakeEnv();
    }
  });

  it("reads no refusal out of an ordinary run", () => {
    assert.equal(claudeCodeRefusedModel('{"type":"result","subtype":"success"}'), null);
    assert.equal(claudeCodeRefusedModel("stderr: something else entirely"), null);
    assert.equal(
      claudeCodeRefusedModel('[claude-code:unrecognized_model] {"model":"o-9","query_source":"sdk"}'),
      "o-9",
    );
    // The marker fired, so the refusal is real even where the id cannot be
    // read: answering null here would read "no model was named" as "nothing
    // was refused", which is the failure this reading exists to stop.
    assert.equal(
      claudeCodeRefusedModel("[claude-code:unrecognized_model] not json at all"),
      REFUSED_MODEL_UNNAMED,
    );
  });

  it("reads what answered off the result event, and the alias it resolved", () => {
    // Measured on Claude Code 2.1.269, 2026-09-12: asking for the alias
    // `haiku` came back keyed `claude-haiku-4-5-20251001` with
    // `canonicalModel: "claude-haiku-4-5"`. Both halves are recorded,
    // because the dated key is what ran and the canonical is what the CLI
    // resolved the alias TO.
    const answered = claudeCodeServedModel(
      JSON.stringify({
        type: "result",
        subtype: "success",
        modelUsage: {
          "claude-haiku-4-5-20251001": {
            outputTokens: 51,
            canonicalModel: "claude-haiku-4-5",
          },
        },
      }),
    );
    assert.equal(answered?.id, "claude-haiku-4-5-20251001");
    assert.equal(answered?.canonical, "claude-haiku-4-5");
    assert.deepEqual(answered?.named, ["claude-haiku-4-5-20251001"]);

    // A REFUSED model leaves modelUsage empty, and an empty one says nothing
    // -- there is no id there to read as agreement.
    assert.equal(
      claudeCodeServedModel('{"type":"result","subtype":"success","modelUsage":{}}'),
      null,
    );
    // Anything that is not the closing statement says nothing either.
    assert.equal(claudeCodeServedModel('{"type":"assistant"}'), null);

    // Several models -- a subagent adds a key -- and 'the model that ran'
    // has no single answer, so picking one would invent it out of a tie.
    const several = claudeCodeServedModel(
      JSON.stringify({
        type: "result",
        modelUsage: { "claude-opus-5": {}, "claude-haiku-4-5-20251001": {} },
      }),
    );
    assert.equal(several?.id, null);
    assert.equal(several?.named.length, 2);
  });

  it("asks the installed CLI whether it knows a model, and bills nothing doing it", async () => {
    // Measured 2026-09-12 on Claude Code 2.1.269: `claude -p --model <id>`
    // with no prompt validates the id against its own BUNDLED catalog,
    // complains on stderr, and then stops because it was given nothing to
    // do. Nothing is sent either way, so the known-model case is free -- and
    // this is the only moment a launch can still be stopped, because the CLI
    // exits 0 when it rejects a model and carries on with something else.
    const dir = tempDir("preflight-");
    const script = join(dir, "fake-claude.cjs");
    // A stand-in that behaves the way the real CLI was measured to:
    // complains on stderr about a model its catalog does not describe,
    // then stops because it was given nothing to do.
    writeFileSync(script, FAKE_CLAUDE_PREFLIGHT, "utf8");
    const asFake = (argv: readonly string[], options: Parameters<typeof spawnProgram>[1]) =>
      spawnProgram([NODE, script, ...argv.slice(1)], options);

    assert.equal(
      await preflightRefusedModel("claude-code", "unknown-to-this-build", asFake),
      "unknown-to-this-build",
    );
    // A model it knows says nothing, and saying nothing is not a refusal.
    assert.equal(await preflightRefusedModel("claude-code", "claude-opus-5", asFake), null);

    // **Null is "it did not refuse", and every way of not knowing is null.**
    // A CLI that is not installed, an engine with no pre-flight, an empty
    // model: none of them may stop an operator, because the launch is still
    // the authority and will say so itself.
    assert.equal(await preflightRefusedModel("copilot", "gpt-5-6-luna", asFake), null);
    assert.equal(await preflightRefusedModel("claude-code", "", asFake), null);
    assert.equal(
      await preflightRefusedModel("claude-code", "anything", () => {
        throw new Error("no such program");
      }),
      null,
    );
  });

  it("names the aliases its CLI always accepts, once, for both the floor and the grade", () => {
    // One statement of "what does `claude` always take". It is the floor a
    // pane offers where nothing can be enumerated AND the reason an alias
    // resolving to a dated canonical id is not a substitution, and two
    // copies of it is one copy too many.
    assert.deepEqual(engineAliases("claude-code"), ["opus", "sonnet", "haiku"]);
    assert.deepEqual(engineAliases("copilot"), []);
    assert.deepEqual(engineAliases(null), []);
  });

  it("gives the seat no second mechanism, because its exit code already says", () => {
    // An unknown `--model` is refused with exit 1, before any billed call.
    const seat = engineShape("copilot", "gpt-5-6-luna");
    if (typeof seat === "string") throw new Error(seat);
    assert.equal(
      seat.refusedModel('[claude-code:unrecognized_model] {"model":"o-9"}'),
      null,
    );
  });

  it("resumes the conversation the engine reported, not the newest in the directory", async () => {
    const { engine, seenPath } = fakeClaude();
    if (typeof engine === "string") throw new Error(engine);
    const argvOf = (): string[] =>
      (JSON.parse(readFileSync(seenPath, "utf8")) as { argv: string[] }).argv;
    try {
      // The first invocation opens a conversation and says which one.
      const opened = await engine.invoke(invocation({ first: true, resumeId: null }, []));
      assert.equal(opened.sessionId, "conv-first");
      assert.ok(!argvOf().includes("--resume"));

      // Session 60's incident: somebody opens a newer conversation in the
      // same working directory. The driver holds an id, so the second
      // invocation names that one -- the newer one is not picked up, and
      // there is no `--continue` left to pick it up with.
      process.env["FAKE_SESSION_ID"] = "conv-newer-interactive";
      const resumed = await engine.invoke(
        invocation({ first: false, invocation: 2, resumeId: opened.sessionId ?? null }, []),
      );
      const argv = argvOf();
      assert.equal(argv[argv.indexOf("--resume") + 1], "conv-first");
      assert.ok(!argv.includes("--continue"));
      assert.ok(!argv.includes("conv-newer-interactive"));
      assert.equal(resumed.exitCode, 0);
    } finally {
      clearFakeEnv();
    }
  });

  it("starts every engine with the marker that tells it from a person, and the router reads that marker", async () => {
    // A vendor's own variable is a reading of one version, and Codex's has
    // never been read at all. An engine the framework starts says what it is
    // whatever the vendor calls its variables, inside the editor or out of it.
    const dir = tempDir("engine-");
    const script = join(dir, "engine.cjs");
    writeFileSync(script, `process.stdout.write(\`marker \${process.env[${JSON.stringify(ENGINE_PLACE_MARKER)}]}\\n\`);\n`, "utf8");
    const emitted: Emitted[] = [];
    const outcome = await commandEngine([NODE, script, "{instruction}"]).invoke(invocation({}, emitted));
    assert.equal(outcome.exitCode, 0);
    assert.ok(emitted.some((entry) => entry.line === "marker 1"), JSON.stringify(emitted));
    assert.ok(ENGINE_MARKERS.includes(ENGINE_PLACE_MARKER));
    assert.equal(callerIsEngine({ [ENGINE_PLACE_MARKER]: "1" }), true);
  });

  it("ends a command engine's whole tree, the tool it was running included", async () => {
    const dir = tempDir("engine-");
    const tool = join(dir, "tool.cjs");
    writeFileSync(tool, "setTimeout(() => {}, 60_000);\n", "utf8");
    // The engine starts a long-running tool and prints its pid, the way a
    // CLI mid-step has a shell command in flight.
    const script = join(dir, "engine.cjs");
    writeFileSync(
      script,
      "const { spawn } = require('node:child_process');\n" +
        `const child = spawn(process.execPath, [${JSON.stringify(tool)}], { stdio: 'ignore' });\n` +
        "process.stdout.write(`tool ${child.pid}\\n`);\n" +
        "setTimeout(() => {}, 60_000);\n",
      "utf8",
    );
    const controller = new AbortController();
    const emitted: Emitted[] = [];
    const started = Date.now();
    const pending = commandEngine([NODE, script, "{instruction}"]).invoke(
      invocation({ signal: controller.signal }, emitted),
    );
    const toolPid = await new Promise<number>((resolve) => {
      const look = setInterval(() => {
        const line = emitted.find((entry) => entry.line.startsWith("tool "));
        if (line) {
          clearInterval(look);
          resolve(Number(line.line.slice(5)));
        }
      }, 20);
    });
    controller.abort("stop");
    const outcome = await pending;
    assert.equal(outcome.interrupted, true);
    assert.ok(Date.now() - started < 10_000);
    // The grandchild is gone too: signalling it is refused.
    await new Promise((resolve) => setTimeout(resolve, 300));
    assert.throws(() => process.kill(toolPid, 0));
  });
});

describe("what the command line refuses", () => {
  it("refuses an engine with no command, a seat with no model, and a mode it has not", async () => {
    const sessionsDir = tempDir("engine-");
    const usage = async (...args: string[]) =>
      capture(() => sessionVerb(["drive", "--sessions-dir", sessionsDir, ...args]));

    const aider = await usage("--engine", "aider");
    assert.equal(aider.value, EXIT_USAGE);
    assert.match(aider.stderr, /no built-in command for 'aider'; pass --engine-argv/);

    // A retired engine is told it is retired, not how to launch it anyway.
    const gemini = await usage("--engine", "gemini");
    assert.equal(gemini.value, EXIT_USAGE);
    assert.match(gemini.stderr, /Gemini CLI is no longer a supported engine/);
    assert.doesNotMatch(gemini.stderr, /--engine-argv/);

    const seat = await usage("--engine", "copilot");
    assert.equal(seat.value, EXIT_USAGE);
    assert.match(seat.stderr, /--model/);

    const loud = await usage("--engine", "claude-code", "--show-engine", "loud");
    assert.equal(loud.value, EXIT_USAGE);
    assert.match(loud.stderr, /invalid choice: 'loud'/);
  });
});

describe("which engine this machine leaves to choose", () => {
  it("chooses the only CLI on PATH and says why, and chooses nothing when there are two", () => {
    // Both spellings, so the lookup finds one on either platform: the bare
    // name on POSIX, the PATHEXT member on Windows. Nothing is executed --
    // the reading is a lookup, which is what keeps opening a pane free.
    const bin = tempDir("engines-path-");
    seed(bin, { claude: "#!/bin/sh\n", "claude.cmd": "@echo off\n" });
    const env = { PATH: bin, PATHEXT: ".COM;.EXE;.BAT;.CMD" };

    const alone = installedEngines(env);
    assert.equal(alone.chosen, "claude-code");
    assert.match(alone.reason, /only engine CLI on PATH/);
    assert.equal(alone.engines.find((entry) => entry.engine === "codex")?.path, null);

    seed(bin, { copilot: "#!/bin/sh\n", "copilot.cmd": "@echo off\n" });
    const two = installedEngines(env);
    assert.equal(two.chosen, null);
    // Nothing is chosen, and the sentence still says why -- a default an
    // operator cannot see the reason for is a thing that happened to them.
    assert.match(two.reason, /choice rather than a default/);

    assert.equal(installedEngines({ PATH: tempDir("engines-empty-") }).chosen, null);
  });

  it(
    "reports the file that answered, and flags a copilot.cmd as the npm shim",
    { skip: process.platform !== "win32" && "a .cmd shim exists only where PATHEXT does" },
    () => {
      const env = { PATHEXT: ".COM;.EXE;.BAT;.CMD" };
      const npm = tempDir("engines-shim-");
      seed(npm, { "copilot.cmd": "@echo off\n" });
      const shimmed = installedEngines({ ...env, PATH: npm }).engines.find((e) => e.engine === "copilot");
      assert.match(String(shimmed?.path), /copilot\.cmd$/i);
      assert.equal(shimmed?.shim, true);

      const winget = tempDir("engines-exe-");
      seed(winget, { "copilot.exe": "" });
      const native = installedEngines({ ...env, PATH: winget }).engines.find((e) => e.engine === "copilot");
      assert.match(String(native?.path), /copilot\.exe$/i);
      assert.equal(native?.shim, false);
    },
  );

  it(
    "passes over VS Code's Copilot launcher: alone it offers no Copilot, and ahead of the npm shim it hides nothing",
    { skip: process.platform !== "win32" && "a .cmd shim exists only where PATHEXT does" },
    () => {
      // Issue 29: the launcher exists where the CLI is not installed, and
      // ahead of the npm copilot.cmd it hid the shim warning.
      const env = { PATHEXT: ".COM;.EXE;.BAT;.CMD" };
      const launcher = join(tempDir("engines-launcher-"), "bin", "copilot-shim");
      mkdirSync(launcher, { recursive: true });
      seed(launcher, { "copilot.exe": "", copilot: "#!/bin/sh\n" });
      const alone = installedEngines({ ...env, PATH: launcher }).engines.find((e) => e.engine === "copilot");
      assert.equal(alone?.path, null);

      const npm = tempDir("engines-npm-");
      seed(npm, { "copilot.cmd": "@echo off\n" });
      const behind = installedEngines({ ...env, PATH: [launcher, npm].join(delimiter) }).engines.find(
        (e) => e.engine === "copilot",
      );
      assert.match(String(behind?.path), /copilot\.cmd$/i);
      assert.equal(behind?.shim, true);
    },
  );
});
