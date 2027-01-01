## Verdict

Keep ten rules that protect the truth of the session record and the safety of what gets committed or published; remove almost everything that dictates how the Author works. This should make Dabbler substantially simpler, but the measurements do not support promising substantially shorter sessions, particularly on the staff’s unmeasured machines.

## 1. The ten rules

Costs below are observed costs where available, not forecasts. The measurements come from the framework author's machine.

| # | Rule | Replaces groups | Cost to a session |
|---|---|---|---|
| 1 | Start from a session plan a person has approved. | 2 | Preparing the plan; no repeated approval. |
| 2 | Start with no uncommitted work that Dabbler might accidentally claim or publish. | 3 | A file check; a dirty folder prevents starting. |
| 3 | Only Dabbler may write the official record of checks, reviews and their results. | 30 | Recording results; lost evidence may require repeating work. |
| 4 | A reviewer from another vendor must give an explicit verdict on the entire proposed change. | 6, 20, 21 | One complete review at minimum; reviewer unavailability can block completion. |
| 5 | Every serious finding must be fixed unless a reviewer from a third vendor dismisses it. | 24–26 | Fixes, further reviews and occasional arbitration; later rounds currently add a median four minutes. |
| 6 | Pause after seven unsuccessful review rounds rather than spend indefinitely without approval. | 27 | A possible human interruption; only six measured sessions reached even four rounds. |
| 7 | The project's agreed end-of-session checks must pass before committing. | 12, 32 | Current suites cost a median 1.5 minutes, 90th percentile 6.3; the proposed selection is unmeasured. |
| 8 | Commit exactly the version that passed review and tests, and nothing else. | 28, 33 | Comparing versions; subsequent changes invalidate approval and test results. |
| 9 | Call a session complete only when its verified commit has reached the server. | 36 | A network operation; server failure leaves the session unfinished. |
| 10 | Publish only the final version that has passed the complete test suite. | 38 | One complete suite unless an applicable result already exists. |

Seven rounds is a spending safeguard, not a number the evidence establishes as optimal.

The ordinary lifecycle remains: plan, outline steps, work, report, review, test, commit, push, close. **A standard sequence does not require a refusal at every transition.**

## 2. The 39 groups ranked

The tier applies to the useful part of each group, not every existing provision within it.

### KEEP AS A RULE — 16 groups

**2, 3, 6, 12, 20, 21, 24, 25, 26, 27, 28, 30, 32, 33, 36, 38.**

Keep only what the ten sentences require. In particular, vendor independence matters; permanently binding the session to one particular reviewer does not. A damaged historical record matters only if evidence needed for the current decision is missing.

### WARNING TO THE REVIEWER — 3 groups

- **13:** A maintenance change alters how the product is built or tested.
- **18:** The work materially departs from the original plan.
- **35:** The product depends on another local source folder and may not work elsewhere.

### FRAMEWORK HOUSEKEEPING — 11 groups

**1, 5, 8, 9, 15, 16, 17, 19, 22, 34, 37.**

Dabbler manages concurrent access, discovers unavailable tools, records the Author's outline, derives changed files itself, reports progress and provides human controls. Reviewers get read-only access. A failed test returns the work to the Author through the ordinary lifecycle.

Retain the person's ability to stop, cancel and recover work, not the ability to manufacture a passing result.

Housekeeping must not conceal additional policy decisions. An unavailable service is an operational problem to display, not misconduct by the Author.

### REMOVE — 9 groups

**4, 7, 10, 11, 14, 23, 29, 31, 39.**

- **4:** An outdated starting folder need not prevent work. A rejected push is already covered by rule 9. Never overwrite someone else's remote work automatically.
- **7:** Judge the actual release, not every historical session leading to it. Remove the compulsory rehearsal.
- **14:** Three refusals say little about the merits of the work.
- **29:** Human permission to proceed is not verification.
- **39:** Remove the Mechanic. Straightforward recovery belongs in housekeeping; unresolved substantive problems belong with the Author.

## 3. Tests

I would use two existing test selections: ordinary session and release.

| Occasion | What runs |
|---|---|
| While working | Whatever the Author finds useful, voluntarily. |
| Reporting a step | Nothing compulsory. |
| Before or between reviews | Nothing compulsory. |
| After review passes | One build, including applicable type checks and lint, and the project's ordinary test selection. |
| Release | The build and complete test suite on the final version. |

Lint means automated checks for likely mistakes and coding conventions.

The project owner chooses the ordinary selection in configuration. For fast projects, choose everything. For slow projects, choose a smaller, dependable selection. The Author cannot reduce that selection during the session.

Specifically:

- **10:** Delete compulsory step checks.
- **11:** Delete automatic tests chosen by matching filenames.
- **23:** Delete compulsory checks before every review round.
- **34:** After failure, fix the problem and submit the changed version through the ordinary review and final-check sequence. Do not replay the steps.

Run the required checks once per proposed final version, not once per step or reviewer conversation. A failed version cannot earn a pass for its replacement.

