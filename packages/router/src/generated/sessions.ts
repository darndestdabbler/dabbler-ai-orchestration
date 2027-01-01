// Generated from sessions.schema.json by packages/router/src/schema/generate.ts.
// Do not edit: the schema is the source, and `npm run check:types` fails
// when this file no longer matches it.

export type SessionsSessionRecord = {
  number: number;
  title: string;
  /**
   * v5 admits 'cancelled' here because there is no longer a set to carry it.
   */
  status: "not-started" | "in-progress" | "complete" | "cancelled";
  /**
   * Where a cancelled session came from. A re-cancel never overwrites it.
   */
  preCancelStatus?: "not-started" | "in-progress" | "complete";
  cancelledReason?: string;
  cancelledAt?: string;
  restoredReason?: string;
  /**
   * Absent means 'work'; the writer persists only non-work values.
   */
  type?: "verification" | "remediation";
  startedAt?: string | null;
  /**
   * The commit the session started on: HEAD when the start registered it, after any commit the start made of changes it was asked to commit. The anchor a rollback returns to, on the record the land commits and the next clone receives. Null outside a git repository; absent on rows written before it existed, which a rollback reads through the run record or the framework's own commit subjects.
   */
  startCommit?: string | null;
  /**
   * The person whose start the session is under, as their git user.name: who started it, or who last chose to carry it on. A start by anybody else asks before it carries the session on. Absent where git had no name, and on rows written before it existed, which are carried on as they always were.
   */
  startedBy?: string;
  /**
   * The session's section of the session plan as a person last approved it while the session ran: what the session is held to in place of the text it started on. Absent where no change was approved.
   */
  approvedPlan?: {
    /**
     * The section, heading included; empty where the approved change took the section out.
     */
    text: string;
    /**
     * The person who approved it, by name.
     */
    by: string;
    at: string;
  };
  /**
   * The text of the `Refs:` line of the session's plan section when the session started: the requirements or issues it serves. Copied and never read, and written into the session's commit message too. Absent where the section has no such line.
   */
  refs?: string;
  completedAt?: string | null;
  orchestrator?: SessionsOrchestratorBlock | null;
  /**
   * Each author a person handed this session over to at a stop, oldest first, by `dabbler session handover`. Appended and never rewritten; the orchestrator block stays the author who began the session, and the last handover is the author carrying it now. Absent on a session never handed over.
   */
  handovers?: SessionsHandover[];
  /**
   * Canonical tokens are VERIFIED / ISSUES_FOUND / REMEDIATED_AT_CAP / LEFT_TO_A_PERSON (what no review accepted is on cards a person decides) / REVIEWED_BY_PERSON (a person's own review, written by nothing now and still read; plus the retired WAIVED, still read from historical records and refused by every writer). Typed string rather than enum because operators have shipped extension tokens that readers PREFIX-MATCH; the sanctioned writer (verdict.validate_session_verdict) fails closed against an exact allowlist, so a confabulated non-verdict can never persist here. Readers stay lenient; the writer is strict.
   */
  verificationVerdict?: string | null;
  /**
   * The session closed having changed nothing: its steps were accepted, the framework measured no change against the commit its plan was accepted on, and no verification round, run of record, land or release ran. Absent for a session that changed something.
   */
  noChange?: boolean;
  /**
   * The round summary that must ride with the verdict: verifier identity, round count, cost. Shape owned by the verification writer.
   */
  verification?: Record<string, unknown> | null;
  /**
   * The five things that can be true of a closed session's work, recorded apart because each can be true without the next. Written at the close; absent on a row closed before it was recorded. Work committed and not pushed because a person owes a decision is held.
   */
  outcome?: {
    /**
     * The author is done.
     */
    finished: boolean;
    /**
     * The Primary Reviewer passed all of it. False where the reviewer left a card to a person, whatever the person then decides.
     */
    passed: boolean;
    /**
     * A person approved what the reviewer did not pass: every card, or the whole work in a review of their own.
     */
    approved: boolean;
    /**
     * The commit the work is in; null where it changed nothing or was closed by force.
     */
    committed: string | null;
    /**
     * The work is on the remote's trunk.
     */
    pushed: boolean;
    /**
     * The candidate branch held work went up on once a person approved it, where a gate moves the trunk. Dropped when the next session to close finds the trunk moved and records `pushed`.
     */
    sentTo?: string;
  };
  /**
   * What no review accepted, each for a person to decide: work beyond the plan, a finding still open when the rounds were used up or nobody could judge, a failed final run, work no review read, a change to its plan nobody approved, or a closed session a release would publish unaccepted. Absent where there is none.
   */
  cards?: Array<{
    id: string;
    question: string;
    /**
     * The sentence of the plan it turns on; empty where the reviewer quoted none.
     */
    plan: string;
    /**
     * Why the reviewer would not keep it.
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
     * On a card that is a change to the session's plan nobody approved while it ran: the section as last approved, which the work was reviewed against, and as it was edited.
     */
    change?: {
      approved: string;
      /**
       * Empty where the edit took the section out.
       */
      proposed: string;
    };
    decision?: {
      choice: "approve" | "insert";
      /**
       * The person who decided, by name.
       */
      by: string;
      at: string;
      /**
       * The session the card was sent to, once it is in the plan.
       */
      session?: number;
    };
  }>;
  commit?: string | null;
  /**
   * The router version that registered this session, as its own manifest declares it. Additive and absent on every row written before it existed: a record cannot be back-filled with a version nobody can check, and 'written before the stamp' is a fact the absence states exactly. It answers the question a reader of an old ledger cannot otherwise ask -- which implementation produced this -- and it is the one place that question is answerable, because the orchestrator block names the ENGINE and not the framework.
   */
  frameworkVersion?: string;
  /**
   * The reviewing vehicle THIS session was started with, where its start named one. A session's own, as reviewerModel is: read ahead of the checkout's setting and the machine's default for this session alone, and written to neither. It decides which list the two reviewers are drawn from, which is why it is recorded beside them.
   */
  reviewerTransport?: string;
  /**
   * The Primary Reviewer's model THIS session was started with, where its start named one. A session's own and nobody else's: it is read ahead of the checkout's setting and the machine's default for this session alone, and it writes neither. Absent where the start named none, which is every ordinary Start Session.
   */
  reviewerModel?: string;
  /**
   * The Auxiliary Reviewer's model this session was started with, where its start named one. Read and kept exactly as reviewerModel is. It is here because a one-session author and primary routinely land on the saved auxiliary's vendor, and an auxiliary is never from either.
   */
  auxiliaryModel?: string;
  /**
   * The module(s) the accepted work plan named, by slug, written by the declaring writer for a multi-module solution only. Absent on every session of a single-module repository and on every row written before the vocabulary existed: nothing module-shaped is persisted for that shape.
   */
  modules?: string[];
  /**
   * Retired with the focused checkout: `session start --module` wrote the module and the clone's path, and nothing writes or reads it now. Kept optional so a row recorded before the retirement is still read.
   */
  checkout?: {
    module: string;
    path: string;
  };
};

