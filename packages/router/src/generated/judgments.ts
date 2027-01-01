// Generated from judgments.schema.json by packages/router/src/schema/generate.ts.
// Do not edit: the schema is the source, and `npm run check:types` fails
// when this file no longer matches it.

/**
 * judgments.jsonl row (one disputed finding, judged or left to a person)
 */
export type Judgments = {
  round: number;
  finding_index: number;
  outcome: "UPHELD" | "OVERRULED" | "DECLINED" | "LEFT_TO_A_PERSON";
  /**
   * Why the judge upheld or overruled the finding. Required on both, and on LEFT_TO_A_PERSON, where it is why nobody judged it; absent on DECLINED.
   */
  reasons?: string;
  /**
   * `auxiliary` is the Auxiliary Reviewer; `nobody` goes with LEFT_TO_A_PERSON; `person` stands only on rows written while a person could type a judgment.
   */
  judged_by: "auxiliary" | "person" | "nobody";
  /**
   * The Auxiliary Reviewer's model and provider, the framework where nobody judged, or on an older row the person's name.
   */
  by: string;
  recorded_at: string;
};
