# Every rule the framework enforces today, one line each

Read from the router's source at 3.46.2 on 2026-12-23. This is the
list behind `rules-in-plain-language.md`, which groups and ranks it.

**How it was made.** Three read-only passes over `packages/router/src`,
one for each part of a session. Each line is one idea, merged where
several places in the code enforce it. The lines were not each
re-checked by hand, so treat a line as a pointer to the code and not as
proof of what the code does.

**What trips means.**

- **Stop**: the session stops and waits for a person.
- **Back**: the answer is refused and the authoring AI tries again.
- **Self**: the framework puts it right and carries on.
- **Note**: nothing is refused. It is recorded, shown or always on.

**Group** is the row in `rules-in-plain-language.md` the line belongs to.

Totals: 195 lines. 55 stop for a person, 83 go back to the AI, 32 the
framework handles itself, 25 are notes.

## Part 1: from the start of a session to the last accepted step (62)

| Id | Rule | Trips | Group |
|---|---|---|---|
| S1 | Sessions run one at a time and in order. A closed one never reopens. | Back | 1 |
| S2 | If the plan has numbered sections, this session must have one. | Back | 2 |
| S3 | Session names and release tags in plan headings must be spelled exactly and be unique. | Back | 2 |
| S4 | No uncommitted files when a session starts. | Back | 3 |
| S5 | Only a person may choose to commit or undo those leftovers. | Back | 3 |
| S6 | The folder is brought up to date with the server first. | Self | 4 |
| S7 | An unrelated server branch with real files is not merged until someone says so. | Back | 4 |
| S8 | If the server does not answer, say so and carry on. | Note | 4 |
| S9 | The authoring tool must be named, supported and installed. | Back | 5 |
| S10 | A model somebody chose must be one its role can use. | Back | 5 |
| S11 | The author's vendor must be identifiable. | Back | 6 |
| S12 | A reviewer from another vendor must be reachable before work starts. | Back | 6 |
| S13 | No API key pasted where a key's name belongs. | Back | 5 |
| S14 | Configuration must load, at start and on every later call. | Back | 5 |
| S15 | A session in flight keeps its engine, vendor and model. | Back | 6 |
| S16 | A maintenance repository that names MSBuild must have it installed. | Back | 5 |
| S17 | Stale model lists are refreshed for nothing; what is still stale gets a line. | Note | 5 |
| S18 | Leftovers from an old run under the same number are moved aside. | Self | 5 |
| S19 | A release needs the repository to say how it publishes. | Back | 7 |
| S20 | A release needs every session since the last one verified or reviewed by a person. | Back | 7 |
| S21 | The release version must not be older than the version file. | Back | 7 |
| S22 | The package is built once as a rehearsal before a release starts. | Back | 7 |
| S23 | `session next` moves a session along and cannot start one. | Back | 1 |
| S24 | Only one answer command may run at a time. | Back | 1 |
| S25 | `session next` is refused while the older background loop is driving. | Back | 1 |
| S26 | Only one command may write the session's state at once. | Back | 1 |
| S27 | If a newer driver has taken over, the older one stands down. | Stop | 1 |
| S28 | The AI answers with a written list of steps before changing anything. | Back | 8 |
| S29 | Each step has an id, an ask, at least one file and at least one check. | Back | 8 |
| S30 | Every check must be a real program on this machine. | Back | 8 |
| S31 | A step may not name a file git ignores. | Back | 9 |
| S32 | An ordinary session's steps may not mention releasing. | Back | 8 |
| S33 | The task is declared once, and only while no files have changed. | Stop | 3 |
| S34 | Other repositories the steps need are created on acceptance. | Stop | 8 |
| S35 | A repository with code and no test suite is told to declare one. | Note | 8 |
| S36 | If the accepted list of steps goes missing, the AI is asked again. | Self | 8 |
| S37 | An answer must carry the number of the question outstanding. | Back | 19 |
| S38 | An answer must be the right kind and name its session. | Back | 19 |
| S39 | A step report gives the step, done or blocked, and a note. | Back | 19 |
| S40 | If a report lists files, the list must match exactly what changed. | Back | 9 |
| S41 | A planned file that did not change is noted, not refused. | Note | 9 |
| S42 | Every check a step declared must pass, 30 minutes each at most. | Back | 10 |
| S43 | A check or test run must not change any tracked file. | Back | 10 |
| S44 | Tests named after what the step changed must also pass. | Back | 11 |
| S45 | A step may not leave the test-suite settings malformed. | Back | 12 |
| S46 | In a maintenance repository a step may not change what the build targets. | Back | 13 |
| S47 | Three refusals of one step in a row stop the session. | Stop | 14 |
| S48 | The AI may say a step cannot be done, and that stops the session. | Stop | 15 |
| S49 | Missing root build and ignore files are written by the framework (greenfield). | Self | 9 |
| S50 | If settings break while the framework is working, a repair step is inserted. | Self | 39 |
| S51 | A person can stop the session or leave a message, with a reason. | Stop | 16 |
| S52 | When the framework launches the AI itself, at most 24 times. | Stop | 17 |
| S53 | The session stops if the AI tool cannot run or git cannot read the tree. | Stop | 17 |
| S54 | Silence is reported and never punished; a crashed loop is restarted twice. | Note | 17 |
| S55 | A step's files or checks can be changed, with a reason. | Back | 18 |
| S56 | Once a step is accepted its files are fixed, and only a person may change its checks. | Back | 18 |
| S57 | Only a person may replace the remaining steps, and only while stopped. | Back | 18 |
| S58 | Waive, hand over, cancel, roll back, hold a release and force a close are a person's. | Back | 16 |
| S59 | A fix made by hand while stopped must be recorded before the next report. | Back | 9 |
| S60 | The session plan cannot be rewritten while a session is in progress. | Back | 2 |
| S61 | The round limit cannot be typed on a driving command. | Back | 18 |
| S62 | A logged decision says who decided, a headline and a body. | Back | 18 |

