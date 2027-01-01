// The atomic land: the bytes the run of record tested are the bytes that
// land, and nothing else does.
//
// The judgment here is pure -- facts in, a refusal out -- so the land and
// its tests read one rule. The land asks three things of the tree it is
// about to commit: that nothing in it moved since the tree a round verified,
// that every suite it owes has a green run of record taken against exactly
// this tree, and that nothing it owes went stale.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";

import { STATE_FILENAME, lineOfSessionsDir, repoRootFromSessionsDir } from "./evidence.ts";
import { FRAMEWORK_TRAILER, TRANSCRIPTS_DIRNAME, isSessionRecordPath, repoRelativePath, runGit, sessionId, sessionTranscriptName } from "./journal.ts";
import { RELEASE_ENGINE } from "./projection.ts";
import { readRawSessionState } from "./sessionState.ts";
import { VERDICT_LEFT_TO_A_PERSON, VERDICT_REVIEWED_BY_PERSON, VERDICT_VERIFIED, verdictIsAPass } from "./verdict.ts";

export class LandError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LandError";
  }
}

// --- Held work -------------------------------------------------------------------

type Row = Readonly<Record<string, unknown>>;

/** One card on a session's row in `sessions.json`. */
export interface Card {
  readonly id: string;
  readonly question: string;
  readonly plan: string;
  readonly concern: string;
  readonly reason: string;
  readonly where: readonly string[];
  /** On a change to the session's plan nobody approved while it ran: the section as last approved, and as edited. */
  readonly change?: { readonly approved: string; readonly proposed: string };
  readonly decision?: { readonly choice: "approve" | "insert"; readonly by: string; readonly at: string; readonly session?: number };
}

/** The cards open after the latest of a session's rounds: each row that has them carries the whole list. */
export function roundCards(rounds: readonly Row[]): Record<string, unknown>[] {
  return (rounds.filter((row) => Array.isArray(row["cards"])).at(-1)?.["cards"] as Record<string, unknown>[] | undefined) ?? [];
}

/** One failed final run a card leaves to a person: the suite, and when the run was recorded. */
export interface CardedRun {
  readonly suite: string;
  readonly recordedAt: string;
}

/**
 * The failed runs on a session's cards. The land and the close let each
 * through while the tree is the one it ran against: the push is what waits.
 */
export function cardedRuns(rounds: readonly Row[]): CardedRun[] {
  return roundCards(rounds).flatMap((card) => {
    const run = card["run"] as Row | undefined;
    return run === undefined ? [] : [{ suite: String(run["suite"]), recordedAt: String(run["recorded_at"]) }];
  });
}

/** Those cards as the session's row holds them: named, and with no decision yet. */
export function cardsForRow(sessionNumber: number, rounds: readonly Row[]): Card[] {
  return roundCards(rounds).map((card) => ({
    id: `s${sessionNumber}-r${String(card["round"])}-f${String(card["finding_index"])}`,
    question: String(card["question"]),
    plan: String(card["plan"]),
    concern: String(card["concern"]),
    reason: String(card["reason"]),
    where: card["where"] as string[],
  }));
}

export interface OpenCard {
  /** The session that left it. */
  readonly session: number;
  readonly card: Card;
  /** A person owes the decision, or the session it was sent to has not passed yet. */
  readonly state: "undecided" | "waiting";
}

/** The cards on a session's row. */
export function cardsOf(row: Row | undefined): Card[] {
  return Array.isArray(row?.["cards"]) ? (row["cards"] as Card[]) : [];
}

/**
 * Every card of the repository that still holds its push. An approved one
 * holds nothing. One sent to a session holds until that session has closed
 * having passed, or a person cancels it, which sets the item aside; a session
 * that closed without passing, with cards of its own or having changed
 * nothing, settled nothing, so the card is the person's to decide again.
 *
 * `landing` is the session whose own land or close is asking: its review and
 * its tests are behind it, and it is what pushes the work it was sent.
 */
