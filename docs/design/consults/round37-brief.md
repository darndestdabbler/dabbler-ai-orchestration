# Consult: traceability, an approval list at the end, and step-by-step progress

This follows round 36, where you were asked to cut 195 rules to ten.
The framework author has read the result and proposes three things. Say
what you would keep, cut or change in each.

## What Dabbler is

An AI-led coding-session framework. A person writes a section of a
session plan and starts the session. An authoring AI (the Author)
works; the framework has a model from another vendor (the Primary
Reviewer) review the change in rounds, runs the tests, commits, pushes
and closes. A third vendor's model (the Auxiliary Reviewer) judges a
dispute between the two. A release is a session of its own. A VS Code
panel, the Work Explorer, shows sessions and their progress.

## The ten rules as recommended after round 36

1. Planned: a session starts from a plan section a person wrote, in a
   folder with no uncommitted work.
2. Independent: the reviewer is from a different AI company than the
   author, and the chosen reviewer is never swapped.
3. Reviewed whole: nothing is committed until the reviewer has
   explicitly passed the whole change. An empty or cut-off reply is not
   a review.
4. Findings answered: every serious finding is fixed, or rejected with
   evidence; a rejection the reviewer does not accept is decided by the
   third vendor's model, finally.
5. Bounded: after seven rounds the session stops and asks a person.
6. Tested once: after review passes, the project's tests run once on
   exactly the files to be committed.
7. The framework commits and pushes exactly what passed 3 and 6.
8. Only the framework writes the record of tests, reviews and verdicts.
9. Cancel, roll back, go past a stop, sign off and approve a plan
   change are a person's.
10. A release is a session of its own, after every suite passes whole.

Removed in that recommendation: a required check command for each step,
tests run after each step, a file list that must match what changed, and
a stop after three refusals. Five warnings go to the reviewer, one of
them "work outside the plan".

## What the records say

One machine only (the framework author's). 309 closed sessions.

- 78% pass review in round 1. 98% finish within three rounds.
- 29 stops for a person in 25 sessions. 23 were at verification, with a
  median wait of 30 minutes and a worst of 6 hours.
- 33 sessions had a dispute. 23 ended without a judgment once the
  reviewer looked again. 10 went to judgment, and all 10 overruled the
  Primary Reviewer. All 10 were readings of the plan's words, not code
  defects.
- The ten longest sessions (9 to 27 hours) were all an instruction to
  the Author left unanswered. The record cannot say why.
- Today the reviewer is told: work the plan's Non-goals paragraph
  forbids is a blocking finding; any other work beyond the plan is a
  minor note that never changes the verdict. So an Author can build well
  past the plan and still be verified.
- Each plan section has a `Scope:` line naming files. Nothing reads it.

## Proposal A: traceability to requirements and issues

The author's staff asked for it, and are building a tracker application
for it. In the author's words: "Everything that AI does should be in
service (directly or indirectly) to an approved requirement or issue.
Conversely, every requirement and issue should be addressed or otherwise
explicitly handled (rejected, set aside, etc)."

The author notes it does not fit every use: for his blog posts, writing
requirements is the wrong approach.

## Proposal B: an approval list at the end of a session

In the author's words, lightly condensed:

- The framework, using one or both reviewers, identifies any disputed
  work (disputed for relevance, correctness or completeness against the
  session's objectives) and surfaces it at the END of the session.
- A reviewer summarises each disputed item in plain language for the
  person, with the Author's justification beside it.
- The person sees a checkbox beside each item, to approve it.
- Anything left unapproved becomes an issue, and **a new session is
  inserted next in the plan to deal with it.** That gives the person the
  chance to open an AI consult first, to see whether it really is an
  issue or whether there is a workaround or a fix.
- The person is warned of this: leave an item unapproved and a session
  will be inserted to address it.

Open point: under B, disputed work would be committed and pushed before
anyone has approved it. On a blog that is harmless. On a trunk several
developers share, others pull code a reviewer objected to; only a
release is held back.

## Proposal C: keep step-by-step hand-off, for progress

In the author's words: "The only way that I could get [timely progress
updates] reliably was with a very micro-management process, where the
framework handed AI the next task in their list of tasks. In doing so,
the framework is responsible for updating the Work Explorer, and that is
very helpful. In the past, I and my staff would wonder if AI was stuck
and we constantly asked it for updates. So I do think that we would want
to preserve that. I haven't seen too many instances where that
micro-management presented a problem. It may also help keep the AI
engine focused on the plan."

Round 36 removed the checks attached to each step. The question is what
remains of the step itself.

## The questions

1. **A.** Should traceability be a framework rule, a setting for each
   project, or only a convention in how plan sections are written? Who
   owns "every requirement is handled": the framework or the tracker?
   What is the least the framework must do so the staff get what they
   asked for and the blog is not burdened?
2. **B, in principle.** Is moving disputed work to an approval list at
   the end better than stopping the session for a person in the middle?
   What does it replace among rules 4, 5 and 9, and what does it break?
3. **B, what goes on the list.** Everything the reviewer objected to,
   or only what is left after the Author has fixed what it accepts and
   the third vendor has judged what it disputes? Keep in mind the ten of
   ten above.
4. **B, the default.** "Unapproved means a session is inserted to deal
   with it." Is that the right default, against "undecided items just
   wait"? What happens when a person ignores the list for a week and
   three more sessions have run?
5. **B, the open point.** Commit and push disputed work before
   approval, or hold the push until the list is cleared? One answer for
   all projects, or does it differ? Avoid a new setting if you can.
6. **B, who summarises,** and what must the summary contain for a person
   to decide in under a minute for each item?
7. **C.** What exactly should a step be once its checks are gone: who
   writes the list, may it change mid-session, what does a step report
   contain, and is anything refused? Does stepping really keep an Author
   on the plan, or does that need something else?
8. **Stuck or working.** What is the least the framework can do so a
   person can tell a working Author from a stuck one without asking it?
9. **The ten rules after A, B and C.** Rewrite the list of ten as you
   would now have it. Mark what changed. It must still be ten or fewer.
10. **What goes wrong.** The two most likely ways these three proposals
    make things worse, and the least that guards each.

## Rules for your answer

- No estimates of calendar time or effort, and no argument from effort.
- Plain language a non-programmer could follow.
- Remove before adding. Prefer a change that deletes a mechanism.
- Say plainly where the author is wrong.
- Shape: **Verdict** (two sentences); then sections numbered 1 to 10.
  Under 1,600 words.
