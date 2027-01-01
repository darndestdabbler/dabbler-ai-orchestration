## Verdict

Build Design 3—a separate folder for each line of work rather than each person—and cut person-prefixes, any central prefix register, and per-branch copies of project-wide files (`project-work-plan.md` and `change-log.md`). Before building, settle the trust rule for what counts as reviewed code when commits arrive by pull request, and confirm which file paths outside `--sessions-dir` are currently fixed in code.

## 1. Which design to build, what to cut, and the cost to one developer

Build **Design 3 (a folder per line of work)**. Each branch writes its own sessions under `docs/sessions/<line>/` (for example, `docs/sessions/invoice-export/`), numbered `1, 2, 3` inside that folder. Outside the folder—in commit subjects and panels—show `invoice-export/1`. No file is written by two branches at once.

Cut three things from Design 3:
- **Person-prefixes** (`DD-12`). The folder name already separates sessions; adding a prefix inside the folder duplicates it.
- **A prefix register file**, which would itself be a shared file two people edit.
- **Per-folder copies of `project-work-plan.md` and `change-log.md`**, which belong to the whole product, not one branch.

Designs 2 and 4 fail on standard pull requests: Design 2 forces two branches to add lines to the end of the same `session-plan.md`, `sessions.json`, and `activity-log.json`, causing merge conflicts on every pull request; Design 4 rewrites committed files at merge time, which GitHub and Azure DevOps pull requests do not cleanly allow. Design 5 throws away the session record Case C wants to keep.

**Cost to a single developer:** Nothing. A solo developer keeps working on the trunk in `docs/sessions/` with plain numbers `1, 2, 3`. Subfolders appear only when someone creates one for a branch.

## 2. The prefix

A person-prefix is the wrong identifier. One developer working on two branches at once—say, pausing a feature to fix an urgent bug—would write to `docs/sessions/dd/` on both branches and collide with themselves.

The identifier should name a **line of work** (usually matching the branch or ticket name, such as `bug-412` or `sso-login`).

Nobody registers it in advance, and there is no register file. When a developer starts a new line of work from the trunk, Dabbler creates `docs/sessions/<line>/` and checks that the folder does not already exist. Because teams already give concurrent branches distinct names, collisions are rare; if two branches somehow pick the same folder name at the same time, Git blocks the second pull request with a clear conflict before anything lands on the trunk.

## 3. What a prefix (and folder) does not solve

Even with separate folders under `docs/sessions/`, several parts of today's design collide or stop making sense:

- **The plan file (`session-plan.md`):** Solved by Design 3 only if each folder has its own `session-plan.md`. Heading totals like `Session 2 of 3` then refer only to that line of work.
- **Decision numbers (`activity-log.json` and `decisions-log.md`):** Counting entries in a shared log gives two branches the same decision number. *Least fix:* Keep both files inside each line's folder and cite decisions outside it as `<line>/4`.
- **Transcripts (`docs/transcripts/session-467.html`):** *Depends on a fact not in the brief: whether `--sessions-dir` also moves transcripts.* If `docs/transcripts/` is a fixed path, two folders will both write `session-1.html`. *Least fix:* Write transcripts inside `<sessions-dir>/transcripts/` (or `docs/transcripts/<line>/`).
- **Local working records (`.dabbler/runs/s467/`) and rollback:** *Depends on whether `.dabbler/runs/` is keyed by `--sessions-dir`.* If not, one developer running Session 1 on two branches overwrites `s1` locally. Furthermore, "roll back to before session N along one line of history" stops making sense once branches interleave on the trunk, and no other machine has `.dabbler/runs/`. *Least fix:* Store runs under `.dabbler/runs/<line>/s1/`, and allow rollback only for unmerged sessions on the machine that ran them. Once merged, undo changes with a new session on the trunk.
- **The project work plan and change log:** *Depends on whether Dabbler edits `project-work-plan.md` and `change-log.md` automatically in every session.* If it does, branches would collide or create twenty competing project plans. *Least fix:* Keep one `project-work-plan.md` and one `change-log.md` at `docs/sessions/`; branch sessions never touch them, and release sessions on the trunk update `change-log.md` from the merged folders.
- **The release:** A release must speak for the whole trunk. *Least fix:* Allow release sessions to run only from the root `docs/sessions/` on the trunk, reading all merged subfolders.
- **The Work Explorer:** *Depends on how the extension finds `--sessions-dir` today.* *Least fix:* Scan `docs/sessions/` and its subfolders, grouping sessions by line of work and defaulting to the folder active on the current branch.