export function openCards(rows: readonly Row[], landing: number | null = null): OpenCard[] {
  return rows.flatMap((row) =>
    cardsOf(row).flatMap((card): OpenCard[] => {
      const open = (state: OpenCard["state"]): OpenCard[] => [{ session: Number(row["number"]), card, state }];
      if (card.decision === undefined) return open("undecided");
      if (card.decision.choice === "approve") return [];
      const sentTo = card.decision.session;
      if (sentTo === undefined) return open("waiting");
      const target = rows.find((entry) => Number(entry["number"]) === sentTo);
      if (target === undefined) return open("undecided");
      if (target["status"] === "cancelled") return [];
      const closed = target["status"] === "complete";
      if ((closed || sentTo === landing) && verdictIsAPass(target["verificationVerdict"])) return [];
      return open(closed ? "undecided" : "waiting");
    }),
  );
}

/** Why the branch is not pushed, or null when nothing holds it. */
export function heldBy(rows: readonly Row[], landing: number | null = null, line: string | null = null): string | null {
  const open = openCards(rows, landing);
  if (open.length === 0) return null;
  const sessions = [...new Set(open.map((item) => sessionId(item.session, line)))].join(", ");
  const undecided = open.filter((item) => item.state === "undecided").length;
  const waiting = open.length - undecided;
  return [
    undecided > 0 ? `${undecided} card${undecided === 1 ? "" : "s"} of session ${sessions} wait${undecided === 1 ? "s" : ""} for a person's decision` : "",
    waiting > 0 ? `${waiting} card${waiting === 1 ? "" : "s"} of session ${sessions} wait${waiting === 1 ? "s" : ""} for the session ${waiting === 1 ? "it was" : "they were"} sent to` : "",
  ]
    .filter((part) => part !== "")
    .join(", and ");
}

/** Where a card is decided, as every refusal, close and listing says it. */
export const DECIDE_WHERE =
  "in the Waiting on You panel of VS Code, or the list of the same name in Visual Studio";

/** The cards a person owes a decision on, of sessions that are over. */
export function undecidedCards(rows: readonly Row[]): OpenCard[] {
  const over = new Set(rows.filter((row) => row["status"] !== "in-progress").map((row) => Number(row["number"])));
  return openCards(rows).filter((item) => item.state === "undecided" && over.has(item.session));
}

/** Whether the trunk moves only through a gate that a pushed candidate branch passes. */
export function gateIsCandidate(repoRoot: string): boolean {
  try {
    return /^release:\s*$[\s\S]*?^\s+gate:\s*candidate\s*$/m.test(readFileSync(join(repoRoot, "dabbler.yaml"), "utf8"));
  } catch {
    return false;
  }
}

/**
 * The one question every push of the branch asks first: a held commit is on
 * the branch, and a push carries all of it.
 */
export function heldPush(sessionsDir: string, landing: number | null = null): string | null {
  return heldForAPerson(sessionsDir, landing) ?? awaitingTheGate(sessionsDir, rowsAt(sessionsDir));
}

/**
 * Why a person holds the work, or null. What a land asks: where a gate moves
 * the trunk it pushes a candidate branch, which carries approved work still
 * waiting for that gate and must not wait for it.
 */
export function heldForAPerson(sessionsDir: string, landing: number | null = null): string | null {
  return heldBy(rowsAt(sessionsDir), landing, lineOfSessionsDir(sessionsDir));
}

function rowsAt(sessionsDir: string): readonly Row[] {
  const rows = readRawSessionState(sessionsDir)?.["sessions"];
  return Array.isArray(rows) ? (rows as Row[]) : [];
}

