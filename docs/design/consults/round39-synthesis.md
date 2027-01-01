# Round 39: several developers in one repository

Asked by the operator on 2027-01-01. Advisors: Astra (`gpt-6.3-astra`)
and Carbon (`gemini-4-carbon`), both over the direct API, same brief
(`round39-brief.md`). Nothing is planned by this file. The
recommendation at the end waits for the operator.

## The question

Today one person, on one branch, runs one numbered line of sessions. A
project reported that a contributor who runs Dabbler in a fork collides
with the maintainer's session numbers. The operator's wider concern is
staff: several developers in one repository, a branch each, merging by
pull request. The operator proposed a registered prefix for each
contributor, such as `DD-`.

## Where the advisors agree

- **Build a folder for each line of sessions** (design 3 in the brief).
  Each line has its own plan, state, logs and transcripts, and numbers
  from 1. No file is written by two people, so a merge never conflicts
  on the record.
- **A prefix alone solves nothing.** `DD-12` and `KM-12` in one
  `sessions.json` and one `session-plan.md` still conflict at every
  merge. The folder is what keeps them apart.
- **The name is for a line of work, not for a person.** One developer
  on two branches at once would collide with themselves under `DD-`.
- **No register file.** It would be one more file two people write. The
  folders on the trunk are the register.
- **A single developer sees no change.** The existing root stays as it
  is, with plain numbers. Nothing is renamed or migrated.
- **The order of merges into the trunk is the order.** No global
  session number, and no clocks.
- **Rollback stays inside a line, before it merges.** Merged work is
  undone by a new session on the trunk.
- **Releases stay on the trunk.** The project work plan is written from
  the trunk only.
- **A fork's session record is never merged** into a project whose
  maintainer did not run those sessions.
- **What counts as reviewed must be settled first.** The framework's
  line in a commit message can be typed by hand, and the working record
  is on another machine.

## Where they split

| Question | Astra | Carbon |
|---|---|---|
| Who names a line | The maintainer, by a small pull request that creates the folder | Nobody in advance; the framework creates the folder when a line starts, named after the branch or ticket |
| The change log | One for each line | One, on the trunk only |
| Sessions that arrive by pull request | Treated as outside work at first: the maintainer approves them or a session reviews them again | Trusted for staff, if each framework commit names a session the line's record on the trunk holds as closed and reviewed |
| What a line is tied to | Not a branch; a line can outlive a branch and pass to someone else | Usually the branch |

## Where they say the operator is wrong

- Both: the prefix names a person. It should name a line of work.
- Both: a prefix does not make a shared file safe.
- Carbon: keeping `docs/sessions/` out of a fork's pull request is not
  enough, because the fork's commits still carry the framework's line.
- Astra: who may accept work, what counts for a release and where
  rollback stops matter more than how the prefix is spelt.

## Checked against the source

- **Separate sessions roots are not safe today**, although every
  command takes `--sessions-dir`. Both advisors said to check, and they
  were right:
  - Transcripts go to `docs/transcripts/session-N.html` whatever the
    root is (`TRANSCRIPTS_DIRNAME` in `journal.ts`). Two roots would
    both write `session-1.html`.
  - The working record is `.dabbler/runs/s<N>/`, by number alone
    (`sessionRunDir` in `ledger.ts`). Two roots on one machine would
    overwrite each other.
  - `approvedPlan.ts` names `docs/sessions` as a fixed path in one
    place.
- **Carbon's trap is in the source.** The check for code committed
  outside a session passes over any commit whose message carries the
  line `Dabbler-Commit: framework`, and asks nothing else of it
  (`land.ts`). So a fork's session commits, merged as they are, would
  not be listed for the maintainer. This was read, not run.
- Carbon wrote that two lines choosing one folder name would be stopped
  by git as a conflict. That holds where both add the same files, which
  two new lines would.
- Neither advisor's claim about what the Visual Studio and VS Code
  extensions would need was checked.

## The sentence for a CONTRIBUTING file today

> If you use Dabbler in your fork, open the pull request with
> `docs/sessions/` and `docs/transcripts/` as they are on `main`, and
> with no commit message that carries the line `Dabbler-Commit:
> framework`. The maintainer squash-merges and reads the message of the
> commit that results.

## Recommendation to the operator

1. **Build a folder for each line of sessions, and keep the prefix as
   the line's name.** `DD-12` is session 12 of the line `dd`, kept in
   `docs/sessions/dd/`. The operator's idea stands with one change: the
   name belongs to a line of work, and a person who works on two
   branches at once has two lines. The existing root is the trunk's own
   line and keeps its plain numbers.
2. **The framework creates a line when a person starts one, and a name
   is any name not yet a folder.** This is Carbon's side. A pull
   request to reserve a name is a step a person pays every time, and
   git already refuses the second of two lines with one name.
3. **One change log and one project work plan, on the trunk.** Also
   Carbon's side. A line writes neither, and cannot release.
4. **For staff, a line's sessions are accepted when they merge, if
   every framework commit names a session that the line's record holds
   as closed and passed.** Anything else is listed as code outside a
   session, as now. Astra's rule, that everything arriving by pull
   request is reviewed again, would have every staff change reviewed
   twice. Who may merge is already decided by the repository's own
   pull request rules. This is the one point that is the operator's
   alone to decide, because it says what a release may publish.
5. **First, close the gap in the check.** The framework's line should
   not clear a commit by itself in any repository. This is wanted
   whatever else is built, and it is the part of the report that gives
   a wrong result today.
6. **Then make two lines safe on one machine and walk it**: transcripts
   and the working record kept by line, a line that writes no project
   file and runs no release, and two lines merged in a scratch
   repository from the command line. The Work Explorer and the Visual
   Studio extension follow only when that walk has been read.

What to measure in the walk: conflicts on record files, as apart from
code; commits the check missed; and how often a person wanted to roll
back after a merge.

## What the operator decided

On 2027-01-01, after reading the above:

- Work that arrives by pull request is not reviewed a second time. The
  framework checks that the committed record, the transcripts among it,
  shows the work was reviewed. This is point 4.
- Where a review was bypassed, for example by a person's override, a
  separate session reviews that work.
- A line is named from the person's git name, so nothing is registered.
  This differs from point 1 and from both advisors, who wanted a line of
  work. The limit it brings is that a person runs sessions on one branch
  at a time.
- The primary author keeps the main line, with no folder of its own.

Planned as sessions 469 to 474, with 4.4.0 in session 474.