## Part 2: verification (72)

| Id | Rule | Trips | Group |
|---|---|---|---|
| V1 | The reviewer comes from a different AI company than the author. | Stop | 6 |
| V2 | The author's company is worked out from the model, not from a typed label. | Stop | 6 |
| V3 | A model never reviews its own work, even under a dated name. | Stop | 6 |
| V4 | If the reviewer you chose cannot be used, no other is swapped in. | Stop | 6 |
| V5 | If nobody chose a reviewer and the pick is unusual, say so. | Note | 20 |
| V6 | If a different model answered than the one asked for, note it. | Note | 20 |
| V7 | The Auxiliary Reviewer is from neither the author's company nor the reviewer's. | Stop | 6 |
| V8 | A failed review call is retried once with the same reviewer, then stops. | Self | 20 |
| V9 | A reviewer that says nothing has not reviewed. | Self | 20 |
| V10 | After an empty review on record, the next round shows the whole change. | Self | 20 |
| V11 | A reply that was cut off gives no verdict. | Stop | 20 |
| V12 | With no chosen model, a poor reply may move to the next model, twice at most. | Self | 20 |
| V13 | An account with no money left is a wait, not a failure. | Stop | 20 |
| V14 | A review job running far past its normal time is restarted once, then stops. | Self | 17 |
| V15 | Round 1 shows the whole change; later rounds show only what changed since. | Note | 21 |
| V16 | A session that changed nothing skips review. | Self | 21 |
| V17 | A change too big for one review is refused, never quietly cut. | Self | 21 |
| V18 | Generated output and the framework's own files are left out of the review. | Note | 21 |
| V19 | If the last round's snapshot is missing, one named earlier commit may stand in. | Stop | 21 |
| V20 | Work is held to the plan as it stood at the start. | Back | 2 |
| V21 | Past the cap, the reviewer is told if a finding was answered by changing the plan. | Note | 2 |
| V22 | The reviewer is told background facts: untested files, decisions, a failed test run. | Note | 21 |
| V23 | The reviewer is told to block only on what matters, with evidence. | Note | 21 |
| V24 | The seat reviewer has a reading area and 40 reads; going outside is recorded. | Note | 22 |
| V25 | The API reviewer sees only what it was sent; asking for more is off by default. | Note | 22 |
| V26 | What the seat reviewer was shown is compared with the real file. | Note | 22 |
| V27 | The reviewer may not change any file. | Note | 22 |
| V28 | Compile, type-check and lint must pass before each round. | Back | 23 |
| V29 | If the same one fails again after its fix, stop. | Stop | 23 |
| V30 | In a maintenance repository, platform versions may not move. | Back | 13 |
| V31 | The verdict is the first line starting VERIFIED or ISSUES FOUND; unclear is issues. | Back | 24 |
| V32 | Severity decides, not the headline: critical, major or unclear blocks. | Back | 24 |
| V33 | Minor findings never hold a session. | Note | 24 |
| V34 | The reviewer's exact words are saved before anything reads them. | Note | 24 |
| V35 | Every blocking finding is answered once, fix or reject. | Back | 25 |
| V36 | Three unusable answers in a row stop the session. | Stop | 14 |
| V37 | A rejection must point to a real file. | Back | 25 |
| V38 | Evidence from a file over 16 KB must name the lines. | Back | 25 |
| V39 | A finding can be disputed once, and the dispute cannot be edited. | Back | 25 |
| V40 | Only a blocking finding can go to judgment. | Back | 25 |
| V41 | The next round's reviewer must take up a dispute. | Note | 25 |
| V42 | A second rejection after the reviewer saw a dispute goes to the Auxiliary Reviewer at once. | Self | 26 |
| V43 | If that judge cannot be reached, stop. | Stop | 26 |
| V44 | A disputed finding about a change to the plan is a person's to decide. | Stop | 26 |
| V45 | Before the cap, only a person may run the judging commands by hand. | Back | 26 |
| V46 | An unclear judge's answer leaves the finding standing. | Back | 26 |
| V47 | A finding the judge upheld must be fixed and cannot be disputed again. | Back | 26 |
| V48 | A finding the judge overruled may not be raised again. | Note | 26 |
| V49 | If every blocking finding is overruled and no file changed, the session is verified. | Self | 26 |
| V50 | Fixes are made in one step, and every step's checks must pass again. | Back | 25 |
| V51 | At most 7 rounds may send work back. | Stop | 27 |
| V52 | A fix made at the cap gets one last review that cannot send work back. | Stop | 27 |
| V53 | At the cap with nothing changed, stop as unresolved. | Stop | 27 |
| V54 | At the cap with disputes, a third company judges; each finding needs its dispute first. | Stop | 27 |
| V55 | The judgment at the cap is final: one a session. | Stop | 27 |
| V56 | More rounds past the cap need a recorded grant with a number and a reason. | Stop | 27 |
| V57 | The cap moves only by an amendment with a reason, before the loop has ended. | Back | 27 |
| V58 | If the allowance is used up and files changed afterwards, stop. | Stop | 27 |
| V59 | A verdict covers exactly the files reviewed; a later change needs another review. | Self | 28 |
| V60 | A fix made after a failed final test run is reviewed again before the tests rerun. | Self | 28 |
| V61 | A person may sign off in place of a reviewer, at a verification stop, for the files they read. | Back | 29 |
| V62 | A verdict cannot be waived; a person can only go past one stop. | Back | 29 |
| V63 | A session closed unverified at the cap can be reviewed once more, by a person's request. | Stop | 27 |
| V64 | Only four verdict words exist, and only the framework writes them. | Stop | 30 |
| V65 | The review record is only added to; one damaged line blocks everything. | Stop | 30 |
| V66 | The sessions file must match something the framework itself wrote. | Stop | 30 |
| V67 | If git cannot take a snapshot, the round fails and nothing is recorded. | Stop | 30 |
| V68 | The Copilot seat has a cap on calls for each process. | Stop | 20 |
| V69 | If a vendor refuses a tuning setting, ask again without it. | Self | 20 |
| V70 | Oversized, binary or unreadable new files are named to the reviewer, not shown. | Note | 21 |
| V71 | Work must follow a locked step plan (`verify step`). Nothing uses it. | Back | 31 |
| V72 | An author may not supply the id of the change under review (`verify prepare`). Off by default. | Back | 31 |

