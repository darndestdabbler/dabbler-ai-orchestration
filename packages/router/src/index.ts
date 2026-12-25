// What a consumer of `dabbler-ai-router` may import: the contract, the
// generated types, and the implementation of the contract. The modules
// BEHIND the contract are not exported -- a caller that reached past
// `Router` would be depending on how the router is built rather than on
// what it answers.
//
// `createInProcessRouter` is the exception that proves it: it hands back a
// `Router`, so the extension gets an implementation without getting a
// module. It is exported here rather than assembled by the caller because
// wiring one would mean knowing which module answers which verb, which is
// exactly the knowledge the contract exists to hold on the caller's
// behalf.

export * from "./contracts/router.ts";
export * from "./contracts/verbs.ts";
export * from "./generated/index.ts";
export {
  createInProcessRouter,
  commandLineFor,
  quoteForDisplay,
  type InProcessRouterOptions,
  type RouterEcho,
  type VerbRun,
} from "./inProcess.ts";
// The one spawn and the one tree kill. A host that runs `dabbler` as a
// child process -- the extension launching `session drive` -- reaches the
// same rule the router applies to its own children (an `.exe` with no
// shell, a `.cmd` shim quoted, its own process group on POSIX) rather than
// restating it.
export { spawnProgram, terminateTree } from "./checks.ts";

