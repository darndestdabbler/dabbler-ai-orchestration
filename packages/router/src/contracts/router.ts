// The one seam between a caller and the router.
//
// One method per verb, typed by the generated types, and one statement of
// what a non-zero exit means. It is deliberately not a spawn interface:
// the extension once satisfied it by running `python -m ai_router.<module>`
// and reading the pipe, and now satisfies it by calling this package's own
// modules. Neither spelling is visible here, which is the point -- and it
// is why the cutover moved one line in the extension rather than every
// caller.
//
// Where a verb's answer has a schema, the method returns the generated
// type. Where it does not, the method returns `RouterText`: what the verb
// printed, unparsed. An options interface gains fields additively, which
// moves no existing caller.

import type { ApprovedPlan } from "../generated/approved-plan.ts";
import type { ProgressProjection } from "../generated/progress-projection.ts";
import type { Rounds } from "../generated/rounds.ts";

// --- The exit-code contract --------------------------------------------------

/**
 * The router's published exit codes. They are a contract rather than an
 * accident: every verb refuses with 3 and fails a write with 4, so a
 * caller can tell "this was not allowed" from "this did not work" without
 * reading prose.
 */
export const EXIT_OK = 0;
export const EXIT_REFUSED = 3;
export const EXIT_WRITE_FAILED = 4;

/**
 * `refused` -- the verb declined and wrote nothing. `writeFailed` -- it
 * agreed and the write did not land. `failed` -- anything else, including
 * argparse's usage code 2, which is a caller's bug and not a refusal.
 */
export type RouterOutcome = "ok" | "refused" | "writeFailed" | "failed";

/**
 * One exit code as one outcome. A null code is a process that was killed
 * or never ran; it is `failed`, never `ok` -- a signal is not consent.
 */
export function outcomeForExitCode(code: number | null): RouterOutcome {
  if (code === EXIT_OK) return "ok";
  if (code === EXIT_REFUSED) return "refused";
  if (code === EXIT_WRITE_FAILED) return "writeFailed";
  return "failed";
}

/** A verb that answered, whatever the answer was. */
export type RouterResult<T> =
  | { readonly ok: true; readonly outcome: "ok"; readonly value: T }
  | {
      readonly ok: false;
      readonly outcome: Exclude<RouterOutcome, "ok">;
      readonly exitCode: number | null;
      /** What the router said, for a reader. Never composed by the caller. */
      readonly message: string;
    };

/** stdout, for a verb whose answer has no schema yet. */
export interface RouterText {
  readonly stdout: string;
}

/** A defect report the router wrote: where it is, where reports go, and what was said. */
export interface DefectReportWritten {
  /** Repository-relative. */
  readonly file: string;
  /** The address reports go to, or null where the extension's manifest names none. */
  readonly reportsTo: string | null;
  readonly said: string;
}

/** What the router's rollback dry run answers: the facts the dialog states. */
export interface RollbackFacts {
  session: number;
  through: number;
  /** The HEAD the facts were read at; the confirm is bound to it. */
  head: string;
  commits: number;
  authors: string[];
  oldest: string | null;
  uncommitted: number;
}

/** The workspace the router wrote, or null where it wrote none, and what was said. */
export interface WorkspaceWritten {
  readonly file: string | null;
  readonly said: string;
}

/**
 * The router could not be reached at all. Distinct from every
 * `RouterResult`: those are answers, and this is the absence of one.
 *
 * The bundled implementation never throws it, and cannot: it calls
 * functions in this process, so there is no interpreter to be missing and
 * no spawn to fail. It is kept because it is the shape of that answer for
 * an implementation that does have somewhere to reach -- and because a
 * caller's catch is where the distinction has to be made, whichever
 * implementation it is holding. It is not trimmed on the D162 rule that
 * took `modules list` out: that rule is about a verb a caller could
 * ISSUE and be refused, and nobody issues an error type.
 */
export class RouterUnavailableError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "RouterUnavailableError";
  }
}

// --- What every verb is asked ------------------------------------------------

/**
 * Where the repository is. Both are absolute. `sessionsDir` is derivable
 * from `repoRoot` and is passed anyway: the derivation has one owner on
 * the router's side, and a caller that recomputed it would be a second.
 */
