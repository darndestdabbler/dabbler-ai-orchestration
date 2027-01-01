// One verification round, and what ends the loop when the rounds are used up:
// each item still open becomes a card a person decides, and the session
// finishes held.
//
// Every round's evidence is the session's whole change since the commit it
// started on: `git status`, the complete diff, and untracked file contents.
// A later round also carries the earlier findings, what the author answered
// to each and any judgment. No verdict rests on an earlier round having
// read the rest.
//
// The verifier is picked by `route` under a hard provider exclusion: the
// orchestrator's effective provider (derived by `identity`, never trusted
// from a label) is excluded, so verification is always cross-provider, on
// either transport. A call that fails to be delivered is retried against
// the SAME reviewer -- the one the operator chose -- and only a failure
// that repeats ends the attempt; when no reviewer survives the authoring
// exclusion at all, the close stays blocked and only the operator can
// resolve it.
//
// What a round requires of the tree is what the round itself does: the
// verifier's authored tests run inside it. The declared build, type-check
// and lint commands and the suites run once, after a round passes, as the
// run of record.
import {
  applyWrites,
  deliverFileRequests,
  grantForTransport,
  recordForRound,
  recordRow,
  sessionScope,
  summaryLine,
  DEFAULT_READ_BUDGET,
  type AgencyGrant,
  type AgencyOperation,
  type DeliveredFile,
} from "../agency.ts";
import {
  loadSelectionConfig,
  workingTreeChanges,
} from "../affected.ts";
import {
  approvedContractChange,
  planDigest,
  planMovedSinceReview,
  planTexts,
  reviewBase,
  withoutOwnPlanEdit,
} from "../approvedPlan.ts";
import { writeErr, writeOut } from "../output.ts";
import {
  EVIDENCE_SERVED,
  FIDELITY_SUBSTITUTED,
  modelFidelity,
} from "../selection.ts";
import {
  loadConfig,
  explainReviewingTransport,
  withSessionVehicle,
  verificationRoundCap,
  postureOf,
  type RouterConfig,
} from "../config.ts";
import { namedReviewingVehicle } from "../sessionState.ts";
import {
  changedPathsBetween,
  repoRootFor,
  runGit,
  snapshotWorktreeTree,
  lineOfSessionsDir,
} from "../evidence.ts";
import {
  DIFF_CONTEXT_LADDER,
  EvidenceEmptyError,
  EvidenceTooLargeError,
  FactsError,
  assembleEvidence,
  contractFact,
  controlSuites,
  largestFiles,
} from "../facts.ts";
import {
  IdentityResolutionError,
  resolveSessionOrchestratorIdentity,
  type OrchestratorIdentity,
} from "../identity.ts";
import { DRIVEN_MARKER } from "../jobs.ts";
import { nowIso, repoRelativePath, runsRel, sessionId } from "../journal.ts";
import { isSetBookkeeping } from "../checks.ts";
import {
  OUTCOME_LEFT_TO_A_PERSON,
  ROW_ADJUDICATION,
  ROW_HELD,
  ROW_REMEDIATED_AT_CAP,
  TERMINAL_ROW_TYPES,
  appendRound,
  readDisputes,
  readJudgments,
  readRounds,
  saveRawOutput,
  type Row,
} from "../ledger.ts";
import { readSessionState } from "../progress.ts";
import { DispatchError, NoCandidateError, PromptTooLargeError, RouterError, type RouteResult } from "../route.ts";
import {
  CATEGORY_BEYOND_PLAN,
  OUTCOME_OVERRULED,
  OUTCOME_UPHELD,
  VERDICT_LEFT_TO_A_PERSON,
  VERDICT_VERIFIED,
  classifyBlocking,
  normalizeSeverity,
  isPlaceholderAlone,
  type Finding,
  parseCards,
  parseVerificationResponse,
  saysNothing,
  sessionVerdict,
} from "../verdict.ts";
import { buildVerificationPrompt } from "../verifyjob.ts";
import { DECIDE_WHERE, roundCards } from "../land.ts";
import { readDispositions } from "../driver.ts";
import { runInWords } from "../testEvidence.ts";
import { appendChangeLogBlock, recordSessionVerification } from "../writers.ts";
import {
  EXIT_BLOCKING,
  EXIT_CALL_FAILED,
  EXIT_OK,
  EXIT_STATE,
  EXIT_UNAVAILABLE,
  EXIT_USAGE,
  VerifyError,
} from "./errors.ts";
import { EXIT_FUNDS } from "../contracts/exitCodes.ts";
import { FundsError } from "../transports/api.ts";
import { type CardOwed, type FailedRunOfRecord, buildTaskBlock, cardsOwed, reviewerWarnings, sliceCodePoints } from "./prompts.ts";
import { cardsAfter } from "./disputes.ts";
import { underRule } from "../rules.ts";

/**
 * The reviewer answered, and said nothing. It is a failed call and never a
 * round: a row for it would record a review nobody made, and spend one.
 */
export class EmptyReplyError extends DispatchError {
  constructor(result: RouteResult) {
    super(
      `the reviewer answered nothing: '${result.model_id}' was asked for and ` +
        (result.served_model_id
          ? `'${result.served_model_id}' answered`
          : "the provider did not say which model answered"),
      result.provider,
      result.model_id,
    );
  }
}

/**
 * Two attempts at the reviewer the operator CHOSE, under the caller's own
 * exclusion and no other. `NoCandidateError` propagates -- that is the
 * operator-only "verification unavailable" state.
 *
 * The retry used to exclude the provider that failed, and where that
 * provider was the chosen reviewer the exclusion left nothing: the second
 * attempt refused with the ladder's vendor-conflict sentence -- "'x' is
 * OpenAI's, and so is the authoring model" -- which was false, the original
 * failure was written nowhere, and a service that was briefly unavailable
 * reached a person as a configuration error they had to resolve. It
 * happened in the second beta test and again while driving session 213, and
 * running the loop again was the whole cure both times.
 *
 * So a call that failed to be DELIVERED is made again to the same reviewer,
 * the failure is reported in the transport's own words on the way past, and
 * only a failure that repeats ends the attempt.
 */
