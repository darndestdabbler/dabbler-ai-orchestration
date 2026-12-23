// How `dabbler session drive` reaches an engine.
//
// The loop in `drive.ts` asks for one thing at a time and judges the answer;
// this module is the other half of that exchange -- the process that is
// spawned to read the instruction. One interface, `Engine.invoke`, and four
// adapters behind it: the three CLIs the lifecycle registers (Claude Code,
// the Copilot CLI, Codex) with their argv shapes measured against the
// installed programs, and `commandEngine`, an argv the operator supplies
// for anything else.
//
// Three rules, each bought by the driver spike. The prompt on the command
// line is one sentence and the instruction travels by file, so the argv
// stays short of every ceiling. A program is reached through
// `checks.spawnProgram` -- an executable with no shell, a `.cmd` shim
// through `cmd.exe` with every argument quoted -- because a shell's unquoted
// join shattered the first Copilot prompt into its words. And what the
// engine prints is recorded line by line (stderr prefixed, line endings
// normalised) whether or not it is shown: the transcript is the record,
// and a knob about what a person sees must not change it.
//
// An invocation ends one of three ways: the engine exits, the engine cannot
// be run, or the driver ends it -- an interrupt, delivered through the
// invocation's `signal`. An adapter honours the abort with the CLI's own
// interrupt where it has one (Claude Code's stream-json control message,
// measured to end the turn and keep the process and its context) and with
// a tree kill where it has none; the driver then re-invokes into the same
// conversation and says why. The driver never knows which.
//
// A conversation is resumed BY ITS ID. The engine reports one while it runs
// (`session_id`, `thread_id`), the outcome hands it back, the driver keeps
// it on `run.json`, and the next invocation names it. Resuming by recency
// -- `--continue`, `resume --last` -- is what session 60 did, and what it
// resumed was an interactive session somebody had opened in the same
// working directory since. The Copilot seat still does it, because it
// reports no id and nothing else has been measured; that is said where the
// shape is, not hidden.

