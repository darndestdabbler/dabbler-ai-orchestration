// The git seam.
//
// The router spawns git here and nowhere else, so anything that must see
// every git call -- instrumentation, a spawn budget, an error policy --
// has one place to sit. `binary` is a mode of the one call rather than a
// second call: a blob's bytes are what a hash is taken over, and the
// newline framing that is noise in porcelain is content there.
//
// Beside it sit the primitives the record is made of: the worktree
// snapshot, the tree diff, the atomic replace, the `.dabbler` predicate
// and the clock. They are here because they are the same slice of the
// Python `journal` module -- the part that survives (D129). The
// append-only run journal, its lock, `heartbeat.json` and
// `run-projection.json` are the run core, which is retired and never
// ported (D88, D130), so nothing below reads or writes them.
//
// Nothing here takes a timestamp or a path from a caller and trusts it:
// the writer stamps its own clock, and `.dabbler/` is identified by one
// predicate rather than by each reader's idea of what the record is.

import { spawnSync } from "node:child_process";
import {
  closeSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  realpathSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
  writeSync,
  fsyncSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";

import { dumps } from "./pythonJson.ts";

/** git could not be launched at all. Python answers 127 here and so do we. */
export const EXIT_GIT_MISSING = 127;

export interface GitResult {
  readonly code: number;
  readonly stdout: string;
  readonly stderr: string;
}

export interface GitBinaryResult {
  readonly code: number;
  readonly stdout: Buffer;
  readonly stderr: string;
}

export interface RunGitOptions {
  /** Extra environment for the child, merged over this process's own. */
  readonly env?: Record<string, string>;
  /** How long the child may run before it is ended and answered as a timeout; no limit when absent. */
  readonly timeoutMs?: number;
}

/** What a git call that ran past its `timeoutMs` exits with: the code `timeout(1)` uses. */
export const EXIT_GIT_TIMED_OUT = 124;

/**
 * What every child this router spawns is given, wherever it is spawned from.
 *
 * One fact, and it belongs in one place. A console child of a parent that
 * has no console of its own -- which is exactly what the VS Code extension
 * host is -- gets a console window, and Windows gives that window the
 * foreground. Every git call, every declared check, every probe therefore
 * flashed a `cmd` window in front of the operator and took the caret out of
 * whatever they were typing. Session 65 fixed the two paths in `checks.ts`;
 * these are the rest, and `journal.ts` holds the answer because `checks.ts`
 * imports this module and not the other way round.
 *
 * `checks.spawnOptionsFor` composes this rather than restating it, so there
 * is one answer to "what does this router do to a child process" and not
 * two that agree until the day they do not.
 */
export function hiddenSpawn<T extends object>(base: T): T & { windowsHide: true } {
  return { ...base, windowsHide: true };
}

/** Paths come back as they are written: git otherwise answers with an escape for every letter outside ASCII, and that is no file's name. */
function spawnGit(
  repoRoot: string,
  args: readonly string[],
  options: RunGitOptions,
  encoding: "utf8" | "buffer",
): { code: number; stdout: string | Buffer; stderr: string } {
  const result = spawnSync("git", ["-C", String(repoRoot), "-c", "core.quotepath=false", ...args], hiddenSpawn({
    encoding: encoding === "utf8" ? "utf8" : undefined,
    env: options.env ? { ...process.env, ...options.env } : process.env,
    maxBuffer: 256 * 1024 * 1024,
    timeout: options.timeoutMs,
  }));
  if (result.error) {
    const timedOut = (result.error as NodeJS.ErrnoException).code === "ETIMEDOUT";
    return {
      code: timedOut ? EXIT_GIT_TIMED_OUT : EXIT_GIT_MISSING,
      stdout: encoding === "utf8" ? "" : Buffer.alloc(0),
      stderr: timedOut
        ? `git did not answer within ${Math.round((options.timeoutMs ?? 0) / 1000)} seconds`
        : "git not available on PATH",
    };
  }
  const stderr =
    typeof result.stderr === "string"
      ? result.stderr
      : (result.stderr as Buffer | null)?.toString("utf8") ?? "";
  return {
    code: result.status ?? EXIT_GIT_MISSING,
    stdout:
      encoding === "utf8"
        ? ((result.stdout as string | null) ?? "")
        : ((result.stdout as Buffer | null) ?? Buffer.alloc(0)),
    stderr: stderr.trim(),
  };
}

/**
 * How a git question becomes an answer: the one seam between the router and
 * the `git` binary. The default is the real spawn and production code never
 * swaps it; the contract band (`test/gitContract.test.ts`) pins the real
 * binary's behavior, and every other test may feed recorded answers through
 * here instead of building a repository to ask a live one.
 */
export type GitSource = (
  repoRoot: string,
  args: readonly string[],
  options: RunGitOptions,
  encoding: "utf8" | "buffer",
) => { code: number; stdout: string | Buffer; stderr: string };

let gitSource: GitSource = spawnGit;

/** Swap the source of git answers; the returned function restores the previous one. */
export function setGitSource(source: GitSource): () => void {
  const previous = gitSource;
  gitSource = source;
  return () => {
    gitSource = previous;
  };
}

/**
 * One git call. stdout drops only its newline framing -- porcelain status
 * columns are positional, and the first line may legitimately begin with a
 * space, so nothing but `\n` is stripped from either end.
 */
export function runGit(
  repoRoot: string,
  args: readonly string[],
  options: RunGitOptions = {},
): GitResult {
  const result = gitSource(repoRoot, args, options, "utf8");
  return {
    code: result.code,
    stdout: stripNewlines(result.stdout as string),
    stderr: result.stderr,
  };
}

/**
 * One git call over `paths`, handed over in a file rather than as arguments:
 * a build's output runs to a thousand paths, which is past what one Windows
 * command line holds.
 */
export function runGitOnPaths(
  repoRoot: string,
  args: readonly string[],
  paths: readonly string[],
  options: RunGitOptions = {},
): GitResult {
  const listPath = join(tmpdir(), `dabbler-pathspec-${uniqueSuffix()}`);
  writeFileSync(listPath, paths.join("\0"), "utf8");
  try {
    return runGit(repoRoot, [...args, `--pathspec-from-file=${listPath}`, "--pathspec-file-nul"], options);
  } finally {
    rmSync(listPath, { force: true });
  }
}

/** The same call, answering with the exact bytes git wrote. */
export function runGitBinary(
  repoRoot: string,
  args: readonly string[],
  options: RunGitOptions = {},
): GitBinaryResult {
  const result = gitSource(repoRoot, args, options, "buffer");
  return {
    code: result.code,
    stdout: result.stdout as Buffer,
    stderr: result.stderr,
  };
}

function stripNewlines(text: string): string {
  let start = 0;
  let end = text.length;
  while (start < end && text[start] === "\n") start += 1;
  while (end > start && text[end - 1] === "\n") end -= 1;
  return text.slice(start, end);
}

// --- The framework's own commits ----------------------------------------------

/** The line every commit the framework makes on a branch carries. It says which tool made the commit, and not that a session of this repository reviewed it. */
export const FRAMEWORK_TRAILER = "Dabbler-Commit: framework";

/** `message` with the framework's trailer, beside a trailer that ends it already or in a paragraph of its own. */
export function asFrameworkMessage(message: string): string {
  const text = message.trimEnd();
  return `${text}${/\n\n[\w-]+: [^\n]*$/.test(text) ? "\n" : "\n\n"}${FRAMEWORK_TRAILER}`;
}

/** Commit what is staged, or only `paths`, as the framework: every commit it makes on a branch is made here. */
export function commitAsFramework(repoRoot: string, message: string, paths: readonly string[] = []): GitResult {
  return runGit(repoRoot, ["commit", "-m", asFrameworkMessage(message), ...(paths.length > 0 ? ["--", ...paths] : [])]);
}

/** The git toplevel holding `path`, or null outside a repository. */
export function repoRootFor(path: string): string | null {
  const result = runGit(path, ["rev-parse", "--show-toplevel"]);
  return result.code === 0 && result.stdout ? result.stdout : null;
}

// --- Which branch is the trunk ------------------------------------------------
//
// No branch name is ever spelled here. `main`, `master`, `trunk` and
// `develop` are all one question -- which branch is this repository's -- and
// git answers it three ways that can disagree. The rule below is the one
// reading every caller makes, because the two sites that answered it for
// themselves each shipped a bug: a receipt naming a branch that did not
// exist, and a poll that watched a ref that was never going to move.

/** The branch HEAD is on, or null when HEAD is detached or unreadable. */
export function headBranch(repoRoot: string): string | null {
  const branch = runGit(repoRoot, ["rev-parse", "--abbrev-ref", "HEAD"]);
  if (branch.code !== 0 || branch.stdout === "" || branch.stdout === "HEAD") return null;
  return branch.stdout;
}

/**
 * Origin's branches as short names, without the `origin/HEAD` alias.
 *
 * `%(refname:short)` prints `refs/remotes/origin/HEAD` as `origin`, not as
 * `origin/HEAD`: git shortens a remote's HEAD to the remote's own name. A
 * filter that only knew the long spelling let it through, and slicing
 * `origin/` off `origin` left an EMPTY branch name in the candidate list --
 * offered in a refusal, and counted when deciding whether origin has exactly
 * one branch. The prefix is what identifies a branch here, so anything not
 * carrying it is not one.
 */
export function remoteBranches(repoRoot: string): string[] {
  const refs = runGit(repoRoot, ["for-each-ref", "--format=%(refname:short)", "refs/remotes/origin"]);
  if (refs.code !== 0) return [];
  const prefix = "origin/";
  return refs.stdout
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith(prefix) && line !== `${prefix}HEAD`)
    .map((line) => line.slice(prefix.length));
}

