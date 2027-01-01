// `dabbler consult` -- what an AI opened to consult reads before anything else.
//
// It changes nothing and bills nothing. Every fact in it is read from
// `buildProjection`, the reading `dabbler status` prints, so the brief and
// the Work Explorer cannot disagree about where a repository is.
//
// Plan edits are permitted only while no session is in progress, the running
// session's own section excepted, whose edit is a proposal with a card:
// `session-plan.md` is not ledger bookkeeping, so an edit made while a step's
// checks run moves the tree they prove, and one made between instructions is
// counted in the step's change set and lands in that session's diff.

import "../approvedPlan.ts";
import {
  SESSION_PLAN_FILENAME,
  SessionsRootNotFoundError,
  lineOfSessionsDir,
  mainSessionsDirFor,
  repoRootFromSessionsDir,
  resolveSessionsDir,
} from "../evidence.ts";
import { readRun } from "../driver.ts";
import {
  LedgerError,
  readAdvice,
  readExceptions,
} from "../ledger.ts";
import { repoRelativePath, runsRel, sessionId } from "../journal.ts";
import { buildProjection } from "../progress.ts";
import { writeErr, writeOut } from "./output.ts";
import { statSync } from "node:fs";
import { basename, relative } from "node:path";

const EXIT_OK = 0;
const EXIT_USAGE = 2;

const PROJECT_PLAN_FILENAME = "project-work-plan.md";

function usage(): string {
  return [
    "usage: dabbler consult [-h] [--sessions-dir SESSIONS_DIR] [--session N]",
    "",
    "Print the brief an AI opened to consult reads first. Changes nothing.",
    "",
    "options:",
    "  -h, --help            show this help message and exit",
    "  --sessions-dir SESSIONS_DIR",
    "                        the repository's sessions root; derived from the",
    "                        working directory when omitted",
    "  --session N           the session the consult is about",
    "",
  ].join("\n");
}

type Row = Record<string, unknown>;

/**
 * What a rollback keeps, for a consult that recommends one: the person
 * weighs it as a loss, and the work is found again rather than brought back.
 */
const ROLLBACK_KEEPS =
  "- `dabbler session rollback` keeps the work: what no commit holds goes on the local branch " +
  "`dabbler/rolled-back/s<N>-<time>`, and comes back with `git checkout <branch> -- <paths>` or a " +
  "cherry-pick. Say so to the person when you recommend one.";

/** The blocked task row's words: the router's one rendering of a standing stop. */
function standingStop(session: Row): string | null {
  const tasks = Array.isArray(session["tasks"]) ? (session["tasks"] as Row[]) : [];
  const blocked = tasks.find(
    // A step's own row is its report, never a stop.
    (task) => task["state"] === "blocked" && !String(task["stepId"]).startsWith("work:"),
  );
  return blocked === undefined ? null : String(blocked["intent"]);
}

/**
 * Where an exception to the standing stop is: checked, authorised
 * -- and the files that say so, so a consult opened to help the person decide
 * reads what the person reads.
 */
function exceptionLines(repoRoot: string, number: number): string[] {
  const at = readRun(repoRoot, number)?.stop?.at ?? null;
  const ofThisStop = (row: Row): boolean => (row["stop"] as Row)["at"] === at;
  let advice: Row[] = [];
  let waivers: Row[] = [];
  try {
    advice = readAdvice(repoRoot, number).filter(ofThisStop);
    waivers = readExceptions(repoRoot, number).filter(ofThisStop);
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
  }
  const latest = advice.at(-1);
  const state = [
    latest === undefined
      ? "not checked"
      : latest["adviser"] === null
        ? "a check was asked for and the adviser could not be reached"
        : latest["answer"] === null
          ? "a check was run and the adviser's answer could not be used"
          : "checked by an adviser",
    waivers.length > 0 ? "authorised by a person" : "not authorised",
  ].join(", ");
  return [
    `- An exception to this stop: ${state}. ` +
      `The advice and any waiver are in \`${runsRel(repoRoot)}/s${number}/exceptions.jsonl\`. \`dabbler session waive\` with no reason ` +
      "prints the card the person reads, and changes nothing.",
  ];
}

