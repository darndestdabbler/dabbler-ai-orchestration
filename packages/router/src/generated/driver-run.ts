// Generated from driver-run.schema.json by packages/router/src/schema/generate.ts.
// Do not edit: the schema is the source, and `npm run check:types` fails
// when this file no longer matches it.

/**
 * The phase names a run may carry. `work` is what the driver writes and what the Work Explorer has always called the row; `steps` is the name it was written under before session 140 and is kept because every run already on disk carries it. No writer emits `steps` and every reader accepts it -- the retired-`ROW_WAIVE` shape -- and nothing rewrites a record that exists.
 */
export type DriverRunPhase = "plan" | "work" | "steps" | "preverify" | "verify" | "dispositions" | "fix" | "run-of-record" | "land" | "gate-wait" | "publish" | "close" | "log" | "complete";

export type DriverRunStopKind = "budget" | "rejected-thrice" | "blocked" | "engine" | "tree" | "tests" | "verification" | "funds" | "land" | "publish" | "unserved" | "close" | "interrupted" | "crash";

/**
 * Which refusal this was, where the kind is too coarse to act on. A kind says which bound the loop met; four unlike things meet the `verification` bound, with four actors and four next moves, and a surface keyed on the kind alone renders one sentence for all of them. Optional and closed: a stop with no code is its kind, which is what every run written before this member is, and a new refusal is named here before it can be recorded.
 */
export type DriverRunStopCode = null | "no-verdict" | "provider-unreachable" | "reviewer-unreachable" | "dispute-refused" | "cap-unresolved" | "cap-disputed" | "cap-reviewed" | "cap-terminal-tree-moved" | "judgment-requested";

/**
 * The work-plan step the loop was on when it halted, or null when it was not on one -- a verification round, the suite, the close. Two stops on different steps are not the same stop however alike their reasons read.
 */
export type DriverRunStopStepId = string | null;

/**
 * driver/run.json (where a driven session's loop is, and why it stopped)
 */