## Part 3: tests, and finishing a session (61)

| Id | Rule | Trips | Group |
|---|---|---|---|
| A1 | Each step must pass the checks it declared. | Back | 10 |
| A2 | After a step's checks, the tests named after its files must pass. | Back | 11 |
| A3 | A check that changes project files or runs past 30 minutes has failed. | Back | 10 |
| A4 | Any fix must pass the checks of every step, not only the part fixed. | Back | 25 |
| A5 | Compile, type-check and lint must pass before each review round. | Back | 23 |
| A6 | If the same one is still failing after one fix, stop. | Stop | 23 |
| A7 | A maintenance repository may not change the version it builds for. | Back | 13 |
| A8 | A repository that builds code must declare a test suite. | Back | 12 |
| A9 | A misspelled test configuration is refused. | Back | 12 |
| A10 | After review passes, every required suite must pass before anything is committed. | Self | 32 |
| A11 | A suite runs whole at the end if marked to, or if a partial run would not be trusted. | Self | 32 |
| A12 | A partial run covers changed tests, tests named after changed files, and dependents. | Note | 32 |
| A13 | A test result counts only for the exact files it ran on. | Self | 33 |
| A14 | A failing suite sends the session back through fix, checks, lint, review and all suites. | Back | 34 |
| A15 | "No change needed" twice in a row to a failing suite stops the session. | Stop | 34 |
| A16 | A suite marked not required for close still runs; its failure blocks only a release. | Note | 32 |
| A17 | A suite that leaves new files in the project stops the session. | Stop | 34 |
| A18 | A job running past three times its longest recorded time is restarted once. | Self | 17 |
| A19 | A full test result must come from the declared command. | Back | 32 |
| A20 | Nothing is accepted while a dependency comes from a neighbouring source folder. | Stop | 35 |
| A21 | (This repository) The lint check also polices the test setup. | Back | 12 |
| B1 | Only files that were both reviewed and tested may be committed. | Self | 28 |
| B2 | Everything git does not ignore goes into one commit. | Stop | 36 |
| B3 | The commit must reach the remote. | Stop | 36 |
| B4 | (Optional, off here) The commit waits on a side branch until CI is green. | Stop | 36 |
| B5 | A cancelled, forced or rolled-back session is carried no further. | Self | 1 |
| B6 | Any file change after the commit needs an entry in the Mechanic's log. | Stop | 28 |
| B7 | Close gate: the latest review passed and nothing but bookkeeping changed since. | Self | 28 |
| B8 | Close gate: no uncommitted work remains. | Self | 36 |
| B9 | Close gate: the branch is not ahead of its remote. | Self | 36 |
| B10 | Close gate: every required suite has a passing result for the current files. | Self | 33 |
| B11 | Close gate: a release session cannot close unless it published or was held. | Stop | 38 |
| B12 | Close gate: the review result is a word the framework knows. | Stop | 30 |
| B13 | Only the framework may write the session record. | Stop | 30 |
| B14 | A session that changed nothing closes as "no change". | Self | 21 |
| B15 | A gate that crashes counts as failed. | Stop | 30 |
| B16 | Only a person may force a close, and force never skips the review gates. | Back | 16 |
| B17 | Only a person may waive a stop: one stop, with a reason, for those files. | Back | 16 |
| B18 | The close commits and pushes the bookkeeping. | Stop | 36 |
| B19 | A readable page of the session is written after the close. | Note | 37 |
| B20 | A session may close with findings standing, but no release will take it. | Note | 37 |
| B21 | A finished session's result moves only from "findings standing" to verified. | Back | 30 |
| B22 | Only a person may cancel a session. | Back | 16 |
| B23 | Only a person may roll back, and never past a released session. | Back | 16 |
| B24 | Restore works only on a cancelled session. | Back | 16 |
| B25 | Repairs made outside a step are recorded only while stopped, with a reason. | Back | 9 |
| B26 | Only a session headed as a release publishes. | Self | 7 |
| B27 | A release cannot start unless every session since the last was verified. | Stop | 7 |
| B28 | The version must be newer, and all version files must agree. | Self | 7 |
| B29 | The package build is rehearsed before the release starts. | Stop | 7 |
| B30 | Before publishing, every suite must pass whole on the exact files released. | Stop | 38 |
| B31 | Publishing asks all the close gates again. | Stop | 38 |
| B32 | The package build must succeed and leave the project unchanged. | Stop | 38 |
| B33 | A repository releases one way only, and the feed password is named, never written. | Stop | 38 |
| B34 | The release tag points at this session's commit, and nothing is published twice. | Stop | 38 |
| B35 | A release is not published until the marketplace serves it. | Stop | 38 |
| B36 | Only a person may hold a release. | Back | 16 |
| B37 | (This repository's workflow) A tag publishes only if CI passed and a person approves. | Stop | 38 |
| B38 | A Mechanic AI tries to clear a stop before a person is called: twice a session. | Self | 39 |
| B39 | A Mechanic's fix that does not clear the stop is undone. | Self | 39 |
| B40 | The Mechanic may not use a person's powers, change the plan or weaken a test. | Back | 39 |
