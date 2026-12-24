# Dabbler's rules in plain language, ranked

Written 2026-12-23 for the framework author, against the router's source
at 3.46.2. Nothing here is planned or built. It is the list to decide
from.

## The short answer

- **The framework enforces 195 rules today.** 55 of them stop a session
  and wait for a person, 83 refuse an answer and hand it back to the
  authoring AI, 32 the framework handles itself, and 25 only note
  something. Every one is listed in `rules-inventory-2026-12-23.md`.
- **Ten rules would hold everything you named as the framework's
  value.** They are in the next section. Astra and Carbon each wrote
  their own ten without seeing mine, and the three lists overlap on
  most of them.
- **85 of the 195 sit in groups that stay as rules**, and those groups
  shrink. 60 sit in groups the framework would do quietly, 13 in groups
  that become one of five warnings to the reviewer, and 37 in groups
  that go.
- **The rules are not what makes sessions long on your machine.** Of 99
  sessions that ran ten minutes or more over the median, a rule was the
  single cause in about 14. The author's own turn was the cause in 61.
  Nobody has measured a staff machine.
- **The case for cutting is the holes, not the minutes.** Sessions 407
  to 432 are nearly all fixes for two rules meeting, or for a case no
  rule named. Fewer rules means fewer meetings.

## How to use this document

Your own test comes first: a rule you cannot understand after two
attempts to explain it does not belong. This document is the first
attempt.

1. Read the ten rules below. Mark any sentence you do not follow.
2. Read the ranking table. Mark any row you do not follow.
3. Whatever is marked gets one more attempt. Whatever is still marked
   after that is out, whatever its rank.

## The ten rules I recommend

Each is one sentence a developer could agree to. "Replaces" names the
rows of the ranking table that the sentence stands in for.

| # | Rule | Replaces rows | What it costs a session |
|---|---|---|---|
| 1 | **Planned.** A session starts from a plan section a person wrote, in a folder with no uncommitted work. | 2, 3 | A file check at the start. |
| 2 | **Independent.** The reviewer comes from a different AI company than the author, and the reviewer you chose is never swapped for another. | 6 | Nothing when the reviewer answers. A stop when it cannot be reached. |
| 3 | **Reviewed whole.** Nothing is committed until that reviewer has said, in so many words, that the whole change passes. A reply that is empty, cut off or unclear is not a review. | 20, 21, 24, 28 | One review call. Median 1.3 minutes here. |
| 4 | **Findings answered.** Every serious finding is fixed, or rejected with evidence. If the reviewer does not accept the rejection, a third company's model decides, and that is final. | 25, 26 | Nothing in the 78% of sessions that pass first time. A median of 4 minutes for each further round. |
| 5 | **Bounded.** After seven rounds the session stops and asks a person, in one way and not six. | 14, 27 | Nothing unless it trips. 6 sessions of 285 went past three rounds. |
| 6 | **Tested once.** When the review has passed, the project's tests run once on exactly the files to be committed, and must pass. If anything changes after that, review and tests happen again. | 12, 32, 33, 34 | One test run. Median 1.5 minutes here. |
| 7 | **The framework commits.** The framework commits exactly what passed rules 3 and 6 and pushes it. A session is not finished until the push has landed. | 28, 36 | A commit and a push. |
| 8 | **The framework writes the record.** Only the framework writes the record of tests, reviews and verdicts. Nobody types a verdict or a test result. | 30 | Nothing. |
| 9 | **A person's powers stay a person's.** Cancel, roll back, go past a stop, sign off in place of the reviewer, and approve a change to the plan belong to a person, each with a reason that is recorded. | 16, 18, 29 | Nothing. |
| 10 | **Releases.** A release is a session of its own. It publishes only after every test suite has passed whole on exactly the files released, and only work that passed rules 3 and 6. | 7, 38 | One whole test run for each release. |

What these ten deliberately do not say:

- **Nothing about how the author works between the start and the
  review.** No step has to pass a check. No file list has to match. The
  author lists its steps so you can watch progress, and that is all the
  list is for.
- **Nothing about tests before the end.** The author may run whatever it
  likes while working. The framework runs them once.
