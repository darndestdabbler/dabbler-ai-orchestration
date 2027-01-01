# Changelog

All notable changes to Dabbler AI Orchestration are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

> **This file is the changelog.** An earlier framework partitioned
> unreleased entries into `changelog.d/` fragments and rendered them with
> a command that no longer exists; that directory is empty and the
> renderer went with the implementation it belonged to. Entries are
> written here, in a version section, by the session that carries the
> release.

## [Unreleased]

## [4.4.0] — 2027-01-01

### Added

- **A second developer has a line of sessions of their own.** Two people who
  ran sessions in one repository wrote the same plan and the same records, and
  took the same numbers. Now a person who is not the author of the main line
  can have their own: a folder in `docs/sessions/` named from their git name,
  with its own plan, its own numbers from 1, and its own transcripts. Its
  sessions are named `kim-mills-12`.

  The first start asks once which line to use. In VS Code and in Visual Studio
  it is a dialog with two buttons, **Use My Own Line** and **Use the Main
  Line**; in a terminal, answer with `dabbler session start --line own` or
  `--line main`.

  Both Work Explorers show the line this checkout is on first, with its name
  beside the repository's. Every other line is a closed row below it. Open one
  to see its sessions and read its files; nothing on it can be started,
  stopped or changed from there. A repository with one developer stays exactly
  as it is. Releases are run on the main line. See *A line of your own* in
  `docs/driving-a-session.md`.

- **Work reviewed on a person's own line is accepted when it is merged.** The
  next start on the main line reads the line's record. A session is accepted
  where its row says a reviewer passed it and its transcript page is there, and
  it is not reviewed twice. One that used up its rounds, was closed by force,
  was passed by a person in place of a reviewer, or has no page joins the
  commits made outside a session in **Waiting on You**, named by line and
  number with the reason, and a release refuses until it is decided. Merge a
  line with a merge commit: after a squash the record can show only that passed
  sessions arrived with the code. See *When a line is merged* in
  `docs/driving-a-session.md`.

- **A page for teams.** `docs/guide/teams.md` says how a second developer begins,
  how a line is merged and what the maintainer sees afterwards, with commands to
  copy and a sentence for a project's `CONTRIBUTING.md`.

### Fixed

- **Work done with Dabbler in a fork is listed when it is merged.** Dabbler
  lists code committed outside a session, and passed over any commit whose
  message carries `Dabbler-Commit: framework`. A contributor's own Dabbler
  writes that line too, so their merged work was never listed, and a release
  could publish code no session here had reviewed. A commit is now passed over
  only where this repository's `sessions.json` accounts for it, or where it
  changes only the session records.

  The framework accounts for its own commits outside a session as it makes
  them, so a version stamp, a `dabbler configure` choice or a
  `dabbler bootstrap` refresh is followed by a small commit of
  `sessions.json`. Commits an earlier start has read are not read again. A
  choice configured with an older version since your last session may be listed
  once: approve it.

## [4.3.0] — 2027-01-01

### Changed

- **A test suite runs only when the session changed something it covers.** After
  the review, the framework used to run every suite in `dabbler.yaml` whatever
  the session had changed. It now runs the ones whose `covers` names a changed
  file, and a session that changes only documents usually runs none. The Dabbler
  terminal and the session's record name each suite that was not run, and why.
  A release still runs every suite whole.

  **What to check in your project.** A file no suite covers no longer runs
  anything until the next release. Where your tests depend on a file outside
  the folders in `covers`, such as a lock file or a shared build file at the
  root, add it to the `covers` of each suite it can break.

## [4.2.1] — 2026-12-28

### Added

- **The guide has a page on desktop notices.** It says what raises one, how to
  set the Dabbler Notifier up with one Windows account or two, and what to do
  when nothing shows or sounds.

### Fixed

- **Two sessions that pause together are both shown on the desktop.** A notice
  could be lost when VS Code was busy for a moment just as it was sent. The
  Dabbler Notifier and the Dabbler terminal now wait for it, and where a notice
  is lost all the same, the Dabbler terminal says so once in a session. Take
  the Notifier of this version too.

- **Each pop-up has its own chime.** Windows shows one pop-up at a time, and
  the second one's chime used to play while the first was still up, so the
  second came up silent. Its chime now waits for it.

- **`dabbler session report --blocked` says how a blocked step is reported.**
  It used to answer "expected one argument", as if there were such an option.

## [4.2.0] — 2026-12-26

### Added

- **A session that pauses or ends is sent to your Windows desktop.** The
  message goes to the Dabbler Notifier over a local pipe, so it arrives even
  when VS Code runs under another account. Where the Notifier is not running,
  the Dabbler terminal says so once in a run and the session goes on.
  `dabbler configure --desktop-notices off` turns it off on this machine.

- **The Dabbler Notifier shows those messages.** It is a small Windows tray
  program, new in this version, that you start on your own desktop. Each
  message is a notification under the name Dabbler, titled with the repository
  and the session, with one chime for a session that needs you and another for
  one that ended. A session has one entry in the notification center, and the
  newest message takes its place. Click a message, or its entry later, and the
  VS Code window it came from comes forward; where two windows have folders of
  the same name open, or none does, nothing moves and the log says why.
  Right-click its icon to mute it for an hour
  or until you turn it back on, set the volume, send a test notification,
  start it with Windows, or open its log. Sounds of your own go in its settings
  file. It is an unsigned zip on this version's GitHub Release, and the quick
  start says how to start it and how an organization signs it.

- **You are told when the AI has gone silent.** Where the AI owes an answer
  and no file has changed for half an hour, the editor warns you and the
  Notifier shows it, and again at each further half hour. The AI may have
  stopped, or may be waiting for an answer in its chat. It was said only under
  `dabbler session run --mailbox` before. `verification.stalled_after_seconds`
  or the editor's own setting changes the half hour.

### Changed

- **Visual Studio says when a session was cancelled.** Its bar for a session
  that ended now comes from the router, which covers a cancel as well as a
  close: the pause bar goes, and the session's engine ends.

## [4.1.0] — 2026-12-25

### Added

- **Code committed outside a session is yours to decide.** A session start
  now lists the commits no session made, and goes on. They are one item in the
  **Waiting on You** list, in VS Code and in Visual Studio, naming each commit,
  who made it and its files. **Approve** asks for your reason and records it
  with your name. **Insert session** has a session of its own review them. A
  release waits until they are decided. Commits made before your first start on
  this version are not listed.

### Removed

- **The Mechanic.** It has been off by default since 3.47.0, and none of the
  sessions we have records of since then called it in. **Open a Mechanic**, its two Configuration rows, its terminal and
  `dabbler configure --mechanic` are gone from both extensions and the
  command line. If a repository's `.vscode/settings.json` or this machine's
  preferences still name `dabbler.mechanic` or `dabbler.mechanicModel`, a
  session start says so, reads nothing from them and carries on; delete the
  line. A `mechanic-log.md` you already have is yours to keep.

- **`dabbler verify step open`, `close`, `status` and `amend`, and
  `dabbler verify prepare`.** No session used them. The commit guard they sat
  beside, which the pre-commit hook runs, is unchanged.

### Changed

- **A refusal says which rule it was made for.** Ten rules can stop a session
  or refuse an answer, and the message now ends with the rule's number and the
  rule in a sentence. A message with no number means something did not work,
  such as a tool that is not installed, and says what to do next.
  `docs/rules.md` in the Dabbler repository lists the ten.

- **Report this stop to Dabbler calls no model.** The report's Problem and
  Suggested fix sections are yours to write. They used to be drafted from the
  Mechanic's log and checked by the Primary Reviewer.

- **Every commit Dabbler makes says so.** Its message ends with
  `Dabbler-Commit: framework`.

- **A rollback undoes landed sessions in one commit** that lists what it undid,
  where it used to add one revert for each.

- **Files changed after a session's commit go back to review.** They are read
  by the reviewer like any other change. A release session, which has no
  review, stops and asks for the change to be undone.

### Fixed

- **A window still running an older version says to reload.** After an update,
  a window you had not reloaded could show "Execution record unreadable" for a
  session whose record was sound. It now shows **Reload this window**, with the
  version running and the version installed. A record that really is damaged is
  shown as before.

- **A review by a Microsoft model is no longer refused as too large when it
  fits.** A prompt sent to one of Microsoft's models through the Copilot seat
  was held to a general limit of 200,000 tokens. It is now held to Microsoft's
  own, 922,000.

## [4.0.0] — 2026-12-25

### Added

- **What is waiting on you is one list, in one place.** A **Waiting on You**
  panel appears below the Work Explorer while a session is stopped on you, and
  the extension's icon shows the count, from the moment the window opens. Each
  item says what is owed and since when, opens a page with the whole of it,
  and has its ways on beneath it: click one to take it, with no command to
  type. Visual Studio shows the same list above its Work Explorer's tree,
  `dabbler view owed` prints it, and `dabbler status` includes it.

- **Work beyond the plan is yours to decide, and it no longer stops the
  session.** Where the reviewer finds work the plan did not ask for and the
  author wants to keep it, the session finishes held: tested, committed and
  not pushed. Each item is a card in the **Waiting on You** list, in VS Code
  and in Visual Studio. Pick **Approve** or **Insert session** under each, and
  one **Apply** says what will happen before it acts. When every card is
  approved the framework pushes, and the record names you, never the reviewer.
  Cards you send go into one session inserted next in the plan, and the
  framework pushes both when it passes. No session starts past an undecided
  card, and no release past an open one. No command takes a decision.

- **You can change the plan while a session runs.** Edit the running session's
  section of the session plan and a card in **Waiting on You** shows the text
  last approved beside the edit, compared side by side in VS Code and in Visual
  Studio. Approve it and the author is told at its next instruction, and the
  whole change is reviewed against the new text. Until you do, the author and
  the reviewer work to the text last approved, and an edit nobody approved
  leaves the session committed and not pushed.

### Changed

- **A review that runs out of rounds no longer stops the session.** A session
  gets three review rounds instead of seven, and no extra one after them. What
  is still open then becomes a card in **Waiting on You**: a finding, a final
  test run that failed, or work no review has read. The session finishes held,
  committed and not pushed, until you decide each card.

- **A dispute nobody can judge no longer stops the session either.** Where no
  third vendor can be reached, it goes on a card.

- **Going past a review that cannot be made finishes the session held.** After
  `dabbler session waive` at such a stop, a card says which review it went
  without.

- **A release no longer sends you to buy a review of an older session.** If a
  session closed since the last release was never accepted by a review, starting
  the release puts one card on it and waits for your decision.

### Removed

- **The refusal of `dabbler session plan` while a session runs**, and the
  finding a person had to settle whenever the session's plan had changed: an
  edit is a card now, and the reviewer raises nothing about it.
- **Five commands that ended a review at its limit.** Each refuses and says
  what to do now.
  - `dabbler verify reopen`: decide the card; **Insert session** is how more
    review is had.
  - `dabbler verify person-review`: read the work, then **Approve** its card.
  - `dabbler verify adjudicate`: nothing to do; the framework has each dispute
    the reviewer keeps judged by a third provider.
  - `dabbler verify judge`: decide the card.
  - `--max-rounds`, on `verify` and `session plan amend`: set
    `verification.settings.max_rounds` for the repository.
- **Five stops**: `cap-unresolved`, `cap-disputed`, `cap-reviewed`,
  `cap-terminal-tree-moved` and `judgment-requested`. A session an older
  version left at one carries on with `dabbler session next`.

### Fixed

- **A large change's review fits the reviewer it is sent to.** The size of
  the change was measured by itself, so one that fitted could still make a
  prompt too large, and the session stopped saying the reviewer's service had
  not answered. Now the unchanged lines around each edit are reduced until the
  whole prompt fits, and no changed line is left out. A change that still does
  not fit stops with its size, the most it may be, and the two ways on: a
  smaller session, or a reviewer with a larger window. The change has no fixed
  limit of its own any more, unless `AI_ROUTER_VERIFY_MAX_EVIDENCE_CHARS` is
  set.

- **A session stopped because no reviewer can be reached can read the model
  list.** That stop names `dabbler discovery refresh` as a way on, and the
  command refused because a session was in flight. It now runs from that stop,
  as does `dabbler copilot refresh`; in any other session it is still refused.

- **A release no longer owes a review because its record files were
  committed.** Starting a release leaves `sessions.json`,
  `activity-log.json` and `project-work-plan.md` modified. Committing them by
  hand while the suites ran had the publish refused for want of a review, and
  a review refused because there was nothing to read. A commit of only the
  files the framework writes for itself now counts as no change. A commit
  that touches any other file still does.

## [3.48.0] — 2026-12-24

### Changed

- **The build, the lint and the tests run once, after the review passes.**
  Declared build, type-check and lint commands used to run before every
  review round, and a red one refused the round. Now they run with the
  suites, on exactly the files to be committed. A failure goes to the author
  as one step with its output; then the whole change is reviewed again and
  the run is made again. A build failure is therefore found later than it
  was, and costs another review.
- **A moved build target no longer refuses a review** in a repository set to
  `posture: maintenance`. The reviewer is told of it, and of a new file its
  project does not list, and judges it.
- **A test result cannot be typed.** `dabbler test-evidence record` refuses;
  `dabbler test-evidence run` runs the declared command and records what it
  exited with.
- **A step is reported done or blocked, and nothing is run at it.** The
  framework used to run a step's own checks and the tests named after what
  it changed at every report, compare the list of files, and refuse the
  report on any of them. Now it takes the report. A test failure the author
  missed is found when the suites run after the review, and costs a fix and
  another review. A plan that still names files and checks is accepted, and
  they are read by nothing.
- **A blocked step no longer stops the session.** It is shown as blocked and
  the next step is handed over, unless the author says none can follow. A
  session whose steps were blocked and that changed nothing still stops.
- **The author changes the steps it has not reported yet**, with a reason
  and no person: `dabbler session plan amend --remaining-file`. The
  `--step`, `--files` and `--checks-file` forms are gone.
- **`dabbler session rebaseline` is gone**, with the stop after three
  refusals of a step, which are what it was for.
- **Every review round is of the whole change.** A round after the first
  used to show the reviewer only what had changed since the round before,
  so its verdict rested on an earlier round having read the rest. Every
  round now shows everything the session changed since it started, with
  each earlier finding, what the author answered and any judgment. A later
  round therefore reads more and costs more: on the author's own machine
  the middle one of 345 sessions goes from about 15,000 characters to about
  67,000. A session in progress when you upgrade gets a whole round next.
- **Work past the plan is a serious finding.** The reviewer used to treat
  work the plan did not ask for as a minor note, unless the plan's
  Non-goals named it. Substantial work that serves nothing the plan
  section asks for now blocks, and the author removes it or rejects the
  finding with a reason. Tidying and supporting work are not findings.
- **The reviewer is shown up to five one-line warnings.** Test files or
  test settings changed; code changed that no test is named after; the
  plan changed during the session; what the project builds for changed;
  the project depends on a neighbouring source folder. None of them
  refuses anything.

### Added

- **A plan section can say what it serves.** A line beginning `Refs:`, as
  in `Refs: REQ-12, #340`, is copied into the session's record and its
  commit message, where your tracker can read it. Dabbler does not check
  it.

### Fixed

- **An authoring model is saved with its engine.** A repository could hold
  a model and no engine. When this machine's default engine changed, the
  next session there would not start, because the new engine did not list
  the model. Saving a model now saves the engine beside it, where the
  repository names none. If a repository already holds a model alone, choose
  its model once more and the engine is saved too.
- **An engine and its model can be changed in one command.** A model named
  beside an engine in `dabbler configure` is now checked against that engine.
  It was checked against the engine already chosen, so a right pair could be
  refused and a wrong one saved. This holds for the Mechanic's model too.
- **This machine's default model is used only with its default engine.** A
  repository that chose another engine used to be given it anyway. Now it
  is treated as having no model chosen.
- **A session in progress keeps its model.** Starting it again after the
  default model changed was refused. It now carries on with the model it
  began with.
- **A Google account out of credit pauses the session for funds.** Google
  can answer with HTTP 402 when a prepaid balance is spent. Dabbler did not
  know that for a money problem: it tried again, then recorded a review
  with no verdict. A 402 from any vendor now pauses the session at once and
  says where to add funds.
- **`dabbler seat-cost` reads the store newer Copilot CLIs write.** It
  refused schema version 11, so a session on such a seat had no cost to
  show.

### Removed

- **`dabbler verify reanchor`.** It named a stand-in for a round's snapshot
  that your clone did not have. No round is measured from a snapshot any
  more, so there is nothing to stand in for.

## [3.47.0] — 2026-12-23

### Added

- **You choose the author's effort and context size.** The Configuration has
  a row for each under Authoring AI, where your engine can take it, and
  `dabbler configure --authoring-effort` and `--authoring-context-size` set
  them from a terminal. Start Session opens your CLI with both. With a
  higher effort or the larger window, turns take longer and cost more, and
  the choice says so. A value your model does not take is left out and
  said, and the session starts. Claude Code takes an effort only; Copilot
  takes both.
- **A long job says how it is going.** When a test suite starts, the
  Dabbler terminal gives its usual time, the median of its last five passing
  runs in your repository. While a job prints nothing, a `still-running`
  line says how long it has run, at most every 30 seconds, and after three
  minutes how long it has been quiet. Nothing is stopped because it is
  quiet.
- **An unanswered instruction says so.** The terminal, `dabbler status` and
  the Work Explorer say who owes the next move (the author, the reviewer,
  the framework or you), when the step was handed over, and when the author
  last changed a file. After three minutes with no change they say that the
  framework cannot tell whether the author is working. The row of the step
  in hand shows this in short.

### Changed

- **The Mechanic is retired, and off unless you turn it on.** The framework
  used to call a second AI in at a stop before the stop came to you. On the
  author's own machine it was called 40 times, in 8 repositories, and never
  cleared a stop, so you waited for it and then had the stop anyway. A stop now comes
  straight to you with its ways on. No stop, menu or Configuration row names
  the Mechanic, and neither do the instructions your AI reads. If your
  repository or your machine already names `unattended` or `attended`,
  nothing changes for you; `dabbler configure --mechanic off` turns it off.
  `dabbler configuration explain` and `options` still list it. A later
  release removes it.

## [3.46.2] — 2026-12-23

### Fixed

- **A reviewer that answers nothing no longer counts as a review.** An
  empty reply was recorded as a round with one finding, "(unparseable
  verifier response)". The next round then showed the reviewer only what
  had changed since, so a session could be recorded as verified although
  no reviewer had read its work. An empty reply is now asked for once
  more. If the second is empty too, the session stops, names the model
  you asked for and the model that answered, and records no round. An
  empty reply from the Auxiliary Reviewer, which used to uphold every
  disputed finding, is refused the same way. If a session already has
  such a round, run `dabbler session next`: you owe no answer to that
  finding, and the next round reviews everything the session changed.

## [3.46.1] — 2026-12-22

### Fixed

- **Choosing a model no longer makes a release run its suites again.**
  `dabbler configure` and the Configuration view commit your choice to
  `.vscode/settings.json`, and that counted as a change to the tree the
  last whole test run had proved. A release then ran every suite again,
  although nothing they test had changed. The settings `configure`
  writes no longer count. Other settings in that file, and every other
  file, still do. In a repository that has a `.vscode/settings.json`,
  the first release after this upgrade runs its suites once more, unless
  a session has run them whole since.

## [3.46.0] — 2026-12-22

### Added

- **You can watch a Mechanic the framework calls in.** While it works on
  a stop, VS Code opens a read-only terminal named `Mechanic — session
  <N> — <repository>`. It doesn't take the focus. It shows what the
  Mechanic does, in the engine's readable form, and ends each attempt
  with a line saying how it went: the fix was taken, the attempt was
  undone and why, or the stop came back to you. The same terminal shows
  a second attempt, and it closes when the session ends. To talk to a
  Mechanic, set it to `attended` and open one.

### Fixed

- **A fix is no longer held to a check the accepted work already broke.**
  When one step checked that a working file exists and a later step
  deleted it, no fix could pass both checks. You had to amend the checks
  by hand before the session could go on. Now, before the first fix, the
  framework runs every step's checks once on the accepted work. Any that
  already fail are set aside for the rest of the session, and the log
  and terminal name each one (`check-set-aside`). Checks that passed
  still apply to every fix. Amending the step that declared a set-aside
  check puts its new checks back in front of the next fix.

## [3.45.0] — 2026-12-20

### Changed

- **A review call that got no answer is tried again.** A request the
  reviewer never answered — `fetch failed`, a dropped connection — is
  retried as often as the provider's settings allow. One that still gets
  no answer stops as `provider-unreachable`, which says to try again,
  instead of as a round with no verdict.
- **A failing control goes back to the author.** When a required
  deterministic control is red, `verify` stops before paying for a review
  and the author gets a `fix-controls` step with the control's command and
  output; the round is asked again after the fix. The session stops for
  you only if the same control is still red after that fix.

- **A dispute no longer waits for a person.** When the reviewer keeps a
  blocking finding the author disputed, or the author asks with
  `"judge": true`, the framework has the Auxiliary Reviewer judge it at
  once and the session carries on. The terminal says what was asked, who
  judged and what they decided. The session stops for you only where no
  third vendor is reachable, the call fails or has no funds, or the
  finding is about a change to the session's plan, which only you can
  judge; the stop says which.
- **A finding the reviewer keeps names the one it keeps**, beginning
  `[KEPT round R, finding I]`, so the author's instruction and the
  transcript show which disputed finding came back.
- **Where the plan says nothing, the repository's conventions stand.** The
  reviewer is told that a value kept at its default, or a thing kept as the
  repository already keeps it, is not a finding, and that a finding resting
  on the plan's words quotes them.

## [3.44.1] — 2026-12-16

### Changed

- **A Copilot author does the work itself, and is not asked before each
  edit.** Copilot now starts allowed to edit files, as well as to run
  `dabbler`, so a session no longer stops for your approval before every
  file it changes. Any other command is still asked about once, and
  Copilot's "don't ask again in this repo" answers it for good. The author
  is no longer offered subagents, so it no longer hands the session's work
  to one you cannot see.

## [3.44.0] — 2026-12-13

### Changed

- **A project's first session asks what the work is for.** Session 1 is
  now the same in a new repository and an existing one. The engine reads
  what the repository holds, then asks in one message what it and the
  brief do not already answer: the purpose, the general direction, the
  major constraints and the main guidance (documents, standards, anything
  to research first). The answer is taken in any form, and what was not
  said is recorded as not said. The production-split question and its
  list of answers are gone; a person who needs an API tier says so as a
  constraint, and a plan that already records a *Production split* keeps
  it as one.
- **Session 2 proposes structure only where something is built.** Where
  the plan builds new software, session 2 proposes the projects or
  modules and how each is handed over before it lists sessions. A
  document, a script or a website gets no skeleton, no modules and no
  packaging session.
- **An architecture test only for a constraint called hard.** A
  constraint is kept in the person's words and the work follows it. An
  architecture test is planned only where the person said it is a hard
  constraint, and no session refactors towards, or refuses work over, one
  nobody asked for.
- **A retarget the plan asks for is planned under `maintenance`.** A
  retarget, a restructure or a change of UI framework the plan asks for
  is planned as sessions, each naming the moved build file under
  **Contract change.**, which the build contract honours.
- **Scripts and pages are existing code.** Set-up reads a repository whose
  git tracks only PowerShell, shell or batch scripts, HTML or style sheets
  as `maintenance`.

## [3.43.3] — 2026-12-10

### Fixed

- **A waived red suite stays waived while the other suites run.** The
  run of record stops at the first red suite, so the suites after it had
  not run. Waiving that stop sent the session to the land, which found
  no green run for them and went back to the run of record, which ran
  the waived suite first and stopped on it again. Now the run of record
  leaves a red suite covered by a standing waiver red, runs every other
  suite, and the land holds those to green. (Issue 53.)
- **The land no longer refuses the framework's own lifecycle lock.**
  Where `.lifecycle.lock` was on disk at one snapshot and not the other,
  the land named it as unreviewed work and sent the session back to
  verification, which could not clear it. The lock is now left out of
  every comparison with the verified tree, by the rule the close already
  uses. (Issue 68.)
- **The run of record sees the files the session created.** The suites
  ran before the land added the session's new files to git, so a test
  that lists files with `git ls-files` did not see them: one session was
  green over four new files that broke an architecture rule, and the next
  failed that rule on a clean tree. The new files are now made known to
  git's index for the length of each suite's run and taken back out
  after it, so a cancel or a rollback finds the index as it was.
  (Issues 52, 56 and 63.)
- **A suite that writes into the tree is stopped at the suite.** A suite
  that wrote files into the working tree sent the session round from the
  land to verification and back, writing new files each time. The run of
  record now stops at that suite, naming it and the files, before the next
  suite runs and before any round is spent, and says the two ways on:
  point the suite's output outside the tree or at a path git ignores, or
  name the files as the session's work. (Issue 75.)
- **A Mechanic that only diagnosed is no longer counted as a fix.** An
  attempt that wrote its `mechanic-log.md` entry and changed nothing
  else was announced as fixed, the stop came back, the entry -- often the
  request for an exception a person needed -- was undone, and the failing
  suite ran again for nothing. Now that attempt is handed back: the entry
  is kept and the stop comes to the person with the memo. (Issues 51 and
  66.)
- **The Mechanic's log no longer blocks the start of the work.** A new
  `mechanic-log.md` entry is not counted as an uncommitted change before a
  session's work is declared, and the session's land commits it. (Issue
  39.)
- **A transcript no longer prints what the Mechanic set aside.** For an
  undone attempt the committed page now names each file it touched, with
  the lines added and removed, and never the diff itself, which stays in
  the session's log on the machine. (Issue 42.)
- **Session 1 no longer sends a new project's author into the clean-tree
  stop.** Where there is no brief, both plan templates now say to ask for
  it, declare `docs/planning/brief.md` as the first step's file, and
  write it when that step is asked for, rather than "before any work".
  (Issue 38.)

## [3.43.2] — 2026-12-10

### Fixed

- **A failed check says where its whole output is.** A refusal showed the
  last 600 characters of a failed check, which for Maven is help text with
  no failing test in it, so the check was run again by hand to learn why.
  The whole output of a failed check or named-test run is now kept under
  `.dabbler/runs/s<N>/driver/`, and the refusal names the file.
- **A failed reviewer call says what failed.** A Copilot dispatch that
  failed without writing an error could read `generic-unknown ()`. It now
  shows the child's exit code and the end of its standard output where its
  error output is empty.
- **VS Code's Copilot launcher is not the Copilot CLI.** VS Code puts a
  `bin\copilot-shim` folder first on `PATH` whose `copilot.exe` exists where
  the CLI is not installed, so Copilot was offered and then failed; where
  the CLI is the npm `copilot.cmd`, the launcher hid it, and the warning
  and the guard for that shim were skipped. The folder is now passed over
  wherever `copilot` is looked for.
- **A setting changed from the Configuration view mid-session is no
  longer blamed on the step.** The view passes the folder as `d:\...` and
  git answers `D:/...`; compared as text, the choice was taken for one made
  in another repository, and the step's report was refused for omitting
  `.vscode/settings.json`. The two spellings are now one folder, and the
  land commits the file as it does a choice made from a terminal.
- **A step's file is one git will commit.** A step could declare a file
  git ignores: its checks read it from disk and passed, while the step's
  measure, the review and the land never saw it, so a session could close
  as verified with its main change in no commit. A plan naming such a
  file is now refused, and so is a report of a step whose file became
  ignored, each naming the file and the ignore rule. The message for a
  file a report leaves out now says to delete scratch and leave it out of
  `--files`, which no longer contradicts the step's own instruction.
  Before a repository's first commit, bootstrap reads its posture from
  the source and build files on disk rather than calling it greenfield.
  Each review round now lists the build files and ignore rules the
  framework wrote in the session as the framework's, not the author's.
- **`[UPHELD]` needs a judgment behind it.** The reviewer was told to
  re-raise a finding marked `[UPHELD]` whenever any judgment existed,
  including when every judgment overruled it, and the mark alone made a
  finding impossible to dispute. A session stopped after seven rounds
  with no way on but rollback. The reviewer is now told of the mark only
  where a judgment or adjudication upheld a finding, and the mark names
  that finding (`[UPHELD round 2, finding 0]`); a mark that names no
  finding a judgment upheld is disputed like any other.
- **A session needs a section in the plan.** A session whose number had
  no `### Session N` heading started anyway, was held to nothing a
  person wrote, and landed as "Session N: Session N". Where the session
  plan has sections, such a start is now refused, naming the file and
  the heading to add. A repository with no session plan starts as before.
- **The Mechanic is called only where it can help.** With the Mechanic
  set to `unattended`, it was called at a request to judge a dispute, at
  a dispute at the round limit, and at a step blocked because a person
  asked to cancel, where it could only write that it had nothing to fix
  and still used up one of the session's two attempts. Those stops now
  come straight to the person. With no Mechanic Model chosen, it runs on
  the model the session was started on rather than a saved authoring
  model another engine may refuse. An engine that ends at once, changing
  nothing and writing no memo, no longer uses up an attempt, and the stop
  names `dabbler configure --mechanic-model`. Asked to cancel, an AI now
  says where the person cancels instead of reporting its step blocked.
- **The Mechanic changes nothing outside the working tree.** Attended or
  not, its brief now says no user or machine environment variable, no
  global git configuration and no install; a change it thinks the machine
  needs is left for the person.

- **Asking for an instruction again no longer counts as a refusal.**
  Running `dabbler session next` a second time while a work plan or an
  answer to a review round was owed used to be judged as a missing
  answer: it counted one of the three refusals and handed the
  instruction out again under a new number. Now it prints the same
  instruction, under the same number, and counts nothing, in every
  phase.
- **An answer is never dropped in silence.** An answer naming an
  instruction behind the current one used to be taken for a repeat and
  ignored, even when that instruction had never been answered. Now it is
  a repeat only if it really was answered; otherwise it is refused, and
  the refusal names the instruction owed and the command that answers it.
- **Two answer commands can no longer run at once.** Starting `dabbler
  session next` or an answer command again while the first is still
  running is refused, saying one is already running and since when. The
  first keeps the session; before, the second took it over while its
  checks were running.
- **A work plan is checked under every way of running a session.** When
  the AI answered through its own terminal, a plan whose checks could not
  run on this machine was accepted unchecked. It is now refused there as
  it is everywhere else.

## [3.43.1] — 2026-12-09

### Fixed

- **A session you stopped can be continued from its row.** After **Stop
  Session**, the session's row now offers **Continue Session**, as it
  does after a wait for funds. A stop raised by a gate, such as failed
  tests, still offers only its own ways on. The stop's notice now names
  Continue Session, not `session drive`. The paused bar now says the
  reason and who acts next as two sentences: *"... stopped mid-step. The
  engine or you act next."*
- **Continuing a session keeps its start commit.** Starting or continuing
  a session that is already running no longer records the current HEAD
  as its start commit. Only the first start records it. Before, a commit
  you made mid-session became the session's start, and the review diff
  then left out the work done before that commit.
- **A session has one engine in Visual Studio, whichever row you start
  it from.** `dabbler session start --json` now names the session it
  registered. Visual Studio ties the engine it opens to that session,
  even when you chose Start Session on the repository's row. The engine
  ends when the session closes. If that session's engine is already
  running, its tab comes forward and nothing new starts.
- **A commit made while a step is open is refused.** The commit guard
  Set Up installs now reads the session driver's own record. Before, it
  read a file the driver never writes, so it let every commit through
  mid-step, including the engine's unfinished work and the router's own
  state files. It refuses with the step's name and the two ways on:
  commit after the step is accepted, or Stop Session first. Between
  sessions, and after a stop, a commit goes through. The hook also no
  longer lets a commit through when git's error output is a closed pipe.
- **A commit from Visual Studio's Git Changes is refused while a step is
  open, where the Visual Studio extension is the only Dabbler.** The
  commit guard calls `dabbler` by name. Visual Studio's own PATH had no
  `dabbler` on it, so from Git Changes the guard never ran, and **Commit
  All** mid-step committed your file and the router's state files. The
  extension now puts the router it carries first on Visual Studio's own
  PATH when it loads, and Git Changes shows the guard's refusal.
- **The Dabbler Terminal in Visual Studio keeps the newest line in view
  when the next session starts, and stops following only when you scroll
  it yourself.** Before, giving the Terminal the keyboard scrolled it to
  the row that took the focus. That happened whenever the window was
  activated: by its command, a click on its tab, or Visual Studio moving
  to it. The Terminal treated the jump as your scroll and stopped
  following, so every later line arrived out of view, sometimes with the
  view left at the top of its history. A row that takes the focus is no
  longer scrolled to unless a key moved to it. The mouse wheel, the
  scroll bar and the arrow, Page and Home/End keys scroll as before. The
  newest line also stays in view when the Terminal is made shorter, by a
  resize or a closed-session bar, while it is following.
- **Set Up pushes the commit it makes.** Where the repository has a
  remote, Set Up pushes its own commit, and says so. Before, nothing
  reached the remote until the first Configure.
- **A model the engine does not list is shown on its row, and is not
  launched.** A Copilot seat takes a model only in its own spelling, such
  as `claude-fable-5.1`. It refuses the API's spelling of the same model,
  such as `claude-fable-5-1`. The Authoring Model and Mechanic Model rows
  now mark such a model as not listed, name the setting that chose it,
  and keep their action to change it. The Authoring Model row no longer
  shows empty brackets where no provider is known. `dabbler session
  launch` now refuses the model before anything opens. The refusal names
  the row and the `dabbler configure` command that changes it. Before,
  **Open a Mechanic** opened a Copilot tab that failed at once with
  *"Model ... is not available"*.
- **Visual Studio no longer restores an empty Dabbler Engine tab.** Before,
  reopening Visual Studio could bring back an engine tab with no engine
  in it and no word about why. Now an engine tab is never saved with the
  window layout. An engine still running when its solution opens is
  offered back, as before. A layout saved by an earlier release can bring
  back one empty tab the first time; from that close on, it is gone.
- **A screen reader reads each item in Dabbler's pickers by its label.**
  Before, every item in the Configuration pickers and in Compare With
  Its Start was read as `System.Windows.Controls.ListBoxItem`. Each one
  is now read by its label and description. An item that is not offered
  also says why.
- **When the framework calls in a Mechanic on a model the Copilot seat
  does not list, the stop says so.** Copilot refuses a model it does not
  list, such as `claude-fable-5-1`, before it does any work. The
  framework's own Mechanic used to record that as a Mechanic that changed
  nothing and wrote no memo. Now the stop names the refused model, the
  setting that chose it, and `dabbler configure --mechanic-model` to
  change it, as Claude Code's refusal already did.

## [3.43.0] — 2026-12-09

### Added

- **You can hand a stopped session to another AI, and the record says who
  wrote what.** When the AI authoring a session cannot finish it, stop the
  session and run `dabbler session handover --engine <engine> --model
  <model> --reason "<why>"`, or choose Hand Over Session on its row. The
  record keeps the AI that began the session and adds the new one, with
  the step it took over from and your reason. `dabbler status`, the row's
  tooltip and the session's transcript name each author and the steps
  each one took. The new AI's first instruction says where things stand:
  your reason, the session's plan, and which steps are already accepted.
  A handover is refused to an AI acting on its own, refused while the
  session is not stopped, and refused to an author from either
  reviewer's vendor. A consult is now told it never carries a session on
  itself.
- **You can replace the steps a stopped session has not yet done.** When
  you can see partway through that the rest of the plan is wrong, stop the
  session, have the AI write the new steps to a file, and run `dabbler
  session plan amend --remaining-file <path> --reason "<why>"`. Accepted
  steps stay as they were; the next instruction is the first new step. The
  record keeps both versions of the steps and your reason, and every later
  verification round is shown them. Only a person can run it, and the
  session's section of the session plan is still what the work is held to.

### Changed

- **Planning names every production split as an equal answer, and keeps
  the one you give.** Session 1 asks how production is split and lists
  the answers side by side, recommending none: an application that calls
  an API tier which alone reaches the database, an application that
  reaches the database itself, no database, or whatever an existing
  system already does. It used to offer the API tier as the default, and
  the AI argued for it on systems that cannot have it. Your answer is
  recorded as the plan's *Production split*; no later session asks again
  or proposes another, and one that finds the code disagreeing with it
  tells you rather than changing either. The skeleton writes an
  architecture test only for a rule your split states. A repository under
  `posture: maintenance` is not asked: its session 1 records from the
  code how the parts reach the database today and proposes no change.
- **Dabbler Layout in Visual Studio shows the Dabbler Configuration
  window.** The engine, the models and the vehicle a session runs with
  are in view beside the Work Explorer, the engine's tab and the Dabbler
  Terminal, with no click. The window docks on the left edge, the whole
  height beside the editor, the first time Visual Studio shows it; a
  third window in the right-hand column left it about 170 pixels tall on
  a 1080-line display, too short to show any of its rows. It is shown at
  a start that applies the layout, as from the command, and using the
  command again puts your windows back exactly, as before.
- **In Visual Studio, Dabbler: Layout now arranges the windows as VS Code
  does.** Configuration is at the top of the left edge, with the Work
  Explorer below it, and the Dabbler Terminal is down the right of the
  editor, as tall as the editor. The engine's tab stays in the editor
  between them. The Work Explorer and the Terminal are new windows to
  Visual Studio, so they go to these places the first time it shows them,
  even where an earlier version put the Work Explorer beside the Solution
  Explorer and the Terminal under it. Using the command again puts your
  windows back exactly, as before.
- **The Dabbler Configuration window in Visual Studio opens on one
  line.** Its top reads what a session is run with, such as
  `copilot · api`, as the root row does in VS Code. The paragraphs that
  stood under it, including the model catalog's age, are its tooltip.
- **GitHub Copilot is opened allowed to run `dabbler`'s own commands.**
  Every instruction a session gives is answered by one, and until now
  the first one waited on your approval in the engine's tab before the
  framework had said anything. Other commands still ask, as before.

### Fixed

- **The Dabbler Terminal follows a solution opened before Set Up.**
  Visual Studio starts it when the solution opens; in a repository Set
  Up had not yet written, it stopped at once, so the Terminal stayed
  empty, no bar said a session had closed, and a closed session's engine
  did not end. It now waits for the sessions Set Up writes.
- **The Work Explorer in Visual Studio shows the status pictures.** Not
  Started, In Progress, Cancelled and Complete are drawn on the buckets,
  the sessions and the steps of the session in flight, as in VS Code.
  None was drawn before: the router names each picture with its
  extension, and Visual Studio added `.svg` again and looked for
  `in-progress.svg.svg`, which does not exist. Changing the theme
  redraws the pictures in the new theme's colours, without collapsing
  any rows.
- **Dabbler: Layout in Visual Studio says why when it changes nothing,
  and works again after Visual Studio lost its record.** A Visual Studio
  ended while the layout was applied keeps listing the record of your
  windows without its file, and from then on the command did nothing and
  said nothing. It now says your earlier windows could not be put back,
  forgets the record without moving a window, and applies the layout
  afresh at its next use. Any other failure is said in a Dabbler message
  box rather than swallowed.

## [3.42.3] — 2026-12-09

### Fixed

- **A planning session in a new Visual Studio repository is asked for
  nothing it is forbidden to do (GitHub issue 15).** A repository holding
  only an empty solution, `<Solution />`, which Visual Studio needs
  before it will open a folder, was read as one that builds .NET code.
  Measured in a scratch repository holding that one file and nothing
  else: the router read it as the `dotnet` ecosystem and as
  `maintenance` posture, so the plan was told to declare a test suite
  that session 1's own section forbids, and with no suite declared the
  close's suite row refused (`no suite is declared, and this repository
  builds dotnet code`). `dotnet test` on that solution builds and runs
  nothing: it exits 0 after warning `Unable to find a project to
  restore!` (SDK 11.0.100), so the close's refusal was the only reason
  a suite was owed. A solution file now counts as .NET code only where it
  lists a project or a project file sits near it: an empty one is set up
  as a new repository, its plan is asked for no suite, and its close's
  suite row is inapplicable. A solution that lists a project is read as
  before.
- **Visual Studio's `.vs/` folder no longer dirties the tree.** Set-up
  adds `.vs/` to `.gitignore` where the repository's root holds a
  solution, and the rules written for a .NET repository's build output
  name it too. In the reported run the folder made the tree dirty and
  the declaration was refused.
- **The framework says a suite covering the whole repository is
  `expensive: true`.** The plan's request for a suite and the set-up
  pages that ask a first session to declare one say so, where before a
  suite covering `.` was refused for lacking it and nothing had said so.
- **The commit guard runs under Visual Studio.** The Visual Studio
  extension ships a `dabbler` beside its `dabbler.cmd`, which the shell
  running a git hook could not find, so the pre-commit guard printed
  `dabbler: command not found` and guarded nothing.

## [3.42.2] — 2026-12-04

### Fixed

- **The Visual Studio extension names its publisher as the Marketplace
  does.** 3.42.1 did not publish it: its manifest named the publisher by
  its id, `DarndestDabbler`, and the Marketplace refused the upload
  because it requires the publisher's display name, `Darndest Dabbler`,
  which the manifest now carries.

## [3.42.1] — 2026-12-03

### Fixed

- **The Visual Studio extension is published for the first time.** Its
  Marketplace tags were written comma-separated, which Microsoft's
  publishing tool read as one tag too long and refused on every release
  from 3.37.0; they are semicolon-separated now, and `npm run
  check:version` refuses a tag over 50 characters.
- **A release asks the Marketplace before it says published.** Where
  `version.json` names what a release is served as, a release session
  asks the Marketplace whether each extension serves the version, and
  stops naming any that does not; `dabbler release --verify-install` asks
  about each one.

## [3.42.0] — 2026-11-30

### Changed

- **Only the person's session plan says what a session will not do.** A
  work plan is its task and its steps and names no non-goals; the reviewer
  holds the work to the session plan's **Non-goals** paragraph and to what
  the section requires, and `session plan amend --drop-non-goal` is gone.
- **A finding is closed by its own acceptance criterion, and a person's
  judgment settles a changed plan.** A fix round answers whether each
  earlier criterion now passes, and a harder case of the same thing is a
  new finding that must stand on its own; a change to the session's
  section during the session is settled by `dabbler verify judge` or an
  adjudication a person called, not by the contract control.

## [3.41.0] — 2026-11-29

### Added

- **A release sets its own version.** A release session whose heading
  names a later version than `version.json` writes it there, runs the
  repository's stamp command (named by `stamp` in `version.json`), gives
  the changelog's Unreleased entries the version's heading, and commits
  that as `Stamp <version>` before its whole suites run. No ordinary
  session has to set the version first. A heading whose version is not
  newer than `version.json` is still refused.
- **A disputed finding can be judged before the round cap.** When the
  author disputes a blocking finding, it can ask for that dispute to be
  judged now, without waiting for the cap. The session stops for you,
  and you choose whether the Auxiliary Reviewer judges it, you judge it
  yourself (`dabbler verify judge`), or nobody does.

### Fixed

- **A session's engine ends when the session closes, even if
  Visual Studio is not running.** Before, an engine left running after you closed
  Visual Studio kept running after its session closed; now it ends then,
  as it does when Visual Studio is open.

## [3.40.0] — 2026-11-19

### Added

- **The engine runs inside Visual Studio.** In the Visual Studio
  extension, Start Session, Continue Session, a consult and a Mechanic
  open the engine in a tab of its own in the editor area, beside your
  files, instead of in Windows Terminal. A session never has two: Start or
  Continue Session while its engine runs brings its tab forward. Closing
  the tab ends nothing, and the session's row brings it back; when the
  session closes, its engine ends and its tab closes, and its engine ends
  even if its tab was closed before. Closing Visual Studio
  ends nothing either, and the tab is offered when the solution opens
  again.
- **Windows Terminal stays available.** Tools > Options > Dabbler > Engine,
  *Open engines in*, opens engines in Windows Terminal as before. If an
  engine cannot open in Visual Studio, it opens there, and Dabbler says
  why.
- **Dabbler Layout.** Tools > Dabbler: Layout, Ctrl+Shift+Alt+L, or the
  new button on the Work Explorer's toolbar shows the Work Explorer beside
  the Solution Explorer, the session's engine in front, and the Dabbler
  Terminal on the right. It records your arrangement first, and using it
  again puts back the windows you had, without ending the engine
  and without adding to your saved window layouts. An option, off by
  default, applies it when a session starts.
- **A release refused over an unreviewed session now has a way on.** When
  a session closed at the verification cap, with its fix never reviewed,
  the next release start refused and named a way forward that could not
  clear it. It now names the session's verdict and the command that buys
  the missing review, `dabbler verify reopen --session-number N --reason
  "<why>"`: one round by the Primary Reviewer over what the session
  changed, as it stands now. A clean round marks the session verified and
  the release can start; a round that finds something says what, so a
  session can be planned to fix it.
- **A person may review the work, and the record says a person did.** At
  a verification stop, or after a session closed at the cap unverified,
  `dabbler verify person-review` shows you the plan, what changed and every
  finding with how it was answered. With your reason, it records the
  verdict `REVIEWED_BY_PERSON` with your name. No model is called, a
  release accepts it, and every view says the session was reviewed by a
  person, and who.

### Changed

- **Starting a session moves nothing but the engine's tab.** The Dabbler
  Terminal is no longer brought up at a start.
- **The Dabbler Terminal is docked on the right**, under the Solution
  Explorer, the first time Visual Studio shows it, where it used to sit
  behind Output. After that it stays wherever you put it.
- **A fix made at the round cap is reviewed before the session closes.**
  One more round reads it, unasked. If it still finds something blocking,
  the session stops for you with four ways on: the Auxiliary Reviewer
  judges, you buy more rounds, you review it yourself, or the session
  closes as it is and stays out of every release until it is reviewed
  again. A fix that landed unread on
  an older record now reads "ended at the cap, unreviewed", never passed.

## [3.39.0] — 2026-11-18

### Changed

- **A Word document a session writes is written as a document.** When a
  session's plan asks for a `.docx` (or a `.pptx`, `.xlsx` or `.pdf`), the
  author is now told to write the document itself with the best document
  tooling it has, and to open it and read it before reporting the step,
  instead of writing a script that produces it. The step's check proves the
  file is there and opens, not that a script reproduces it, so a document
  finished by hand no longer fails its own check.
- **The reviewer reads a Word document's text.** It used to be shown a new
  or changed `.docx` only as a binary file, so nobody reviewed it. Each
  round now carries the text of every `.docx` the session created or
  changed: one paragraph to a line, headings marked, and tables a row to a
  line. The reviewer holds that text to the session's plan as it would any
  other deliverable. It is not shown the layout or styling, so how the
  document looks is still yours to judge before you rely on it.
- **A finished look is no longer read as over-engineering.** The rule
  against over-engineering now says it is about how a thing is built, not
  about what a person sees: the layout and styling of an interface, or a
  document's headings, contents table, tables and figures, are part of the
  work asked for. Machinery nobody asked for behind them is still
  over-engineering.

## [3.38.0] — 2026-11-18

### Added

- **Microsoft's own models can author and review.** A GitHub Copilot seat
  lists three models Microsoft trained itself: `mai-code-1.1-flash`,
  `mai-code-2-flash` and `mai-code-2`. They are now recorded with the vendor
  `microsoft`, and you can choose one in Configuration to author a session
  or to review one. The cross-vendor rule treats Microsoft like any other
  vendor: a Microsoft model may review work an Anthropic, OpenAI or Google
  model wrote, and never work a Microsoft model wrote. Microsoft is reached
  through the seat only: there is no key for it and no direct endpoint.
- **If your machine read these models before this release**, its catalog
  records them with no vendor, and choosing one says so. Run **Update the
  Catalog** (`dabbler discovery refresh`) once, free, and they can be
  chosen.
- `mai-code-1.1-flash` is reported, by one source and not by GitHub, to
  leave Copilot on 2026-12-18: choose one of the other two.

## [3.37.0] — 2026-11-18

### Added

- **Dabbler in Visual Studio.** A second extension, *Dabbler AI
  Orchestration for Visual Studio*, carries the same router into Visual
  Studio 2026, beside the solution you have open. It decides nothing of its
  own: it shows what `dabbler` prints and runs the verbs it names. See
  [Dabbler in Visual Studio](https://github.com/darndestdabbler/dabbler-ai-orchestration/blob/master/docs/guide/visual-studio.md).
  - **Three windows** under View > Other Windows: the **Dabbler Work
    Explorer** (sessions, steps, review and findings, with each row's
    actions on its right-click menu), **Dabbler Configuration** (who writes,
    who reviews, through what and with which model; Update the Catalog and
    Store a Key are there too), and the **Dabbler Terminal** (the
    framework's own lines for the session in flight).
  - **Set Up Dabbler in This Solution** reads the open solution's build and
    tests and commits the files Dabbler needs, then offers to start
    session 1.
  - **Start Session** opens the engine, Claude Code or the GitHub Copilot
    CLI, in a Windows Terminal tab. Before a start it asks about unsaved
    documents, a running debugger or a build in progress, and offers Save
    All and Go On. **Start Session with Different Models** chooses the
    engine and the models for that one session.
  - **At a stop**, a bar across the editor says the session is paused and
    closes itself once the session moves on. The session's row offers Check
    this stop, Review exception, Report this stop to Dabbler, Rollback to
    Start of This Session (showing what it will do first), Consult with AI
    and Open a Mechanic. Stop, Continue, Close, Cancel and Restore are
    there too.
  - **Compare With Its Start** lists the files a session changed and opens
    Visual Studio's own comparison window on each.
  - Walked on Visual Studio 2026 with an ASP.NET MVC 5 solution on .NET
    Framework 4.8.1. It installs on Visual Studio 2022 17.14 and later, but
    nobody has walked a session there yet.
- **`dabbler view configuration`** takes `--engine`, `--authoring-model` and
  `--reviewer-transport`, reading the choices as a start that names them for
  one session would, and says which transports this machine has never read.
- **`dabbler bootstrap --refuse-uncommitted`** sets up only a git repository
  with nothing uncommitted, and refuses before writing anything otherwise.
- **A rollback's dry run** prints a `detail` sentence, the one the
  confirmation shows.

### Changed

- **The Work Explorer offers Review exception only on a stop that `session
  waive` accepts.** A `blocked` step has no gate to go past, and the menu
  item used to be offered on it and then refused. The progress projection
  says so as `stopWaivable`.
- **The session in flight offers Continue Session wherever no stop
  stands**, so an engine's closed terminal can be reopened from the
  session's own row and not only from the repository's.

## [3.36.0] — 2026-11-17

### Added

- **What the extension shows, at a bare terminal.** The Dabbler Terminal,
  the Work Explorer and the Configuration section are now worked out by the
  `dabbler` command itself, so you can see them without VS Code:
  - `dabbler terminal --sessions-dir docs/sessions` prints the Dabbler
    Terminal's lines for the run in flight, or the last one. `--follow`
    keeps printing as the run goes on; `--width` and `--theme` lay the lines
    out; `--json` prints each line as data.
  - `dabbler view work-explorer --repo-root <folder>` prints the Work
    Explorer's whole tree as JSON: each repository, its sessions and their
    tasks, verification and findings, and on every row the `dabbler` command
    each of its actions runs.
  - `dabbler view configuration --repo-root <folder>` prints the
    Configuration section as JSON: who authors and who reviews, through
    what, with which model, which setting decided each, and what each row
    could be set to.
  - Both views take `--follow`: the view is printed as one line of JSON,
    then printed again, whole, whenever a file it is read from changes,
    until you stop it. Changes close together print once.
  - `dabbler status` and `dabbler view work-explorer` take
    `--stalled-after-seconds N`, the same threshold the
    `dabbler.stalledAfterSeconds` setting gives the Work Explorer.
- **How an engine is started, and what a start said, as data.** `dabbler
  session launch --for session|consult|mechanic` prints the command line
  that opens your AI's CLI, and starts nothing. `session start --json`,
  `session defect-report --json` and `workspace --json` say what happened as
  fields rather than as sentences.

### Changed

- **Nothing you see in VS Code.** The extension now reads all of the above
  from the router rather than working it out itself, and the files it
  watches to keep its views current are the ones the router names. Every
  row, line, icon and refresh is as it was.

## [3.35.0] — 2026-11-16

### Added

- **A stop you roll back from can be reported first.** Where a stop stands
  over the session in flight, the Work Explorer's Rollback dialog offers a
  third choice, "Report, Then Roll Back": it writes the same report Report
  this stop to Dabbler writes (one provider call), rolls the session back,
  then opens the report for you to read and, if you choose, send. Nothing is
  sent for you. If the report cannot be written you are told why and asked
  once whether to roll back anyway; the default keeps the session, because
  after a rollback the stop can no longer be reported. At a terminal,
  `dabbler session defect-report --rolling-back` writes the report with one
  line saying you chose to roll back, and `dabbler session rollback --help`
  says to run it first.

- **The Dabbler Terminal says what is happening while the framework works.**
  When your AI answers, the terminal says the answer arrived, and the
  waiting line stops saying the AI owes it and names what the framework is
  doing instead. Each of a step's checks and each run of its named tests has
  a line when it starts and another when it ends, passed or failed, with how
  long it took, and while one runs the waiting line names it with the time it
  has run against its limit. A long test run prints one line per batch of
  test files, with how many files are done and how many tests have passed
  and failed so far. The land's commit and push and the transcript each have
  a line as they start. Nothing from a check's own output is copied into the
  terminal: its log still holds it.

### Changed

- **The answer file you write says whose it is.** The plan and the
  findings each ask for an answer file named after its session (and round),
  carrying `session_number`, and a report naming a file without one is
  refused -- so an answer left over from another session can no longer be
  taken for this one's. An accepted answer file under `.dabbler/scratch/` is
  removed once it has been used. The plan ask also says that a step's check
  may not write a tracked file: a generator runs as the step's work, and
  the check proves its output is current.
- **A session's section of the plan ends at the next heading.** The plan
  ask, the reviewer, the build contract and the transcript now read a
  session's section the same way: it ends at the next heading of level
  three or above, and a heading-shaped line inside a fenced block does not
  end it. For the build contract this is stricter: a
  `**Contract change.**` paragraph under a level-three heading of its own
  below the session's, such as a "Proposed follow-up", no longer approves
  anything.

## [3.34.1] — 2026-11-16

### Fixed

- **The window no longer freezes every few seconds.** The Work Explorer's
  refresh used to check every past session's records and run git in a way
  that blocked VS Code, so every open window paused for up to several
  seconds on each poll; it now reads only what can change, runs git in
  the background, and merges a burst of file changes into one repaint.

## [3.34.0] — 2026-11-14

**The Configuration comes before any folder, and the buttons say what you
have.**

### Added

- **This machine's defaults, with no folder open.** Click the Dabbler AI
  Orchestration icon in an empty window and the Solution Explorer shows the
  Configuration alone, labelled as this machine's defaults. Every row there
  writes the machine's default: it applies wherever a repository has no
  choice of its own, and it does not replace a choice already saved in one.
  Set it first and every project you set up starts from it. From a
  terminal, `dabbler configure --mine --no-repo` does the same.
- **Open Existing Folder or Repository.** With no folder open, the Work
  Explorer offers it beside Set Up New Project. It asks one thing -- a
  folder on this machine, or a repository to clone -- and hands it to VS
  Code's own folder dialog or clone.

### Changed

- **Set Up Dabbler in This Folder.** A folder that is not set up offers
  this, in the Work Explorer and in the toast, rather than Set Up New
  Project: nothing about a ten-year-old repository is new. It is the same
  command.
- The Solution Explorer no longer has a welcome of its own: it always shows
  the Configuration, so the buttons are the Work Explorer's.

## [3.33.0] — 2026-11-12

**Set Up New Project can put the framework's files on a branch of their
own.**

### Added

- **Which branch Dabbler works on.** In a repository where origin already
  has the branch checked out, or when a project starts from origin's
  history in an empty folder, Set Up New Project asks which branch Dabbler
  should work on. A new name is created from the current branch, the
  framework's files are committed to it and to no other branch, and it is
  pushed with its upstream. Outside VS Code, `dabbler bootstrap --branch
  <name>` does the same.

### Changed

- **A clone is no longer asked where it pushes.** In a folder whose
  repository already has an `origin`, Set Up New Project no longer asks
  for a remote and no longer offers to pull. The origin is left as it is.

## [3.32.5] — 2026-11-12

**The risks table says what a reader most needs to know, and the guide
says what a session costs.** No behaviour changed in this release: it is
wording only.

### Changed

- **The risks table on the Marketplace page and the repository README.**
  It now says that a person can watch the work as it happens and audit
  each session afterwards; what happens when findings still block after
  the last of the seven rounds; that work the plan rules out is raised as a
  finding; and that by default the Mechanic tries the smallest fix first,
  within set limits, before a stuck session comes to a person.

### Added

- **A guide page on cost and on what a reviewer is sent.**
  `docs/guide/cost-and-what-is-sent.md` says where a session calls a model
  and who starts each call, what decides the cost and where to see it,
  where each company's own prices are, what a reviewer is sent and may
  read, and which companies receive the code. The Marketplace page's
  sentence on costs links to it.

## [3.32.4] — 2026-11-11

**The listing says it in plain words, and names the transcript.** No
behaviour changed in this release: it is wording only.

### Changed

- **Plainer words on the Marketplace page and the repository README.**
  Phrases that asked a first-time reader to know the framework's own
  vocabulary — "deterministic", "a tree that changed", "the trunk",
  "engine CLI", "reach to two provider families" — now say what they mean.
- **The transcript is named.** The listing now says that every session,
  a cancelled one included, leaves a self-contained HTML page under
  `docs/transcripts/` with its plan, the work, each review finding and
  how it was dealt with, and the tests that ran.

## [3.32.3] — 2026-11-11

**The listing says what Dabbler is for.** No behaviour changed in this
release: it is pages and pictures.

### Changed

- **A new Marketplace page and repository README.** Both open with one
  message, *AI writes the code. The framework holds it to the rules.*, a
  screenshot of a session in flight, and a table of the risks of letting
  an AI write code beside what the framework does about each, every row
  linked to the page that shows the mechanism. New screenshots, taken from
  real sessions on sample solutions, show a review round, the framework
  running the tests, and a session's steps. The two pages link to each
  other, and the README's reference sections are now links to the guide
  and to *Driving a session*.

### Added

- **The guide, under `docs/guide/`.** One page for each claim the front
  pages make: the rules an AI works inside, the review by two models from
  different providers, what is written down and where, Consult with AI and
  the Mechanic, and the Configuration.

## [3.32.2] — 2026-11-11

### Fixed

- **The reviewing Vehicle row no longer shows a warning for an ordinary
  choice.** The row marked itself whenever a layer beneath the one that
  decided named a value, and the reviewing vehicle always has the shipped
  default beneath it, so the mark was on every reviewing Vehicle row and
  nothing cleared it. A choice overriding the layers below it is how the
  layers work: the row now reads the vehicle and whose choice it is, and
  its tooltip still lists each layer it overrides. The authoring row keeps
  its mark for the npm Copilot shim, which is a fault a person can fix.

## [3.32.1] — 2026-11-11

**An existing repository comes out of a session as it went in, apart from
the change you asked for.** The `maintenance` posture that 3.31.0 shipped
was walked through six public repositories nobody here wrote: three .NET
(Framework 4.5.1 and 4.8.1, and .NET Core 2.0) and three Java (a Java 7
servlet WAR, a Spring Framework WAR and a Spring Boot service). Each was
driven through four sessions and then opened, built, tested and committed
in Visual Studio 2026 or IntelliJ IDEA. The record is
`docs/uat/uat-maintenance-walk.md`. What the walk found is fixed here.

### Fixed

- **The framework no longer edits your `.gitignore` under
  `maintenance`.** Before each step's checks it appended `bin/`, `obj/`,
  `TestResults/` and coverage rules, which would have changed five of the
  six repositories, though all of them already ignore their build output
  in their own words (`[Bb]in/`, a bare `target`). Under `maintenance`
  the ignore rules are now the repository's. Under `greenfield` the
  framework still writes them.
- **The targeting-pack stop at `session start` now asks the question
  MSBuild asks.** A version folder under Reference Assemblies that holds
  only IntelliSense `.xml` files (left by a language pack or an older SDK)
  used to count as an installed pack, and the session then failed at its
  first build with MSB3644. The stop now needs the folder's
  `RedistList\FrameworkList.xml`. It also reads under
  `TargetFrameworkRootPath` when that is set, and checks carry the
  variable. So a machine that cannot install a Developer Pack can build
  from Microsoft's `Microsoft.NETFramework.ReferenceAssemblies` package,
  and the refusal names that way. Visual Studio's own project system still
  needs the pack installed.
- **Bootstrap's `compile` control no longer carries a `name:` key**, which
  the control loader refused, recording a declaration error each round. A
  `dabbler.yaml` written by 3.31.0 keeps the line until you delete it.
- **A Maven or Gradle wrapper suite runs on Windows.** Bootstrap declares
  `./mvnw -q test`, which `cmd.exe` cannot run. cmd is now given `.\mvnw`,
  and the committed declaration stays the portable one.
- **`dabbler facts` prints why a control is red.** A failing or unknown
  control's detail is printed under its row, such as which
  `TargetFrameworkVersion` moved, or MSBuild's error. Before, it was only
  in `--json`.

## [3.32.0] — 2026-11-11

**A person can finish a session the framework stopped, and tell Dabbler
when the framework was wrong.** A stop whose rule did not fit the case had
no way on but a cancel, a blocked step could not be asked again, and an
exception that argued for a framework change stayed in one checkout's
untracked record.

### Added

- **`dabbler session waive --reason "<why>"` takes a session past the stop
  it stands at, once, on the record.** It waives a rule and never falsifies
  a record: a step refused three times, a failed test run, a verification
  and a close can be gone past. What was unmet stays written as unmet, the
  session closes with the verdict it truly had, and the close, the status
  view and the transcript say who authorised going on and why. It is a
  person's verb; an engine is refused and reports the step blocked.
  Session 311.
- **An exception is requested, checked and shown before you decide.** The
  Mechanic asks rather than working around a rule, in its
  `mechanic-log.md` entry. `dabbler triage` (*Check this stop*) has a
  provider that is not the author's check the request: it names a path
  within the rules, or says none was found. `dabbler session waive` with no
  reason (*Review exception*) prints the card: the rule, the request, the
  advice and what the record will say. A session closed past a waiver
  carries a mark in the Work Explorer. Session 312.
- **`dabbler session defect-report` writes a short report for Dabbler's
  maintainers** (*Report this stop to Dabbler*): where the stop is in the
  framework, the problem and a suggested fix, and an example only if you
  write one. What it recognises as your repository's -- paths, names, URLs,
  credentials -- is replaced with placeholders, the Primary Reviewer checks
  the two drafted passages for anything left, and the key back to the
  originals stays with you. Neither catches everything, so you read it
  first. It costs one provider call and sends nothing: you send it to the
  extension's own issues address. Authorising a waiver
  offers it, and so does a stop that keeps coming back. Session 313.

### Fixed

- **A blocked step is asked again when the session resumes.** Resuming past
  a `blocked` stop answered the old blocked report, so `session next` kept
  stopping on it. The step's instruction is now issued afresh. A rollback's
  description now says what it keeps (uncommitted work as a commit on a
  local `dabbler/rolled-back/...` branch, a landed commit under its revert)
  and what it discards. Session 310.

## [3.31.0] — 2026-11-10

**An existing repository is maintained as it is.** The framework recognised
a repository that already held code only as far as the root, wrote build
files of its own into it, and had no way to keep a session from changing
what the build targets. A .NET Framework project was offered `dotnet test`,
which cannot build it.

### Added

- **`posture` in `dabbler.yaml`: `greenfield` or `maintenance`.** Bootstrap
  writes `maintenance` when the repository already holds tracked source or
  build files, with the reason beside it. Under maintenance the framework
  writes no solution or parent POM of its own, and planning takes the
  existing projects as given: no production split, no module cuts, no
  restructuring. Detection reads two levels below the root, so a solution
  or POM under `src/` declares a suite that names it. Session 305.
- **The build contract holds.** Under maintenance, a `contract` control
  compares what each build file targets with what HEAD says: SDK and tools
  version, target framework, language version, package versions, Java
  version, compiler and wrapper settings. A step that moves one is refused
  at its report, naming the file, the element and both values. The same
  happens when a source file is added to a non-SDK project with no
  `Compile` item. A planned change is approved by a `**Contract change.**`
  paragraph in the session's section of `session-plan.md`, read from the
  plan as committed. Session 306.
- **.NET Framework builds and tests the way Visual Studio does.** A
  repository with a non-SDK project gets a required `compile` control
  through MSBuild (`/restore`, `packages.config` restored) and a suite
  through `vstest.console`, narrowed by `/TestCaseFilter`. A Fixie test
  project runs Fixie's own console, whole. Both tools are found through
  `vswhere` on every run, and the run records which ones ran. `session
  start` stops before anything runs when the machine cannot build the
  repository, naming what to install: Visual Studio or the Build Tools with
  the "ASP.NET and web development" workload, or the Developer Pack for the
  project's target framework. Session 307.

### Changed

- **A person may amend an accepted step's checks.** A fix is measured
  against every accepted step's checks, and the only verb that could move
  one refused everybody, so a check the later work outgrew stopped the
  session with no way on but a cancel. Now `dabbler session plan amend
  --step <id> --checks-file <path>` run by a person amends it. The record
  says the step had been accepted, and keeps the checks its report was
  measured against. An engine is refused and told to report the step
  blocked with the proposed checks; the messages that used to send it to
  the amendment now say so. An accepted step's files stay unamendable.
  Session 308.

## [3.30.0] — 2026-11-10

**The Configuration comes first, and a machine reads itself.** On a fresh
Copilot seat, a first session stopped with "Copilot needs a model", and every
way on that stop named offered nothing: the seat had never been read, so
there was no list to choose from, and the free command that fills it was
named only inside a warning.

- The Solution Explorer shows its **Configuration** section as soon as a
  folder is open, before any project exists, so the vehicle and the model
  can be set first. Its welcome no longer offers Set Up New Project; the
  Work Explorer is the one place that does.
- The first time the Configuration is shown in a window, a transport this
  machine can reach and has never read — a `copilot` on PATH with no seat
  reading, or a provider key with no vendor reading — is read for you with
  `dabbler discovery refresh`, in the terminal Update the Catalog uses. It
  is free and sends no prompt.
- The authoring Vehicle row says "no engine CLI on PATH" where there is none,
  and says so when the Copilot CLI on PATH is the npm `copilot.cmd` shim,
  naming the fix: `npm uninstall -g @github/copilot`, then `winget install
  GitHub.Copilot`. A window opened on a machine with no engine CLI says so
  once, with a **How to install** link.
- Start Session on a seat that has never been read now says that, and offers
  **Update the Catalog**; on a read seat with no model chosen it offers
  **Choose the Model** as before. Both name the Solution Explorer's
  Configuration section.

## [3.29.1] — 2026-11-09

**A suite the close does not demand can no longer stop a session.** A
suite declared `expensive: true` with `required_for_close: false` was run
as the run of record, and when it failed the framework asked for a
`fix-run-of-record` step anyway, though the close itself was content with
it red. A suite left red on purpose, until a later session fixes it, left
the session with no way to reach the land.

### Fixed

- **A red non-required suite is recorded, and the session goes on.** The
  run of record still runs it, and its red result stays on the record. The
  framework logs `run-of-record-red-not-required` with the suite, its
  command and the job's log, and goes on to the next suite and the land. No
  fix is asked for. A suite required for close is handled as before.
  Session 301.
- **The "stayed red" stop names only required suites.** When fixes that
  changed nothing leave the run of record red, the stop's reason no longer
  lists a suite the close does not demand.
- **A release still demands every expensive suite green**, required for
  close or not.

## [3.29.0] — 2026-11-03

**An engine terminal ends with its session.** Start Session opens a
terminal whose shell is the engine's CLI, and until now nothing closed it:
each session left one idle `claude` or `copilot` process behind until
someone closed the tab. One machine had 54 of them, holding most of its
memory and slowing every process start.

### Changed

- **Finished session terminals are closed past a limit.** Dabbler remembers
  the engine terminals Start opens. Once a session is `complete` or
  `cancelled`, its terminal counts as finished, and when more finished
  terminals are open than `dabbler.keepFinishedSessionTerminals` allows,
  the oldest are closed. That ends their engine processes. The check runs
  when a session closes and when Start opens the next one. A terminal
  whose session is in progress, and any terminal you opened yourself, is
  never closed. Session 299.
- **One information toast says what closed.** For example, "Closed 1
  earlier session terminal (session 12) to free memory." Its one button,
  **Change limit**, opens the setting. Nothing is asked.
- **Engine terminals no longer come back on a reload.** They are created
  as transient, so VS Code neither keeps nor revives them, whatever
  `terminal.integrated.persistentSessionReviveProcess` says. A revived one
  used to start the engine again with its opening sentence. Session 299.

### Added

- **`dabbler.keepFinishedSessionTerminals`** (default `2`, minimum `0`):
  how many finished session terminals stay open beside the current one.
  `0` closes a session's terminal as soon as the session closes; a large
  number keeps them all.

## [3.28.0] — 2026-10-30

**Fewer dead ends from the field.** A downstream report on a .NET project
found a release whose Mechanic could not be reached, checks refused for
what an earlier check did, a red full test run retried four times without
a change, and a pack that broke eleven sessions before the release that
first ran it. This release fixes those.

### Changed

- **The Mechanic can be called in on a release session.** A release
  session names no engine of its own, so the Mechanic, Open a Mechanic and
  the Configuration pane now use the repository's configured engine and
  model. Where none is configured, the stop names `dabbler configure
  --engine` or `--mechanic-model`. Session 295.
- **A check is judged on what it changed.** Each of a step's checks is
  measured against the tree the check before it left, so a read-only check
  after one that writes files is no longer refused for the earlier one's
  changes. A refused check names up to five paths it moved. Session 296.
- **`dabbler session rebaseline --path <file>`** moves the step's baseline
  over the named files only. A refusal for a file a report left out prints
  that command, or says to delete the file if it is scratch. Rebaselining
  the whole tree is refused while the stopped step's own files are among
  the uncommitted changes. Session 296.
- **A setting chosen during a session is not counted as the step's work.**
  `dabbler configure` run while a session is in flight no longer puts
  `.vscode/settings.json` into the current step's changed files, unless the
  step declares that file. Session 296.
- **.NET test files are found wherever a test project sits.** Bootstrap
  declares the repository root as the .NET test root. Suites already
  declared are not rewritten. Session 296.
- **A red run of record stops after two fixes that change nothing.** A
  fix that changes no file runs the suite again, which is right once, for a
  flaky test or a process holding a lock. The second such fix in a row now
  stops the run with a `tests` stop the Mechanic can take, naming the
  failing tests, instead of running the suite a third time. A fix that
  changes a file resets the count. Session 297.
- **A release starts only on a pack that works.** Starting a release
  session now runs the declared pack into a scratch folder first. If it
  fails, the start is refused with the pack's last lines, and its whole
  output is kept in `.dabbler/release-rehearsal.log`. Nothing is
  registered, so no release number is spent. Tag releases run no pack and
  are not rehearsed. Session 297.

## [3.27.0] — 2026-10-27

**Build output stays out, and small stops say what happened.** A first
session on a downstream .NET project committed its `bin/` and `obj/`
output, looped between verification and the close, and reported checks
that never started as timeouts. This release fixes those.

### Changed

- **The framework untracks what its own ignore rules match.** When it
  writes its `.gitignore` rules it also removes already-tracked files those
  rules match from the index, leaving them on disk, and the removals land
  with the session. Session 292.
- **A `dabbler` check must name a real verb.** A plan or a `plan amend`
  whose check names a verb the `dabbler` command does not have, such as
  `dabbler noop`, is refused. `plan amend` now applies the same check-program
  rules the plan phase does. Session 293.
- **The bootstrap plan does not list the framework's work as steps.**
  Cross-provider verification, the run of record and the close are named
  as the framework's, so a planner no longer writes them as steps.
  Session 293.
- **The evidence cap names what filled it.** The refusal lists the largest
  files in the bundle and says to ignore build output in `.gitignore`
  before raising `AI_ROUTER_VERIFY_MAX_EVIDENCE_CHARS`. Session 292.

### Fixed

- **An empty solution file is not the solution.** A root `.slnx` or `.sln`
  that lists no projects falls back to the `.csproj` scan, so the project is
  detected as .NET and its build output is ignored from the first session.
  Where both stand at the root, the one that lists projects is read.
  Session 292.
- **"Changed nothing" uses the close's rule.** A session with uncommitted
  work, such as an edited `session-plan.md`, is no longer passed through
  verification as unchanged and then refused by the close. Session 293.
- **Step 1 is measured from plan acceptance.** The step baseline is taken
  when the plan is accepted, so files written before step 1 count as step
  1's work and are not refused when the report names them. Session 293.
- **A check that could not start says so.** A program that could not be
  run is reported as `exit none (failed to start)`, not as a timeout.
  Session 293.
- **The close names a lost run record.** When the state-writes ledger is
  missing, the refusal says the run records are gone and that the way
  forward is a person's `dabbler session rollback`. Session 292.

## [3.26.0] — 2026-10-27

**Stops with a way forward.** A field report on a downstream .NET project
found stops around the run of record, verification rounds that could not
see what earlier rounds had asked for, and release and Mechanic failures.
This release fixes them.

### Added

- **`dabbler packaging --rehearse`.** Runs the declared pack into a scratch
  output, pushes nothing and files nothing, and exits 0 only when the pack
  exits 0, makes a file and leaves the repository unchanged. A packaging
  session names it as its check, so a pack that fails is found there and
  not by the next release. `--dry-run` is unchanged. Session 290.

### Changed

- **The land refuses a tree that moved after verification.** A path other
  than the session's own records that changed after the verified tree, such
  as a file dropped in while the suite ran or a `__pycache__`, now sends the
  session back to verification before anything is committed. Nothing
  unverified is pushed, and a session no longer lands twice. Session 288.
- **A failed run of record can be re-run.** Answer `fix-run-of-record` with
  no change over the verified tree, and the suite runs again without a
  verification round, so a flaky or pre-existing failure no longer forces an
  edit. The round after a failed run of record is told which suite failed
  and that the framework asked for the fix. Session 288.
- **A round sees what earlier rounds asked.** Each finding's acceptance
  criterion is stored with the round and shown to later rounds beside the
  finding, so rounds stop swinging between demands. Session 289.
- **The reviewer asks for the real path once.** Where every test replaces a
  boundary (an in-memory database, a stubbed client, a partial seed), the
  reviewer asks for evidence that the shipped configuration and the real
  path run at least once. A guard test (allow-list, scan or contract)
  changed in the same diff as the thing it guards counts as a test edited
  to pass. Session 289.
- **An unreachable provider goes to the person.** The unattended Mechanic
  is no longer called in on a `provider-unreachable` stop, because a retry
  recovers it and an edit cannot. Session 290.

### Fixed

- **A pack's cleanup never fails the pack.** The pack retries removing its
  scratch folder. If a .NET build server still holds files there, the pack
  warns with the path left behind and keeps its result instead of crashing
  with `EPERM`. Session 290.
- **The unattended Mechanic launches.** It runs on the engine the session
  declared at its start. Before this fix it ran on the pull loop's `cli`,
  which no built-in command runs, so it was never called. Session 290.
- **The dispositions ask states the citation cap.** A cited file over
  16,384 bytes is cited as `path:START-END`. Session 289.

## [3.25.0] — 2026-10-27

**The session plan is the requirement.** The author's own work plan is a
reading of it, and the reviewer now holds the two apart. Three tooling
defects a downstream .NET project hit are fixed alongside.

### Changed

- **A non-goal may not cut what the session plan requires.** The Primary
  Reviewer is told that the session plan's section, and the documents it
  cites, outrank the work plan's task and non-goals. A non-goal that
  excludes, narrows or defers required work is a blocking Completeness
  finding, unless it defers to a later session the plan names. The author's
  plan ask states the same rule. Session 285.
- **Tests are not edited to pass.** An existing test or golden file rewritten
  in place to make the change pass, or a number the session plan states
  scaled down without a recorded decision, is a Completeness finding.
  Session 285.
- **`dabbler session plan` refuses while a session is in progress.** The
  project plan can no longer be rewritten mid-session and then cited in a
  dispute. Record it before the next start, or after a cancel. Session 285.

### Fixed

- **The provider recorded is the model's vendor.** `session start` with a
  `--provider` that disagrees with the model now records the provider the
  model resolves to, so `sessions.json` and `change-log.md` name the same
  vendor. Session 286.
- **.NET test output is ignored as build output.** `TestResults/` (a
  `--blame-hang` dump), `coverage*.json` and `coverage*.xml` join `bin/`
  and `obj/` in `.gitignore`, so running `dotnet test` in a step's check no
  longer changes the tree the check is measuring. Session 286.
- **An EF Core migration satisfies its declared name.** A step declaring
  `Migrations/0002_X.cs` no longer logs `step-file-unchanged` when EF Core
  writes `Migrations/<timestamp>_0002_X.cs`. Session 286.

## [3.24.0] — 2026-10-26

**Existing work is welcome.** A project no longer has to begin from a clean
remote and an empty folder: what is already there becomes the starting
point, and the planning session reads the code it finds instead of
planning a skeleton over it.

### Added

- **A remote or folder that already holds files is a starting point.** Set
  Up New Project reads the repository's URL before bootstrap; when it holds
  branches it says what is there and offers *Pull it and start from it* —
  a clone into an empty folder, a merge into one that already holds files
  — and declining writes nothing. Files already in the folder are offered,
  once, as the project's starting commit. From a terminal the same answers
  are `dabbler bootstrap --from-origin` and `--commit-existing`. Session 281.
- **The planning session reads an existing solution.** Where the
  repository's root already holds a .NET solution or project, a `pom.xml`
  or a `build.gradle`, session 1's brief names those files and asks for
  their structure to be read, for the plan to say whether it suits the
  framework's module-per-folder layout and what does not, and for the first
  sessions to align Dabbler's documents, suites and module boundaries with
  the projects that exist before any feature work. The first numbered
  session adopts that solution and adds only what is missing instead of
  writing a skeleton over it, and every session's plan ask names the files.
  A blank repository's plan is unchanged. Session 282.

### Changed

- **A host's starter files are not work.** A README beside a `.gitignore`,
  a LICENSE or a `.gitattributes` — what most hosts create — is merged as a
  placeholder without asking, and the refusal for anything more says what
  it found. At session 1, files left uncommitted are offered *Commit them as
  the starting point* first, ahead of *Undo the Changes*. Session 281.

## [3.23.1] — 2026-10-26

### Fixed

- **Open a Mechanic works on a Copilot session in flight.** It refused with
  "GitHub Copilot needs a model and neither this repository nor this
  machine names one", and its *Choose the Model* button refused in turn,
  because a session in flight reports its own model rather than one chosen
  for the next. The Mechanic now opens on the engine and model the session
  declared at its start, offering the Mechanic Model first where one is
  set. Session 280.

## [3.23.0] — 2026-10-21

**A stuck session asks an AI for help before it asks you.** When the
framework stops, it now calls in a Mechanic — a fresh AI conversation on
the authoring engine — to diagnose the stop and, where it can, make the
smallest fix that gets the session moving. Problems the framework and an AI
can settle between them no longer reach you; the ones that need your
decision reach you with a memo saying what went wrong and what to do.

### Added

- **The Mechanic, attended and unattended.** `dabbler consult --mechanic`
  briefs a fresh AI on a stopped session: the stop in the framework's own
  words, the records it rests on, and what it may and may not do. Every fix
  it makes is logged in `docs/sessions/mechanic-log.md`, reviewed by the
  Primary Reviewer with the session's diff, and listed at the close.
  `dabbler.mechanic` decides who calls it in: `unattended` (the default)
  lets the framework call it in on a stop, within a deny-list of your
  authority — it never cancels, rolls back, closes, changes the plan,
  touches credentials or weakens a test; `attended` waits for you to open
  one; `off` names none. One attempt per stop, two per session, twenty
  minutes each, and an attempt that does not clear the stop is undone.
  Sessions 274–276.
- **A Mechanic Model of its own.** `dabbler.mechanicModel`, set with
  `dabbler configure --mechanic-model <model>`, lets the Mechanic run on a
  more capable model than the author; unset, it is the Authoring Model.
  Session 275.
- **In the extension.** *Open a Mechanic* on a stopped session, a
  Configuration row for `dabbler.mechanic`, an *Authoring Model* and a
  *Mechanic Model* row under Authoring AI, and the Mechanic's memo shown on
  a stop. Session 277.
- **A cancelled session gets its transcript.** Cancelling now renders,
  commits and pushes `docs/transcripts/session-<N>.html`, opening with a
  CANCELLED banner, the reason and the last phase reached — so the failure
  that most needs reading is no longer the one that leaves nothing behind.
  A rollback keeps the page. Session 273.

### Changed

- **An API out of credits pauses for funds.** An exhausted balance —
  OpenAI's, Anthropic's, Google's billing limit, or the Copilot seat's AI
  credits — is no longer retried as a rate limit and then failed. The
  session pauses as "waiting for funds: <vendor>", naming where to top up;
  add funds and ask for the next instruction (or press Continue), and it
  makes the same call again. Session 272.
- **A failed release is diagnosed.** A refused publish calls the Mechanic in
  to read the publish job's whole log and say what went wrong, without
  editing anything. A cause outside the repository — an expired feed
  token, a login, a feed that was down — is fixed by you, and the next
  instruction resumes the release at publish. A cause in the code comes
  with a drafted fix session and a new release session for you to approve.
  Session 278.

## [3.22.1] — 2026-10-17

### Fixed

- **The Configuration row names what each role runs on.** Its description
  is the authoring engine and the reviewing vehicle the Reviewing AI row
  shows — `claude-code · api` — and no longer the machine's vehicle, which
  decides none of the rows beneath it. A repository whose machine default
  is the Copilot seat read `claude-code · copilot-cli` there while nothing
  ran on the seat. Session 270.

## [3.22.0] — 2026-10-16

**A session leaves a record a second developer can read.** Until now what a
session did lived in the terminal it was watched in and in an untracked
ledger. Every session now ends with one self-contained page,
`docs/transcripts/session-<N>.html`, rendered from the framework's own
records and committed after the close — the plan it ran under, the work it
did, how each verification finding was answered, and how many tests each
run of record ran. Alongside it: a choice made in the Configuration lands
on the trunk as it is made, a rollback pushes its own commit, and a suite
may declare that it runs whole at every close. Sessions 247 to 267.

### Added

- **Session transcripts.** After the close, a Log phase renders the
  session's transcript and commits it on its own; `dabbler.transcript`
  (`off`, `outline`, `full`) says what it carries, read through the same
  layers as every other choice. The page opens with the session's section
  of the session plan and its work plan — each step's ask, checks and the
  files it changed, under the landed commit, linked to the commit page on
  GitHub and Azure DevOps — then the verification rounds, each round's
  findings with how the author answered them (fixed, disputed, and the
  adjudication's outcome), and the test runs with their passed, failed and
  skipped counts. Secrets are scrubbed; a passing job's output is carried
  only under `full`, and the line says so. The framework's own terminal
  lines are now also kept as `events.jsonl` under the run.
- **`dabbler transcript --from <N> --to <M> [--full] [--out <dir>]
  [--commit]`** renders sessions that ran before, from records already on
  disk, never overwriting a page. A session recorded before the event log
  still lists the files each step declared.
- **`whole_at_close: true`** on a suite makes the close run it whole
  whatever the share of the tree a session changed. This repository
  declares it on its three suites.

### Changed

- **A choice made in the Configuration is committed as it is made.**
  `dabbler configure` (and so the pane) commits the `.vscode/settings.json`
  it writes, alone, and pushes where the branch tracks an upstream; with a
  session in flight the file rides with that session instead. An
  uncommitted settings file no longer stops a release at publish.
- **A step's instruction names its declared files** and marks each as
  existing or new, so an existing file is read before it is written.
- **A session's record exists before it is told it is done**: `done` is
  issued after the transcript is written, committed and pushed, and a
  transcript still never stops a session.
- **A review is sized by what it reads.** Transcript pages and run records
  are listed to the reviewer by path rather than sent, and a seat model's
  prompt budget is its provider's context window rather than a flat
  200,000 tokens.

### Fixed

- **A rollback pushes its own commit**, whether or not it reverted one, so
  a release after a rollback is no longer stopped at publish over an
  unpushed record; a release refused only because the branch is not pushed
  says `git push` and resumes at publish.

## [3.21.0] — 2026-10-05

**Roll back to the start of any session that ran.** The reset 3.20.0 shipped
applied to the session in flight only, and the operator's first walk of it
met the narrowness at once: on a sample whose sessions ran two to three
minutes each, the click reached the verb after the session it was clicked
on had closed and the next had started. The recovery a developer needs is
a rollback to the start of whatever session they select — in flight or
completed — which undoes that session and every session after it: a
sample re-run from a chosen session, or a problem that spans several
sessions undone back to where it began. Sessions 244 and 245.

### Added

- **`dabbler session rollback [N] --reason "<why>"`**, replacing `reset`. A
  person's verb for a session in flight or completed; a cancelled session
  is restore's and a not-started one has nothing to roll back. It cancels
  any session in flight so loops end, reverts every commit since the
  session's start (newest first) and pushes — never rewriting pushed
  history, a hard reset only where nothing had landed — moves aside the run
  records of every undone session, returns their rows to not-started, and
  puts a `rollback` entry on the activity log naming the span and the
  reason. Every session row now records `startCommit`, the commit it
  started on, so the anchor travels with the ledger.
- **Three guard rails, and no more.** A rollback refuses to reach or pass a
  session that released: a tag and a listing cannot be unpublished, and a
  release run again would collide with its own tag. Work no commit holds is
  kept first as one commit on a local branch `dabbler/rolled-back/s<N>-<time>`,
  so nothing a rollback touches is gone — and what it reverted is still in
  history, so a rollback is itself undone with `git revert` of its commits.
  `--dry-run` answers what would be undone — the sessions, the commits,
  whose and how old, the files the tree carries — as JSON and changes
  nothing.
- **Rollback to Start of This Session** in the Work Explorer, replacing
  Reset Session, on a session in flight or completed. One dialog, built
  from the dry run's facts: the sessions undone, the commits reverted and
  whose, the oldest, the files kept on a safety branch. Roll Back or Keep,
  and nothing asked after it — the reason box that followed the old
  confirmation is where a click was lost, waiting unseen.

## [3.20.0] — 2026-10-05

**A session that went wrong is reset to where it started.** A staff member's
.NET sample, 2026-10-02: the engine's fix outgrew a check its own step plan
had declared, the fix was refused three times on that check, and the engine
cancelled the session — then started and cancelled the five sessions after
it trying to get back, and committed the cancelled session's never-verified
work on the way. Sessions 240 to 242 answer each of those.

### Added

- **`dabbler session reset --reason "<why>"`, and Reset Session in the Work
  Explorer.** The third way to end a session, beside carrying on and
  cancelling: the repository goes back to the commit the session started on
  — a hard reset of the tree before the land, a revert of every commit since
  the start and a push after it, so pushed history is never rewritten — the
  session's run record is moved aside, its test runs leave the record, the
  restored ledger is recorded as a sanctioned write so the close accepts it,
  and the reset goes on the activity log under the session. It applies to
  the session in flight and to no other, is a person's verb refused to an
  engine, and every stop offers it beside the cancel. The Work Explorer's
  item sits on the row in flight only, says what will be lost and asks you
  to confirm; the session is then at not-started with its plan as it was,
  ready to amend and Start again.

### Changed

- **A refused check names the step that declared it and the way past it.**
  The fix round runs every step's checks; one that fails now says whose it
  is and ends with the verb that amends a check that no longer describes its
  step, and with `--status blocked` for a step that cannot be done. The
  fix-round ask and the stop after three refusals say the same.
- **Cancelling is a person's, forced or not.** An engine's cancel of the
  session it is working is refused with "report the step blocked and say
  why"; a blocked report leaves the session in flight and names the person,
  and every start of a later session is refused until they decide. A cancel
  is for objectives no longer wanted; implementation trouble is carried on,
  reported blocked, or reset.
- **What becomes of a cancelled session's work is a person's answer.**
  `--commit-changes` and `--undo-changes` on `session start` are refused to
  an engine.

### Fixed

- **The close read the session in flight off the raw ledger, which has no
  such field.** So the gate counted the session's own whole run in deciding
  what it owed while the run-of-record phase did not; a whole run that took
  longer than the last one flipped the gate to a targeted record nobody had
  made, and the close refused a session that had just passed its suites.
  Both now read the in-progress row.

## [3.19.3] — 2026-10-01

**A Copilot seat whose CLI came from npm can author and review.** The npm
package installs only a `copilot.cmd` shim, and a batch file can be run by
nothing but `cmd.exe` — so on a machine with no `copilot.exe` every seat call
went through a `cmd` command line, which cut a verification prompt at its
first newline, dropped every flag that followed, and refused anything longer
than 8,191 characters as *The command line is too long.* A staff member's
verification round failed on exactly that; a coworker reproduced it.

### Fixed

- **Where the CLI is only a shim, every prompt travels by file.** The seat
  writes the whole prompt to a temp file and hands the CLI a one-line
  instruction pointing at it, whatever the prompt's length — the route large
  prompts already took, now taken at every size on that machine, so nothing
  reaches a command line that would break it. On a seat with the real
  `copilot.exe` nothing changes: the prompt still travels inline up to the
  existing threshold.
- **A round record says why it pulled.** Round output carries
  `handoff_reason`, `threshold` or `batch-shim`, so a small prompt that
  travelled by file is not read as a size bug.
- **An argument holding a newline is refused instead of silently cut.** A
  call through a batch shim that would arrive truncated at exit 0 now fails
  and says so.

### Changed

- The README's Copilot column names both installs: WinGet's `GitHub.Copilot`
  and the npm package both work.

## [3.19.2] — 2026-09-25

**A Start that cannot start says what to press.** A seat with no authoring
model met a refusal that handed the work back: it said the Configuration
was "now in front of you" when nothing had been revealed, it named this
repository when the machine had been read too, and it named no way on at
all for anyone outside the editor.

### Changed

- **A Start refusal carries the row that ends it.** Where no authoring
  model is named, the notification offers **Choose the Model**; where no
  engine is, it offers **Choose the Vehicle**. Pressing one opens that
  Configuration row's own pick, so what is chosen there is saved and the
  next **Start Session** asks nothing. Declining starts nothing and
  changes nothing, and the Solution Explorer is still there for whoever
  takes neither.
- **Both refusals say which layers were read**: neither this repository
  nor this machine names one. Naming this repository alone sent anyone who
  had set a machine default with `--mine` to look in the wrong file.
- **Both name the terminal way on** -- `dabbler configure
  --authoring-model <id>` and `dabbler configure --engine <engine>` --
  and neither claims anything is in front of the person.

## [3.19.1] — 2026-09-22

**A release runs only the tests nothing has proved.** A release session
changes no code, yet it ran every expensive suite whole again, although
the session before it had already run them against the same tree.

### Changed

- **Before the pack, a suite runs whole only where no passing whole run of
  it stands against the tree being released** -- one a session ran
  targeted since, or one the tree has moved under. The reading is the one
  the close's freshness gate makes, and a suite so proved is not run: the
  log names the run that proved it. A red whole run still stops the
  release, with the same ways on.

## [3.19.0] — 2026-09-22

**A release is a session of its own.** Every session used to carry a
release decision, and a releasable session could not close without a
published packaging run: work done and verified was stranded behind a feed
it could not reach, and the only ways past were a person's verbs, which a
VS Code terminal on Windows refused.

### Changed

- **Ordinary sessions never publish.** A release is a session headed
  `(release: <version>)` in the session plan, planned, moved or cancelled
  like any other. It has no AI work, no tests of its own and no review:
  **Start Session** on one opens no AI, and the framework runs the whole
  suites, packs with the release's version as `{version}`, pushes, tags,
  records the run and closes, in the Dabbler terminal.
- **A release session's start checks three things first**, and refuses
  naming the way forward: a `packaging:` block is declared, every session
  since the last published release closed VERIFIED, and `version.json` (or a
  tag release) says the release's version. A failed pack or push is a stop
  whose way on is to cancel the release, fix it in a session, and plan a new
  release session; a version is spent only by a push that succeeded.
- **Packaging is a session of its own.** New plans no longer write
  `packaging.pack` in the skeleton session; the AI plans a packaging session
  that writes the block and nothing else, and proposes each release's
  version for you to approve with the plan.
- **A person at a VS Code terminal is a person.** `hold-release`,
  `cancel --force` and `close --force` no longer require an interactive
  terminal, which the shipped `dabbler.cmd` never reports: anything without
  an engine's marker is a person.
- **A malformed `packaging:` block is refused** where a session is declared
  releasable, in the block's own words, instead of being read as declared.

### Removed

- The `dabbler.release` setting, its **Ship by Default** / **Release on
  Request** item on the Solution Explorer's solution row, and `dabbler
  configure --release`. A work plan that names `release` or `hold_release`
  is refused; one recorded earlier is read as it was.

## [3.18.0] — 2026-09-21

**Every choice is this repository's, and the machine's is only its default.**
With two VS Code windows open on two repositories, changing the reviewer's
model in one changed it in the other: the engine and both reviewers' models
were kept in one file for the whole machine and nowhere else. A reviewer is
never from the author's vendor, so two repositories whose authors are
different vendors had no reviewer both could start under.

### Changed

- **A choice made in the Configuration is saved to the repository**, in its
  `.vscode/settings.json`: the engine (`dabbler.engine`), the authoring model,
  and each reviewer's model (`dabbler.reviewerModel`,
  `dabbler.auxiliaryModel`) — as the vehicles and the authoring model already
  were. Two windows no longer change each other, and a reload shows what was
  there before, because there is nothing in the window to lose.
- **The machine's default is what a repository falls back to.** A repository
  opened for the first time uses it. The first choice you make anywhere
  becomes the machine's default where the machine had none; after that a
  repository's choice leaves the default alone. An authoring model becomes
  the default only beside the engine that runs it: a Copilot repository's
  model is not made the default of a machine whose default engine is Claude
  Code. Where a default cannot run — a model the engine in force does not
  list — the row says so, and Start refuses before anything is billed, naming
  the machine's default as where it was chosen.
- **Start Session asks nothing.** It starts with the engine and model this
  repository's Configuration shows. Where the Configuration names no engine —
  or a Copilot seat and no model — it starts nothing, says which row needs a
  choice, and brings the Configuration to the front: a choice made there is
  saved, so the next Start asks nothing.
- **Every row says whose its choice is**: `· this repository` or `· machine
  default`, with the rest in the tooltip. `dabbler configuration explain`
  names the layer that decided each choice and the one it shadows.
- `dabbler configure` writes the repository for every option, and
  `--mine` writes the machine's default only; `dabbler session start` with no
  `--engine` reads the repository's choice, then the machine's.

### Added

- **Start Session with Different Models...** asks for the engine, its model,
  the reviewing vehicle, the Primary Reviewer and the Auxiliary Reviewer, for
  one session, and writes none of them down. The reviewing vehicle comes
  before the reviewers because it decides their lists: the seat's models are
  not the direct API's. A reviewer is never from the author's vendor, and the
  Auxiliary never from the Primary's either, so each list offers only what
  the picks before it allow — a session authored by Claude in a repository
  that reviews with Claude is one pick away, and the repository's own choices
  are untouched. It is never silent about a role it cannot fill: where
  nothing may review the chosen author it says so and starts nothing, and on
  a machine that reaches two vendors and no third — where no session can have
  an Auxiliary at all — it says what that means for a dispute and lets you
  decide. From a terminal: `dabbler session start --reviewer-transport
  <vehicle> --reviewer-model <id> --auxiliary-model <id>`.

### Renamed

- **Keep as My Default is Keep as Machine Default**, and is on every row that
  holds a choice — both Vehicle rows, the authoring Model row and both
  reviewers' — where it was on three. It makes the row's current value the
  machine's default and leaves this repository's choice as it is.

### Worth knowing

- A repository's `.vscode/settings.json` is committed, so a choice made there
  travels to everyone who clones it — as the authoring model and the vehicles
  always have. A teammate whose seat does not list that model is told so at
  Start Session, with the file and the one command that changes it. Use **Keep
  as Machine Default** for a preference that is yours alone.

## [3.17.0] — 2026-09-21

**A test run reads as one line a project.** A .NET run of record filled the
Dabbler Terminal with forty lines of restore paths and adapter advice around
the one line that mattered — and buried three test projects that had found no
tests at all. For `dotnet test` and for Maven, the terminal now shows what
happened and keeps everything else one file away.

### Added

- **One line a test project, for `dotnet test` and Maven Surefire.** While a
  suite runs the Dabbler Terminal says `running <project>`, then a green `✔`
  or a red `✘` with the project's name and its counts — passes green, failures
  red, tests that did not run amber, zeros muted. Under a failed project it
  names the failing tests with the first line of each message (the first ten,
  then a count). Lines appear as the suite prints them and are never held to
  be put in order, so projects that run side by side report side by side.
- **A project that found no tests says so, under a warning of its own** —
  `⚠ <project>: no tests found` — instead of reading as one more pass.
- **The suite's own output is kept whole** in `.dabbler/test-output/`, and the
  terminal names the file. Nothing is summarised away: if the run failed and
  no failing project was read — a build that never reached its tests — or if
  nothing was recognised at all, the suite's output is shown whole, as before.
- Any other test runner is shown exactly as it was. So is Microsoft.Testing.
  Platform's summary line, which is a different format and is not read yet.
  The counts are a view: a session's outcome is still the suite's exit code
  and nothing else.

### Fixed

- **Start Session no longer refuses a reviewer model that every other screen
  accepted.** A model picked by its vendor's dated name
  (`claude-haiku-4-5-20251001`) on a machine whose list spells it another way
  (`claude-haiku-4.5`) was taken by the Configuration pane, confirmed by
  `dabbler configuration explain`, and then refused at Start. Start reads the
  name the way the others do. A model that is not on the list under any
  spelling is still refused.
- **`dabbler session interrupt` says what will happen to your message.** It
  used to say the framework would end the AI's work and re-invoke it, which
  is not what happens now that the AI runs in its own terminal. It says the
  message arrives with the AI's next instruction — and, once every step has
  been answered, that it may never be read, and to tell the AI in its chat
  instead.

### Internal

- A framework job does not hold the output of the command that started it;
  a test now holds it to that. (3.16.0's notes suspected it did. Measured, it
  does not.)

## [3.16.0] — 2026-09-20

**Every answer asks for what comes next.** A session stalled with nothing
wrong in the framework: its loop was healthy, the next instruction was
written, and the AI — which had answered — never started its waiter again, so
nothing delivered it. Reminders and a Resume button leave that gap where it
is. It is closed instead: the AI's answer is itself the request for the next
instruction, so an AI that answers has nothing left to remember.

### Changed

- **Start Session opens your AI's own terminal and the Dabbler Terminal, and
  no framework loop.** The AI asks for one instruction with `dabbler session
  next`, does what it says, and starts the command the instruction names as a
  background command. That command — `dabbler session report ... --next` —
  takes the answer, stays open while the framework checks, tests, reviews,
  commits and pushes, and prints the next instruction when it exits. Your
  AI's chat stays free the whole time, and no framework process sits waiting
  for it.
- **A repeated answer takes nothing twice.** If the background command dies —
  a closed terminal, a killed task — the AI runs the same command again. The
  answer is accepted once, the framework carries on from the job its record
  names, and no check, review round, commit or push runs a second time.
- **The author may cancel the session it is working**, with `dabbler session
  cancel <its number> --reason "<why>"` and no `--force`. The reason is
  recorded and your working tree is left as it was. Any other session's
  number is refused to an AI, and `--force` stays a person's.
- **The Dabbler Terminal says every framework line one way**: `20:02:12
  event key=value`, whether the terminal wrote the line or replayed it from a
  job's log. Lines that began `dabbler [20:02:12]` are drawn the same as the
  rest, so a step or a phase looks the same whoever reported it.
- **The Dabbler Terminal only watches.** Closing it changes nothing about the
  session, and reopening it shows the phase, who owes what and for how long,
  from the record.

### Removed

- **Resume Session.** There is no loop for it to start again. A stopped
  session is carried on by asking your AI, in its chat, to run `dabbler
  session next`, which picks up in the phase the stop was in; every stop's
  own message says so.

### Fixed

Found by walking this release, installed, with both engines before it shipped
(`docs/uat/uat-installed-conversation.md`):

- **An AI whose answer command is cut off starts it again.** The instruction
  said to repeat a command that had "printed nothing at all", and a killed one
  has printed the framework's progress: one engine read that, decided the
  framework would finish alone, and ended its turn over a session nothing
  would move again. The rule now turns on what the output ends with.
- **An AI refused `session cancel --force` is told its own way to cancel**,
  where it used to be told to report the step blocked — which paused a
  session its operator had asked it to cancel.
- **A package built on a developer's machine is the package CI builds.** The
  build starts from an empty `dist`, so it no longer carries schemas a later
  release removed, or the lock and the `router-metrics.jsonl` a router run on
  that machine left beside the bundle. Published builds never did.

### Kept, as a fallback

- `dabbler session run --mailbox`, with the AI running `dabbler session
  wait`, still works when a person starts it by hand in a terminal. It stays
  until this release has been through its soak.

## [3.15.0] — 2026-09-20

**No silent wait.** In a beta test a session waited six hours for something
that never came, and nothing on the screen said what: the framework was
waiting on the author, the author's waiter was not running, and two loops
were driving one session, each logging its own overdue on its own clock.
At every moment now, exactly one thing is true and the framework says which.

### Added

- **One answer to "who is this waiting on"**, on `run.json` and read by
  `dabbler status`, the Work Explorer's session row and the Dabbler
  terminal without any of them deriving it a second time: the author owes
  an answer, a framework job is running against a deadline, or a person
  owes something -- with what for, since when, by when, and the last REAL
  progress, which is a persisted milestone and never a heartbeat. The
  in-flight row says "Author owes step 4 — 2:13" where it used to say "in
  flight".
- **A waiter says it has read the instruction.** `dabbler session wait`
  stamps a beacon as it hands one over, so "no waiter has read it" is a
  different sentence from an AI that is merely slow to answer -- the one
  the beta test could not say.
- **A deadline on every framework job**, from that job's own recorded
  durations or a declared default for its family. Past it the job is
  ended and started once more; only a second overdue is a stop, and it
  says which job, how long it ran, and where its log is.
- **Stop Session**, beside the session in flight in the Work Explorer: it
  runs `session interrupt --stop` with your reason, and the loop honours it
  *inside* a job, so a verification round or a whole suite ends where you
  asked rather than minutes later.
- **A stop reaches you where you are**: one notification carrying the
  stop's first sentence and who acts next, beside the line the Dabbler
  terminal already prints.

### Changed

- **A stop the framework can cure is not a stop.** The close rewinds to the
  phase that remakes the gates that failed, bounded by the set of gates
  rather than by a sentence carrying a timestamp; a tree that moved after
  the run of record is tested again; a missing work plan sends the loop
  back to planning; and a dispute the ledger refuses refuses the
  dispositions answer instead of halting the session.
- **A reviewer call that failed is retried against the reviewer you
  chose**, never with that reviewer's vendor excluded -- which is how a
  service that was briefly unavailable used to reach a person as a vendor
  conflict. The failure is on the round's record in the transport's own
  words, and only a failure that repeats stops anything.
- **One loop drives a session.** A loop that loses the lease while waiting
  on an answer stands down and writes nothing over the loop that holds it,
  and a beat file is removed only by the process that wrote it.
- **A revived loop is not invisible**: the Dabbler terminal follows the
  loop's own `loop.log`, so a loop a waiter restarted detached is read
  there like any other.
- **A check is a program.** A work plan whose check names something this
  machine cannot spawn -- `Test-Path`, a shell builtin -- is refused while
  the author can still rewrite it, rather than failing the step three times
  afterwards.
- The managed body names every kind the waiter prints, says a
  dispositions rejection is answered rather than fixed, and says what a
  waiter that prints no instruction means.

## [3.14.0] — 2026-09-20

**One authority for each lifecycle fact.** A beta session was read as
releasable though nobody had said so, the AI cancelled it, and it ended with
uncommitted code. Each step of that was the framework saying one thing in two
places.

### Added

- `dabbler session hold-release --reason "<why>"`: a person holds the release
  of the session in flight, and the session closes as held -- landed,
  verified, nothing published -- with the reason in the close's own rows.
  One way only, and refused once the session has published. The publish
  pause offers it as its second way on; before it, a release that could not
  succeed left two exits, publish or cancel.

### Changed

- Whether a session releases is decided in one place: its accepted plan,
  under this checkout's `dabbler.release`. The typed `dabbler session
  declare` is gone. It shipped a session unless told to hold it, whatever the
  setting said, and a declaration made first beat the plan.
- No AI ends a session by force, whichever engine it is. `session cancel
  --force`, `session close --force` and `session hold-release` run from a
  click in the editor or from an interactive terminal, and are refused
  everywhere else in the same words -- an AI's tool runs its commands with
  no terminal, so this holds for an engine nobody has measured. Claude Code,
  Copilot CLI and any engine the extension or the framework started are
  refused by name as well. A forced close used to ask nothing at all. A
  script that force-cancels through the command line is refused too.
- `dabbler session cancel --force --reason "<why>"` means the session in
  flight, so the cancel a pause prints runs as printed. It says what it left
  uncommitted, and that the next start offers to commit or undo it.
- `dabbler session next` refuses while a loop is driving the session. It
  used to take the loop's lease, and the loop died with no pause recorded
  and its last accepted answer lost.

### Fixed

- A session cancelled while its loop was running is no longer driven on. The
  loop reads the ledger at every phase, while it waits, while a job runs, and
  before the commit and the push; a cancelled session's work is never
  committed or pushed, and the AI is told the session was cancelled, by whom
  and why, and to stop.
- Four messages sent their reader to `session next`; under a loop they now
  name `dabbler session wait`. An answer that arrives after a cancellation is
  told what the session's own last instruction said, and no longer told to
  run `session start`.
- A disputed verification cap no longer offers `verify reopen`, which refuses
  there, and unattended pauses print `session drive` with its engine.

## [3.13.7] — 2026-09-18

**Every setting the vendor refuses is dropped, not just the first.**

### Fixed

- Claude Haiku 4.5 reviewing on `api` still stopped verification: it
  refuses both the effort and the thinking setting the framework sends
  by default, one per call, and 3.13.6 dropped only the first. Now each
  refusal that names a setting the call carried drops that setting and
  calls again, until the vendor accepts or nothing is left to drop. The
  round's record lists every setting dropped with the vendor's reason,
  and the Dabbler terminal says each once. A refusal that names no
  setting the call carried fails as before.

## [3.13.6] — 2026-09-18

**A reviewer the pane offers can review, and a pause says Resume Session.**

### Fixed

- A Primary Reviewer that does not support the thinking setting the
  framework sends by default (Claude Haiku 4.5 on `api`) stopped every
  verification with `no-verdict`. When the vendor answers that the model
  does not support that setting, the call is made once more without it;
  the round's record names the setting dropped and the vendor's reason,
  and the Dabbler terminal says so once. Any other refusal fails as before.
- The "fell past its preference order" notice no longer fires for a model
  you chose yourself, names at most three skipped models and counts the
  rest, and a verification stop's reason now opens with the refusal that
  stopped the round rather than with that notice.
- A paused session now tells you to click Resume Session, with
  `dabbler session run --mailbox` as the way on outside VS Code, instead
  of `dabbler session next`, which a plain terminal does not have.

## [3.13.5] — 2026-09-18

**The Configuration pane can set what it offers, and says when a choice no longer fits.**

### Fixed

- Choosing a Primary or Auxiliary Reviewer model from the pane in a
  checkout that reviews on `api` was refused as "not a model the
  copilot-cli transport lists". `dabbler configure --repo-root` judged the
  pick against the vehicle of the directory it was called from rather than
  the checkout it named. It now reads the named checkout's settings, so a
  model `dabbler configuration options` offers is one `configure` accepts.
- A chosen model the vehicle now in force does not list (the authoring
  model after an engine change, or a reviewer after the reviewing vehicle
  moves) is no longer reported as "it is used". `configuration explain`,
  `configuration options` and the pane's model row say which vehicle does
  not list it, and that the next session (or, for the Auxiliary, the first
  dispute) will stop on it. The choice is kept, and nothing is substituted.

## [3.13.4] — 2026-09-18

**A new repository's first session lands, and a planning AI is left to plan.**

### Fixed

- The land's push on a branch with no upstream sets it, where the
  repository has exactly one remote: a new repository's first session no
  longer stops on git's "has no upstream branch". With more than one
  remote the stop stays, and names `git push --set-upstream <remote>
  <branch>`, because which remote is the trunk's is yours to say.
- The `plan` step is no longer said to be quiet after five minutes. It is
  asked to change nothing, so an unmoving tree there is not a hang; it is
  held to the stall threshold alone. Work steps keep the notice.
- A Maven repository's `.gitignore` carries `dependency-reduced-pom.xml`
  beside `target/`, so the shade plugin's by-product from a step's own
  `mvn package` no longer refuses the step's report.

## [3.13.3] — 2026-09-18

**A quiet AI is said so in minutes.**

### Fixed

- A step that has had no answer for five minutes over a tree that has not
  moved is said once in the Dabbler terminal: how long it has waited, how
  long since a file changed, and that the AI's CLI may be waiting on a
  command that hung. `supervision.jsonl` records it as `instruction-quiet`.
  An AI that is still editing is not interrupted, and nothing is killed or
  typed into its CLI.

### Changed

- The skeleton session's text says the declared suite carries
  `expensive: true` and a hang limit (`dotnet test --blame-hang-timeout`,
  Surefire's `forkedProcessTimeoutInSeconds`). The planning text's Java
  handoff names `mvn package` writing into `{output}`. The step ask says
  every test command has a time limit.
- The CSV tutorial explains why VS Code's Testing view can be empty after
  the sessions verified.

## [3.13.2] — 2026-09-18

**A session that passed says so.**

### Fixed

- A session whose last verification round left nothing blocking is recorded
  `VERIFIED`, whatever word the reviewer wrote. A reviewer that wrote
  `ISSUES_FOUND` with only minor findings used to leave the session labelled
  `ISSUES_FOUND` — and, in a ship-by-default repository, held its release,
  because a session publishes only what verified. Each round's own record
  still keeps the reviewer's word.
- The verdict is read where the reviewer wrote it: `VERIFIED` or
  `ISSUES_FOUND` at the start of any line, bare or in bold, the first such
  line deciding. A reviewer that narrated a paragraph before its verdict was
  read as `ISSUES_FOUND`. A verdict word inside a sentence is still not read,
  and a response with no verdict line still fails closed.
- The Work Explorer's session tooltip shows what a verified session's reviewer
  noted beside the verdict: `Verification: VERIFIED (1 minor, 2 nits)`.

## [3.13.1] — 2026-09-18

**The Reviewing AI's Vehicle row sets what it shows.**

### Fixed

- Picking a vehicle on *Configuration › Reviewing AI › Vehicle* wrote the
  machine's `dabbler.transport`, which this checkout's
  `dabbler.reviewerTransport` outranks, so the row reported success and
  went on showing the old vehicle. It now writes `dabbler.reviewerTransport`,
  the vehicle the row displays, offering only the vehicles this machine can
  reach. The machine's own vehicle is `dabbler configure --transport`.
- The Primary Reviewer model row no longer asks which vehicle carries the
  reviewer first; the Vehicle row is the one control for that.
- The row's ⚠ tooltip names the layer that overrides each shadowed one,
  whichever layer it is, rather than only when it was a role's own config.

## [3.13.0] — 2026-09-18

**A session survives its loop dying.**

### Added

- The loop keeps a log. `session run --mailbox` copies everything it
  writes to `.dabbler/runs/s<N>/driver/loop.log`, so a loop whose terminal
  showed nothing still says what it was doing when it ended.
- A crash leaves evidence rather than a verdict: an error the loop did not
  mean is written to `supervision.jsonl` as `loop-crashed`, and to the log
  with its stack, and `run.json` carries no stop.
- The waiter starts a crashed loop again by itself and goes on waiting,
  so nobody has to press Resume for it. It tries twice at one point in the
  session; a third death there is recorded as a new `crash` stop naming
  the log and the restart command. A stop the loop recorded on purpose is
  never restarted.
- Every stop kind and code is tested to offer at least one command that
  moves the session on, besides cancelling it.

## [3.12.0] — 2026-09-17

**An instruction says what it means, so the loop stops where the session
does.**

### Changed

- The `done` that ends a session says so: the session is closed, this is
  the end of the loop, stop and tell the operator. It used to be four
  fields and no `ask` at all, handed to an assistant that had spent the
  whole session being taught to read `ask`, do it, answer and wait again.
  It carries no `answer_command`, because a closed session is owed no
  answer.
- A waiter whose session closes under it prints that session's own `done`
  rather than starting over on an empty repository. The instruction it
  used to print there was written for a person typing `session next`, and
  its text is `dabbler session start` — an invitation, read by a loop.
- No waiter names a command that starts a session. One that finds nothing
  in flight says so and says to tell the operator. `session next` and the
  terminal keep the hint, because a person reads those.
- Four messages that pointed at something retired, or said nothing useful,
  say what is true now: `deps show` and `deps check` with no declaration
  explain what `solution-dependencies.json` is for and that a solution in
  one repository needs none; `deps --help` names the schema and says that
  `scaffold` creates another repository; the prompt-too-large refusal no
  longer sends anyone to the retired `docs/modules.yaml`; and the test
  suite's git guard names the walkthrough list it actually honours instead
  of offering a rename that has been refused since session 122.

## [3.11.0] — 2026-09-17

**A non-goal that turns out to be wrong is amended, not disputed.**

### Added

- `dabbler session plan amend --drop-non-goal "<text>" --reason "<why>"`
  drops one non-goal the work has falsified. A non-goal is declared before
  the work, and the work can prove it wrong; until now the only way past
  the round that blocked it was to dispute a finding that was true. The
  text must name a declared non-goal, and a text that names none is
  refused with the list of what is declared. It drops only: nothing adds a
  non-goal, because that would put reviewed work out of scope afterwards.
  The amendment is recorded with its reason and read out at the close.
- Every verification round is shown the non-goals that were dropped and
  the reason each was dropped for, beside the ones still standing. The
  reviewer judges the reason, and blocks a poor one as it blocks any
  finding.
- The decisions a session records now reach its own verification rounds.
  A decision taken between two rounds used to change nothing about what
  the next round was told.

### Changed

- A verification round is told to say when the remediation a prior round
  demanded is what created the defect it is about to raise, naming that
  round, instead of raising the consequence as a fresh finding.

## [3.10.0] — 2026-09-17

**Plans first, code in sessions, and no dead ends.**

### Changed

- In a newly bootstrapped repository, sessions 1 and 2 only write plans:
  session 1 writes or imports the solution plan, and session 2 challenges
  it and writes the numbered sessions. Neither creates code, projects,
  build files, tests, a test suite or packaging. Session 2 now plans the
  first numbered session as the skeleton: the solution or parent build
  and every project or module, the declared test suite, the packaging and
  any required architecture test. Later sessions fill it in. Repositories
  already past session 2 are unchanged.
- `dabbler session cancel` commits the framework's own files
  (`sessions.json`, `activity-log.json`, `project-work-plan.md`) under
  `Cancel session <N> of <sessions>`, as the close does. It commits
  nothing else and pushes nothing.

### Fixed

- A driven session whose steps change nothing no longer stops at a
  verification that refuses an empty change. It goes straight to the
  close, which records it as *no change*, with no review round, run of
  record, land or release. The Work Explorer shows *no change* where the
  verdict would be.
- When no loop is driving a stopped session, `dabbler session wait` says
  why the session stopped and what to do next: Resume Session in VS
  Code, or restart the loop in a terminal, then the stop's own options.

## [3.9.3] — 2026-09-17

**The extension suite runs where the machine cannot answer for it.**

### Fixed

- The extension suite's test that starts a session no longer depends on
  this machine's Copilot seat login, its provider keys or a catalog
  refresh: it starts from an empty home, with no key set, against a
  catalog it seeds itself. 3.9.2 still failed `Test` on the GitHub runner
  on this test, so this is the version meant to reach the Marketplace
  after 3.3.7.
- Locally, the extension suite now runs in the same container as the
  router suite, which has no `claude`, no seat login and no keys, so a
  test that depends on the machine fails there before it fails in CI.
  CI itself is unchanged.

## [3.9.2] — 2026-09-17

**The extension suite does not read this machine's PATH.**

### Fixed

- The extension suite's test that starts a session provides its own
  stand-in `claude` on PATH instead of relying on the machine's, so `Test`
  passes on a runner with no `claude` installed. This is the first version
  to reach the Marketplace since 3.3.7; the 3.4.0–3.9.1 tags were refused
  there because `Test` was red.

## [3.9.1] — 2026-09-17

**A refused dispute goes back to the AI, and Resume is there when the loop is not.**

### Fixed

- A dispute whose evidence cannot be recorded — a bare cite of a file over
  the inline cap, or a path outside the repository — goes back to the AI as
  a rejection carrying the refusal's own words, instead of stopping the
  session. It counts toward the three refusals like any other answer.
- A loop resumed after such a refusal asks for the dispositions again rather
  than filing the same refused dispute and stopping in the same second.
- Resume Session is offered at a stop that is the AI's to clear when no loop
  is running, and restarts it. It stays hidden only while the loop beats.
  The stop's own moves name it.

## [3.9.0] — 2026-09-17

**One reviewer rule, and refusals that name the cause.**

### Changed

- Review is cross-vendor everywhere: a reviewer is never from the authoring
  model's vendor. The Configuration pane no longer calls a same-vendor
  reviewer allowed. Such a model stays listed, marked *not usable while
  authoring is <vendor>*, and a chosen one turns its row to the attention
  colour with the conflict in words. `dabbler configure --reviewer-model` and
  `--auxiliary-model` accept it with one warning, because the next Start may
  use another author.
- Start's model list marks an authoring model from your Primary Reviewer's
  vendor: *this session would not start*. It can still be picked.

### Fixed

- A stop over a reviewer that cannot be reached names the cause that holds —
  a vendor conflict, a model the vehicle does not list, a provider with no
  key, or a list never read — and offers only the ways forward that fix it,
  with real commands. The Auxiliary Reviewer's stop names `--auxiliary-model`.
- `session start` tells a Copilot seat that was never read from one that
  lists nothing, and says "the built-in default" rather than an internal
  setting name. A chosen model that is not a candidate says why.
- `dabbler verify` and `verify adjudicate`, when no reviewer can be reached,
  carry that cause and no longer tell you to edit `router-config.yaml`.
- The fell-through warning names the skipped models and why, in words.

## [3.8.1] — 2026-09-17

**A new session never inherits an earlier run's record.**

### Fixed

- Starting a session whose number was used before — after a reset, or after
  a plan edit renumbered the sessions — no longer takes over the old run and
  reports the new session as already closed. `dabbler session start` moves
  the earlier record to `.dabbler/superseded-runs/s<N>-<time>/` before it
  registers, and names that folder. Continuing or restoring a session keeps
  its own run.

## [3.8.0] — 2026-09-17

**Uncommitted changes at Start are a question, not a dead end.**

### Added

- **Start Session asks what to do with uncommitted changes.** Where a start
  is refused because new or changed files have not been committed, a dialog
  lists them and offers **Commit and Push**, **Undo the Changes** (a copy of
  each file is kept outside the repository, in this machine's per-user
  dabbler data folder), or Cancel, which leaves the tree as it was.
- `dabbler session start --commit-changes` commits those files and pushes
  them where the branch has an upstream; `--undo-changes` copies them outside
  the repository, undoes them, and names the folder. Either then starts.

### Changed

- The refusal says it plainly: *"You can't start a session while there are
  new or changed files that haven't been committed"*, and names the two flags.
- A consult commits and pushes every file it changes before it ends, as the
  consult brief and the managed `AGENTS.md` now say.

## [3.7.0] — 2026-09-17

**Start Unattended Session is gone.**

### Removed

- **Start Unattended Session**, from the Work Explorer's repository row and
  the command palette, with what only it used: **Stop Driven Session**,
  **Send to Engine**, **Show Engine Output**, their status bar items, and the
  "Dabbler: Engine" output channel. Start Session is the one way the
  extension starts a session. `dabbler session drive` still drives a session
  from a terminal or CI.

## [3.6.1] — 2026-09-17

**Choose the model from a list.**

### Changed

- **Start Session, Start Unattended Session and Consult with AI ask for the
  model with a list** of the models this machine has read for the engine you
  picked, described the way the Configuration section describes them. The
  model you already chose comes first. An engine that runs without a model
  also offers its own default; a Copilot seat does not. **Enter a model id…**
  still opens the text box, for an id the CLI knows before this machine's
  list does. Where nothing has been read, or only the CLI's aliases, the text
  box opens as before. A model the list or the CLI refuses is still refused
  before anything is launched.

## [3.6.0] — 2026-09-17

**Consult with AI: a way into planning that drives nothing.**

### Added

- **`dabbler consult --sessions-dir <dir> [--session N]`** prints the brief an
  AI opened to consult reads first. It changes nothing and bills nothing, and
  it is read from the same state `dabbler status` prints: where the plan
  files and the router's records are, the session in progress and any stop
  standing over it with its forward exits (`dabbler verify reopen`, `dabbler
  session plan amend`, Resume Session; `session cancel --force` is named as
  the person's verb only), how a session is planned and the next free number,
  and what a consult may change. Plan edits are permitted only while no
  session is in progress: an edit to `session-plan.md` during one moves the
  tree its checks prove and lands in its diff, so the brief asks for the text
  to be drafted in the chat instead.
- **Consult with AI** on the Work Explorer's repository row and on each
  session row. It asks for the engine and model the way Start Session does,
  refuses the same models, and opens that CLI in a terminal of its own with
  one sentence: read `dabbler consult`, then ask what is needed. It registers
  no session and starts no loop.
- The managed `AGENTS.md` body tells an AI opened to consult that it is not
  the orchestrator, runs no waiter, and reads `dabbler consult` first.

## [3.5.0] — 2026-09-17

**A start refuses only what would stop the session.** `session start` now
asks one question of what this session uses, and says nothing about what it
does not.

### Changed

- **No longer refused:** a machine vehicle this machine cannot reach, when
  the reviewing vehicle is not that one; and a credential reference that
  names nothing, on a provider this session does not call. Where the
  reviewing vehicle would call that provider and another is still reachable,
  it is printed as a warning.
- **Now refused, before the session exists:** an authoring engine whose CLI
  is not on this machine, and a reviewing vehicle -- chosen or the built-in
  default -- with no Primary Reviewer candidate outside the author's
  provider: no key anywhere, only the author's provider keyed, or a seat with
  no model list. The refusal names the vehicle, what set it, and each way
  forward: `dabbler auth set <provider>` or its variable, `dabbler discovery
  refresh` for a seat, and `dabbler configure --reviewer-transport
  <vehicle>`.
- **Still refused, on any provider:** a key pasted into a setting where a
  name belongs.
- **The round says the same thing.** Where the reviewer stops being reachable
  after the start, the verification stop is `reviewer-unreachable`, in the
  start's own words and with the same repairs -- never `--reviewer-model`
  for a seat whose model list was never read.

## [3.4.0] — 2026-09-17

**The project's choice of key wins.** A `DABBLER_*_API_KEY` set at user
scope is a personal, machine-wide default, and it used to outrank every
credential a repository named -- deciding which account was billed on every
repository on the machine without saying so.

### Changed

- **A named credential outranks the environment variable.** Resolution is
  this checkout's reference (`dabbler.credentials.<provider>` in
  `.vscode/settings.json`), then your own (`preferences.json`), then the
  provider's environment variable, which supplies the key only where nothing
  is named. A machine that names no credential, CI included, works exactly
  as before.
- **A set variable no longer excuses a wrong reference.** A reference to a
  credential this machine does not hold, or one stored for another vendor,
  is a stop whether or not the variable is set.
- **The key rows sit under one API Keys node** in Configuration, collapsed,
  described as how many of the providers have a key available, and marked
  for attention when any of them has a problem.

## [3.3.7] — 2026-09-16

**The declaration a step writes is the declaration the loop reads.** 3.3.6
stopped a session that declared its suite in `dabbler.yaml` mid-session:
the `session run --mailbox` loop had read the configuration once, when it
started, and its run of record kept asking for a suite the file already
declared -- every answer sent the session round again, until the loop was
killed and resumed.

### Fixed

- **The loop reads the configuration when it acts on it.** The suites at
  the checks and the run of record, the check timeouts and named tests, the
  invocation and verification caps and the engine output setting are all
  read from the repository at the moment they are used, so a suite a step
  declares is the suite the run of record runs, in the same loop.
- **A configuration that stops loading mid-session is a step, not a crash.**
  A `dabbler.yaml` that no longer loads -- a YAML syntax error included, which
  is now refused naming the file -- refuses the step that left it so, in the
  loader's words, and that step is asked again. Met by one of the framework's
  own phases instead, it becomes a `fix-configuration` step, asked again while
  the file stays broken; repairing it sends the session back through the
  checks, verification and the suite.
- Replayed on the shipped bundle against the original incident: 3.3.6
  reproduces it, and 3.3.7 closes the same session in one loop
  (`docs/uat/uat-stale-config-walk.md`).

## [3.3.6] — 2026-09-16

**The suite nobody declared is asked about before the push.** A repository
that builds code with no test suite declared used to be verified, committed
and pushed, and only then refused at the close on `test_run_fresh`, with the
verified tree already on the remote.

### Changed

- **The run of record asks the close's question first.** No suite declared
  in a repository that builds code now hands back a `fix-run-of-record` step
  in the gate's own words, before the commit and the push; declaring the
  suite there sends the session back through the checks, verification and
  the suite. A repository of documents with no suite lands as before.
- **The setup template says to declare the suite with the first project**,
  even before any tests exist: `dotnet test` over a solution with no test
  project exits 0.
- **`docs/driving-a-session.md`** covers a close stop reached after the
  land: repair it and `dabbler session rebaseline`, never
  `session cancel --force`, which does not unpush anything.

## [3.3.5] — 2026-09-16

**One loop terminal, and it goes when the session does.** Start and Resume
opened the framework's loop in the editor area beside the CLI, labelled
`Code`, and nothing ever closed it -- so every Start left another tab nobody
could identify.

### Changed

- **The loop terminal opens in the panel and does not take focus**, whatever
  `dabbler.terminalLocation` says; that setting still places the CLI and the
  Dabbler terminal.
- **One per repository.** Start and Resume close the repository's previous
  loop terminal before opening the next, including one left from before a
  window reload.
- **The session completing closes it.** Closing it by hand still leaves the
  loop running, and Resume still will not start a second beside it.

## [3.3.4] — 2026-09-15

**Gemini CLI is no longer an engine.** VS Code no longer supports it, and a
`GEMINI.md` in every project made it look like a supported choice. Google
stays a reviewer: Gemini models keep reviewing over the direct API, with
`DABBLER_GEMINI_API_KEY`.

### Removed

- **`GEMINI.md` is not written.** `dabbler bootstrap` writes `AGENTS.md` and
  `CLAUDE.md`, and takes the managed section out of a `GEMINI.md` an earlier
  bootstrap wrote -- deleting the file when nothing else was in it, and
  keeping any text a person added.
- **`dabbler session start --engine gemini` is refused** before anything is
  written, with a sentence naming the engines that remain. A `gemini` left
  in a machine's preferences is refused the same way.

## [3.3.3] — 2026-09-15

**The settings the pane wrote are not work.** Choosing the authoring model in
the Configuration pane, or running `dabbler configure`, writes
`.vscode/settings.json` -- and the next `dabbler session start` refused the
tree for carrying it, registering nothing.

### Fixed

- **A settings choice no longer stops a session's start.** Before the work,
  `.vscode/settings.json` is not counted as a change, and the session's land
  commits it with the work, so the choice rides with the session it
  configures. Only that file is exempt, and only before the work: any other
  change under `.vscode/` still stops the start, and at the close the file
  counts like any other.

## [3.3.2] — 2026-09-15

**Resume brings the AI back.** A session stopped in flight could not be
resumed: Resume Session showed the terminals still open under their names and
did nothing else.

### Fixed

- **Resume Session leaves the session with a loop driving it and an AI
  waiting on it.** The framework's loop now keeps a heartbeat while it runs,
  and Resume restarts the loop unless that heartbeat says one is driving --
  a terminal still open under the loop's name is no longer taken as proof.
  The session's recorded engine is reopened with the waiter sentence, replacing
  a CLI whose background waiter was interrupted; the framework holds the
  session's state, so nothing in the old chat is needed.
- **A waiter with no loop behind it says so.** `dabbler session wait` used to
  wait forever when nothing was driving the session. After a short grace it
  now says no loop is driving, and names Resume Session and the command that
  starts one.

## [3.3.1] — 2026-09-15

**A first session on a new host, started without a keypress.** Two defects an
operator met starting a first Copilot session on an Azure DevOps repository.

### Fixed

- **Copilot's opening sentence is submitted at launch.** Start Session passed
  it by typing it at Copilot's prompt and leaving it for your Enter; Copilot
  CLI now gets it as `-i <prompt>`, which starts it interactively and runs the
  sentence, so the AI starts waiting on the framework on its own.
- **A host's initial README commit no longer refuses the push.** A repository
  the host initialised with a README holds a commit your checkout never had,
  so the first push was refused, no upstream was set, and the session's own
  push failed after the work. `session start` now fetches origin's branch
  first: it fast-forwards a shared history, merges a README-only initial
  commit (your README kept) and sets the upstream. When origin holds more
  than a README on an unrelated history, the start names its files and
  Start Session asks before merging them (`--merge-origin` on the command
  line; your copy is kept where a file is on both sides). Bootstrap's first
  push merges a README-only commit the same way and pushes again.

### Changed

- **Fixes are a session's work.** The managed instructions tell the AI that a
  fix no session covers gets a session inserted into the plan, and is never
  made outside one.

## [3.3.0] — 2026-09-15

**The framework drives; the AI waits in the background.** Start Session hands
the session to the framework, and the AI answers it from its own chat, which
stays free for you the whole time. Walked through this VSIX on Claude Code CLI
and Copilot CLI, and soaked for two hours on both.

### Changed

- **Start Session registers the session and starts the framework's loop**
  (`dabbler session run --mailbox`) in a terminal of its own, then opens your
  AI's CLI with one sentence: keep `dabbler session wait` running in the
  background, do what each instruction says, answer with the command it names,
  and run the waiter again until it prints `done`. Nobody types `session start`
  or `session next`, and nothing calls `next` after a wait: the loop runs every
  check, review, run of record, land and close between answers. A registration
  the router refuses opens nothing and says why. Resume Session restarts the
  loop unless its terminal is open and running.
- **A step's report may leave out its files.** The framework takes them from
  what changed since the last accepted step, less what it wrote itself; a
  report that names files is judged on the files it names.
- **The managed instructions teach the one loop.** `AGENTS.md`'s managed body,
  the quick start, *Driving a session* and this README describe Start Session,
  the loop and the background waiter; the pull is no longer taught.

### Added

- **A step left unanswered is said.** When an instruction has waited past the
  threshold, the loop records it, and the Dabbler terminal shows it once with a
  VS Code warning suggesting you ask the AI whether its waiter is still running.
  Nothing is typed into the AI's chat for you.

### Fixed

- **The loop terminal started a second editor instead of the loop.** It ran the
  editor's own executable without `ELECTRON_RUN_AS_NODE`, so the session
  registered and no instruction was ever issued. Resume had the same defect.
- **A machine that had never read its model catalog could not start a Copilot
  session.** `session start` checked the seat's model before its own free
  catalog refresh, and told you to run the refresh by hand. The refresh now
  runs first.
- **`session start` refused `sonnet`, `opus` and `haiku`** once the catalog had
  read your Anthropic key's dated model ids. A name the engine's CLI always
  accepts is no longer held to that list.
- **Bootstrap, the quick start and the README** told you to tell your AI to
  "start the next session"; they name Start Session on the repository's row.

### Known

- **Copilot CLI asks you to approve each `dabbler session wait` and
  `dabbler session report`**, and Start types its sentence at Copilot's prompt
  for your Enter. Both are owed to later sessions; the walk that found them is
  in `docs/uat/uat-messaging-walk.md`.

## [3.2.1] — 2026-09-15

**The walk, timed.** The CSV tutorial's three-tier .NET solution and a
two-project Maven reactor were built through the packaged extension, every
session timed from its own record. A one-class session took 2 minutes 24
seconds from registration to close, about 45 seconds of it the framework's own
work. These are what the walk found.

### Fixed

- **A step whose check builds is no longer refused for changing the tree.**
  The framework writes the root build files, and ignores what the build writes
  — `bin/` and `obj/` for .NET, `target/` for Maven — before a step's checks
  run, and the step is measured past exactly those files. The output is now
  ignored where the developer's own solution file or parent POM already
  exists, which before this never happened at all.
- **A Maven suite bootstrap declares runs the tests named after what a step
  changed.** Its test root was written as a bare `.`, which the configuration
  loader reads as null, so no named test ran in any Maven repository. It is
  written quoted. A repository bootstrapped on 3.1.0 or 3.2.0 quotes it by
  hand: `test_roots: ["."]`.
- **`dabbler seat-cost` measures the version 7 store** Copilot CLI 1.0.83
  writes, rather than refusing it as unverified.
- **A real publish is headed by its outcome.** Its output began *dry run*
  above the pack and the tag it had just made.
- **`dabbler configuration explain` counts the engines installed** when none is
  chosen, the Configuration pane's own words, instead of *none installed*.
- **`dabbler bootstrap` no longer describes the per-module clone** the
  framework stopped making in 3.0.0, in its help or its messages.
- **The managed instructions say a report names `session-plan.md`** when a
  step edits it: they said no file under `docs/sessions` is ever named.

### Changed

- **The CSV tutorial is rewritten from the walk**: a console importer, an API,
  and SQLite behind the API alone, as six projects in one solution; sessions 1
  to 3 as they ran, with their times and the screens they showed.

## [3.2.0] — 2026-09-14

**When a session publishes is the solution's setting.** Release on request,
the default, or ship by default — chosen once for the solution, from the
Solution Explorer or a terminal, and read by every session.

### Added

- **`dabbler.release` in `.vscode/settings.json`.** `on-request`, the default
  where nothing is set: a session publishes only when its plan carries
  `release` with the one reason it releases now. `ship-by-default`: a session
  publishes unless its plan carries `hold_release` with the one reason it
  waits. The plan ask names the member the setting reads, and a plan carrying
  the other is accepted with the setting deciding. `dabbler configure
  --release on-request|ship-by-default` writes it, and refuses it beside
  `--mine`: it is the solution's answer, never one person's default.
- **Ship by Default and Release on Request** on the Solution Explorer's
  solution row, one shown at a time, each writing the setting through the
  router. The extension contributes the setting, so the Settings editor shows
  it too.
- **Planning asks how production is split.** The scaffolded session 1 and the
  plan prompt ask, before any module is proposed, what runs separately in
  production and which part may talk to the database — offering an
  application tier that calls an API tier, with only the API tier reaching
  the database. The answer is recorded under *Production split* with the
  *Handoff artifacts* each part is handed over as and the standard command
  for its form (`dotnet publish`, a Worker Service published for a service
  host, `mvn package`, Spring Boot's `build-image`, `dotnet ef migrations
  script --idempotent`). Session 2 creates the projects the split names,
  writes `packaging.pack` for the handoff artifacts, and adds the tier rule
  as an architecture test in the solution's own tests.
- **A pack with no push.** A `packaging` block may declare `pack` alone: its
  artifacts are handed over from the run's package folder, nothing is pushed,
  and the release tag is still made — `v<version>` where `version.json`
  declares one, `session-<NNN>` otherwise.

### Changed

- **This repository ships by default**, committed in its own settings.
  Holds, verdicts and a repository with no packaging behave as before.

## [3.1.0] — 2026-09-14

**Tests are named after what they test.** A source file's tests are the test
file named after it — `CsvSerializer.cs` and `CsvSerializerTests.cs`,
`CsvSerializer.java` and `CsvSerializerTest.java`, `checks.ts` and
`checks.test.ts` — and the framework runs them for you: after each step, at
the end of a session, and before a release.

### Added

- **`test_name` and `select` on a suite.** `test_name` is the name a source
  file's tests take, `{name}` standing for its stem; `select` is the command
  that runs a selection, with `{paths}` for the selected test files or
  `{names}` for their class names joined by `select_separator`.
  `dabbler bootstrap` writes the .NET form (`dotnet test --filter {names}`,
  separator `|`) and the Maven form (`mvn -q test -Dtest={names}
  -Dsurefire.failIfNoSpecifiedTests=false`).
- **The tests named after each step's changes run with that step.** After a
  step's own checks pass, every suite that declares `select` runs the tests
  named after the files the step changed, and a red run refuses the step. A
  changed source file with no test named after it runs the smoke tests and
  is listed for the reviewer; it refuses nothing.
- **A targeted run of record.** At the end of a session a suite runs whole
  when its last whole run took no more than a minute or 5% of the median
  length of the last five closed sessions, whichever is longer. Past that it
  runs the tests the session's changes select plus every test of a project
  that references a changed project, recorded as `final-targeted` with what
  it selected; the freshness gate and the land accept that record over the
  same tree.
- **The whole suite before a release.** A releasing session runs whole every
  suite that ran targeted before it packages. A red whole run holds the
  release, names the suite, and the session closes with the failure on its
  record for the next session to fix. CI's full run after the push is
  unchanged.

### Removed

- **Hand-written selection maps.** `testing.selection.rules` and
  `testing.selection.repo_wide` are no longer read; `dabbler session start`
  names them in one line and refuses nothing. `testing.selection.smoke`
  stays.

## [3.0.0] — 2026-09-14

**The build files are the solution.** Sessions 170, 171 and 172 removed the
module machinery a solution had to be declared into. Every session runs in
the repository you opened, a sibling is a project reference, and the
Solution Explorer reads the `.slnx`, `.sln`, `.csproj` and `pom.xml` files
you already have. A major release, because every one of the removals below is
a command, a button or a declaration somebody may still be using.

### Removed

- **Focused sessions.** No focused checkout, no module grants, no exposure
  gate, no Open Module, Start Focused Session, End Grant or Start Session in
  a New Window. `session start --module/--focused/--global` and
  `session next --request-grant` are gone.
- **Module packs and in-repository packages.** No `dabbler module pack`,
  `candidate` or `contract`, no candidate job before the run of record, no
  `packages/` feed, no sibling pins and no `pins_current` gate. Pack Module,
  and the Contract and Bundles rows, are gone from the extension.
- **Contract pages.** `modules create --contract` and `contractdoc --module`
  are gone; `dabbler contractdoc <file>` still renders a contract file.
- **`docs/modules.yaml`.** The framework neither reads nor writes it:
  `dabbler modules create` and `modules show`, the New Module and Show Impact
  commands, bootstrap's one-module manifest, the plan's `modules` paragraph,
  `session declare --module`, `deployables:`, `sharedFiles`, a suite's
  `module` and `against`, and module-based test selection are all gone.

### Changed

- **The Solution Explorer reads the build files.** Each project is a row
  with its kind — service, worker, application, test project or library —
  what it references and what references it, for .NET (the root `.slnx` or
  `.sln`, or every `.csproj`) and Maven (the root `pom.xml` and its
  `<modules>`). A repository with neither is one project: itself.
- **Every expensive suite runs** as a session's run of record, and the
  close demands every required one. The verifier's scope is the session's
  changed files in every session.
- **The root build files are written from the graph.** Where the build files
  hold more than one project and the root has no solution file or parent
  POM, the framework writes them once a session's work is done, before it is
  verified, and never rewrites them.

### What a repository that has them keeps

Everything, unread. A `docs/modules.yaml`, a `packages/` folder, contract
folders, a `modules:` block in `dabbler.yaml` and a suite's `module` or
`against` stay exactly where they are. `dabbler session start` prints one
line for each declaration it finds that is no longer read, and refuses
nothing. Recorded plans and declarations that name modules are still
accepted, and the member is ignored.

### How a sibling is referenced now

A .NET project references its sibling with a `<ProjectReference>`, and both
projects are listed in the solution file at the root. A Maven module depends
on its sibling at `${project.version}`, and both are listed under
`<modules>` in the parent `pom.xml`, built in one reactor run.

## [2.9.0] — 2026-09-14

**Nothing gets stuck, nothing waits.** The two stops a tutorial met that no
number of `session next` calls could move are gone, and `next` no longer
sends the engine to sleep for a minute behind a job that finished in
seconds.

### Changed

- **A closed session is collected, not closed again.** `session next`
  after `dabbler session close` was run directly answers `done`. Before,
  every call re-ran a close that refused because nothing was in flight.
- **A published session is not published twice.** A run standing at the
  publish whose packaging record already says published moves to the close.
- **`next` waits inside the call.** It holds the call on the framework's
  own job for up to 45 seconds and answers the moment the job ends; a job
  still running after that answers `wait` with 5 seconds, not 60.
- **No DEADLOCK label, and no automatic triage.** A stop says what refused,
  who acts and the command. `dabbler triage` is still there to ask for.
- **A module's own contract folder is in its checkout**, where its code
  roots do not already hold it, so its notes page can be edited and
  committed there.
- **`dabbler modules create .`** names the solution file after the
  directory rather than `..slnx`, and a Maven parent's artifact id the same
  way.
- **Session 1's brief.** With no brief in the prompt or at
  `docs/planning/brief.md`, the engine asks the person who started the
  session and writes the answer there, instead of reporting a step the
  report verb cannot accept.
- **`session start` checks the origin.** When it does not answer as a git
  remote, one line names its URL, git's reason and `git remote set-url
  origin`, before any work rather than at the push.

## [2.8.0] — 2026-09-14

**Nothing is owed.** The owed-decision module is gone: no `dabbler owed`,
no Answer Owed Decision, no `owed_decisions` gate, no rows a person is
waited on for. Every question the module could raise is now a default the
framework takes and records, or a refusal that names its fix, and none is
a toast or a chat question. Decisions stay documented in the activity log
and the decisions log, which never read the deleted file.

### Changed

- **A grant is made when asked for.** `session next --request-grant <slug>
  --reason` widens a focused checkout to the sibling's source at once,
  records the reason in the grants log and the exposure manifest, and
  prints the permanent form: the sibling's root under this module's
  `sharedFiles` in dabbler.yaml. `dabbler module grant` is the same act by
  hand. Nothing waits on a person, and `deny` is no longer an answer
  anyone gives.
- **A suite is a rule at the gate.** `test_run_fresh` refuses a close where
  the build files say there is code and dabbler.yaml declares no suite,
  naming the file and `testing.suites`; a repository of documents stays
  inapplicable. The plan ask says so before the work, so the engine
  declares one as a step. `session start` and the close raise nothing.
- **No remote is local-only by that fact.** The push gate waives itself
  for a repository with no remote and names `git remote add origin`;
  bootstrap says the same once. The `.dabbler/local-only` marker is no
  longer read or written.
- **An undeclared package is external.** `dabbler deps` reads a package no
  repository of the solution declares as external and says so in one line,
  with how to declare otherwise. A feed that is not a package source on
  this machine is a refusal naming NuGet.config and the directories that
  could be it; `deps feeds --apply` is gone with the answer it applied.
- **Build files that say a repository publishes are one printed line** at
  bootstrap, naming the `packaging:` block, the feed and the NAME of the
  credential variable; until the block exists every session is held with
  nothing to publish.
- **A stop raises no row.** The framework terminal prints the stop's own
  sentence, its substance, its ways on with the command for each, and the
  amendment triage proposed. The next `session next` resumes it.
- **A suite whose tests are not in a focused folder is recorded on the
  session's run** (`suites_owed_elsewhere` in `driver/run.json`), and the
  freshness gate excuses it from there.

### Removed

- `packages/router/src/owedDecisions.ts`, `dabbler owed list|answer`, the
  `owed-decisions` and `owed-decision-current` schemas, the
  `owed_decisions` close gate (eight gates remain), the projection's
  `owedDecisions` member, and the in-process `owed` verbs.
- In the extension: the Answer Owed Decision command, its walkthrough step
  and page, the attention rows and the activity-bar badge the decisions
  drew, and the terminal's `decision-answered` line.

## [2.7.0] — 2026-09-14

**The judgment calls nobody needs to be asked.** Two sessions on the rule
that any judgment call the framework or the AI can make from a rule is
made, recorded and never asked: the verification cap a person always
raised, the non-goals a plan never stated, and the release a person was
asked to approve every time and never declined. A session now ships unless
its own plan holds it, and a hold is a reason, declared before the work.

### Added

- **Non-goals in every work plan.** The plan the engine answers with
  carries `non_goals`, at least one: what the session will NOT do, drawn
  from the session plan's own exclusions or the nearest concrete boundary
  of the task. A plan without one is refused at acceptance naming the
  member; every step's instruction repeats the list; and the reviewer is
  handed the plan's task and non-goals with the session plan's excerpt.
- **The reviewer judges scope and simplicity.** The verification template
  gains one criterion, headed by the operator's sentence: over-engineering
  is strictly forbidden, and the value AI brings to a solution is measured
  as much by the simplicity and clarity of its design and implementation
  as by the alignment of the solution with the stated requirements and
  objectives. Work a named non-goal covers is a blocking finding whose
  evidence quotes the non-goal; work beyond the task that no non-goal
  names is a nit, and never opens a round by itself.
- **`hold_release` in the work plan, and `session declare --hold-release`.**
  The one reason a session publishes nothing: the first release's go-live,
  or work a later session must land first. Absent, the session ships. The
  declaration carries the reason, the close reports it, and a repository
  that declares no packaging holds every session in its own words: there
  is nothing to publish.
- **The publish phase makes the tag.** A repository that releases by tag
  no longer stops at the publish phase until a person runs `dabbler
  release`: the packaging run makes the tag at the commit the session
  landed, pushes it, and records `published`. `dabbler release` is the
  same act by hand.

### Changed

- **The verification round cap is 7, not 3.** Of 159 sessions with a round
  count, 16 needed more than three rounds and 15 of those finished within
  seven; every `verify reopen` a person was ever asked for was granted. The
  reviewer's rubric is what keeps the extra rounds from grinding, and
  `verify reopen` stays for the eighth.
- **No publish without a verdict.** A session whose last verification
  round is not VERIFIED publishes nothing; the publish phase skips it with
  the reason on the run, and the close's `published_when_releasable` row
  says the verdict held it. That row now reports a hold by declaration, by
  verdict, or by a repository that declares no packaging, and still refuses
  a session with no hold and no packaging run on its record.
- **Work plan and declaration.** `releasable` leaves the work plan (an
  older plan's member is read as recorded); the declaration keeps its
  `releasable` and gains `holdReason`.

### Removed

- **The publication decision.** `publication:<version>` is no longer
  raised, `dabbler release` reads no answer, and `release --reask` is gone:
  publication is preapproved once a session has verified and landed, and
  the `marketplace` environment's own approval in CI is the consent the
  framework does not remove.
- **`session declare --releasable` / `--not-releasable`.** Refused with the
  rule that replaced them: a session ships unless its plan holds it, and
  `--hold-release "<reason>"` is the hold.
- **`session withdraw-release`** and `releasability-withdrawals.jsonl`. A
  session that must not ship is a session with a hold, declared before the
  work; there is no re-declaration afterwards.

## [2.6.0] — 2026-09-13

**The questions nobody needs to answer, the files the framework wrote, and
the small things.** The rest of the sample's issues log, answered by three
sessions: what a session asks a person mid-flight (nothing, unless the
answer changes what the framework does next), what a step is measured
against (its own files and never the framework's), and nine lines the log
recorded one at a time. The sample's next session was then driven to its
close through the extension's own shim, on a focused checkout, before this
shipped.

### Removed

- **`--approver` is gone from `plan amend`, `verify reopen` and
  `withdraw-release`.** Each takes `--reason` and nothing about who: the
  engine registered at `session start` is written into the record where the
  approver was, as `claude-code (anthropic, claude-fable-5-1)`. A typed
  `--approver` is refused with the sentence that says the record already
  knows who is working.
- **`rebaseline` no longer raises a decision.** The row in `repairs.jsonl`
  and the moved baseline are the whole of it; nothing asks a person to sign
  off on a repair they made, and a standing sign-off an earlier version
  raised is settled once at the close.
- **The `DABBLER_TRANSPORT` warning.** `configure` and `bootstrap` no longer
  report the variable; nothing reads it, and the managed instructions say
  in one sentence to unset it.

### Changed

- **What the framework wrote is never the step's to account for.** A step
  reported after the candidate job packed is measured without the files
  that job wrote — the package, its record, the pin — by provenance, so no
  report is refused for a file the engine never touched. The managed
  instructions say the router commits `docs/sessions/*` itself, at the land
  and the close, and a step's report never names those files.
- **A package-contract module is born with its build files.** `dabbler
  modules create --contract package` writes `Directory.Packages.props`
  with central package management on before any project exists, and the
  module's contract notes page beside it — so no project is built under one
  rule and then moved under another, and the run of record no longer stops
  for a page nobody was told to write. A declared folder feed is made where
  it is needed, before the push and before the candidate's pack.
- **The landed commit has a subject and a body.** `Session N: <title>` from
  the session's row, held under 72 characters, and the task paragraph after
  a blank line — not the whole paragraph on one line.
- **`packaging --dry-run` says what a rehearsal proved.** `dry run: the
  declaration loads; N gate(s) would refuse a real publish now` where it
  said `refused` beside an exit code of 0, and `No credential: the feed is
  a folder, and a folder takes none` where it named an empty credential.
- **`modules create` keeps the manifest's header and takes `--package
  none`.** The comment that says why `dependsOn` is the only direction
  written is regenerated on every write rather than lost at the first
  `create`; `--package none` declares a module no sibling consumes and
  writes no package line; the plan template says the placeholder module is
  removed by hand when several are declared.
- **A stored model the catalog no longer lists is reported by `configure`
  and `bootstrap`**, with the layer that holds it and the command that
  changes it — the same reading `session start` refuses on, so an upgrade
  is not discovered as the first start's refusal.
- **A spent report costs no refusal.** A `next` with nothing new to judge
  reprints the outstanding instruction; a report that answered an earlier
  instruction is read as none written.
- **The plan step's ask says a check may name `dabbler` bare**, because the
  folder the shim lives in is first on `PATH` wherever a session runs — in
  a terminal the extension opened, and now under a driver it started too.
- **Every `plan amend` and `verify reopen` is folded into
  `activity-log.json`** with its reason, so the pushed history carries it
  and the close prints one line per amend and per rebaseline.
- **The run of record says why it ran nothing**: `no suite declared;
  nothing to run`, where a gate's dash was all a reader had. The
  `impact-plan` line says what an unowned change selects — only the suites
  bound to no module — and the README's module section says the same.
- **A triaged stop prints the amendment it proposes**, with the `plan amend`
  command that applies it; session 1's template reads the brief from the
  prompt or `docs/planning/brief.md` and reports `blocked` naming that path
  instead of asking a person mid-session.

### Not changed, on purpose

- **`invocations=0` on a pulled session's completion line** is what a pulled
  session has: the engine is not invoked by the framework.
- **`--help` printed twice for a subcommand's `--help`** is cosmetic and
  impedes no session.

## [2.5.0] — 2026-09-13

**What a developer reads and clicks around a focused session, made to say
what it does.** A four-module .NET sample was driven through 2.4.0 from a
developer's seat, with an issues log kept as it went; 2.4.1 fixed the one
thing that crashed, this release answers the rest. Nothing here changes what
a session does — only what you are told before and while it does it.

### Changed

- **Two launchers are retitled, because they open a new window.** When the
  next session's plan says `Module: <slug>`, pressing Start in the
  repository makes a focused clone of that module beside the repository and
  opens it in a new window. The Work Explorer's row now says so — **Start
  Session in a New Window** — and the Solution Explorer's command is **Start
  Focused Session in a New Window**. In the module's own window, and for a
  global session, the row is still **Start Session**. Same command underneath.
- **A gate that judged nothing no longer wears a tick.** The close's gate
  rows opened every inapplicable gate with `✓` beside `(N/A)`, so a
  repository with no test suite declared closed behind nine ticks with no
  test run. It is a dash now: `- test_run_fresh (N/A)`.
- **The Configuration pane stops saying "none installed" on a machine that
  has engines.** With `claude` and `copilot` both on PATH, the router leaves
  the choice to you and the authoring *Vehicle* row read "none installed".
  It reads "2 installed, none chosen" now, and "none installed" only when
  the machine has none.

### Added

- **One line makes a session global, and it is taught.** `Scope: whole
  repository` under a session's heading in the plan makes it a global
  session wherever the line appears in the section; a `Module: <slug>` line
  beside it only says which module the session is about, and the Work
  Explorer files it there. The plan template `dabbler bootstrap` writes says
  both forms.
- **A page to read before your first focused session.** The README's module
  section now says what the focused checkout holds and why, what a session
  on it may change (root build files and the solution file included), how
  to reach a file outside the module's roots with `sharedFiles` in
  `dabbler.yaml`, that the clone is made from `origin` so what is not pushed
  is not in it, what the three contract modes mean, and what to do when a
  sibling's package has never been published. `dabbler modules create
  --help` says the three modes in a line each.
- **The declaration names the extension's own write.** The Configuration
  pane writes the authoring model and the reviewing vehicle into
  `.vscode/settings.json`, and the declaration refused a tree carrying that
  change with "commit or revert". When that file is the only change, the
  refusal now says what it holds and the two ways on: commit it, because it
  is solution policy; or keep the choice as your own default with `dabbler
  configure --mine` and revert the file. Nothing commits on your behalf.

### Fixed, found by walking a first releasable module session

Session 3 of the four-module sample — the first that packs and publishes
— stopped four times in its run of record and publish, each on a rule that
held on a single-module repository and not on this one:

- **`dabbler packaging --dry-run` named as a plan check no longer fails in
  a releasable session.** The help promises the rehearsal exits 0 when the
  block loads; it did so only in a session that may not publish, and in
  one that may it demanded evidence a session mid-work cannot have.
- **A `packaging` block whose pack does not name `{version}` is the
  publish's, and the run of record's candidate takes the framework's own
  pack instead of refusing it.** The candidate demanded `{version}` and the
  publish refuses a pack that names it, so one declaration could never
  satisfy both.
- **A module with no project file under its roots yet is skipped by the
  candidate and expected by nothing.** A shared file every module names
  reaches every module; three of the sample's four had no code by plan,
  and the candidate refused on the first of them.
- **A folder feed spelled relative to the repository reaches
  `dotnet nuget push` absolute.** `--source ../feed` is "invalid" to the
  tool where the same path absolute is taken; the declaration does not
  change.

### Already shipped

- **The bundled `dabbler` command** that crashed on every verb from 2.3.0
  was fixed in 2.4.1; a seat on 2.4.1 already has it.

## [2.4.1] — 2026-09-13

**The `dabbler` command shipped inside the extension has crashed on every
verb since 2.3.0.** If you installed 2.3.0 or 2.4.0 and typed `dabbler
version` in a VS Code terminal, you got a stack trace ending in `Cannot find
module './impl/format'`; so did everything the extension runs through that
same file — *Start Unattended Session*, the Configuration section's catalog
refresh and its `auth set`. The extension's own commands were unaffected,
because they run the router in-process from a different bundle. This release
is that one file fixed, and the two things that let it ship without being
noticed.

### Fixed

- **The bundled command runs.** The extension builds its `dabbler` command
  from the router's source with its own bundler settings, and those settings
  lacked the one option the router's own build gained in 2.3.0 — so a
  dependency was bundled from its wrong entry point and left a relative
  `require` nothing could resolve. The option is now in both places, with the
  reason beside it.
- **The build runs what it built before packaging it.** The extension's
  build now runs `dabbler version` on the bundle it just wrote and fails if
  that exits non-zero, before `vsce package` ever sees the file. Two releases
  went out with a bundle that loaded and died on its first use because
  nothing between the bundler and the packager had run it.
- **The pre-commit hook no longer lets a crashed router through.** The hook
  `dabbler bootstrap` installs used to block a commit only on the guard's own
  verdict — "a step is open" — and let every other failure through, so a
  router that crashed exited 1 with its stack trace and every commit landed,
  mid-step or not. From this version a router that is not on `PATH` at all
  is still let through, and a router that ran and failed blocks the commit
  and prints the two ways on: `dabbler version` to see what is wrong with the
  router, or `git commit --no-verify` for a commit that must land.

### After updating

**Run `dabbler bootstrap` once in each repository that has it.** Bootstrap
rewrites the hook it wrote and leaves any other alone, and the hook is a file
in your repository's `.git/hooks`, so a new extension version does not change
it by itself. Until you do, the hook you have is the 2.4.0 one.

## [2.4.0] — 2026-09-12

### Keep a provider key on this machine instead of in every shell

Until now the only way to give Dabbler an API key was an environment
variable, which means exporting it in every shell you work from and putting
it somewhere your shell reads at startup. From this version a key can live in
your machine's own credential store under a name you choose, and a repository
names the credential it uses rather than holding a key.

Three verbs, and no fourth:

- `dabbler auth set <provider>` asks for the key with the echo off and stores
  it. `--name <label>` gives it a name when you keep more than one for a
  vendor; `--from-env` takes the key already in your environment instead of
  making you paste it again.
- `dabbler auth list` shows what this machine holds: the name, the provider
  and when it was stored. Never a value, and never part of one.
- `dabbler auth remove <name>` forgets it.

**The key is never an argument.** It is typed at a prompt that does not echo
it, or piped in on stdin. A key on a command line is in your shell's history
and in every process listing on the machine for as long as the command runs.

Which credential a repository uses is a setting like any other, and it holds
a NAME:

    dabbler configure --credential openai=client-a

That writes `dabbler.credentials.openai` into the repository's
`.vscode/settings.json`, which is safe to commit — it says which credential,
not what it is. Add `--mine` to make it your own default instead, for every
repository that does not name one. In the Solution Explorer, the
Configuration section now has a row per provider saying which credential is
in force, which layer chose it, and whether this machine holds it; clicking
one opens a terminal that asks for the key.

### Nothing you do today stops working

**The environment still wins.** The order is: the environment variable, then
the repository's credential, then your own default. If your machine or your
CI supplies `DABBLER_ANTHROPIC_API_KEY`, `DABBLER_OPENAI_API_KEY` or
`DABBLER_GEMINI_API_KEY`, that is what is used and nothing about this release
reaches you. It is first deliberately: that is how CI injects a key, and a
precedence you can state in one sentence is the only kind worth having.

A credential named by a setting that this machine does not hold is a **stop**
that names the layer that chose it and the command that repairs it — not a
quiet fall back to whatever else is lying around, because which key answers
decides which account is billed.

### What the store actually is, on each platform

Said plainly, because it is easy to describe wrongly and a reader who is
wrong about it is wrong about who can read their key:

- **Windows** — a file Dabbler owns, encrypted with DPAPI under your account,
  beside its other per-user data. **This is not Windows Credential Manager.**
  The protection underneath is the same user-scoped DPAPI, so the security is
  what you would expect; the difference is visibility. These credentials do
  not appear in the Windows control panel, and nothing outside Dabbler will
  list or remove them. They are also not portable: another account cannot
  decrypt them, and neither can the same account on another machine, so a
  rebuilt profile means storing the keys again.
- **macOS** — the system keychain, through `security`. A credential stored
  this way is visible in Keychain Access.
- **Linux** — the Secret Service keyring, through `secret-tool`.
- **A machine with none of them** — `dabbler auth set` refuses and points you
  back at the environment variable. It does not write a plain file. A store
  that quietly degrades to plaintext is worse than no store, because you
  would believe something was protecting you.

macOS and Linux ship on their code and on that refusal: this project has one
machine and it runs Windows, so the Windows path is the one that has been
driven end to end.

### Also

- A key pasted where a credential's NAME belongs is refused rather than
  written, and the refusal does not echo it back. The same goes for a key
  typed into `api_key_env`, which reads as nothing at all and used to look
  like "no key" over a file you could plainly see the key in.
- `dabbler configuration options` now names a provider whose models it is
  not offering, and why, instead of dropping them from the list in silence.
- The refusal you get when a Copilot seat's model cannot be resolved used to
  send you to a model registry that no longer exists. It names the model
  catalog, and `dabbler discovery refresh`, which costs nothing.

## [2.3.0] — 2026-09-12

### Read this first if you set `DABBLER_TRANSPORT`

**Dabbler ignores that variable from this version.** If you work on one
vehicle — your Copilot seat, or your own API keys, and not both — nothing
changes for you and there is nothing else to read.

If you switch between them by exporting `DABBLER_TRANSPORT`, exporting it now
does nothing. The correction is one command:

- `dabbler configure --transport <vehicle>` sets it for this machine.
- The `dabbler.transport` key in a repository's `.vscode/settings.json` sets
  it for that solution, for everyone who clones it. `dabbler configure
  --transport` from inside the repository writes that key.

**What decides now, in order:** a `--transport` flag on the call, then the
repository's own `.vscode/settings.json`, then your personal defaults, then
what Dabbler ships. `dabbler configuration explain` prints the value in force
and names the layer that decided it, with the ones it is shadowing underneath
— so next time you can see the answer rather than look for it.

The variable was removed rather than deprecated because it outranked every
one of those layers and nothing wrote it. That combination is how a setting
you saved in the pane came to be ignored by the very next session.

### The model you pick is the model that runs

Until this release the model you chose was recorded and never passed on. On a
Copilot seat the ledger said one model while `copilot` ran on `auto`; under
Claude Code no model was asked for at all. Both CLIs are now launched with
`--model` carrying the id you chose, exactly as you spelled it — a dated id
stays a dated id, because that is what makes a pin a pin.

**And an engine that refuses your model now stops the session.** Claude Code
exits 0 when it rejects a `--model`: it prints a message and carries on with
something else. Dabbler reads that refusal as a refusal, says which model was
turned down and that the CLI validates against its own bundled catalog, and
starts nothing.

### You can choose the model your AI writes with

*Set the Authoring Model* used to answer with a sentence telling you to go and
type a command that did not exist. It sets it now, and what it offers is read
for your **engine** rather than for your machine: Claude Code is offered the
Anthropic models your catalog holds, a seat is offered its own. Where nothing
can be read — Claude Code signed in with no Anthropic API key, which is an
ordinary machine — you get `opus`, `sonnet` and `haiku`, marked as the CLI's
own always-accepted names rather than as a reading.

The list is a suggestion and your CLI is the authority, and every place the
list appears now says so.

### Right-clicking a row does something

Right-clicking **Authoring AI** or **Reviewing AI** did nothing at all. Both
now offer the actions of the rows beneath them. Every row you can act on is
held to having a menu, in both directions, so a control cannot go missing
quietly again.

### Update the Catalog finishes, and you can see that it did

It refreshed your catalog and the pane went on showing the reading from
before. It now waits for the refresh, recomputes what your machine can reach,
repaints, and tells you once — including when the refresh failed, because a
refresh that stopped halfway still changed the file.

### Keep a choice as yours, instead of committing it

**Keep as My Default** on a Vehicle or Model row saves it on your machine
rather than in the repository's `.vscode/settings.json`, which is committed
and reaches everyone who clones. A repository that names its own still wins;
yours applies everywhere it does not.

### A configuration that cannot work is refused before anything is billed

`dabbler session start` now checks the models you chose against what your
engine and your reviewing vehicle actually list, and refuses with what it
offers instead, which file chose the value, and the command that changes it.
It refuses only on knowledge: a machine that has not read its catalog yet is
not blocked, because that is a setup step and not a mistake.

### Also

- Which model actually answered is recorded once per engine execution, with
  how good that evidence is. An alias resolving to a dated id — `haiku`
  becoming `claude-haiku-4-5-20251001` — is a resolution and is no longer
  read as a substitution.
- `dabbler configuration explain` reports the right repository. It was
  reading whichever one your terminal happened to be standing in.
- The authoring row said "nothing resolves" when it meant "nobody has chosen
  one", and went on narrowing its list by a session that had already
  finished.

This is a minor release rather than a patch because what you may choose has
changed and a documented input has stopped being read.

## [2.2.0] — 2026-09-11

**The list of models you can choose from is now read from your machine, and
no longer arrives inside this extension.** Until this release Dabbler carried
fourteen model names, picked by hand and updated whenever somebody
remembered. A list that travels in a package is a list about somebody else's
machine: it went stale the week a vendor shipped anything, it could not know
what your Copilot seat actually offers, and it refused models you were paying
for. It is gone. What you may choose is read from your own seat and your own
API keys, into one file on your machine, and that reading costs nothing to
take — a vendor's model endpoint is a metadata request, and a seat states its
own models in the reply to opening a conversation. No prompt is sent and no
token is billed.

This is a minor release rather than a patch because what you are allowed to
choose has changed, a refusal you had yesterday is gone, and a file that used
to be installed with the extension now belongs to your machine.

### Added

- **Update the Catalog**, on the Configuration section, re-reads what this
  machine can reach. It asks first, tells you the cost — nothing — and runs
  in a terminal you can watch. Dabbler also re-reads a record that has gone
  stale at the start of a session, for nothing, and says when it did.
- **The Configuration section is organised by who is being configured.**
  Five rows named after the machinery — Engine, Transport, Authoring model,
  Primary Reviewer, and one for the catalog — become two participants:
  **Authoring AI**, with its Vehicle and Model, and **Reviewing AI**, with
  its Vehicle, Primary Model and Auxiliary Model.
- **The Auxiliary Reviewer has a surface.** It is the third voice that
  settles a disagreement between the session and its reviewer, it has been
  dispatchable for some time, and nothing showed it or let you choose it.
  Now both.
- **Every model you are offered says what is known about it**: which vendor
  is behind it, what its source says it costs, and whether it is on the same
  provider as the model doing the authoring.

### Changed

- **Choosing a reviewer on the same provider as the author is allowed.** It
  used to be refused. A different vendor *reduces* the chance your reviewer
  shares the author's blind spots and does not eliminate it — and the old
  rule waved through two models of one family under different names, which
  is the case it was named for. So Dabbler labels the choice and leaves it to
  you. The one thing still refused is a model reviewing its own output.
- **A model you choose is dispatched or the run stops and names it.** No
  silent substitution: if the model you pinned cannot be reached, you are
  told which and why rather than quietly given another.
- **Your catalog is yours.** The reading records whose seat and which keys it
  was taken with, and a reading taken on a different machine is treated as
  not-read rather than believed. Copying the file between machines does
  nothing.
- **Costs name the platform that bills them.** A Copilot seat is billed in AI
  credits per token; where a number comes from the older premium-request
  scheme, it says so instead of being presented as money.
- **Nothing writes `DABBLER_TRANSPORT` for you any more.** That variable
  outranks every other setting, so setting up one project used to change how
  every other one on the machine routed. Set a checkout's vehicle from the
  Configuration section, or with `dabbler configure --transport`; where the
  variable is set and wins anyway, Dabbler now says so instead of letting you
  believe your setting took.

### Fixed

- **You can change a model you have already chosen.** Choosing a second one
  was refused — including models your seat plainly lists, and including
  clearing the choice — so the first selection you made was the last one you
  could make from any surface. Found by walking the release before shipping
  it.
- **A refusal no longer tells you your seat does not list a model your seat
  lists.** Where Dabbler cannot work out which vendor is behind a model it
  says so, and says that the limit is its own rather than your seat's.
- **The Auxiliary Reviewer refuses the model already chosen as the Primary
  Reviewer**, where it used to accept it — a pairing that would have stopped
  every disagreement it was asked to settle.
- **A catalog read on somebody else's machine no longer reports as fresh.**
  It reports as not-yours, which is the state that has a remedy.
- **The models offered for authoring are narrowed to the ones your engine can
  run** on a repository that has not held a session yet, instead of offering
  every model on the transport.
- **A refresh is refused during a session by both of the commands that can
  make one**, not just one of them; and the question the button asks now says
  so before you click rather than after.
- **`dabbler discovery drift` reports the models a role could actually use**,
  instead of listing every id on record — including the embedding, speech and
  video models that can never answer a prompt.

## [2.1.3] — 2026-09-10

**Two versions in a row did not reach you, and neither had anything wrong
with it.** 2.1.0 was built, tagged and refused at the last gate because an
unrelated test went red on the build machine; 2.1.2 was uploaded to the
Marketplace, which then stopped answering for three minutes, and the job read
the far end being slow as a refusal and gave up. Both tags stand and were
never published — the Marketplace has been serving 2.1.1 since — and 2.1.3
supersedes them both. This release is the repair of the two paths that lost
them.

### Fixed

- **A release is no longer lost to a slow Marketplace.** The publish now asks
  the Marketplace what it already holds before it uploads and again after any
  failure, waits out a timeout or an unreachable gallery and tries again, and
  stops at once on a real refusal — a rejected credential or a version that
  genuinely already exists — instead of retrying something that will never
  succeed. An upload that landed just before the far end went quiet is
  recognised as the success it was, rather than reported as a failure and
  then attempted a second time.
- **A false test failure no longer blocks a release.** The test that went red
  and cost 2.1.0 was asking the wrong question. It watched a process id to
  decide whether a job's work had really been shut down, and an operating
  system is free to give a finished process's id to something else — measured
  on a busy machine, about one id in ten is handed on within forty seconds.
  When that happened the test saw an unrelated program wearing the number it
  was watching and declared that the job had survived. It now watches for the
  work itself to stop, which nothing else can imitate.
- **Ending a job now says so when it could not end everything.** The
  suspicion was that shutting down a job might quietly fail to take down what
  it had started, leaving processes behind on your machine. Measured under
  heavy load, it does not — fourteen shutdowns, all successful, nothing left
  running — but a shutdown that *did* fail and one that worked were reported
  the same way, and a job is shut down by a part of the framework that holds
  nothing but the job's id, so there was nothing else to notice. It reports
  the difference now, tries again once, and if it still cannot walk the whole
  tree it ends what it can reach and tells you what it could not.
- **The gate that moves the trunk can run.** One continuous-integration gate
  had been calling a test runner this project stopped using a hundred
  sessions ago, so it could never have gone green. It runs the real suite
  now, and a new check reads every workflow against what the project actually
  has, so a gate cannot again sit broken for months without anyone noticing.

## [2.1.2] — 2026-09-10

Models your Copilot seat lists are now offered. Until now the Configuration
section would only offer a model that a *probe* had confirmed — a real,
billed turn, one per model. Your seat already states, for free and on every
refresh, which models it will dispatch; the framework read that answer and
then threw it away. So a model your seat began serving this morning stayed
invisible until somebody spent a turn per model to re-establish what the
seat had already said, and a verifier quietly fell past its first two
choices to whatever had last been probed.

### Changed

- **A model the seat lists can be selected the day the seat lists it.** The
  catalog now records the seat's own word — `listed` — beside `confirmed`,
  which stays what a real turn established, and selection accepts either. No
  probe is needed for a new model to appear in Configuration or to be chosen
  for a role; the free refresh that already runs every 24 hours is enough.
- **The seat's word is taken, never promoted.** `listed` and `confirmed` are
  different evidence and stay different: an enumeration never rewrites a
  `confirmed` entry, and `dabbler copilot refresh --quorum` and `--stale`
  still re-probe only what a probe has answered for. What the probe remains
  for is fidelity — whether the model that answered is the model asked for.
- **Cost is projected from what the seat states, not from what a probe
  sampled.** The two disagree, and the free statement is the correct one, so
  `dabbler copilot refresh --dry-run` now prices a plan from the seat's own
  multiplier and falls back to a recorded sample only where the seat has said
  nothing. A sampled figure stays on disk as provenance.

### Fixed

- **A session no longer stops because a snapshot was refused for a moment.**
  Reading the working tree runs several git commands that only read; on a
  busy machine one can fail transiently, and the session stopped with `could
  not snapshot the working tree` — a refusal naming nothing to act on, which
  a re-run cleared. The read is now retried, a bounded number of times, while
  a tree that genuinely cannot be read still fails.

## [2.1.1] — 2026-09-10


A stop you can act on. When a session stops, the framework hands it back to
a person, and until now it handed them one sentence written for ten unlike
situations: read a reason that was not on the screen, put something right
that was not named, and run a command that reads as starting something —
over a stop that was frequently the engine's to clear and not yours at all.
A stop now says four things: what refused, in the words of the thing that
refused; who acts next; what the ways on are and what each costs; and the
exact command for each.

Nothing about the lifecycle changes. No gate moved, no verdict changed
hands, and the tie-break over a contested finding is still the operator's.

### Changed

- **Four things, not one sentence.** A stop carries what happened, who acts
  — the engine, you, or whoever calls `next` next — the choices with their
  costs, and the command that carries each one out. The stop's own owed
  decision is built from those same choices, so the question and the pause
  cannot offer you different things.

- **The verification stops stopped sharing a sentence.** A round that ended
  without a verdict, a provider that could not be reached, a dispute the
  framework refused to write, a cap reached over findings that cannot be
  shown remediated and a cap terminal met by a moved tree are five
  situations with different actors and different next moves. Each says its
  own, and a refused dispute now carries the refusal's own words — the
  evidence file over the inline cap, and not `(exit 2)`.

- **The Dabbler terminal's `paused` line carries the record's own reason**,
  who acts, and the command for the first way on, instead of folding the
  whole rendering into one wall of prose whose middle sentence told you to
  go and read a reason no surface had shown you.

- **A standing dispute reaches you as a question.** When the verification
  cap is reached with blocking findings still disputed, the tie-break is
  yours, and it now arrives in `dabbler owed list` — with each contested
  finding, the grounds filed against it, what that argument cites, and what
  each answer costs. It is asked before the verification round that would
  only refuse, so putting the question spends no provider call.

### Fixed

- **`Resume Session` is withheld while the stop is the engine's to clear.**
  It runs `dabbler session run`, which calls `next`, and one instruction has
  exactly one caller: clicking it while an engine is mid-loop makes you a
  second driver on a live instruction. Where the stop is genuinely yours, or
  nothing has stopped, the action is exactly where it was.

## [2.1.0] — 2026-09-10

A place to see what a session will actually be run with, and to change it
before the next one starts. Until now the engine, the transport, the model
that authors and the model that verifies were each decided by a file you had
to know existed, while the pane open in front of you all day said nothing
about any of them. Nothing is configured for you and nothing about starting a
session changes; the new section is collapsed until you open it, and opening
it costs a disk read.

A minor rather than a patch because the section is a surface you did not have
before. 143's terminal work and 144's model-fidelity note ship inside it, and
their notes are below.

### Added

- **A Configuration section in the Dabbler AI Orchestration pane.** It holds
  what a person chooses and nothing the framework can work out for itself:
  the engine, the transport, the authoring model and the verifying model,
  with each dated model record and how old it is. Click a row to change it.
  Every row says the same thing about when it applies — what you set is the
  default for the NEXT session, because which engine ran a session is
  recorded when that session starts and never changes underneath it.

- **Engine and transport are two controls, not one.** They are two settings
  and they can override each other, which has happened here before: a
  `DABBLER_TRANSPORT` left in the environment quietly decided what every
  session cost while a config file said otherwise. So the transport row
  names the layer that decided it, and says when something above the file
  you just wrote is overriding your choice rather than letting you believe
  it took. Where exactly one engine CLI is installed, the pane picks it and
  tells you it picked it and why.

- **The two constraints on a verifying model are shown rather than
  reinvented.** A verifier on the authoring model's own provider is refused,
  in the words of the rule that already refuses it before every call —
  cross-provider review is an invariant here, not a preference. And the
  registry now ranks models in ordered capability tiers, so a verifier below
  the authoring model's tier is refused too: a review is worth what the
  reviewer is. The tiers are data in the registry, revisable when a vendor
  ships something new.

- **Every model says whether the record shows it answering as itself.**
  Honoured, substituted, or not known — three answers, and *not known* is
  the common one. It is read from the verification rounds this repository
  has already recorded and from the Copilot seat's own catalog, weighed
  differently on purpose: a provider's statement of what answered is
  evidence, and a seat echoing back the model you asked for is not, because
  a CLI that ignored the flag would print exactly the same thing. Nothing
  new is probed to answer it, and *not known* is never rendered as approval.

- **Refreshing a model record is something you ask for — and what the seat
  lists is free.** The section never probes when it opens: the record is
  dated and the row tells you its age. Clicking one asks first and says what
  it costs, which is nothing for the API record's three metadata requests
  and nothing for reading the seat's own list. Only *confirming* that a
  model answers on your seat is a billed turn, and that is the one a person
  asks for by name.

- **The models a Copilot seat can dispatch come from the seat.** The Copilot
  CLI states its whole model list over its own protocol — no prompt, no
  token, no credit — so `dabbler copilot refresh` reads it instead of
  working from a list maintained by hand, and `--list-only` records it
  without spending anything. On this seat the list was 27 models where the
  maintained one had 18: sixteen it had never heard of, seven it carried
  that the seat no longer serves. A probe now establishes only that a named
  model answers.

- **A model that stopped being served is marked, not dropped.** It keeps its
  entry, says when it was last seen, stops being offered, and shows up in
  `dabbler discovery drift`. One bad enumeration cannot remove the only
  verifier you had, and a model that comes back is simply offered again.

### Changed

- **The Configuration section shows a Copilot seat's own models.** Both
  model rows read the direct-API registry whichever transport was in force,
  so a machine with a seat and no provider API keys was told "nothing
  qualifies" while its seat catalog held every working model it has. The
  enumeration belongs to the transport: on a seat the list is the seat's
  catalog, on the API path it is the registry, and each row says which
  record it was read from.

- **A stale model record brings itself up to date when a session starts.**
  Both the free ones do: enumerating a vendor's models is a metadata request
  and reading what a Copilot seat lists is a protocol reply, so neither bills
  anything and a record older than its declared 24 hours is re-read before
  the work rather than reported and left. The seat catalog's two halves are
  now dated separately, because only one of them costs money — what the seat
  lists is free and on the free clock, and confirming that a model answers is
  a billed turn each and stays on its own month-long one. A source that
  cannot be reached leaves its record exactly as it was and says which; a
  probe is never in that path; and a repository that has never run discovery
  is still left to `dabbler bootstrap`.

- **Every cost says which billing platform it is counted in.** GitHub bills
  a Copilot seat in AI credits per token, and premium requests are the
  legacy platform — so a premium-request figure now prints as one, beside
  the sentence that it is not a price and that `dabbler seat-cost` reads
  what was actually spent. The seat catalog also carries the seat's own
  statement of each model's multiplier beside this repository's sampled
  guess, which on five of eighteen entries disagreed with it.

- **The Dabbler Terminal reads as one thing.** Every phase of a session is
  announced in the same tone, whichever phase it is; the gate rows the close
  prints and the ones a packaging run prints are drawn by one renderer
  instead of two that had drifted apart; and a gate's mark is painted as the
  job's own bytes arrive rather than after it finishes, so a long gate looks
  like one that is working.

- **A verification round says when the model that answered is not the model
  it asked for.** Both were already on the record and nothing read them out:
  the only place a substitution surfaced was a note on one transport's error
  stream, which reached whoever happened to be watching that process. The
  round says it now, on the round, whatever the verdict — it is a fact about
  what you bought, so it is not a failure and does not stop anything. A
  provider pinning a dated snapshot of the model you asked for is the model
  you asked for and is not reported as a substitution.

## [2.0.21] — 2026-09-10

For anyone whose repository was created by the host before the work went
into it. Azure DevOps starts a repository with a README on one branch and
makes that branch the default; the work then arrives on another, and the
default still names the placeholder — a setting nobody revisits, which
until now quietly decided what every later step of the framework read.
Nothing to configure, and nothing changes for a repository that never met
this.

### Fixed

- **A module checkout that arrived holding one file now says so.** It
  cloned whatever branch the host called default, landed on the
  placeholder, found no session record there and reported success — so the
  window showed "Set Up New Project" for a project that was fully set up,
  with no sentence saying why. It refuses instead, names the branches at
  origin that *do* carry the record, and says when the two share no
  history, which is what tells a host-created placeholder from an earlier
  state of your work.

- **Which branch is the trunk is read from the repository, not from a
  setting.** `main`, `master`, `trunk` and `develop` were four answers in
  four places; there is one reading now — the branch you are on when origin
  has it, then origin's default, then origin's only branch, then a refusal
  naming the candidates. A session branch that exists only on your machine
  no longer sends the candidate gate to watch a remote ref that will never
  move.

### Added

- **Setup offers to fix a placeholder default, and does the git for you.**
  When the branch you just pushed is not the one the host calls default,
  setup now puts the choice in front of you rather than only diagnosing it:
  both branches, and the command for each. `dabbler repo retrunk --to
  <branch> --approve "<your name>"` carries out the answer, prints every
  git command as it runs it, and records who approved it. The two answers
  are not the same act and the prompt says so — keeping the host's branch
  means force-pushing your work over a history it does not share, and that
  one needs `--rewrite-history` on top of the approval. Which branch is
  *default* is a setting on the host that no git command can change, so
  the verb tells you where to move it on Azure DevOps and on GitHub, and
  says why the placeholder is still there until you do.

### Changed

- **The Dabbler Terminal's headings read as part of the line they sit in.**
  `S140: framework` becomes `140 ─ framework`, the separator being the same
  character the rule is drawn with. Framework headings and job headings both,
  from the one place that composes them.

## [2.0.20] — 2026-09-09

What the Dabbler terminal tells you while a session runs, and what a
packaging command does when you type the obvious one. Nothing to configure
and nothing to change about how a session is started or driven; 2.0.19's
four repairs ship inside this version, and their notes are below.

### Fixed

- **The terminal says which step the session is on.** It printed that the
  phase had changed and then went quiet for the length of the work, so a
  session doing its job and a session that had stopped looked the same.
  Each instruction now announces itself — the step's id and the first
  sentence of what it asks — and an answer refused says so with its first
  reason. The line was written five weeks ago and no released build has
  ever carried it, which is the actual reason nobody saw it; the defect
  fixed alongside is that a first look at an instruction that was absent or
  half-written used to drop the line permanently rather than retry.

- **Every heading in that terminal is drawn in one tone.** A voice rule and
  a session banner do the same job at two scales and now read as one
  family, rather than the rule quiet and the banner bright.

- **`vsce package` is correct without a flag.** Run in this repository
  without `--no-dependencies`, it walked the workspace symlink up into the
  repository root and listed ten thousand files — the git history, a Python
  virtualenv, and every session run record. Two declarations that named
  dependencies already inside the bundle are gone from the manifest, and
  the packaging ignore list excludes everything above the extension, so
  both forms of the command now produce the same 72 files.

### Changed

- **The phase is called `work`.** The record wrote `steps` while the Work
  Explorer showed "Work", and the terminal prints the record's word
  straight — so the two surfaces named one thing differently. They now
  agree, and a run recorded before this version still opens and still reads
  correctly: no record is rewritten and every reader takes the old name.

- **A signoff about a session is asked again once that session ends.** An
  accountability question raised during a session used to stand open
  afterwards still offering an answer that undertook to change the tree
  "before the session continues" — with no session to continue. At the
  close it is re-asked with what answering now actually does: it settles
  the record and performs nothing. It is still yours to answer and it still
  never holds a close. `dabbler owed list` shows what is outstanding.

## [2.0.19] — 2026-09-09

Four repairs to the driven session, each one a rule that was stated twice
and had drifted, and each fixed by making the second statement read the
first rather than by adding a gate. Nothing new to configure, and no
change to how a session is started or driven.

### Fixed

- **A stop now says which refusal it actually met.** The publish and close
  stops threw a fixed sentence, so the deadlock classifier — which decides
  whether two stops are the same problem by comparing their reasons — was
  comparing that one sentence with itself. Every publish refusal after the
  first read as an impasse, and the session's one triage was spent on the
  first of them while every later and genuinely different refusal was
  skipped. The stop is now quoted from the job's own log, the way a
  verification stop already was, so two unlike refusals are two problems
  and each reaches its own advice.

- **Consent to publish is asked once per version, and answered per
  version.** The publication decision was filed under the bare id
  `publication`, and an answered decision is not raised again — so a single
  answer given for one release went on authorising every release after it
  with nobody asked. The id now carries the version it authorises, so each
  release raises its own brief and waits for it. Settle one with
  `dabbler owed answer --id publication:<version>` — for this release,
  `dabbler owed answer --id publication:2.0.19`. `dabbler owed list` shows
  what is outstanding.

- **A publish refused for missing evidence goes back and makes it.** When
  the publish phase was refused because an earlier phase's evidence was
  absent — the verification round, the full suite, a clean tree, a pushed
  commit — it stopped and left a person to run the five commands the
  framework says are not theirs to run. It now returns to the phase that
  makes that evidence and carries on. A gate no phase can remake, such as
  an unanswered decision, still stops, and the run goes back at most once
  for any one refusal, so a rewind that changes nothing stops instead of
  repeating.

- **A session that was meant to ship can stop being one.** Releasability is
  declared before the work and could not be taken back, so a release that
  had to be abandoned left `cancel` as the only exit and threw the session
  away with it. `dabbler session withdraw-release --reason <why>
  --approver <who>` records the withdrawal, with its reason and its
  approver, on the session's own record. It does not rewrite the
  declaration: the close reports that this session was releasable, who
  withdrew it and why, so a session that was supposed to ship and did not
  reads differently from one that never was. It is refused once a
  publication has been recorded.

## [2.0.18] — 2026-09-09

Everything in `2.0.17` below, plus the record a tag release could not
write. **Install this one:** `2.0.17` publishes correctly and cannot file
the row that says it did.

### Fixed

- **A tag release can be recorded, not only made.** A `published` row must
  say what ran, and the tag path runs nothing: `dabbler release` pushes the
  tag, CI holds the credential, and no command executes in this process. The
  row therefore omitted `steps` entirely and the ledger refused it against
  its own schema — so `2.0.16` and `2.0.17` both reached the Marketplace and
  neither could be recorded as published, which left the session that
  shipped them unable to close. An empty list is now written for a
  publication that ran no commands, because "nothing ran" is a claim the
  record should carry and an absent key is the absence of one. The path had
  never reached that line before: until `2.0.17` relaxed the tag check, a
  tag release was always refused earlier.

## [2.0.17] — 2026-09-09

Everything in `2.0.16` below, plus the one fix that lets a tag-released
repository record what it published.

### Fixed

- **The release tag no longer has to be HEAD exactly.** The check that a
  tag names the commit a session landed was right about the mistake it was
  built for — a tag matched by name alone would file a publication for a
  release CI made from an earlier commit — and too strict for the way a
  release is actually made. `dabbler release` is deliberately a person's
  act rather than a phase advancing, and the land writes the session's
  verification bookkeeping *after* it, so HEAD moves past the tag by a
  commit the framework itself made, carrying nothing that ships. `2.0.16`
  reached the Marketplace and then could never be recorded: eight lines of
  `change-log.md` and `sessions.json` stood between the tag and HEAD, and
  the only remedy offered was a version bump that would have shipped a new
  number for an artifact already built under the old one. A tag is now
  current when it is an ancestor of HEAD and nothing **material** followed
  it — by the same bookkeeping filter every close gate already uses, so the
  tag check and the gates can no longer disagree about what a change is.
  The refusal names the shipped paths that changed instead of prescribing a
  version bump for every reason a tag might not be HEAD.

## [2.0.16] — 2026-09-09

Everything in `2.0.15` below, plus the fix that supersedes it. **Install
this one:** `2.0.15` was tagged from the commit before the fix, so its
publish machinery refuses every annotated tag — nothing else differs.

### Added

- **A verification loop the cap ended can be reopened, by a person.**
  When the round cap stops a loop with the work still needing review,
  there was no way forward: raising the cap afterwards did nothing, and
  the close's verification gate correctly refused to let unreviewed work
  read as verified. `dabbler verify reopen --rounds N --reason TEXT
  --approver WHO` buys a named number of further rounds past that one
  stopping point. It buys the *review*, never the verdict — an unspent
  grant makes the close **stricter**, not weaker, until a round has
  actually run — and the reason and the approver stay on the record.

### Fixed

- **A repository can declare that its release is a tag.** Some repositories
  do not publish from the session's own machine — this one releases from a
  tag-driven CI workflow whose credential is not on any developer's box —
  and until now there was no way to *say* so: declaring no packaging block
  meant no session could be releasable at all. `packaging: { release: tag }`
  is that declaration. The session records whether the release tag reached
  origin and never makes it: a tag is public the moment CI sees it, so it
  goes on waiting for a person. The record checks the *commit* the tag
  names, not just its name, so a version that was not bumped cannot file a
  publication for a release CI made from an earlier commit.

## [2.0.15] — 2026-09-09

The first version section since `0.51.0`: the `2.0.x` line was built and
carried forward without one, so this entry covers the block that ends
here rather than a single session's worth of change.

### Fixed

- **The first hour works now.** Ten defects found by walking the product
  as a stranger — from an empty folder to a running multi-module solution
  — are answered: the ones that stopped a first-time operator before they
  reached their first session, the ones in the rest of the first-run
  path, and four papercuts after them. A .NET solution now gets a root
  `.slnx` written before the suite is detected, so `dotnet test` has a
  root to resolve instead of failing with `MSB1003`.
- **The Marketplace page stopped describing a product that was
  deleted.** It required Python 3.11+ on PATH, told you to `pip install
  dabbler-ai-router`, said setup creates a `.venv`, and described the
  extension as a renderer of `python -m ai_router.progress` — none of
  which has been true since the Python was removed. It also offered a
  *waiver* the router refuses by name, and counted five close gates where
  there are nine. All corrected, and a check in the lint control now
  fails the build when a shipped page names a runtime or a unit of work
  this product does not have, so it cannot go stale again unnoticed.

### Added

- **Modules are explained.** The feature that gives a session a
  git-enabled partial checkout of one module — its own source, its
  siblings' contracts and packages, built on the fly and discarded after
  — is now described on the Marketplace page, the repository README and
  the quick start, with the reason ahead of the configuration: the AI
  reads a codebase the size of the work rather than the size of the
  repository, and the close measures what it actually saw.
- **Two real screenshots**, replacing one drawing of a tree two versions
  old: this repository's panel with a session in flight and its steps,
  and a four-module solution with each module holding its own session —
  the second captured against a running VS Code by the same walk that
  tests it.
- **The verifier can see more of what it is reviewing.** What it is told
  about the tests in a diff was corrected, the diff context ladder was
  widened, and on the direct-API path a verifier may now ask for a file
  by name and be given it, inside the session's own scope and a read
  budget the framework enforces rather than counts. Behind a setting that
  defaults off.

### Changed

- **The suite stopped taking the machine.** The run of record was
  measured rather than guessed at: nothing is saturated, and the cost is
  process creation — 363 distinct processes beneath one run. The
  walkthrough that spawned a full CLI per job now runs those jobs in
  process where the test is not about the child, and the courtesy that
  kept test workers below normal priority moved to where the framework
  spawns a job, so every suite it runs inherits it. Measured, controlled
  and uninstrumented: 216 s to 190 s.
- **The activity-bar and settings titles read `Dabbler AI
  Orchestration`**, matching the listing. The container id and every
  setting id are unchanged, so nothing moves in your activity bar and no
  setting you have written is lost.
- **A voice rule in the Dabbler terminal carries the session it belongs
  to** — a job's rule as well as the framework's, so a scrollback holding
  several sessions can be read back a group at a time.
- **Codex is undocumented, not unsupported.** Nothing has ever driven a
  session through it, so it comes out of the engine lists you are taught
  from; the name is still accepted and recorded, and the picker still
  offers it, marked `untested`.

## [0.51.0] — 2026-08-15

> **This is the release.** The operator ruled on 2026-08-11 that the next
> Marketplace push happens **once**, after Set 120 Session 3 and Set 115
> Sessions 1–3 landed, rather than publishing the `0.51.0` staged on
> 2026-08-10 as it stood. They have landed, and the entries below are what
> this artifact ships.
>
> **The release continues in the *staged 2026-08-10 tranche* section
> beneath these entries** — it carries the same version number because it
> is the same release, not a superseded one. Read the two together, with
> one correction that the tranche's own header repeats: the `<- here`
> marker described there **never shipped**. Set 120 S3 removed it from the
> router and Set 115 S4 from this extension (operator ruling: the
> in-progress icon carries the same information without claiming a single
> current step).

### Changed

- **(Set 132 S1) The sidebar reads `AI Work Explorer` — once.** This
  **supersedes the Set 123 S3 entry under *Removed*** ("the activity-bar
  container is `AI Orch`"), which sits in this same `0.51.0` section and
  never reached the Marketplace — both entries publish here for the first
  time. Read them together and only this one describes what ships.

  The header is **composed**, not stored: a single-view container merges
  its one view into the sidebar title and joins the two names with `: `
  **unless they are identical**. Set 123 S3 hit that join as **AI WORK
  EXPLORER: WORK EXPLORER** and broke it by renaming the container to `AI
  Orch`, which cured the duplication but left the panel labelled with an
  abbreviation. Setting the container `title`, the view `name` and
  `contextualTitle` all to `AI Work Explorer` collapses the join instead,
  so the header is the panel's actual name and says it once. Verified
  against a running workbench — Layer 3 asserts the **rendered** header
  rather than the manifest fields, since the manifest is only the input to
  a rule VS Code owns. No command id, keybinding or `when`-clause changed.

- **(Set 132 S1) The close-out readiness row no longer says `not
  computed`.** The readiness answer renders in the same gray slot that
  carries the projection's own `as of HH:MM` timestamp, so an **empty**
  slot already says no answer has been computed — the phrase was a second
  rendering of a fact the row was already carrying (operator ruling,
  2026-08-14). Set 127 S2's rule that "no answer" and "nothing remains"
  are opposite facts is unchanged and still enforced: an all-clear is
  dated and takes the done glyph, an un-run projection is undated and
  cannot, and the hover still names
  `python -m ai_router.close_preflight … --write` as the way to resolve it.
### Fixed

- **(Set 129) The duplicate close row is gone — structurally, not
  lexically.** A session's obligations no longer sit in a row beside the
  step that closes; they hang off that step.

  Set 115 S4 gave the close-out obligations their own row under the
  in-flight session. Set 128 S1 then made a step literally named
  **Close-out** part of the skeleton every session declares. The two
  landed independently and collided: every session rendered a `Close out`
  step immediately followed by a close-out row, and the operator read the
  pair as one thing duplicated. Set 128 S1 renamed the second row to
  `Close-out readiness`, which made them *distinguishable* without making
  them *singular* — the duplication was structural, and it survived the
  rename. It kept being reported.

  `childrenOf` for a session returned `[...stepNodes, ...closeOutNodes]`,
  so the obligations row was always a sibling of the step rows. Now the
  close-out **step** carries the readiness summary in its description,
  the obligations in its tooltip, and the obligation rows as its
  children (`StepNode.closeOut`). One row per session, and "what still
  stands between here and close" is attached to the step that closes,
  which is where an operator looks for it. The step keeps its own glyph:
  whether close-out has been executed and what stands in its way are
  different questions, and the icon has always answered the first.

  The step is found by intent rather than by exact label — the four
  phrasings mirrored from `spec_admission.CLOSE_OUT`, matched against the
  last row that satisfies them, since the skeleton puts close-out at
  position −1. The deliberately narrow bare `close` is carried across
  too, so an arbitrary final work step such as *"Close the tracking
  issue"* does not absorb the obligations; the Python admission parser
  learned that boundary in its own round 2.

  The standalone `Close-out readiness` row still exists as the fallback
  for what the fold cannot reach: a session with no step ledger, or a
  spec predating the Set 128 skeleton that names no close-out step. 46
  sets are in that position, and losing their obligations entirely would
  trade one reported bug for a quieter one.
### Changed

- **(Set 122 S4) The extension's changelog is written as fragments, not as
  edits to `CHANGELOG.md`.** Nothing in the shipped extension changes; this
  is a contributor-workflow change with one user-visible consequence, so it
  is recorded here rather than left to the router changelog alone.

  `tools/dabbler-ai-orchestration/CHANGELOG.md` is no longer an append
  target. Unreleased entries live in
  `tools/dabbler-ai-orchestration/changelog.d/`, one file per contribution,
  and the full document is produced on demand with `python -m
  ai_router.changelog render --target extension`. The reason is the merge
  conflict two concurrent session sets were guaranteed on it — see the
  router changelog entry for the full rationale and the byte-identity
  contract, and `docs/partitioned-append-files.md` for the canonical
  reference.

  **The user-visible consequence:** the Marketplace page shows released
  history plus a pointer, rather than inlining shipped-but-unversioned work,
  until the operator folds the fragments into a version at release time
  (`python -m ai_router.changelog fold --target extension`). That fold is
  the act the Unreleased lead already described the operator doing by hand;
  it is now one command, and it is deliberately not something a session does.

  Every historical byte was preserved through the partition, proven against
  the committed file rather than asserted: rendering the fragments reproduces
  this changelog exactly as it stood before the change, and CI re-checks that
  on every commit.
### Changed

- **(Set 122 S3) Project setup now guarantees the router the module
  commands need — and refuses to half-finish when it cannot.** Session 2
  made every module command shell out to `python -m ai_router.modules`.
  Nothing yet guaranteed that module was present, or new enough, and the
  gap had a known victim: a developer whose `.venv` already held an older
  `dabbler-ai-router` would take the Marketplace update and then fail
  *every* module command with `No module named ai_router.modules`.
  Re-running **Dabbler: Set Up New Project** did not help, because the
  install was a plain `pip install`, which pip reports as
  already-satisfied against an existing installation.

  Three things close it:

  - **A version floor, declared once.** `MINIMUM_ROUTER_VERSION` and the
    pinned requirement derived from it are the single place the minimum is
    stated; the install path and the capability precondition both read it,
    rather than keeping version constants that drift apart. The install
    now requests that floor and passes `--upgrade`, so an existing older
    installation is **upgraded rather than accepted**. (`Dabbler: Update
    ai-router` is unchanged — it additionally force-reinstalls from a cold
    cache to repair a corrupt install.)
  - **A capability probe, not a pip exit code.** After installing, setup
    asks *the same venv interpreter the commands will use* to import
    `ai_router.modules`. Success is that import, never pip's return value.
    A failure is reported as a failed install — with the existing
    "this is an interpreter/installation problem, NOT missing API keys"
    guidance — and no Python-backed module creation is attempted.
  - **A setup you can re-run.** Default-module creation used to be gated
    on whether *that same call* created `docs/modules.yaml`. Since the
    manifest is written before the install runs, a failed install consumed
    the only chance to create the module, and the only recovery was
    deleting a file nobody had told the user about. It is now gated on the
    module being **absent**, so re-running setup after a failed install
    picks up where it left off. Repos that already declare modules, and
    repos with an invalid manifest, are untouched as before.

  Proven from a genuinely empty folder by a new `npm run test:dogfood`
  lane (real `python -m venv`, real network `pip install`, real install
  code — no seams): a clean project finishes setup with the module
  importable; a `.venv` seeded with a real historical
  `dabbler-ai-router==0.34.0` is upgraded past the floor; a failed install
  creates no module and a re-run recovers without deleting anything. It
  runs in CI on Linux and Windows.

- **(Set 122 S2) Every module lifecycle operation now runs
  `python -m ai_router.modules`, and the extension shows you the command.**
  The five module context-menu commands — New / Rename / Delete / Open
  Plan / Assign Sets — keep their ids, their titles, their `when` clauses
  and their prompts; what changed is what happens behind them. Each now
  launches the router CLI through the **resolved workspace-venv
  interpreter** (`resolvePythonInterpreter`, never a bare `python` — a bare
  `python` on `PATH` is the documented cause of the "No module named
  ai_router" mis-diagnosis), and branches on the CLI's published exit
  codes: `3` refused with nothing written, `4` write failure, with
  `rolledBack` deciding between "the workspace is unchanged" and
  "reconcile from git".

  **The command is echoed before it runs** (operator, 2026-08-11:
  *"echoed… so developers know what commands are being executed"*). The
  exact, copy-pasteable line is appended to a shared **"Dabbler Commands"**
  output channel *before* the process starts — so it appears even when it
  is the command itself that could not start — followed by its output. One
  builder produces both the echoed line and the spawned argv, so what a
  developer reads and what actually ran cannot disagree. The interpreter is
  shown as its resolved absolute path, because that is the load-bearing
  part: the whole failure class here is a developer running the same
  command against a *different* interpreter and getting a different answer.

  The TypeScript lifecycle it replaces is **deleted**, not left beside it:
  `utils/moduleAuthoring.ts` drops from 2,601 lines to 608 (readers,
  validation, the module picker and the deletion classifier survive — the
  Explorer renders synchronously and must not spawn a process per row).
  `scaffoldDefaultModuleAndLifecycleSets` in `gitScaffold.ts` is
  Python-backed too, so a fresh project's `default` module comes from the
  same writer as every later one.

  One behaviour genuinely improves: the TypeScript New Module wrote the
  manifest entry and the two lifecycle sets as separate steps, so a
  scaffold failure left a module declared without its sets. The CLI runs
  the whole create in one transaction, so that failure now rolls the
  manifest back too — asserted with an injected failure, not assumed.

### Removed

- **(Set 122 S2) The TypeScript writer of `session-state.json` is gone.**
  `utils/cancelLifecycle.ts` cancelled and restored session sets in
  TypeScript, which meant it opened `session-state.json` and wrote it —
  the line the Set 122 spec names as *"the concrete violation that
  justified this whole set"*. Only the router's sanctioned writers may
  touch that file. **Cancel Session Set** and **Restore Session Set** now
  run `python -m ai_router.session_lifecycle`, with the same confirm →
  optional reason → refresh flow as before; the module-delete path reaches
  the same writer through `ai_router.modules`. The module trimmed from 549
  lines to 142, all readers (`isCancelled`, `wasRestored`,
  `readCancellationState`), and `sessionStateV4Writers.test.ts` lost its
  cancel/restore suites — they existed to police shape drift between two
  writers of one file, and there is now only one.

  Operator decision, 2026-08-13, journalled in the set's `decisions.jsonl`:
  severing only the module-delete path (the narrow reading of the spec
  step) was considered and rejected, because it leaves a second writer
  shipping.

### Added

- **(Set 122 S2) `Copy Module Decomposition Prompt` is on the module
  context menu.** It worked and was palette-only; it was one manifest entry
  away from the operator's *"copy-prompt context menu items for modules"*.

- **(Set 122 S2) `DABBLER_ROUTER_INSTALL_SPEC` — a harness-only override
  for which router the install path resolves.** Unset in production, where
  the value is simply `dabbler-ai-router` from PyPI. The Layer 3 cold-start
  walkthrough sets it to this repo, and the reason is worth recording: that
  walk does a real `pip install` from a genuinely empty folder, but it was
  resolving the package from the live registry — so it could only ever
  validate the LAST PUBLISHED wheel against the CURRENT extension. The
  moment the extension depended on router code that was not yet released
  (`ai_router.modules`, shipped by this set), the walk went red and no
  amount of code could have fixed it before a publish it is itself meant to
  gate. Splitting the two questions fixes it: *"does provisioning work from
  nothing?"* stays a pre-release test and still runs end to end, while
  *"is the published wheel compatible?"* is a release gate, answered by the
  spec's own ordering (publish the router, confirm the wheel is live, then
  publish the extension). A local source tree is installed **editable** —
  without `-e`, PEP 517 copies the entire checkout, `node_modules` and all,
  into a build sandbox, which turned a nine-second install into one that had
  not finished twenty minutes later.

### Fixed

- **(Set 128 S1) The step list stopped showing a policy record as a
  finished step, and the close-out group row stopped colliding with the
  close-out step.** Both were reported by the operator against a live
  session, from one screenshot of the Work Explorer.

  A `path_aware_critique` / `contract_gate` / `dual_surface_mode` /
  `suggestion_disposition` entry is machinery's record ABOUT a session,
  written at **registration**, before any work exists. It rendered in the
  step list as a `complete` row — so the panel showed the path-aware
  critique, a stage that runs once at the **end of a set**, with a done
  glyph minutes after the session began. `buildStepRows` (and its Python
  original, `session_checklist.build_rows`) now render only steps, using
  `isLoggedStep` — the predicate that already decided such an entry may
  not CLAIM a planned row, so the two answers cannot diverge. The record
  is untouched in `activity-log.json`, where the close gates read it. 50
  sets carried such a row; all of them render honestly now, including
  ones that closed months ago.

  The obligations group row is renamed **`Close-out readiness`**
  (`CLOSE_OUT_GROUP_LABEL`). Set 128 made a step literally named
  *Close-out* part of the skeleton every session declares, which put two
  identically-named rows under one session — one a pending plan step, one
  this summary. They answer different questions: whether close-out has
  been executed, versus what still stands in its way.

- **(Set 126 S2) The README stopped telling operators to commit a
  gitignored file, and now names the command that finishes setup.** The
  extension README still described the project's verify type as *"written
  to `project-verify-type.txt` at the repo root and **committed** — it is
  project configuration, not machine state"*. That is the precise inverse
  of Set 124 S1's ruling: the file **is** machine/project state, the writer
  adds the `.gitignore` rule before writing it, and committing it publishes
  one seat's transport to every clone. The README now says so, and its
  setup section names `python -m ai_router.verify_type --set-env` — the
  Set 126 helper that persists `AI_ORCHESTRATION_VERIFY_TYPE` at USER scope
  on Windows and prints the `export` line on macOS/Linux — because setup is
  finished only when both halves carry the same value. The
  consumer-bootstrap `getting-started.md.template` this extension renders
  at scaffold time carries the same correction (and `dist/templates/` was
  rebuilt from it).

### Removed

- **(Set 123 S3) Every webview in the extension is gone.** The Getting
  Started / System Status view (`SetupStatusView`), the visual config
  editor (`Dabbler: Open Dabbler Config Editor`) and the cost dashboard
  (`Dabbler: Show Cost Dashboard`) are deleted, along with the
  QuickPick-driven `wizard/` commands `Dabbler: Import Project Plan`,
  `Dabbler: Generate Session-Set Prompt` and
  `Dabbler: Generate Parallel Session-Set Prompt (advanced)`. The
  extension now contributes exactly one view — the native Work Explorer
  tree — and no webview at all. Net **−12,294 lines** of source, tests and
  assets.

  **What replaced the setup form.** A project says what verifies it in one
  file, `project-verify-type.txt` at the repo root, holding
  `DIRECT_API` or `COPILOT_CLI`. `python -m ai_router.verify_type`
  resolves it — project file, else a machine default confirmed once, else
  a guided setup printed to the terminal — and the router **derives**
  `transport.profile` from that file, so it outranks the tracked
  `router-config.yaml` and nothing can disagree with it. (Set 124 re-scoped
  that file to **gitignored machine/project state** — see the Set 124 entry
  under *Changed* — and retired `transport.profile` from
  `local-overrides.yaml` outright.) Setup is `Dabbler: Set Up New Project`
  (non-interactive)
  plus that one command. The replacement was proven before the deletion:
  a true cold start walked from two `git init` folders holding nothing but
  `.git`, through both resolution branches, with no webview involved.

  **What survived the cut, deliberately.** `annotationParser` and
  `yamlReadWrite` moved to `src/utils/` (the annotation scanner still uses
  them); `providerKeyPresent` moved to `src/utils/providerKey.ts` (the
  scaffolder still uses it); the row/bucket/module payload types moved to
  `src/types/explorerPayloads.ts` — renamed, because a module called
  `sessionSetsWebviewProtocol` in an extension with no webview is a stale
  echo waiting to mislead someone. `Dabbler: Open Module Plan` also
  survived: it lived in `wizard/planImport.ts` but was never wizard work,
  and now lives in `src/commands/openModulePlan.ts`.

  `ai_router/router-metrics.jsonl` is still written on every routed call —
  read it with `python -m ai_router.report`, which produces the full
  markdown spend report the dashboard only visualised a slice of. The
  three config files are edited as YAML.

- **(Set 123 S3) The activity-bar container is `AI Orch`, not `AI Work
  Explorer`.** VS Code renders a view's header as
  `<container title>: <view name>`, so it used to read **AI WORK EXPLORER:
  WORK EXPLORER** — the same words twice. It now reads **AI ORCH: WORK
  EXPLORER**. The view's own name and every command id are unchanged, so
  keybindings and `when`-clauses are untouched.

### Added

- **(Set 127 S2) The Work Explorer says which step a session is ON, and
  since when.** Expand an in-flight session and the step it is actually
  working now carries the **in-progress** glyph, says so in its tooltip,
  and shows its start time (`12:06-`) in the dimmed slot at the end of the
  row. Neither fact was ever written to disk: `start_session` seeds every
  planned step as `pending` and `log_step` writes `complete` *after* a step
  finishes, so the tree could not tell *"step 5 has not been started"* from
  *"step 5 has been running for forty minutes"* — the exact question the
  in-progress icon exists to answer. Both are **derived** at read time from
  rows the tree already reads, which is why they also light up on sets that
  closed months ago.

  The rule is deliberately silent rather than confident. It fires only on a
  session `session-state.json` reports as in flight; it stands down
  entirely the moment any row already says `in-progress`, `blocked` or
  `failed` (the record has answered); it will never mark two rows at once;
  an unrecognised status token makes it silent rather than confident; and a
  step that has not started shows no time at all, because a seeded row's
  own timestamp is *registration* time, not a start. This is not the
  `<- here` marker returning — that named exactly one row whether or not it
  knew, which is how it came to point at a step that had finished hours
  earlier.

  `providers/sessionStepModel.ts` gains `sessionFlightFacts`,
  `activeStepIndex`, `deriveProgress` and `effectiveStatusOf`, mirroring
  the Python originals in `ai_router/session_checklist.py`; the
  cross-language parity corpus grew from 14 cases to 22 and now compares
  both derived fields in both languages, with the derivation's
  does-not-fire direction pinned case by case.

- **(Set 115 S4) The Work Explorer's sixth level: what still stands
  between an in-flight session and its close.** Expand the session in
  flight and, under its steps, a **Close-out** row summarises the
  obligations `close_session` will check — `1 blocking, 3 advisory`, or
  `nothing outstanding` — and expands to one row per obligation, each
  carrying the predicate's own remediation in its tooltip.

  Two in five sessions fail close-out at least once, always on an
  obligation nobody knew about until a gate refused. This is that list,
  on the surface the operator already watches while work is in flight.

  **The tree never computes it.** `python -m ai_router.close_preflight
  --session-set-dir <set> --write` does, and the tree reads the file it
  writes. The preflight takes 2–7 seconds (git-backed predicates plus
  interpreter startup); calling it from a view that redraws on every
  watcher tick would have made the panel feel broken and made a display
  feature fail whenever the interpreter was unresolvable.

  **It says how old its answer is, in four ways, and never claims more:**

  - **absent** — nobody has run the preflight for this session. The row
    says `not computed` and names the command, because "no answer" and
    "nothing remains" are opposite facts.
  - **unreadable** — the file is damaged, from a newer schema, or carries
    a row this build cannot parse. It takes the cancelled glyph rather
    than quietly rendering as empty; a damaged record is never silently
    shortened into a confident one.
  - **stale** — the set directory has changed since the projection was
    computed. Said first in the row's own text and repeated on every
    obligation under it; a list that silently lags is worse than none.
  - **volatile rows** — `working tree clean`, `pushed to remote`,
    `verification integrity`, `test run fresh` and the backstop read
    state that lives **outside** the session-set directory: git, the
    repo-wide work diff, or a digest of the source files a suite covers.
    Those rows are dated `as of HH:MM` even in a projection that is
    otherwise provably fresh, because no digest of the set directory can
    speak for them.

  A row may only render as done when the projection is fresh, nothing at
  all is outstanding, **and** the recorded verdict says the close would
  actually proceed — an all-met report whose verdict is
  `undecided-backstop-would-route` still has a routed round standing
  between it and closing.

  The panel follows the file: `close-obligations.json` is on the same
  watcher as the other session-set state files, so running the command
  moves the row rather than waiting for the 30-second poll.

### Changed

- **(Set 124 S3) `Dabbler: Set Up Copilot Seat` records the verify type
  instead of writing a retired config key — the previous behaviour left
  the project unable to load its own config.** On ≥2 confirmed provider
  families the command used to write `transport.profile: copilot-cli`
  into `ai_router/local-overrides.yaml`. Set 124 S2 retired that key and
  made a stale one a **hard refusal** at config load, so a *successful*
  seat setup produced a project whose every `load_config` raised. The
  command now records the answer through the one sanctioned writer —
  `python -m ai_router.verify_type --set COPILOT_CLI`, run in the
  scaffolded `.venv` — from which the router derives
  `transport.profile: copilot-cli`. One writer, so the file always carries
  the header explaining why it is machine-local.

  **The Direct API path is unchanged.** A `DIRECT_API` project keeps
  resolving exactly as before; the `"api"` seat pick was always a no-op
  here, because the seeded `router-config.yaml` default already *is* `api`.

  **`project-verify-type.txt` is now gitignored machine/project state**
  (operator ruling, 2026-08-12): the answer to "what verifies *this
  project*, on *this machine*". A Copilot seat holds no `DABBLER_*` keys
  and must resolve `COPILOT_CLI`; a teammate who installed with provider
  keys must resolve `DIRECT_API` for the same checkout — so committing it
  would force every clone onto one machine's transport.
  `verify_type --set` now adds the `.gitignore` rule itself, **before** it
  writes the file, so there is no window in which the answer is
  committable. If you already committed it, untrack it with
  `git rm --cached project-verify-type.txt`.

  **Toasts changed accordingly.** Success names the file it wrote rather
  than a config key; every failure branch names
  `python -m ai_router.verify_type --set COPILOT_CLI` as the one-command
  recovery (no re-probe needed), and a seat whose `.gitignore` could not be
  written is now told plainly that the answer is **not** git-ignored
  instead of being told it is.


  it beside Copy Run Prompt; walking the finished row, the operator
  judged one entry enough — the artifacts are a folder away, and a
  session row's menu is worth more when it offers exactly what that row
  is for. The command, its `package.json` entries and its `s<N>-*`
  discovery helpers went with it rather than being left registered and
  unreachable (it was hidden from the Command Palette by design, so the
  menu was its only door). A session the run phrase does not resolve to
  now has an empty context menu, which is the honest result.

  This also retired the two Layer 3 scenarios that drove the artifact
  click end to end — the two that were failing in CI on both platforms
  while passing locally, because a fast runner right-clicks before the
  menu's entries populate. What replaces their coverage is an ABSENCE
  assertion at both layers: no session row carries the token, and the
  live menu does not offer the label.

- **(Set 115 S4) `<- here` is gone from the step rows; the in-progress
  icon says it instead.** Operator ruling (Set 120 S3), finished here in
  the second language: the marker picked exactly one row by rule — first
  unfinished logged step, else the first pending planned row — and that
  inference is what pointed confidently at step 1 of a session whose real
  work was four steps further on, because four statuses were unreadable.

  What replaces it is a fact rather than a guess: the step whose recorded
  status **is** `in-progress` gets the in-progress glyph. Two steps can be
  in flight at once, which the single-valued marker could not represent,
  and none can — a real answer it had to fake. The description column on
  step rows is now empty; the marker was the only thing that ever went
  there.

- **(Set 115 S3) A session row offers the prompt to run it.** Right-clicking
  a session in the Work Explorer shows:

  - **Copy Run Prompt** — writes `Start the next session of \`<slug>\`.`
    to the clipboard. It appears on **one row per set**: the session that
    phrase actually runs (the in-flight one, else the first unstarted
    one). A prompt copied from a later row would have started a different
    session than the row it came from, so those rows do not offer one. An
    unrecognised session status offers nothing anywhere in the set rather
    than guessing which session is next.

  S3 also shipped **Open Session Artifacts** here; S4 removed it at the
  operator's ruling (see *Changed* above), so it never reached a
  published build.

- **(Set 115 S2) Click a session row and land on its plan.** The Work
  Explorer's session rows were labels you could not click. Activating one
  now opens the set's `spec.md` **positioned at that session's own
  `### Session N of M:` block** — the same file the framework itself
  reads, revealed at the top of the editor with the cursor on the
  heading, so the surrounding context and the Session Set Configuration
  block are still a scroll away. No sidecar file is generated and nothing
  is copied: the per-session view is a read-time slice of the one real
  spec.

  It goes through the **existing** `Open Spec` command rather than a
  parallel one, so there is still exactly one answer to "which file is
  the spec" and one message when it is missing. A spec that cannot answer
  — no session headings at all (every older consumer-repo spec), a
  malformed heading, or a ledger ahead of its spec — opens the real file
  at the top rather than erroring or doing nothing.

### Fixed

- **(Set 115 S1) Session rows say what the session is about.**
  `utils/sessionState.ts`'s `buildSessions` hardcoded ``title: `Session
  ${n}` `` in a module that already imported and called
  `extractSessionTitlesFromSpec` — so the extension synthesized a
  generic ledger while holding the real titles. It now resolves through
  the same `healTitle` rule the router's writer uses, and the read view
  (`normalizeToV4Shape`) heals a stored `Session N` from `spec.md` too,
  so **already-closed sets display their real titles** without anything
  rewriting their state files. The spec read is conditional on
  `needsTitleHeal`: a healthy set costs no additional disk read on the
  tree scan.

- **(Set 115 S1) Scanning the Work Explorer no longer writes to your
  repo.** `readStatus` used to call `ensureSessionStateFile` on any
  session-set folder that had a `spec.md` but no `session-state.json`,
  creating the file as a side effect of a *read*. Because the extension
  also watches those files, its synthesizer routinely won the race
  against the router's writer and put a generic-titled ledger on disk
  first — which title resolution then carried forward forever.

  The ownership rule is now explicit: **the router's writers create
  `session-state.json`; the extension writes it only on an explicit
  operator action (cancel / restore), never on a read.**
  `ensureSessionStateFile` is removed; `inferStateInMemory` returns
  exactly what it used to write, and `readSessionSets` consumes that
  derivation directly — so a spec-only set still lists its planned
  sessions, with their real titles, and no untracked file appears in
  your tree. `docs/session-state-schema.md` → *Lazy synthesis* carries
  the record.

### Changed

- **The Work Explorer context menu is smaller, and the Copy labels read
  as prose.** Six commands were removed as unused: `Copy: spec-review
  prompt`, `Copy: session accomplishments`, `Copy: set accomplishments`,
  `Copy: start the next parallel session`, the parallel variant of the
  start command, and `Open Orchestrator Writer Log`. The command surface
  drops from 52 to 46. Every remaining `Copy: X` label is now `Copy X` —
  the colon read as machine output rather than as an action.
- **What was kept, and why.** `Copy start the next session`, `Copy slug
  only`, `Cancel Session Set`, `Open Spec`, `Open Change Log`, `Open
  Activity Log`, and `Open Session State` all stay — the operator
  confirmed each is in real use, with `Open Spec` and `Open Change Log`
  named the most valuable of the set.

### Removed

- **The parallel-session prompt builders** in
  `commands/copyPromptCommands.ts` (366 → 114 lines). The multi-module
  work rules on worktrees rather than parallel sessions in one tree, so
  the parallel-only infrastructure had no remaining consumer. **No
  command id that survives was renamed** — only titles changed, so
  keybindings, `when`-clauses, and Layer 3 fixtures that reference ids
  are unaffected.

## [0.51.0] — the staged 2026-08-10 tranche (ships in the 0.51.0 release above, not separately)

> **⚠ Superseded in part by the Unreleased section above.** This release
> was staged before the operator ruled the `<- here` marker out. It never
> published, and the marker never shipped: Set 120 S3 removed it from the
> router and Set 115 S4 from this extension. Read every `<- here` below as
> a record of what was staged, not of what an installed build does — what
> the folded release ships is the in-progress icon.

> **An in-flight session's steps now render in the Work Explorer.** Expand
> the session that is in flight and you see its checklist: the plan
> `start_session` seeded from `spec.md`, reconciled against what the
> orchestrator has actually logged, with the same lifecycle glyphs the
> other rows use and `<- here` on the step the session is on. It is the
> same list `python -m ai_router.session_checklist` prints — in the panel
> that is already open, rather than in a terminal command you have to
> remember to run.
>
> **This release supersedes `0.50.0`, which was staged 2026-08-09 and never
> published.** Set 112's Lightweight-tier removal and Set 110's native-tree
> Work Explorer both ship for the first time in this artifact; the
> `0.50.0` section below stands as the record of when that work was
> written.
>
> **Requires `dabbler-ai-router` 1.0.0 or newer** — the step rows are read
> from the plan that router version seeds into `activity-log.json`. Against
> an older router the rows still render; they simply show only what has
> been logged, which is exactly the pre-114 behaviour.
>
> **Publish stays operator-gated**, on the same deferral the `0.50.0`
> section records: this VSIX and `dabbler-ai-router` `1.0.0` are expected
> to ship together.
>
> **Not yet published.** No tag, no publish run.

### Added

- **(Set 114 S3) The Work Explorer's fifth level: an in-flight session's
  steps.** The tree already went module → bucket → set → session. A
  session that is **in flight** now expands one level further, to the
  step rows the checklist renders: the seeded plan for what is coming,
  the logged steps for what is done, and one row marked `<- here`.

  This is the half Set 111 S4 recorded and deliberately did not build,
  on the grounds that it belonged to a session allowed to touch the
  rendering surface.

  Deliberate limits, each one a decision rather than an omission:

  - **Only the in-flight session expands.** Every other session row stays
    a leaf. The checklist answers "where is *this* session"; a finished
    session is answered by its own status glyph, and its steps remain one
    click away in `activity-log.json`. It also keeps the cost off the
    startup scan — a set that is not in progress does no extra work at
    all.
  - **An absent, unreadable, or silent activity log degrades to NO
    children.** The session row becomes a leaf rather than offering a
    twisty that opens onto nothing, and never shows a stale or invented
    list.
  - **No actions on step rows.** They are display-only, and the menu
    parity test asserts that no `when` clause targets them, so adding one
    later is a decision rather than a leak.

- **(Set 114 S3) A cross-language parity corpus for the checklist's row
  builder.** The Explorer is TypeScript and the checklist is Python, so
  the rule that decides which rows exist now has two implementations —
  the duplicate-parser defect this repo repeats most.

  It is taken deliberately (a process spawn on the expand path of a tree
  that polls every 30 seconds, for a display feature, was the worse
  trade), with one mitigation: a committed corpus of twelve cases that
  **both** suites assert against. Change either implementation alone and
  a test fails; change the corpus alone and both fail. The cases include
  the ones that are easy to get wrong — identity-before-ordinal claiming,
  a plan that moved under the session mid-flight, bookkeeping entries
  that must not claim a planned row, and a legacy set with no seeded plan
  at all.

## [0.50.0] — 2026-08-09 (staged; publish operator-gated)

> **The Getting Started form no longer asks which tier you want.** Set 112
> removed the Lightweight tier from the whole workflow, and this release is
> the extension's half of that removal: the form's tier radio and its
> verification-mode sub-choice are gone, provider access (API keys vs. an
> authenticated Copilot CLI seat) is now the form's first and only setup
> question, and the tier's Explorer signals go with it.
>
> **This release supersedes `0.49.0`, which was staged but never published.**
> Set 110's native-tree Work Explorer ships for the first time in this
> artifact; the `0.49.0` section below stands as the record of when that
> work was written.
>
> **Requires `dabbler-ai-router` 1.0.0 or newer.** The two ship together:
> a spec declaring `tier: lightweight` is refused by the router at the
> boundary, and this build no longer offers any way to create one.
>
> **Publish is deferred until Set 114 completes** (operator decision,
> 2026-08-09, at the Set 112 UAT walk), so this VSIX and
> `dabbler-ai-router` `1.0.0` are expected to ship together after that
> set. Held, not blocked.
>
> **Not yet published.** No tag, no publish run: the artifact is built and
> the gates are green, and the Marketplace step is the operator's.

### Removed

- **The Getting Started tier fork.** The Full/Lightweight radio, the
  Lightweight-only verification-mode sub-choice (`out-of-band-or-none` /
  `dedicated-sessions`), and the branch-specific prerequisites and
  callouts each arm rendered. A workspace upgrading from a Lightweight
  setup still has its `.dabbler/tier` and `.dabbler/verification-mode`
  marker files on disk; both are now **inert** — nothing reads them, no
  radio re-checks itself, and the form renders its one-tier shape
  regardless. A Playwright spec asserts the absence at the rendering
  layer, where the builder tests cannot see it.

- **The tier's Explorer machinery**: `switchTier.ts`, `tierLegibility.ts`,
  `tierMarkerStore.ts`, `tierRewrite.ts`, `verificationModeRewrite.ts`,
  `setupVerification.ts`, `externalVerification.ts`, and the commands they
  contributed (`Switch Tier…`, `Set Up Dedicated Verification…`, and the
  external-verification affordances). The `lw` row marker, the tier
  mismatch advisory, the `N/M+` fraction and the `v?` / `v+` verification
  posture markers existed only to make the tier legible; the verdict
  vocabulary that is tier-independent survived into `verdictTokens.ts`.

- **The `hello-world-lightweight` UAT fixture workspace**, and the
  `migrate_lightweight_to_canonical_v4` step from the **Upgrade older
  session sets** bulk action — the router deleted that migrator, so
  leaving it in the chain would have failed the whole upgrade on its
  second subprocess.

### Changed

- **Scaffolded specs render no `tier:` and no `verificationMode:` line.**
  The consumer-bootstrap templates, the sample project, and every
  cold-start golden were regenerated accordingly, so a repo bootstrapped
  by this build inherits the one-tier story rather than re-seeding the
  fork.

- **The Marketplace README tells one story.** It had still been selling
  two tiers and naming four commands that no longer exist — the
  highest-traffic user-facing surface in the change, and the last one to
  be caught.

### Fixed

- **The Getting Started form no longer opens under a warning about the
  question it is asking.** On a brand-new project the System Status strip
  reported *"No provider API key was found for direct API routing"* before
  the operator had chosen anything — because `api` is the default
  transport profile and an explicit "Direct provider API keys" pick is
  never written to disk (only the Copilot choice is recorded, since `api`
  needs no override). The fault now also requires the workspace to be
  **built**: before that, the strip's workspace-initialization fault
  already describes the state accurately and a second warning about keys
  is noise for the same condition; after it, a keyless direct-API
  workspace still warns, which is the case the fault exists for.

  This also makes the two transport faults symmetric — the `copilot-cli`
  fault has always required an actual choice, because that profile is
  never a default. Found by the operator on the Set 112 guided-look UAT
  walk, on the empty-project window; pinned at the rendering layer by the
  Layer 3 spec that opens that exact window with no provider key seeded.

- **`Dabbler: Try a sample project` would have broken for every user.**
  The shipped sample's spec declared `tier: lightweight`, which the
  router now refuses at the boundary, and its honest
  `verification_method: "skipped"` close lost its sanctioned home when
  `--no-router` stopped relieving close gates. The bundle now ships an
  `ai_router/budget.yaml` with `threshold_usd: 0` — the operator-declared
  exception the gate actually names — and a `tier`-free spec.

## [0.49.0] — 2026-08-05 (staged; superseded by `0.50.0`, never published)

> **The Work Explorer is now a native VS Code tree.** Set 110 replaces the
> hand-rolled webview tree with a `TreeDataProvider`, which is what buys
> platform behaviour the webview could only imitate: real context menus and
> submenus, native keyboard navigation and selection, and children built only
> when a row is actually expanded. The tree gains a fourth level — a session
> set now expands to its individual sessions.
>
> **This release supersedes `0.48.0`, which was staged but never published.**
> Its narrow-panel fix and template link corrections are carried forward here
> and ship for the first time in this artifact; the `0.48.0` section below
> stands as the record of when that work was written.
>
> **Not yet published.** No tag, no publish run: the artifact is built and the
> gates are green, and the Marketplace step is the operator's.

### Changed

- **The Work Explorer renders through a native `TreeView`
  (`dabblerWorkExplorerTree`) instead of a webview.** Rows are built lazily:
  the provider returns module rows, and buckets, session sets and sessions are
  constructed only when their parent is expanded, so a collapsed tree no longer
  pays to build rows nobody is looking at. Row actions are contributed as real
  `view/item/context` menus — including two submenus (Copy Prompt, Open File) —
  and are gated per row type by `contextValue`, so a row only ever offers the
  actions that apply to it.

- **A session set expands to its sessions.** The fourth level costs no extra
  disk read: the scan already parsed the `sessions[]` ledger and then discarded
  it, and it is now retained (`normalizeLedgerSessions`). A malformed ledger
  degrades to fewer session rows rather than to a set that will not render, and
  a duplicate session number is dropped rather than rendered as a second row
  sharing one `TreeItem.id`.

- **Setup & Status stays a webview, and is now conditionally present.** It is
  contributed behind `when: dabblerSessionSets.setupNeeded`, so it occupies the
  panel when there is setup to do and stays out of the way when there is not.

- **Status icons are the authored per-theme SVG pairs, applied consistently.**
  Status buckets, session-set rows and session rows all use the same
  `light`/`dark` lifecycle glyphs (`not-started`, `in-progress`, `done`,
  `cancelled`). Module rows carry no icon. Severity is still available, in
  tooltips and in the row's context metadata, rather than as a competing icon
  language.

  `fill: currentColor` cannot work for these and a test now keeps it out
  permanently: measured in a real Extension Development Host,
  `TreeItem.iconPath` renders as a CSS `background-image` with `mask-image:
  none`, so `currentColor` would resolve against the SVG's own document and
  paint every glyph one fixed colour on both themes.

### Fixed

- **The Copilot seat setup guarantees its ignore rule before it writes the
  file.** `Dabbler: Set Up Copilot Seat` creates `ai_router/local-overrides.yaml`
  to hold the per-machine `transport.profile`, and the config editor tells the
  operator that file "is in your `.gitignore`" and that values there "never get
  pushed" — but nothing ever wrote that rule, and the consumer scaffold emits no
  `.gitignore` at all. In a scaffolded repo the file landed untracked and
  committable, and a committed seat-local `copilot-cli` breaks every
  API-key-only teammate exactly as a committed shared config would. Setup now
  ensures the rule **first**, so the file never exists in an un-ignored state,
  and if the rule cannot be written the success notice says so plainly instead
  of repeating a promise it did not keep.

- **The activity-bar container icon is contributed as a string again.** A
  `{ light, dark }` object was briefly authored here during this release's UAT
  pass, borrowing the idiom that is correct next door for `TreeItem.iconPath`.
  `contributes.viewsContainers` does not accept it: VS Code's
  `isValidViewsContainer` requires `typeof icon === 'string'` and drops the
  **entire container** when it is not, which would have removed the Dabbler
  activity-bar entry and spilled its views into Explorer. The manifest now
  contributes one shared `media/activity-bar-icon.svg`, and
  `src/test/suite/viewsContainerIcon.test.ts` pins the shape so it cannot come
  back.

### Known issues

- **(Operator UAT, 2026-08-05) The activity-bar mark still reads as too dark on
  light themes, and this release does not fix it.** An earlier draft of these
  notes claimed it did. It did not, and could not have: VS Code paints a view
  container's icon through a CSS `mask`, so the SVG's own fill is discarded and
  the glyph takes the theme's activity-bar foreground colour. The two files that
  were contributed for it carried byte-identical path data and differed only in
  that discarded fill, so they would have rendered the same pixels as the icon
  they replaced even if the object shape had been legal. The complaint is real
  and remains open; it has to be answered from the artwork's silhouette or the
  theme's colours, not from a per-theme asset. Tracked with the other deferred
  UAT residuals.

### Removed

- **The webview Work Explorer renderer (`providers/CustomSessionSetsView.ts`)
  and its suppression-state helper are deleted**, taking the tree markup, its
  message-passing layer and its inline styles with them. The renderer is not
  left dormant behind a flag: the native view is the only Work Explorer
  surface.

### Performance

Measured in a real Extension Development Host, shipping build, fresh profile
per repetition, natural cold paint with no forced refresh — the same protocol
used to take the pre-migration baseline, which is what makes the comparison
valid. View-open to first visible row, median of two reps:

| scale | webview before | native after |
| ---: | ---: | ---: |
| 10 sets | 5,344.5 ms | 3,073.5 ms |
| 100 sets | 5,293.0 ms | 3,745.5 ms |
| 500 sets | 5,605.5 ms | 5,531.5 ms |

**The `< 1,000 ms` first-paint target this work was aimed at is not met at any
scale, and the release does not claim otherwise.** The follow-on investigation
is a named, deferred piece of work rather than a silent waiver.

Empty-Explorer startup is **not** improved, and the measurement says why: at
zero session sets the host-side pipeline is ~99% a single `git worktree list`
subprocess, which no view technology can remove. The original "sluggish even
when empty" report is a host-side discovery cost, not a rendering cost.

## [0.48.0] — 2026-08-04 (staged; superseded by `0.49.0`, never published)

> **A narrow-panel readability fix, plus the template link fix `0.47.0` missed.**
> The Work Explorer's module action strip could paint over the module name in a
> horizontally condensed panel — operator-reported while walking Set 108's new
> three-module tutorial with seven modules declared. This release also delivers
> the two template link corrections that were written for `0.47.0` but published
> out from under it, per the operator decision recorded below to fold them into
> the next release rather than cut a version for them alone.
>
> **Not yet published.** No tag, no publish run: the artifact is built and the
> gates are green, and the Marketplace step is the operator's. This section
> gets its publish record when that happens — until then it describes bytes
> that exist only in the repository.

### Fixed

- **(Operator report, 2026-08-04) The module action strip no longer covers the
  module name in a narrow Work Explorer panel.** Hovering a module row reveals
  an `Open Plan` / `Add` / `Rename…` / `Delete…` strip. Its buttons are
  `white-space: nowrap`, so the strip's `auto` grid column cannot shrink below
  ~225px: as the panel narrowed, the title column was squeezed until the name
  wrapped to a second line, and below ~300px the strip overflowed its own
  column and painted **on top of the title**. The name is now clipped with an
  ellipsis instead of being overrun, and the full name is always visible when
  the row is not hovered, because the strip is hidden until then and the header
  reclaims the whole width.

  **Two other designs were built, measured and rejected — recorded so they are
  not retried.** (1) A width media query: the breakpoint depends on the
  *title's* length, which a fixed threshold cannot know; measured over five
  title lengths × seven panel widths it stacked `Converter (Sam)` at 380px
  where it fitted comfortably, while still letting a long title wrap to three
  lines at 450px. (2) Wrapping the strip onto its own line, which was
  content-driven and looked right — **but the Layer 3 Playwright suite caught a
  real regression it introduced.** A wrapped strip occupies a line *above* the
  module body, so showing or hiding it moves every bucket and row beneath it.
  Losing focus on `mousedown` hid the strip mid-click, the bucket header moved
  ~23px between `mousedown` and `mouseup`, and the browser therefore fired no
  `click` at all — silently swallowing bucket collapse. The shipped fix keeps
  the strip on the header's line, so revealing it can never move anything
  vertically: measured **zero** layout shift across all 40 title × width
  combinations.

### Changed

- **(Set 107 S2) The two shipped templates now link to the right tutorial.**
  Set 107 splits the old 448-line tutorial in two: the new
  `docs/tutorials/hello-world.md` is a 15-minute first run on the local
  sample, and the adoption walkthrough it replaced moves to
  `docs/tutorials/adopt-dabbler.md`. The set's spec expected the shipped
  links to need no change, on the reasoning that the new document keeps the
  old filename — but both shipped templates describe the **adoption** content
  by name, so the link resolving is not the test. `getting-started.md.template`
  said "one person and one module first, then a teammate, a second module,
  CODEOWNERS, and monorepo CI", and `monorepo-ci.yml.template`'s worked-example
  comment names the `greeter` / `app` modules. Both now point at
  `adopt-dabbler.md`; `getting-started.md.template` additionally points a
  first-time reader at `hello-world.md`.

  **What this closes.** A developer who scaffolded with `0.46.0` or `0.47.0`
  and followed the `getting-started.md` link landed on the 15-minute first run
  while the sentence promised the teammate / CODEOWNERS / CI walkthrough — a
  wrong-destination defect rather than a broken one, and live since `0.46.0`,
  so an incompletely-delivered fix rather than a regression. It was written for
  `0.47.0`, but that version published from a commit predating it, so the entry
  sat under `[Unreleased]` rather than being left as a claim about bytes users
  could not install. Operator decision 2026-07-30 was to **fold it into the next
  release rather than cut a version for it alone**; this is that release.

## [0.47.0] — 2026-07-30 (PUBLISHED 2026-07-30)

> **The first-run entry point.** Staff called the Hello World tutorial "way
> too complicated" and some abandoned it; four review rounds across two
> engines converged on one diagnosis — **first-run cognitive load, not raw
> git**. No path through this product reached *"an AI session wrote my code"*
> without first teaching branch protection, worktrees, CI and pull requests.
> This release ships the path that skips all of it (Set 107 S1). Session 2
> rewrote the tutorial around it; Session 3 puts it under a stopwatch.
>
> **Publish record.** Tag `vsix-v0.47.0` on commit
> [`7f2f2f8`](https://github.com/darndestdabbler/dabbler-ai-orchestration/commit/7f2f2f8),
> publish-vscode.yml run
> [30561157896](https://github.com/darndestdabbler/dabbler-ai-orchestration/actions/runs/30561157896),
> success; Test green on the tagged commit (run
> [30559901882](https://github.com/darndestdabbler/dabbler-ai-orchestration/actions/runs/30559901882)).
>
> **The tag landed on Session 1's last commit, not on Session 2's.** The
> operator tagged from a checkout that predated S2's pushes; `package.json`
> was already `0.47.0` from S1, so the workflow's version check passed and the
> publish went through. **What shipped is therefore exactly S1's tree** — the
> `Dabbler: Try a sample project` command, the canonical sample bundle, and
> `azure-pipelines.yml.template`. S2's two template link fixes are **not** in
> it and are recorded under `[Unreleased]` above. This is recorded rather than
> quietly corrected because a future reader diffing the tag against this
> section would otherwise find changes here that are not in the artifact.
>
> **Session 3's acceptance walk is valid against this build.** It exercises the
> command and the sample bundle, and `git diff 7f2f2f8..HEAD` over
> `docs/templates/sample-project/` and `dist/templates/sample-project/` is
> empty — the published sample is byte-identical to the one the new
> `hello-world.md` describes.

### Added

- **(Set 107 S1) `Dabbler: Try a sample project`.** One command creates a
  small, local, hostless sample project and opens it, so a developer can
  watch an AI session change real code, see tests go from red to green, and
  run the program — without typing a git command, editing YAML, configuring
  a host, or touching a governance setting. It runs the seven-step contract
  from proposal v3 §5: refuse a non-empty folder by name, render the sample,
  `git init` with a **repository-local** identity plus a baseline commit,
  write the sanctioned `.dabbler/local-only` marker, create the `.venv` and
  install `dabbler-ai-router`, open the folder, and surface the sample's
  starter line. The landing uses the **existing**
  `Dabbler: Copy: Start next session` affordance rather than a new
  `Start work` command — that stays deferred to increment B (v3 §12.2).

- **(Set 107 S1) The canonical sample bundle**
  (`docs/templates/sample-project/`, copied to
  `dist/templates/sample-project/` at build time). One source of truth for
  three consumers: the command, the rewritten `hello-world.md`, and the
  smoke test. It ships a two-function Python module with `shout` **missing**,
  so the sample starts at one failing test, and one already-authored
  Lightweight task set that asks the developer's own AI agent to write it.
  The tests are standard-library `unittest` on purpose: step 5 installs
  exactly one package, so a sample needing pytest could never run.
  `bundle.json` carries the machine-readable contract (expected program
  output, expected test counts), so a drifting sample fails the build rather
  than failing a reader.

- **(Set 107 S1) `azure-pipelines.yml.template`** in the consumer-bootstrap
  bundle, written to the repository root alongside the GitHub
  `monorepo-ci.yml`. Azure DevOps ignores `.github/workflows/` entirely, so
  an ADO repo previously received no working CI at all — the dead end that
  made ADO staff abandon the tutorial. The file is byte-for-byte the YAML the
  tutorial already prints inline, and inert until a pipeline is pointed at it.

- **(Set 107 S1) A `sample-dist-in-sync` drift guard** covering the new
  bundle, and a Layer-2 smoke test that renders it, runs the whole Lightweight
  lifecycle (`start_session` → change → tests → program → `close_session`),
  and asserts the program output against `bundle.json`. Both now run in CI.

### Fixed

> **Not in this release: the router-side `close_session` fix.** Set 107 S1 also
> fixed `close_session` exiting with a raw traceback when stdin has no tty, but
> that fix lives in `dabbler-ai-router` and is recorded in
> [`ai_router/CHANGELOG.md`](../../ai_router/CHANGELOG.md) under `[Unreleased]`.
> **This VSIX does not deliver it**: `Dabbler: Try a sample project`
> pip-installs the currently *published* router, so a sample created by 0.47.0
> keeps the old behavior until `dabbler-ai-router` is republished. The sample's
> instructions pass `--accept-suggestions`, which sidesteps the prompt on
> either version.

- **(Set 107 S1) The `drift-guards` CI job was red on `master`** and is now
  green. Six occurrences of the banned stale-tier label in the frozen
  git-transparency proposal and review records tripped the framing ban while
  carrying that word's ordinary English sense (a documentation-only change).
  They are wrapped in the guard's own
  auditable allow-regions (anchored on block boundaries so no table or
  paragraph is split), and the four files are added to `ALLOWED_MARKER_FILES`
  as a recorded decision rather than reworded — they are historical records of
  what each reviewer wrote.

## [0.46.0] — 2026-07-28 (PUBLISHED 2026-07-29)

> Publish record added 2026-07-30 by Set 107 S1: tag `vsix-v0.46.0`,
> publish-vscode.yml run
> [30438358346](https://github.com/darndestdabbler/dabbler-ai-orchestration/actions/runs/30438358346),
> success. This header and `docs/repository-reference.md` both still read
> "staged; NOT published" a day after the publish had happened.

> **Template-bundle-only.** No extension code changed — no scaffolder logic,
> no new commands, no Work Explorer changes. This release re-cuts the
> *content* of three scaffolded consumer-bootstrap templates so that a fresh
> scaffold stops contradicting the rewritten Hello World tutorial on first
> contact (Set 106 S2). `dabbler-ai-router` is deliberately **not** bumped:
> Set 106 S2 accrued zero `ai_router/` changes, and bumping it for symmetry
> would claim a release that carries nothing.
>
> **Not published.** The version bump is staged; no tag was pushed and no
> publish was run. The click is the operator's.

### Changed

- **(Set 106 S2) `CODEOWNERS.template` re-cut to the tutorial's two-module
  cast.** The worked example was a three-person team (`greeter` / `clock` /
  `integration`, `@priya-gh` / `@sam-gh` / `@alex-gh`) carried over from the
  retired team tutorial. It is now the two modules the new tutorial actually
  builds — `greeter`, and `app` declaring `touches: [greeter]` — reduced to
  exactly the **two rule lines** the tutorial tells the reader to uncomment,
  in the same leading-slash form the tutorial prints. Dropped: the
  `docs/modules/<slug>/` plan-folder ownership rules, the three-paragraph
  integration-`touches` process narration, and the commented
  conflict-magnet rule pair (now one sentence). Still comment-only as
  scaffolded — nothing is routed until a rule is uncommented.

- **(Set 106 S2) `monorepo-ci.yml.template` re-cut to one always-running
  aggregate job.** The active job is renamed `all-modules` → **`test`** and
  its `if: github.event_name == 'push' && github.ref == 'refs/heads/main'`
  gate is removed, so it runs on every pull request as well as every push to
  `main`. Both changes make the scaffolded file agree with the tutorial,
  whose adapted job is literally named `test` — which is also the required
  status check name the reader configures in branch protection, so a
  mismatch would have had readers renaming a job that GitHub had already
  been told to require. The ~45-line commented `dorny/paths-filter`
  per-module block is reduced to a four-line pointer for large repos. File
  size 84 → 43 lines.

- **(Set 106 S2) The scaffolded CI placeholder now annotates itself.** It
  still only succeeds — a fresh repo with no modules must not go red, and
  that is now proven by execution rather than asserted in a comment — but it
  emits a `::warning::` annotation on every run, which makes an unadapted
  placeholder visible rather than silent. It does not make it unmissable:
  a green check on a job that tests nothing is still possible if the
  annotation is ignored.

- **(Set 106 S2) `getting-started.md.template` re-pointed.** The tutorial
  link now targets `docs/tutorials/hello-world.md` and is described as it
  now reads (one person and one module first, then a teammate, a second
  module, CODEOWNERS, and monorepo CI). The companion review-prompt link is
  **removed** — that document was deleted in Set 106 S1, so the scaffolded
  URL would 404 (a known, operator-accepted consequence; this stops it
  reaching newly scaffolded repos). Its "rename **Default** to your
  project's name" advice now says what `Dabbler: Rename Module` does and
  does not carry.

- Cold-start goldens (`test-fixtures/cold-start/{full,lightweight}/`)
  regenerated through the sanctioned `UPDATE_GOLDEN=1` path, and the bundled
  `dist/templates/` rebuilt, so template, golden, and shipped copy are
  byte-identical.

## [0.45.0] — 2026-07-14 (coordinated release — publishing Set 102's git-workflow automation)

> **Published 2026-07-14** to the VS Code Marketplace + Open VSX (tag
> `vsix-v0.45.0`, operator-authorized 2026-07-14 for a coordinated release
> before the operator's vacation),
> **superseding the live `0.42.0`** (`vsix-v0.42.0`, published 2026-07-13).
> This single 0.45.0 VSIX carries all the accumulated work whose interim
> changelog sections below (`0.43.0`, `0.44.0`) were staged but **never
> separately published** — Set 097's `Dabbler: Set Up Copilot Seat` command +
> the seat-status-revert fix (`0.43.0`), Sets 098–101's module-lifecycle
> simplification (`0.44.0`), and Set 102's git-workflow automation (this
> section). Co-released with `dabbler-ai-router 0.33.0` (tag `v0.33.0`).
>
> **The Set 102 release boundary: confirm-gated git-workflow automation.**
> The framework now runs the mechanical trunk-based git — push a session
> branch and open its PR, sync-and-clean-up after the merge, cut a release
> tag, start a hotfix, roll back — while the human keeps every judgment
> call: PR review/approval, branch-protection policy, what/when to release,
> rollback authorization. Every command previews the exact command lines it
> will run and waits for the operator's confirm (an AI agent may *invoke*
> the commands; the modal always goes to the human).
>
> **Extension-only across Set 102** — `dabbler-ai-router` accrued zero
> `ai_router/` changes in Set 102 itself; the co-released router `0.33.0`
> carries Set 096's phased-verification work.

### Added

- **(Set 102 S1) `Dabbler: Open PR for this set` — dual-host PR
  automation.** Pushes the current branch and creates the pull request via
  the host CLI (`gh pr create` on GitHub/GHE, `az repos pr create` on Azure
  DevOps — org/project/repo parsed from the remote URL, no `az devops
  configure --defaults` needed), with a templated title/body linking the
  session set; the created PR's URL is reported and opened. Confirm-gated:
  the modal lists the exact push + PR-create lines and nothing else runs.
  Refuses from the trunk, a detached HEAD, or a missing `origin`; a dirty
  tree warns (uncommitted changes won't be part of the PR) before
  proceeding. **No-CLI degradation floor:** the push still happens (pure
  git) and the host's create-a-PR web page opens with install/auth
  guidance — the operator is never stranded.
- **(Set 102 S1) `Dabbler: Finalize merged set` — post-merge
  sync-and-clean-up.** After the operator merges on the host: `git pull
  --ff-only` + `git worktree remove` + `git branch -d` + `git fetch
  --prune` as one confirm-gated action from the main checkout. Idempotent
  and safely re-runnable (an already-done step reports itself and the flow
  continues); only `session-set/*` worktrees/branches are candidates;
  `-d` never `-D` (an unmerged branch refuses rather than losing work).
  Refuses from inside a worktree, off the trunk, or on a dirty tree.
- **(Set 102 S1) Git-host detection + host-CLI preflight** (the one
  host-specific seam; everything else in the command set is pure git).
  `utils/gitHost.ts` classifies the `origin` remote across all real URL
  forms — GitHub https/ssh/scp and Azure DevOps `dev.azure.com`,
  `{org}.visualstudio.com` (incl. `DefaultCollection`), and
  `ssh.dev.azure.com` v3, with percent-decoded project/repo names — and
  reads the **configured** `remote.origin.url` so `url.insteadOf`
  transport rewrites don't change the logical host. `utils/hostCli.ts`
  probes for the CLI the detected host needs in the shapes the CLIs
  actually ship as on Windows (`gh.exe`, `az.cmd`) and never hard-fails.
  On win32, `.cmd` targets spawn through `cmd.exe /d /s /c` with
  conservatively validated arguments (the BatBadBut hardening): free text
  carrying a cmd metacharacter is refused up front with an
  operator-actionable message.
- **(Set 102 S1) Settings:** `dabblerSessionSets.gitHost` (`auto` |
  `github` | `azure-devops`) — the explicit override for hosts auto-detect
  cannot know (chiefly GHE custom domains) — plus
  `dabblerSessionSets.ghCliPath` / `dabblerSessionSets.azCliPath`
  executable-path overrides mirroring `copilotCliPath`.
- **(Set 102 S2) `Dabbler: Cut release tag` — the release gate.** Creates
  an **annotated** tag and pushes it to origin, with a mandatory,
  non-bypassable operator confirm. Live ref-format validation,
  existing-tag refusal (pushed tags are immutable by convention), and the
  tag is pinned to the resolved commit sha shown in the dialog — a branch
  moving while the modal is open cannot change what gets tagged.
- **(Set 102 S2) `Dabbler: Start hotfix from tag` / `Dabbler: Roll back to
  tag` — the recovery drills.** Hotfix branches from the deployed tag
  (never the trunk, which may hold unreleased work); rollback is
  redeploying the previous tag (`git checkout <tag>`, detached HEAD, with
  return-to-trunk guidance) — not git surgery. Both refuse a dirty tree,
  and tag listing distinguishes "repo has no tags" from "not a git
  repository" so the drills error honestly from a non-repo folder. Pure
  git, host-agnostic by construction.
- **(Set 102 S3) Automation-first tutorial re-cut.** The hello-world
  tutorial's main flow now teaches "the human approves; the framework runs
  the git," with every human-decision point called out and the per-set
  loop host-neutral across GitHub and Azure DevOps (ADO-equivalent
  callouts annotate the GitHub-worked one-time bootstrap). New **Part 0.5
  per-host setup section** (install + auth + settings + what "green" looks
  like, mirroring the in-product preflight guidance) and a new **"Git
  under the hood" appendix** with the exact raw command sequence each
  automated action runs (PR step shown for both hosts) plus what the
  automation deliberately does **not** cover. README, quick-start, and the
  scaffolded getting-started template now reference the five commands.

### Verification

- ~120 new unit tests across S1/S2 (remote-URL parse table over every
  ADO/GitHub form; CLI-absent, unknown-host, confirm-declined, and
  dirty-tree paths; mandatory-confirm non-bypassability; tag/branch-name
  validation; hotfix/rollback mechanics) + package.json command-surface
  pins. Live dogfoods: a real GitHub PR round-trip (open → merge →
  finalize, asserting the local end-state) and real-git tag/hotfix/
  rollback drills against a scratch repo with a bare remote. The Azure
  DevOps live walk is an **armed operator UAT** (needs an ADO org); the
  ADO code paths are pinned by the unit suite.

## [0.44.0] — folded into 0.45.0, 2026-07-14 (Sets 098–101 — module-lifecycle simplification)

> **The single 098–101 release-boundary VSIX.** The four-set
> module-lifecycle-simplification bundle ships together (a half-shipped
> lifecycle UX is worse than either whole): set kinds (098) → rename/delete
> writers (099) → the flattened, lifecycle-action tree (100) → the real
> `default` scaffold + docs (101). Marketplace + Open VSX publish stays an
> **operator-gated** action (push tag `vsix-v0.44.0` per the
> [CONTRIBUTING publish runbook](../../CONTRIBUTING.md#publishing); the
> workflow verifies the tag against this `package.json` version). Until
> then the registry-live extension remained `0.40.0` at authoring time (this section shipped inside the 0.45.0 VSIX on 2026-07-14). Superseded by `0.45.0`; `0.42.0`/`0.43.0`
> also queued ahead of this one.
>
> **Extension-only** — `dabbler-ai-router` stays at `0.33.0`; zero
> `ai_router/` changes accrued across Sets 098–101, so no coordinated PyPI
> bump is required.

### Added

- **(Set 098) The `kind: plan | decomposition` session-set identity.** An
  optional `spec.md` config field (raw-captured, warn-and-degrade on an
  unknown value; every pre-098 spec is unchanged), two scaffolded
  lifecycle-set templates (`module-plan-set` / `module-decomposition-set`,
  the latter prerequisite-linked to the former), and a reusable
  `scaffoldModuleLifecycleSets` writer that mints a module's
  `NNN-<slug>-plan` + `NNN-<slug>-decomposition` starter sets (renders from
  the checked-in templates; identity-based skip-existing; parse-after-write
  guarded). A quiet, presentation-only kind badge renders on set rows.
- **(Set 099) Transactional module Rename and Delete writers** (palette:
  `Dabbler: Rename Module`, `Dabbler: Delete Module`). Rename is
  all-or-nothing: it rewrites the `docs/modules.yaml` entry (format-
  preserving) and restamps `module: <old>` → `module: <new>` in every
  affected set, rolling back on any failure; it refuses a slug that
  collides with an undeclared slug already carrying stamped sets, and
  refuses while any affected set has a running session. Delete removes the
  manifest entry and, per set, leaves completed/cancelled history
  untouched, removes only unstarted clean scaffolds outright, and cancels
  any in-flight set (never hard-deletes work).
- **(Set 100) Module-row lifecycle actions** — `Open Plan`, `Add Module…`,
  `Rename Module…`, `Delete Module…` on the row strip + context menu
  (declared modules only; the pseudo `Unassigned` module keeps only
  `Open Plan` + `Assign legacy sets to module…`). `Add Module…` now also
  scaffolds the new module's two lifecycle sets.
- **(Set 101) A real `default` module on fresh Build.** `Build project
  structure` now declares a `default` module in `docs/modules.yaml` and
  scaffolds its `001-default-plan` + `002-default-decomposition` starter
  sets — the Visual Studio `Class1` pattern (a working starting point,
  rename-or-delete one action away). Gated to a genuinely fresh scaffold:
  a re-run, or a legacy repo that already has `docs/session-sets/` content,
  is left byte-for-byte untouched. The consumer-bootstrap
  `getting-started` / `start-here` docs teach the pattern; a new
  [`docs/module-reorganization.md`](../../docs/module-reorganization.md)
  guide covers rename/delete/split/merge and the optional legacy-repo
  migration recipe.

### Changed

- **(Set 100) The module subtree is flattened.** Status buckets
  (`In Progress` / `Not Started` / `Complete` / `Cancelled`) are now the
  module's **direct** children; the scaffolded decomposition set's
  blocked-until-plan signal rides its existing `prerequisites:` gate.
- **(Set 101) Onboarding docs re-cut to the shipped flow.** The scaffolded
  `getting-started.md`, the repo `quick-start.md`, the extension README,
  and the three-person Hello World tutorial teach Build → Default module +
  starter sets → run the plan set → run the decomposition set →
  rename/delete Default, with no references to retired UI.

### Removed

- **(Set 100) The Set 093 persistent `Plan` / `Session sets` child nodes**
  (and the `blocked-until-plan` module state / `deriveModuleChildren`
  plumbing) — superseding the unpublished `0.42.0` behavior — and the
  **`AI Plan` / `Import Plan` / `AI Sets` module-row strip actions**. Their
  underlying flows survive **palette-only**
  (`Dabbler: Import Project Plan`, `Dabbler: Generate Session-Set Prompt`,
  `Dabbler: Copy Module Decomposition Prompt`) for legacy repos that
  predate `kind` sets.

## [0.43.0] — folded into 0.45.0, 2026-07-14 (Set 097 — Copilot seat-status visibility + module-ownership copy)

Extension-only release: `dabbler-ai-router` stays at 0.33.0 (zero
`ai_router/` changes in this set). Publish remains **operator-gated**
(tag-driven, same runbook as 0.42.0). At authoring time the registry-live extension was `0.40.0`; `0.42.0` published 2026-07-13 and this 0.43.0 work shipped inside the 0.45.0 VSIX on 2026-07-14. Historical note: the operator published the queued 0.42.0/0.43.0
work.

### Added

- **`Dabbler: Set Up Copilot Seat` command.** Re-runs the Copilot seat
  probe and confirmation-gated `transport.profile` promotion
  (`performCopilotSeatSetup`, unchanged from Set 079) against an
  already-scaffolded workspace's existing `.venv` — reachable from the
  Command Palette regardless of whether the Getting Started form is
  still showing. Added after cross-provider verification caught that
  the persistent seat-status note's advertised recovery command (a bare
  `python -m ai_router.copilot_catalog --refresh …` invocation) never
  actually promoted the profile, and that the ONLY other path to that
  promotion — the form's Build action — is unreachable once a workspace
  has any session sets at all.

### Fixed

- **A cancelled or unconfirmed Copilot seat setup no longer silently
  reverts the Getting Started form, and the recovery path actually
  works.** Three bugs in the same defect chain, all caught before
  shipping (one operator-reported, two by this session's own
  cross-provider verification):
  - The System Status strip now shows a **persistent** note — "You
    selected the GitHub Copilot CLI seat during setup, but it is not
    confirmed yet… Re-run seat setup (no need to re-scaffold): run
    \"Dabbler: Set Up Copilot Seat\" from the Command Palette" —
    whenever the workspace's durable evidence says the operator chose
    the Copilot seat but the seat is not confirmed (cancelled,
    missing/unauthenticated CLI, fewer than 2 confirmed provider
    families, or the scaffold's install never completed). The note is
    derived from a new one-word `.dabbler/copilot-seat-status` marker
    plus the existing `transport.profile` read — never a nag on a
    workspace that never chose Copilot, and never suppressed by a form
    that has (silently or otherwise) repainted back to Full/Direct API,
    since surviving that exact repaint is the point. The marker clears
    on an explicit Direct-API rebuild, so abandoning Copilot in favor of
    the default does not revive the note forever.
  - The Getting Started form's Copilot radio no longer snaps back to
    "Direct provider API keys" the first time `router-config.yaml` is
    seeded. A profile seed's first-ever transition from *nothing on
    disk yet* to a value is now recognized as the template default
    materializing, not a newer sanctioned choice — it no longer
    overrides an explicit Copilot pick made in the interim. A
    genuinely **changed** seed (e.g. a later confirmed seat) still
    updates the radio exactly as before.
- Independent of the volatile in-form control state by design;
  `.venv`/`ai_router` transport-profile confirmation itself (Set 086) is
  unchanged — this only fixes what the operator is told, shown, and can
  actually DO while the seat isn't yet confirmed.

### Changed

- **Module-ownership copy reframed from team grouping to ownership
  exclusivity** (operator directive): a module is a unit of work for
  **one developer at a time**, not "one team per module" — the same
  developer may own several modules, but two developers should never
  work the same module concurrently, since AI-led changes land fast
  enough to make that a constant merge-conflict source. Updated at
  both shipped copy sites (the Getting Started form's Define-modules
  section, the `Copy AI decomposition prompt` command's prompt text)
  and echoed across the module-organized-projects primer (new
  merge-storm rationale in §1.2), the Hello World walkthrough, and
  both READMEs.
- **README screenshot refreshed.** `getting-started.png` shows the new
  module-ownership copy (captured against a locally built
  0.43.0-candidate build).

## [0.42.0] — 2026-07-13 (Sets 087 + 091–094 — Work Explorer module-first redesign)

> **The single 091–094 release-boundary VSIX** (verdict: no Marketplace
> publish until Sets A–D of the Work Explorer module-first redesign are all
> in — a half-migrated UX is worse than either whole). The Marketplace +
> Open VSX publish stays an **operator-gated** action (push tag
> `vsix-v0.42.0` per the [CONTRIBUTING publish runbook](../../CONTRIBUTING.md#publishing);
> the workflow verifies the tag against this `package.json` version). Until
> at authoring time the registry-live extension was `0.40.0`; this 0.42.0 was published 2026-07-13 (tag `vsix-v0.42.0`).
>
> **Supersedes the never-published `0.41.0`** (Set 086, below): `0.41.0` was
> prepared but never tagged/published, so a `0.40.0 → 0.42.0` upgrade also
> delivers the Set-086 diagnostics/verdict-legibility changes documented
> under `0.41.0`. Extension-only — no coordinated `dabbler-ai-router` bump
> is required (the module-first redesign adds no new router dependency; the
> router's own 088–090 work is a separate, independently-gated release).
>
> **Pre-publish note — teaching doc resolved by Set 095; screenshot still
> pending:** the scaffolded `getting-started.md` teaching doc is re-cut
> for the two-section form + modules UX (see Changed below), so
> newly-scaffolded repos get an accurate onboarding doc. Still open for
> the operator before (or shortly after) publish: `media/getting-started.png`
> shows the pre-redesign three-step form while the README captions it as
> the two-section form — retake that screenshot in a live VS Code window
> (the hero `session-set-explorer-and-spec.png` was already retaken in
> Set 092).

### Added

- **(Set 087) Module-organized projects — the `docs/modules.yaml` manifest
  + Work Explorer module grouping.** A tolerant manifest reader
  (`slug`/`title`/`codeRoots`/`planPath`/`touches`), fail-loud global
  session-set-name uniqueness, the "New Module" scaffold + module-target
  picker the authoring flows share, and an Explorer tier that groups
  session sets by module (module → status buckets → rows), with CODEOWNERS
  + monorepo-CI ownership templates.
- **(Set 091) Empty-manifest validity + the always-present canonical
  template.** `modules: []` and a bare `modules:` now read as a VALID empty
  manifest; the appender grows either empty form into its first block-style
  entry; `MODULES_YAML_TEMPLATE` (header comments + commented examples +
  `modules: []`) is the canonical scaffold. Pseudo-module semantics
  (`Default`/`Unassigned`), undeclared-slug fallback groups, and the legacy
  root-plan mapping ship the Q8 compat matrix
  ([`docs/planning/work-explorer-compat-matrix.md`](../../docs/planning/work-explorer-compat-matrix.md)).
- **(Set 093) Persistent per-module `Plan` / `Session sets` child nodes**
  (state-bearing: present/missing, blocked-until-plan/empty/bucketed) and
  the **module-row action strip / context menu** (AI plan, import plan,
  open plan, AI sets, and the `Unassigned`-only "Assign legacy sets to
  module…" atomic stamp flow).
- **(Set 094) Create-on-demand `docs/modules.yaml` + the two-section
  Getting Started form.** The form shrinks to **Build project structure**
  + **Define modules (optional)**; `docs/modules.yaml` is created from the
  canonical template on **explicit user actions only** (never on
  activation — adjudication A) across five call sites (scaffold, the form's
  and toolbar's **Open modules.yaml**, **Add module**, and the D6 copy).
  New Work Explorer toolbar **Open modules.yaml** button
  (`dabbler.openModulesManifest`).
- **(Set 094 S2) The D6 module-decomposition copy-prompt command**
  (`dabbler.copyModuleDecompositionPrompt`, plus a **Copy AI decomposition
  prompt** button in the Define-modules section) — a pointer-style prompt
  that has an AI agent decompose the project into modules and fill in
  `docs/modules.yaml`; it is the fourth ensure-write site and is referenced
  from the manifest header comment.
- **(Set 094 S2) `dabbler.generateParallelSessionSetPrompt`** — the
  advanced Command-Palette escape hatch that re-enables the parallel-sets
  decomposition guidance for the narrow multiple-branches-in-one-module
  case (see Changed).

### Changed

- **(Set 092) Single-dialect renderer + the "Work Explorer" rename.** The
  host/webview render through one module-aware dialect
  (`computeVisibleModules` / `buildVisibleModulePayloads`); the sole
  pseudo-module auto-expands and is de-emphasized; a **System Status /
  diagnostics strip** surfaces provider-key/Python/workspace-init faults
  and `modules.yaml` validation warnings (last-known-good render; never
  auto-overwrites an invalid manifest). The tree view's display label is
  now **Work Explorer** (the contributed view id is unchanged).
- **(Set 094 S2) Parallel-session-sets UI shelved (reversible).** The
  "Create parallel session sets where possible" form checkbox and its
  primary-path prompt guidance are removed; the `prerequisites:` ordering
  machinery and the worktree tooling are untouched (the parallel guidance
  survives only behind the new `dabbler.generateParallelSessionSetPrompt`
  escape hatch).
- **(Set 094) Getting Started completion model re-derived** to the single
  `structureBuilt` flag; the orphaned `planPresent`/`sessionSetsPresent`
  flags and the retired plan / session-set / New-module form actions left
  the form (Set 093's per-module row actions + the Command Palette own them
  now).
- **(Set 095) Getting Started teaching doc re-cut for the module-first
  UX.** The scaffolded `getting-started.md` (from
  `getting-started.md.template`) now teaches the shipped flow: the
  two-section form, the new **Define Modules (Optional)** step
  (`Open modules.yaml` / `Copy AI decomposition prompt`), the
  palette-first creation of the first plan + set (the form is replaced by
  the tree once the first set exists), the per-module row actions, and
  the left-click starter line (parallel guidance re-homed to the advanced
  palette command). Cold-start goldens + bundled `dist/templates`
  regenerated. Ships with the new team tutorials the READMEs and
  quick-start now link:
  [`docs/tutorials/module-team-hello-world.md`](../../docs/tutorials/module-team-hello-world.md)
  (the three-person Hello World walkthrough) and its
  [module workflow review prompt](../../docs/tutorials/module-team-hello-world-review-prompt.md).

### Rollback

- Install `0.40.0` (confirmed live on the VS Code Marketplace, published
  2026-07-07): `code --install-extension
  DarndestDabbler.dabbler-ai-orchestration@0.40.0`. `0.40.0` predates the
  module-first redesign — the Work Explorer renders the pre-087 flat
  session-set list; no state or config migration is involved (the
  `docs/modules.yaml` manifest is simply ignored by the older renderer).

## [0.41.0] — Unreleased, superseded by 0.42.0 (Set 086 — Copilot-seat verdict legibility + setup-checklist onboarding)

> Prepared in Set 086 (S2) but **never tagged or published standalone** —
> **superseded by `0.42.0` above**, which is the VSIX that actually ships
> these changes to the Marketplace. Left here as the record of the Set-086
> work folded into that release. Accompanies `dabbler-ai-router 0.31.0`.

### Added

- **(Set 086 S2) Verdict-legibility guardrail in the Session Set
  Explorer.** A persisted `verificationVerdict` the reader does not
  recognize — e.g. the confabulated `manual-override-development` the
  Set-086 root-cause incident wrote — is now **flagged as unrecognized**
  in the verdict hover tooltip instead of being rendered verbatim as if
  it were a clean verdict. New pure predicate
  `tierLegibility.isRecognizedVerdictToken` (prefix-lenient reader
  vocabulary — `VERIFIED` / `ISSUES_FOUND` / `WAIVED` — mirroring the
  strict router-side writer allowlist); `verdictFractionTooltip` uses it.

### Changed

- **(Set 086 S2) Onboarding copy links the Copilot-seat setup
  checklist.** The Getting Started teaching doc
  (`getting-started.md.template`, both the step-1 Copilot-seat paragraph
  and the missing-CLI troubleshooting), the cold-start operative doc
  (`start-here.md.template`), the form's missing-CLI warning
  (`gettingStartedHtml.js`), and the root `README.md` now point at
  `docs/copilot-seat-setup-checklist.md` (install → tenant login →
  auth-preflight), making explicit that an unauthenticated seat is
  blocked at session start rather than silently faking verification.
  Cold-start goldens + bundled `dist/templates` regenerated.

## [0.40.0] — 2026-07-07 (Set 085 — scaffold bundle points sessions at the session constitution)

> Template-bundle-only release accompanying `dabbler-ai-router 0.30.0`
> (the preload manifest + ratcheting ceiling gate). No extension code
> changes.

### Changed

- **(Set 085 S2) The scaffolded consumer-bootstrap bundle teaches the
  slimmed per-session reading contract.** `engine-file.shared-body.md`
  and `start-here.md.template` (and their shipped `dist/templates`
  copies) now link the **session constitution**
  (`docs/session-constitution.md` in the orchestration repo) as the
  happy-path operating doc, and mark the full workflow doc as an
  **on-demand** reference for rare branches instead of required
  reading.

### Rollback

- Install `0.39.0` (confirmed live on the VS Code Marketplace,
  published 2026-07-07): `code --install-extension
  DarndestDabbler.dabbler-ai-orchestration@0.39.0`. Scaffolds produced
  by 0.39.0 simply lack the constitution link; no state or config
  migration is involved.

## [0.39.0] — 2026-07-07 (Sets 083 + 084 — mandatory verification in the scaffold bundle; identity, exclusion, stamped evidence, close backstop taught in the shipped docs)

> The extension ships the consumer-bootstrap template bundle in the VSIX.
> This minor bundles the Set 083 scaffold changes (which never shipped on
> their own) with the Set 084 template + doc updates.

### Changed

- **(Set 083) Scaffolded `start-here.md` teaches mandatory verification with
  no skip branch.** Step 5 is now `python -m ai_router.verify_session` on
  every Full-tier session (the routed-gate step and its "if SKIP, record the
  null-verdict skip" instruction are gone — the Set 068 SKIP path is
  retired by operator decision after the 2026-07-06 UAT incident); Step 6
  closes via `close_session`, and the text states the close gate refuses an
  unverified Full-tier close. The engine bootstrap tails
  (`AGENTS.md`/`GEMINI.md`) now say cross-provider verification is
  mandatory before every close; `getting-started.md` no longer conditions
  verification on the routed gate. No "automatic" claims about Full
  verification anywhere in the bundle. Cold-start goldens regenerated for
  both tiers. Requires `dabbler-ai-router` >= 0.29.0 in consumer venvs for
  the matching CLI + close-gate behavior.
- **(Set 084) The shipped bundle teaches identity-from-model, dynamic
  exclusion, and the close backstop.** The scaffolded `start-here.md` now
  notes that a Copilot seat must pass `--model` at `start_session` (the
  seat's identity is the underlying model, not the label), that the verifier
  is chosen by excluding the orchestrator's effective provider with a hard
  `verification_unavailable` blocked state, and that a close reached
  unverified triggers the **close backstop** (`close_session` runs the
  verification itself). `AGENTS.md`'s Copilot guidance names the `--model`
  requirement for both Mode-B verification and the `copilot-cli` Full-tier
  profile; `getting-started.md` notes the per-session `--model` on a Copilot
  seat. Cold-start goldens and the bundled dist templates regenerated.

## [0.38.0] — 2026-07-06 (Set 082 — omit verificationMode from Full-tier scaffolds)

Extension-only release: `dabbler-ai-router` stays at 0.28.0 (zero
`ai_router/` changes in this set).

### Changed

- **Full-tier scaffolds omit `verificationMode` entirely — field and
  marker.** The field is Lightweight-only (Set 057) and the mode
  machinery is inert on Full, yet a fresh Full scaffold carried
  `verificationMode: out-of-band-or-none` in the session-set prompt's
  worked example and a `.dabbler/verification-mode` marker claiming the
  same — phantom "choices" no Full surface ever made or reads. A live
  operator Copilot session read a fresh Full scaffold back as
  "tier: full, verificationMode: out-of-band-or-none" — the exact wrong
  message, since Full verification is governed by the routed-gate /
  `verify_session` path rather than a Lightweight mode choice. Per the
  simplicity-first principle the fix
  is omission, not a sentinel: omission is already schema-legal
  (`docs/spec-md-schema.md` lists the field as optional with a
  documented default, and every reader applies absence-means-default).
  - `spec.md.template`'s fixed `verificationMode:` line became the
    whole-line `{{VERIFICATION_MODE_LINE}}` token: the writer renders
    the full pre-082 line (comment included) on `lightweight` and the
    empty string on `full`, with no blank-line residue.
  - `scaffoldConsumerRepo` writes the `.dabbler/verification-mode`
    marker on Lightweight only. On Full the marker is **neither written
    nor deleted** — a prior Lightweight pick survives a tier round-trip
    untouched (the Set 081 "hiding never clears" posture; the marker
    stays a write-through cache of the latest *sanctioned* choice).
    `.dabbler/tier` stays unconditional (tier-agnostic by design).
  - `buildSessionGenPrompt`'s hard-requirements prose is rescoped:
    `lightweight` sets declare `verificationMode`; `full` sets OMIT it.
    The Full worked example renders no `verificationMode:` line (shared
    `renderSpec` writer, so the prompt cannot drift from scaffold
    output).
  - Lightweight output is byte-identical to 0.37.0 (golden-snapshot
    tripwire); the Full cold-start golden regenerated without the line.
  Per-set UAT walked 2026-07-06: one REAL cold-start Build per tier
  from fresh empty folders (L-079-3) plus a Full-over-Lightweight
  re-Build asserting marker preservation — all items PASS.

## [0.37.0] — 2026-07-05 (Set 081 — budget input scoped to the Direct-API sub-choice)

Extension-only release: `dabbler-ai-router` stays at 0.28.0 (zero
`ai_router/` changes in this set).

### Changed

- **The Full-tier verification-budget block is scoped to the "Direct
  provider API keys" sub-option.** The budget label, input, help text,
  $0 zero-rule radio pair, and validation element now render as an
  indented child of the Direct-API option row inside the "Provider
  access (how routed calls run)" group — present only while the Full
  tier AND that sub-option are selected. With "GitHub Copilot CLI seat"
  selected the block is omitted from the DOM entirely (the form's
  existing conditional pattern — hiding never clears state), because
  the budget governs metered provider-API verification spend, which the
  `copilot-cli` seat profile excludes by design (seat billing is not
  locally meterable; see `docs/concepts/tier-model.md`). Requested by
  the operator during the Set 080 UAT walk. Wording (label, help,
  placeholder, $0 copy), the `budget.yaml` schema, the zero-rule
  semantics, and the Lightweight tier are all unchanged; a typed budget
  value survives sub-choice flips and window reloads.
- **Build is honest about the scoping.** A Full + Copilot-seat Build
  never validates the (absent) budget input and writes **no**
  `ai_router/budget.yaml` — absence is a documented, supported state
  with compat defaults (`docs/budget-yaml-schema.md`), keeping a later
  flip back to the api profile clean (the operator authors a budget
  then, informed by real usage). The budget rider is dropped at both
  defense lines (action handler and the scaffold caller;
  `writeBudgetYaml` itself is unchanged). The Direct-API Build path is
  byte-identical to 0.36.0: validate, write `budget.yaml` no-clobber,
  report the outcome in the completion notification.
- **Each sub-choice group now closes with a bottom rule** (UAT-walk
  feedback in this set): the same light `--vscode-panel-border` line
  that separates option rows also separates the group from the "Build
  project structure" button below it, so the button no longer reads as
  belonging to the last option row. Applies to both groups (Full's
  provider access, Lightweight's verification mode).
- **README screenshot refreshed.** `getting-started.png` shows the
  budget block nested under the Direct-API row with the new group
  divider (operator-captured against a locally built 0.37.0-candidate
  VSIX).

## [0.36.0] — 2026-07-05 (Set 080 — Getting Started sub-choice legibility)

Extension-only release: `dabbler-ai-router` stays at 0.28.0 (zero
`ai_router/` changes in this set). Presentation-only — no wording, radio
value, schema, or persistence change anywhere in the set.

### Changed

- **Both Getting Started sub-choice groups render as separated rows.**
  The Full tier's "Provider access (how routed calls run)" pair and the
  Lightweight tier's "Verification (per session set)" pair now render
  each option as a table-like row — radio button | short bold option
  name | description — with the three parts aligned as columns across
  rows and a light theme-variable rule (`--vscode-panel-border`)
  separating adjacent rows. Requested by the operator during the Set
  079 UAT walk ("it isn't super-easy to see where the first option ends
  and the second option begins") and attested legible by the same
  operator in this set's UAT walk. The existing copy constants are
  split at their first em-dash for presentation only — wording
  (including each "(default)" marker's position), radio names/values,
  `data-gs-*` block attributes, warning placement/visibility, and the
  seed/dirty/reload persistence contract are all byte-identical to
  0.35.0, and the whole row is one clickable label.
- **README screenshot refreshed.** `getting-started.png` now shows the
  current form — including the Full-tier "Provider access" group, which
  postdates the previous capture — with the new row layout (operator-
  captured against a locally built 0.36.0-candidate VSIX).

## [0.35.0] — 2026-07-05 (Set 079 — Copilot seat-profile onboarding and verification-mode copy)

Extension-only release: `dabbler-ai-router` stays at 0.28.0 (zero
`ai_router/` changes in this set — this UI reads Set 078's CLI surface,
never modifies it).

### Added

- **Guided Full-tier Copilot seat-profile onboarding.** Picking **Full**
  in the Getting Started form now surfaces a "Provider access (how
  routed calls run)" sub-choice: **direct provider API keys** (the
  unchanged default) or a **GitHub Copilot CLI seat** (Set 078's
  `transport.profile: copilot-cli` — no `DABBLER_*` keys needed). The
  pick persists across window reloads with the same seed/dirty
  precedence as the tier and verification-mode radios, and a step-1
  warning (mirroring the Python one) appears when the Copilot option is
  selected but no `copilot` CLI resolves (explicit
  `dabblerSessionSets.copilotCliPath` setting first, then PATH — an
  explicitly configured path decides alone).
- **Build wiring that tells the truth.** With the Copilot option
  selected, Build runs the standard scaffold first and only on success
  invokes the seat's catalog refresh with the scaffolded `.venv`'s own
  interpreter (auto-derived seat id/label — zero typing), inside a
  cancellable progress notification with a host-teardown disposal
  handler. The wrapper parses the refresh's actual confirmed-provider
  result — never the exit code — and renders
  `transport.profile: copilot-cli` into `router-config.yaml` as an
  anchored field replacement (never an append) only when the seat
  confirms ≥2 distinct provider families. Cancel kills the child
  process tree and restores the lockfile's pre-run state.
- **Honest failure UX on every branch.** Every seat-setup failure lands
  in one of two honest states, keyed on the same `DABBLER_*` presence
  probe the key warning uses: with no keys, the message says plainly the
  router is **not yet functional** (plus reason-specific guidance and a
  copy-runnable re-run command — no re-scaffold needed); with keys
  present, `api` is affirmed as a genuinely working fallback. An
  enterprise-locked seat exposing a single provider family gets the
  specific "re-running will not change the result" guidance.

### Changed

- **Simplified Lightweight verification-mode copy.** The two radio
  descriptions are now plain language: "Manual review (default) — paste
  a review prompt into a second AI assistant yourself and record what
  it says." and "Separate verification sessions — a dedicated session
  on a different AI engine or provider reviews the work before the set
  can close." Copy only — radio values, schema fields, and gate logic
  are untouched. Both READMEs' paraphrases updated in the same pass.
- **Docs present the guided flow as the primary seat-profile path.**
  `docs/concepts/tier-model.md` and the bundled getting-started doc now
  document the in-form setup first, manual `router-config.yaml` editing
  as the fallback — carrying forward, verbatim in spirit, the Set 078
  honesty note: evidence remains a **single personal seat** (Set 079's
  dogfood used the same seat); multi-seat / enterprise-seat model
  availability is **not** validated by this set.

### Fixed

- **Fresh scaffolds got no `ai_router/router-config.yaml` on Windows —
  found by this set's own UAT walk 4.** The PyPI install's config-seed
  one-liner printed the bundled `router-config.yaml` through the child
  Python's **text-mode stdout**, which defaults to `cp1252` on Windows
  (pre-3.15 Python); the bundled config contains characters `cp1252`
  cannot encode (e.g. `U+2192` in comments), so the one-liner crashed
  with `UnicodeEncodeError`, the fail-open seed path silently skipped,
  and every fresh scaffold was left with no workspace config — which the
  Copilot seat setup then surfaced as its (correct, honest)
  `config-write-failed` message. Pre-existing defect (any fresh Windows
  scaffold since the bundled config gained non-ASCII characters), same
  `cp1252` bug class as Set 078's CLI-transport decode fix, now on the
  encode side. The one-liner now emits **raw bytes**
  (`sys.stdout.buffer.write(p.read_bytes())` — the spawner already
  decodes UTF-8), a failed seed is **named in the install message**
  instead of staying silent, and both behaviors are pinned by new
  Layer-2 tests. Verified against the real published 0.28.0 wheel on a
  `cp1252` host: the old form crashes, the fixed form emits the full
  config with the `transport:` anchor intact.

### Evidence limits (recorded, not hidden)

- The POSIX process-tree kill on cancel is unit-pinned but has not been
  exercised against a live POSIX process tree (dogfood host: Windows).
- The seat-setup config write is atomic against process crash; it makes
  no power-loss durability claim.

## [0.34.0] — 2026-07-03 (Set 077 — lightweight-tier UX and Copilot hardening)

### Added

- **Three-way setup choice for tier and verification mode.** The Getting
  Started form's tier step now offers Full, Lightweight + dedicated
  verification sessions, and Lightweight + out-of-band/none. The choice
  maps onto existing schema fields only (`tier` + `verificationMode`), is
  persisted in durable `.dabbler/tier` and `.dabbler/verification-mode`
  markers written by the scaffold path, and threads through the generated
  decomposition prompt so generated specs actually declare it.
- **Python prerequisite check at setup.** The form probes for a resolvable
  Python interpreter (the D6-probe pattern) and shows a prominent step-1
  warning with install guidance when none is found; the Build action runs a
  pre-flight interpreter check **before any durable write**, so a missing
  interpreter fails with the friendly explainer instead of a
  `spawn python ENOENT` buried in a warning summary — and leaves no setup
  artifacts behind.
- **Canonical cross-provider verification instructions in every workspace.**
  The engine-facing `docs/dabbler/cross-provider-verification.md` (review
  stance, verdict grammar incl. `WAIVED`, the required output artifact, and
  the Copilot-locked second-chat/model-picker recipe) is ensure-written
  idempotently before any pointer prompt is emitted, so existing consumer
  repos get it on first use after upgrading — no re-bootstrap.

### Changed

- **The Evaluate prompts now complete themselves.** The spec / session / set
  review prompts open with a pointer to the canonical verification doc and
  close with the one non-negotiable instruction: the reviewing engine itself
  writes the verdict to `external-verification.md` (path spelled out, with a
  missing-doc fallback line). `openExternalVerificationDoc` seeds a
  templated header (set, date, round, verdict-pending) instead of an empty
  file.
- **Start Next Session auto-routes in owed states.** When a Mode-B set
  derives to awaiting-verification / awaiting-remediation, the row's copy
  action yields the verification kickoff or remediation handoff prompt
  (pointer-style) instead of a work-session prompt `start_session` would
  refuse; the row description says `verification owed` / `remediation owed`
  in words. Typed prompts carry the required `dabbler-ai-router >= 0.27.0`
  version line so a mixed-version workspace fails loud, not silently.
- **The Explorer reads the durable verification-mode record.** Mode
  derivation prefers the activity-log `verification_mode` /
  `verification_mode_change` record over the spec seed (the same precedence
  the Python close gate uses), so a blessed A→B transition whose
  seed-alignment failed no longer leaves the UI contradicting the gate.
- **The auto-opened getting-started doc is tier-aware.** A Lightweight
  operator is no longer greeted with Full-first content — the doc leads
  with the durable tier choice.

### Fixed

- **The Getting Started tier leak.** The form state (tier, budget,
  zeroMethod) now survives webview teardown via `setState()`/`getState()`,
  so hiding, re-expanding, or reloading never re-checks the Full radio or
  re-shows the Full-tier warning over a Lightweight pick; the operator's
  choice persists as the durable `.dabbler/tier` marker; every downstream
  consumer (decomposition prompt, form reload, summary copy) reads
  marker-first; `switchTier` write-throughs the marker; and a marker-vs-spec
  mismatch surfaces as a tree advisory. `buildSessionGenPrompt` no longer
  falls back to `"full"` or invites a fabricated "per the operator's
  selection" rationale.
- **`asTier` fails loud on unknown values** (case-insensitive) instead of
  silently narrowing to `"full"`.
- **Explorer progress text no longer contradicts the fraction.**
  `progressText` carries the same `+` suffix as the rendered `N/M+`
  fraction on sets with appended typed sessions.

> **Rollback:** if a hotfix-grade defect surfaces during the
> mission-critical week, pin back to the coordinated pair — extension
> `0.33.1` + `dabbler-ai-router==0.26.2` (both remain published).

## [0.33.1] — 2026-06-20 (Set 074 follow-up — provider env vars + forced router refresh)

### Changed

- Marketplace patch for the Set 074 provider API-key env-var rename. The
  extension-side Full-tier key detection, warning copy, troubleshooting output,
  consumer-bootstrap templates, and README now use `DABBLER_ANTHROPIC_API_KEY`,
  `DABBLER_GEMINI_API_KEY`, and `DABBLER_OPENAI_API_KEY`, and clarify that the
  values are the normal provider-issued Anthropic, Google, and OpenAI keys.
- **`Dabbler: Update ai-router` now force-refreshes PyPI installs.** PyPI-backed
  updates run `pip install --upgrade --force-reinstall --no-cache-dir
  dabbler-ai-router`, so the command pulls the newly published Python source
  files instead of accepting an already-satisfied or cached install. The GitHub
  fallback path already re-pulls and recopies the sparse checkout.

## [0.33.0] — 2026-06-14 (Set 064 — guidance-lifecycle scaffold templates)

> **Release note:** `0.32.0` (Set 063) was version-bumped but never tag-pushed
> to the Marketplace; its last published predecessor is `0.31.0`. This `0.33.0`
> release therefore carries **both** Set 063 (the Getting Started budget step,
> below) and Set 064's template-bundle additions, in one publish through the
> green-Test gate.

### Added (Set 064 D7 — consumer-bootstrap guidance starters)

- **The consumer-bootstrap template bundle now ships the guidance-lifecycle
  starters.** Three new metadata-aware templates —
  `lessons-learned.md.template` (the always-loaded active tier, carrying the
  per-lesson metadata-trailer convention), `project-guidance.md.template`
  (ceiling-aware Principles/Conventions skeleton), and
  `lessons-archive.md.template` (the never-auto-loaded archive tier, seeded
  empty) — are rendered into `docs/planning/` by both the full session-set
  scaffold (`renderConsumerBootstrap`) and the structure-only "Build project
  structure" path (`renderStructureBootstrap`). They consume only
  `{{REPO_NAME}}` and link the canonical `docs/guidance-lifecycle.md` via a
  GitHub URL. The scaffold's skip-existing guard means an existing repo's
  accumulated guidance is never clobbered on a re-run. esbuild copies the new
  templates into `dist/templates/consumer-bootstrap`; the cold-start golden
  snapshot fixtures (`test-fixtures/cold-start/{full,lightweight}`) are
  regenerated to include them.

## [0.32.0] — 2026-06-12 (Set 063 — Getting Started budget step + adoption-bootstrap retirement)

### Added

- **Budget / NTE step in the Getting Started form (Full tier only).**
  The Build-project-structure step now requires a verification budget:
  a numeric dollar amount ≥ 0 with inline validation that blocks Build
  until valid. Entering `$0` reveals a required choice — "Check in
  another engine" (`manual-via-other-engine`) or "Skip verification"
  (`skipped`) — with no silent default, matching the workflow doc's
  operator-picks zero-budget contract. At scaffold time the form
  writes `ai_router/budget.yaml` in the post-migration contract shape
  (`threshold_usd`, `scope: per-project`, derived `mode`,
  `verification_method`, explicit `verification_nte_usd`, `set_at`,
  `set_by: getting-started-form`, `warn_at_percent: 80`) and never
  clobbers an existing file. The host boundary fails closed: a Full
  build-structure request whose budget rider does not narrow is
  rejected rather than scaffolded budgetless. The Lightweight tier
  omits the step from the DOM entirely and never writes the file.
  Canonical contract home: `docs/budget-yaml-schema.md` (new).

### Removed

- **The conversational adoption-bootstrap path.** The
  `Dabbler: Copy adoption bootstrap prompt` command (palette-only
  since Set 060 made its welcome button unreachable), the dead
  `viewsWelcome` contribution, the entire pre-Set-060 welcome-HTML
  pipe (host loader/renderer, snapshot protocol field, webview
  fallback branch, `.welcome` CSS), and the now-consumerless
  `dabblerSessionSets.scanState` context key (the ScanState manager
  and the webview `scanState` messages stay). `gettingStarted` is now
  **required** on the snapshot payload, closing the type-level path
  that could have silently revived the welcome fallback. The remote
  doc `docs/adoption-bootstrap.md` stays online as a URL-stable
  deprecation stub, so the prompt copied by ≤ 0.31.0 clients keeps
  resolving to useful instructions.

## [0.31.0] — 2026-06-12 (Cost Dashboard legibility + README tier framing)

### Changed

- Marketplace README: the two-tier model now leads the page as an
  explicit cost/attention tradeoff (Full = more automation, metered
  spend, several projects in parallel while you do other work;
  Lightweight = $0 API spend, more hands-on, more constrained
  multitasking), with a comparison table, per-set tier declaration,
  and the Switch Tier… path. Previously the tier model first appeared
  mid-way through the Get-started steps.

### Fixed

- Cost Dashboard: the per-set table keyed rows on the raw `session_set`
  value from the metrics log, which exists in four historical shapes
  (bare slug, `docs/session-sets/<slug>`, absolute Windows path in
  either drive casing, null). One set's spend fragmented across up to
  three rows, and the absolute-path rows rendered as unreadable machine
  paths — burying every recent set ("the dashboard stops at Set 036").
  `session_set` is now normalized to the bare session-set folder name
  at parse time, merging the shapes into one row per set; null entries
  read "(no session set)". The CSV export sees the normalized names
  too, so machine-specific absolute paths can no longer leak into
  `ai_router/cost-export.csv`.

### Internal

- The Layer-3 Playwright rendering suite was repaired end-to-end
  (8 rotted specs across five families + a Linux-only Electron-launch
  env bug) and the repo's `Test` workflow reached its first-ever green
  run; a green Test run for the tagged commit is now a hard release
  prerequisite for this extension's publishes.

## [0.30.0] — 2026-06-12 (Sets 061 + 062 — Explorer UX polish + Lightweight verification affordance)

One combined release: Set 061's Explorer changes shipped unreleased
(its release session was deferred into Set 062 by operator direction),
so this version carries both sets, gated on one combined operator UAT
against the new fixture workspace.

### Added (Set 061 — Explorer UX polish)

- **`N/M+` session fraction** on Lightweight `dedicated-sessions` sets
  whose ledger has no completed `type: verification` session — the `+`
  says verification/remediation sessions are appended when the work
  sessions complete, so the count can still grow. Tooltip explains it;
  the fraction returns to an honest `N/M` once a typed session lands.
- **`lw` tier marker** on Lightweight rows (quiet, help cursor,
  tooltip: router-off; verification per the set's `verificationMode`).
- **Blocked chain marker (⛓︎)** replaces the all-caps
  `[BLOCKED BY PREREQS]` description badge; its tooltip names each
  unsatisfied prerequisite and its current state (unknown slugs say
  "unknown set — check the slug" and keep the row blocked).
- **`Switch Tier…` row action** on not-started sets: byte-preserving
  `tier:` scalar rewrite with same-tier detection, malformed-scalar
  repair, and inform-only Full-tier guardrails (missing provider key /
  missing `ai_router/router-config.yaml` warn but never block).

### Added (Set 062 — Lightweight verification affordance)

- **Verification-posture markers**: `v?` on completed Mode-A
  (`out-of-band-or-none`) sets with no `external-verification.md` and
  no typed verification session; `v+` on Mode-B (`dedicated-sessions`)
  sets whose work sessions are all complete while verification is
  still owed or in flight. Marker click opens the row context menu —
  it never mutates state. Verified and note-bearing sets stay quiet
  (no positive badge); the persisted verdict surfaces in the fraction
  tooltip ("Verification: VERIFIED (session N)").
- **`Verification Kickoff` copy action** on eligible Mode-B rows: a
  pointer-style prompt handing the Set 057 typed
  verification/remediation flow to a *different* AI engine
  (`start_session --type verification`, remediation chaining via
  `--handoff`) — references docs and commands, embeds no content that
  can go stale.
- **`Set Up Dedicated Verification…` row action** (Mode A → Mode B),
  phased by set state: on not-started sets a confirmed,
  byte-preserving `verificationMode:` seed rewrite (both directions
  legal while no activity-log history exists); on completed sets a
  recorded transition through the new `ai_router` blessed writer
  (`change_verification_mode`) — only on writer success does the spec
  seed align and the kickoff prompt land on the clipboard; failures
  inform and change nothing. In-flight sets are excluded; B→A is
  never offered once any activity-log record exists.
- **`Open External Verification Note`** offered on `v?` rows — the
  sanctioned out-of-band record; creating the note clears the marker.
- **UAT fixture workspace**: a committed hello-world fixture matrix
  (`test-fixtures/uat-matrix/`) covering every marker/action state in
  Sets 061 + 062, with `npm run make-uat-workspace` generating a
  disposable copy outside the repo. The generated `.code-workspace`
  pins `dabblerSessionSets.pythonPath` to the checkout's `.venv` so
  python-backed row actions work with zero setup.

### Changed

- Marketplace README: new Session Set Explorer + Getting Started
  screenshots; feature list updated for the 061/062 row actions and
  markers.

## [0.29.0] — 2026-06-11 (Set 060 — Getting Started redesign)

Replaces the prompt-chain onboarding with a dual-mode Getting Started flow in
the Session Set Explorer and ships the held 0.28.1 activation fixes from
Set 059.

### Added

- A stateful three-step Getting Started form inside the Session Set Explorer
  for empty workspaces: build project structure, import/copy a project plan,
  and copy the session-set decomposition prompt.
- A static editor-side Getting Started instructions document that opens
  alongside the form and carries the SVG-approved onboarding copy.

### Changed

- The Session Set Explorer now has three startup states: a no-folder CTA when
  no workspace is open, the Getting Started form when a folder has no session
  sets, and the normal session-set list once a set exists.
- Build project structure reuses the no-title-prompt scaffold path in the open
  folder, so the old first-session-set title prompt is gone from the primary
  onboarding flow.
- Full-tier setup warns inline when no provider API key is visible at launch
  and tells the operator to reload after setting one; Lightweight shows no such
  warning.
- The parallel-session checkbox now surfaces the git-worktree disclosure in
  place, and `dabbler.getStarted` routes to the new form + instructions rather
  than the retired wizard path.
- `dabbler.setupNewProject` converges on the same no-prompt structure-only
  scaffold the form drives (tier QuickPick only); the retired
  title/purpose/session-count prompts, git-init confirmation modal, and
  worktree opt-in modal are gone, and the Set 021 wizard panel
  (`webview/wizard.html`) is removed.
- The copied session-set decomposition prompt now **references** the plan at
  `docs/planning/project-plan.md` instead of inlining its full text (operator
  UAT feedback — the inlined plan made the prompt hard to read; the audience
  is a path-aware assistant opened in the workspace).
- The Getting Started form's tier radio now rides the Build session sets
  action, so the copied decomposition prompt's worked exemplars and guidance
  steer the planner to the operator's selected tier.

### Fixed

- Carries forward Set 059's no-folder activation fix and tier-selection
  plumbing fix, which were never released as a standalone 0.28.1 publish.

## [0.28.1] — 2026-06-09 (Set 059 — Extension activation & scaffold fix)

> **Not released standalone.** This version number was never tag-pushed; the
> fix below is merged on `master` and ships inside **0.29.0** (Set 060 — Getting
> Started redesign), because operator UAT redirected the scaffolder UX into that
> redesign. Kept here as the record of what landed.

Fixes two operator-found defects in 0.28.0's new consumer-bootstrap flow,
both in the VS Code activation/wiring layer the Set 058 tests (run against a
`vscode-stub`) did not exercise. Users who open VS Code **with** a folder were
unaffected; the breakage was confined to the fresh-window / no-folder path.

### Fixed

- **No-folder activation.** `activate()` returned early when no workspace folder
  was open, leaving the Session Sets webview view provider AND every command
  unregistered — so the view hung and `dabbler.setupNewProject` /
  `dabbler.getStarted` silently did nothing, in exactly the fresh-window case
  those commands exist for. Activation now registers the view provider and all
  commands unconditionally; the folder-dependent runtime (watchers, context
  keys, the poll) stays gated and re-initializes on folder-add, and the view
  renders its welcome CTA instead of hanging.
- **Wizard tier dead-end.** The Get Started wizard's "Set up a new project"
  button now carries the tier you selected into `dabbler.setupNewProject`, so it
  no longer re-prompts for tier (the double prompt) and no longer dead-ends.

### Tests

- Added a no-folder activation regression test (drives the real `activate()`
  with no folder and asserts the view provider + bootstrap commands register)
  and a tier-narrowing unit test — the coverage that would have caught these.

## [0.28.0] — 2026-06-09 (Set 058 — Tier-model clarity & consumer-repo bootstrap)

Makes every repo-creation path emit correct, uniform, tier-aware scaffolding
and reconciles the consumer-bootstrap surfaces to the code-verified tier model
(**Lightweight is router-off, not Python-off; `tier:` is the single switch**).

### Added

- A shared template writer (`src/utils/consumerBootstrap.ts`) that renders the
  canonical `spec.md` (schemaVersion 4, `NNN-` slug, required `tier` +
  `verificationMode`), the three engine files (`CLAUDE.md` / `AGENTS.md` /
  `GEMINI.md` — one shared body + a per-engine tail), and the generated
  `docs/dabbler/start-here.md` cold-start operative doc from one durable
  template bundle. The Get Started wizard, `dabbler.setupNewProject`
  (`gitScaffold`), and `dabbler.generateSessionSetPrompt` (`sessionGenPrompt`)
  all route through it, so they cannot drift apart.
- The template bundle is copied into `dist/templates/consumer-bootstrap/` at
  build time and rendered from there at runtime (the packaged `.vsix` ships
  the bundle).

### Changed

- **`dabbler.setupNewProject` scaffolds both tiers uniformly**: a `.venv` +
  `pip install dabbler-ai-router`, the three engine files, `start-here.md`, and
  a templated `spec.md`. The only divergence is that Full writes
  `ai_router/router-config.yaml` while Lightweight writes `tier: lightweight`
  and no router config.
- **`dabbler.generateSessionSetPrompt`** now produces the canonical spec shape
  (schemaVersion 4, `NNN-` slug, `tier`, `verificationMode`) — never the legacy
  `schemaVersion: 2` / bare-slug shape.
- The Get Started wizard states Python is required on **both** tiers and ends
  with an explicit "you're ready — tell your orchestrator *start the next
  session*" closure.

### Notes

- TS / docs only — no companion PyPI release. The packaged `ai_router` surface
  is unchanged this set; `dabbler-ai-router 0.16.0` (Set 057) remains held.
<!-- drift-guard:allow-begin (describes what the guard forbids) -->
- Set 058 S3 adds a Python cold-start acceptance test (both tiers), a golden
  render snapshot, and CI drift guards (`ai_router/scripts/drift_guard.py`) that
  forbid the stale "Lightweight = no Python / no venv" framing, enforce one
  active session set, and keep the committed `dist/` bundle in sync.
<!-- drift-guard:allow-end -->

## [0.27.0] — 2026-05-30 (Set 052 — Cost-metrics icon redesign)

Fixes the dead cost-dashboard icon. The root cause was a **read/write
path mismatch**, not a disabled flag: the router *writes*
`ai_router/router-metrics.jsonl` (`metrics.log_filename`) while the
dashboard *read* a hardcoded `ai_router/metrics.jsonl` it never wrote to,
so the panel was always empty and showed a "set `METRICS_ENABLED = True`"
placeholder naming a flag that does not exist. This set points the reader
at the file the router actually writes, gates the surface to workspaces
that actually route, replaces the fictional-flag placeholder with three
honest states, and prompts to refresh stale per-provider rate estimates.
TS-only — no companion PyPI release.

### Fixed

- **Cost-dashboard read path (root cause).** The reader and the CSV
  export now resolve the metrics filename from `router-config.yaml` →
  `metrics.log_filename` (default `router-metrics.jsonl`) through a single
  shared resolver (`src/utils/routerConfig.ts`) — no second hardcoded
  name. The dashboard now renders real data instead of looking dead.
- **CSV export session column.** `MetricsEntry` reconciled to the on-disk
  schema: the export now keys off `session_number` (the router never
  emitted `session_num`, so that column was silently blank), an optional
  `call_type` is carried, and `adjudication` bookkeeping rows (no model,
  zero cost) are dropped from the reader.

### Added

- **Router-capability tier gate.** A new `dabblerSessionSets.routesCost`
  context key is set in `extension.ts` from whether a workspace folder
  carries a resolvable `ai_router/router-config.yaml` (folder existence
  alone is insufficient). `package.json` gates both the `view/title` icon
  and the Command-Palette entry on it, so the cost surface is **absent on
  Lightweight** and present only where the workspace actually routes.
- **Cost-estimate staleness banner.** On open, staleness is computed
  in-extension from `metadata.pricing_reviewed` vs
  `metadata.review_frequency_days` (default 30; missing/invalid metadata
  is treated as stale). When stale, a non-blocking banner with an "Update
  cost estimates" action opens `router-config.yaml` at the
  `pricing_reviewed` line. Shares the staleness definition with the
  router's `config.py:_check_pricing_staleness`.
- **Three honest dashboard states.** disabled (`metrics.enabled == false`
  — names the real knob in `router-config.yaml`, **never** the fictional
  `config.py METRICS_ENABLED`) / on-but-empty (distinct copy, shows the
  resolved read path) / on-with-data, plus a defensive no-router state.
  Pure HTML builders extracted to `src/dashboard/dashboardHtml.ts`;
  `CostDashboard` is now a state machine over `selectCostState`. Button
  wiring is CSP-safe (delegated click, no inline `onclick`).
- **16-item UAT checklist** for the set
  (`docs/session-sets/052-cost-metrics-icon-redesign/052-cost-metrics-icon-redesign-uat-checklist.json`)
  — UAT was elected at session start.

### Changed

- Removed the fictional-flag copy from `webview/dashboard.html`. Docs
  reconciled to the new behavior (`docs/repository-reference.md`,
  extension `README.md`).

### Testing notes

- New `routerConfig.test.ts` (gate predicate, read-path resolution incl.
  custom `log_filename`, staleness fresh/stale/missing/invalid, three-state
  selection), `dashboardHtml.test.ts` (honest copy, banner states, config
  anchor resolution), `costDashboardGate.test.ts` (manifest gate-wiring
  guard), and a `metrics.test.ts` schema update.
- The planned Layer-3 Playwright icon-visibility smoke was **pivoted** to
  the deterministic `costDashboardGate.test.ts` manifest guard: VS Code
  `view/title` actions duplicate-render in the DOM and overflow past the
  first action, making them non-deterministic to assert in Playwright (no
  codebase precedent; mirrors `migration-cta-v4.spec.ts`). The deferred
  live icon-visibility coverage is carried as manual operator UAT items.

## [0.26.1] — 2026-05-30 (New Activity Bar icon)

Patch release. Ships the new sidebar icon that landed one commit after
the `0.26.0` Marketplace tag and therefore missed that publish.

### Changed (UI)

- **New Activity Bar (sidebar) icon** — the `dabblerSessionSetsContainer`
  view container now uses `media/dabbler-ai-orchestration-icon.svg`
  (single-path, `fill:currentColor`, themes/states automatically) in
  place of the previous `media/icon.svg`.

## [0.26.0] — 2026-05-30 (Set 051 — Retire the superseded Claude `SessionStart` hook)

Removes the Set 050 Claude-only `SessionStart` hook. Set 053 moved
schema-drift detection into the router session lifecycle
(`start_session` / `close_session` via `summarize_drift`), which fires
for **every** orchestrator (Claude, Copilot, Codex, human) on every
host — making the editor hook a redundant, divergence-prone duplicate
under the portability rule (its `scanSchemaDrift` JS could diverge from
the router's `summarize_drift` message). Companion PyPI release:
`dabbler-ai-router 0.14.0` (joiner/dead-code removal + packaging fixes).

### Removed

- **`scripts/claude-session-start-invoker.js`** — the invoker shim,
  including its `scanSchemaDrift` drift scan and `CURRENT_SCHEMA_VERSION`
  constant (both superseded by the router lifecycle's `summarize_drift`).
  The extension `scripts/` directory is now empty.
- **The `dabbler.installOrchestratorHook.claudeCode` command** and its
  "Copy manual setup" toast/action (Set 050), the `package.json` command
  contribution, and the `extension.ts` registration wiring.
- **`ai_router/tests/test_invoker_schema_constant.py`** — the CI test
  that pinned the now-deleted JS constant to `ai_router`'s
  `SESSION_STATE_SCHEMA_VERSION`; with the constant gone the pin is dead.
- **`src/test/suite/claudeSessionStartInvoker.test.ts`** — the Layer-2
  suite that dynamic-imported the deleted invoker JS (could not pass
  without it).

### Changed

- Docs reconciled to present the Set 053 lifecycle advisory as the sole
  live drift mechanism and the hook as historical: `CLAUDE.md`,
  `docs/ai-led-session-workflow.md`, `docs/session-state-schema.md`, and
  `docs/cross-repo-migration-guard-notice.md` (superseded banner +
  neutralized install step).
- The `watcherInventory.test.ts` allowlist line pin was bumped (154→153)
  to track the one-line import shift in `extension.ts`; no watcher was
  added or removed.

### Added

- **`docs/cross-repo-hook-retirement-notice.md`** — consumer-repo +
  operator remediation: remove the dabbler `SessionStart` entry (the one
  invoking `claude-session-start-invoker.js`) from
  `~/.claude/settings.json`; drift coverage now rides the router
  lifecycle automatically. (Documents the removal only — does not edit
  any machine settings.)

## [0.25.0] — 2026-05-29 (Set 050 — Schema-drift guard + number-prefix addressing)

Ships the extension side of Set 050 and publishes the held 0.24.1
Copy-Slug fix as part of the same release. Companion PyPI release:
`dabbler-ai-router 0.12.0`.

### Added

- **Pure-JS schema-drift scan on the SessionStart hot path.**
  `scripts/claude-session-start-invoker.js` gains a
  `CURRENT_SCHEMA_VERSION` constant and a `scanSchemaDrift(workspaceRoot)`
  step chained after `start_session`. It reads
  `docs/session-sets/*/session-state.json`, compares each `schemaVersion`
  to the bundled constant, and prints a terse one-line summary into
  session context when any set is behind (clean = silent). It has **no
  `ai_router` import and no network**, so it still warns on a repo with
  an absent or stale router; it is fail-open on unreadable/missing files,
  and `start_session` errors are logged-not-fatal so the scan always
  runs. A CI test (`test_invoker_schema_constant.py`) pins the bundled JS
  constant to `ai_router`'s `SESSION_STATE_SCHEMA_VERSION` so the two
  sources of truth cannot drift.
- **`Dabbler: Install Orchestrator Hook (Claude Code)` install path
  extended.** The success toast now mentions both `start_session` and the
  drift scan, and offers a **"Copy manual setup"** action that copies the
  invoker download URL + a minimal `settings.json` stanza for repos
  without the extension (works with no router installed at all).
- **`Dabbler: Resolve Set Number`
  (`dabblerSessionSets.resolveSetNumber`)** — a Command-Palette
  quick-input command that takes a session-set number and resolves it to
  the full slug, backed by a pure-TS resolver (`utils/resolveSetNumber.ts`)
  mirroring the Python `resolve_set` contract so router-less Lightweight
  consumers still get the handle.
- **"Upgrade older session sets" Explorer title-bar icon**
  (`commands/upgradeOlderSets.ts`), gated on the
  `dabblerSessionSets.hasSubCurrentSets` context key (enabled only when
  sub-current sets exist). Runs the corrected three-migrator bulk chain
  (`migrate_session_state` → `migrate_lightweight_to_canonical_v4` →
  `migrate_v3_to_v4`, each `--in-place` via a Python subprocess) across
  all sub-current sets at once — never a per-row obligation.

### Changed

- **Explorer no longer nags per row.** The intrusive `(needs migration)`
  row description is replaced by an unobtrusive asterisk + "Ran under
  schema v\<N\>" hover tooltip (operator non-goal: old schema is
  acceptable; the `normalize_to_v4_shape` reader shim consumes v2/v3
  transparently). The per-row right-click "Migrate to v3/v4 schema"
  actions are left intact as a manual option.

### Fixed (carried from the held 0.24.1 patch, now published)

- **`dabblerSessionSets.copySlug` appears in the Session Set Explorer
  right-click menu.** The command existed in `package.json` and
  `copyCommand.ts` but was never added to `ROW_ACTIONS` in
  `ActionRegistry.ts`. Added as a `flat` action; copies the raw
  session-set slug to the clipboard.

## [0.24.1] — 2026-05-28 (patch — Copy Slug context menu item)

### Fixed

- **`dabblerSessionSets.copySlug` now appears in the Session Set
  Explorer right-click menu.** The command was registered in
  `package.json` and implemented in `copyCommand.ts` but was never
  added to `ROW_ACTIONS` in `ActionRegistry.ts`, making it invisible
  from the context menu. Added as a `flat` action at group 501
  (above the Orchestrator Writer Log entry). Copies the raw session-set
  slug to the clipboard — useful when communicating session state to
  an AI engine mid-session.

## [0.24.0] — 2026-05-27 (Set 049 — Orchestrator coordination removal)

Rips out the extension-side surfaces that paired with the
hard-coordination layer in ai_router. The Session Set Explorer
returns to its pre-Set-045 shape (no orchestrator info, no
harvest-record badges, no coordination-conflict pills). Set 049
implements operator-locked premise P4 (no orchestrator info in
Explorer rendering) end-to-end. Companion PyPI release:
`dabbler-ai-router 0.11.0`.

### Breaking

- **`dabbler.checkOutOrchestrator` command removed.** ("Set
  Orchestrator…" / "Check Out As…" right-click action.) Keybindings
  bound to it via `commandId` will produce a "command not found"
  toast on invocation.
- **`dabbler.releaseCheckOut` command removed.** ("Release
  Check-Out" Command Palette action.) Same caveat.
- **`dabbler.installOrchestratorHook.gemini` and
  `dabbler.installOrchestratorHook.copilot` commands removed.**
  Both depended entirely on the retired check-out quickpick and
  `new_chat_id` toast — broken by construction post-rip.
  `dabbler.installOrchestratorHook.claudeCode` survives.
- **`dabbler.newChatIdWorkflowToast` removed.** Internal command
  consumed by the retired Gemini/Copilot installers; no
  user-facing keybindings expected.
- **Configuration setting `dabblerSessionSets.checkoutPollTimeoutMinutes`
  removed.** Sole consumer (`CheckoutPollService`) was retired.
- **Webview row payload shape narrowed.**
  `RowPayload.harvestSignals` and `RowPayload.conflicts` fields
  removed. Custom consumers of the webview message protocol that
  pinned the old shape will need to update.

### Changed

- **`claude-session-start-invoker.js` simplified.** Drops
  `--chat-session-id` forwarding, `EXIT_CHECKOUT_CONFLICT` handling,
  `emitConflictRecord`, and `~/.dabbler/checkout-conflicts/` directory
  writes. The hook now walks up to resolve the in-progress set and
  spawns `start_session --engine claude --provider anthropic
  [--model X --effort Y]` where model/effort come from prior block
  recovery (no `"unknown"` fallback under T3). On non-zero exit, the
  hook logs stderr and exits 0.
- **Session Set Explorer rows reverted to pre-Set-045 layout.**
  Each row renders: name + fraction + description only. No harvest
  badges, no conflict pills.
- **`CustomSessionSetsView.ts` decoupled from `HarvestService`.**
  Import + instance + cache invalidation calls removed; `buildRow`
  no longer attaches `harvestSignals` / `conflicts`; `dispose()`
  no longer calls `harvest.dispose()`; `refresh()` no longer calls
  `harvest.invalidate()`.
- **`docs/cross-repo-checkout-notice.md` rewritten as deprecation
  instruction.** "Remove this content from your CLAUDE.md" with
  step-by-step remediation for consumer repos that paste-in'd the
  Set 033 or Set 036 snippet, plus a survives / retired summary.

### Removed

- **Source files deleted:**
  - `src/commands/checkOutOrchestrator.ts`
  - `src/commands/releaseCheckOut.ts`
  - `src/commands/newChatIdWorkflowToast.ts`
  - `src/commands/installOrchestratorHookGemini.ts`
  - `src/commands/installOrchestratorHookCopilot.ts`
  - `src/providers/CheckoutPollService.ts`
  - `src/providers/chatSessionMismatchModal.ts`
  - `src/providers/ReadOnlyIntentService.ts` (orphaned by the
    `checkOutOrchestrator` + `CheckoutPollService` deletes)
  - `src/providers/HarvestService.ts` (sole caller disconnected
    by P4 revert; load-bearing scaffolding lives in `ai_router/joiner/`)
- **Webview protocol types deleted** from
  `src/types/sessionSetsWebviewProtocol.ts`: `ConflictKind`,
  `ConflictSeverity`, `HarvestSignalsPayload`, `ConflictPayload`.
- **Webview client code deleted** from `media/session-sets-tree/`:
  `renderHarvestBadges()` + `renderConflictPills()` functions
  (~50 lines), `.harvest-badges` + `.harvest-badge*` +
  `.conflict-pills` + `.conflict-pill` + `.conflict-severity-*`
  CSS rules (~95 lines).
- **ActionRegistry entry** `dabbler.checkOutOrchestrator`
  ("Set Orchestrator…") — 14 entries now, was 15.
- **Tests retired (whole-file):**
  `checkOutOrchestrator.test.ts`,
  `checkOutOrchestratorChatSessionMismatch.test.ts`,
  `releaseCheckOut.test.ts`, `chatSessionMismatchModal.test.ts`,
  `checkoutPollService.test.ts`, `readOnlyIntentService.test.ts`,
  `readOnlyIntentTiming.test.ts`,
  `playwright/new-chat-id-cli-flow.spec.ts`,
  `playwright/chatsessionid-takeover.spec.ts`,
  `playwright/chatsessionid-missing-tolerance.spec.ts`,
  `playwright/checkout-polling.spec.ts`,
  `playwright/checkout-conflict.spec.ts`,
  `playwright/harvest-signals.spec.ts`.

### Kept

- **`dabbler.openOrchestratorWriterLog`** — survives. The
  underlying `~/.dabbler/orchestrator-writer.log` is retained as a
  generic "start_session ran" audit appender per Set 049 T5.
- **`dabbler.installOrchestratorHook.claudeCode`** — survives.
  Installs the simplified `SessionStart` hook.
- **`writer-bypass` detector (D3) in `ai_router/joiner/conflicts.py`** —
  survives as a general writer-discipline check, decoupled from
  coordination context (Python-side; the TS-side rendering surface
  is gone).

## [0.23.0] — 2026-05-27 (Set 048 — Lightweight-tier parity)

Ships end-to-end parity between the Full and Lightweight tiers per the
audit-locked spec at
[`docs/session-sets/048-lightweight-tier-parity/spec.md`](../../docs/session-sets/048-lightweight-tier-parity/spec.md).
The Lightweight tier becomes a first-class peer: same writers, same
Explorer UX, same `session-state.json` lifecycle. Differences from Full
are limited to (a) no AI router runtime calls, (b) no auto-verification,
(c) copyable review prompts in lieu of routed verification, (d)
suggested-not-required UAT/E2E. Companion PyPI release:
`dabbler-ai-router 0.10.0`.

### Added

- **Four copyable-review-prompt commands** under
  `src/commands/copyPromptCommands.ts`:
  `dabbler.copySpecReviewPrompt` (always enabled),
  `dabbler.copySessionAccomplishmentsPrompt` (≥1 completed session),
  `dabbler.copySetAccomplishmentsPrompt` (`state === "complete"`),
  `dabbler.copyStartNextSessionPrompt` (non-terminal rows only).
  Path-reference format per operator-locked L1: prompts list relative
  paths (forward-slash normalized) and NEVER embed session-set
  artifacts. Visible from both Command Palette and the right-click
  context menu's `Copy Eval ▸` submenu. The `sanitizeSlugForPrompt`
  helper guards slug-with-backtick edge cases.
- **`dabbler.openExternalVerificationDoc`** Command Palette action
  (`src/commands/externalVerification.ts`) — opens or creates
  `<set>/external-verification.md` in an editor tab. Free-form text.
  Single-set workspaces skip the picker; multi-set workspaces show a
  QuickPick with `set.name + set.state` columns.
- **Get Started wizard tier-branch** (`webview/wizard.html`) — new
  `Choose adoption tier` radio group above `Prerequisites` with
  `applyTierVisibility(tier)` toggling `.hidden` on `[data-tier]`
  elements on radio change. Lightweight surfaces a new path-aware-
  agent prerequisite + no-API-spend callout; Full preserves the
  existing cost-reality callout. `Configure AI Router` and `Show Cost
  Dashboard` buttons hide under Lightweight; `Troubleshoot` stays.
- **Review-criteria template files** at `docs/review-criteria/{spec,
  session,set}.md` — operator-editable meta-instructions picked up
  automatically by `copyPromptCommands`. Comment-headers explain edit
  and delete-to-default semantics.
- **Cross-repo Lightweight notice** at
  `docs/cross-repo-lightweight-notice.md` — one-time consumer-repo
  paste-in following the `cross-repo-checkout-notice.md` /
  `cross-repo-harvest-notice.md` pattern. Covers activation, copy-
  prompt + paste-back flow, agent-capability requirement, review-
  criteria files, migrator recipe, and the tier-branch wizard.
- **Workflow doc Step 6 Lightweight subsection** at
  `docs/ai-led-session-workflow.md` — 5-step copy / paste / paste-back
  / soft-gate flow with the path-aware-agent requirement.

### Changed

- **Context-menu IA refresh** — right-click context menu rebuilt on
  `vscode.window.showQuickPick` (Bias 3 flip per audit verdict). The
  cursor-anchored HTML popup introduced in Set 034 is fully retired
  including the `.context-menu*` CSS in `media/session-sets-tree/
  tree.css` and ~100 lines of cursor-anchored popup state +
  click/keydown/resize/scroll handlers in
  `media/session-sets-tree/client.js`. Native QuickPick handles
  click-outside, Escape, and focus-loss dismissal (operator-locked
  L4 satisfied as a free byproduct). Two-step submenu pattern: top-
  level shows `Open File ▸` + `Copy Eval ▸` chips when their
  categories are non-empty plus flat actions inline; submenu
  selection opens a second-level QuickPick. `RenderContextMenuMsg` /
  `ContextMenuItem` / `ExecuteRowCommandMsg` removed from
  `src/types/sessionSetsWebviewProtocol.ts`. `COMMAND_ALLOWLIST`
  collapsed from 14 entries to 1 (`dabblerSessionSets.openSpec`) —
  QuickPick selections dispatch from the host directly.
- **Left-click row activation (L5 dual-action)** — clicking a row
  ALWAYS opens `spec.md` in an editor tab. On non-terminal rows
  (`status === "in-progress" | "not-started"`), the click ALSO writes
  `Start the next session of \`<slug>\`.` to the clipboard via
  `vscode.env.clipboard.writeText()` and shows a one-line information
  toast (`Copied: Start the next session of <slug>`). Terminal-state
  rows skip the clipboard write and toast (spec.md opens only).
  Unknown future state values FAIL CLOSED via a positive
  `in-progress | not-started` check so schema drift cannot
  accidentally trigger the clipboard payload. The same start-next-
  session action is also exposed in the right-click `Copy Eval ▸`
  submenu as `Start Next Session`.
- **ActionRegistry reshape** (`src/providers/ActionRegistry.ts`) —
  new `ActionCategory` discriminator (`"openFile" | "copyEval" |
  "flat"`); `categorizedActions(set, supports)` partitions the
  applicable subset by category for the two-step QuickPick. Final
  entry count: 14 (was 15). Operator-locked L2 narrows `Open File ▸`
  to exactly 4 entries: Spec / Activity Log / Change Log / Session
  State.
- **TypeScript schema** (`src/types.ts` + `src/utils/fileSystem.ts`)
  — `TriStateFlag = boolean | "suggested"` + `SessionSetTier = "full"
  | "lightweight"` aliases; `SessionSetConfig` gains `tier` (defaults
  to `"full"`); `requiresUAT` / `requiresE2E` widen to `TriStateFlag`.
  `parseSessionSetConfig` reads `tier:` only from the canonical YAML
  block to prevent free-form prose from silently activating
  Lightweight mode.

### Removed

- **`dabblerSessionSets.openAiAssignment`** command per operator-
  locked L3. Fully deleted from `package.json` `contributes.commands`,
  `src/providers/ActionRegistry.ts` `ROW_ACTIONS`, the
  `COMMAND_ALLOWLIST`, and `src/commands/openFile.ts` registration.
  Any future surface that needs to read `ai-assignment.md` should use
  the `aiAssignmentPath` field on `SessionSet`, not this menu entry.

### Fixed

- **S5 UAT-discovered Critical bare-import bug** —
  `ai_router/__init__.py` (`route()` and `verify()`),
  `start_session.py` (`main()`), `close_session.py` (`run()`), and
  `runtime_mode.py` (`_spec_tier()`) used bare imports of the new
  Set 048 modules (e.g., `from runtime_mode import …`). Those bare
  forms only resolved under the test sys.path shim in
  `ai_router/tests/conftest.py`; pip-installed package consumers —
  the entire Lightweight target audience — hit `ModuleNotFoundError`
  on every call site. `route()` and `verify()` exploded outright;
  `start_session.main()` and `close_session.run()` silently swallowed
  the error in their `try/except`, so `--no-router` was a no-op for
  every CLI consumer. Now uses relative imports. New
  `test_no_bare_imports_of_set048_modules_in_production_code`
  static-analysis test (`ai_router/tests/test_production_imports.py`)
  locks the invariant out at code-review time. `conftest.py` aliases
  the bare names to the package-qualified modules so the existing
  test convention (`import runtime_mode`) still resolves to the same
  module object as production's `from .runtime_mode import …`.

## [0.22.0] — 2026-05-26 (Set 047 — state-file schema v4)

Ships the v4 evolution of `session-state.json`. The v4 schema derives
every legacy top-level lifecycle field (`currentSession`,
`totalSessions`, `completedSessions`, `lifecycleState`, `startedAt`,
`completedAt`, `orchestrator`, `verificationVerdict`) from a
per-session `sessions[]` ledger where each entry carries its own
startedAt / completedAt / orchestrator / verificationVerdict. Reader-
first migration: every reader in both Python and TypeScript routes
through a `normalizeToV4Shape(state, specMdPath)` shim that accepts
v1/v2/v3/v4 input and returns a v4 read-view, so consumer repos on
mixed schema versions read identically. Companion PyPI release:
`dabbler-ai-router 0.9.0`.

### Added

- **`normalizeToV4Shape(state, specMdPath)`** shim
  (`src/utils/progress.ts`) — accepts v1/v2/v3/v4 input, returns
  a v4 read-view with both per-session metadata and derived legacy
  top-level fields. TS mirror of the Python
  `ai_router.progress.normalize_to_v4_shape`. Reader contract is
  byte-equivalent across the two implementations (parity validated
  in Set 047 S2 + S5).
- **v4 writers** (`src/utils/sessionState.ts`,
  `src/utils/cancelLifecycle.ts`) — `synthesizeNotStartedState` /
  `ensureSessionStateFile` / `cancelSessionSet` / `restoreSessionSet`
  now emit canonical v4 on-disk shape per the audit-locked spec.
  Each session record carries `startedAt` / `completedAt` /
  `orchestrator` / `verificationVerdict`; top-level keeps only
  `schemaVersion` / `sessionSetName` / `status` / `sessions`. Helper
  `toV4OnDiskShape` projects any v1/v2/v3/v4 input through the shim
  and trims to the v4 contract. Plan-less carve-out
  (`sessions[]`-absent, top-level `orchestrator` + `startedAt`
  passthrough) preserved across all writers.
- **v3 → v4 right-click migration**
  (`src/commands/migrateSetV4.ts`,
  `src/utils/migrateSessionStateV4.ts`,
  `dabblerSessionSets.migrateToV4`) — single-set migrator with same
  on-disk shape and same backup filename as the Python CLI
  (`python -m ai_router.migrate_v3_to_v4`). `failed-backup`
  notification branches on whether the `.bak` exists, surfacing the
  rollback procedure only when needed. Idempotent: v4 files
  short-circuit with `skipped-v4`.
- **`needsMigration` detector expansion** (`src/utils/fileSystem.ts`)
  — now flags canonical v3 files (target=4) AND v1/v2/broken-v3
  files (target=3) via a new `migrationTargetSchemaVersion: 3 | 4 |
  null` field on the `SessionSet` record. Detector hoisted above
  the `normalizeToV4Shape` call so a normalize failure can't eat
  the badge.
- **`ActionRegistry` predicate split** — `needsMigrationToV3` (group
  801) and `needsMigrationToV4` (group 802) are mutually exclusive
  by construction; one row never surfaces both badges.
- **`spec.md` `prerequisites:` field schema**
  (`src/utils/fileSystem.ts:parsePrerequisites`) — declares cross-set
  dependencies as `{slug, condition: "complete"}` entries. The
  Explorer's `readSessionSets` / `readAllSessionSets` cross-references
  each set's prereqs against target sets' `status` and surfaces a
  `[BLOCKED BY PREREQS]` badge in the row description. Suppressed on
  terminal-state rows (Complete / Cancelled). Unknown target slug
  (typo / missing set) keeps the row blocked — typos do NOT silently
  unblock. Lightweight regex parser (no YAML dep); tolerant of
  inline YAML comments on scalar values.

### Changed

- **`readSessionSets` performance benchmark baseline established**
  (`src/test/suite/readSessionSetsPerfBenchmark.test.ts`) — 47 sets
  × 20 iters: mean=21.8ms p50=21.2ms p95=32.5ms max=32.5ms.
  Regression guard: `p95 < 5000ms`.
- **`readSessionSets`, `readCancellationState`, `fractionFor`,
  gate-check predicates** all route through `normalizeToV4Shape` so
  v3 and v4 files read identically.
- **`cancelLifecycle.ts` writer parity** with `session_lifecycle.py`
  re-validated on v4 emission (Set 035 byte-equivalence preserved).

### Companion releases / cross-references

- **`dabbler-ai-router 0.9.0`** ships the Python writer flip
  (`session_state.py`, `session_lifecycle.py`), the
  `normalize_to_v4_shape` shim (`progress.py`), and the
  `python -m ai_router.migrate_v3_to_v4` CLI.
- **`docs/session-state-schema.md`** rewritten as the canonical v4
  reference.
- **`docs/v3-to-v4-rollback-procedure.md`** documents the rollback
  contract for the migrator.
- **`docs/planning/session-set-authoring-guide.md`** gains the
  `prerequisites:` field documentation.
- **Set 048** (`048-lightweight-tier-parity`) — stubbed for the
  carved-out Lightweight-parity work under its own audit-S1.
- **Set 049** (`049-orchestrator-coordination-removal`) — stubbed for
  the orchestrator-block simplification + check-out/check-in code
  removal under audit-then-spec discipline.

## [0.21.0] — 2026-05-25 (Set 045 — log-harvest implementation)

Ships the user-facing surface for the dual-primary log-harvest
observability architecture locked by Set 044's consensus-audited
proposal v1. The Session Set Explorer now surfaces per-row harvested-
signal badges (wrapper-launched / native-log / narration-marker /
writer-bypass) and conflict-warning pills (engine-mismatch / bare-
touch / stale-checkout-touch / writer-bypass) fed by an async
shell-out to the new `python -m ai_router.joiner` CLI in the
companion `dabbler-ai-router 0.8.0` PyPI release. Adds the
`Dabbler: Regenerate Narration Templates` Command Palette action
that writes canonical CLAUDE.md / AGENTS.md files containing a
single Set-044-spec'd session-start attribution marker an operator
can drop into a free-running consumer workspace to make the
assistant's native-log emissions correlatable back to a Dabbler
session set.

### Added

- **Harvest signal badges** (`media/session-sets-tree/client.js`,
  `media/session-sets-tree/tree.css`) — four single-letter badges
  (W / N / M / B) per Explorer row showing what evidence the joiner
  found for that set. Each lights independently; off-state is dim.
  IBM colorblind-safe palette per the operator's prior
  `gauges_sizing_followup` preference (blue / purple / orange /
  magenta).
- **Conflict pills** (same files) — separate row below the signal
  strip with one pill per detected coordination conflict.
  `data-kind` and `data-severity` attributes drive color
  (magenta / orange / yellow severity scale); hover for the
  joiner's note. Indent uses `calc(12px +
  var(--row-fraction-width) + var(--row-fraction-margin-right))`
  so the pill column tracks the fraction column above through
  font-size changes.
- **HarvestService** (`src/providers/HarvestService.ts`, NEW;
  281 LOC) — async shell-out to `python -m ai_router.joiner
  --coverage --json` and `--conflicts --json` from
  `CustomSessionSetsView.postSnapshot`. 30s TTL cache with
  `onUpdate` callback triggers a re-render when fresh data lands.
  Graceful-fail when both shell-outs fail. Dev-mode PYTHONPATH
  discovery walks up from `extensionUri.fsPath` looking for an
  `ai_router/__init__.py` sibling (present under
  `--extensionDevelopmentPath`; absent in Marketplace install).
  `SpawnResult.diagnostic` field distinguishes
  `missing-ai-router` / `spawn-failed` / `non-zero-exit` /
  `json-parse` failure modes.
- **Missing-dependency setup warning** — when `HarvestService`
  detects `dabbler-ai-router` is not installed (via stderr regex
  on `ModuleNotFoundError.*ai_router` /
  `No module named ['"]ai_router['"]`), fires a one-time
  `vscode.window.showWarningMessage` with an `Open settings`
  action that navigates to `dabblerSessionSets.pythonPath`.
  Sticky per-session via `missingDependencyNotified` flag.
- **`Dabbler: Regenerate Narration Templates`**
  (`src/commands/regenerateNarrationTemplates.ts`, NEW) —
  Command Palette action. Picks the in-progress session set
  (auto-selects when exactly one is in-progress; quickpick
  otherwise via `readAllSessionSets`), shells out to
  `python -m ai_router.narration` twice (claude + agents kinds)
  inside a `vscode.window.withProgress` wrapper, writes outputs
  to `<set-dir>/narration-templates/{CLAUDE.md,AGENTS.md}`, then
  surfaces a toast with `Open Rendered CLAUDE.md` + `Copy to
  consumer workspace…` actions. Copy-to-workspace presents a
  quickpick + `showOpenDialog` folder picker + `fs.copyFileSync`
  with overwrite confirm.
- **`RowPayload` extensions**
  (`src/types/sessionSetsWebviewProtocol.ts`) — new
  `harvestSignals: HarvestSignalsPayload | null` and
  `conflicts: ConflictPayload[]` fields. Type unions for
  `ConflictKind` (`'engine-mismatch' | 'bare-touch' |
  'stale-checkout-touch' | 'writer-bypass'`) and
  `ConflictSeverity` (`'high' | 'medium' | 'low'`).

### Documentation

- `CONTRIBUTING.md` (NEW at repo root) — per-test-layer scope
  guidance and the Set 045 rebuild-trap note: invoke through
  `npm run test:playwright` (not bare `npx playwright test`) so
  the `npm run compile` step rebuilds the extension bundle
  before Playwright loads it. A stale `dist/extension.js`
  silently produces assertion failures that look like
  regressions.
- `docs/cross-repo-harvest-notice.md` (NEW) — cross-tier
  consumer-repo notice covering wrapper install + narration
  template usage + Explorer badge / pill semantics. Parallel
  structure to the existing `cross-repo-checkout-notice.md`;
  operator pulls the snippet into each consumer's CLAUDE.md
  manually.
- `docs/narration-templates.md` (shipped in Set 045 S4; pointer
  here for completeness) — operator reference for the narration
  v1.1 surface.
- `docs/session-sets/045-log-harvest-implementation/joiner-spec.md`
  (shipped in Set 045 S2) — canonical joiner contract: conflict
  modes, Harvest Record schema §5, CoverageSummary fields,
  ConflictReport fields, §7 redaction posture.

### Companion release

`dabbler-ai-router 0.8.0` ships the producer + joiner side:

- `ai_router.dabbler_launch` — headless `dabbler-launch` CLI
  wrapper (Set 045 S3) writing canonical Harvest Record §5
  shape to `~/.dabbler/launches.jsonl`.
- `ai_router.joiner` — joiner package (S2/S3/S4/S5) with
  Claude + Copilot per-event JSONL parsers, conflict-detection
  semantics across the three modes, CoverageSummary +
  ConflictReport surfaces, and the `python -m ai_router.joiner`
  CLI.
- `ai_router.narration` — narration v1.1 module (S4) with
  `MARKER_REGEX`, `detect_marker`, `render_template`,
  `project_state_for_template`, and the
  `python -m ai_router.narration` CLI.

### Notes

- The harvest surface is **observation-only** — it never writes
  to `session-state.json` and never modifies the orchestrator
  block. Set 036's check-out / check-in model remains the sole
  writer.
- The Set 045 architectural commitments (dual-primary channels;
  session-start-only narration; wrapper in `ai_router/`;
  headless-first; ungated-default; LaunchAdapter retirement;
  joiner as engineering center of gravity) are Set 044
  consensus-locked and were not relitigated within Set 045.

## [0.20.0] — 2026-05-24 (Set 036 — chatSessionId identity refinement + watcher-scope discipline)

Ships the user-facing surface for the chatSessionId-refined
holder-identity composite (`engine + provider + chatSessionId`).
Adds a three-button takeover modal (Take Over / Open in Read-Only
Mode / Cancel) for chatSessionId-only mismatches that fire from the
manual `Check Out As…` quickpick or from the auto-conflict-record
polling service. Retires the Codex config-toml watcher and the
`signalKind`-driven gauge variants per the D1 watcher-scope
discipline locked in the cross-provider audit. Adds a watcher-
inventory convention test (Q7) that enforces D1 at code-review
time. Cleans up the orphan source from Set 034's render-surface
retirement (per-row accordion + empty-state CTA +
detectOrchestrators). Companion `dabbler-ai-router` PyPI release:
`0.7.0`.

### Added

- **chatSessionId takeover modal** (`chatSessionMismatchModal.ts`)
  — three buttons (Take Over / Open in Read-Only Mode / Cancel)
  via `showInformationMessage({modal: true})`. Surfaces from
  CheckoutPollService when a conflict record's chatSessionIds
  differ on the same engine+provider, and from the manual
  `Check Out As…` command via
  `maybeShowChatSessionMismatchOnManualCheckout()`. Engine+provider
  mismatches stay on the legacy non-modal flow.
- **ReadOnlyIntentService** (`ReadOnlyIntentService.ts`) — in-memory
  map of session-set paths the operator picked Read-Only on. Shared
  across modal + checkOutOrchestrator + future surfaces. Transient
  by design (clears on extension-host restart); no persistence per
  the audit's Q6 REJECTED verdict. EventEmitter fires on add/clear
  so future UI subscribers can observe state.
- **new_chat_id workflow toast** (`newChatIdWorkflowToast.ts`) —
  one-time-per-(workspace, orchestrator) info toast surfaced by
  the Gemini + Copilot install-shim commands. Three clipboard-copy
  actions (bash / PowerShell / fish) with current-shell-eval
  patterns that persist `$CHAT_SESSION_ID` in the operator's
  active shell. 'Don't show again' suppression via workspaceState.
- **Watcher-inventory convention test** (`watcherInventory.test.ts`)
  — Q7 enforcement of D1 watcher-scope discipline. Hand-maintained
  `WATCHER_ALLOWLIST` of `{file, line, target, purpose}` tuples.
  Fails new `fs.watch` / `createFileSystemWatcher` callsites
  without an allowlist entry.

### Changed

- **`CheckoutPollService` extended** with chatSessionId-aware
  routing. `ConflictRecord` schema (still v1, additive) gains
  optional `heldByChatSessionId` + `wouldBeHolderChatSessionId`;
  new `isChatSessionMismatch` predicate; new
  `handleChatSessionMismatch` branch surfacing the modal in place
  of the legacy poll/force/dismiss prompt. `pollKey()` includes
  the chatSessionId (with sentinel for null) so two distinct
  chats produce distinct keys. `isSlotFreeForHolder()` accepts an
  optional `wouldBeChatSessionId` and applies the H3 tolerant-on-
  read rule.
- **`dabbler.checkOutOrchestrator` (manual command)** routes
  chatSessionId mismatches to the same modal helper before reaching
  the existing force-override confirmation. Take Over → force
  dispatch; Read-Only → set intent + abort; Cancel → abort.
  Read-only intent commit is gated on a successful exit-0 dispatch
  (no silent loss of protection on cancelled prompts).
- **Claude Code SessionStart invoker**
  (`claude-session-start-invoker.js`) extracts `session_id` from
  the hook payload and forwards as `--chat-session-id` to
  `start_session`. `preserveExistingClaude()` gates model/effort
  preservation on the full H4 triple (engine + provider +
  chatSessionId).
- **Session Set Explorer fraction column always populated**
  (`CustomSessionSetsView.fractionFor`). A session set without a
  known `totalSessions` count (spec.md hasn't been written yet, or
  is written but doesn't enumerate sessions) now renders as
  `N/?` instead of an empty fraction. The `?` denominator signals
  "not yet spec'd" without leaving the row visually identical to a
  malformed entry. Operator directive shipped in-flight during the
  S7 release pass.

### Removed

- **Codex config-toml watcher** (`src/codex/configWatcher.ts` and
  the entire `src/codex/` directory) — the most prominent D1
  violator. Codex CLI joins Gemini Code Assist and GitHub Copilot
  as manual-only orchestrators; operators claim via the universal
  `Check Out As…` quickpick.
- **`signalKind` enum + UI variants** — the top-level + nested
  `effort.signalKind` + `effort.observedAt` fields on
  `OrchestratorMarker`; the clock-overlay span (`⏱`) for
  `last-observed`; the `(configured default)` qualifier on the
  model line; the multi-branch `modelTooltip` / `effortTooltip`
  switches; the `.signal-current` / `.signal-manual` /
  `.signal-last-observed` / `.signal-configured-default` /
  `.clock-overlay` CSS rules; the `data-signal=` SVG attribute.
- **Orphan source from Set 034's runtime retirement** —
  `src/providers/OrchestratorAccordion.ts` (496 LOC),
  `src/providers/detectOrchestrators.ts` (137 LOC), and
  `src/test/suite/detectOrchestrators.test.ts` (8 tests) DELETED.
  Set 034 already shipped `accordionHtml: null` on every row at
  the render surface; the source survived as "possible future
  re-enable" deadweight. The H2 writer invariant + Q5 lifecycle
  lock together make the empty-state's predicate
  (in-progress + orchestrator block null) unreachable in any
  properly-operated workspace; a future re-enable fetches the
  implementation from git history at v0.18.x. Same YAGNI pattern
  as the Codex config-toml watcher retirement.
- **`media/orchestrator-indicator/`** directory DELETED.
  indicator.css was orphan since Set 029 S4 retired
  `orchestratorIndicatorProvider`.
- **`media/session-sets-tree/tree.css`** trimmed 458 → 282 lines
  (full accordion-body section, gauge SVG rules, tier/effort
  classes, stale-stripe overlay, model-section styles).

### Migration

- **No operator-visible breaking changes** to the Session Set
  Explorer UI. The retired surfaces were already non-functional in
  v0.19.0 (Set 034).
- **No breaking changes** to consumers of the orchestrator-writer
  protocol. The Set 033 H4 base composite is preserved on
  tolerant-on-read; the chatSessionId field is additive.

### Internal

- Reorganized `Recommendation` interface from OrchestratorAccordion.ts
  to `inProgressSetsService.ts` (its only non-test consumer).
- Layer-3 Playwright suite: 4 pre-existing failures all addressed
  (21/2/4 baseline → 24/2/0 post-cleanup).

## [0.19.0] — 2026-05-21 (Set 034 — Session Set Explorer honesty pass)

Retires the per-row orchestrator-tracking accordion (gauges + model
description + smart CTA + Actual/Suggested mismatch row) and the
right-click orchestrator group (Check Out As… / Release Check-Out /
Open Orchestrator Writer Log) from the Session Set Explorer. Operator
feedback (2026-05-21) called out the gauges as nonfunctional and
misleading: signalKind was always "current" under the Set 033 adapter
regardless of recorded staleness, effort tracking via `/think_*` slash
commands was retired in Set 033 H2 (no longer observed), and for
orchestrators without a hook path (Copilot, Gemini) the gauge area
was either empty or whatever the last manual checkout claimed. Rather
than caveat all of that visually, the entire orchestrator-tracking
display surface is shelved until Set 036+ delivers a real
chatSessionId-backed signal.

The `orchestrator` block on `session-state.json` is still written by
`start_session` / `close_session` (the check-out semantics serve
coordination + audit-log purposes); only the UI surface retires.
Companion `dabbler-ai-router` release: none — Python side is
unchanged.

### Changed (rendering)

- **Tree shell:** per-row chevron + per-row state-badge icon retired.
  The bold color-coded progress fraction (`3/6`, `0/4`, `3/3`)
  becomes the row's right-aligned LEFT-column list icon. Fixed-width
  fraction column right-aligns within itself; the row name + optional
  description sit to its right and wrap freely. When the name wraps,
  the second line indents under the first line of the name (fraction
  column stays outdented).
- **Fraction colors** (theme-aware via CSS variables on body):
  - In Progress: `rgb(86, 180, 233)` (sky blue) both themes
  - Not Started: `rgb(127, 127, 127)` light / `rgb(187, 187, 187)` dark
  - Complete: `rgb(0, 158, 115)` light / `rgb(0, 197, 140)` dark
- **Bucket headers** (IN PROGRESS / NOT STARTED / COMPLETE / CANCELLED)
  are the SOLE collapse affordance. Clicking the header toggles the
  body display; chevron flips between `▾` and `▸`. Empty buckets
  show the heading without a chevron. Heading padding bumped (6/8
  top/bottom) so there's ample air between heading and first row.
- Row description format: drops the `N/M ·` prefix (fraction is now
  the icon column) and the trailing `Complete` word. For in-progress
  rows reads just `session N in flight`; not-started + complete +
  cancelled rows have no description, only the fraction.

### Removed

- `dabbler.checkOutOrchestrator` / `dabbler.releaseCheckOut` /
  `dabbler.openOrchestratorWriterLog` from `ActionRegistry.ROW_ACTIONS`
  (and the right-click context menu). The commands stay registered in
  `extension.ts`; Command Palette access preserved as a power-user
  escape hatch.
- `CustomSessionSetsView.buildRow` no longer invokes
  `OrchestratorAccordion.renderAccordionBody` /
  `accordionStateFromOrchestratorBlock` / `pickEmptyStateCta` /
  `recommendationFor`. Those modules remain in the tree (still used by
  `start_session` / `close_session` plumbing in the router) but the
  webview never calls them.
- ArrowRight / ArrowLeft per-row expand-collapse keyboard handlers in
  `client.js` — accordion is gone, nothing to expand.
- Set 034 Session 1 spec re-scoped mid-session per operator review
  (per `change-log.md`); Session 2 (screenshot + version-bump +
  publish) folded into this release.

### Cleanup

- Updated `actionRegistry.test.ts` to assert the 14-action shape
  (down from 17) and to assert the orchestrator group is NOT exposed.
- Saved the deferred cascading-context-menu preview as a separate
  artifact at
  `docs/proposals/2026-05-21-context-menu-cascade/preview.html` for
  reactivation when Set 036+ delivers a real session-launch path.

### Known limitations carried forward

- 2 Layer-2 unit-test failures persist (configEditor-foundation
  panel-lifecycle stub gap; notificationsSection rendered-HTML regex)
  — both pre-existing and unrelated to this release.
- 3 Layer-3 Playwright scenarios in `session-sets-tree.spec.ts`
  (carried from Set 035) still need refresh to match the new row
  shape; queued for a follow-on cleanup set.

## [0.18.1] — 2026-05-21 (Set 035 — state-file sole truth for cancellation)

Extends the Set 033 H2 verdict (`session-state.json` is canonical) to
the cancellation / restoration side of the lifecycle. The bucketing
reader now consults `state.status === "cancelled"` first; `CANCELLED.md`
and `RESTORED.md` markdown files survive as durable audit-history
artifacts and serve as a legacy-fallback signal only. No companion
PyPI release this set — `ai_router/session_lifecycle.py` was verified
byte-equivalent with the TypeScript writer (10-row parity check) and
required no edits.

### Added

- **`readCancellationState(sessionSetDir)`** in
  `src/utils/cancelLifecycle.ts` — single canonical reader entry point.
  Returns `"cancelled" | "restored" | "active" | "unknown"` as a
  discrete `CancellationState` type union (also exported). Resolution
  order: state.status==="cancelled" → cancelled; non-cancelled status
  + `RESTORED.md` present → restored (history-aware); non-cancelled
  status + no `RESTORED.md` → active; no / unparseable / non-string
  status state file → unknown (caller falls back to legacy
  file-presence predicate).
- **3 Layer-3 Playwright scenarios** in
  `src/test/playwright/cancellation-state-file.spec.ts`:
  state-file-only cancellation (markdown deleted); legacy fallback
  (state file deleted); state-file wins on stray `CANCELLED.md`
  alongside `status: "complete"`.

### Changed

- **`src/utils/fileSystem.ts:readSessionSets`** — bucketing precedence
  now reads `readCancellationState()` first. `"unknown"` +
  `isCancelled(dir)` legacy-fallback path emits `console.warn` naming
  the directory and pointing at `ensure_state_file` for repair.
- **`renderAccordionEmpty()`** in
  `src/providers/OrchestratorAccordion.ts` — removed two grey
  placeholder `renderGaugeSvg('unknown', ...)` elements from the
  empty-state branch (operator-directed bundle in Session 1). Empty
  state now renders only the `.acc-empty-cta` line. Loaded-state
  rendering unchanged.
- **`docs/session-state-schema.md`** — "Cancel / restore" section
  rewritten state-file-first with three new subsections (Canonical
  reader / Writer symmetry / Layer-3 coverage). Status-table
  footnote on `"cancelled"` names the state field as canonical.
  Bucketing-list bullet now reads "status === cancelled → Cancelled
  (state file wins, Set 035)".
- **`docs/ai-led-session-workflow.md`** — "Cancelling and restoring
  a session set" section reframed: canonical writers flip
  `state.status='cancelled'` AND prepend to `CANCELLED.md` in a
  single atomic boundary; hand-edit affordance points at
  `session-state.json` with markdown audit entry
  recommended-not-required. "Detection precedence" rewritten as a
  three-tier ladder. Step 1's `or CANCELLED.md present = skip`
  bullet replaced with `or status: "cancelled" = skip`.
- **`src/utils/cancelLifecycle.ts` JSDoc** — header reframed (markdown
  markers are durable audit artifacts post-Set-035); byte-equivalence
  pin cites Session 2's verified 10-row parity table; legacy
  `isCancelled()` / `wasRestored()` tagged as legacy-fallback-only
  with a pointer at `readCancellationState()` as primary entry point.

### Tests

- **10 new test cases** in `src/test/suite/cancelLifecycle.test.ts`
  under suite "cancelLifecycle — readCancellationState (Set 035
  state-file-first)" — covers the new contract + legacy fallback +
  missing/unparseable state-file edge cases.
- **6 new writer-parity test cases** in the same file under suite
  "cancelLifecycle — writer parity (Set 035 Session 2)" — covers
  LF-only newlines + no-BOM byte scan; JSON byte-equivalent with
  Python; cancel writes only status+preCancelStatus
  (deep-equality); cancel+restore round-trip; cancel timestamp
  shape; re-cancel after restore preserves original preCancelStatus.

### Tooling

- **`docs/session-sets/035-.../scripts/harvest_glossary.py`** — new
  one-shot tool that scans source files for filename-like string
  literals, groups by extension, clusters near-matches via
  Levenshtein distance (default ≤ 3) using union-find. Useful for
  cross-solution naming consistency audits.

### Known issues

- 3 pre-existing Layer-3 test-side failures in
  `src/test/playwright/session-sets-tree.spec.ts`
  (`renders ARIA tree structure with bucket grouping for an in-progress
  set`, `seeded orchestrator block renders provider sublabel in the
  accordion`, `empty-state CTA falls back to Claude installer when no
  orchestrators detected`) — test-scaffolding / locator-specificity
  issues, NOT production regressions. `renderAccordionEmpty` still
  emits `.acc-empty-cta` and `"No signal —"` text correctly. Deferred
  to Set 034 (styling iteration).

## [0.18.0] — 2026-05-21 (Set 033 — orchestrator check-out / check-in)

Ships the reader / UI / queueing side of the check-out / check-in
coordination model anchored in `session-state.json`'s `orchestrator`
block, per the Set 032 audit verdicts. Companion PyPI release:
`dabbler-ai-router 0.6.0`.

### Added

- **`dabbler.releaseCheckOut` command** ("Dabbler: Release Check-Out"
  in the Command Palette). Wraps `start_session --force` against
  the in-progress set (or, on multi-in-progress, QuickPick-selected
  set). Confirmation step required. Force-override is logged to
  `~/.dabbler/orchestrator-writer.log` by the writer.
- **Queueing / polling on check-out conflict.** New
  `CheckoutPollService` (`src/providers/CheckoutPollService.ts`)
  watches `~/.dabbler/checkout-conflicts/` for sentinel JSON files
  emitted by the Claude `SessionStart` invoker and the Codex
  config-toml watcher when `start_session` exits with
  `EXIT_CHECKOUT_CONFLICT (4)`. Surfaces a non-blocking
  information message with three actions:
  - **Poll for release** — 5s-debounced `fs.watch` on the held
    set's `session-state.json`; auto-retries `start_session` for
    the would-be holder when the set frees (uses the H4 identity
    predicate).
  - **Force override** — invokes `start_session --force`.
  - **Dismiss** — no further action.
- **`dabblerSessionSets.checkoutPollTimeoutMinutes` setting**
  (default 30, range 1..1440). On timeout, surfaces a one-time
  toast pointing at the "Release Check-Out" Command Palette
  action.
- **Multi-in-progress rendering.** The Session Sets view renders
  N in-progress sets as N per-set accordions; each has its own
  gauges + bucket counts. Single-active-set banner is gone.

### Changed

- **`dabbler.setOrchestrator` renamed to `dabbler.checkOutOrchestrator`**
  ("Check Out As…"). The implementation modules and call sites
  follow. ActionRegistry display label updated.
- **`resolveActiveSet()` replaced by `listInProgressSets()`** in
  the reader path (previously `MarkerWatchService.ts`; now
  `inProgressSetsService.ts`). Returns the array of in-progress
  `session-state.json` records sorted by `startedAt`; reads each
  set's state file directly via the existing async `fs.promises`
  scan.
- **Hook refactor (H1).** The Claude `SessionStart` hook invokes
  `python -m ai_router.start_session` rather than writing the
  `orchestrator` block directly. Failure surfaces as a toast
  (no silent retry). The Codex config-toml watcher was already
  H1-compliant (Set 029 Session 5).

### Removed

- **`.dabbler/orchestrator.json` per-set marker file** (H2 single
  source of truth — `session-state.json` is canonical):
  - Writer (`scripts/write-orchestrator-marker.js`) deleted.
  - All in-repo stale `.dabbler/orchestrator.json` files purged.
  - `docs/orchestrator-marker-schema.md` deleted; canonical schema
    is now `docs/session-state-schema.md`.

### Layer-3 tests

- `src/test/playwright/checkout-conflict.spec.ts` — refusal-error
  content (holder identity + both release paths in stderr),
  force-override (`orchestrator-writer.log` audit line), same-
  orchestrator re-attach.
- `src/test/playwright/multi-in-progress.spec.ts` — two-set
  rendering with distinct holders.
- `src/test/playwright/checkout-polling.spec.ts` — sentinel
  consumed on activation (1 passing + 1 skipped FIXME on the full
  polls-then-attaches happy path, covered exhaustively at Layer 2).
- Pre-existing 2 skipped Playwright scenarios with FIXMEs
  (release-checkout Command Palette brittleness, pre-existing
  multi-in-progress accordion-body display bug) — out of scope
  for this set.

### Migration

- **Consumer repos** receive a one-time CLAUDE.md insertion via
  `docs/cross-repo-checkout-notice.md` (authored in this set).
  Operator pulls into each manually:
  - `dabbler-platform`
  - `dabbler-access-harvester`
  - `dabbler-homehealthcare-accessdb`

### Reference

- [`docs/session-state-schema.md`](../../docs/session-state-schema.md)
  "Check-out / check-in (Set 033)" — full schema + holder identity
- [`ai_router/docs/close-out.md`](../../ai_router/docs/close-out.md)
  Section 4 — stranded-check-out recovery
- [`docs/ai-led-session-workflow.md`](../../docs/ai-led-session-workflow.md)
  "Orchestrator check-out / check-in (Set 033)" — workflow-level
  invariants

## [0.17.1] — 2026-05-19 (Set 029 Session 6 — UI affordance polish)

Polish pass before the Marketplace publish of the multi-provider work
shipped in 0.17.0. No new features; one user-visible UI change and one
hygiene cleanup. The check-out / check-in architecture migration that
came up during this session's HTML-preview iteration is deferred to a
follow-on session set (`030-orchestrator-checkout-checkin`) under
proper audit-then-spec discipline; pre-audit artifacts are preserved at
[`docs/proposals/2026-05-19-orchestrator-tracking-architecture/`](../../docs/proposals/2026-05-19-orchestrator-tracking-architecture/).

### Changed

- **`Set Orchestrator Model & Effort…` and `Open Orchestrator Writer Log`
  relegated** from the accordion-body buttons to the **right-click
  context menu** (on in-progress / always rows respectively) and the
  **Command Palette** (already registered). The accordion body is no
  longer cluttered with two buttons that don't directly affect the
  surrounding gauges, addressing the affordance-clarity feedback
  surfaced during the Session 6 HTML-preview iteration (and confirmed
  by the cross-provider consensus call run mid-session — GPT-5.4 round
  2 Q4 must-fix: "do not leave a prominently visible button with a
  label that implies stronger behavior than it actually has"). Both
  commands remain available via Command Palette under the "Dabbler"
  category and via right-click on the session-set row. `ActionRegistry`
  now has 16 row actions (was 14 — `dabbler.setOrchestrator` in group
  501 surfaces only on in-progress rows; `dabbler.openOrchestratorWriterLog`
  in group 502 is always available as a diagnostic).
- **`readCurrentMarkerForWorkspace` converted to `async`/`fs.promises`.**
  Tightens up Session 5's deferred Round-B Gemini SUGGEST: the
  force-override pre-check no longer blocks the extension host event
  loop on its session-state.json walk. Caller
  (`maybeConfirmForceOverride`) was already async; the await chain is
  well-contained. Signature is unchanged from an external perspective —
  the function isn't exported.

### Removed

- **Dead CSS.** The `.acc-actions` and `.acc-action` rules in
  [`tree.css`](media/session-sets-tree/tree.css) are removed alongside
  the HTML that produced them. The S4 M8 "indicator-action parity"
  rule retires with them — the right-click context menu subsumes that
  affordance.

### Deferred (not in 0.17.1; will land in `030-orchestrator-checkout-checkin`)

- **Check-out / check-in state machine** replacing today's multi-
  writer precedence model. Cross-provider consensus run during this
  session (Gemini Pro round 1 + GPT-5.4 rounds 1 & 2) endorsed the
  direction; the implementation requires resolving three High items
  before lock-in (writer authority, single source of truth, hard-vs-
  advisory framing) per the audit-input README at
  [`docs/proposals/2026-05-19-orchestrator-tracking-architecture/README.md`](../../docs/proposals/2026-05-19-orchestrator-tracking-architecture/README.md).
- **Multi-in-progress rendering.** Coupled to the resolver refactor
  required by the migration; ships in the same set.
- **Ambiguity banner removal.** Same — its removal is coupled to the
  resolver refactor that ships in the migration set.
- **`pushMru` MRU file race fix** from S5 Round-B SUGGEST #1. Analysis
  found the proposed promise-chain mutex would target a race that
  doesn't exist in the current sync code (the in-process race claim
  was for the *async* version of the function; cross-process races on
  the file need file-level locking, which the proposed fix doesn't
  provide). Folded into the Set 030 module rewrite where the surface
  changes anyway.

## [0.17.0] — 2026-05-19 (Set 029 Session 5 — multi-provider feature-complete)

### Added — Non-Claude orchestrator detection and manual override

- **Codex auto-detect via `~/.codex/config.toml` watcher.** Activated
  at extension start. Reads top-level `model` and `model_reasoning_effort`
  fields from Codex's TOML config, then writes a `configured-default`
  marker (medium confidence) via the shared
  `scripts/write-orchestrator-marker.js` helper. Honors the existing
  multi-writer precedence rules — a fresh `current`/`manual`/
  `last-observed` Claude or manual signal blocks the
  `configured-default` write so a Codex config change can't stomp a
  live session signal. The watcher debounces filesystem events to a
  single dispatch per 500 ms quiet window.
- **Universal manual-override quickpick (`dabbler.setOrchestrator`).**
  Replaces the Session 2 stub. Three flows in one command:
  - **MRU tuples** at the top — operator's recent
    `<provider> + <model> + <effort> + <thinking>` combinations,
    most-recent first, stored at `~/.dabbler/orchestrator-mru.json`
    (capped at 8 entries).
  - **"(set new combination…)"** triggers a multi-step picker flow
    (provider → model → effort → thinking on/off).
  - **"(copy keybindings.json snippet for current selection)"** —
    copies a `keybindings.json` fragment pre-filled with the
    most-recent tuple so the operator can hotkey-bind a
    one-keystroke "back to my preferred orchestrator" preset.
  Hotkey-bindable: callers can invoke `dabbler.setOrchestrator` with
  `{ provider, model, effort, thinking }` args to apply directly,
  bypassing the picker. **Force-override semantics:** if the helper
  detects a fresh `current`-precedence marker from another writer,
  the quickpick shows a modal "Override existing live signal from
  <writer>?" confirmation before proceeding; on accept it passes
  `--force-override` to the helper.
- **Gemini Code Assist installer shim (`dabbler.installOrchestratorHook.gemini`).**
  Per audit Q2 — Gemini Code Assist exposes no documented persisted
  state we can scrape. The command opens the manual-override
  quickpick with `provider: "google"` pre-filled. No actual hook is
  installed; the writer marker carries `signalKind: "manual"`,
  `confidence: "high"`.
- **GitHub Copilot installer shim (`dabbler.installOrchestratorHook.copilot`).**
  Per audit Q4 — Copilot's old chat-model settings keys were
  deprecated and have no current public replacement. Same shape as
  the Gemini shim, with `provider: "github"` pre-filled.
- **Smart empty-state CTA.** The "No signal — install hook" link in
  the accordion-body empty state is no longer hardcoded to Claude.
  The webview detects which orchestrators are installed locally
  (Claude Code via `~/.claude/`, Codex via `~/.codex/`, Gemini Code
  Assist + GitHub Copilot via the VS Code extension registry) and
  surfaces the right installer/preset command. If multiple are
  detected, the operator's MRU ordering wins (most-recent provider
  surfaces first); otherwise priority order is Claude → Codex →
  Gemini → Copilot. Falls back to the Claude installer link when
  nothing is detected.
- **`data-command-args` support in the webview client.** Optional
  JSON-encoded args attribute on accordion buttons gets parsed and
  forwarded through `executeCommand` postMessages so the smart CTA
  can pass `{ prefillProvider }` to `dabbler.setOrchestrator`.

### Changed

- **Webview command allowlist expanded** to include the Gemini and
  Copilot installer-shim command IDs alongside the Claude installer,
  manual-override, and writer-log openers.
- **`renderAccordionEmpty()` signature** now accepts an optional
  `EmptyCta` to drive the install-link target. Existing callers
  passing no argument fall back to the v0.16.0 Claude-installer
  default; the only in-tree caller (`renderAccordionBody`) is updated
  to plumb the detection result through.

### Removed

- **Session 2 manual-override stub** (`setOrchestratorManualStub.ts`)
  is deleted. The `dabbler.setOrchestrator` command ID stays stable —
  only the implementation changes.

## [0.16.0] — 2026-05-18 (Set 029 Session 4 — custom-tree pivot)

### Changed — Session Sets view is now a webview-rendered custom tree (BREAKING within the v0.15.0 preview)

- **`dabblerSessionSets` re-registered as a `WebviewViewProvider`.**
  Replaces the native `TreeDataProvider`. Same view id, same view
  container, same `viewsWelcome` declaration. The custom tree renders
  ARIA-compliant bucket groups + treeitem rows (`role="tree"` /
  `role="group"` / `role="treeitem"` / `aria-level` / `aria-expanded`
  / `aria-selected`) and uses a roving tabindex for keyboard nav.
- **Orchestrator gauges now live in per-row accordions.** The
  v0.14.2/v0.15.0 dedicated `dabblerOrchestratorIndicator` view is
  **retired**. The accordion body of the resolved in-progress set
  carries the v0.15.0 gauge treatment verbatim (SVG semi-circle
  gauges with IBM colorblind-safe palette, capacity bars,
  inverted-band headers, mismatch detection, "updated Xs ago"
  footer, stale stripe overlay, schema-v3 slug-mismatch fallback).
- **Indicator-action parity preserved** (per S4 M8). The accordion
  body retains Install Hook, Set Orchestrator, and Open Writer Log
  buttons. The standalone commands (`dabbler.installOrchestratorHook.claudeCode`,
  `dabbler.setOrchestrator`, `dabbler.openOrchestratorWriterLog`)
  remain registered for direct invocation via the command palette.
- **Row context menus moved to QuickPick** (per S4 Q6). The 14
  `view/item/context` entries previously in `package.json` are
  replaced by a typed `ActionRegistry` in TypeScript. Right-click,
  `Shift+F10`, and Context Menu key all open the same QuickPick
  populated from `ActionRegistry.applicableActions(set, supports)`.
  UX divergence from a native context menu, accepted in v1 per
  audit; v1.1 may revisit if feedback flags it.
- **Multi-window observation** (per pivot synthesis): both VS Code
  windows that have the same workspace open render the same per-set
  marker. Freshness cue via the existing "updated Xs ago" footer
  in the gauge body.
- **Ambiguity banner** (per S4 Q8 = a+c): when the walk-up resolver
  returns `multiple-in-progress-sets`, a banner above the In Progress
  bucket says "Multiple in-progress sets — orchestrator info hidden.
  Open writer log." S3's silent fail-close behavior preserved for
  `no-in-progress-set` and `no-docs-session-sets`.

### Added — file structure

- `src/providers/CustomSessionSetsView.ts` (~500 LOC): the new
  `WebviewViewProvider`. Owns lifecycle, message protocol, snapshot
  serialization.
- `src/providers/OrchestratorAccordion.ts` (~430 LOC, extracted):
  pure render helpers — `renderGaugeSvg`, `describeMarker`,
  `describeRecommendation`, mismatch helpers, `escHtml`, the visual-
  treatment matrix. No `vscode.*` lifecycle / filesystem watcher
  coupling.
- `src/providers/MarkerWatchService.ts` (~395 LOC, extracted): the
  marker reader, per-set marker watcher, state-watcher,
  workspace-folder listener, polling backstop, slug validation.
  Emits typed events; presentation-agnostic.
- `src/providers/ActionRegistry.ts` (~80 LOC): the 14 row-action
  registry with typed predicates. Single source of truth for action
  applicability.
- `src/providers/suppressionState.ts` (~60 LOC): tuple-keyed
  (slug, marker.updatedAt) suppression reducer for the manual-
  collapse "current occurrence only" behavior.
- `src/types/sessionSetsWebviewProtocol.ts` (~130 LOC): typed
  discriminated unions for host↔webview messages with monotonic
  version field. Prevents stale-render races from out-of-order
  watcher/polling events.
- `media/session-sets-tree/client.js` (~280 LOC): webview-side
  rendering, kbd nav, ARIA, contextmenu/Shift+F10/Context Menu key
  dispatch, monotonic-version snapshot drop, defense-in-depth
  HTML escaping.
- `media/session-sets-tree/tree.css` (~270 LOC): tree shell styling
  (bucket headers, row hover/focus/selection, accordion body) plus
  the lifted v0.15.0 gauge CSS.

### Added — test coverage

- Layer-2 unit tests: `actionRegistry.test.ts`,
  `suppressionState.test.ts`, `markerWatchService.test.ts`. Run via
  `npm run test:unit`; complement the Layer-3 Playwright smoke.
- Layer-3 Playwright: `session-sets-tree.spec.ts` replaces the
  retired `treeView.spec.ts` + `orchestrator-indicator.spec.ts`.
  Covers ARIA tree structure, bucket grouping, welcome panel,
  HTML-escape XSS path, loading→ready transition.
- `electronLaunch.openSessionSetsView` updated to return a
  `FrameLocator` traversing the two-level webview iframe stack
  (outer sandbox + inner content frame).

### Removed

- `src/providers/SessionSetsProvider.ts` (deleted; helpers were
  already in `SessionSetsModel` after S3).
- `src/providers/orchestratorIndicatorProvider.ts` (deleted; helpers
  moved to `OrchestratorAccordion.ts` + `MarkerWatchService.ts`).
- `src/test/playwright/treeView.spec.ts` + `orchestrator-indicator.spec.ts`
  (logic ported to `session-sets-tree.spec.ts`).
- `src/test/suite/cancelTreeView.test.ts` + `src/test/suite/e2e/`
  (TreeView-specific @vscode/test-electron tests; mechanism is
  obsolete with the pivot. Bucketing/sort invariants already
  covered by `sessionSetsProvider.test.ts` repointed to
  `SessionSetsModel` in S3).
- `package.json` `dabblerOrchestratorIndicator` view entry and the
  14 `view/item/context` rules (now driven by `ActionRegistry` per
  S4 M2).

### Risks (per S4 audit synthesis)

- R10 (focus/a11y): top-tier risk per GPT-5.4. Mitigation: WAI-ARIA
  tree pattern + Layer-3 kbd nav coverage.
- R11 (QuickPick UX divergence): mid-tier. Mitigation: theme-aware,
  keyboard-navigable; v1.1 custom HTML menu if needed.
- R12 (invalid interactive nesting): mitigated by M1 DOM fix
  (focusable container, not `<button>` wrapping accordion body).
- R13 (XSS via marker payload): mitigated by mandatory `escHtml()`
  on every dynamic webview interpolation + Layer-2/Layer-3 test
  coverage.
- R14 (message-ordering race): mitigated by monotonic version field
  on every render message (webview drops out-of-order).

### S4 custom-tree implementation audit (mid-Set 029, 2026-05-18)

- Authored S4 pre-session audit at
  [`docs/proposals/2026-05-18-custom-tree-implementation/`](../../docs/proposals/2026-05-18-custom-tree-implementation/)
  per memory `feedback_audit_then_spec_for_substantial_features`.
- Cross-engine consensus: Gemini Pro (router, $0.025) + GPT-5.4
  (manual paste in GitHub Copilot, $0.00) — both reviewers ratified
  all 11 implementation-shape questions (Q1–Q11) at proposed defaults.
- GPT-5.4 added 8 must-fix tightening items: focusable-treeitem DOM
  (not `<button>`-wrapped), typed `ActionRegistry`, versioned
  monotonic message protocol, presentation-agnostic
  `MarkerWatchService`, mandatory `escHtml()` on dynamic webview
  text, Layer-2 unit coverage for new logic, exact suppression-key
  tuple shape, and indicator-view retirement gated on action parity.
- Gemini added: Round-B verification pre-planned (single-round
  forecast was unrealistic for ~1500 LOC of new code); type-ahead
  search marked as v1.1 TODO.
- Spec.md Section 4 of 6 rewritten as 20-step implementation plan;
  Risks section grew by 5 (R10–R14: focus/a11y top-tier, QuickPick
  UX mid-tier, invalid interactive nesting, XSS via marker payload,
  message-ordering race); Total estimated cost section updated.
- No code changes shipped; mid-set audit only. Implementation runs
  as Session 4 ship under v0.16.0.

## [0.15.0] — 2026-05-18 (Set 029 Session 3 — per-session-set identity)

### Changed — orchestrator-marker identity model (BREAKING within the v0.14.2 preview)

- **Marker schema bumped to v3.** New top-level `sessionSetSlug` field
  carries the slug of the session set the marker belongs to. The
  reader validates `sessionSetSlug` against the resolved set before
  rendering; a mismatch falls back to the empty-state CTA (treats the
  marker as orphaned).
- **Per-session-set marker path.** Markers now live at
  `<workspace>/docs/session-sets/<slug>/.dabbler/orchestrator.json`
  instead of the legacy global `~/.dabbler/current-orchestrator.json`.
  Three parallel VS Code windows on three different consumer repos
  now render their own correct orchestrator state — the cross-window
  contamination bug from the v0.14.2 preview is eliminated.
- **Walk-up resolver in `scripts/write-orchestrator-marker.js`.** The
  writer walks up from `cwd` looking for `docs/session-sets/`, then
  scans subdirectories for the single set whose `session-state.json`
  reports `status: "in-progress"`. The reader runs the same algorithm
  rooted at the workspace folder.
- **Fail-closed posture.** When zero or more than one in-progress
  sets are resolvable (or no `docs/session-sets/` directory is reachable
  from `cwd`), the writer SKIPS the write and appends a diagnostic
  line to `~/.dabbler/orchestrator-writer.log` (which stays global so
  one log captures every writer attempt across every session set).
  No workspace-level orphan marker is created. The renderer surfaces
  its existing empty-state CTA on the same conditions.
- **Watcher re-binding on set transitions.** The indicator now watches
  every workspace `docs/session-sets/*/session-state.json` file in
  addition to the resolved per-set marker, so close-out flips and
  start_session events trigger an immediate re-resolution + re-render.
- **`.gitignore` self-protection.** On first write, the writer drops
  a `.gitignore` containing `*\n!.gitignore\n` into the per-set
  `.dabbler/` directory. The workspace's root `.gitignore` does not
  need to be patched for the marker file to stay untracked —
  consumer repos inherit the protection automatically. This canonical
  repo's `.gitignore` also lists `docs/session-sets/*/.dabbler/` as
  belt-and-suspenders.
- **`SessionSetsModel` data-layer extraction.** Pulled `progressText`,
  `isCurrentSessionInFlight`, `iconUriFor`, `needsMigrationBadge`,
  `forceClosedBadge`, `bucketSets`, `sortBucket`, and friends out of
  `SessionSetsProvider.ts` into `src/providers/SessionSetsModel.ts`.
  The provider is now a thin VS Code adapter; the model is the
  canonical home and is what the Set 029 S4 custom webview tree will
  consume. Existing callers continue to import from
  `SessionSetsProvider` via re-exports — no breakage.

### Removed

- **Legacy global marker path.** `~/.dabbler/current-orchestrator.json`
  is no longer read or written. Operators who installed the v0.14.2
  Claude Code hook must re-run `Dabbler: Install Orchestrator Hook
  (Claude Code)` to pick up the new walk-up resolver in the helper
  script (the installer is idempotent; helper-script path unchanged).
  Acceptable because v0.14.2 never shipped to Marketplace — no
  external consumer is affected.

### Known limitations

- **Wrong-set attachment (R8).** A stale `session-state.json` that
  lingers as `in-progress` after a forgotten close-out causes the
  walk-up resolver to attach the marker to the wrong work. Mitigation
  in this release: the indicator's hover tooltip surfaces the
  resolved set slug so the operator can spot the mismatch. Set 029 S4
  may add a small "attached to: \<slug\>" badge in the gauge frame.
- **`.gitignore` auto-patch (R9).** Workspaces that haven't been
  re-initialized still have their root `.gitignore` un-patched. The
  per-set `.dabbler/.gitignore` self-protection covers this case —
  the marker file stays untracked even without the root patch.

### Documentation

- **`docs/orchestrator-marker-schema.md`** — new file documenting the
  v3 marker shape, the per-set path, the walk-up resolver algorithm,
  the fail-closed posture, and the migration from the legacy v2
  global marker.

### Set 029 mid-set pivot (2026-05-18, S3 spec basis)

Cross-provider audit reshaped Set 029 from 4 → 6 sessions. Audit +
decisions:
[`docs/proposals/2026-05-18-custom-tree-pivot/`](../../docs/proposals/2026-05-18-custom-tree-pivot/)
(proposal.md, GPT-5.4 + Gemini Pro consensus, synthesis.md,
s3-spec-delta.md). The custom-tree pivot (replacing the native
`dabblerSessionSets` TreeView with a webview-rendered accordion that
embeds the gauges into each in-progress set's row) is S4 with its own
pre-session audit. Non-Claude provider detection is S5; README +
Marketplace publish is S6.

## [0.14.2] — 2026-05-18 (Set 029 Session 2 — orchestrator indicator gauges, Claude-only v1 preview)

### Added — Set 029 Session 2 deliverables (Claude Code surface only)

- **Orchestrator Indicator webview view.** New "Orchestrator" view
  pinned above the Session Sets tree in the Dabbler AI Orchestration
  view container. Renders two side-by-side semi-circle CSS gauges
  driven by `~/.dabbler/current-orchestrator.json`:
  - **Left gauge: Model.** Needle position encodes
    tier-within-provider (low/mid/flagship → red/yellow/green per
    Set 029 D5 — red=warning, green=preferred — inverts the
    conventional "red=expensive" mapping because the operator's
    stated failure mode is *forgetting to switch back up*, not
    overspending).
  - **Right gauge: Effort.** Five normalized levels (Low / Medium /
    High / Extra-High / Max) plus a binary Thinking-on LED.
- **Visual-treatment matrix per signalKind** (Set 029 audit
  §"Visual treatment by signalKind" REVISED 2026-05-18):
  - `current`: solid fill + solid rim + no badge
  - `configured-default`: ~85% opacity + dashed rim + "DEFAULT" pill
  - `last-observed`: hollow rim + filled needle + clock-icon overlay
    + "(last /think Xm ago)" suffix
  - `manual`: solid fill + operator-icon overlay
  - **stale** (signal-agnostic, ≥`stalenessMaxSec` default 8h):
    diagonal-stripe overlay at 50% opacity over whatever the
    underlying treatment is. No install-CTA on stale (only on
    missing marker, per audit Q6).
- **Tooltip copy embeds confidence explicitly:** "live signal (high
  confidence)", "live signal (low confidence — hook payload missing
  model)", "configured default (medium confidence — does not track
  runtime changes)", "last observed Xm ago via /think (high
  confidence in detection, but may not reflect current message)",
  "set manually (high confidence)".
- **`Dabbler: Install Orchestrator Hook (Claude Code)` command.**
  Idempotently adds `SessionStart` (matchers: startup / resume /
  clear / compact) and `UserPromptSubmit` hooks to
  `~/.claude/settings.json` that pipe the hook payload to
  `scripts/write-orchestrator-marker.js`. The SessionStart hook
  writes `signalKind: "current"` + Medium effort default; the
  UserPromptSubmit hook detects `/think` / `/megathink` /
  `/ultrathink` prefixes in the prompt and updates effort to
  `last-observed`. Re-running the command upgrades the helper path
  in place; foreign hooks the operator may have configured are
  preserved verbatim.
- **`Dabbler: Set Orchestrator Model & Effort` command (stub).**
  Surfaces a "coming in the next release (Session 3 of Set 029)"
  message with a one-click jump to the Claude installer. The full
  MRU + multi-step + hotkey-bindable implementation lands in 0.14.3.
- **`Dabbler: Open Orchestrator Writer Log` command.** Opens
  `~/.dabbler/orchestrator-writer.log` for diagnosing skipped marker
  writes (e.g., a Codex configured-default signal blocked by a fresh
  Claude SessionStart per the multi-writer precedence policy).
- **`scripts/write-orchestrator-marker.js` helper.** Multi-mode
  marker writer:
  - `--mode session-start` — full marker write with model + Medium
    default effort. Confidence-low producer rule: if the payload's
    `.model` is missing/null/unparseable, emits `confidence: "low"`
    + `model: "unknown"` + `modelDisplayName: "Claude (model unknown)"`
    so the tooltip can surface the low-confidence reason.
  - `--mode user-prompt-submit` — preserves top-level signal, updates
    only `effort.*` based on the detected `/think*` prefix. Bootstraps
    a Medium-default Claude marker if none exists. Exits cleanly
    (no write) on prompts without a `/think*` prefix.
  - `--mode manual` — sets `signalKind: "manual"` + `confidence: "high"`.
  - `--mode configured-default` — sets `signalKind: "configured-default"`
    + `confidence: "medium"`. Used by Session 3's Codex watcher.
  - `--force-override` — bypasses the precedence check (manual
    quickpick uses this with operator confirmation).
- **Multi-writer precedence** (Set 029 audit §"Multi-writer
  precedence"): every writer reads existing marker, compares
  signalKind precedence (`current` > `manual` > `last-observed` >
  `configured-default`), re-reads immediately before the atomic
  write+rename (to close the TOCTOU race window), and skips the
  write if the proposed signal is weaker than a fresh existing
  signal. Stale signals (>`stalenessMaxSec`) never block a fresh
  write. Skipped writes are appended to
  `~/.dabbler/orchestrator-writer.log` with `{timestamp, writer,
  proposed, existing, reason}` for operator diagnostics.
- **Windows-aware retry loop on atomic write** (Set 029 R5 REVISED
  2026-05-18): 5 attempts total (initial + 4 retries) at 50 / 200 /
  600 / 1200 ms backoff between attempts, ~2050 ms total ceiling.
  Handles `PermissionError` / `EBUSY` contention with the VS Code
  file watcher on `~/.dabbler/current-orchestrator.json`.
- **Effort resets to Medium on every `SessionStart`** (Set 029 R7
  pre-implementation verification PASSED 2026-05-18 via official
  Claude Code hooks docs at https://code.claude.com/docs/en/hooks):
  `/clear` fires `SessionStart` with `source: "clear"` AND
  `/clear` is a fresh-session boundary (`/think*` is per-message,
  not a persistent session setting). Both R7 conditions are TRUE,
  so the SessionStart hook clobbers any existing `last-observed`
  effort signal back to Medium across all four source values
  (`startup`, `resume`, `clear`, `compact`).

### Known limitations (Claude-only v1 preview)

- **Starting model only.** The SessionStart hook fires on session
  boundaries (startup / resume / clear / compact) — mid-session
  `/model` changes are NOT auto-detected in v1 because the Claude
  Code hook payload's `model` field only exists on `SessionStart`,
  not on per-turn hooks. Use `Dabbler: Set Orchestrator Model &
  Effort` as the recovery path when this happens (lands fully in
  Session 3 of Set 029; stub in 0.14.2).
- **Container height cannot be guaranteed.** Per audit S3, VS Code's
  `contributes.views` schema has no `initialSize` property; ordering
  and sizing are best-effort. The webview CSS sizes content to fit
  within 100px, but if the operator has previously dragged the view
  divider, VS Code restores that height. To reset, drag the divider
  back. Content remains scrollable (`overflow: auto`) if compressed
  below 100px.
- **Non-Claude orchestrator surfaces (Codex, Gemini Code Assist,
  GitHub Copilot) ship in 0.14.3** (Session 3 of Set 029). v1 marker
  schema supports them, but the writers and config-file watchers
  are not yet implemented. Operators using non-Claude surfaces will
  see the "No signal — install hook" empty state until they manually
  seed the marker file (or until 0.14.3 ships).
- **Codex config.toml watcher and the universal manual-override
  quickpick (MRU + hotkey-bindable args + force-override
  confirmation) all ship together in 0.14.3.** The 0.14.2 stub for
  `Dabbler: Set Orchestrator Model & Effort` surfaces an
  informational dialog rather than a quickpick.
### Post-S2 polish — operator-feedback round 2 (2026-05-18)

After viewing the standalone `C:\temp\orchestrator-gauges-preview.html`
that Session 2 generated, the operator flagged three more issues and
asked for the mismatch warning to be wired up. All addressed before
Session 3:

- **Container query replaces `@media (max-width: 260px)`.** The
  responsive wrap fired against the BROWSER viewport, not the panel
  width — useless in a wide browser window where only the side-bar
  panel was being resized (the failure mode the operator caught in
  the preview). Switched to `@container (max-width: 260px)` with
  `container-type: inline-size` on `.container`. The wrap now fires
  when the panel itself narrows, regardless of browser viewport.
- **Thinking LED repositioned to the gauge wrapper, not the cell.**
  The LED was at `right: -3px` relative to `.gauge-cell`, but the
  cell stretches to the grid column width (~140px+), so the LED was
  floating in the column gap rather than next to the gauge — looked
  like the LED wasn't there at all. Introduced a `.gauge-svg-wrap`
  positioned div around the SVG; the LED, clock-overlay, and
  operator-overlay now anchor to the gauge's top-right corner.
- **Switched to IBM colorblind-safe categorical palette.** The
  audit-locked D5 red→green polarity ("Haiku is red, Opus is green")
  was semantically wrong — Haiku is the right pick for cheap tasks,
  not a failure state. Replaced with the IBM 5-color colorblind-safe
  palette (`#648FFF` blue, `#785EF0` purple, `#DC267F` magenta,
  `#FE6100` orange, `#FFB000` yellow). Tiers and effort levels both
  draw from this palette; gauge color is now purely categorical
  encoding (which level, not good/bad). The Thinking LED also moved
  to IBM purple when on.
- **Mismatch badge driven by `ai-assignment.md`.** When the active
  session set's `ai-assignment.md` recommends a different
  orchestrator than the current marker (provider, model, OR effort),
  a `≠ recommended` badge appears next to the last-updated annotation
  at the bottom of the indicator. Tooltip enumerates which axes
  differ. **Valence-neutral by design** per operator directive:
  higher-than-recommended is sometimes intentional (extra credits,
  task harder than anticipated), lower might be intentional too.
  The badge surfaces the difference; the operator decides. No color
  warning. The badge is sourced from `ai-assignment.md` parsed via
  a regex against the `## Session N` heading + `### Recommended
  orchestrator` block; defensive — any parse failure (missing file,
  malformed text) silently falls back to no badge.

The audit-locked D5 ("red = low-tier, green = flagship") phrasing is
now **superseded** alongside D3 (the 100px → 150px revision earlier
in S2). Both are documented as in-flight design relaxations the
operator drove during on-device review; the audit-summary.md still
shows the original D3/D5 text with revision notes pointing at this
CHANGELOG.

### Mid-S2 sizing + responsive-wrap revision (operator feedback 2026-05-18)

After seeing the rendered gauges in the Playwright diagnostic, the
operator flagged two issues that were addressed in-session:

- **Effort gauge "Medium" rendered with a too-short color arc.**
  Medium's needle was at -120° (~1/3-filled arc) while the Model
  gauge for Opus rendered at -30° (~5/6-filled arc) — a jarring
  visual imbalance. Re-centered the 5-level effort scale so Medium
  sits at the gauge center (-90°) with the other levels redistributed
  around it: Low -150°, High -60°, Extra-High -35°, Max -15°. Medium
  is now the "neutral half-fill" default that matches the design
  intent (it's the lagging-signal-resistant fallback per Q1).
- **Gauges + fonts bumped ~40-50% for legibility.** Gauge SVG width
  70 → 100px (height 54px), gauge-cell font 10 → 14px, gauge-suffix
  9 → 12px, last-updated 9 → 12px, empty-state 11 → 14px,
  default-pill 8 → 10px, clock/operator overlays 11 → 14px, thinking
  LED 7 → 10px. Container max-height bumped 100 → 150px to match.
- **Responsive wrap added.** When the panel is below 260px wide, the
  CSS grid switches from `1fr 1fr` to single-column so the second
  gauge stacks below the first instead of being squished into an
  unreadable sliver. Matches operator's stated workflow of
  resizing side-bar panels regularly.

### Implementation notes

- **Spec drift correction (versioning).** Set 029 spec.md Session 2
  step 8 directed a 0.13.17 → 0.13.18 bump, authored before Set 030
  shipped its 0.14.x line. Current is 0.14.1; this release bumps
  patch to 0.14.2. The spec-locked S3 → 0.14.0 and S4 → 0.14.1
  progression shifts to S3 → 0.14.3 and S4 → 0.14.4 (or 0.15.0 if
  the feature warrants a minor at publish).
- **Playwright tests live at `src/test/playwright/`,** not the
  prospective `tests/playwright/` the spec text mentioned. Aligned
  to the existing `playwright.config.ts` `testDir`. Seven scenarios
  added in `orchestrator-indicator.spec.ts`: current Opus, low-tier
  Haiku, low-confidence tooltip, last-observed effort with clock
  overlay + elapsed suffix, configured-default with DEFAULT pill
  (and NO stripes — REVISED 2026-05-18 audit decision), 9h-stale
  state, empty-state CTA, plus a non-Electron helper-precedence
  smoke that runs the script directly.

## [0.14.1] — 2026-05-17 (GA hotfix — Linux build casing)

### Fixed

- **Linux CI build failure: `SessionSetsProvider.ts` import casing.**
  The 0.14.0 commit normalized five imports to the lowercase form
  `./providers/sessionSetsProvider` while the file on disk in git is
  `SessionSetsProvider.ts` (capital S). On Windows this worked because
  the filesystem is case-insensitive; on Linux runners the lowercase
  import resolved to nothing and esbuild errored with "Could not
  read from file: .../providers/sessionSetsProvider.ts." This hotfix
  reverts the five imports to capital `SessionSetsProvider`. Affected
  files: `src/extension.ts` and four test files under `src/test/`.
- The `vsix-v0.14.0` tag's CI build never produced a Marketplace
  artifact; 0.14.1 is the first Marketplace-published version of the
  Session 5 deliverables. Functionally identical to 0.14.0 as
  documented below.

## [0.14.0] — 2026-05-17 (GA — never published; superseded by 0.14.1)

### Added — Session 5 deliverables

- **In-extension lazy migration UX for v2 → v3 state files.** Tree
  rows whose `session-state.json` is still v2 (or broken-v3) render
  a "(needs migration)" badge. Right-clicking exposes a new
  "Migrate to v3 schema" command with a quickpick offering three
  strategies: "Use spec.md headings" (regex, zero cost, default),
  "Use AI to refine titles" (routes via `ai_router`,
  ~$0.05/spec, opt-in with cost-confirmation modal), and "Use
  generic labels" (fallback). All three strategies share the same
  Python migrator entry point (`migrate_one_set`) via subprocess,
  so the in-extension migrator and the bulk CLI emit identical
  files set-for-set.
- **AI failure modes get kind-specific notifications.** Per
  cross-provider design audit (2026-05-17), each AI-strategy
  failure has its own action code and operator-actionable
  message: missing provider credentials (instructs which env var
  to set), provider error (rate limit / network — instructs to
  retry), bad output (the model returned non-JSON or wrong shape
  — instructs to retry once or fall back to regex), count
  mismatch (the model returned the wrong number of titles —
  instructs to edit spec.md or use deterministic strategies).
  Distinct from malformed-input-state errors so "your file is
  broken" never overlaps with "the model answered badly."
- **Activation-time scanState lifecycle ("loading" → "ready").** A
  new `ScanState` manager publishes a `dabblerSessionSets.scanState`
  context key. The tree provider renders a "Setting up your
  project…" sentinel TreeItem with the Dabbler icon during the
  loading window; the `viewsWelcome` "No session sets" CTA is now
  gated on `scanState == ready`, eliminating the welcome-CTA
  flash on first activation. The setImmediate flip happens on the
  same tick activation returns, so the loading window is brief on
  warm filesystems and unmissable on cold ones.

### Changed

- Mock SessionSet objects in the test suite gained the new
  required `needsMigration` field. The `SessionSet.needsMigration`
  flag is set by `readSessionSets()` whenever the parsed state
  file lacks `schemaVersion: 3` or has v3 but with a missing
  `sessions[]` array — the same heuristic the bulk migrator's
  ACTION_SKIPPED_MALFORMED case uses.

### Release notes

- **`0.14.0` is the Session 5 GA release.** Published to the
  Marketplace in lockstep with `dabbler-ai-router` 0.4.0 so the
  in-extension migrator's AI-strategy quickpick connects to a
  Python migrator that knows how to handle `--strategy ai`.
- Operators upgrading from any prior 0.13.x version see no
  disruption — v2 state files continue to render correctly; the
  new badge surfaces sets that *could* be migrated, but migration
  remains operator-driven. No automatic background rewrites.

## [0.14.0-rc.1] — 2026-05-17 (release candidate, not published)

### Added

- **`session-state.json` schema v3 support (Set 030).** The Session
  Set Explorer reads v3 files via the new `progress.ts` helper
  (Session 1); the TypeScript writer in `sessionState.ts` emits the
  v3 dual-write shape from Session 2. Status terminology now unified
  on `"complete"` across the JSON schema and the operator-visible
  Explorer display.

### Changed

- **Explorer label: "Done" → "Complete" (Set 030 Session 3, per
  spec D3).** The fourth bucket header in the Session Sets Explorer
  is now "Complete" (was "Done"). Aligns the tree's vocabulary with
  the v3 schema's `status: "complete"`. The TypeScript
  `SessionState` union literal followed the same rename across 24
  test fixtures.
- **v2 state files render correctly during the migration window.**
  The Explorer's read path is permanently v2-tolerant; the tree
  provider's count-derivation uses `read_progress()` (a new TS
  helper) so v2 files with missing `completedSessions[]` no longer
  bucket as "In Progress" — they now bucket correctly based on the
  v3 invariant projection (closed sets to Complete with [FORCED]
  badge per the v2-bare-snapshot rule from Session 3).

### Schema

- The extension's `SessionState` types and reader path now use the
  v3 `sessions[]` ledger internally. The legacy
  `currentSession` / `totalSessions` / `completedSessions` fields
  are read only through approved compatibility helpers (D13 lint
  rule, enforced by the Mocha suite).

### Release notes

- **`0.14.0-rc.1` is the Session 4 release candidate.** Not
  published to the Marketplace. The GA build (`0.14.0`) ships with
  Session 5 after the in-extension migration UX (loading state +
  per-set "(needs migration)" badge + Migrate-to-v3 command) lands.
  Publishing the RC would expose operators to v2 state files
  without the lazy-migration UX, so the publish moves to S5.
- Internal smoke test only: `npx vsce package` + side-load the
  VSIX into a clean VS Code instance.

## [0.13.17] — 2026-05-16

### Changed
- **Electron launch environment: blocklist → allowlist (Set 028 Session 2).** 
  Previously, `_electronEnv()` started from full `process.env` and blocked only
  known VS Code IPC vars (`ELECTRON_RUN_AS_NODE`, `VSCODE_*` prefix). Now uses
  an explicit allowlist of safe vars: universal (PATH, HOME, TEMP, LANG, TERM),
  Windows-specific (SYSTEMROOT, APPDATA), and GUI/locale (DISPLAY,
  WAYLAND_DISPLAY, DBUS_SESSION_BUS_ADDRESS, XDG_RUNTIME_DIR, etc.). This
  guards against future IDE host pollution if new IPC vars are added. Blocklists
  are brittle; allowlists are maintainable.

## [0.13.16] — 2026-05-16

### Added
- **Layer 2 tree-provider e2e harness (Set 027 Session 3).** New suite
  at `src/test/suite/e2e/` (5 test files, 20 scenarios) drives the
  Python harness shim through real start/close CLIs and asserts on
  `SessionSetsProvider.getChildren()` output. Covers happy-path,
  cancel/restore, force-close, multiset, and sibling-worktree
  bucketing. Pins two pre-existing drift classes: (1) fresh-set
  `completedSessions[]` omission disables Set 022's in-flight
  annotation on session 1; (2) `isMidSetComplete` downgrades
  force-closed mid-set snapshots to In Progress regardless of
  `forceClosed` / `status` (truthful-display invariant). Neither
  shipped a fix in this set — both deserve targeted reader/writer
  work.
- **Layer 3 Playwright Electron rendering smoke (Set 027 Session 4).**
  New suite at `src/test/playwright/treeView.spec.ts` (5 scenarios)
  launches a real VS Code Electron instance via Playwright's
  `_electron.launch`, opens the Session Sets activity-bar view, and
  asserts on rendered text — bucket headers (`In Progress (N)`,
  `Not Started (N)`, `Done (N)`, `Cancelled (N)`), `[FORCED]` badge,
  `session N in flight` annotation, `N/N` progress text. Bypasses
  the @vscode/test-electron runner (broken on Windows 11 + VS Code
  1.120 since Set 027 Session 3) by driving the cached `Code.exe`
  binary directly. Runs in ~90s for 5 tests.
- **`test:playwright` npm script** — `npm run test:playwright` runs
  the Layer 3 suite. Each test owns a fresh user-data-dir and
  extensions-dir; tests run serially (workers=1) to avoid
  user-data-dir lock contention.

### Changed
- **Extension shipped against `ai_router` 0.3.1** (was 0.3.0). 0.3.1
  is functionally identical to 0.3.0 for PyPI consumers — the patch
  bump exists to let the extension's version floor track the
  repo-side test harness Set 027 added (`ai_router/tests/e2e/`),
  which is excluded from the published wheel. No public-API changes.

## [0.13.15] — 2026-05-15

### Removed
- **`outsourceMode` config field and the entire queue-mediated verifier
  daemon path (Set 026 Session 1).** The `OutsourceMode` TypeScript
  type, the `outsourceMode` field on `SessionSetConfig`, the `Mode:
  outsource-<x>` tooltip line, and the `modeBadge` text are gone.
  Specs that previously declared `outsourceMode: first` or `last` will
  have the field ignored on read; no behavior change for first-mode
  consumers since first was the default.
- **Reversal of v0.13.14's "the CLIs stay" promise.** v0.13.14's
  CHANGELOG noted the Provider Queues / Heartbeats *views* were
  removed but said the underlying Python CLIs would stay. v0.13.15
  removes those CLIs (`python -m ai_router.queue_status`,
  `python -m ai_router.heartbeat_status`,
  `python -m ai_router.queue_db`, `python -m ai_router.daemon_pid`,
  `python -m ai_router.orchestrator_role`,
  `python -m ai_router.verifier_role`,
  `python -m ai_router.restart_role`,
  `python -m ai_router.role_status`,
  `python -m ai_router.capacity`) along with the underlying modules.
  Justification: Marketplace download count remains at 3 (all
  operator's own); the cost of carrying unused infrastructure
  exceeded the cost of a fast reversal. Restoration is git-revert-able
  from Set 026 Session 1.

### Changed
- **Extension shipped against `ai_router` 0.3.0** (was 0.2.5). The
  router package's breaking change is the public removal of
  `ModeConfig`, `OUTSOURCE_MODES`, `ROLE_VALUES`,
  `DEFAULT_OUTSOURCE_MODE`, `parse_mode_config`, `read_mode_config`,
  `validate_mode_config`, `QueueDB`, `VerifierDaemon`,
  `OrchestratorDaemon`, and the `mode=` / `queue_base_dir=` parameters
  on `route()`.

### Notes
- **Partial release — Session 1 of Set 026 only.** The extension
  bumps to v0.13.15 to reflect the breaking change in the TypeScript
  surface, but docs scrubs (workflow doc, adoption-bootstrap,
  authoring-guide, close-out.md, spec-md-schema) and the 26 historical
  `spec.md` `outsourceMode:` config-line scrubs are deferred to a
  follow-up session. The acceptance criterion "zero hits for
  outsourceMode / queue_db / verifier daemon / subscription cli via
  `git grep`" is NOT yet satisfied — narrative references remain in
  docs and historical specs. Sessions 2–6 of Set 026 (YAML schema,
  resolver, config-editor webview, sections, significance flagging,
  release) are the rest of the work.

### Added (Session 7 — wizard integration + test notification + release)

- **Wizard "Configure AI Router" button** — `Dabbler: Get Started` now includes
  a "Configure AI Router" button that opens the config editor directly. Wired
  via a new `openConfigEditor` webview message case in `WizardPanel.ts`.
- **"Send a test notification now" button (§5 Notifications)** — the button that
  was rendered but disabled in Session 5 is now enabled and wired. Clicking it
  spawns a Python subprocess that calls `send_pushover_notification()` from
  `ai_router/notifications.py`, using the API-key and user-key env var names
  configured in `local-overrides.yaml` (defaulting to `PUSHOVER_API_KEY` /
  `PUSHOVER_USER_KEY`). Success surfaces the Pushover request ID via an info
  notification; failure surfaces the error message. The Python process inherits
  the VS Code process environment, so both standard and custom env var names
  resolve correctly.
- **`docs/quick-start.md` — "Configuring your project" section** — new section
  covering the config editor command, a table of all six sections, and the
  shared/local split for sensitive fields.
- **`docs/adoption-bootstrap.md` — "Configuring the AI router visually" closing
  pointer** — Step 9 closing pointers (Full tier) now include the config editor
  as the recommended ongoing-tuning surface alongside the local-overrides note.
- **`CLAUDE.md` — Router-config editor subsection** — documents the editor's
  file layout and key files for future session-level context; version line
  updated to v0.13.15.

### Added (Session 6 — significance flagging)

- **`dabbler.flagDecisionForReview` command** — operator-invoked input box
  prompts for a one-line reason, appends one JSON line to the active
  session set's `decision-review-queue.jsonl`. With no in-progress set,
  surfaces an info notification and exits cleanly. The "Run command
  now..." button in the config editor's §4 section is now wired to
  this command unconditionally (the Session-5 graceful-fallback branch
  is gone).
- **`dabbler.scanAnnotationsForActiveSet` command** — walks workspace
  source files (ts/tsx/js/py/go/rs/java/cs/cpp/sh/yaml/toml/...) for
  `# @dabbler:outsource-review("...")` or `// @...` annotations,
  deduplicates against the existing queue (file+line+reason), and
  appends new findings. Honors
  `local-overrides.yaml → decision_review.honor_annotations` (default
  `true`; setting `false` makes the scan a no-op with an info
  notification).
- **`src/configEditor/annotationParser.ts`** — pure annotation regex
  parser. `findAnnotations(text, filePath)` returns one entry per match
  with `{ts, reason, source: "annotation", file, line}`; supports
  escaped quotes and backslashes inside the reason and CRLF line
  endings. `deduplicateAnnotations(incoming, existing)` filters out
  collisions keyed on `file+line+reason`.
- **`src/commands/decisionReviewQueue.ts`** — pure helpers shared by
  both commands (`appendQueueEntry`, `findActiveSessionSetDir`,
  `QueueEntry` type). Split from the vscode wiring so the helpers can
  be unit-tested via plain mocha + ts-node.
- **`src/commands/annotationScanner.ts`** — pure helpers for the scan
  command (`scanFilesForAnnotations`, `loadHonorAnnotationsToggle`,
  `loadExistingQueueEntries`, `SCAN_GLOB`, `SCAN_EXCLUDE_GLOB`). Same
  unit-testability rationale.

## [0.13.14] — 2026-05-15

### Removed
- **Provider Queues and Provider Heartbeats tree views (Set 024).** Both
  views, their five commands
  (`dabblerProviderQueues.refresh` / `.openPayload` / `.markFailed` /
  `.forceReclaim`, `dabblerProviderHeartbeats.refresh`), their menu
  contributions, and their six configuration properties under
  `dabblerProviderQueues.*` and `dabblerProviderHeartbeats.*` are gone.
  These views were scaffolding for the `outsourceMode: last`
  (subscription-CLI verifier daemon) path; no session set in this repo
  has declared `outsourceMode: last`, and the persistent yellow
  warning triangle that surfaced on every refresh ("Failed to read
  queue status. queue_status exited 1 …") was worse UX than no view at
  all. The Python CLI surface (`python -m ai_router.queue_status` and
  `python -m ai_router.heartbeat_status`) stays — operators who run
  outsource-last in other repos can still invoke those commands from a
  terminal, and `ai_router/docs/two-cli-workflow.md` still documents
  the path. The shared `dabblerSessionSetsContainer` activity-bar
  container stays for the Session Sets view.
- Five TypeScript source files
  (`ProviderQueuesProvider.ts`, `ProviderHeartbeatsProvider.ts`,
  `queueActions.ts`, and the two corresponding test suites) plus
  `utils/pythonRunner.ts` (now unused after the providers and
  `queueActions` that called it were removed).
- The "Falls back to `dabblerProviderQueues.pythonPath` if unset"
  fallback sentence on `dabblerSessionSets.pythonPath`'s markdown
  description, and the corresponding code-side fallback in
  `installAiRouterCommands.ts → resolvePythonPath`. Operators who want
  to point the install command at a venv interpreter should set
  `dabblerSessionSets.pythonPath` directly.

### Migration

If you had set `dabblerProviderQueues.pythonPath` or
`dabblerProviderHeartbeats.*` keys in your user or workspace settings,
those entries become orphaned on upgrade and are no longer consulted.
Remove them, or — if you were using `dabblerProviderQueues.pythonPath`
to point the install command at a venv — rename the key to
`dabblerSessionSets.pythonPath` so the install command continues to
honor it.

## [0.13.13] — 2026-05-15

### Changed
- **`isMidSetComplete` now consults `completedSessions[]` as an
  alternative authoritative whether-closed signal to the events
  ledger (Set 023 Session 4).** When the snapshot's
  `completedSessions[]` includes `currentSession`, the guard accepts
  the snapshot as Done even if `session-events.jsonl` lacks a
  corresponding `closeout_succeeded` event. This is the migration
  shape Set 022 promised: a pre-Set-022 set whose operator hand-adds
  `completedSessions: [1..N]` to its snapshot now displays as N/N
  Done in the Session Set Explorer without also needing to synthesize
  a final-session ledger event via `--repair --apply`. The legacy
  ledger-only path is preserved for sets that don't carry the array.

### Added
- **Observability warn when the array overrides a missing ledger
  closeout.** When `completedSessions[]` says the final session is
  closed but the events ledger does not, `isMidSetComplete` emits a
  one-line `console.warn` of the form
  `[session-set <slug>] completedSessions[] overrides missing ledger
  closeout for session N`. The override is correct; the warn surfaces
  the drift shape so an operator who wants the ledger healed too can
  run `--repair --apply` (which, as of `ai_router 0.2.4`, preserves
  the operator-attested array while synthesizing the missing event).

### Docs
- `docs/session-state-schema.md` "Parser cheat-sheet" now documents the
  new array-before-ledger ordering in the bucketing guard, plus the
  sharpened invariant phrasing: `completedSessions[]` is authoritative
  for *whether* a session is closed; the events ledger is authoritative
  for *when* each closeout was recorded. Future maintainers should not
  read "both are authoritative" as "must agree" — they are alternative
  whether-closed signals.
- `ai_router/docs/close-out.md` § 5 drift case 1 gains an attestation
  note: `completedSessions[]` is operator-attested for migrated sets
  and tool-maintained for sets that ran the close-out gate.

## [0.13.12] — 2026-05-15

### Changed
- **Tree-view bucketing and progress display follow the new state-first
  lifecycle protocol shipped in `ai_router 0.2.3` (Set 022 Session 1).**
  The Session Set Explorer reflects four behavior changes:

  1. **`completedSessions[]` is the primary count source.** Reader
     priority is now `completedSessions.length` → distinct
     `closeout_succeeded` session numbers in `session-events.jsonl`
     (new Full-tier fallback) → `totalSessions` when `state === "done"`.
     The pre-existing `currentSession - 1` fallback was removed; the
     writer protocol from Session 1 guarantees the array is present
     after the first boundary write, and the events-ledger fallback
     covers legacy sets that haven't been healed by their next
     boundary write yet. Removing the heuristic eliminates the
     off-by-one classes at both lifecycle endpoints (stuck `0/N`
     at start of session 1; stuck `N-1/N` while the final session is
     wrapping up).

  2. **`activity-log.json` is no longer a count source.** Schema-wise,
     it's a step log, not a progress ledger — and the activity log
     was producing inflated counts on Lightweight-tier sets that
     hand-maintained step entries but no `completedSessions[]`. The
     activity-log read is retained for the `totalSessions` field
     (which the schema places at the file's top level) and per-entry
     `dateTime` (which still informs the `lastTouched` display
     because step-level timestamps are more granular than the
     state-file's session-boundary timestamps while a session is
     mid-flight).

  3. **In-flight row annotation: `0/4 · session 1 in flight`.** A new
     `isCurrentSessionInFlight` predicate in
     `src/providers/SessionSetsProvider.ts` implements the spec
     invariant — `currentSession not in completedSessions[]` means
     session N has started but not closed. When that predicate fires,
     `progressText` appends the annotation so the row visibly
     distinguishes "session 1 in flight" from "no work started yet."
     The predicate requires `completedSessions[]` to be present;
     legacy snapshots without the array stay annotation-free.

  4. **Done row annotation: `4/4 Done`.** The trailing " Done" label
     on done rows distinguishes a healthy final close from a stale
     `N/N` snapshot that's about to be downgraded by
     `isMidSetComplete`. Done is now visibly Done.

- **File watcher coverage extended to `session-events.jsonl` and
  `CANCELLED.md`.** The new Full-tier sessionsCompleted fallback
  reads the events ledger directly, and the boundary writes from
  `start_session` / `close_session` only touch the ledger and the
  state file (not `activity-log.json`) — without the ledger in the
  watcher pattern, a Not Started → In Progress bucket-flip on
  session 1 of a fresh set would wait for the 30-second poll loop.
  `CANCELLED.md` is the canonical signal for the cancelled
  tree-state under Set 8's spec; the watcher now refreshes
  immediately when a cancel/restore command writes it.

- **`LiveSession.completedSessions` exposed through the type
  system.** The tree-view's in-flight predicate computes from
  `liveSession.currentSession` and `liveSession.completedSessions`
  without re-reading the state file. Surfaced as `number[] | null`:
  null for legacy snapshots that pre-date the array; empty array
  when the protocol has been applied but no session has closed yet.

  Set 022 Session 2 / consumer-facing spec:
  `docs/session-sets/022-active-lifecycle-management/spec.md`.

## [0.13.11] — 2026-05-13

### Fixed
- **Tree view no longer shows Done for sets whose final session never
  closed.** The v0.13.8 defensive guard caught the
  `currentSession < totalSessions` drift shape (pre-0.2.1 ai_router and
  manual edits). It missed a different shape observed on
  `unified-master-details-composite` (2026-05-12): snapshot claimed
  `status: complete` with `verificationVerdict: VERIFIED` at
  `currentSession=5/totalSessions=5`, but `session-events.jsonl` had
  `closeout_succeeded` events for sessions 1-4 only — session 5 never
  closed. The pre-existing guard didn't fire (5 is not <5) and the set
  appeared in Done. `isMidSetComplete` in
  `src/utils/fileSystem.ts` now also cross-checks the events ledger: if
  the ledger file exists and has no `closeout_succeeded` event for
  `currentSession`, the snapshot has drifted from the authoritative
  ledger and bucketing downgrades to in-progress. The ledger-existence
  check is critical so Lightweight-tier consumers (no router writer,
  no ledger file) are unaffected — there, the snapshot remains
  authoritative. Two regression tests added in
  `src/test/suite/fileSystem.test.ts`: ledger-gap (downgrades) and
  ledger-complete (remains Done). The root-cause writer bug — how the
  snapshot got written without a corresponding closeout event — is a
  separate ai_router investigation; the tree-view fix defends against
  whatever path produced the drift.

## [0.13.3] — 2026-05-06

### Fixed
- **`requiresUAT` / `requiresE2E` detection no longer silently fails
  for specs with non-canonical headings.** `parseSessionSetConfig`
  in `src/utils/fileSystem.ts` previously fell back to scanning only
  the first 4000 bytes of a spec when the canonical
  `## Session Set Configuration` heading was absent. Specs that put
  their config yaml block under a non-canonical heading like
  `## UAT scope` and had enough upstream prose to push the yaml
  past the 4000-byte cutoff were silently treated as
  `requiresUAT: false`, suppressing UAT badges, the
  "Open UAT Checklist" context-menu item, and any other
  UAT-conditional affordance for the affected sets. Fix: scan the
  entire spec when the canonical heading is absent. The line-
  anchored regex (`^\s*requiresUAT\s*:\s*(true|false)\s*$`) is
  specific enough that false positives from prose mentions are very
  unlikely. Two regression tests added in
  `src/test/suite/fileSystem.test.ts` (positive and negative case).
  Surfaced and fixed during dabbler-ai-orchestration Set 015
  Session 3 (consumer-repo alignment) on `dabbler-platform`'s
  `admin-user-creation-flow` and `admin-users-cross-links` specs.

## [0.13.2] — 2026-05-05

### Fixed
- **Marketplace listing image now displays.** The hero screenshot
  was referenced via a relative path (`media/...`); vsce's
  relative-to-absolute URL rewrite based on `repository.url` did
  not consistently apply on the Marketplace render. The image
  reference now uses an absolute `raw.githubusercontent.com` URL
  so the Marketplace listing renders the screenshot reliably.

### Added
- **Defensive activation wrappers.** Each `register*Commands` call
  in `extension.ts` is now wrapped in its own try/catch with
  `console.error` logging via a `safeRegister` helper. v0.13.1
  shipped without these wrappers; in some workspaces a throw in
  one register group silently skipped the registrations that
  followed (causing "command 'dabbler.showCostDashboard' not
  found" because an earlier register call threw and the cost-
  dashboard / wizard / install-ai-router registrations were
  skipped). The wrappers ensure independent failures and surface
  the exact failing group + error in `Help → Toggle Developer
  Tools → Console` rather than presenting as opaque
  command-not-found at click time. The early-activation steps
  `evaluateContextKeys()` and `bindWatchers()` are also wrapped
  for the same reason.
- **Diagnostic state-bucketing log.** `readSessionSets()` now logs
  a one-line summary per root to the dev console:
  `[dabbler-ai-orchestration] readSessionSets(<root>): N set(s) — done=X, in-progress=Y, not-started=Z, cancelled=W`.
  Helps pinpoint cache / worktree-merge / file-read drift when a
  session set's bucket disagrees with its on-disk
  `session-state.json` status.

### Changed
- **Evidence-based bucketing for "in-progress" status.** A session
  set whose `session-state.json` claims `status: "in-progress"`
  is now bucketed as In Progress only when there's positive
  corroborating evidence — either `session-events.jsonl` contains
  at least one `work_started` event, or `activity-log.json` has
  at least one entry. Without corroboration the status decays to
  Not Started. Implements the principle: "default Not Started;
  require positive evidence to escalate to In Progress / Done /
  Cancelled" (Done is already gated by `change-log.md` presence
  via close_session; Cancelled is gated by `CANCELLED.md`; In
  Progress now joins them). Handles two failure modes: stale
  `in-progress` status from past partial work that was abandoned
  without closing, and migrations / manual edits that flipped the
  status field prematurely.

## [0.13.1] — 2026-05-05

### Fixed
- **Marketplace publish workflow now ships the correct VSIX.** The
  `vsix-v0.13.0` release run inadvertently published the prior
  `0.12.1` VSIX to the Marketplace because two VSIX files were present
  in the build directory at tag-checkout time (the just-built one and
  the canonical sideload artifact committed in Set 014); the upload
  step's `*.vsix` glob captured both, and the publish step's
  lexicographic `head -n1` picked the older one. Workflow now
  version-pins the upload and publish paths to the exact tag-derived
  filename, plus a new defensive build-step gate that fails if any
  extra VSIX is present alongside the just-built one. Marketplace
  v0.13.0 was never actually published; v0.13.1 is the corrected
  release with the v0.13.0 payload (Marketplace-publish workflow,
  runbook, `maxoutClaude` removal).

### Added
- **Empty-state Get Started prompt in the Session Set Explorer.** When
  the active workspace has no `docs/session-sets/` directory or the
  directory is empty, the Session Set Explorer view shows a concise
  welcome message with a one-click **Copy adoption bootstrap prompt**
  link and a pointer at the Get Started wizard. Once any session set
  exists, the welcome content suppresses automatically. Previous
  behavior (relying on the activity-bar Get Started icon and the
  context-menu actions) put the discoverable starting point too far
  from where a first-time user is looking; this change makes the
  empty-state itself a teachable moment.

### Changed
- **`[FIRST]` and `[LAST]` mode badges removed from session-set tree
  rows.** When 99% of sets use the default `outsourceMode: first`, the
  badge becomes visual noise that doesn't differentiate anything. The
  mode still surfaces in the row tooltip on hover for diagnostic
  purposes, and the AI router still consumes the `outsourceMode`
  field from each spec — only the always-visible badge text was
  removed.
- **Marketplace listing README rewritten for the listing page
  audience.** The extension-local README that the Marketplace serves
  on the listing page is now lean, visual-led, and points at the
  GitHub repo for technical depth — replaces the ~600-line technical
  reference that was previously the listing copy. The repo's deep
  documentation is unchanged (still at `docs/repository-reference.md`
  in the source tree); this is purely the Marketplace-facing front
  door.

## [0.13.0] — 2026-05-04

### Added
- **Marketplace-publish-ready release.** This is the first VSIX
  designated for publication to the VS Code Marketplace as
  `DarndestDabbler.dabbler-ai-orchestration`. The publishing
  infrastructure (workflow + runbook) lands in this commit; the
  one-time human-driven publisher account setup + first
  `vsix-v0.13.0` tag push are operator-driven steps that may have
  not yet completed at the time the VSIX is built. Once the publish
  lands, `code --install-extension
  DarndestDabbler.dabbler-ai-orchestration` will resolve from the
  Marketplace.
- `.github/workflows/publish-vscode.yml` — tag-driven publish workflow
  for the VS Code Marketplace and Open VSX Registry. Triggered on
  `vsix-vX.Y.Z` (publish) and `vsix-vX.Y.Z-rcN` (build-only) tags.
  See `docs/planning/marketplace-release-process.md` for one-time
  setup, the per-release checklist, rollback paths, and the
  failure-modes table.

### Removed
- `Dabbler: Copy: Start next session — maxout Claude` command (and the
  matching session-set context-menu entry). The "maxout" suffix as a
  per-session token-window override is no longer surfaced as a
  one-click affordance; the broader `— maxout <engine>` workflow
  concept remains documented in `docs/ai-led-session-workflow.md` for
  operators who want to type the suffix manually.

## [0.12.1] — 2026-05-04

### Added
- `Dabbler: Copy adoption bootstrap prompt` command. Copies a short
  prompt to the clipboard that points an arbitrary AI assistant
  (Claude Code, Gemini Code Assist, GPT-based tools) at the canonical
  online instructions at
  [docs/adoption-bootstrap.md](https://raw.githubusercontent.com/darndestdabbler/dabbler-ai-orchestration/master/docs/adoption-bootstrap.md).
  The pasted prompt instructs the AI to gather all decisions in dialog
  with the human, then present a numbered checklist of intended writes
  and configs for batch approval before executing — no per-write
  confirmation prompts. The canonical doc is engine-agnostic
  (capabilities-term tools, no Claude-specific tool names) and runs a
  9-step interactive flow: detect VS Code state, fast-path detection,
  in-flow education, **budget-threshold dialog with four tiers**
  (zero / less than ~$20 / $20–$99 / $100+, mapping to verification
  modes from manual-via-other-engine through outsource-first with full
  API automation), plan alignment, action checklist, execute, and
  closing pointers (budget monitoring, cost dashboard, more-info
  links, next-session trigger phrase).
- `adoption`, `bootstrap`, `onboarding` keywords for Marketplace
  search.
- Extension description now mentions the bootstrap entry point.

### Notes
- This is a single new top-level command with no logic changes to any
  existing command — version bump is a patch (0.12.0 → 0.12.1). The
  next release (Set 012 Session 2's planned Marketplace publish) will
  bump 0.12.1 → 0.13.0.
- This release ships the file format for `ai_router/budget.yaml`
  (documented in the canonical doc) but does not yet enforce
  thresholds or warn on approaching spend — automated enforcement is
  a follow-up set. The bootstrap flow tells the human that monitoring
  is currently manual via `python -m ai_router.report --since
  YYYY-MM-DD` and the cost dashboard.

## [0.11.0] — 2026-04-30

### Added
- `Provider Heartbeats` tree view (Set 5 / Session 3). Reads
  `python -m ai_router.heartbeat_status --format json`. Shows per-provider
  last-completion timestamp and lookback-window completions/tokens. Silent
  providers (no completions in `silentWarningMinutes`, default 30) are
  flagged with a warning icon. The view's description footer carries a
  permanent observational-only disclaimer to discourage misreading the
  view as a routing or capacity signal.
- Mode badges (`[FIRST]` / `[LAST]`) on session-set tree items, derived
  from each spec's `outsourceMode` field. Backward-compat default is
  `first` when the field is absent. Mode also surfaces in the row tooltip.
- Auto-refresh for the heartbeats view (15s default, configurable;
  `0` disables) with rebind on settings change.

## [0.10.0] — 2026-04-30

### Added
- `Provider Queues` and `Provider Heartbeats` view containers in the
  activity-bar (Set 5 / Session 1). Tree implementations land in
  Sessions 2–3; this release wires the manifest-side scaffold so the
  extension still loads while the providers are stubbed.
- Configuration settings for both views: `dabblerProviderQueues.*`
  (auto-refresh interval, Python path, message limit) and
  `dabblerProviderHeartbeats.*` (auto-refresh interval, lookback
  window, silent-provider warning threshold).
- Command IDs for queue refresh, payload inspection, mark-failed,
  force-reclaim, and heartbeat refresh. The extension shells out to
  two new helpers — `python -m ai_router.queue_status` and
  `python -m ai_router.heartbeat_status` — rather than embedding a
  SQLite client of its own.

## [0.9.0] — 2026-04-29

### Added
- TypeScript rewrite with esbuild bundler and strict mode
- Project wizard panel (`Dabbler: Get Started`) — onboarding overview,
  prerequisites checklist, and first-steps guide
- `Dabbler: Set Up New Project` command — git init, folder scaffold,
  optional worktree setup via simple-git
- `Dabbler: Import Project Plan` command — file picker with preview,
  copies plan to `docs/planning/project-plan.md`
- `Dabbler: Generate Session-Set Prompt` command — builds and copies
  an AI prompt to translate a project plan into session-set specs
- `Dabbler: Troubleshoot` command — diagnostic QuickPick covering
  common failure modes (activation, state machine, worktrees, API keys)
- `Dabbler: Show Cost Dashboard` command and toolbar button — reads
  `ai-router/metrics.jsonl`, shows cumulative totals, per-session-set
  breakdown, ASCII sparkline, model mix, and CSV export
- Expense-awareness callout in onboarding panel and after
  session-set prompt generation
- `category: "Dabbler"` on all commands for clean command-palette grouping
- `simple-git` dependency for typed git operations
- Mocha + @vscode/test-electron test infrastructure
- GitHub Actions CI (build + lint + test on push/PR)
- VS Code Marketplace metadata (icon, homepage, bugs, repository, keywords)

### Changed
- Extension renamed from `dabbler-session-sets` / "Session Set Explorer"
  to `dabbler-ai-orchestration` / "Dabbler AI Orchestration"
- Folder renamed from `tools/vscode-session-sets/` to
  `tools/dabbler-ai-orchestration/`
- `engines.vscode` bumped from `^1.70.0` to `^1.85.0`
- Activity-bar container title updated to "Dabbler AI Orchestration"
- All command IDs and setting keys retain the `dabblerSessionSets.*`
  prefix for backwards compatibility with existing consumer repos

### Preserved (no logic changes)
- Session-set tree view (In Progress / Not Started / Done groups)
- State derivation from file presence
- Git worktree auto-discovery
- UAT checklist parsing and badge rendering
- Playwright test discovery
- All existing right-click context-menu commands
- 30-second auto-refresh poll and file watchers
- All three `dabblerSessionSets.*` settings

## [0.8.1] — 2026-04-27

### Fixed
- Version bump for VSIX distribution

## [0.8.0] — 2026-04-27

### Added
- Merged harvester 0.7.1 feature set with platform-specific UAT/E2E gating
- `requiresUAT` and `requiresE2E` spec-level flags
- UAT checklist parsing, pending badge, Open UAT Checklist command
- Playwright test discovery command
- "Copy: Start next session — maxout Claude" variant
- Multi-root / worktree state merging (done > in-progress > not-started)

## [0.7.1] — 2026-04-15

### Added
- Initial harvester session-set explorer
- Git worktree auto-discovery
- Copy trigger-phrase commands