import type { ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { basename, delimiter, join, relative } from "node:path";

import { isEditorLauncherFolder, spawnProgram, terminateTree } from "./checks.ts";
import { normalizeModelToken } from "./contracts/models.ts";
import type { DriverInstruction } from "./generated/index.ts";
import { AUTHOR_DIALS, type AuthorDial } from "./settings.ts";

export { AUTHOR_DIALS, type AuthorDial };

// --- The interface -----------------------------------------------------------

export interface EngineInvocation {
  readonly instruction: DriverInstruction;
  /** Absolute path of `instruction.json`, which the engine reads. */
  readonly instructionPath: string;
  readonly repoRoot: string;
  readonly sessionsDir: string;
  readonly sessionNumber: number;
  /** 1-based, and cumulative across re-runs of the same session. */
  readonly invocation: number;
  /**
   * The first invocation of this session. An engine with a session store
   * of its own starts a session here and continues it on every later one,
   * so one context carries the whole run.
   */
  readonly first: boolean;
  /**
   * The engine's own conversation, by the id it reported on its first
   * invocation, or null when there is none to resume. An adapter NAMES it;
   * nothing here asks for the most recent conversation in this directory,
   * because the most recent one can be somebody else's.
   */
  readonly resumeId: string | null;
  /**
   * What the engine is told in place of `enginePrompt(instructionPath)`: a
   * fresh conversation brought in for something other than answering the
   * instruction -- the Mechanic, briefed on a stop.
   */
  readonly prompt?: string;
  /** Aborted by the driver to end the invocation; the reason is the interrupt's. */
  readonly signal: AbortSignal;
  /**
   * One line of the engine's output. `line` is appended to the transcript
   * verbatim; `display` is what a person sees when the engine's output is
   * streamed -- the line itself when omitted, nothing when null.
   */
  readonly emit: (line: string, display?: string | null) => void;
}

export interface EngineOutcome {
  readonly exitCode: number | null;
  /**
   * The conversation id the engine reported while it ran, for the next
   * invocation to name. Null for an engine that reports none.
   */
  readonly sessionId?: string | null;
  /** Set when the engine could not be run at all, as opposed to ran and failed. */
  readonly error?: string | null;
  /**
   * The model the engine REFUSED, where it said so, or null.
   *
   * A separate field from `error`, and from the exit code, because it is a
   * separate fact: the CLI ran, answered, and did no work. `claude` exits 0
   * when it rejects a `--model` (measured on Claude Code 2.1.269,
   * 2026-09-12), so an invocation that read the exit status alone would
   * carry on into a session authored by whatever the CLI fell back to --
   * which is a session running on a model the operator did not choose and
   * the record does not name.
   */
  readonly refusedModel?: string | null;
  /**
   * What the engine said actually answered, or null where it said nothing.
   *
   * Null is *the engine did not say*, and is never read as agreement: a seat
   * that reports no conversation id leaves its own echo in a file nothing
   * here can tie to this invocation, and an absent statement and a statement
   * that the model was honoured are different facts.
   */
  readonly servedModel?: ServedModel | null;
  /** The driver ended the invocation through `signal`. */
  readonly interrupted?: boolean;
}

/** One engine, reached one way. */
export interface Engine {
  readonly name: string;
  /**
   * False for an engine the framework does not pay for, because its answers
   * come from a CLI the person runs. `driver.max_invocations` bounds what the
   * framework spends invoking an engine, so such an engine is not held to it.
   */
  readonly metered?: boolean;
  invoke(invocation: EngineInvocation): Promise<EngineOutcome>;
}

export const INSTRUCTION_PLACEHOLDER = "{instruction}";
export const INSTRUCTION_ENV_VAR = "DABBLER_DRIVER_INSTRUCTION";

// --- The mailbox -----------------------------------------------------------------

/** How often the mailbox looks for the report: a local file read, no model called. */
export const MAILBOX_POLL_MS = 1000;

/**
 * The AI answering from its own CLI, where a background `dabbler session
 * wait` printed the instruction. Nothing is spawned: the invocation is the
 * wait for the instruction's answer to be written, and it ends when it is or
 * when the driver aborts it.
 *
 * `answered` says whether the invocation's instruction has its answer on disk;
 * it is passed in so this module stays ignorant of where the driver keeps its
 * files, and of which file answers which kind of instruction.
 */
export function mailboxEngine(
  answered: (invocation: EngineInvocation) => boolean,
  pollMs: number = MAILBOX_POLL_MS,
): Engine {
  return {
    // The pull's own engine name on `run.json`: both mean the person's CLI
    // answers, so a run can move between `next` and the mailbox without a
    // resume being refused for naming a different engine.
    name: "cli",
    metered: false,
    invoke(invocation) {
      return new Promise((settle) => {
        // Held in an object: the first look can finish before the timer exists.
        const polling: { timer?: ReturnType<typeof setInterval> } = {};
        const finish = (outcome: EngineOutcome): void => {
          if (polling.timer !== undefined) clearInterval(polling.timer);
          invocation.signal.removeEventListener("abort", onAbort);
          settle(outcome);
        };
        const onAbort = (): void => finish({ exitCode: null, interrupted: true });
        const look = (): boolean => {
          if (!answered(invocation)) return false;
          finish({ exitCode: 0 });
          return true;
        };
        if (invocation.signal.aborted) {
          onAbort();
          return;
        }
        invocation.signal.addEventListener("abort", onAbort, { once: true });
        if (look()) return;
        polling.timer = setInterval(look, pollMs);
      });
    },
  };
}

export { DEFAULT_ENGINE_OUTPUT, ENGINE_OUTPUT_MODES, type EngineOutput } from "./config.ts";

/** The engines `session start` registers that have a built-in argv here. */
export const BUILT_IN_ENGINES = ["claude-code", "copilot", "codex"] as const;

/** Why `gemini` is refused wherever an engine is named to run a session. */
export const GEMINI_RETIRED =
  "Gemini CLI is no longer a supported engine: start the session with claude-code or copilot " +
  "(codex has a launch too); Google models still review the work over the direct API.";

/**
 * The program each built-in engine is launched as.
 *
 * One statement, read by `engineShape` for the argv and by
 * `installedEngines` for the lookup. Two copies of "which program is Claude
 * Code" is how a vendor's rename comes to be made in one of them.
 */
const ENGINE_PROGRAM = {
  "claude-code": "claude",
  copilot: "copilot",
  codex: "codex",
} as const;

/** The program that engine is launched as, or null for one with no built-in shape. */
export function engineProgram(engine: string): string | null {
  return (ENGINE_PROGRAM as Record<string, string | undefined>)[engine] ?? null;
}

// --- The interactive launch --------------------------------------------------

/**
 * How each engine's own CLI is opened for a PERSON to talk to, beside the
 * unattended shape `engineShape` gives the driver.
 *
 * Measured against the installed CLIs' own `--help`, not assumed:
 *
 * - `claude`: `Usage: claude [options] [command] [prompt]`, interactive by
 *   default. The positional IS the opening prompt, so it goes in argv -- and
 *   last, because anything after a positional is read as part of it.
 * - `copilot`: no positional, but `-i, --interactive <prompt>` is "Start
 *   interactive mode and automatically execute this prompt" (1.0.83,
 *   2026-09-15). `-p` is the non-interactive one and is not what this wants.
 * - `codex`: its help has never been read here. It opens with no prompt and
 *   no model flag, and the sentence is typed for the person's Enter: an argv
 *   a CLI does not take is a launch that fails in front of the person.
 *
 * `--model` was measured on 2026-09-12: `claude --model` accepted 14 of 14
 * ids offered, and `copilot --model` refuses an unknown id with exit 1
 * before any billed call. A seat needs one: Copilot without it runs `auto`
 * while the ledger records whatever the person named.
 */
const ENGINE_LAUNCH: Readonly<
  Record<
    string,
    {
      readonly label: string;
      readonly promptArgs: ((sentence: string) => string[]) | null;
      readonly modelFlag: string | null;
      readonly modelRequired: boolean;
      /**
       * What the CLI is told about its tools: which it may run without
       * asking a person, and which the model is never offered.
       */
      readonly toolArgs: readonly string[];
      /**
       * True for a seat: its CLI takes exactly the ids its own list spells,
       * and refuses another spelling of the same model.
       */
      readonly takesOnlyListedIds?: boolean;
    }
  >
> = {
  "claude-code": { label: "Claude Code", promptArgs: (sentence) => [sentence], modelFlag: "--model", modelRequired: false, toolArgs: [] },
  copilot: {
    label: "GitHub Copilot",
    promptArgs: (sentence) => ["-i", sentence],
    modelFlag: "--model",
    modelRequired: true,
    // Every instruction is answered by a `dabbler` command. Without this
    // the first one waits on a person's approval in a tab that may be
    // behind another window, before the framework has said anything. A file
    // edit is not asked about either: a session's work is edits, and a
    // prompt before each one is a person kept at the keyboard. Any other
    // shell command is still asked about, and Copilot's own "don't ask
    // again in this repo" answers it once.
    //
    // The author is never offered a subagent: the session's work is done in
    // the conversation the framework is talking to. These are every tool
    // Copilot CLI 1.0.124 offers that starts, steers or reads one, as the
    // seat listed them on 2026-12-16; a comma-joined value is what the CLI
    // splits. A shell command run in the background is not a subagent and
    // stays offered.
    toolArgs: [
      "--allow-tool",
      "shell(dabbler:*)",
      "--allow-tool",
      "write",
      "--excluded-tools",
      "task,list_agents,read_agent,write_agent,run_dynamic_workflow,dynamic_workflows_manage,search_code_subagent",
    ],
    // Measured 2026-12-09: the seat lists `claude-fable-5.1`, and
    // `copilot --model claude-fable-5-1` was refused as not available.
    takesOnlyListedIds: true,
  },
  codex: { label: "Codex", promptArgs: null, modelFlag: null, modelRequired: false, toolArgs: [] },
};

/**
 * Whether `engine`'s CLI takes `model`, judged by the list read for it.
 *
 * An empty list knows nothing and refuses nothing. A seat takes exactly the
 * ids it lists; any other engine's list is a suggestion, and a spelling of
 * a listed model -- a date suffix, a dot for a dash -- is that model.
 */
export function engineListsModel(engine: string | null, listed: readonly string[], model: string): boolean {
  const wanted = model.trim();
  if (listed.length === 0) return true;
  if (engine !== null && ENGINE_LAUNCH[engine]?.takesOnlyListedIds === true) {
    return listed.some((id) => id.trim() === wanted);
  }
  const token = normalizeModelToken(wanted);
  return listed.some((id) => normalizeModelToken(id) === token);
}

// --- The author's effort and context size -----------------------------------

/** What each is called in a sentence. */
export const DIAL_WORDS: Readonly<Record<AuthorDial, string>> = { effort: "effort", contextSize: "context size" };

/** Said in the record and on the opening line where nothing was passed, so the value used is not known. */
export const ENGINE_DEFAULT = "engine default";

/** What one model takes, as the seat's list says it; absent where no list has said. */
export interface ModelDials {
  readonly reasoning_efforts?: readonly string[];
  readonly context_sizes?: readonly string[];
}

/**
 * How each engine's launch takes each one, as measured on 2026-12-23.
 *
 * - Claude Code 2.1.357: `--effort` takes the five levels below. An unknown
 *   one is a warning and the default effort; a level the model lacks runs as
 *   the nearest it has below. It has no context option: its current models run
 *   with the 1M window already, and Opus 4.6 and Sonnet 4.6 reach it by an id
 *   ending `[1m]`, which is a choice of model.
 * - Copilot CLI 1.0.129: `--reasoning-effort` and `--context`. Which values
 *   a model takes is the model's own, and its seat lists them.
 * - Codex was not installed where this was measured, so neither is known.
 *
 * `values` null means the model's own list decides.
 */
const ENGINE_DIALS: Readonly<
  Record<string, Readonly<Record<AuthorDial, { readonly flag: string; readonly values: readonly string[] | null } | string>>>
> = {
  "claude-code": {
    effort: { flag: "--effort", values: ["low", "medium", "high", "xhigh", "max"] },
    contextSize: "Claude Code has no option for it: the model it runs on decides the window",
  },
  copilot: {
    effort: { flag: "--reasoning-effort", values: null },
    contextSize: { flag: "--context", values: null },
  },
  codex: {
    effort: "how Codex takes one has not been measured",
    contextSize: "how Codex takes one has not been measured",
  },
};

/** Whether `engine`'s launch has a way to take `dial` at all. One that has none is not offered the choice. */
export function engineTakes(engine: string | null, dial: AuthorDial): boolean {
  return engine !== null && typeof (ENGINE_DIALS[engine]?.[dial] ?? "") !== "string";
}

/** The values `engine` takes on this model, or the reason none can be named. */
export function dialValues(engine: string | null, dial: AuthorDial, model: ModelDials | null): readonly string[] | string {
  const taken = engine === null ? undefined : ENGINE_DIALS[engine]?.[dial];
  if (taken === undefined) return "how this engine takes one has not been measured";
  if (typeof taken === "string") return taken;
  if (taken.values !== null) return taken.values;
  const listed = dial === "effort" ? model?.reasoning_efforts : model?.context_sizes;
  if (listed === undefined) {
    return "this machine's list does not say what the model takes (`dabbler discovery refresh` reads it, free)";
  }
  return listed.length === 0 ? "the model takes none" : listed;
}

/** What was asked for and what the launch uses. `used` null is the engine's own default. */
export interface DialUse {
  readonly asked: string | null;
  readonly used: string | null;
  /** Why what was asked for is not used, or null. */
  readonly leftOut: string | null;
}

/** What a launch does with one choice. A value it cannot take is left out, and nothing is ever refused over one. */
export function useDial(engine: string | null, dial: AuthorDial, model: ModelDials | null, asked: string | null): DialUse {
  const wanted = (asked ?? "").trim().toLowerCase();
  if (wanted === "") return { asked: null, used: null, leftOut: null };
  const values = dialValues(engine, dial, model);
  if (typeof values === "string") return { asked: wanted, used: null, leftOut: values };
  return values.includes(wanted)
    ? { asked: wanted, used: wanted, leftOut: null }
    : { asked: wanted, used: null, leftOut: `it takes ${values.join(", ")}` };
}

/** The values a launch passes; null or absent is the engine's own default. */
export type DialsInUse = Readonly<Partial<Record<AuthorDial, string | null>>>;

/** The launch arguments for the values in use. */
export function dialArgs(engine: string, used: DialsInUse): string[] {
  return AUTHOR_DIALS.flatMap((dial) => {
    const taken = ENGINE_DIALS[engine]?.[dial];
    const value = used[dial];
    return taken === undefined || typeof taken === "string" || !value ? [] : [taken.flag, value];
  });
}

/** What a higher effort or the larger window costs, or null for a value that costs no more than the usual. */
export function dialCost(dial: AuthorDial, value: string): string | null {
  const more = dial === "effort" ? ["high", "xhigh", "max"].includes(value) : value === "long_context";
  return more ? "turns take longer and cost more" : null;
}

/** What an engine's CLI is opened for: a session's author, a consult, or a Mechanic. */
export const LAUNCH_PURPOSES = ["session", "consult", "mechanic"] as const;
export type LaunchPurpose = (typeof LAUNCH_PURPOSES)[number];

export interface LaunchRequest {
  readonly purpose: LaunchPurpose;
  readonly engine: string;
  /** The id the person chose, spelled as they chose it; empty for the engine's default. */
  readonly model: string;
  /**
   * The ids the engine's list names, read for it; empty or absent where the
   * list is unread or is the alias floor, which refuses nothing.
   */
  readonly listed?: readonly string[];
  /** The row `model` was chosen on, which a refusal names: the Mechanic Model's, or the Authoring Model's. */
  readonly modelRow?: "authoring" | "mechanic";
  /** The effort and context size in use, for a session's author; a consult's or a Mechanic's launch carries neither. */
  readonly dials?: DialsInUse;
  /** The session a consult is about, when it is about one. */
  readonly session?: number;
  readonly repoRoot: string;
  /** The sessions root; `docs/sessions` under the repository when absent. */
  readonly sessionsDir?: string;
  /** How the repository is named in a title; the root folder's name when absent. */
  readonly repositoryLabel?: string;
}

/** What to start: one CLI, interactively, in one repository. Nothing is started here. */
export interface EngineLaunch {
  readonly program: string;
  readonly args: readonly string[];
  readonly cwd: string;
  /** Added to the environment the program inherits. */
  readonly env: Readonly<Record<string, string>>;
  readonly title: string;
  /**
   * Typed at the CLI's prompt and NOT sent, for a CLI whose argv has no slot
   * for the sentence: the person presses Enter. Null where the argv carries it.
   */
  readonly typed: string | null;
}

/**
 * The opening sentence for a session's author.
 *
 * Start has already registered the session, so the sentence carries no
 * identity and asks for no `start`. It asks for one `next`, and never for
 * another: each `answer_command` chains, so an AI that answers has asked.
 * The answer runs in the background so the chat stays free for the person.
 * The sessions root is repository-relative because the CLI opens at the
 * repository root.
 */
export function openingSentence(sessionsRel = "docs/sessions"): string {
  return (
    `Run \`dabbler session next --sessions-dir ${sessionsRel}\` once. Do what the instruction's \`ask\` says, then start ` +
    "its `answer_command` as a background command, so this chat stays free: what it prints when it exits is " +
    "your next instruction. Stop when one says `done`."
  );
}

/**
 * What an AI opened to consult is asked first: read the brief, then the
 * person. It names no waiter, because a consult drives nothing.
 */
export function consultSentence(sessionsRel = "docs/sessions", session?: number): string {
  const about = session === undefined ? "" : ` --session ${session}`;
  return (
    `Run \`dabbler consult --sessions-dir ${sessionsRel}${about}\` and read what it prints before anything else. ` +
    "Then ask me what I need."
  );
}

/** A Mechanic is briefed with `dabbler consult --mechanic`, in a CLI of its own. */
export function mechanicSentence(sessionsRel = "docs/sessions"): string {
  return `Run \`dabbler consult --sessions-dir ${sessionsRel} --mechanic\` and do what the brief it prints says.`;
}

/**
 * The launch line for an engine's own CLI, or the refusal when there is none.
 *
 * The model is passed spelled as it was chosen, NOT normalised: dropping a
 * date suffix would answer with a model nobody named, and the CLI is the
 * authority on whether it knows the id.
 */
export function launchLine(request: LaunchRequest): EngineLaunch | string {
  const cli = ENGINE_LAUNCH[request.engine];
  const program = engineProgram(request.engine);
  if (cli === undefined || program === null) {
    return `${request.engine} has no known CLI to open; nothing was launched.`;
  }
  const wanted = request.model.trim();
  if (cli.modelRequired && wanted === "") return `${cli.label} is a seat and needs a model; nothing was launched.`;
  // Refused here rather than by the CLI in front of the person, in a tab
  // that then has to be told the model and the opening sentence again.
  if (wanted !== "" && !engineListsModel(request.engine, request.listed ?? [], wanted)) {
    const [row, flag] =
      request.modelRow === "mechanic" ? ["Mechanic Model", "--mechanic-model"] : ["Authoring Model", "--authoring-model"];
    return (
      `${row} is set to '${wanted}', which ${cli.label} does not list. ` +
      `\`dabbler configure ${flag} <id>\` changes it, and \`dabbler configuration options\` lists what ` +
      "this machine may choose. Nothing was opened."
    );
  }
  const sessionsRel =
    request.sessionsDir === undefined
      ? "docs/sessions"
      : relative(request.repoRoot, request.sessionsDir).split("\\").join("/");
  const repository = request.repositoryLabel ?? basename(request.repoRoot);
  const sentence =
    request.purpose === "session"
      ? openingSentence(sessionsRel)
      : request.purpose === "consult"
        ? consultSentence(sessionsRel, request.session)
        : mechanicSentence(sessionsRel);
  const title =
    request.purpose === "session"
      ? cli.label
      : request.purpose === "consult"
        ? `Consult — ${cli.label} — ${repository}${request.session === undefined ? "" : ` (session ${request.session})`}`
        : `Mechanic — ${cli.label} — ${repository}`;
  const modelArgs = cli.modelFlag !== null && wanted !== "" ? [cli.modelFlag, wanted] : [];
  return {
    program,
    args: [
      ...modelArgs,
      ...(request.purpose === "session" ? dialArgs(request.engine, request.dials ?? {}) : []),
      ...cli.toolArgs,
       ...(cli.promptArgs !== null ? cli.promptArgs(sentence) : [])],
    cwd: request.repoRoot,
    // Inherited by every command the AI spawns, so the router tells an
    // engine from a person whichever engine this is.
    env: { [ENGINE_PLACE_MARKER]: "1" },
    title,
    typed: cli.promptArgs !== null ? null : sentence,
  };
}

/** One engine's CLI, and where this machine has it. */
export interface EngineInstallation {
  readonly engine: string;
  readonly program: string;
  /** Where it was found on PATH; null when it was not found at all. */
  readonly path: string | null;
  /**
   * True where the copilot that answered is the npm package's `copilot.cmd`
   * shim rather than WinGet's `copilot.exe`. `cmd.exe` cuts a prompt at its
   * first newline, and the first anyone learned of it was a seat that
   * answered nothing.
   */
  readonly shim: boolean;
}

/**
 * What this machine has, and what that decides.
 *
 * `chosen` is an engine only where the machine leaves no choice to make --
 * exactly one CLI installed. `reason` is filled in every case, including
 * that one: a default an operator cannot see the reason for is a thing that
 * happened to them, and the sentence is the difference.
 */
export interface EngineReading {
  readonly engines: readonly EngineInstallation[];
  readonly chosen: string | null;
  readonly reason: string;
}

/**
 * The first `program` on PATH, or null.
 *
 * A LOOKUP and never a spawn: this answers a surface that repaints whenever
 * a declaration moves, and running three CLIs to draw a row would put a
 * process launch behind opening a pane. What it establishes is therefore
 * narrower than "it runs", and that is the honest claim -- a name on PATH.
 */
function lookupOnPath(
  program: string,
  env: Readonly<Record<string, string | undefined>>,
): string | null {
  const search = (env["PATH"] ?? env["Path"] ?? "")
    .split(delimiter)
    .filter((directory) => directory !== "" && !isEditorLauncherFolder(directory));
  // On Windows a bare name is not executable: what makes `claude` runnable
  // is `claude.cmd` (or another PATHEXT member), and a lookup that ignored
  // that would report every engine missing on the platform this framework
  // is developed on.
  const extensions =
    process.platform === "win32"
      ? (env["PATHEXT"] ?? ".COM;.EXE;.BAT;.CMD").split(";").filter(Boolean)
      : [""];
  for (const directory of search) {
    for (const extension of extensions) {
      const candidate = join(directory, `${program}${extension}`);
      if (existsSync(candidate)) return candidate;
    }
  }
  return null;
}

/**
 * Which engine CLIs this machine has, and the one that follows from it.
 *
 * `env` is a parameter rather than a read of `process.env` so that what the
 * reading says is a function of the PATH it was handed, and not of whichever
 * CLIs the machine running the suite happens to have installed.
 */
export function installedEngines(
  env: Readonly<Record<string, string | undefined>> = process.env,
): EngineReading {
  const engines: EngineInstallation[] = BUILT_IN_ENGINES.map((engine) => {
    const program = ENGINE_PROGRAM[engine];
    const path = lookupOnPath(program, env);
    return { engine, program, path, shim: engine === "copilot" && path !== null && /\.cmd$/i.test(path) };
  });
  const present = engines.filter((entry) => entry.path !== null);
  const quoted = present.map((entry) => `\`${entry.program}\``);
  const names =
    quoted.length < 2
      ? quoted.join("")
      : `${quoted.slice(0, -1).join(", ")} and ${quoted[quoted.length - 1]}`;
  if (present.length === 1) {
    const only = present[0] as EngineInstallation;
    return {
      engines,
      chosen: only.engine,
      reason:
        `${names} is the only engine CLI on PATH, so it is the engine the ` +
        "next session is offered. Install another and this becomes a choice.",
    };
  }
  return {
    engines,
    chosen: null,
    reason:
      present.length === 0
        ? "No engine CLI is on PATH, so nothing is chosen here. Install one, " +
          "or name the engine yourself at `session start`."
        : `${names} are on PATH, so which one runs a session is a choice ` +
          "rather than a default, and nothing is chosen for you.",
  };
}

/**
 * The one sentence on the command line; everything else is in the file.
 *
 * "Run", not "answer with": walked with Haiku, "answer with the command"
 * ended two turns in a row with the command printed as the reply and never
 * executed, and the driver refused both for want of an answer. A less
 * capable engine reads the sentence literally, which is the engine this
 * loop exists for.
 */
export function enginePrompt(instructionPath: string): string {
  return (
    `Read ${instructionPath} and do exactly what its "ask" says, then RUN the shell ` +
    'command it names as "answer_command" -- running it is the answer; printing it ' +
    "is not -- and stop."
  );
}

// --- The shapes --------------------------------------------------------------

/**
 * Which conversation this invocation continues.
 *
 * `first` is deliberately not here. It was, and it was what a shape reached
 * for to decide "continue whatever ran last" -- which is the one thing no
 * shape may do. A conversation is continued by naming it, and an adapter
 * with no id to name starts a fresh one.
 */
export interface ArgvContext {
  /** The id the engine reported earlier, or null: start a fresh conversation. */
  readonly resumeId: string | null;
}

/** How a CLI is invoked once per instruction, measured rather than assumed. */
export interface EngineShape {
  readonly program: string;
  /**
   * Where the prompt goes. `argv` puts it on the command line; `stdin`
   * writes it as a stream-json user message and keeps the process's own
   * interrupt available.
   */
  readonly input: "argv" | "stdin";
  /** The arguments after the program, for a fresh conversation or a named one. */
  argv(context: ArgvContext, prompt: string): string[];
  /** One output line as a person should see it, or null for one not worth showing. */
  render(line: string): string | null;
  /**
   * The conversation id this line reports, or null. Read once per
   * invocation, off the engine's own first event, and handed back so the
   * next invocation can name it.
   */
  sessionId(line: string): string | null;
  /**
   * The model this line says the CLI REFUSED, or null.
   *
   * A shape's own reading, because only the shape knows what its CLI's
   * refusal looks like -- and because for one of them the exit code does
   * not say. Measured on 2026-09-12: `claude --model <unknown>` prints
   *
   *   [claude-code:unrecognized_model] {"model":"<id>","query_source":"sdk"}
   *
   * on stderr, answers with an ordinary assistant message explaining the
   * problem, and EXITS 0 -- its `result` event even carries
   * `subtype: "success"` beside `is_error: true`. Every reading a caller
   * could take from status alone therefore says the run went fine.
   *
   * It is the marker and not the prose: the marker is the CLI's own
   * machine-readable statement and it names the model in its own JSON,
   * while the sentence beside it is English that a release may reword.
   */
  refusedModel(line: string): string | null;
  /**
   * What this line says actually ANSWERED, or null.
   *
   * Measured on Claude Code 2.1.269, 2026-09-12: the `result` event carries
   * `modelUsage`, keyed by the model that ran, each entry naming its
   * `canonicalModel`. Asking for the alias `haiku` came back keyed
   * `claude-haiku-4-5-20251001` with `canonicalModel: "claude-haiku-4-5"` --
   * which is a resolution and not a substitution, and is why the alias case
   * is handled here rather than discovered at a round.
   *
   * The Copilot seat has none: it writes the id it was given into its own
   * `events.jsonl`, which is an echo, and it reports no conversation id at
   * all -- so there is nothing to tie that file to the invocation this
   * process just made. The newest file on disk is the wrong one whenever two
   * sessions run, so the seat answers null and the record says the evidence
   * was not available, which is a different fact from agreement.
   */
  servedModel(line: string): ServedModel | null;
}

/** What answered, as the engine reported it. */
export interface ServedModel {
  /**
   * The id the engine says ran, or null where it named more than one.
   *
   * Null on a run that used several models -- a subagent adds a key to
   * `modelUsage` -- because "the model that ran" then has no single answer,
   * and picking one would be inventing an answer out of a tie. `named`
   * carries them all so a reader can see why.
   */
  readonly id: string | null;
  /** The undated canonical the engine resolved to, where it said one. */
  readonly canonical: string | null;
  /** Every id the engine named, in the order it named them. */
  readonly named: readonly string[];
}

/**
 * The built-in shape for an engine, or the sentence that says why there is
 * none. `model` is what `session start` registered; the Copilot seat needs
 * it on every invocation and the others take it when given. `dials` is the
 * author's effort and context size in use.
 */
export function engineShape(engine: string, model: string | null, dials: DialsInUse = {}): EngineShape | string {
  const modelArgs = (flag: string): string[] => (model ? [flag, model] : []);
  switch (engine) {
    case "claude-code":
      // Measured on Claude Code 2.1: `-p` with `--input-format stream-json`
      // reads user messages from stdin and answers a `control_request`
      // interrupt mid-turn with a `control_response` and a `result`, the
      // process and its context intact. `stream-json` output needs
      // `--verbose`. A continuation is `--resume <id>`, and the id is the
      // `session_id` the first invocation's `init` event reported.
      //
      // It was `--continue`, which resumes the most recent conversation in
      // this directory -- and in session 60 that was an interactive session
      // somebody had opened in the same working directory since, so the
      // driver spent its invocation talking to the wrong conversation. With
      // no id to name, this starts a fresh one rather than guessing: a lost
      // context costs a re-read, and the wrong context costs the session.
      return {
        program: ENGINE_PROGRAM["claude-code"],
        input: "stdin",
        argv: ({ resumeId }) => [
          "-p",
          "--input-format", "stream-json",
          "--output-format", "stream-json",
          "--verbose",
          "--dangerously-skip-permissions",
          ...modelArgs("--model"),
          ...dialArgs(engine, dials),
          ...(resumeId ? ["--resume", resumeId] : []),
        ],
        render: renderClaudeCodeEvent,
        sessionId: claudeCodeSessionId,
        refusedModel: claudeCodeRefusedModel,
        servedModel: claudeCodeServedModel,
      };
    case "copilot":
      // Measured on the Copilot CLI: `-p` runs one prompt and exits. The
      // seat exposes no reasoning and has no interrupt, so its own progress
      // lines are what is shown and a tree kill is how an invocation ends
      // early. The model is the seat's own id, required as it is at
      // `session start`.
      //
      // Every invocation is a FRESH conversation. The seat has a
      // `--continue`, and it resumes the most recent session in this
      // directory -- the hazard that cost session 60, and worse here than
      // anywhere because an interactive seat in the working repository is
      // the staff's normal day. It reports no conversation id on its
      // output, so there is nothing to name instead; until a resume-by-id
      // is measured against the seat, each instruction arrives with the
      // context the instruction file carries and no other. A re-read is the
      // price; the wrong conversation is not a price, it is a wrong answer.
      if (!model) return "a Copilot seat names its model: pass --model";
      return {
        program: ENGINE_PROGRAM.copilot,
        input: "argv",
        argv: (_context, prompt) => [
          "-p", prompt,
          "--model", model,
          ...dialArgs(engine, dials),
          "--allow-all-tools",
          "--allow-all-paths",
          "--no-ask-user",
        ],
        render: (line) => line,
        sessionId: () => null,
        // An unknown `--model` is refused before any billed call, and the
        // driver reads no exit code to learn that: a Mechanic called in on
        // a model the seat does not list ended as "no change, no memo".
        refusedModel: copilotRefusedModel,
        // The seat reports no conversation id, so its own `events.jsonl`
        // cannot be tied to the invocation this process just made -- and the
        // newest file on disk is the wrong one whenever two sessions run. It
        // is an echo besides. Null, and the record says the evidence was not
        // available, which is not agreement.
        servedModel: () => null,
      };
    case "codex":
      // Measured on Codex 0.151.0 (`codex exec --help`): the prompt is
      // positional, `--json` prints events as JSONL, and a continuation is
      // `exec resume <thread>` -- the thread id `thread.started` reports,
      // rather than `resume --last`, which picks whatever ran most recently
      // in this directory and carries the same hazard `--continue` did.
      return {
        program: ENGINE_PROGRAM.codex,
        input: "argv",
        argv: ({ resumeId }, prompt) => [
          "exec",
          ...(resumeId ? ["resume", resumeId] : []),
          "--json",
          ...modelArgs("-m"),
          "--dangerously-bypass-approvals-and-sandbox",
          prompt,
        ],
        render: renderCodexEvent,
        sessionId: codexThreadId,
        // Nothing has been measured here, and a guess at another CLI's
        // refusal is worse than none: a pattern that never fires reads as
        // proof there was no refusal.
        refusedModel: () => null,
        servedModel: () => null,
      };
    case "gemini":
      return GEMINI_RETIRED;
    default:
      return `no built-in command for '${engine}'; pass --engine-argv`;
  }
}

// --- Rendering ---------------------------------------------------------------

/**
 * The escape sequences a terminal ACTS on: CSI (`ESC [ … final byte`) and
 * OSC (`ESC ] … BEL`, or `ESC \`).
 *
 * The final byte is optional in both, so an unterminated sequence goes too.
 * That is not defensiveness: a tool result arrives already cut to whatever
 * length the engine chose, so a dangling opener is a real input -- and a
 * colour opener with no reset is exactly what bleeds.
 */
// eslint-disable-next-line no-control-regex -- ESC is the byte being removed
const ESCAPE_SEQUENCE = /\x1b\[[0-?]*[ -/]*[@-~]?|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)?/g;

/**
 * Engine-derived text with the terminal's own instructions taken out.
 *
 * Only CSI and OSC go. The words, the punctuation and any other control
 * character the engine chose to print stay: a renderer is showing what the
 * engine said, not editing it.
 */
export function stripEscapes(text: string): string {
  return text.replace(ESCAPE_SEQUENCE, "");
}

/**
 * One line of engine-derived text, as a renderer may speak it.
 *
 * It strips before it truncates, and that order is the whole fix: cutting
 * at a character count can take a colour's reset away while leaving its
 * opener, and session 61 showed what that does in a real terminal -- a
 * green checkmark at a line's end left every line after it green. Doing it
 * here rather than in each renderer means the terminal and the
 * `dabbler-drive` grammar's scopes both get clean text by construction,
 * instead of by each of them remembering.
 *
 * The Dabbler terminal's job-log passthrough is deliberately not this seam:
 * there the runners' colours arrive whole, resets included, which is the
 * point of a terminal.
 */
export function clip(text: unknown, limit: number): string {
  return stripEscapes(String(text ?? ""))
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limit);
}