- **Nothing about showing the reviewer "only what changed since last
  time".** Every review is of the whole change. That one cut removes the
  bug that produced session 431 and about nine rules with it.

### Changes after round 37

You proposed three things after reading the list above, and Astra and
Carbon were asked about them (`consults/round37-synthesis.md`). Rules 1,
2, 6, 8 and 10 stand. These five change:

| # | Rule, as it now reads | What changed |
|---|---|---|
| 3 | **Reviewed whole.** Nothing is pushed until the reviewer has explicitly passed the whole change, including whether the work serves the plan. | The reviewer now judges relevance. Work beyond the plan is no longer always a minor note. |
| 4 | **Findings answered.** Every serious finding is fixed, or rejected with evidence. A third company's model settles what the plan requires. It cannot change the plan. | Changing the plan is a person's, and goes on the list. |
| 5 | **Bounded.** After three rounds, whatever is still open goes on an approval list and the session finishes without stopping. | Three in place of seven. No stop in the middle. One ending. |
| 7 | **The framework commits.** It commits what was reviewed and tested, and pushes only when nothing is waiting for a person's approval. | Work with an open item stays on this machine. |
| 9 | **A person's powers stay a person's.** A person approves an item on the list, or leaves it and a session is inserted next to deal with it. Only a person starts that session. | The approval list is how sign-off and plan changes are exercised. |

**The approval list.** At the end of a session the person sees one card
for each item still open. Most sessions have none.

- **What goes on it:** work beyond the plan that the author wants to
  keep, a question of whether the plan should change, and anything
  still unresolved after three rounds.
- **What never goes on it:** a finding the author fixed, or a dispute
  already settled. A defect is fixed during the session. It reaches the
  list only as what is left at the cap.
- **What a card says:** the question in one sentence, the plan sentence
  it turns on, the reviewer's concern, the author's reason, and a link
  to the changed lines. The Primary Reviewer writes the question. No
  extra call is made to summarise.
- **Approve** an item and it is settled. When every item is approved the
  framework pushes.
- **Leave** an item and a session is inserted next in the plan to deal
  with it. Nothing runs until a person starts that session, so there is
  time to open a consult first. Sessions run in order, so no later
  session can start past it. Cancelling the inserted session sets the
  item aside.

**Traceability.** A plan section may carry a `Refs:` line naming the
requirements or issues it serves. The framework copies it into the
session record and the commit message, and does nothing else with it.
The tracker reads those and owns "every requirement is handled". A
project that keeps no requirements leaves the line out. This is not one
of the ten and needs no setting.

**Steps.** The framework still hands the author one step at a time and
updates the Work Explorer. The author writes the list and may change
what remains, with a one-line reason. A step report says done or
blocked, with a note. Nothing is refused. The Work Explorer also shows
when the current step was handed over, when the author was last seen
doing anything, and who owes the next move.

**Changing the plan while a session is running.** This was added after
round 37 and the advisors were not asked about it.

- **Anyone may edit the plan section.** A person types it, or asks the
  author to type it.
- **The edit counts for nothing until a person approves it.** The
  framework keeps the plan as it stood at the start. At the end it puts
  one card on the approval list, "the plan changed during this session",
  with the two versions side by side. Nothing is pushed until that card
  is approved.
- **The card can be approved at once.** A person who has just made the
  change approves it then, and the session ends with nothing waiting.
- **The author is told through a message for its next instruction,**
  and revises its remaining steps with a one-line reason.
- **The reviewer reviews against the new plan and is shown both
  versions,** as it is today.
- **Left unapproved, it is an item like any other:** a session is
  inserted next.

Why an author cannot cheat this way: it has happened once, when an
author rewrote the plan to call a blocking requirement "undeliverable"
and then cited its own edit. Here such an edit shows up as a difference
on a card, and the work stays on the machine until a person agrees.

Two things this does not do:

- **It does not limit changes to work not yet done.** The plan is prose
  and the steps are the author's own list, so the framework cannot tell
  which sentences belong to finished work. It does not need to. If a
  change touches finished work, the reviewer finds the mismatch against
  the new plan and the author fixes it in the ordinary rounds.
