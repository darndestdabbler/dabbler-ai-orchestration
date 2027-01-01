// What a person owes, as one list for every interface that shows it.
//
// An item is a card a person decides -- one a closed session left, an edit of
// a running session's plan, or the commits made outside a session -- or a stop
// standing over the session in flight, in the words `renderStop` gives it: the sentence, the ways on and what each costs are
// that rendering's and are not written again here. This module adds only what
// an interface needs to run a way on -- its argv, the blanks a person fills
// in, and which Work Explorer action it is where it is one.

import { lineOf } from "../journal.ts";
import { statSync } from "node:fs";

import { shlexSplit } from "../checks.ts";
import { finalRunHasStarted, readRun, renderStop, type StopChoice } from "../driver.ts";
import type { Owed, OwedBlank, OwedCard, OwedItem, OwedWay } from "../generated/owed.ts";
import { proposedPlanChange, shownMark } from "../approvedPlan.ts";
import { DECIDE_WHERE, OUTSIDE_COMMITS_ITEM, bypassedSessions, countedOutside, undecidedCards, undecidedOutsideCommits } from "../land.ts";
import { LedgerError } from "../ledger.ts";
import { sessionDisplayNumber } from "../progress.ts";
import { readRawSessionState } from "../sessionState.ts";
import { firstSentence } from "./terminalLines.ts";
import { hasStandingStop, offeredSessionActions, outcomeWords, type SessionsRepository } from "./workExplorer.ts";

/** What each blank a stop's command can carry asks a person for. */
const BLANK_PROMPTS: Readonly<Record<string, string>> = {
  "<why>": "Your reason. It is recorded with your name.",
  "<larger>": "The new bound: how many times in all the engine may be invoked. It must be larger than the bound that was reached.",
  "<id>": "The model id the Primary Reviewer uses from now on. `dabbler configuration options` lists what this machine can reach.",
  "<provider>": "The provider whose key to store: anthropic, openai or gemini. It must not be the author's own.",
  "<vehicle>": "What the reviewers are reached through: api or copilot-cli. `dabbler configuration options` says which this machine can reach.",
};

/** The Work Explorer action a stop's command is, by the verb it starts with. */
const ACTIONS: ReadonlyArray<readonly [command: string, action: string]> = [
  ["dabbler session cancel", "dabblerSessionSets.cancel"],
  ["dabbler session rollback", "dabblerSessionSets.rollback"],
  ["dabbler session waive", "dabbler.reviewException"],
  ["dabbler session defect-report", "dabbler.reportStop"],
  ["dabbler triage", "dabbler.checkStop"],
];

function wayOf(choice: StopChoice, offered: ReadonlySet<string>): OwedWay {
  const argv = shlexSplit(choice.command);
  const blanks: OwedBlank[] = argv
    .filter((element) => /^<.+>$/.test(element))
    .map((token) => ({ token, prompt: BLANK_PROMPTS[token] ?? `What goes in place of ${token}.` }));
  const action = ACTIONS.find(([command]) => choice.command.startsWith(command))?.[1] ?? null;
  return {
    // A label's aside after the dash -- whose it is to run, what it is for -- is on the page and is not a row's.
    title: choice.label.split(" -- ")[0].replaceAll("`", ""),
    cost: choice.cost,
    command: choice.command,
    argv,
    by: choice.command.startsWith("dabbler session next") ? "ai" : "person",
    action: action !== null && offered.has(action) ? action : null,
    // No way on has a dry run of its own; an action brings its own.
    preview: null,
    blanks,
  };
}

