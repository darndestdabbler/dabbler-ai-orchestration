# Working as a team

Several developers can run Dabbler sessions in one repository without getting
in each other's way. Each one has a **line** of sessions: a plan, a record and
numbers of their own. This page says how a second developer begins, how their
work reaches the main branch, and what the person who maintains the repository
sees then.

- [The idea](#the-idea)
- [Your first day on the team](#your-first-day-on-the-team)
- [Every day after that](#every-day-after-that)
- [Merging a line](#merging-a-line)
- [What the maintainer sees afterwards](#what-the-maintainer-sees-afterwards)
- [People who are not on the team](#people-who-are-not-on-the-team)

The commands are for a terminal inside VS Code, where `dabbler` is ready to use.
They call the main branch `main`; where yours is `master`, type that instead.
They start Claude Code. On a Copilot seat, use **Start Session** in the Work
Explorer, which fills in the engine and the model you chose.

## The idea

| | The main line | Your own line |
| --- | --- | --- |
| Whose it is | The maintainer's: the person whose git name is on its last session | Yours |
| Plan and records | `docs/sessions/` | `docs/sessions/kim-mills/`, where your git name is Kim Mills |
| Transcripts | `docs/transcripts/` | `docs/transcripts/kim-mills/` |
| A session is called | session 12 | `kim-mills-12` |
| Runs on | the main branch | a branch of your own |
| Releases | Yes | No. A release is a session of the main line |

No two people write the same record file, so merging two lines cannot make
their records conflict. Code can still conflict, as in any repository.

A repository with one developer has only the main line, and nothing on this
page is needed.

## Your first day on the team

Before you start, install Dabbler and give your machine its own API keys or
Copilot seat, as [Quick start](../quick-start.md) says. The repository itself is
already set up: clone it, and do not run **Set Up New Project**.

**1. Check your git name.** Your folder is named from it, so use the same name
on every machine you work on.

```
git config user.name
```

**2. Make a branch and push it.** Dabbler pushes each session to the branch you
are on.

```
git switch main
git pull
git switch -c my-work
git push -u origin my-work
```

**3. Say that you want your own line.** Choose **Start Session** in the Work
Explorer, then **Use My Own Line**. In a terminal:

```
dabbler session start --engine claude-code --provider anthropic --line own
```

This first start is refused, because your line has no plan yet. The message
names the file to write: `session-plan.md` in your own folder.

**4. Write your plan.** Choose **Consult with AI** and describe the work, or
write the file yourself. A plan can be as short as this:

```markdown
# Kim's plan

### Session 1 of 2: Say goodbye

Add a `farewell` function that takes a name, with a test.

### Session 2 of 2: Say goodbye politely

Make `farewell` start with "Good day to you".
```

**5. Commit the plan.** A session does not start while a file is uncommitted.

```
git add docs/sessions
git commit -m "Plan my first sessions"
git push
```

**6. Start again**, the same way as in step 3. This time the session runs. Your
choice of line is remembered, so you are not asked again.

## Every day after that

Start each session as you would on your own, without naming the line:

```
dabbler session start --engine claude-code --provider anthropic
```

**Run your sessions on one branch at a time.** All your branches share your one
folder. If you run sessions on two of them, both take the same session numbers,
and the second to be merged conflicts with the first. While a pull request
waits, either carry on with the next session on the same branch, or wait until
it is merged.

**To bring in what others have merged**, do this between two sessions, never
during one:

```
git pull --no-rebase --no-edit origin main
git push
```

**When your branch is ready**, open a pull request as your team always does.
First look at **Waiting on You**. A session that used up its review rounds is
kept on your machine until you decide its cards, so until then the pull request
does not have it.

**After it is merged**, take your next piece of work on a new branch from the
main one. Your line carries on with its next number.

```
git switch main
git pull
git switch -c my-next-work
git push -u origin my-next-work
```

## Merging a line

**Use a merge commit.** Your line's record names the commit of each session,
and a merge commit keeps those names, so Dabbler can tell exactly what was
reviewed.

| Where you merge | What to choose |
| --- | --- |
| GitHub | **Create a merge commit** |
| Azure DevOps | **Merge (no fast forward)** |
| A terminal | The commands below |

```
git switch main
git pull
git merge --no-ff --no-edit origin/my-work
git push
```

After a squash, Dabbler can only tell that reviewed sessions arrived together
with the code. After a rebase it can tell nothing, and it lists every commit.
[When a line is merged](../driving-a-session.md#when-a-line-is-merged) has the
details.

Merge while no session is running on the main line: what arrives during one
becomes part of that session's review.

## What the maintainer sees afterwards

Nothing happens at the merge itself. The next session started on the main line
reads the record that came with it and says what it found:

```
start: e1e83c1 brought kim-mills-1, which a reviewer passed: its record names this commit.
start: 1 commit no review has passed has arrived since the last start (session kim-mills-2: its reviewer did not pass all of it, and what was open was left to a person). A person decides in the Waiting on You panel of VS Code, or the list of the same name in Visual Studio. This start goes on.
```

- **Work a reviewer passed is accepted.** It is not reviewed or tested a second
  time.
- **Work no reviewer passed is listed**, by session, with the reason. That
  includes a session that used up its rounds, even if its own developer approved
  it, and any commit made by hand.

What is listed is one item in **Waiting on You**, and the maintainer picks one of
two answers:

- **Approve** keeps the work as it is, with the maintainer's name and reason on
  the record.
- **Insert session** has a session on the main line review it.

Sessions carry on meanwhile. **A release waits** until the item is decided.

The Work Explorer shows each developer's line as a closed row below the main
one. Open it to read their plan, their sessions and their transcripts.

## People who are not on the team

Somebody who sends one pull request from a fork needs no line here, and their
own Dabbler records do not belong in this repository. Put this sentence in your
`CONTRIBUTING.md`:

> If you use Dabbler in your fork, leave `docs/sessions/` and
> `docs/transcripts/` in your pull request exactly as they are on our main
> branch.

Their code is then listed in **Waiting on You** when it is merged, like any
commit made outside a session, and the maintainer approves it or has a session
review it.
