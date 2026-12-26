## Verdict

Retire the Mechanic, keep model choice with the person, add test progress, and make the approval list the centre of the new design. The author is wrong on two points: a shell marker is not proof of human approval, and approving the last item on a list does not necessarily mean the change is fit to push.

## 1. P1 — Retire the Mechanic

**Keep the retirement; make it final in two stages.**

Disable it for new sessions, remove its instructions and controls, and keep the code through one staff release. Then delete it, including its settings, rules and tests that serve no other purpose. Do not leave a permanent hidden switch.

The 22 out of 29 figure is not a measure of the Mechanic's success rate. It counts unsuccessful interventions among waits, not successful interventions that prevented waits.

Before disabling it, read the records of successful interventions. Those are the stops that might newly reach a person. Distinguish:

- Work the Author could correct through ordinary review.
- Temporary failures the framework could retry without judgement.
- Problems genuinely requiring a person's decision.

I cannot tell from the figures how many fall into each group. Do not replace the Mechanic with another general-purpose rescue mechanism.

## 2. P2 — A better model for an inserted session

**Keep the choice; cut the recommendation.**

Show the previous Author's model, its effort setting, the outstanding issue, the evidence and what has already been tried. Offer the ordinary model selector and a way to open a consult.

Do not automatically increase effort or suggest that a particular model will settle the matter. A dispute is not evidence of an incapable Author.

Check vendor independence afresh when the person starts the inserted session. The previous reviewer's identity and findings remain in the record.

## 3. P3 — Effort and context size

**Keep both, for all three roles.**

First fix the existing fault: recording an effort level without passing it to the engine makes the record misleading.

- Use the same settings and precedence as model selection.
- Offer only supported choices where support is known.
- If an inherited choice is unsupported, omit it, use the engine's default and give a visible notice before work begins.
- Record what was requested and what was actually supplied. Say “engine default” when its value is unknown.

Keep existing reviewer defaults initially. Settle each role's choices at session start; do not change them between rounds.

The danger is multiplying expensive reasoning and large inputs across repeated whole-change reviews. The least protection is an ordinary default, explicit selection of larger settings, a start-of-session summary and recorded usage where the engine supplies it. No automatic escalation.

## 4. P4 — Changing the plan

**Keep approval by card, but change its authority and consequences.**

The author is right not to distinguish finished from unfinished work. The framework cannot reliably divide prose that way.

Keep the starting plan, the currently approved plan and the proposed replacement separately. Show the differences. A further edit cancels any pending approval of the previous proposal.

Approval must:

1. Identify the exact version being accepted.
2. Notify the Author before its next instruction.
3. Cancel any review pass against the previous plan.
4. Require whole-change review against the new plan, including work already done.

Do not reset the three-round allowance. Otherwise plan editing creates an unlimited session. Once final testing begins, leave further changes for another session rather than reopening the current one.

**The shell marker is not good enough.** An AI able to issue shell commands must not also be able to grant itself approval by changing its surroundings. Require a separate human confirmation through a trusted interface the Author cannot operate, bound to that session and that exact decision. If that separation cannot be provided, do not enable live plan approval.

An unapproved edit must neither become the working instruction nor slip into a commit.

## 5. P5 — Human Input Needed

**Keep one panel, with two clearly separated groups: Decisions and Blocked work.**

A decision card needs:

- Session, plan section and affected change.
- What is being asked, why, and who raised it.
- Evidence, including disagreements and previous attempts.
- The exact consequences of approval and of leaving it unresolved.
- Whether the session can otherwise finish or push.

A blocked job needs a cause and an appropriate action: retry, restore access, investigate or resume. A tick cannot restore funds or fix a refused push.

The dangerous part of the proposed Apply action is treating **unticked as deliberately deferred**. An overlooked card must not insert a session. Give each decision three states: undecided, approve, defer. Apply only explicit choices.

Preview the consequences, then check again that nothing has changed since the person read the cards. Do not promise a push until every other condition is satisfied.

Keep the shared router, count, hidden-empty behaviour and detail pages. Neither extension should decide what approval means.

## 6. P6 — Long tests

**Keep the proposal; reject automatic batching and compulsory test names.**

