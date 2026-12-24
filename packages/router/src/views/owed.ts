// What a person owes, as one list for every interface that shows it.
//
// Every item is a stop standing over the session in flight, in the words
// `renderStop` gives it: the sentence, the ways on and what each costs are
// that rendering's and are not written again here. This module adds only what
// an interface needs to run a way on -- its argv, the blanks a person fills
// in, and which Work Explorer action it is where it is one.

import { shlexSplit } from "../checks.ts";
import { mechanicModeOrDefault } from "../config.ts";
import { readRun, renderStop, type StopChoice } from "../driver.ts";
import type { Owed, OwedBlank, OwedItem, OwedWay } from "../generated/owed.ts";
import { LedgerError } from "../ledger.ts";
import { firstSentence } from "./terminalLines.ts";
import { hasStandingStop, offeredSessionActions, type SessionsRepository } from "./workExplorer.ts";

/** What each blank a stop's command can carry asks a person for. */
const BLANK_PROMPTS: Readonly<Record<string, string>> = {
  "<why>": "Your reason. It is recorded with your name.",
  "<larger>": "The new bound: how many times in all the engine may be invoked. It must be larger than the bound that was reached.",
  "<id>": "The model id the Primary Reviewer uses from now on. `dabbler configuration options` lists what this machine can reach.",
  "<provider>": "The provider whose key to store: anthropic, openai or gemini. It must not be the author's own.",
  "<vehicle>": "What the reviewers are reached through: api or copilot-cli. `dabbler configuration options` says which this machine can reach.",
  "<F>": "The number of the finding you are judging, as the findings list it.",
};

/** The Work Explorer action a stop's command is, by the verb it starts with. */
const ACTIONS: ReadonlyArray<readonly [command: string, action: string]> = [
  ["dabbler session cancel", "dabblerSessionSets.cancel"],
  ["dabbler session rollback", "dabblerSessionSets.rollback"],
  ["dabbler session waive", "dabbler.reviewException"],
  ["dabbler session defect-report", "dabbler.reportStop"],
  ["dabbler consult --mechanic", "dabbler.openMechanic"],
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
    // Run without its reason, a person's review prints the work and records nothing.
    preview: choice.command.startsWith("dabbler verify person-review") ? argv.slice(0, argv.indexOf("--reason")) : null,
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
  const words = renderStop(stop, { ...run, mechanic: mechanicModeOrDefault(repository.root) });
  const offered = new Set(offeredSessionActions(repository, session).map((action) => action.id));
  const ways = words.choices.map((choice) => wayOf(choice, offered));
  const kind = stop.code ?? stop.kind;
  const page = [
    `# ${words.headline}`,
    `${repository.label}, since ${stop.at.slice(0, 16).replace("T", " ")}`,
    words.happened,
    `${words.ended} ${words.next}`,
    ...(repository.mechanicMemo ? ["## The Mechanic's memo", repository.mechanicMemo] : []),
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

/** Everything a person owes in `repositories`, in the order they were given. */
export function owedView(repositories: readonly SessionsRepository[]): Owed {
  const blocked = repositories.map(blockedWork).filter((item): item is OwedItem => item !== null);
  return {
    schemaVersion: 1,
    title: blocked.length === 1 ? `Waiting on You: Session ${String(blocked[0].sessionNumber).padStart(3, "0")}` : "Waiting on You",
    count: blocked.length,
    groups: [
      { id: "decisions", title: "Decisions", items: [] },
      { id: "blocked-work", title: "Blocked work", items: blocked },
    ],
  };
}
