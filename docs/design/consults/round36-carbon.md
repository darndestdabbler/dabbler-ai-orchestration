**Verdict**
Stop policing how the AI works in the middle of a session and police only two moments: when the session starts and right before code is committed. Most of your 195 rules exist either because intermediate steps are micromanaged or because plumbing bugs were patched with new rules—though I am unsure how much of your staff's multi-hour pain is repeated `.NET` builds versus silent tool hangs until you measure their machines.

---

### 1. Your ten rules

1. **A session starts only on a clean, server-synced folder with a human-written plan.** *(Replaces 2, 3, 4. Cost: seconds at start.)*
2. **The Author, Primary Reviewer, and Auxiliary Reviewer must come from different AI vendors, with no substitutions.** *(Replaces 6. Cost: none when healthy; immediate stop if a vendor is down.)*
3. **Before editing files, the Author lists its planned steps, and may update that list as it learns.** *(Replaces 8. Cost: one short AI message.)*
4. **Code must compile, pass type-checks, and pass the linter (an automatic error and style checker) before any review round where files changed.** *(Replaces 23. Cost: one build check per code-changing round.)*
5. **Only changes approved as a whole by the Reviewer—where minor notes never block—or signed off by a human may be committed.** *(Replaces 24, 28, 29. Cost: one review call in most sessions.)*
6. **Every blocking finding must be fixed or rejected with evidence; if the Primary Reviewer refuses that evidence, the Auxiliary Reviewer decides finally.** *(Replaces 25, 26. Cost: one tie-breaker call on disputed rounds.)*
7. **After three review rounds or three rejected actions in a row, the framework stops and asks a human.** *(Replaces 14, 27. Cost: none on normal runs; caps runaway loops early.)*
8. **After review passes, the repository's configured session tests must pass once on the exact files to be committed; if fixing a test changes code, review and tests run again.** *(Replaces 32, 33, 34. Cost: one test run at the end.)*
9. **Verified files are saved and pushed to the server as a single commit.** *(Replaces 36. Cost: seconds at close.)*
10. **A release requires every session since the last release to be verified, a newer version number, and a passing full test suite and package build.** *(Replaces 7, 38. Cost: one full test and build per release.)*

---

### 2. The 39 groups ranked

**KEEP AS A RULE (folded into the ten above)**
- **2** (require a plan; move "did the AI drift from the plan?" to a reviewer warning), **3**, **4**, **6**, **7**
- **8** (keep step list only; drop upfront file predictions and per-step check commands)
- **14**, **23** (skip if no files changed since last round), **24**, **25** (drop step-check re-runs), **26**
- **27** (cut round cap from 7 to 3 with one ending: ask a human—98% of your sessions finished inside 3 rounds)
- **28**, **29**, **32**, **33**, **34** (drop step checks), **36** (drop asking close checks twice), **38** (drop duplicate checks)

**WARNING TO THE REVIEWER**
- **13** (build targets changed in a maintenance repository)
- **35** (dependency added from a neighbouring folder)

**FRAMEWORK HOUSEKEEPING (silent plumbing, never framed as rules)**
- **1** (locks), **5** (startup check that tools and keys work), **12** (validating test settings)
- **15** (Author reporting it is stuck—normal status, not a rule), **16** (human buttons: cancel, roll back, waive)
- **17** (health and silence alerts—surface silence loud and early!), **19** (message format)
- **20** (API retries; treat an empty, cut-off, or wrong-model reply as a broken connection, never a valid review)
- **21** (always show the full change; delete partial-change logic), **22** (reviewer read-only permissions)
- **30** (framework owns its log files so the AI cannot edit them), **37** (saving the session transcript)

**REMOVE**
- **9** (step file bookkeeping—Git already knows which files changed)
- **10** (per-step check commands—1,288 duplicate runs on your machine alone)
- **11** (running tests named after changed files—fragile guesswork that caused instant double-runs)
- **18** (rules policing who may edit steps mid-session—let the Author adapt)
- **31** (two unused features)
- **39** (The Mechanic—adding a fourth AI to untangle stops caused by too many rules hides bad design)

---

### 3. Tests

- **While working:** The framework runs nothing. The Author may run single tests voluntarily.
- **Before review:** Compile, type-check, and lint once—and only again if files actually changed.
- **End of session (after review passes):** Run the repository's configured session test suite once. Fast projects can configure their full suite here; slow `.NET` projects can configure a fast smoke suite here and leave heavy suites for release and post-push servers.
- **At release:** Run all suites in full. If the only change since a full-suite pass is a version number or release note, skip the test re-run and run only the package build. *(I am slightly unsure here for `.NET`, where version numbers compile into program files, so keeping the package build check is vital.)*
- **Deleted:** Step checks (10) and named tests (11).
- **What is lost:** A broken test is caught at the end of the session instead of step two, and fixing it requires one extra review round. Since 78% of your sessions passed review on round one and zero green suites failed later, you trade rare late rework for a guaranteed speed win on every session.