/** The stop standing over a repository's session in flight, as an item, or null where none stands. */
function blockedWork(repository: SessionsRepository): OwedItem | null {
  const session = repository.sessions.find((row) => hasStandingStop(repository, row));
  if (session === undefined) return null;
  let run: ReturnType<typeof readRun>;
  try {
    run = readRun(repository.root, session.number);
  } catch (error) {
    // The Work Explorer says a record that cannot be read; there is no stop to list from one.
    if (!(error instanceof LedgerError)) throw error;
    return null;
  }
  const stop = run?.stop ?? null;
  if (run === null || stop === null) return null;
  const words = renderStop(stop, { ...run, line: lineOf(repository.root) });
  const offered = new Set(offeredSessionActions(repository, session).map((action) => action.id));
  const ways = words.choices.map((choice) => wayOf(choice, offered));
  const kind = stop.code ?? stop.kind;
  const page = [
    `# ${words.headline}`,
    `${repository.label}, since ${stop.at.slice(0, 16).replace("T", " ")}`,
    words.happened,
    `${words.ended} ${words.next}`,
    "## Ways on",
    ...words.choices.map((choice, at) => `${at + 1}. **${choice.label}**\n\n   \`${choice.command}\`\n\n   ${choice.cost}`),
  ].join("\n\n");
  return {
    id: `${repository.root}/${session.number}/${kind}/${stop.at}`,
    repositoryRoot: repository.root,
    sessionNumber: session.number,
    kind,
    sentence: firstSentence(words.happened),
    since: stop.at,
    detail: `${words.happened}\n\n${words.next}`,
    page: `${page}\n`,
    ways,
  };
}

/** What each choice on a card does, in the words a person picks it by. */
const CHOICES: OwedCard["choices"] = [
  { id: "approve", title: "Approve", cost: "Keep the work as it is. Once every card is approved, the framework pushes it." },
  {
    id: "insert",
    title: "Insert session",
    cost: "Send it to a session of its own, inserted next in the plan. Nothing is pushed until that session passes.",
  },
];

/** The same, where the card is an edit of the plan the closed session was not held to. */
const PLAN_CHOICES: OwedCard["choices"] = [
  {
    id: "approve",
    title: "Approve",
    cost: "Keep the edited text as the session's plan. Its work was reviewed against the text before the edit, and is not reviewed again. Once every card is approved, the framework pushes it.",
  },
  {
    id: "insert",
    title: "Insert session",
    cost: "Put the plan back as it was last approved, and have a session of its own, inserted next, do what the edited text asks. Nothing is pushed until that session passes.",
  },
];

/** The one choice while the session runs. */
const APPROVE_NOW: OwedCard["choices"] = [
  {
    id: "approve",
    title: "Approve",
    cost: "Hold the session to the edited text from now on. Its author is told at the next instruction, the whole change is reviewed against it, and no review round is added.",
  },
];

/** A plan section quoted for a page, so its headings are not the page's. */
const quoted = (section: string): string =>
  (section || "(no section)").split("\n").map((line) => `> ${line}`.trimEnd()).join("\n");

const bothTexts = (approved: string, proposed: string): string[] => [
  "## As last approved", quoted(approved), "## As edited", quoted(proposed),
];

const rowsOf = (state: Record<string, unknown> | null): Record<string, unknown>[] =>
  Array.isArray(state?.["sessions"]) ? (state["sessions"] as Record<string, unknown>[]) : [];

