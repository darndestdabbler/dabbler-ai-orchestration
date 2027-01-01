// `dabbler bootstrap` -- set a consumer project up to run the session
// workflow.
//
// **One effect reaches outside the project**, and it is kept deliberately:
// the `.gitignore` rewrite, because a tracked run ledger makes verified work
// look like it changed after verification.
//
// **Nothing here touches the operator's environment, and nothing reads it.**
// It used to persist `DABBLER_TRANSPORT` at user scope, and that variable
// outranked every config layer -- so a preference a bootstrap run could
// shadow was a preference that did nothing, for every repository on the
// machine. Writing it stopped when that was found; READING it stopped too,
// because a layer nothing can show and no verb can write is a layer an
// operator cannot reason about, whoever set it. `--transport` writes this
// checkout's own `.vscode/settings.json`, which is where a choice about a
// checkout belongs: committed, visible, and one command from changed.

import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

import {
  TRANSPORT_ENV_VAR,
  VALID_TRANSPORTS,
  loadConfig,
  writeConfigurationChoice,
} from "../config.ts";
import { freshnessWarnings } from "../discovery.ts";
import { checkWorkingTreeClean } from "../gates.ts";
import { SESSIONS_DIRNAME, SESSION_PLAN_FILENAME, ensureRoundRefspecs, repoRootFor, sessionsDirFor } from "../evidence.ts";
import { heldPush } from "../land.ts";
import { commitAsFramework, haveCommonHistory, reconcileWithOrigin, remoteDefaultBranch, lineOf, repoRelativePath, runGit, sessionId } from "../journal.ts";
import { originHoldsWorkRefusal } from "../session.ts";
import { PROJECT_CONFIG_FILENAME } from "../config.ts";
import { STATUS_IN_PROGRESS } from "../progress.ts";
import { readRawSessionState } from "../sessionState.ts";
import { writeProjection } from "../projection.ts";
import { accountForOwnCommit, commitBeforeDeclaring, undeclaredSessionInFlight } from "../writers.ts";
import {
  DECOMPOSITION_PROMPT,
  MAINTENANCE_DECOMPOSITION_PROMPT,
  PLAN_PROMPT,
  declaredPosture,
  declaresPackaging,
  detectEcosystems,
  detectPackaging,
  ensureCommitGuard,
  ensureGitignore,
  frameworkProjects,
  readPosture,
  scaffoldBootstrapSessions,
  scaffoldProjectConfig,
  writeInstructionFiles,
  removeGeminiInstructions,
  removeStopGate,
} from "../bootstrap/index.ts";
import { SETTINGS_RELPATH } from "../settings.ts";
import { staleModelChoice } from "./configure.ts";
import { writeErr, writeOut } from "./output.ts";

const EXIT_OK = 0;
const EXIT_ERROR = 1;
const EXIT_USAGE = 2;

const CHOICES = [...VALID_TRANSPORTS].sort();

function usage(): string {
  return [
    "usage: dabbler bootstrap [-h] [--project-dir PROJECT_DIR]",
    "                        [--repo-name REPO_NAME] [--remote URL] [--branch NAME]",
    "                        [--print-plan-prompt]",
    "                        [--print-decomposition-prompt]",
    `                        [--transport {${CHOICES.join(",")}}]`,
    "",
    "options:",
    "  --project-dir PROJECT_DIR",
    "                        consumer project root (default: cwd)",
    "  --remote URL          where this project pushes: recorded as `origin`,",
    "                        and the branch is pushed with an upstream so it",
    "                        tracks. The close pushes to the origin, so a",
    "                        project without one cannot close its first",
    "                        session. An existing remote is left exactly as",
    "                        it is.",
    "  --from-origin         start from what origin already holds: into a",
    "                        folder with no commit and no files, check out",
    "                        origin's default branch; otherwise merge origin's",
    "                        branch before the first push. Never a force-push.",
    "  --branch NAME         put the framework's files on this branch: checked",
    "                        out where it exists, here or at origin, and made",
    "                        from the commit checked out where it does not.",
    "                        The scaffold is committed to it and it alone is",
    "                        pushed, with its upstream. Nothing is merged.",
    "  --commit-existing     commit the files already in the folder as the",
    "                        project's starting point, before anything is",
    "                        written.",
    "  --refuse-uncommitted  set up only a git repository with nothing",
    "                        uncommitted: anything else is refused before",
    "                        anything is written, and no repository is",
    "                        initialised.",
    "  --transport {" + CHOICES.join(",") + "}",
    `                        how a provider is reached from this checkout,`,
    `                        written to ${SETTINGS_RELPATH}. Nothing outside`,
    "                        the project is touched: this used to be persisted",
    `                        as ${TRANSPORT_ENV_VAR}, which is no longer read`,
    "                        at all. Omitted: the project's own configuration",
    "                        decides.",
    "",
  ].join("\n");
}

const VALUE_FLAGS = new Set(["--project-dir", "--repo-name", "--remote", "--branch", "--transport"]);
const BARE_FLAGS = new Set([
  "--print-plan-prompt",
  "--print-decomposition-prompt",
  "--from-origin",
  "--commit-existing",
  "--refuse-uncommitted",
]);