// The transports there are, and the variable that outranks a config file's
// answer about which one. The Configuration pane offers the choice and says
// what would shadow it, and a surface with a list of its own would be the
// second copy of a vocabulary -- which is the drift that has already been
// paid for once here, in a phase list that was written down twice.
export { VALID_TRANSPORTS, TRANSPORT_ENV_VAR } from "./config.ts";
// The token a gate that judged nothing carries after its name. It is on the
// contract because the terminal paints a gate row's mark as the bytes pass
// and has to tell "passed" from "judged nothing", which wear the same mark.
// A second copy of the token in the renderer is how the two would come to
// disagree about the same fact.
export { GATE_NOT_APPLICABLE } from "./gates.ts";
// Which router this is, for a host that has to say so. The extension bundles
// the router rather than finding it on PATH, so "run `dabbler version`" is a
// question about a terminal's PATH and not about the router this window is
// using -- and a diagnostic that answered it that way would report the wrong
// program, or none. One string, read from the manifest that declares it.
export { VERSION as ROUTER_VERSION } from "./version.ts";
// The watcher rule, for the same reason: the Dabbler terminal is what
// renders "an instruction is outstanding and nothing has answered it", and
// a renderer that decided it for itself would be a second statement of a
// rule the driver already owns.
export {
  WATCHER_JOB_OUTSTANDING,
  WATCHER_OUTSTANDING,
  WATCHER_QUIET,
  readWatcher,
  treeTouchedAt,
  watcherReading,
  type WatcherInputs,
  type WatcherReading,
  type WatcherState,
} from "./driver.ts";
// The words a stop is read in, and the one rule for "it is moving again",
// for the same reason once more: the Dabbler terminal renders both from
// the run record, and a renderer with a wording of its own is a second
// statement of what the driver already says on stderr and in the status
// projection.
export {
  PULL_ENGINE,
  progressResumed,
  renderStop,
  renderUncollected,
  uncollectedJob,
  type JobPoll,
  type PhaseReading,
  type StopContext,
  type StopRecord,
  type StopRendering,
  type UncollectedJob,
} from "./driver.ts";
// A job that finished and nobody collected, read the one way: the Work
// Explorer's liveness row and the terminal's indicator both said "working"
// over a process that had exited, and this is the reader that says
// otherwise, in the driver's words.
export { readUncollectedJob, type UncollectedJobReading } from "./jobs.ts";
// The threshold that rule is judged against, from the repository's own
// configuration. The operator's editor setting still wins over it -- that
// precedence is the host's -- but the middle tier is the repository's to
// state, and a renderer that fell back to a number of its own would ignore
// a `verification.stalled_after_seconds` somebody set on purpose.
export { stalledAfterSeconds, renderWaiting } from "./progress.ts";
// Re-deriving the solution projection, for the same reason again: it is
// written by the commands that move a declaration and by nothing else, so
// a host watching the DECLARATIONS underneath it has to be able to ask for
// a fresh one. The alternative is a host that reads the module manifest and
// the sibling repositories itself, which is the second implementation this
// export exists to prevent. It writes and never throws on a manifest
// problem, so a broken declaration leaves the last good projection standing
// rather than emptying the view.
export { tryWriteProjection } from "./projection.ts";
// What a session would be run with, asked for at the moment it is rendered
// rather than read out of a file somebody else wrote. It is not in the
// projection any more, for two reasons that point the same way: it was
// 98.4% of that document, and every input it depends on -- the model
// catalog, this operator's preferences -- lives at the USER level, where no
// workspace watcher can ever be told they moved. A reading derived on
// demand is also a reading this router made, so a pane cannot render an
// older router's shape of it.
export { configurationNode } from "./projection.ts";
// The marker an authoring list carries when it is the CLI's own always-
// accepted names rather than anything this machine read. Exported because
// the extension has to know not to REFUSE against it -- a reading that says
// it does not know must not stop an operator -- and a second spelling of the
// word in the extension is a vocabulary with two homes.
export { ENUMERATION_CLI_ALIASES } from "./projection.ts";
// Ask the INSTALLED CLI whether it knows a model, free. Exported because the
// launch an operator presses lives in the extension, and that launch is the
// one Claude Code's exit code cannot protect: it exits 0 when it rejects a
// --model and carries on with something else.
export { preflightRefusedModel } from "./engines.ts";
// How an engine's own CLI is started for a person -- for a session, a consult
// or a Mechanic -- so every interface opens the same program the same way
// and none of them writes the rule again. It starts nothing.
export { dialsInUse, launchDials } from "./session.ts";
export { launchLine, type AuthorDial, type EngineLaunch, type LaunchPurpose, type LaunchRequest } from "./engines.ts";
// Start Session asks the person before a start merges an origin branch that
// shares no history with the checkout, and re-runs the start with this.
export { COMMIT_CHANGES_FLAG, MERGE_ORIGIN_FLAG, STARTING_POINT, UNDO_CHANGES_FLAG } from "./session.ts";
// Whether the session a start would register is a release session: Start
// Session then opens no engine CLI, and asks nothing.
export { releaseSessionToStart } from "./session.ts";
// Resume Session restarts the loop only when no heartbeat says one is driving.
export { loopAlive } from "./drive.ts";
// The Mechanic's delegation and model, each with the layer that decided it,
// and where it leaves its memo: the Configuration rows and the stopped
// session's tooltip read them through the router's one rule.
export { explainMechanic, explainMechanicModel } from "./config.ts";
export { mechanicMemoPath } from "./drive.ts";
// Whether a waiter has read what a session is waiting on: the Dabbler
// terminal says the wait, and the reading belongs to the router that
// defines the beacon.
export { waiterSeenSince } from "./driver.ts";
// The events a read suite is said in, so the Dabbler terminal draws them by
// name rather than by a spelling of its own.
export { TESTS_FAILED, TESTS_NONE, TESTS_PASSED, TESTS_RUNNING, TEST_FAILURE } from "./testOutput.ts";
// WHERE that reading comes from, so a host can watch it.
//
// The catalog and this operator's preferences sit side by side in one
// per-user directory, outside every repository -- which is why no
// workspace-relative glob reaches them, and why a pane that only watched
// the workspace showed a reading nothing could ever invalidate. A watcher
// built on an absolute base can, so the directory is exported rather than
// the conclusion that it is unwatchable.
export { configurationSourceDirs } from "./preferences.ts";
// What a line IS, and the two palettes that answer it. Exported because the
// Dabbler Terminal and a session's committed transcript render the same
// records, and a terminal that decided its own tones would be the second
// statement of a rule -- the drift this package has already paid for once,
// in a phase list that was written down twice. The terminal paints a tone
// as an ANSI escape; the transcript paints it as a CSS class; what the line
// IS is settled in one place.
export {
  EXCEPTIONS_ANCHOR,
  TONES,
  fieldTone,
  humanizeStepKey,
  sessionTranscriptName,
  lineTone,
  verdictTone,
  type PaintedTone,
  type ThemeKind,
  type Tone,
} from "./transcript.ts";
// Where a session's page is, and the section the Work Explorer opens it at,
// by the names the writer uses rather than a second statement of them.
export { TRANSCRIPTS_DIRNAME } from "./journal.ts";
// The Dabbler Terminal's lines, whole: the readers, the formatting and the
// polling that turns a run's records into text. An interface gives it a
// width, a theme and a place to write; `dabbler terminal` prints the same
// lines at a bare prompt, so no editor decides what a line says.
export {
  FRAMEWORK_VOICE,
  HANGING_INDENT,
  RULE_CHAR,
  TerminalLines,
  banner,
  currentActivity,
  divider,
  firstSentence,
  forTerminal,
  layout,
  liveRunPath,
  MechanicLines,
  mechanicCalledNow,
  paint,
  renderSpans,
  routerLine,
  suiteResultSpans,
  uncollectedWords,
  watcherLookMs,
  whoActs,
  type Activity,
  type MechanicLinesOptions,
  type RouterLine,
  type Span,
  type TerminalFormat,
  type TerminalLinesOptions,
  type TerminalNotice,
  type TerminalRecord,
  type TerminalRunRecord,
} from "./views/terminalLines.ts";
// The Work Explorer's rows, whole: the repository a tree is built from, its
// nodes and children, each row's descriptor, and the rule for which actions
// a row offers. An interface turns the rows into its own tree items.
export {
  ICON_FILES,
  REPOSITORY_ACTIONS,
  ROLLBACK_REASON,
  SESSION_ACTIONS,
  STOP_REASON_BLANK,
  WORK_STEP_PREFIX,
  actionToken,
  cancelConfirmation,
  cancelReason,
  checkStopConfirmation,
  childrenOf,
  descriptorFor,
  hasSessionsRoot,
  handoverReason,
  hasStandingStop,
  offeredRepositoryActions,
  offeredSessionActions,
  reportStopConfirmation,
  repositoryNodes,
  restoreConfirmation,
  restoreReason,
  rollbackConfirmation,
  rollbackDetail,
  sessionCannotClose,
  sessionRowLabel,
  sessionsDirOf,
  stopReason,
  tokenMatcher,
  waiveReason,
  workExplorerRepository,
  type ActionConfirmation,
  type ActionEffect,
  type ActionOpens,
  type ActionReason,
  type OfferedAction,
  type RollbackFacts,
  type IconSpec,
  type RepositoryNode,
  type RowDescriptor,
  type SessionNode,
  type SessionsRepository,
  type SessionsSource,
  type WorkExplorerNode,
} from "./views/workExplorer.ts";
// What a person owes: the list the panel below the Work Explorer shows.
export { owedView } from "./views/owed.ts";
export type { Owed, OwedCard, OwedGroup, OwedItem, OwedWay } from "./generated/owed.ts";
// A choice's `dabbler configure` command, read back as what it writes: the
// extension runs a chosen one through the in-process router.
export { parseConfigureArgs } from "./cli/configure.ts";
// The Configuration section's rows: its nodes and children, each row's
// descriptor, the words the rows and the pickers share, and the readings the
// rows need beside the configuration itself.
export {
  CONFIGURATION_ACTION_TITLES,
  ENUMERATION_WORDS,
  KEEP_AS_MACHINE_DEFAULT,
  LAUNCHABLE_ENGINES,
  MACHINE_DEFAULT_MEANS,
  MECHANIC_MODES,
  REVIEWER_HELP,
  ROLE_COMMANDS,
  ROLE_HELP,
  ROLE_LABELS,
  chosenEngineOf,
  configurationChildren,
  configurationContext,
  configurationDescriptor,
  configurationSetAction,
  DIAL_ROWS,
  configurationView,
  keepAsMachineDefaultAction,
  configureScope,
  mechanicChoicesOf,
  modelChoiceWords,
  readConfiguration,
  SAME_AS_AUTHORING,
  settableRows,
  providerRelationWord,
  whoseChoice,
  type ConfigParticipant,
  type ConfigRoleName,
  type ConfigurationContext,
  type ConfigurationCredential,
  type ConfigurationEngines,
  type ConfigurationIcon,
  type ConfigurationModel,
  type ConfigurationNode,
  type ConfigurationRecord,
  type ConfigurationRole,
  type ConfigurationRowDescriptor,
  type ConfigurationTransport,
  type ConfigurationVehicle,
  type DecidedLayer,
  type ProjectionConfiguration,
} from "./views/configuration.ts";
// Which files each view is read from: an interface builds its watchers and
// its cache key from this rather than keeping its own list.
export {
  followedPaths,
  followedPatterns,
  type FollowedPattern,
  type FollowedView,
} from "./views/follow.ts";
