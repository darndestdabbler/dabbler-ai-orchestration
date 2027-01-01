# Consult with AI, and stops

What happens when it gets stuck? The session stops and comes to a person.
The message says what happened, who acts next and the ways on, each with
what it costs and its command. **Consult with AI** opens an AI to talk to
about the plan, a question or that decision, and it drives nothing.

This page says what a consult may do, and the ways past a stop. The full
account of stops and the exceptions to them is in
[Driving a session](../driving-a-session.md), under *When the framework stops*.

## Consult with AI

**Consult with AI** is on every session's menu in the Work Explorer and on
the repository's own, whatever state the work is in.

![The Work Explorer's menu on a planned session, csv-parser-dotnet's
session 001: Start Session, Start Session with Different Models, Consult
with AI, and Cancel Session.](media/session-menu.png)

It asks the same two questions Start Session does, which engine and which
model, and refuses a model Start would refuse. Then it opens that engine's
own CLI in a terminal, in the repository, and gives it one sentence: run
`dabbler consult` and read what it prints before anything else, then ask
the person what they need. Nothing is registered and no session is started.

What `dabbler consult` prints is the **brief**: where the plan files and the
record are, what is true now (which session is in progress, or how many are
complete), how a planned session is written and what the next free number
is, and the licence. The licence says:

- answer questions and read anything;
- edit and commit the plan files when asked, but only while no session is
  in progress -- with one in progress, draft the text in the chat and write
  it once that session has closed, because the edit would be reviewed
  and committed as that session's work. The one exception is the running
  session's own section, whose edit is a proposal you approve on a card;
- commit and push every file it changes before the consultation ends,
  since Start Session refuses a tree with uncommitted changes;
- change no code, no record under `.dabbler/` or the router's files, and no
  verdict;
- turn work that changes code, a fix the framework needs included, into a
  planned session, never its own edit.

So a consult is for three things: **a question** (why did this stop, what
does this session do, what would a rollback keep), **a change to the
plan** (insert a session, split one, add testing), and **a decision at a
stop**, where it reads what the person reads before choosing a way on. It
runs no session, answers no instruction and starts no waiter.

![A Consult terminal running Claude Code on csv-parser-dotnet. It has read
the brief and says it is there to consult, not orchestrate: no session is in
progress, 5 of 7 are complete, the next free number is 8, and it may edit
the plan files but no code. The person asks it to insert a session before
006 for more testing of the work so far, and to make sure 006 and 007 plan
ample testing.](media/consult-request.png)

No session was in progress, so the consult wrote the new session into
`session-plan.md` and, as its brief requires, committed the change for the
person to review. The sessions after it moved up one number.

![The Work Explorer afterwards: csv-parser-dotnet at 5 of 8, with 006 "Test
hardening for the model and the CSV reader", 007 "Database layer" and 008
"Console application" not started, and five
complete.](media/consult-result.png)

`dabbler consult --sessions-dir docs/sessions` prints the same brief in any
terminal, and changes nothing.

## Check this stop

**Check this stop** (`dabbler triage`) is on the session in flight while a
stop stands. It is one provider call, and the menu says so before it runs:
a model from a provider that is not the author's reads the record, and says
whose problem the stop is and what it recommends. The answer is kept as
advice and decides nothing. See *An exception is checked and authorised* in
[Driving a session](../driving-a-session.md).

## Review exception

**Review exception** shows the card a person reads before going past a
stop: the rule and what was unmet, from the record; the advice in the adviser's words; and what the record will
say afterwards. Closing it changes nothing. Typing a reason runs `dabbler
session waive --reason "<why>"`, which takes the session past that one stop
on the person's authority; what was unmet stays written as unmet, and no
verdict is changed. See *Going past a stop with `session waive`* in
[Driving a session](../driving-a-session.md).

## Report this stop to Dabbler

**Report this stop to Dabbler** (`dabbler session defect-report`) is for a
stop where the framework itself is what is wrong. It writes a short report
under `.dabbler/reports/`: the versions, engine, vehicles and the stop's
rule; and sections for the problem, a suggested fix and an example, left for
the person to write. Writing it calls no model. Nothing is sent: the person
reads it, and sends it if they choose. See *When the framework itself is the
wall* in [Driving a session](../driving-a-session.md).