export async function dispatchVerification(
  prompt: string,
  options: {
    excludeProviders: readonly string[];
    /**
     * The first failure, as the transport said it, so a caller can put it
     * on the round's record and in front of whoever is watching. A retry
     * that succeeds must not swallow the fact that one was needed.
     */
    onFailed?: ((message: string, provider: string | null) => void) | null;
    /** The model the work was authored by, so the one rule holds at dispatch. */
    authorModel?: string | null;
    /**
     * Which reviewing role is speaking. The default is the Primary Reviewer,
     * which is every round; the adjudication names the Auxiliary Reviewer,
     * because the two roles are defined differently and a dispatch that
     * borrowed the primary's role would resolve against the primary's
     * preference order and the primary's selection.
     */
    role?: string;
    sessionNumber: number | null;
    transport?: string | null;
    /** The repository under review, whose configuration decides the vehicle. */
    repoRoot?: string | null;
    followUp?: ((answer: string) => string | null) | null;
  },
): Promise<RouteResult> {
  const { route } = await import("../route.ts");
  const { ROLE_PRIMARY_REVIEWER } = await import("../selection.ts");
  const role = options.role ?? ROLE_PRIMARY_REVIEWER;

  const excluded = [...options.excludeProviders];
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const result = await route(prompt, {
        taskType: "session-verification",
        role,
        sessionNumber: options.sessionNumber,
        excludeProviders: excluded,
        authorModel: options.authorModel ?? null,
        transport: options.transport ?? null,
        repoRoot: options.repoRoot ?? null,
        followUp: options.followUp ?? null,
      });
      // A truncated reply is its caller's to refuse, empty or not.
      if (!result.truncated && saysNothing(result.content)) throw new EmptyReplyError(result);
      return result;
    } catch (error) {
      if (!(error instanceof DispatchError)) throw error;
      lastError = error;
      if (attempt === 0) {
        options.onFailed?.(error.message, error.provider ?? null);
        continue;
      }
      throw error;
    }
  }
  throw lastError; // unreachable; defensive
}

/**
 * What `verify` says when no reviewer can be dispatched.
 *
 * The ladder's own message carries the cause that holds and the ways forward
 * that fix it, so nothing here restates a remedy -- and nothing points at
 * `router-config.yaml`, which is packaged data and not the operator's to edit.
 */
export function verificationUnavailable(
  sessionsDir: string,
  authorProvider: string,
  error: Error,
): string {
  return (
    "verify: VERIFICATION UNAVAILABLE -- no reviewer can be dispatched outside " +
    `the authoring vendor (${authorProvider}): ${error.message}\n` +
    "No verdict was written; the close stays BLOCKED. This state is resolvable " +
    "only by the operator (never the engine). Once it is, re-run:\n" +
    `  dabbler verify --sessions-dir ${sessionsDir}\n`
  );
}

// --- What a round says it cost ----------------------------------------------
//
// Three small readings, pure and separate from the append, because each one
// exists to keep an unknown from being written as a number. Round 1 of
// session 93's own verification found two of them being got wrong.

/** A reported cost, or null. Anything that is not a finite number is unknown. */
export function costNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Agentic turns in one round.
 *
 * The seat reports its turns as the LIST of tool calls it made, and what a
 * cost record wants is the count -- 26 billed calls across 3 rounds is a
 * length, not a figure anyone stated. A transport that reports a number is
 * taken at its word; anything else is unknown rather than zero.
 */
export function turnCount(value: unknown): number | null {
  return Array.isArray(value) ? value.length : costNumber(value);
}

/**
 * The generation params the transport dropped because the vendor refused
 * them for this model, each with the vendor's sentence, in the order dropped.
 */
export function droppedParams(
  metadata: Record<string, unknown>,
): Array<{ readonly param: string; readonly reason: string }> {
  const dropped = metadata["dropped_params"];
  if (!Array.isArray(dropped)) return [];
  return dropped.flatMap((entry: unknown) => {
    if (typeof entry !== "object" || entry === null) return [];
    const { param, reason } = entry as Record<string, unknown>;
    return typeof param === "string" ? [{ param, reason: String(reason ?? "") }] : [];
  });
}

/**
 * What to say when the model that answered is not the model that was asked
 * for, or null when there is nothing to say.
 *
 * The round has recorded both since the 364-request session and has said
 * nothing about them ever since: the only place a substitution surfaced was
 * a NOTE on stderr from inside one transport, which reaches whoever was
 * watching that process and nobody else. The round is where both facts are
 * already in hand, so it is where the operator hears it.
 *
 * **It is a note and never a refusal.** A provider substituting a model is a
 * fact about what was bought, not a verification failure, and stopping the
 * round would cost the operator the round they had already paid for while
 * telling them nothing they could act on until it finished.
 *
 * The rule is `modelFidelity`'s and not a second one: a dated snapshot pin
 * is the model that was asked for, and a round that warned about one would
 * make the warning that matters routine.
 */
export function substitutionNote(requested: string, served: string | null): string | null {
  if (served === null || served === "") return null;
  // A round's served id is the provider's own statement, which is the strong
  // kind; the note would be equally right on an echo, since an echo naming a
  // DIFFERENT model is the only thing an echo can prove.
  const seen = { requested, served, evidence: EVIDENCE_SERVED } as const;
  if (modelFidelity(requested, [seen]) !== FIDELITY_SUBSTITUTED) return null;
  return (
    `verify: NOTE -- this round asked for '${requested}' and '${served}' answered. ` +
    "Both are on the round; the verdict stands, and what it cost is what the " +
    "model that answered costs.\n"
  );
}

/**
 * Prompt tokens, or null where the transport counts none.
 *
 * `APIResult.input_tokens` must be a number, so a transport that reports no
 * prompt count carries 0 -- the type's floor, not a measurement. The Copilot
 * seat is exactly that case, and recording its 0 would read as a round that
 * sent no prompt.
 */