interface Parsed {
  readonly projectDir: string;
  readonly repoName: string | null;
  readonly remote: string | null;
  readonly branch: string | null;
  readonly fromOrigin: boolean;
  readonly commitExisting: boolean;
  readonly refuseUncommitted: boolean;
  readonly printPlanPrompt: boolean;
  readonly printDecompositionPrompt: boolean;
  readonly transport: string | null;
}

function parseArgs(argv: readonly string[]): Parsed | string {
  const values = new Map<string, string>();
  const flags = new Set<string>();
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index] as string;
    const equals = token.indexOf("=");
    const name = equals === -1 ? token : token.slice(0, equals);
    if (BARE_FLAGS.has(name)) {
      if (equals !== -1) return `argument ${name}: ignored explicit argument`;
      flags.add(name);
      continue;
    }
    if (!VALUE_FLAGS.has(name)) return `unrecognized arguments: ${token}`;
    if (equals !== -1) {
      values.set(name, token.slice(equals + 1));
      continue;
    }
    const next = argv[index + 1];
    if (next === undefined) return `argument ${name}: expected one argument`;
    values.set(name, next);
    index += 1;
  }
  return {
    projectDir: values.get("--project-dir") ?? ".",
    repoName: values.get("--repo-name") ?? null,
    remote: values.get("--remote") ?? null,
    branch: values.get("--branch") ?? null,
    fromOrigin: flags.has("--from-origin"),
    commitExisting: flags.has("--commit-existing"),
    refuseUncommitted: flags.has("--refuse-uncommitted"),
    printPlanPrompt: flags.has("--print-plan-prompt"),
    printDecompositionPrompt: flags.has("--print-decomposition-prompt"),
    transport: values.get("--transport") ?? null,
  };
}

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

/**
 * The transport an operator named, written where a choice about a CHECKOUT
 * belongs: the project's own `.vscode/settings.json`.
 *
 * It used to be persisted as an environment variable at user scope, which
 * outranked every config layer -- so the one thing it reliably did was
 * shadow whatever a later `dabbler configure` set, silently, for every
 * repository on the machine. Nothing here touches the host now, nothing
 * reads the variable, and a run that names no transport changes nothing.
 */
function applyTransportPreference(parsed: Parsed): void {
  if (parsed.transport === null) return;
  const written = writeConfigurationChoice(parsed.projectDir, {
    transport: parsed.transport,
  });
  for (const line of written.changed) writeOut(`bootstrap: ${line}\n`);
  writeOut(`bootstrap: written to ${written.path}\n`);
}

