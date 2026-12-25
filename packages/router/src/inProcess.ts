// `Router`, satisfied by calling this package's own modules.
//
// It is the implementation the extension holds after the cutover, and it
// replaces one that spawned `python -m ai_router.<module>` and read the
// pipe. Three things follow from there being no process any more.
//
// **The verbs are still reached through their command-line handlers.**
// Not because a command line is wanted -- there is none -- but because a
// handler is where a verb's arguments are checked and its refusals are
// worded, and reaching past it would be a second implementation of both.
// `capture` collects what the handler wrote; `standIn` answers the paths
// it does not name. The exception is the verbs whose answer has a schema:
// those call the module directly, because rendering an object to JSON in
// order to parse it back is a round trip through text nothing needs.
//
// **Two calls cannot be in flight at once.** The captured output buffer
// and the working directory are both process-wide, and neither has a
// correct answer for two verbs standing in two repositories. Calls queue,
// in the order they arrive.
//
// **A verb runs on the caller's thread.** In a VS Code extension host that
// is the UI's thread, so what the extension asks for is a design
// constraint rather than a taste: the projection is a few file reads and
// is polled, and `session cancel` is a click the operator is watching. The
// verbs that buy a model or run a suite -- `verify`, `session next` -- are
// engine-facing, and belong in the terminal `dabbler` is on, which is
// where the framework's own lifecycle runs them.

import { homedir } from "node:os";

import { readPlan } from "./approvedPlan.ts";
import { sessionsDirFor } from "./evidence.ts";
import { latestRound, sessionRunDir } from "./ledger.ts";
import { asAPersonsClick, decideCards } from "./session.ts";
import { buildProjection } from "./progress.ts";
import { standIn } from "./workdir.ts";
import { HANDLERS } from "./cli/registry.ts";
import { MINE_FLAG, NO_REPO_FLAG } from "./cli/configure.ts";
import { capture } from "./output.ts";
import {
  EXIT_OK,
  outcomeForExitCode,
  type AffectedOptions,
  type ApprovedPlanVerbs,
  type DepsRepositoryOptions,
  type DepsVerbs,
  type TranscriptRenderOptions,
  type TranscriptVerbs,
  type BootstrapOptions,
  type ConfigureOptions,
  type LedgerVerbs,
  type RepositoryTarget,
  type Router,
  type RouterResult,
  type RouterText,
  type WorkspaceWritten,
  type RollbackFacts,
  type SessionCancelOptions,
  type CardsDecided,
  type SessionCloseOptions,
  type SessionDecideOptions,
  type SessionDecisionOptions,
  type SessionInterruptOptions,
  type SessionRestoreOptions,
  type SessionRollbackOptions,
  type SessionStartOptions,
  type SessionVerbs,
  type SessionWaiveOptions,
  type SessionDefectReportOptions,
  type VerifyAdjudicateOptions,
  type VerifyDisputeOptions,
  type VerifyRoundOptions,
  type VerifyStepOptions,
  type VerifyVerbs,
} from "./contracts/router.ts";
import type { ApprovedPlan } from "./generated/approved-plan.ts";
import type { ProgressProjection } from "./generated/progress-projection.ts";
import type { Rounds } from "./generated/rounds.ts";

/** What one verb did, before it is turned into a `RouterResult`. */
export interface VerbRun {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
}

/**
 * Where a caller watches what the router is doing.
 *
 * The extension's command log is the reason this exists: the operator's
 * standing requirement is that Dabbler SHOWS what it runs, and a router
 * that answers in-process has no process for them to see. So it reports
 * the line they could have typed themselves, before it runs, and what came
 * back afterwards.
 */
export interface RouterEcho {
  /** The equivalent command line, before the verb runs. */
  running(commandLine: string): void;
  /** Everything the verb wrote, both streams, in the order they came. */
  wrote(output: string): void;
}

export interface InProcessRouterOptions {
  readonly echo?: RouterEcho;
}