- **It does not prove who approved.** Every power that belongs to a
  person rests on telling a person from an AI. Today that is done by
  looking for an AI tool's marker in the shell, which an author running
  in a terminal could get round. Approval is safest in the extension's
  panel, which a terminal author cannot reach.

This replaces three of today's rules: the plan cannot be rewritten while
a session is in progress, only a person may replace the remaining steps
and only while stopped, and a disputed finding about a plan change stops
the session for a person.

Where I differ from the advisors:

- **The inserted session.** Both advisors said an unticked box must not
  schedule work. I think your version already satisfies that: an
  inserted session is a section in the plan that waits for a person to
  start it. It is also what stops later sessions running past an
  undecided item, which was Carbon's own remedy.
- **Stepping.** Carbon would delete the hand-off. I would keep it, as
  Astra would. Carbon is right that it does not keep an author on the
  plan. The reviewer does that, under the changed rule 3.
- **A silent author.** Carbon would stop the command and retry. I would
  only show the silence until one of the long stalls has been explained,
  because stopping a build that is working is worse than waiting.

Where I changed my own mind:

- **Disputed work is not pushed.** I had asked you whether it should
  be. Both advisors said no, and Carbon's form is the simple one: commit
  on this machine, hold the push.
- **No file-list warning.** I had suggested comparing the plan's
  `Scope:` line with the files changed. A list of files does not say
  whether work serves the plan. The reviewer's judgment does.
- **The Primary Reviewer writes the card,** not the Auxiliary Reviewer
  as I first said. It already holds the question.

### Changes after round 38

Six more points went to Astra and Carbon
(`consults/round38-synthesis.md`). The ten rules do not change. These
are the recommendations.

**Words used below.** A session's work can be in five different states,
and the record and both extensions should show them separately:
**finished** (the author is done), **passed** (the reviewer passed it),
**approved** (a person accepted an open item), **committed** (on this
machine) and **pushed** (on the server). A session that is committed and
not pushed because a decision is owed is **held**.

**The Mechanic is retired in two stages.** First it is off by default
and its instructions and interface are removed. After one release to
staff its code is deleted. Before the first stage, the few calls that
did clear a stop are read, to see which stops will newly reach a person.

**An inserted session uses the ordinary model selector.** The framework
suggests no model. The card shows which model and effort the earlier
author ran on.

**Effort and context size are choices for the author.** The author's
effort is recorded today and never passed to the engine, so that is
fixed first. A level the model does not take is left out, with a line
saying so before work begins. The record says what was asked for and
what was used. The reviewers keep the effort the framework ships with.

**The "Human Input Needed" panel has two groups.**

- **Decisions:** approval cards and plan changes. Each is undecided
  until the person chooses **Approve** or **Insert session**. One Apply
  action then says what will happen and acts only on the cards that were
  decided. An undecided card is never read as a choice.
- **Blocked work:** the reviewer cannot be reached, no funds, a refused
  push. Each has its own action, such as Retry. A tick means nothing
  here.

**A decision can be made only in the panel,** not from a command line.
The author works in a terminal and cannot reach the panel. This replaces
looking for an AI tool's marker in the shell, which both advisors said
is not proof of a person.

**A plan change is approved as an exact version.** Editing the plan
again cancels an approval not yet applied. Approving a change does not
give the session more rounds. Once the final test run has started, a
further change waits for the next session.

**Long jobs say how they are going.** Each suite is announced with how
long it usually takes, and the terminal shows the time elapsed against
that, and when nothing has been printed for a while. The same is shown
for an instruction the author has not answered. There is no batching.

**Answers the design had not given.** Both advisors listed these. I
recommend:

| Question | Answer |
|---|---|
| Three rounds end with no pass | The session finishes held. A person's approval is recorded as a person's, never as the reviewer's pass. |
| Where held work lives | As a commit on this machine. An inserted session starts on top of it. |
| Who pushes held work later | The framework: when every card is approved, or when the inserted session passes. |
| The final test run fails | The author fixes it, the whole change is reviewed again, and the tests run again. Each such review uses one of the three rounds. Out of rounds, the session finishes held with "tests failing" as an item. |
| A technical disagreement, not about the plan | The third company's model decides, as today. |
| Several items left to an inserted session | One inserted session that lists them all. |
| A proposed plan change is not approved | The framework puts the plan text back as it stood at the start, and the inserted session brings the work back to it. |
| Starting another session while a decision is owed | Refused, saying how many decisions are owed. |

**The order to build in.** Each line is one small session, and each
leaves the framework working. The old way of closing a session stays in
place until the new one has been proved beside it.

| # | Session | Why here |
|---|---|---|
| 1 | The Mechanic is off by default; its instructions and interface go | Removes a whole participant and changes no review or push rule |
| 2 | Long jobs and unanswered instructions say how they are going | Makes what stage 1 exposes visible, and the long stalls |
| 3 | The author's effort and context size are passed to the engine | Asked for by users; touches nothing else |
| 4 | **Release**, then use it on at least three of your other projects | No staff machine can be measured, so the numbers stay this machine's |
| 5 | Every review round is of the whole change | Removes the cause of session 431 |
| 6 | The reviewer judges whether work serves the plan; `Refs:` is copied | Small, and the next step needs it |
| 7 | Steps report done or blocked and nothing more; build and lint join the final test run | The largest removal; safe once 5 is in |
| 8 | A failed final test run means fix, review, test | Replaces the replay of every step's checks |
| 9 | **Release**, and check that reviewed, tested and committed agree | One mismatch is enough to undo |
| 10 | The router lists what a person owes; both extensions and the command line show it, read only | The panel, before it can act |
| 11 | Decisions in the panel: approve or insert a session; held work is committed and not pushed | Built beside today's stops |
| 12 | Three rounds, then held; the six endings at the cap go | Only once 11 works |
| 13 | A plan change mid-session, approved as a card | Needs 11 |
| 14 | **Release** | |
| 15 | The Mechanic's code and the two unused verification features are deleted | One release after stage 1 |
| 16 | The ten rules in one file; every refusal names its rule; a check holds the count | The cap you asked for |
| 17 | **Release** | |

Where I differ from the advisors:

- **Plan changes mid-session stay.** Carbon would cut them. Your
  standing rule is that a plan can be amended at any time with approval,
  and users have asked for it.
- **The order starts with the Mechanic and visibility,** as Astra has
  it. Carbon would delete the step checks first. Astra's order gives the
  first staff measurement before the large removals.
- **Effort is for the author only, for now.** Astra would offer it for
  the reviewers too. Carbon's reason for not doing so is the better one:
  turning a reviewer down weakens the review.

### How the ten cover the value you listed

| Value you named | Held by |
|---|---|
| a. Sessions documented | Rule 8, and the transcript page (kept, not a rule) |
| b. Tests are run | Rules 6 and 10 |
| c. Verified, with unattended rounds | Rules 3, 4, 5 |
| d. No unverified commit | Rules 3, 7, 8 |
| e. A standard lifecycle | Kept as guidance to the author, not as refusals |
| f. Automatic commit and push | Rule 7 |
| g. Work is planned | Rule 1 |
| h. Auxiliary Reviewer settles disputes | Rule 4 |
| i. UI for progress and configuration | Untouched |

## The five warnings

A warning is one line shown to the reviewer above the change. It never
refuses anything and the author is never asked to answer it. It matters
only if the reviewer turns it into a finding with a reason.

1. Test files were changed or deleted, or the test settings changed.
2. Code files changed that no test is named after.
3. The plan was changed during the session, or the work goes outside it.
4. What the project builds for was changed (framework, language or
   platform version).
5. The project depends on a neighbouring source folder, not a published
   package.

Both advisors said the same thing about warnings, and I agree: most
deleted rules should disappear, not become warnings. Five is the cap. A
sixth replaces one of the five.

## Every rule today, grouped and ranked

The 195 rules fall into 39 groups. They are ranked here by benefit
against cost, best first. **Benefit** is what goes wrong without the
group. **Cost** is what it takes from a session: time, stops, and how
many other rules it has needed.