export async function bootstrapVerb(argv: string[]): Promise<number> {
  if (argv.includes("-h") || argv.includes("--help")) {
    writeOut(usage());
    return EXIT_OK;
  }
  const parsed = parseArgs(argv);
  if (typeof parsed === "string") {
    writeErr(`${usage()}dabbler bootstrap: error: ${parsed}\n`);
    return EXIT_USAGE;
  }
  if (
    parsed.transport !== null &&
    !(VALID_TRANSPORTS as readonly string[]).includes(parsed.transport)
  ) {
    writeErr(
      `dabbler bootstrap: argument --transport: invalid choice: ` +
        `'${parsed.transport}' (choose from ${CHOICES.map((c) => `'${c}'`).join(", ")})\n`,
    );
    return EXIT_USAGE;
  }

  // Session 1 asks what the work is for the same way under either posture;
  // session 2 plans for the project's own posture.
  if (parsed.printPlanPrompt) {
    writeOut(PLAN_PROMPT + "\n");
    return EXIT_OK;
  }
  if (parsed.printDecompositionPrompt) {
    const maintained = declaredPosture(parsed.projectDir) === "maintenance";
    writeOut((maintained ? MAINTENANCE_DECOMPOSITION_PROMPT : DECOMPOSITION_PROMPT) + "\n");
    return EXIT_OK;
  }

  const project = parsed.projectDir;
  if (!isDirectory(project)) {
    writeErr(`bootstrap: not a directory: ${project}\n`);
    return EXIT_USAGE;
  }
  // A set-up offered on a repository a person already maintains: their
  // uncommitted work is not folded into a set-up commit, and a folder in no
  // repository is not initialised. Refused in the close's own words, before
  // anything is written.
  if (parsed.refuseUncommitted) {
    const [clean, why] = checkWorkingTreeClean(project);
    if (!clean) {
      writeErr(
        `dabbler bootstrap: refused -- ${why}. Nothing has been written: ` +
          "commit or undo the changes, then set up again.\n",
      );
      return EXIT_ERROR;
    }
  }
  const refusal = branchRefusal(project, parsed);
  if (refusal !== null) {
    writeErr(`dabbler bootstrap: error: ${refusal}\n`);
    return EXIT_USAGE;
  }

  // A repository, before anything else. Everything after this needs one --
  // the commit guard lives under .git/hooks, the scaffold is committed at
  // the end, and every later verb hashes trees, commits and pushes -- and
  // a folder that has not been `git init`ed yet is the ordinary state of a
  // project on its first day. The extension's Set Up New Project already
  // initialises one; a plain-shell bootstrap left the operator to do it by
  // hand, after every verb had refused. The remote is still theirs: the
  // line below says so once, and the push gate at every close.
  if (repoRootFor(project) === null) {
    const init = runGit(project, ["init"]);
    if (init.code !== 0) {
      writeErr(
        `bootstrap: ${project} is not a git repository and \`git init\` failed ` +
          `(${init.stderr.trim() || "no output"}). The framework needs one for its ` +
          "tree hashes, its commit and its push; initialise it and run this again.\n",
      );
      return EXIT_ERROR;
    }
    writeOut(
      `bootstrap: initialised a git repository in ${project} -- the framework ` +
        "needs one for its tree hashes, its commit and its push. Add a remote " +
        "before the first close; until then the repository is local-only.\n",
    );
  }

  // Where this project pushes, when the caller was given it. Recorded here,
  // before the line below says whether this repository has a
  // remote; the PUSH waits until the scaffold is committed, because until
  // then there is nothing to push.
  const remote = parsed.remote === null ? null : addOrigin(project, parsed.remote.trim());
  if (remote !== null && remote.note) writeOut(`bootstrap: ${remote.note}\n`);
  if (remote !== null && remote.error) {
    writeErr(
      `bootstrap: could not record the remote (${remote.error}). The project is ` +
        "still set up; add it yourself before the first close, which pushes.\n",
    );
  }

  // The two answers a person gave Set Up New Project, acted on before
  // anything is written: a folder with nothing in it takes origin's history
  // as a clone would, any other is put on origin's default branch so the
  // merge below brings that branch in, and the folder's own files become
  // the first commit.
  const fromOrigin = parsed.fromOrigin ? startFromOrigin(project) : null;
  if (fromOrigin?.line) writeOut(`bootstrap: ${fromOrigin.line}\n`);
  if (parsed.branch !== null) {
    const checkedOut = checkOutBranch(project, parsed.branch);
    if (checkedOut.error) {
      writeErr(
        `bootstrap: could not check out '${parsed.branch}' (${checkedOut.error}); ` +
          "nothing of the framework's has been written.\n",
      );
      return EXIT_ERROR;
    }
    if (checkedOut.line) writeOut(`bootstrap: ${checkedOut.line}\n`);
  }
  if (parsed.commitExisting) {
    const started = commitStartingPoint(project);
    if (started) writeOut(`bootstrap: ${started}\n`);
  }

  // Every path bootstrap itself writes, so it can commit exactly those and
  // nothing else. Sweeping the tree would fold whatever the operator had
  // open into a commit they did not write.
  const written: string[] = [];
  for (const path of writeInstructionFiles(project, parsed.repoName)) {
    writeOut(`bootstrap: wrote managed section in ${path}\n`);
    written.push(path);
  }
  {
    // A deleted file is committed only where git tracks it: naming a path
    // git never knew fails the add, and the commit with it.
    const retired = removeGeminiInstructions(project);
    if (retired !== null) {
      writeOut(`bootstrap: removed the retired GEMINI.md managed section from ${retired}\n`);
      const root = repoRootFor(project);
      const tracked =
        root !== null &&
        runGit(root, ["ls-files", "--error-unmatch", "--", repoRelativePath(root, retired)]).code === 0;
      if (existsSync(retired) || tracked) written.push(retired);
    }
  }
  if (ensureGitignore(project)) {
    const path = join(project, ".gitignore");
    writeOut(`bootstrap: added ignore rules to ${path}\n`);
    written.push(path);
  }
  {
    // The Claude Code Stop hook the framework used to install is taken out
    // wherever the install ran: bootstrap knows only the host it runs
    // under (the CLAUDECODE marker), so it removes the entry there, and a
    // session registering under claude-code removes it for itself.
    const unhooked = process.env["CLAUDECODE"] ? removeStopGate(project) : null;
    if (unhooked !== null) {
      writeOut(`bootstrap: removed the stop gate from ${unhooked}\n`);
      written.push(unhooked);
    }
  }
  // Re-run on an existing clone, this is the migration: a clone made before
  // round refs existed carries neither refspec, and the fix only reaches the
  // machine a session moves to once its clone fetches them.
  if (repoRootFor(project)) {
    for (const entry of ensureRoundRefspecs(project)) {
      writeOut(
        `bootstrap: configured ${entry} so verification-round ` +
          "baselines travel with a push and a fetch\n",
      );
    }
  }
  const hook = ensureCommitGuard(project);
  if (hook !== null) {
    writeOut(`bootstrap: installed the step-execution commit guard at ${hook}\n`);
  }
  applyTransportPreference(parsed);

  // Read before anything below is committed: the posture is what the
  // repository held when set-up began, not what set-up wrote.
  const posture = readPosture(project);
  const configPath = scaffoldProjectConfig(project, posture);
  if (configPath !== null) written.push(configPath);
  // A stored model choice the catalog no longer lists is met here, at
  // set-up, through the one reading `session start` refuses on -- rather
  // than as the first start's refusal, which is where the sample's operator
  // learned it. A reading that cannot be made is `dabbler configuration
  // options`'s to explain, and never a failed set-up.
  try {
    const stale = staleModelChoice(project);
    if (stale !== null) {
      writeOut(`bootstrap: the next \`session start\` would refuse -- ${stale}\n`);
    }
  } catch {
    // Nothing: the set-up stands whatever the catalog holds.
  }
  if (configPath !== null) {
    const declared = detectEcosystems(project);
    writeOut(`bootstrap: scaffolded ${configPath}\n`);
    writeOut(
      "bootstrap: it declares " +
        (declared.length > 0
          ? declared.map((eco) => eco.key).join(", ") +
            " — check the command and narrow what each suite covers"
          : "no test suite, because nothing in this repository says how " +
            "its tests run; declare one before the first session that " +
            "writes code") +
        "\n",
    );
    writeOut(
      `bootstrap: posture: ${posture.posture} -- ${posture.reason}. ` +
        (posture.posture === "maintenance"
          ? "Its projects, their targets, their formats and their folders are kept as they are. "
          : "") +
        `The line is in ${PROJECT_CONFIG_FILENAME}; committing it is the confirmation, ` +
        "and changing the one word changes it.\n",
    );
    const framework = frameworkProjects(project);
    if (framework.length > 0) {
      writeOut(
        `bootstrap: ${framework.join(", ")} carry no Sdk attribute, so they are .NET ` +
          "Framework projects, which `dotnet test` cannot build; they build the way Visual " +
          `Studio builds them, and ${PROJECT_CONFIG_FILENAME} declares a compile control with ` +
          "MSBuild and a suite for any test project, MSBuild and vstest found on this machine " +
          "through vswhere when they run. A machine without Visual Studio or the Build Tools is stopped at " +
          "`session start`, naming what to install.\n",
      );
    }
  }
  // The same, for publishing. A repository whose build files say they are
  // meant to become a package has everything derivable already derived; what
  // it cannot derive is where the result goes, and saying so once at setup
  // is what gets it declared before the first release: until it is, every
  // session is held with nothing to publish, and nobody is asked.
  const packaging = detectPackaging(project);
  const packagingRoot = repoRootFor(project);
  if (packagingRoot !== null && !declaresPackaging(project)) {
    if (packaging.recipe !== null) {
      writeOut(
        "bootstrap: this repository's build files say they are meant to be " +
          `published (${packaging.recipe.key}), and ${PROJECT_CONFIG_FILENAME} declares no ` +
          "`packaging:` block. Until it does, every session is held with nothing to publish: " +
          "declare the feed and the NAME of the credential variable there -- the commented " +
          `block shows the shape, and the pack is \`${packaging.recipe.pack.join(" ")}\`.\n`,
      );
    } else if (packaging.reason) {
      // Silence that explains itself. "No packaging block" and "no packaging
      // block BECAUSE your project files are below the root" are the same
      // outcome and not the same message, and only one of them can be acted
      // on.
      writeOut(`bootstrap: no packaging declared -- ${packaging.reason}\n`);
    }
  }

  // Said at setup, where it is cheap to act on, rather than at the close --
  // which is where it used to surface, as a printed `git push
  // --set-upstream` for a remote nobody had created. Nobody is asked: a
  // repository with no remote is local-only by that fact, and the push
  // gate says so at every close until one is added.
  const repoRoot = repoRootFor(project);
  if (repoRoot !== null && runGit(repoRoot, ["remote"]).stdout.trim() === "") {
    writeOut(
      "bootstrap: this repository has no remote, so it is local-only: the land " +
        "pushes nothing until `git remote add origin <url>`.\n",
    );
  }

  // The Solution Explorer has something to render from the first minute:
  // the projection reads the build files, and a repository with none is
  // its one project.
  try {
    writeProjection(project);
  } catch {
    // A rendering must not stop set-up; the tree derives again when it opens.
  }

  const scaffolded = scaffoldBootstrapSessions(project);
  for (const path of scaffolded) {
    writeOut(`bootstrap: scaffolded ${path}\n`);
    written.push(path);
  }
  // It used to print "commit what this just wrote" — the framework asking
  // the operator to run a command it could run itself, about files it had
  // just written, knowing exactly why session 1 would be refused while they
  // sat uncommitted. It commits them, whether or not this run also
  // scaffolded the sessions: a re-run that only refreshes the guidance
  // leaves the same dirty tree behind, and the same session 1 refusal.
  //
  // Not while a session is in flight. That guard is written for a fresh
  // project, and session 94 met it mid-session: a regenerated AGENTS.md
  // went out as "Set up Dabbler", a commit outside the framework's own land
  // phase. With a session in flight the land's `git add -A` is what
  // commits these, and the step's report still passes -- the driver
  // compares trees, not commits.

  const inFlight = sessionInFlight(project);
  const commit =
    inFlight === null
      ? commitOwnScaffold(project, written)
      : { committed: false, reason: "" };
  if (inFlight !== null && written.length > 0) {
    // "Its land commits them" is true only AFTER the session has declared
    // its task; before that the declaration refuses a tree carrying
    // changes, and the operator is who commits them. One rule, in
    // writers.ts beside what a declaration is.
    // Bootstrap still commits nothing itself: session 94's rule stands.
    const undeclared = undeclaredSessionInFlight(sessionsDirFor(project));
    writeOut(
      `bootstrap: wrote ${written.length} file(s) and left them uncommitted: ` +
        (undeclared === null
          ? `session ${sessionId(inFlight, lineOf(project))} is in flight, and its land is what commits them.\n`
          : `${commitBeforeDeclaring(undeclared, "them", lineOf(project))}\n`),
    );
  } else if (commit.committed) {
    writeOut(
      `bootstrap: committed ${written.length} file(s) it wrote` +
        "; the declaration a session makes comes before its work, so session 1 " +
        "would be refused while they sat uncommitted.\n",
    );
  } else if (commit.reason) {
    writeErr(
      `bootstrap: could not commit its own scaffold (${commit.reason}). ` +
        "Commit these files before session 1, which is refused while they " +
        "sit uncommitted.\n",
    );
  }
  // A folder that already had files merges origin's branch, as the person
  // said to, whether this run recorded the remote or found it; on a clash
  // this checkout's copy is kept.
  if (fromOrigin !== null && !fromOrigin.adopted) {
    const root = repoRootFor(project);
    const merged = root === null ? null : reconcileWithOrigin(root, { allowUnrelated: true });
    if (merged?.line) writeOut(`bootstrap: ${merged.line}\n`);
  }
  // The upstream, once there is a commit to carry it. A rejected push is
  // reported and is not fatal: the remote is recorded either way, and a
  // half-configured remote an operator can finish beats a set-up that died
  // after writing the scaffold.
  //
  // A named branch is pushed once and on its own: no merge and no retry,
  // because either would reach a branch nobody named, and the default
  // branch differing from it is the point rather than a mismatch.
  const held = parsed.branch !== null || remote?.added ? heldPush(sessionsDirFor(repoRootFor(project) ?? project)) : null;
  if (held !== null) {
    writeOut(`bootstrap: nothing was pushed: ${held}.\n`);
  } else if (parsed.branch !== null) {
    const root = repoRootFor(project);
    if (root !== null && hasOrigin(root)) {
      const pushed = pushUpstream(project);
      if (pushed.error === "") {
        writeOut(
          `bootstrap: pushed ${pushed.branch} to origin and set it to track there; ` +
            "no other branch was pushed.\n",
        );
      } else {
        writeErr(
          `bootstrap: the first push of ${parsed.branch} failed (${pushed.error}). ` +
            `Push it yourself once: git push -u origin ${parsed.branch}\n`,
        );
      }
    }
  } else if (remote !== null && remote.added) {
    let pushed = pushUpstream(project);
    // A host that initialised the repository with a README refuses the first
    // push. That commit is merged and the push made again; anything more on
    // origin is left for Start Session, which asks before merging it.
    if (pushed.error !== "") {
      const root = repoRootFor(project);
      const reconciled = root === null ? null : reconcileWithOrigin(root, { allowUnrelated: false });
      if (reconciled?.held) {
        writeErr(`bootstrap: ${originHoldsWorkRefusal(reconciled.held).replace(/ To merge it[\s\S]*$/, "")} Start Session asks whether to merge it.\n`);
      } else if (reconciled?.line) {
        writeOut(`bootstrap: ${reconciled.line}\n`);
        pushed = pushUpstream(project);
      }
    }
    if (pushed.error === "") {
      writeOut(
        `bootstrap: pushed ${pushed.branch} to origin and set it to track there, ` +
          "which is what the close's push reads.\n",
      );
      const mismatch = defaultBranchMismatch(project, pushed.branch);
      if (mismatch !== null) writeErr(mismatch);
    } else {
      writeErr(
        `bootstrap: origin is recorded, but the first push failed (${pushed.error}). ` +
          `Push it yourself once: git push -u origin ${pushed.branch || "<branch>"}\n`,
      );
    }
  } else if (commit.committed) {
    // The commit reaches the remote now, as Configure's does, rather than
    // waiting for the first close; with no remote the local-only line above
    // has already said why nothing is pushed.
    pushOwnCommit(project);
  }
  if (scaffolded.length > 0) {
    writeOut(
      "bootstrap: now choose Start Session on this repository's row in " +
        "the Work Explorer — session 1 authors the project plan, then session 2 " +
        "breaks it into numbered sessions. Session 1 will ask you what " +
        "the project is; the plan's substance is yours, and it does not " +
        "guess it.\n",
    );
  } else {
    writeOut(
      "bootstrap: a session plan already exists; scaffolding skipped " +
        "(instruction files refreshed only).\n",
    );
  }
  // The one place a record that was never made is worth mentioning: this is
  // where a project is set up, and this is the verb that owns it. `session
  // start` used to say it instead, at every start of every session, and
  // nothing in the framework ever answered it -- so the sentence stayed
  // there being scrolled past for the life of the repository.
  //
  // Said, not done: enumeration reads each vendor's models endpoint, and
  // bootstrap is run on machines with no keys, behind proxies and in tests.
  // A setup verb that fails, or hangs, because a provider is down would be
  // a worse defect than the one this replaces.
  for (const line of absentRecordNotices(project)) writeOut(`${line}\n`);
  return EXIT_OK;
}

