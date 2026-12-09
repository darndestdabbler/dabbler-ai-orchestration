// Generated from judgments.schema.json by packages/router/src/schema/generate.ts.
// Do not edit: the schema is the source, and `npm run check:types` fails
// when this file no longer matches it.

/**
 * judgments.jsonl row (one disputed finding judged before the cap)
 */
export type Judgments = {
  round: number;
  finding_index: number;
  outcome: "UPHELD" | "OVERRULED" | "DECLINED";
  /**
   * Why the judge upheld or overruled the finding. Required on both; absent on DECLINED, which judges nothing.
   */
  reasons?: string;
  /**
   * `auxiliary` is the Auxiliary Reviewer, routed by `dabbler verify adjudicate`; `person` is a person's own judgment through `dabbler verify judge`, which refuses an engine.
   */
  judged_by: "auxiliary" | "person";
  /**
   * The Auxiliary Reviewer's model and provider, or the person's name as git knows it.
   */
  by: string;
  recorded_at: string;
};