## 4. Order

Inside one line of work, session numbers (`1, 2, 3`) give the exact order. Across different lines of work running at the same time on different machines, there is no single order while work is in flight—and computer clocks cannot be trusted to invent one.

The order in which pull requests merge into the trunk is enough. That is the exact order in which changes join the product and enter releases.

## 5. The release and the unreviewed-code check

This must be settled first. Today, Dabbler spots unreviewed code by looking for commits missing `Dabbler-Commit: framework`. Because anyone can type that line by hand—and because `.dabbler/runs/` stays on the author's machine—the commit message alone proves nothing.

The least fix has two parts:
1. **Verify against committed records, not just the commit line.** Before releasing, the trunk check must verify that every commit carrying `Dabbler-Commit: framework` names a session that exists and is marked reviewed and closed in its folder's `sessions.json` on the trunk.
2. **Settle the trust boundary.** For internal staff (Case C), repository permissions and pull-request rules already govern who can merge; trusting a colleague's committed `sessions.json` matches normal source-control trust. If the operator requires stronger proof even from staff, reviews and tests would have to re-run on a central build server before merge, which is a different product rule. Settle that choice with the operator before building.

## 6. Case B: outside forks

A fork's session record should **never** be merged. The maintainer did not control the contributor's prompts, reviewer settings, or test runs, cannot verify `.dabbler/runs/`, and should not pollute project history with an outsider's plans and transcripts.

Notice a trap in Design 1: if a fork user resets `docs/sessions/` before opening a pull request, their commits *still carry `Dabbler-Commit: framework`*. Under today's check, the maintainer's Dabbler would falsely treat that code as reviewed unless the maintainer strips that line during squash-merge (or until the check in Section 5 requires a matching entry in `sessions.json`).

Sentence for `CONTRIBUTING.md` today:
> If you use Dabbler in a fork, restore `docs/sessions/` and `docs/transcripts/` to match the main branch and remove `Dabbler-Commit: framework` from your commit messages before opening a pull request.

## 7. Existing repositories

Nothing is migrated. The root `docs/sessions/` folder stays where it is, keeping sessions `1` through `468` with their existing transcripts and commit titles. It continues as the trunk's own folder—used by solo developers for everything, and by teams for releases and trunk-level reviews. Branch work simply adds subfolders alongside those root files (or under `docs/sessions/lines/<line>/`, if keeping subfolders separate from root files is cleaner for existing directory readers—*depends on how Dabbler scans `docs/sessions/` today*).

## 8. The first step and what to measure

Every command already takes `--sessions-dir`. The smallest usable change for Case C is:
1. Ensure transcripts and `.dabbler/runs/` stay inside (or keyed by) `--sessions-dir` so two folders never overwrite each other.
2. Stop branch folders (`--sessions-dir` other than the root) from writing `project-work-plan.md`, `change-log.md`, or running releases.
3. Teach the trunk's release and unreviewed-code checks to recognize sessions recorded in subfolders' `sessions.json` files.

A team can use that from the command line right away—passing `--sessions-dir docs/sessions/<branch>`—before any Work Explorer changes are built.

**Measure three things before building further:**
- How many line-of-work folders pile up over a few releases, and whether old folders clutter the repository or Work Explorer.
- Whether developers open a fresh folder per pull request or reuse folders across several pull requests.
- How often a team actually tries to roll back a session after it has merged.

## 9. Where the operator is wrong

- **Tying the prefix to a person.** One developer on two branches collides with themselves under `DD-`. The unit of isolation in Git is a branch (a line of work), not a person.
- **Thinking a prefix solves file collisions.** `DD-12` and `KM-12` only prevent number clashes; if both people write to the same `session-plan.md` or `sessions.json`, Git still conflicts on every merge. Separate folders prevent conflicts; once folders exist, person-prefixes are redundant.
- **Thinking Case B is harmless once `docs/sessions/` stays out of the pull request.** Without also removing `Dabbler-Commit: framework` (or checking `sessions.json`), fork commits silently bypass the maintainer's unreviewed-code check.