/** What origin's own `HEAD` points at, as the local refs remember it. */
function cachedRemoteDefault(repoRoot: string): string | null {
  const head = runGit(repoRoot, ["symbolic-ref", "--short", "refs/remotes/origin/HEAD"]);
  if (head.code !== 0 || !head.stdout.startsWith("origin/")) return null;
  return head.stdout.slice("origin/".length);
}

export interface TrunkReading {
  readonly trunk: string | null;
  /** Which of the three questions answered: the working branch, origin's default, or its only branch. */
  readonly source: "head" | "origin-default" | "sole-branch" | null;
  /** Origin's branches, for a refusal that names the choice rather than describing it. */
  readonly candidates: readonly string[];
  readonly refusal: string | null;
}

/**
 * The trunk: the branch the repository's own HEAD is on when origin has it,
 * then origin's default, then origin's only branch, then a refusal.
 *
 * HEAD comes first because it is the operator's answer rather than the
 * server's, and the server's is a setting nobody revisits -- a repository
 * created with a README on `main` and then filled on `master` reports `main`
 * for as long as it exists. Origin's default is still consulted, because a
 * fresh clone has no working branch to speak of.
 *
 * `remoteIn` is the working copy whose `refs/remotes/origin/*` are read; it
 * differs from `repoRoot` for a focused checkout, where the branch belongs to
 * the repository and the refs belong to the clone.
 */
