// The dispute channel, and the judgment that settles a dispute the reviewer
// does not accept.
//
// A contested finding has a channel: `verify dispute` records an
// evidence-backed rebuttal (never prose alone), and the next round presents
// it beside the finding it contests for UPHOLD-or-WITHDRAW -- so a scope
// dispute converges instead of being re-raised round after round.
//
// A dispute the reviewer keeps after that, or one the author asks to have
// judged, goes at once to the **Auxiliary Reviewer** -- the role whose own
// definition is *not the author and not the primary*. It judges each dispute
// (UPHOLD or OVERRULE; it may not raise new findings), and each outcome is one
// row of `judgments.jsonl`. Where nobody can judge one, a person decides it
// from a card, and nothing stops.

import { statSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";

import { writeErr, writeOut } from "../output.ts";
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
  appendDispute,
  appendJudgment,
  appendRound,
  readDisputes,
  readJudgments,
  readRounds,
  type Row,
} from "../ledger.ts";
import { readSessionState } from "../progress.ts";
import { pythonRepr } from "../pythonJson.ts";
import { NoCandidateError, RouterError, prose, type RouteResult } from "../route.ts";
import { ROLE_AUXILIARY_REVIEWER, reviewerExclusions } from "../selection.ts";
import {
  OUTCOME_OVERRULED,
  OUTCOME_UPHELD,
  VERDICT_VERIFIED,
  isBeyondPlan,
  parseAdjudicationResponse,
  type CardReply,
} from "../verdict.ts";
import { appendChangeLogBlock, recordSessionVerification } from "../writers.ts";
import {
  EXIT_CALL_FAILED,
  EXIT_OK,
  EXIT_STATE,
  EXIT_UNAVAILABLE,
  EXIT_USAGE,
} from "./errors.ts";
import {
  DISPUTE_EVIDENCE_INLINE_CAP,
  adjudicationPrompt,
  sliceCodePoints,
  splitEvidenceRange,
  type CardOwed,
  type DisputedFinding,
} from "./prompts.ts";
import { underRule } from "../rules.ts";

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
      underRule(4, "verify dispute: refused -- a dispute is an argument from the " +
        "record, not a complaint; prose-only disputes are refused. Cite " +
        "at least one existing repo path with --evidence."),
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
        underRule(4, `verify dispute: refused -- evidence path ${pythonRepr(raw)} ` +
          `${reason}; a dispute cites the repo's own record.`),
      );
    }
    if (!suffix) {
      // A bare cite of an oversized file would silently drop its tail at
      // render time; refuse it now, naming the exit.
      const size = statSync(resolve(repoRoot, rel)).size;
      if (size > DISPUTE_EVIDENCE_INLINE_CAP) {
        return refused(
          underRule(4, `verify dispute: refused -- ${rel} is ${size} bytes, ` +
            "over the inline cap " +
            `(${DISPUTE_EVIDENCE_INLINE_CAP}); cite the relevant ` +
            `passage as ${rel}:START-END so it rides the prompt ` +
            "whole instead of being truncated."),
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
    /** The author asks for this dispute to be judged now. */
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
    return refusedDispute(EXIT_USAGE, underRule(4, "verify dispute: --grounds must be non-empty\n"));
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
 * The disputes over `latest` that are to be judged and that no judgment row
 * answers yet. Work beyond the plan is never among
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
        question:
          words?.question ||
          (isBeyondPlan(item.finding)
            ? `Should this stay, though the plan does not ask for it? ${description}`
            : `Should the work stay as it is, though the reviewer found this wrong with it? ${description}`),
        plan: words?.plan ?? "",
        concern: (words?.concern || String(item.finding["failureScenario"] || description)) + judgmentWords(item.judgment),
        reason: item.reason,
        where: where.length > 0 ? where : ((item.finding["evidencePaths"] as string[] | undefined) ?? []),
      };
    });
  return [...standing.filter((card) => !withdrawn(card["round"], card["finding_index"])), ...written];
}

