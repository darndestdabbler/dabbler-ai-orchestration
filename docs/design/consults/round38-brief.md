# Consult: the last design points, and the order to build in

This follows rounds 36 and 37. The framework author will next turn the
result into planned sessions. Say what you would keep, cut or change in
each point, and then give the order you would build in.

## What Dabbler is

An AI-led coding-session framework. A person writes a section of a
session plan and starts the session. An authoring AI (the Author) works
in an engine CLI (Claude Code, Copilot CLI or Codex). The framework has
a model from another vendor (the Primary Reviewer) review the change,
runs the tests, commits, pushes and closes. A third vendor's model (the
Auxiliary Reviewer) judges disputes. A release is a session of its own.
A VS Code extension shows two panels, Solution Explorer and Work
Explorer, and a terminal that prints the run's lines. A Visual Studio
extension renders the same data. The code today: about 76,600 lines,
195 rules, 1,845 tests.

## The design as it stands after round 37

Ten rules:

1. Planned: a session starts from a plan section a person wrote, in a
   folder with no uncommitted work.
2. Independent: the reviewer is from a different AI company than the
   Author and is never swapped.
3. Reviewed whole: nothing is pushed until the reviewer has explicitly
   passed the whole change, including whether it serves the plan.
4. Findings answered: every serious finding is fixed, or rejected with
   evidence; the third vendor settles what the plan requires and cannot
   change the plan.
5. Bounded: after three rounds, whatever is still open goes on an
   approval list and the session finishes without stopping.
6. Tested once: after review passes, the project's tests run once on
   exactly the files to be committed.
7. The framework commits what was reviewed and tested, and pushes only
   when nothing is waiting for a person's approval.
8. Only the framework writes the record.
9. A person's powers stay a person's: a person approves an item on the
   list, or leaves it and a session is inserted next in the plan to deal
   with it. Only a person starts that session.
10. A release is a session of its own, after every suite passes whole.

Also settled: the framework still hands the Author one step at a time
and updates the Work Explorer, with nothing refused at a step. A plan
section may carry a `Refs:` line that is copied into the record and the
commit message; a separate tracker application owns "every requirement
is handled". Removed: a check command for each step, tests after each
step, file-list matching, compile and lint before every review round,
"only what changed" review rounds, the six endings at the round cap.

## The new points

**P1. Retire the Mechanic.** Today, at some stops, the framework opens
a fresh AI (the Mechanic, on the session's own model) to try a fix
before a person is called. In the record, 22 of 29 waits for a person
began after a Mechanic had already handed the stop back. The author now
says: with fewer rules and inserted sessions, eliminate it. For now,
leave its code in place, set it off by default, and remove its
instructions and its parts of the user interface.

**P2. The inserted session can run on a better model.** The author's
point: disputed work is sometimes the result of choosing a model that
was not capable of the work. A person can open an AI consult on the
item first, then start the inserted session on a more capable model.

**P3. Effort level and context size as choices.** Users asked to set
them beside each model choice. Claude Code accepts `--effort`; Copilot
CLI accepts `--reasoning-effort` and `--context` (default or
long_context). Today the Author's effort is recorded and not passed to
the engine, context size is not a choice, and the reviewers' effort is
fixed in shipped configuration. Proposed: two more choices beside each
model, read through the same layers as the model; a level a model does
not support is dropped with a note, not refused.

**P4. Changing the plan while a session runs.** Anyone may edit the
plan section, a person or the Author at a person's request. The edit
counts for nothing until a person approves it: the framework keeps the
plan as it stood at the start and puts one card on the approval list
with both versions side by side. Nothing is pushed until it is
approved. The card can be approved at once. The Author is told through
a message for its next instruction; the reviewer reviews against the
new plan and sees both. Changes are NOT limited to work not yet done,
because the plan is prose and the framework cannot tell which sentences
belong to finished work. Known weak point: the framework tells a person
from an AI by looking for an AI tool's marker in the shell.

**P5. A third panel, "Human Input Needed".** Below the Work Explorer.
It lists every item a person owes: approval cards, plan changes, and
the stops that remain (reviewer unreachable, no funds, push refused).
Scrollable; a tick box beside each item; a hover and a detail page for
more. Hidden when empty; a count on the extension's icon. Ticking does
nothing by itself: one "Apply" action states what will happen ("2
approved, will push; 1 left, session 434 will be inserted"). The router
produces the list as data so both extensions and the command line show
the same thing.

**P6. Feedback while long tests run.** Users with long test suites
wonder whether the tests are running. The author asked whether tests
could be organised into batches of about 30 seconds, with the terminal
naming each test before it runs, without making Dabbler harder to use
for other kinds of work. Facts: the terminal already announces each
background job and prints that job's output as it arrives. Some test
runners print almost nothing until they finish (`dotnet test` at its
default setting). The framework records how long each suite took
before. Proposed instead of batching: announce each suite with how long
it usually takes; print elapsed time against that; say plainly when a
job has printed nothing for a while; document a verbose setting for
quiet runners; let a project owner split a long suite into several
declared suites if they want batches.

## What the records say

One machine only (the framework author's), 309 closed sessions.

- Median session 16.9 minutes; the framework's own work is 5.3 of them.
- 78% pass review in round 1; 98% within three rounds.
- 29 stops for a person in 25 sessions, median wait 30 minutes.
- The ten longest sessions (9 to 27 hours) were all an instruction to
  the Author left unanswered, cause unknown.
- Staff machines (Copilot CLI, a Sonnet author, .NET) are not measured.

## The questions

1. **P1.** Is "off by default, code left in place, instructions and UI
   removed" the right way to retire it, or should the code go at once?
   What stops would then reach a person that did not before?
2. **P2.** Should the framework do anything to help here (for example
   suggest a model for an inserted session), or leave it entirely to
   the person?
3. **P3.** Keep, cut or change. What should happen when a level is not
   supported? Should the reviewers get the choice too? What is the
   danger for session time and cost, and the least that guards it?
4. **P4.** Is approval-by-card safe enough? Is "not limited to work not
   yet done" right? What is the least that makes the person-or-AI
   weakness acceptable?
5. **P5.** Keep, cut or change. What must a card show? What goes wrong
   with a tick box and one Apply action? Should ordinary stops and
   approval cards really share one panel?
6. **P6.** Is "announce, elapsed against usual, say when silent" enough,
   or is batching worth its cost? Anything simpler?
7. **The order to build in.** The author's sessions are small (three to
   six steps each), each release goes to staff the same day, and the
   framework builds itself using its own sessions. Give the order you
   would build in, as a numbered list of about 8 to 14 sessions, each
   one line, each leaving the framework working. Say which come first
   because they remove the most with the least risk, and where a
   release belongs.
8. **What must not be done in one step.** Name anything in this design
   that is dangerous to change while the framework is using itself to
   make the change, and how to do it safely.
9. **What to measure, and when to stop.** After which session would you
   stop and measure before building more, and what result would make
   you undo something?
10. **Still unclear.** Name anything in the ten rules or these six
    points that a developer would not understand the first time it
    stopped them.

## Rules for your answer

- No estimates of calendar time or effort, and no argument from effort.
- Plain language a non-programmer could follow.
- Remove before adding. Prefer a change that deletes a mechanism.
- Say plainly where the author is wrong.
- Shape: **Verdict** (two sentences); then sections numbered 1 to 10.
  Under 1,700 words.