export function resolveTrunk(repoRoot: string, remoteIn: string = repoRoot): TrunkReading {
  const candidates = remoteBranches(remoteIn);
  const working = headBranch(repoRoot);
  if (working !== null && candidates.includes(working)) {
    return { trunk: working, source: "head", candidates, refusal: null };
  }
  const fallback = cachedRemoteDefault(remoteIn);
  if (fallback !== null && (candidates.length === 0 || candidates.includes(fallback))) {
    return { trunk: fallback, source: "origin-default", candidates, refusal: null };
  }
  if (candidates.length === 1) {
    return { trunk: candidates[0] as string, source: "sole-branch", candidates, refusal: null };
  }
  return {
    trunk: null,
    source: null,
    candidates,
    refusal:
      candidates.length === 0
        ? "origin has no branches, so there is no trunk to check out"
        : `origin names no default branch and has ${candidates.length} (${candidates.join(", ")}); ` +
          "say which with --branch",
  };
}

/**
 * The branch origin itself calls default, asked over the wire.
 *
 * `ls-remote` rather than the cached `refs/remotes/origin/HEAD`, because the
 * caller is set-up: the point is to compare what the server says with what
 * the operator just pushed, before a fetch has cached anything.
 */
export function remoteDefaultBranch(repoRoot: string): string | null {
  const listed = runGit(repoRoot, ["ls-remote", "--symref", "origin", "HEAD"]);
  if (listed.code !== 0) return null;
  for (const line of listed.stdout.split("\n")) {
    const match = /^ref:\s+refs\/heads\/(\S+)\s+HEAD$/.exec(line.trim());
    if (match) return match[1] as string;
  }
  return null;
}

/**
 * Whether two revisions share any ancestor, or null when it cannot be told.
 *
 * False is the signature of a repository holding two unrelated histories --
 * initialised with a README on one branch, then filled from an existing tree
 * pushed as another. Nothing about that is visible in either branch alone.
 */
export function haveCommonHistory(repoRoot: string, left: string, right: string): boolean | null {
  const base = runGit(repoRoot, ["merge-base", left, right]);
  if (base.code === 0) return base.stdout !== "";
  // Exit 1 is the honest "no merge base"; anything else is a bad revision.
  return base.code === 1 ? false : null;
}

/** What `reconcileWithOrigin` did: a line to print, and the files it held back from merging. */
export interface OriginReconciliation {
  readonly line: string | null;
  /** Set when origin's branch shares no history with this one and holds more than a host's starter files. */
  readonly held: { readonly remote: string; readonly files: readonly string[] } | null;
}

/**
 * A host's initial commit: a README, a .gitignore, a LICENSE, a
 * .gitattributes at the root and nothing else -- what a new repository is
 * created with, and safe to merge unasked.
 */
function isPlaceholderTree(files: readonly string[]): boolean {
  return (
    files.length > 0 &&
    files.every((file) => /^(readme(\.[^/]+)?|license(\.[^/]+)?|\.gitignore|\.gitattributes)$/i.test(file))
  );
}