/** Approved work that is not on the trunk where a gate moves it, sent up as a candidate or not yet, which a push of this branch would put there past the gate. */
function awaitingTheGate(sessionsDir: string, rows: readonly Row[]): string | null {
  const repoRoot = repoRootFromSessionsDir(sessionsDir);
  const waiting = rows.flatMap((row) => {
    const { approved, sentTo, pushed, committed } = (row["outcome"] ?? {}) as Row;
    return approved === true && pushed !== true ? [{ session: Number(row["number"]), sentTo, committed: String(committed) }] : [];
  });
  if (waiting.length === 0 || !gateIsCandidate(repoRoot)) return null;
  const missing = (): typeof waiting =>
    waiting.filter((item) => runGit(repoRoot, ["merge-base", "--is-ancestor", item.committed, "@{u}"]).code !== 0);
  let left = missing();
  if (left.length > 0) {
    // The gate moves the trunk at the remote, which this checkout has not heard of until it asks.
    runGit(repoRoot, ["fetch", "-q"]);
    left = missing();
  }
  const [first] = left;
  if (first === undefined) return null;
  const where = typeof first.sentTo === "string" ? `is at ${first.sentTo}` : "has not gone up as a candidate";
  return `the approved work of session ${left.map((item) => sessionId(item.session, lineOfSessionsDir(sessionsDir))).join(", ")} ${where}, and the gate has not moved the trunk to it yet`;
}

// --- Commits made outside a session ----------------------------------------------

/** One commit no session made, as `sessions.json` holds it. */
export interface OutsideCommit {
  readonly commit: string;
  readonly by: string;
  readonly at: string;
  readonly subject: string;
  readonly files: readonly string[];
  /** The sessions of another line it brought that no reviewer's pass can be shown for, each by its line and number, and why. */
  readonly bypassed?: readonly { readonly session: string; readonly reason: string }[];
  readonly decision?: NonNullable<Card["decision"]> & { readonly reason?: string };
}

/** A commit another line's record accounts for: the sessions it brought, and whether their rows name it or only arrived with it in a squash. */
export interface AcceptedCommit {
  readonly commit: string;
  readonly sessions: readonly string[];
  readonly as: "commit" | "squash";
}

/** The repository's own record of them: the last commit a start has looked at, and each it found, oldest first. */
export interface OutsideCommits {
  readonly lookedAt: string;
  readonly commits: readonly OutsideCommit[];
  readonly accepted?: readonly AcceptedCommit[];
}

/** That record as the state holds it, or null before the first start that looked. */
export function outsideCommitsOf(state: Row | null): OutsideCommits | null {
  return (state?.["outsideCommits"] as OutsideCommits | undefined) ?? null;
}

/** Git's own name for a tree with nothing in it: what comes before a history's first commit. */
const EMPTY_TREE = "4b825dc642cb6eb9a060e54bf8d69288fbee4904";

/** What the one item they make is called where a card's name goes. */
export const OUTSIDE_COMMITS_ITEM = "outside-commits";

/**
 * Those that still wait: for a person, or for the session they were sent to.
 * One sent to a session that did not pass, or was cancelled, is the person's
 * again, because the commit is on the branch whatever became of that session.
 */
export function openOutsideCommits(state: Row | null): { readonly item: OutsideCommit; readonly waits: "person" | "session" }[] {
  const rows = Array.isArray(state?.["sessions"]) ? (state["sessions"] as Row[]) : [];
  return (outsideCommitsOf(state)?.commits ?? []).flatMap((item) => {
    if (item.decision === undefined) return [{ item, waits: "person" as const }];
    if (item.decision.choice === "approve") return [];
    const target = rows.find((row) => row["number"] === item.decision?.session);
    if (target?.["status"] === "complete" && verdictIsAPass(target["verificationVerdict"])) return [];
    const over = target === undefined || target["status"] === "complete" || target["status"] === "cancelled";
    return [{ item, waits: over ? ("person" as const) : ("session" as const) }];
  });
}

/** Those a person has yet to decide, which are one item. */
export function undecidedOutsideCommits(state: Row | null): OutsideCommit[] {
  return openOutsideCommits(state).filter((open) => open.waits === "person").map((open) => open.item);
}

/** The sessions of another line they brought that are not accepted, each with why. */
export function bypassedSessions(commits: readonly OutsideCommit[]): string[] {
  return commits.flatMap((item) => (item.bypassed ?? []).map(({ session, reason }) => `session ${session}: ${reason}`));
}