"Hard to explain" marks a group that the people who read the code could
not state in one plain sentence. Those are the ones most likely to fail
your first test.

### Tier 1: keep as a rule (high benefit, low cost)

| Rank | Row | What the group says | Rules in it | Benefit | Cost | Becomes |
|---|---|---|---|---|---|---|
| 1 | 6 | The author's company is known; the reviewer is a different one; your chosen reviewer is never swapped. | 8 | The whole point of a second opinion. | None when it works. | Rule 2 |
| 2 | 30 | Only the framework writes the record and the verdict words. | 8 | Stops a hand-written "verified". This has happened (2026-07-06, 2026-07-08). | None. | Rule 8 |
| 3 | 2 | A session needs a plan section a person wrote and is held to it. | 5 | Work is what somebody asked for. | A person writes the section. | Rule 1 |
| 4 | 36 | One commit, it must reach the server, and the close checks again. | 6 | Work is not stranded on one machine (29 real cases). | A commit and a push. The close asks the same questions a second time. | Rule 7, asked once |
| 5 | 24 | Severity decides whether a finding blocks; minor findings never hold a session. | 4 | Saves rounds. | None. | Part of rule 3 |
| 6 | 16 | Cancel, roll back, waive, hand over and force are a person's. | 8 | An AI once cancelled six sessions and committed a cancelled one's leftovers. | None. | Rule 9 |
| 7 | 3 | No uncommitted files at the start. | 3 | The session's commit holds only the session's work. | A refusal at the start if the folder is dirty. | Part of rule 1 |
| 8 | 28 | A verdict covers exactly the files reviewed, and only reviewed and tested files are committed. | 5 | This is "no unverified commit". | Snapshots. The same question is asked at the tests, the commit, the publish and the close. Hard to explain. | Rules 3 and 7, asked once |
| 9 | 32 | After review, every required suite runs before the commit. | 5 | Tests are run by the framework, not claimed by the author. | Median 1.5 minutes. The "whole or a selection" choice is hard to explain. | Rule 6 |
| 10 | 26 | A rejection the reviewer does not accept goes to a third company's model. | 8 | Ten of ten judged disputes overruled the reviewer; people had waited up to 6 hours for them. | One short call. | Rule 4 |
| 11 | 38 | Publishing: whole suites on the released files, tag checks, the marketplace must serve it. | 8 | Six releases were once recorded as published and were not. | One whole run. Up to 20 minutes waiting for the marketplace. 24 stops recorded here. | Rule 10 |
| 12 | 25 | Each finding is answered fix or reject; a reject needs evidence. | 8 | Findings do not get silently dropped. | One author turn for each round. Today a fix also re-runs every step's checks. | Rule 4, without the re-runs |
| 13 | 27 | The round cap and what happens at it. | 9 | A loop that never ends still stops spending. | Nine rules, six different endings and three ways to buy more rounds. Hard to explain. | Rule 5, one ending |

### Tier 2: keep, but not as a rule (the framework does it quietly)

