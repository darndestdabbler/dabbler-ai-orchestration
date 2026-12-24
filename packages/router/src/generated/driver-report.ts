// Generated from driver-report.schema.json by packages/router/src/schema/generate.ts.
// Do not edit: the schema is the source, and `npm run check:types` fails
// when this file no longer matches it.

/**
 * driver/report.json (the engine's answer to one step instruction)
 */
export type DriverReport = {
  /**
   * Frozen at v1. A reader that finds any other value refuses the file rather than interpreting it.
   */
  schema_version: 1;
  /**
   * The seq of the instruction this answers.
   */
  seq: number;
  session_number: number;
  /**
   * The step the instruction named.
   */
  step_id: string;
  /**
   * Two words. `blocked` is the engine saying it could not finish, with `notes` saying why; there is no word for a verdict, because the engine has none to give.
   */
  status: "done" | "blocked";
  /**
   * True when a `blocked` report says that no later step can be done either: the session stops. Otherwise a blocked step is shown as blocked and the next one is handed over.
   */
  no_step_can_follow?: boolean;
  /**
   * An older report's member: the files the engine named. Written and read by nothing.
   */
  files_changed?: string[];
  /**
   * An older report's member: true when the report named no files. Written and read by nothing.
   */
  files_from_diff?: boolean;
  /**
   * The test command the engine ran, or null when it ran none.
   */
  tests_run: string | null;
  /**
   * One line for the log. People read it; the driver does not.
   */
  notes: string;
  reported_at: string;
};