/** The edit of a running session's plan section that nobody has approved, as an item, or null where there is none. */
function proposedPlan(repository: SessionsRepository): OwedItem | null {
  const state = readRawSessionState(repository.sessionsDir);
  const rows = rowsOf(state);
  const proposal = proposedPlanChange(repository.root, rows);
  if (proposal === null) return null;
  const { session, id, approved, proposed } = proposal;
  let phase: string | undefined;
  try {
    phase = readRun(repository.root, session)?.phase;
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
  }
  const late = finalRunHasStarted(repository.root, session, phase);
  const asOf = shownMark(repository.root, { ...state });
  const since = statSync(repository.planPath, { throwIfNoEntry: false })?.mtime.toISOString() ?? "not recorded";
  const sentence = `Approve the change to the plan of session ${sessionDisplayNumber(session, lineOf(repository.root))}?`;
  const facts = [
    "The session's section of the session plan was edited while it runs. Until you approve the edit, the author and the reviewer work to the text you last approved.",
    late
      ? "The session's final run has started, so the edit is not applied to it. It is on a card for you once the session has closed."
      : "Leave it, and the session finishes without it: its work is committed and not pushed, and you are asked again then, when you can also send the edit to a session of its own. To drop it, undo the edit.",
  ];
  return {
    id: `${repository.root}/${session}/card/${id}`,
    repositoryRoot: repository.root,
    sessionNumber: session,
    kind: "card",
    sentence,
    since,
    detail: `${facts.join("\n\n")}${late ? "" : `\n\nDecide it ${DECIDE_WHERE}. No command decides it.`}`,
    page: `${[
      `# ${sentence}`,
      `${repository.label}, session ${sessionDisplayNumber(session, lineOf(repository.root))}`,
      ...facts,
      ...bothTexts(approved, proposed),
      ...(late ? [] : ["## Your choice", ...APPROVE_NOW.map((choice) => `- **${choice.title}.** ${choice.cost}`)]),
    ].join("\n\n")}\n`,
    ways: [],
    ...(late ? {} : { card: { id, asOf, choices: APPROVE_NOW } }),
    change: { approved, proposed },
  };
}

/** Who wrote a session's work, on which model and effort: the last author it was handed to, or its first. */
function authorWords(row: Record<string, unknown>): string {
  const handovers = Array.isArray(row["handovers"]) ? (row["handovers"] as Record<string, unknown>[]) : [];
  const author = handovers.at(-1) ?? (row["orchestrator"] as Record<string, unknown> | null) ?? {};
  const effort = author["effortUsed"] ?? author["effort"];
  return `${String(author["model"] ?? author["engine"] ?? "not recorded")}${effort ? `, effort ${String(effort)}` : ""}`;
}

/** The cards of a repository's closed sessions that a person has yet to decide. */
function decisions(repository: SessionsRepository): OwedItem[] {
  const state = readRawSessionState(repository.sessionsDir);
  const rows = rowsOf(state);
  const undecided = undecidedCards(rows);
  if (undecided.length === 0) return [];
  const asOf = shownMark(repository.root, { ...state });
  return undecided.map(({ session, card }): OwedItem => {
    const row = rows.find((entry) => entry["number"] === session) ?? {};
    const since = String(row["completedAt"] ?? row["cancelledAt"] ?? row["startedAt"] ?? "not recorded");
    const outcome = repository.sessions.find((entry) => entry.number === session)?.outcome;
    const sentTo = card.decision?.session;
    const choices = card.change === undefined ? CHOICES : PLAN_CHOICES;
    const facts = [
      ...(card.plan === "" ? [] : [`**The plan says:** ${card.plan}`]),
      ...(card.change !== undefined
        ? [card.concern]
        : [`**The reviewer's concern:** ${card.concern}`, `**The author's reason:** ${card.reason}`]),
      ...(card.where.length > 0 ? [`**Where:** ${card.where.map((path) => `\`${path}\``).join(", ")}`] : []),
      ...(sentTo === undefined ? [] : [`**Sent before:** to session ${sessionDisplayNumber(sentTo, lineOf(repository.root))}, which closed without settling it.`]),
    ];
    return {
      id: `${repository.root}/${session}/card/${card.id}`,
      repositoryRoot: repository.root,
      sessionNumber: session,
      kind: "card",
      sentence: card.question,
      since,
      detail: `${facts.join("\n\n")}\n\nDecide it ${DECIDE_WHERE}. No command decides it.`,
      page: `${[
        `# ${card.question}`,
        `${repository.label}, session ${sessionDisplayNumber(session, lineOf(repository.root))}, since ${since.slice(0, 16).replace("T", " ")}`,
        ...facts,
        ...(card.change === undefined ? [] : bothTexts(card.change.approved, card.change.proposed)),
        "## The session",
        ...(outcome ? [`Its work is ${outcomeWords(outcome)}.`] : []),
        `Its author ran on ${authorWords(row)}.`,
        "## Your choices",
        ...choices.map((choice) => `- **${choice.title}.** ${choice.cost}`),
        `Choose ${DECIDE_WHERE}, then Apply. To talk it over first, open a consult; nothing runs until you decide.`,
      ].join("\n\n")}\n`,
      ways: [],
      card: { id: card.id, asOf, choices },
      ...(card.change === undefined ? {} : { change: card.change }),
    };
  });
}

/** The commits made outside a session that nobody has decided on, as the repository's one item, or null where there are none. */
function outsideCommits(repository: SessionsRepository): OwedItem | null {
  const state = readRawSessionState(repository.sessionsDir);
  const commits = undecidedOutsideCommits(state);
  if (commits.length === 0) return null;
  const one = commits.length === 1;
  const running = rowsOf(state).find((row) => row["status"] === "in-progress");
  const bypassed = bypassedSessions(commits).length > 0;
  const sentence = `Keep ${countedOutside(commits)}${bypassed ? "" : ", which no review has read"}?`;
  const choices: OwedCard["choices"] = [
    {
      id: "approve",
      title: "Approve",
      cost: `Keep ${one ? "it" : "them"} unreviewed. You are asked why, and the record says that you let ${one ? "it" : "them"} through.`,
      reason: `Why ${one ? "this commit" : "these commits"} may stay without a review. It is recorded with your name.`,
    },
    // The plan is not added to while a session runs.
    ...(running !== undefined ? [] : [{
      id: "insert" as const,
      title: "Insert session",
      cost: `Have a session of its own, inserted next in the plan, review ${one ? "it" : "them"}. Nothing is released until that session passes.`,
    }]),
  ];
  const facts = [
    (bypassed
      ? "A commit that brought a session of another line names it here, with why its review does not count. Any other was made by hand or by an AI outside a session, so no review read it. "
      : `${one ? "This commit was" : "These commits were"} made by hand or by an AI outside a session, so no review read ${one ? "it" : "them"} and no session's tests ran on ${one ? "it" : "them"}. `) + `Sessions go on meanwhile; a release does not start until this is decided.`,
    ...(running === undefined ? [] : [`Session ${sessionDisplayNumber(Number(running["number"]), lineOf(repository.root))} is running, so approving is all that can be decided until it has closed.`]),
  ];
  const listed = commits.map((item) => {
    const sent = item.decision?.session;
    return [
      `- **${item.subject}** (\`${item.commit.slice(0, 7)}\`), by ${item.by}, ${item.at.slice(0, 16).replace("T", " ")}` +
        (sent === undefined ? "" : `. Sent before to session ${sessionDisplayNumber(sent, lineOf(repository.root))}, which ended without passing`),
      ...bypassedSessions([item]).map((said) => `  - ${said}`),
      ...item.files.map((file) => `  - \`${file}\``),
    ].join("\n");
  }).join("\n");
  return {
    id: `${repository.root}/card/${OUTSIDE_COMMITS_ITEM}`,
    repositoryRoot: repository.root,
    sessionNumber: null,
    kind: "card",
    sentence,
    since: commits[0]!.at,
    detail: `${facts.join("\n\n")}\n\n${listed}\n\nDecide it ${DECIDE_WHERE}. No command decides it.`,
    page: `${[
      `# ${sentence}`,
      repository.label,
      ...facts,
      "## The commits",
      listed,
      "## Your choices",
      ...choices.map((choice) => `- **${choice.title}.** ${choice.cost}`),
      `Choose ${DECIDE_WHERE}, then Apply.`,
    ].join("\n\n")}\n`,
    ways: [],
    card: { id: OUTSIDE_COMMITS_ITEM, asOf: shownMark(repository.root, { ...state }), choices },
  };
}

/** Everything a person owes in `repositories`, in the order they were given. */
export function owedView(repositories: readonly SessionsRepository[]): Owed {
  const cards = repositories.flatMap((repository) => {
    const proposal = proposedPlan(repository);
    const outside = outsideCommits(repository);
    return [...(proposal === null ? [] : [proposal]), ...decisions(repository), ...(outside === null ? [] : [outside])];
  });
  const blocked = repositories.map(blockedWork).filter((item): item is OwedItem => item !== null);
  const all = [...cards, ...blocked];
  const sessions = new Set(all.map((item) => `${item.repositoryRoot}/${item.sessionNumber}`));
  const session = sessions.size === 1 ? all[0]!.sessionNumber : null;
  return {
    schemaVersion: 1,
    title: session === null ? "Waiting on You" : `Waiting on You: Session ${sessionDisplayNumber(session, lineOf(all[0]!.repositoryRoot))}`,
    count: all.length,
    groups: [
      { id: "decisions", title: "Decisions", items: cards },
      { id: "blocked-work", title: "Blocked work", items: blocked },
    ],
  };
}
