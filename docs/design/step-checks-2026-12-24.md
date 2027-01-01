# What a step's checks caught, read from this machine's records

Written 2026-12-24 for session 442, before the checks were removed.

## What was read

Every `events.jsonl` under a `.dabbler` folder on this machine: 186
sessions of this repository and 707 of the operator's other projects and
walk copies. In them 3,081 step reports were accepted and 92 were refused.

182 older sessions of this repository have no event log. They keep only
the last instruction, so their refusals cannot be listed. Traces of four
are left (sessions 60, 64, 202 and 209): three were test failures and one
was a generator that changed the tree. Other projects' sessions with no
event log were not searched.

"Would the final run have caught it" means: the command that failed was
running tests that belong to a suite the project declares. It was judged
from the command and the project's `dabbler.yaml` as it reads today, not by
running anything again. An ordinary session in another project may run a
selection of a suite rather than all of it.

## The counts

| Why the report was refused | Reports | Would the final run have caught it |
| --- | --- | --- |
| Tests failed, and the work or the tests were wrong | 31 | Yes, all 31 |
| Tests could not run, or failed for a reason outside the work | 4 | It would have met the same thing or passed |
| A check that was not a test failed | 28 | No; see below |
| The file list did not match what changed | 23 | Nothing to catch |
| `dabbler.yaml` no longer loaded | 3 | Yes: nothing runs until it is repaired |
| No report was written | 3 | Nothing to catch |
| **All** | **92** | |

Of the 28 checks that were not tests:

- **11 were wrong checks.** The check was changed and the work was not at
  fault. A check that held on the day of its step stopped holding when a
  later step did what the plan asked, or the check itself had a mistake.
- **12 were about the exact words.** The work was right and was reworded or
  wrapped again so that a phrase sat where the check looked for it.
- **5 found something.** They are the next section.

## What only a step check caught

These five are the whole of it, in 3,081 accepted reports:

| Session | What was found |
| --- | --- |
| chromatic-notation-configurator 44 | The specification and the README had not been updated with the change |
| chromatic-notation-configurator 7 | A comment still named a folder the step had deleted |
| dabbler-platform 6 | An empty folder was left behind by a move; git does not record one |
| dabbler-platform 4 | A rehearsed package failed on old build output; the release would have met it |
| s310-mvcarchitecture 4 | A stray blank line in a step that was to add comments only |

**For the operator: the one kind of failure only a step check caught is a
document or a comment left behind by the change.** No test reads those. The
reviewer does: it is given the whole change and the plan's own words.

## What is given up

The 31 test failures were found minutes after they were made. Without step
checks a failure the author did not find for itself is found by the run
after the review, and then costs a fix and another review. The author may
still run any test it likes while it works.

## The list

`check` is a check the step declared; `named` is the tests named after the
files the step changed. Numbers in brackets are the refusals of one step.

### Tests, and the final run would have caught them (31)

