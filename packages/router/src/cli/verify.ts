// `dabbler verify …` -- the cross-provider verification loop's command line.
//
// Four commands share one entry point: the bare round, `dispute`, `prepare`
// and `step`. The ones that ended the loop at the cap are refused by name,
// each with what a person does now, because "invalid choice" would read like
// an oversight rather than a decision.

import { SessionsRootNotFoundError, resolveSessionsDir } from "../evidence.ts";
import { VALID_TRANSPORTS } from "../config.ts";
import {
  EXIT_OK,
  EXIT_USAGE,
} from "../verify/errors.ts";
import { DECIDE_WHERE } from "../land.ts";
import { recordDispute } from "../verify/disputes.ts";
import { runPrepare } from "../verify/prepare.ts";
import { runRound } from "../verify/rounds.ts";
import {
  runStepAmend,
  runStepClose,
  runStepGuardCommit,
  runStepOpen,
  runStepStatus,
} from "../verify/steps.ts";
import { writeErr, writeOut } from "./output.ts";

/** `--flag value`, `--flag=value`, repeatable flags, and the bare switches. */
interface Parsed {
  readonly values: Map<string, string>;
  readonly repeated: Map<string, string[]>;
  readonly switches: Set<string>;
  readonly positional: string[];
}

const REPEATABLE = new Set(["--evidence", "--add-file"]);
const SWITCHES = new Set(["-h", "--help"]);

/**
 * Which flags each command takes, so an unknown one is refused rather than
 * dropped -- and an abbreviated one is resolved rather than refused.
 *
 * argparse does BOTH, and the port has to do both or it is drift in one of
 * two directions. It errors on an unrecognized argument, which is the
 * behaviour worth keeping: a flag that did nothing would leave the operator
 * believing it had, and nothing in the record would say it was ignored. It
 * also accepts any unambiguous prefix.
 */
function resolveFlag(
  name: string,
  allowed: readonly string[],
): { name: string } | { error: string } {
  if (allowed.includes(name)) return { name };
  const matches = allowed.filter((flag) => flag.startsWith(name));
  if (matches.length === 1) return { name: matches[0] as string };
  if (matches.length > 1) {
    return {
      error: `ambiguous option: ${name} could match ${matches.join(", ")}`,
    };
  }
  return { error: `unrecognized arguments: ${name}` };
}

function parseArgs(
  argv: readonly string[],
  allowed: readonly string[],
): Parsed | string {
  const values = new Map<string, string>();
  const repeated = new Map<string, string[]>();
  const switches = new Set<string>();
  const positional: string[] = [];

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index] as string;
    if (!token.startsWith("--") && token !== "-h") {
      positional.push(token);
      continue;
    }
    if (SWITCHES.has(token)) {
      switches.add(token);
      continue;
    }
    const equals = token.indexOf("=");
    const written = equals === -1 ? token : token.slice(0, equals);
    const resolved = resolveFlag(written, allowed);
    if ("error" in resolved) return resolved.error;
    const name = resolved.name;
    let value: string;
    if (equals !== -1) {
      value = token.slice(equals + 1);
    } else {
      const next = argv[index + 1];
      if (next === undefined) return `argument ${name}: expected one argument`;
      value = next;
      index += 1;
    }
    if (REPEATABLE.has(name)) {
      const existing = repeated.get(name) ?? [];
      existing.push(value);
      repeated.set(name, existing);
      continue;
    }
    values.set(name, value);
  }
  return { values, repeated, switches, positional };
}


/** Every command takes it; the sessions root is derived when it is absent. */
const SESSIONS_DIR = "--sessions-dir";


function usage(): string {
  return [
    "usage: dabbler verify [--sessions-dir DIR] [--transport T]",
    "       dabbler verify dispute --round N --finding F --grounds TEXT --evidence PATH",
    "       dabbler verify prepare [--claims FILE]",
    "       dabbler verify step <open|close|status|amend|guard-commit>",
    "",
    "one cross-provider verification round; the loop continues on re-invocation",
    "",
    "A session gets the rounds its configuration says, three unless it says",
    "otherwise. When they are used up, each item still open becomes a card a",
    "person decides, and the session finishes held: committed, and not pushed.",
    "",
  ].join("\n");
}

