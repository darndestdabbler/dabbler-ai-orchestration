// `dabbler session <subcommand>` -- the lifecycle's command line.
//
// Every subcommand is real. There is no `declare`: a session's task and
// whether it releases are its accepted plan's to say, and the loop records
// them -- a second door decided releasability by a rule of its own.
//
// The argument grammar is deliberately small: argparse's whole grammar is
// not the contract, the flags the lifecycle documents are. An unknown flag
// is a usage error rather than a silent no-op, because a misspelled flag
// that parsed as nothing would do what nobody asked.

import { shlexSplit } from "../checks.ts";
import { WAIT_IN_CALL_MS, driveSession, reportAndNext, runWholeSession, sessionNext, sessionWait } from "../drive.ts";
import {
  ENGINE_OUTPUT_MODES,
  LAUNCH_PURPOSES,
  type Engine,
  type EngineOutput,
  type LaunchPurpose,
  builtInEngine,
  dialArgs,
  engineProgram,
  commandEngine,
  launchLine,
} from "../engines.ts";
import { SessionsRootNotFoundError, repoRootFromSessionsDir, resolveSessionsDir } from "../evidence.ts";
import { explainEngine } from "../config.ts";
import { readSessionState } from "../progress.ts";
import { ENUMERATION_CLI_ALIASES, configurationNode } from "../projection.ts";
import { mechanicChoicesOf } from "../views/configuration.ts";
import { DECIDERS } from "../writers.ts";
import {
  EXIT_BOUNDARY,
  authorInFlight,
  EXIT_USAGE,
  cancel,
  close,
  decision,
  defectReport,
  dialsInUse,
  handover,
  holdRelease,
  interrupt,
  launchDials,
  waiveCard,
  waiveStop,
  rebaseline,
  migrate,
  plan,
  planAmend,
  report,
  rollback,
  restore,
  start,
  personIsPresent,
  releaseSessionToStart,
  RELEASE_ENGINE,
  type DefectReportAnswer,
  type StartAnswer,
} from "../session.ts";
import { readInstruction } from "../driver.ts";
import { divertOut, writeErr, writeOut } from "./output.ts";

/** Every subcommand, in the order the usage text lists them. */
const SUMMARY: Record<string, string> = {
  start: "register a session start",
  launch: "print, as JSON, how to start an engine's own CLI for a session, a consult or a Mechanic; starts nothing",
  decision: "append a decision to decisions-log.md",
  next: "advance the session one move and print the instruction to answer",
  run: "drive the in-flight session to done in one command, identity from the record",
  wait: "wait for the instruction owed an answer, print it and exit (run it in the background)",
  drive: "run the next session end to end: the framework drives, the engine answers",
  interrupt: "end the engine's running invocation under a driven session, with a reason",
  rebaseline: "record a repair made while the run was stopped, and move the baseline",
  report: "answer the driver's outstanding instruction",
  plan: "record the plan prose in project-work-plan.md; `plan amend` changes a driven step",
  "hold-release": "hold this session's release, for a person's reason; it closes as held",
  waive: "take the session past the stop it stands at, once, for a person's reason, on the record; without one, print the card",
  handover: "hand the stopped session in flight to another AI, for a person's reason; the record keeps who began it",
  "defect-report": "write a short report of a stop the framework caused, for you to read and send to its maintainers",
  close: "run gates and close the session",
  cancel: "cancel one session",
  restore: "restore a cancelled session",
  rollback: "return the repository to where a session started, undoing it and every session after it",
  migrate: "fold a legacy session-set directory into the sessions root",
};

const IMPLEMENTED = Object.keys(SUMMARY);

/**
 * What each subcommand takes, required first.
 *
 * It exists because `--help` did not: the flag was parsed as an option
 * expecting a value, so the only way to discover a subcommand's arguments was
 * to run it bare and read the refusal -- which names what is required and
 * never what is optional. A table beside the parser is the smallest thing that
 * answers the question the operator was actually asking.
 */