function describeSession(session: Row, repoRoot: string, line: string | null): string[] {
  const lines = [
    `- Session ${sessionId(session["number"] as number, line)}, "${String(session["title"])}": ${String(session["status"])}.`,
    "- A consult never runs `dabbler session next` and never carries this session on. Where the person wants " +
      "another AI to finish it, the person stops it and hands it over: `dabbler session handover --engine " +
      '<engine> --model <model> --reason "<why>"`.',
  ];
  const stop = standingStop(session);
  if (stop === null) return lines;
  const actor = String(session["stopActor"] ?? "operator");
  // Carrying on is said, to the AI, by the person: there is no button for it.
  const resume =
    actor === "engine"
      ? "the AI working the session clears this stop by answering again"
      : "ask the AI working the session to run `dabbler session next` to carry on";
  lines.push(
    `- It is stopped. ${stop}`,
    `- Stopped for: ${actor}.`,
    "- The forward exits: `dabbler session plan amend --remaining-file <path> --reason \"<why>\"`, " +
      "the author's own, for steps not yet reported that are the wrong steps; " +
      `${resume}.`,
    "- `dabbler session cancel --force` is the person's verb only. Never run it; name it to them if it is the way.",
    ROLLBACK_KEEPS,
    ...exceptionLines(repoRoot, session["number"] as number),
  );
  return lines;
}

