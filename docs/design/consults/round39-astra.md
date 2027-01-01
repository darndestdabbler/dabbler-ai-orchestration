## Verdict

Build design 3, with a prefix naming an independent line of sessions, and keep the existing unprefixed line for the trunk. Keep the record of work separate from the decision to accept that work: merging a session's record must not, by itself, establish that its code was reviewed.

## 1. Which design

Give each independent line its own folder, containing everything that line writes. For example:

```text
docs/sessions/             Existing trunk sessions
docs/sessions/dd/          DD's sessions
docs/sessions/km/          KM's sessions
docs/transcripts/dd/       DD's transcripts
docs/transcripts/km/       KM's transcripts
```

The trunk retains responsibility for releases, accepting incoming work and the project-wide plan. A pull request brings in the code and its line's records together.

Cut the shared session files of design 2, the renumbering of design 4 and the loss of history of design 5. Do not add a combined session ledger. A combined view can be made by reading the individual records.

**For a single developer, nothing changes.** No prefix, registration, new folder, new command argument or additional approval for their own sessions. Multiple lines are an option a repository adopts, not a new requirement.

## 2. The prefix

Name a **line of work**, not a person or a Git branch. A line has one writer at a time, can outlive a branch and can pass to another developer.

`DD-12` means session 12 on line DD. If DD's usual developer starts a second independent sequence, that needs another prefix. Merely making a new branch to continue DD's existing sequence does not.

The maintainer allocates prefixes. The folders on the trunk are the register: create the line with its initial plan through a small pull request before using it. Require the proposed name to be unused on the latest trunk when that request merges. Use one spelling for folder names, disallow names differing only by case and never reuse a retired prefix.

No central registration file. No separate identity system. Record authorship separately from the session number.

## 3. What a prefix does not solve

| Item | Least change needed |
|---|---|
| Sessions root and plan | One root and one plan per line. Count sections locally; `of 468` refers only to that line. |
| `sessions.json` | One per line. Session state and reviewer belong to the qualified session. |
| Activity and decision logs | Count decisions locally, qualify references across lines and render each line's own decision log. |
| Transcripts | Separate folders, including any generated indexes and links. |
| Change log | Keep one per line. Read across them for a release summary. |
| Project work plan | Keep one authoritative project plan, written from the trunk only. A line may have a local plan, but must not maintain a competing copy of the project plan. |
| Commit subjects | Include the qualified session number in both work and closing commits. Keep the framework line as a label, not proof. |
| Local working records | Include the line in the path, for example `.dabbler/runs/dd/s12/`. Never commit them. |
| Rollback | Limit session rollback to the originating line, with its local records and an uninterrupted history it can safely undo. Refuse to cross another line's merged work. Undo published work through a new corrective change on the trunk. |
| Release and incoming-code check | Inspect what actually reached the trunk, across all lines. See section 5. |
| Work Explorer | Open on the active line. Offer a line selector and read-only views of the others. Show qualified references. Both extensions need the same rules. |

I have not read the source. In particular, accepting `--sessions-dir` does not establish that every path, number parser, generated link or extension lookup follows it. Check those assumptions before declaring separate roots safe.

## 4. Order

There are two useful orders:

- **Within a line:** session number.
- **On the trunk:** the order in which changes were incorporated.

The second is enough for releases and answering “What was in the product at this point?” It does not tell us which developer made a decision first, or whether one developer knew about another's decision.

Keep the relationship between a pull request, its resulting trunk change and the sessions it brought in. Where one session depends on another, refer to it explicitly. Do not invent a global session sequence or use machine clocks to settle dependencies.

## 5. Release and unreviewed code

**Settle the acceptance rule before enabling team mode.** A framework line can be typed by hand. So can a reviewer name in a committed file. Neither establishes that the code arriving on the trunk passed review.

Initially, treat every incoming pull request as outside work, even if it contains Dabbler sessions. Use the existing maintainer approval or inserted review session. Record acceptance against the exact change incorporated into the trunk, not just a branch name or list of session numbers.

There is a policy question here: does human approval alone satisfy the release rule, or does it merely acknowledge outside code? The facts supplied do not establish that. Until settled, require a review session for incoming code before release.

Later, if repeated reviews prove unnecessary, allow a trusted check run under the project's control on GitHub or Azure DevOps to establish acceptance. It must cover the exact code being incorporated, including changes made to resolve conflicts. A changed result needs fresh evidence. Missing evidence means review, not automatic acceptance.

The release checks the trunk through the exact revision being published. It never needs another developer's rollback records.

## 6. Case B

Do not merge an unsolicited fork's session records into the project's own record. A maintainer may deliberately admit an outside contributor's line under the team rules; that is case C, regardless of where the branch lives.

**CONTRIBUTING sentence for today:**

> If you use Dabbler in your fork, leave `docs/sessions/` and `docs/transcripts/` unchanged from the upstream branch you are targeting, and submit your work for a maintainer squash merge without the `Dabbler-Commit: framework` line.

The maintainer must check the resulting commit message. Squashing alone does not guarantee that the line disappears.

## 7. Existing repositories

Treat the existing root as the permanent, unprefixed trunk line. Session 467 remains session 467, with its existing links, transcript, commit subjects and local rollback path.

New lines start at 1. An unqualified historical reference continues to mean the original trunk line; new cross-line references must be explicit.

No bulk rewrite, no renumbering and no requirement to move old files. Verify that reading the original root does not accidentally count sections in its new subfolders.

## 8. The first step

Pilot two staff lines using the existing `--sessions-dir` argument. Give each a distinct folder and a single writer. Keep releases and incoming-work acceptance with the maintainer.

Before the pilot, run two sessions numbered 1 in separate test branches and merge both. Inspect every file written, including local records, and check how the next session classifies the incoming commits.

The smallest product change is to **isolate any remaining shared write paths and ensure incoming work cannot bypass acceptance**. The supplied facts already identify transcripts, local working records and the framework-line check as concerns. Whether the command-line tools need further changes depends on that test.

Use the existing separate plans before building a combined Explorer, automatic registration or trusted remote review.

Measure:

- Record-file conflicts separately from code conflicts.
- Wrong-line writes, broken references and mistaken session selections.
- Incoming changes missed by the acceptance check.
- Reviews repeated solely because the trunk could not verify an earlier review.
- How often people need a combined view, a second simultaneous line or rollback after merging.

A missed incoming change or an unsafe rollback is a reason to stop the pilot.

## 9. Where the operator is wrong

The prefix is a good address. It is not a way to share a file safely, establish authorship, order independent work or prove review.

The more important mistake would be to assume that several developers require one larger version of today's session history. They need independent histories and one reliable account of what the project accepted.

Settle **who may accept work, what evidence counts for release, and where rollback stops** before settling the spelling of the prefix.