const OPTIONS: Record<string, readonly string[]> = {
  start: [
    "  --engine ENGINE          claude-code | copilot | codex. Required unless this",
    "                           machine has chosen one with `dabbler configure",
    "                           --engine`, which a terminal reads and an editor",
    "                           setting could not; the flag wins over the choice",
    "  --provider PROVIDER      required: anthropic | openai | google | microsoft",
    "  --model MODEL            required for a Copilot seat; identity resolves through",
    "                           the model registry rather than the seat label",
    "  --effort EFFORT          how hard the author thinks; this checkout's or this",
    "                           machine's choice when absent. From high up, turns take",
    "                           longer and cost more. Left out, and said, where the",
    "                           engine or its model does not take it",
    "  --context-size SIZE      default | long_context, where the engine takes one",
    "                           (a Copilot seat); chosen and left out the same way",
    "  --reviewer-transport T   the vehicle THIS session's reviewers are reached through,",
    "                           kept as the two below are. It decides which list they",
    "                           are drawn from",
    "  --reviewer-model MODEL   the Primary Reviewer for THIS session only: recorded on",
    "                           the session and written nowhere else, so this",
    "                           checkout's reviewer and the machine's default are as",
    "                           they were. Never from the author's vendor",
    "  --auxiliary-model MODEL  the Auxiliary Reviewer for this session only, kept the",
    "                           same way. Never from the author's vendor or the",
    "                           Primary Reviewer's",
    "  --total-sessions N       optional; the ledger otherwise grows to the plan",
    "  --merge-origin           merge origin's branch when it shares no history with",
    "                           this one and holds more than a README (a README-only",
    "                           initial commit is merged without it)",
    "  --commit-changes         commit the uncommitted changes a start refuses over,",
    "                           push them where the branch has an upstream, and start.",
    "                           A person's answer, refused to an engine",
    "  --undo-changes           copy those changes outside the repository, undo them",
    "                           in the tree, and start. A person's answer, refused to",
    "                           an engine",
    "  --json                   answer with one JSON object on stdout: registered, the",
    "                           refusal, and each way on it offers as the arguments",
    "                           that take it; everything else said goes to stderr",
  ],
  decision: [
    "  --decider WHO            required: operator | orchestrator | verifier | framework",
    "  --headline TEXT          required: one line, the decision itself",
    "  --body TEXT              the reasoning; mutually exclusive with --body-file",
    "  --body-file PATH         the reasoning, read from a file",
    "  --model MODEL            who decided, when a model did",
    "  --provider PROVIDER      the provider behind that model",
    "  --decided-on DATE        for a decision recorded after the fact",
    "  --backfill-reason TEXT   why it is being recorded late; required with --decided-on",
  ],
  next: [
    "  --transport T            the verification transport, as `dabbler verify` takes it;",
    "                           kept on the run, so naming it again changes it",
    "",
    "  `session start --engine ... --provider ...` registers a session; `next` never",
    "  does. It advances the one in flight, carrying no identity -- the record holds",
    "  it -- and a `next` that names an engine with nothing in flight is refused",
    "  rather than starting work nobody asked for. With nothing in flight it says",
    "  `done`.",
    "",
    "  Stdout carries one thing: the instruction, as driver-instruction JSON. Do what",
    "  its `ask` says and start its `answer_command` as a background command: it",
    "  carries `--next`, so it stays open while the framework works and what it prints",
    "  is the next instruction -- until one says `done`. This is called once. Called",
    "  again while the framework runs something long it answers `wait`: leave it",
    "  `retry_after_seconds`, read its `log` if you like, and call it again.",
  ],
  run: [
    "  --mailbox                the older loop, kept as a fallback a person starts by",
    "                           hand. The AI answers from its own CLI: a background",
    "                           `dabbler session wait` prints each instruction, and this",
    "                           loop waits for its report and runs everything between",
    "  --show-engine MODE       stream | quiet, for a registered built-in engine",
    "  --max-invocations N      the paid-invocation budget for this run",
    "",
    "  With --mailbox the AI keeps `dabbler session wait` running in the background;",
    "  this loop never issues `wait` and never needs `next` called.",
    "",
    "  Identity comes from the record: the registered orchestrator is invoked per",
    "  instruction when its engine has a built-in command; any other engine degrades",
    "  to watcher-only -- the loop waits, and the clock readings say what is owed.",
  ],
  drive: [
    "  --engine ENGINE          required: claude-code | copilot | codex -- who",
    "                           is registered as the session's orchestrator",
    "  --provider PROVIDER      anthropic | openai | google | microsoft; required for a",
    "                           fresh registration",
    "  --model MODEL            required for a Copilot seat",
    "  --effort EFFORT          how hard the author thinks; this checkout's or this",
    "                           machine's choice when absent. From high up, turns take",
    "                           longer and cost more. Left out, and said, where the",
    "                           engine or its model does not take it",
    "  --context-size SIZE      default | long_context, where the engine takes one",
    "                           (a Copilot seat); chosen and left out the same way",
    '  --engine-argv "PROG A B" the command invoked once per instruction instead of the',
    "                           engine's own CLI; {instruction} in any element is the",
    "                           instruction's path, and DABBLER_DRIVER_INSTRUCTION carries",
    "                           it too. Required for an engine with no built-in command",
    "                           (claude-code, copilot and codex have one)",
    "  --show-engine MODE       stream | quiet: show the engine's output as it runs, or",
    "                           only record it; overrides driver.engine_output",
    "  --max-invocations N      overrides driver.max_invocations for this run; a re-run",
    "                           past a budget stop passes a larger one",
    "  --transport T            the verification transport, as `dabbler verify` takes it",
  ],
  interrupt: [
    "  --reason TEXT            required: what the engine reads next -- the driver ends the",
    "                           running invocation and re-invokes with it",
    "  --stop                   halt the loop instead of re-invoking: `interrupted` lands on",
    "                           run.json with the reason, the session stays in flight, and",
    "                           `session drive` re-runs from the phase it reached",
  ],
  rebaseline: [
    "  --reason TEXT            required: what was repaired while the loop was halted",
    "  --path FILE              repeatable: move the baseline over these paths alone;",
    "                           left out, over the whole tree -- refused while the",
    "                           stopped step's own files are uncommitted",
    "  --by WHO                 who made it; defaults to the operator",
  ],
  report: [
    "  --seq N                  required: the seq of the instruction being answered",
    "  --next                   then stay open while the framework works, and print the",
    "                           next instruction as JSON on stdout: run it as a background",
    "                           command. Repeated after its process died, it answers",
    "                           nothing twice and prints what is owed",
    "  a step report, when the instruction asked for one:",
    "  --step ID                the step id the instruction named",
    "  --status STATUS          done | blocked",
    "  --files A,B,...          every file created or changed, repo-relative; leave it",
    "                           out and the framework takes them from the diff",
    "  --notes TEXT             one line for the log",
    "  --tests COMMAND          the test command run, when one was",
    "  a work plan or a disposition, when the instruction asked for one:",
    "  --answer-file PATH       the JSON you wrote, outside the driver's ledger; it",
    "                           carries session_number (a disposition its round too),",
    "                           and the framework validates it and stamps its own members",
  ],
  plan: [
    "  --body TEXT              the plan prose; mutually exclusive with --body-file",
    "  --body-file PATH         the plan prose, read from a file",
    "",
    "  `dabbler session plan amend` instead amends ONE not-yet-accepted step of the",
    "  driven work plan -- what the next instruction for it is measured against.",
    "  An accepted step's checks, which every later fix is measured against, are",
    "  amended by a person only; an accepted step's files by nobody:",
    "  --step ID                the step to amend; required unless --max-rounds is given",
    "  --files A,B              the step's files as they should now read, whole",
    "  --checks-file PATH       the step's checks, whole, as JSON: [{\"argv\": [...]}]",
    "  --max-rounds N           instead of a step: the verification round cap this RUN",
    "                           verifies under. It is not typeable on `next` or `drive`;",
    "                           here the change carries a reason and the rounds already",
    "                           run, and no gate reads it",
    "  --remaining-file PATH    instead of one step, and only at a stop: the steps that",
    "                           replace every step not yet accepted, as JSON, each",
    "                           {\"id\", \"ask\", \"files\", \"checks\"}. A person's verb: an AI",
    "                           drafts the file, the person runs it",
    "  --reason TEXT            required: why this is the minimal change. Who was working",
    "                           is on the record from `session start` and is written",
    "                           into the row; there is no flag for it",
  ],
  "hold-release": [
    "  --reason TEXT            required: why this session publishes nothing",
    "",
    "  A person's verb, for the session in flight: a release that cannot or should",
    "  not happen is held, and the session closes as held instead of stopping at the",
    "  publish. One way only -- nothing releases a hold -- and refused once the",
    "  session has published. Only a release session -- a session plan heading",
    "  carrying `(release: <version>)` -- publishes at all.",
  ],
  waive: [
    "  --reason TEXT            why this session may go past the stop it stands at.",
    "                           Without it, the card is printed and nothing changes:",
    "                           the stop from the record, the request in the Mechanic's",
    "                           words, the advice in the adviser's, and what the",
    "                           record will say once you authorise",
    "",
    "  A person's verb, for the session in flight: a rule may be waived and a record",
    "  may never be falsified. It writes one row naming the stop as the framework",
    "  wrote it, your reason and who was working; `session next` then goes past that",
    "  stop and no other. What was unmet stays written as unmet. Only a step refused",
    "  three times, a test run, a verification and a close are waived; of a release",
    "  session, only a tag the Marketplace does not serve ('unserved').",
  ],
  handover: [
    "  --reason TEXT            required: why another AI carries this session on",
    "  --engine ENGINE          claude-code | copilot | codex; this checkout's or this",
    "                           machine's choice when absent, as `start` reads it",
    "  --model MODEL            the new author's model; this checkout's authoring model",
    "                           when absent. Required for a Copilot seat",
    "  --provider PROVIDER      the vendor, where the catalog cannot place the model",
    "  --effort EFFORT          how hard the author thinks; this checkout's or this",
    "                           machine's choice when absent. From high up, turns take",
    "                           longer and cost more. Left out, and said, where the",
    "                           engine or its model does not take it",
    "  --context-size SIZE      default | long_context, where the engine takes one",
    "                           (a Copilot seat); chosen and left out the same way",
    "",
    "  A person's verb, for the session in flight while it stands at a stop -- Stop",
    "  Session is enough. The record keeps the author who began the session and adds",
    "  this one, with the step it takes over from; nothing written is rewritten. It",
    "  is refused where the new author is a reviewer's vendor, or this machine cannot",
    "  reach the engine or its list does not name the model. The new AI then runs",
    "  `dabbler session next`, and its first instruction says where things stand.",
  ],
  launch: [
    "  --for PURPOSE            required: session | consult | mechanic",
    "  --engine ENGINE          claude-code | copilot | codex; this checkout's or this",
    "                           machine's choice when absent, as `start` reads it",
    "  --model MODEL            passed to the CLI as chosen; required for a Copilot seat",
    "  --session N              the session a consult is about",
    "",
    "  Prints the program, its arguments with the opening sentence in place, the",
    "  working directory, the environment to add, the title, and the sentence to",
    "  type where the CLI's argv has no place for it. Nothing is started.",
  ],
  "defect-report": [
    "  --session N              report the last stop session N met; omitted, the stop",
    "                           the session in flight stands at",
    "  --rolling-back           the report says you chose to roll the session back",
    "                           rather than go on, and nothing else of the rollback",
    "  --json                   answer with one JSON object on stdout: the report's",
    "                           path, the address reports go to, and what was said",
    "",
    "  Writes one markdown file under .dabbler/reports/ and prints its path: where the",
    "  stop is in the framework (versions, engine, vehicles, platform, the stop's kind,",
    "  code, phase and rule), the problem and a suggested fix, and an example that is",
    "  yours to write. What it recognises as this repository's is replaced, and a",
    "  key beside it maps each placeholder back; read it before you send it. Nothing",
    "  is sent: the last line names where reports go, and sending one is yours.",
  ],
  close: [
    "  --dry-run                print the gate rows and write nothing",
    "  --force                  bypass bookkeeping gates, never evidence ones.",
    "                           It promotes EVERY open session and stamps",
    "                           forceClosed at the repository level -- it is how a",
    "                           whole plan is abandoned, never how one gate is passed.",
    "                           A single gate is passed with `dabbler session waive",
    "                           --reason \"<why>\"`, which closes this session and no other",
  ],
  cancel: [
    "  --reason TEXT            required: why the session is being cancelled",
    "  --force                  cancel the session in flight. A cancel is a person's verb,",
    "                           forced or not, and is refused to an engine: it reports",
    "                           the step blocked instead",
  ],
  restore: ["  --reason TEXT            required: why it is coming back"],
  rollback: [
    "  --reason TEXT            required: why the sessions are being rolled back",
    "  session_number           the session to roll back to the start of: in flight",
    "                           or completed; it and every session after it return to",
    "                           not-started. Omitted: the session in flight. A person's",
    "                           verb, refused to an engine. What was landed is reverted",
    "                           and pushed; a session that released is never reached",
    "  --dry-run                say what would be undone -- the sessions, the commits,",
    "                           whose and how old -- as JSON, and change nothing",
    "  --as-of SHA              the HEAD the dry run's facts were read at; refused when",
    "                           the repository has moved since, so a confirm is of",
    "                           the facts it was shown",
    "",
    "  A stop is reported BEFORE it is rolled back: the rollback moves aside the run",
    "  record a report is read from. To tell the maintainers about the stop, run",
    "  `dabbler session defect-report --rolling-back` first, then roll back.",
  ],
  migrate: ["  --from PATH              required: the legacy session-set directory"],
};