/** The brief, as the text `dabbler consult` prints. */
export function consultBrief(sessionsDir: string, session?: number): string {
  const projection = buildProjection(sessionsDir);
  const repository = projection["repository"] as Row;
  const sessions = (projection["sessions"] as Row[]).filter((row) => Number.isInteger(row["number"]));
  const repoRoot = repoRootFromSessionsDir(sessionsDir);
  const root = (relative(repoRoot, sessionsDir) || ".").split("\\").join("/");
  const line = lineOfSessionsDir(sessionsDir);
  const mainRoot = repoRelativePath(repoRoot, mainSessionsDirFor(repoRoot));
  const current = repository["currentSession"] as number | null;
  const nextFree = sessions.reduce((max, row) => Math.max(max, row["number"] as number), 0) + 1;

  const now: string[] = [];
  if (current === null) {
    now.push(`- No session is in progress. ${String(repository["sessionsCompleted"])} of ${sessions.length} are complete.`);
  } else {
    const row = sessions.find((entry) => entry["number"] === current);
    if (row !== undefined) now.push(...describeSession(row, repoRoot, line));
  }
  if (session !== undefined && session !== current) {
    const row = sessions.find((entry) => entry["number"] === session);
    now.push(row === undefined ? `- There is no session ${sessionId(session, line)}.` : `- Asked about: session ${sessionId(session, line)}, "${String(row["title"])}": ${String(row["status"])}.`);
  }

  const planEdits =
    current === null
      ? "- Edit and commit the plan files when asked. No session is in progress, so an edit disturbs nothing."
      : `- Do NOT edit the plan files now. Session ${sessionId(current, line)} is in progress: an edit moves the tree its ` +
        "checks prove and lands in its diff. Draft the text in the chat, and write it once the session has closed. " +
        `The one exception is session ${sessionId(current, line)}'s own section of ${SESSION_PLAN_FILENAME}, where the person asks for the change: ` +
        "edit it and commit nothing. The edit is a proposal, and the session is held to it only once the person " +
        "approves it in the Waiting on You list.";

  return [
    `# Consult brief -- ${basename(repoRoot)}`,
    "",
    "You were opened to consult, not to orchestrate: run no waiter, start no session, answer no instruction.",
    "",
    "## Where things are",
    line === null
      ? "- Line of sessions: the main line."
      : `- Line of sessions: ${line}, a person's own line beside the main one. Plan its sessions in its own folder, and name ` +
        `them outside it as ${line}-<N>.`,
    `- Sessions root: ${root}/`,
    `- ${root}/${SESSION_PLAN_FILENAME}: the session plan, prose.`,
    ...(line === null
      ? [
          `- ${root}/${PROJECT_PLAN_FILENAME}: the project's work plan, prose.`,
          `- ${root}/sessions.json, activity-log.json, change-log.md, decisions-log.md: the router's alone.`,
        ]
      : [
          `- ${root}/sessions.json, activity-log.json, decisions-log.md: the router's alone.`,
          `- ${mainRoot}/: the main line's, with the project's work plan. Read it; plan nothing there. A release is a session of the main line.`,
        ]),
    `- ${runsRel(repoRoot)}/s<N>/ (driver/run.json carries a session's phase and stop): the router's alone.`,
    "- `dabbler status --sessions-dir " + root + "` prints the full reading this brief is taken from.",
    "",
    "## What is true now",
    ...now,
    "",
    "## How to plan a session",
    `- The next free number is ${nextFree}.`,
    "- Each session is a section headed `### Session <N> of <M>: <Title>`, M being the total, followed by " +
      "`Scope:`, then **Why.**, **What.**, **Non-goals.**, **Tests.** and **Releasable.** paragraphs. Read the last " +
      "section of the plan for the shape.",
    "- Where a session serves requirements or issues a tracker holds, its section may carry one line beginning `Refs:` " +
      "that names them, as in `Refs: REQ-12, #340`, all on that line. The framework copies the text onto the session's record and into its " +
      "commit message, and checks nothing about it. Leave the line out where there is nothing to name.",
    "- A planned session is committed as a plain commit, for a person to review.",
    "",
    "## The licence",
    "- Answer questions and read anything.",
    planEdits,
    "- Every file this consult changes is committed and pushed before the consultation ends, never left in " +
      "the tree: Start Session refuses a tree with uncommitted changes.",
    "- Change no code, no record under .dabbler/ or the router's files, and no verdict.",
    "- Work that changes code, including a fix the framework needs to clear a stop, becomes a planned session -- never your own edit.",
    "",
  ].join("\n");
}

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

export async function consultVerb(argv: string[]): Promise<number> {
  let explicit: string | undefined;
  let session: number | undefined;
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--help" || token === "-h") {
      writeOut(usage());
      return EXIT_OK;
    }
    if (token === "--sessions-dir" || token === "--session") {
      const next = argv[index + 1];
      if (next === undefined || next.startsWith("--")) {
        writeErr(`dabbler consult: argument ${token}: expected one argument\n`);
        return EXIT_USAGE;
      }
      index += 1;
      if (token === "--sessions-dir") {
        explicit = next;
        continue;
      }
      if (!/^[1-9]\d*$/.test(next) || !Number.isSafeInteger(Number(next))) {
        writeErr(`dabbler consult: argument --session: not a session number: ${next}\n`);
        return EXIT_USAGE;
      }
      session = Number(next);
      continue;
    }
    writeErr(`dabbler consult: unrecognized argument: ${token}\n\n${usage()}`);
    return EXIT_USAGE;
  }

  let sessionsDir: string;
  try {
    sessionsDir = resolveSessionsDir(explicit);
  } catch (error) {
    if (!(error instanceof SessionsRootNotFoundError)) throw error;
    writeErr(`consult: ${error.message}\n`);
    return EXIT_USAGE;
  }
  if (!isDirectory(sessionsDir)) {
    writeErr(`consult: not a directory: ${sessionsDir}\n`);
    return EXIT_USAGE;
  }
  writeOut(consultBrief(sessionsDir, session));
  return EXIT_OK;
}
