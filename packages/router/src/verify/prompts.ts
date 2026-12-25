// Everything a round or an adjudication SAYS, assembled here and nowhere
// else.
//
// A verifier reads prose, and the prose is the product: the prior-round
// block, the disputed finding with its rebuttal, the cited passage from the
// repository's own record, the task block a round opens with, and the
// adjudicator's brief. None of it decides anything -- the decisions are in
// `rounds`, `disputes` and `steps` -- which is exactly why it is separable,
// and why every string here is compared byte for byte against its Python
// twin.

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parse as parseYaml } from "yaml";

import { briefing, type AgencyGrant } from "../agency.ts";
import { readAmendments, readDriverEvents, readWorkPlan } from "../driver.ts";
import { sessionStartCommit, startPlanText } from "../approvedPlan.ts";
import { type SelectionConfig, namesATest, selectTests } from "../checks.ts";
import { PROJECT_CONFIG_FILENAME } from "../config.ts";
import { SESSION_PLAN_FILENAME, planSection, repoRootFromSessionsDir, runGit } from "../evidence.ts";
import { repoRelativePath } from "../journal.ts";
import { runInWords } from "../testEvidence.ts";
import { type ContractReading, type ControlFact, compareContracts, isContractFile, readContract } from "../facts.ts";
import type { DriverEvent } from "../generated/index.ts";
import type { Row } from "../ledger.ts";
import { dumps } from "../pythonJson.ts";
import { SolutionDepsError, buildFilesIn, readBuildFile } from "../solutionDeps.ts";
import { findingResponse } from "../transcript.ts";
import { roundCards } from "../land.ts";
import { isBeyondPlan } from "../verdict.ts";
import { amendmentEntries, amendmentLine, decisionEntries } from "../writers.ts";

/**
 * The session's section as committed at its start commit, which is what the
 * session is held to. Where the working tree's section differs, both are
 * shown, each named, and the reviewer is told the later text relaxes
 * nothing and that a person's judgment settles a finding about the change.
 * The tree's text alone where the start commit has no plan.
 */
export function specExcerpt(sessionsDir: string, sessionNumber: number, repoRoot: string | null = null): string {
  let tree: string | null;
  try {
    tree = readFileSync(join(sessionsDir, SESSION_PLAN_FILENAME), "utf8");
  } catch {
    tree = null;
  }
  const start = startPlanText(repoRoot ?? repoRootFromSessionsDir(sessionsDir), sessionsDir, sessionNumber);
  const none = `(the session plan has no section for session ${sessionNumber})`;
  if (start === null) {
    if (tree === null) return "(session plan unavailable)";
    return planSection(tree, sessionNumber) ?? none;
  }
  const held = planSection(start, sessionNumber);
  const now = tree === null ? null : planSection(tree, sessionNumber);
  if (held === now) return held ?? none;
  return [
    "As committed at the session's start -- the text this session is held to:",
    "",
    held ?? none,
    "",
    "As the section reads in the working tree now:",
    "",
    now ?? "(the working tree's session plan has no section for this session)",
    "",
    "A difference relaxes nothing by being there: where the text now removes or weakens something " +
      "the text at the start asked for, report that as a finding. A person's judgment on that finding " +
      "-- given with `dabbler verify judge`, or at an adjudication a person called -- is what settles " +
      "it: its acceptance criterion asks for that judgment or for the work, and for nothing that does " +
      "not exist.",
  ].join("\n");
}

export const DISPUTE_EVIDENCE_INLINE_CAP = 16 * 1024;

const EVIDENCE_RANGE = /^(.*?):(\d+)(?:-(\d+))?$/;

export interface EvidenceRange {
  readonly path: string;
  readonly start: number | null;
  readonly end: number | null;
}

/**
 * `(path, start, end)` from `path[:START[-END]]`; a bare path is
 * `(path, null, null)`. The range is how a citation stays *relevant* inside
 * a large file instead of hoping the passage lands in a prefix.
 */
export function splitEvidenceRange(token: string): EvidenceRange {
  const match = EVIDENCE_RANGE.exec(token);
  if (!match) return { path: token, start: null, end: null };
  const start = Number.parseInt(match[2] as string, 10);
  const end = match[3] ? Number.parseInt(match[3], 10) : start;
  return { path: match[1] as string, start, end };
}

/**
 * The cited content, fenced -- a rebuttal argues from the record, so the
 * record rides along. A line-range cite renders exactly that passage; a
 * whole-file cite is capped, and the truncation names the range syntax
 * instead of silently dropping the tail. A path missing at render time is
 * said so, never silently dropped.
 */