/** Every subcommand also accepts these. */
const COMMON_OPTIONS: readonly string[] = [
  "  --sessions-dir PATH      the sessions root; derived from the cwd when absent",
  "  --session-number N       act on a session other than the one in flight",
  "  -h, --help               show this message",
];

function subcommandUsage(subcommand: string): string {
  return [
    `usage: dabbler session ${subcommand} [options]`,
    "",
    `  ${SUMMARY[subcommand]}`,
    "",
    "options:",
    ...(OPTIONS[subcommand] ?? []),
    ...COMMON_OPTIONS,
    "",
  ].join("\n");
}

function usage(): string {
  const width = Math.max(...IMPLEMENTED.map((name) => name.length));
  const rows = IMPLEMENTED.map((name) => `  ${name.padEnd(width)}  ${SUMMARY[name]}`);
  return ["usage: dabbler session <subcommand> [options]", "", ...rows, ""].join("\n");
}

/** `--flag value` and `--flag=value` pairs, the bare switches, the rest. */
interface Parsed {
  readonly values: Map<string, string>;
  readonly switches: Set<string>;
  readonly positional: string[];
  /** Every `--path`, in order: the one flag that repeats. */
  readonly paths: string[];
}

/**
 * Flags a session no longer takes, refused with the rule that replaced them.
 * Refused rather than read as `--flag value`: a dropped flag that parsed as
 * nothing would publish, and a misspelled one is a usage error already.
 */