/**
 * The discovery records this project has never made, if any.
 *
 * `projectDir` is the project bootstrap was TOLD to act on, and both the
 * config's layers and the record's path are read for it. Neither was, and
 * the one line this function prints then named the working directory's
 * `.dabbler` while every other line of the same run named the project
 * (D264) -- a reader sent to a file that was never going to be there.
 *
 * Best-effort and silent on failure: a configuration this cannot read is
 * not a reason to fail a setup, and there is nothing here a project needs
 * in order to run a session.
 */
function absentRecordNotices(projectDir: string): string[] {
  try {
    const config = loadConfig(undefined, projectDir);
    const stale = freshnessWarnings(config, Date.now(), true);
    const existing = new Set(freshnessWarnings(config, Date.now(), false));
    return stale.filter((line) => !existing.has(line));
  } catch {
    return [];
  }
}

/**
 * The number of the session in flight under this project's sessions root,
 * or null: no ledger, no usable ledger, or nothing in progress.
 */
function sessionInFlight(projectDir: string): number | null {
  let state: Record<string, unknown> | null;
  try {
    state = readRawSessionState(sessionsDirFor(projectDir));
  } catch {
    return null;
  }
  const rows = Array.isArray(state?.["sessions"])
    ? (state?.["sessions"] as Array<Record<string, unknown>>)
    : [];
  const open = rows.find((row) => row["status"] === STATUS_IN_PROGRESS);
  if (open === undefined) return null;
  const number = Number(open["number"]);
  return Number.isInteger(number) ? number : null;
}