/** How many there are and what they are, as every message counts them. */
export function countedOutside(commits: readonly OutsideCommit[]): string {
  const counted = commits.length === 1 ? "1 commit" : `${commits.length} commits`;
  return `${counted} ${bypassedSessions(commits).length > 0 ? "no review has passed" : "made outside a session"}`;
}

/**
 * What the review of a session sent such commits starts from: the commit
 * before the oldest of them, so that they are part of the whole change. Null
 * for a session that was sent none.
 */
export function outsideCommitsBase(repoRoot: string, sessionsDir: string, sessionNumber: number): string | null {
  const oldest = outsideCommitsOf(readRawSessionState(sessionsDir))?.commits.find((item) => item.decision?.session === sessionNumber);
  if (oldest === undefined) return null;
  const parent = runGit(repoRoot, ["rev-parse", "--verify", "-q", `${oldest.commit}^`]);
  return parent.code === 0 ? parent.stdout.trim() : EMPTY_TREE;
}

/**
 * The commits the sessions' rows name as the framework's: what each session
 * landed, and the stamp a release started from. Another session's start is
 * only where the branch was, whoever put it there.
 */
function commitsRowsName(rows: readonly Row[]): ReadonlySet<unknown> {
  return new Set(
    rows.flatMap((row) => [
      (row["outcome"] as Row | undefined)?.["committed"],
      (row["orchestrator"] as Row | null | undefined)?.["engine"] === RELEASE_ENGINE ? row["startCommit"] : undefined,
    ]),
  );
}

/** Every line but the main one that this checkout holds a record of, with its rows as they are now. */
function otherLines(main: string): { readonly line: string; readonly rows: readonly Row[] }[] {
  if (!existsSync(main)) return [];
  return readdirSync(main, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(main, entry.name, STATE_FILENAME)))
    .map((entry) => ({ line: entry.name, rows: rowsAt(join(main, entry.name)) }));
}

/** Why a session of another line is not accepted by its row and its page, or null where it is. */
function whyBypassed(repoRoot: string, line: string, row: Row): string | null {
  if (row["status"] !== "complete") return "it had not closed";
  if (typeof (row["outcome"] as Row | undefined)?.["committed"] !== "string") return "it was closed by force";
  const verdict = row["verificationVerdict"];
  if (verdict === VERDICT_REVIEWED_BY_PERSON) return "a person passed it in place of a reviewer";
  if (verdict === VERDICT_LEFT_TO_A_PERSON) return "its reviewer did not pass all of it, and what was open was left to a person";
  if (verdict !== VERDICT_VERIFIED) return "no reviewer passed it";
  const page = join(repoRoot, TRANSCRIPTS_DIRNAME, line, sessionTranscriptName(Number(row["number"])));
  return existsSync(page) ? null : "it has no transcript page";
}

/** What a commit brought from another line: its sessions, and those of them that cannot be accepted. */
interface Brought {
  readonly as: AcceptedCommit["as"];
  readonly sessions: readonly string[];
  readonly bypassed: NonNullable<OutsideCommit["bypassed"]>;
}

function brought(repoRoot: string, as: Brought["as"], rows: readonly { readonly line: string; readonly row: Row }[]): Brought | null {
  if (rows.length === 0) return null;
  const judged = rows.map(({ line, row }) => ({ session: sessionId(Number(row["number"]), line), reason: whyBypassed(repoRoot, line, row) }));
  return {
    as,
    sessions: judged.map((item) => item.session),
    bypassed: judged.flatMap(({ session, reason }) => (reason === null ? [] : [{ session, reason }])),
  };
}

/** A line's state file as a commit holds it, or null where it holds none that can be read. */
function stateIn(repoRoot: string, commit: string, path: string): Row | null {
  const shown = runGit(repoRoot, ["show", `${commit}:${path}`]);
  if (shown.code !== 0) return null;
  try {
    return JSON.parse(shown.stdout) as Row;
  } catch {
    return null;
  }
}