const RETIRED_FLAGS: ReadonlyMap<string, string> = new Map([
  ...["--releasable", "--not-releasable"].map(
    (flag) =>
      [
        flag,
        `argument ${flag}: gone -- only a release session, headed \`(release: <version>)\` in the session ` +
          "plan, publishes; a person holds one in flight with `dabbler session hold-release`",
      ] as const,
  ),
  ["--module", "argument --module: gone -- a session works in the whole solution, and its plan's steps name every file it changes"],
  [
    "--drop-non-goal",
    "argument --drop-non-goal: gone -- a work plan names no non-goals; a session's non-goals are " +
      "its section of the session plan's, and a person changes the plan to cross one",
  ],
]);

const SWITCHES = new Set([
  "--commit-changes",
  "--dry-run",
  "--force",
  "--json",
  "--mailbox",
  "--merge-origin",
  "--next",
  "--rolling-back",
  "--stop",
  "--undo-changes",
]);

/** The flag three verbs once required, and the sentence that says why they no longer take it. */
export const APPROVER_FLAG = "--approver";
export const APPROVER_GONE =
  `${APPROVER_FLAG} is gone: the record already knows who is working, from ` +
  "`dabbler session start`, and writes it into the row -- give --reason and nothing about who";

/**
 * Why a driving call refuses `--max-rounds` instead of accepting it.
 *
 * Refused and not ignored: the parser above takes any `--flag value` pair,
 * so a removed flag would be dropped in silence, and a cap the operator
 * believes they set is worse than one they were told they cannot.
 */
const CAP_NOT_TYPEABLE =
  "the verification round cap is not typeable here. It is " +
  "`verification.settings.max_rounds` in the configuration, and it moves for one run " +
  'through `dabbler session plan amend --max-rounds <N> --reason "<why>"` -- which ' +
  "records the reason, the rounds already run and who was working. Typed " +
  "on a driving call it always won over the persisted value and recorded nothing, in " +
  "either direction: a cap at or below the rounds already run ends verification.";

function parseArgs(argv: readonly string[]): Parsed | string {
  const values = new Map<string, string>();
  const switches = new Set<string>();
  const positional: string[] = [];
  const paths: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) {
      positional.push(token);
      continue;
    }
    const equals = token.indexOf("=");
    const retired = RETIRED_FLAGS.get(equals === -1 ? token : token.slice(0, equals));
    if (retired !== undefined) return retired;
    if (equals !== -1) {
      const flag = token.slice(0, equals);
      if (flag === "--path") paths.push(token.slice(equals + 1));
      else values.set(flag, token.slice(equals + 1));
      continue;
    }
    if (SWITCHES.has(token)) {
      switches.add(token);
      continue;
    }
    const next = argv[index + 1];
    if (next === undefined || next.startsWith("--")) {
      return `argument ${token}: expected one argument`;
    }
    if (token === "--path") paths.push(next);
    else values.set(token, next);
    index += 1;
  }
  return { values, switches, positional, paths };
}

function integer(raw: string | undefined, flag: string): number | null | string {
  if (raw === undefined) return null;
  if (!/^-?\d+$/.test(raw)) {
    return `argument ${flag}: invalid int value: '${raw}'`;
  }
  return Number.parseInt(raw, 10);
}