export type DriverRun = {
  /**
   * Frozen at v1. A reader that finds any other value refuses the file rather than interpreting it.
   */
  schema_version: 1;
  session_number: number;
  /**
   * The adapter the engine is reached through, by name. A re-run with a different one is refused: one engine's session store carries the run.
   */
  engine: string;
  /**
   * Where the loop is. A re-run enters here; `complete` means the close ran and nothing is left to do. `publish` sits between the land and the close, and runs only for a session whose plan declared it releasable: packaging asks the close's own gates, and neither `working_tree_clean` nor `pushed_to_remote` passes before the commit and the push, so it cannot run earlier. `log` sits between the close and `complete` and renders this session's transcript: a record describing a verified tree can only be committed once that tree is, which is why it is a phase of its own and not part of the close. It is the one phase that cannot stop a session -- a record of the run is not the run.
   */
  phase: DriverRunPhase;
  /**
   * The step the driver made up rather than read from the plan -- the fix after a red run of record -- while its answer is outstanding, and the phase its acceptance sets. Written when the step is issued and cleared when its report is accepted, so the call that resumes the run judges the outstanding answer before any phase's own work. Without it the run-of-record phase re-entered from its head on the resuming call, ran the suite again and landed: the fix was never judged, its checks never ran and the repaired tree was never verified. Null or absent when there is none; a plan step needs no such entry because the plan itself is walked on a resume.
   */
  pending_step?: {
    id: string;
    ask: string;
    /**
     * The phase the step's acceptance sets.
     */
    then: DriverRunPhase;
  } | null;
  /**
   * An older run's member, written and read by nothing: the plan checks no fix was measured against, while a step's checks were run again at every fix.
   */
  set_aside_checks?: {
    owner: string;
    argv: string[];
    /**
     * Every check of the owner step, as they stood when the reading was taken. The entry holds only while the step still declares exactly these: a person's amendment of it puts its new checks in front of the next fix.
     */
    step_checks: string[][];
  }[] | null;
  /**
   * The seq of the instruction last issued, so the next one is monotonic across re-runs.
   */
  seq: number;
  /**
   * How many times the engine has been invoked for this session, across re-runs. On a seat each one is a premium request.
   */
  invocations: number;
  /**
   * The bound `invocations` is held under. Reaching it stops the loop and closes nothing; continuing is a re-run with a larger bound, which is a decision to spend more.
   */
  max_invocations: number;
  /**
   * The work-plan steps whose reports were taken, done or blocked, in order. A re-run skips them.
   */
  accepted_steps: string[];
  /**
   * Those of `accepted_steps` that were reported blocked: shown as blocked, and passed over for the next step. Absent when none was.
   */
  blocked_steps?: string[];
  /**
   * The tree object the working tree was at when the last report was taken, from which the files a step changed are recorded. Null before the first step.
   */
  baseline_tree: string | null;
  /**
   * The commit HEAD was at when the plan was accepted. A session whose HEAD is still this commit, which has no verification round and whose working tree differs from HEAD in nothing but the framework's own files, changed nothing: it closes without a round. Null or absent before the plan is accepted.
   */
  plan_head?: string | null;
  /**
   * Null while the loop runs or after it completed. Set when it halted short of the close, with the reason in words; the session stays in flight and this is what the operator reads.
   */
  stop: {
    /**
     * Which bound the loop met: the invocation budget; a plan or a disposition refused three times (in an older run, a step); the engine reporting `blocked`; the engine failing to run; a working tree that already carried changes when the declaration was made, which is the tree's stop and not the engine's; a test run the framework could not hand back; a verification round that neither passed nor produced findings to dispose; the commit or push; packaging refusing or failing to reach the feed; the close's gates; a person asking it to stop (`session interrupt --stop`, with their reason); the loop dying with no stop recorded, twice restarted by a waiter at one point without getting past it (`crash`, the one kind a waiter writes rather than the loop).
     */
    kind: DriverRunStopKind;
    code?: DriverRunStopCode;
    reason: string;
    at: string;
    step_id?: DriverRunStopStepId;
    /**
     * Whether this bound has been met like this before. `deadlock` is the same kind, the same step and the same reason as the stop immediately before it -- the loop is not making progress, and no number of re-runs will change that by itself. It is optional so that a run written before this field is still a run this reader opens; its absence means nothing was classified, not that the stop was a first.
     */
    class?: "first" | "deadlock";
  } | null;
  /**
   * What actually answered, once per engine execution, oldest first and capped. The question is whether the model an operator picked is the model that ran, and it is recorded HERE rather than in a structure of its own because an engine execution already has a record: this one. Each entry is a reading of what the engine said about itself, never of what this framework asked for and hoped.
   */
  model_evidence?: Array<{
    /**
     * Which execution of the engine this is, matching `invocations` at the time it ran.
     */
    invocation: number;
    /**
     * The model id this invocation asked the CLI for, spelled as the operator chose it. Null where none was named and the engine's own default ran.
     */
    requested: string | null;
    /**
     * The id the ENGINE says answered. Null is 'the engine did not say', which is a different fact from 'it served what was asked' and never collapses into it: a Copilot seat reports no conversation id, so its own events file cannot be tied to this invocation, and the newest file on disk is the wrong one whenever two sessions run.
     */
    served?: string | null;
    /**
     * The undated canonical the engine resolved to, where it named one. Claude Code's `modelUsage` carries `canonicalModel` beside a dated key.
     */
    canonical?: string | null;
    /**
     * Every model the engine named for this execution. More than one means a run that used several -- a subagent adds one -- and `served` is then null, because 'the model that ran' has no single answer and picking one would invent it.
     */
    named?: string[];
    /**
     * How this was learned. 'served' is the engine's own statement of what ran; 'echo' is a repeat of what it was told, which can establish a substitution and can never establish fidelity.
     */
    evidence?: "served" | "echo";
    /**
     * What this execution establishes, by the one rule in selection.ts. An ALIAS request grades 'not-known' rather than 'substituted': `--model haiku` came back `claude-haiku-4-5-20251001`, which is the CLI resolving its own alias, and an alias names no specific model for a substitution to have happened to.
     */
    fidelity: "honoured" | "substituted" | "not-known";
    /**
     * Why the evidence is what it is, where that is not obvious from the fields -- a transport that cannot be correlated, or a run that named several models.
     */
    note?: string;
    at: string;
  }>;
  /**
   * The stops this run has already met, oldest first and capped -- the oldest is dropped rather than the newest, because what a deadlock is read from is the recent end. It is here, and short, because `run.json` is state: the history of a run is its transcripts, and this is only enough of it to see the loop going nowhere.
   */
  stop_history?: {
    kind: DriverRunStopKind;
    code?: DriverRunStopCode;
    /**
     * The stop's own reason as the loop raised it, undecorated. What `stop.reason` shows a person may say more; this is what the next stop is compared against, and a comparison against a decorated reason would never match twice running.
     */
    reason: string;
    at: string;
    step_id?: DriverRunStopStepId;
  }[];
  /**
   * The rewinds this run has already made: a later phase refused on an earlier phase's evidence, and the loop went back and remade it. Here for the same reason `stop_history` is, and it is NOT the same list -- a rewind is not a stop, throws nothing, and is therefore invisible to the deadlock classifier. One rewind per distinct refusal is the bound: a refusal already in this list means going back did not fix it, and the loop stops instead of remaking the same evidence forever.
   */
  rewinds?: {
    /**
     * The phase the run was sent back to.
     */
    to: string;
    /**
     * The refusal that sent it there, undecorated, as the next rewind is compared against.
     */
    reason: string;
    at: string;
  }[];
  /**
   * Fixes a Mechanic made after the land, each taken as an intervention and sent back to verify so it is reviewed and landed like any change. Kept whole, not capped: the close lists every one.
   */
  interventions?: {
    at: string;
    /**
     * The phase after the land the fix was found in.
     */
    phase: string;
    /**
     * The heading of the fix's entry in the mechanic log.
     */
    reason: string;
    /**
     * The paths the fix moved.
     */
    files: string[];
  }[];
  /**
   * Every time the framework called in the Mechanic without the person, oldest first. At most one per stop and two per session; kept whole, so the budget is read off the record.
   */
  mechanic_attempts?: Array<{
    at: string;
    /**
     * The kind of the stop the Mechanic was called in on.
     */
    kind: string;
    /**
     * The stop's code, where it had one.
     */
    code?: string | null;
    /**
     * The stop's reason, as recorded: what makes it the same stop when it is met again.
     */
    reason: string;
    /**
     * The phase the stop stood in; the session leaving it is the fix clearing the stop.
     */
    phase: string;
    /**
     * The Mechanic Model it was launched on; null where the engine's own default ran.
     */
    model: string | null;
    /**
     * The working tree as it stood before the Mechanic started, which a failed attempt is restored to.
     */
    before_tree: string;
    /**
     * The paths the Mechanic moved.
     */
    files?: string[];
    /**
     * The step baseline before the Mechanic's fix moved it, which a failed attempt puts back.
     */
    baseline_before?: string | null;
    /**
     * open until the session moves past the stop (cleared) or the attempt runs out or the stop comes back (failed, and undone).
     */
    outcome: "open" | "cleared" | "failed";
  }>;
  /**
   * Retired with the focused checkout: nothing writes or reads it now. Kept optional so a run recorded before the retirement is still read.
   */
  suites_owed_elsewhere?: {
    suite: string;
    /**
     * The module whose own session runs it.
     */
    module: string;
  }[];
  /**
   * The stop the run resumed past, until the phase moves on. Set by the resume that clears `stop`, and cleared by the first phase change after it -- the one honest 'progress resumed', said exactly once -- or by a new stop landing first, which is spoken as its own pause. On the record rather than in memory because under the pull every `next` is a fresh process, and the process that resumes is never the one that advances. Optional: a run written before this member is a run this reader opens, and its absence means nothing was resumed past.
   */
  resumed_from?: {
    kind: DriverRunStopKind;
    at: string;
    step_id?: DriverRunStopStepId;
    /**
     * The phase the stop stood in, which a resume re-enters. Progress is the loop leaving it.
     */
    phase: string;
  } | null;
  /**
   * What the unattended ladder found, once per impasse. Optional and absent under the pull: an attended engine calls `dabbler triage` itself, and the framework does not spend a provider call on behalf of somebody who is sitting right there.
   */
  triage?: {
    /**
     * The stop reason the ladder was climbed for, undecorated. A re-run that reaches the same impasse does not ask again: the answer would be the same one, and the second call is spent for nothing.
     */
    for_reason: string;
    for_step?: DriverRunStopStepId;
    /**
     * How many advisers were asked before the ladder ended, one per rung. It ends at a classification or at the human; no rung loops.
     */
    rungs: number;
    /**
     * What the adviser called it, or null when none could say -- which is a fact about the ladder and not a missing value.
     */
    classification?: string | null;
    /**
     * The model that classified it and the provider it answered on, for a person deciding how much weight to give the opinion.
     */
    adviser?: string | null;
    /**
     * The change an adviser proposed, kept whole because the stop prints it as the command a person would type: the proposal lives in one process and the person who answers is in another. Nothing here is applied by the framework -- it is what a person needs in order to type `dabbler session plan amend` themselves, or to decide not to.
     */
    amendment?: {
      step_id: string;
      files?: string[];
      checks?: {
        argv: string[];
      }[];
      reason: string;
      relaxes_a_gate: boolean;
    } | null;
    at: string;
  } | null;
  /**
   * How many times the outstanding answer has been refused, out of the three a step is allowed. It is here rather than in a local because a pull-mode call -- `dabbler session next` -- ends between the refusal and the answer, and a count a process holds is a count that resets every time the person's CLI comes back.
   */
  rejections?: number;
  /**
   * How many times this run has answered a verify refusal by going back to the pre-verification phase rather than stopping. `verify` refuses when the targeted evidence does not match the tree, and running the affected tests again is exactly what makes that precondition true -- so the driver heals it instead of stopping in a phase it would re-enter forever. It is counted, and on disk rather than in a local, because a gate the preverify phase CANNOT satisfy would otherwise loop between the two: past the bound the driver stops and hands the operator verify's own reason.
   */
  preverify_heals?: number;
  /**
   * How many accepted fixes of a red run of record in a row moved nothing in the tree. A no-change fix runs the suite again, which is right once for a cause outside the tree -- a lock a stray process held, a flaky test -- and a loop after that: at two the run stops instead of running the suite a third time. Any fix that moves the tree resets it. Absent is zero.
   */
  no_change_fixes?: number;
  /**
   * Which driver holds this run. Every process that resumes the loop takes the lease by writing epoch+1 before its first move, and every later save is compare-and-swap against the disk: a save whose in-memory epoch is behind the file's is a stale attempt -- on 2026-09-02 two drivers wrote one run and phases were skipped silently -- and it stops instead of advancing state. Absent on records from before the fence; read as epoch 1.
   */
  lease_epoch?: number;
  /**
   * The one long-running thing the framework has started and has not yet collected, or null. Long work is never awaited inside a call: a verification round, the complete suite and the close each outlast an engine's tool timeout, so they are started detached and the following call reports progress or the result.
   */
  job?: {
    /**
     * What the framework is running, in the words the instruction shows: a verification round, a suite's run of record, the close.
     */
    name: string;
    /**
     * The program and its arguments, spawned with no shell.
     */
    argv: string[];
    pid: number;
    /**
     * Where the job's output is being appended, repository-relative -- the path a `wait` hands back.
     */
    log: string;
    /**
     * The file the runner writes the exit code into when the job ends, repository-relative. Its presence is what tells a finished job from a running one; a pid alone cannot, because pids are reused.
     */
    status: string;
    started_at: string;
    retry_after_seconds: number;
    /**
     * How long this job usually takes in this repository: the median of the suite's last passing runs at this stage. Absent where the job is no suite or none has passed here.
     */
    usual_seconds?: number;
  } | null;
  /**
   * Who this session is waiting on, since when, under what bound, and when it last actually moved. Written by the loop wherever it begins to wait and replaced at each transition, so it is never stale and never says two things at once; read by `dabbler status`, the Work Explorer's session row and the Dabbler terminal, which derive none of it a second time. Null or absent means nothing is waiting -- the loop is working, or the session is over.
   */
  waiting?: {
    /**
     * Who this session is waiting on. Exactly one is true at a time: the author owes an answer, a framework job is running, or a person owes something. It is one member rather than three so that no surface can render two waits at once, and none can render none.
     */
    owner: "author" | "job" | "person";
    /**
     * What the wait is for, in the words a surface shows: the step an answer is owed for, the job that is running, the situation a person is asked to resolve.
     */
    for: string;
    /**
     * When this wait began.
     */
    since: string;
    /**
     * When the wait is over the bound it is held to, or null where it has none. A framework job runs against a deadline; an author is told and never failed, and a person is never on a clock at all.
     */
    by: string | null;
    /**
     * When a persisted milestone last changed -- a phase, an accepted step, a recorded round, a job started or collected. NEVER a heartbeat: a beat says a process is alive, which is the very thing a session waiting six hours on nobody also says.
     */
    last_progress: string;
    /**
     * Retired: nothing writes it. Whether a waiter has read what the author owes an answer for is a READING, taken where it is read -- `dabbler session wait` stamps a beacon as it hands an instruction over, and a stamp later than this wait's `since` is the AI having received it. Stored, it went stale: under the pull no process runs between an instruction and its answer to refresh it, so a session whose instruction had been delivered went on saying nobody had read it. Kept optional and readable so a run recorded while it was written still opens.
     */
    waiter?: boolean;
  } | null;
  /**
   * The round cap and transport this session verifies under, as the call that opened the run named them. They belong to the run rather than to a call: under the pull the call that eventually starts verification is not the one the person typed them on -- it is whichever `dabbler session next` happens to reach that phase, following an `answer_command` that names neither. A later call may name them again to change them.
   */
  verification?: {
    max_rounds?: number | null;
    transport?: string | null;
  } | null;
  /**
   * The engine's own conversation, by the id it reported on its first invocation. A resume names it; nothing here asks an engine for its most recent session, because the most recent one in a directory can be somebody else's.
   */
  engine_session_id?: string | null;
  started_at: string;
  updated_at: string;
};