/** What a card says of the judgment behind it; empty where there was none. */
function judgmentWords(judgment: Row | undefined): string {
  if (judgment === undefined) return "";
  const reasons = String(judgment["reasons"] ?? "").trim();
  return judgment["outcome"] === OUTCOME_UPHELD
    ? ` The author disputed this, and the Auxiliary Reviewer judged the finding right: ${reasons}`
    : ` The author disputed this, and nobody has judged the dispute: ${reasons}`;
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
      writeErr(
        "verify: no Auxiliary Reviewer can be reached outside the excluded providers " +
          `(${prose(excluded)}): ${error.message}\n`,
      );
      return EXIT_UNAVAILABLE;
    }
    if (error instanceof RouterError) {
      writeErr(`verify: the call to the Auxiliary Reviewer failed: ${error.message}\n`);
      return EXIT_CALL_FAILED;
    }
    throw error;
  }
  if (result.truncated) {
    writeErr("verify: the Auxiliary Reviewer's answer was cut off, so it judged nothing.\n");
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

/**
 * The judgment that leaves nothing standing: every blocking finding of
 * `latest` OVERRULED, no fix owed, and nothing reviewable changed since that
 * round. Then the session is VERIFIED through
 * an `adjudication` row; otherwise nothing is
 * written and the rounds carry on. True when it was written.
 */
async function settleWhenEveryFindingOverruled(
  sessionsDir: string,
  repoRoot: string,
  current: number,
  latest: Row,
  excluded: readonly string[],
  orchestratorProvider: string,
  judge: { readonly model: string; readonly provider: string; readonly transport: string },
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
    reviewer_model: judge.model,
    reviewer_provider: judge.provider,
    transport: judge.transport,
    orchestrator_provider: orchestratorProvider,
    findings: [],
    outcomes,
    excluded_providers: [...excluded],
    completion_tree: tree,
    previous_tree: latest["completion_tree"],
    recorded_at: nowIso("microseconds"),
  });
  recordSessionVerification(sessionsDir, current, VERDICT_VERIFIED, {
    rounds: round,
    verifierModel: judge.model,
    verifierProvider: judge.provider,
    transport: judge.transport,
  });
  appendChangeLogBlock(
    sessionsDir,
    `## Session ${current} judgment — ${VERDICT_VERIFIED} (every disputed ` +
      `finding OVERRULED)\n\n` +
      `- Judged by: ${judge.model} (${judge.provider}) over ${judge.transport}\n` +
      outcomes.map((outcome) => `- Round ${round} finding ${String(outcome.finding_index)}: OVERRULED — ${String(outcome.reasons)}\n`).join(""),
  );
  return true;
}

/**
 * The Auxiliary Reviewer judges the disputes of the latest round that are to
 * be judged. Each outcome is one row of `judgments.jsonl`, not a round: UPHELD
 * is owed as a fix, OVERRULED is settled for every later round, and every
 * blocking finding overruled with nothing to fix is VERIFIED. The driver is
 * the one caller, and an exit other than 0 judged nothing.
 */
export async function runAdjudication(
  sessionsDir: string,
  options: {
    transport?: string | null;
    dispatch?: AuxiliaryDispatch | null;
    /** Judge only these findings of the latest round. */
    only?: readonly number[] | null;
  } = {},
): Promise<number> {
  const repoRoot = repoRootFor(sessionsDir);
  const current = (readSessionState(sessionsDir) ?? {})["currentSession"] as number | null | undefined;
  if (repoRoot === null || current === null || current === undefined) {
    writeErr(`verify: no session is in flight under ${sessionsDir}, so there is no dispute to judge.\n`);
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
  const rounds = readRounds(repoRoot, current);
  const latest = rounds.at(-1);
  const requested =
    latest === undefined
      ? []
      : requestedUnjudged(latest, readDisputes(repoRoot, current), readJudgments(repoRoot, current)).filter(
          (dispute) => options.only == null || options.only.includes(Number(dispute["finding_index"])),
        );
  if (latest === undefined || requested.length === 0) {
    writeErr("verify: the latest round has no dispute that is still to be judged.\n");
    return EXIT_STATE;
  }
  const delta = fixDelta(repoRoot, latest, "verify");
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
  const result = await askAuxiliary(prompt, excluded, current, repoRoot, options);
  if (typeof result === "number") return result;

  const judged = parseAdjudicationResponse(result.content, disputed.length);
  const said = disputed.map((entry, position) => {
    const { outcome, reasons } = judged[position] as { outcome: string; reasons: string };
    appendJudgment(repoRoot, current, {
      round: entry.round,
      finding_index: entry.index,
      outcome,
      reasons,
      judged_by: "auxiliary",
      by: `${result.model_name}/${result.provider}`,
      recorded_at: nowIso("microseconds"),
    });
    return `- Round ${entry.round} finding ${entry.index}: ${outcome} — ${reasons}\n`;
  });
  const verified = await settleWhenEveryFindingOverruled(
    sessionsDir,
    repoRoot,
    current,
    latest,
    excluded,
    orchestrator.effectiveProvider,
    { model: result.model_name, provider: result.provider, transport: result.transport },
  );
  writeOut(
    `verify: the Auxiliary Reviewer, ${result.model_name} (${result.provider}), judged ${disputed.length} ` +
      `disputed finding(s):\n${said.join("")}` +
      (verified
        ? `Every blocking finding of round ${String(latest["round"])} is overruled and nothing is owed: ` +
          `session ${current} is ${VERDICT_VERIFIED}.\n`
        : ""),
  );
  return EXIT_OK;
}