/**
 * Bring this branch level with origin's branch of the same name, before work
 * starts on it.
 *
 * A host that initialised the repository with starter files holds a commit
 * this checkout has never had, so the first push is refused and nothing sets
 * the upstream -- and every push after it, the land's included, fails the
 * same way after the work is done. A history that shares an ancestor is
 * fast-forwarded. One that shares none is merged unasked only when origin
 * holds nothing but starter files (on a clash this checkout's copy wins: the
 * host's is a placeholder); anything more is the operator's work or someone
 * else's, so it is held and named until `allowUnrelated` says to merge it.
 * The upstream is set whenever origin has the branch, so a bare `git push`
 * works after.
 */
export function reconcileWithOrigin(
  repoRoot: string,
  options: { readonly allowUnrelated: boolean },
): OriginReconciliation {
  const none: OriginReconciliation = { line: null, held: null };
  if (runGit(repoRoot, ["remote", "get-url", "origin"]).code !== 0) return none;
  const branch = runGit(repoRoot, ["symbolic-ref", "--short", "HEAD"]).stdout.trim();
  if (branch === "") return none;
  // No prompt and a bound: a credential question here would hold the start
  // open on something nobody sees.
  const quiet = { env: { GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "never" }, timeoutMs: 60_000 };
  const remote = `origin/${branch}`;
  const fetched = runGit(
    repoRoot,
    ["fetch", "-q", "origin", `+refs/heads/${branch}:refs/remotes/${remote}`],
    quiet,
  );
  // Origin without this branch has nothing to bring in; the first push makes it.
  if (fetched.code !== 0) return none;
  const hadUpstream = runGit(repoRoot, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]).code === 0;
  const track = (): void => {
    if (!hadUpstream) runGit(repoRoot, ["branch", `--set-upstream-to=${remote}`]);
  };
  if (runGit(repoRoot, ["merge-base", "--is-ancestor", remote, "HEAD"]).code === 0) {
    track();
    return none;
  }
  const related = haveCommonHistory(repoRoot, "HEAD", remote);
  if (related === null) return none;
  if (related) {
    const merged = runGit(repoRoot, ["merge", "--ff-only", "-q", remote]);
    if (merged.code !== 0) {
      return {
        line:
          `not pulled from ${remote} (${firstLineOf(merged.stderr)}); carrying on with what is here -- ` +
          "a push is refused until the two are merged.",
        held: null,
      };
    }
    track();
    return { line: `pulled from ${remote} (fast-forward).`, held: null };
  }
  const files = runGit(repoRoot, ["ls-tree", "-r", "--name-only", remote]).stdout
    .split("\n")
    .map((file) => file.trim())
    .filter((file) => file !== "");
  const placeholder = isPlaceholderTree(files);
  if (!placeholder && !options.allowUnrelated) return { line: null, held: { remote, files } };
  // Where a file is on both sides this checkout's copy is kept: the host's
  // README and .gitignore are templates, and a merge that stopped on them
  // would leave the operator a manual git problem after saying yes.
  const merged = runGit(repoRoot, [
    "merge",
    "-q",
    "--allow-unrelated-histories",
    "--no-edit",
    "-X",
    "ours",
    "-m",
    asFrameworkMessage(`Merge ${remote}, which shares no history with this branch`),
    remote,
  ]);
  if (merged.code !== 0) {
    runGit(repoRoot, ["merge", "--abort"]);
    return {
      line:
        `${remote} shares no history with ${branch} and could not be merged ` +
        `(${firstLineOf(merged.stderr)}); nothing was changed -- merge it yourself: ` +
        `git merge --allow-unrelated-histories ${remote}`,
      held: null,
    };
  }
  track();
  return {
    line: placeholder
      ? `merged ${remote}, the host's starter files, so this branch can be pushed.`
      : `merged ${remote} (${files.length} file(s); where a file was on both sides, this checkout's copy was kept).`,
    held: null,
  };
}

function firstLineOf(text: string): string {
  return text.split("\n").find((line) => line.trim() !== "")?.trim() ?? "no reason given";
}

/**
 * One path, spelled the way the operating system spells it.
 *
 * `repoRootFor` above answers with GIT's spelling, and a caller's is
 * whatever they were handed -- and Windows hands out several for one
 * directory: the 8.3 short name (`C:\Users\RUNNER~1\...` for
 * `C:\Users\runneradmin\...`), a junction, a mapped drive, another case.
 * Comparing two of them with `relative()` answers `..\alias\docs\sessions`,
 * which is not a containment failure but a spelling one -- and every rule
 * that decides "is this path inside that one" then decides wrongly. That is
 * what made twelve consecutive CI runs red while the same suite was green
 * on a machine whose temp directory has no short name.
 *
 * A path that does not exist yet is canonicalised as far as it goes: the
 * deepest ancestor that IS on disk, with the rest re-appended. Half the
 * callers name an output before anything has written it, and answering
 * `resolve` for those -- which keeps whatever spelling it was handed -- put
 * the mismatch straight back: a canonical root compared against a
 * short-form path under it answers `../../../../../RUNNER~1/...` for a file
 * that is plainly inside it. Only a path with no existing ancestor at all
 * falls back whole.
 */
