# Consult: several developers in one repository

The framework author will turn the result into a recommendation for the
operator, and then into planned sessions. Say which design you would
build, what you would cut from it, and what must be settled first.

## What Dabbler is

An AI-led coding-session framework. A person writes a section of a
session plan and starts the session. An authoring AI (the Author) works
in an engine CLI. The framework has a model from another vendor review
the change, runs the tests, commits, pushes and closes. A release is a
session of its own. A VS Code extension and a Visual Studio extension
show the plan and the sessions in a panel called the Work Explorer.

## How sessions are numbered and recorded today

Every fact below was read in the source on 2027-01-01.

- A repository has one sessions root, a folder (`docs/sessions/`). Every
  command takes it as an argument, `--sessions-dir`.
- Sessions are numbered 1, 2, 3 and so on under that root. The next
  number is the count of sections in the plan plus one.
- The root holds these files, and the framework commits them with each
  session's work, in the same commit as the code:
  - `session-plan.md`: one prose file, a section per session, headed
    `### Session 467 of 468: <title>`. New sections are added at the end.
  - `sessions.json`: one row per session, its state and who reviewed it.
  - `activity-log.json`: append-only. Decisions are numbered by counting
    its entries, and `decisions-log.md` is rendered from it.
  - `change-log.md` and `project-work-plan.md`.
- `docs/transcripts/session-467.html`: one page per session, committed.
- Commit subjects are `Session 467: <title>` and `Close session 467 of
  sessions`. Every commit the framework makes ends with the line
  `Dabbler-Commit: framework`.
- `.dabbler/runs/s467/` holds the session's working record: rounds,
  verdicts, test runs. It is never committed and never will be, because
  rollback reads it. So it exists only on the machine that ran the
  session.
- Rollback is "back to before session N", along one line of history.
- A release session publishes what is on the trunk, and refuses while
  any code on the trunk has not been through a session.
- Code committed without the framework's line is noticed at the next
  session start and listed for a person, who approves it or has a
  session inserted that reviews it.
- The guide says: work on one branch. "Until it merges, run sessions on
  one branch only: the two branches would take the same session
  numbers."

So today one person, on one branch, runs one session at a time.

## What was reported

A project that uses Dabbler is opening to outside contributors. Its AI
noticed that a contributor who runs Dabbler in a fork writes to
`docs/sessions/sessions.json` and takes session numbers that collide
with the maintainer's when the pull request arrives. It suggested a
sentence saying a contributor's sessions root stays out of the pull
request.

The operator's wider concern is the operator's own staff: several
developers in one repository, each running AI sessions on a branch of
their own, merging through pull requests on GitHub or Azure DevOps.

## The three cases

- **A. A contributor who does not use Dabbler.** Handled today: the
  pull request arrives as commits without the framework's line, and the
  maintainer approves them or inserts a session to review them.
- **B. A contributor who runs Dabbler in a fork.** Their session commits
  carry both code and the root's files, use numbers the maintainer also
  uses, and carry the framework's line, so the maintainer's side does
  not list them as unreviewed.
- **C. A team.** Several developers, each with Dabbler, one repository,
  a branch each, pull requests into the trunk, all of them wanting the
  record of their sessions kept.

## The operator's idea

A registered prefix for each contributor, used in every session number.
The operator's would be `DD-`, so a session is `DD-467` or `DD-12`.

## Designs on the table

1. **Leave it.** One line of sessions on the trunk. Others contribute
   as in case A. A contributor who runs Dabbler in a fork restores
   `docs/sessions/` and `docs/transcripts/` to the trunk's before
   opening the pull request, and the maintainer squash-merges.
2. **A prefix, same files.** `DD-12` and `KM-12` are rows in one
   `sessions.json` and sections in one `session-plan.md`.
3. **A prefix and a folder each.** Each contributor has a sessions root
   of their own (`docs/sessions/dd/`), with their own plan, state,
   logs and transcripts, and numbers that start at 1. No file is
   written by two people. The sessions root is already an argument to
   every command.
4. **Numbers given at the merge.** A session has a temporary name on
   its branch and takes the next trunk number when it merges.
5. **The record stays off the trunk.** A branch's session files are
   never merged. The trunk's record says only that the work arrived.

## The questions

1. **Which design**, or which mix, for case C? Say what it costs a
   single developer who never has a second contributor. That person is
   most users, and nothing may get harder for them.
2. **The prefix.** Is it the right identifier? Who registers it, where
   is the register kept, and what stops two people taking the same one?
   Should it name a person, or a line of work (a branch, a feature)?
   One person may work on two branches at once.
3. **What a prefix does not solve.** Name each thing in "How sessions
   are numbered and recorded today" that still collides or stops making
   sense with several lines of sessions, and the least that fixes it:
   the plan file, decision numbers, transcripts, rollback, the release,
   the project work plan, the Work Explorer.
4. **Order.** With several lines of sessions, in what order did things
   happen? Is the order of merges into the trunk enough?
5. **The release and the unreviewed-code check.** A release refuses
   while code on the trunk has not been through a session. When a
   branch's sessions arrive by pull request, how does the trunk know
   that code was reviewed, given that the working record is on another
   machine and the framework's line can be typed by hand?
6. **Case B.** Should a fork's session record ever be merged into a
   project whose maintainer did not run those sessions? What is the
   sentence for a CONTRIBUTING file today?
7. **Existing repositories** have hundreds of sessions numbered without
   a prefix. What happens to them, with nothing migrated by hand?
8. **The first step.** What is the smallest change that makes case C
   workable and can be used before anything else is built? What would
   you measure before building the rest?
9. **Where the operator is wrong**, if anywhere.

## Rules for your answer

- No estimates of calendar time or effort, and no argument from effort.
- Plain language a non-programmer could follow.
- Remove before adding. Prefer a design that adds no file two people
  write.
- You have not read the source. Where your answer depends on a fact not
  given above, say so.
- Shape: **Verdict** (two sentences); then sections numbered 1 to 9.
  Under 1,500 words.