/**
 * Record `origin`, or say why it was left alone.
 *
 * An existing remote is never rewritten. It is the operator's statement of
 * where this repository lives, and set-up is not where that changes -- a
 * command that silently repointed `origin` would move a project's pushes
 * somewhere nobody chose.
 */
function addOrigin(
  projectDir: string,
  url: string,
): { readonly added: boolean; readonly note: string; readonly error: string } {
  if (url === "") return { added: false, note: "", error: "" };
  const root = repoRootFor(projectDir);
  if (root === null) return { added: false, note: "", error: "not inside a git repository" };
  const existing = runGit(root, ["remote"]).stdout.trim();
  if (existing !== "") {
    return {
      added: false,
      note: `this repository already has a remote (${existing.split("\n")[0]}), left as it is`,
      error: "",
    };
  }
  const added = runGit(root, ["remote", "add", "origin", url]);
  if (added.code !== 0) {
    return { added: false, note: "", error: added.stderr.trim() || "git remote add failed" };
  }
  return { added: true, note: `recorded origin ${url}`, error: "" };
}

/**
 * Commit every file already in the project folder -- and nothing outside it,
 * where the folder is inside a larger repository -- as the project's
 * starting point. Answers the line to print, or "" when there was nothing.
 */
function commitStartingPoint(projectDir: string): string {
  const root = repoRootFor(projectDir);
  if (root === null) return "";
  const scope = repoRelativePath(root, projectDir) || ".";
  const added = runGit(root, ["add", "-A", "--", scope]);
  if (added.code !== 0) return `could not commit the starting point (${added.stderr.trim() || "git add failed"})`;
  if (runGit(root, ["diff", "--cached", "--quiet", "--", scope]).code === 0) return "";
  const committed = commitAsFramework(root, "Starting point", [scope]);
  if (committed.code === 0) accountForOwnCommit(root, sessionsDirFor(projectDir));
  return committed.code === 0
    ? "committed the files already in the folder as the project's starting point."
    : `could not commit the starting point (${committed.stderr.trim() || "git commit failed"})`;
}