export function canonicalPath(path: string): string {
  const absolute = resolve(path);
  const below: string[] = [];
  let head = absolute;
  for (;;) {
    try {
      const real = realpathSync.native(head);
      return below.length === 0 ? real : join(real, ...below);
    } catch {
      const parent = dirname(head);
      // The root of the volume: nothing above it to ask about.
      if (parent === head) return absolute;
      below.unshift(basename(head));
      head = parent;
    }
  }
}

/**
 * `target` as `root` sees it: forward slashes, and both sides canonical.
 *
 * The one rule for every comparison that DECIDES something -- what the
 * bookkeeping exclusion skips, which paths a step's report is measured
 * against, whether a path is inside a plan's envelope, whether a verifier's
 * read is inside the repository at all. Formatting a path for a message can
 * use `relative` directly; deciding with it cannot.
 */
export function repoRelativePath(root: string, target: string): string {
  return relative(canonicalPath(root), canonicalPath(target)).replace(/\\/g, "/");
}

// --- The machine-side directory ---------------------------------------------

/** The router's own directory inside a repository. */
export const MACHINE_DIRNAME = ".dabbler";
export const RUNS_DIRNAME = `${MACHINE_DIRNAME}/runs`;

// --- Whose line of sessions a checkout is on ----------------------------------
//
// The main line is the sessions root itself. Anybody else's is a folder in it
// named from their git name. A checkout is on one line at a time, and the one
// answer kept here is what the sessions root, the working record, the round
// refs and the transcripts are all found from: a caller holding the repository
// has the line, and no two of them can disagree.

const LINE_FILENAME = "line.json";

/** What a checkout was told: the git name that answered, and its line, null being the main one. */
export interface KeptLine {
  readonly gitName: string;
  readonly line: string | null;
}

/**
 * The folder a git name's line is in: every letter and digit of any script is
 * kept, so two people share one only where their names differ in case or in
 * punctuation. Empty where the name has no letter or digit.
 */
export function lineNameOf(gitName: string): string {
  return gitName.normalize("NFC").toLowerCase().normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
}

/** A session as it is named outside its own line: by number on the main line, and with the line's name on any other. */
export function sessionId(number: number, line: string | null): string {
  return line === null ? String(number) : `${line}-${number}`;
}

/** Where this checkout's answer is kept: the file that moves when it changes line. */
export function keptLinePath(repoRoot: string): string {
  return join(repoRoot, MACHINE_DIRNAME, LINE_FILENAME);
}

/** The answer this checkout keeps, or null where it was never given or cannot be read. */
export function keptLine(repoRoot: string): KeptLine | null {
  try {
    const kept = JSON.parse(readFileSync(keptLinePath(repoRoot), "utf8")) as Partial<KeptLine>;
    if (typeof kept.gitName !== "string") return null;
    if (kept.line === null) return { gitName: kept.gitName, line: null };
    return typeof kept.line === "string" && kept.line !== "" && lineNameOf(kept.line) === kept.line
      ? { gitName: kept.gitName, line: kept.line }
      : null;
  } catch {
    return null;
  }
}

export function keepLine(repoRoot: string, kept: KeptLine): void {
  mkdirSync(join(repoRoot, MACHINE_DIRNAME), { recursive: true });
  atomicWriteJson(keptLinePath(repoRoot), kept);
}

/** The line this checkout is on, or null for the main one. */
export function lineOf(repoRoot: string): string | null {
  return keptLine(repoRoot)?.line ?? null;
}

/**
 * Where a session's rendered transcript is committed.
 *
 * Tracked, unlike everything under `.dabbler/`, and spelled here rather
 * than beside the renderer because the predicate below is what makes the
 * directory safe to write to -- and a constant that lived with the writer
 * would leave the exclusion free to name a different path than the writer
 * wrote to.
 */
export const TRANSCRIPTS_DIRNAME = "docs/transcripts";

/** Where this checkout's line keeps its transcripts, repository-relative: in a folder of its name, and the main line's in none. */
export function transcriptsRel(repoRoot: string): string {
  return onLine(repoRoot, TRANSCRIPTS_DIRNAME);
}

/** One session's page, named so that the directory sorts the way it reads. */
export function sessionTranscriptName(sessionNumber: number): string {
  return `session-${String(sessionNumber).padStart(3, "0")}.html`;
}

/** Where this checkout's line keeps its working record, repository-relative. */
export function runsRel(repoRoot: string): string {
  return onLine(repoRoot, RUNS_DIRNAME);
}

/** `runsRel` as a path on this machine. */
export function runsDir(repoRoot: string): string {
  return join(repoRoot, ...runsRel(repoRoot).split("/"));
}

function onLine(repoRoot: string, path: string): string {
  const line = lineOf(repoRoot);
  return line === null ? path : `${path}/${line}`;
}