| Project | Session and step | What ran |
| --- | --- | --- |
| this repository | 255 record-named-not-carried | named: facts |
| this repository | 263 work-plan-section | named: extension workExplorerTreeModel |
| this repository | 273 cancel-writes-page | named: drive, session, transcript |
| this repository | 275 engage | named: drive, schema |
| this repository | 281 session-1-starting-point | named: schema, session |
| this repository | 292 enforce-ignore-rules | named: drive, ecosystem, journal |
| this repository | 296 check-own-reference | named: drive |
| this repository | 310 blocked-asked-afresh | named: drive |
| this repository | 311 going-on | named: drive, gates |
| this repository | 334 answer-says-whose [2] | named: cli, session, walk-impact, walk-session |
| this repository | 335 start-commit | named: approvedPlan, drive, prompts |
| this repository | 353 close | named: Visual Studio WorkExplorerTree |
| this repository | 372 closed-session-review | named: reopen, rounds, schema |
| this repository | 414 suites-see-new-files [1] | check: testEvidence |
| this repository | 414 suites-see-new-files [2] | named: testEvidence |
| this repository | 435 launch-and-record | named: drive, engines, session and others |
| chromatic-notation-configurator | 15 file-protocol-notice | check: unit suite |
| chromatic-notation-configurator | 45 fix-round-1 [1] | check: unit suite |
| chromatic-notation-configurator | 45 fix-round-1 [2] | check: unit suite |
| chromatic-notation-configurator | 58 preview | check: unit suite |
| chromatic-notation-configurator | 63 hollow-minims | check: unit suite |
| chromatic-notation-configurator | 65 step-6 | check: unit suite |
| chromatic-notation-configurator | 73 stem-roundtrip | check: unit suite; it passed and changed the tree, which the final run also refuses |
| chromatic-notation-configurator | 94 fix-run-of-record | check: unit suite |
| chromatic-notation-trainer | 104 touch-range-app | check: two app test files |
| dabbler-platform | 8 components-reports | named: two test classes |
| dabbler-platform | 22 e2e-filter | check: end-to-end smoke tests |
| dabbler-platform | 22 e2e-required-for-close | check: end-to-end suite |
| dabbler-platform | 32 anglesharp-lift | check: two test projects |
| lilypond-chromatic-notation-base | 56 spec [1] | check: integration suite; it passed and changed the tree |
| s310-contosouniversity | 6 failing-percentage-test | check: integration tests |

### Tests, for a reason outside the work (4)

| Project | Session and step | What happened |
| --- | --- | --- |
| this repository | 334 answer-says-whose [1] | The check ran an hour of walks and timed out with every finished test green |
| this repository | 388 empty-solution-is-not-code | The container machine was not running |
| chromatic-notation-trainer | 13 oracle | A step check does not get the variable the suite needs; the final run does |
| lilypond-chromatic-notation-base | 56 spec [2] | LilyPond itself crashed |

### Not a test: the check was wrong (11)

| Project | Session and step |
| --- | --- |
| blog-blessed-are-the-ugly | 7 his-writing; 8 place-draft |
| chromatic-notation-configurator | 44 fix-run-of-record; 100 fix-run-of-record |
| darndestdabbler-blog | 26 fix-round-1; 28 fix-round-1; 31 solution-plan; 34 renumber; 51 title-images |
| survsys | 88 export-log-detail-data |
| tower-of-hanoi | 8 readme-handoff |

### Not a test: the exact words (12)

| Project | Session and step |
| --- | --- |
| this repository | 312 fix-round-1; 325 transcript-contents; 360 machine; 374 plan-370-step-3; 377 changelog |
| chromatic-notation-configurator | 90 docs; 93 fix-round-1; 97 changelog |
| dabbler-daylight-clock | 7 about-page; 19 retire-draft |
| html-json-form-app | 11 renderer-navigation-attention; 13 fix-round-1 |

### The file list (23)

| Project | Session and step |
| --- | --- |
| this repository | 275 fix-round-1; 368 engine; 388 fix-round-1; 408 fix-round-1 |
| chromatic-notation-configurator | 4 change-log [1] and [2]; 34 docs; 37 colour-on-noteheads; 44 roundtrip; 58 fix-round-1; 61 consult; 69 operator-tryout; 85 record-decisions |
| chromatic-notation-trainer | 125 play-area |
| dabbler-pdf | 4 archive-session-sets |
| darndestdabbler-blog | 3 skeleton |
| inkscape-music-glyph-toolkit | 15 two-dialogs-one-action; 15 release-push; 17 place-stems |
| lilypond-chromatic-notation-base | 17 fix-round-1 |
| survsys | 85 ignore-vscode; 107 run-in-container |
| tower-of-hanoi | 14 import |

### The configuration, and no report (6)

| Project | Session and step |
| --- | --- |
| chromatic-notation-trainer | 70 packs-builder; 102 phone-script (configuration) |
| lilypond-chromatic-notation-base | 3 declare-suites (configuration) |
| survsys | 61 workflow-transitions-endpoint, three times (no report) |