/**
 * Start from origin's default branch. Where this folder has no commit and no
 * file of its own it is checked out, tracking origin: one history, as a
 * clone would have, and nothing merged (`adopted`). Anywhere else this
 * branch takes origin's default branch's name, so the merge that follows
 * brings THAT branch in and the push lands on it.
 */
function startFromOrigin(projectDir: string): { readonly line: string; readonly adopted: boolean } {
  const root = repoRootFor(projectDir);
  const branch = root === null ? null : remoteDefaultBranch(root);
  if (root === null || branch === null) return { line: "", adopted: false };
  const born = runGit(root, ["rev-parse", "-q", "--verify", "HEAD"]).code === 0;
  if (!born && !readdirSync(root).some((entry) => entry !== ".git")) {
    const fetched = runGit(root, ["fetch", "-q", "origin", `+refs/heads/${branch}:refs/remotes/origin/${branch}`]);
    const checked =
      fetched.code === 0 ? runGit(root, ["checkout", "-q", "-B", branch, "--track", `origin/${branch}`]) : fetched;
    return checked.code === 0
      ? { line: `checked out origin's ${branch}; the project starts from its history.`, adopted: true }
      : { line: `could not check out origin's ${branch} (${checked.stderr.trim() || "git failed"})`, adopted: false };
  }
  const current = runGit(root, ["symbolic-ref", "--short", "HEAD"]).stdout.trim();
  if (current === branch) return { line: "", adopted: false };
  const renamed = born
    ? runGit(root, ["branch", "-m", branch])
    : runGit(root, ["symbolic-ref", "HEAD", `refs/heads/${branch}`]);
  return {
    line:
      renamed.code === 0
        ? `this branch is now '${branch}', origin's default, so origin's work is merged into it.`
        : `could not take origin's branch name '${branch}' (${renamed.stderr.trim() || "git failed"}); ` +
          `origin's '${current}' is merged if it has one.`,
    adopted: false,
  };
}

/**
 * Why `--branch` cannot be honoured in this folder, or null. Asked before
 * anything is written, so a refusal leaves the folder as it was.
 *
 * A branch is made from a commit, so a repository with none has nothing to
 * make it from -- except where `--from-origin` is about to check out
 * origin's default branch into an empty folder. Into a folder with work of
 * its own, `--from-origin` merges origin's branch into that work, and which
 * branch should carry the result is a person's to work out in git. A
 * repository already set up has its branch, and changing it is git's.
 */