export type SessionsHandover = {
  engine: string;
  provider: string;
  model?: string;
  /**
   * The effort asked for, by a flag or by the checkout's or the machine's choice.
   */
  effort?: string;
  /**
   * The effort the framework's launch passes, or 'engine default' where it passes none and the value used is not known. Absent on a row written before it was recorded.
   */
  effortUsed?: string;
  /**
   * The context size asked for, as effort is.
   */
  contextSize?: string;
  /**
   * The context size the framework's launch passes, as effortUsed is.
   */
  contextSizeUsed?: string;
  /**
   * The first step this author owed when the session was handed to it: a work-plan step's id, or the run's phase where every step was accepted or none was planned.
   */
  fromStep: string;
  /**
   * Why the person handed the session over, in their words.
   */
  reason: string;
  at: string;
};

/**
 * Omit-null: missing keys are valid; null values and 'unknown' placeholders are not. identityProvenance is derived from the engine by build_orchestrator_block and is never a free choice. 'provider' is a seat DESCRIPTOR; the effective provider is derived at use time by registry lookup on 'model'.
 */
export type SessionsOrchestratorBlock = {
  engine: string;
  provider?: string;
  model?: string;
  /**
   * The effort asked for, by a flag or by the checkout's or the machine's choice.
   */
  effort?: string;
  /**
   * The effort the framework's launch passes, or 'engine default' where it passes none and the value used is not known. Absent on a row written before it was recorded.
   */
  effortUsed?: string;
  /**
   * The context size asked for, as effort is.
   */
  contextSize?: string;
  /**
   * The context size the framework's launch passes, as effortUsed is.
   */
  contextSizeUsed?: string;
  /**
   * How identity was established: 'asserted' for multi-provider engines (Copilot seats), 'direct' for single-vendor engines.
   */
  identityProvenance?: "direct" | "asserted";
  /**
   * The seat conversation ids that produced this session, in first-seen order. ACCUMULATES -- start is idempotent and is re-run after a context reset, which starts a new conversation on the same session. Absent (never [] and never null) on a Direct-API run: 'not captured' and 'captured, and there were none' are different claims.
   */
  seatSessionIds?: string[];
  /**
   * The registration removed the framework's own Stop hook from .claude/settings.json. Present only when it did: the declaration gate exempts that file's change from 'has the work begun' exactly when this says the registration made it, and never for an edit a person made before declaring.
   */
  hookRemoved?: true;
};