/**
 * Quote one argument for DISPLAY.
 *
 * Nothing here is ever fed to a shell -- there is no shell -- so this
 * exists purely so the echoed line is one a developer can paste into their
 * own terminal and have it run the same verb. PowerShell is the target: it
 * escapes with a backtick inside double quotes, and a Windows path ending
 * in a backslash would swallow a POSIX-style escaped quote.
 */
export function quoteForDisplay(arg: string): string {
  if (arg === "") return '""';
  if (!/[\s"'`$&|<>()^;,{}[\]@#]/.test(arg)) return arg;
  return `"${arg.replace(/(["`$])/g, "`$1")}"`;
}

/** `dabbler session start --engine claude-code`, for a person to read. */
export function commandLineFor(verb: string, args: readonly string[]): string {
  return ["dabbler", verb, ...args.map(quoteForDisplay)].join(" ");
}

/** Push `--flag value` only when the value is present. */
function optional(args: string[], flag: string, value: string | undefined): void {
  if (value !== undefined && value !== "") args.push(flag, value);
}

/**
 * `--sessions-dir` is passed whenever the caller knows it, even though the
 * router derives it from where it is standing: the extension is outside
 * the tree it is asking about, and naming the root it scanned keeps the
 * answer bound to that root.
 */
function targetArgs(target: RepositoryTarget): string[] {
  const args: string[] = [];
  optional(args, "--sessions-dir", target.sessionsDir);
  return args;
}

export class InProcessRouter implements Router {
  private queue: Promise<unknown> = Promise.resolve();

  // Declared and assigned, not a constructor parameter property: Node runs
  // these sources by stripping types, and a parameter property is syntax it
  // would have to compile rather than erase. The bundle hid it -- esbuild
  // compiles -- so this module simply could not be loaded from source.
  private readonly options: InProcessRouterOptions;

  constructor(options: InProcessRouterOptions = {}) {
    this.options = options;
  }

