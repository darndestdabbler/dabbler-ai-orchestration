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

- **Every round** is shown the whole change: the complete diff of the
  working tree against the commit the session started on, and the content
  of every new file. A later round costs about what the first did.
- **Each later round** is also shown the earlier findings, with what the
  author answered and any judgment, and the reviewer says whether each one
  is answered. A new finding may concern any part of the change.

A large change is shown with fewer unchanged lines around each edit, until
the whole prompt fits the reviewer it is going to. No changed line is left
out. A change that still does not fit stops the session before anything is
sent. The stop says how large the prompt is, how large it may be, and the
two ways on: make the session smaller, or choose a reviewer with a larger
window.

The repository's compile, typecheck and lint controls run after a round
passes, with the tests. A red one is fixed, and the change is reviewed again.

The reviewer judges work against the session plan's section. A session's
non-goals are written there, in its **Non-goals** paragraph, and approved
with the plan; the work plan names none. Work that paragraph rules out is
a blocking finding, and so is work the section requires that the session
did not do. Work beyond the task that no non-goal names is a nit. A
non-goal the work has to cross is a change to the plan, and a person
decides it.

You can change that section while the session runs. The edit is a proposal,
and a card shows it beside the text last approved. The reviewer holds the work
to the text last approved until you approve the edit, and then reviews the
whole change against the new one: a pass given before does not stand. More is
in [Changing the plan while a session runs](../driving-a-session.md#changing-the-plan-while-a-session-runs).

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
of prose alone is refused.

The next round is shown each dispute beside its finding and either keeps
or withdraws it. A finding the reviewer keeps, and the author disputes
again, is judged at once by the **Auxiliary Reviewer**, from a provider that
neither wrote nor reviewed the work. An overruled finding is settled; an
upheld one is owed as a fix. All of this happens without a person, for up to
three rounds, unless the repository's configuration sets
`verification.settings.max_rounds`.

## When the rounds are used up

After the last round there is no other, and the session does not stop.
Whatever is still open becomes a card, and the session finishes **held**:
tested, committed on this machine and not pushed. A card is about one of
three things:

- a blocking finding nobody overruled, with the author's answer and any
  judgment;
- a final test run that failed;
- work that changed after the last review, so no review has read it.

You decide each in the **Waiting on You** panel. **Approve** keeps the work,
and once every card is approved the framework pushes it. **Insert session** has
a new session work on it and be reviewed. The record names you as the one who
approved, and never says that the reviewer did. No session starts past an
undecided card. More is in
[When the rounds are used up](../driving-a-session.md#when-the-rounds-are-used-up).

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