**Release:** Stamp the version number first. Run the full suite once, not an ordinary selection followed by a full suite. Reuse a previous complete result only if the tested version and relevant test conditions are unchanged. A version stamp can affect the product; do not simply declare it harmless.

Remove duplicate testing after push where Dabbler controls it, unless the server tests something meaningfully different.

**What is lost:** Earlier automatic discovery of mistakes, some protection against poorly chosen test selections, and assurance that every intermediate step worked independently. Reviewers may spend a round on code that does not build. I accept those losses.

## 4. Review

**Review the entire proposed change every round.** Include previous findings and their disposition so the reviewer knows what to concentrate on.

| Approach | Benefit | Cost |
|---|---|---|
| Whole first, differences later | Less material to read in later rounds. | Must establish exactly what earlier reviews covered, preserve that evidence and handle missed interactions between changes. |
| Whole every round | Every verdict stands on its own; the reviewer can reconsider interactions across the work. | More material, potentially higher charges and longer later rounds; large changes may exceed reviewer capacity. |

The second approach affects only the 22% of measured sessions that needed further rounds. Its additional cost is unknown.

The empty-reply incident is decisive for me. Delete the dependency on an earlier review having successfully covered part of the work.

An empty, incomplete or unreadable answer is **no verdict**, not a finding. A change too large to present completely cannot receive whole-change approval.

Send a disputed serious finding directly to the Auxiliary Reviewer upon the first reasoned rejection. Do not require the Author to lose the same argument twice. A dismissal settles that finding without requiring the Primary Reviewer to agree.

## 5. Warnings

Put one short section immediately above the change presented to the Primary Reviewer:

> **Possible risks — use your judgment**
> - The work changes the project's test configuration.
> - The original plan did not mention changing authentication.

Allow **three warning categories in total**, corresponding to groups 13, 18 and 35. Show at most one entry per category. Show nothing when none applies.

A warning requires no acknowledgement, explanation or automatic correction. To block work, the reviewer must identify a concrete serious consequence, just as for any other finding.

No separate warning-resolution process. No accumulating catalogue of special cases. A fourth category must replace an existing one.

## 6. What goes wrong

| Likely failure | Least sufficient guard |
|---|---|
| The Author claims tests passed, skips tests or substitutes an easier command. | Dabbler runs the owner's configured checks itself and records their actual results. |
| An empty answer, partial review or invented approval is recorded as verification. | Dabbler supplies the entire change and accepts only an explicit, complete verdict obtained directly from the reviewer. |
| The Author changes files after approval, or commits additional files independently. | Dabbler compares the approved, tested and committed contents exactly, and controls commit and push privileges. |

The last point matters: if the Author retains unrestricted independent permission to commit, Dabbler cannot honestly promise that the Author cannot commit unverified code.

## 7. The cap on rules

Count a rule as **an independent policy reason Dabbler can refuse, interrupt, repeat or invalidate work**. Count it regardless of whether it appears in configuration, source code, instructions or housekeeping.

Different ways of detecting the same failure are not additional rules. Independent requirements joined into one long sentence are.

Maintain the ten sentences as the complete published policy. Require every blocking decision to identify its rule number.

A new rule requires:

1. An actual incident or demonstrable risk.
2. An explanation of why an existing rule or reviewer judgment is insufficient.
3. A rule to remove, or explicit human approval to exceed the cap.

Exceptions must be visible in the count. Otherwise ten will become 195 again.

## 8. Where the author is wrong

- **Understandability:** Agreed for policy. The author need not understand every technical detail of how a check works.
- **Ten-minute threshold:** Too narrow. Repeated small interruptions and unpredictable waits also damage the experience. Conversely, an expensive check may be indispensable.
- **Tests:** Once per session is too literal. A corrected version needs fresh evidence. Once per proposed final version is the defensible limit.
- **Ten rules:** A useful management constraint, not a discovery about software safety. I support ten because it forces choices.
- **Warnings:** Most deleted rules should disappear altogether, not become warnings.

Most importantly, I disagree with any conclusion that excessive rules explain most long sessions. The available evidence points elsewhere. Simplification is justified independently by the growing number of interactions between rules and the risk of false verification.

## 9. What to measure on the staff's machines first

In priority order:

1. **Unanswered Author turns.** Distinguish active model work, permission prompts, waiting for a person, tool execution and unexplained silence.
2. **Actual test and build costs.** Record each command, duration, result and whether the relevant files changed since its previous run.
3. **Time waiting for people.** Record the reason, when the interruption became visible and when work resumed.
4. **Review costs.** Record round duration, amount of material supplied, serious findings, disputes and outcomes.
5. **Total session experience.** Include abandoned, interrupted and unfinished sessions, not just successful closures.

Separate results by project, Author model and working environment. Report the median and the slowest tenth, not merely the average.

The first measurement is the most important. On the only measured machine, the Author's own turn explained 61 of the 99 unusually long sessions, against about 14 attributable to a single rule. The staff's experience may be quite different.

**Find out what the staff are waiting for before deciding what else to remove.**