  /**
   * The next call waits for the one in flight, whichever way that one
   * ended. A rejection must not leave the chain unsettled, or one failed
   * verb would wedge every call after it.
   */
  private serialize<T>(work: () => Promise<T>): Promise<T> {
    const next = this.queue.then(work, work);
    this.queue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  /**
   * One verb, in this process, with everything it writes collected.
   *
   * `silent` keeps a read out of the command log. It is set for reads and
   * only for reads: the log answers "what has Dabbler been running?", and
   * a projection poll every thirty seconds would bury every answer the
   * operator opened it for.
   */
  public runVerb(
    verb: string,
    args: readonly string[],
    cwd: string,
    silent = false,
  ): Promise<VerbRun> {
    const handler = HANDLERS[verb];
    if (!handler) {
      // Unreachable from the methods below -- every one of them names a
      // registered verb -- so this guards the table, and is not a path.
      return Promise.reject(new Error(`dabbler has no verb '${verb}'`));
    }
    const echo = silent ? undefined : this.options.echo;
    return this.serialize(async () => {
      echo?.running(commandLineFor(verb, args));
      // Every call here is a person's click, and the verbs that are a person's ask.
      const captured = await capture(() => standIn(cwd, () => asAPersonsClick(() => handler([...args]))));
      echo?.wrote(captured.stdout + captured.stderr);
      return {
        exitCode: captured.value,
        stdout: captured.stdout,
        stderr: captured.stderr,
      };
    });
  }

  /**
   * A read whose answer is a value rather than text.
   *
   * A throw becomes a refusal rather than a rejected promise. Every one of
   * these reads a machine-owned file and every one of them fails the same
   * way -- a ledger line that will not parse, a plan whose bytes no
   * sanctioned write accounts for, a sessions root that is not there -- and
   * each of those is something the caller has to SHOW, not something that
   * should reach it as an exception. The text verbs already answer this
   * shape, because their handler turns the same conditions into an exit
   * code.
   */
  private read<T>(cwd: string, work: () => T): Promise<RouterResult<T>> {
    return this.serialize(async () => {
      try {
        return { ok: true as const, outcome: "ok" as const, value: await standIn(cwd, async () => work()) };
      } catch (error) {
        return {
          ok: false as const,
          outcome: "failed" as const,
          exitCode: null,
          message: error instanceof Error ? error.message : String(error),
        };
      }
    });
  }

  /**
   * A verb that did not exit 0, as the refusal a caller reports. The
   * outcome is `outcomeForExitCode`'s, never this file's opinion; it
   * cannot be `ok`, because a zero exit never reaches here.
   */
  private refusalOf(run: VerbRun): Extract<RouterResult<never>, { ok: false }> {
    const outcome = outcomeForExitCode(run.exitCode);
    return {
      ok: false,
      outcome: outcome === "ok" ? "failed" : outcome,
      exitCode: run.exitCode,
      message: run.stderr.trim() || run.stdout.trim() || `exit ${run.exitCode}`,
    };
  }

  /** A verb run with `--json`: its one JSON object, turned into the typed answer. */
  private async json<T>(
    verb: string,
    args: string[],
    cwd: string,
    typed: (said: Record<string, unknown>) => T,
  ): Promise<RouterResult<T>> {
    const run = await this.runVerb(verb, args, cwd);
    if (run.exitCode !== EXIT_OK) return this.refusalOf(run);
    try {
      return { ok: true, outcome: "ok", value: typed(JSON.parse(run.stdout) as Record<string, unknown>) };
    } catch (error) {
      return {
        ok: false,
        outcome: "failed",
        exitCode: run.exitCode,
        message: `${verb} answered with no JSON to read: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * A person's decisions on cards. It calls the module and no handler,
   * because there is no command to name: a decision typed at a terminal is
   * one an engine could type.
   */
  private async decision(o: SessionDecideOptions, dryRun: boolean): Promise<RouterResult<CardsDecided>> {
    const sessionsDir = o.sessionsDir ?? sessionsDirFor(o.repoRoot);
    const result = await this.read(o.repoRoot, () =>
      decideCards(sessionsDir, { decisions: o.decisions, asOf: o.asOf, dryRun }),
    );
    if (!result.ok) return result;
    const { exitCode, ...value } = result.value;
    if (!dryRun) this.options.echo?.wrote(`${value.says}\n`);
    return exitCode === EXIT_OK
      ? { ok: true, outcome: "ok", value }
      : this.refusalOf({ exitCode, stdout: "", stderr: value.says });
  }

  /** The common case: a verb whose answer is what it printed. */
  private async text(
    verb: string,
    args: string[],
    cwd: string,
  ): Promise<RouterResult<RouterText>> {
    const run = await this.runVerb(verb, args, cwd);
    return run.exitCode === EXIT_OK
      ? { ok: true, outcome: "ok", value: { stdout: run.stdout } }
      : this.refusalOf(run);
  }

  // --- session ---------------------------------------------------------------

  public readonly session: SessionVerbs = {
    start: (o: SessionStartOptions) => {
      const args = ["start", "--engine", o.engine, "--provider", o.provider];
      optional(args, "--model", o.model);
      optional(args, "--effort", o.effort);
      optional(args, "--context-size", o.contextSize);
      return this.text("session", [...args, ...targetArgs(o)], o.repoRoot);
    },
    close: (o: SessionCloseOptions) => {
      const args = ["close", ...targetArgs(o)];
      if (o.dryRun) args.push("--dry-run");
      if (o.force) args.push("--force");
      return this.text("session", args, o.repoRoot);
    },
    // The empty string is a valid reason and is passed through rather than
    // omitted: operators dismiss the reason prompt routinely, and the verb
    // writes the blank line so the history file's timestamp pattern stays
    // intact.
    //
    // `--force` is added only when the caller says the session cannot
    // close -- in flight and unresolved at the cap. The verb refuses an
    // in-flight cancel without it, and that refusal still protects
    // everything it did, because the flag is never a default.
    cancel: (o: SessionCancelOptions) => {
      const args = [
        "cancel",
        String(o.sessionNumber),
        "--reason",
        o.reason,
        ...targetArgs(o),
      ];
      if (o.force) args.push("--force");
      return this.text("session", args, o.repoRoot);
    },
    restore: (o: SessionRestoreOptions) =>
      this.text(
        "session",
        ["restore", String(o.sessionNumber), "--reason", o.reason, ...targetArgs(o)],
        o.repoRoot,
      ),
    // A person's click; the verb refuses an engine, and a click is never one.
    rollback: (o: SessionRollbackOptions) =>
      this.text(
        "session",
        [
          "rollback",
          ...(o.sessionNumber === undefined ? [] : [String(o.sessionNumber)]),
          "--reason",
          o.reason,
          ...(o.dryRun === true ? ["--dry-run"] : []),
          ...(o.asOf ? ["--as-of", o.asOf] : []),
          ...targetArgs(o),
        ],
        o.repoRoot,
      ),
    // The dry run answers JSON already; its facts are typed here, once.
    rollbackPreview: (o: Omit<SessionRollbackOptions, "dryRun" | "asOf">) =>
      this.json(
        "session",
        [
          "rollback",
          ...(o.sessionNumber === undefined ? [] : [String(o.sessionNumber)]),
          "--reason",
          o.reason,
          "--dry-run",
          ...targetArgs(o),
        ],
        o.repoRoot,
        (said) => said as unknown as RollbackFacts,
      ),
    decision: (o: SessionDecisionOptions) => {
      const args = ["decision", "--decider", o.decider, "--headline", o.headline];
      // The verb takes exactly one of the two, so the file wins when both
      // are present rather than both being sent and refused.
      if (o.bodyFile) args.push("--body-file", o.bodyFile);
      else optional(args, "--body", o.body);
      optional(args, "--model", o.model);
      optional(args, "--provider", o.provider);
      optional(args, "--session-number", o.sessionNumber?.toString());
      return this.text("session", [...args, ...targetArgs(o)], o.repoRoot);
    },
    decide: (o: SessionDecideOptions) => this.decision(o, false),
    decidePreview: (o: SessionDecideOptions) => this.decision(o, true),
    interrupt: (o: SessionInterruptOptions) => {
      const args = ["interrupt", "--reason", o.reason];
      if (o.stop === true) args.push("--stop");
      optional(args, "--session-number", o.sessionNumber?.toString());
      return this.text("session", [...args, ...targetArgs(o)], o.repoRoot);
    },
    // A person's click; without a reason it prints the card and changes nothing.
    waive: (o: SessionWaiveOptions) => {
      const args = ["waive"];
      optional(args, "--reason", o.reason);
      return this.text("session", [...args, ...targetArgs(o)], o.repoRoot);
    },
    // A person's click, after they were told it is one provider call.
    defectReport: (o: SessionDefectReportOptions) => {
      const args = ["defect-report", "--json"];
      optional(args, "--session", o.session?.toString());
      if (o.rollingBack === true) args.push("--rolling-back");
      return this.json("session", [...args, ...targetArgs(o)], o.repoRoot, (said) => ({
        file: String(said["file"]),
        reportsTo: typeof said["reports_to"] === "string" ? said["reports_to"] : null,
        said: String(said["said"] ?? ""),
      }));
    },
  };

  // --- verify ----------------------------------------------------------------

  public readonly verify: VerifyVerbs = {
    /** One round. `dabbler verify` with no subcommand IS the round. */
    round: (o: VerifyRoundOptions) => {
      const args = targetArgs(o);
      optional(args, "--max-rounds", o.maxRounds?.toString());
      optional(args, "--transport", o.transport);
      return this.text("verify", args, o.repoRoot);
    },
    dispute: (o: VerifyDisputeOptions) => {
      const args = [
        "dispute",
        "--round",
        String(o.round),
        "--finding",
        String(o.finding),
        "--grounds",
        o.grounds,
        ...targetArgs(o),
      ];
      // Repeatable on the command line, and a file-backed rebuttal is what
      // makes a dispute weighable, so every path is sent.
      for (const path of o.evidence) args.push("--evidence", path);
      return this.text("verify", args, o.repoRoot);
    },
    adjudicate: (o: VerifyAdjudicateOptions) => {
      const args = ["adjudicate", ...targetArgs(o)];
      optional(args, "--max-rounds", o.maxRounds?.toString());
      optional(args, "--transport", o.transport);
      return this.text("verify", args, o.repoRoot);
    },
    stepOpen: (o: VerifyStepOptions) => this.step("open", o),
    stepClose: (o: VerifyStepOptions) => this.step("close", o),
    stepStatus: (o: VerifyStepOptions) => this.step("status", o),
    stepAmend: (o: VerifyStepOptions) => this.step("amend", o),
  };

  /**
   * `verify step <verb>`. Each step verb declares a different set of flags
   * and refuses one it does not, so the options are filtered by verb here
   * rather than sent whole: `--step` belongs to `open`, `--add-file` and
   * `--reason` to `amend`, and neither belongs to `close` or `status`.
   */
  private step(
    verb: string,
    o: VerifyStepOptions,
  ): Promise<RouterResult<RouterText>> {
    const args = ["step", verb, ...targetArgs(o)];
    if (verb === "open") optional(args, "--step", o.step);
    if (verb === "amend") {
      for (const path of o.addFile ?? []) args.push("--add-file", path);
      optional(args, "--reason", o.reason);
    }
    return this.text("verify", args, o.repoRoot);
  }

  // --- the record, read as values ---------------------------------------------

  public readonly ledger: LedgerVerbs = {
    /**
     * `ledger` has no command line -- it is a library on both routers --
     * so this is the module, called. Every row it returns has been through
     * `validateRound` against `rounds.schema.json`, which is the schema
     * `Rounds` is generated from, so the assertion is the validator's
     * verdict rather than this file's hope.
     */
    latestRound: (o: RepositoryTarget & { readonly sessionNumber: number }) =>
      this.read(o.repoRoot, () =>
        (latestRound(o.repoRoot, o.sessionNumber) ?? null) as Rounds | null,
      ),
  };

  public readonly approvedPlan: ApprovedPlanVerbs = {
    /**
     * Also a library. `readPlan` validates against the schema
     * `ApprovedPlan` is generated from AND refuses a plan whose content is
     * not backed by a sanctioned write; both arrive here as the refusal
     * `read` turns a throw into.
     *
     * **Nothing calls it.** Audited when `planReview` was deleted: no
     * `approved-plan.json` exists in any of this repository's run
     * directories, and the only caller of this verb anywhere is its own
     * test. It survives as a published contract verb -- a consumer outside
     * this repository may hold a plan from before the driven one replaced
     * it -- and a reader who finds it should expect to find nothing.
     */
    read: (o: RepositoryTarget & { readonly sessionNumber: number }) =>
      this.read(
        o.repoRoot,
        () => readPlan(sessionRunDir(o.repoRoot, o.sessionNumber)) as ApprovedPlan,
      ),
  };

  // --- pre-verification --------------------------------------------------------

  // --- the solution's other repositories ---------------------------------------

  /**
   * The three `deps` verbs that WRITE, and the reason they are verbs at all.
   *
   * An Explorer row that says "not on this machine" and offers nothing is
   * where this journey used to end. The alternative to these was the
   * extension editing `solution-dependencies.json` itself -- a second writer
   * for a tracked declaration, and the one that could not be schema-checked
   * on the way out.
   */
  public readonly deps: DepsVerbs = {
    locate: (o: DepsRepositoryOptions) => {
      const args = ["locate", "--repository", o.repository, ...targetArgs(o)];
      optional(args, "--path", o.path);
      optional(args, "--remote", o.remote);
      return this.text("deps", args, o.repoRoot);
    },
    clone: (o: DepsRepositoryOptions) => {
      const args = ["clone", "--repository", o.repository, ...targetArgs(o)];
      optional(args, "--path", o.path);
      return this.text("deps", args, o.repoRoot);
    },
    scaffold: (o: DepsRepositoryOptions) => {
      const args = ["scaffold", "--repository", o.repository, ...targetArgs(o)];
      optional(args, "--path", o.path);
      return this.text("deps", args, o.repoRoot);
    },
  };

  /**
   * One session's record, or a range of them, as pages.
   *
   * The host that watches a session is the one with a reason to ask for
   * its record, and this spends nothing: the verb reads what is already on
   * disk. Reached through the same dispatch the command line uses, so
   * there is one implementation of what `--full` and `--commit` mean.
   */
  public readonly transcript: TranscriptVerbs = {
    render: (o: TranscriptRenderOptions) => {
      const args = [...targetArgs(o), "--from", String(o.from)];
      if (o.to !== undefined) args.push("--to", String(o.to));
      if (o.full === true) args.push("--full");
      if (o.commit === true) args.push("--commit");
      optional(args, "--out", o.out);
      return this.text("transcript", args, o.repoRoot);
    },
  };

  public affected(o: AffectedOptions): Promise<RouterResult<RouterText>> {
    const args = targetArgs(o);
    if (o.json) args.push("--json");
    for (const path of o.paths ?? []) args.push("--path", path);
    return this.text("affected", args, o.repoRoot);
  }

  // --- the reads and writes the extension makes --------------------------------

  /**
   * The Work Explorer's whole view of one repository.
   *
   * Silent, and a direct call. The spawn this replaces narrowed a
   * subprocess's stdout because a truncated pipe had to read as "no
   * answer" rather than as a session list with holes in it; there is no
   * pipe now, and the value is the one `progress` built in this process.
   */
  public progress(o: RepositoryTarget): Promise<RouterResult<ProgressProjection>> {
    return this.read(
      o.repoRoot,
      () =>
        buildProjection(o.sessionsDir ?? sessionsDirFor(o.repoRoot), {
          stalledAfterSeconds: o.stalledAfterSeconds,
        }) as unknown as ProgressProjection,
    );
  }

  /**
   * Write a VS Code workspace over every repository in this solution.
   *
   * Extension-facing because the operator should never author it: it is
   * derived from the graph, it carries paths only this machine has, and it
   * lives under `.dabbler/` where it cannot be committed by accident.
   */
  public workspace(o: RepositoryTarget): Promise<RouterResult<WorkspaceWritten>> {
    return this.json("workspace", ["--json", ...targetArgs(o)], o.repoRoot, (said) => ({
      file: typeof said["file"] === "string" ? said["file"] : null,
      said: String(said["said"] ?? ""),
    }));
  }

  public configure(o: ConfigureOptions): Promise<RouterResult<RouterText>> {
    // `--repo-root` and not the cwd: the extension host stands wherever the
    // window was opened, and the repository the operator clicked in is the
    // one being configured.
    // No repository is said, never left to the cwd: the extension host stands
    // wherever VS Code was started, and that directory must decide nothing.
    const args = o.repoRoot === null ? [NO_REPO_FLAG] : ["--repo-root", o.repoRoot];
    optional(args, "--engine", o.engine);
    optional(args, "--transport", o.transport);
    optional(args, "--reviewer-transport", o.reviewerTransport);
    optional(args, "--authoring-model", o.authoringModel);
    // Passed even when empty: an empty one is the clear.
    if (o.authoringEffort !== undefined) args.push("--authoring-effort", o.authoringEffort);
    if (o.authoringContextSize !== undefined) args.push("--authoring-context-size", o.authoringContextSize);
    optional(args, "--reviewer-model", o.reviewerModel);
    optional(args, "--auxiliary-model", o.auxiliaryModel);
    optional(args, "--mechanic", o.mechanic);
    // Passed even when empty: an empty Mechanic Model is the clear.
    if (o.mechanicModel !== undefined) args.push("--mechanic-model", o.mechanicModel);
    if (o.mine === true) args.push(MINE_FLAG);
    return this.text("configure", args, o.repoRoot ?? homedir());
  }

  public bootstrap(o: BootstrapOptions): Promise<RouterResult<RouterText>> {
    const args = ["--project-dir", o.projectDir];
    optional(args, "--repo-name", o.repoName);
    optional(args, "--remote", o.remote);
    optional(args, "--branch", o.branch);
    optional(args, "--transport", o.transport);
    if (o.fromOrigin === true) args.push("--from-origin");
    if (o.commitExisting === true) args.push("--commit-existing");
    return this.text("bootstrap", args, o.projectDir);
  }
}

/** The router a production caller talks to. */
export function createInProcessRouter(
  options: InProcessRouterOptions = {},
): Router {
  return new InProcessRouter(options);
}