---

### 4. Review

Throw away "round 1 whole, later rounds only the change." **Every review round should inspect the entire change from the start of the session**, accompanied by the short thread of earlier findings.

- **Why:** Showing only recent changes caused your session-432 bug (seven steps unread). Worse, a two-line fix in round two can quietly break code written in round one that the reviewer can no longer see.
- **Cost:** Showing only deltas saves AI reading fees on the 22% of sessions that reach round two, at the price of nine brittle rules and dangerous blind spots. Showing the whole change costs slightly higher AI fees on multi-round sessions and hits AI reading limits sooner on huge changes—which is a healthy nudge to keep sessions small.

---

### 5. Warnings

- **How they arrive:** A small script checks the final change before review and places at most a short "Notes for Reviewer" box at the top of the reviewer's instructions (for example: *"Note: 2 test files were edited; verify tests were not weakened"*).
- **How many are too many:** More than **five warning types in the whole product**, or **three triggered in one session**. Remember: your Primary Reviewer lost **10 out of 10** past disputes. Feeding a trigger-happy reviewer twenty warnings will create false rejections.
- **What keeps warnings from becoming 185 rules in disguise:** Two hard boundaries. First, a warning never blocks the Author or demands an answer unless the reviewer promotes it to a genuine blocking finding. Second, hard-cap the codebase at five warning checks; adding a sixth requires deleting one.

---

### 6. What goes wrong

1. **The Author weakens or deletes a test so the end-of-session suite passes.**
   *Least guard:* Automatically list any changed or deleted test files in the "Notes for Reviewer" box.
2. **A broken or empty reviewer response gets recorded as an approval (like session 432).**
   *Least guard:* Require the reviewer's reply to contain an explicit code-checked stamp (`VERDICT: APPROVED`) plus the digital fingerprint (hash) of the exact file changes reviewed. Anything else is treated as a failed network call.
3. **The Author runs `git commit` itself or edits the framework's record files.**
   *Least guard:* Keep record files outside the Author's write permissions, and have the framework check right before committing that the folder's starting commit hasn't moved and the changed files match the reviewed fingerprint.

---

### 7. The cap on rules

- **What counts as a rule:** Any check that can reject an Author's turn, force another round, or stop the session for a human. Do not let yourself hide rules by calling them "housekeeping" or "exit codes"—you have 83 exit codes today because rules crept in as error handlers. Pure crash recovery (retrying a dropped network call, preventing two sessions in one folder) does not count; stopping work does.
- **How to hold it down:** Define a single numbered list of at most 10 rule IDs in one file. Any code in Dabbler that refuses work or halts a session must cite one of those 10 IDs. If a new problem doesn't fit, you must delete or merge an existing rule, or write a human-signed exception directly into that file.

---

### 8. Where the author is wrong

- **Test 4 (turning leftover rules into warnings) is a trap.** If 185 rules become warnings—or even twenty do—you just outsource your complexity to an AI reviewer that was already wrong in every single recorded dispute. Delete rules; don't demote them into nagging.
- **Test 1 ("understandable to the framework author") sets the bar too low.** You built all 76,600 lines. A rule that takes *you* two tries to understand is completely opaque to your staff. The bar should be: understandable to a developer the first time it stops their work.
- **Ten is the right cap for workflow rules, not for plumbing.** Ten works cleanly once network retries, file locks, and broken API replies are treated as ordinary software reliability rather than "rules."
- **Your five tests miss your biggest time sink.** In your own logs, rules caused 14 of 99 slow sessions; the Author's own turn caused 61, and caused *all ten* 9-to-27-hour stalls. Cutting 185 rules will clean up Dabbler and stop repeated `.NET` builds, but you also need a loud timeout alert when an Author tool sits silent waiting on a hidden prompt.

---

### 9. What to measure on the staff's machines first

Before changing anything else for the `.NET` team, record four numbers across twenty of their sessions:

1. **Clock time per phase:** Author working vs. compile/lint vs. test suites vs. review vs. waiting on a person.
2. **Dead air inside Author turns:** Longest stretch with zero output from Copilot CLI (separates slow coding from a hidden permission prompt or frozen tool).
3. **Build and test count and single-run speed:** How long one `dotnet build` and `dotnet test` takes, and how many times each ran in a single session.
4. **Review rounds per session:** Whether Sonnet on `.NET` is getting stuck in multi-round arguments where Opus on TypeScript passed in round one.