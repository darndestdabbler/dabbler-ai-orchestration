**Verdict**
The six points fit the ten rules well, except for half-deleting the Mechanic, letting mid-session plan edits happen at all, and trusting a shell marker to tell a person from an AI. Delete the old mechanisms outright first, ship a lean release to measure staff machines, and only then add the new choices and panel.

### 1. P1: Retire the Mechanic
**Change.** Delete the code, its tests, its instructions, and its UI at once. Leaving dead code switched off behind the scenes breaks your rule to remove before adding, and every future change to stops or routing will still have to tip-toe around it. Git holds the old code if you ever want it back.

In your 309 sessions, the Mechanic only quietly fixed at most 7 stops (29 minus 22), and most of the rules that caused stops in the first place—step checks, file-list matching, compile-before-review—are now gone. The only stops that will now reach a person directly are broken tests at the single end-of-session test run, or rare tool crashes. Under the new design, if the Author cannot fix a test failure, it belongs on the approval/inserted-session path or in front of a person anyway. I am unsure which exact 7 stops the Mechanic solved because the brief does not list their causes.

### 2. P2: Inserted session on a better model
**Keep, and add nothing.** Leave model choice entirely to the person when they start the inserted session, using the normal model selector. Do not build a recommendation engine or a special "consult" button inside Dabbler. Model strengths shift every few months; any hardcoded advice about which model is "more capable" will rot quickly and adds rules you do not need. A person can already paste a disputed finding into any chat window to think it through, then pick a stronger model when starting the next session.

### 3. P3: Effort level and context size
**Change.** Keep effort and context choices for the Author, and wire the Author's effort through so it actually reaches the CLI (fixing today's bug where it is recorded and ignored). **Cut** user-configurable effort and context for Reviewers: keep Reviewer effort fixed high in shipped configuration, because letting a user turn Reviewer effort down weakens Rule 3 (Reviewed whole), and reviewers always need enough context to read the whole change.

When a chosen level is not supported by an engine or model, dropping it with a plain note in the terminal and record is right—do not stop the session over a flag mismatch. The danger is runaway cost and long waits when someone sets maximum effort and long context as their global default. The least that guards this: print the active model, effort, and context on the opening line of the session, and allow long context to be set per-session rather than saved as a silent forever-default.

### 4. P4: Changing the plan while a session runs
**Cut** mid-session plan editing; if you refuse to cut it, **change** how approval works. You are wrong to allow plan edits while a session is running. Your median session is 17 minutes. If a plan is wrong, the clean move is either to abort and restart, or let the session finish and put the new thought into the next session. Mid-session edits force the Author to turn mid-stride and force the Reviewer to judge work against two plans, muddying Rule 1 (Planned) and Rule 3 (Reviewed whole).

If you insist on keeping it:
- "Not limited to work not yet done" is honest—prose cannot be safely parsed into finished vs. unfinished work—which is *why* mid-session edits are risky: a late edit can contradict code already written in step 1 without re-running step 1.
- Approval-by-card is **not** safe if approval relies on a shell marker to tell a person from an AI. That marker is easily spoofed or lost across sub-shells; if an AI edits the plan and triggers approval from the command line, Rule 9 is broken.
- The least that makes the weakness acceptable: remove the shell-marker check entirely, and disallow approving cards from the CLI. Only a click inside the IDE extension UI (VS Code or Visual Studio), which the Author CLI cannot reach, may approve a card. If someone runs headless without an IDE, require an interactive terminal prompt buried outside non-interactive CLI flags—though UI-only is far safer.

### 5. P5: "Human Input Needed" panel
**Change.** One panel produced as data by the router, hidden when empty with an icon badge, is good. Putting stops and approval cards in one place is fine *only if* they do not share the same tick-box mechanic.

What goes wrong with one tick box and one "Apply" button:
- An unticked approval card means *"I reject or defer this; insert a follow-up session."*
- An unticked operational stop (no funds, reviewer down, push refused) means *"I haven't fixed my billing or network yet—do nothing."* Treating an unticked operational stop like an unticked finding makes no sense, and ticking "reviewer unreachable" does not tell the framework whether to retry or abort.

Fix it like this: give operational stops their own direct action buttons (*Retry* or *Abort session*), outside the Apply batch. Keep tick boxes and the batch *Apply* summary strictly for end-of-session approval cards (and plan changes, if kept), and label the two states clearly instead of relying on a bare tick box (e.g., toggle between *Approve* and *Insert session*, with nothing decided until chosen, or default to *Insert session* and state that plainly above the button).

Each card must show: what kind of item it is, a one-line summary, which vendor raised it (and what the third vendor said, if disputed), the file or plan diff on click, and the exact consequence of approving versus leaving it.