/**
 * The directories that hold the RECORD of a session rather than the WORK of
 * one. Both answer to the one predicate below; a second rule beside the
 * first is how one of them comes to be counted and the other not.
 */
const SESSION_RECORD_DIRNAMES: readonly string[] = [MACHINE_DIRNAME, TRANSCRIPTS_DIRNAME];

/**
 * True for a path that RECORDS a session rather than being the work of one.
 *
 * The one place that decides it, and the distinction is load-bearing in the
 * same way for both directories it covers: each is written AFTER the tree it
 * describes. A round is appended after the snapshot it judges, so counting
 * the ledger as session content makes every verified session look like it
 * drifted the instant it was verified. A transcript is committed after the
 * close, so counting it would move the whole-tree digest after the run of
 * record that digest is stamped on -- and the next release would read a tree
 * no longer matching the row.
 *
 * It was `isMachineStatePath` while `.dabbler/` was the only such directory,
 * which named where the files were rather than what they are. The name is
 * what the second directory had to fit.
 */
export function isSessionRecordPath(path: string): boolean {
  let normalized = String(path).replace(/\\/g, "/");
  if (normalized.startsWith("./")) normalized = normalized.slice(2);
  return SESSION_RECORD_DIRNAMES.some(
    (dirname) => normalized === dirname || normalized.startsWith(`${dirname}/`),
  );
}

export function machineDir(root: string): string {
  return join(root, MACHINE_DIRNAME);
}

export function runDir(root: string, runId: string): string {
  return join(root, ...RUNS_DIRNAME.split("/"), runId);
}

// --- Trees ------------------------------------------------------------------

/**
 * A tree object capturing tracked AND untracked non-ignored files, via a
 * throwaway index -- the real index and worktree are untouched. Both ends
 * of a fix-delta diff must be snapshots like this one: a tree-vs-worktree
 * diff reports an untracked file as deleted.
 *
 * The machine-side `.dabbler/` directory is dropped unconditionally, so the
 * ledger cannot appear in a snapshot even in a repository that never got
 * the ignore rule (or that committed the ledger before it did).
 */
/**
 * How many times a snapshot is attempted before the failure is believed.
 *
 * Every git call below reads a tree nobody is writing, so repeating one
 * cannot change what it observes -- which is what makes a retry safe here
 * and would not make it safe on a command that writes. On Windows a
 * plumbing call fails transiently for reasons that have nothing to do with
 * the repository: a scanner or a sibling process holding a file for a
 * moment is enough, and several sessions running at once is enough to make
 * that routine. A snapshot that gave up on the first refusal turned a busy
 * machine into `verify: could not snapshot the working tree` -- a stop that
 * named nothing an operator could act on and that a re-run cleared.
 *
 * Bounded, because a repository that genuinely cannot be read must still
 * fail rather than be retried until someone notices.
 */
const SNAPSHOT_ATTEMPTS = 3;

export function snapshotWorktreeTree(
  repoRoot: string,
  options: { attempts?: number; snapshot?: (repoRoot: string) => string | null } = {},
): string | null {
  const attempts = Math.max(1, options.attempts ?? SNAPSHOT_ATTEMPTS);
  const once = options.snapshot ?? snapshotWorktreeTreeOnce;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const tree = once(repoRoot);
    if (tree !== null) return tree;
  }
  return null;
}

/** One attempt at the snapshot above; `null` is "git refused", not "empty". */
function snapshotWorktreeTreeOnce(repoRoot: string): string | null {
  const tempIndex = join(tmpdir(), `dabbler-verify-index-${uniqueSuffix()}`);
  const env = { GIT_INDEX_FILE: tempIndex };
  try {
    // From the index, which is what the land commits: a file untracked there
    // but still in HEAD is gone from the session's tree, not kept by HEAD. A
    // linked worktree's `.git` is a file, and there HEAD is the start.
    const indexPath = join(repoRoot, ".git", "index");
    if (existsSync(indexPath)) {
      copyFileSync(indexPath, tempIndex);
      // Git trusts an entry's stat data only when the file is older than the
      // index; a copy stamped now would hide an edit made in the same second.
      const { atime, mtime } = statSync(indexPath);
      utimesSync(tempIndex, atime, mtime);
    } else if (runGit(repoRoot, ["read-tree", "HEAD"], { env }).code !== 0) {
      if (runGit(repoRoot, ["read-tree", "--empty"], { env }).code !== 0) {
        return null;
      }
    }
    if (runGit(repoRoot, ["add", "-A"], { env }).code !== 0) return null;
    // After the add, so it also clears entries inherited from HEAD. The
    // exit code is ignored: `--ignore-unmatch` makes "nothing to drop"
    // the normal case.
    runGit(
      repoRoot,
      ["rm", "--cached", "-r", "-f", "--ignore-unmatch", "-q", "--", MACHINE_DIRNAME],
      { env },
    );
    const written = runGit(repoRoot, ["write-tree"], { env });
    return written.code === 0 && written.stdout ? written.stdout : null;
  } finally {
    rmSync(tempIndex, { force: true });
  }
}

