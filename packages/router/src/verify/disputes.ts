// The dispute channel, and the adjudication that ends a capped impasse.
//
// A contested finding has a channel: `verify dispute` records an
// evidence-backed rebuttal (never prose alone), and the next round presents
// it beside the finding it contests for UPHOLD-or-WITHDRAW -- so a scope
// dispute converges instead of being re-raised until the cap.
//
// When the cap is reached with every blocking finding disputed, `verify
// adjudicate` dispatches the disputes as the **Auxiliary Reviewer** -- the
// role whose own definition is *not the author and not the primary*, so "a
// third voice, never a repeat one" is what the role IS rather than a
// superset this file assembles on its way to a call. The auxiliary judges
// each dispute (UPHOLD or OVERRULE; it may not raise new findings) and its
// outcome lands as one terminal `type: "adjudication"` ledger row the
// existing close gate reads unchanged. One adjudication per session, ever;
// no verification round may open after it.

import { statSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";

import { writeErr, writeOut } from "../output.ts";
import { loadConfig, verificationRoundCap } from "../config.ts";
import { repoRootFor, runGit, snapshotWorktreeTree } from "../evidence.ts";
import { buildDiffPathspecs, checkEvidenceCap } from "../facts.ts";
import {
  IdentityResolutionError,
  resolveSessionOrchestratorIdentity,
  type OrchestratorIdentity,
} from "../identity.ts";
import { nowIso } from "../journal.ts";
import {
  LedgerError,
  TERMINAL_ROW_TYPES,
  appendDispute,
  appendJudgment,
  appendRound,
  readDisputes,
  readJudgments,
  readRounds,
  saveRawOutput,
  type Row,
} from "../ledger.ts";
import { readSessionState } from "../progress.ts";
import { pythonRepr } from "../pythonJson.ts";
import { NoCandidateError, RouterError, prose, type RouteResult } from "../route.ts";
import { ROLE_AUXILIARY_REVIEWER, reviewerExclusions } from "../selection.ts";
import {
  OUTCOME_OVERRULED,
  OUTCOME_UPHELD,
  VERDICT_ISSUES_FOUND,
  VERDICT_VERIFIED,
  isBeyondPlan,
  parseAdjudicationResponse,
  parseCards,
  type CardReply,
} from "../verdict.ts";
import { roundCards } from "../land.ts";
import { appendChangeLogBlock, recordSessionVerification } from "../writers.ts";
import {
  EXIT_BLOCKING,
  EXIT_CALL_FAILED,
  EXIT_OK,
  EXIT_STATE,
  EXIT_UNAVAILABLE,
  EXIT_USAGE,
} from "./errors.ts";
import {
  DISPUTE_EVIDENCE_INLINE_CAP,
  adjudicationPrompt,
  cardsOwed,
  sliceCodePoints,
  splitEvidenceRange,
  type CardOwed,
  type DisputedFinding,
} from "./prompts.ts";

/**
 * `[repo-relative-posix-path, null]` for an existing path inside the repo,
 * else `[null, "outside" | "missing"]`. Relative and absolute forms get the
 * same containment check -- `../elsewhere` may exist, but it is not the
 * repo's record.
 */
export function resolveRepoRelative(
  root: string,
  token: string,
): readonly [string | null, string | null] {
  let rel: string;
  try {
    const resolved = isAbsolute(token)
      ? resolve(token)
      : resolve(root, token);
    rel = relative(resolve(root), resolved);
    // Python's `Path.relative_to` raises when the target is not under the
    // root; `path.relative` answers with a `..` prefix instead, so the
    // escape is detected rather than reported as a path.
    if (rel === "" || rel.startsWith("..") || isAbsolute(rel)) {
      return [null, "outside"];
    }
  } catch {
    return [null, "missing"];
  }
  try {
    if (!statSync(resolve(root, rel)).isFile()) return [null, "missing"];
  } catch {
    return [null, "missing"];
  }
  return [rel.replace(/\\/g, "/"), null];
}

/**
 * What `recordDispute` did, and -- when it refused -- the words it refused in.
 *
 * The words travel because the caller is not always a person at a terminal.
 * The driver files the engine's disputes, and an exit code alone put `the
 * dispute of finding 2 was refused (exit 2)` on the record while the
 * sentence that actually refused it -- an evidence file over the inline cap
 * -- went to a stream nothing kept. A stop says what refused in the words of
 * the thing that refused, and this is where those words come from.
 */
export interface DisputeOutcome {
  readonly exit: number;
  /** Empty when it was recorded; otherwise the refusal, as it was written. */
  readonly refusal: string;
}

/** Refused, said once: written where a person reads it and handed back for the record. */
function refusedDispute(exit: number, text: string): DisputeOutcome {
  writeErr(text);
  return { exit, refusal: text.trim() };
}

/**
 * Whether a dispute's evidence can be recorded: the cites as the record keeps
 * them, or the sentence that refuses them. The one rule for evidence, applied
 * where a disposition is judged and again where the dispute is written, so an
 * answer the first accepts is never refused by the second.
 */
export function judgeDisputeEvidence(
  repoRoot: string,
  evidence: readonly string[],
): { readonly cited: readonly string[]; readonly refusal: string } {
  const refused = (refusal: string) => ({ cited: [], refusal });
  if (evidence.length === 0) {
    return refused(
      "verify dispute: refused -- a dispute is an argument from the " +
        "record, not a complaint; prose-only disputes are refused. Cite " +
        "at least one existing repo path with --evidence.",
    );
  }

  const cited: string[] = [];
  for (const raw of evidence) {
    let [rel, why] = resolveRepoRelative(repoRoot, raw);
    let suffix = "";
    if (rel === null && why === "missing") {
      // Not a bare path: accept `path:START[-END]` line-range cites, so a
      // passage deep in a large file can be cited precisely.
      const range = splitEvidenceRange(raw);
      if (
        range.start !== null &&
        range.end !== null &&
        range.start >= 1 &&
        range.start <= range.end
      ) {
        [rel, why] = resolveRepoRelative(repoRoot, range.path);
        if (rel !== null) suffix = `:${range.start}-${range.end}`;
      }
    }
    if (rel === null) {
      const reason =
        why === "outside"
          ? "is outside the repository"
          : "does not name a file in the repository";
      return refused(
        `verify dispute: refused -- evidence path ${pythonRepr(raw)} ` +
          `${reason}; a dispute cites the repo's own record.`,
      );
    }
    if (!suffix) {
      // A bare cite of an oversized file would silently drop its tail at
      // render time; refuse it now, naming the exit.
      const size = statSync(resolve(repoRoot, rel)).size;
      if (size > DISPUTE_EVIDENCE_INLINE_CAP) {
        return refused(
          `verify dispute: refused -- ${rel} is ${size} bytes, ` +
            "over the inline cap " +
            `(${DISPUTE_EVIDENCE_INLINE_CAP}); cite the relevant ` +
            `passage as ${rel}:START-END so it rides the prompt ` +
            "whole instead of being truncated.",
        );
      }
    }
    cited.push(rel + suffix);
  }
  return { cited, refusal: "" };
}

/**
 * Record the orchestrator's rebuttal of one recorded finding. The dispute is
 * immutable and rides into the next round's prompt beside the finding it
 * contests, where the verifier must engage it -- UPHOLD or WITHDRAW --
 * instead of re-raising it unanswered.
 */
export function recordDispute(
  sessionsDir: string,
  options: {
    roundNumber: number;
    findingIndex: number;
    grounds: string;
    evidence: readonly string[];
    /** The author asks for this dispute to be judged before the cap. */
    judgmentRequested?: boolean;
  },
): DisputeOutcome {
  const repoRoot = repoRootFor(sessionsDir);
  if (repoRoot === null) {
    return refusedDispute(
      EXIT_STATE,
      `verify dispute: not inside a git repository: ${sessionsDir}\n`,
    );
  }
  const state = readSessionState(sessionsDir);
  const current = (state ?? {})["currentSession"] as number | null | undefined;
  if (current === null || current === undefined) {
    return refusedDispute(
      EXIT_STATE,
      `verify dispute: no session is in flight under ${sessionsDir}; a ` +
        "dispute belongs to the session whose round it contests.\n",
    );
  }

  if ((options.grounds || "").trim() === "") {
    return refusedDispute(EXIT_USAGE, "verify dispute: --grounds must be non-empty\n");
  }
  const { cited, refusal } = judgeDisputeEvidence(repoRoot, options.evidence);
  if (refusal !== "") return refusedDispute(EXIT_USAGE, `${refusal}\n`);

  const rounds = readRounds(repoRoot, current);
  const target = rounds.find((row) => row["round"] === options.roundNumber);
  if (target === undefined) {
    const recorded = rounds.map((row) => row["round"]);
    return refusedDispute(
      EXIT_STATE,
      `verify dispute: round ${options.roundNumber} is not recorded for ` +
        `session ${current} (recorded rounds: ` +
        `${recorded.length > 0 ? `[${recorded.join(", ")}]` : "none"}).\n`,
    );
  }
  const findings = Array.isArray(target["findings"])
    ? (target["findings"] as Row[])
    : [];
  if (!(options.findingIndex >= 0 && options.findingIndex < findings.length)) {
    const listing = findings
      .map(
        (finding, index) =>
          `  ${index}. [${String(finding["severity"])}] ` +
          `${sliceCodePoints(String(finding["description"] ?? ""), 120)}`,
      )
      .join("\n");
    return refusedDispute(
      EXIT_STATE,
      `verify dispute: finding ${options.findingIndex} does not exist in ` +
        `round ${options.roundNumber}. Its findings, by 0-based index:\n` +
        `${listing || "  (none)"}\n`,
    );
  }

  const row: Row = {
    round: options.roundNumber,
    finding_index: options.findingIndex,
    // The latest round at filing time: the first round recorded after this
    // presents the rebuttal, and later rounds treat the dispute as settled
    // by that round's findings instead of re-litigating it.
    filed_after_round: (rounds[rounds.length - 1] as Row)["round"],
    grounds: options.grounds.trim(),
    evidence_paths: cited,
    ...(options.judgmentRequested === true ? { judgment_requested: true } : {}),
    recorded_at: nowIso("microseconds"),
  };
  try {
    appendDispute(repoRoot, current, row);
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
    return refusedDispute(EXIT_STATE, `verify dispute: ${error.message}\n`);
  }
  writeOut(
    `verify dispute: recorded against round ${options.roundNumber} finding ` +
      `${options.findingIndex}. The next verification round presents the ` +
      "rebuttal beside the finding for UPHOLD-or-WITHDRAW.\n",
  );
  return { exit: EXIT_OK, refusal: "" };
}


/**
 * The providers the Auxiliary Reviewer may not draw from: the author's, and
 * every provider that has already reviewed a round.
 *
 * The rule is `selection.reviewerExclusions`, which is where each reviewing
 * role's definition lives; what this adds is the reading of the ledger that
 * the rule needs -- and it takes BOTH spellings, because archived rows are
 * not rewritten and a round recorded before the rename still names a
 * provider that must not review again.
 */
export function adjudicationExclusions(
  orchestrator: OrchestratorIdentity,
  rounds: readonly Row[],
): string[] {
  const reviewed = rounds
    .map((row) => row["reviewer_provider"] ?? row["verifier_provider"])
    .filter((provider) => Boolean(provider))
    .map((provider) => String(provider));
  return reviewerExclusions(
    ROLE_AUXILIARY_REVIEWER,
    orchestrator.effectiveProvider,
    reviewed,
  );
}

/**
 * Indices of the latest round's blocking findings that carry no recorded
 * dispute -- the machine path is not exhausted while any remain.
 */
export function undisputedBlockingIndices(
  latest: Row,
  disputes: readonly Row[],
): number[] {
  const disputed = new Set(
    disputes.map((row) => `${String(row["round"])}:${String(row["finding_index"])}`),
  );
  const findings = Array.isArray(latest["findings"])
    ? (latest["findings"] as Row[])
    : [];
  const indices: number[] = [];
  findings.forEach((finding, index) => {
    if (
      finding["blocking"] !== false &&
      !disputed.has(`${String(latest["round"])}:${index}`)
    ) {
      indices.push(index);
    }
  });
  return indices;
}

/**
 * Whether a blocking finding of `latest` is disputed that a judgment answers.
 * Work beyond the plan is not one: the author's rejection of it is a person's
 * to decide, from the card the next round writes.
 */
export function hasContestedFinding(latest: Row, disputes: readonly Row[]): boolean {
  const undisputed = undisputedBlockingIndices(latest, disputes);
  const findings = Array.isArray(latest["findings"]) ? (latest["findings"] as Row[]) : [];
  return findings.some(
    (finding, index) => finding["blocking"] !== false && !undisputed.includes(index) && !isBeyondPlan(finding),
  );
}

/**
 * The disputes over `latest` that the author asked to have judged before the
 * cap and that no judgment answers yet. A decline answers one too: the
 * person has said nobody judges it now. Work beyond the plan is never among
 * them, whatever the dispute asked: a person decides it, from its card.
 */
export function requestedUnjudged(
  latest: Row,
  disputes: readonly Row[],
  judgments: readonly Row[],
): Row[] {
  const round = Number(latest["round"]);
  const findings = Array.isArray(latest["findings"]) ? (latest["findings"] as Row[]) : [];
  const answered = new Set(
    judgments.filter((row) => Number(row["round"]) === round).map((row) => Number(row["finding_index"])),
  );
  return disputes.filter(
    (row) =>
      Number(row["round"]) === round &&
      row["judgment_requested"] === true &&
      !isBeyondPlan(findings[Number(row["finding_index"])]) &&
      !answered.has(Number(row["finding_index"])),
  );
}

/**
 * The cards open after a round: those open before it, and one for each owed,
 * less what the reply withdrew. A card the reviewer left out, or left partly
 * blank, is made from the finding's own words: silence never decides for the
 * person.
 */
export function cardsAfter(standing: readonly Row[], owed: readonly CardOwed[], reply: CardReply): Row[] {
  const withdrawn = (round: unknown, index: unknown): boolean =>
    reply.withdrawn.some((item) => item.round === Number(round) && item.findingIndex === Number(index));
  const written = owed
    .filter((item) => !withdrawn(item.round, item.findingIndex))
    .map((item): Row => {
      const words = reply.cards.find((card) => card.round === item.round && card.findingIndex === item.findingIndex);
      const description = String(item.finding["description"] ?? "").trim();
      const where = (words?.where ?? "").split(",").map((path) => path.replace(/[`*]/g, "").trim()).filter((path) => path !== "");
      return {
        round: item.round,
        finding_index: item.findingIndex,
        question: words?.question || `Should this stay, though the plan does not ask for it? ${description}`,
        plan: words?.plan ?? "",
        concern: words?.concern || String(item.finding["failureScenario"] || description),
        reason: String(item.dispute["grounds"]),
        where: where.length > 0 ? where : ((item.finding["evidencePaths"] as string[] | undefined) ?? []),
      };
    });
  return [...standing.filter((card) => !withdrawn(card["round"], card["finding_index"])), ...written];
}

/** The refusal an engine meets at a judgment before the cap: the permission is a person's. */
function judgmentIsAPersons(prefix: string): string {
  return (
    `${prefix}: refused -- a judgment before the round cap is a person's permission, never the ` +
    "engine's: the author asked for it, and only a person may agree. Report the step blocked and " +
    "say a person's judgment is owed.\n"
  );
}

/** The current tree and the delta since `latest` was reviewed, or the exit that says why not. */
function fixDelta(repoRoot: string, latest: Row, prefix: string): { tree: string; diff: string } | number {
  const tree = snapshotWorktreeTree(repoRoot);
  if (tree === null) {
    writeErr(`${prefix}: could not snapshot the working tree (failing closed).\n`);
    return EXIT_CALL_FAILED;
  }
  const diff = runGit(repoRoot, [
    "diff",
    "--no-color",
    String(latest["completion_tree"]),
    tree,
    "--",
    ...buildDiffPathspecs(),
  ]);
  if (diff.code !== 0) {
    writeErr(`${prefix}: fix-delta diff failed: ${diff.stderr}\n`);
    return EXIT_CALL_FAILED;
  }
  return { tree, diff: diff.stdout };
}

/** How the Auxiliary Reviewer is reached; the seam a test stands in for. */
export type AuxiliaryDispatch = typeof import("./rounds.ts").dispatchVerification;

/** The Auxiliary Reviewer's answer to `prompt`, or the exit that says why there is none. */
async function askAuxiliary(
  sessionsDir: string,
  prompt: string,
  excluded: readonly string[],
  current: number,
  repoRoot: string,
  options: { transport?: string | null; dispatch?: AuxiliaryDispatch | null },
): Promise<RouteResult | number> {
  const dispatch = options.dispatch ?? (await import("./rounds.ts")).dispatchVerification;
  let result: RouteResult;
  try {
    result = await dispatch(prompt, {
      excludeProviders: excluded,
      role: ROLE_AUXILIARY_REVIEWER,
      sessionNumber: current,
      transport: options.transport ?? null,
      repoRoot,
    });
  } catch (error) {
    if (error instanceof NoCandidateError) {
      const outside = Object.keys(loadConfig()["providers"] ?? {}).filter(
        (provider) => !excluded.includes(provider),
      );
      writeErr(
        "verify adjudicate: VERIFICATION UNAVAILABLE -- no eligible " +
          "adjudicator exists outside the excluded providers " +
          `(${prose(excluded)}): ${error.message}\n` +
          "No verdict was written; the close stays BLOCKED and the " +
          "session is UNRESOLVED — its disputed findings stand unjudged " +
          "and nothing lands but the record.\n" +
          "The one exit is a third vendor: `dabbler configure --auxiliary-model <id>` " +
          "for a model from " +
          (outside.length > 0 ? prose(outside) : "a vendor outside the exclusions") +
          (outside.length > 0
            ? `, or ${prose(outside.map((provider) => `\`dabbler auth set ${provider}\``))} ` +
              "where this machine holds no key for it"
            : "") +
          ", then re-run:\n" +
          `  dabbler verify adjudicate --sessions-dir ` +
          `${sessionsDir}\n` +
          "There is no verdict a person can type in its place.\n",
      );
      return EXIT_UNAVAILABLE;
    }
    if (error instanceof RouterError) {
      writeErr(
        `verify adjudicate: routed adjudication call failed: ${error.message}\n` +
          "Nothing was written. Retry once; if the second provider also " +
          "fails, escalate to the operator.\n",
      );
      return EXIT_CALL_FAILED;
    }
    throw error;
  }
  if (result.truncated) {
    writeErr(
      "verify adjudicate: the adjudicator response is truncated — " +
        "invalid evidence; nothing was written.\n",
    );
    return EXIT_UNAVAILABLE;
  }
  return result;
}

/** Whether the author's stored answer to `latest` still owes a fix; unreadable is owed, failing closed. */
async function fixOwed(repoRoot: string, current: number, latest: Row): Promise<boolean> {
  const { readDispositions } = await import("../driver.ts");
  try {
    const set = readDispositions(repoRoot, current);
    return set !== null && set.round === Number(latest["round"]) && set.dispositions.some((entry) => entry.action === "fix");
  } catch (error) {
    if (error instanceof LedgerError) return true;
    throw error;
  }
}

/** Who judged, as the terminal row and the session's record carry it. */
interface Judge {
  readonly row: Row;
  readonly summary: Record<string, unknown>;
  readonly said: string;
}

/**
 * The judgment that leaves nothing standing: every blocking finding of
 * `latest` OVERRULED, no fix owed, and nothing reviewable changed since that
 * round. Then the session is VERIFIED through
 * the same terminal `adjudication` row the cap writes; otherwise nothing is
 * written and the rounds carry on. True when it was written.
 */
async function settleWhenEveryFindingOverruled(
  sessionsDir: string,
  repoRoot: string,
  current: number,
  latest: Row,
  excluded: readonly string[],
  orchestratorProvider: string,
  judge: Judge,
): Promise<boolean> {
  const round = Number(latest["round"]);
  const judged = readJudgments(repoRoot, current).filter((row) => Number(row["round"]) === round);
  const overruled = new Set(
    judged.filter((row) => row["outcome"] === OUTCOME_OVERRULED).map((row) => Number(row["finding_index"])),
  );
  const findings = Array.isArray(latest["findings"]) ? (latest["findings"] as Row[]) : [];
  const blocking = findings.map((finding, index) => (finding["blocking"] !== false ? index : -1)).filter((index) => index >= 0);
  if (blocking.length === 0 || !blocking.every((index) => overruled.has(index))) return false;
  if (await fixOwed(repoRoot, current, latest)) return false;
  // A judgment answers the findings of the tree that round reviewed. Where a
  // reviewable file has changed since, no reviewer has read the change, so
  // the rounds carry on and the next one reads it.
  const delta = fixDelta(repoRoot, latest, "verify judgment");
  if (typeof delta === "number" || delta.diff.trim() !== "") return false;
  const tree = delta.tree;
  const outcomes = judged
    .filter((row) => blocking.includes(Number(row["finding_index"])))
    .map((row) => ({ finding_index: row["finding_index"], outcome: row["outcome"], reasons: row["reasons"] }));
  appendRound(repoRoot, current, {
    round: round + 1,
    type: "adjudication",
    verdict: VERDICT_VERIFIED,
    blocking: false,
    ...judge.row,
    orchestrator_provider: orchestratorProvider,
    findings: [],
    outcomes,
    excluded_providers: [...excluded],
    completion_tree: tree,
    previous_tree: latest["completion_tree"],
    recorded_at: nowIso("microseconds"),
  });
  recordSessionVerification(sessionsDir, current, VERDICT_VERIFIED, { rounds: round + 1, ...judge.summary });
  appendChangeLogBlock(
    sessionsDir,
    `## Session ${current} judgment before the cap — ${VERDICT_VERIFIED} (every disputed ` +
      `finding OVERRULED)\n\n` +
      `- Judged by: ${judge.said}\n` +
      outcomes.map((outcome) => `- Round ${round} finding ${String(outcome.finding_index)}: OVERRULED — ${String(outcome.reasons)}\n`).join(""),
  );
  return true;
}

/**
 * The Auxiliary Reviewer judges, before the cap, the disputes the author
 * asked to have judged. Run by a person -- running it is their permission --
 * and never by the engine. Each outcome is one row of `judgments.jsonl`, not
 * a round: UPHELD is owed as a fix, OVERRULED is settled for every later
 * round, and every blocking finding overruled with nothing to fix is VERIFIED.
 */
async function adjudicateBeforeCap(
  sessionsDir: string,
  repoRoot: string,
  current: number,
  orchestrator: OrchestratorIdentity,
  rounds: readonly Row[],
  latest: Row,
  cap: number,
  options: {
    transport?: string | null;
    engine?: boolean;
    dispatch?: AuxiliaryDispatch | null;
    only?: readonly number[] | null;
  },
): Promise<number> {
  const requested = requestedUnjudged(latest, readDisputes(repoRoot, current), readJudgments(repoRoot, current)).filter(
    (dispute) => options.only == null || options.only.includes(Number(dispute["finding_index"])),
  );
  if (requested.length === 0) {
    writeErr(
      "verify adjudicate: refused -- unmet precondition: the round " +
        `cap (${cap}) is not reached (recorded rounds: ${String(latest["round"])}), and the author ` +
        `asked for no dispute of round ${String(latest["round"])} to be judged now that is not judged ` +
        "already. Adjudication before the cap answers the author's request, and is not a " +
        "shortcut around remediation.\n",
    );
    return EXIT_STATE;
  }
  if (options.engine === true) {
    writeErr(judgmentIsAPersons("verify adjudicate"));
    return EXIT_USAGE;
  }
  const delta = fixDelta(repoRoot, latest, "verify adjudicate");
  if (typeof delta === "number") return delta;
  const findings = Array.isArray(latest["findings"]) ? (latest["findings"] as Row[]) : [];
  const disputed: DisputedFinding[] = requested.map((dispute) => ({
    round: Number(latest["round"]),
    index: Number(dispute["finding_index"]),
    finding: findings[Number(dispute["finding_index"])] as Row,
    dispute,
  }));
  const prompt = adjudicationPrompt(disputed, delta.diff, repoRoot);
  checkEvidenceCap(prompt);
  const excluded = adjudicationExclusions(orchestrator, rounds);
  const result = await askAuxiliary(sessionsDir, prompt, excluded, current, repoRoot, options);
  if (typeof result === "number") return result;

  const said = `${result.model_name} (${result.provider})`;
  const judged = parseAdjudicationResponse(result.content, disputed.length);
  disputed.forEach((entry, position) => {
    const outcome = judged[position] as { outcome: string; reasons: string };
    appendJudgment(repoRoot, current, {
      round: entry.round,
      finding_index: entry.index,
      outcome: outcome.outcome,
      reasons: outcome.reasons,
      judged_by: "auxiliary",
      by: `${result.model_name}/${result.provider}`,
      recorded_at: nowIso("microseconds"),
    });
  });
  const lines = disputed
    .map(
      (entry, position) =>
        `- Round ${entry.round} finding ${entry.index}: ${(judged[position] as { outcome: string }).outcome}` +
        ` — ${(judged[position] as { reasons: string }).reasons}`,
    )
    .join("\n");
  const verified = await settleWhenEveryFindingOverruled(
    sessionsDir,
    repoRoot,
    current,
    latest,
    excluded,
    orchestrator.effectiveProvider,
    {
      row: { reviewer_model: result.model_name, reviewer_provider: result.provider, transport: result.transport },
      summary: { verifierModel: result.model_name, verifierProvider: result.provider, transport: result.transport },
      said: `${said} over ${result.transport}`,
    },
  );
  writeOut(
    `verify adjudicate: the Auxiliary Reviewer, ${said}, judged ${disputed.length} disputed ` +
      `finding(s) before the cap:\n${lines}\n` +
      (verified
        ? `Every blocking finding of round ${String(latest["round"])} is overruled and nothing is owed: ` +
          `session ${current} is ${VERDICT_VERIFIED}.\n`
        : "A judgment is not a round. An upheld finding goes back to the author as a fix it may not " +
          "dispute again, an overruled one is closed to every later round, and the rounds carry on.\n"),
  );
  return EXIT_OK;
}

/**
 * A person judges, before the cap, one dispute the author asked to have
 * judged -- or declines to have any judged now. Refused to an engine: the
 * judgment is a person's, and the row names them.
 */
export async function runPersonJudgment(
  sessionsDir: string,
  options: {
    readonly finding: number | null;
    readonly outcome: typeof OUTCOME_UPHELD | typeof OUTCOME_OVERRULED | null;
    readonly reason: string | null;
    readonly engine: boolean;
  },
): Promise<number> {
  const prefix = "verify judge";
  if (options.engine) {
    writeErr(judgmentIsAPersons(prefix));
    return EXIT_USAGE;
  }
  const repoRoot = repoRootFor(sessionsDir);
  if (repoRoot === null) {
    writeErr(`${prefix}: not inside a git repository: ${sessionsDir}\n`);
    return EXIT_STATE;
  }
  const current = (readSessionState(sessionsDir) ?? {})["currentSession"] as number | null | undefined;
  if (current === null || current === undefined) {
    writeErr(`${prefix}: no session is in flight under ${sessionsDir}.\n`);
    return EXIT_STATE;
  }
  const rounds = readRounds(repoRoot, current);
  const latest = rounds.at(-1);
  const { effectiveCap } = await import("./rounds.ts");
  const cap = effectiveCap(repoRoot, current, verificationRoundCap(loadConfig()));
  if (latest === undefined || TERMINAL_ROW_TYPES.has(String(latest["type"])) || Number(latest["round"]) >= cap) {
    writeErr(
      `${prefix}: refused -- a judgment before the cap answers the author's request over a round below ` +
        `the cap (${cap}); ${latest === undefined ? "no round is recorded" : `the latest is round ${String(latest["round"])}`}. ` +
        "At the cap, the cap's own stop says the ways on.\n",
    );
    return EXIT_STATE;
  }
  const requested = requestedUnjudged(latest, readDisputes(repoRoot, current), readJudgments(repoRoot, current));
  const round = Number(latest["round"]);
  const { reviewerName } = await import("./personReview.ts");
  const who = reviewerName(repoRoot);
  if (who === null) {
    writeErr(`${prefix}: refused -- git knows no user.name here, and a judgment nobody signed is not one.\n`);
    return EXIT_STATE;
  }

  if (options.outcome === null) {
    if (requested.length === 0) {
      writeErr(`${prefix}: refused -- the author asked for no judgment of round ${round} that is still unanswered.\n`);
      return EXIT_STATE;
    }
    for (const dispute of requested) {
      appendJudgment(repoRoot, current, {
        round,
        finding_index: dispute["finding_index"],
        outcome: "DECLINED",
        judged_by: "person",
        by: who,
        recorded_at: nowIso("microseconds"),
      });
    }
    writeOut(
      `${prefix}: declined by ${who}. Nobody judges round ${round}'s dispute(s) now; the next round ` +
        "takes them up beside the reviewer's findings, as it always has.\n",
    );
    return EXIT_OK;
  }

  const finding = options.finding;
  const reason = (options.reason ?? "").trim();
  if (finding === null || reason === "") {
    writeErr(`${prefix}: --uphold or --overrule takes a finding's number, and --reason is required.\n`);
    return EXIT_USAGE;
  }
  if (!requested.some((dispute) => Number(dispute["finding_index"]) === finding)) {
    const open = requested.map((dispute) => String(dispute["finding_index"]));
    writeErr(
      `${prefix}: refused -- finding ${finding} of round ${round} is not one the author asked to have judged, ` +
        "or it is judged already; a finding is judged once. " +
        `Still to judge: ${open.length > 0 ? open.join(", ") : "none"}.\n`,
    );
    return EXIT_STATE;
  }
  appendJudgment(repoRoot, current, {
    round,
    finding_index: finding,
    outcome: options.outcome,
    reasons: reason,
    judged_by: "person",
    by: who,
    recorded_at: nowIso("microseconds"),
  });
  let excluded: string[] = [];
  let authorProvider = "unknown";
  try {
    const orchestrator = resolveSessionOrchestratorIdentity(sessionsDir, current);
    excluded = adjudicationExclusions(orchestrator, rounds);
    authorProvider = orchestrator.effectiveProvider;
  } catch (error) {
    if (!(error instanceof IdentityResolutionError)) throw error;
  }
  const verified =
    excluded.length > 0 &&
    (await settleWhenEveryFindingOverruled(sessionsDir, repoRoot, current, latest, excluded, authorProvider, {
      row: { reviewed_by: who },
      summary: { reviewedBy: who },
      said: who,
    }));
  const left = requested.length - 1;
  writeOut(
    `${prefix}: round ${round} finding ${finding} ${options.outcome} by ${who} — ${reason}\n` +
      (verified
        ? `Every blocking finding of round ${round} is overruled and nothing is owed: session ${current} is ${VERDICT_VERIFIED}.\n`
        : left > 0
          ? `${left} finding(s) the author asked about are still to judge, or to decline.\n`
          : options.outcome === OUTCOME_UPHELD
            ? "The finding goes back to the author as a fix it may not dispute again.\n"
            : "The finding is closed to every later round.\n"),
  );
  return EXIT_OK;
}

/**
 * Route the session's recorded disputes to a third provider for judgment.
 * Machine-checked preconditions, each refusal naming the unmet one; the
 * outcome is one terminal ledger row the existing `verification_clean` gate
 * already knows how to read. Below the cap it judges only the disputes the
 * author asked to have judged, and is a person's to run.
 */
export async function runAdjudication(
  sessionsDir: string,
  options: {
    maxRounds?: number | null;
    transport?: string | null;
    /** The caller is an engine: a judgment before the cap is refused it. */
    engine?: boolean;
    dispatch?: AuxiliaryDispatch | null;
    /** Below the cap, judge only these findings of the latest round: the rest wait for a person. */
    only?: readonly number[] | null;
  } = {},
): Promise<number> {

  const repoRoot = repoRootFor(sessionsDir);
  if (repoRoot === null) {
    writeErr(`verify adjudicate: not inside a git repository: ${sessionsDir}\n`);
    return EXIT_STATE;
  }
  const state = readSessionState(sessionsDir);
  const current = (state ?? {})["currentSession"] as number | null | undefined;
  if (current === null || current === undefined) {
    writeErr(`verify adjudicate: no session is in flight under ${sessionsDir}.\n`);
    return EXIT_STATE;
  }

  let orchestrator: OrchestratorIdentity;
  try {
    orchestrator = resolveSessionOrchestratorIdentity(sessionsDir, current);
  } catch (error) {
    if (!(error instanceof IdentityResolutionError)) throw error;
    writeErr(`verify adjudicate: ${error.message}\n`);
    return EXIT_STATE;
  }

  const config = loadConfig();
  const { effectiveCap } = await import("./rounds.ts");
  // A standing reopen grant is the cap in force, here as everywhere a round is counted.
  const cap = effectiveCap(repoRoot, current, options.maxRounds || verificationRoundCap(config));
  // Whether a person's permission is owed reads the session's own cap: a
  // --max-rounds typed on this call cannot lower it past an author's request.
  const sessionCap = effectiveCap(repoRoot, current, verificationRoundCap(config));
  const rounds = readRounds(repoRoot, current);
  if (rounds.some((row) => row["type"] === "adjudication")) {
    writeErr(
      "verify adjudicate: refused -- unmet precondition: session " +
        `${current} already carries its adjudication row. One ` +
        "adjudication per session, ever.\n",
    );
    return EXIT_STATE;
  }
  const terminal = rounds.find((row) => TERMINAL_ROW_TYPES.has(String(row["type"])));
  if (terminal !== undefined) {
    writeErr(
      `verify adjudicate: refused -- session ${current} already ` +
        `carries its terminal '${String(terminal["type"])}' row ` +
        `(${String(terminal["verdict"])}); there is nothing left to ` +
        "adjudicate. Close the session:\n" +
        `  dabbler session close --sessions-dir ` +
        `${sessionsDir}\n`,
    );
    return EXIT_STATE;
  }
  const latest = rounds.length > 0 ? (rounds[rounds.length - 1] as Row) : null;
  if (latest === null) {
    writeErr(
      "verify adjudicate: refused -- unmet precondition: the round " +
        `cap (${cap}) is not reached (recorded rounds: 0). ` +
        "Adjudication is the exit from a capped impasse, not a " +
        "shortcut around remediation.\n",
    );
    return EXIT_STATE;
  }
  if (options.engine === true && Number(latest["round"]) < sessionCap) {
    writeErr(judgmentIsAPersons("verify adjudicate"));
    return EXIT_USAGE;
  }
  if (Number(latest["round"]) < cap) {
    return adjudicateBeforeCap(sessionsDir, repoRoot, current, orchestrator, rounds, latest, cap, options);
  }
  if (!latest["blocking"]) {
    writeErr(
      "verify adjudicate: refused -- unmet precondition: the latest " +
        `round (${String(latest["round"])}) is not blocking; there is no ` +
        "impasse to adjudicate. Close the session.\n",
    );
    return EXIT_STATE;
  }

  const disputes = readDisputes(repoRoot, current);
  const byKey = new Map(
    disputes.map((row) => [
      `${String(row["round"])}:${String(row["finding_index"])}`,
      row,
    ]),
  );
  const findings = Array.isArray(latest["findings"])
    ? (latest["findings"] as Row[])
    : [];
  // Work beyond the plan goes to a card, never to this judgment.
  const owed = cardsOwed(rounds, disputes, readJudgments(repoRoot, current));
  const blockingIndices: number[] = [];
  findings.forEach((finding, index) => {
    if (finding["blocking"] !== false && !isBeyondPlan(finding)) blockingIndices.push(index);
  });
  const undisputed = undisputedBlockingIndices(latest, disputes);
  if (undisputed.length > 0) {
    writeErr(
      "verify adjudicate: refused -- unmet precondition: blocking " +
        `finding(s) ${undisputed.join(", ")} of round ${String(latest["round"])} ` +
        "carry no recorded dispute. Adjudication judges disputes; record one " +
        "per finding first:\n" +
        `  dabbler verify dispute --sessions-dir ` +
        `${sessionsDir} --round ${String(latest["round"])} --finding <F> ` +
        '--grounds "..." --evidence <path>\n',
    );
    return EXIT_STATE;
  }

  if (blockingIndices.length === 0) {
    writeErr(
      "verify adjudicate: refused -- there is nothing here to judge: every blocking finding of round " +
        `${String(latest["round"])} is work beyond the plan, which a person decides. The next round writes ` +
        "a card for each, at the cap too:\n" +
        `  dabbler verify --sessions-dir ${sessionsDir}\n`,
    );
    return EXIT_STATE;
  }

  const delta = fixDelta(repoRoot, latest, "verify adjudicate");
  if (typeof delta === "number") return delta;
  const currentTree = delta.tree;

  const disputed: DisputedFinding[] = blockingIndices.map((index) => ({
    round: Number(latest["round"]),
    index,
    finding: findings[index] as Row,
    dispute: byKey.get(`${String(latest["round"])}:${index}`) as Row,
  }));
  const prompt = adjudicationPrompt(disputed, delta.diff, repoRoot);
  checkEvidenceCap(prompt);

  const excluded = adjudicationExclusions(orchestrator, rounds);
  const result = await askAuxiliary(sessionsDir, prompt, excluded, current, repoRoot, options);
  if (typeof result === "number") return result;

  const roundNumber = Number(latest["round"]) + 1;
  const rawPath = saveRawOutput(repoRoot, current, roundNumber, result.content);

  const judged = parseAdjudicationResponse(result.content, disputed.length);
  const outcomes = disputed.map((entry, position) => ({
    finding_index: entry.index,
    outcome: (judged[position] as { outcome: string }).outcome,
    reasons: (judged[position] as { reasons: string }).reasons,
  }));
  const allOverruled = outcomes.every(
    (outcome) => outcome.outcome === OUTCOME_OVERRULED,
  );
  const verdict = allOverruled ? VERDICT_VERIFIED : VERDICT_ISSUES_FOUND;

  const row: Row = {
    round: roundNumber,
    type: "adjudication",
    verdict,
    blocking: !allOverruled,
    reviewer_model: result.model_name,
    reviewer_provider: result.provider,
    orchestrator_provider: orchestrator.effectiveProvider,
    findings: [],
    outcomes,
    excluded_providers: excluded,
    completion_tree: currentTree,
    previous_tree: latest["completion_tree"],
    recorded_at: nowIso("microseconds"),
    transport: result.transport,
    ...(owed.length > 0 ? { cards: cardsAfter(roundCards(rounds), owed, parseCards("")) } : {}),
  };
  appendRound(repoRoot, current, row);

  const outcomeLines = outcomes
    .map(
      (outcome) =>
        `- Dispute on round ${String(latest["round"])} finding ` +
        `${outcome.finding_index}: ${outcome.outcome}` +
        (outcome.reasons ? ` — ${outcome.reasons}` : ""),
    )
    .join("\n");
  if (!allOverruled) {
    const upheld = outcomes.filter(
      (outcome) => outcome.outcome !== OUTCOME_OVERRULED,
    ).length;
    writeOut(
      `verify adjudicate: ${verdict} — the adjudicator ` +
        `(${result.model_name}/${result.provider}) upheld ${upheld} of ` +
        `${outcomes.length} disputed finding(s); the session is ` +
        `UNRESOLVED and the close stays BLOCKED. Raw output: ` +
        `${rawPath}\n${outcomeLines}\n` +
        "Nothing lands but the record. The upheld finding(s) stand, " +
        "and no further verification round may open this session, so " +
        "remediation is a follow-up session's work — read this record " +
        "at the next planning session.\n",
    );
    return EXIT_BLOCKING;
  }

  recordSessionVerification(sessionsDir, current, verdict, {
    rounds: roundNumber,
    verifierModel: result.model_name,
    verifierProvider: result.provider,
    transport: result.transport,
  });
  appendChangeLogBlock(
    sessionsDir,
    `## Session ${current} adjudication — ${verdict} (every disputed ` +
      `finding OVERRULED)\n\n` +
      `- Adjudicator: ${result.model_name} (${result.provider}) over ` +
      `${result.transport}\n` +
      `- Excluded providers: ${excluded.join(", ")}\n` +
      `${outcomeLines}\n` +
      `- Raw round output: \`.dabbler/runs/s${current}/\`\n`,
  );
  writeOut(
    `verify adjudicate: ${verdict} — the adjudicator ` +
      `(${result.model_name}/${result.provider}) overruled every ` +
      `disputed finding; session ${current} is clear to close.\n` +
      `${outcomeLines}\n`,
  );
  return EXIT_OK;
}