export function reportedInputTokens(
  tokens: number,
  metadata: Record<string, unknown>,
): number | null {
  return metadata["input_tokens_reported"] === false ? null : tokens;
}

/**
 * The findings a round records. The acceptance criterion is kept so a later
 * round is shown what an earlier one asked for, rather than re-deciding it.
 */
export function findingRows(
  issues: readonly Finding[],
  blockingIssues: readonly Finding[],
): Row[] {
  return issues.map((issue) => {
    const finding: Row = {
      description: sliceCodePoints(String(issue.description ?? ""), 2000),
      severity: normalizeSeverity(issue.severity),
    };
    // Carry the optional fields without inventing values.
    if (issue.category) {
      finding["category"] = sliceCodePoints(String(issue.category), 1000);
    }
    if (issue.failureScenario) {
      finding["failureScenario"] = sliceCodePoints(String(issue.failureScenario), 1000);
    }
    if (issue.acceptanceCriterion) {
      finding["acceptanceCriterion"] = sliceCodePoints(String(issue.acceptanceCriterion), 1000);
    }
    if (issue.evidencePaths && issue.evidencePaths.length > 0) {
      finding["evidencePaths"] = [...issue.evidencePaths].slice(0, 20);
    }
    finding["blocking"] = blockingIssues.includes(issue);
    finding["section"] = issue.section === "nits" ? "nits" : "body";
    return finding;
  });
}

export function blockingFindings(row: Row): Row[] {
  const findings = Array.isArray(row["findings"]) ? (row["findings"] as Row[]) : [];
  return findings.filter((finding) => finding["blocking"] !== false);
}

/**
 * Whether a recorded round's reviewer answered nothing, so the row reviewed
 * nothing: its one finding is the parser's placeholder. A build that wrote
 * a round for an empty reply left such rows, and they stay as written.
 */
export function answeredNothing(row: Row): boolean {
  return isPlaceholderAlone(Array.isArray(row["findings"]) ? (row["findings"] as Row[]) : []);
}

// --- May another round open? -------------------------------------------------
//
// Asked twice: by `runRound`, and by the driver, which must not spend a
// verification job to be told. It is one question and it is answered here.

/** The review is over: a row that ends it already stands. */
export const NO_ROUND_TERMINAL = "terminal-row";
/** Every round the session may have has been used. */
export const NO_ROUND_CAP = "rounds-used-up";

export type NoRoundReason = typeof NO_ROUND_TERMINAL | typeof NO_ROUND_CAP | null;

/**
 * Why no further verification round may open, or null when one may.
 *
 * Only a review spends a round. A judgment that overruled every finding ends
 * nothing by itself: work that changes after it is reviewed again while
 * rounds are left.
 */
export function noRoundReason(priorRounds: readonly Row[], cap: number): NoRoundReason {
  const ended = priorRounds.some(
    (row) => TERMINAL_ROW_TYPES.has(String(row["type"])) && !(row["type"] === ROW_ADJUDICATION && row["blocking"] === false),
  );
  if (ended) return NO_ROUND_TERMINAL;
  return priorRounds.filter((row) => !row["type"]).length >= cap ? NO_ROUND_CAP : null;
}

// --- The one ending ------------------------------------------------------------

export interface HoldOptions {
  /** A final run that failed with no round left to review a fix of it. */
  readonly failedRun?: {
    readonly suite: string;
    readonly recordedAt: string;
    readonly command: string;
    /** Where its output is, repository-relative. */
    readonly log: string;
  };
  /** Why the work goes on without a review it was owed. */
  readonly unreviewed?: string;
}

/** Why the author would leave an open finding as it is, from what it answered. */
function authorsReason(
  repoRoot: string,
  sessionNumber: number,
  round: number,
  index: number,
  disputes: readonly Row[],
  moved: boolean,
): string {
  const dispute = disputes.find((row) => Number(row["round"]) === round && Number(row["finding_index"]) === index);
  if (dispute !== undefined) return String(dispute["grounds"]);
  const set = readDispositions(repoRoot, sessionNumber);
  const answer = set?.round === round ? set.dispositions.find((entry) => entry.finding_index === index) : undefined;
  if (answer?.reason) return answer.reason;
  if (moved) return "The author changed the work after this finding, and no review has read the change.";
  return answer?.action === "fix" ? "The author agrees with the finding and has not fixed it." : "The author gave no reason.";
}

/**
 * Every item still open, each as a card a person decides, on one `held` row,
 * and the session's verdict with it. A string is why nothing could be
 * written; null is that nothing is open.
 *
 * Open is: a blocking finding of the last review that no judgment overruled,
 * the final run in `failedRun`, and work no review has read.
 */