/**
 * sessions.json (v5 on-disk write shape)
 */
export type Sessions = {
  /**
   * v5 collapsed the set level out. v4 files are read once by the migration and never written again.
   */
  schemaVersion: 5;
  /**
   * The canonical per-session ledger, ordered by number.
   */
  sessions: SessionsSessionRecord[];
  /**
   * Opaque passthrough set by close --force; preserved across rewrites.
   */
  forceClosed?: boolean;
  /**
   * Recommendation for the next session, written at close.
   */
  nextOrchestrator?: Record<string, unknown> | null;
  /**
   * The commits no session made, which no review has read. The repository's and no session's. Absent until the first start that looked for them.
   */
  outsideCommits?: {
    /**
     * The last commit looked at: a start reads those after it.
     */
    lookedAt: string;
    /**
     * Each commit found, oldest first. A decided one stays, as the record of who let it through or where it was sent.
     */
    commits: Array<{
      commit: string;
      /**
       * Its author, as git has it.
       */
      by: string;
      at: string;
      subject: string;
      files: string[];
      /**
       * The sessions of another line the commit brought that no reviewer's pass can be shown for. Absent on a commit no session is known to have made.
       */
      bypassed?: {
        /**
         * Its line and number, as in kim-mills-12.
         */
        session: string;
        reason: string;
      }[];
      decision?: {
        choice: "approve" | "insert";
        /**
         * The person who decided, by name.
         */
        by: string;
        at: string;
        /**
         * Why the commit may stay unreviewed. On an approval alone.
         */
        reason?: string;
        /**
         * The session that reviews it.
         */
        session?: number;
      };
    }>;
    /**
     * The commits another line's record accounts for: a reviewer passed each session they brought, and its transcript page was there. Oldest first.
     */
    accepted?: Array<{
      commit: string;
      /**
       * Each by its line and number, as in kim-mills-12.
       */
      sessions: string[];
      /**
       * commit: the session's row names this very commit. squash: the passed rows arrived with this code, and nothing ties one to the other.
       */
      as: "commit" | "squash";
    }>;
  };
};