function parseJson(line: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(line);
    return parsed !== null && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function contentBlocks(event: Record<string, unknown>): Array<Record<string, unknown>> {
  const message = event["message"];
  const content = message && typeof message === "object" ? (message as Record<string, unknown>)["content"] : null;
  return Array.isArray(content) ? (content as Array<Record<string, unknown>>) : [];
}

/**
 * Claude Code's stream-json, one event per line. Of the `system` events
 * only `init` is shown: the rest (token accounting after every turn, hooks,
 * compaction) are bookkeeping a person reading along does not need, and
 * the transcript keeps them anyway.
 */
export function renderClaudeCodeEvent(line: string): string | null {
  const event = parseJson(line);
  if (event === null) return line;
  switch (event["type"]) {
    case "system":
      return event["subtype"] === "init" ? `engine session started (${String(event["model"] ?? "?")})` : null;
    case "assistant":
      return (
        contentBlocks(event)
          .map((block) => {
            if (block["type"] === "thinking") return `thinking: ${clip(block["thinking"], 240)}`;
            if (block["type"] === "text") return `engine: ${clip(block["text"], 240)}`;
            if (block["type"] === "tool_use") {
              return `tool ${String(block["name"])}  ${clip(JSON.stringify(block["input"] ?? {}), 140)}`;
            }
            return null;
          })
          .filter((entry): entry is string => entry !== null)
          .join("\n") || null
      );
    case "user":
      return (
        contentBlocks(event)
          .filter((block) => block["type"] === "tool_result")
          .map((block) => {
            const body = typeof block["content"] === "string" ? block["content"] : JSON.stringify(block["content"]);
            return `  ← ${clip(body, 120)}`;
          })
          .join("\n") || null
      );
    case "result": {
      const cost = event["total_cost_usd"];
      return (
        `result: ${String(event["subtype"] ?? "")} in ${String(event["duration_ms"] ?? "?")} ms` +
        (typeof cost === "number" ? `, $${cost.toFixed(4)}` : "")
      );
    }
    case "control_response":
      return "interrupt acknowledged";
    default:
      return null;
  }
}

/**
 * Codex's `--json` JSONL: `thread.started`, `turn.*` and `item.*` events
 * carrying an item with its own `type`. Only a completed item is shown --
 * `item.started` and `item.updated` are the same item on its way.
 */
export function renderCodexEvent(line: string): string | null {
  const event = parseJson(line);
  if (event === null) return line;
  const type = String(event["type"] ?? "");
  if (type === "thread.started") return `engine session started (${String(event["thread_id"] ?? "?")})`;
  if (type === "turn.completed") return "result: turn completed";
  if (type === "turn.failed" || type === "error") {
    const error = event["error"];
    const message = error && typeof error === "object" ? (error as Record<string, unknown>)["message"] : event["message"];
    return `error: ${clip(message, 240)}`;
  }
  if (type !== "item.completed") return null;
  const item = event["item"];
  if (!item || typeof item !== "object") return null;
  const row = item as Record<string, unknown>;
  switch (row["type"]) {
    case "agent_message":
      return `engine: ${clip(row["text"], 240)}`;
    case "reasoning":
      return `thinking: ${clip(row["text"], 240)}`;
    case "command_execution":
      return `tool command  ${clip(row["command"], 140)} -> exit ${String(row["exit_code"] ?? "?")}`;
    case "file_change": {
      const changes = Array.isArray(row["changes"]) ? (row["changes"] as Array<Record<string, unknown>>) : [];
      return `edit ${changes.map((change) => String(change["path"] ?? "")).join(", ")}`;
    }
    case "error":
      return `error: ${clip(row["message"], 240)}`;
    default:
      return null;
  }
}

/**
 * Claude Code's conversation id, off any event that carries one.
 *
 * The `init` event is the first, and the `result` event carries it again;
 * reading it off whichever comes first means the id survives a stream that
 * starts with something else.
 */
export function claudeCodeSessionId(line: string): string | null {
  const id = parseJson(line)?.["session_id"];
  return typeof id === "string" && id !== "" ? id : null;
}

/**
 * The marker Claude Code prints when it will not run on the model it was
 * given, and the id it carries.
 *
 * Exported so one statement of the shape serves the reading and its test.
 * The id is the marker's own JSON where it parses; where it does not, the
 * marker still fired and the refusal is still real, so the answer is the
 * sentinel rather than null -- reading "no model was named" as "no refusal
 * happened" is the failure this whole reading exists to stop.
 */
export const UNRECOGNIZED_MODEL_MARKER = "[claude-code:unrecognized_model]";

/** What a refusal that named no parsable model is recorded as. */
export const REFUSED_MODEL_UNNAMED = "(the model this call named)";

export function claudeCodeRefusedModel(line: string): string | null {
  const at = line.indexOf(UNRECOGNIZED_MODEL_MARKER);
  if (at >= 0) {
    const json = parseJson(line.slice(at + UNRECOGNIZED_MODEL_MARKER.length).trim());
    const model = json?.["model"];
    return typeof model === "string" && model.trim() !== "" ? model.trim() : REFUSED_MODEL_UNNAMED;
  }
  // **The CLI's prose, for the one moment the marker has not been reached.**
  //
  // Measured 2026-09-12 on Claude Code 2.1.269: asked for an unknown model
  // with NO prompt, `claude` prints this sentence on stderr and stops before
  // it ever emits the marker. That moment is the only free one -- nothing has
  // been sent, so nothing is billed -- and it is the moment a launch can be
  // stopped. English a release may reword, which is exactly why the marker is
  // tried first and why a rewording degrades to the catalog check beside this
  // rather than to nothing.
  const quoted = CATALOG_REFUSAL.exec(line);
  return quoted === null ? null : (quoted[1] ?? REFUSED_MODEL_UNNAMED);
}

/** The CLI's own sentence for a model its bundled catalog does not describe. */
const CATALOG_REFUSAL = /"([^"]+)" isn't described by this version's model catalog/;

