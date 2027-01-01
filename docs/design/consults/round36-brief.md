# Consult: 195 rules, and the framework author wants ten

## What Dabbler is

An AI-led coding-session framework. A person writes a section of a
session plan and starts the session. An authoring AI (the Author, in
Claude Code, Copilot CLI or Codex) declares a few steps, does each and
reports. The framework runs checks and test suites, has a model from
another vendor (the Primary Reviewer) review the diff in rounds, commits,
pushes and closes. A third vendor's model (the Auxiliary Reviewer) judges
a dispute between the two. A release is a session of its own.

The framework author names this as the value worth keeping:

a. sessions are documented thoroughly;
b. tests are run;
c. work is verified, with rounds of review and fixing that need no person;
d. the Author cannot commit code that was not verified;
e. a standard session lifecycle that guides the AI;
f. automatic commit and push;
g. session work is planned;
h. an Auxiliary Reviewer settles disputes without a person;
i. UI to see progress and change configuration.

## What the author now says

"The complexity has gotten out of hand again." His tests for any rule:

1. **Understandable.** A rule the framework author cannot understand, by
   his own evaluation, after two attempts to clarify does not belong.
2. **Developer experience is primary.** A rule that adds ten minutes or
   more to a session, or can prevent a session from succeeding, needs a
   solid justification the developer would agree to.
3. **Tests.** "At most, all tests should be run at the end of a session.
   At the least, all tests should be run before a release."
4. **No more than about ten rules.** The rest become warnings that go to
   a reviewer, who decides whether they significantly raise risk. Keep
   the warnings few too.
5. Afterwards, a hard cap on the number of rules, with human exceptions.

Staff (Copilot CLI, a Sonnet author, .NET, MVC to Blazor) report sessions
that take hours and have started writing design documents outside the
framework. Their machines are NOT measured.

## What the code holds today

About 76,600 lines of TypeScript, 83 exit codes, 1,845 tests. An
inventory of the source on 2026-12-23 found **195 rules**: 55 stop the
session for a person, 83 refuse an answer and hand it back to the Author,
32 the framework handles itself, 25 only note something.

Sessions 407 to 432 of the framework's own plan are nearly all fixes for
one rule meeting another, or a case no rule named. The latest: a reviewer
that returned an empty reply was recorded as a review with one finding;
because later rounds show only the change since the previous round, the
next round would have shown one line, and seven steps of code would have
been recorded as verified unread.

The 195, in 39 groups (count of rules in brackets):

1. One session at a time, one driver at a time: order, locks, leases [7]
2. A session needs a plan section a person wrote, and is held to the plan
   as it stood at the start [5]
3. No uncommitted files at the start; the task is declared before any
   file changes [3]
4. The folder is synced with the server at the start [3]
5. Tools, models, keys and configuration must be usable at the start [7]
6. The Author's vendor is known and fixed; the reviewer is another
   vendor; a chosen reviewer is never substituted [8]
7. Release preconditions: every session since the last release verified,
   version newer, package build rehearsed [8]
8. The Author declares steps before working; each step names files and
   at least one check command [7]
9. Step file bookkeeping: a report's file list must match what changed;
   hand repairs must be recorded [6]
10. Each step's own checks must pass on every report, and a check may
    not change files [4]
11. After each step, the tests named after the changed files must also
    pass [2]
12. Test configuration must be well formed; a code repository must
    declare a suite [4]
13. A "maintenance" repository may not change its build targets [3]
14. Three refusals in a row stop the session [2]
15. The Author may report a step blocked [1]
16. A person's powers: interrupt, cancel, roll back, restore, waive,
    hand over, force [8]
17. Health and budget: launch cap, overdue jobs restarted, silence
    reported [5]
18. Changing steps or checks mid-session, and who may [5]
19. The shape of an answer: sequence number, kind, session [3]
20. Reaching the reviewer: retry once, empty reply, truncated reply, no
    funds, a different model served [10]
21. What the reviewer is shown: the whole change in round 1, only the
    change since the last round after; size limits; what is left out [9]
22. What the reviewer may read and touch [4]
23. Compile, type-check and lint must pass before EVERY review round [4]
24. Reading the verdict: severity decides; minor findings never block [4]
25. Answering findings: fix or reject each; a reject needs evidence; a
    fix re-runs every step's checks [8]
26. Disputes: a second rejection goes to the Auxiliary Reviewer
    automatically; upheld must be fixed; overruled is settled [8]
27. The round cap (7) and its six different endings, and how to buy more
    rounds [9]
28. A verdict covers exactly the files reviewed; any later change means
    another review; only reviewed and tested files are committed [5]
29. A person may sign off instead of a reviewer, or go past one stop [2]
30. Record integrity: only the framework writes the record and the
    verdict words; a damaged line blocks [8]