/**
 * The sessions a squash brought: those whose work is in a line's record with
 * it and was not before it. Null for a commit that brought none, and for one
 * whose line records a commit made outside a session that `seen` does not
 * have: no session's review read that, and the squash hides it.
 */
function broughtBySquash(
  repoRoot: string,
  root: string,
  lines: readonly { readonly line: string }[],
  commit: string,
  files: readonly string[],
  seen: (commit: string) => boolean,
): Brought | null {
  const rows: { line: string; row: Row }[] = [];
  for (const { line } of lines) {
    const path = `${root}${line}/${STATE_FILENAME}`;
    if (!files.includes(path)) continue;
    const [now, was] = [stateIn(repoRoot, commit, path), stateIn(repoRoot, `${commit}^`, path)];
    const sessionsOf = (state: Row | null): Row[] => (Array.isArray(state?.["sessions"]) ? (state["sessions"] as Row[]) : []);
    const before = new Set(sessionsOf(was).filter((row) => row["status"] === "complete").map((row) => row["number"]));
    rows.push(...sessionsOf(now)
      .filter((row) => (row["status"] === "complete" || row["status"] === "in-progress") && row["noChange"] !== true && !before.has(row["number"]))
      .map((row) => ({ line, row })));
    const unsettled = new Set(openOutsideCommits(now).map((open) => open.item.commit));
    const hidden = (outsideCommitsOf(now)?.commits ?? []).filter((item) => item.decision?.choice !== "insert" || unsettled.has(item.commit));
    const earlier = new Set(outsideCommitsOf(was)?.commits.map((item) => item.commit));
    if (hidden.some((item) => !earlier.has(item.commit) && !seen(item.commit))) return null;
  }
  return brought(repoRoot, "squash", rows);
}

/**
 * The record with every commit from the one last looked at to `lookedAt` that
 * changes a file outside the sessions root and the session records, and that is
 * not the framework's. It is the framework's where it carries the trailer and a
 * session's row names it: the trailer alone is also on what another copy of the
 * repository's own sessions committed.
 *
 * What another line brought is judged by that line's record. A commit one of
 * its rows names is that session's, and a commit that is not named but brings
 * newly closed rows along with code is a squash of their work. Either is
 * accepted where a reviewer passed each session and its transcript page is
 * there, and listed with the sessions that fall short where not. With no record yet it only sets the
 * mark: what was committed before that is not asked about.
 *
 * On a person's own line, a commit the main line's record has looked at is left
 * out, one listed here before and not decided included: a release's stamp and
 * what its maintainer decided are settled there.
 *
 * What git cannot read is said in `unread`, and the mark stays where it was, so
 * the next start reads the same commits. A mark that rewritten history no
 * longer holds is replaced by the oldest framework commit there is: that lists
 * some commits twice over rather than any not at all. The trailer is enough
 * there, because no row knows a commit by the id the rewrite gave it.
 */