export interface RepositoryTarget {
  readonly repoRoot: string;
  readonly sessionsDir?: string;
  /**
   * How long an in-flight session's record may sit still before the
   * projection says nothing has been written for a while.
   *
   * The caller's, when it has one -- the VS Code setting is where an
   * operator looks for it -- then the repository's own declaration, then a
   * default. One authoritative value with a stated precedence, rather than
   * a setting in one place and the number that decides in another.
   */
  readonly stalledAfterSeconds?: number;
}

// --- The verbs ---------------------------------------------------------------

export interface SessionStartOptions extends RepositoryTarget {
  readonly engine: string;
  readonly provider: string;
  /** Required for a seat whose label does not resolve an identity. */
  readonly model?: string;
  readonly effort?: string;
  readonly contextSize?: string;
}

export interface SessionCloseOptions extends RepositoryTarget {
  readonly dryRun?: boolean;
  readonly force?: boolean;
}

export interface SessionCancelOptions extends RepositoryTarget {
  readonly sessionNumber: number;
  /** The empty string is a reason and is passed through, never omitted. */
  readonly reason: string;
  /** Only for a session that cannot close: in flight and unresolved at the cap. */
  readonly force?: boolean;
}

export interface SessionRestoreOptions extends RepositoryTarget {
  readonly sessionNumber: number;
  readonly reason: string;
}

/**
 * A person's rollback to the start of a session in flight or completed: the
 * repository goes back to where that session started, and it and every
 * session after it to not-started. Omitted, the session in flight.
 */
export interface SessionRollbackOptions extends RepositoryTarget {
  readonly reason: string;
  readonly sessionNumber?: number;
  /** Answer what would be undone, as JSON on stdout, and change nothing. */
  readonly dryRun?: boolean;
  /** The HEAD the dry run's facts were read at; a repository that moved since is refused. */
  readonly asOf?: string;
}

export interface SessionDecisionOptions extends RepositoryTarget {
  readonly sessionNumber?: number;
  readonly decider: string;
  readonly headline: string;
  readonly bodyFile?: string;
  readonly body?: string;
  readonly model?: string;
  readonly provider?: string;
}

/**
 * End the engine's running invocation under a driven session. The driver
 * re-invokes the engine with the reason; the extension's Stop is this verb
 * and nothing else.
 */
export interface SessionInterruptOptions extends RepositoryTarget {
  readonly reason: string;
  readonly sessionNumber?: number;
  /**
   * Halt the loop as well as the invocation. Without it the driver ends the
   * invocation and re-invokes the engine with the reason (Send); with it,
   * `interrupted` lands on `run.json` with the reason and the session stays
   * in flight for a re-run (Stop).
   */
  readonly stop?: boolean;
}

export interface SessionWaiveOptions extends RepositoryTarget {
  /**
   * Why the session may go past the stop it stands at. Absent prints the
   * card -- the stop, the request, the advice and what the record will say --
   * and changes nothing.
   */
  readonly reason?: string;
}

export interface SessionDefectReportOptions extends RepositoryTarget {
  /** A session other than the one in flight: its last recorded stop is reported. */
  readonly session?: number;
  /** The person is rolling the session back from this stop, and the report says so. */
  readonly rollingBack?: boolean;
}

/** What a person chooses for one card. */
export type CardChoice = "approve" | "insert";

/** A person's decisions, made in an editor's panel. No command takes one. */
export interface SessionDecideOptions extends RepositoryTarget {
  readonly decisions: readonly { readonly card: string; readonly choice: CardChoice }[];
  /** The mark the cards were shown with; one that no longer holds is refused. */
  readonly asOf: string;
}

export interface CardsDecided {
  /** What happened, or what would, for a person to read. */
  readonly says: string;
  readonly pushed: boolean;
  /** The session inserted into the plan, or null. */
  readonly inserted: number | null;
}