/**
 * The Copilot seat's refusal of its own `--model`, and the id it names.
 * Measured on Copilot CLI 1.0.124, 2026-12-09:
 * `Execution failed: Model "claude-fable-5-1" is not available.`
 */
export function copilotRefusedModel(line: string): string | null {
  return SEAT_REFUSAL.exec(line)?.[1] ?? null;
}

const SEAT_REFUSAL = /Model "([^"]+)" is not available/;

/**
 * A spawn that asks a CLI whether it knows a model, and bills nothing.
 *
 * **Only Claude Code has one, and only Claude Code needs one.** It exits 0
 * when it rejects a `--model`, prints one line and carries on -- so an
 * interactive launch starts a session on whatever it fell back to, and the
 * person may never see the line scroll past. The Copilot seat refuses an
 * unknown model with exit 1 before any billed call, which their own terminal
 * shows them immediately; a probe would add nothing it does not already say.
 *
 * `-p` with no prompt and stdin closed is the whole trick: the CLI validates
 * the model against its own bundled catalog, complains, and then stops
 * because it was given nothing to do. No prompt is sent either way, so the
 * known-model case costs nothing at all.
 *
 * **It asks the installed CLI, which is the only thing that actually knows.**
 * A catalog this machine read cannot prove what this build of Claude Code
 * supports -- its refusal says so in as many words -- so a list check and
 * this are two different questions, and both are asked.
 */