export function holdForAPerson(
  sessionsDir: string,
  repoRoot: string,
  sessionNumber: number,
  options: HoldOptions = {},
): { readonly cards: readonly Row[]; readonly added: number } | string | null {
  const rounds = readRounds(repoRoot, sessionNumber);
  const latest = rounds.at(-1);
  const tree = snapshotWorktreeTree(repoRoot);
  if (tree === null) return "the working tree could not be read, so nothing was recorded";
  const changed = latest === undefined ? [] : changedPathsBetween(repoRoot, String(latest["completion_tree"]), tree);
  const setRel = repoRelativePath(repoRoot, sessionsDir);
  // A review whose tree is gone from this clone is one nothing can be compared with: the work counts as unread.
  const incomparable = changed === null;
  const moved = withoutOwnPlanEdit(
    repoRoot, sessionsDir, sessionNumber, changed ?? [], String(latest?.["completion_tree"]), tree,
  )
    .map((path) => path.replace(/\\/g, "/"))
    .filter((path) => !isSetBookkeeping(path, setRel));
  const replanned = planMovedSinceReview(repoRoot, sessionsDir, sessionNumber, rounds);

  const disputes = readDisputes(repoRoot, sessionNumber);
  const judgments = readJudgments(repoRoot, sessionNumber);
  // A run is of the tree it was made against, and work read by nobody is one item however often it grows.
  const before = roundCards(rounds);
  const standing = before.filter((card) => {
    const run = card["run"] as Row | undefined;
    if (run !== undefined) return !incomparable && moved.length === 0 && run["suite"] !== options.failedRun?.suite;
    return card["unreviewed"] !== true || (!incomparable && !replanned && moved.length === 0 && options.unreviewed === undefined);
  });

  const reviewed = rounds.filter((row) => !row["type"]).at(-1);
  const round = Number(reviewed?.["round"]);
  const judgedAs = (index: number): Row | undefined =>
    judgments.find((row) => Number(row["round"]) === round && Number(row["finding_index"]) === index) ??
    rounds
      .filter((row) => row["type"] === ROW_ADJUDICATION && Number(row["round"]) === round + 1)
      .flatMap((row) => (row["outcomes"] as Row[] | undefined) ?? [])
      .find((outcome) => Number(outcome["finding_index"]) === index);
  const open = (reviewed?.["blocking"] === true ? ((reviewed["findings"] as Row[] | undefined) ?? []) : []).flatMap(
    (finding, index): CardOwed[] => {
      const judged = judgedAs(index);
      const carded = before.some((card) => Number(card["round"]) === round && Number(card["finding_index"]) === index);
      if (finding["blocking"] === false || carded || judged?.["outcome"] === OUTCOME_OVERRULED) return [];
      return [
        {
          round,
          findingIndex: index,
          finding,
          reason: authorsReason(repoRoot, sessionNumber, round, index, disputes, incomparable || moved.length > 0),
          ...(judged?.["outcome"] === OUTCOME_UPHELD || judged?.["outcome"] === OUTCOME_LEFT_TO_A_PERSON
            ? { judgment: judged }
            : {}),
        },
      ];
    },
  );

  const heldRound = latest === undefined ? 1 : Number(latest["round"]) + 1;
  const own: Row[] = [];
  const run = options.failedRun;
  if (run !== undefined) {
    own.push({
      question: `Should this work stay, though its last ${runInWords(run.suite)} failed?`,
      plan: "",
      concern: `\`${run.command}\` failed on this work. Its output is in ${run.log} on the machine that ran the session.`,
      reason: "No review round was left to check a fix, so none was made.",
      where: [],
      run: { suite: run.suite, recorded_at: run.recordedAt },
    });
  }
  if (incomparable || replanned || moved.length > 0 || options.unreviewed !== undefined) {
    const earlier = before.filter((card) => card["unreviewed"] === true);
    const where = [...new Set([...earlier.flatMap((card) => card["where"] as string[]), ...moved])];
    own.push({
      question: "Should this work stay, though no review has read all of it?",
      plan: "",
      concern:
        options.unreviewed ??
        (incomparable ? "The work the last review read is not in this clone, so nothing can say what changed after it." : null) ??
        (replanned
          ? "A change to this session's plan was approved after its last review, so no review held the work to the plan as it now is."
          : null) ??
        `These files changed after the last review: ${where.slice(0, 8).join(", ")}${where.length > 8 ? ` (+${where.length - 8} more)` : ""}.`,
      reason: "The session had no review round left to read it.",
      where,
      unreviewed: true,
    });
  }
  const added = [
    ...cardsAfter([], open, parseCards("")),
    ...own.map((card, index): Row => ({ round: heldRound, finding_index: index, ...card })),
  ];
  if (added.length === 0) return null;
  const cards = [...standing, ...added];

  const spent = rounds.filter((row) => !row["type"]).length;
  appendRound(repoRoot, sessionNumber, {
    round: heldRound,
    type: ROW_HELD,
    verdict: VERDICT_LEFT_TO_A_PERSON,
    blocking: false,
    findings: [],
    cards,
    plan_digest: planDigest(planTexts(repoRoot, sessionsDir, sessionNumber).approved),
    completion_tree: tree,
    ...(latest === undefined ? {} : { previous_tree: latest["completion_tree"] }),
    head_commit: headCommit(repoRoot),
    recorded_at: nowIso("microseconds"),
  });
  recordSessionVerification(sessionsDir, sessionNumber, VERDICT_LEFT_TO_A_PERSON, {
    rounds: spent,
    ...(reviewed?.["reviewer_model"] ? { verifierModel: reviewed["reviewer_model"] } : {}),
    ...(reviewed?.["reviewer_provider"] ? { verifierProvider: reviewed["reviewer_provider"] } : {}),
    ...(reviewed?.["transport"] ? { transport: reviewed["transport"] } : {}),
  });
  appendChangeLogBlock(
    sessionsDir,
    `## Session ${sessionNumber} verification — ${VERDICT_LEFT_TO_A_PERSON} after ${spent} round(s)\n\n` +
      added.map((card) => `- For a person: ${String(card["question"]).split("\n")[0]}\n`).join(""),
  );
  return { cards, added: added.length };
}

/** What a verdict is followed by when the driver spawned this verb. */
export const DRIVER_RUNS_THE_REST = "The driver runs the rest.";

/**
 * The close is two steps away from a verified tree, and this names them. A
 * malformed or suite-less config says nothing rather than guessing a
 * command: a wrong command here is what the message exists to prevent.
 *
 * Under the driver's mark it names nothing at all: the run of record, the
 * commit and the push are the driver's next phases, and a recipe printed
 * into a job log that the managed body tells the engine to read was four
 * sessions' worth of engines told to run verbs the pull forbids.
 */
/**
 * The latest run of record of this session that failed after the previous
 * round was recorded, or null: what a round that follows it is told.
 */