export async function sessionVerb(argv: string[]): Promise<number> {
  const [subcommand, ...rest] = argv;

  if (subcommand === undefined || subcommand === "--help" || subcommand === "-h") {
    writeOut(usage());
    return subcommand === undefined ? EXIT_USAGE : 0;
  }

  if (!IMPLEMENTED.includes(subcommand)) {
    writeErr(`dabbler session: '${subcommand}' is not a subcommand\n\n${usage()}`);
    return EXIT_USAGE;
  }

  // Before the option parser, which would otherwise read `--help` as a flag
  // expecting a value -- the refusal csv-model filed, and the reason the only
  // way to discover a subcommand's arguments was to run it bare.
  if (rest.includes("--help") || rest.includes("-h")) {
    writeOut(subcommandUsage(subcommand));
    return 0;
  }

  const parsed = parseArgs(rest);
  if (typeof parsed === "string") {
    writeErr(`dabbler session ${subcommand}: ${parsed}\n`);
    return EXIT_USAGE;
  }
  const { values, switches } = parsed;

  let sessionsDir: string;
  try {
    sessionsDir = resolveSessionsDir(values.get("--sessions-dir"));
  } catch (error) {
    if (!(error instanceof SessionsRootNotFoundError)) throw error;
    writeErr(`session: ${error.message}\n`);
    return EXIT_USAGE;
  }

  const sessionNumber = integer(values.get("--session-number"), "--session-number");
  if (typeof sessionNumber === "string") {
    writeErr(`dabbler session ${subcommand}: ${sessionNumber}\n`);
    return EXIT_USAGE;
  }

  if (values.has(APPROVER_FLAG)) {
    writeErr(`dabbler session ${subcommand}: ${APPROVER_GONE}\n`);
    return EXIT_USAGE;
  }

  if (subcommand === "plan" && parsed.positional[0] === "amend") {
    const stepId = values.get("--step");
    const reason = values.get("--reason");
    const maxRounds = integer(values.get("--max-rounds"), "--max-rounds");
    if (typeof maxRounds === "string") {
      writeErr(`dabbler session plan amend: ${maxRounds}\n`);
      return EXIT_USAGE;
    }
    // Two amendments, one per call. The cap belongs to the run, not to a
    // step: one moves what a step is measured against, the other how many
    // reviews the tree may still have -- and each carries its own reason.
    if (maxRounds !== null && stepId !== undefined) {
      writeErr(
        "dabbler session plan amend: argument --max-rounds: not allowed with argument --step\n",
      );
      return EXIT_USAGE;
    }
    const remainingFile = values.get("--remaining-file");
    if (remainingFile !== undefined && (stepId !== undefined || maxRounds !== null)) {
      writeErr(
        "dabbler session plan amend: argument --remaining-file: not allowed with argument " +
          `${stepId !== undefined ? "--step" : "--max-rounds"}\n`,
      );
      return EXIT_USAGE;
    }
    const missing = [
      stepId === undefined && maxRounds === null && remainingFile === undefined ? "--step" : null,
      reason === undefined ? "--reason" : null,
    ].filter((flag): flag is string => flag !== null);
    if (missing.length > 0) {
      // An amendment for no stated reason is a bar moved for nothing -- so
      // neither is optional.
      writeErr(
        `dabbler session plan amend: the following arguments are required: ${missing.join(", ")}
`,
      );
      return EXIT_USAGE;
    }
    const files = values.get("--files");
    return planAmend(sessionsDir, {
      stepId: stepId ?? null,
      files:
        files === undefined
          ? null
          : files.split(",").map((entry) => entry.trim()).filter((entry) => entry !== ""),
      checksFile: values.get("--checks-file") ?? null,
      maxRounds,
      remainingFile: remainingFile ?? null,
      reason: reason as string,
      sessionNumber,
    });
  }

  if (subcommand === "plan") {
    const body = values.get("--body");
    const bodyFile = values.get("--body-file");
    if (body !== undefined && bodyFile !== undefined) {
      writeErr(
        "dabbler session plan: argument --body-file: not allowed with argument --body\n",
      );
      return EXIT_USAGE;
    }
    if (body === undefined && bodyFile === undefined) {
      writeErr("dabbler session plan: one of the arguments --body --body-file is required\n");
      return EXIT_USAGE;
    }
    return plan(sessionsDir, { body: body ?? null, bodyFile: bodyFile ?? null });
  }

  if (subcommand === "close") {
    return close(sessionsDir, {
      dryRun: switches.has("--dry-run"),
      forced: switches.has("--force"),
      engine: !personIsPresent(),
    });
  }

  if (subcommand === "hold-release") {
    const reason = values.get("--reason");
    if (reason === undefined) {
      writeErr("dabbler session hold-release: the following arguments are required: --reason\n");
      return EXIT_USAGE;
    }
    return holdRelease(sessionsDir, { reason, engine: !personIsPresent() });
  }

  if (subcommand === "waive") {
    const reason = values.get("--reason");
    if (reason === undefined) return waiveCard(sessionsDir);
    return waiveStop(sessionsDir, { reason, engine: !personIsPresent() });
  }

  if (subcommand === "handover") {
    const reason = values.get("--reason");
    if (reason === undefined) {
      writeErr("dabbler session handover: the following arguments are required: --reason\n");
      return EXIT_USAGE;
    }
    return handover(sessionsDir, {
      reason,
      engine: values.get("--engine") ?? null,
      model: values.get("--model") ?? null,
      provider: values.get("--provider") ?? null,
      effort: values.get("--effort") ?? null,
      contextSize: values.get("--context-size") ?? null,
      byEngine: !personIsPresent(),
    });
  }

  if (subcommand === "launch") {
    const purpose = values.get("--for");
    if (purpose === undefined || !(LAUNCH_PURPOSES as readonly string[]).includes(purpose)) {
      writeErr(`dabbler session launch: argument --for: expected one of ${LAUNCH_PURPOSES.join(", ")}\n`);
      return EXIT_USAGE;
    }
    const about = integer(values.get("--session"), "--session");
    if (typeof about === "string") {
      writeErr(`dabbler session launch: ${about}\n`);
      return EXIT_USAGE;
    }
    const repoRoot = repoRootFromSessionsDir(sessionsDir);
    const engine = explainEngine(values.get("--engine") ?? null, repoRoot).transport;
    if (!engine) {
      writeErr(
        "dabbler session launch: the following arguments are required: --engine\n" +
          "  Neither this checkout nor this machine has chosen an engine.\n",
      );
      return EXIT_USAGE;
    }
    const model = values.get("--model") ?? "";
    // The engine's own list, as the Configuration rows read it: the alias
    // floor and an unread list name nothing, so they refuse nothing.
    const authoring = configurationNode(repoRoot, { engine })["authoring"] as Record<string, unknown> | undefined;
    const listed =
      authoring === undefined || authoring["enumeration"] === ENUMERATION_CLI_ALIASES || authoring["unavailable"]
        ? []
        : (Array.isArray(authoring["candidates"]) ? (authoring["candidates"] as Array<Record<string, unknown>>) : [])
            .map((candidate) => candidate["model"])
            .filter((id): id is string => typeof id === "string");
    const mechanicModel = purpose === "mechanic" ? mechanicChoicesOf(repoRoot).mechanicModel : null;
    const line = launchLine({
      purpose: purpose as LaunchPurpose,
      engine,
      model,
      listed,
      modelRow: mechanicModel !== null && mechanicModel.trim() === model.trim() ? "mechanic" : "authoring",
      ...(about === null ? {} : { session: about }),
      ...(purpose === "session" ? { dials: dialsInUse(launchDials(sessionsDir, engine, model || null)) } : {}),
      repoRoot,
      sessionsDir,
    });
    if (typeof line === "string") {
      writeErr(`launch: refused -- ${line}\n`);
      return EXIT_USAGE;
    }
    writeOut(`${JSON.stringify(line, null, 2)}\n`);
    return 0;
  }

  if (subcommand === "defect-report") {
    const named = integer(values.get("--session"), "--session");
    if (typeof named === "string") {
      writeErr(`dabbler session defect-report: ${named}\n`);
      return EXIT_USAGE;
    }
    const options = { sessionNumber: named ?? sessionNumber, rollingBack: switches.has("--rolling-back") };
    if (!switches.has("--json")) return defectReport(sessionsDir, options);
    const answer: DefectReportAnswer = { file: null, reportsTo: null, said: "" };
    const code = await divertOut(() => defectReport(sessionsDir, { ...options, answer }));
    if (code === 0) writeOut(`${JSON.stringify({ file: answer.file, reports_to: answer.reportsTo, said: answer.said })}\n`);
    return code;
  }

  if (subcommand === "rollback") {
    const positional = integer(parsed.positional[0], "session_number");
    if (typeof positional === "string") {
      writeErr(`dabbler session rollback: ${positional}\n`);
      return EXIT_USAGE;
    }
    const reason = values.get("--reason");
    if (reason === undefined) {
      writeErr("dabbler session rollback: the following arguments are required: --reason\n");
      return EXIT_USAGE;
    }
    return rollback(sessionsDir, {
      reason,
      sessionNumber: positional ?? sessionNumber ?? null,
      engine: !personIsPresent(),
      dryRun: switches.has("--dry-run"),
      asOf: values.get("--as-of") ?? null,
    });
  }

  if (subcommand === "cancel" || subcommand === "restore") {
    const positional = integer(parsed.positional[0], "session_number");
    if (typeof positional === "string") {
      writeErr(`dabbler session ${subcommand}: ${positional}\n`);
      return EXIT_USAGE;
    }
    // A cancel that names no session is the one in flight's: a stop is about
    // one session, and the command it prints needs nothing typed into it but
    // the reason. A restore names its session, because nothing in flight is one.
    const inFlight = subcommand === "cancel" ? readSessionState(sessionsDir)?.["currentSession"] : null;
    const target = positional ?? sessionNumber ?? (typeof inFlight === "number" ? inFlight : null);
    if (target === null) {
      writeErr(
        `dabbler session ${subcommand}: the following arguments are required: session_number\n`,
      );
      return EXIT_USAGE;
    }
    if (subcommand === "restore") {
      return restore(sessionsDir, target, { reason: values.get("--reason") ?? "" });
    }
    const reason = values.get("--reason");
    if (reason === undefined) {
      writeErr("dabbler session cancel: the following arguments are required: --reason\n");
      return EXIT_USAGE;
    }
    return cancel(sessionsDir, target, { reason, force: switches.has("--force"), engine: !personIsPresent() });
  }

  if (subcommand === "migrate") {
    const legacy = parsed.positional[0];
    if (legacy === undefined) {
      writeErr(
        "dabbler session migrate: the following arguments are required: legacy_set_dir\n",
      );
      return EXIT_USAGE;
    }
    return migrate(legacy, sessionsDir, { dryRun: switches.has("--dry-run") });
  }

  if (subcommand === "start") {
    if (!switches.has("--json")) return startCommand(sessionsDir, values, switches, sessionNumber);
    // One JSON object on stdout and nothing else: what the start said on the
    // way goes to stderr, and the refusal and its ways on are fields.
    const answer: StartAnswer = { registered: false, refusal: null, waysOn: [], startingPoint: false };
    const code = await divertOut(() => startCommand(sessionsDir, values, switches, sessionNumber, answer));
    writeOut(
      `${JSON.stringify({
        // The start's own answer, not the exit code: a release session is
        // registered and then driven, and a drive that stops leaves it registered.
        registered: answer.registered,
        // The session registered, so an interface ties the engine it opens to
        // that session whichever row the start was pressed on.
        session: answer.registered ? (answer.session ?? null) : null,
        refusal: answer.refusal,
        starting_point: answer.startingPoint,
        ways_on: answer.waysOn.map((on) => ({ way: on.way, args: ["session", ...argv, on.flag] })),
      })}\n`,
    );
    return code;
  }

  if (subcommand === "next") {
    if (values.has("--max-rounds")) {
      writeErr(`dabbler session next: ${CAP_NOT_TYPEABLE}\n`);
      return EXIT_USAGE;
    }
    return sessionNext(sessionsDir, {
      engine: values.get("--engine") ?? null,
      provider: values.get("--provider") ?? null,
      model: values.get("--model") ?? null,
      effort: values.get("--effort") ?? null,
      contextSize: values.get("--context-size") ?? null,
      transport: values.get("--transport") ?? null,
      waitInCallMs: WAIT_IN_CALL_MS,
    });
  }

  if (subcommand === "wait") {
    // The AI's side of the mailbox: run in the background, so the chat stays
    // free, and re-armed after each answer. It reads and never writes.
    return sessionWait(sessionsDir);
  }

  if (subcommand === "run") {
    // One command, the whole session: the developer's vocabulary is start,
    // interact, cancel -- `run` is the start that stays. Identity comes
    // from the record (the registered orchestrator), never from a flag: a
    // person should not have to remember what the ledger already knows.
    return runWholeSession(sessionsDir, {
      maxInvocations: (() => {
        const parsed = integer(values.get("--max-invocations"), "--max-invocations");
        return typeof parsed === "string" ? null : parsed;
      })(),
      showEngine: values.get("--show-engine") ?? null,
      mailbox: switches.has("--mailbox"),
    });
  }

  if (subcommand === "drive") {
    // Before anything else this call requires: a flag that no longer works
    // is what the person needs told, whatever else they left out.
    if (values.has("--max-rounds")) {
      writeErr(`dabbler session drive: ${CAP_NOT_TYPEABLE}\n`);
      return EXIT_USAGE;
    }
    const engine = values.get("--engine");
    if (engine === undefined) {
      writeErr("dabbler session drive: the following arguments are required: --engine\n");
      return EXIT_USAGE;
    }
    const maxInvocations = integer(values.get("--max-invocations"), "--max-invocations");
    if (typeof maxInvocations === "string") {
      writeErr(`dabbler session drive: ${maxInvocations}\n`);
      return EXIT_USAGE;
    }
    const showEngine = values.get("--show-engine");
    if (showEngine !== undefined && !(ENGINE_OUTPUT_MODES as readonly string[]).includes(showEngine)) {
      writeErr(
        `dabbler session drive: argument --show-engine: invalid choice: '${showEngine}' ` +
          `(choose from ${ENGINE_OUTPUT_MODES.join(", ")})\n`,
      );
      return EXIT_USAGE;
    }
    const model = values.get("--model") ?? null;
    const engineArgv = values.get("--engine-argv");
    let adapter: Engine;
    if (engineArgv !== undefined) {
      try {
        adapter = commandEngine(shlexSplit(engineArgv));
      } catch (error) {
        writeErr(
          `dabbler session drive: --engine-argv: ${error instanceof Error ? error.message : String(error)}\n`,
        );
        return EXIT_USAGE;
      }
    } else {
      const built = builtInEngine(engine, model, {
        dials: dialsInUse(
          launchDials(sessionsDir, engine, model, {
            effort: values.get("--effort") ?? null,
            contextSize: values.get("--context-size") ?? null,
          }),
        ),
      });
      if (typeof built === "string") {
        writeErr(`dabbler session drive: ${built}\n`);
        return EXIT_USAGE;
      }
      adapter = built;
    }
    return driveSession(sessionsDir, {
      engine,
      provider: values.get("--provider") ?? null,
      model,
      effort: values.get("--effort") ?? null,
      contextSize: values.get("--context-size") ?? null,
      adapter,
      engineOutput: (showEngine as EngineOutput | undefined) ?? null,
      maxInvocations,
      transport: values.get("--transport") ?? null,
    });
  }

  if (subcommand === "interrupt") {
    const reason = values.get("--reason");
    if (reason === undefined) {
      writeErr("dabbler session interrupt: the following arguments are required: --reason\n");
      return EXIT_USAGE;
    }
    return interrupt(sessionsDir, { reason, sessionNumber, stop: switches.has("--stop") });
  }

  if (subcommand === "rebaseline") {
    const reason = values.get("--reason");
    if (reason === undefined) {
      writeErr(
        "dabbler session rebaseline: the following arguments are required: --reason\n",
      );
      return EXIT_USAGE;
    }
    return rebaseline(sessionsDir, { reason, by: values.get("--by") ?? null, sessionNumber, paths: parsed.paths });
  }

  if (subcommand === "report") {
    const answerFile = values.get("--answer-file");
    const required =
      answerFile === undefined
        ? ["--seq", "--step", "--status", "--notes"]
        : ["--seq"];
    const missing = required.filter((flag) => !values.has(flag));
    if (missing.length > 0) {
      writeErr(
        `dabbler session report: the following arguments are required: ${missing.join(", ")}` +
          (answerFile === undefined ? " (or --answer-file, for a plan or a disposition)" : "") +
          "\n",
      );
      return EXIT_USAGE;
    }
    const seq = integer(values.get("--seq"), "--seq");
    if (typeof seq === "string") {
      writeErr(`dabbler session report: ${seq}\n`);
      return EXIT_USAGE;
    }
    // Chained, the answer is also the request for what follows it.
    const answer = switches.has("--next") ? reportAndNext : report;
    if (answerFile !== undefined) {
      const stepFlags = ["--step", "--status", "--files", "--notes", "--tests"].filter((flag) =>
        values.has(flag),
      );
      if (stepFlags.length > 0) {
        writeErr(
          `dabbler session report: argument --answer-file: not allowed with ${stepFlags.join(", ")}\n`,
        );
        return EXIT_USAGE;
      }
      return answer(sessionsDir, { seq: seq!, answerFile, sessionNumber });
    }
    return answer(sessionsDir, {
      seq: seq!,
      stepId: values.get("--step")!,
      status: values.get("--status")!,
      // Absent: the framework takes the step's files from the diff it computes.
      files: values.has("--files") ? values.get("--files")!.split(",") : null,
      testsRun: values.get("--tests") ?? null,
      notes: values.get("--notes")!,
      sessionNumber,
    });
  }

  if (subcommand === "decision") {
    const decider = values.get("--decider");
    const headline = values.get("--headline");
    const missing = [
      decider === undefined ? "--decider" : null,
      headline === undefined ? "--headline" : null,
    ].filter((name): name is string => name !== null);
    if (missing.length > 0) {
      writeErr(
        `dabbler session decision: the following arguments are required: ${missing.join(", ")}\n`,
      );
      return EXIT_USAGE;
    }
    if (!DECIDERS.includes(decider!)) {
      writeErr(
        `dabbler session decision: argument --decider: invalid choice: ` +
          `'${decider}' (choose from ${DECIDERS.map((d) => `'${d}'`).join(", ")})\n`,
      );
      return EXIT_USAGE;
    }
    const body = values.get("--body");
    const bodyFile = values.get("--body-file");
    if (body !== undefined && bodyFile !== undefined) {
      writeErr(
        "dabbler session decision: argument --body-file: not allowed with argument --body\n",
      );
      return EXIT_USAGE;
    }
    if (body === undefined && bodyFile === undefined) {
      writeErr(
        "dabbler session decision: one of the arguments --body --body-file is required\n",
      );
      return EXIT_USAGE;
    }
    return decision(sessionsDir, {
      decider: decider!,
      headline: headline!,
      body: body ?? null,
      bodyFile: bodyFile ?? null,
      model: values.get("--model") ?? null,
      provider: values.get("--provider") ?? null,
      decidedOn: values.get("--decided-on") ?? null,
      backfillReason: values.get("--backfill-reason") ?? null,
      sessionNumber,
    });
  }

  // Every subcommand in SUMMARY has returned by here.
  writeErr(`dabbler session: '${subcommand}' is not a subcommand\n\n${usage()}`);
  return EXIT_USAGE;
}