function resolvedSessions(
  prefix: string,
  parsed: Parsed,
): { dir: string } | { code: number } {
  try {
    return { dir: resolveSessionsDir(parsed.values.get(SESSIONS_DIR) ?? null) };
  } catch (error) {
    if (!(error instanceof SessionsRootNotFoundError) && !(error instanceof Error)) {
      throw error;
    }
    writeErr(`${prefix}: ${(error as Error).message}\n`);
    return { code: EXIT_USAGE };
  }
}

/** An integer flag as argparse's `type=int` reads it, or null when absent. */
function integerFlag(parsed: Parsed, name: string): number | null | "invalid" {
  const raw = parsed.values.get(name);
  if (raw === undefined) return null;
  if (!/^[+-]?\d+$/.test(raw.trim())) return "invalid";
  return Number.parseInt(raw.trim(), 10);
}

function transportFlag(parsed: Parsed): string | null | "invalid" {
  const raw = parsed.values.get("--transport");
  if (raw === undefined) return null;
  return (VALID_TRANSPORTS as readonly string[]).includes(raw) ? raw : "invalid";
}

function transportRefusal(prefix: string): number {
  writeErr(
    `${prefix}: argument --transport: invalid choice (choose from ` +
      `${VALID_TRANSPORTS.map((name) => `'${name}'`).join(", ")})\n`,
  );
  return EXIT_USAGE;
}

async function disputeMain(argv: readonly string[]): Promise<number> {
  const parsed = parseArgs(argv, [
    SESSIONS_DIR, "--round", "--finding", "--grounds", "--evidence",
  ]);
  if (typeof parsed === "string") {
    writeErr(`dabbler verify dispute: ${parsed}\n`);
    return EXIT_USAGE;
  }
  const round = integerFlag(parsed, "--round");
  const finding = integerFlag(parsed, "--finding");
  const grounds = parsed.values.get("--grounds");
  if (round === null || finding === null || grounds === undefined) {
    writeErr(
      "dabbler verify dispute: the following arguments are required: " +
        "--round, --finding, --grounds\n",
    );
    return EXIT_USAGE;
  }
  if (round === "invalid" || finding === "invalid") {
    writeErr("dabbler verify dispute: --round and --finding take integers\n");
    return EXIT_USAGE;
  }
  const resolved = resolvedSessions("verify dispute", parsed);
  if ("code" in resolved) return resolved.code;
  // A person at a terminal has already read the refusal; the exit is all
  // the shell wants. The words it carries beside the exit are for the
  // driver, which has a record to put them on.
  return recordDispute(resolved.dir, {
    roundNumber: round,
    findingIndex: finding,
    grounds,
    evidence: parsed.repeated.get("--evidence") ?? [],
  }).exit;
}

async function prepareMain(argv: readonly string[]): Promise<number> {
  // There is no --change-id flag, and this is the message that says so:
  // "unrecognized arguments" would read like an oversight.
  for (const token of argv) {
    if (token === "--change-id" || token.startsWith("--change-id=")) {
      writeErr(
        "verify prepare: refused -- there is no --change-id option. " +
          "The change-id is derived from the reviewed tree; a supplied " +
          "value is refused rather than honoured.\n",
      );
      return EXIT_USAGE;
    }
  }
  const parsed = parseArgs(argv, [SESSIONS_DIR, "--claims"]);
  if (typeof parsed === "string") {
    writeErr(`dabbler verify prepare: ${parsed}\n`);
    return EXIT_USAGE;
  }
  const resolved = resolvedSessions("verify prepare", parsed);
  if ("code" in resolved) return resolved.code;
  return runPrepare(resolved.dir, {
    claimsPath: parsed.values.get("--claims") ?? null,
  });
}

/** What a card is, and what deciding it does: the end of every sentence below. */
const DECIDE =
  `Decide it ${DECIDE_WHERE}: Approve keeps the work, and Insert session has a new session work on it and be reviewed.`;

/** The commands that ended the loop at the cap, each with what a person does now. */
const REMOVED: ReadonlyMap<string, string> = new Map([
  [
    "reopen",
    `no session gets more rounds, and no closed session is reviewed again. What was still open is on a card. ${DECIDE}`,
  ],
  ["person-review", `your sign-off is a decision on a card. Read the work, then decide. ${DECIDE}`],
  [
    "adjudicate",
    "there is nothing to run. The framework has the Auxiliary Reviewer judge a dispute as soon as the reviewer keeps " +
      `its finding, and one nobody could judge is on a card. ${DECIDE}`,
  ],
  ["judge", `a dispute the Auxiliary Reviewer could not judge is on a card. ${DECIDE}`],
  [
    "waive",
    `what no review accepted is on a card. ${DECIDE} Where a session is stopped because no review can be made, ` +
      '`dabbler session waive --reason "<why>"` lets it finish held.',
  ],
]);