async function failedRunOfRecordSince(
  repoRoot: string,
  sessionNumber: number,
  previous: Row | null,
): Promise<FailedRunOfRecord | null> {
  const since = previous === null ? Number.NaN : Date.parse(String(previous["recorded_at"] ?? ""));
  if (Number.isNaN(since)) return null;
  const { OUTCOME_FAILED, STAGE_FINAL_FULL, STAGE_FINAL_TARGETED, readRecords } = await import("../testEvidence.ts");
  const failed = readRecords(repoRoot)
    .filter(
      (row) =>
        row.sessionNumber === sessionNumber &&
        (row.stage === STAGE_FINAL_FULL || row.stage === STAGE_FINAL_TARGETED) &&
        row.outcome === OUTCOME_FAILED &&
        Date.parse(row.recordedAt) > since,
    )
    .at(-1);
  return failed === undefined ? null : { suite: failed.suite, command: failed.command };
}

export async function runOfRecordLines(
  sessionsDir: string,
  config: RouterConfig,
): Promise<string> {
  if (process.env[DRIVEN_MARKER] === "1") return DRIVER_RUNS_THE_REST;
  const { loadSuitesChecked, runOfRecordRecipe, suitesOwed } = await import("../testEvidence.ts");
  const { changeOwingSuites } = await import("../gates.ts");

  const loaded = loadSuitesChecked(config);
  const repoRoot = repoRootFor(sessionsDir) ?? sessionsDir;
  const suites = loaded.suites.filter((entry) => entry.expensive);
  const owing = suitesOwed(repoRoot, sessionsDir, changeOwingSuites(sessionsDir, repoRoot), suites);
  const owed = [...controlSuites(config).suites, ...suites.filter((entry) => owing.get(entry.name)?.owed !== false)];
  if (loaded.errors.length === 0 && suites.length > 0 && owed.length === 0) {
    return "No suite covers what the session changed, so only the push remains before `dabbler session close`.";
  }
  if (loaded.errors.length > 0 || owed.length === 0) {
    return (
      "The run of record and the push remain before " +
      "`dabbler session close`."
    );
  }
  return runOfRecordRecipe(sessionsDir, owed.map((entry) => entry.name));
}

/**
 * The findings a session's last round leaves standing: what a cap terminal
 * left unreviewed, or what a round found blocking.
 */
export function standingFindings(row: Row | undefined): Row[] {
  if (row === undefined) return [];
  if (row["type"] === ROW_REMEDIATED_AT_CAP) {
    const remediated = row["remediated"] as Row | undefined;
    return Array.isArray(remediated?.["findings"]) ? (remediated["findings"] as Row[]) : [];
  }
  return row["blocking"] === true ? blockingFindings(row) : [];
}

/** The commit HEAD stands at, or null. */
export function headCommit(repoRoot: string): string | null {
  const result = runGit(repoRoot, ["rev-parse", "--verify", "HEAD"]);
  return result.code === 0 && result.stdout ? result.stdout : null;
}

/**
 * A reply as a round records it: its verdict and findings, and the cards open
 * after it. An item of a card raised again as an Issue is the card's and not a
 * finding; a card for a finding nobody was asked about is a finding, so that
 * the author answers it as any other.
 */