export function citedEvidenceLines(
  repoRoot: string | null,
  cite: string,
): string[] {
  const { path: relPath, start, end } = splitEvidenceRange(cite);
  const full = join(repoRoot ?? "", ...relPath.split("/"));
  let raw: Buffer;
  try {
    raw = readFileSync(full);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") {
      return [`  - Cited evidence \`${cite}\`: (missing at render time)`];
    }
    return [`  - Cited evidence \`${cite}\`: (unreadable as UTF-8)`];
  }
  let text = raw.toString("utf8");
  // Node substitutes U+FFFD where Python's decode raises; a file that does
  // not round-trip was not UTF-8, and the message says so as Python's does.
  if (!Buffer.from(text, "utf8").equals(raw)) {
    return [`  - Cited evidence \`${cite}\`: (unreadable as UTF-8)`];
  }
  if (start !== null && end !== null) {
    const allLines = splitLines(text);
    const excerpt = allLines.slice(start - 1, end).join("\n");
    if (excerpt === "") {
      return [
        `  - Cited evidence \`${cite}\`: (the file has only ` +
          `${allLines.length} line(s); the cited range is empty)`,
      ];
    }
    const label = `\`${relPath}\` lines ${start}-${Math.min(end, allLines.length)}`;
    return [`  - Cited evidence ${label}:`, "", "```", excerpt, "```", ""];
  }
  if ([...text].length > DISPUTE_EVIDENCE_INLINE_CAP) {
    text =
      [...text].slice(0, DISPUTE_EVIDENCE_INLINE_CAP).join("") +
      "\n... (truncated at the inline cap; cite " +
      `\`${relPath}:START-END\` to include a later passage)`;
  }
  return [`  - Cited evidence \`${relPath}\`:`, "", "```", text, "```", ""];
}

/**
 * The line terminators Python's `str.splitlines` recognises beyond `\n`,
 * `\r` and `\r\n`: file/group/record separators, NEL, and the two Unicode
 * separators. Built from code points rather than written as escapes so the
 * set is legible as a list and this file carries no control bytes of its own.
 */
const EXTRA_LINE_TERMINATORS = [
  0x0b, 0x0c, 0x1c, 0x1d, 0x1e, 0x85, 0x2028, 0x2029,
].map((point) => String.fromCharCode(point));

const LINE_BOUNDARY = new RegExp(
  `\\r\\n|[\\n\\r${EXTRA_LINE_TERMINATORS.join("")}]`,
);

/**
 * Python's `str.splitlines`, which splits on more than `\n` and drops a
 * single trailing terminator. A line-range cite is numbered by it, so a
 * naive `split("\n")` would number a CRLF file's passages differently.
 */
export function splitLines(text: string): string[] {
  if (text === "") return [];
  const lines = text.split(LINE_BOUNDARY);
  if (lines[lines.length - 1] === "") lines.pop();
  return lines;
}


export interface DisputeSplit {
  /** Keyed `"<round>:<findingIndex>"`. */
  readonly pending: Map<string, Row>;
  readonly settled: Map<string, number>;
  /** Disputes a judgment before the cap decided -- UPHELD or OVERRULED -- by their judgment row. */
  readonly judged: Map<string, Row>;
}

function disputeKey(round: unknown, findingIndex: unknown): string {
  return `${String(round)}:${String(findingIndex)}`;
}

/**
 * `(pending, settledRoundByKey)`: a dispute is PENDING until a round
 * recorded after its filing has presented it; that round's own findings then
 * carry the outcome (re-raised = upheld, absent = withdrawn), so
 * re-presenting the rebuttal would re-litigate a settled point -- the loop
 * this channel exists to end.
 *
 * A dispute a judgment decided is neither: the judgment is the answer, and
 * no round re-weighs it. A DECLINED request decided nothing, so its dispute
 * goes before the next round as any other does.
 */
export function splitDisputes(
  rounds: readonly Row[],
  disputes: readonly Row[] | null,
  judgments: readonly Row[] = [],
): DisputeSplit {
  const pending = new Map<string, Row>();
  const settled = new Map<string, number>();
  const judged = new Map<string, Row>();
  for (const judgment of judgments) {
    if (judgment["outcome"] === "UPHELD" || judgment["outcome"] === "OVERRULED") {
      judged.set(disputeKey(judgment["round"], judgment["finding_index"]), judgment);
    }
  }
  for (const dispute of disputes ?? []) {
    const key = disputeKey(dispute["round"], dispute["finding_index"]);
    if (judged.has(key)) continue;
    const later = rounds
      .filter((row) => Number(row["round"]) > Number(dispute["filed_after_round"]))
      .map((row) => Number(row["round"]));
    if (later.length > 0) {
      settled.set(key, Math.min(...later));
    } else {
      pending.set(key, dispute);
    }
  }
  return { pending, settled, judged };
}

/**
 * How a round re-raises a finding a judgment upheld and the fix did not
 * resolve. The reviewer, who is the one that knows it is the same finding,
 * marks it; the author's answer to a marked finding may only be a fix.
 */
export const UPHELD_MARKER = "[UPHELD]";

export interface UpholdingRecord {
  readonly round: number;
  readonly findingIndex: number;
}