A useful terminal line is:

> Integration tests running — 8 minutes elapsed; usually 11 minutes. No output for 3 minutes.

Use the median of recent comparable runs. Without history, show elapsed time alone. Silence is not evidence of failure.

Keep streaming whatever the runner supplies. Document verbose output and owner-declared suites.

More importantly, use the same progress display for outstanding Author instructions. Every one of the ten longest sessions involved an unanswered instruction. The evidence for investigating that is stronger than the evidence for reorganising tests.

## 7. The order to build in

The first deletion removes an entire participant without changing the review or push rules. The next change makes its consequences, and existing unexplained waits, visible.

1. Disable the Mechanic for new sessions; remove its instructions and controls; identify newly exposed stops.
2. Show outstanding instructions, suite duration, elapsed time and silence; record who or what is waiting.
3. **Release to staff; pause and measure.**
4. Delete the Mechanic and its remaining configuration once old sessions no longer need it.
5. Make effort settings truthful; add supported effort and context choices for all roles.
6. Preserve the starting plan and exact change under review; carry `Refs:` into the record and commit.
7. Require whole-change review every round; retain evidence and third-vendor decisions.
8. Establish final testing and commit of the same change; remove redundant step checks, file matching and preliminary test runs.
9. **Release to staff; verify review, testing and commit agree.**
10. Produce one shared list of decisions and blocked work; expose it read-only in both extensions and the CLI.
11. Add trusted human decisions, explicit deferral and manually started inserted sessions with ordinary model choice.
12. Replace the six round-cap endings with one held outcome and enforce the push conditions.
13. Add live plan proposals, version-specific approval and renewed whole-change review.
14. **Release to staff after every suite passes whole.**

Each release is its own session. Until a replacement is working, retain the existing stopping behaviour rather than briefly permitting work to pass unchecked.

## 8. What must not be done in one step

- **Removing checks and establishing their replacement.** Prove the final review and test conditions first. Then remove the earlier checks.
- **Changing who can approve and allowing plan edits.** Establish human authority first; test that the Author cannot exercise it.
- **Changing the round cap and permitting automatic push.** Test held work, interrupted sessions and later approval before connecting them to push.
- **Changing the running framework itself.** A session must finish under the version and rules it started with. Activate the new version for subsequent sessions, not halfway through its own installation.

Keep the previous released version able to read or safely decline newer records. Rehearse recovery on copies.

## 9. What to measure, and when to stop

Stop after **session 3**, before deleting the Mechanic. Compare like sessions on the same machines. Establish a separate staff baseline; the author's machine is not representative evidence.

Measure:

- Human stops per closed session, by cause, and total human waiting.
- Previously rescued failures now reaching people.
- Outstanding Author instructions, whether delivered, and how they ended.
- Review rounds, framework time, model usage and suite duration.

Undo the retirement if a recurring class of previously successful rescues now materially increases human waiting. Prefer a specific, dependable correction over restoring the whole Mechanic.

Pause again after session 9. Undo any change that allows reviewed, tested and committed contents to differ. One occurrence is enough. Apply the same standard to unauthorised approval or push after session 14.

Do not judge success by the median alone. Examine the longest sessions separately.

## 10. Still unclear

These need explicit answers before writing the corresponding sessions:

- **Rules 3 and 5:** What happens when three rounds end without a reviewer pass? My answer: preserve the work, finish the session held, and never treat human approval as a reviewer pass.
- **Rules 1 and 9:** Where does held work live so the inserted session can start with a clean folder?
- **Rule 4:** Who decides a factual technical disagreement that is not about what the plan requires?
- **Rule 6:** What happens after a failed final test? “Once” must say whether correction requires a new session.
- **Rule 7:** Can a held session commit locally, and who performs a later push?
- **Rule 9:** Does deferring several related items create one inserted session or several? Who orders them?
- **P4:** What restores the approved plan when a proposed edit is rejected?
- **P5:** Is an unanswered Author instruction a blocked job, and when may a person safely retry it?

The most important distinction to put in the user's instructions is that **finished, passed, approved, committed and pushed are five different facts**. The record and both extensions should show them separately.