const MAX_ROUNDS_GONE =
  "argument --max-rounds: gone -- a session gets the rounds `verification.settings.max_rounds` says, three unless " +
  `it says otherwise. What is open after the last is on a card. ${DECIDE}`;

const STEP_VERBS = ["open", "close", "status", "amend", "guard-commit"];

async function stepMain(argv: readonly string[]): Promise<number> {
  const [verb, ...rest] = argv;
  if (verb === undefined || !STEP_VERBS.includes(verb)) {
    writeErr(
      `dabbler verify step: invalid choice ${verb === undefined ? "" : `'${verb}'`}` +
        ` (choose from ${STEP_VERBS.map((name) => `'${name}'`).join(", ")})\n`,
    );
    return EXIT_USAGE;
  }
  if (verb === "guard-commit") return runStepGuardCommit();

  // Per step verb, as argparse declares them: only `open` takes `--step`
  // and only `amend` takes `--add-file` and `--reason`. One shared list
  // would make `--s` ambiguous under `amend`, where Python resolves it.
  const parsed = parseArgs(rest, [
    SESSIONS_DIR,
    ...(verb === "open" ? ["--step"] : []),
    ...(verb === "amend" ? ["--add-file", "--reason"] : []),
  ]);
  if (typeof parsed === "string") {
    writeErr(`dabbler verify step ${verb}: ${parsed}\n`);
    return EXIT_USAGE;
  }
  const resolved = resolvedSessions(`verify step ${verb}`, parsed);
  if ("code" in resolved) return resolved.code;

  if (verb === "open") {
    const stepId = parsed.values.get("--step");
    if (stepId === undefined) {
      writeErr(
        "dabbler verify step open: the following arguments are required: --step\n",
      );
      return EXIT_USAGE;
    }
    return runStepOpen(resolved.dir, stepId);
  }
  if (verb === "close") return runStepClose(resolved.dir);
  if (verb === "amend") {
    const reason = parsed.values.get("--reason");
    if (reason === undefined) {
      writeErr(
        "dabbler verify step amend: the following arguments are required: --reason\n",
      );
      return EXIT_USAGE;
    }
    const addFiles = parsed.repeated.get("--add-file") ?? [];
    if (addFiles.length === 0) {
      writeErr(
        "verify step amend: refused -- an amendment must carry the " +
          "change it makes. Name the path(s) with --add-file.\n",
      );
      return EXIT_USAGE;
    }
    return runStepAmend(resolved.dir, { reason, addedFiles: addFiles });
  }
  return runStepStatus(resolved.dir);
}

export async function verifyVerb(argv: string[]): Promise<number> {
  const [first, ...rest] = argv;
  if (first === "dispute") return disputeMain(rest);
  const removed = REMOVED.get(first ?? "");
  if (removed !== undefined) {
    writeErr(`dabbler verify ${first}: gone -- ${removed}\n`);
    return EXIT_USAGE;
  }
  if (first === "prepare") return prepareMain(rest);
  if (first === "step") return stepMain(rest);

  if (argv.some((token) => token === "--max-rounds" || token.startsWith("--max-rounds="))) {
    writeErr(`dabbler verify: ${MAX_ROUNDS_GONE}\n`);
    return EXIT_USAGE;
  }
  const parsed = parseArgs(argv, [SESSIONS_DIR, "--transport"]);
  if (typeof parsed === "string") {
    writeErr(`dabbler verify: ${parsed}\n`);
    return EXIT_USAGE;
  }
  if (parsed.switches.has("-h") || parsed.switches.has("--help")) {
    writeOut(usage());
    return EXIT_OK;
  }
  if (parsed.positional.length > 0) {
    writeErr(
      `dabbler verify: unrecognized arguments: ${parsed.positional.join(" ")}\n\n` +
        usage(),
    );
    return EXIT_USAGE;
  }
  const transport = transportFlag(parsed);
  if (transport === "invalid") return transportRefusal("dabbler verify");
  const resolved = resolvedSessions("verify", parsed);
  if ("code" in resolved) return resolved.code;
  return runRound(resolved.dir, { transport });
}