export { EXIT_BOUNDARY };

/** `dabbler session start`: register the session, and drive a release session to its close. */
async function startCommand(
  sessionsDir: string,
  values: ReadonlyMap<string, string>,
  switches: ReadonlySet<string>,
  sessionNumber: number | null,
  answer?: StartAnswer,
): Promise<number> {
  // The flag, then this checkout's choice, then this machine's default --
  // the layers every choice is read through, from files this router reads
  // for itself, so a start typed at a shell sees what the editor's pane set.
  // The flag still wins, because a person who typed one meant it.
  // A release session is the framework's alone: no engine is asked for,
  // and the start drives it through the publish to its close.
  const releasing = releaseSessionToStart(sessionsDir, sessionNumber ?? null);
  const engine =
    explainEngine(values.get("--engine") ?? null, repoRootFromSessionsDir(sessionsDir)).transport ||
    (releasing !== null ? RELEASE_ENGINE : undefined);
  if (engine === undefined) {
    writeErr(
      "dabbler session start: the following arguments are required: --engine\n" +
        "  Neither this checkout nor this machine has chosen an engine. Set one\n" +
        "  once, and every start here uses it:\n" +
        "    dabbler configure --engine <claude-code|copilot|codex>\n",
    );
    return EXIT_USAGE;
  }
  const totalSessions = integer(values.get("--total-sessions"), "--total-sessions");
  if (typeof totalSessions === "string") {
    writeErr(`dabbler session start: ${totalSessions}\n`);
    return EXIT_USAGE;
  }
  const started = await start(sessionsDir, {
    engine,
    provider: values.get("--provider") ?? null,
    model: values.get("--model") ?? null,
    effort: values.get("--effort") ?? null,
    contextSize: values.get("--context-size") ?? null,
    reviewerTransport: values.get("--reviewer-transport") ?? null,
    reviewerModel: values.get("--reviewer-model") ?? null,
    auxiliaryModel: values.get("--auxiliary-model") ?? null,
    sessionNumber,
    totalSessions,
    mergeOrigin: switches.has("--merge-origin"),
    commitChanges: switches.has("--commit-changes"),
    undoChanges: switches.has("--undo-changes"),
    byEngine: !personIsPresent(),
    ...(answer === undefined ? {} : { answer }),
  });
  if (answer) answer.registered = started === 0;
  if (started === 0 && releasing === null && answer === undefined) {
    // Typed at a shell, the person opens the CLI themselves, and a choice
    // nobody passes on it is a choice that did not happen.
    const model = authorInFlight(sessionsDir)?.["model"];
    const flags = dialArgs(engine, dialsInUse(launchDials(sessionsDir, engine, typeof model === "string" ? model : null)));
    if (flags.length > 0) writeOut(`start: a CLI you open yourself takes them as: ${engineProgram(engine) ?? engine} ${flags.join(" ")}\n`);
  }
  if (started !== 0 || releasing === null) return started;
  // Driven here, one call after another, until the instruction on the
  // record is not a wait: the release's `done`, or a stop.
  const repoRoot = repoRootFromSessionsDir(sessionsDir);
  for (;;) {
    const code = await sessionNext(sessionsDir, { waitInCallMs: WAIT_IN_CALL_MS });
    if (code !== 0 || readInstruction(repoRoot, releasing.number)?.kind !== "wait") return code;
  }
}