export function modelPreflight(engine: string, model: string): readonly string[] | null {
  if (engine !== "claude-code" || model.trim() === "") return null;
  return [ENGINE_PROGRAM["claude-code"], "-p", "--model", model.trim()];
}

/**
 * What Claude Code says ran, off the `result` event's `modelUsage`.
 *
 * Measured on 2026-09-12 against Claude Code 2.1.269: asking for `haiku`
 * came back keyed `claude-haiku-4-5-20251001` with `canonicalModel:
 * "claude-haiku-4-5"`. A refused model leaves `modelUsage` EMPTY, which is
 * why an empty one answers null rather than an id -- there is nothing there
 * to read as agreement.
 */
export function claudeCodeServedModel(line: string): ServedModel | null {
  const event = parseJson(line);
  if (event === null || event["type"] !== "result") return null;
  const usage = event["modelUsage"];
  if (typeof usage !== "object" || usage === null || Array.isArray(usage)) return null;
  const named = Object.keys(usage as Record<string, unknown>);
  if (named.length === 0) return null;
  // One key is one model. More than one is a run that used several -- a
  // subagent adds a key -- and "the model that ran" then has no single
  // answer; picking one would be inventing one out of a tie.
  const only = named.length === 1 ? (named[0] as string) : null;
  const entry = only === null ? null : (usage as Record<string, unknown>)[only];
  const canonical =
    entry !== null && typeof entry === "object" && !Array.isArray(entry)
      ? (entry as Record<string, unknown>)["canonicalModel"]
      : null;
  return {
    id: only,
    canonical: typeof canonical === "string" && canonical !== "" ? canonical : null,
    named,
  };
}