function branchRefusal(projectDir: string, parsed: Parsed): string | null {
  const name = parsed.branch;
  if (name === null) return null;
  if (runGit(projectDir, ["check-ref-format", "--branch", name]).code !== 0) {
    return `argument --branch: '${name}' is not a name git accepts for a branch`;
  }
  if (existsSync(join(projectDir, "docs", SESSIONS_DIRNAME, SESSION_PLAN_FILENAME))) {
    return (
      "--branch is for setting a repository up, and this one already is: it has a session plan. " +
      "Its branch is changed in git, and bootstrap without --branch refreshes it where it is"
    );
  }
  const root = repoRootFor(projectDir);
  const born = root !== null && runGit(root, ["rev-parse", "-q", "--verify", "HEAD"]).code === 0;
  if (parsed.fromOrigin) {
    const empty = !born && readdirSync(root ?? projectDir).every((entry) => entry === ".git");
    return empty
      ? null
      : "--branch with --from-origin is for an empty folder: here origin's default branch would be " +
          "merged into this folder's own work, and which branch carries that is yours to settle in git";
  }
  return born
    ? null
    : "--branch needs a commit to branch from, and this repository has none; " +
        "commit something first, or set up without --branch";
}

/**
 * Put the checkout on `name`. A branch that exists, here or at origin, is
 * checked out as it is; one that does not is made from the commit checked
 * out. Nothing is merged either way.
 */
function checkOutBranch(projectDir: string, name: string): { readonly line: string; readonly error: string } {
  const root = repoRootFor(projectDir);
  if (root === null) return { line: "", error: "not inside a git repository" };
  if (runGit(root, ["rev-parse", "-q", "--verify", "HEAD"]).code !== 0) {
    return { line: "", error: "there is no commit to branch from" };
  }
  const current = runGit(root, ["symbolic-ref", "--short", "-q", "HEAD"]).stdout.trim();
  if (current === name) return { line: "", error: "" };
  const failed = (result: { code: number; stderr: string }) =>
    result.code === 0 ? "" : result.stderr.trim() || "git switch failed";
  if (runGit(root, ["show-ref", "--verify", "--quiet", `refs/heads/${name}`]).code === 0) {
    const error = failed(runGit(root, ["switch", "-q", name]));
    return { line: error ? "" : `checked out '${name}', which already existed.`, error };
  }
  const atOrigin =
    hasOrigin(root) &&
    runGit(root, ["fetch", "-q", "origin", `+refs/heads/${name}:refs/remotes/origin/${name}`]).code === 0;
  if (atOrigin) {
    const error = failed(runGit(root, ["switch", "-q", "-c", name, "--track", `origin/${name}`]));
    return { line: error ? "" : `checked out origin's '${name}', which already existed.`, error };
  }
  const error = failed(runGit(root, ["switch", "-q", "-c", name]));
  return {
    line: error
      ? ""
      : `made '${name}' from ${current ? `'${current}'` : "the commit checked out"} and checked it out; ` +
        "the framework's files are committed to it and to no other branch.",
    error,
  };
}

function hasOrigin(root: string): boolean {
  return runGit(root, ["remote"]).stdout.split("\n").some((entry) => entry.trim() === "origin");
}

/**
 * Push the commit Set Up made, and say where: a bare push to the upstream
 * the branch tracks, whichever remote that is; otherwise, with an origin,
 * the branch pushed there with an upstream.
 */
function pushOwnCommit(projectDir: string): void {
  const root = repoRootFor(projectDir);
  if (root === null) return;
  const held = heldPush(sessionsDirFor(root));
  if (held !== null) {
    writeOut(`bootstrap: the commit was not pushed: ${held}.\n`);
    return;
  }
  const upstream = runGit(root, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]);
  let error: string;
  let again: string;
  let where: string;
  if (upstream.code === 0) {
    const pushed = runGit(root, ["push"]);
    error = pushed.code === 0 ? "" : pushed.stderr.trim() || "git push failed";
    again = "git push";
    where = upstream.stdout.trim();
  } else if (hasOrigin(root)) {
    const pushed = pushUpstream(projectDir);
    error = pushed.error;
    again = `git push -u origin ${pushed.branch || "<branch>"}`;
    where = "origin";
  } else {
    if (runGit(root, ["remote"]).stdout.trim() !== "") {
      writeOut("bootstrap: the commit was not pushed: this branch tracks no upstream and there is no origin.\n");
    }
    return;
  }
  if (error === "") writeOut(`bootstrap: pushed that commit to ${where}.\n`);
  else writeErr(`bootstrap: the commit was made, but the push failed (${error}). Push it yourself once: ${again}\n`);
}

/** Push the checked-out branch with an upstream, so a bare `git push` works after. */
function pushUpstream(projectDir: string): { readonly branch: string; readonly error: string } {
  const root = repoRootFor(projectDir);
  if (root === null) return { branch: "", error: "not inside a git repository" };
  const branch = runGit(root, ["symbolic-ref", "--short", "HEAD"]).stdout.trim();
  if (branch === "") return { branch: "", error: "no branch is checked out" };
  const pushed = runGit(root, ["push", "-u", "origin", branch]);
  return {
    branch,
    error: pushed.code === 0 ? "" : pushed.stderr.trim() || "git push failed",
  };
}