/**
 * `tree` with `paths` taken from the working tree and `removed` dropped, or
 * null when git refuses: a baseline moved past the files the framework wrote
 * and untracked and past nothing else, so a step is still measured against
 * everything it changed itself.
 */
export function treeWithPaths(
  repoRoot: string,
  tree: string,
  paths: readonly string[],
  removed: readonly string[] = [],
): string | null {
  const tempIndex = join(tmpdir(), `dabbler-verify-index-${uniqueSuffix()}`);
  const env = { GIT_INDEX_FILE: tempIndex };
  try {
    if (runGit(repoRoot, ["read-tree", tree], { env }).code !== 0) return null;
    if (paths.length > 0 && runGit(repoRoot, ["add", "--", ...paths], { env }).code !== 0) return null;
    if (
      removed.length > 0 &&
      runGitOnPaths(repoRoot, ["rm", "--cached", "-q", "--ignore-unmatch"], removed, { env }).code !== 0
    ) {
      return null;
    }
    const written = runGit(repoRoot, ["write-tree"], { env });
    return written.code === 0 && written.stdout ? written.stdout : null;
  } finally {
    rmSync(tempIndex, { force: true });
  }
}

/**
 * Repository-relative paths differing between two trees, or null on a git
 * failure -- callers fail closed.
 */
export function changedPathsBetween(
  repoRoot: string,
  treeA: string,
  treeB: string,
  options: {
    /** A rename as both its paths, where a path left behind has to count too. */
    readonly bothNames?: boolean;
  } = {},
): string[] | null {
  const result = runGit(repoRoot, [
    "diff", "--name-only", "-z", "--no-ext-diff",
    ...(options.bothNames === true ? ["--no-renames"] : []),
    treeA, treeB,
  ]);
  if (result.code !== 0) return null;
  return result.stdout.split("\0").filter((path) => path !== "");
}

// --- Time -------------------------------------------------------------------

function offsetSuffix(date: Date): string {
  const minutes = -date.getTimezoneOffset();
  const sign = minutes < 0 ? "-" : "+";
  const absolute = Math.abs(minutes);
  const hh = String(Math.floor(absolute / 60)).padStart(2, "0");
  const mm = String(absolute % 60).padStart(2, "0");
  return `${sign}${hh}:${mm}`;
}

function localParts(date: Date): string {
  const pad = (value: number, width = 2): string =>
    String(value).padStart(width, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

/**
 * `datetime.now().astimezone().isoformat(...)` -- local time with an
 * explicit offset. Written only here: an event's clock belongs to the
 * writer, never to its caller.
 *
 * `precision` is the `timespec` the Python twin passes. `milliseconds` is
 * always three digits; `microseconds` is Python's default, which prints six
 * -- and omits the fraction entirely when it is zero, which is what
 * `isoformat()` does and what a naive six-zero pad would get wrong.
 */
export function nowIso(
  precision: "milliseconds" | "microseconds" | "seconds" = "milliseconds",
  date: Date = new Date(),
): string {
  const base = localParts(date);
  const suffix = offsetSuffix(date);
  if (precision === "seconds") return `${base}${suffix}`;
  const millis = date.getMilliseconds();
  if (precision === "milliseconds") {
    return `${base}.${String(millis).padStart(3, "0")}${suffix}`;
  }
  // JavaScript's clock has millisecond resolution, so the microsecond
  // places Python would print are zeros -- and a whole-millisecond value
  // whose microseconds are zero prints no fraction at all in Python.
  if (millis === 0) return `${base}${suffix}`;
  return `${base}.${String(millis).padStart(3, "0")}000${suffix}`;
}

// --- Atomic replace ---------------------------------------------------------

let sequence = 0;

/** Unique within this process, and unique between two of them. */
function uniqueSuffix(): string {
  sequence += 1;
  return `${process.pid}-${sequence}`;
}

/**
 * Temp file plus rename, so a reader sees the old document or the new one
 * and never a half-written middle.
 *
 * The temp name is the target's plus `.tmp-<pid>`, as the Python twin's is:
 * it lands in the same directory, so the rename is on one filesystem and is
 * therefore atomic.
 */
export function atomicWriteJson(path: string, data: unknown): void {
  writeAtomically(path, dumps(data, { indent: 2, ensureAscii: false }) + "\n");
}

export function atomicWriteText(path: string, text: string): void {
  writeAtomically(path, text);
}

/**
 * The bytes, then fsync, then rename.
 *
 * LF endings on every platform: the Python twin opens with `newline="\n"`,
 * so the file it writes on Windows holds LF and this one must too.
 */
function writeAtomically(path: string, body: string): void {
  mkdirSync(dirname(path), { recursive: true });
  const temp = `${path}.tmp-${process.pid}`;
  const handle = openSync(temp, "w");
  try {
    writeSync(handle, body, null, "utf8");
    fsyncSync(handle);
  } finally {
    closeSync(handle);
  }
  renameOnceMore(temp, path);
}

/**
 * The rename, retried once after a short pause when Windows answers `EPERM`
 * or `EBUSY`: an indexer or a scanner holding the target for a moment. One
 * `next` died on exactly that rename of `run.json` and the retry judged the
 * same report normally, so the second attempt is made here, once, and any
 * other answer -- or the same one twice -- is the truth and is thrown.
 */
function renameOnceMore(from: string, to: string): void {
  try {
    renameSync(from, to);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "EPERM" && code !== "EBUSY") throw error;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
    renameSync(from, to);
  }
}

/** A whole file, replaced without the fsync -- for text nothing fsyncs today. */
export function writeTextLf(path: string, text: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text, { encoding: "utf8" });
}