export function lookForOutsideCommits(
  repoRoot: string,
  sessionsDir: string,
  before: OutsideCommits | null,
  lookedAt: string,
): { readonly record: OutsideCommits; readonly unread: string | null } {
  if (before === null) return { record: { lookedAt, commits: [] }, unread: null };
  if (before.lookedAt === lookedAt) return { record: before, unread: null };
  const main = lineOfSessionsDir(sessionsDir) === null ? sessionsDir : dirname(sessionsDir);
  // What the main line has looked at is accounted for there, or is its maintainer's to decide.
  const settled = main === sessionsDir ? undefined : outsideCommitsOf(readRawSessionState(main))?.lookedAt;
  const leftOut = settled !== undefined && runGit(repoRoot, ["cat-file", "-e", `${settled}^{commit}`]).code === 0 ? [`^${settled}`] : [];
  const kept = leftOut.length === 0 ? before.commits : before.commits.filter((item) =>
    item.decision !== undefined || runGit(repoRoot, ["merge-base", "--is-ancestor", item.commit, settled!]).code !== 0);
  const since = (mark: string) => runGit(repoRoot, [
    // A rename is both its paths, so code moved into the sessions root is still seen.
    // A merge is the files it left unlike every parent, which is where its own edits are.
    "-c", "core.quotepath=false", "log", "--reverse", "--topo-order", "--name-only", "--no-renames", "-c",
    "--format=%x1e%H%x1f%P%x1f%an%x1f%aI%x1f%s%x1f%B%x1f", `${mark}..${lookedAt}`, ...leftOut,
  ]);
  let log = since(before.lookedAt);
  let rewritten = false;
  if (log.code !== 0 && runGit(repoRoot, ["cat-file", "-e", `${before.lookedAt}^{commit}`]).code !== 0) {
    if (runGit(repoRoot, ["rev-parse", "--is-shallow-repository"]).stdout.trim() === "true") {
      return { record: before, unread: "this is a shallow clone; run `git fetch --unshallow`" };
    }
    const ours = runGit(repoRoot, ["rev-list", "--reverse", "--topo-order", "--fixed-strings", `--grep=${FRAMEWORK_TRAILER}`, lookedAt]);
    const oldest = ours.code === 0 ? ours.stdout.split("\n")[0]!.trim() : "";
    if (oldest !== "") {
      log = since(oldest);
      rewritten = true;
    }
  }
  if (log.code !== 0) return { record: before, unread: log.stderr.trim() || "git gave no reason" };
  // A person's own line is brought up to date from the main one, so what the
  // main line's rows name is accounted for there too, as they stand. Another
  // line's rows are only evidence, which is judged.
  const root = `${repoRelativePath(repoRoot, main)}/`;
  const named = commitsRowsName([...rowsAt(sessionsDir), ...(main === sessionsDir ? [] : rowsAt(main))]);
  const lines = otherLines(main);
  const entries = log.stdout.split("\x1e").slice(1).map((entry) => entry.split("\x1f"));
  const known = new Set([...before.commits, ...(before.accepted ?? [])].map((item) => item.commit));
  const seen = new Set([...known, ...entries.map(([commit]) => commit)]);
  const accepted: AcceptedCommit[] = [];
  const found = entries.flatMap((entry): OutsideCommit[] => {
    const [commit = "", parents = "", by = "", at = "", subject = "", message = "", names = ""] = entry;
    const hasTrailer = message.split("\n").some((line) => line.trim() === FRAMEWORK_TRAILER);
    if (hasTrailer && (rewritten || named.has(commit))) return [];
    const files = names.split("\n").filter((name) => name !== "");
    if (files.every((file) => file.startsWith(root) || isSessionRecordPath(file))) return [];
    if (known.has(commit)) return [];
    const rows = !hasTrailer ? [] : lines.flatMap(({ line, rows: all }) => all.filter((row) => {
      const landed = (row["outcome"] as Row | undefined)?.["committed"];
      // A row closed by force names no commit, so its subject says whose it is; such a row is never accepted.
      return typeof landed === "string" ? landed === commit : subject.startsWith(`Session ${sessionId(Number(row["number"]), line)}: `);
    }).map((row) => ({ line, row })));
    // A merge that changed files of its own is somebody's resolution, whatever rows came with it.
    const from = brought(repoRoot, "commit", rows) ??
      (parents.includes(" ") ? null : broughtBySquash(repoRoot, root, lines, commit, files, (other) => seen.has(other)));
    if (from !== null && from.bypassed.length === 0) {
      accepted.push({ commit, sessions: from.sessions, as: from.as });
      return [];
    }
    return [{ commit, by, at, subject: subject || "(no subject)", files, ...(from === null ? {} : { bypassed: from.bypassed }) }];
  });
  const all = [...(before.accepted ?? []), ...accepted];
  return { record: { lookedAt, commits: [...kept, ...found], ...(all.length === 0 ? {} : { accepted: all }) }, unread: null };
}

/**
 * The record after a rollback: without the commits it undid, with every
 * approval kept, and with a commit sent to a session only where the plan the
 * rollback restored has that session. `lookedAt` is the mark it leaves.
 */