These never refuse the author's work for a reason of policy. When one
fails it is a plain operating problem ("the reviewer could not be
reached") with a plain way on.

| Rank | Row | What the group says | Rules in it | Why it is not a rule |
|---|---|---|---|---|
| 14 | 20 | Reaching the reviewer: retry once, empty reply, cut-off reply, no funds. | 10 | Under rule 3 a reply is a clear pass or it is nothing. The rest is retrying a call. |
| 15 | 21 | What the reviewer is shown. | 9 | Becomes "the whole change, every time". The size limit stays as an operating limit. |
| 16 | 33 | A test result counts only for the exact files it ran on. | 2 | It is how rule 6 is kept, not a rule of its own. Hard to explain; see "Open questions". |
| 17 | 5 | Tools, models, keys and settings must be usable at the start. | 7 | Finding a missing tool early is a courtesy. |
| 18 | 1 | One session and one driver at a time. | 7 | Four separate mechanisms for one idea. Hard to explain. It should be one lock. |
| 19 | 22 | The reviewer may read but not change files. | 4 | A permission, set once. |
| 20 | 37 | The transcript page. | 2 | It never blocks today. |
| 21 | 17 | Overdue jobs restarted, silence reported. | 5 | Health checks. The silence report should be louder; see the measurements. |
| 22 | 19 | The shape of an answer. | 3 | Message format. |
| 23 | 4 | The folder is synced with the server at the start. | 3 | Already done quietly. |
| 24 | 8 | The author lists its steps before working. | 7 | Keep the list, for progress and for guidance. Drop "each step names its files and a check command". |
| 25 | 15 | The author may say a step cannot be done. | 1 | A status, not a rule. |

### Tier 3: becomes a warning to the reviewer

| Rank | Row | What the group says | Rules in it | Warning |
|---|---|---|---|---|
| 26 | 12 | Test settings must be well formed; a code repository must declare a suite. | 4 | 1 |
| 27 | 13 | A maintenance repository may not change what it builds for. | 3 | 4 |
| 28 | 35 | No dependency from a neighbouring source folder. | 1 | 5 |
| 29 | 18 | Who may change steps and checks mid-session. | 5 | 3. Hard to explain today: it depends on the phase, on whether the step is accepted, and on whether the caller "looks like" a person. |

### Tier 4: remove (low benefit for what it costs)

| Rank | Row | What the group says | Rules in it | Why it goes |
|---|---|---|---|---|
| 30 | 23 | Compile, type-check and lint must pass before every review round. | 4 | Runs up to four commands before each round. It becomes part of the one test run in rule 6. What is lost: a reviewer may now and then be asked to read code that does not build. |
| 31 | 34 | A failing suite sends the session back through all step checks, lint, a review and all suites. | 3 | Under rule 6 it is simply: fix, review, test. |
| 32 | 14 | Three refusals in a row stop the session. | 2 | With the step refusals gone there is little left to refuse three times. What remains is rule 5. |
| 33 | 10 | Each step's checks must pass on every report. | 4 | 2,793 check runs here, 1,288 of them repeats of an identical command. Rule 6 tests the result. |
| 34 | 11 | After each step, the tests named after its files must also pass. | 2 | The same test files run back to back with the step's own check. Hard to explain: it depends on file endings, naming patterns and a fallback. |
| 35 | 9 | A report's file list must match what changed; hand repairs must be recorded. | 6 | Git already knows what changed. Hard to explain: "changed" is measured from a baseline the framework itself moves. |
| 36 | 29 | Rules about when a person may sign off or go past a stop. | 2 | The power stays, in rule 9. The conditions around it go. |
| 37 | 7 | Release preconditions beyond rule 10: a rehearsal build, version checks. | 8 | The rehearsal is the same build the release then does. Keep "every session since the last release passed review", which is a record read. |
| 38 | 31 | Two verification features nothing uses. | 2 | Nothing calls them. |
| 39 | 39 | The Mechanic. | 4 | See "Open questions". Both advisors would remove it. I would not decide that here. |

## Tests: what runs when

Your rule: at most, all tests at the end of a session; at the least, all
tests before a release.

**Today**, in one ordinary session, tests or checks run on ten different
occasions. In session 431 (17 minutes, nothing failed) two test files
ran five times each.

**Recommended:**

| When | What the framework runs |
|---|---|
| While the author works | Nothing. The author runs what it finds useful. |
| When a step is reported | Nothing. |
| Before and between reviews | Nothing. |
| After the review passes | The project's build, lint and tests, once, on exactly the files to be committed. |
| At a release | Every suite, whole, once, on the files released. |

One refinement to your wording, which both advisors made and I agree
with: it is once for each version offered for commit, not once for each
session. If a test fails and the fix changes code, the new version is
reviewed and tested again. That happened in 19 of 309 sessions.

**What the project owner chooses.** Which tests are "the project's
tests" for an ordinary session is one setting. A fast project sets all
of them. A slow one sets a smaller dependable set and leaves the rest to
the release. The author cannot change that setting during a session
without warning 1 firing.

**What is lost.** A mistake that a step check would have caught at step
two is caught at the end instead, and its fix needs another review. On
your machine that trade is small either way: step checks are a median
of 24 seconds a session. On a .NET project where each build takes
minutes it is likely to be a large saving, and that is not measured.

## What the records say

One machine only: yours. Claude Code, an Opus author, fast suites. 309
closed sessions in 10 repositories, 2026-11-29 to 2026-12-23.

- **A session's median is 16.9 minutes.** One in ten runs past 112.
- **The framework's own work is a median of 5.3 minutes** (checks,
  review calls, suites, close). One in ten runs past 18.6.