### 6. P6: Feedback while long tests run
**Keep** your proposed alternative; **cut** batching. Batching tests into 30-second chunks is wrong for a general framework: it forces Dabbler to understand every language's test discovery, breaks suite-level setup, and changes test behaviour.

Can it be even simpler? Yes: **cut** the "silent for a while" warning timer. Watching output streams for silence adds timer state for very little gain once a ticking clock is already visible. All you need on a single updating terminal line is:
`Running suite 'UnitTests' (01:45 elapsed, last run took 03:10)...`
Pair that with one help note on making quiet runners like `dotnet test` verbose, and let project owners declare separate suites if they want chunks.

### 7. The order to build in
Delete old rules first—each deletion shrinks the 76,600 lines and reduces ways Dabbler can trip itself while building the rest.

1. **Delete step checks, per-step tests, file-list matching, and pre-review compile/lint** (biggest risk and code removal first).
2. **Delete the Mechanic completely** (code, UI, tests, prompts).
3. **Switch Reviewer to whole-change review on every round and run the project test suite once after review passes** (Rules 3 and 6).
4. **Replace the six round-cap endings with the bounded 3-round approval list, commit-without-push when items wait, and next-session insertion** (Rules 5, 7, 9, plus P2 naturally via existing model picker).
5. **Add `Refs:` line copying to record and commit message.**
6. **Release Session A (to staff)** — add basic anonymous session timing/stop telemetry if missing so staff runs are no longer blind.
7. **Add live elapsed vs. usual duration printout on the single test run** (P6).
8. **Wire Author effort and context flags through to the CLIs, dropping unsupported flags with a note** (P3).
9. **Build router data model for pending human items (cards vs. stops)** (P5 backend).
10. **Add "Human Input Needed" panel in VS Code and Visual Studio** (P5 UI, separating Retry stops from Apply cards).
11. *(Only if not cut)* **Add mid-session plan-diff card gated strictly by IDE UI approval** (P4).
12. **Release Session B (to staff).**

### 8. What must not be done in one step
Because Dabbler builds itself:
- **Changing the review-ending and commit/push gate (Session 4):** Do not delete the old session-closing path in the same step that introduces the new approval-list state. If a bug prevents the new list from clearing, Dabbler will fail to close or commit the very session building it. Build and test the new closing path alongside the old one, then switch the router over and delete the old endings once tests pass.
- **UI-only approval gates:** Do not block push on an approval card before the UI button (or a temporary CLI fallback) exists and works to clear that card, or a disputed finding during self-hosting will strand the session unpushed.
- **Shell-marker checks (if P4 is kept):** Never let the framework lock out human commands based on environment variables while running inside an IDE terminal that might inherit those variables.

### 9. What to measure, and when to stop
Stop and measure after **Session 6 (Release A)**, before building P3–P6. Run at least 50–100 real sessions across **staff machines** (Copilot CLI, Sonnet, .NET), where you currently have zero data. Measure:
1. **Unanswered Author hangs** (your top 10 longest sessions, 9–27 hours, cause still unknown—find out why before adding CLI flags in P3).
2. **Share of sessions hitting the 3-round cap and inserting a follow-up session** (currently 2% on your machine; unknown on Sonnet/.NET).
3. **End-of-session test failure rate** now that per-step tests and pre-review compile are gone.

**What would make you undo something:**
- If end-of-session test failures or round-1 compile failures spike above ~25% on staff `.NET` machines, restore a single fast build check before Round 1 review so you stop paying another vendor to review code that does not compile.
- If >15% of staff sessions spill into inserted sessions, pause new features and inspect whether Reviewer instructions or default Author models are mismatched.

### 10. Still unclear
A developer hitting these for the first time will be confused:
- **"Committed locally, not pushed" (Rule 7 + Rule 1):** Rule 7 commits locally and holds the push when items wait for approval. Rule 1 requires a clean folder, which it is—so what happens if the developer ignores the pending card and starts the *next* normal session on top of unpushed commits, or later *rejects* a card on code that is already committed to local `HEAD`? Does leaving an item unapproved keep the commit and add a fix-up session on top, or roll the commit back? State plainly: *"The commit stays; leaving an item unapproved inserts a session next to fix it before anything is pushed."*
- **Test failure after review passes (Rule 6):** Review passed in round 2, then the single test run fails. Does the Author get to fix the code? If the Author edits files to fix a test, Rule 3 says *nothing* is pushed until the whole change is reviewed—so does a test fix send the session back into review, and what if it already used all 3 rounds? This loop is unspecified.
- **Disagreeing with the third vendor (Rule 4 vs. Rule 9):** If the Auxiliary Reviewer sides with the Primary Reviewer before round 3, can the Author/person still leave it unfixed until round 3 and override both via an approval card? Saying so plainly prevents surprise.