export interface SessionVerbs {
  start(options: SessionStartOptions): Promise<RouterResult<RouterText>>;
  close(options: SessionCloseOptions): Promise<RouterResult<RouterText>>;
  cancel(options: SessionCancelOptions): Promise<RouterResult<RouterText>>;
  restore(options: SessionRestoreOptions): Promise<RouterResult<RouterText>>;
  rollback(options: SessionRollbackOptions): Promise<RouterResult<RouterText>>;
  /** The rollback's dry run: the facts its confirmation states. Changes nothing. */
  rollbackPreview(options: Omit<SessionRollbackOptions, "dryRun" | "asOf">): Promise<RouterResult<RollbackFacts>>;
  decision(options: SessionDecisionOptions): Promise<RouterResult<RouterText>>;
  interrupt(options: SessionInterruptOptions): Promise<RouterResult<RouterText>>;
  /** Take a person's decisions on the cards they were shown. */
  decide(options: SessionDecideOptions): Promise<RouterResult<CardsDecided>>;
  /** What `decide` would do with the same decisions. Changes nothing. */
  decidePreview(options: SessionDecideOptions): Promise<RouterResult<CardsDecided>>;
  waive(options: SessionWaiveOptions): Promise<RouterResult<RouterText>>;
  /** One provider call; writes the report and answers with its path. Sends nothing. */
  defectReport(options: SessionDefectReportOptions): Promise<RouterResult<DefectReportWritten>>;
}

export interface VerifyRoundOptions extends RepositoryTarget {
  readonly maxRounds?: number;
  readonly transport?: string;
}

export interface VerifyDisputeOptions extends RepositoryTarget {
  readonly round: number;
  /**
   * `--finding`, and named for the flag rather than for the field it lands
   * in (`finding_index`). D152: an argv built from `findingIndex` reads
   * `--finding-index`, which the parser does not have. Now that `verify` is
   * ported the command line is readable rather than inferable, and this is
   * what it says.
   */
  readonly finding: number;
  readonly grounds: string;
  /** Repeatable on the CLI; a file-backed rebuttal is what makes it weighable. */
  readonly evidence: readonly string[];
}

export interface VerifyAdjudicateOptions extends RepositoryTarget {
  /** The cap the preconditions check against; `--max-rounds`, as a round takes. */
  readonly maxRounds?: number;
  readonly transport?: string;
}

/**
 * What the three writing `deps` verbs act on: a producing REPOSITORY.
 *
 * The `producedBy` id and never a path -- a path is a guess about one
 * machine, and these verbs exist because the guess was wrong or absent.
 */
export interface DepsRepositoryOptions extends RepositoryTarget {
  readonly repository: string;
  /** Where it is, or is to be created; relative to the repository root. */
  readonly path?: string;
  /** Its remote, for `locate`. `clone` reads the one already declared. */
  readonly remote?: string;
}

/**
 * Saying where a producing repository lives, and putting one there.
 *
 * The Explorer's answer to an absent row used to be a sentence, so the only
 * way to act on it was to hand-edit a tracked declaration. These three write
 * it instead -- and the extension calls them rather than authoring the file,
 * because two writers for one declaration is drift, and only one of them
 * could be schema-checked.
 */
export interface DepsVerbs {
  /** Declare a folder on this machine, a remote, or both. */
  locate(options: DepsRepositoryOptions): Promise<RouterResult<RouterText>>;
  /** Clone the declared remote, and record where it landed. */
  clone(options: DepsRepositoryOptions): Promise<RouterResult<RouterText>>;
  /** Create a repository that declares only its membership in this solution. */
  scaffold(options: DepsRepositoryOptions): Promise<RouterResult<RouterText>>;
}

/**
 * One setting the operator chose, for the NEXT session.
 *
 * Absent means untouched, not cleared: a surface that sets one row must not
 * silently reset the two beside it. The engine is deliberately not here --
 * `session start` takes it as an argument, so its default belongs to the
 * surface that offers to start one rather than to the router's config.
 */
