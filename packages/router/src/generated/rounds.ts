// Generated from rounds.schema.json by packages/router/src/schema/generate.ts.
// Do not edit: the schema is the source, and `npm run check:types` fails
// when this file no longer matches it.

/**
 * rounds.jsonl row (one verification round)
 */
export type Rounds = {
  round: number;
  /**
   * full for a round. cap-review and fix-delta stand only on rows recorded before every round showed the whole change and three rounds ended the review.
   */
  phase?: "full" | "fix-delta" | "cap-review";
  verdict: "VERIFIED" | "ISSUES_FOUND" | "WAIVED" | "REMEDIATED_AT_CAP" | "REVIEWED_BY_PERSON" | "LEFT_TO_A_PERSON";
  blocking: boolean;
  /**
   * The model that reviewed this round. Rows written before the role was renamed carry 'verifier_model' instead; readers take both, because archived rows are not rewritten.
   */
  reviewer_model?: string;
  /**
   * That model's provider. The pre-rename spelling is 'verifier_provider'.
   */
  reviewer_provider?: string;
  /**
   * Retired spelling of 'reviewer_model', still read so archived ledgers validate. No writer emits it.
   */
  verifier_model?: string;
  /**
   * Retired spelling of 'reviewer_provider', still read so archived ledgers validate. No writer emits it.
   */
  verifier_provider?: string;
  orchestrator_provider?: string;
  findings: Array<{
    description: string;
    severity: "critical" | "major" | "minor";
    category?: string;
    failureScenario?: string;
    evidencePaths?: string[];
    blocking?: boolean;
  }>;
  /**
   * The digest of the plan section this row held the work to, as a person had last approved it. A pass stands only while that is still the approved text. Absent on a judgment, which is of findings, and on rows written before it was recorded.
   */
  plan_digest?: string;
  /**
   * The cards open after this row, each for a person to decide: work beyond the plan that the author wants to keep, a finding nobody could judge, and on a held row whatever was still open. The whole list as it stands, not what this row added. Absent on a row written before cards existed and on a terminal row that changed none.
   */
  cards?: {
    /**
     * The round whose finding this is; on a card of the framework's own, the held row's.
     */
    round: number;
    finding_index: number;
    /**
     * What the person decides, in one plain sentence; the reviewer's words.
     */
    question: string;
    /**
     * The sentence of the plan it turns on, as the reviewer quoted it; empty where it quoted none.
     */
    plan: string;
    /**
     * Why the reviewer would not keep the work.
     */
    concern: string;
    /**
     * Why the author would.
     */
    reason: string;
    /**
     * The changed lines, as path or path:START-END.
     */
    where: string[];
    /**
     * The failed final run this card is about. The land and the close let that one run through; the push still waits for the person.
     */
    run?: {
      suite: string;
      recorded_at: string;
    };
    /**
     * This card is about work no review has read.
     */
    unreviewed?: true;
  }[];
  /**
   * Historical only. Dollars are not computed anywhere in this framework -- tokens are the record and the vendor's console is the reconciliation -- so no writer emits this key; it stays readable because older ledgers carry it.
   */
  cost_usd?: number | null;
  baseline_tree?: string | null;
  completion_tree: string;
  /**
   * The framework-authored commit whose tree is completion_tree, named by refs/dabbler/rounds/s<N>/r<R> from the moment the row was appended. It is what makes the baseline survive garbage collection and travel with a push. Absent on rows written before rounds were anchored, and on a row whose tree the writing store did not hold.
   */
  anchor_commit?: string;
  previous_tree?: string;
  /**
   * The commit HEAD stood at when this round was recorded. Optional: rows written before this field existed still validate.
   */
  head_commit?: string | null;
  /**
   * Written by nothing now, and kept so recorded rows still validate: a round that showed only changes was measured from a substitute baseline, because the previous round's snapshot tree was unreachable. previous_tree still names where the previous round ended; anchor_tree names where this round actually diffed from. A round carrying this key is a weaker record than one without it.
   */
  baseline_reanchor?: {
    recorded_tree: string;
    anchor_tree: string;
  };
  recorded_at: string;
  /**
   * The router version that recorded this round, as its own manifest declares it. Additive and absent on rows written before it existed. A round is the framework's own judgement of a change, so which framework made it is part of what the row says -- and unlike the reviewer's model, nothing else in the row carries it.
   */
  framework_version?: string;
  transport?: string;
  /**
   * What failed on the way to this round's reviewer, in the transport's own words, where the call had to be made more than once. A call that is not delivered is retried against the SAME reviewer -- the one the operator chose -- and a retry that succeeds must not erase the fact that one was needed: a service that fails every round is a different problem from one that hiccuped, and only the record can tell them apart. Absent on a round whose first call answered, which is nearly every round.
   */
  dispatch_failures?: string[];
  /**
   * The verifier's read surface for this round: what it was granted, and what it did with it. mode 'none' is a round that had only the evidence bundle in front of it and is never equivalent to one that could look at the tree; mode 'tools' is a round that had the tree, and operations_granted says what it was offered. The seat holds all three tools (list, search, read) and they travel with the request, so a seat round is 'tools' whether or not it used them — an empty operations list is then itself the signal that the grant may never have reached the model. The direct-API path holds no tools; by default it is offered nothing and records 'none', and where verification.settings.api_file_requests is on it is offered the single 'read', which it exercises by naming paths in its own answer for the framework to open. That read is an offer rather than a channel, so such a round records 'tools' only where a file was actually DELIVERED: a verifier that asked for nothing, or for nothing that could be delivered, saw exactly what a blind round sees and is recorded as one, with operations_granted carrying the offer it declined. in_scope means the operation was confined to the grant: a read names a path and is placed against the scope, while a search or listing is confined only when it also names a path — a pattern on its own reaches the whole tree and is recorded as unconfined. Each read carries a fidelity: 'verbatim' means the shown lines matched the bytes on disk, 'transformed' means they did not (the credential scrubber rewrites text before a model sees it, and a finding resting on a transformed read is weighable rather than trustable), 'unverified' means the comparison could not be made. A read the framework performed itself is 'verbatim' by construction and can never be 'transformed': the same process opened the file and sent it, so there is nothing in between to rewrite a line. On that path the boundaries are enforced rather than measured — a path outside the scope, a directory, or one past the read budget never reaches the filesystem and is recorded as the refusal it met — so over_budget there counts paths ASKED for past the budget, where on the seat it counts reads performed past it. 'writes' is the operation no tool performs: the verifier proposes a test file in its answer and the framework writes the bytes, so a proposal outside the declared test root is refused before anything reaches the filesystem. Every proposal and every requested path is recorded, applied or refused, because a boundary nobody can see being enforced is indistinguishable from one that is not there.
   */
  agency?: {
    mode: "tools" | "none";
    operations_granted?: Array<"list" | "search" | "read" | "write">;
    read_budget?: number;
    scope?: string[];
    scope_size?: number;
    reads?: number;
    listings?: number;
    searches?: number;
    out_of_scope?: number;
    /**
     * Of the out-of-scope reads, those the checkout could not deliver: the path is not a file in the working directory. In a focused clone a sibling's implementation is absent rather than hidden, so a refused read is the wall holding, and an out-of-scope read that was delivered is the wall leaking. A refusal is not a finding against the tree.
     */
    refused_reads?: number;
    over_budget?: number;
    transformed_reads?: number;
    /**
     * Present when the round read anything: whether the read tool framed its results with line numbers, so a fidelity comparison could be made at all. False once for the round says the transport is the reason, not each file.
     */
    fidelity_measurable?: boolean;
    reason?: string;
    operations?: Array<{
      kind: "list" | "search" | "read" | "handoff";
      target: string;
      in_scope: boolean;
      /**
       * Present and true for a read outside the scope that found no file in this checkout.
       */
      refused?: boolean;
      fidelity?: "verbatim" | "transformed" | "unverified";
      detail?: string;
    }>;
    writes_applied?: number;
    writes_refused?: number;
    writes?: Array<{
      path: string;
      outcome: "accepted" | "refused";
      action?: "created" | "modified";
      bytes?: number;
      reason?: string;
    }>;
  };
  type?: "adjudication" | "waive" | "remediated_at_cap" | "person_review" | "held";
  /**
   * On a 'person_review' row: the person who reviewed the work, as their git user.name read when they ran `dabbler verify person-review`. On an 'adjudication' row: the person whose judgment before the cap overruled the last blocking finding, through `dabbler verify judge`, in place of a reviewer model. An engine is refused both verbs, so this is never a model.
   */
  reviewed_by?: string;
  /**
   * On a 'person_review' row: why the person accepted the work, in their own words.
   */
  reason?: string;
  excluded_providers?: string[];
  outcomes?: Array<{
    finding_index: number;
    outcome: "UPHELD" | "OVERRULED";
    reasons?: string;
  }>;
  attestation?: string;
  remediated?: {
    reviewed_round: number;
    findings: Record<string, unknown>[];
  };
  waived?: {
    exhausted_via: "upheld-adjudication" | "adjudication-unavailable";
    findings: Record<string, unknown>[];
  };
  /**
   * The model id this round ASKED for -- what went on the wire. `reviewer_model` is the alias or catalog id the ladder knew it by, which is not always the same string and is never the provider's answer.
   */
  requested_model?: string | null;
  /**
   * The model id the PROVIDER says it served, read off the response body. Null means the provider did not say, which is a different fact from 'served what was asked' and must stay distinguishable: OpenAI has resolved a bare id to a differently-priced variant with nothing else able to see it.
   */
  served_model?: string | null;
  /**
   * `[model, reason]` for each rung the ladder left, in order. Empty means the first candidate answered. Its absence from this ledger is why the 364-request round could not be explained: the record said which model answered and nothing about the ones before it.
   */
  escalation_history?: string[][];
  /**
   * Prompt tokens the round spent, as the provider counted them. Null when the transport reports none -- the Copilot seat reports no prompt count at all, and recording its result type's 0 would read as a round that sent no prompt.
   */
  input_tokens?: number | null;
  /**
   * Completion tokens the round spent, as the provider counted them.
   */
  output_tokens?: number | null;
  /**
   * What the SEAT says this round cost, in premium requests -- an integer for premium models and a fraction for sub-premium ones. Null on a transport that is not seat-billed, or where the CLI reported nothing. Not derived from the catalog's probe sample: an estimate presented as a measurement is what made 364 requests invisible until the bill.
   */
  premium_requests?: number | null;
  /**
   * Agentic turns inside this ONE round -- the COUNT of tool calls the verifier made. It is the multiplier nothing surfaced: 3 rounds became 26 billed calls because each round's agency turns are each priced, and a round count alone cannot show that. Null on a transport that reports no turns, which is not the same as a round that made none.
   */
  tool_calls?: number | null;
};