export function outsideCommitsAfterRollback(
  before: OutsideCommits,
  restored: OutsideCommits | null,
  undone: ReadonlySet<string>,
  lookedAt: string,
): OutsideCommits {
  const accepted = before.accepted?.filter((item) => !undone.has(item.commit)) ?? [];
  return {
    lookedAt,
    ...(accepted.length === 0 ? {} : { accepted }),
    commits: before.commits.filter((item) => !undone.has(item.commit)).map((item) => {
      if (item.decision?.choice !== "insert") return item;
      const { decision: _decision, ...undecided } = item;
      return restored?.commits.find((other) => other.commit === item.commit) ?? undecided;
    }),
  };
}

// --- Tested bytes are the landed bytes ------------------------------------------

/** One suite the land owes, with its latest run of record and its surface now. */
export interface LandSuiteFact {
  readonly name: string;
  readonly latest: {
    readonly outcome: string;
    readonly treeDigest: string;
    readonly surfaceDigest: string;
    readonly recordedAt: string;
  } | null;
  /** The digest of the suite's covered surfaces now; null when it could not be taken. */
  readonly surfaceNow: string | null;
}

export interface LandFacts {
  /** The whole tree's digest now; null when it could not be taken. */
  readonly treeNow: string | null;
  readonly suites: readonly LandSuiteFact[];
  /**
   * The paths that moved since the verified tree, the session's bookkeeping
   * left out; null when there is no verified tree or the diff could not be
   * taken. Any of them that is not a session record was never reviewed.
   */
  readonly moved: readonly string[] | null;
}

/**
 * Why the land must not happen, and the phase that cures it. A path that
 * moved since the verified tree goes back to verification, because what
 * lands must be what a round saw; a suite's reasons go back to the run of
 * record.
 */
export interface LandRefusal {
  readonly reason: string;
  readonly rewindTo: "verify" | "run-of-record";
}

function namePaths(paths: readonly string[]): string {
  return paths.slice(0, 8).join(", ") + (paths.length > 8 ? ` (+${paths.length - 8} more)` : "");
}

/**
 * Why the land must not happen, or null. Every reason is given, joined,
 * because a land refused for one reason and refused again for the next is
 * two trips for one fact.
 */
export function judgeLandReadiness(facts: LandFacts): LandRefusal | null {
  const reasons: string[] = [];
  if (facts.treeNow === null) {
    return { reason: "the tree could not be digested (failing closed)", rewindTo: "run-of-record" };
  }
  const unverified = (facts.moved ?? []).filter((path) => !isSessionRecordPath(path));
  if (unverified.length > 0) {
    reasons.push(`moved since the verified tree, and never reviewed: ${namePaths(unverified)}`);
  }
  const movedText =
    facts.moved === null
      ? "the paths that moved could not be measured"
      : facts.moved.length === 0
        ? "no path could be named"
        : namePaths(facts.moved);
  for (const suite of facts.suites) {
    if (suite.latest === null) {
      reasons.push(`${suite.name} has no run of record`);
      continue;
    }
    // A targeted run of record that selected nothing ran nothing, and is not red.
    if (suite.latest.outcome !== "passed" && suite.latest.outcome !== "none-selected") {
      reasons.push(`${suite.name}'s run of record is ${suite.latest.outcome}, not green`);
      continue;
    }
    if (suite.surfaceNow !== null && suite.latest.surfaceDigest !== suite.surfaceNow) {
      reasons.push(`${suite.name} is stale: its covered surfaces changed after its run of record`);
      continue;
    }
    if (suite.latest.treeDigest !== facts.treeNow) {
      reasons.push(
        `the tree moved after ${suite.name}'s run of record (recorded ${suite.latest.recordedAt || "at an unknown time"}): ${movedText}`,
      );
    }
  }
  if (reasons.length === 0) return null;
  return { reason: reasons.join("; "), rewindTo: unverified.length > 0 ? "verify" : "run-of-record" };
}