export interface ConfigureOptions extends Omit<RepositoryTarget, "repoRoot"> {
  /**
   * The checkout, or null for none: a choice made before any folder is
   * open, which is this machine's default and is accepted only with `mine`.
   */
  readonly repoRoot: string | null;
  /**
   * The engine the next session is offered, written to the USER-level
   * preferences beside the catalog. It lived in an editor setting, where
   * `dabbler session start` from a terminal could not read it -- so half a
   * machine's configuration was invisible to the command that needs it.
   */
  readonly engine?: string;
  /** The machine's own vehicle, used where no role says otherwise. */
  readonly transport?: string;
  /** The Primary Reviewer's own vehicle, where it differs from the machine's. */
  readonly reviewerTransport?: string;
  /**
   * The model the engine's own CLI is launched on, by the id the engine's
   * own list spells it with. `session start` offers it and the launch passes
   * it as `--model`; an empty value clears it.
   */
  readonly authoringModel?: string;
  /** The effort and the context size the author is launched with; an empty value clears each. */
  readonly authoringEffort?: string;
  readonly authoringContextSize?: string;
  /** By the id the catalog lists, which is the id that goes on the wire. */
  readonly reviewerModel?: string;
  /**
   * The Auxiliary Reviewer's model: the third voice at a disputed impasse,
   * by the same id rule. What makes it a third voice -- every provider that
   * has already reviewed a round -- is read at the adjudication, so a
   * selection it excludes stops that round rather than being substituted.
   */
  readonly auxiliaryModel?: string;
  /** Whether the framework may call in the Mechanic: unattended, attended or off. */
  readonly mechanic?: string;
  /** The model the Mechanic is launched on; an empty value clears it. */
  readonly mechanicModel?: string;
  /**
   * Keep the vehicle and the authoring model as THIS PERSON's default,
   * in the user-level preferences, rather than in this checkout's committed
   * settings. The checks and the refusals are identical either way; only
   * where the value lands changes.
   */
  readonly mine?: boolean;
}

export interface VerifyStepOptions extends RepositoryTarget {
  readonly step?: string;
  readonly addFile?: readonly string[];
  readonly reason?: string;
}

/**
 * `verify prepare` and `verify step guard-commit` are deliberately absent.
 * Both exist on the command line; neither is extension-facing -- `prepare`
 * is the critique pipeline's default-off entry point and decides nothing,
 * and `guard-commit` is a pre-commit hook that takes no arguments and is
 * invoked by the hook `bootstrap` writes. This interface is what the
 * extension calls, and every member of it costs a signature the other side
 * must implement (session 24 measured that at +178 lines).
 */
export interface VerifyVerbs {
  /** One round of cross-provider verification. There is no skip. */
  round(options: VerifyRoundOptions): Promise<RouterResult<RouterText>>;
  dispute(options: VerifyDisputeOptions): Promise<RouterResult<RouterText>>;
  adjudicate(options: VerifyAdjudicateOptions): Promise<RouterResult<RouterText>>;
  stepOpen(options: VerifyStepOptions): Promise<RouterResult<RouterText>>;
  stepClose(options: VerifyStepOptions): Promise<RouterResult<RouterText>>;
  stepStatus(options: VerifyStepOptions): Promise<RouterResult<RouterText>>;
  stepAmend(options: VerifyStepOptions): Promise<RouterResult<RouterText>>;
}

export interface BootstrapOptions {
  readonly projectDir: string;
  readonly repoName?: string;
  /**
   * How a provider is reached from this checkout.
   *
   * Written to the checkout's own `.vscode/settings.json` and nowhere else.
   * `bootstrap` used to persist `DABBLER_TRANSPORT` at USER scope, and that
   * variable outranked every config layer -- so a per-project action changed
   * how every other project on the machine routed, and shadowed the
   * preference any later run tried to set. It is not read at all now.
   */
  readonly transport?: string;
  /**
   * Where this project pushes: the one parameter the framework cannot
   * determine for itself.
   *
   * The close pushes, so a project with no remote cannot close its first
   * session. Absent is a real answer -- the project is set
   * up without one, local-only until a remote is added.
   */
  readonly remote?: string;
  /** Start from what origin already holds, as the person answered: checked out into an empty folder, merged otherwise. */
  readonly fromOrigin?: boolean;
  /** Commit the files already in the folder as the project's starting point, as the person answered. */
  readonly commitExisting?: boolean;
  /** The branch the framework's files are committed to and pushed on: checked out where it exists, made from the commit checked out where it does not. */
  readonly branch?: string;
}