- **78% of sessions pass review in round 1.** Each later round adds a
  median of 4 minutes.
- **People were stopped 29 times in 25 sessions.** 23 of those were at
  verification, with a median wait of 30 minutes and a worst of 356.
- **The ten longest sessions, 9 to 27 hours, are all an instruction to
  the author left unanswered.** The record cannot say whether the model
  was working, a permission prompt was waiting unseen, or you were away.
- **The Mechanic was called 24 times.** 22 of the 29 waits for a person
  began after a Mechanic had already handed the stop back.
- **Suites failed in 19 sessions.** So the end-of-session run does catch
  real failures, about one session in sixteen.

What this means for the two things you asked for:

- **Friction.** The stops are the friction that shows in the record.
  Rules 3 and 5 remove most of the ways a session can stop at
  verification: one ending at the cap in place of six, and no stop that
  comes from one rule tripping over another.
- **Time.** Cutting step checks, named tests and lint before each round
  will not turn a long session into a short one on your machine. I would
  not promise the staff shorter sessions until one of their machines is
  measured.

## What the advisors said

Astra (`gpt-6.3-astra`) and Carbon (`gemini-4-carbon`) were given the
same brief: the 39 groups, the measurements and your five tests. Neither
saw my ten rules. Their answers are in `consults/round36-astra.md` and
`consults/round36-carbon.md`.

### Where all three of us agree

- Stop policing how the author works in the middle of a session. Judge
  the start and the result.
- Delete step checks, the tests named after changed files, and the
  file-list bookkeeping.
- Review the whole change every round. Both called the "only what
  changed" design the cause of the empty-reply bug.
- An empty, cut-off or unclear reply is no review at all.
- Most deleted rules should vanish. Do not turn them into warnings.
- The framework, and not the author, commits; and a rule that does not
  appear on the list of ten may not refuse work.
- The rules are not what explains your long sessions. Measure the
  staff's machines before promising speed.

### Where they split, and where I come down

| Question | Astra | Carbon | My recommendation |
|---|---|---|---|
| Compile and lint before review | Remove; run it once with the tests at the end | Keep it before any round where files changed | Astra's. One fewer rule, and the author already builds as it works. Revisit if reviewers are often sent code that does not build. |
| The round cap | Seven | Three, since 98% finish inside three | Seven. A cap of three would have stopped 6 more sessions for a person, and a stop costs a median of 30 minutes. |
| When a dispute goes to the third company | At the first rejection | After the reviewer has looked again | Carbon's, which is what session 423 just built. 23 of 33 disputes ended without a judgment once the reviewer had looked again. |
| Sign-off by a person in place of the reviewer | Remove it | Keep it | Keep it. Your standing rule is that every stop has a way on that a person can take. |
| "Every session since the last release was verified" | Remove; judge the release itself | Keep | Keep. It is a read of the record and costs nothing. |
| Number of warnings | Three | Five | Five, as listed above. |
| Release when only the version number changed | Run everything; do not assume the stamp is harmless | Skip the tests, keep the package build | Astra's. It is the one whole run your own rule asks for. |
| The Mechanic | Remove | Remove | Not decided here. See below. |

### Where they say you are wrong

I am passing these on because you asked for their input, and I think
three of them are right.

- **"Warnings" is a trap** (Carbon). The reviewer lost all ten judged
  disputes. Feeding it twenty warnings produces false rejections. I
  agree, which is why the list is five.
- **"The author understands it" is too low a bar** (Carbon). You wrote
  the code. The better test is whether a developer understands the rule
  the first time it stops their work. I agree, and it does not replace
  your test. A rule should pass both.
