## Verdict

Keep traceability as a project choice, keep the approval list for decisions only a person can make, and keep step-by-step hand-off for progress. The author is wrong to treat silence as an instruction to schedule more work, and to treat a release hold as sufficient protection for work already shared with others.

## 1. A — Traceability

**Make it a project setting, off by default.** A writing convention cannot give staff the assurance they asked for. A universal rule would burden the blog.

For a project that uses the tracker:

- Each plan section names one or more approved requirements or issues. The framework checks those references at the start.
- The reviewer checks that the work serves those objectives, directly or indirectly. Supporting work needs an explanation, not a requirement of its own.
- The framework sends the tracker the session outcome and a link to the record of what changed.

**The tracker owns the converse:** every requirement and issue must eventually be delivered, rejected, deferred or otherwise accounted for. Only the tracker can see requirements that never made it into a plan. A successful session is evidence towards delivery, not proof that the whole requirement is satisfied.

Delete the unread `Scope:` file list. A list of files answers neither question about requirements.

## 2. B — Move decisions to the end, not defects

**Yes, where the Author can usefully continue without the answer.** Collect decisions until the end of the work, before final approval and publication. If the answer determines what to build next, ask immediately rather than have the Author guess.

- **Rule 4 stays.** The list does not replace fixing defects or settling disagreements on the evidence.
- **Rule 5 stays.** Seven unsuccessful rounds still mean stop. Present outstanding matters in the same decision view, not as another route to passing review.
- **Rule 9 stays.** The list becomes a way for a person to exercise those powers, not a transfer of them.

The proposal as written also breaks rules 3 and 7 if work is shared despite an outstanding objection that should prevent a pass.

The 23 verification stops make interruptions worth examining. The records don't tell us how many could have been avoided by collecting decisions.

## 3. B — What goes on the list

**Only unresolved choices that belong to the person.** Keep the history of objections in the review record.

First let the Author fix what it accepts, the Primary Reviewer reconsider the evidence, and the Auxiliary Reviewer settle remaining disputes about what the existing plan requires. A settled dispute does not need a second appeal to the person.

Of 33 disputes, 23 disappeared on reconsideration. All ten judgments went against the Primary Reviewer, all over wording. That's a reason to improve the review instructions, not enough evidence to abolish independent judgment.

Distinguish two questions:

- *Did the plan permit this?* The reviewers can settle that.
- *Should we change the plan to permit this?* Only the person can decide.

If the Author can simply remove an unnecessary addition, remove it. Don't ask the person to approve it merely because it was built.

## 4. B — Silence means undecided

**Cut automatic insertion.** A warning beside a checkbox does not turn failure to respond into approval of a new plan section.

Offer explicit choices: **approve the change**, **keep the existing plan**, or **defer the decision**. Let the person request a consult or create a follow-up issue separately. Scheduling another session requires an affirmative choice.

After a week and three more sessions, the unanswered item should still be visible, attached to the original work. Only independent sessions should have proceeded. Before resuming, check whether intervening changes have made the question obsolete or changed the consequences. Don't accept an answer to an outdated question.

## 5. B — Hold publication

**One rule for every project: don't commit or push until decisions affecting acceptance are settled.** Keep the unfinished work separate from the clean folder used by subsequent sessions.

A release hold protects release recipients, not colleagues who pull from the shared branch. The author is wrong about where the exposure begins.

An optional improvement that doesn't affect acceptance can remain an open issue without holding anything up. That distinction also gives the blog flexibility without another setting.

After a decision, review the whole resulting change against the agreed plan and test exactly what will be committed.

## 6. B — Who writes the decision card

Have the Primary Reviewer write the plain-language account, the Author supply its own justification, and the framework put them side by side. Include any Auxiliary judgment in its own words.

Each card should answer:

- **What am I deciding?** One question.
- **What did I ask for, and what was actually done?** Quote the relevant plan sentence.
- **Why does the Author want this? Why does the reviewer object?**
- **What happens if I say yes, say no or wait?** Include who is affected and what remains on hold.

Put the evidence behind a link. If the choice can't be understood in under a minute, offer a consult rather than encourage a guess.

## 7. C — Keep the hand-off, lose the examination

**A step is a named piece of work the Work Explorer can show as current.**

The person writes the objectives and any required sequence. The Author breaks them into steps. The framework hands over one step at a time and updates the panel.

The Author may split, combine, reorder or replace its own remaining steps, giving a short reason visible in the panel. It may not change the person's objectives or required sequence.

A step report says **done, blocked or superseded**, what changed, and what's next or what's needed. The framework refuses to mark an unreported step done. It does not demand a check command, tests, a matching file list or a separate review.

Stepping may help focus. It does not establish relevance. **Delete the instruction that work outside the plan is automatically minor.** Require the reviewer to challenge substantial work that serves no agreed objective, even if the Non-goals paragraph didn't expressly forbid it.

## 8. Stuck or working

Show three things in the Work Explorer:

- Current step and when the framework handed it over.
- Last observed activity and when: Author reply, tool action or running command.
- Who owes the next response: Author, reviewer, framework or person.

Flag prolonged silence automatically. Distinguish **instruction sent, no reply observed** from **command still running** and **waiting for you**. Don't ask the Author to write periodic reassurance.

The ten longest sessions justify making unanswered instructions conspicuous. They don't establish why replies were missing. Activity is evidence of activity, not proof of progress; the panel should admit when it can't tell.

## 9. The ten rules now

1. **Changed — Planned.** Start from a person's plan section in a clean folder. Where tracking is enabled, verify its approved references and report the outcome to the tracker.
2. **Unchanged — Independent.** The reviewer comes from a different AI company than the Author and is never swapped.
3. **Changed — Reviewed whole.** Require an explicit pass on the whole change, including whether it serves the agreed objectives. An empty or cut-off reply doesn't count.
4. **Clarified — Findings answered.** Fix serious findings or reject them with evidence. The third vendor finally settles disputed findings under the existing plan; it cannot change the plan.
5. **Unchanged — Bounded.** After seven unsuccessful rounds, stop and ask a person.
6. **Unchanged — Tested once.** After review passes, run the project's tests once on exactly the files to be committed.
7. **Clarified — Published.** The framework commits and pushes only what passed review and tests, with no acceptance decision outstanding.
8. **Changed — Recorded.** Only the framework writes the official record of step hand-offs, progress reports, tests, reviews and verdicts.
9. **Clarified — Human authority.** Only a person may cancel, roll back, go past a stop, sign off or approve a plan change. Silence authorises nothing.
10. **Unchanged — Released separately.** A release is its own session, after every suite passes whole.

## 10. What goes wrong

1. **The approval list becomes a second review queue.** People either ignore it or approve everything to get work moving. Keep settled disputes and optional suggestions off it. Never turn silence into scheduled work.
2. **Visible progress and tracker links give false confidence.** Every step can be green and every reference valid while the Author builds the wrong thing. Keep one substantive check: the whole-change reviewer must explain how any questioned addition serves the agreed objective or require its removal or a plan decision.