/** The mark that re-raises one upheld finding, naming it so the record can be checked. */
export function upheldMark(record: UpholdingRecord): string {
  return `[UPHELD round ${record.round}, finding ${record.findingIndex}]`;
}

/**
 * The upheld finding a round's finding says it re-raises, or null. The mark
 * is the reviewer's label: a bare `[UPHELD]` names nothing the record can
 * back, so it re-raises nothing.
 */
export function reraisesUpheld(finding: Row): UpholdingRecord | null {
  const mark = /^[\s*_#>-]*\[UPHELD\s+round\s+(\d+),\s*finding\s+(\d+)\]/i.exec(String(finding["description"] ?? ""));
  return mark === null ? null : { round: Number(mark[1]), findingIndex: Number(mark[2]) };
}

/**
 * Every finding of this session the record says was upheld: by a judgment
 * before the cap, or on an adjudication row. The `[UPHELD]` prefix means
 * something only where one of these stands behind it.
 */
export function upholdingRecords(rounds: readonly Row[], judgments: readonly Row[]): UpholdingRecord[] {
  const judged = judgments
    .filter((row) => row["outcome"] === "UPHELD")
    .map((row) => ({ round: Number(row["round"]), findingIndex: Number(row["finding_index"]) }));
  // An adjudication row is recorded as the round after the one it judged.
  const adjudicated = rounds
    .filter((row) => row["type"] === "adjudication" && Array.isArray(row["outcomes"]))
    .flatMap((row) =>
      (row["outcomes"] as Row[])
        .filter((outcome) => outcome["outcome"] === "UPHELD")
        .map((outcome) => ({ round: Number(row["round"]) - 1, findingIndex: Number(outcome["finding_index"]) })),
    );
  return [...judged, ...adjudicated];
}

/** Work beyond the plan the author wants to keep, which the next reply answers with a card. */
export interface CardOwed {
  readonly round: number;
  readonly findingIndex: number;
  readonly finding: Row;
  readonly dispute: Row;
}

/** The rejected findings of work beyond the plan that no round has yet been shown the rejection of. */
export function cardsOwed(rounds: readonly Row[], disputes: readonly Row[], judgments: readonly Row[] = []): CardOwed[] {
  return [...splitDisputes(rounds, disputes, judgments).pending.values()].flatMap((dispute) => {
    const round = Number(dispute["round"]);
    const findingIndex = Number(dispute["finding_index"]);
    const finding = findingsOf(rounds.find((row) => Number(row["round"]) === round) ?? {})[findingIndex];
    return finding !== undefined && finding["blocking"] !== false && isBeyondPlan(finding)
      ? [{ round, findingIndex, finding, dispute }]
      : [];
  });
}

/** Who gave a judgment, as a round is told it. */
function judgeOf(judgment: Row): string {
  return judgment["judged_by"] === "person"
    ? `a person, ${String(judgment["by"])}`
    : `the Auxiliary Reviewer, ${String(judgment["by"])}`;
}

function findingsOf(row: Row): Row[] {
  const findings = row["findings"];
  return Array.isArray(findings) ? (findings as Row[]) : [];
}

/**
 * Prior rounds' findings, each with what the author answered to it and any
 * judgment, and each closed by its own acceptance criterion: the
 * round answers whether that criterion now passes, and a harder case of the
 * same thing is a new finding that must clear the "so what?" test by itself,
 * rather than the old one re-raised with a stricter bar. A new finding may
 * concern any of the change, because a round is shown all of it. A disputed finding carries the orchestrator's
 * rebuttal beside it exactly once, so a scope dispute converges instead of
 * being re-raised forever.
 */
export function priorFindingsBlock(
  rounds: readonly Row[],
  disputes: readonly Row[] | null = null,
  repoRoot: string | null = null,
  judgments: readonly Row[] = [],
  events: readonly DriverEvent[] = [],
): string {
  if (rounds.length === 0) return "";
  const { pending, settled, judged } = splitDisputes(rounds, disputes ?? [], judgments);
  const toCard = new Set(cardsOwed(rounds, disputes ?? [], judgments).map((owed) => disputeKey(owed.round, owed.findingIndex)));
  const carded = new Set(roundCards(rounds).map((card) => disputeKey(card["round"], card["finding_index"])));
  const lines: string[] = [
    "#### Prior-round findings (auto-assembled from the run ledger)",
    "",
    "Findings from this session's prior verification rounds, each with what the " +
      "author answered and any judgment. Look at these first, then judge the whole " +
      "change. For each one, say whether it is answered: answer whether the " +
      "acceptance criterion written then now passes, and where it passes, the " +
      "finding is resolved.",
    "",
    "A harder case of the same thing is a NEW finding, not a re-raised one: " +
      "it states its own violation of the session plan, its own impact and its " +
      "own evidence, and blocks only if it clears the \"so what?\" test by " +
      "itself. A defect the first criterion was too weak to reach may be raised " +
      "that way. Any other new finding may concern any part of the change, and " +
      "meets the same test.",
    "",
    "Where the remediation did exactly what a prior round DEMANDED and that is " +
      "what created the defect you are about to raise, say so instead — name the " +
      "round and what it demanded — rather than raising the consequence as a " +
      "fresh finding: two rounds each right on their own terms and mutually " +
      "exclusive leave the session with no way forward.",
    "",
  ];
  if (carded.size > 0) {
    lines.splice(
      2,
      0,
      "A finding marked WITH A PERSON is on a card you have already written: a person " +
        "decides it when the session ends. Do not raise it again in any form. Only where the " +
        "work it is about is no longer in the change, say so with a line of its own, " +
        "`Withdrawn (round R, finding I)`.",
      "",
    );
  }
  if (toCard.size > 0) {
    lines.splice(
      2,
      0,
      "A finding marked CARD OWED is of work beyond the plan, and the author wants to keep " +
        "that work. A person decides it, not you and not the author. Read the author's reason, " +
        "then answer it in one of two ways, and never as an Issue. Where the reason persuades " +
        "you that the plan does ask for the work or needs it, withdraw the finding with a line " +
        "of its own: `Withdrawn (round R, finding I)`. Otherwise write its card, for a person " +
        "who has read neither the change nor this review:",
      "",
      "Card (round R, finding I)",
      "- Question: <the one thing the person decides, as a question in one plain sentence>",
      "- Plan: <the sentence of the plan it turns on, quoted>",
      "- Concern: <why you would not keep the work, in two sentences>",
      "- Where: <the changed lines, as path:START-END, comma-separated>",
      "",
      "A card is not an Issue and does not change your verdict: a change with nothing wrong but " +
        "what is on cards is VERIFIED.",
      "",
    );
  }
  if (pending.size > toCard.size) {
    lines.splice(
      2,
      0,
      "A finding marked DISPUTED carries the orchestrator's rebuttal " +
        "and its cited evidence directly beside it. Do not simply " +
        "re-raise a disputed finding: engage the rebuttal — UPHOLD the " +
        "finding with reasons that address the cited evidence, or " +
        "WITHDRAW it. A withdrawn finding no longer counts as " +
        "unresolved. A finding you UPHOLD is raised again with a description " +
        "that begins with the mark shown beside it, `[KEPT round R, finding I]`, " +
        "naming the finding it keeps, so whoever reads it next sees which one it is.",
      "",
    );
  }
  const upheld = upholdingRecords(rounds, judgments);
  if (upheld.length > 0) {
    const named = upheld.map((record) => `round ${record.round}, finding ${record.findingIndex}`).join("; ");
    lines.splice(
      2,
      0,
      `A judgment upheld ${named} (findings counted from 0 within their round): each ` +
        "was judged right and was owed as a fix. Say whether the fix resolves it, and " +
        "if it does not, RE-RAISE it with a description that begins with its own mark, " +
        `${upheld.map(upheldMark).join(" or ")} -- it stays owed as a fix, and the ` +
        `author may not dispute it again. Begin no other finding with ${UPHELD_MARKER} ` +
        "or any such mark.",
      "",
    );
  }
  if ([...judged.values()].some((judgment) => judgment["outcome"] === "OVERRULED")) {
    lines.splice(
      2,
      0,
      "A finding marked OVERRULED was disputed by the author and judged wrong " +
        "before the round cap: it is settled, and you may not raise it again in " +
        "any form.",
      "",
    );
  }
  for (const row of rounds) {
    const findings = findingsOf(row);
    lines.push(
      `**Round ${String(row["round"])}** — ${String(row["verdict"])}, ` +
        `${findings.length} finding(s)`,
    );
    findings.forEach((finding, index) => {
      const severity = finding["severity"] ?? "major";
      const description = sliceCodePoints(String(finding["description"] ?? ""), 700);
      const key = disputeKey(row["round"], index);
      const dispute = pending.get(key);
      const judgment = judged.get(key);
      const marker = toCard.has(key)
        ? " [CARD OWED]"
        : dispute ? " [DISPUTED]" : carded.has(key) ? " [WITH A PERSON]" : judgment ? ` [${String(judgment["outcome"])}]` : "";
      lines.push(`- [${String(severity)}]${marker} ${description}`);
      const scenario = finding["failureScenario"];
      if (scenario) {
        lines.push(`  - Failure scenario: ${sliceCodePoints(String(scenario), 300)}`);
      }
      const criterion = finding["acceptanceCriterion"];
      if (criterion) {
        lines.push(`  - Acceptance criterion: ${sliceCodePoints(String(criterion), 300)}`);
      }
      if (!dispute && events.length > 0) {
        lines.push(`  - Author's answer: ${findingResponse(Number(row["round"]), index, events, rounds)}`);
      }
      if (dispute) {
        lines.push(
          "  - Orchestrator's rebuttal (grounds): " + String(dispute["grounds"]),
          toCard.has(key)
            ? `  - (answer it with \`Card (round ${String(row["round"])}, finding ${index})\` or \`Withdrawn (round ${String(row["round"])}, finding ${index})\`)`
            : `  - (if you uphold it, begin it [KEPT round ${String(row["round"])}, finding ${index}])`,
        );
        for (const cite of (dispute["evidence_paths"] as string[]) ?? []) {
          lines.push(...citedEvidenceLines(repoRoot, cite));
        }
      } else if (judgment) {
        lines.push(
          judgment["outcome"] === "OVERRULED"
            ? `  - (judged before the cap and OVERRULED by ${judgeOf(judgment)}: ` +
                `${String(judgment["reasons"])} — settled; do not raise it again)`
            : `  - (judged before the cap and UPHELD by ${judgeOf(judgment)}: ` +
                `${String(judgment["reasons"])} — owed as a fix; say whether the fix resolves it, ` +
                `and re-raise it beginning ${upheldMark({ round: Number(row["round"]), findingIndex: index })} if it does not)`,
        );
      } else if (settled.has(key) && !carded.has(key)) {
        lines.push(
          `  - (disputed; the rebuttal was presented in round ` +
            `${String(settled.get(key))} and is settled by that round's ` +
            "findings — do not re-adjudicate it here)",
        );
      }
    });
    lines.push("");
  }
  return lines.join("\n");
}

/** Python slices a str by code point; `String.slice` counts UTF-16 units. */
export function sliceCodePoints(text: string, limit: number): string {
  const points = [...text];
  return points.length <= limit ? text : points.slice(0, limit).join("");
}

/**
 * The accepted work plan's task, after the session plan's excerpt. Only the
 * task: a session's non-goals are its section of the session plan's, which
 * a person approved, and a list the author wrote -- an older plan may still
 * carry one -- is not shown, because the reviewer is held to the person's
 * plan. A session with no plan on its record -- a typed session -- adds
 * nothing, and so does one whose plan cannot be read: the round is the
 * reviewer's, not the record's.
 */
export function workPlanBlock(repoRoot: string | null, sessionNumber: number): string {
  if (repoRoot === null) return "";
  let plan;
  try {
    plan = readWorkPlan(repoRoot, sessionNumber);
  } catch {
    return "";
  }
  if (plan === null) return "";
  const task = ["#### The work plan the session was declared from", "", `Task: ${plan.task}`];
  // The author may replace the steps the session has not yet reported; the
  // round is shown the steps as they now stand and why, and the section of
  // the session plan is still the bar.
  const replacements = readAmendments(repoRoot, sessionNumber).filter((row) => row["remaining"] === true);
  if (replacements.length === 0) return task.join("\n");
  return [
    ...task,
    "",
    "The steps the session had not yet reported were replaced. The steps as amended:",
    ...plan.steps.map(
      (step) =>
        `- ${step.id}: ${step.ask}`,
    ),
    "",
    ...replacements.map((row) => `Replaced by ${String(row["by"])}: ${String(row["reason"])}`),
    "",
    "The session's section of the session plan above is unchanged and is still what the work is held to: " +
      "work it does not ask for is a finding, whatever the amended steps say.",
  ].join("\n");
}

/**
 * The root build files and ignore rules the framework wrote for the build in
 * this session, from its own `root-files` rows. They are in the diff, and
 * without this a reviewer reads a `.gitignore` the author never touched as
 * work outside the session.
 */
export function frameworkFilesBlock(repoRoot: string | null, sessionNumber: number): string {
  if (repoRoot === null) return "";
  const files = new Set<string>();
  for (const event of readDriverEvents(repoRoot, sessionNumber)) {
    if (event.event !== "root-files") continue;
    const wrote = event.fields["wrote"];
    if (Array.isArray(wrote)) for (const file of wrote) files.add(String(file));
  }
  if (files.size === 0) return "";
  return [
    "#### Files the framework wrote for the build",
    "",
    "The framework wrote or changed these in this session, for the build: " +
      "the root build files it lays out and the ignore rules for build output. Those writes are the " +
      "framework's and not the author's, and are not work outside the session. A change a step " +
      "made to the same file is still the author's and is reviewed as such.",
    ...[...files].sort().map((file) => `- ${file}`),
  ].join("\n");
}

/**
 * The decisions this session recorded, in the order they were recorded.
 *
 * Context the session itself wrote down, not findings and not a gate: a
 * decision taken between two rounds -- why a constraint gave way, which of
 * two readings was taken -- reached nothing, so the round after it met the
 * consequence with no account of it. Only THIS session's, because another
 * session's decisions are the repository's history and not this review's.
 */
export function decisionsBlock(sessionsDir: string, sessionNumber: number): string {
  let entries;
  try {
    entries = decisionEntries(sessionsDir, sessionNumber);
  } catch {
    return "";
  }
  if (entries.length === 0) return "";
  const lines = [
    "#### Decisions recorded during this session",
    "",
    "What the session decided while the work was being done, as it recorded it. This " +
      "is context, not findings: read it for why the work took the shape it did.",
  ];
  for (const entry of entries) {
    lines.push(
      "",
      `**${String(entry["decisionId"])} — ${String(entry["headline"])}**`,
      sliceCodePoints(String(entry["body"] ?? "").trim(), 1200),
    );
  }
  return lines.join("\n");
}

/**
 * For the round past the cap: where the findings of the round before it were
 * answered by changing the session plan and no other path they cited, the
 * plan change shown as one -- the section as it read when the findings were
 * made, as it reads now, and what was recorded for the session since. Empty
 * for any other answer.
 *
 * Without it, the reviewer of a plan-only answer saw the new plan as the plan,
 * and a finding ended by relabelling what it was measured against read as a
 * finding fixed.
 */
export function planChangeBlock(
  sessionsDir: string,
  sessionNumber: number,
  repoRoot: string,
  previous: Row,
  changed: readonly string[],
): string {
  const planPath = repoRelativePath(repoRoot, join(sessionsDir, SESSION_PLAN_FILENAME));
  const paths = changed.map((path) => path.replace(/\\/g, "/"));
  if (!paths.includes(planPath)) return "";
  const findings = (Array.isArray(previous["findings"]) ? (previous["findings"] as Row[]) : []).filter(
    (finding) => finding["blocking"] !== false,
  );
  // Finding by finding: one answered in its own cited code is a fix, and
  // does not hide another that only the plan change answers.
  const planOnly = findings.filter((finding) => {
    const cited = (Array.isArray(finding["evidencePaths"]) ? (finding["evidencePaths"] as string[]) : [])
      .map((path) => String(path).replace(/\\/g, "/").replace(/\/+$/, ""))
      .filter((path) => path !== "" && path !== planPath);
    return !paths.some(
      (path) => path !== planPath && cited.some((site) => path === site || path.startsWith(`${site}/`)),
    );
  });
  if (planOnly.length === 0) return "";

  const shown = runGit(repoRoot, ["show", `${String(previous["completion_tree"])}:${planPath}`]);
  const before = shown.code === 0 ? planSection(shown.stdout, sessionNumber) : null;
  let now: string | null;
  try {
    now = planSection(readFileSync(join(sessionsDir, SESSION_PLAN_FILENAME), "utf8"), sessionNumber);
  } catch {
    now = null;
  }
  const since = Date.parse(String(previous["recorded_at"] ?? ""));
  const after = (stamp: unknown): boolean => Number.isNaN(since) || Date.parse(String(stamp ?? "")) > since;
  const records = [
    ...decisionEntries(sessionsDir, sessionNumber)
      .filter((entry) => after(entry["recordedAt"]))
      .map((entry) => `- ${String(entry["decisionId"])} -- ${String(entry["headline"])}: ${sliceCodePoints(String(entry["body"] ?? "").trim(), 800)}`),
    ...amendmentEntries(sessionsDir, sessionNumber)
      .filter((entry) => after(entry["dateTime"]))
      .map((entry) => `- ${amendmentLine(entry)}`),
  ];
  return [
    "#### The findings were answered by changing the plan",
    "",
    `The fix since round ${String(previous["round"])} changes ${planPath}, and for the finding(s) below no ` +
      "other path each one cited: the work was not changed to meet them, the plan the work is measured " +
      "against was. Judge the work against the plan as amended, and for each of these findings say whether " +
      "the amendment answers it -- a plan narrowed so a finding no longer applies is a decision about " +
      "scope, not a fix, and is answered only where the record below shows it was decided.",
    "",
    ...planOnly.map((finding) => `- ${sliceCodePoints(String(finding["description"] ?? "").split("\n")[0] ?? "", 300)}`),
    "",
    `The section when round ${String(previous["round"])} made its findings:`,
    "",
    before ?? "(the plan at that round could not be read)",
    "",
    "The section now:",
    "",
    now ?? "(the session plan has no section for this session now)",
    "",
    "Recorded for this session since that round:",
    ...(records.length > 0 ? records : ["(nothing: no decision or amendment records the change)"]),
  ].join("\n");
}

/** Build files that set a target for every project under them, so one added or deleted moves it. */
const SHARED_TARGET_FILE = /(^|\/)(directory\.build\.props|global\.json)$/i;

/** The `testing` block of a `dabbler.yaml`, as comparable text; empty where there is none to read. */
function testSettings(text: string | null): string {
  try {
    const parsed: unknown = parseYaml(text ?? "");
    return JSON.stringify((parsed as Row | null)?.["testing"] ?? null);
  } catch {
    return "(does not parse)";
  }
}

/**
 * What the reviewer is warned of, at most five lines, each only where it
 * applies. A line refuses nothing and the author is not asked to answer it:
 * it matters where the reviewer makes a finding of it. Five is the cap, so a
 * new warning replaces one of these.
 */
export function reviewerWarnings(
  repoRoot: string,
  sessionsDir: string,
  sessionNumber: number,
  changed: readonly string[],
  selection: SelectionConfig,
): string[] {
  const start = sessionStartCommit(sessionsDir, sessionNumber);
  const before = (path: string): string | null => {
    const shown = runGit(repoRoot, ["show", `${start}:${path}`]);
    return shown.code === 0 ? shown.stdout : null;
  };
  const now = (path: string): string | null => {
    try {
      return readFileSync(join(repoRoot, path), "utf8");
    } catch {
      return null;
    }
  };
  const warnings: string[] = [];

  const tests = changed.filter((path) => namesATest(path, selection));
  if (
    changed.includes(PROJECT_CONFIG_FILENAME) &&
    testSettings(before(PROJECT_CONFIG_FILENAME)) !== testSettings(now(PROJECT_CONFIG_FILENAME))
  ) {
    tests.push(`${PROJECT_CONFIG_FILENAME} (the test settings)`);
  }
  if (tests.length > 0) warnings.push(`Test files or test settings changed: ${tests.join(", ")}.`);

  const untested = selectTests(repoRoot, changed, selection).unknownPaths;
  if (untested.length > 0) warnings.push(`Code files changed that no test is named after: ${untested.join(", ")}.`);

  const planAtStart = startPlanText(repoRoot, sessionsDir, sessionNumber);
  const planNow = now(repoRelativePath(repoRoot, join(sessionsDir, SESSION_PLAN_FILENAME)));
  if (
    planAtStart !== null &&
    planSection(planAtStart, sessionNumber) !== (planNow === null ? null : planSection(planNow, sessionNumber))
  ) {
    warnings.push("The plan section for this session changed during the session; both texts are above.");
  }

  const targets = changed
    .filter((path) => isContractFile(path) && !/(^|\/)packages\.config$/i.test(path))
    .flatMap((path) => {
      const was = before(path);
      const is = now(path);
      // A project added or removed is not a project that builds for something else.
      if ((was === null || is === null) && !SHARED_TARGET_FILE.test(path)) return [];
      const reading = (text: string | null): ContractReading =>
        text === null ? { elements: new Map(), error: null } : readContract(path, text);
      return compareContracts(new Map([[path, reading(was)]]), new Map([[path, reading(is)]]), "the start").failures;
    });
  if (targets.length > 0) warnings.push(`What the project builds for changed: ${targets.join("; ")}.`);

  const neighbours = buildFilesIn(repoRoot)
    .flatMap((path) => {
      try {
        return readBuildFile(path, repoRoot);
      } catch (error) {
        if (error instanceof SolutionDepsError) return [];
        throw error;
      }
    })
    .filter((reference) => reference.fromSource)
    .map((reference) => `${reference.id} (in ${reference.file})`);
  if (neighbours.length > 0) {
    warnings.push(`The project depends on a neighbouring source folder, not a published package: ${neighbours.join(", ")}.`);
  }
  return warnings;
}

/** The warnings as the reviewer reads them; nothing where none applies. */
export function warningsBlock(warnings: readonly string[]): string {
  if (warnings.length === 0) return "";
  return [
    "#### Warnings",
    "",
    "What the framework noticed about the change. None of these is a finding by itself; " +
      "judge whether any of them matters here:",
    ...warnings.map((line) => `- ${line}`),
  ].join("\n");
}

/** A run of record that failed after the previous round: its suite and command. */
export interface FailedRunOfRecord {
  readonly suite: string;
  readonly command: string;
}

/**
 * Why the tree moved after a verified round: the run of record failed and
 * the framework asked for the fix. The reviewer judges that fix like any
 * change -- knowing why it was made is not the same as excusing it.
 */
export function runOfRecordBlock(failed: FailedRunOfRecord | null): string {
  if (failed === null) return "";
  return [
    "#### The run of record failed after the previous round",
    "",
    `The ${runInWords(failed.suite)} failed its run of record (\`${failed.command}\`) against the ` +
      "tree the previous round verified, and the framework asked the author to fix the " +
      "cause. The change shown here includes that fix.",
  ].join("\n");
}

/**
 * What a maintained repository's build files declare against what they
 * declared at the session's start, for a reviewer reading a diff that touches
 * one. It refuses nothing: a moved target or an unlisted file is the
 * reviewer's to judge. Empty for a repository the framework scaffolds.
 */
export function contractBlock(contract: ControlFact | null): string {
  if (contract === null) return "";
  return [
    "#### The build contract",
    "",
    "This repository is maintained as it is (`posture: maintenance`): each build file's target " +
      "elements -- target framework, language version, JDK, wrapper -- are expected to stay as the session found them, a file " +
      "the session's approved plan names under **Contract change.** excepted, and a new source or view " +
      `file under a non-SDK project must be listed in it, or it is not built. The framework compared them and refuses ` +
      `nothing over it; judge what is listed. The comparison: **${contract.status}**.`,
    "",
    "```",
    contract.detail || "(no detail)",
    "```",
  ].join("\n");
}

export function buildTaskBlock(
  sessionsDir: string,
  sessionNumber: number,
  roundNumber: number,
  priorRounds: readonly Row[],
  disputes: readonly Row[] | null = null,
  repoRoot: string | null = null,
  grant: AgencyGrant | null = null,
  warnings: readonly string[] = [],
  failedRunOfRecord: FailedRunOfRecord | null = null,
  contract: ControlFact | null = null,
  planChange = "",
  judgments: readonly Row[] = [],
): string {
  const parts: string[] = [];
  const events = repoRoot === null ? [] : readDriverEvents(repoRoot, sessionNumber);
  const prior = priorFindingsBlock(priorRounds, disputes, repoRoot, judgments, events);
  if (prior) parts.push(prior);
  parts.push(
    `Session ${sessionNumber} of the active session set (verification ` +
      `round ${roundNumber}). This is a **pre-close** review. The ` +
      "session's plan, verbatim:\n\n" +
      specExcerpt(sessionsDir, sessionNumber, repoRoot),
  );
  const plan = workPlanBlock(repoRoot, sessionNumber);
  if (plan) parts.push(plan);
  const framework = frameworkFilesBlock(repoRoot, sessionNumber);
  if (framework) parts.push(framework);
  const decisions = decisionsBlock(sessionsDir, sessionNumber);
  if (decisions) parts.push(decisions);
  if (planChange) parts.push(planChange);
  const warned = warningsBlock(warnings);
  if (warned) parts.push(warned);
  const failed = runOfRecordBlock(failedRunOfRecord);
  if (failed) parts.push(failed);
  const held = contractBlock(contract);
  if (held) parts.push(held);
  const brief = grant !== null ? briefing(grant) : "";
  if (brief) parts.push(brief);
  return parts.join("\n\n");
}

/** One disputed finding, as the adjudicator's brief presents it. */
export interface DisputedFinding {
  readonly round: number;
  readonly index: number;
  readonly finding: Row;
  readonly dispute: Row;
}

/**
 * The adjudicator judges each dispute -- UPHOLD or OVERRULE -- and may not
 * raise new findings: it judges the dispute, it does not re-review the
 * world. Per dispute: the finding verbatim, the rebuttal verbatim, the cited
 * evidence content, and the current fix-delta ride along.
 */
export function adjudicationPrompt(
  disputed: readonly DisputedFinding[],
  fixDelta: string,
  repoRoot: string | null,
): string {
  const lines: string[] = [
    "You are the ADJUDICATOR for a verification session with disputed " +
      "blocking findings, called in by a person -- at the round cap, or " +
      "before it where the orchestrator asked. Two parties disagree: the " +
      "verifier maintains each finding below; the orchestrator has recorded " +
      "an evidence-backed dispute against each. Your task is to judge each " +
      "dispute on its merits.",
    "",
    "You may NOT raise new findings. You are judging the disputes; " +
      "you are not re-reviewing the work.",
    "",
  ];
  disputed.forEach((entry, position) => {
    lines.push(
      `#### Dispute ${position + 1} — round ${entry.round}, ` +
        `finding ${entry.index}`,
    );
    lines.push("");
    // The complete stored finding record, never a projection -- a partial
    // rendering hands the adjudicator a one-sided record (the dispute rides
    // in full) and can clear a valid finding.
    lines.push(
      "The finding, verbatim (the complete recorded row):",
      "",
      "```json",
      pythonIndentedJson(entry.finding),
      "```",
      "",
    );
    lines.push(
      "The orchestrator's dispute, verbatim (grounds): " +
        String(entry.dispute["grounds"]),
    );
    for (const cite of (entry.dispute["evidence_paths"] as string[]) ?? []) {
      lines.push(...citedEvidenceLines(repoRoot, cite));
    }
    lines.push("");
  });
  lines.push(
    "#### The current fix-delta (last verified snapshot -> current " +
      "working tree)",
    "",
    "```diff",
    fixDelta || "(no changes since the last round)",
    "```",
    "",
    "#### Required output",
    "",
    "For each dispute, exactly one judgment line, nothing else " + "decides the outcome. " +
      "The verb is about the FINDING: UPHOLD keeps the finding standing, so " +
      "the dispute fails; OVERRULE clears the finding, so the dispute " +
      "succeeds.",
    "",
    "Dispute N: UPHOLD — reasons that address the cited evidence (the finding stands)",
    "Dispute N: OVERRULE — reasons (the finding is cleared)",
    "",
    "A dispute you do not clearly judge leaves its finding UPHELD.",
  );
  return lines.join("\n");
}

/**
 * `json.dumps(finding, indent=2)` -- insertion order, not sorted, because
 * the adjudicator is shown the row as it was recorded.
 */
function pythonIndentedJson(value: unknown): string {
  return dumps(value, { indent: 2 });
}
