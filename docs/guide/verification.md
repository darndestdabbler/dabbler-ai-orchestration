# Two models from different providers

The AI that writes a session's code never judges it. Before anything is
committed, a model from a different provider reviews the work, the author
answers each finding by fixing it or disputing it with evidence, and the
round repeats over the fix. The framework runs this loop. No person has to
be present, and no person or AI can type a verdict in place of a review.

This page says how. The full account is in
[Driving a session](../driving-a-session.md), under *What the Primary
Reviewer can see, and what it may ask for* and *The one stop with no
forward exit, and the verb that is one*.

## Who reviews

- The **Primary Reviewer** reviews every round. It is never the author's
  provider and never the author's model.
- The **Auxiliary Reviewer** settles a dispute the Primary Reviewer and the
  author could not. It is neither the author's provider nor any provider
  that has already reviewed the session.

The framework enforces this; neither model is trusted to. The author's
provider is worked out from the vehicle and model the session actually
runs under, never from a label, and it is excluded twice: once when the
candidates are chosen, and again just before the call goes out.

A person can choose the reviewer's model, with
`dabbler configure --reviewer-model <id>` and `--auxiliary-model <id>`.
A chosen model is used or refused, never silently replaced by another.

If no reviewer outside the author's provider can be reached, the session
does not start, and `session start` says so. If one becomes unreachable
later, no verdict is written and the close stays blocked until a person
makes a reviewer reachable.

*See it:* `dabbler configuration explain` names the reviewer each role
would use and the layer that chose it.

## What the reviewer is sent

Every round, the reviewer is sent the session's section of the plan word
for word, the work plan's task, the decisions recorded
during the session, and the list of changed source files that have no test
named after them. The prompt template is
`packages/router/prompt-templates/verification.md`.

- **Round 1** is shown the whole change: the complete diff of the working
  tree against the last commit, and the content of every new file.
- **Each later round** is shown only the fix: the diff from the tree the
  previous round saw. The previous findings come back with it, and for
  each blocking one the reviewer answers whether the acceptance criterion
  it wrote then now passes; where it passes, the finding is resolved. A
  new finding is allowed only inside the lines the fix changed, with one
  exception: a harder case of the same thing, which the first criterion
  was too weak to reach, may be raised as a new finding. It is not the old
  one re-raised, and it blocks only if it clears the "so what?" test by
  itself.

Before a round is sent, the repository's compile, typecheck and lint
controls run, and a red one refuses the round without sending it.

The reviewer judges work against the session plan's section. A session's
non-goals are written there, in its **Non-goals** paragraph, and approved
with the plan; the work plan names none. Work that paragraph rules out is
a blocking finding, and so is work the section requires that the session
did not do. Work beyond the task that no non-goal names is a nit. A
non-goal the work has to cross is a change to the plan, and a person
decides it.

Where the session's section changes during the session, the reviewer is
shown it as it read at the start and as it reads now, and holds the work
to the start. A change that removes or weakens what the section asked for
is a finding, and your judgment settles it: `dabbler verify judge`, or an
adjudication you call. When you approved the change, the author answers
the finding by rejecting it with `"judge": true`, and the session stops
for you to judge it.

**A Word document.** When a session's plan asks for a `.docx`, the author
writes the document itself and reads it before reporting the step, rather
than writing a script that produces it. The reviewer cannot read the bytes
of a Word file, so it is sent the document's text instead: one paragraph
to a line, headings marked, tables a row to a line. It holds that text to
the plan as it would any other deliverable. It is not shown the layout or
styling, so how the document looks is yours to judge before you rely on
it.

## What the reviewer is asked about tests

The framework runs the automated tests before any code is committed: each
step's tests as the step is reported, and the declared suites once review
is done (see [The rules an AI works inside](discipline.md)). The reviewer
writes no tests and runs none.

It is shown every changed source file that has no test named after it and
asked to judge whether what changed is tested. A test the session's own
plan promised and did not deliver is a blocking finding. Any other missing
case is advice, which the reviewer is asked to write as the test somebody
would add.

## Findings, fixes and disputes

A finding is `critical`, `major` or `minor`. Critical and major findings
block; a round whose findings are all minor ends the loop, and the work
counts as verified.

For each blocking finding, the author either fixes it or disputes it. A
dispute must carry evidence: a reason and at least one file in the
repository, cited by path and, if it likes, by line range. A dispute made
of prose alone is refused. A fix is run through every check of the plan
before the next round is sent.

The next round is shown each dispute beside its finding and either upholds
or withdraws it. All of this happens round after round, without a person,
up to the cap: seven rounds, unless the repository's configuration sets
`verification.settings.max_rounds`.

## At the cap

When the last round still has blocking findings and the author has changed
the work to answer them, one more round reviews that change. No one has to
ask for it, and it sends nothing back to the author:

- **It finds nothing blocking.** The session is verified.
- **It still finds something blocking.** The session stops for a person,
  with three ways on: the **Auxiliary Reviewer** judges the findings
  (`dabbler verify adjudicate`, after recording a dispute against each);
  more rounds are bought (`dabbler verify reopen`); or the session closes
  as it is (`dabbler session waive`). A session closed as it is cannot be
  in any release until it has been reviewed again, with `dabbler verify
  reopen --session-number N`.
- **Nothing changed since the last round.** The session is unresolved. The
  close stays blocked, and the findings are read when the next session is
  planned.

If the change that answers a finding is to the session plan alone, that
last round is shown the plan as it read before and after the change, and
the decision that changed it. A fix that landed at the cap with no review,
on a record from before that round existed, reads "ended at the cap,
unreviewed" and is never called passed.

If every blocking finding at the cap is disputed, the decision goes to a
person, who can send the disputes to the **Auxiliary Reviewer** with
`dabbler verify adjudicate`. The auxiliary sees each finding, its dispute
and the evidence, raises nothing new, and either upholds or overrules each
one; anything it leaves unclear counts as upheld. If it overrules them all,
the session is verified. If it upholds any, the session is unresolved.
Adjudication runs once per session.

A cap is a spent budget, not a judgment, so more rounds can be bought:
`dabbler verify reopen --rounds N --reason "<why>"`. It buys rounds of
review and never a verdict, and it is refused after an adjudication.

## The record of a review

The reviewer's raw output is written to
`.dabbler/runs/s<N>/round-<n>-verifier-output.md` byte for byte, before
anything parses or displays it. Each round's verdict and findings are a row
in `.dabbler/runs/s<N>/rounds.jsonl`.

## No verdict a person can type

A verdict is one of three words, `VERIFIED`, `ISSUES_FOUND` and
`REMEDIATED_AT_CAP`, and only the framework's own writers stamp one. The
close gate `verdict_vocabulary` refuses any other word in the record, and
`dabbler verify waive` is refused by name: there is no waiver of a verdict.

What a person does have is `dabbler session waive --reason "<why>"`, which
takes a session past the one stop it stands at. It writes no verdict:
whatever was unmet stays written as unmet, and the close says it had an
authorised exception. [The record](the-record.md) says what it leaves
behind.