// --- Line endings -------------------------------------------------------------

/**
 * What Python's TEXT mode does on the way out.
 *
 * `open(path, "w")` with no `newline=` argument translates every `\n` to
 * `os.linesep`, so on Windows the Python router writes CRLF into
 * `sessions.json`, the activity log and every `.dabbler/runs/` JSONL --
 * while the files it opens with `newline="\n"` or `newline=""` keep LF.
 * Node writes the bytes it is given either way.
 *
 * So the translation lives here, once, and every writer whose Python twin
 * takes the default goes through it. The rule is not "the record is CRLF":
 * it is per-file, and getting it wrong in either direction is drift the
 * parity control finds -- as it found this one, on the first run, in the
 * one row of `state-writes.jsonl` the case had just appended.
 */
export function platformNewlines(text: string): string {
  return process.platform === "win32" ? text.replace(/\r?\n/g, "\r\n") : text;
}

// --- Round anchors ------------------------------------------------------------
//
// Git-seam plumbing for the rounds ledger: a snapshot tree is written
// through a throwaway index, so on its own it is garbage-collectable and
// unpushable; anchoring wraps it in a commit and points a dabbler ref at
// it. This lived in `evidence.ts`, which made the ledger -- the record's
// single writer -- import UP into the evidence layer to write its own
// anchor: the ledger/critique/evidence knot in the 2026-09-02 measurement.
// The plumbing is the seam's; the row stays the ledger's.

export const ROUND_REF_NAMESPACE = "refs/dabbler/rounds";
export const ROUND_REFSPEC = `+${ROUND_REF_NAMESPACE}/*:${ROUND_REF_NAMESPACE}/*`;

/**
 * Fixed, and not the operator's: an anchor is the router's bookkeeping, and
 * a commit carrying a person's name would read in `git log` as work they
 * did.
 */
const ANCHOR_IDENTITY: Record<string, string> = {
  GIT_AUTHOR_NAME: "dabbler-ai-router",
  GIT_AUTHOR_EMAIL: "router@dabbler.invalid",
  GIT_COMMITTER_NAME: "dabbler-ai-router",
  GIT_COMMITTER_EMAIL: "router@dabbler.invalid",
};

/** What every round ref of one session begins with. A line's are under its name, because every line pushes to one remote. */
export function roundRefsPrefix(repoRoot: string, sessionNumber: number): string {
  return `${onLine(repoRoot, ROUND_REF_NAMESPACE)}/s${Math.trunc(sessionNumber)}/`;
}

export function roundRef(repoRoot: string, sessionNumber: number, roundNumber: number): string {
  return `${roundRefsPrefix(repoRoot, sessionNumber)}r${Math.trunc(roundNumber)}`;
}

/** Whether `rev` names an object this store actually holds. */
export function objectExists(repoRoot: string, rev: string): boolean {
  return runGit(repoRoot, ["cat-file", "-e", `${rev}^{object}`]).code === 0;
}

/**
 * Make `tree` reachable: wrap it in a commit and point the round's ref at
 * it. Returns the anchoring commit, or null when the tree is not in this
 * store -- a row can only anchor an object it has, and inventing one would
 * be a baseline nobody snapshotted.
 */
export function anchorRoundTree(
  repoRoot: string,
  sessionNumber: number,
  roundNumber: number,
  tree: string,
): string | null {
  if (!objectExists(repoRoot, tree)) return null;
  const written = runGit(
    repoRoot,
    [
      "commit-tree",
      tree,
      "-m",
      `dabbler round snapshot: session ${sessionNumber} round ${roundNumber}`,
    ],
    { env: ANCHOR_IDENTITY },
  );
  const commit = written.stdout.trim();
  if (written.code !== 0 || !commit) return null;
  const updated = runGit(repoRoot, [
    "update-ref",
    roundRef(repoRoot, sessionNumber, roundNumber),
    commit,
  ]);
  return updated.code === 0 ? commit : null;
}
