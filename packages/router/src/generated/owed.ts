// Generated from owed.schema.json by packages/router/src/schema/generate.ts.
// Do not edit: the schema is the source, and `npm run check:types` fails
// when this file no longer matches it.

export type OwedGroup = {
  /**
   * `decisions` is what a person decides: work that is finished and committed, and held until they do. `blocked-work` is work that stands still until somebody acts.
   */
  id: "decisions" | "blocked-work";
  title: string;
  items: OwedItem[];
};

export type OwedItem = {
  /**
   * Stable while the item stands and unique across the whole list.
   */
  id: string;
  repositoryRoot: string;
  /**
   * The session it concerns; null where it is the repository's and no session's.
   */
  sessionNumber: number | null;
  /**
   * Which stop it is: its code where it has one, and its kind where it does not. `card` for a decision.
   */
  kind: string;
  /**
   * What is owed, in one plain sentence.
   */
  sentence: string;
  /**
   * When it began, as the record stamped it.
   */
  since: string;
  /**
   * What happened and who acts next, for a hover.
   */
  detail: string;
  /**
   * The whole of it, as markdown.
   */
  page: string;
  /**
   * The ways on, best first, as the stop's own message names them. Empty for a card, which no command decides.
   */
  ways: OwedWay[];
  card?: OwedCard;
  /**
   * Present where the item is a change to a session's plan: the two texts, for an interface to show side by side.
   */
  change?: {
    /**
     * The section as a person last approved it.
     */
    approved: string;
    /**
     * The section as it was edited; empty where the edit took it out.
     */
    proposed: string;
  };
};

/**
 * Present on a decision alone: a card a session left, a change to a running session's plan, or the commits made outside a session. An interface takes the choices of the cards a person decided to the router's in-process `session.decide`, with `asOf`, in one call; no command takes them.
 */
export type OwedCard = {
  /**
   * The card's own name in the record.
   */
  id: string;
  /**
   * The mark of what was shown: a decision made over cards or work that changed since is refused.
   */
  asOf: string;
  choices: Array<{
    id: "approve" | "insert";
    title: string;
    /**
     * What choosing it does.
     */
    cost: string;
    /**
     * Present where the choice needs the person's reason: what to ask them. It goes back with the choice, and without one the choice is refused.
     */
    reason?: string;
  }>;
};

export type OwedWay = {
  title: string;
  /**
   * What choosing it costs or gives up.
   */
  cost: string;
  /**
   * The command as the stop's message prints it.
   */
  command: string;
  /**
   * The same command as argv, run in the repository's root. An element that is a blank's token is replaced by what the person gives.
   */
  argv: string[];
  /**
   * `ai` is a command the session's AI runs in its own chat, because its answer is that AI's next instruction: an interface hands it over and never runs it.
   */
  by: "person" | "ai";
  /**
   * The id of the Work Explorer action this is, offered on the session's own row, which an interface runs in this command's place; null where it is none of them.
   */
  action: string | null;
  /**
   * A command that changes nothing, whose output the person reads before the blanks are asked.
   */
  preview: string[] | null;
  /**
   * What the person must give first, in the order it is asked. One left empty runs nothing.
   */
  blanks: OwedBlank[];
};

export type OwedBlank = {
  token: string;
  prompt: string;
};

/**
 * dabbler view owed (what a person owes)
 */
export type Owed = {
  /**
   * The shape this payload is written in.
   */
  schemaVersion: 1;
  /**
   * What the list is called, naming the session where every item concerns one.
   */
  title: string;
  /**
   * How many items there are in all; an interface hides the list at 0.
   */
  count: number;
  /**
   * The groups in the order they are shown, each present whether or not it holds anything.
   */
  groups: OwedGroup[];
};