/**
 * `unresolved` -- every session whose loop stopped without a clean verdict
 * -- was declared here before either router grew it, and the cutover found
 * that neither ever did: no `ai_router.ledger` function computes it and no
 * caller asks for it. The projection already answers the question a reader
 * has, per session, from the same rows. A contract naming a verb nothing
 * implements is a promise that would be refused at the moment it was
 * needed, so it is trimmed rather than stubbed -- D162/D152, the same
 * ruling that took `modules list` and `modules retire` out.
 */
export interface LedgerVerbs {
  /** The last round row of one session, or null when it has none. */
  latestRound(
    options: RepositoryTarget & { readonly sessionNumber: number },
  ): Promise<RouterResult<Rounds | null>>;
}

export interface ApprovedPlanVerbs {
  /** The session's approved plan, as `approved-plan.json` carries it. */
  read(
    options: RepositoryTarget & { readonly sessionNumber: number },
  ): Promise<RouterResult<ApprovedPlan>>;
}

export interface AffectedOptions extends RepositoryTarget {
  readonly json?: boolean;
  /**
   * Plan a hypothetical change of these repository-relative paths instead of
   * the working tree's.
   */
  readonly paths?: readonly string[];
}

/**
 * Everything a caller may ask the router to do.
 *
 * A verb whose answer has a schema returns that schema's generated type,
 * so a schema change becomes a compile error at this boundary rather than
 * a cast inside a caller: `progress`, `approvedPlan.read` and
 * `ledger.latestRound` are those. The rest return `RouterText` because
 * their answer is prose for a person to read and no schema describes it;
 * each sharpens if and when one does.
 */
export interface TranscriptRenderOptions extends RepositoryTarget {
  /** The first session to render. */
  readonly from: number;
  /** The last; the same as `from` when absent. */
  readonly to?: number;
  /**
   * True carries every job's output, false the outline and the output of
   * jobs that FAILED. A whole green run of record is megabytes saying so.
   */
  readonly full?: boolean;
  /** Where the pages land; `docs/transcripts/` when absent. */
  readonly out?: string;
  /** Commit what was written, in one commit. */
  readonly commit?: boolean;
}

/**
 * Rendering a session as a page that outlives the framework.
 *
 * On the contract rather than left to the command line because the host
 * that watches a session is the one with a reason to ask for its record,
 * and a host that spawned `dabbler transcript` would be parsing stdout to
 * find out whether anything was written.
 */
export interface TranscriptVerbs {
  render(options: TranscriptRenderOptions): Promise<RouterResult<RouterText>>;
}

export interface Router {
  readonly session: SessionVerbs;
  readonly verify: VerifyVerbs;
  readonly ledger: LedgerVerbs;
  readonly approvedPlan: ApprovedPlanVerbs;
  /** Where each producing repository is, and putting one there. */
  readonly deps: DepsVerbs;
  /** What a session LOOKED like, as a page that needs no tooling to read. */
  readonly transcript: TranscriptVerbs;
  /** The Work Explorer's whole view of one repository, computed fresh. */
  progress(options: RepositoryTarget): Promise<RouterResult<ProgressProjection>>;
  /**
   * A VS Code workspace over every repository in this solution.
   *
   * Derived local state: it carries the sibling paths this machine has, and
   * it is written under `.dabbler/` where nothing tracks it. A shared copy
   * would point at folders somebody else does not have.
   */
  workspace(options: RepositoryTarget): Promise<RouterResult<WorkspaceWritten>>;

  /**
   * Set what the next session is run with, and re-derive the projection.
   *
   * It refuses rather than accepting a choice the dispatch would not honour,
   * in the selection rule's own words. The one model refused is the
   * AUTHORING model itself; a second model on the author's own provider is
   * accepted and labelled, because whether two models of one family share a
   * blind spot is a judgement this framework has no data to make.
   *
   * Two destinations, by what the setting IS. A vehicle and a reviewer model
   * belong to the repository's machine-local overlay; the engine belongs to
   * the user-level preferences beside the catalog, because it is a fact
   * about who is at this keyboard and the terminal has to be able to read it.
   */
  configure(options: ConfigureOptions): Promise<RouterResult<RouterText>>;
  bootstrap(options: BootstrapOptions): Promise<RouterResult<RouterText>>;
  /** The selected tests, why each was selected, and the command to run. */
  affected(options: AffectedOptions): Promise<RouterResult<RouterText>>;
}