export function readReply(
  content: string,
  standing: readonly Row[],
  owed: readonly CardOwed[],
): { readonly verdict: string; readonly issues: Finding[]; readonly cards: Row[] } {
  const reply = parseCards(content);
  const [said, found] = parseVerificationResponse(reply.rest);
  const onCard = (round: number, index: number): boolean =>
    owed.some((item) => item.round === round && item.findingIndex === index) ||
    standing.some((card) => Number(card["round"]) === round && Number(card["finding_index"]) === index);
  const strays = reply.cards
    .filter((card) => !onCard(card.round, card.findingIndex))
    .map((card): Finding => ({
      description: card.question || card.concern || "A card with nothing written on it.",
      category: CATEGORY_BEYOND_PLAN,
      severity: "major",
      ...(card.concern === "" ? {} : { failureScenario: card.concern }),
    }));
  const own = found.filter((issue) => {
    const mark = /^[\s*_#>-]*\[KEPT\s+round\s+(\d+),\s*finding\s+(\d+)\]/i.exec(String(issue.description));
    return mark === null || !onCard(Number(mark[1]), Number(mark[2]));
  });
  // "ISSUES FOUND" over nothing but cards holds nothing else against the work.
  const onlyCards =
    said !== VERDICT_VERIFIED &&
    strays.length === 0 &&
    (own.length === 0 || (isPlaceholderAlone(own) && reply.rest.trim() !== "" && reply.cards.length + reply.withdrawn.length > 0));
  return {
    verdict: onlyCards ? VERDICT_VERIFIED : said,
    issues: onlyCards ? [] : [...own, ...strays],
    cards: cardsAfter(standing, owed, reply),
  };
}

export interface RoundOptions {
  readonly transport?: string | null;
}

/**
 * One verification round: assemble evidence, dispatch cross-provider, record
 * the outcome. Returns a CLI exit code; re-invoking after remediation
 * continues the loop automatically. `transport` overrides the resolved
 * transport preference for this round's dispatch.
 */
export async function runRound(
  sessionsDir: string,
  options: RoundOptions = {},
): Promise<number> {
  const repoRoot = repoRootFor(sessionsDir);
  if (repoRoot === null) {
    writeErr(`verify: not inside a git repository: ${sessionsDir}\n`);
    return EXIT_STATE;
  }
  const state = readSessionState(sessionsDir);
  const current = (state ?? {})["currentSession"] as number | null | undefined;
  if (current === null || current === undefined) {
    writeErr(
      `verify: no session is in flight under ${sessionsDir}; run ` +
        "start_session first.\n",
    );
    return EXIT_STATE;
  }

  let orchestrator: OrchestratorIdentity;
  try {
    orchestrator = resolveSessionOrchestratorIdentity(sessionsDir, current);
  } catch (error) {
    if (!(error instanceof IdentityResolutionError)) throw error;
    writeErr(`verify: ${error.message}\n`);
    return EXIT_STATE;
  }

  // With the reviewing vehicle THIS session was started with, where it named
  // one: the grant below is a property of the vehicle the round is dispatched
  // on, and the dispatch reads the same record.
  const config = withSessionVehicle(loadConfig(), namedReviewingVehicle(repoRoot, current));
  const cap = verificationRoundCap(config);
  const priorRounds = readRounds(repoRoot, current);
  if (noRoundReason(priorRounds, cap) !== null) {
    const held = holdForAPerson(sessionsDir, repoRoot, current);
    if (typeof held === "string") {
      writeErr(`verify: ${held} (failing closed).\n`);
      return EXIT_CALL_FAILED;
    }
    if (held === null) {
      writeErr(
        `${underRule(5, `verify: refused -- the review of session ${sessionId(current, lineOfSessionsDir(sessionsDir))} is over and nothing is left to review.`)} Close the session:\n` +
          `  dabbler session close --sessions-dir ${sessionsDir}\n`,
      );
      return EXIT_USAGE;
    }
    writeOut(
      `verify: no round is left, so ${held.added} open item(s) of session ${sessionId(current, lineOfSessionsDir(sessionsDir))} are for a person to decide, ` +
        `${DECIDE_WHERE}. The session finishes held: committed, and not pushed until they are decided.\n` +
        (await runOfRecordLines(sessionsDir, config)) +
        "\n",
    );
    return EXIT_OK;
  }
  const roundNumber = Number(priorRounds.at(-1)?.["round"] ?? 0) + 1;

  // Not HEAD: a commit made between two rounds would take its work out of
  // every round after it.
  const start = reviewBase(repoRoot, sessionsDir, current);
  let evidence: string;
  try {
    evidence = assembleEvidence(repoRoot, start);
  } catch (error) {
    if (
      error instanceof EvidenceEmptyError ||
      error instanceof EvidenceTooLargeError ||
      error instanceof FactsError ||
      error instanceof VerifyError
    ) {
      writeErr(`verify: ${error.message}\n`);
      return EXIT_UNAVAILABLE;
    }
    throw error;
  }

  // Nothing is built, linted or tested here: those run once, after a round
  // passes, on the files to be committed.

  const disputes = readDisputes(repoRoot, current);
  // The verifier's scope: the session's changed files, what they import, and
  // the sessions root.
  const changed = workingTreeChanges(repoRoot, start) ?? [];
  const scope = sessionScope(repoRoot, sessionsDir, changed);
  const verificationSettings = settingsBlock(config);
  const readBudget =
    (verificationSettings["read_budget"] as number | undefined) ||
    DEFAULT_READ_BUDGET;
  const selection = loadSelectionConfig(config).config;
  // Shown to the reviewer, never judged here.
  const warnings = reviewerWarnings(repoRoot, sessionsDir, current, changed, selection);
  const failedRunOfRecord = await failedRunOfRecordSince(repoRoot, current, priorRounds.at(-1) ?? null);

  // A code review round grants no write. The tests phase of spec 3.c.ii is
  // where the verifier authors tests, and a surface offered in every round
  // is a surface used in every round -- a review that quietly edits the tree
  // it is reviewing is not a review.
  // Off unless the repository says otherwise, and off is what every
  // repository says until an operator changes it: a verifier that can ask
  // for a file is a second turn nobody has measured yet.
  const apiFileRequests = verificationSettings["api_file_requests"] === true;
  const grantFor = (forTransport: string): AgencyGrant =>
    grantForTransport(forTransport, {
      scope,
      readBudget,
      testScopes: selection.scopes,
      allowWrite: false,
      allowFileRequests: apiFileRequests,
    });

  // The ROLE's vehicle, because that is the transport the round is actually
  // dispatched on and the grant is a property of the transport: a seat round
  // holds three tools and a direct-API round holds none, so a grant resolved
  // from the machine's transport would describe a round that is not this one.
  // THIS repository's, named rather than left to the working directory: a
  // round reviews the repository it was asked about, and a vehicle read from
  // wherever the process happens to stand is a reading of another checkout.
  const grant = grantFor(
    explainReviewingTransport(config, options.transport ?? null, repoRoot).transport,
  );

  // The reads happen exactly once, inside the dispatch, and what they
  // produced is what the round records: a second pass over the same answer
  // would open the same files again and could disagree with the first about
  // a tree that moved in between.
  //
  // The grant here is the predicted one, because the follow-up is decided
  // before any answer says which transport served it. That is safe in both
  // directions -- a briefing that described tools does not produce a request
  // block, and one that described the block does not produce a tool call --
  // and the RECORD below is built from the transport that actually answered.
  let requested: readonly AgencyOperation[] = [];
  const followUp = (answer: string): string | null => {
    const outcome = deliverFileRequests(repoRoot, grant, answer);
    requested = outcome.operations;
    return outcome.files.length === 0 ? null : deliveredFilesMessage(outcome.files);
  };

  const reviewed = priorRounds.filter((row) => !answeredNothing(row));
  const previous = priorRounds.at(-1) ?? null;
  // Before the prompt is built: an approval given while the reviewer reads is of a text it was not shown.
  const heldTo = planDigest(planTexts(repoRoot, sessionsDir, current).approved);
  const taskBlock = buildTaskBlock(
    sessionsDir,
    current,
    roundNumber,
    reviewed,
    disputes,
    repoRoot,
    grant,
    warnings,
    failedRunOfRecord,
    postureOf(config) === "maintenance"
      ? contractFact(repoRoot, "maintenance", approvedContractChange(repoRoot, sessionsDir, current), start)
      : null,
    readJudgments(repoRoot, current),
  );

  const exclude = [orchestrator.effectiveProvider];
  // What failed on the way to this round's reviewer, in the transport's own
  // words. It goes on the round's row, so a call that had to be made twice
  // is readable afterwards rather than lost behind the one that worked.
  const dispatchFailures: string[] = [];
  const dispatchShowing = (shown: string): Promise<RouteResult> =>
    dispatchVerification(
      buildVerificationPrompt(
        String(config["_verification_template"] ?? ""),
        taskBlock,
        "session-verification",
        shown,
      ),
      {
        excludeProviders: exclude,
        authorModel: orchestrator.model,
        sessionNumber: current,
        transport: options.transport ?? null,
        repoRoot,
        followUp,
        onFailed: (message, provider) => {
          const said = `the call to ${provider ?? "the chosen reviewer"} failed: ${message}`;
          dispatchFailures.push(said);
          writeErr(
            `verify: ${said}\nRetrying the same reviewer once: a service that did not ` +
              "answer is not a reason to review with somebody else.\n",
          );
        },
      },
    );
  // The dispatch measures the whole prompt against the reviewer it is going
  // to, and refuses one that does not fit before it is sent. So the refusal
  // is what narrows the context, and no size is predicted here.
  const dispatchWidestThatFits = async (): Promise<RouteResult> => {
    let refused: PromptTooLargeError | null = null;
    for (const context of DIFF_CONTEXT_LADDER) {
      if (refused !== null) {
        const narrower = assembleEvidence(repoRoot, start, context);
        if (narrower === evidence) continue;
        evidence = narrower;
      }
      try {
        return await dispatchShowing(evidence);
      } catch (error) {
        if (!(error instanceof PromptTooLargeError)) throw error;
        refused = error;
      }
    }
    throw refused;
  };
  let result: RouteResult;
  try {
    result = await dispatchWidestThatFits();
  } catch (error) {
    // Not a failed call: asked again, it is refused again. One line, because
    // the driver's stop leads with the last one.
    if (error instanceof PromptTooLargeError) {
      writeErr(
        "verify: the change is too large for this reviewer. With the least context around each " +
          `change, the prompt is ${error.chars} characters and may be at most ${error.limit}. ` +
          `No round was spent. The largest files: ${largestFiles(evidence).join(", ")}. ` +
          "There are two ways on: make the session smaller, by moving part of its work to a " +
          "session of its own and keeping build output in .gitignore; or choose a reviewer with " +
          "a larger window, with `dabbler configure --reviewer-model <id>`. Then run " +
          "verification again.\n",
      );
      return EXIT_UNAVAILABLE;
    }
    if (error instanceof NoCandidateError) {
      writeErr(verificationUnavailable(sessionsDir, orchestrator.effectiveProvider, error));
      return EXIT_UNAVAILABLE;
    }
    // Last, so the driver's stop reads it first. Not retried: the same
    // account answers the same way until a person funds it.
    if (error instanceof FundsError) {
      writeErr(`verify: nothing was written and no round was spent.\n${error.message}\n`);
      return EXIT_FUNDS;
    }
    if (error instanceof RouterError) {
      if (error instanceof EmptyReplyError) {
        writeErr(
          `verify: no review was made: twice, ${error.message}. Nothing was written, no round ` +
            "was spent and there is no finding to answer. Run verification again, or choose " +
            "another reviewer with `dabbler configure --reviewer-model <id>` and then run it.\n",
        );
        return EXIT_CALL_FAILED;
      }
      // Twice, to the reviewer the operator chose. What is said is what
      // failed: nothing here suggests the choice is wrong, because a
      // service that did not answer says nothing about the choice.
      writeErr(
        `verify: the reviewer call failed twice: ${error.message}\n` +
          (dispatchFailures.length > 0 ? `The first attempt: ${dispatchFailures[0]}\n` : "") +
          "Nothing was written and no round was spent. Run verification again once the " +
          "service answers.\n",
      );
      return EXIT_CALL_FAILED;
    }
    throw error;
  }

  if (result.truncated) {
    writeErr(
      "verify: the verifier response is truncated — invalid " +
        "evidence; nothing was written.\n",
    );
    return EXIT_UNAVAILABLE;
  }

  // Raw output first, before any parsing or display.
  const rawPath = saveRawOutput(repoRoot, current, roundNumber, result.content);

  const owed = cardsOwed(reviewed, disputes, readJudgments(repoRoot, current));
  const { verdict, issues, cards } = readReply(result.content, roundCards(reviewed), owed);
  const classification = classifyBlocking(verdict, issues);
  const findings = findingRows(issues, classification.blockingIssues);

  const completionTree = snapshotWorktreeTree(repoRoot);
  if (completionTree === null) {
    writeErr("verify: could not snapshot the working tree; nothing recorded.\n");
    return EXIT_CALL_FAILED;
  }

  // The grant was predicted from the resolved preference; the record is
  // built from the transport the round actually ran on, because a round that
  // fell back to the API path could not look however it was briefed.
  //
  // Proposals are read on every round, including the ones that grant no
  // write: a boundary that silently ignores what it turns away leaves no
  // evidence it was ever crossed.
  const actualGrant = grantFor(result.transport);
  const writes = applyWrites(repoRoot, actualGrant, result.content);
  const agencyRecord = recordForRound(
    repoRoot,
    actualGrant,
    result.metadata,
    writes,
    requested,
  );

  const row: Row = {
    round: roundNumber,
    phase: "full",
    verdict,
    blocking: classification.blocking,
    reviewer_model: result.model_name,
    reviewer_provider: result.provider,
    orchestrator_provider: orchestrator.effectiveProvider,
    findings,
    cards,
    plan_digest: heldTo,
    completion_tree: completionTree,
    head_commit: headCommit(repoRoot),
    recorded_at: nowIso("microseconds"),
    transport: result.transport,
    agency: recordRow(agencyRecord),
    // What was asked for, what answered, and what the round cost. Every one
    // of these was already in the dispatch result and was dropped here, so
    // a round could say which model answered and nothing else -- which is
    // why the 364-request session cannot be explained from its own record.
    //
    // `served_model` stays null when the provider did not say. That is a
    // different fact from "it served what was asked", and collapsing the
    // two would hide exactly the case the field exists for.
    requested_model: result.model_id,
    served_model: result.served_model_id ?? null,
    escalation_history: result.escalation_history.map((step) => [...step]),
    // A transport that does not count a thing says so, and the round writes
    // null rather than the zero its result type has to carry. The seat never
    // reports prompt tokens; recording that as 0 would read as a round that
    // sent no prompt, which is the unknown-as-zero mistake this whole record
    // exists to stop making.
    input_tokens: reportedInputTokens(result.input_tokens, result.metadata),
    output_tokens: result.output_tokens,
    premium_requests: costNumber(result.metadata["premium_requests"]),
    tool_calls: turnCount(result.metadata["tool_calls"]),
  };
  // A round whose reviewer had to be called twice says so on its row, in
  // the transport's words: the retry that worked must not erase the failure
  // that made it necessary.
  if (dispatchFailures.length > 0) row["dispatch_failures"] = [...dispatchFailures];
  // A review that ran without a setting the vendor refused says so on its row.
  const dropped = droppedParams(result.metadata);
  if (dropped.length > 0) row["dropped_params"] = dropped;
  if (previous !== null) row["previous_tree"] = previous["completion_tree"];
  appendRound(repoRoot, current, row);

  // Said whatever the verdict turned out to be: what was bought is a fact
  // about this round either way, and a note that only appeared on a blocking
  // round would be absent from every round an operator was happy with.
  const substituted = substitutionNote(
    String(row["requested_model"] ?? ""),
    (row["served_model"] as string | null) ?? null,
  );
  if (substituted !== null) writeErr(substituted);

  if (classification.blocking) {
    const last = noRoundReason([...priorRounds, row], cap) !== null;
    writeOut(
      `verify: round ${roundNumber} — ${verdict} with ` +
        `${classification.blockingIssues.length} blocking finding(s) ` +
        `(verifier ${result.model_name}/${result.provider}). Raw output: ` +
        `${rawPath}\n` +
        `${summaryLine(agencyRecord)}\n` +
        (last
          ? `That was the last of ${cap} round(s). \`dabbler verify --sessions-dir ${sessionsDir}\` now leaves each ` +
            "finding still open to a person, as a card, and the session finishes held.\n"
          : "Fix what the findings cite, then re-run " +
            `\`dabbler verify --sessions-dir ${sessionsDir}\`: the next round ` +
            "reviews the whole change again, and the complete suite remains the run of " +
            "record after the final verified tree.\n"),
    );
    return EXIT_BLOCKING;
  }

  // Loop finished: stamp the session record and the change-log summary with
  // the gate's decision. Nothing blocked, so the session passed
  // whatever word the reviewer wrote; the row above keeps that word.
  const passed = sessionVerdict(verdict, false, cards.length);
  recordSessionVerification(sessionsDir, current, passed, {
    rounds: roundNumber,
    verifierModel: result.model_name,
    verifierProvider: result.provider,
    transport: result.transport,
  });
  appendChangeLogBlock(
    sessionsDir,
    `## Session ${current} verification — ${passed} after ` +
      `${roundNumber} round(s)\n\n` +
      `- Verifier: ${result.model_name} (${result.provider}) over ` +
      `${result.transport}\n` +
      `- Orchestrator provider (excluded): ` +
      `${orchestrator.effectiveProvider}\n` +
      `- Verifier's read surface: ${summaryLine(agencyRecord)}\n` +
      `- Raw round output: \`${runsRel(repoRoot)}/s${current}/\`\n`,
  );
  writeOut(
    `verify: round ${roundNumber} — ${passed} ` +
      `(verifier ${result.model_name}/${result.provider}); ` +
      (cards.length > 0
        ? `nothing else blocks session ${sessionId(current, lineOfSessionsDir(sessionsDir))}, and a person decides ${cards.length} card(s) after it closes.\n`
        : `session ${sessionId(current, lineOfSessionsDir(sessionsDir))} is verified.\n`) +
      (await runOfRecordLines(sessionsDir, config)) +
      "\n",
  );
  return EXIT_OK;
}

/**
 * A fence long enough to hold `body` whole.
 *
 * A source file that itself contains a fence would otherwise close the block
 * around it early, and the verifier would be shown a file that appears to end
 * where it does not.
 */
function fenceFor(body: string): string {
  const longest = [...body.matchAll(/`+/g)].reduce(
    (most, run) => Math.max(most, run[0].length),
    0,
  );
  return "`".repeat(Math.max(3, longest + 1));
}

/**
 * The one further turn's message: the files the framework opened, and the
 * instruction that this turn is the verdict.
 *
 * Said plainly rather than implied, because the alternative to "answer now"
 * is a verifier that asks again into a turn that does not exist.
 */
function deliveredFilesMessage(files: readonly DeliveredFile[]): string {
  const parts = files.map((file) => {
    const fence = fenceFor(file.content);
    // The contents as they are, and never trimmed: a file that ends in two
    // blank lines ends in two here. The one thing a fenced block cannot
    // express is the absence of a final newline, so one is added where the
    // file has none -- and the briefing says so rather than claiming a
    // fidelity the format does not have.
    const body = file.content.endsWith("\n") ? file.content : `${file.content}\n`;
    return `### ${file.path}\n\n${fence}\n${body}${fence}`;
  });
  return (
    `## The files you asked for\n\n${files.length} file(s), read from disk ` +
    "by the framework: the contents as they are on disk, with a final " +
    "newline added where a file had none, because a fenced block cannot " +
    "show its absence.\n\n" +
    `${parts.join("\n\n")}\n\n---\n\n` +
    "That is the whole of what you asked for. **This turn is your verdict** " +
    "— there is no further turn, and another request block will not be " +
    "answered. Reply in the response format the instructions above give."
  );
}

function settingsBlock(config: RouterConfig): Record<string, unknown> {
  const verification = config["verification"];
  if (verification === null || typeof verification !== "object") return {};
  const settings = (verification as Record<string, unknown>)["settings"];
  if (settings === null || typeof settings !== "object") return {};
  return settings as Record<string, unknown>;
}
