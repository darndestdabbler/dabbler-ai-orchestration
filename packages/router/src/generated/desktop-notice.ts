// Generated from desktop-notice.schema.json by packages/router/src/schema/generate.ts.
// Do not edit: the schema is the source, and `npm run check:types` fails
// when this file no longer matches it.

/**
 * desktop notice (one message on the notifier's pipe)
 */
export type DesktopNotice = {
  /**
   * The contract's version. A reader drops one it does not know.
   */
  v: 1;
  /**
   * `paused`, `ended` or `instruction-overdue`. Open, because a reader still shows an event it does not know.
   */
  event: string;
  /**
   * The session as the terminal prints it, such as `458`.
   */
  session: string;
  /**
   * The repository's label, as the Work Explorer shows it.
   */
  repo: string;
  /**
   * Base name of the folder open in the editor, which finds its window.
   */
  workspace: string;
  /**
   * The interface that raised the notice.
   */
  host: "vscode" | "visualstudio" | "cli";
  /**
   * The sentence the terminal wrote for the notice.
   */
  message: string;
  /**
   * For `paused`: the stop's kind, which tells one pause from the next.
   */
  stop?: string;
  /**
   * For `ended`: the session's status in the ledger, `complete` or `cancelled`.
   */
  outcome?: string;
  /**
   * When the notice was raised, as an ISO 8601 instant.
   */
  at: string;
};