/**
 * The warning for a repository whose host disagrees with its operator about
 * which branch is the trunk, or null when they agree.
 *
 * This is the earliest the mismatch can be seen: the branch has just been
 * pushed, so the host's answer and the operator's are both known for the
 * first time, and every later reader of them -- the close's push, a focused
 * checkout's clone -- inherits whichever is wrong. A host that initialised
 * the repository with a README holds a branch that shares no history with
 * anything here, and saying so is the difference between a fix now and a
 * clone that silently arrives holding one file.
 */
function defaultBranchMismatch(projectDir: string, pushedBranch: string): string | null {
  const root = repoRootFor(projectDir);
  if (root === null || pushedBranch === "") return null;
  const hosted = remoteDefaultBranch(root);
  if (hosted === null || hosted === pushedBranch) return null;
  const fetched = runGit(root, ["fetch", "-q", "origin", hosted]);
  const unrelated =
    fetched.code === 0 ? haveCommonHistory(root, "HEAD", "FETCH_HEAD") === false : null;
  // The situation, then the choice, then the command for each answer. It
  // used to stop after the situation, which left a correct diagnosis and a
  // manual git problem in the same breath -- and the operator holding both.
  //
  // Both answers are offered because the framework does not know which one
  // is wanted: which branch a repository's trunk is, is the operator's to
  // say, and a framework that picked would be spelling a branch name for
  // them. They are NOT the same act, and the text has to say so -- one
  // deletes a branch a host created, the other rewrites the branch the work
  // is on over a history it does not share, and a prompt that offered them
  // as equals would be collecting consent for something it had not
  // described.
  return (
    `bootstrap: origin's default branch is '${hosted}', but this project is on '${pushedBranch}'` +
    (unrelated === true
      ? ` and the two share no history -- '${hosted}' is a placeholder the host created, not an earlier state of this work`
      : "") +
    `. A clone of origin checks out its default, so it would arrive on '${hosted}'.\n` +
    "bootstrap: which branch is this repository's trunk? Both answers are yours to make, " +
    "and they are not the same act:\n" +
    `  '${pushedBranch}' -- the branch your work is on. It stays, and '${hosted}' is deleted ` +
    "at origin; nothing of yours moves.\n" +
    `    dabbler repo retrunk --to ${pushedBranch} --approve "<your name>"\n` +
    `  '${hosted}' -- the branch the host named. '${pushedBranch}' has to become it, ` +
    (unrelated === true
      ? `and because the two share no history that is a FORCE-PUSH: everything now on '${hosted}' is gone.\n` +
        `    dabbler repo retrunk --to ${hosted} --approve "<your name>" --rewrite-history\n`
      : `which git will refuse unless it fast-forwards -- if '${hosted}' has moved since, ` +
        "nothing is pushed until you have merged it or approved discarding it.\n" +
        `    dabbler repo retrunk --to ${hosted} --approve "<your name>"\n`) +
    "bootstrap: either way, which branch is default is a setting on the host and no git " +
    "command changes it; the verb prints where to move it.\n"
  );
}

/**
 * Commit the paths handed to it, and only those.
 *
 * Named paths rather than `git add -A`: setup runs in a directory the
 * operator may already have work in, and folding that into a commit they did
 * not write is worse than leaving the scaffold uncommitted.
 *
 * Every failure is reported and none is fatal. A repository with no committer
 * identity, or a hook that refuses, is a thing an operator can fix -- and a
 * bootstrap that died at the commit would leave the files written and the
 * project half set up, which is the state this whole session exists to stop
 * handing people.
 */
function commitOwnScaffold(
  projectDir: string,
  paths: readonly string[],
): { readonly committed: boolean; readonly reason: string } {
  if (paths.length === 0) return { committed: false, reason: "" };
  const root = repoRootFor(projectDir);
  if (root === null) {
    return { committed: false, reason: "not inside a git repository" };
  }
  // Canonical on both sides: git answers with its own spelling of the root
  // and these paths are the caller's, so a repository reached through an
  // alias -- a junction, a short name, a mapped drive -- staged nothing and
  // reported the scaffold already committed.
  const relative = paths.map((path) => repoRelativePath(root, path));
  const added = runGit(root, ["add", "--", ...relative]);
  if (added.code !== 0) {
    return { committed: false, reason: added.stderr.trim() || "git add failed" };
  }
  // Nothing staged means the files were already committed -- a re-run on an
  // existing project, which is the ordinary case and not a failure.
  if (runGit(root, ["diff", "--cached", "--quiet", "--", ...relative]).code === 0) {
    return { committed: false, reason: "" };
  }
  const committed = commitAsFramework(
    root,
    "Set up Dabbler\n\nWritten and committed by `dabbler bootstrap`: the managed guidance, the\nignore rule for the router's machine state, the project's own declaration,\nand the two setup sessions. Session 1 is refused while these sit\nuncommitted, so the command that wrote them commits them.",
    relative,
  );
  if (committed.code !== 0) {
    return {
      committed: false,
      reason: committed.stderr.trim() || "git commit failed",
    };
  }
  accountForOwnCommit(root, sessionsDirFor(projectDir));
  return { committed: true, reason: "" };
}