/** Either line ending, because a CLI's own output is not this platform's. */
const NEWLINES = new RegExp(String.raw`?
`);

/** How long a free pre-flight may take before it is abandoned as no answer. */
const PREFLIGHT_TIMEOUT_MS = 20_000;

/**
 * Ask the installed CLI whether it knows this model. Free, and decisive.
 *
 * Answers the model it REFUSED, or null -- and null means *it did not
 * refuse*, which covers the CLI not being installed, the probe timing out
 * and the engine having no pre-flight. Every one of those is "this cannot be
 * established here", and none of them may stop an operator: the launch is
 * still the authority and will say so itself.
 */
export async function preflightRefusedModel(
  engine: string,
  model: string,
  spawn: typeof spawnProgram = spawnProgram,
): Promise<string | null> {
  const argv = modelPreflight(engine, model);
  if (argv === null) return null;
  const shape = engineShape(engine, model);
  if (typeof shape === "string") return null;
  let child: ChildProcess;
  try {
    child = spawn(argv, { stdio: ["ignore", "pipe", "pipe"] });
  } catch {
    // No CLI here to ask. The launch will find out in front of the person,
    // which is where it was found out before this existed.
    return null;
  }
  return new Promise<string | null>((settle) => {
    let refused: string | null = null;
    let done = false;
    const finish = (): void => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      settle(refused);
    };
    const timer = setTimeout(() => {
      terminateTree(child);
      finish();
    }, PREFLIGHT_TIMEOUT_MS);
    const read = (chunk: Buffer): void => {
      for (const line of chunk.toString("utf8").split(NEWLINES)) {
        if (refused === null) refused = shape.refusedModel(line);
      }
    };
    child.stdout?.on("data", read);
    child.stderr?.on("data", read);
    child.on("error", finish);
    child.on("close", finish);
  });
}