- **Ten minutes is too narrow** (Astra). Many small interruptions and
  waits of unknown length hurt as much as one long one. I agree.
- **Ten is a management number, not a safety number** (both). Both
  support it anyway, because it forces choices. So do I.

### Claims I checked

- Carbon wrote that "zero green suites failed later". The record does
  not say that. It says no session re-ran a suite that was already
  green. Suites did fail, in 19 sessions.
- Carbon's "98% inside three rounds" is right: 279 of 285.
- Carbon called the empty-reply bug "session 432". It was found in
  another repository's session 10 and fixed here in session 431.

## Holding the number down afterwards

Both advisors proposed the same mechanism, and it is the one I would
use:

- **The ten sentences live in one file**, numbered.
- **Any place in the code that refuses work or stops a session names
  the number of the rule it serves.** A refusal that can name none is
  not allowed. A check can enforce this.
- **A new rule needs** something that actually happened, a reason an
  existing rule or the reviewer's judgment does not cover it, and either
  a rule to remove or your written exception in that same file.
- **What counts as a rule:** anything that can refuse the author's
  answer, force another round, or stop a session for a person, for a
  reason of policy. Retrying a dropped call, or keeping two sessions out
  of one folder, does not count. Calling something "housekeeping" does
  not take it off the count if it refuses work.

## Open questions

These need your decision before anything is planned.

1. **The Mechanic. Answered 2026-12-23:** with fewer rules and an
   inserted session for anything left unapproved, you expect it can go.
   For now its code stays, and its instructions and its parts of the
   user interface are taken out. An inserted session also does
   something the Mechanic could not: a person can start it on a more
   capable model, or open a consult first to see whether a more capable
   model would help. What follows is the question as it stood.
   Your directive of 2026-10-21 put it in force.
   Both advisors would remove it, and the record shows that most of
   the waits for a person came after it had handed back. Under ten rules most of the
   stops it was built for no longer exist. I recommend deciding this
   after the cut, from what stops remain.
2. **"Exactly the files" is still the hardest kept idea.** Rules 3, 6
   and 7 all depend on knowing that the files reviewed, the files tested
   and the files committed are the same. Today that takes two
   fingerprints and a list of files left out, and session 429 was a hole
   in that list. It should be explained to you once more, on its own,
   and simplified or dropped under your first test.
3. **The staff. Answered 2026-12-23:** no staff machine can be
   measured. You will test on this machine, across at least three other
   projects. What a Copilot seat with a smaller author on .NET does
   therefore stays unknown. What follows is the question as it stood.
   Before deciding how much to remove for their sake,
   measure one of their machines: what the author's turn is waiting on,
   how long one build and one test run take and how many times each ran,
   how long people waited at stops, and how many review rounds a Sonnet
   author needs.

## Found on the way

These came out of reading the code for the inventory. None is checked
by a walk, and none is planned.

- **A test result may be typed by hand.** `dabbler test-evidence record
  --stage final-full --outcome passed` appears to be accepted without a
  run behind it. If so, it breaks rule 8 today.
- **Three person-only commands do not check for a person:** `restore`,
  `verify reopen` on a session in flight, and `adjudicate` at the cap.
- **The reviewer's instructions disagree with the code.** They say a
  finding whose only evidence is a document is recorded as minor. The
  code removed that and such a finding now blocks.
- **Two messages describe things that no longer happen:** a close-gate
  message about a cap ending nothing writes any more, and a fix-step
  message about "the judgment a person agreed to" when the framework now
  calls the judge itself.

## How this was made

- **The inventory:** three read-only passes over the router's source,
  one for each part of a session. Each rule is a pointer to the code and
  was not individually re-checked.
- **The measurements:** a script over the event logs of every closed
  session on this machine since 2026-11-29. Time with an instruction
  outstanding cannot be split into "working" and "waiting".
- **The advisors:** one brief, sent to each over the direct API, with a
  fixed answer shape. Brief and replies are kept beside this file.
- **The ranking** is my judgment from those three sources. It is an
  order of benefit against cost, not a measurement.
