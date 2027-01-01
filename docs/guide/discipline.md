# The rules an AI works inside

An AI engine that writes code in a Dabbler session follows rules, and none
of those rules depends on the engine choosing to follow them. Each one is
enforced by the framework, which is ordinary deterministic code: it runs
the tests itself, reads the working tree itself and keeps the record
itself. This page lists the rules, says what enforces each, and names the
command or file where you can see it happen.

It is written for someone deciding whether to trust the product, not for
someone driving a session. The full account is
[Driving a session](../driving-a-session.md).

## One instruction at a time

The engine does not follow a written procedure. It asks the framework for
an instruction, does what that one instruction asks, and answers it:

```
dabbler session next --sessions-dir docs/sessions
```

prints one instruction as JSON and exits. Its `ask` says what to do and its
`answer_command` is the command that reports the work. Running that
command is the answer, and when the framework has finished everything the
answer caused it prints the next instruction. The instruction in hand is
the whole of what is asked: the engine does not decide what comes next,
and there is no step it can skip ahead to.

An answer to some other question comes back as a `rejection` with its
reasons, and so does a plan, or an answer to the reviewer's findings, that
does not fit. Three refusals of one of those stop the session for a person
to look at.

*See it:* `dabbler status` names the instruction that is owed and for how
long. Every instruction and answer is a line in
`.dabbler/runs/s<N>/driver/events.jsonl`.

## The steps are declared before the work

The first instruction of every session asks for a work plan and nothing
else: the engine is told to change nothing yet. The plan is a list of steps,
each an id and what to do in words. They are handed over one at a time, and
the Work Explorer shows each.

The engine may change the steps it has not reported yet with `dabbler
session plan amend --remaining-file <path> --reason "<why>"`. What the
session is held to is its section of the session plan, which that does not
change: [a person approves a change to it on a card](../driving-a-session.md#changing-the-plan-while-a-session-runs).
The amendment is written to the record with its reason.

*See it:* the accepted plan is `.dabbler/runs/s<N>/driver/plan.json`;
amendments are `.dabbler/runs/s<N>/driver/amendments.jsonl`.

## The work is judged at the review and the final run

A step is reported done or blocked, and nothing is run or compared at a
report. What the framework does not take the engine's word for comes after
the last step:

- **What changed.** It reads the change from the working tree as git would
  commit it, and the reviewer, from another provider, is shown all of it.
- **Whether it works.** It runs the test suites that cover the change
  itself, over the reviewed tree, and commits nothing they did not pass on.

A test failure the engine missed while it worked is therefore found after
the review, and costs a fix and another review.

*See it:* `report-accepted` lines in
`.dabbler/runs/s<N>/driver/events.jsonl`, and the same lines in the Dabbler
Terminal as they happen.

## The run of record is held to the tree it ran against

After review, the framework itself runs each declared test suite that
covers a file the session changed. A document counts only for a suite that
covers it by name, or covers a folder of documents and pictures alone, so a
session that changes a README waits for no tests. A suite that is not run is
named in the Dabbler terminal and on the session's record, with the reason,
and a release runs every suite whole. A file that no suite covers runs
nothing, so a project names each file its tests depend on, a lock file among
them, in the suite's `covers`.

The result is recorded with a digest of the code it ran against:
SHA-256 over the path and the SHA-256 of the content of every file the
suite covers, tracked or new, sorted by path, so
that only bytes move it and never a timestamp. If the code changes after
that run, the digest no longer matches and the run is stale; the close
refuses it and the suites must run again. A repository that builds code but
declares no suite is refused too: nothing would measure the work.

*See it:* `dabbler session close --dry-run` prints each close gate's row
without writing anything.

## The gates at the close

A session closes only when every gate passes. Each one reads the record or
the repository, never the engine's account of them:

| Gate | What it reads |
| --- | --- |
| `verification_clean` | The review ledger: the latest round is not blocking, the tree has not changed since that round, and the session state was written only by the framework. |
| `working_tree_clean` | `git status`: nothing is left uncommitted. |
| `pushed_to_remote` | git: the branch has an upstream and is not ahead of it. |
| `test_run_fresh` | The run of record: every required suite that covers what the session changed passed, against the digest of the tree as it now stands. |
| `published_when_releasable` | The packaging record: a session that declared itself releasable has a publish recorded. |
| `verdict_vocabulary` | Every stored review verdict: each one is exactly a word from a closed list. |

The framework commits, pushes and closes. The engine runs none of those
steps and is not asked to.

## A commit no session made is listed

Code committed between sessions has been through no review. At each start the
framework reads the commits since the last one and lists those it cannot clear,
as one item in the **Waiting on You** list. No start is refused for it, but a
release is, until a person approves them or sends them to a session.

What clears a commit is this repository's own record, and not what its message
says. `Dabbler-Commit: framework` is on every commit any copy of Dabbler makes,
a contributor's in a fork among them, so a commit that carries it is still
listed unless `sessions.json` accounts for it or it changes only the session
records.

*See it:* `outsideCommits` in `docs/sessions/sessions.json`, and
[Commits made outside a session](../driving-a-session.md#commits-made-outside-a-session).

## The verbs that are a person's

Some decisions are not the engine's to make, and the framework refuses them
to an engine. It recognises an engine by the environment its terminal
carries: the terminal the extension opens for the engine is marked, and so
is each vendor's own CLI. A refused engine is told to report the step
blocked and to name the verb a person would use.

- `dabbler session cancel`: cancel the session in flight.
- `dabbler session rollback`: return the repository to where a session
  started, undoing it and every session after it.
- `dabbler session close --force`: close every open session of the plan,
  which is how a whole plan is abandoned.
- `dabbler session hold-release`: hold a session's release.
- `dabbler session waive`: take the session past the stop it stands at,
  once, for a person's reason. It changes no verdict; what it leaves
  on the record is described in [The record](the-record.md).

## What the framework does so that no AI has to be trusted to

Every deterministic job in a session is the framework's:

- registering the session and keeping its state;
- tracking progress, phase by phase, and saying who owes what;
- sending the work to a reviewer from a different provider, round after
  round, and recording each verdict (see [Verification](verification.md));
- running the test suites as the run of record;
- the commit, the push and the close;
- rendering the transcript page that is committed after the close.

What is left to the AI is the work that is not deterministic: reading the
code, writing the plan, writing the change, and answering a reviewer's
findings.