/**
 * The names an engine's CLI always accepts, whatever its catalog holds.
 *
 * The engine's own fact, so it lives with the engine's shape: it is both the
 * floor a pane offers where nothing can be enumerated and the reason an
 * alias resolving to a dated canonical id is not a substitution. Two copies
 * of "what does `claude` always take" is one copy too many.
 */
const ENGINE_ALIASES: Readonly<Record<string, readonly string[]>> = {
  "claude-code": ["opus", "sonnet", "haiku"],
};

export function engineAliases(engine: string | null): readonly string[] {
  return engine === null ? [] : (ENGINE_ALIASES[engine] ?? []);
}

/** Codex's thread id, off `thread.started` and nowhere else. */
export function codexThreadId(line: string): string | null {
  const event = parseJson(line);
  if (event === null || event["type"] !== "thread.started") return null;
  const id = event["thread_id"];
  return typeof id === "string" && id !== "" ? id : null;
}

// --- Running a child ---------------------------------------------------------

interface ChildRun {
  readonly child: ChildProcess;
  readonly invocation: EngineInvocation;
  readonly render: (line: string) => string | null;
  /** End the invocation early; `fallback` kills the tree if this does not. */
  readonly interrupt: (child: ChildProcess) => void;
  /** Seen on every stdout line, for an adapter that watches the protocol. */
  readonly onLine?: (line: string) => void;
  /**
   * Seen on every line of BOTH streams.
   *
   * `onLine` is stdout's, because that is where a protocol lives. A CLI's
   * refusal of its own arguments does not: `claude` prints
   * `[claude-code:unrecognized_model]` on stderr and exits 0, so a watcher
   * that read stdout alone could not see the one line that says the run is
   * worthless.
   */
  readonly onAnyLine?: (line: string) => void;
}

const INTERRUPT_GRACE_MS = 10_000;