31. Two verification features nothing uses [2]
32. After review passes, every required suite runs before the commit;
    whole or a selection by a rule [5]
33. A test result counts only for the exact files it ran on; any later
    change to almost any file cancels it [2]
34. A failing suite sends the session back through fix, all step checks,
    lint, a new review round, and all suites again [3]
35. No dependency from a neighbouring source folder [1]
36. Commit and push: one commit, must reach the remote, close gates ask
    again [6]
37. The transcript page, and closing with findings standing [2]
38. Publishing: all suites whole on the exact released files, gates
    asked again, tag checks, marketplace must serve it [8]
39. The Mechanic: a fresh AI tries to clear a stop before a person is
    called, twice a session, and what it may not do [4]

## Every occasion tests run in ONE ordinary session today

1. The Author's own runs while working (not recorded).
2. Each step's declared checks, on every report of the step.
3. Straight after, the tests named after the files the step changed.
   Where the step's check names the same test files, they run twice back
   to back on unchanged code.
4. Compile, type-check and lint before review round 1.
5. If the review finds something: all steps' checks once before the fix.
6. Each fix: all steps' checks again, then the named tests.
7. Compile, type-check and lint before every later round.
8. After the review passes: every required suite.
9. If a suite fails: fix, all step checks, named tests, lint, a new
   review round, then all suites again.
10. CI after the push runs the same suites on the same commit.

In one recent 17-minute session with no failures, two test files ran
five times. In a release session the suites run whole again, because the
commit that stamps the version number cancels the results from the
session that ended minutes before.

## What the records say

One machine only (the framework author's: Claude Code, an Opus author,
fast suites). 309 closed sessions in 10 repositories, 2026-11-29 to
2026-12-23.

- Median session 16.9 minutes; 90th percentile 112.
- The framework's own work (step checks, review calls, suites, close) is
  a median of 5.3 minutes a session, 90th percentile 18.6.
- Step checks: median 0.4 minutes a session, 90th percentile 4.7, worst
  85. 1,288 repeat runs of an identical check command, 306 minutes in
  all.
- Suites: median 1.5 minutes, 90th percentile 6.3. No session re-ran a
  whole suite after a green run.
- 78% of sessions were verified in round 1. Each later round adds a
  median of 4 minutes (90th percentile 12). 6 sessions took 4 to 7
  rounds.
- 29 stops for a person in 25 sessions; 23 of them at verification, with
  a median wait of 30 minutes and a worst of 356. Earlier measurement:
  all 10 disputes that reached a judgment overruled the Primary Reviewer.
- The ten longest sessions (9 to 27 hours) are all an Author instruction
  left unanswered, not a rule. The events cannot say whether that is the
  model working, a permission prompt nobody saw, or a person away.
- Of 99 sessions that ran ten minutes or more over the median, a rule
  was the single cause in about 14; the Author's own turn in 61.

## The questions

1. **Your ten rules.** Write the ten (or fewer) rules you would keep as
   hard rules, each in one plain sentence a developer would agree with.
   For each: which of the 39 groups it replaces, and what it costs a
   session.
2. **Rank the 39 groups** by benefit-to-cost into four tiers: KEEP AS A
   RULE, WARNING TO THE REVIEWER, FRAMEWORK HOUSEKEEPING (done silently,
   never shown as a rule), REMOVE. Give the tier for all 39 as a compact
   list, with a reason only where it is not obvious.
3. **Tests.** Given the author's "at most once at the end of a session,
   at least before a release", what exactly should run and when? Say
   what you would do with step checks (group 10), named tests (11), lint
   before every round (23) and the release re-run. Say what is lost.
4. **Review.** Is "round 1 whole, later rounds only the change" worth
   keeping, or should the last passing review always be of the whole
   change as it will be committed? What does each cost?
5. **Warnings.** How should a warning reach the reviewer, how many are
   too many, and what stops warnings becoming 185 rules by another name?
6. **What goes wrong.** Name the three most likely ways an AI cheats or
   a false record gets written under your ten rules, and the least that
   guards each.
7. **The cap on rules.** How should the framework author hold the number
   down afterwards? What counts as "a rule" for the count?
8. **Where the author is wrong.** Say plainly anything in his five tests
   you disagree with, including the number ten.
9. **What to measure on the staff's machines first.**

## Rules for your answer

- No estimates of calendar time or effort, and no argument from effort.
- Plain language a non-programmer could follow. No jargon you do not
  define.
- Remove before adding. Do not propose a new mechanism where deleting an
  old one does the job.
- Shape: **Verdict** (two sentences); then sections numbered 1 to 9 as
  above. Under 1,800 words.
