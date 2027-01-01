# UAT: two people's lines, merged into the main line

What this page covers: two developers who each run sessions on a
[line of their own](../driving-a-session.md#a-line-of-your-own), on a branch
of their own, and a maintainer who merges both branches and releases after
each. It records what happened to the record files, what the next start on the
main line listed, and what the release then said. How a team works day to day
is in [Working as a team](../guide/teams.md).

## What was walked, and what was not

Walked on 2027-01-01 on one Windows 11 machine, with the router built from this
repository before the release of 4.4.0. A script typed the commands. It ran
them in three clones of one bare repository, each clone with its own git name.
The sessions, commits, pushes, merges and releases are real.

| | |
| --- | --- |
| The author's work | Scripted: each session writes one small file |
| The reviewer | Scripted: Dabbler's `offline` vehicle, which reads its replies from files. No model was called |
| The approvals in Waiting on You | Made by the script, through the call the VS Code extension makes when a person presses **Apply**. No window was open |
| The package a release publishes | Packed, and handed over as a tag at origin. There was no feed |
| Two people on two machines | **Not walked** |
| A pull request on GitHub or Azure DevOps | **Not walked**: the merges were made with `git merge --no-ff` |
| A squash or a rebase | **Not walked** here |
| Two people who change the same lines of code | **Not walked**: each session wrote a file of its own, so nothing but a record file could have conflicted |

## The walk

Robin Hale maintains the repository and owns the main line. Kim Mills and Lee
Chen each have a line and a branch.

| | Who | What | Result |
| --- | --- | --- | --- |
| 1 | Robin | Sets the project up and runs session 1 | Passed |
| 2 | Kim | Branch `kim/farewell`, session `kim-mills-1` | Passed in round 1 |
| 3 | Lee | Branch `lee/thanks`, session `lee-chen-1` | Passed in round 1 |
| 4 | Kim | Session `kim-mills-2` | **Three rounds used up.** Held with one card, then pushed when Kim approved it |
| 5 | Robin | Merges `kim/farewell`, runs session 2, releases 0.1.0 | [The first merge](#the-first-merge-kims-branch) |
| 6 | Lee | Merges `main` into `lee/thanks`, session `lee-chen-2` | Passed in round 1 |
| 7 | Robin | Merges `lee/thanks`, runs session 4, releases 0.2.0 | [The second merge](#the-second-merge-lees-branch) |
| 8 | Kim | New branch `kim/next` from `main`, starts `kim-mills-3` | Started |

### How each contributor began

The first start was refused, as it should be, and named both ways on:

```
start: refused -- the main line of sessions in this repository is Robin Hale's, and Kim Mills has not said which line to use. Start again with `--line own` to keep your sessions in docs/sessions/kim-mills/, numbered from 1, or with `--line main` to run them on the main line. The answer is kept in this checkout, and is asked for once.
```

With `--line own` it was refused again until the plan was written **and
committed**. Later starts asked nothing.

### The first merge: Kim's branch

- **Conflicts on record files:** none. Everything the line wrote is in
  `docs/sessions/kim-mills/` and `docs/transcripts/kim-mills/`.
- **The next start on the main line** went on, and listed one commit:

  ```
  start: e1e83c1 brought kim-mills-1, which a reviewer passed: its record names this commit.
  start: 1 commit no review has passed has arrived since the last start (session kim-mills-2: its reviewer did not pass all of it, and what was open was left to a person). A person decides in the Waiting on You panel of VS Code, or the list of the same name in Visual Studio. This start goes on.
  ```

  Kim had approved that work on their own line. The maintainer is asked all the
  same, because no reviewer passed it.
- **The release of 0.1.0** was refused until that was decided:

  ```
  start: refused -- 1 commit has not been reviewed and passed (session kim-mills-2: its reviewer did not pass all of it, and what was open was left to a person), and session 003 releases 0.1.0. A person decides in the Waiting on You panel of VS Code, or the list of the same name in Visual Studio. Then start session 003.
  ```

  Robin approved it, with a reason. The same start then released 0.1.0, and the
  tag `v0.1.0` reached origin.

### The second merge: Lee's branch

Main had moved on by two sessions and a release since Lee's branch was cut, and
Lee had merged it into the branch.

- **Conflicts on record files:** none, in Lee's merge of `main` and in Robin's
  merge of the branch.
- **The next start on the main line** listed nothing:

  ```
  start: e9f670e brought lee-chen-1, which a reviewer passed: its record names this commit.
  start: f78d55e brought lee-chen-2, which a reviewer passed: its record names this commit.
  ```

- **The release of 0.2.0** started at once and published. The tag `v0.2.0`
  reached origin.

## What the walk found

**A line that took in the main line asked its owner about work the main line
had already settled.** Lee's start at move 6 listed two commits as not
reviewed: Kim's, which Robin had approved two moves before, and the release's
own `Stamp 0.1.0`. Kim's start at move 8 listed both releases' stamps. Nothing
was stopped, and a line does not release, so nothing waited on the answer. But
each developer would have been asked again after every release.

It was fixed the same day, in the session that made this walk. A start on a
person's own line now leaves out what a start on the main line has looked at.
Moves 6 and 8 were made again from the same commits: Lee's start listed
nothing, and Kim's listed only a commit made by hand on `kim/next`, added to
show that one is still listed.

The review of that session found the other half: a commit already on a line's
list stayed there after the main line had taken it over. That is fixed too. It
was checked in the same repository, by merging Kim's commit, starting a session
on the main line, and reading Kim's list again with the router's own function
rather than with a start.

Two things are as designed, and worth knowing:

- A plan has to be committed before the start that uses it. The refusal says
  so.
- The branch of a held session is not pushed until its card is decided, so a
  pull request opened before then does not show that session.

## Walk it again

You need this checkout, built with `npm run build -w dabbler-ai-router`, and an
empty folder. In PowerShell, from the root of this checkout:

```powershell
$cli = "$PWD\packages\router\dist\dabbler.cjs"
function dabbler { node $cli @args }
$walk = "$env:TEMP\two-lines"
New-Item -ItemType Directory $walk | Out-Null
git init -q --bare -b main "$walk\origin.git"
foreach ($who in @(@('robin','Robin Hale'), @('kim','Kim Mills'), @('lee','Lee Chen'))) {
  git clone -q "$walk\origin.git" "$walk\$($who[0])"
  git -C "$walk\$($who[0])" config user.name $who[1]
  git -C "$walk\$($who[0])" config user.email "$($who[0])@example.test"
}
Set-Location "$walk\robin"
```

Then:

1. In `robin`, commit a small project with a test, run `dabbler bootstrap`, and
   declare the test as a suite in `dabbler.yaml`, with a `packaging` block. Write
   a plan of five sessions whose third and fifth are headed
   `Release 0.1.0 (release: 0.1.0)` and `Release 0.2.0 (release: 0.2.0)`. Commit,
   push, and run session 1.
2. Pull in `kim` and `lee`, and make the moves of the table in order, with the
   commands of [Working as a team](../guide/teams.md).
3. To have the reviewer scripted as here, run `dabbler bootstrap --transport
   offline` in step 1, and point `DABBLER_OFFLINE_RESPONSES` at a folder of files
   named `001.md`, `002.md` and so on, one folder for each clone. Each review
   reads the next file. A file that says `VERIFIED` passes. Three of these, one
   after another, use up a session's rounds:

   ```
   ISSUES FOUND

   Issue 1: the farewell has no name in it.
   Severity: Major
   Evidence paths: src/farewell.mjs
   ```

Whoever walks it again adds the date and what they saw, and above all whether
it was two people on two machines.