/** Consume the child's output into the transcript and settle on its close. */
function runChild(run: ChildRun): Promise<EngineOutcome> {
  const { child, invocation } = run;
  return new Promise((settle) => {
    const pending = { out: "", err: "" };
    let settled = false;
    let interrupted = false;
    let fallback: NodeJS.Timeout | null = null;

    const consume = (key: "out" | "err", chunk: Buffer): void => {
      pending[key] += chunk.toString("utf8");
      let newline: number;
      while ((newline = pending[key].indexOf("\n")) >= 0) {
        const line = pending[key].slice(0, newline).replace(/\r$/, "");
        pending[key] = pending[key].slice(newline + 1);
        run.onAnyLine?.(line);
        if (key === "err") {
          invocation.emit(`stderr: ${line}`);
          continue;
        }
        run.onLine?.(line);
        invocation.emit(line, line.trim() === "" ? null : run.render(line));
      }
    };
    child.stdout?.on("data", (chunk: Buffer) => consume("out", chunk));
    child.stderr?.on("data", (chunk: Buffer) => consume("err", chunk));

    const onAbort = (): void => {
      if (settled || interrupted) return;
      interrupted = true;
      run.interrupt(child);
      fallback = setTimeout(() => terminateTree(child), INTERRUPT_GRACE_MS);
    };
    if (invocation.signal.aborted) onAbort();
    else invocation.signal.addEventListener("abort", onAbort, { once: true });

    const finish = (outcome: EngineOutcome): void => {
      if (settled) return;
      settled = true;
      invocation.signal.removeEventListener("abort", onAbort);
      if (fallback) clearTimeout(fallback);
      settle(outcome);
    };
    child.on("error", (error) => finish({ exitCode: null, error: error.message }));
    child.on("close", (code) => {
      for (const key of ["out", "err"] as const) {
        if (pending[key].trim()) invocation.emit((key === "err" ? "stderr: " : "") + pending[key]);
      }
      finish({ exitCode: code, interrupted });
    });
  });
}

/**
 * What every engine the framework starts carries, inherited by every command
 * that engine spawns: the same marker the extension sets on the terminal it
 * opens for an AI's CLI. An engine run this way -- Codex included, whose own
 * variables nobody has measured -- is told from a person wherever it runs,
 * inside the editor or out of it.
 */
export const ENGINE_PLACE_MARKER = "DABBLER_ENGINE_TERMINAL";

function spawnOrFail(
  argv: readonly string[],
  invocation: EngineInvocation,
  stdin: "ignore" | "pipe",
): ChildProcess | string {
  try {
    return spawnProgram(argv, {
      cwd: invocation.repoRoot,
      stdio: [stdin, "pipe", "pipe"],
      env: {
        ...process.env,
        [INSTRUCTION_ENV_VAR]: invocation.instructionPath,
        [ENGINE_PLACE_MARKER]: "1",
      },
    });
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

// --- The adapters ------------------------------------------------------------

export interface BuiltInEngineOptions {
  /** The author's effort and context size in use; absent for a Mechanic. */
  readonly dials?: DialsInUse;
  /** Stands in for the CLI, for a test that speaks its protocol. */
  readonly program?: string;
  readonly leadingArgs?: readonly string[];
}

/**
 * The engine `session start` registered, reached through its measured
 * shape. Refused by name, with the reason, when there is no shape for it.
 */
export function builtInEngine(
  engine: string,
  model: string | null,
  options: BuiltInEngineOptions = {},
): Engine | string {
  const shape = engineShape(engine, model, options.dials);
  if (typeof shape === "string") return shape;
  const program = options.program ?? shape.program;
  const leading = options.leadingArgs ?? [];
  return {
    name: engine,
    invoke(invocation: EngineInvocation): Promise<EngineOutcome> {
      const prompt = invocation.prompt ?? enginePrompt(invocation.instructionPath);
      const argv = [program, ...leading, ...shape.argv({ resumeId: invocation.resumeId }, prompt)];
      const spawned = spawnOrFail(argv, invocation, shape.input === "stdin" ? "pipe" : "ignore");
      if (typeof spawned === "string") return Promise.resolve({ exitCode: null, error: spawned });
      // The id the engine reports for the conversation it just opened. It
      // is read once -- the first line that carries one -- so a later event
      // repeating it cannot move the run onto a different conversation.
      let sessionId: string | null = null;
      // The CLI's refusal of its own `--model`, from whichever stream it
      // arrives on. First one wins, like the session id: a later line
      // repeating it must not move the answer onto a different model.
      let refusedModel: string | null = null;
      // What answered, off the engine's own closing statement. LAST wins
      // rather than first, unlike the session id: the result event comes at
      // the end and an invocation that somehow produced two has the later
      // one as its answer.
      let servedModel: ServedModel | null = null;
      const watch = (line: string): void => {
        if (sessionId === null) sessionId = shape.sessionId(line);
        servedModel = shape.servedModel(line) ?? servedModel;
      };
      const watchBoth = (line: string): void => {
        if (refusedModel === null) refusedModel = shape.refusedModel(line);
      };
      const reported = (outcome: EngineOutcome): EngineOutcome => ({
        ...outcome,
        sessionId,
        refusedModel,
        servedModel,
      });
      if (shape.input === "argv") {
        return runChild({
          child: spawned,
          invocation,
          render: shape.render,
          interrupt: terminateTree,
          onLine: watch,
          onAnyLine: watchBoth,
        }).then(reported);
      }
      // The stream-json conversation: the prompt is a user message, the
      // turn ends with a `result` event, and stdin is closed then so the
      // process exits on its own. An interrupt is the control message the
      // CLI answers by ending the turn -- which produces the same `result`.
      const write = (record: Record<string, unknown>): void => {
        if (spawned.stdin && spawned.stdin.writable) spawned.stdin.write(`${JSON.stringify(record)}\n`);
      };
      write({ type: "user", message: { role: "user", content: prompt } });
      return runChild({
        child: spawned,
        invocation,
        render: shape.render,
        interrupt: () =>
          write({
            type: "control_request",
            request_id: `interrupt-${invocation.invocation}`,
            request: { subtype: "interrupt" },
          }),
        onLine: (line) => {
          watch(line);
          if (parseJson(line)?.["type"] === "result") spawned.stdin?.end();
        },
        onAnyLine: watchBoth,
      }).then(reported);
    },
  };
}

/**
 * An argv the operator supplies, spawned once per instruction in the
 * repository root. `{instruction}` in any element is the instruction's
 * path, which the child also finds in `DABBLER_DRIVER_INSTRUCTION`. Its
 * output is shown as it is, and an interrupt ends its tree.
 */
export function commandEngine(argv: readonly string[]): Engine {
  if (argv.length === 0 || argv[0] === "") {
    throw new Error("an engine command names a program");
  }
  return {
    name: `command:${basename(argv[0] as string)}`,
    invoke(invocation: EngineInvocation): Promise<EngineOutcome> {
      const rendered = argv.map((element) =>
        element.replaceAll(INSTRUCTION_PLACEHOLDER, invocation.instructionPath),
      );
      const spawned = spawnOrFail(rendered, invocation, "ignore");
      if (typeof spawned === "string") return Promise.resolve({ exitCode: null, error: spawned });
      return runChild({ child: spawned, invocation, render: (line) => line, interrupt: terminateTree });
    },
  };
}
