# Project work plan — sessions

**Written by `dabbler` as a fold of `activity-log.json`.**
Hand edits are overwritten by the next append. The record is the log;
this page is one view of it.

---

## The plan

Build the session framework specified in `docs/session-framework-spec.md`,
in the order set by `docs/session-framework-plan.md`, as seventeen numbered
sessions — each one developed, tested, cross-provider verified and closed
under the existing router machinery.

**Milestone A — a session runs end to end** (sessions 3–9): the credential
allowlist, record authority, these two files, the verifier's limited agency
surface, selection by role, and model discovery.

**Milestone B — the loops** (sessions 10–12): the code review loop, the
verifier authoring tests the framework runs, and the full suite with its
bounded fix loop.

**Milestone C — packaging** (session 13): pack and push to the feed, gated
on the releasability each session declares below.

**Milestone D — the extension** (sessions 14–17): collapse session sets,
then the sessions view, project setup, and the unresolved-session view.

The ordering change to know about: the plan puts "collapse session sets" at
A3; this set runs it at session 14, because A3 removes the machinery this
sequence runs on and collapsing it early would strand every session after
it.

## Sessions

The numbered sessions are declared from `session-plan.md`; each one's task is what its own plan step declared.

| # | Session | Releasable | Declared |
| ---: | --- | --- | --- |
| 1 | Verify the design before anything is built | — | not declared |
| 2 | Verify this breakdown against that design | — | not declared |
| 3 | The credential allowlist (plan A1) | — | not declared |
| 4 | Record authority (plan A2) | — | not declared |
| 5 | The two files, framework-written (plan A4) | no | 2026-08-27 |
| 6 | The verifier's read surface (plan A5, first half) | no | 2026-08-27 |
| 7 | The test-write path (plan A5, second half) | no | 2026-08-27 |
| 8 | Selection by role, and the death of the tier ladder (plan A6) | no | 2026-08-27 |
| 9 | Model discovery (plan A7) | yes | 2026-08-27 |
| 10 | The code review loop (plan B1) | no | 2026-08-27 |
| 11 | The verifier authors tests, the framework runs them (plan B2) | no | 2026-08-27 |
| 12 | The full suite and its bounded fix loop (plan B3) | no | 2026-08-27 |
| 13 | Packaging to the feed (plan C) | no | 2026-08-27 |
| 14 | Collapse session sets (plan A3) | no | 2026-08-27 |
| 15 | The sessions view (plan D1) | no | 2026-08-28 |
| 16 | The task level (plan D1, second half) | no | 2026-08-28 |
| 17 | The tracked project config (precondition for D2) | no | 2026-08-28 |
| 18 | Project setup as two sessions (plan D2) | no | 2026-08-28 |
| 19 | The unresolved-session view (plan D3) | no | 2026-08-28 |
| 20 | A round baseline that survives the trip (root cause of D98) | no | 2026-08-28 |
| 21 | Close out set 148 on the record, and make the loop tests cheap | no | 2026-08-28 |
| 22 | Decide the inventory before anything is translated | no | 2026-08-28 |
| 23 | Contracts — types from schemas, the Router interface, and the controls | no | 2026-08-28 |
| 24 | The extension talks to the interface, and Python answers | no | 2026-08-28 |
| 25 | Foundation modules | no | 2026-08-28 |
| 26 | The record — journal, ledger, writers | no | 2026-08-28 |
| 27 | Evidence, checks, test evidence, affected | no | 2026-08-28 |
| 28 | Transports I — API, offline, routing, selection, discovery | no | 2026-08-28 |
| 29 | One vocabulary for a failure, one stamp for a measurement | no | 2026-08-29 |
| 30 | Transport II — the Copilot CLI state machine and seat cost | no | 2026-08-29 |
| 31 | The session lifecycle | no | 2026-08-29 |
| 32 | Verification support — agency, verifyjob, the approved plan | no | 2026-08-29 |
| 33 | The verification loop | no | 2026-08-29 |
| 34 | Bootstrap, packaging, and the `dabbler` command on the PATH | no | 2026-08-29 |
| 35 | The six-step workflow ported, the run core retired | no | 2026-08-29 |
| 36 | Cutover — the extension calls in-process, and Python leaves | yes | 2026-08-29 |
| 37 | The extension surveyed against the principles | no | 2026-08-30 |
| 38 | The projection stops withholding the plan | no | 2026-08-30 |
| 39 | Verification stops lying, and an unanswered gap stops the close | no | 2026-08-30 |
| 40 | Task rows — a structured declaration, a framework-owned state machine | no | 2026-08-30 |
| 41 | Setup owns the runway | no | 2026-08-30 |
| 42 | The panes say what they are, and the Solution Explorer lights up | no | 2026-08-30 |
| 43 | Liveness, and one place the operator looks | no | 2026-08-30 |
| 44 | `solution-dependencies.json` — the edge, never the pin | no | 2026-08-30 |
| 45 | Resolution modes, inside the declare-and-check line | no | 2026-08-30 |
| 46 | Packaging declared for the ecosystem it is | no | 2026-08-30 |
| 47 | The Solution Explorer goes cross-repo | no | 2026-08-30 |
| 48 | The generated workspace | no | 2026-08-30 |
| 49 | The thing becomes installable | yes | 2026-08-30 |
| 50 | The field trial, and the exercise reported back | no | 2026-08-30 |
| 51 | What the field trial found, and nothing else | no | 2026-08-30 |
| 52 | The startup experience, walked before it ships | no | 2026-08-30 |
| 53 | The Work Explorer reads at a glance, and session 1 asks | no | 2026-08-31 |
| 54 | The router suite stops taxing the host | no | 2026-08-31 |
| 55 | The task rows move themselves | no | 2026-08-31 |
| 56 | The driver's contract — the schemas and the report verb | no | 2026-08-31 |
| 57 | `dabbler session drive` — the framework runs the session | no | 2026-08-31 |
| 58 | The engine adapter — Claude Code, Copilot, Codex; stream; interrupt | no | 2026-08-31 |
| 59 | Start is the launch, and the developer's guide | no | 2026-08-31 |
| 60 | The engine channel reads at a glance | no | 2026-08-31 |
| 61 | `dabbler session next` — the loop as a verb the engine calls | no | 2026-08-31 |
| 62 | The entry — one sentence in the CLI, and Dabbler's own terminal | no | 2026-08-31 |
| 63 | The escape route — when the framework stops, it asks | no | 2026-08-31 |
| 64 | The operator onboarding deck | no | 2026-08-31 |
| 65 | The half of the trial that needs a published router | no | 2026-09-01 |
| 66 | The publish phase | no | 2026-09-01 |
| 67 | The watcher, and the driver's blind spots | no | 2026-09-01 |
| 68 | The logic tree, harvested and held to the code | no | 2026-09-01 |
| 69 | The round cap stops being typeable, and the Solution Explorer goes multi-repository | no | 2026-09-01 |
| 70 | The half of the trial that needs a published router | no | 2026-09-01 |
| 71 | Green CI, because nothing can be published until it is | no | 2026-09-01 |
| 72 | Green CI, part two — what the first fix did not reach | no | 2026-09-01 |
| 73 | Green CI, part three — the last two, and the tilde | no | 2026-09-02 |
| 74 | The extension is the distribution, and the number is 2.0.0 | no | 2026-09-02 |
| 75 | The trial against what the Marketplace actually serves | — | not declared |
| 76 | Performance patches — reaping, hidden windows, worker priority | no | 2026-09-02 |
| 77 | The git seam — contract band and answered questions | no | 2026-09-02 |
| 78 | Every component becomes a library, or is named as not one | no | 2026-09-02 |
| 79 | Seals, and a master that only moves on green | no | 2026-09-02 |
| 80 | The loop stops living in anyone's attention | no | 2026-09-02 |
| 81 | Publishing without a secret, and the last of the friction | no | 2026-09-02 |
| 82 | The trial, run by the operator against what the Marketplace serves | no | 2026-09-03 |
| 83 | The runner, the gates slice, and the git-states walkthrough | no | 2026-09-03 |
| 84 | The record layer | no | 2026-09-03 |
| 85 | Verification | no | 2026-09-03 |
| 86 | Routing, transports and configuration | no | 2026-09-03 |
| 87 | The lifecycle and the driver | no | 2026-09-03 |
| 88 | Packaging, release, bootstrap, the solution — and vitest retired | no | 2026-09-03 |
| 89 | The trial, run by the operator against what the Marketplace serves | — | not declared |
| 90 | `next` advances a session, and never starts one | no | 2026-09-05 |
| 91 | The eight papercuts the walkthrough found | no | 2026-09-05 |
| 92 | The task list says what a session is doing | no | 2026-09-05 |
| 93 | What a verification round costs, before it is spent | no | 2026-09-05 |
| 94 | Paused, not stopped — and the two green events | no | 2026-09-05 |
| 95 | The framework notices what it is not doing | no | 2026-09-05 |
| 96 | The git seam, finally used | no | 2026-09-05 |
| 97 | An ACP client, wired to nothing | no | 2026-09-05 |
| 98 | What the csv-model notes found | no | 2026-09-06 |
| 99 | What csv-model's last two sessions found, and session 98's papercuts | no | 2026-09-06 |
| 100 | The solution plan and the module manifest; the six-step workflow deleted | no | 2026-09-06 |
| 101 | Module configuration, the exception schema and the test-impact vocabulary | no | 2026-09-06 |
| 102 | Designed contracts and contract-test source | no | 2026-09-06 |
| 103 | Committed immutable packages | no | 2026-09-06 |
| 104 | The focused checkout, and the Windows preflight | no | 2026-09-06 |
| 105 | Module-scoped sessions, the hard verifier scope, the exposure manifest and grants | no | 2026-09-06 |
| 106 | The impact plan and the selected run of record | no | 2026-09-06 |
| 107 | The atomic land | no | 2026-09-07 |
| 108 | Maven parity, and the hardened profiles designed against a named customer | no | 2026-09-07 |
| 109 | Layer 3 runs, and the Solution Explorer fills itself in | no | 2026-09-07 |
| 110 | The operator's walk, driven by a browser | no | 2026-09-07 |
| 111 | The application module that can never close | no | 2026-09-07 |
| 112 | The UAT walkthroughs, and what a solution ships | no | 2026-09-07 |
| 113 | What the Maven dogfooding found — the pin the message misnames, and the JDK the scaffold assumes | no | 2026-09-07 |
| 114 | The deployables block, built | no | 2026-09-07 |
| 115 | What the Java walk found — a Maven module session that can close | no | 2026-09-07 |
| 116 | What the Java walk found — the first ten minutes | no | 2026-09-07 |
| 117 | The ignore rule that never fires | no | 2026-09-07 |
| 118 | What the framework writes before a session declares | no | 2026-09-07 |
| 119 | The sibling a Maven module cannot consume | no | 2026-09-07 |
| 120 | What a focused checkout unavoidably holds | no | 2026-09-07 |
| 121 | Two ways in — the seat and the keys | no | 2026-09-08 |
| 122 | The suite that takes the machine | no | 2026-09-08 |
| 123 | The principle, and the three commands the UI does not have | no | 2026-09-08 |
| 124 | The UAT that tests the UI, and shows its own machinery | — | not declared |
| 125 | The policy — what a module session may touch, written once | no | 2026-09-08 |
| 126 | It just works — the terminal that tells you, the Work Explorer that keeps up, the suite that leaves the machine alone, and no hooks | no | 2026-09-08 |
| 127 | Focused or global — the plan says which, one click starts it, the framework pulls | no | 2026-09-08 |
| 128 | The close that never refuses for coverage, the clone deleted, and the Copilot walk | — | not declared |
| 129 | Claude Code — the same wall through its own hooks | — | not declared |
| 130 | The UAT that tests the UI, and shows its own machinery | no | 2026-09-08 |
| 131 | The three that stop a first-time operator | no | 2026-09-08 |
| 132 | The rest of the first-run path | no | 2026-09-08 |
| 133 | The four papercuts, and the walk's own record closed | no | 2026-09-08 |
| 134 | What the verifier is told, and what it can see | no | 2026-09-09 |
| 135 | The direct-API verifier can ask for a file, and .NET gets a root | no | 2026-09-09 |
| 136 | The suite the operator cannot work through | no | 2026-09-09 |
| 137 | The page a buyer reads, the heading an operator never saw, and the block lands | yes | 2026-09-09 |
| 138 | The deadlocks that were not deadlocks, and the consent that was not asked for | no | 2026-09-09 |
| 139 | The release that carries the deadlock work | yes | 2026-09-09 |
| 140 | The phase an operator can read, the step they can see, and the second release | yes | 2026-09-09 |
| 141 | The clone that arrived holding one file, and the window that listed six sessions it could not run | no | 2026-09-09 |
| 142 | The heading an operator can read, the placeholder branch the framework offers to fix, and the release that carries both | yes | 2026-09-09 |
| 143 | The terminal an operator actually reads | no | 2026-09-10 |
| 144 | Whether the model we asked for is the model that answered | no | 2026-09-10 |
| 145 | The configuration an operator sets once | yes | 2026-09-10 |
| 146 | The models there are, and what they cost, read from where they are stated | yes | 2026-09-10 |
| 147 | The stop a developer can act on | yes | 2026-09-10 |
| 148 | Session 148 | yes | 2026-09-10 |
| 149 | The flake that refused a release, and the gate that cannot pass | yes | 2026-09-10 |
| 150 | One catalog, at the user level, that costs nothing to be right | no | 2026-09-11 |
| 151 | One reading, one rule, and the model on the screen is the model that runs | no | 2026-09-11 |
| 152 | Two reviewers, a vehicle each, and a selection that is only a selection | no | 2026-09-11 |
| 153 | The suite runs where process creation is cheap, and the seat stays where it is | no | 2026-09-11 |
| 154 | One door into each suite, and a gate that stopped being read | no | 2026-09-11 |
| 155 | The Configuration section a person reads, and a projection that is never stale | no | 2026-09-11 |
| 156 | The walk on both transports, and the release that carries the block | yes | 2026-09-11 |
| 157 | One place a choice is kept, and four things deleted | no | 2026-09-12 |
| 158 | The model an operator picks is the model that runs | yes | 2026-09-12 |
| 159 | The keys an operator can change without editing their environment | yes | 2026-09-12 |
| 160 | The shim that ships | yes | 2026-09-13 |
| 161 | The declaration, the global session, and the stop | no | 2026-09-13 |
| 162 | What the developer reads and sees, and the walk | yes | 2026-09-13 |
| 163 | The questions nobody needs to answer | no | 2026-09-13 |
| 164 | What the framework wrote is not the step's | no | 2026-09-13 |
| 165 | The small things, and the walk | yes | 2026-09-13 |
| 166 | The cap, the non-goals, and the sentence | no | 2026-09-14 |
| 167 | Ship by default, and the one question that goes | yes | 2026-09-14 |
| 168 | Nothing is owed | yes | 2026-09-14 |
| 169 | Nothing gets stuck, nothing waits | yes | 2026-09-14 |
| 170 | One checkout | no | 2026-09-14 |
| 171 | Project references | no | 2026-09-14 |
| 172 | The build files are the solution | yes | 2026-09-14 |
| 173 | Tests named after what they test | yes | 2026-09-14 |
| 174 | What planning asks, and when a session releases | yes | 2026-09-14 |
| 175 | The walk, timed | yes | 2026-09-15 |
| 176 | Record the research | no | 2026-09-15 |
| 177 | The framework drives | no | 2026-09-15 |
| 178 | The extension and the words | no | 2026-09-15 |
| 179 | The walk | no | 2026-09-15 |
| 180 | The soak, and 3.3.0 | yes | 2026-09-15 |
| 181 | Copilot's sentence submitted, and the host's first commit | yes | 2026-09-15 |
| 182 | Resume brings the AI back | yes | 2026-09-15 |
| 183 | The settings the pane wrote are not work | yes | 2026-09-15 |
| 184 | Gemini CLI retired | yes | 2026-09-15 |
| 185 | The loop's own commands, approved at launch | — | not declared |
| 186 | The round names what it cost | — | not declared |
| 187 | Overrides the operator provably made | — | not declared |
| 188 | One loop terminal, and it goes when the session does | yes | 2026-09-16 |
| 189 | The suite nobody declared, asked before the push | yes | 2026-09-16 |
| 190 | The declaration a step writes is the declaration the loop reads | yes | 2026-09-16 |
| 191 | API Keys, grouped, and the project's choice wins | yes | 2026-09-17 |
| 192 | Friction only where a session would not succeed | yes | 2026-09-17 |
| 193 | Consult with AI | yes | 2026-09-17 |
| 194 | Choose the model from a list | yes | 2026-09-17 |
| 195 | Remove Start Unattended Session | yes | 2026-09-17 |
| 196 | Uncommitted changes at Start are a question, not a dead end | yes | 2026-09-17 |
| 197 | A new session never inherits an earlier run's record | yes | 2026-09-17 |
| 198 | One reviewer rule, and refusals that name the cause | yes | 2026-09-17 |
| 199 | A refused dispute goes back to the AI, and Resume is there when the loop is not | yes | 2026-09-17 |
| 200 | The extension suite does not read this machine's PATH | yes | 2026-09-17 |
| 201 | The extension suite runs where the machine cannot answer for it | yes | 2026-09-17 |
| 202 | Plans first, code in sessions, and no dead ends | yes | 2026-09-17 |
| 203 | A non-goal that turns out to be wrong is amended, not disputed | yes | 2026-09-17 |
| 204 | An instruction says what it means | yes | 2026-09-17 |
| 205 | A crashed loop comes back by itself | yes | 2026-09-18 |
| 206 | The Reviewing AI's Vehicle row sets what it shows | yes | 2026-09-18 |
| 207 | The verdict is read where the reviewer wrote it, and the label says what the gate decided | yes | 2026-09-18 |
| 208 | A quiet AI is said so in minutes, and the asks say what the framework will refuse | yes | 2026-09-18 |
| 209 | A first push sets its upstream, and planning is not mistaken for a hang | yes | 2026-09-18 |
| 210 | A model is checked against the list it was offered from | yes | 2026-09-18 |
| 211 | A reviewer the pane offers can review, and a pause says Resume | yes | 2026-09-18 |
| 212 | Every setting the vendor refuses is dropped, not just the first | yes | 2026-09-18 |
| 213 | One authority for each lifecycle fact | yes | 2026-09-20 |
| 214 | No silent wait | yes | 2026-09-20 |
| 215 | The loop outlives its questions, and Resume goes | yes | 2026-09-20 |
| 216 | A dispute ends inside the session | — | not declared |
| 217 | An impasse goes to the Auxiliary Reviewer before it goes to a person | — | not declared |
| 218 | Replace the mailbox handoff with one chained exchange | no | 2026-09-20 |
| 219 | Prove the installed conversation before the four soaks | yes | 2026-09-20 |
| 220 | What 219 left owed | no | 2026-09-21 |
| 221 | A suite's results read as one line a project | no | 2026-09-21 |
| 222 | A running job's output is shown from its first byte | no | 2026-09-21 |
| 223 | A Maven release can start, and a job's output is one piece | no | 2026-09-21 |
| 224 | Every configured choice is the repository's, and the machine's is its default | no | 2026-09-21 |
| 225 | Start asks nothing, and the Configuration is this repository's | no | 2026-09-21 |
| 226 | Different models means the reviewers too | no | 2026-09-21 |
| 227 | Different models means the reviewing vehicle too | no | 2026-09-21 |
| 228 | A machine's default model belongs to its default engine | no | 2026-09-21 |
| 229 | A proposal is the way past every wall | no | 2026-09-22 |
| 230 | What the walk found, and the release | — | not declared |
| 231 | The Mechanic | no | 2026-09-22 |
| 232 | A release is a session of its own | no | 2026-09-22 |
| 233 | Release 3.19.0 (release: 3.19.0) | yes | 2026-09-22 |
| 234 | A release runs only the tests nothing has proved | no | 2026-09-22 |
| 235 | Release 3.19.1 (release: 3.19.1) | yes | 2026-09-22 |
| 236 | A Start that cannot start says what to press | no | 2026-09-25 |
| 237 | Release 3.19.2 (release: 3.19.2) | yes | 2026-09-25 |
| 238 | A Copilot CLI that is only a shim gets every prompt by file | no | 2026-10-01 |
| 239 | Release 3.19.3 (release: 3.19.3) | yes | 2026-10-01 |
| 240 | A refused check names the way past it, and cancelling is a person's | no | 2026-10-05 |
| 241 | A session that went wrong is reset to where it started | no | 2026-10-05 |
| 242 | Reset Session in the Work Explorer | no | 2026-10-05 |
| 243 | Release 3.20.0 (release: 3.20.0) | yes | 2026-10-05 |
| 244 | A rollback to the start of any session that has run | no | 2026-10-05 |
| 245 | Rollback to Start of This Session in the Work Explorer | no | 2026-10-05 |
| 246 | Release 3.21.0 (release: 3.21.0) | yes | 2026-10-05 |
| 247 | A session's transcript, rendered and committed | no | 2026-10-16 |
| 248 | The record is written before the session is told it is done | no | 2026-10-16 |
| 249 | A step is told which of its files are already there | no | 2026-10-16 |
| 250 | A choice made in the Configuration is committed as it is made | no | 2026-10-16 |
| 251 | The tests 250's run of record did not reach | no | 2026-10-16 |
| 252 | This repository's suites run whole at every close | no | 2026-10-16 |
| 253 | The transcript walked in a real repository first | no | 2026-10-16 |
| 254 | The two transcripts written by the renderer 253 fixed | no | 2026-10-16 |
| 255 | A review is sized by what it reads | no | 2026-10-16 |
| 256 | A passing job's omitted output says why it is omitted | no | 2026-10-16 |
| 257 | A round that found issues says what they were | no | 2026-10-16 |
| 258 | A finding's transcript says how it was answered | no | 2026-10-16 |
| 259 | A run of record says how many tests it ran | no | 2026-10-16 |
| 260 | A run's totals are read by the latest row, not by the job's end | no | 2026-10-16 |
| 261 | The transcript lists the files a session changed | no | 2026-10-16 |
| 262 | A session recorded before the event log still lists its files | no | 2026-10-16 |
| 263 | The transcript opens with the plan it ran under and the work plan it was given | no | 2026-10-16 |
| 264 | The work plan carries the files a session changed, and the Files section goes | no | 2026-10-16 |
| 265 | The transcript says what is missing in the section it is missing from | no | 2026-10-16 |
| 266 | The transcript links the commit, and no file | no | 2026-10-16 |
| 267 | A rollback pushes its own commit, and a release refused over a push says push | no | 2026-10-16 |
| 268 | The version goes to 3.22.0 | no | 2026-10-16 |
| 269 | Release 3.22.0 (release: 3.22.0) | yes | 2026-10-16 |
| 270 | The Configuration row names what each role runs on | no | 2026-10-17 |
| 271 | Release 3.22.1 (release: 3.22.1) | yes | 2026-10-17 |
| 272 | An API out of credits pauses for funds, and Continue resumes it | no | 2026-10-21 |
| 273 | A cancelled session gets its transcript, marked cancelled | no | 2026-10-21 |
| 274 | The Mechanic, ported back to the router | no | 2026-10-21 |
| 275 | The framework calls in the Mechanic without the person | no | 2026-10-21 |
| 276 | `off` names no Mechanic, and the Mechanic is walked past its stop | no | 2026-10-21 |
| 277 | Open a Mechanic, and what it did, in the extension | no | 2026-10-21 |
| 278 | A failed release is diagnosed, and one caused outside the repository retries in place | no | 2026-10-21 |
| 279 | Release 3.23.0 (release: 3.23.0) | yes | 2026-10-24 |
| 280 | Open a Mechanic on a Copilot session in flight | no | 2026-10-26 |
| 281 | An existing remote or folder is a starting point | no | 2026-10-26 |
| 282 | The planning session reads the code already there | no | 2026-10-26 |
| 283 | Release 3.24.0 (release: 3.24.0) | yes | 2026-10-26 |
| 284 | Release 3.24.0 (release: 3.24.0) | — | not declared |
| 285 | The session plan outranks the author's own plan | no | 2026-10-27 |
| 286 | Three tooling fixes from the field | no | 2026-10-27 |
| 287 | Release 3.25.0 (release: 3.25.0) | yes | 2026-10-27 |
| 288 | The landed tree is the verified tree, and a failed run of record can be re-run | no | 2026-10-27 |
| 289 | A round sees what earlier rounds asked | no | 2026-10-27 |
| 290 | Packaging and the Mechanic, from the field | no | 2026-10-27 |
| 291 | Release 3.26.0 (release: 3.26.0) | yes | 2026-10-27 |
| 292 | .NET build output is ignored from the first project | no | 2026-10-27 |
| 293 | Small defects from the field | no | 2026-10-27 |
| 294 | Release 3.27.0 (release: 3.27.0) | yes | 2026-10-27 |
| 295 | The Mechanic on a release session | no | 2026-10-30 |
| 296 | A check is judged on what it changed | no | 2026-10-30 |
| 297 | A failure seen early, not repeated late | no | 2026-10-30 |
| 298 | Release 3.28.0 (release: 3.28.0) | yes | 2026-10-30 |
| 299 | An engine terminal ends with its session | no | 2026-11-03 |
| 300 | Release 3.29.0 (release: 3.29.0) | yes | 2026-11-03 |
| 301 | A suite the close does not demand cannot stop the run of record | no | 2026-11-09 |
| 302 | Release 3.29.1 (release: 3.29.1) | yes | 2026-11-10 |
| 303 | Configuration comes first, and a machine reads itself | no | 2026-11-10 |
| 304 | Release 3.30.0 (release: 3.30.0) | yes | 2026-11-10 |
| 305 | An existing repository is recognised, and the framework stands still in it | no | 2026-11-10 |
| 306 | The build contract holds | no | 2026-11-10 |
| 307 | .NET Framework builds the way Visual Studio builds it | no | 2026-11-10 |
| 308 | A person may amend an accepted step's checks, and the engine is told so | no | 2026-11-10 |
| 309 | Release 3.31.0 (release: 3.31.0) | yes | 2026-11-10 |
| 310 | A stop's way on is true: a blocked step is asked afresh, and a rollback says what it keeps | no | 2026-11-11 |
| 311 | A person may authorise going past a stop, and the record says so | no | 2026-11-11 |
| 312 | An exception is requested, checked and shown before a person authorises it | no | 2026-11-11 |
| 313 | A stop the framework caused reaches the people who can fix it | no | 2026-11-11 |
| 314 | Release 3.32.0 (release: 3.32.0) | yes | 2026-11-11 |
| 315 | The walk through six borrowed repositories | no | 2026-11-11 |
| 316 | Release 3.32.1 (release: 3.32.1) | yes | 2026-11-11 |
| 317 | The reviewing vehicle's row warns only when something is wrong | no | 2026-11-11 |
| 318 | Release 3.32.2 (release: 3.32.2) | yes | 2026-11-11 |
| 319 | The guide says what holds an AI to the rules | no | 2026-11-11 |
| 320 | The guide covers Consult with AI, the Mechanic and the Configuration | no | 2026-11-11 |
| 321 | The two front pages say what Dabbler is for | no | 2026-11-11 |
| 322 | Release 3.32.3 (release: 3.32.3) | yes | 2026-11-11 |
| 323 | The listing says it in plain words, and names the transcript | no | 2026-11-11 |
| 324 | Release 3.32.4 (release: 3.32.4) | yes | 2026-11-11 |
| 325 | The risks table says what a reader most needs to know | no | 2026-11-12 |
| 326 | A guide page on what a session costs, and what is sent to a reviewer | no | 2026-11-12 |
| 327 | Release 3.32.5 (release: 3.32.5) | yes | 2026-11-12 |
| 328 | Set Up New Project asks which branch, in a repository that already has one | no | 2026-11-12 |
| 329 | Release 3.33.0 (release: 3.33.0) | yes | 2026-11-12 |
| 330 | Configuration before any folder, and buttons that say what a person has | no | 2026-11-14 |
| 331 | Release 3.34.0 (release: 3.34.0) | yes | 2026-11-14 |
| 332 | The Work Explorer stops freezing the window | no | 2026-11-16 |
| 333 | Release 3.34.1 (release: 3.34.1) | yes | 2026-11-16 |
| 334 | A leftover answer file cannot be submitted | no | 2026-11-16 |
| 335 | A session's section of the plan is read one way | no | 2026-11-16 |
| 336 | A rollback from a stop offers the report first | no | 2026-11-16 |
| 337 | The Dabbler Terminal says what is happening | no | 2026-11-16 |
| 338 | Release 3.35.0 (release: 3.35.0) | yes | 2026-11-16 |
| 339 | A document is walked to a close, on the framework as it is | — | not declared |
| 340 | A script repository is read as code and walked to a close | — | not declared |
| 341 | The first two sessions ask what is being made | — | not declared |
| 342 | Release 3.36.0 (release: 3.36.0) | — | not declared |
| 343 | The router prints the Dabbler Terminal's lines | no | 2026-11-17 |
| 344 | The router prints the Work Explorer's rows | no | 2026-11-17 |
| 345 | The router prints the Configuration rows and what may be chosen | no | 2026-11-17 |
| 346 | The router says how an engine is started, and answers with data | no | 2026-11-17 |
| 347 | The views follow the records | no | 2026-11-17 |
| 348 | Release 3.36.0 (release: 3.36.0) | yes | 2026-11-18 |
| 349 | A Visual Studio extension that installs and finds the router | no | 2026-11-18 |
| 350 | The Work Explorer in Visual Studio | no | 2026-11-18 |
| 351 | Start Session from Visual Studio, with the engine in Windows Terminal | no | 2026-11-18 |
| 352 | The Dabbler Terminal's output in Visual Studio | no | 2026-11-18 |
| 353 | Stop, Continue, Close, Cancel and Restore from Visual Studio | no | 2026-11-18 |
| 354 | Rollback and the ways on from a stop, from Visual Studio | no | 2026-11-18 |
| 355 | The Configuration window in Visual Studio | no | 2026-11-18 |
| 356 | The catalog, a key, and Start Session with Different Models, from Visual Studio | no | 2026-11-18 |
| 357 | Set up Dabbler in the solution that is open | no | 2026-11-18 |
| 358 | Visual Studio says when a session needs a person | no | 2026-11-18 |
| 359 | Before a session starts and after it ends, beside the IDE | no | 2026-11-18 |
| 360 | A session is walked in Visual Studio, on an old-style solution | no | 2026-11-18 |
| 361 | The Work Explorer offers only what its verbs take, and a stop's bar goes with the stop | no | 2026-11-18 |
| 362 | The Visual Studio extension is documented and made ready to publish | no | 2026-11-18 |
| 363 | Release 3.37.0 (release: 3.37.0) | yes | 2026-11-18 |
| 364 | Microsoft's own models can author and review | no | 2026-11-18 |
| 365 | Release 3.38.0 (release: 3.38.0) | yes | 2026-11-18 |
| 366 | A Word document is written as a document, and its text is reviewed | no | 2026-11-18 |
| 367 | Release 3.39.0 (release: 3.39.0) | yes | 2026-11-18 |
| 368 | An engine pane in Visual Studio takes the keys | no | 2026-11-19 |
| 369 | An engine outlives Visual Studio | no | 2026-11-19 |
| 370 | Start Session opens the engine inside Visual Studio | no | 2026-11-19 |
| 371 | A Dabbler layout, and the way back | no | 2026-11-19 |
| 372 | A session closed at the cap can be reviewed again | no | 2026-11-19 |
| 373 | A fix made at the cap is reviewed before the session closes | no | 2026-11-20 |
| 374 | A session that ends also ends its engine whose tab was closed | no | 2026-11-20 |
| 375 | A person may review the work, and the record says a person did | no | 2026-11-20 |
| 376 | Release 3.40.0 (release: 3.40.0) | yes | 2026-11-20 |
| 377 | A session that closes while Visual Studio is not running ends its engine | no | 2026-11-20 |
| 378 | A disputed finding can be judged before the cap, when the author asks and a person agrees | no | 2026-11-29 |
| 379 | A release stamps its own version | no | 2026-11-29 |
| 380 | Release 3.41.0 (release: 3.41.0) | yes | 2026-11-29 |
| 381 | Only the person's session plan says what a session will not do | no | 2026-11-30 |
| 382 | The reviewer answers last round's question, and a person's judgment changes a plan | no | 2026-11-30 |
| 383 | Release 3.42.0 (release: 3.42.0) | yes | 2026-11-30 |
| 384 | The Visual Studio extension's tags are accepted, and a release asks whether it was published | no | 2026-12-03 |
| 385 | Release 3.42.1 (release: 3.42.1) | yes | 2026-12-03 |
| 386 | The Visual Studio extension names its publisher as the Marketplace does | no | 2026-12-04 |
| 387 | Release 3.42.2 (release: 3.42.2) | yes | 2026-12-04 |
| 388 | A planning session in a new Visual Studio repository is asked for nothing it is forbidden to do | no | 2026-12-09 |
| 389 | Release 3.42.3 (release: 3.42.3) | yes | 2026-12-09 |
| 390 | Dabbler Layout shows the Configuration window, and it stays in view | no | 2026-12-09 |
| 391 | A new repository is walked in Visual Studio, from Set Up to a closed skeleton | no | 2026-12-09 |
| 392 | The production split is asked once, every answer is equal, and the answer is kept | no | 2026-12-09 |
| 393 | A person hands a stopped session to another AI, and the record says who wrote what | no | 2026-12-09 |
| 394 | A person replaces the steps a stopped session has not yet done | no | 2026-12-09 |
| 395 | The Work Explorer in Visual Studio shows the status icons | no | 2026-12-09 |
| 396 | Dabbler Layout says when it cannot work, and recovers from a lost record | no | 2026-12-09 |
| 397 | Dabbler Layout in Visual Studio is VS Code's: Configuration over the Work Explorer on the left, the Dabbler Terminal down the right | no | 2026-12-09 |
| 398 | Release 3.43.0 (release: 3.43.0) | yes | 2026-12-09 |
| 399 | A stopped session continues from its own row, keeps its anchor, and has one engine | no | 2026-12-09 |
| 400 | A commit made mid-step is refused under the session driver, and Set Up pushes | no | 2026-12-09 |
| 401 | A model the vehicle cannot run is said on its row, and refused before a launch | no | 2026-12-09 |
| 402 | Visual Studio's engine tab and pickers say what they are | no | 2026-12-09 |
| 403 | The Visual Studio greenfield walk is repeated on 3.43.1's tree | no | 2026-12-09 |
| 404 | The commit guard runs from Visual Studio's Git Changes | no | 2026-12-09 |
| 405 | The Dabbler Terminal keeps following | no | 2026-12-09 |
| 406 | Release 3.43.1 (release: 3.43.1) | yes | 2026-12-09 |
| 407 | Asking for an instruction twice is not a refusal, and an answer is never dropped | no | 2026-12-10 |
| 408 | The Mechanic is called only where it can help, and changes nothing outside the working tree | no | 2026-12-10 |
| 409 | An [UPHELD] needs a judgment behind it, and a session needs a section in the plan | no | 2026-12-10 |
| 410 | A step's file is one git will commit, and the framework's own build files are not blamed on the author | no | 2026-12-10 |
| 411 | A failure says what failed, VS Code's Copilot launcher is not the Copilot CLI, and one folder is one folder however it is spelled | no | 2026-12-10 |
| 412 | Release 3.43.2 (release: 3.43.2) | yes | 2026-12-10 |
| 413 | A waived red suite stays waived while the others run, and the land does not refuse the framework's own lock | no | 2026-12-10 |
| 414 | The run of record tests what the land will commit, and a suite that writes into the tree is stopped at the suite | no | 2026-12-10 |
| 415 | A Mechanic that only diagnosed has not fixed anything, its log dirties no tree, and a transcript does not print what it set aside | no | 2026-12-10 |
| 416 | Release 3.43.3 (release: 3.43.3) | yes | 2026-12-10 |
| 417 | The first session asks what the work is for, and takes the answer in any form | no | 2026-12-13 |
| 418 | Release 3.44.0 (release: 3.44.0) | yes | 2026-12-13 |
| 419 | A Copilot author does the work itself, and is not asked before each edit | no | 2026-12-16 |
| 420 | Release 3.44.1 (release: 3.44.1) | yes | 2026-12-16 |
| 421 | The extension suite runs against the router in the tree | no | 2026-12-16 |
| 422 | Release 3.44.1 (release: 3.44.1) | yes | 2026-12-16 |
| 423 | A dispute the reviewer keeps is judged at once, with no person | no | 2026-12-20 |
| 424 | A review call that failed is tried again, and a red control goes back to the author | no | 2026-12-20 |
| 425 | Release 3.45.0 (release: 3.45.0) | yes | 2026-12-20 |
| 426 | A Mechanic the framework calls in can be watched | no | 2026-12-22 |
| 427 | A fix is not held to a check an accepted step already broke | no | 2026-12-22 |
| 428 | Release 3.46.0 (release: 3.46.0) | yes | 2026-12-22 |
| 429 | Choosing a model does not make a release run its suites again | no | 2026-12-22 |
| 430 | Release 3.46.1 (release: 3.46.1) | yes | 2026-12-22 |
| 431 | A reviewer that answered nothing has not reviewed | no | 2026-12-23 |
| 432 | Release 3.46.2 (release: 3.46.2) | yes | 2026-12-23 |
| 433 | The Mechanic is not called unless somebody turns it on | no | 2026-12-23 |
| 434 | A long job, and an unanswered instruction, say how they are going | no | 2026-12-23 |
| 435 | The author's effort and context size are chosen, and are what the engine is given | no | 2026-12-23 |
| 436 | Release 3.47.0 (release: 3.47.0) | yes | 2026-12-23 |
| 437 | Every review round is of the whole change | no | 2026-12-24 |
| 438 | The reviewer says whether the work serves the plan, and a plan's references travel | no | 2026-12-24 |
| 439 | A Google account out of credit pauses for funds, and a Copilot session's cost can be read | no | 2026-12-24 |
| 440 | An engine and its model are chosen together, and a session in flight keeps its own | no | 2026-12-24 |
| 441 | A model named with an engine is checked against that engine | no | 2026-12-24 |
| 442 | A step is reported done or blocked, and nothing is run or refused at it | no | 2026-12-24 |
| 443 | The build, the lint and the tests run once, after the review passes | no | 2026-12-24 |
| 444 | Release 3.48.0 (release: 3.48.0) | yes | 2026-12-24 |
| 445 | Release 3.48.0 (release: 3.48.0) | yes | 2026-12-24 |
| 446 | A commit of the framework's own records does not make a release owe a review | no | 2026-12-24 |
| 447 | What a person owes is one list, shown in one place | no | 2026-12-24 |
| 448 | A person approves an open item or sends it to a session, and held work is not pushed | no | 2026-12-24 |
| 449 | After three rounds a session finishes held, and the endings at the cap go | no | 2026-12-25 |
| 450 | A large change's review fits the reviewer, and the guide says what a round is sent | no | 2026-12-25 |
| 451 | A plan changed while a session runs is a card a person approves | no | 2026-12-25 |
| 452 | Release 4.0.0 (release: 4.0.0) | yes | 2026-12-25 |
| 453 | A Microsoft reviewer's prompt is held to Microsoft's window, and a window on an older extension says to reload | no | 2026-12-25 |
| 454 | The Mechanic's code, and two features nothing uses, are deleted | no | 2026-12-25 |
| 455 | The ten rules are one file, and every refusal names its rule | no | 2026-12-25 |
| 456 | Code committed outside a session is an item a person decides | no | 2026-12-25 |
| 457 | Release 4.1.0 (release: 4.1.0) | yes | 2026-12-25 |
| 458 | The router says a session ended, and says every notice to the desktop | no | 2026-12-26 |
| 459 | The Notifier shows each notice as a toast, with a chime | no | 2026-12-26 |
| 460 | The Notifier has a tray menu, ships as a zip, and is walked across two accounts | no | 2026-12-26 |
| 461 | A click on a notice brings its window forward | no | 2026-12-26 |
| 462 | An instruction left waiting too long is said on the desktop in every session | no | 2026-12-26 |
| 463 | Release 4.2.0 (release: 4.2.0) | yes | 2026-12-26 |
| 464 | Two notices sent together are both shown | no | 2026-12-28 |
| 465 | The guide says how to set up desktop notices | no | 2026-12-28 |
| 466 | Release 4.2.1 (release: 4.2.1) | yes | 2026-12-28 |
| 467 | A suite runs only when the session changed what it covers | no | 2027-01-01 |
| 468 | Release 4.3.0 (release: 4.3.0) | yes | 2027-01-01 |
| 469 | The framework's line does not clear a commit by itself | no | 2027-01-01 |
| 470 | A person who is not the main line's author has a line of their own | no | 2027-01-01 |
| 471 | Settle what session 470 left to a person | no | 2027-01-01 |
| 472 | A line's sessions are accepted when they merge, by the record | no | 2027-01-01 |
| 473 | Both extensions start and show a person's own line | no | 2027-01-01 |
| 474 | Two lines are walked, and the guide says how a team works | no | 2027-01-01 |
| 475 | Release 4.4.0 (release: 4.4.0) | yes | 2027-01-01 |

### Session 5 — The two files, framework-written (plan A4)

**Releasable: no.**

Make `project-work-plan.md` and `decisions-log.md` framework-written (plan
A4): sanctioned writers in `writers.py`, a fixed shape, and a `session`
CLI seam so a model supplies content and never structure, filename,
ordering, identity or time.

Build the §3.a task list beside the numbered session list — each session
declaring what it will do and whether it produces a releasable artifact —
because session 13 gates packaging on a declaration nothing wrote.

Backfill this set's own decisions log through the new writer, from the
hand-kept records of sessions 1 through 4.

### Session 6 — The verifier's read surface (plan A5, first half)

**Releasable: no.**

Build the read half of the verifier's agency surface on the Copilot path: list
files by pattern, search file contents by pattern, and read a file's contents.

Scope the surface to the session's changed files and their declared
dependencies, never the whole repository. Budget a fixed number of reads per
round. Log every list, search and read into the round record.

Enforce read fidelity per spec section 4.a: either the verifier reads the bytes
on disk, or the round records that a transform was applied. The secret-scrubbing
layer rewrites credential-shaped text, so a scrubbed read must be marked as
transformed rather than presented as the file. Do not weaken the scrubber.

Stamp a direct-API round as `agency: none`, so a round that could not look is
never reported as equivalent to one that could.

This session builds framework internals and publishes no package.

### Session 7 — The test-write path (plan A5, second half)

**Releasable: no.**

Build the fourth operation of the verifier's agency surface: create or modify a test file. The verifier proposes a test-file write in its response; the framework applies it. The model never touches the filesystem, and it holds no write tool on either transport. Writes are confined to the test root this repository declares under testing.selection -- a proposal naming a path outside it, or a path that is not a test filename, or a round that granted no write at all, is refused by the framework rather than discouraged by the prompt. Every proposal lands on the round's agency record with its outcome and, when refused, the reason. The write grant is off in a code-review round; the tests loop of spec section 3.c.ii turns it on.

### Session 8 — Selection by role, and the death of the tier ladder (plan A6)

**Releasable: no.**

Selection by role, and the death of the tier ladder (plan A6).

One change, not two: rates are the current sort key for candidate ordering, so
pricing cannot be removed until the declared preference order replaces it.

1. Lift `roles` out of `transports.copilot-cli` to a top-level `roles:` block and
   give both transports one role resolver. The direct-API path resolves the
   `verifier` role against the model record instead of walking tiers, keeping its
   existing reachability (provider enabled, API key resolves) and exclusion
   filters.
2. Make the preference order ordering-only on both paths: a model absent from
   `prefer` still qualifies and merely sorts after the named ones, unconditionally
   rather than only when an exclusion is active.
3. Assert `verifier.provider != author.provider` at dispatch, immediately before
   the call, not only as a selection filter.
4. Delete `pick_model`, `next_escalation_model`, `estimate_complexity`,
   `pricing.py`'s cost arithmetic, and the load-time rate check.
5. Delete the shipped pricing surfaces: per-token rate fields and `confirmed_on`
   on the model records in `router-config.yaml`, the schema keys that admit them,
   and dollar-denominated reporting in `metrics.py` and `route.py`.
6. Ship the seat as the default transport: `transport.profile: copilot-cli`, and
   follow the change through the staff-facing documentation. Precedence is
   unchanged — flag, then env, then profile — so the direct-API path stays
   reachable and merely stops being the default.
7. Affected tests as preverify; cross-provider verification; full suite as the
   `final-full` run of record; close through the gate.

Net deletion. Est. 12 Python tests, with more deleted than added.

### Session 9 — Model discovery (plan A7)

**Releasable: yes.**

# Session 9 of 148 — Model discovery (plan A7)

Build the direct-API half of §5.b/§5.c: enumeration, one staleness check over
both records, and the drift diff. The seat keeps its probe-based refresh
because a probe costs premium requests; enumeration bills no tokens.

1. **Extract the lockfile primitives.** Move the restricted-TOML renderer,
   the writer stamp, the content digest and the provenance verdict out of
   `transports/copilot.py` into `ai_router/lockfile.py`. One implementation,
   so the API record cannot drift from the seat catalog in how it is written
   or how a hand edit is detected. `copilot.py` gets smaller; the seat
   lockfile must round-trip byte for byte and keep its recorded digest.

2. **Enumerate each vendor's models endpoint** (`ai_router/discovery.py`):
   Anthropic `GET /v1/models`, OpenAI `GET /v1/models`, Google
   `GET /v1beta/models`, each paginated to exhaustion and each carrying the
   key in a header, never a query string. A metadata request bills no
   tokens, which is why the default cadence is 24 hours.

3. **Write the record through the sanctioned writer, dated.**
   `ai_router/api-models.lock` — `[meta]` plus `[[models]]`, the same shape
   the seat catalog uses, stamped and digested. One record per key set.

4. **A field a vendor stops reporting degrades to unknown, never to
   unsupported.** An absent field is written by omission; a merge never lets
   a fresh unknown overwrite a known value; a provider whose enumeration
   failed keeps its prior entries and records the failure beside them.
   Capability metadata never filters a candidate.

5. **One staleness check reading both records.** Age of the API record
   against `discovery.max_age_hours` (24) and of the seat catalog against
   `discovery.seat_max_age_hours`; both warn, both name the exact invocation
   that resolves them, neither blocks. Surfaced by `session start`.

6. **Refresh never happens inside a session.** `discovery enumerate` refuses
   while any session set has a session in flight — a session that changes
   its own verifier pool has edited the conditions of its own review.

7. **The drift diff (§5.c).** Models in a record and named in no role;
   models named in a role and absent from both records; the age of each
   record against its threshold. Reported, never closed silently.

8. Config and schema: a `discovery` block naming the record and the two
   thresholds.

9. Affected tests as preverify, cross-provider verification, the full suite
   as the run of record, close-out.

**Releasable:** yes. This is framework code with no operator-specific data
in it; the record it writes is seat/key-set local and is regenerated, not
shipped.

### Session 10 — The code review loop (plan B1)

**Releasable: no.**

Bound the code review loop (plan B1).

`workflow review` has no round cap today, so an unattended run keeps calling
two vendors for as long as it is invoked. This session gives that loop the
same bound the session verifier already has, and the same three terminal
states — reusing what session 3 built rather than inventing a fourth.

1. Count review rounds per target per step, folded from the event log, and
   reset the count when work enters a step or is sent back to one.
2. Refuse to open a round past the configured cap (`verification.settings.
   max_rounds`, 3). One implementation of the rule, in one place: no second
   cap constant.
3. Stop early when only Minor findings remain — `classify_blocking` already
   decides that, so the loop reads its answer instead of re-deriving it.
4. Reach exactly one of the three terminal states of spec §3.c.i, derived
   from the folded log rather than written by a caller: verified;
   unresolved; remediated at the cap. The remediation test is the one
   `verdict.unremediated_findings` already applies — a blocking finding is
   shown remediated when the artifact it cited changed since the round that
   raised it, which means the `reviewed` event must record what each
   artifact's content was at review time.
5. No terminal state waits for a person and none can be typed by one: the
   state is computed, no event asserts it, and the developer approval on the
   solution driver's two approval steps neither produces one nor holds one
   back.
6. Surface the round count and the terminal state in `workflow status` and
   in the projection the extension renders — Python decides, TypeScript
   renders.

Not in scope: the session verifier's loop (already capped since session 3),
the tests loop (B2, session 11), the full-suite fix loop (B3, session 12),
and the solution driver's developer approval steps, which belong to the
decomposition product rather than to this framework's session lifecycle.

### Session 11 — The verifier authors tests, the framework runs them (plan B2)

**Releasable: no.**

Build the tests phase of spec 3.c.ii: the verifier authors test files through the session 7 write path with the write grant on, the framework runs them through checks.execute and reports the exit code, and a bounded test-fix loop (cap 7) carries its round count into the terminal outcome.

### Session 12 — The full suite and its bounded fix loop (plan B3)

**Releasable: no.**

Build spec §3.d (plan B3): the complete suite runs against the tree that
includes the verifier's authored tests, and a red run opens a bounded fix
loop whose scope is enforced by the framework rather than requested by the
prompt.

The envelope is the feature. A fix round is handed only the failing test
names, their output, and the files the failures implicate; its writes are
confined to the session's own diff plus those implicated files, decided
through the existing `changed_paths_between` machinery; a write outside
that envelope is refused before any bytes are written. No finding is
solicited during a fix round — an unrelated observation is recorded and
never acted on.

The loop carries the same bound and the same three terminal states as the
tests phase, so a suite that never goes green ends by itself.

Not releasable: this session builds framework code and publishes no
package.

### Session 13 — Packaging to the feed (plan C)

**Releasable: no.**

Build lifecycle step (f) — packaging — as `ai_router/packaging.py`, a
`packaging:` configuration block with its schema, a machine-written packaging
record, and the CLI that runs it.

1. **`pack`, then `push`.** The declaration names both. `pack` runs once;
   `push` runs once per artifact it produced.
2. **Releasability is read, never decided here.** It comes from the task list
   declared at step (a) through `writers.session_is_releasable`, which fails
   closed — a session that never declared cannot publish.
3. **The order is proved by the evidence the close gates already read.** No
   second opinion about whether verification, the run of record, the clean
   tree and the push happened; packaging asks the same predicates, because a
   gate guarding a gate is how two answers to one question get written.
4. **The PAT is in no environment at all.** It resolves through
   `secret_resolver` by declared name and is substituted into a single argv
   element at spawn. Both processes are given `checks.child_env()`, so nothing
   in the parent environment is inherited either. The recorded command keeps
   the placeholder, and captured output is scrubbed of the value. A push
   declaration that names no secret is refused at load: ambient credentials
   would make the guarantee unprovable.
5. **`pack` writes to a fresh per-run directory** under the session's run dir,
   so the artifact set is by construction the product of this run and no stale
   build can be published by accident. It also keeps `pack` from dirtying the
   tree that was just verified.
6. **The record is machine-written** to `.dabbler/runs/<set>/s<N>/packaging.json`
   and schema-validated on read, like every other record under that root.
7. **The shipped `router-config.yaml` declares no packaging block.** This
   repository publishes to no feed, and a repository that declares none
   publishes nothing. The schema carries the shape; the config carries the
   reason it is absent, as `testing.controls` already does.

**Not releasable.** This session builds the publish path; it does not publish.
There is no feed declared for this repository, and declaring itself releasable
to exercise its own new code would be the hindsight §3.a exists to prevent.

### Session 14 — Collapse session sets (plan A3)

**Releasable: no.**

# Session 14 — Collapse session sets (plan A3)

Sessions are numbered directly in a repository. The set level is removed from
the CLI and from the state files, and this set's own state is migrated forward
so sessions 15 through 17 register, verify and close under what this session
builds.

1. **One sessions root per repository.** `docs/sessions/` replaces
   `docs/session-sets/<NNN-slug>/`. Set resolution (a bare set number resolved
   against a scan root, `SetNotFoundError`, `SetCollisionError`,
   `SESSION_SETS_DIRNAME`) is deleted, not renamed.

2. **The state files lose the set.** Schema v5 `sessions.json` carries the
   numbered session list with no `sessionSetName` and no set-level status —
   a repository has sessions, not sets of sessions. `activity-log.json`,
   `decisions-log.md`, `project-work-plan.md`, `change-log.md` and the session
   plan source move up to the sessions root.

3. **`--session-set-dir` is removed from every CLI** — `session`, `verify`,
   `affected`, `test_evidence`, `packaging`, `metrics`, `facts`,
   `approved_plan`, `plan_review`, `progress`, `bootstrap`. Nothing addresses
   a set, because there is no set to address. `cancel` and `restore` act on a
   session number.

4. **The run ledger loses the set component.** `.dabbler/runs/<set>/s<N>/`
   becomes `.dabbler/runs/s<N>/`, and the migration moves the existing rounds
   rather than abandoning them — the ledger is machine-written on both sides
   of the move.

5. **Migration, applied to this set.** `session migrate` folds a legacy set
   directory forward into the sessions root. It is run against
   `docs/session-sets/148-the-session-framework` in this session, and the
   proof is that this session's own verification, full suite and close run on
   the migrated record.

6. **The extension stops passing a flag that no longer exists.** The
   invocation layer is updated here. The sessions view itself — the tree
   model, the row actions, the two-inline-actions rule and the operator's
   four status icons — is session 15's work, and splitting the view across
   two sessions would leave it half-collapsed in between.

7. **Delete more tests than are added.** The set-resolution and set-level
   status tests go with the concept they cover; what is added covers the
   collapsed resolution and the migration.

**Not releasable.** This session publishes no package; it changes the shape of
the record that packaging reads.

### Session 15 — The sessions view (plan D1)

**Releasable: no.**

Session 15 — the sessions view (plan D1, first half).

1. Collapse the Work Explorer's set level. The tree becomes status
   buckets over the repository's own numbered sessions; the module
   grouping and every set-shaped row, descriptor, action and scan path
   go with it. Deletion, not construction.
2. Point the view's data layer at the repository-level projection that
   session 14 shipped -- `python -m ai_router.progress --json` now emits
   `{repository, sessions}` and takes no set handle. TypeScript renders;
   Python decides, and nothing is re-derived from a state file in TS.
3. Keep the operator's status icons exactly as they are: the same four
   filenames, resolved by name through the shared icon map out of
   media/light/ and media/dark/, passed to TreeItem.iconPath as a
   {light, dark} pair. No `fill:currentColor` consolidation.
4. Preserve the surviving row actions and the at-most-two-inline-actions
   rule, asserted by the menu-registry test as it is today.
5. Label a session row with a three-digit zero-padded number. One
   formatter owns the padding, and the padding is presentation only:
   the plan headings, sessions.json, the run ledger and every --session
   argument keep the plain integer.
6. Heal a stale stored title. A re-cut plan leaves moved not-started
   sessions carrying the titles that used to sit at their numbers --
   sessions 16 and 17 are in that state now. A not-started session with
   no history has no title worth preserving against the plan's.

Out of scope, and named so no round reopens them: the task level below
the session and the execution-record watcher (session 16), project
setup (session 18), and the unresolved-session view (session 19).

Not releasable. This session publishes no package; it changes the
extension's tree and the projection's title healing only.

### Session 16 — The task level (plan D1, second half)

**Releasable: no.**

Build the task level below the session in the VS Code sessions tree: rows read from approved-plan.json (step_id, intent) with execution state folded from .dabbler/runs/s<N>/step-execution.jsonl via ledger.read_step_events / open_step / closed_step_ids; never from activity-log.json. One open step at most, rendered not recomputed. An unreadable execution record refuses rather than falling back to the last good row. The file watcher covers .dabbler/runs/*/step-execution.jsonl so a step opening or closing refreshes the row on the event rather than on a 30-second poll.

### Session 17 — The tracked project config (precondition for D2)

**Releasable: no.**

# Session 17 — The tracked project config (precondition for D2)

Give a repository a tracked place to declare the facts CI and the next machine
must agree on, and stop the gitignored overlay from being able to rewrite them.

## 1. A third config source, tracked: `dabbler.yaml`

- New `ai_router/schemas/dabbler.schema.json`: `schema_version` (required),
  `testing`, `packaging`, `paths`, `additionalProperties: false`.
- `config.py` resolves three sources instead of two. Precedence: packaged
  `router-config.yaml`, then the repository's `dabbler.yaml`, then
  `local-overrides.yaml`. Providers, models, roles and transports stay in the
  package: those are distribution facts.
- An explicitly-named config (argument or `AI_ROUTER_CONFIG`) still takes
  neither layer. A named config is the whole answer, and that rule now covers
  the tracked file for the same reason it covered the overlay.

## 2. The overlay stops being able to say anything it likes

- The overlay gets its own schema: the router-config schema with the
  repository-owned blocks removed.
- A top-level key the repository owns (`testing`, `packaging`, `paths`) is
  refused by name in `local-overrides.yaml`, with the refusal saying where it
  belongs. A gitignored machine file must not be able to replace a suite
  command or a packaging feed under the run of record's name.

## 3. `paths`, and the one repository fact filed in the wrong block

- `run_policy.sensitive_paths` becomes `paths.sensitive_paths`. Which paths of
  a repository are sensitive is a fact about that repository, not about the
  machine running it, and while it sat in `run_policy` the overlay could
  silently empty it. `runcore.py` reads the new location; `run_policy` gets
  smaller.

## 4. Suites become plural in fact, not only in the schema

- `test_roots` and `test_glob` move from `testing.selection` onto each suite,
  because a repository that is Java and .NET at once has two of each.
- `SelectionConfig` carries `scopes` — one `(suite, roots, glob)` per suite.
  `names_a_test` matches any scope. `testing.selection.test_roots` and
  `.test_glob` leave the vocabulary, so a stale declaration is refused rather
  than read as a second source.
- `AgencyGrant` carries the same scopes in place of one root list and one
  glob; `testphase`, `verify` and `fixloop` pass them through.
- `SUITE_FIELDS` is declared once and shared, so `test_evidence`'s suite
  parser and `checks`'s cannot disagree about what a suite may say.

## 5. One selection loader, not two

`affected.py` and `checks.py` each carry a byte-identical copy of the
selection declaration block (`SelectionConfig`, `load_selection_config`,
`select_tests`). `checks.py` keeps it; `affected.py` imports and re-exports.
Changing the shape of a declaration twice, in two copies, is how they drift.

## 6. This repository migrates its own `testing` block

`testing` moves out of `ai_router/router-config.yaml` package data and into a
tracked `dabbler.yaml` at the repository root — suites, controls and the two
hundred lines of selection rules. A rule set that has only ever been read from
the package it ships in has never proven it can be read from a repository.
The selection rules gain a `dabbler.yaml` entry of their own.

## 7. Tests

Around 12–14 Python tests: the three-source precedence and its ordering, the
overlay's refusal of each repository-owned key, a `dabbler.yaml` that fails
its schema, `paths.sensitive_paths` firing the escalation trigger, per-suite
scopes selecting across two ecosystems, and a stale
`testing.selection.test_roots` being refused.

## Releasable

Not releasable. This is a configuration-surface change with no artifact to
publish; the package version is unchanged.

### Session 18 — Project setup as two sessions (plan D2)

**Releasable: no.**

Make project setup — the framework's own sessions 1 and 2 — available to a
repository that is not this one, and runnable end to end without anything
waiting on a person.

1. A bootstrapped repository projects its two setup sessions before the
   router has ever written to it. `build_projection` reads the session plan
   when there is no ledger and renders those sessions as not-started, so the
   plan is the declaration of what exists and the ledger stays unwritten.
2. The scaffold carries a tracked `dabbler.yaml`, so the first real session
   in a new project can declare its suites and reach step 4 of its own
   lifecycle instead of being refused by `test_evidence` and guessed at by
   `affected`.
3. The on-ramp says what it costs: bootstrap's own scaffold must be
   committed before session 1 declares, and bootstrap says so rather than
   leaving the first `declare` to refuse.
4. The Work Explorer shows that repository — one row, its two setup
   sessions, the start-the-next-session affordances — and is honest that
   nothing has run there yet. Neither setup session is an approval gate and
   no row offers one.

### Session 19 — The unresolved-session view (plan D3)

**Releasable: no.**

Build the unresolved-session view: a session that stopped at the cap is
read at planning time, from the record, in the Work Explorer.

1. The projection folds each session's rounds ledger into one verification
   summary -- what stopped, at which round, the findings with vendor and
   severity, what the verifier looked at, whether the round had agency at
   all, whether any read it relied on was transformed, and which of the
   three terminal states it reached. Python decides; the extension renders
   it and re-derives nothing from the ledger.
2. The Work Explorer renders that summary under the session row, with the
   findings as rows, and refuses rather than guesses when the rounds ledger
   is unreadable. The watcher and the projection cache cover rounds.jsonl,
   so the view moves on the event rather than on the poll.
3. Three actions on such a session: send it back (a copied prompt that
   hands the record back to an engine), respecify it (the plan opened at
   the session's own block), cancel it (the existing cancel, passing
   --force only for the unresolved terminal, because an unresolved session
   cannot close). No approve-over action exists anywhere, and nothing holds
   an engine open.

### Session 20 — A round baseline that survives the trip (root cause of D98)

**Releasable: no.**

Make a verification round's baseline portable by construction, so a session
that changes machines resolves its own fix delta instead of recovering onto a
wider one (root cause of D98, left open at D98 and D100, scheduled as this
session by D103).

1. Anchor each snapshot as it is recorded: `ledger.append_round` wraps the
   round's `completion_tree` in a framework-authored commit and points
   `refs/dabbler/rounds/s<N>/r<R>` at it, in the same call that appends the
   row; the row records the anchor commit. The test asserts the anchored
   commit's tree hashes identically to the recorded `completion_tree`.
2. Push the refs, because `git push` will not: the close pushes the session's
   round refs after its bookkeeping push and reports a dropped ref the same
   way it reports a dropped branch. The clone's `remote.<name>.push` also
   carries the round pattern, so the operator's own mid-session push -- the
   push that actually moves a session between machines -- carries them too.
3. Fetch them: `evidence.ensure_round_refspecs` writes the
   `+refs/dabbler/rounds/*:refs/dabbler/rounds/*` fetch refspec (and the push
   pattern) into the clone's remote configuration; `bootstrap` calls it, which
   is how an existing clone is migrated. Acceptance is a two-checkout test:
   record a round in A, push, fetch in B, and resolve the baseline in B
   without `verify reanchor`.
4. Decide the retention rule and record it as a decision: one ref per round
   per session, kept forever; nothing deletes them.
5. `verify reanchor` stays, with its refusals unchanged; `affected`'s
   missing-baseline hint names the fetch before it names the recovery.
6. Affected tests as preverify, cross-provider verification, the full suite
   as the run of record, close-out.

Not releasable: this repository declares no packaging block.

### Session 21 — Close out set 148 on the record, and make the loop tests cheap

**Releasable: no.**

Session 21 of 21: close out set 148 on the record, and make the loop tests cheap.

Three deliverables, nothing else:

1. Record set 148's acceptance evaluation as a decision in the decisions log (decider: orchestrator), in the substance STATUS.md carries it: criterion met, checks 1 and 2 met with their noted splits and exceptions, check 3 (seat cost measured from session 3 onward) NOT MET, with the four measured sessions listed and the operator's 2026-08-28 decision that the figure is not back-filled. The step carries forward into every future session plan; the figure does not.

2. One git seam. Delete the checks.py copies of snapshot_worktree_tree and changed_paths_between; runcli.py, verifyjob.py and workflow.py import them from evidence. Route the remaining direct git spawns in journal.py and ledger.py through evidence.run_git, so one function is the only place the router spawns git. Net negative lines, no behaviour change, no new test.

3. Make the loop tests cheap without faking git. Measure first (pytest --durations, sandbox_repo setup timed separately from the loop). Then: build the seeded repo and bare remote once per session and copytree per test; pin the suite's git environment (GIT_CONFIG_GLOBAL empty, gc.auto=0, core.fsmonitor=false, commit.gpgsign=false, core.autocrlf=false); drop fixture git calls whose result no test reads. Target: no test above 1.5 s and the final-full run of record under 3:00 at -n 2, against session 20's 379 s. If measurement shows the loop's own per-round git calls dominate, stop at the seam and record the number.

Then affected tests as preverify, cross-provider verification, the full suite as the final-full run of record (which is also the step-3 measurement), and close-out with STATUS.md pointing at the decision number and the new suite time.

### Session 22 — Decide the inventory before anything is translated

**Releasable: no.**

Session 22 of 35: decide the inventory before anything is translated.

A prose session, verified the way sessions 1 and 2 were. It writes no code and adds no test. Its deliverables are decisions in the decisions log and one design document:

1. The port inventory as a decision (decider: orchestrator): for each of the 45 Python modules, port, retire, or merge, with its line count and the test file(s) that drive it. The plan's default (run core retired, six-step workflow ported) applies unless a row names a reason to depart.

2. D88 decided on the record: whether the run core's projection replaces the lifecycle's record or the run core is retired. The plan's default is retired, meaning deleted in session 34. The entry says which authority it rests on and until when the operator can override it.

3. The runtime floor verified and recorded: the extension host's process.versions on the installed VS Code 1.135, and whether node:sqlite is present there and on the system Node. Recorded with the package layout decision.

4. The package layout and the dependency ceiling as decisions: packages/router (npm dabbler-ai-router, bin dabbler), the extension depending on it through a workspace, esbuild bundling both into the VSIX; runtime dependencies yaml, ajv, smol-toml and nothing native, a fourth being a decision in the log.

5. The parity-control design, as docs/ts-port-parity-control.md and a decision that names it: the fixture corpus (one repository per lifecycle shape: fresh, in-flight, disputed, at-cap, moved-machine), the verb list it drives, the record files it compares, and the two normalizations it applies (timestamps, absolute paths) and no others.

6. This session's seat cost measured and recorded as a decision, naming the currency measured (Claude Code subscription context for the orchestrator; provider API tokens and dollars for the verification rounds).

Then affected tests as preverify (the selector will report no test affected and nothing is recorded, as session 2's record shows), cross-provider verification, the full suite as the final-full run of record, and close-out with STATUS.md pointing at the new decisions and the landed plan.

### Session 23 — Contracts — types from schemas, the Router interface, and the controls

**Releasable: no.**

# Session 23 of 35 — Contracts: types from schemas, the Router interface, and the controls

1. Create `packages/router` under a root npm workspace (with
   `tools/dabbler-ai-orchestration`); `tsc --strict` and ESLint configured;
   `vitest` as the runner in path-list form for targeted runs.
2. Generate TypeScript types from all twenty schemas under
   `ai_router/schemas/` with one generator; output checked in under
   `packages/router/src/generated/`; a staleness control that fails when the
   checked-in output no longer matches what the generator produces.
3. Define the `Router` interface from the extension's real spawn sites —
   one method per verb (`session.*`, `progress`, `modules`, `verify`,
   `bootstrap`, `workflow`, `ledger`, `test_evidence`, `approved_plan`,
   `affected`) — typed by the generated types, with the CLI's exit-code
   mapping expressed as a typed error.
4. Build the parity control from `docs/ts-port-parity-control.md`: the
   corpus builder, the two normalizations, the comparison, the three exit
   codes; `npm run parity` at the workspace root.
5. Declare the first `testing.controls` in `dabbler.yaml` — `tsc --noEmit`
   (typecheck), ESLint (lint), the parity control (analyzer, required).
6. Declare the second suite `typescript` in `dabbler.yaml` (vitest,
   `test_roots`, `test_glob`) plus the selection rules for the new paths, so
   `affected` selects across both suites.
7. Measure this session's seat cost and record it as a decision.
8. Affected tests as preverify; cross-provider verification; the full run of
   record over both suites; close-out.

### Session 24 — The extension talks to the interface, and Python answers

**Releasable: no.**

Session 24 of 35 — the extension talks to the interface, and Python answers.

Integration before implementation. Every place the extension reaches the
router becomes a call on the `Router` contract that session 23 published,
and the only implementation is `PythonSpawnRouter`, which wraps today's
`runRouterCli` unchanged. Nothing the operator sees changes.

1. Implement `PythonSpawnRouter` over `runRouterCli`, satisfying the
   `Router` interface exported by `dabbler-ai-router`. It owns the argv
   for every verb — one table — and maps the CLI's published exit codes
   (0/3/4/other) onto `RouterResult`. `pythonInterpreter.ts` stays and
   becomes this implementation's private concern rather than the
   extension's.
2. Route the projection poll, the module lifecycle, the session commands
   (cancel/restore, and the pre-typed start/close terminal lines) and the
   troubleshoot command through the seam. The per-verb argv builders in
   `moduleLifecycleCli.ts` and `sessionLifecycleCli.ts` fold into the one
   table; no caller names a Python module any more.
3. Delete `src/types.ts` in favour of the generated types. The projection
   half is the hand-kept mirror the generated `ProgressProjection` now
   replaces; `SessionsRepository`, which is the extension's own tree
   shape and no part of the projection, moves to where it is discovered.
4. Correct the stale router strings the extension still prints:
   `ai_router.report` (no such module since set 109 removed the rate
   table) and the `session_lifecycle` naming in `routerCli.ts` and
   `sessionLifecycleCli.ts`.
5. The mocha suite and Playwright stay green, unchanged in count except
   where a test asserted a spawn that no longer exists as such. No new
   tests; net negative TypeScript lines.
6. Measure this session's seat cost and record it.
7. Affected tests as pre-verification; cross-provider verification; the
   full suite as the run of record; close.

Not releasable: this session publishes nothing. The router package and
the extension both keep their current versions; the cutover to 2.0.0 is
session 35.

### Session 25 — Foundation modules

**Releasable: no.**

Session 25 of 35 — Foundation modules.

Port the leaves of the import graph to TypeScript, and clear the two owed
decisions whose deadline falls on or before this session's work.

1. Register the session; declare this task list as not-releasable.
2. D159 (owed at the start of this session) — reword session 23's step 5 in
   `docs/sessions/session-plan.md` so it describes the control D146 actually
   shipped: declared and required from session 23, running the comparison
   that needs one router; the cross-router comparison joins it in session 26
   with the first ported verb. Documentation only; no step moves.
3. D161 — a passing control must record what it proved. `facts.run_control`
   carries a green control's own summary into the fact's `detail`, so a
   reader of `deterministic-facts.jsonl` can tell a real comparison from a
   vacuous one. Landed here rather than in session 26 because this session
   is the first in which the analyzer control compares anything at all.
4. Port seven modules to `packages/router/src/`, in this order: `config`
   (640), `secret_resolver` (47), `identity` (235), `verdict` (419),
   `lockfile` (158), `runtime_mode` (84), `metrics` (258) — 1,841 Python
   lines. `config` validates against its schema with `ajv`; a routable entry
   carrying no rate still fails load (BREAKING in set 109 and still true).
5. Port each module's test file, one behaviour per test — about 98 vitest
   tests. No falsifier twins, no source-text assertions, no tests of test
   infrastructure. Python tests stay until session 35.
6. Extend the parity control with `config` load and `verdict` parse over the
   fixture corpus, and leave it green.
7. Measure this session's seat cost and record it.
8. Affected tests as pre-verification; record the targeted run.
9. Cross-provider verification to a clean verdict.
10. Full suite — both declared suites — against the final verified tree,
    recorded as the `final-full` run of record.
11. Commit, push once, close through the gate.

### Session 26 — The record — journal, ledger, writers

**Releasable: no.**

Session 26 of 35 — the record: journal, ledger, writers.

1. Land D160 on the Python side first, in its own commit: `test_evidence.surface_digest`
   omits a path it cannot read instead of hashing the literal word "deleted", with a
   test for the deleted-file case. It is a Python defect found by the port, which the
   parity control's sequencing rules require be fixed before the two routers are
   compared, and session 27 ports `test_evidence` — after that it is two fixes in two
   languages plus a parity case for the wrong behaviour.

2. Port the live surface of `journal.py` — `is_machine_state_path`,
   `snapshot_worktree_tree`, `changed_paths_between`, the atomic writes, the run
   directories and `now_iso` — into the existing `src/journal.ts`, which session 25
   opened at the git seam. The run core's journal.jsonl, projection and heartbeat are
   retired (D88) and are not ported.

3. Port `ledger.py`: rounds, disputes, reanchors, step execution, packaging and the
   critique tree. Schema validation on every write, refusal on a hand-shaped row,
   append-only semantics, the quarantine path. `append_round` carries D126's nit
   forward unchanged.

4. Port `writers.py`: the state array, the activity log, the two rendered files
   (`decisions-log.md`, `project-work-plan.md`), the change log, and the declaration
   gate. The lifecycle lock is session 25's `lockfile.ts`.

5. Land the slice of `session.py` those writers are reached through — `start`,
   `declare`, `log`, `decision`, and the session-plan parser they share — as a
   `dabbler session` handler that refuses `close`, `cancel`, `restore` and `migrate`
   by name until session 30. Without it the 1,900 ported lines enter no comparison,
   which is the green-row-over-a-vacuum the control was rebuilt in session 23 to
   refuse.

6. Add the parity cases those verbs make possible: `session start`, `session declare`,
   `session log` and `session decision` over the `fresh` and `in-flight` shapes.
   The `ledger` reads stay out — their shapes (`disputed`, `at-cap`) have no builder
   until the offline transport lands in session 28, and a missing builder stops the
   control at "could not run" rather than at a pass.

7. Measure this session's seat cost and record it.

8. Affected tests as preverify; cross-provider verification; the full suite as the
   `final-full` run of record; close-out.

### Session 27 — Evidence, checks, test evidence, affected

**Releasable: no.**

Session 27 of 35 — Evidence, checks, test evidence, affected.

Port four Python modules of `ai_router` to TypeScript in `packages/router`:
`evidence` (902), `checks` (1,001), `test_evidence` (815), `affected` (575)
— ~3,293 lines, ~72 tests.

1. Grow `src/evidence.ts` (session 26 already put the sessions-root
   filenames, the round anchor, the digest ledger and `resolveSessionsDir`
   there) into the whole of `evidence`: the throwaway-index tree snapshots,
   the covered surface, the run-of-record binding. Snapshot trees must hash
   identically to Python's — the parity control compares `completion_tree`
   values, not just files.
2. Port `checks`: spawn, tree kill (`taskkill /T` on Windows), exit-code
   reading, `shell: true` only for declared shell commands, `.cmd` shim
   resolution by spawning the shim's target for an argv command. Capture the
   Node error for an over-long command line and map it to `argv-too-large`.
   Its Python test file is `test_runcore_checks.py`, which drives `checks`
   rather than the run core; the ported file is named for what it tests.
3. Port `test_evidence` and `affected`. The vitest path-list form satisfies
   the targeted-command audit without D116. D170's fix means `surface_digest`
   is ported once, correctly.
4. Add the parity cases the corpus can already carry: `affected` and
   `test-evidence` both have real Python command lines and are already in the
   corpus builder. Parity green on `test-runs.jsonl` and snapshot trees.
5. Measure this session's seat cost and record it.
6. Affected tests as preverify; cross-provider verification; the full suite
   as the run of record; close through the five gates.

Not releasable: this is a port session inside the rebuild, publishing nothing.

### Session 28 — Transports I — API, offline, routing, selection, discovery

**Releasable: no.**

Session 28 of 35 — Transports I: API, offline, routing, selection, discovery.

Port six Python modules of `ai_router` to TypeScript in `packages/router`:
`transports/base` (49), `transports/offline` (140), `transports/api` (292),
`route` (592), `selection` (146), `discovery` (1,057) — 2,276 lines, 82
tests. Behaviour is not redesigned; Python decides and the port agrees.

1. Register; declare `--not-releasable`.
2. Port in the order listed, the offline transport first, so every later
   session's tests run without a network exactly as today. `fetch` with
   streaming replaces `httpx`; `exclude_providers` is honoured on every
   path including offline (the set-143 defect stays fixed).
3. `discovery` reads and writes `copilot-catalog.lock` and
   `api-models.lock` identically; parity on the lock files.
4. One live `e2e`-marked call per reachable provider as evidence,
   recorded, excluded from the default run.
5. Measure this session's seat cost and record it.
6. Affected tests as preverify.
7. Cross-provider verification.
8. Full test suite, recorded as the `final-full` run of record.
9. Close-out.

Not releasable: this session publishes nothing. Session 35 is the only
releasable session of the port.

### Session 29 — One vocabulary for a failure, one stamp for a measurement

**Releasable: no.**

Session 29 of 36 — One vocabulary for a failure, one stamp for a measurement.

Discharge the two rulings the port left open. Both are the same shape: the
two routers write a different string into a record for the same event,
because the string is the name of whichever library did the work.

1. Register; declare --not-releasable.
2. Land both changes in Python FIRST, in their own commit:
   - `discovery` maps a failed vendor enumeration onto a shared vocabulary
     (`timeout`, `network-error`, `http-error`, `parse-error`,
     `unknown-error`) joining the three terms the field already carries.
     Closed allow-list; the library's own class name is written nowhere.
   - `evidence.run_absence_search` stamps one framework-owned token instead
     of the regex engine and its version.
3. Update the Python tests and run them.
4. Mirror both in the TypeScript router and its vitest tests.
5. Prove the vocabulary in the parity control: a case that reaches a real
   transport failure with no network, or the vocabulary is asserted rather
   than checked.
6. Measure this session's seat cost and record it.
7. Affected tests as preverify.
8. Cross-provider verification.
9. Full test suite, recorded as the final-full run of record.
10. Close-out.

This session also carries the plan renumber that inserted it: the port's
remaining sessions moved up by one (Transport II is now 30, the cutover 36).
Live guidance was updated; the append-only decisions log was not.

Not releasable: this session publishes nothing.

### Session 30 — Transport II — the Copilot CLI state machine and seat cost

**Releasable: no.**

Session 30 of 36 — Transport II: the Copilot CLI state machine and seat cost.

Port `ai_router/transports/copilot.py` (2,074 lines) and `ai_router/seat_cost.py`
(304 lines) to TypeScript under `packages/router`, ~97 ported tests.

1. Port the dispatch state machine: spawn, first-byte and total timeouts, kill,
   the temp-file pull handoff above 24,000 rendered units, the nonce-
   acknowledgement footer, the stderr error taxonomy. Port `list2cmdline` so the
   rendered-argv measurement is the same number on the same input.
2. Resolve `copilot.cmd` to its target and spawn that; never `shell: true`.
   Import `checks.isArgvTooLarge` (D174).
3. Port the seat catalog WRITER, which requires the empirical probe (D186).
4. Port `seat_cost` on `node:sqlite`, readOnly / `mode=ro`; WAL is read,
   `immutable` is not used.
5. Live probe on the seat: one verification prompt over the handoff threshold,
   facts planted head, middle and tail, the ack validated and stripped.
   Recorded as evidence.
6. Measure this session's seat cost through the ported module.
7. Lift `route`'s refusal of the `copilot-cli` branch, which names session 30.

Not releasable: this is a port session; it publishes no package.

### Session 31 — The session lifecycle

**Releasable: no.**

Session 31 of 36 — The session lifecycle.

Port `ai_router/gates.py` (421), `ai_router/session.py` (1,386),
`ai_router/progress.py` (1,050) and `ai_router/modules.py` (246) to
TypeScript under `packages/router/src/`. 3,103 Python lines; est. 138 TS
tests. The largest single session left, and the one that finishes the
record's judgment half.

Order, per the session plan:

1. `gates` first, whole: the five gates (verification clean, working tree
   clean, pushed to remote, test run fresh, verdict vocabulary), the
   `GateResult` row shape, and `run_gates`. Run the parity control on
   `session close --dry-run` for every built corpus shape before anything
   else is ported — a gate that differs by one row is this set's worst
   outcome and this is the cheapest place to see it.
2. `session`'s remaining subcommands: `plan`, `close` (including
   `--dry-run` and `--force`), `cancel`, `restore`, `migrate`. The
   refusals in `cli/session.ts` come out together.
3. `progress` whole: the legacy normalization and v2→v3 synthesis, the
   plan-derived session list, `build_task_rows`, `verification_cap`,
   `build_verification_view`, `build_projection`, and the `progress` /
   `progress --json` command line.
4. `modules`: the manifest reader, `parse_entries`, `create`, and the
   command line — reconciled against the `Router` contract rather than
   inheriting a shape nothing ever ran (D162/D152).
5. `identity.resolveSessionOrchestratorIdentity` lands here as a wrapper
   over `resolveOrchestratorIdentity` (D164) — it reads a repository
   rather than a block, through `progress`, which is why it waited.
6. Parity control green on `sessions.json`, the activity log, the
   decisions log, the project work plan and the projection JSON, plus the
   `close --dry-run`, `cancel`, `restore`, `progress`, `progress --json`
   and `modules` verbs the control's table adds in this session.
7. Measure this session's seat cost and record it.
8. Affected tests as preverify; cross-provider verification; the whole
   suite recorded as the `final-full` run of record; close-out.

No Python behaviour changes. Where the port finds a Python defect it is
recorded as a decision and fixed on the Python side first, in its own
commit, so the control compares two routers with the same intended
behaviour. Not releasable: no package is published from this session.

### Session 32 — Verification support — agency, verifyjob, the approved plan

**Releasable: no.**

Session 32 of 36 — Verification support: agency, verifyjob, the approved plan.

Port four Python modules to TypeScript under `packages/router/src`:

- `agency` (921 lines) — the verifier's read surface and its recorded write
  decisions, including the `--available-tools` restriction on the seat.
- `approved_plan` (590) and `plan_review` (812) — the hashed immutable plan
  and its amendments, the step-execution record. The hash covers every field
  but `amendments`; a step without an evidence contract cannot be written; a
  plan over seven steps cannot be written. The schema refuses, never a
  reviewer.
- `verifyjob` (782) — the verification job contract.

Three things are owed to this session specifically:

1. Register `progress`'s `ApprovedPlanReader` seam (D198). Until it does, a
   repository with an approved plan gets `tasksRefused` where the task rows
   should be.
2. Pair the `approved_plan` parity case with a `progress --json` case on a
   corpus shape that HAS a plan — the only thing that proves both routers
   fold the steps the same way.
3. Address the `VERIFIED` look-alike question (D168): if a boundary is
   wanted it goes into Python first and crosses with a case that feeds a
   look-alike to both routers.

Parity control green on `approved-plan.json`, `step-execution.jsonl`, and
the agency log. Behaviour does not change; TS renders, Python decides.

Not releasable: this session publishes no package.

### Session 33 — The verification loop

**Releasable: no.**

Session 33 of 36 — the verification loop.

Port ai_router/verify.py (2,537 lines, 57 tests) to TypeScript as the
extraction it never got: rounds, bundle, disputes and adjudication,
reanchor, and the loop each become a file, and no file exceeds 800 lines.
Behavior does not change.

1. Port by seam, running the parity corpus after each: round one, the
   fix-delta round, the round cap, the dispute ladder, adjudication,
   reanchor and its refusals, the severity-gated stop.
2. Prompts and templates copied byte-for-byte; the verdict parser and the
   prompt stay pinned by the same round-trip test that pins them today.
3. Build the three unbuilt corpus shapes (disputed, at-cap, moved-machine)
   and cache a built shape across the cases that name it, per D169/D176.
4. Discharge what is owed to this session: verdict's parity case, the
   round-append case and the completion_tree comparison (D163, D177);
   D168's look-alike case; differential writer tests for
   step-execution.jsonl and the agency record; D152's VerifyVerbs option
   names (verify dispute takes --finding).
5. Correct two inaccurate sentences left standing by session 32: the
   agency-comparison claim in docs/ts-port-parity-control.md and the
   interpreter-guard comment in test/verificationSupport.test.ts.
6. Measure this session's seat cost and record it.
7. Affected tests as preverify; cross-provider verification; the full
   suite as the final-full run of record; close out.

Not releasable — this session publishes no package.

### Session 34 — Bootstrap, packaging, and the `dabbler` command on the PATH

**Releasable: no.**

Session 34 of 36 — Bootstrap, packaging, and the `dabbler` command on the PATH.

Port the last two infrastructure modules to TypeScript and make the router
installable without Python.

1. Port `ai_router/bootstrap.py` (1,146 lines) to the TypeScript router.
   The managed `AGENTS.md` fence is regenerated with `dabbler <verb>` in
   place of `python -m ai_router.<module>`; the pre-commit hook references
   the shim rather than an interpreter path. The `.gitignore` rewrite and
   the user-scope `DABBLER_TRANSPORT` persistence are kept exactly — they
   are documented traps, not bugs to fix here.
2. Port `ai_router/packaging.py` (743 lines). The feed credential resolves
   at spawn into one argv element and is placed in no environment, as today.
3. Register both verbs in the verb table and the `dabbler` CLI dispatch.
4. Ship the `dabbler` binary from the router package (`bin`), and have the
   VS Code extension prepend a shim directory to the integrated terminal's
   PATH through `EnvironmentVariableCollection`, running the CLI on the
   extension host's own Node (`ELECTRON_RUN_AS_NODE`).
5. Extend the parity control with the cases these two verbs can reach.
6. Prove zero-install delivery on a scratch repository with no `.venv` and
   no Python on PATH: `dabbler session start` registers a session. Record
   the result as evidence.
7. Measure and record this session's seat cost.

Not releasable: this session ships no package to the feed.

### Session 35 — The six-step workflow ported, the run core retired

**Releasable: no.**

Session 35 of 36 — the six-step workflow ported, the run core retired.

Port to TypeScript, behaviour unchanged (D129's inventory, which supersedes
the session plan's prose on two modules):

- workflow (1,363 lines, test_workflow 55)
- fixloop (563, test_fixloop 18) — workflow imports it; NOT run core
- solution (351, test_solution 16)
- testphase (345, test_testphase 10) — workflow imports it; NOT run core
- stepreview (284, test_stepreview 15)
- contractdoc (196, test_contractdoc 13)

Total 3,102 lines, 127 tests. Parity on the workflow event log and the
Solution Explorer projection.

Delete with their tests, verbs and doc references (D88/D130):

- runcli (1,497), runcore (811), runproject (530) — 2,838 lines
- test_runcore_contracts, _fast, _verified, _recovery, _independence (88)
- the run, report and run-core status verbs; dabbler status reads the
  lifecycle's record

facts is NOT deleted: it is ported and verify depends on it (D210).

Then: measure seat cost, affected tests as preverify, cross-provider
verification, full suite as the run of record, close.

### Session 36 — Cutover — the extension calls in-process, and Python leaves

**Releasable: yes.**

# Session 36 of 36 — Cutover: the extension calls in-process, and Python leaves

Releasable. This is the port's last session; it publishes extension 2.0.0 and
`dabbler-ai-router` 2.0.0.

1. **`InProcessRouter` replaces `PythonSpawnRouter`.** The extension's
   `router/host.ts` returns an implementation that satisfies the `Router`
   contract by calling the ported TypeScript modules directly. Delete
   `pythonSpawnRouter.ts`, `pythonInterpreter.ts`, `installAiRouter.ts`, the
   venv creation in `bootstrapProject.ts`, and the projection's Python poll —
   the tree reads the projection through a function call. `RouterCommands`
   answers null where an in-process router has no line to pre-type, and the
   two operator-driven verbs (`session start`, `session close`) get the UX
   decision `host.ts` says is owed to this session.

2. **`frameworkVersion` on session and round rows.** The set's one record
   change: both schemas bump, both writers stamp it, and the ledger carries
   which framework version produced a row.

3. **The parity control's final run, recorded before anything is deleted.**
   Every verb, every corpus shape, with Python still present. Then
   `ai_router/`, `tests/`, `pyproject.toml`, `pytest.ini`, the Python CI job,
   the `python` suite in `dabbler.yaml`, and the parity control itself are
   deleted — it has nothing left to compare.

4. **One artifact in the docs.** `README.md`, `MIGRATION-FROM-V1.md`,
   `docs/quick-start.md` and the `AGENTS.md` managed fence stop naming two
   routers. The sweep covers strings the router PRINTS, not only the docs the
   plan names: `REFRESH_COMMAND`, `session start`'s next-step hint, the
   selector's recipe, `solution check`'s closing line, `contractdoc`'s
   regenerate line. This repository's own `AGENTS.md`/`CLAUDE.md`/`GEMINI.md`
   are refreshed by re-running `bootstrap` here.

5. **The small settlements this session owns.** `packaging.ts`'s `recordedAt`
   takes Python's microsecond rule (D223); `ledger` and `approved-plan` are
   decided as verbs or dropped from the table; `status`/`progress` is settled.

6. Seat cost measured and recorded; affected tests as preverify;
   cross-provider verification; the full suite as the `final-full` run of
   record; commit, push once, package both artifacts, close via the gate.

**The acceptance test of the whole set:** the TypeScript router verifies,
records and closes this session, with no Python in the tree.

### Session 37 — The extension surveyed against the principles

**Releasable: no.**

Session 37 of 50 — The extension surveyed against the principles.

Walk the whole VS Code extension (24 files, 4,029 lines, 123 tests) against
the operator's eight DX principles of 2026-08-30, and produce a finite
findings table that sessions 41, 42 and 47 implement against.

What this session does:

1. Inventory every contributed command, view, menu, welcome state and
   walkthrough from the extension manifest, and every operator-facing
   string in the source.
2. Evaluate four journeys — open an existing project, create a project,
   watch a session run, navigate to a related repository — in their empty,
   loading, success and error states, against each of the eight principles.
3. Write the survey to docs/extension-dx-survey.md: one row per finding
   with file, principle, severity, reproduction, owning session, and an
   explicit reason for anything deferred.
4. Fix only what needs no design decision:
   - the eight status icons in media/{light,dark}/ declare width/height of
     "16mm" (~60 CSS px) against a 16-unit viewBox, in a 16 px tree row —
     the probable cause of csv-model feedback item 1;
   - two provider file headers still name `python -m ai_router.workflow` as
     the projection's writer, which has been TypeScript since the cutover.
5. Amend the plan for sessions 41, 42 and 47 with what the survey found.

This session is a survey. It does not refactor the extension, and it does
not implement any finding that needs a design decision — those are filed
with an owning session and left.

Not releasable: it publishes nothing.

### Session 38 — The projection stops withholding the plan

**Releasable: no.**

Session 38 of 50 — The projection stops withholding the plan.

`progress.ts` consults `session-plan.md` only when the ledger is absent, so
once `sessions.json` exists the plan is never read again. csv-model closed
session 2 of a nine-session plan and every indicator it has said the project
was finished. The ledger does grow to the plan at the next `session start`,
so the framework is right — but nothing surfaces that, and the reassurance
lives in a source comment.

What this session does:

1. Read the plan's `### Session <N>:` headings on every projection, not only
   when the ledger is missing, using the exact parser `session start`
   already uses. A second heading interpretation would be one rule stated
   twice.
2. Project a session the plan declares and the ledger has not reached as a
   distinct `planned` state — never `not-started`, which already means
   "registered but not begun".
3. Never report a repository complete while its plan declares sessions the
   ledger has not reached.
4. Specify reconciliation rather than assume it: duplicate numbers, gaps,
   renamed headings, a plan shorter than the ledger, and malformed headings
   each get a defined projection, and "which session registers next" is
   derived under those cases rather than assuming a contiguous plan.
5. Have `session close` print what comes next — how many planned sessions
   remain and which registers on the next `session start`.
6. Render `planned` rows in the Work Explorer from the projection alone, so
   the extension gains no new reader.

Tests: one per behaviour, in the router suite, plus the extension's own
rendering test for the new row state.

Not releasable: it publishes nothing.

### Session 39 — Verification stops lying, and an unanswered gap stops the close

**Releasable: no.**

Session 39 of 50 — Verification stops lying, and an unanswered gap stops
the close.

`checkTestRunFresh` returns `[true, ""]` when no declared suite is
`expensive`. csv-model closed session 1 at a clean 5/5 with nothing
runnable, and would close the session that writes its entire model the
same way. Relabelling PASS as SKIP fixes the label and not the defect,
which is what both reviewers of this plan said about the first draft.

What this session does:

1. `checkTestRunFresh` reports SKIP (no suite declared) and never PASS. A
   gate that cannot see its own precondition must not report success.
2. An owed-decision record under the run ledger, machine-written: what is
   missing, which file it belongs in, what the framework determined on its
   own, the options with their consequences, a recommendation with
   confidence, and the default if nobody answers. Stable id, severity, and
   an open/answered/superseded state that survives across sessions.
3. An owed decision in the verification-reduction class refuses the CLOSE.
   Work continues and no engine is held open; the session simply cannot
   record itself verified while the thing that would have verified it is
   undeclared. Every other class proceeds on its stated default with the
   wait recorded.
4. Three named consumers, so this is a mechanism and not a subsystem:
   testing.suites at the first session that writes code, the remote
   question at setup (session 41), and the ours/producer assertion
   (session 44).
5. The operator answers once and the framework writes the file.
6. A `none-selected` evidence outcome, recorded through
   `test-evidence record` and never written by `dabbler affected`, which is
   a query. The row binds to the selector's own invocation so it cannot be
   hand-authored.
7. The malformed-suite message names dabbler.yaml, the file the operator
   edits, rather than router-config.yaml. `--help` is accepted after a
   subcommand on every verb.
8. Declare the extension as a suite in dabbler.yaml (D242, from session
   37): `tools/` is covered by nothing today, so `dabbler affected` selects
   zero tests for an extension-only change and a session closes green
   having run nothing. This must land before session 41, because 41, 42, 43
   and 47 are all extension-heavy.

Not releasable: it publishes nothing.

### Session 40 — Task rows — a structured declaration, a framework-owned state machine

**Releasable: no.**

Session 40 of 50 — Task rows, rendered from the steps that already exist.

**This session amends its own plan, on the record, before doing the work.**
D240 (session 37) found the plan's premise half wrong, and reading both
mechanisms confirms it.

What is actually true:

- `dabbler session start` ALREADY seeds a session's steps. It parses the
  numbered step list under the session's heading in `session-plan.md` and
  writes one `plan-step` row per step into `activity-log.json`, carrying
  `stepNumber`, a stable `stepKey`, the description, and a status from
  `pending | in-progress | complete | blocked`. `dabbler session log --step
  <key> --status <s>` moves them. Every session in this block has been
  ticking those rows.
- `progress.buildTaskRows` folds a DIFFERENT artifact:
  `.dabbler/runs/s<N>/approved-plan.json` against `step-execution.jsonl`.
  Neither is written by anything in the lifecycle, so the fold returns an
  empty list at its first line and no session has ever rendered a task.

Two mechanisms, one purpose, and the tree reads the one nobody writes.

So the plan's step list — give the task file a schema, have `declare` write
an approved plan from it, add a `session step --done` verb — was designed
against the belief that a session's steps did not exist in machine-readable
form. They do, they come from the plan, and they already have a transition
verb that journals. Building a second declaration grammar beside a working
one is precisely what "one implementation of any rule" exists to prevent.

What this session does instead:

1. Amend session 40 in `session-plan.md` on the record, with the evidence.
2. `buildTaskRows` folds the seeded `plan-step` rows: position from
   `stepNumber`, stable id from `stepKey`, intent from the description, and
   state from the status.
3. The framework owns the bookends rather than asking anyone to remember
   them: step 1 opens at `session declare`, and the last step closes when
   the run of record is recorded. The middle transitions stay `session log`,
   which already exists, already refuses an unknown step, and already
   journals — which is the explicit, framework-validated transition both
   reviewers of this block's plan asked for.
4. `approved-plan.json` keeps its own job — the file envelope, the risk
   flags, the hash and the amendment ledger that verification scope reads —
   and stops being the tree's source. It is a public contract surface
   (`Router.approvedPlan`, `planReview`) and is not touched.
5. Task rows render Not Started / In Progress / Done with the operator's
   icons, and the session tooltip's `N/M tasks done` becomes true.

Not releasable: it publishes nothing.

### Session 41 — Setup owns the runway

**Releasable: no.**

Session 41 of 50 — Setup owns the runway.

Both ends of the lifecycle currently finish by handing the operator a
terminal command. `bootstrap` prints "commit what this just wrote" about
files it wrote itself, knowing exactly why session 1 is refused while they
sit uncommitted. The close prints `git push --set-upstream <remote> main`
for a remote that does not exist and that the framework neither created nor
offered to create. csv-model's item 2 is both of those, and principle (e)
is the rule they break: the operator is never asked to run a command the
framework can run.

What this session does:

1. `Dabbler: Set Up New Project` owns the whole runway — it creates the
   folder when VS Code has no suitable one, runs `git init`, and commits
   its own scaffold.
2. The remote question is asked once, at setup, through session 39's
   owed-decision mechanism: attach an existing remote URL, or stay local.
   Hosted remote creation is deferred — authentication, host, organisation,
   name, visibility and collision handling are a provider contract this
   session does not have.
3. "Stay local" becomes durable repository state rather than a per-run
   default, and `pushed_to_remote` reads it instead of printing a command
   that cannot work.
4. A `contributes.walkthroughs` entry and a `file/newFile` contribution:
   as close to File > New > Dabbler Project as the VS Code API allows. The
   native File > New submenu is not extensible, and recording that stops a
   later session rediscovering it.
5. The three findings session 37's survey assigned here:
   - F1, `bootstrapProject.ts`: setup ends with "Open a terminal and run
     `dabbler session start`".
   - F2, `extension.ts`: the first-run offer claims setup creates a .venv
     and installs the router. It has done neither since the cutover, and it
     is the first sentence a new operator reads. A correctness fix, not
     copy.
   - F3, `sessionTerminalCommands.ts`: Start and Close are pre-typed into a
     terminal rather than run. Start carries a decision and the keystroke is
     not it; Close carries no decision at all.

Both suites are declared now, so this session owes a run of record for each.

Not releasable: it publishes nothing.

### Session 42 — The panes say what they are, and the Solution Explorer lights up

**Releasable: no.**

Session 42 of 50 — The panes say what they are, and the Solution Explorer
lights up.

Today a container called "AI Work Explorer" holds a view of the same name
beside one called "Solution Explorer", which reads as a bug. And the
Solution Explorer is empty in every new project with nothing to explain
why: session 37's survey found no `viewsWelcome` on either view, which is
csv-model's item 4.

The RACI marks that row a live defect on the grounds that the projection
has had no writer since the Python deletion. That is not the case --
`writeProjection` is TypeScript and six sites call it. The tree is empty
for three cheaper reasons, and this session addresses all three.

What this session does:

1. The container becomes "AI Orchestration"; the views become "Solution
   Explorer" and "Work Explorer".
2. `viewsWelcome` on both views: a sentence on what the view will show once
   there is something to show, and a button that scaffolds it.
3. `bootstrap` scaffolds a `solution.yaml` for the repository it is setting
   up -- one component, named for the repository -- and writes the first
   projection, so the view has content from the first minute rather than
   after a verb nobody knew to run.
4. The two findings session 37's survey assigned here:
   - F5: neither view has an empty state.
   - F9: a projection failure reaches the operator as `projection failed:
     <raw error>`, which says what broke and never what to do.

Not releasable: it publishes nothing.

### Session 43 — Liveness, and one place the operator looks

**Releasable: no.**

Session 43 of 50 — Liveness, and one place the operator looks.

The operator supervises several projects at once and is away from any one
of them for hours. Nothing today says whether a session is working,
stalled, or waiting. And after sessions 38, 39 and 40 there are three new
things to look at -- planned sessions, owed decisions, task rows -- in
three places, which is not an improvement.

What this session does:

1. The framework stamps `lastActivityAt` on every state write and every
   verification round, and the projection derives `possibly stalled` from
   it against a declared threshold. The agent never writes either: an
   engine that reports its own liveness reports it right up until it
   cannot.
2. The heartbeat proves the process is alive, not that the thinking is
   useful. The row says which and never implies the other.
3. One attention view in the Work Explorer, gathering what is already
   computed: what is in flight and how long since it moved, what it is
   waiting on, owed decisions with their defaults and states, and any
   session that stopped at the round cap. Nothing new is derived.
4. The findings session 37's survey assigned here:
   - F10: `troubleshoot.ts` composes "a line for the operator to run by
     hand" instead of running it and showing the result.
   - F11: a 30-second `setInterval` is the only thing advancing state
     between file events, and nothing says whether a session is alive.
   - F12: there are ZERO `withProgress` call sites. Verification rounds run
     for minutes and the UI is indistinguishable from hung.
   - F13: the extension contributes no configuration at all, so the stall
     threshold has nowhere to live. This session establishes one.

Not releasable: it publishes nothing.

### Session 44 — `solution-dependencies.json` — the edge, never the pin

**Releasable: no.**

Session 44 of 50 — `solution-dependencies.json`: the edge, never the pin.

A `.csproj` saying it needs `Dabbler.Csv.Model >= 1.0.0` is authoritative.
What no build file can say is WHICH REPOSITORY PRODUCES IT. That single
missing fact is this file's entire content, and it is why the
cross-repository record can live distributed -- one edge-set per repository,
in git -- rather than in a superproject nobody has.

What this session does:

1. A tracked, versioned-schema file at each repository root declaring what
   this repository CONSUMES from its own solution: package id, kind, the
   producing repository, and how it resolves. No versions -- the pin lives
   in the .csproj or the POM and is never copied. No `produces` block --
   that is dabbler.yaml's `packaging`, and restating it would fork it.
2. Repository identity settled here: a stable id plus an optional remote URL
   and an optional relative checkout path, with defined behaviour when a
   sibling is absent, moved, offline, or cloned twice. A missing sibling is
   a reported state, never an error that stops work.
3. The "this package is ours" assertion is supplied once through session
   39's owed-decision mechanism and validated thereafter.
4. Direct dependencies read from .csproj and pom.xml as XML -- manifest
   reading, not building, which keeps this inside the declare-and-check
   line. The parser FAILS LOUDLY rather than guessing: a version or id that
   resolves through an MSBuild property, Directory.Build.props or Maven
   dependency management is reported as "cannot determine", never as drift.
   A false drift report is worse than no report.
5. Four reconciliations, reported and never silently repaired:
   referenced-but-not-declared (an edge nobody knows about -- the dangerous
   one); declared-but-not-referenced; two repositories pinning different
   versions of one package; and an unsanctioned source reference crossing a
   repository boundary.

Not releasable: it publishes nothing.

### Session 45 — Resolution modes, inside the declare-and-check line

**Releasable: no.**

Affected; verify; full suite as final-full; close

### Session 46 — Packaging declared for the ecosystem it is

**Releasable: no.**

Affected; verify; full suite as final-full; close

### Session 47 — The Solution Explorer goes cross-repo

**Releasable: no.**

Affected; verify; full suite as final-full; close

### Session 48 — The generated workspace

**Releasable: no.**

Affected; verify; full suite as final-full; close

### Session 49 — The thing becomes installable

**Releasable: yes.**

Affected; verify; full suite as final-full; packaging; close

### Session 50 — The field trial, and the exercise reported back

**Releasable: no.**

Affected; verify; full suite as final-full; close

### Session 51 — What the field trial found, and nothing else

**Releasable: no.**

Affected; verify; full suite as final-full; close

### Session 52 — The startup experience, walked before it ships

**Releasable: no.**

Affected; verify; full suite as final-full; close

### Session 53 — The Work Explorer reads at a glance, and session 1 asks

**Releasable: no.**

Session 53: the Work Explorer reads at a glance, and session 1 asks.
1. Work Explorer: sessions grouped under status buckets (In Progress, Not Started ascending; Complete, Cancelled descending; empty buckets omitted; counts in the description slot; In Progress expanded, others collapsed; finished rows carry a compact close date). Supersedes D104.
2. Closed sessions that stopped at the cap move from the attention rows into a collapsed Information bucket; the in-flight case stays at the top.
3. Bootstrap templates, the bootstrap hand-off line and the extension walkthrough tell session 1 to ask the operator for the plan when it is not in the repository, instead of "Neither waits on anyone".
4. solution.yaml for this repository as a one-component solution.
5. Tests for the above; extension bumped to 2.2.0; decision recorded superseding D104.

### Session 54 — The router suite stops taxing the host

**Releasable: no.**

Cap vitest workers for packages/router (vitest.config.ts: small fixed local pool, measured at 2 and 4 against the 86 s baseline, one worker in CI); make config.test.ts hermetic against DABBLER_TRANSPORT (clear in beforeEach, restore after); affected, verify, final-full, close.

### Session 55 — The task rows move themselves

**Releasable: no.**

Task rows derived from the lifecycle's own records (Register, Declare, Work, Verify, Run of record, Close); test-evidence record stamps the session; seedSessionPlan/logStep/advanceStepsAtDeclare/closeLastStep/session log deleted; docs updated; extension 2.3.0 built and installed.

### Session 56 — The driver's contract — the schemas and the report verb

**Releasable: no.**

Session 56: the driver's contract. Four schemas under packages/router/schemas/ (driver-instruction, driver-report, driver-work-plan, driver-disposition), generated types for each, a driver.ts module owning .dabbler/runs/s<N>/driver/ (paths, validated readers that refuse a row the schema rejects, atomic writers), and `dabbler session report` as the engine's one verb that shapes and validates a report into that ledger. Docs: the schema reference gains the driver ledger; the verb table stops naming the deleted `session log`. Six tests. Not releasable.

### Session 57 — `dabbler session drive` — the framework runs the session

**Releasable: no.**

Session 57 of 61: `dabbler session drive` -- the framework runs the session.

1. The loop, as a router verb (`src/drive.ts`, `dabbler session drive`): resolve
   and register the session (the rule `session start` applies); ask the engine
   for a work plan against `driver-work-plan` and declare from it; issue each
   step, invoke the engine, validate the report's substance (seq, step, every
   listed file exists, the listed files match what the tree changed since the
   previous accepted step, the step's own checks pass) and accept or issue a
   `rejection` with the reasons, three times at most; then `affected` and the
   pre-verify evidence, run and recorded by the framework; then `verify`;
   blocking findings go back as a `rejection` carrying the findings, the
   `driver-disposition` is validated and held against the round, fixes re-enter
   the loop and rejected findings become disputes; then the run of record;
   commit and push once; close.
2. The work plan and the dispositions travel through the one engine verb:
   `dabbler session report --seq N --answer-file <path>` validates the engine's
   JSON against the schema the outstanding instruction names, stamps the
   framework's fields, and copies it into the ledger.
3. Engine-agnostic: one interface (`invoke(invocation)`), shipped with a command
   adapter (an argv spawned per invocation with no shell) and tested with a
   scripted engine, without a model and without a seat.
4. Bounded: `driver.max_invocations` in `dabbler.yaml` (default 24) stops the
   loop and closes nothing; the run's state (`driver/run.json`) records why.
5. Affected; verify; full suite as `final-full`; close.

### Session 58 — The engine adapter — Claude Code, Copilot, Codex; stream; interrupt

**Releasable: no.**

Session 58 of 61: The engine adapter -- Claude Code, Copilot, Codex; stream; interrupt.

1. Spawn without shattering: one spawn helper in `checks.ts` that prefers an
   `.exe` through `resolveProgram` and spawns it with no shell, and gives a
   `.cmd` shim the shell with every argument quoted; the seat transport and
   the engine adapters both go through it, so the router has one answer.
2. Three argv shapes, one per engine, in `src/engines.ts`, measured against the
   CLIs rather than assumed: Claude Code (`-p --model
   --dangerously-skip-permissions --output-format stream-json --verbose`,
   `--continue` after the first invocation), Copilot CLI (`-p --model
   --allow-all-tools --allow-all-paths --no-ask-user`, `--continue`; the model
   required as it is at `session start`), Codex (`exec --json -m
   --dangerously-bypass-approvals-and-sandbox <prompt>`, `exec resume --last`
   after the first). The prompt is one sentence; the instruction travels by
   file. `--engine-argv` becomes optional: given, it overrides; absent, the
   engine's built-in argv runs, and an engine with none is refused by name.
3. `driver.engine_output: stream | quiet` in `dabbler.yaml` and `--show-engine
   stream|quiet` on `drive`: `stream` renders the engine's live output
   (Claude's stream-json as thinking / tool / text / result lines with only the
   `init` system event; Copilot's own lines; Codex's JSONL items); `quiet`
   shows nothing. The engine's argv and the transcript are identical either
   way.
4. Interrupt, defined once: `dabbler session interrupt --reason "<text>"`
   writes a request into the driver's ledger; the driver ends the running
   invocation, records it on the transcript as interrupted with the reason,
   and re-invokes the engine with `--continue` and a `kind: interrupt`
   instruction carrying the reason and the answer still owed. Claude Code's
   single-process variant is measured and the result recorded.
5. Seat cost per step: every invocation is reported against
   `driver.max_invocations` as it is spent.
6. Affected; verify; full suite as `final-full`; close.

### Session 59 — Start is the launch, and the developer's guide

**Releasable: no.**

Session 59 of 61: Start is the launch, and the developer's guide.

1. Start Session launches `session drive`. The extension runs the bundled
   router (`dabbler.cjs`) on the editor's own Node as a child process of the
   extension host, with the chosen engine, provider and model, standing at
   the repository root, and everything the driver prints lands live in an
   Output channel "Dabbler: Engine". Not inside the in-process router: it
   stands in one directory at a time, serialises verbs and buffers a verb's
   output until it returns, and a drive is one verb that lasts the session --
   in-process it would queue Stop behind itself. One drive per repository at
   a time; a Copilot seat is asked for its model before anything is launched.
2. Stop and Send are `session interrupt`, as status bar buttons shown while a
   drive runs. Send asks for the text and interrupts with it; the driver
   re-invokes the engine with the reason. Stop asks for a reason and
   interrupts with `--stop`: the driver ends the invocation and halts the
   loop, recording `interrupted` on `run.json` so the task rows show it, and
   the same Start resumes from the phase reached. `--stop` is new on the verb,
   on the in-process contract and among `driver-run`'s stop kinds; a stop
   request that arrives between invocations is honoured at the next boundary
   rather than discarded.
3. The copy-prompt commands retire -- Start the next session, Run Prompt,
   Send Back, Respecify, the repository row's left-click clipboard half and
   the Copy Prompt submenu: the framework sends, so nobody pastes.
4. `docs/driving-a-session.md`, the developer's guide: what happens when
   Start is pressed, what is shown and what `quiet` hides, how to send an
   instruction and how to stop, what a rejection is and what the engine does
   with it, what each step costs on a seat, what a budget stop looks like and
   what to do; linked from README and quick-start. Every command
   copy-pasteable; no decision ID without saying what it is.
5. Walked: the `.vsix` built and installed; a session driven on a scratch
   repository with Haiku on Claude Code through the same command line the
   extension launches, interrupted mid-step with a sentence and watched
   continuing, then stopped; recorded as evidence, with the UI press stated
   for what it is.
6. Affected; verify; full suite as `final-full` for both suites; close.

### Session 60 — The engine channel reads at a glance

**Releasable: no.**

Session 60 makes the engine channel read at a glance. The driver's own lines take the word `dabbler` as their prefix in place of `drive` -- written in one place, the `log` method in `packages/router/src/drive.ts`, and its `drive:` diagnostics with it, so the framework speaks in one word and the engine stays under its `│` glyph. The extension then creates the "Dabbler: Engine" output channel with a `dabbler-drive` language id and contributes that language and a TextMate grammar under `syntaxes/`, colouring each line class through standard scopes: the clock and the `key=` names dimmed as comment, event names as keyword, refusals and stops and `stderr:`/`error:` in the theme's error colour, tool names and their arguments as function and string, and the engine's own `engine:` words left in the plain foreground as the brightest text in the block. Nothing is contributed under `colors`, so both theme kinds come free. The router keeps emitting plain text on the pipe -- one classifier, one owner, no ANSI for the extension's line reader to meet. `docs/driving-a-session.md` is re-cut from a fresh scratch-repository walk with Haiku so every example line carries the new prefix, its line-kind list names `engine:` for the engine's words where it now says `text`, and one paragraph says how the colours read; README and quick-start show no lines and do not change. The background band, a level filter and collapsing an engine block are deliberately not in this session -- each is a Pseudoterminal's to give, and the operator decides them after watching drives under the grammar. Extension 2.5.0, unpublished like the rest; this session publishes nothing.

### Session 61 — `dabbler session next` — the loop as a verb the engine calls

**Releasable: no.**

Session 61 turns the driven loop inside out. `dabbler session next` re-hosts the loop that lives in `packages/router/src/drive.ts` without rewriting it: each call judges the outstanding answer exactly as `runStep` does today -- schema, seq, step, the files against the baseline tree, the step's checks -- advances the session one move, and prints the next instruction on stdout as the same `driver-instruction` JSON the engine already answers with `session report`. `run.json` carries the phase, the rejection count and the engine's own conversation id between calls; a call after a stop clears it and resumes from the phase; a refusal comes back as `kind: rejection` with its reasons. The framework's long work -- a verification round, the complete suite, the close -- is never awaited inside a call: `next` starts it detached through a new `jobs.ts`, records the pid, the log and the status file on `run.json`, and returns a fifth instruction kind, `wait`, carrying `retry_after_seconds` and the log path, so the following call reports progress or the result. A `wait` is a tool call and not a sleep, which is what the engine-side classifier that killed the spike's foreground poll could not tolerate. `session drive` stays, as a thin loop over `next` with a headless engine for CI and unattended runs, and the framework stops resuming an engine by recency: Claude Code's `session_id` is read from the first invocation's `init` event and passed back as `--resume <id>`, Codex's thread id from `thread.started` in place of `resume --last`, with a test that a newer session in the same directory is not picked up. The decision to keep `drive` rather than retire it is recorded as a decision either way. `docs/driving-a-session.md` is re-cut for the pull -- what to type in your own CLI, what each `next` returns, what a `wait` means, how to interrupt from your own CLI, what to do when the framework says it stopped -- from a real walk, and the guide says which walk supplied its examples. No extension change; this session publishes nothing.

### Session 62 — The entry — one sentence in the CLI, and Dabbler's own terminal

**Releasable: no.**

Session 62 builds the entry to the pull. The managed body `dabbler bootstrap` writes stops typing out nine lifecycle steps and says the one thing an engine now needs -- call `dabbler session next` and do what it says until it says `done` -- keeping only the hard rules that are still the engine's (keys in the environment, the record is the machine's) and the engine tails; this repository's own `AGENTS.md`, `CLAUDE.md` and `GEMINI.md` are re-bootstrapped from it and the operator's superseded ground-rules block is kept as it stands. In the router, a driver stop is raised as an owed decision (*Run `next` again* / *Cancel the session*) and superseded when a later call resumes, so one kind of row serves every "waiting on you"; the progress projection carries each open decision's whole brief -- what the framework determined, every option with its consequence, the recommendation -- and the in-process contract gains `owed.answer`, so the Explorer can show a decision and settle it without a second read or a spawn. `clip` in `engines.ts` strips CSI and OSC sequences from engine-derived text before it truncates, which is the colour bleed the operator watched session 61 produce: a truncation that cut a colour's reset off while keeping its opener left every following line green. In the extension, Start Session stops launching a driver and opens a VS Code terminal at the repository root running the person's own CLI interactively, with the opening sentence in argv where that CLI takes one and shown to be typed where it does not; a separate Start Unattended Session keeps launching headless `session drive` (D252's other half), and Stop and Send survive only for a drive the extension itself launched. A *Dabbler* Pseudoterminal the extension owns shows the framework's background work and nothing else -- the phase lines as the run record moves, every background job's log passed through byte for byte so the test runners' own colours, checkmarks and spinner arrive whole, a working indicator while a job runs and a waiting one between calls, and the band behind the framework's own lines with the theme kind read from `window.activeColorTheme` and re-read on change. The terminal carries no engine chat, ever: under the pull the framework never sees it, and under headless `drive` the stream stays in the "Dabbler: Engine" channel. A framework stop or an owed decision is loud -- an attention row above the buckets with a themed icon and the whole brief in its tooltip, a toast offering the recommended option, *Other...* and *Later*, the activity-bar badge with the count, and a QuickPick whose items carry each option's consequence as `detail` -- and choosing calls `owed answer` in-process. The liveness row becomes the working/waiting indicator. It is walked from the installed extension on a scratch repository and recorded in `docs/driving-a-session.md`. Extension 2.6.0, unpublished; this session publishes nothing.

### Session 63 — The escape route — when the framework stops, it asks

**Releasable: no.**

Session 63 builds the escape route: when the framework stops, it says what kind of stop it is, whose it is to fix, and how. Stops become legible first -- `run.json` keeps a short stop history, a stop on the same step with the same reasons twice running is class `deadlock` said in the stop itself, and every refusal a judge rule produced cites that rule by name, so a person and a machine read the same account. The attended path is written once and only once: the guide's *When the framework stops* section grows the diagnosis protocol the staff's own engine follows when a person types help -- read the framework's own account first (`dabbler status`, `run.json`'s stop, the instruction's `reasons`, the transcripts) and never the scrollback; verify the claim against the code before acting on it; on THIS repository the engine may fix framework source in the tree and the fix rides in the session's verified diff, which is the 60/62 precedent and is said out loud because 62's engine did not know it could; on a consumer repository the framework is an installed package, so the engine reports `blocked` with the diagnosis and raises an owed item pointing at dabbler and the fix ships as a release; never `.dabbler/runs/`, never `sessions.json`, never a verdict, never a gate; and stopping costs nothing, because a session nobody calls `next` on simply waits. The managed `AGENTS.md` body points at that section in three lines and there is no skill, because a Claude-Code-only skill would be a second copy of the rule. `dabbler triage` is the one second opinion both modes call: it assembles the stop's artifacts -- the instruction, the report, the reasons, the rules they cite, `run.json`, the transcript tail -- and asks a provider that is NOT the working engine for a schema-validated `engine-error | framework-defect | plan-defect`, with the minimal amendment and one recommendation. An attended engine calls it when it is stuck; unattended `drive` climbs a ladder on a deadlock-class stop -- the second provider with one attempt and one schema retry, then the third provider, then the stop lands as an owed decision carrying the raw artifacts and no recommendation, because "the framework stopped and its advisers could not classify it" is an honest brief. No rung loops, every rung terminates at the human, and a gate-relaxing amendment is never applied on the framework's own authority: it arrives as an option on the owed decision and is recorded as a decision when a person chooses it. `session interrupt` queues against a run whose stop is set rather than refusing it, the resume drains it into the next instruction's `reasons` as `sent: <text>`, and the push relaunch stops clearing a request it has not read. `dabbler session plan amend` gives the framework the affordance session 62 lacked -- a machine-written amendment of a step's files or checks, with the reason and the approver on the record -- raised from a triage proposal or typed by the operator. And the readers of driver records accept unknown properties while the writers stay strict, so an installed extension survives a newer driver's fields instead of refusing every row for the length of a driver-changing session; "Execution record unreadable" is reserved for damage. Extension 2.7.0, unpublished; this session publishes nothing.

### Session 64 — The operator onboarding deck

**Releasable: no.**

Session 64 builds the operator onboarding deck: `docs/onboarding/dabbler-onboarding.pptx`, generated by a committed script so a later session rebuilds it when a screen changes instead of editing slides by hand. `pptxgenjs` joins the workspace root as a dev-dependency and nothing new lands under `packages/`. The screens are photographed, not drawn: `capture-screens.mjs` launches a real VS Code through the same `scripts/vscode-launch.js` seam the Playwright layer uses, and captures this repository's own Work Explorer -- the status buckets with their dimmed counts, In Progress open and the rest collapsed -- and the Solution Explorer over a four-repository CSV solution declared in a temporary workspace, which is the same picture the solution slides need. `capture-walk.mjs` does the other half on a scratch repository under C:\temp: Start on the Work Explorer picks the engine, opens the person's own CLI at the repository root and the Dabbler terminal beside it, and the shot is the two side by side -- the framework's `dabbler [time] event` lines and the test runners' own output in one, the chat in the other, the Explorer's rows moving -- never the Output-channel shape of 59-60; then the stop as the staff meet it, the toast carrying the recommended option and the attention row above the buckets. Several Starts are taken in one window on purpose, because that is the terminal placement session 62 repaired at the cap and closed unreviewed, and this walk is its review: `walk-notes.md` records what the walk saw and its verdict. Fourteen slides: what the extension is and how to install it, why the framework is in the room, the two Explorers annotated pane by pane, getting started on a Copilot seat, getting started on Claude Code or Codex with the three DABBLER_*_API_KEY variables set in the environment and never in a file, project setup through Set Up New Project and then sessions 1 and 2, driving a session, and when it stops; then the four-repository CSV solution -- csv-model, csv-deserializer, csv-persistence, csv-pipeline -- one slide each for its contract and what it depends on, one for the graph the Solution Explorer draws, and one for the day-to-day loop across the four. The operator's open question is answered AS DESIGNED, not as built: the four repositories are declared rather than written, because building four .NET repositories through the lifecycle is its own set and a deck of real screens of it would follow that work rather than precede it -- the Explorer screenshot is real over a declared solution, so no slide is a mockup of a screen that does not exist. Every command on a slide is copy-pasteable and no slide names a decision by its ID without saying what it is; `verify-deck.mjs` is this session's one test, and it is a script rather than a suite case because `docs/` maps to no declared suite by design: it opens the built deck, holds it to the build script's own slide manifest, checks every declared screenshot is embedded, and enforces those two readability rules over the extracted slide text. The deck is a committed artifact; this session publishes nothing.

### Session 65 — The half of the trial that needs a published router

**Releasable: no.**

The csv-model papercuts: the console windows that steal the cursor (windowsHide on every check spawn), the Dabbler terminal's staircased multi-line lines and its band and per-event highlighting, terminal placement as a setting defaulting to the editor area, a command to reopen the framework terminal, git's 'fatal:' carried into a land stop where the real cause is no remote, the 'affected' message that says no suite is declared when one is declared but not expensive, the heredoc warning missing from the managed body every project gets, the api-models.lock warning with no owner, and re-registering an in-flight session with a different engine. Also amends the session plan: 65 is this, 66 is the publish phase, and the publish trial moves to 67 of 67.

### Session 66 — The publish phase

**Releasable: no.**

A miscellaneous session, on the operator's call: the publish gap the csv-model trial found, the CI failure that has kept master red for weeks, the animated indicator the Dabbler terminal has never had, and the four spawn sites session 65 could not reach. CI first, because it is one line and it has been hiding a green router suite: the repository declares no line endings, every text file is stored LF, and core.autocrlf is true on windows-latest -- so a fresh clone writes CRLF, the generator renders LF, and all 31 generated modules compare unequal. Then publishing: a publish phase between land and close for a session declared releasable, a published_when_releasable close gate so a releasable session can never again close VERIFIED having shipped nothing, secret made optional for a feed that is a filesystem path, and the managed body's claim that the framework publishes made true. Then windowsHide on the git, facts, release and Copilot spawns. Then the spinner.

### Session 67 — The watcher, and the driver's blind spots

**Releasable: no.**

The watcher, and the driver's blind spots. Four of session 66's own findings, three of which share one root: the driver treating an exit code as opaque when the process it ran printed a specific, routable reason. First, two workers instead of four, on the operator's call after a 4-worker run of record made the host unusable and had to be killed -- 106 s wall / 352 s test time at four, 138 s / 262 s at two on the twenty-core host, so a third more wall clock buys a machine the operator can still type on; WORKERS_CI stays 1. Second, lastActivityAt reads the driver's own run record: measured mid-session 66, two hours in with eight steps accepted, it reported possiblyStalled with lastActivityAt frozen at registration, because it reads the ledger, the activity log and the verification rounds and never driver/run.json, driver/instruction.json or driver/report.json -- so every instruction issued, answered and accepted moved nothing it looks at, and it would have looked identical during the forty minutes the engine actually was stopped. Third, the watcher line: the rule that separates the two silences -- an instruction issued, no report answering it, and no tree change since it was issued, past the existing stalled_after_seconds threshold -- stated once in the router and rendered by the Dabbler terminal in its existing grammar as a warn-toned `watcher since=60s state=instruction-outstanding` line, a new case in lineTone rather than new rendering machinery, with the headless case carried on the driver's own log channel through the poll invoke already runs. Fourth, the driver reads verify's reason instead of only its exit code: it re-reads the refusal from the job log verify wrote it to, so a stale pre-verification precondition self-heals by setting the phase back to preverify (bounded, and recorded on the run) instead of re-running verify to the same point forever, and two genuinely different refusals no longer arrive inside one identical driver sentence, which is what made the deadlock classifier declare a deadlock between unrelated causes.

### Session 68 — The logic tree, harvested and held to the code

**Releasable: no.**

The logic tree, harvested and held to the code. This session receives the logic-tree harvest run beside the repository in C:/temp/dabbler-logic-harvest -- the framework's decision machine serialized into one model, annotated with actor, timeout and observed_by, and critiqued by gpt-5-6-sol and gemini-3-1-pro. First it reconciles all eighteen findings against the source before acting on any of them, because both models assert things about this codebase that are not true and a finding that does not reproduce is recorded as not reproducing rather than quietly dropped -- finding 15's claim that a stopped run has no Send channel is already one of those, session 63 built it. Then it fixes the machine, ranked by the harvest's own rule of silent-and-plausible above loud-and-severe: verification's three terminal states (a terminal row already standing, the cap reached with a clean round, the cap reached with disputes) are instructions to ADVANCE that reach the driver as one refusal and stop a correct session forever, so the driver asks the rounds ledger the two questions it already computes and routes to the run of record; the UNRESOLVED-at-cap branch stops sharing its exit code with a recorded blocking round, and the consumed disposition set is cleared so the dispositions-fix-preverify-verify cycle cannot run unbounded on a finding that cites no path; the budget stop stops embedding its own invocation count, which is why two budget stops never compared equal and the deadlock classifier could never fire on one; releasability gets ONE owner, because phasePublish reads the work plan while packaging and the close gate read the declaration and the two can disagree freely; and published_when_releasable stops accepting a refused or failed packaging row as proof that something shipped, moving into EVIDENCE_GATES so --force cannot skip the one question a releasable session exists to answer. Then the state session 66 walked into and 67 deliberately deferred: halted-being-repaired, a real state with real file changes and no reporting edge out, gets one -- `dabbler session rebaseline`, valid only while the run carries a stop, recording the paths and the reason and raising an accountability-signoff decision, with the driver's own refusal naming it. Then the second watcher rule, because the rule shipped in 67 is quiet whenever a job is running and so is blind in exactly the window a wedged verification round occupies. Finally the model itself is adopted as a SOURCE held to the code -- the driver machine only, stated as driver-only, with a control that fails when the driver takes an edge the model does not declare or takes one the model records as never exercised -- or it is deleted; a hand-maintained diagram of a state machine is worse than none, because it is trusted and wrong.

### Session 69 — The round cap stops being typeable, and the Solution Explorer goes multi-repository

**Releasable: no.**

Session 69 takes the verification round cap out of anyone's typing hands, and takes the Solution Explorer across repositories. `--max-rounds` loses its mid-session power: `session next` and `session drive` refuse it rather than silently ignoring it, the cap comes from `verification.settings.max_rounds`, and afterwards it moves only through `dabbler session plan amend --max-rounds`, which records the before, the after, the rounds already run, a reason and an approver. No gate reads that approver -- an engine writes it, and a gate that trusted it would make the authorisation forgeable, which is worse than absent. What the amendment buys is that the claim EXISTS, attributable and reviewable at the close, instead of a bare number appearing in run.json with no reason, which is what session 68's `--max-rounds 4` left behind. Then the Explorer stops rendering a producing repository as present-or-absent: the projection carries the declared remote and the declared path beside `root`, so a row is HERE, a known remote nobody has cloned, or undetermined -- and only the last needs a person. An absent row gains the four actions it had none of -- identify the remote, point at a local folder, clone the known remote, create a new local repository -- each one a router verb (`dabbler deps locate|clone|scaffold`) that writes `solution-dependencies.json`, because the extension must never author the declaration itself. The upstream direction arrives without a second declared one: a repository appears in the Explorer because it declares ITSELF a member of the solution, one home owned by the repository it describes, so both directions are derived and `usedBy` stays derived; and `deps scaffold` gives a multi-repository plan its shell repositories at planning time by writing exactly that self-declaration and nothing else.

### Session 70 — The half of the trial that needs a published router

**Releasable: no.**

Session 70 prepares the release the publication trial needs, and states plainly the one thing the plan's own precondition got wrong. The precondition assumed the artifacts were already published; they are not -- `dabbler-ai-router` has never been served by registry.npmjs.org, there is no `v2.x` or `vsix-v2.x` tag, and no `publication` decision has been raised, so items 3 and 4 of the plan (verify-install against the public registry, and the acceptance run from a clean profile) have nothing to verify yet. They cannot be done inside this session either: `dabbler release` refuses to tag a dirty tree, and a driven session's tree carries its own uncommitted steps until the land phase -- so the session that CHANGES the version can never be the session that tags it. That is the framework's own model (a session prepares a release; a tag push makes it) rather than a defect, and it is recorded here instead of being quietly worked around. So this session does the half that must happen before anything is tagged: the router stops carrying its own number and both halves declare 2.8.0, with the extension pinning the router at the same number and ONE rule deciding whether they agree -- asked by `dabbler release` before it tags, so a repository whose halves disagree cannot be tagged at all. 2.8.0 rather than the extension's current 2.7.0 because sessions 65 through 69 landed after 2.7.0 was set and nothing was ever published as 2.7.0, so no number is skipped in public. Then it writes the trial itself down before it is run -- criteria 1, 2 and 5 with the expected answers stated beforehand, which is what makes an acceptance run a test rather than a demonstration -- and gives every one of the nine `csv-model` feedback items a linked test, a recorded verification or a dated deferred issue with an owner, because the plan says in as many words that prose classification does not satisfy that criterion and today's table is prose. Finally it amends the plan with what it found, adding session 71 for the half that needs the registry: the operator answers the publication brief on the landed tree, the framework tags router-then-extension, CI publishes, and 71 verifies the install and performs the acceptance run. Not releasable: this repository declares no packaging block on purpose, and its two artifacts go out through their tag-driven pipelines.

### Session 71 — Green CI, because nothing can be published until it is

**Releasable: no.**

Session 71 makes `Test` green, which nothing can be published without: both release workflows are gated on a green run for the tagged commit, and there has not been one since session 66 -- twelve consecutive red pushes. It is one bug and the runner's own log carries both halves of it. `os.tmpdir()` hands the fixtures the 8.3 short form, `C:\Users\RUNNER~1\AppData\Local\Temp\...`, while `git rev-parse --show-toplevel` answers with the long one, `C:/Users/runneradmin/AppData/Local/Temp/...`; `gates.ts:sessionsRel` computes `relative(root, sessionsDir)` from those two unresolved spellings, so the sessions-relative prefix is nonsense, the bookkeeping exclusion never matches, and `docs/sessions/sessions.json` counts as the session's own work -- every test that declares a task list fails with *the working tree already carries 1 change(s)*. It is green here only because this machine's temp path has no short form, and it is NOT only a test defect: any repository reached through a path git spells differently -- a junction, a mapped drive, a short name, a case-different `--sessions-dir` -- decides containment wrongly in production too, and the same unresolved comparison decides an agent's read scope and a plan's file envelope. So the fix is one canonical spelling, stated once beside `repoRootFor` where git's own answer comes from, and asked by every comparison that decides something rather than only by the one that failed. It is proved without a runner: a junction whose real path differs from the path handed in reproduces the mismatch exactly (`relative()` answers `..\alias\docs\sessions`), so the repro is a test rather than a green CI run somebody has to take on trust, and a second control runs the suites that fail on the runner under a TEMP that is an alias. What this session cannot do is watch the real `Test` run before it closes: the framework pushes at its land phase and closes seconds later, and holding a session open for CI is the unscheduled proposal recorded in the plan. The push is watched after the close, and a still-red run is a new session rather than a claim made here.

### Session 72 — Green CI, part two — what the first fix did not reach

**Releasable: no.**

Session 72 finishes what 71 started: `Test` green, which is the precondition for publishing anything at all. 71's fix was real -- the `sessions.json` failures that made twelve consecutive runs red are gone from the runner's log -- and it was incomplete in four ways, all one family. First, `canonicalPath` gives up on a path that does not exist yet and falls back to the spelling it was handed, so a comparison between a canonical root and a not-yet-written file under it mismatches exactly as before; session 71's own new test caught that on the runner, which is the test doing its job, and the fix is to canonicalise the deepest ancestor that DOES exist and re-append the rest. Second, the suite borrows the machine's git identity: the runner has none, so a fixture's `git commit` fails with *please tell me who you are* and the driver's land phase stops -- a fixture that borrows ambient configuration passes for a reason it never stated, which is the same defect as a path spelled two ways. Third and fourth, `packaging.test` asserts the spelling it was handed and a `fixloop` traceback frame carries a short-form path. The through-line is that this machine is not the runner and the suite has been quietly assuming it is, so the session's second deliverable is the control that ends that: `aliased-temp-suite.mjs` takes the suites to run as arguments and reproduces BOTH runner conditions -- a temp directory spelled two ways, and no git identity anywhere in the environment -- so every one of these is reproducible here instead of only in a place that takes eight minutes to answer. Nothing is tagged in this session; what it owes is a green `Test` run for the commit it pushes, read after the close, and a still-red run is another session rather than a claim made here.

### Session 73 — Green CI, part three — the last two, and the tilde

**Releasable: no.**

Session 73 is the last of the CI work, and what it fixes is three named things rather than a class: session 72's run came back with two failures out of 1263, down from about fifty, and both are known. The first is a production defect that has nothing to do with the path comparisons of the last two sessions: `fixloop.ts`'s path-token character class admits no `~`, so a traceback frame naming `C:/Users/RUNNER~1/.../app.py` matches only the tail after the tilde, resolves to nothing and is dropped -- and every Windows 8.3 short name carries a tilde, so on such a machine a fix round's envelope silently loses the very file the failure points at. The second is `drive.test` asserting the spelling it was handed, exactly as `packaging.test` did: the transcript carries the argv the framework resolved and the test holds the short form. The third is not a failure but a lie about one -- `check:types` prints that all thirty-one generated modules match and then exits 1 on a libuv assertion at `process.exit()`, which turns a passing control into a failing step, so every script that exits by hand sets `process.exitCode` and lets the loop drain instead. Each is proved by a reproduction rather than by the next CI run: a tilde in a path in `fixloop`'s own test, the aliased-temp control for the transcript, and the scripts' own exit path run here. What the session owes at the end is a green `Test` for the commit it pushes, read after the close -- the trial cannot start until there is one, because both release workflows are gated on it.

### Session 74 — The extension is the distribution, and the number is 2.0.0

**Releasable: no.**

Session 74 makes the distribution match what the product actually is, on the operator's call of 2026-09-02. npm is retired: the extension bundles the router -- `esbuild.js` emits `dist/dabbler.cjs` beside `dist/extension.js` and the terminal shim points at it -- so the `dabbler` command that has driven every session since the port has always resolved to the installed VSIX and never to a registry. What npm bought was `npm i -g dabbler-ai-router` on a machine with no extension, which nothing in this repository does and nobody has asked for; in v1 the PyPI dependency was real, because a Python CLI had no other delivery route, and the port removed it. So `release.yml` is deleted rather than left dormant -- a workflow that fires on `v*` tags and publishes to a registry nobody publishes to is a trap, not an option held open -- `tagsFor` emits one tag instead of two, the router-before-extension ordering and its wait for npm go with it because there is no longer a half that can be missing, and the publication brief stops describing an npm half or promising `npm i -g`. The version becomes 2.0.0 for the same reason of honesty: the Marketplace serves 1.0.4 with twenty installs and nothing 2.x has ever been published anywhere, so shipping 2.8.0 would claim seven minor releases that never happened; 2.0.0 is greater than 1.0.4, which is all the Marketplace requires, and it says the one true thing about what changed. `--verify-install` keeps its property -- it asks what is actually served rather than trusting a job's status -- by asking the Marketplace instead of the registry. And every document that told a reader to install from npm says instead what is true: the CLI ships inside the extension. csv-model feedback item 5 was never a defect in the product; it was a wrong instruction, and it closes as one. Nothing is published here: this session prepares a release and the tag that makes it is the operator's, as is the `VSCE_PAT` this repository does not yet have.

### Session 76 — Performance patches — reaping, hidden windows, worker priority

**Releasable: no.**

Session 76 of 77: performance patches -- reaping, hidden windows, worker priority. Everything mechanical, nothing that touches the evidence flow. (1) What a session starts, a session ends: `checks.ts` keeps a registry of every child it spawns (declared checks, engines, the Copilot seat, the extension's driver) and the router's own end -- SIGINT, SIGTERM, SIGHUP, or a plain exit with a child still live -- ends every tracked tree; `terminateTree` learns to end a tree by pid so a job the driver started in an earlier process can be ended from a later one; the job runner ends its child's tree when it is itself signalled; the driver ends a live job when the run is abandoned (a Stop while the job runs, including `session interrupt --stop`) rather than leaving it to squat; `test-evidence run` spawns the suite through the same tracked, grouped, hidden path instead of a blocking shell spawnSync; and the extension registers its drive registry for disposal so a driver does not outlive the window, with the Playwright launch seam ending the Electron tree when a graceful close fails. The 38-hour `test:unit` tree and the 12.7-hour Playwright test-server of 2026-09-02 are the incident; the audit of every spawn path is recorded in the step reports. (2) The last two visible windows: the `taskkill` fallback in `terminateTree` and the suite spawn in `testEvidence.ts` both get `windowsHide`. (3) Workers yield to the operator, then multiply: a vitest setup file puts every worker at below-normal OS priority, so forked `git`/`node` grandchildren inherit it; the full suite is then measured at 2, 4 and 8 workers with a normal-priority latency probe running beside it as the keyboard's proxy, `WORKERS_LOCAL` is raised to the count the measurements support, and the stale 138 s benchmark in `vitest.config.ts` is replaced by what was measured. (4) STATUS.md hands off, and the `final-full` this session records is the baseline session 77 is measured against. Not releasable.

### Session 77 — The git seam — contract band and answered questions

**Releasable: no.**

Make journal.runGit a tested seam instead of a comment: a contract band of ~15 real-git tests pins every git behavior the router relies on (diff -z parse shapes, the autocrlf class from the session-66 incident, update-ref on Windows, the porcelain the gates read), and a recorded-answer fixture lets every other test feed git's answers through the runGit interface instead of building a scratch repository. The six heaviest repo-builders — projection, owedDecisions, verify, facts, lifecycle, evidence, holding ~130 of the ~240 build sites — convert to answers-in, decisions-out; tests that genuinely exercise spawning keep their real children. The suite is re-measured against session 76's baseline and the number recorded where the worker-cap comment already reasons from measurements.

### Session 78 — Every component becomes a library, or is named as not one

**Releasable: no.**

Make every component meet the operator's library criteria or be named as not one. First the redundant targeted pre-verification run dies (measured 353-625s per session, twice more than the full suite it approximates); the Work task-row signal moves to what the framework already owns, accepted steps, with the old stage vocabulary kept for reading old records. Then the measured back-edge clusters are cut in order: the cli/output print helpers move to a leaf (~7 back-edges), the session-state reader leaves progress's height (~10), config stops importing transports (1 cut freeing ~6). SCC-B (ledger/critique/evidence, 4 back-edges) pilots the single-writer append-only rule. The L5 club (~20 edges among cli/drive/session/verify/gates/progress) is begun along the five mini-workflow boundaries with recorded handoffs as the only interface; what does not finish is measured, named, and amended into a follow-on scope on the record. The boundary then holds by lint with a frozen baseline.

### Session 79 — Seals, and a master that only moves on green

**Releasable: no.**

The blackbox rule made mechanical, and a master that only moves on green. The de-facto boundaries session 78 measured become a declaration: five workflow contexts and the platform beneath them, module membership stated, read by the boundary check. Seals land beside the run of record: a framework-computed digest per library (its files, hashed with normalized line endings, plus its dependencies' digests) and per workflow (its members' seals plus its handoff schemas), written when final-full is recorded - the ledger invariant the merge gate will read; the full run remains the whole answer until per-library suites exist, as the plan entry says. Five per-workflow sentinels plus one whole-pipeline land as the fail-fast band, each forcing an adverse decision and asserting on durable artifacts. The candidate gate arrives dual-mode: a workflow that runs the full check on candidate/s<N> at the exact tested SHA with step-level suite proof and fast-forwards master on green, and a close that pushes the candidate, records the receipt (base SHA, tested SHA, surface digest, executor), and in a repository with no CI executes the same check locally against the same SHA for the same receipt. Executor failover is the only escape; no typeable bypass exists.

### Session 80 — The loop stops living in anyone's attention

**Releasable: no.**

The loop stops living in anyone's attention. Instruction leases with epochs land on the record: every issued instruction carries the lease, answers carry it back, and a stale attempt is recorded and refused - the fence report() gained in session 79 is generalized to the driver's own judgment. The clocks split over free observables: acknowledgment, liveness and progress are separate, liveness resets on stream and OS signals, progress only on verified milestones, and no AI is ever asked for an ETA. The guardian arrives claude-code tier: on turn end with a lease outstanding the engine's stop hook consults the lease and continues the conversation instead of letting it settle; death and compaction recover through --continue with the instruction re-injected from the record; a pending permission prompt routes to the one state a human genuinely owns. Budgets, not confirmations: registration grants the session's paid-action budget and every supervision act appends to the record with its cost. dabbler session run drives a whole session under the guardian in one command; other engines degrade to watcher-only and say so.

### Session 81 — Publishing without a secret, and the last of the friction

**Releasable: no.**

Publishing without a secret, and the last of the friction. The Marketplace workflow moves to Entra ID workload identity federation - id-token: write, an Azure login step, vsce --azure-credential - and the PAT path goes with its stale 2026-05-04 comment: Azure DevOps retires global PATs on 2026-12-01 and the supported automated path is federation, which the operator's judgment preceded. The one-time Azure steps land in docs/planning/marketplace-release-process.md at the copy-pasteable bar: create the Entra app, add the GitHub federated credential for this repository, grant the publisher, run dabbler release - exact portal paths, exact values. And the naming that misled the owner is retired from every document a person reads: quick-start and the managed guidance describe start, run, interact and cancel; no instruction tells a person to type session next.

### Session 82 — The trial, run by the operator against what the Marketplace serves

**Releasable: no.**

The trial against what the Marketplace actually serves, with the tail it can trust and the publish path that works today. First the stale-job fence: longWork answers EXIT_OK for a standing job under another name, which is true within one phase's suite walk and false across phases - an uncollected verification job after an adjudication fake-greened every later phase in sessions 78 and 81. The disposition rule becomes exact: a mismatched job still running is ahead of us in this walk; a mismatched job that has exited is stale state - collected, logged, cleared, and then this call site starts its own. Then the publish path: the MSA-era publisher refused the Entra service principal under every identifier, so the workflow's PAT auth step returns (the environment secret never left GitHub) and federation moves to the owed record for before 2026-12-01. Then the operator's half: the release word, the environment approval, verify-install against what is actually served, and the walk - csv-model and the .NET leg - answering from visible UI only.

### Session 83 — The runner, the gates slice, and the git-states walkthrough

**Releasable: no.**

The proof of the test rebuild's shape on the gates module, on the operator's ruling of 2026-09-03 that the suite must stop taking the machine. The runner becomes Node's own: npm run test:unit runs node --test over packages/router/test, every existing vitest file moves to packages/router/test-vitest with both vitest configs following it, dabbler.yaml declares node --test as the ordinary suite beside the vitest default tier, and the integration tier is undeclared locally on the operator's authorisation while CI keeps running it. gates.ts is split so every gate that shells out is a thin reader returning facts plus a pure judge, with the porcelain and rev-list parsers as named pure functions, and test/gates.test.ts tests those with literal inputs and no repository. One walkthrough, test/walk-git-states.test.ts, builds one repository and walks it through clean, untracked, modified, staged-deletion, ahead-of-upstream, no-upstream and no-remote, parsing and judging the real git output at each milestone; it replaces gitContract.test.ts and the repository-building half of gates.test.ts, which are deleted.

### Session 84 — The record layer

**Releasable: no.**

The record layer, rebuilt the way session 83 proved: journal, ledger, writers, progress, sessionState, owedDecisions, evidence, facts and testEvidence keep every exported signature, gain a pure function wherever a decision was tangled with a read (the freshness digest over a list of path-and-bytes pairs with enumeration as its one thin reader; ledger row parsing over text; the evidence-bundle and control-fact judgements over facts), and get node:test files that call the pure functions with literal inputs and no repository. One walkthrough, test/walk-record.test.ts, builds one repository and walks the record through register, declare, digest, run of record, round with its anchored ref, decision, projection and owed decision, milestones asserted in order. The six vitest files it replaces are deleted and the integration list shrinks.

### Session 85 — Verification

**Releasable: no.**

The verification layer, rebuilt the way sessions 83 and 84 proved. The judges are tested from literal inputs: verdict parsing and severity, the adjudication parser, the agency briefing, scope, budget and fidelity marks, the plan review's hash, risk flags, envelope, free checks and reviewer-answer parsing, the critique subtree's validators, the prompts' blocks, the round's cap and terminal rules, the dispute rules, the fix loop's envelope and failure reading, the step review's rows, triage's rule citations, and the test selector with its pre-verification gate. Where a decision was tangled with a read or a routed call, the decision becomes a pure function the reader composes; the routed call is reached through the offline transport, which is the framework's own scripted-response path, so no module is mocked. The adjudication vocabulary is fixed on the record: the adjudicator's prompt and the parser agree that UPHOLD keeps the FINDING and OVERRULE clears it. One walkthrough, test/walk-verify.test.ts, drives one repository through a round that finds a Major, the dispositions, the fix, a verified round, a dispute and its adjudication, over scripted responses. The seven vitest files this covers are deleted and the integration list shrinks.

### Session 86 — Routing, transports and configuration

**Releasable: no.**

Routing, transports and configuration, rebuilt the way sessions 83 to 85 proved. The configuration layer is judged from literal inputs: the config loader's validation and precedence, the transport-timeout contract, the schema validator and its failure shape, the lockfile's hash and rows, the metrics writer's records, the runtime-mode and secret-resolver rules. Selection by role, identity resolution and the router's own dispatch are tested as pure judgements over enumerated candidates and configuration, with the routed call passed in rather than mocked -- the vi.mock of route.ts has no successor because the call is a parameter. The transports keep their one seam: the direct-API path's request shaping and result classification, the offline transport's scripted answers, and the Copilot seat's fake process through the spawner the module already exposes, with its catalog probe and lockfile reads named as thin readers over facts. Discovery and dependency resolution get the same treatment: enumeration, freshness and drift as pure functions over vendor payloads, the project-file and feed reads as thin readers. Every rewritten behaviour lands under test/ as node:test files with literal inputs and no repository unless the behaviour is about a repository; the fifteen vitest files this covers are deleted, and config.test.ts leaves the integration list.

### Session 87 — The lifecycle and the driver

**Releasable: no.**

The lifecycle and the driver, rebuilt the way sessions 83 to 86 proved. Every decision the loop makes becomes a function of facts and is asserted from literal inputs: what a session owes before it closes and what a close, a cancel and a restore are allowed to say; the check declaration's parsing, coverage and envelope, and the program a name resolves to; the driver's four answer schemas, its report validation, the plan amendment, the three watcher clocks with their recommended actions, the lease epoch's compare-and-swap and the stale-job disposition; the drive loop's instruction rendering, its refusal vocabulary over a change set, its phase order and the interrupt rules; each engine's argv, its stream rendering and truncation, its resume and its interrupt; the in-process router's working-directory and capture rules and the command line it echoes; and the workflow's fold, its record authority, its bounded loops and its projection. Where a decision was tangled with a read, a spawn or a routed call, the decision becomes a pure function the reader composes -- which is what retires the last two vi.mock calls in the suite, both of route.ts. Two walkthroughs carry what only a whole run can show: test/walk-session.test.ts drives one repository from next to done over a scripted in-process engine and recorded answers, asserting every transition as a milestone, and test/walk-jobs.test.ts walks one job through start, poll, collect and end, including a tree ended from a process that never held it. The eleven vitest files this covers are deleted and the integration list shrinks to what session 88 retires.

### Session 88 — Packaging, release, bootstrap, the solution — and vitest retired

**Releasable: no.**

Packaging, release, bootstrap and the solution, rebuilt the way sessions 83 to 87 proved -- and then vitest retired. The packaging block's declaration and substitution, what a pack and a push refuse, the artifact record; the detection of a project's suites and its packaging from what is on disk; the bootstrap's managed body, its hook and its ignore rule; the solution manifest, its steps and its workspace; the dependency declaration, its edges and the graph over them; the release the operator authorises, router before extension; and the contract a module's declaration renders to. Each becomes a decision over facts wherever it is one, with the disk read and the `node -e` stand-ins for pack and push kept as they are -- they were never the build tool. One walkthrough, test/walk-bootstrap.test.ts, takes one directory from nothing: bootstrapped, its suites and packaging detected, its first projection written and its release tag planned. Then the retirement: test-vitest/ is deleted whole, the live reachability tier moving to test/ under the same explicit opt-in so it is retired rather than lost; both vitest configs, the vitest dependency and the two vitest npm scripts go; test.yml runs node --test alone; dabbler.yaml declares one router suite. Last, the new corpus is read adversarially against itself -- what a pure test fails to hold, what a walkthrough skips, which asserts are tautologies -- and the real findings are fixed in this session. The verifier that reads it is chosen by role and provider exclusion rather than pinned to a named model, because no verb pins one; that difference from the session plan's wording is on the record here rather than papered over.

### Session 90 — `next` advances a session, and never starts one

**Releasable: no.**

Make `dabbler session next` advance a session and never create one. Driver.register() currently calls start() whenever a call names --engine and no close is being collected, which includes the case where nothing is in flight -- so an engine that re-runs the command line it was launched with, once, after `done`, registers and starts the next session unasked; and an engine that correctly drops the flags instead gets a usage refusal, so both endings of the documented loop are wrong. The registration decision becomes a pure function over three facts (engine named, session in flight, uncollected close) and register() composes it: a re-registration of the session in flight stays exactly as it is, a call naming --engine with nothing in flight is refused with the sentence that says `dabbler session start` is the door in, and a flagless call with nothing in flight returns a done-shaped instruction and exit 0 so a loop told to run 'until it says done' can terminate cleanly. `session drive` binds the session number it registered at launch and exits when that session completes rather than inferring another start. The extension's launch prompt and the managed guidance change in the same session, so no window exists in which the old prompt still starts unrequested work.

### Session 91 — The eight papercuts the walkthrough found

**Releasable: no.**

The papercuts the operator's CSV walkthrough found, each independent and each verifiable by looking at it. `solutionDeps.loadDeps` coerces an explicit JSON `null` to the string "null" for `feed` and for `repositoryId`, so `check` reports a feed nobody configured; both become null-safe (finding 5). The Solution Explorer's member rows carry no `contextValue` and `repositoryPathOf` answers only for `external` nodes, so the "Solution repositories" list cannot be opened; both are extended with the same three-valued location the external rows already gate on (finding 8). Start Session becomes reachable from the session row that IS next, gated on the repository having nothing in flight -- narrower than the plan's "a planned session row" because `session start` can only register the next session, and a menu item on session 94 that starts 91 would be a lie; the operator's own wording of finding 9 says "the next session" (finding 9). The Solution Explorer watches one file that only four commands rewrite, so it is stale by construction during a session; it watches the declarations the projection derives from as well and re-derives through the in-process router before refreshing, because refreshing over an unrewritten file re-reads the same bytes (finding 7). The Dabbler terminal reveals itself, without taking focus, when a session goes in flight for a repository this window shows -- which is the case the plan's item 6 is about: a session started in the operator's own CLI, where nothing in the extension was the thing that started it (finding 1). Two steps are additions to the plan's list and are declared here rather than taken silently. The first is an argv entry point for the extension's mocha suite: a plan check is argv spawned with no shell, `npm` is a shim argv cannot reach on Windows, and mocha under `ts-node/register` resolves its tsconfig from the working directory -- so without a runner the extension steps have no honest mechanical check. The second is a repair of `dabbler.yaml`'s selection map: session 83's rebuild deleted `contracts.test.ts`, `record.test.ts`, `lifecycle.test.ts`, `lifecycleCli.test.ts`, `projection.test.ts`, `runtimeMode.test.ts`, `secretResolver.test.ts` and `verify.test.ts`, and the map still names all eight -- including as the `smoke` fallback, which is what an unmapped path falls through to. This session changes `solutionDeps.ts` and `index.ts`, and both land on that fallback, so its own pre-verification evidence depends on the repair.

### Session 92 — The task list says what a session is doing

**Releasable: no.**

The task list says what a session is doing, and the run of record covers the router again. First, and ahead of the plan's own findings: the router suite is declared `expensive: true`. That flag gates two things at once -- `drive.expensiveSuites()` filters the run-of-record phase by it, and `testEvidence.evaluateFreshness` skips a non-expensive suite outright -- so the run and the gate that would notice the run is missing are keyed to the same switch, and the router's 1117 tests have not been a run of record since 2026-09-02. Session 83 set the flag correctly when vitest was the expensive tier beside it; session 88 retired vitest and the survivor kept a flag whose meaning died with the tier it was defined against. It goes first because the run-of-record phase reads configuration on each invocation, so this session's own tail runs under the correction. Then the findings. The six task rows are relabelled in the operator's words -- Register, Plan declared, Work, Verify, Test, Close -- with the step ids on disk untouched, because a label is what a reader sees and an id is what the plan, the record and the CLI address (finding 16). The Work row expands to one row per approved-plan step, each done when its step id appears in the driver's `accepted_steps` and each carrying the derived id `work:<step-id>`, so the row set stays addressable and every row is still a reading of a record rather than something an engine ticks; a session with no plan yet keeps one placeholder row (findings 14 and 15). Last, the component workflow stops claiming a step it has not taken: `1/6 Plan and design` renders on a bootstrapped repository forever because the manifest's default step is projected whether or not the workflow has been entered, and nothing in the session lifecycle advances it. The projection says which components have folded state, and the N/6, the progress bar and the contract row's 'written in Step 3' go quiet for those that have none -- hidden rather than deleted, because the workflow's fate is decided with the packaging block.

### Session 93 — What a verification round costs, before it is spent

**Releasable: no.**

What a verification round costs, on the record before it is spent again. One 20-minute trial session charged 364 premium requests on the operator's personal seat, and the record cannot explain it: `rounds.jsonl` carries `verifier_model` and nothing about how that model was chosen, so nothing says why a weight-1 named candidate lost to `gemini-3.5-flash` at weight 14, and nothing counts the agentic turns that turned 3 rounds into 26 billed calls. Four changes, and each is a fact the framework already has and does not keep. The round records the model that was WANTED beside the one that was SERVED -- `served_model_id` is already read off the wire and already known to differ, and it is dropped on the floor at the append -- together with how the candidate was reached: its rank in the role's preference order, or that it was reached by falling past the end of one. The round records what it cost: input and output tokens for an API call, premium requests for a seat call, and the agentic turn count, all of which arrive in the dispatch metadata and none of which survive into the ledger. A model that no role's preference order names is no longer reachable by preference silently falling through to it -- `resolveRole` ranks an unnamed candidate at `prefer.length`, which sorts it last and leaves it fully eligible, so a role whose named candidates are all filtered out selects a stranger and says nothing; the fall-through stays possible, because a hard filter would end cross-provider verification the first time a preference order named only excluded providers, but it becomes a decision the record carries rather than a sort order nobody can see. And the seat is asked for its own numbers through `--usage-output-file`, which the installed CLI supports, so the premium count comes from the vendor rather than from arithmetic over a probe sample. One step beyond the plan's list, declared here rather than taken quietly: session 92's own verification raised a nit it was not blocked on -- `taskDescriptor` builds a task row's VS Code identity from `row.position`, and 92 made positions shift when a work plan appears, so Verify, Test and Close change identity mid-session and the tree loses its expansion and selection state. The row already has a stable identity in `stepId`, and it costs four lines to use it.

### Session 94 — Paused, not stopped — and the two green events

**Releasable: no.**

Render a stop for a person from one router-owned function, and say the two honest green things. `renderStop(stop, run)` in driver.ts turns the unchanged record (kind, class, reason, step_id) into words that say the session is PAUSED, what happened in plain language, that this command has ended while the session remains in flight, and who is expected to act next -- never that the engine is working on it, which under the pull the framework cannot see; a deadlock stays named. The driver's stderr line, the stop's owed decision, the `dabbler status` task row and the Dabbler terminal all consume it. `progressResumed(before, after)` is the one rule for the first green event -- a standing stop gone AND the phase advanced, with no replacement -- emitted by the driver as `progress-resumed` (log and supervision row) and by the terminal from the record; `decision-answered` is said by the terminal when an owed decision folds to `answered`. The managed body gains the general rule the wait sentence only implied: the framework owns the clock, the state and the sequencing, and an instruction that names a command is answered by running it, never by waiting on a condition your own next call causes; AGENTS.md is regenerated by bootstrap. The walkthrough doc's stop specimens are re-rendered. Not releasable.

### Session 95 — The framework notices what it is not doing

**Releasable: no.**

The framework notices what it is not doing. Four gates, the map beneath them, and two papercuts from session 94's own conduct, none of them a hazard anybody imagined. The Claude Code stop gate holds the turn once a `wait` is past `issued_at + retry_after_seconds`, in the sentence it already uses, and lets a turn end while one is not yet due, saying when it is. A job that finished and nobody collected -- `jobs/<name>.status.json` on disk, `run.json` still naming it -- is read by one router-owned rule and worded once beside `renderStop`, and `dabbler status`, the Work Explorer's liveness row and the Dabbler terminal consume that wording rather than saying `working` over a process that has exited. `phaseRunOfRecord` skips a suite that already holds a green `final-full` record bound to the tree in hand -- the fact `evaluateFreshness` reads -- so a two-suite walk collects its second suite instead of re-running its first forever; the whole-session walk declares two expensive suites and polls on a deadline with a pause rather than sixty spins. `loadSuitesChecked` refuses a suite that is not `expensive` and covers a path no expensive suite reaches, naming it, because such a suite is never the run of record and nothing would notice the run was missing. A control inside the existing lint control audits `dabbler.yaml`'s selection map against what each named test file actually imports, and the one wrong mapping session 93 found -- `selection.ts` selecting a test that never imports it -- is corrected along with whatever else the audit finds. And `dabbler bootstrap` leaves the files it wrote uncommitted while a session is in flight, saying so, because the land phase is what commits them. Not releasable.

### Session 96 — The git seam, finally used

**Releasable: no.**

Use the git seam the tests never used. `journal.setGitSource` is the one seam every git call in production goes through; `test/support/answers.ts` already wraps it as `gitAnswers`, and ten non-walkthrough test files still build real repositories (`makeRepo`/`makeSandbox`) to reach things that are not git: the in-process router, the CLI surface, the release brief, the watcher, the test hand-off, the check executor, bootstrap and packaging. Those sites are routed through the seam -- a seeded directory answering git's questions from a table -- so a test that is not about git spawns no git; the few assertions in them that ARE about git (a commit left alone, a refspec taught to a clone, a temporary index that leaves the real one untouched, the pre-verification gate measured against a real change set) move into the walkthroughs that already own real repositories, `walk-bootstrap` and `walk-git-states`. The measure is mechanical and stays: a preload `test/support/no-git.ts` fails any worker outside a `walk-*` file the moment it spawns git, and `dabbler.yaml` runs the suite under it and drops `--test-concurrency=4`, which was a throttle on git storms that no longer happen. fixloop's `makeRepo` is its own seeded directory and already spawns nothing; the plan's count included it. Not releasable.

### Session 97 — An ACP client, wired to nothing

**Releasable: no.**

An ACP client, wired to nothing. One new module, `packages/router/src/acp.ts`, states the engine interface the framework actually needs -- open a conversation (fresh, or resumed BY ID), send one message, receive structured events, cancel mid-turn, close -- and carries two implementations of it: the Agent Client Protocol over stdio JSON-RPC (what `copilot --acp` speaks; measured on CLI 1.0.83: `loadSession: true`, session list and close, embedded context) and Claude Code's `--input-format stream-json` / `--output-format stream-json`, written as an implementation of the same interface and not a special case. What the client does when an agent asks permission is a stated policy on the connection (allow every tool once, or deny every tool), never a prompt forwarded to nobody, and a request that arrives after a cancel is answered `cancelled`. One verb, `dabbler agent`, opens a conversation, sends one prompt, prints every event as one JSON line, and closes; it is called by no phase, gate or lifecycle path, and `engines.ts`, verification and `session drive` are untouched. The tests exercise both implementations against scripted peers; the live run against the real seat is a walkthrough recorded in `docs/acp-walkthrough.md`. Two papercuts session 96 found are fixed here: (a) under the pull a `fix-run-of-record` step was never judged -- the run record now carries the synthesised step it is waiting on, the loop judges it before any phase's own work and its acceptance sets the phase the step names, proved by a walk-session test with a red run of record, a fix and a second verification round in that order; (b) the suite's temp root is swept of what earlier runs left behind, in `repo.ts` and `answers.ts` only. Not releasable.

### Session 98 — What the csv-model notes found

**Releasable: no.**

Fix what the csv-model test repository's framework-notes found on router 2.0.1, each confirmed in this tree: the local gate receipt names the branch HEAD is on and refuses to write when HEAD is detached; the Claude Code stop hook is installed whenever a session registers with --engine claude-code, not only when bootstrap ran under Claude Code; session start ends by naming `dabbler session next` instead of the typed declare/affected recipe; every job the driver spawns carries DABBLER_DRIVEN=1 and verify under it prints the verdict and 'the driver runs the rest'; a read of the Copilot transport's own handoff file is recorded as transport plumbing rather than an out-of-scope read; one live gpt-5-mini call captures what Copilot CLI 1.0.83's view tool returns and readFidelity is made to grade that shape, or the round says fidelity is not measurable on the transport once; `dabbler version` and `dabbler --version` print the router's version and the extension's when inside one; the work-plan view stops claiming a plan prose the pull never records (decided: the section is rendered only when `session plan` recorded one, because folding each session's task paragraph into 'the plan' would make the project plan read as whichever session ran last); and the guidance says what the code does -- no promise that next runs the affected tests, `start` registers and `next` never does, interrupt is drive-only, run-started under the pull names the mode and no invocation bound, the template's selection comment says `when` is a path prefix and names the four control kinds, a deleted file is a change to name -- followed by a re-bootstrap of this repository's managed guidance. Not releasable.

### Session 99 — What csv-model's last two sessions found, and session 98's papercuts

**Releasable: no.**

Session 99: Fix what the csv-model test repository's sessions 5 and 6 found on routers 2.0.1 and 2.0.2, and the papercuts session 98's own close recorded, each confirmed in this tree: the packaging detector reads a root solution file and names the one packable project below it instead of saying a pack would fail; `dabbler packaging --dry-run` says 'no gate was asked' beside a releasability refusal rather than that every gate passes, exits 0 when the declaration loads and releasability is the only obstacle, and its help and the scaffolded packaging comment say a folder feed takes no credential; the selector treats the framework-installed `.claude/settings.json` as mapped to no test and `session start` says the file lands with the session's commit; `dabbler bootstrap` runs `git init` where there is no repository and says a remote is needed before the first close, and the sessions-root error names `git init` rather than `--sessions-dir`; the agency record checks the disk before the framing (a missing file is recorded as missing), records a `view` of a directory as a listing, and says when a shown line is the disk line cut short; the synthesised fix step stops promising the affected tests, the projection note names `dabbler`, candidate mode reads the trunk from the receipt's branch rather than the literal `origin/master`, and the atomic write retries a rename once on a Windows EPERM or EBUSY; the run-of-record wait takes its `retry_after_seconds` from the suite's last recorded duration (a quarter over, floor ten seconds, ceiling sixty); and the guide and the plan ask say what the code does -- four instruction kinds under the pull and `interrupt` only from `drive`, a check's built environment sees no credential while a job inherits the shell, when a plan names `repositories`, that ignored build output does not move the tree, that the registration write is in the change set `affected` measures, and that `retry_after_seconds` is advice the driver does not hold anyone to. At most nine router tests, one per behaviour; the managed body does not change. Not releasable.

### Session 100 — The solution plan and the module manifest; the six-step workflow deleted

**Releasable: no.**

Extend the module manifest (docs/modules.yaml, modules.ts) with kind, dependsOn, package and contract, derive consumers transitively, and make one module the default shape through one function, solutionShape, that every later session asks: an absent manifest or one entry is a single-module solution whose repository IS the module, so csv-model and every repository bootstrapped so far keep working unchanged; the manifest verb gains the new flags and a `show` subcommand. Replace the six-step workflow's projection with one over modules (projection.ts: dependency order, dependsOn and derived usedBy, the secondary mode's external and members kept) and point the driver, deps and bootstrap at it. Bootstrap writes a valid one-module manifest by default and its two setup sessions are rewritten around the solution plan (docs/planning/solution-plan.md, one module a fine answer, session 2 challenging the cuts and naming one module per session), carrying the plan, decompose and contracts deliverables the workflow held. Delete the six-step component workflow -- solution.ts, cli/workflow.ts, cli/solution.ts, workflow/*, stepreview.ts, testphase.ts, fixloop.ts, their tests, the workflow and solution verbs, the solution.yaml scaffold and this repository's own solution.yaml, the selection rules naming the deleted tests -- with contractdoc standing alone until session 102. The Solution Explorer renders modules from the projection: rows in dependency order with depends-on and used-by children, one row for a single-module solution, the empty state naming session 1, and New Module offering kind and dependsOn. About five router tests and three extension tests, one per behaviour; the walkthrough test is unchanged. Not releasable.

### Session 101 — Module configuration, the exception schema and the test-impact vocabulary

**Releasable: no.**

Give the test declaration and the session the module vocabulary, with nothing changing for a single-module solution. A suite in dabbler.yaml may say which module it proves (`module`), what it is (`role`: unit | provider-contract | consumer-contract) and, for a consumer-contract suite, which provider it runs `against`; `requiredForClose` becomes its own word beside `expensive` (default the same value), read by the freshness gate so a suite can be run and recorded as information without being the close's obligation; when solutionShape is single the module fields are not consulted. The work plan gains `modules` and `reason` (a reason required when more than one module is named; an undeclared slug refused at acceptance by name); in a multi-module solution the accepted modules go on the session record and `dabbler status` prints them, and a single-module session's record carries no `modules` member. The root dabbler.yaml gains a `modules:` mapping keyed by slug (`packaging` in the root block's shape, `sharedFiles`, `contract.generate`), refused for a slug the manifest does not declare; `loadDeclaration` answers a module's packaging block for its slug and the root block otherwise, and `{version}` joins the substitutions. Selection gains the module form: a changed path maps to the module whose codeRoots contain it (or whose sharedFiles name it), selecting that module's suites and each transitive consumer's consumer-contract suite against it; a rule may `select` a `{module: <slug>}`; `dabbler affected` prints the modules reached and the suites selected whole; single-module selection is the file form as today. About seven router tests, one per behaviour. Not releasable.

### Session 102 — Designed contracts and contract-test source

**Releasable: no.**

Give a module a designed contract, .NET first, behind an ecosystem seam born here. ecosystem.ts names the two ecosystems (dotnet, maven) and chooses one per module from what its roots contain; every ecosystem-specific decision of the block is a method of it, with the Maven side refusing by name until session 108. The contract bundle has one shape: modules/<slug>/contract/README.md is the human notes page, and for a designed or generated contract <Package>.api.md is the public surface with its doc comments. `dabbler contractdoc --module <slug>` renders that bundle: the notes page from a contract.yaml beside it when one exists, the surface read from the abstractions project's source and marked designed, or the output of modules.<slug>.contract.generate marked generated from the built assembly; a module with a declared contract and no notes page is refused naming the path, and the file form of the verb is unchanged. A new `dabbler module contract <slug>` scaffolds the designed seam for a .NET module -- <Package>.Abstractions, <Package>.ContractTests with an abstract xunit class, the implementation's test project inheriting it, and the notes page -- each written only where absent, and `--against <provider>` scaffolds a consumer compatibility test project that references the provider's package and never its source. In a multi-module solution a suite's covers gain modules/<slug>/contract/ by derivation so a contract change moves the suite's freshness; a single-module solution derives nothing and is asked nothing. Six router tests, one per behaviour; no test runs dotnet, and the real build is a step's own check against the POC repository. Not releasable.

### Session 103 — Committed immutable packages

**Releasable: no.**

Make a module's package a committed, immutable artifact its siblings consume, .NET first through the ecosystem seam, with nothing asked of a single-module solution. When the manifest becomes multi-module the root build files appear where absent and are never rewritten: nuget.config with the packages source by relative path, Directory.Packages.props with central management on, Directory.Build.props with Source Link off under DABBLER_DRIVEN, Directory.Build.targets importing the untracked .dabbler/overlay.targets when it exists, packages/.gitattributes tracking *.nupkg with LFS above the ceiling, and packages/README.md. `dabbler module pack <slug>` produces the immutable dev package: the version is <base>-dev.<yyyymmdd>.<n>.g<digest> -- base from the project, the date UTC, n the next number for that date from the correspondence records, the digest the first seven hex characters of the module's source tree digest -- so two packs of one tree are one version and a moved tree is the next number; it runs the module's packaging.pack argv with {version} or the .NET default, packs every packable project under the module's roots under the one version, writes the pin as the one unconditioned PackageVersion in Directory.Packages.props (a conditioned or duplicated entry refused by name, the XML around it preserved), and records packages/<Package>.<version>.json -- the source digest, the contract digest, the version, the session number and the base commit -- so source, contract and package correspond exactly; a module whose source is not on disk is refused with the grant named as the way to it. modules.packages.ceilingBytes (default 5 MB) refuses a package over it unless packages/.gitattributes tracks *.nupkg with LFS, naming both ways out. Six router tests over a scripted dotnet; the real pack against the POC repository is a step's own check. Not releasable.

### Session 104 — The focused checkout, and the Windows preflight

**Releasable: no.**

Give a module of a multi-module solution its focused checkout -- a disposable, blob-filtered, sparse clone that holds the module's source, the root build files, the committed packages, the framework's record under docs/ and its siblings' contract folders, and never a sibling's source -- and measure it on Windows, with nothing asked of a single-module solution. checkout.ts (a new module, paid for by the deletion) derives the cone from the manifest: the module's codeRoots, packages/, docs/, modules/<dep>/contract/ for each transitive dependency, modules/<consumer>/contract/ for each transitive consumer, and the directories of the module's sharedFiles; the root build files ride along as cone mode delivers every root-level file. `dabbler module open <slug>` clones the repository's origin blob-filtered, sparse and unchecked-out under modules.checkout.parent (default beside the repository, as <repo>.<slug>), sets the cone, checks out the trunk or the branch --branch names, writes the ecosystem's convenience file at the clone's root (.NET: <slug>.slnf filtering the root solution file, or <slug>.slnx listing the module's projects when the root has no solution to filter) and Claude Code's working-directory block in .claude/settings.local.json (the project-local file, since a repository may track .claude/settings.json), keeps both out of the clone's tracked files through .git/info/exclude, and prints the path as JSON; --reset on an existing clone fetches, resets to the trunk and re-narrows the cone; a single-module solution is refused -- the repository is the module, open it. The extension gains Open Module on a module row: module open, then a new window at the path. `dabbler module preflight <slug>` times on this machine the clone and sparse checkout, dotnet restore, build and test in the clone, the same on a --reset of the clone, and five clones in sequence, with Defender's real-time scan as it is; the numbers and the decision -- a fresh clone per session, or the persistent per-module clone reset at open -- are recorded in docs/design/module-checkout-preflight.md and module open's default for an existing clone follows the decision. Three router tests (one of them a walkthrough over a local bare origin) and one extension test; the preflight is a recorded run, not a test, and no test runs dotnet. Not releasable.

### Session 105 — Module-scoped sessions, the hard verifier scope, the exposure manifest and grants

**Releasable: no.**

Make a session on one module of a multi-module solution run in that module's focused checkout and be scoped to it, with nothing asked of a single-module solution. The verifier's scope gains a module form: the module's codeRoots, its own and its dependencies' contract folders, the root build files, its sharedFiles and the sessions directory -- never a sibling's source -- and, because no transport lets the framework refuse a read in flight (the Copilot CLI runs its own tools and the API transport sends none), the wall is the disk: in a focused clone a sibling's implementation is absent, an out-of-scope read that found no bytes is recorded refused rather than delivered, rounds.jsonl gains refused_reads beside out_of_scope, and the briefing tells the verifier that a path outside the checkout is not there; a refusal is not a finding against the tree. The exposure manifest (.dabbler/runs/s<N>/exposure.json, exposure.ts) records at session start and at the close, for each sibling, the implementation bytes present under its codeRoots in the session's working directory (contract/ excluded, target zero), the grants in force with their reasons, and the files changed outside the session's scope; dabbler status prints it for the session in flight. `session start --module <slug>` in the full checkout of a multi-module solution opens the module's fresh focused clone, registers the session in the clone's own sessions root, records the checkout on the session record and leaves a marker in the full checkout, so that `next` there refuses to advance and names the clone while the module session is in flight. `dabbler module grant <sibling> --reason ... [--debug]` raises an owed decision (module-grant:<sibling>, default deny) that the operator answers through dabbler owed answer or the extension; on grant the framework widens the cone to the sibling's codeRoots, with --debug lays the untracked .dabbler/overlay.targets that turns the sibling's PackageReference into a ProjectReference for this clone only, records the grant in the exposure manifest and says the window reloads; revoke refuses while the sibling's roots hold changes, removes the overlay, re-narrows the cone and records it; a `next --request-grant <sibling> --reason ...` in a module session raises the same decision and answers with a wait on it. The Work Explorer groups a bucket's sessions under their module when the record names one and leaves a single-module repository ungrouped, a grant request renders as the owed decision it is on its session with grant and deny as the answers, and the Solution Explorer's module row gains Widen for debugging and End grant with a badge while a grant is in force. Eight router tests (two of them walkthrough milestones over the local bare origin) and two extension tests. Not releasable.

### Session 106 — The impact plan and the selected run of record

**Releasable: no.**

Compute one impact plan for a change in a multi-module solution and make it the run of record, with nothing asked of a single-module solution. impact.ts (new, paid for by the deletion) derives from the manifest, the declared suites and the changed paths: the modules the change reached (a path under a module's roots or among its shared files), each one's unit and provider-contract suites, each transitive consumer's consumer-contract suite against a changed module, every transitive consumer's suites when a shared-types module changed, the changed modules whose candidate must be packed first, and the paths that belong to no module; a single-module solution's plan is every suite the close requires, as today. `dabbler affected` prints the plan and nothing computes it a second time: the selector's module form takes its suites from it. In a module session the run of record first packs each changed module's candidate and regenerates its contract page as one job whose output is on the record (`dabbler module candidate`), then runs only the suites the plan reached, whole, as final-full, with per-suite freshness as today -- the package folder and the contract folders sit under the consuming suites' covers, so the candidate is inside the digest -- and writes the plan beside the run so the close gate test_run_fresh demands the reached suites and no other. The Solution Explorer's module row reads its run of record (green, red or none) from the latest final-full records of its suites, a consumer whose contract suite is red against a producer reads blocking under that producer's used-by, and Show Impact on a module row runs `dabbler affected --path` for a hypothetical change under its roots and shows the plan. Four router tests (two of them walkthrough milestones over scripted suites and a scripted pack) and two extension tests. Not releasable.

### Session 107 — The atomic land

**Releasable: no.**

Make the land atomic: the bytes the run of record tested are the bytes that land, and nothing else does. The land refuses when the tree it is about to commit is not the tree the last green run of record ran against, naming the paths that moved; when a changed module's correspondence record (source digest, contract digest) does not match the tree; or when any suite the impact plan reached is stale -- direct push or the candidate branch as today, and the gate receipt then maps the landed commit to each correspondence record it carries. Two gates join the close: pins_current -- every consumer's pin of a changed module is the one central PackageVersion naming the candidate this session packed, and no consuming PackageReference carries a Version or VersionOverride of its own -- and exposure_within_ceiling -- the closing exposure manifest shows zero sibling implementation bytes outside a recorded grant and no file changed outside the session's scope; both are single-module no-ops that say so in the close log. A releasable session on a module publishes through its own modules.<slug>.packaging, and a releasable session on an application module also writes release/<bundle>/bundle.yaml -- the application's version, each dependency's package id, version and digest as pinned, the source commit and the date -- refusing while any pin is a -dev version; bundling is recorded, never executed, and the Solution Explorer gains a bundles node and each module's shipped-in derived from the records. Four router tests over pure judges and seeded trees, one extension test. Not releasable.

### Session 108 — Maven parity, and the hardened profiles designed against a named customer

**Releasable: no.**

Maven parity through the ecosystem seam, and the hardened profiles designed against a named customer. Every .NET-specific decision of the modules block is a method of the ecosystem seam (ecosystem.ts), and the Maven side of each has refused by name since session 102; this session fills it, and moves the remaining .NET-specific reads (the base version, the packaged artifact's path, the central pins, a consumer's references, the LFS pattern, the debugging grant's overlay) behind the seam so no caller outside it knows which ecosystem it is on. Maven: the root files are a parent pom.xml with <modules>, the CI-friendly ${revision} version, a <repository> of file://${maven.multiModuleProjectDirectory}/packages and the deploy and flatten plugins managed, plus packages/.gitattributes and packages/README.md; a module is built from its own POM (mvn -f modules/<slug>/pom.xml, the parent reached by relativePath), which is what a focused clone can do without every listed sibling on disk; the pack default deploys the module's artifacts into packages/ under the dev version (-Drevision, -DaltDeploymentRepository against the file repository, tests skipped, one reactor build per module) and the artifact is looked for at its Maven layout path; the pin is one managed <dependency> in the parent POM's <dependencyManagement>, and a consumer's <dependency> carries no <version> of its own; the contract scaffold is an <artifact>-api module and an <artifact>-contract-tests module with an abstract JUnit class, and a compatibility module against a provider's artifact; the surface reader reads public declarations and Javadoc from the api module's source; the focused checkout's convenience file is .mvn/maven.config with -f modules/<slug>/pom.xml; and the grant has no overlay (Maven loads no external profile), so a granted sibling with --debug is rebuilt from its source into the file repository by module pack and the consumer resolves the fresh artifact. A Maven package id is groupId:artifactId. Then docs/design/hardened-profiles.md: what a customer who needs sibling source hidden from a machine rather than from a model is asking for, the two profiles (encrypted custody with an external key and authenticated encryption, never a one-time pad; a container per session), what each costs an ordinary .NET team, the trigger for building one (a named customer with the requirement in writing), and the seams in this tree it would attach to; its check is that every path it names exists. Three router tests over scripted programs; no test runs dotnet or mvn. Not releasable.

### Session 109 — Layer 3 runs, and the Solution Explorer fills itself in

**Releasable: no.**

Fix three measured defects: register GPT Terra as the router's preferred verifier ($2.00/$12.00 per 1M tokens vs Sol's $5.00/$30.00) so this session's own verification runs on it; make the Solution Explorer derive its projection once at construction when none is on disk yet, so a fresh clone of an already-set-up multi-module repository does not sit on the welcome text until a manifest or build file happens to change; and correct the Layer 3 Playwright harness's two stale selectors (the activity-bar icon and the pane header) that have kept the electron suite from ever going green, then run the suite for real.

### Session 110 — The operator's walk, driven by a browser

**Releasable: no.**

Land the CSV four-module walkthrough as a browser-driven check: a committed corpus stager for the model/deserializer/persister/app decomposition (siblings consumed as packages, never a spanning solution file), a single WALK_STEPS list under the Playwright layer that a new spec drives end to end (container, Solution Explorer decomposition, Work Explorer grouped by module, the two side-by-side idle-CLI/Dabbler-terminal editor tabs) with a screenshot per step, a tutorial document rendered from that same list so prose and automation cannot drift, and the fix to work-explorer-tree.spec.ts's stale per-plan-step task-row assertions so the whole Layer 3 suite matches the six fixed lifecycle rows (Register, Plan, Work, Verify, Test, Close) the unit suite already covers.

### Session 111 — The application module that can never close

**Releasable: no.**

Fix candidateSubcommand in packages/router/src/cli/module.ts so an application module's bundle record is written only when the session that asked for the candidate declared itself releasable, mirroring drive.ts's bundleCandidates (which already calls sessionIsReleasable before naming any application to bundle). module pack only ever writes dev-versioned pins and nothing in this repository releases a user's module, so the ungated write refused every not-releasable session that touched an application module, forever. The package-less skip (an application with no package has nothing to pack or contract) now applies unconditionally, outside the releasability gate, so a not-releasable application session's candidate still succeeds and simply writes no bundle. Add two tests to packages/router/test/cli.test.ts: a not-releasable session's candidate succeeds with no bundle record, and a releasable session's candidate still writes the bundle for a released dependency and still refuses a dev-versioned one.

### Session 112 — The UAT walkthroughs, and what a solution ships

**Releasable: no.**

Land the two dogfooded UAT walkthroughs (.NET and Java) verbatim under docs/uat/, link them from README.md the same way docs/quick-start.md and docs/driving-a-session.md already are, confirm the .NET document's two opening commands still behave as written, and write docs/design/deployables.md recording the design for a deployables: block -- what it would declare, the four rules it would hold to, and what it explicitly is not -- with no change to the manifest reader or any other implementation.

### Session 113 — What the Maven dogfooding found — the pin the message misnames, and the JDK the scaffold assumes

**Releasable: no.**

Fix the two defects the Java/Maven dogfooding found and correct the walkthrough that currently instructs the reader around them. (1) The pin file: Ecosystem.writeCentralPin already returns the repository-relative file it wrote and packModule throws it away, so cli/module.ts prints 'pinned <ids> in Directory.Packages.props' on a Maven solution -- where the pin really moved the root pom.xml -- and, worse, seeds candidateSubcommand's written set with that same literal, so the candidate record names a file that does not exist and the land's verification gate sees the root pom.xml as a tree that moved after verification with nothing accounting for it. Carry the seam's answer on PackResult as pinFile, print it in both messages, and record it as the path the candidate wrote. (2) The scaffolded root POM hardcodes maven.compiler.release 21, so every Maven solution scaffolded on an older JDK fails to build until the developer finds and edits that line; derive it from the JDK doing the scaffolding through a settable source, fall back to a stated 17 when java cannot be run, and say which happened in the scaffold's notes and in the POM's own comment. (3) Correct docs/uat/uat-java-json-solution.md where it works around both, leaving the rest of the document as the artefact under test.

### Session 114 — The deployables block, built

**Releasable: no.**

Build the deployables: block docs/design/deployables.md designed and deliberately left unbuilt. The manifest reader gains a top-level deployables: list (slug, title, kind service|job|cli, from, runtime container|archive|installer, publish) with the same refuse-by-name discipline modules[] already has, plus two refusals of its own: a from naming a module the manifest does not declare, and a from naming a module whose kind is not application. Which deployables a module feeds is derived and never declared, exactly as usedBy is derived from dependsOn; a manifest with no block reduces to today's bundles, one implied deployable per application module named after it, so a solution that ships what it ships today declares nothing new. The bundle record is keyed by the deployable rather than by the application module, its dependency list the union of the transitive dependencies of every module in from -- safe because a package has exactly one central pin -- and it carries the modules it was built from; a deployable whose from modules declare different versions is refused by name rather than silently taking one, and a deployable with an empty from writes no record at all. `dabbler modules show`, `dabbler affected`, the Solution Explorer's projection and its bundles node say what ships and what nothing ships yet. No build orchestration, no artefact hosting, no push of a deployable, and no inference of kind or runtime from a project file.

### Session 115 — What the Java walk found — a Maven module session that can close

**Releasable: no.**

Fix the three defects the Java/Maven walk measured on 2026-09-07, none of which a test in this repository could have caught because no test runs mvn. (1) A Maven module session cannot close: mvn deploy leaves a POM and a .md5/.sha1 beside every artifact, packModule records only the one artifact the seam went looking for, and the close then refuses both verification_clean (the tree moved after verification) and exposure_within_ceiling (paths outside the session's scope). The candidate becomes what the pack LEFT -- the packages folder snapshotted before and after -- and a module session's scope carries the packages folder, while the framework's own .dabbler/ state is never counted as the session's change. (2) A module session's run of record ran nothing: reachSuites reaches a suite only when it names the changed module, and the suite bootstrap scaffolds for Maven names none, so the driver skipped it and the close's freshness gate demanded nothing. A suite that names no module is repository-wide and is reached by any change. (3) A pack of an unchanged Maven module mints a new version every time, because mvn writes target/ and .flattened-pom.xml inside the module's own code root and nothing ignores them; the Maven root scaffold writes the .gitignore that stops it.

### Session 116 — What the Java walk found — the first ten minutes

**Releasable: no.**

Fix the four things the Java/Maven walk hit before a line of code was written, and correct the two UAT documents where the walk proved them wrong. (1) The driver's plan instruction lists the members a work plan carries and never mentions `modules`, which driver.ts refuses the declaration without in a multi-module solution -- so an engine following the instruction it was given is refused every time, and a second identical refusal is a deadlock. (2) `dabbler bootstrap` run while a session is in flight but undeclared says its files are left for the land to commit; the declaration then refuses the dirty tree, twice, which is a deadlock -- before the declaration the operator is who commits them, and the message must say so. (3) The recommended answer to the testing-suites decision could not be taken in a repository with no dabbler.yaml (it refused, naming two causes and not the real one), and once bootstrap had written the file WITH a maven suite in it, answering again appended a second identical suite. (4) The documents: neither says to run `dabbler bootstrap`, the .NET one tells the reader to hand-write a state file the router owns, and the Java one has the reader write Item.java two steps before the session whose plan says to write it -- which cost that session a blocking Major and a dispute.

### Session 117 — The ignore rule that never fires

**Releasable: no.**

Make session 115's Maven ignore rules reach the flow they were written for. Re-walking the corrected walkthrough on the router built from session 116 showed the fix never fires: the walkthrough now runs `dabbler bootstrap` first (which is session 116's own correction), bootstrap writes .gitignore carrying its .dabbler/ rule, and rootFilesMaven's writeIfAbsent then skips the file -- so target/ and .flattened-pom.xml stay untracked inside the module's code root and the same tree still packs to a new dev version every time (measured: 0.1.0-dev.20260907.1.ga6aac5f, then .2.g6bf2ac2). A .gitignore is a list of independent rules with no owner, not a document this framework authors, so the scaffold ensures the rules the way ensureGitignore already does for bootstrap's own: append what is missing, leave an equivalent rule alone, create the file only when there is none.

### Session 118 — What the framework writes before a session declares

**Releasable: no.**

Say what the framework's own writes mean for a session that has not declared yet, wherever the framework makes them. Session 116 fixed this for dabbler bootstrap; the walk of 2026-09-07 fell into the same hole one verb over, because `dabbler session start` raises the testing-suites decision and answering it writes the tracked dabbler.yaml, after which the declaration refuses the dirty tree with nothing having warned that it would. The predicate bootstrap grew inline -- a session is in flight and has not declared its task -- and the sentence that follows from it move to writers.ts beside readTaskDeclaration and declareSessionTask, which already own what a declaration is; bootstrap reads them instead of its own copy, and `dabbler owed answer` reads them after an answer that wrote a tracked file (the suite declaration and the packaging pair, not a grant and not the git remote). No new gate and no framework commit: the declaration's refusal is right, and session 94 settled that the framework does not commit mid-session.

### Session 119 — The sibling a Maven module cannot consume

**Releasable: no.**

Make a Maven module able to consume a sibling as a package, which it never could. `module pack` runs one reactor deploy per module and writes the module's jar and POM into packages/; the deployed POM still names com.example:solution-parent at the same dev version (the flatten plugin the scaffolded parent manages runs in resolveCiFriendliesOnly, which resolves ${revision} and keeps the parent), and that parent POM is deployed nowhere. A consumer resolving the sibling reads its descriptor, follows the parent and finds nothing: 'Could not find artifact com.example:solution-parent:pom:0.1.0-dev... in modules (file:///.../packages)'. The seam gains a way to say what a FEED needs besides a module's own artifacts -- for Maven, one non-recursive deploy of the root parent POM under the same version into the same file repository, proven by hand in the walk's repository to make the failing build pass; for .NET, nothing, because a .nupkg names no parent.

### Session 120 — What a focused checkout unavoidably holds

**Releasable: no.**

Stop the exposure gate refusing the checkout a module session is meant to run in, and correct the walkthrough that sends a reader to the wrong one. Walking the app module in its focused clone, the close refused for 1603 bytes of module 'model' and 1223 of 'store' -- and what the clone held of them was two pom.xml files, one .flattened-pom.xml and two contract pages, with no source at all. Git's sparse checkout is in cone mode, which materialises every file directly under a directory it keeps, so asking for modules/model/contract/ brings modules/model/pom.xml along; and the flatten plugin writes .flattened-pom.xml for every module in the reactor when the run of record builds at the root. siblingBytes counts both. So no Maven module session can close from a focused checkout, which is the checkout the design requires. The manifest is taught to measure a sibling's SOURCE: the contract folder as today, and now neither the ecosystem's build files nor anything the repository ignores. The walkthrough gains what this walk proved twice: a module session starts with `session start --module <slug>`, which makes the clone and registers the session in it, and a session started in the full checkout cannot close once a sibling has source, because the exposure gate refuses and no grant can help -- a grant widens a focused clone, and the full checkout is not one.

### Session 121 — Two ways in — the seat and the keys

**Releasable: no.**

Give both UAT walkthroughs a Prerequisites section in three parts -- what every run needs, then a GitHub Copilot seat, then direct API keys -- because the documents currently assume the keys and treat a seat as a mistake, which is backwards for the staff who have a seat and no keys at all. The seat half carries the facts that decide what a run costs, each read out of this repository rather than supposed: --model is required on a seat because resolveOrchestratorIdentity refuses a model the registry cannot resolve and a multi-provider seat's label is not trusted; the premium_request_weight of every confirmed model in packages/router/copilot-catalog.lock; and the fact that seatLadder takes the confirmed catalog minus the engine's provider, so the verifier is always a different provider from the engine and the ENGINE-verifier pairing is what decides the bill. The keys half states the three DABBLER_* variables and per-token vendor billing. Neither half names a key value, a seat id, or a price in money.

### Session 122 — The suite that takes the machine

**Releasable: no.**

Restore the two protections that kept the test suite off the operator's machine, and record what is not yet explained. Session 76 put every test worker at below-normal OS priority so its git and node grandchildren inherited it; that setup file was deleted with vitest.config.ts when session 88 retired vitest, and nothing replaced it, so the suite has competed with the operator's keyboard ever since. Session 96's git-spawn constraint still holds, but it recognises a walkthrough by the filename pattern walk-*.test.ts, so the exemption that replaced --test-concurrency widened from six files to eight without anyone deciding it should. This session gives no-git.ts an explicit list of the files permitted to build repositories and the priority policy it lost, audits both from a new control run by the lint gate so neither can lapse silently again, corrects dabbler.yaml's two stale claims about the suite, and writes the measurement into a design note that states plainly that the jump from 40s to 102s between sessions 98 and 99 is not explained. No shipped behaviour changes and nothing is published.

### Session 123 — The principle, and the three commands the UI does not have

**Releasable: no.**

Record the operator's principle about who owns a command, audit both UAT walkthroughs against it, and give the module row the one command the audit found missing. The principle, stated 2026-09-08: a command that is constant, or constant with parameters the framework can determine, belongs to the framework when it is lifecycle-timed and to the UI when it is optional or ill-timed, and to a human only when it needs a human's judgement. The audit of docs/uat/uat-dotnet-json-solution.md and docs/uat/uat-java-json-solution.md goes into a design note: most of what the walkthroughs ask a person to type is already a button (Set Up New Project, New Module, Answer Owed Decision, Show Impact), the manual commit after bootstrap is dead text because bootstrap commits its own scaffold when no session is in flight, and three commands genuinely failed the principle -- Start Session without a module (moved to session 128 with the clone's deletion, after design rounds 10 and 11 moved the wall from the disk to a hook), the pull-back of a module session's work (eliminated with the clone), and a pack the operator cannot ask for from a module row, which this session builds: Pack Module on the Solution Explorer's module row, running dabbler module pack <slug> through a pack verb added to the router's in-process contract. No walkthrough is rewritten here -- session 124 does that, after 129, in three registers. Nothing is published.

### Session 125 — The policy — what a module session may touch, written once

**Releasable: no.**

Write the policy that says what a module session may touch, once, as a compact JSON record the hook scripts of sessions 126 and 127 can read without starting Node, and the one pure function that decides a tool call against it. The policy is derived from moduleScope in packages/router/src/agency.ts and never declared: the allowed roots the scope already computes; the protected paths the engine may not write whatever the scope says (the ledger pair under the sessions directory, docs/modules.yaml, and the framework's own record and projection under .dabbler/ -- the record at .dabbler/runs and the projection at .dabbler/solution, and not .dabbler/scratch, which is where the framework asks the engine to write its answers); every sibling's roots with its owning slug and its contract folder, so a denial can name them; and the short destructive list (git push --force, git reset --hard, git checkout -- ., git clean -f, recursive deletion of the root), each as one regular expression the same in TypeScript, PowerShell and Git Bash. It lives at .dabbler/runs/s<N>/policy.json, which the machine already owns, and is written at the moment the session's modules reach the record: today that is the declaration (the driven plan's modules member, or session declare --module) and session start --module, which 128 folds into one start; a one-module solution writes no file and changes nothing. The decision function answers allow or deny with a structured reason and three rules and no fourth: a write outside the scope or to a protected path is denied, a destructive command is denied, and a read of a sibling's implementation is denied softly with the reason that names the module, its contract folder and the self-grant verb. Everything else is allowed, and every input the function cannot read -- no policy, a malformed call, an unknown tool, a path outside the repository -- is allowed and marked unobserved. The first step instruction of a module session carries the allowed list as a scope field, and dabbler session scope prints the same list on demand. No hook is installed, no bootstrap file changes, and nothing is published: 126 and 127 enforce what this session states.

### Session 126 — It just works — the terminal that tells you, the Work Explorer that keeps up, the suite that leaves the machine alone, and no hooks

**Releasable: no.**

Session 126 fixes the four things the operator saw go wrong while session 125 ran, in the order the plan gives them, and adds no machinery. (1) The Work Explorer repaint miss is REPRODUCED before it is fixed: the router's own record writes (run.json, plan.json, step-execution.jsonl, sessions.json) are replayed through the extension's real watcher-to-cache path -- ProjectionCache.get keyed by projectionCacheKey, called on each file event the way extension.ts calls treeProvider.refresh() -- until the cached rows disagree with a fresh projection under an unchanged key; the sequence that reproduces it and the cause seen are recorded in docs/design/option-a-poc.md under the proof, and the cause seen is what is fixed (the prime suspect is ProjectionCache caching a FAILED projection under the same key as a good one; if it is that, the fix is one line, and if it is something else the fix is that). (2) The Dabbler terminal, four changes in dabblerTerminal.ts: the poll also reads the ledger's in-progress row and prints the SESSION <N> banner the moment the row appears, before any run record exists, followed by the kind line (focused module=<slug> scope=<the policy's allowed list> from the row's checkout and policy.json, or global scope=the whole repository; in the repository's own window during a focused session, one line from the module-session marker naming the module and its folder); the voice rule reads S<N>: framework while a session is known; and when run.seq moves the poll reads driver/instruction.json and prints step <step_id> with the first sentence of the ask, or rejected <step_id> with the first reason, nothing for wait or done, each once. The presentation rules stand. (3) The cap returns: --test-concurrency=4 goes back into the typescript suite command in dabbler.yaml, the comment above it and suite-cost.md's paragraph against the cap now say that the seam made each storm smaller and the cap keeps the box usable, keeping the sentence check-suite-cost.ts reads; one full run at 4 is measured and written into the table, and if it exceeds 2x the uncapped 157-179 s the number becomes 8 and the table says so. (4) No hooks: installStopGate becomes removeStopGate, run at both places the install ran (session start for a claude-code registration, and bootstrap under CLAUDECODE), removing only the entry the framework wrote and never another hook; hookStop, stopGateDecision, the hook-stop dispatch and its description, the stop-gate-continued event, this repository's .claude/settings.json entry, the sentences in docs/driving-a-session.md and docs/design/command-ownership.md, and their tests go; the declaration gate's before-work exemption for .claude/settings.json covers the removal's own edit as it covered the install's; the git pre-commit guard stays. Five tests, one per behaviour: the projection cache handed a failed projection then a good one under an unchanged key yields the good one; the terminal prints the banner and the kind line from an in-progress ledger row with no run record; it prints the step line once when seq moves onto a step and not on the next poll; its rule carries the session number while a session is known; bootstrap and start remove a Stop entry they installed before and write none. No new module, no new control check, no version bump. Not releasable.

### Session 127 — Focused or global — the plan says which, one click starts it, the framework pulls

**Releasable: no.**

Session 127 makes a session focused or global with the plan saying which, makes the focused folder feel like a module repository, marks the modules in play, and trims what the hook plan and the debug overlay left behind, in the order the plan gives them, adding no module. (1) The kind from the plan: extractSessionTitlesFromPlan also reads the first `Module: <slug>` or `Scope: whole repository` line under each session heading, the planned row and the Work Explorer's planned session row carry it, and session start derives the kind -- focused when the solution is multi and the plan names exactly one module, global otherwise -- with --focused and --global overriding it (--focused refused with a plain reason where it cannot apply, --module accepted and made to agree with the plan), session drive taking the same two flags, a global session in a multi-module solution writing no exposure manifest and no policy, accepting any modules in the declaration and running no exposure gate at the close, said on start's output and the terminal's kind line; and a start in a focused folder whose module is not the plan's module is refused by name, with Start Session not offered there. (2) The folder kept: EXISTING_CLONE becomes reset (kept, fetched and reset when clean, refused when dirty, never deleted); openModule records the repository's path in the clone's marker; close run in a clone pulls the repository forward after its own push with git pull --ff-only, only on a clean tree, never refusing, one line naming the command otherwise; session start in any checkout with an upstream and a clean tree pulls first. (3) One click: Start Session on the repository row when the next session is focused, and Start Focused Session on the module row the plan names, run module open in-process, write the start request to the clone's .dabbler/start-request.json and open the window; an extension activating on a fresh request consumes it and runs runStartSession with those choices; Open Module stays; a Resume Session command on the in-flight session's row runs dabbler session run. (4) The Solution Explorer marks the modules in play: project() adds inSession from the ledger row or the module-session marker, the projection is rewritten at start and close, the module row shows the session number, the milestone colour and ;active, and the repository window's Work Explorer repository row says a focused session is running from the marker. (5) Suites and modules: a suite whose covers and tests lie under one module's code roots is that module's suite unless it says otherwise, and in a focused folder a reached suite whose tests are not on disk is skipped and recorded as owed to that module's own session, never run and failed. (6) The debug grant and its overlay go (layDebugGrants, writeOverlay, OVERLAY_TARGETS, the Maven impl, the pack callbacks, Widen for Debugging, their tests); End Grant and module revoke stay; the grant decision's text ends with the permanent sharedFiles form; checkoutCone keeps a shared entry that names a directory whole. (7) policy.ts keeps the record, its writer and reader, the scope on the first instruction and session scope, and loses protected, writable, destructive, decide and SELF_GRANT_VERB with their test; judgeExposure's sibling-bytes clause becomes a line in the close record and its changed-path clause stays the gate; the scoped paragraph of the first instruction and one Hard-rules bullet of the managed body say that the other modules are here as packages and contract folders and that a sibling's source is asked for with --request-grant and a reason, and the bullet says session cancel --force is a person's verb. (8) Papercuts: rebaseline's repaired paths leave out the framework's bookkeeping and the candidate's files; an engine's cancel --force raises an owed decision; the before-work exemption for .claude/settings.json holds only when the registration recorded removing the hook; the terminal's step-line deduplication resets with the session; the bootstrap path of the hook removal gets its test. Tests one per behaviour: a plan section with Module: persister yields a focused default and --global overrides it while a one-module plan refuses --focused; a close in a clone pulls its repository forward and says so when it cannot; Start Focused Session writes the start request and a window activating on it opens the terminal with the sentence; the solution projection marks the in-flight session's modules from the ledger row and from the marker; judgeExposure records sibling bytes and still fails one changed path outside scope; a suite under one module's roots is that module's, and an absent suite in a focused folder is owed, not failed. No new module, no version bump. Not releasable.

### Session 130 — The UAT that tests the UI, and shows its own machinery

**Releasable: no.**

Session 130 walks the UI path through a multi-module solution and rewrites the two UAT walkthroughs as instruments rather than prose. The walk comes first and is the test: the .NET path and then the Java path are walked for real in scratch solutions outside this tree, each operation reached the way the operator reaches it -- the extension command that offers it, the router verb that command generates -- with every divergence recorded in a new walk record, docs/uat/uat-walk-findings.md, which also settles the four rows session 123's audit could not close from the code alone (New Module asking for four of a module's six values, the remote and the upstream nothing in the UI asks for, the hand-written plan that must be committed before the first start, and Troubleshoot running none of the prerequisite toolchain checks) and says plainly how many findings the walk produced. Findings that are document errors are fixed in this session's documents; findings that are product defects are recorded with their reproduction in the walk record and raised as decisions on the session's own log, in the operator's terms -- framework, UI, or person. Then docs/uat/uat-dotnet-json-solution.md and docs/uat/uat-java-json-solution.md are rewritten so that every numbered step carries three registers -- what the framework already did and at which lifecycle moment, what the operator does in the UI by exact command title and exact prompt answer, and what that operation runs underneath -- and a step that cannot fill the first two says so as a labelled gap in the operator's terms instead of blending into the shell; the stale manual commit after bootstrap moves into the first register, and docs/quick-start.md and docs/tutorials/csv-solution/csv-multi-module-walkthrough.md are reached in the same pass. One new script, packages/router/scripts/check-uat-registers.mjs, is the mechanical check the way doc-paths.mjs is: it holds every numbered step of the two UAT documents to the three registers or to an explicit statement of which are absent and why, holds every palette command title a document names to the extension's contributes.commands, and refuses a document that instructs a manual commit after bootstrap. No new module, no version bump, not releasable.

### Session 131 — The three that stop a first-time operator

**Releasable: no.**

Session 131 closes the three holes session 130's walk fell into in its first twenty minutes -- findings 1, 3 and 10 of docs/uat/uat-walk-findings.md, owed as D258, D260 and D267 -- because they are the ones a first-time operator meets before they have done anything wrong. First, a module made with the New Module button becomes a module that can be packed and can host a session: `create` in packages/router/src/modules.ts defaults the two values the four-box flow never asks for, taking `modules/<slug>` as the code root and the slug as the package, cased the way the repository already cases its module packages -- a sibling's groupId reused for Maven, a sibling's namespace and PascalCase reused for .NET, the slug verbatim when no sibling declares one. The defaulting sits in `create` rather than in the button, so `dabbler modules create` and the button are fixed in one place, the flow stays at four boxes, and an explicit `--code-root` or `--package` still wins; the two refusals that made this findable stay exactly as they are, because both are correct. Second, the .NET first pack stops ignoring its own build output: `rootFilesDotnet` calls the same `ensureIgnoreRules` the Maven side already calls, appending `bin/` and `obj/` with the reason stated once -- a source digest taken over unignored build output makes the same source pack to a new dev version every time, which breaks the pack's idempotence, the next declaration and the close's pull-forward. Third, the first pack declares the suite the ecosystem now names: bootstrap runs before any project file exists and honestly declares none, so `ensureRootFiles` -- the lifecycle moment the ecosystem becomes known, where the root build files for that ecosystem are already being written -- also writes that ecosystem's `testing.suites` entry through the existing `appendSuitesToProjectConfig`, and never overwrites a suite already declared. Three tests, one per step, no new module, no version bump, not releasable: the whole block ships once at 136.

### Session 132 — The rest of the first-run path

**Releasable: no.**

Session 132 closes the rest of the first-run path session 130's UAT walk fell into -- findings 2, 4 and 5 of docs/uat/uat-walk-findings.md, owed as D259, D261 and D262. None of the three stops a person outright; each stops one operation with a message about something they did not do. First, bootstrap commits the modules manifest it finds: `commitOwnScaffold` commits exactly the files bootstrap wrote, and in the walkthroughs' own order the modules are declared first, so `docs/modules.yaml` is untracked when bootstrap runs, stays that way, and the very sentence bootstrap prints about session 1 not being refused is wrong about the tree it is standing in. Bootstrap adopts an untracked manifest into its own commit and says it did. Second, the framework's own record comes out of the focused checkout's dirty count: `openModule` refuses a dirty clone over raw `git status --porcelain` paths, which include the session ledger `session start` itself wrote, so pressing Start Focused Session or Open Module a second time asks the operator to commit the one file this repository's hard rule says a person never touches. `materialPaths` is the rule that already draws that line for every other caller, so rather than writing it twice it moves down to `checks.ts` -- the one module both the close's gates and the checkout already import, and the only home that does not close the import cycle checkout -> gates -> exposure -> checkout the lint control refuses. Third, set-up asks for a remote: `runSetUpProjectFlow` asks where the project goes and what it is called, initialises the repository and runs bootstrap, and never asks for the one parameter the framework cannot determine, which the close's push, the close's pull-forward and every focused clone all need. `dabbler bootstrap --remote <url>` records `origin` and pushes the branch with an upstream, and the set-up flow asks one skippable question and hands the answer to it -- the mechanics in the router so the command line and the button are one writer. Three tests, one per step, no new module, no version bump, not releasable: the block ships once at session 136.

### Session 133 — The four papercuts, and the walk's own record closed

**Releasable: no.**

Session 133 closes the four papercuts session 130's UAT walk collected on its way past the three defects that stop a person outright -- findings 6, 7, 8 and 9 of docs/uat/uat-walk-findings.md, owed as D263, D264, D265 and D266 -- and then closes the walk's own record against all ten. None of the four blocks an operation; each of them tells a first-time operator something slightly untrue at the moment they are least able to check it. First, Troubleshoot runs the prerequisites both walkthroughs open with: the command offers six diagnostics and none of them is the toolchain -- git, node, the router itself, the ecosystem SDK, the Copilot CLI and the transport and key environment the walkthroughs' parts A and B split on -- which is constant, optional and diagnostic, the definition of the UI's bucket under the operator's principle, and the first thing a stuck operator gets wrong. A seventh item probes each one and reports what it found; the probing is behind an injectable seam so the report is a function of what was found rather than of the machine the suite runs on, and an environment variable is reported present or absent and never by value, because three of the six named here are API keys. Second, `bootstrap --project-dir` names the target's own `.dabbler`: `resolveRecordPath` resolves a relative `discovery.record` against `projectRoot()` with no argument, which is the working directory when bootstrap was told to act somewhere else, so the one discovery line bootstrap prints reports a file that was never going to be there while every other line of the same run names the project. The project directory threads through `freshnessWarnings` and `checkFreshness` to the one resolution, so the reader and the writer of that path still cannot disagree. Third, New Module's first box is titled `1/2` among four, so a person who reads the first title stops expecting the third. Fourth, the Maven pack's deprecation warning: `runPackDefault` spawns the ecosystem's build with `shell: resolved.isBatch`, and on Windows `mvn` resolves to `mvn.cmd`, which is the combination node deprecated in DEP0190 -- so a walkthrough promising four lines delivers six, three of them about a security vulnerability, and the day node turns the deprecation into an error the Maven pack stops working on Windows. `spawnProgram` in checks.ts already solves this for the asynchronous path, with `cmd.exe /d /s /v:off /c` and every argument quoted rather than a shell re-splitting a joined string; the synchronous callers get the same implementation rather than a second one. Fifth, `docs/uat/uat-walk-findings.md` records against each of the ten defects the session that answered it, so the walk's record closes with the work rather than outliving it. Two tests, because the rest are strings: Troubleshoot's prerequisite report over a missing tool and a present one, and `bootstrap --project-dir` naming the project directory's `.dabbler` in its discovery line. No new module, no version bump, not releasable -- the block ships once at session 136.

### Session 134 — What the verifier is told, and what it can see

**Releasable: no.**

Session 134 fixes what the verifier is told about its own job and widens what it can see. Three claims stopped being true in session 100, when `testphase.ts` went with the six-step workflow: no verifier has written or run a test since, and four places still say one does -- the managed body's *What comes back* and the scaffolded `dabbler.yaml`'s testing header, both template strings in `bootstrap/templates.ts` from which `AGENTS.md` is generated; `drive.ts`'s `phasePreverify` comment; and, unlisted in the plan but the same false sentence in the one place an operator reads it rather than a maintainer, the refusal `dabbler test-evidence --stage preverify-targeted` prints from `cli/testEvidence.ts`. All four say the same true thing afterwards: the tests that run are each step's own checks and the complete suite as the run of record, and the verifier reviews without writing or running one. Second, the verifier is asked about the tests it can see. A section in `prompt-templates/verification.md` asks it to assess the tests the session added or changed and, where a behaviour is untested or a case is missing, to name that case as concrete inputs and preconditions rather than as prose -- scoped to the tests in the diff, because on the API transport there is nothing else in front of it, and filed under NITS, because a proposal for another case is an improvement and not a defect and a Minor-only round does not buy another one. A genuinely missing spec-promised test stays an Issue exactly as it is now, and the section says so in as many words so the two are not confused. Third, the verifier sees the code around the change. `assembleEvidence` builds the round-1 diff at git's default three lines of context, so a modified file arrives as hunks while a new one arrives whole; measured over sessions 100-127 the seat verifier, which can read what it likes, raised 1.30 blocking findings a session against the blind API path's 0.53 on a slightly higher total, so what blindness costs is not detection but the confidence to grade. The diff is rendered at a ladder of context widths, widest first, and the first render that fits the evidence cap is the one that is sent; the ladder's floor is git's own default, so a session too large for the widest context narrows automatically instead of failing the round, and a session too large for the floor still fails exactly as it does today. `assembleFixDeltaEvidence` is built the same way and gets the same treatment. One test, because the first two steps are text and the ground rules refuse source-text assertions: an evidence bundle whose wide-context render would exceed the cap is rendered at a narrower context and comes back under it. No new module, no version bump, not releasable -- it changes the evidence every round in every repository is assembled from and the prompt every verifier reads, and holding it unreleased through 135 and 136 buys it two more sessions of real verification rounds in this repository before a seat ever sees it.

### Session 135 — The direct-API verifier can ask for a file, and .NET gets a root

**Releasable: no.**

Session 135 gives the direct-API verifier the one thing the seat has always had -- it can ask for a file -- and gives a scaffolded .NET solution the root `dotnet test` resolves. Across sessions 100-109 the Copilot verifier read 312 files in 26 rounds, twelve to a round against a budget of 40; it listed a directory once and searched nothing, so what the API path is missing is one operation and not three, and no vendor function-calling. The verifier's answer may carry a `file-request` block -- its own label beside `test-write` and `fix-write`, parsed by the same fence machinery, its paths checked against the same scope and counted against the same read budget, every decision written into the same agency record. Where the block asks for something the round may deliver, the framework reads the bytes itself and sends ONE further turn carrying them, and the second answer is the verdict: two turns, never a loop, so the cost is bounded at twice the payload, and fidelity is verbatim by construction because the framework read the file rather than being shown it. The turn is a `followUp` seam on `route`, dispatched against the SAME candidate the first turn used, so a second turn can never quietly become a second model. All of it sits behind `verification.settings.api_file_requests`, which defaults off: this session is therefore verified by the path it is changing, unchanged, and with the setting off a request block is recorded as refused and ignored and the round stays one turn. The record says which kind of round it was -- a grant that offers the read records `mode: tools` with `read` as its one granted operation, and every round that is offered nothing keeps `mode: none`, which is every round in every repository until an operator turns the setting on. `docs/driving-a-session.md` gains what the verifier may ask for on the API path and what the record says it asked; `docs/schema-reference.md` gains the agency block, which it has never documented, and the rounds schema's own description stops saying the direct-API path can never look. Separately, and sharing nothing with the above except a session that is not the release: the other half of D267. Session 131 measured that a multi-module .NET solution keeps its projects under `modules/` and writes nothing at the root, so `dotnet test` answers MSB1003, and closed the honest half by having `suiteForEcosystem` ask the root detector and `whyNoSuite` say why nothing was declared. The remaining half is the root solution file itself. `rootFilesDotnet` writes a `.slnx` -- plain XML a scaffold can write and a person can read, against `.sln` and the GUIDs no generator should invent -- listing the project files under `modules/` on exactly the parent POM's terms and carrying the same `add each as it gets one` note, with its SDK floor (9.0.200+) stated beside it where the operator meets it. It needs no new rule: `ensureRootFilesWithSuite` writes the root files first and asks the detector second, so the file it just wrote is what `detectDotnet` finds and the suite declares itself in the same call. Four tests. No new module, no version bump, not releasable -- the setting defaults off so nothing changes for anyone until it is turned on, and the scaffold's new root file reaches a seat with the rest of the block at session 136. The one real exposure is that the proposal parser already runs on every round including the ones granting no write, so a new label parsed there is code on the path of every verification; its refusal case is one of the four tests for that reason.

### Session 136 — The suite the operator cannot work through

**Releasable: no.**

Measure what the run of record actually does to the operator's machine, then cut the load rather than throttle it. Step one builds a sampler (packages/router/scripts/measure-suite-load.mjs) that runs a command while sampling CPU, disk queue length, free memory and the process tree -- every process with its OS priority class -- and runs it over the two run-of-record suite commands as they are declared in dabbler.yaml; the numbers and what they say go into docs/design/suite-cost.md beside its table, including whether the tree above the test workers is at normal priority while only the workers are below it. Step two takes walk-session.test.ts off the full-CLI child per job where the test is not about the child: jobs.startJob gains one injectable seam in the shape of journal.setGitSource, the CLI's dispatcher moves out of the entry file so it can be called without the entry's top-level invocation, and a test-support starter runs a job's verb in-process against the same argv, writing the same log and status file so the driver's wait, its poll and its collection are unchanged; anything that is not a re-entry of this router's own CLI still spawns, and walk-jobs.test.ts keeps the real spawn because it is the test about the child boundary. Step three follows from step one and only from it: if the priority courtesy stops at the test worker it moves to where the driver spawns a job, so every suite the run of record runs inherits it and the extension's mocha stops being the exception nobody declared, proved by a spawned child's reported priority class; if step one finds the tree already below normal, no code changes and suite-cost.md records that the priority theory was tested and was wrong. Not releasable: nothing here ships, and the run of record that judges this session is the first run of the new shape.

### Session 137 — The page a buyer reads, the heading an operator never saw, and the block lands

**Releasable: yes.**

Make the pages a buyer and a first-time operator read say what this product actually is, and ship the block. Codex comes out of the live documented surface -- the engine list in the managed body's templates, the --engine help, the quick start, the driving guide, the onboarding README and deck, the schema reference, the two UAT walkthroughs and the ACP walkthrough -- while the CLI keeps accepting and recording it, undocumented rather than unsupported, and every record that names it is left exactly as written. The Dabbler terminal's numbered heading is decided rather than relabelled: a chat-driven session puts no job output on the terminal and so never changes voice, which is why S133 was reported absent when the code was emitting it; the session decides the occasion a numbered heading is drawn on, takes it, and puts the session number on a job's rule where the framework's already has one. The activity-bar and settings titles become the name the marketplace uses, with the container id untouched, and the CSV tutorial is re-rendered from its generator. Then the pages themselves: the marketplace README still requires Python 3.11, a workspace .venv and pip install dabbler-ai-router, calls the extension a pure renderer of python -m ai_router.progress, organises the work into retired session sets, offers an operator a waiver that verify waive now refuses by name, and counts five close gates where GATE_CHECKS holds nine -- it is rewritten against the product that exists, the manifest's description and keywords with it, and a control in the lint chain keeps it that way. Modules -- the feature a .NET or Java team is actually buying, and the one neither page explains -- are described on both pages: a solution declared as modules, a session's plan naming one, the framework building that module a git-enabled partial checkout on the fly holding its source and its siblings' contracts and packages rather than their code, so the engine reads a codebase the size of the work rather than the size of the repository. The one image, a v1 tree reading Default 131 sets under alt text describing something it does not show, is replaced by two real captures. Releasable: this is the block's one release, and sessions 131 to 136 reach a seat with it.

### Session 138 — The deadlocks that were not deadlocks, and the consent that was not asked for

**Releasable: no.**

Repair four places where the driven lifecycle states one rule twice and the two copies have drifted, each fixed by making the second statement read the first rather than by adding a guard. (1) The publish and close stops carry the refusal they actually met -- read from the job's own log tail, exactly as the verification stop already does -- so the deadlock classifier stops comparing a string literal with itself, calling every publish refusal after the first an impasse and spending the session's one triage on it. (2) The publication decision is keyed to the version it authorises instead of the bare id 'publication', so an answer given for one version cannot silently consent to every release that follows it. (3) A run stopped at publish because an earlier phase's evidence is missing returns to the phase that makes that evidence, so the framework runs the verify, suite, commit and push steps the managed body tells an engine are not its own. (4) Releasability can be withdrawn after step (a) by a recorded act carrying a reason and an approver, which the close reports rather than absorbs, so a releasable session that must be abandoned has an exit that is not 'cancel'. Plus the two selection rules that were owed. Session 137's record is the fixture. Not releasable: this session rewrites the consent that gates a release, and a releasable 138 would ship itself through its own new consent code at its first and only use; session 139 ships it.

### Session 139 — The release that carries the deadlock work

**Releasable: yes.**

Ship the release that carries session 138's four repairs to the driven lifecycle, and be the first session in which the repaired publish path is driven by the framework rather than recovered by hand. The one version this repository declares moves from 2.0.18 to 2.0.19 in version.json and is stamped from there into every manifest and the lock file, so the bump belongs to the session that ships it and no manifest is authored twice. The extension's changelog gains a 2.0.19 section that says what 138 changed in the terms an operator reads: a stop that names the refusal it actually met instead of a constant, so two unlike refusals stop being one impasse and each reaches its own triage; a publication decision keyed to the version it authorises, so an answer given once for one release cannot go on consenting to every release after it; a publish refused on an earlier phase's evidence that goes back and makes that evidence instead of handing a person five verbs the managed body says are not theirs; and a releasability that can be withdrawn on the record, with a reason and an approver, so a session that was meant to ship and did not has an exit that is not cancel. Nothing else changes: no test is added, because the proof of this session is a published packaging row and what the Marketplace serves, and an assertion over the publish path here would assert the very thing the session exists to find out. The publish runs in the framework's own order after the verification round, the run of record and the land; the tag is made by dabbler release, which raises the publication decision for 2.0.19 and waits for it, and dabbler release --verify-install afterwards is the check that a green workflow and a served extension are the same fact. If the publish exposes a defect in 138's work, this session fixes it, bumps again and ships again on its own record rather than deferring a fix nobody has shipped behind a release nobody can install.

### Session 140 — The phase an operator can read, the step they can see, and the second release

**Releasable: yes.**

Make the two surfaces that report where a session is agree with each other and with the record, and ship the result. The Dabbler terminal writes a `step` line for every instruction and an operator never sees one, so this session measures why before it changes anything, records the finding, and fixes the cause -- including the seq that is marked as said before the instruction is read, which drops a line permanently the first time a read comes back empty. The phase the record calls `steps` becomes `work`, which is what the Work Explorer has called it all along: the enum gains the new name, writers emit it, readers still accept `steps` from every run already on disk and nothing rewrites a record that exists, exactly as `ROW_WAIVE` is retired. The terminal and the Work Explorer are then held to naming the same step, at the same seq, from the same instruction.json, because two surfaces fed by one record that disagree leave the operator no way to tell which is lying. `divider` takes the banner's milestone tone so every heading in the terminal is one family -- the operator's presentation call, recorded here so it is made rather than re-argued from the comment that states the old one. The extension manifest stops declaring `dabbler-ai-router` and `yaml` as runtime dependencies its bundle already contains, so a plain `vsce package` gives the 70-file answer that `--no-dependencies` gives today and an operator who types the obvious command does not get an extension a hundred and sixty times too big; the stamper follows the declaration into devDependencies, and the move is abandoned on the record if esbuild cannot resolve the workspace dependency from there. A session-scoped accountability signoff stops outliving its session as an open question offering to undo shipped work: at the close, one still open about the closing session is re-asked in the form that is still answerable, and it stays a person's to give. The release is 2.0.20 rather than 2.0.19: `publication:2.0.19` is ANSWERED `not yet`, and an answered id is settled, so the number 139 prepared can never be consented to again -- that is a finding about held releases and it is recorded, not worked around, and this session spends the next number and writes its own notes. Finally the VSIX is built here, installed, and one real session's steps are watched through the terminal, because a rename that reads correctly in a test and wrongly on a screen is what the assertions cannot catch.

### Session 141 — The clone that arrived holding one file, and the window that listed six sessions it could not run

**Releasable: no.**

Make the framework survive a host that answered "which branch is the trunk" before the operator did, and make a module's checkout show only the sessions that run in it. A focused checkout cloned an origin whose host default named a README-only placeholder, landed on it, and found no docs/sessions/sessions.json -- so the extension saw no repository, rendered Set Up New Project, and never consumed the start request: no session, no engine, no sentence saying why. resolveTrunk in journal.ts becomes the one reading of which branch is the trunk -- the branch HEAD is on when origin has it, then origin's default, then origin's only branch, then a refusal naming the candidates -- and localGateReceipt and candidateTrunk call it instead of each spelling master for themselves, which is ground rule 3 with the drift visible. No branch name is spelled anywhere in the fix. The load-bearing change is the refusal rather than the ordering: openModule returned success on a clone carrying no framework record at all, so a placeholder default, a --branch typo and a cone that lost docs/ failed silently and identically; it now refuses, names the branches that do carry the record, and says when the two share no history, which is the signature of a host-initialised placeholder rather than an earlier state of the work. The comparison is with the repository rather than a constant, so a project set up and never started is not refused for being early, and bootstrap says it at the push, the earliest moment the host's answer and the operator's both exist. The Work Explorer then stops reading modules[0] as a session's module and groups by the kind and module the projection already computes, so a checkout renders the sessions that run in it, flat, with its own count and one Information row naming how many run elsewhere. Finally AGENTS.md's environment section stops naming npx vitest run --root packages/router, a command this repository has not used for as long as the TypeScript suite has existed, because a stale command in the one file every engine reads is a trap of the same family as the one this session is fixing. The work of steps 1 through 4 was written once outside any session, committed as 0ae5d4d3, and force-pushed off master unreviewed; its diff is preserved outside the tree at D:/tmp/session-141-recovery/0ae5d4d3.code.diff and is used as a reference so the session does not re-derive what was already worked out, which changes nothing about the review because the verifier reads this session's own diff either way.

### Session 142 — The heading an operator can read, the placeholder branch the framework offers to fix, and the release that carries both

**Releasable: yes.**

Three things, and the third ships the first two. The Dabbler Terminal's voice headings read `S140: framework`, a label dropped into a rule rather than part of it; `numbered` in dabblerTerminal.ts becomes the session number, a single U+2500 light horizontal and the voice -- `140 ─ framework` -- so the separator inside the label is the character the rule is made of, and because one function names both the framework's voice and every job's, every heading follows from the one change. That is presentation and the operator's call, and it changes what a heading looks like and not when one is drawn: a rule is drawn on a change of voice and a session banner sets the voice without drawing one, so this session also measures how often a rule actually draws across one real session and records the number, changing nothing else -- if the answer is that an operator essentially never sees the heading, that is a finding for a later session and not a second change smuggled into this one. Then the placeholder branch: a host that creates the repository answers "which branch is the trunk" before the operator does, and session 141 made the framework survive that -- resolveTrunk reads the answer rather than guessing it, openModule refuses a checkout carrying no record, and bootstrap says the mismatch at the push -- but it refuses and explains and there it stops, leaving the operator a correct diagnosis and a manual git problem. So the framework offers the fix and a person chooses it: bootstrap's detected mismatch becomes an instruction with the choice in it rather than a diagnosis, both answers offered because the framework does not know which branch the operator wants and 141's rule is that no branch name is spelled, and the answer is executed by a framework verb, `dabbler repo retrunk --to <branch> --approve <who>`, which runs the git, writes each command to the Dabbler Terminal as it runs it so the operator sees what was done to their remote, records the approver, and prints the one part no git command can do -- making the branch the remote's default -- as an instruction to the human naming the setting and the page. The engine never types the git itself, because deleting a branch at a remote is exactly the kind of act this repository keeps on the record with a name against it, and the two answers are not symmetrical: choosing the record-carrying branch deletes a README-only placeholder and costs nothing, while choosing the placeholder means the branch that carries the work must become it over a history they do not share, which is a force-push, and a prompt that offered both as though they were the same act would be collecting consent for something it had not described. The two sites 141 left on the shorter reading then take the whole one: candidateTrunk calls resolveTrunk, because a local branch origin does not have sends phaseGateWait to poll a ref that will never move -- the original bug in miniature -- while localGateReceipt keeps headBranch with the reason written down, since a receipt must name the branch that was actually tested, which is the difference between a rule with an exception and a rule with drift. Finally the release, 2.0.21, a patch because every change in it is a fix to behaviour an operator already had: version.json stamped through `npm run stamp:version`, with an extension changelog section saying what 141 and 142 changed in the terms an operator reads, so the staff who hit the placeholder-branch trap get the fix from the Marketplace rather than from a checkout.

### Session 143 — The terminal an operator actually reads

**Releasable: no.**

Hold the Dabbler Terminal to one rule, because it is the surface the operator watches through every session and it currently formats what the framework says about itself three different ways depending on which part of the framework is saying it. First the step line an operator reports never seeing: session 140 made the terminal announce each instruction from instruction.json, its unit test passes, run.json carries the seq the reader matches on, and it is still not on the screen -- so this session reproduces it before it changes anything, replaying a real session's own sequence of records through the real terminal and checking that the BUILT bundle carries the emission at all, which is the failure this exact line has had once before. A fix written against a symptom nobody could produce is a fix nobody can judge, so if it does not reproduce the step records what was observed and changes nothing. Then MILESTONE_PHASES goes: it lists eight phases and lineTone paints every other one plain, so a single session reads blue, blue, plain, blue, plain, plain, blue, blue, plain, blue as it moves, and preverify, dispositions, fix and publish -- the phases where a session stops being routine and an operator most wants to catch it -- are among the plain ones. A phase line is the framework saying where the session is, and where the session is is always worth the same weight. Then one gate renderer: session.ts writes `- <name>  PASS` and packaging.ts writes `[<mark>] <name>` under a comment already claiming they are the same three marks the close prints, which they are not, so one function renders a gate row and both call it -- a check mark at the front, the name, `(N/A)` after the name for a gate that did not apply, and the skip explanation dropped, because it is the longest text on the busiest screen and it explains something that did not happen. Finally the colour, and it goes into the bytes at the terminal rather than into the log: gate rows and suite output both arrive as a job's bytes, and having the router emit ANSI would put escape sequences into every close.log and run-of-record log on disk while having the terminal render gates from a record would say them twice, once from the record and once from the bytes the job wrote anyway. The terminal paints marks as the bytes pass, which is not a compromise but the only option node --test leaves -- it writes its own marks and there is no record to read them from, so the mechanism has to exist regardless, and once it does the gate rows are one more shape it recognises. What it may touch is bounded and the bound is the point: it paints a MARK anchored at the start of a line and never the prose after it, because a renderer that recognised phrases in another component's sentences would be a contract nobody declared and the first reworded message would break it, while a renderer that recognises a glyph in the first column is reading punctuation, which is what punctuation is for.

### Session 144 — Whether the model we asked for is the model that answered

**Releasable: no.**

Answer whether the model the framework asks for is the model that answers, so session 145 can offer an operator a list of models honestly rather than collecting a choice the transport underneath might quietly ignore. This session's plan was written against a premise that reading the code disproved, and it adapts rather than building what is already there: the plan says what was asked for and what answered are two facts of which only one is recorded, and in fact `RouteResult` has carried `served_model_id` for some time, `verify/rounds.ts` already writes `requested_model` beside `served_model` on every round -- under a comment naming the 364-request session as the reason -- `metrics.ts` already keys a summary on the pair, and the API transport already compares them per call and writes a NOTE when they differ. What has never happened is the reading. So the measurement comes first and it costs nothing: the Copilot seat catalog on disk already holds `echoed_model` for fifteen models, recorded by the probe `dabbler copilot` runs, and every one of the fifteen echoed exactly the id it was asked for -- which the plan's four provider calls would only have repeated more expensively, and seat calls are priced. That finding is recorded WITH ITS BOUND stated, because an echo is the seat's own account of itself and this framework already says in its managed body that the seat label is not trusted; the API transport's `served_model_id` is read out of the provider's response body instead, which is a different and stronger kind of evidence, and the two must not be written down as though they were the same. Then the two real gaps. A reading that answers, per transport and per model, whether the record says the flag is honoured -- honoured, not honoured, or NOT KNOWN, because a model nobody has ever asked for is a different fact from one that answered as something else, and collapsing the two is how 145 would come to show a confident list it has no evidence for. And the round: it records both models and says nothing when they disagree, so the only place a substitution surfaces today is a stderr NOTE from inside one transport, which reaches whoever was watching that process and nobody else. The round says it. It does not refuse -- a provider substituting a model is a fact about what was bought rather than a verification failure, and stopping a session mid-round for it would cost the operator the round they had already paid for while telling them nothing they could act on until it finished. Finally session 145's own section of the session plan is corrected, because it was written against the same false premise and a plan that asks a later session to build what already exists is a trap of exactly the kind this repository keeps writing down.

### Session 145 — The configuration an operator sets once

**Releasable: yes.**

Give the operator one place to see and set what a session is run with, and let it say only what the record can support. Most of the machinery exists and none of it is reachable: `selection.ts` resolves a role against registry candidates, `route.ts` holds cross-provider verification as an invariant of dispatch, `discovery` dates what it enumerated, and every one of those decisions is made by a file somebody has to know exists while the pane open in front of them all day says nothing about any of it. So this session adds a collapsible Configuration section to the Dabbler AI Orchestration pane, and it builds the section the way every other surface in this repository is built -- the router decides and writes the reading into the solution projection, the extension renders it and re-derives nothing, because two implementations of one rule disagree eventually and the disagreement arrives as a row nobody can explain. Engine and transport are TWO controls over two settings, not one control over both: `--engine` names who orchestrates and `DABBLER_TRANSPORT` names how a provider is reached, they have already overridden each other once here at the level of an environment variable, and a single Copilot-or-Claude switch would reproduce that a level up where it is harder to see. The transport row therefore carries the layer that decided it -- flag, environment variable, overlay, or the bundled default -- from one reading in `config.ts` that `resolveTransport` becomes a projection of, so a choice that something above it would shadow is shown being shadowed rather than silently lost; and where only one engine CLI is installed the pane chooses it and SAYS that it chose it and why, which is the difference between a default and a thing that happened to you. Nothing probes when the section opens, ever: the registry is a dated record, the pane reads it and names its age from `discovery.freshnessRows`, and refreshing it is a thing the operator asks for on a row that says what the ask costs. The two constraints on the verifier are surfaced rather than invented -- cross-provider review is already an invariant and the pane shows the reading that enforces it instead of a second copy that would drift, while the capability floor, which has no home yet, gets one as an ORDERED TIER declared in the registry: data a vendor's next release can revise, not a judgement about capability compiled into a function where it would quietly go stale, and a model the registry says nothing about stays eligible because an absent record is unknown and never unsupported. And no model is offered as though the record vouched for it when it does not. Session 144 left the reading -- `modelFidelity`, three answers and not two -- and this session consumes it rather than re-deriving it: observations are gathered from the evidence that already exists, the requested/served pair every verification round records and the seat catalog's echoes, weighed asymmetrically as 144's measurement requires, so that most of the list reads NOT KNOWN and reads as that rather than as approval. The release is the last step, and it amends the plan's number rather than following it: the plan names 2.0.23 while also calling this a minor rather than a patch, and 2.0.21 is the tag this repository currently carries, so the honest reading of its own words is 2.1.0 -- a surface an operator did not have before -- stamped through `npm run stamp:version` with a changelog section covering 143, 144 and this session in the terms an operator reads.

### Session 146 — The models there are, and what they cost, read from where they are stated

**Releasable: yes.**

Make the code agree with what the models and their prices actually cost to find out, and fix the defect 145 shipped with, which is the same mistake one layer up. Every model list this framework needs is free to obtain on all three surfaces, and `docs/model-and-pricing-sources.md` already says so with the commands that re-measure it -- what is stale is the code's own vocabulary, and it is stale in a way that has now misled three engines into reasoning about the cost of finding out what exists. The Copilot seat states its own models over the protocol: `session/new` answers with `models.availableModels`, every model the seat can dispatch with its cost, its modes and its options, and `acp.ts` has been keeping that reply on the connection all along. So this session takes the seat's enumeration from that reading rather than from a maintained array in the lock file, and keeps the prompting probe for the one thing only it can establish -- that a model ANSWERS on this seat, which is entitlement and not existence, and never in an automatic path. The catalog's cost fields say which billing platform their unit belongs to, because premium requests are the legacy platform and this seat has been billed in AI credits per token since 2026-06-01: `seatCost.ts` already reads what was really spent, and a sampled premium-request weight is not a price and must never be rendered as one. Because enumeration is free, the refresh becomes automatic where it was only ever a warning: `discovery.max_age_hours` has declared 24 since it was written and nothing has ever acted on it, so a session that starts against a record older than that refreshes it before its work -- best effort, never blocking, and with no priced call anywhere in that path, asserted by trapping the one that would. A model the fresh record no longer serves is MARKED and never deleted, because one bad enumeration must not be able to remove a verifier: the entry stays, says when it was last seen, and stops being offered. And 145's defect is fixed where it belongs -- both model rows in the Configuration pane enumerate the direct-API registry on every transport, so a machine with a Copilot seat and no provider keys reads "nothing resolves" while its catalog holds eighteen working models; the enumeration belongs to the transport, as `selection.ts` has said in its own header from the day it was written, and `resolveRole` already takes candidates from either one, so the fix is one function rather than a redesign. The release is the last step: 2.1.0 is stamped and was held by the operator at the close of 145 precisely until the pane is right for a seat, which is what this session makes true, so the changelog gains what 146 changed and the held publication decision goes back to the person whose decision it is.

### Session 147 — The stop a developer can act on

**Releasable: yes.**

Make a stop something a developer can act on. A stop is the moment the framework hands the session back to a person, and today it hands them one sentence written for ten unlike situations: `Next: you. Read the round's reason above and put it right, then <resume>.` Every fault the operator named at the last one follows from that sentence being shared -- the reason it points at was never on their screen, "put it right" names nothing to put right, the command reads as starting something rather than continuing it, and it says "Next: you" over a stop whose actor was the engine, which is how a person came to be the second caller of `next` on a live loop. The framework knows all four of the things a person needs at the moment it stops -- what refused and in whose words, who acts next, what the choices are with what each costs, and the exact command that carries each one out -- so this session renders four rather than one. It starts by giving a stop a finer identity than its kind, because within `verification` alone a round that ended without a verdict, a dispute the framework refused to write, a cap terminal over unremediable findings and a cap reached over standing disputes are four situations with four actors and four next moves; each throw site names its own refusal on the record, and `recordDispute` hands back the words it refused in rather than an exit code, so the 16 KB evidence cap that stopped the last session says so where a person can read it instead of arriving as `(exit 2)`. Who acts becomes a field -- engine, operator, or either -- decided from the stop's own record rather than asserted in prose, and the choices become rows with a cost and a command, which is the shape `dabbler owed list` already uses for a question a person must answer; the stop's own owed decision is then built from those rows instead of keeping a second list beside them. The reason reaches the Dabbler Terminal from the record, so the sentence and the screen agree about what "the reason" is. A standing dispute at the cap -- the one stop a person genuinely cannot avoid, because the tie-break between a verifier and an engine is theirs -- reaches them as an owed decision carrying the finding, the grounds, the evidence and the options, answered with the verb they already use, and it is raised before the verification job that would only refuse, so asking costs nothing. And no surface offers a person a button that runs the engine's command: `Resume Session` is withheld while the stop is the engine's to clear, because the one-caller rule is what keeps two drivers off one instruction, and it stays where the stop is genuinely the operator's. What this session does not touch is who decides anything: the verdict stays the verifier's and the tie-break stays the operator's, and nothing here adds an approval, relaxes a gate or writes a verdict. It carries its own release, 2.1.1, because 145's work has already gone out in 2.1.0 and this is the surface an operator meets every time a session stops.

### Session 148 — Session 148

**Releasable: yes.**

Stop the Copilot seat catalog from discarding the seat's own free statement of what it can dispatch, and stop the refresh from buying a cost it is already told. The seat's ACP enumeration carries copilotEnablement and copilotUsage for every model it lists, free and with no prompt sent; the parser reads both, and adoptSeatEnumeration then writes ENABLEMENT_UNCONFIRMED over the first and keeps only the second. Because explainRoleCandidates offers a role nothing but confirmed entries, a model the seat listed this morning is withheld from the Configuration pane and from selection until somebody spends a billed turn per model to re-establish what the seat already said -- which is how claude-opus-5 and claude-sonnet-5 came to be absent from an operator's pane on the day their seat began listing them, and why the verifier has been falling past gpt-5.6-terra and gpt-5.6-sol to its fourth choice. This session gives the seat's own word a name of its own rather than promoting it: a third enablement state, listed, meaning the seat states it can dispatch this and no probe has answered, distinct from confirmed, which stays what a real turn established and is never downgraded by an enumeration. Selection and the pane accept both, so a seat's list reaches an operator on the free 24-hour clock it is already refreshed on, while the probe keeps the one thing only it can establish -- that a model actually answers, and which model answered, which is fidelity and is what echoed_model records. The refresh's cost projection then reads the seat's stated multiplier instead of the sampled one, because docs/model-and-pricing-sources.md has recorded since session 146 that the samples are measurably wrong where the two disagree and that a sample is bought with a billed call that establishes nothing new. The release is 2.1.2, a patch, because every change in it is a fix to behaviour an operator already has: staff on the seat transport cannot select models their seat lists until the VSIX carries this.

### Session 149 — The flake that refused a release, and the gate that cannot pass

**Releasable: yes.**

Close the three things session 148 left standing, each of which turns a green session into a red or missing publication without saying anything about the work being published. First the flake that has already refused one release: walk-jobs's "ends a running job and everything under it" hits waitGone's ten-second deadline under parallel load, it did so on a GitHub runner where it turned the Test check red on 146's commit and refused the vsix-v2.1.0 publish, and 148 diagnosed it as test-side timing without writing anything down -- so it is reproduced under the load the run of record actually creates, the evidence is recorded as a design page, and what the evidence names is what moves. The candidate the evidence has to rule in or out is on the product side, because terminateTree on Windows is a spawnSync of taskkill whose result and error it reads neither of: a spawn that fails under a process-creation storm returns as though the tree had been ended, which is the failure the children registry exists to prevent, reachable through the one path that registry does not cover -- a job started by one router process and ended by another. Second the candidate gate, which runs `node node_modules/vitest/vitest.mjs` as its step-level proof that the suite ran: session 88 retired vitest and it is in no manifest and no lockfile entry, so that step cannot resolve its module and the gate can never go green -- and it is the gate that fast-forwards the trunk, which drive.ts pushes candidate/s<N> at and waits twenty-five minutes for. The report that opened this session named AGENTS.md as the file still carrying that command; it does not, session 141 removed it for this reason, and the surviving instance is the worse one, because a stale command in a document costs a session a detour while a stale command in a gate costs it the trunk. The gate runs what dabbler.yaml declares, and a control reads the two so they cannot drift apart again. Third the publish that was never a refusal: vsix-v2.1.2 uploaded and the Marketplace answered `Request timeout: /_apis/gallery` three minutes later, the step exited 1, the tag stands and the Marketplace serves 2.1.1 -- so a release was lost to weather. The publish becomes a script that asks the gallery what it already holds before it tries and after a failure, retries a transient upload fault and never a refusal, and refuses to publish over a version that already landed. It carries 2.1.3, a patch, because every change in it is a fix to behaviour an operator already has and one of them is the reason the last two version numbers did not reach them; 2.1.2 is superseded rather than re-run, since it does not carry these fixes.

### Session 150 — One catalog, at the user level, that costs nothing to be right

**Releasable: no.**

Replace the two model records this framework maintains with one user-level catalog that costs nothing to be right. `packages/router/copilot-catalog.lock` is a committed snapshot of one developer's seat -- it carries `seat_id = "op-personal"`, it ships inside the VSIX through the router manifest's `files`, and `resolveLockfilePath` resolves a refresh back into the install directory, so every staff machine is told about that seat's models rather than about its own and the next update overwrites whatever it learned. The only reason a baseline was ever worth shipping was cost, and there is no cost: three vendor metadata calls read 195 models in 2.4 seconds and the seat states its own in the reply to opening a conversation, both billing nothing. So there is no baseline, no project-local record and no merge of the two -- one `ai-model-catalog.json` per machine at `%LOCALAPPDATA%\dabbler\` or the XDG equivalent, one block per transport, a block written only for a transport that machine actually has, and a block whose recorded scope is not the machine's current one read as unread rather than believed, which is the one guard the shipped `op-personal` catalog would have failed. The free read states three things about every model and the writer keeps two: `copilotPriceCategory` is parsed into `SeatModel.price_category` and then dropped before anything persists it, so the one ordinal a recommendation could honestly be built from is obtained for nothing and thrown away on every refresh. It is kept, verbatim and under the seat's own name for it, beside a cost taken from the seat's stated `copilotUsage` with its unit and its billing platform beside it -- not the probe sample that disagrees with the seat on every model where both exist. The prompting probe goes with them and so does every field that existed only to date it, which means that after this session nothing in the catalog path can dispatch to a model: that is what makes "is a refresh expensive" unaskable rather than merely answered, after four engines in a row have answered it wrongly. Session 144's fidelity reading survives on `roundObservations` alone -- a real verification round's own requested and served pair, recorded as a by-product of work that was happening anyway -- and the three freshness rows an operator reads today become one `ai-model-catalog` row in the Solution Explorer carrying one last-updated date, with *Update the catalog* and *View the JSON* on its menu, refreshed free on the first session of any given day for whichever transports the machine has. `docs/design/ai-model-catalog.sample.json` is the shape, generated from this machine's own two records, and it is what the writer must produce. Not releasable: the block ships from session 152.

### Session 151 — One reading, one rule, and the model on the screen is the model that runs

**Releasable: no.**

Hold model selection to one reading and one rule, and make the model on the screen the model that runs. Session 150 made the catalog the inventory; three of the four rules that stand in front of it are now judgments this framework cannot make honestly, and the fourth needs none. The survivor is that the verifying model may not be the authoring model -- two strings compared, no capability data and no provider inference -- stated with its limit in the code and in the pane, because it stops a model reviewing its own literal output and does not stop correlated review, `gpt-5.6-sol` and `gpt-5.6-terra` being different ids and very likely the same base model. `verifierRefusal`, the `is_enabled_as_verifier` deny list and the `capability_tier` floor go; the floor could not have worked as written anyway, since `tierRank` keys strictly by registry alias and returns null for the plain ids a seat enumerates, so no floor has ever applied on that transport. Cross-provider becomes a label -- **different provider** / **same provider** / **provider unknown** with one line of help -- rather than a refusal, and capability grading is deferred because the data to do it honestly does not exist. The `models:` registry goes with them: its aliases, dated `model_id` pins and `is_enabled` flags have nothing left to do once the catalog's ids are what go on the wire, and what is load-bearing in it is read only on the direct-API path and becomes per-provider dispatch defaults with no model names in them, which is a block that cannot go stale. The offer and the check become one reading, which is the whole of defect 1: `cli/configure.ts`'s `aliasFor` walks `config["models"]` on every transport including the one whose models were never in there, and it is deleted rather than repaired. The pane's authoring row stops being wired to something nothing dispatches -- `ROLE_GENERATOR` survives only as `route()`'s fallback role and not one of its four live callers names it -- and becomes the orchestrator's own model, declared at `session start`, filtered by the engine's provider set, which `identity.MULTI_PROVIDER_ENGINES` has known since identity was written and no surface has ever read. And the pane stops promising what the session will not do: `writeConfigurationChoice` writes a choice to the front of a preference order while `verify/rounds.ts` excludes the authoring model's provider when it resolves that same role, so a deliberately chosen same-provider verifier is dropped at run time with nothing said. A chosen model becomes a pin the runtime honours, and a pin that cannot be dispatched fails visibly naming the model and the reason rather than substituting; where nobody chose, a role resolving on its own still prefers a different provider, because a default is not an override of a person, and the dispute adjudicator keeps its third-provider rule since that role is engine-selected by definition. The order is load-bearing: every consumer moves onto the catalog and is proved there before anything is deleted, with no dual-source period kept. Not releasable -- the block ships from 152.

### Session 152 — Two reviewers, a vehicle each, and a selection that is only a selection

**Releasable: no.**

Name the two reviewing roles by voice, give each role its own vehicle, and put the operator's choices where a free refresh cannot wipe them. `verifier` becomes `reviewer`: the noun implied checking work against a specification, which is the one thing this role does not do -- the framework's own instructions already say it reviews without writing or running a test. **Primary Reviewer** is defined as *not the author*; **Auxiliary Reviewer** as *not the author and not the primary*, which makes "a third voice, never a repeat one" the adjudicator's definition instead of a rule bolted onto `adjudicationExclusions`. The verdict vocabulary does not soften with the noun -- a Primary Reviewer still returns a verdict that blocks a close -- and archived rows are not rewritten: every reader takes `reviewer_provider ?? verifier_provider`, which is one line where a migration verb would be a session. Each role then carries its own vehicle, because the code already behaves that way: `configurationNode` reads one global transport and scopes both roles through it while `config.ts` admits in its own words that reviewer selection may use the other transport when provider independence requires it, so the single reading can already be wrong about the row it matters most for. Authoring's vehicle is the engine CLI; each reviewer's is a transport -- one word in front of a developer, two fields underneath, because the value sets and the writability differ, the authoring vehicle setting the NEXT session and never the one in flight and the pane saying so. A vehicle is offered wherever more than one is present, and presence is defined per kind: engines by PATH, which `installedEngines` already reads and already declines to choose between two; `api` by any `DABBLER_*_API_KEY`; `copilot-cli` by whether the seat answers. A vehicle nothing can reach is not offered. The catalog is a reading and the preferences are a choice, so a selection stored inside `ai-model-catalog.json` is a selection the next free refresh wipes -- that file is defined as rebuildable for nothing -- and a preferences file sits beside it at the user level, a choice in it naming a catalog id. The engine choice moves there out of the VS Code setting it lives in today, because `dabbler session start` from a terminal cannot read that setting and so half a machine's configuration is invisible to the command that needs it. Selection then collapses to two fields, neither of which needs a special name: `selected` is what the operator chose, used and never silently substituted, and `prefer` is the order tried where nobody chose. The pin's exclusion bypass goes -- it is stated twice, derived inline in `explainRole` while `effectiveExclusion` claims to be its only home, and it would let a model that reviewed round 1 adjudicate its own disputed finding, which is a reviewer marking their own homework at the one point with no appeal -- and `require_provider_in` goes with it, because the catalog already says what this machine reaches and a filter listing the three vendors is a second inventory. `bootstrap` stops writing `DABBLER_TRANSPORT`: the variable outranks every config layer, so a preferences file a bootstrap run can shadow is a preferences file that does nothing, which is the trap this repository has already paid for once; `--no-transport-detect` retires with it, and the variable stays readable because a deliberate override typed into a shell is not the same thing as a preference written behind the operator's back. Finally `planReview.ts` is deleted on evidence rather than on taste: it reviews `approved-plan.json` against the session plan's goals, and no `approved-plan.json` has ever existed -- zero across ninety-three run directories, alongside zero `plan-review.jsonl` and eighty-six driven plans that carry none of the fields its checks read -- so its subject is an artefact this framework stopped producing; git keeps it for whoever re-derives it against the real artefact, and its two readers of `approved-plan.json`, in `inProcess.ts` and `verify/steps.ts`, are audited as part of the deletion rather than assumed dead. Not releasable -- the block ships from 153.

### Session 153 — The suite runs where process creation is cheap, and the seat stays where it is

**Releasable: no.**

Take this repository's run of record off the host's process scheduler, and declare rather than discover the tests that cannot follow it. The router suite costs 360 seconds on this Windows host and 17.7 seconds in a CPU-bounded Podman container, and the mechanism is process creation rather than saturation: a bare `node -e 0` spawn costs 158.8ms here and 18.9ms inside the WSL2 machine, which is why six minutes of relentless spawning leaves the operator typing one character every two or three seconds on a twenty-core box that is not saturated. This session declares a container runner for the platform-independent tests and a host suite for the ones that prove something about Windows, and it is verified under the declaration it writes, because a container suite that could not carry its own session's run of record would be worth nothing. The split follows one seam and no other: a test is on the host because it exercises the Windows spawn path or the Copilot seat, and the declaration says which and why, file by file, with a reason each. That declaration exists because of how the container fails rather than how it succeeds -- `copilot.test.ts` does not skip on Linux, it hangs, and thirty-two of its tests come back `cancelledByParent` while the file reports `# fail 0`, so a runner reading the failure count would call it green having silently stopped proving the transport this repository is actually operated on. The third piece is the guard against exactly that: a run carrying a cancelled test fails, and it names the test and says what stopped being proved, so a suite that has quietly stopped proving something can never read as green again. Nothing in the shipped framework changes and no default moves -- the declaration is this repository's own `dabbler.yaml`, a `Containerfile` beside it and a runner script, because the next repository to adopt this framework is .NET or Java and would want none of it, and a container runner in the shipped defaults would be this machine's fact travelling to every other machine, which is the mistake the model catalog already taught this repository once. CI is not moved either: both workflow jobs stay on `windows-latest`, that is what proves the platform, and the container is the local loop's speed rather than a substitute for Windows evidence -- so the divergence between the two doors is written down here rather than found later, which is the failure mode session 154 exists to hold together.

### Session 154 — One door into each suite, and a gate that stopped being read

**Releasable: no.**

Close the dark gate behind the extension suite's second door, and repair the class rather than the instance. CI's Extension job has been red for eleven consecutive runs, since session 150's own commit, on one line: `npm run test:unit` does not set `DABBLER_CATALOG_PATH` and a spec session 150 wrote requires it, so `257 passing, 1 failing` on `TypeError: The "path" argument must be of type string`. The suite has two doors -- the package's own npm script, which CI runs, and `scripts/run-unit.mjs`, which `dabbler.yaml` declares and which arms the catalog seam before mocha starts -- and sessions 150, 151 and 152 each closed VERIFIED on a run of record taken through the armed door while the gate behind the unarmed one was red the whole time. Nothing lied; the framework read the door it was told to read. This session arms the seam once, in a mocha configuration file both doors read, so neither can drift from the other by being edited alone, and it arms the preferences seam beside it for the same reason. It then makes the refusal cover both runners: `currentCatalogPath` and `currentPreferencesPath` refuse this machine's own path only when `NODE_TEST_CONTEXT` is set, which `node:test` sets and mocha does not, so under the npm door an unarmed read did not stop -- it silently returned the operator's real catalog and the suite read the machine it was running on. The repair proper is a control, on D257's precedent from session 122: `check-ci-suites` already asserts that every workflow names a runner and a script that exist, and what it cannot see is that the runner a workflow names is not the runner the framework runs, so the declared suites and the workflow commands are held to each other and a difference is legal only where the declaration says so -- carrying session 153's deliberate container-local / Windows-CI divergence as declared data rather than as a special case in the check, because a check that forbade every divergence would have been unmergeable a session later. Last, three protections session 153 wrote are run by nothing at all -- `check-suite-membership.mjs` and `check-cancelled-guard.mjs` are named only in comments -- which is this session's own defect one layer down, so they are wired into the lint control where every session runs them. CI green on the commit that closes this session is the only evidence that settles any of it.

### Session 155 — The Configuration section a person reads, and a projection that is never stale

**Releasable: no.**

Organise the Configuration section by the thing being configured rather than by the mechanism that configures it, and stop the projection it renders from standing stale. Five rows named after implementation -- Engine, Transport, Authoring model, Primary Reviewer and the model catalog -- become two nodes that each name a participant: Authoring AI, with its Vehicle (the engine CLI the work is authored in) and its Model (the orchestrator's own, declared at `session start` and reported here); and Reviewing AI, with its Vehicle (the transport a review is dispatched over), its Primary Model and its Auxiliary Model. Nothing is invented for the tree to show: every leaf reads a field the projection already carries after session 152 -- `authoring.vehicle`, `authoring.chosen`, `primaryReviewer.vehicle`, `primaryReviewer.chosen` -- save one, because the Auxiliary Reviewer has been a dispatchable role since 152 and has never had a surface, so the projection gains its role node and `configure` gains `--auxiliary-model` beside `--reviewer-model`, checked by the same code against the same rule rather than by a second copy of it. The word stays Auxiliary, in the pane and in the code alike, because a label that disagreed with `roles.auxiliary-reviewer` would be the second copy of a vocabulary sessions 143 and 147 each paid to discover. The catalog row goes and its two actions part company: Refresh is kept and moves to the Configuration node, where it reads as what it is -- bring this machine's readings up to date, free -- and View the file is deleted rather than moved, because it opened a machine-written record in an editor and invited a hand-edit that survives until the next refresh replaces the block whole. The defect the section actually had is not the catalog's: the projection is derived when it is read, and nothing can watch what it is derived from -- `SolutionTreeProvider` re-derives on a watcher over six workspace paths, not one of which is a configuration input, while the catalog and the preferences live at the user level where a `RelativePattern` watcher cannot reach them at all, and the constructor re-derives only when the projection file is absent, so a projection that exists and is wrong stands until a manifest happens to move. Session 152 ended with the pane rendering a file eight minutes old against a router that had shipped both, and the only thing that fixed it was an operator typing a configure command by hand. So the provider re-derives on activation unconditionally -- a disk read the router already does, and what makes an extension upgrade show its own work -- and `dabbler discovery refresh` re-derives after it writes, because a refresh that changed what this machine can reach and left the pane saying otherwise is the same defect one layer down.

### Session 156 — The walk on both transports, and the release that carries the block

**Releasable: yes.**

Session 156 walks the model-catalog block on both transports and both engines, fixes what the walk finds, and ships the block as 2.2.0. Sessions 150, 151, 152 and 155 rewrote what an operator may choose and where the answer is kept -- one user-level catalog in place of a registry that shipped with the extension, one rule (the reviewer is not the author) asserted at the wire, a vehicle per reviewing role, and a Configuration section organised by participant -- and every defect any of them repaired was found on a Copilot seat, while every line they rewrote is also on the direct-API path, where deleting the registry changes what the pane offers from fourteen curated aliases to what the vendors actually list. A block proved on one transport is proved for half the developers who would use it, so this session walks both, and walks the engine too, because engine and transport constrain different roles: under Claude Code the authoring model is the engine's own and the reviewing list stays everything the keys reach, while on the seat one catalog must serve both roles. The walk is recorded in a new instrument, docs/uat/uat-model-catalog-walk.md, in the shape session 130's walk record has -- what was walked, what refused, and what each finding is in the operator's terms -- and it covers three readings: the seat (refresh the catalog, confirm it lists what THIS seat lists and carries the scope that says so, choose an authoring model the deleted registry never declared, confirm the selection is accepted and honoured, and read from a round's own record which model answered), the direct API with Claude Code as the engine (the same walk, plus the pair the framework used to refuse -- same provider, different model -- accepted, labelled and honoured, and on both the same model for both roles refused), and the two single-transport machines made by taking each half of the machine away in turn, because a seat with no provider keys must not read as though nothing resolves while its catalog holds twenty-six models, and keys with no seat must leave the seat's block alone rather than emptying it. Whatever the walk finds is dispositioned rather than merely filed: a small finding is fixed here with the test its fix needs, and one that is not small is raised as an owed decision on this session's own log with its reproduction, because a walk that files everything it finds has not been walked. Then the two UAT walkthroughs are brought to the catalog they actually have -- both still tell the reader that Dabbler resolves a model through its registry and print a weight table headed "what the shipped catalog records", and neither of those things exists -- as a numbered step in all three registers, so check-uat-registers.mjs holds them to it rather than a reader's memory. Finally the release: version.json goes to 2.2.0 and is stamped through npm run stamp:version, with a CHANGELOG section covering 150 through 156 in the terms an operator reads. It is a minor and not a patch because what an operator may choose changes, a refusal they have today is gone, and a file that used to arrive with the extension now belongs to their machine; and the five sessions land as one published version because none of them is usable alone -- 150 writes a record nothing reads yet, and 151 reads a record that only 150 writes.

### Session 157 — One place a choice is kept, and four things deleted

**Releasable: no.**

Session 157 gives a configured choice one place to live and deletes the four things that made it have more than one. Four deletions come first, inside this session rather than after it, because building the resolver on the old shape means writing types and tests for data that goes a week later: `.dabbler/api-models.lock` and its last two mentions, orphaned when session 150 moved to the user-level catalog and referenced by nothing that runs; the `configuration` block out of the solution projection, which is 50,198 of that file's 51,002 bytes while the module graph it exists for is 804, with the file renamed `.dabbler/solution/solution.json` and the configuration composed in-process by the extension through the router seam it already holds -- which also answers D276 for this half, since a reading derived at the moment it is rendered cannot be an older router's output; and `alias`, `fidelity` and `providerRelation` out of the catalog and projection types, because `alias === model` for 261 of 261 and `route.ts` says so itself, the per-model `fidelity` is `not-known` for 259 of 261 and is already derived free from `requested_model` against `served_model` at the round, and `providerRelation` is computed and never stored, so the extension derives the word at render from the `provider` each candidate already carries. `price_category` and `cost` stay in the catalog: the absence of a price signal is what cost this project 364 premium requests in one session. Then one resolution order and one writer for it -- a CLI flag, then `<repo>/.vscode/settings.json` under `dabbler.*`, then the user-level `preferences.json`, then the configuration the distribution ships -- read and written by the router itself with `jsonc-parser`, the parser VS Code uses, so the operator's comments and unrelated settings survive a write and malformed JSONC is refused and left alone rather than replaced. `DABBLER_TRANSPORT` leaves that order entirely rather than being deprecated in place: a layer that outranks every other and is written by nothing is how the pane came to save a file the next session ignored, `bootstrap` stops creating it, and `configure` says it is obsolete when it finds one. The operator settled the compatibility question on 2026-09-12 -- a minor with the break stated in the release notes, because staff run the Copilot seat exclusively where detection resolves the vehicle without the variable and the operator reaches the seat deliberately, so nobody here is inconvenienced, and that is the reason it is a minor rather than the absence of a break. A configured value this machine cannot reach is a stop that names the layer that chose it and the way to override it, before anything is billed, because silently falling to another vehicle would change which provider is billed and rebuild in the resolution order the exact shadowing the variable is being deleted for. The auxiliary reviewer's separate vehicle -- state that exists, reaches dispatch, and no surface can show or set -- collapses into one shared reviewing vehicle, automatically where the two already agree and with a refusal where they differ, because silently choosing one of two live values is how state stops matching the record. `local-overrides.yaml` is not bulk-copied: each key is named as solution policy or as a personal default and the `configure` command for it is printed, because moving a personal default into a committed file publishes it. Finally two verbs are added and no more: `dabbler configure --authoring-model`, which has never existed while the pane offered to set one, and `dabbler configuration options` and `dabbler configuration explain` -- `options` carrying local availability with each choice so there is no second command asking the same question, and `explain` reporting each resolved value with the layer that decided it, read off the layer list `explainTransport` already returns. Releasable is declared false: the half an operator can see is session 158, and a version published between the two would ship a resolution order with no surface that sets it.

### Session 158 — The model an operator picks is the model that runs

**Releasable: yes.**

Session 158 makes the model an operator picks the model that runs, and walks the Configuration section in a running editor before shipping it. Three symptoms the operator reproduced against the published 2.2.0 all have the same shape -- a control that reports success and changes nothing -- and each is fixed at its own line rather than papered over: right-clicking *Authoring AI* or *Reviewing AI* does nothing because no `view/item/context` entry matches `dabblerConfigParticipant;*` and a menu with no items does not open, so the participant rows gain the actions their children carry and a test over the tree model's own row kinds against `package.json`'s `when` clauses holds every actionable row to having a menu and every configuration menu to having a row -- by a test and not by a second typed registry, because the Work Explorer's `ActionRegistry` earned its abstraction and copying it to prevent one missing menu is this project's documented failure mode. `engineTerminalFor` builds `args: cli.carriesPrompt ? [sentence] : []` and never passes `--model`, so a seat records a model on the ledger while `copilot` runs on `auto` and Claude Code is never asked for one at all; both interactive launches now carry `--model` in argv exactly as the router's own unattended `engineShape` has always done, and the value passed is the value chosen -- `normalizeModelToken` is not applied at the launch, because the date suffix it drops is what makes a pin a pin. `claude` exits 0 when it refuses a model, printing `[claude-code:unrecognized_model]` and carrying on, so that marker fails the invocation regardless of exit code and a session can never begin on a fallback model after the operator's choice was rejected; Copilot's exit 1 needs no interpretation. The authoring list is read for the ENGINE rather than for the machine, which removes the spelling divergence at its source instead of translating it -- of the eight Anthropic ids a seat lists, Claude Code refuses five -- so under `claude-code` the list is the catalog's Anthropic block and on a seat it is the seat's own, with the CLI's own documented `opus`/`sonnet`/`haiku` aliases as the floor where no Anthropic key makes the block readable, because three rows are a choice and an empty list reads as a broken pane. The list stays a suggestion and the launch stays the authority: Claude Code validates against its own bundled catalog and says so, and an API enumeration cannot prove what the installed CLI supports. Because `options` filters a list and enforces nothing while the settings file can be typed into, `session start` revalidates before anything is billed: the authoring model against the engine and the vehicle in force, both reviewing models against the shared reviewing vehicle, the credential that vehicle needs, and the author/reviewer provider separation. *Update the Catalog* finishes visibly -- refresh, invalidate the capability reading, recompute the options, repaint, and say so once -- because the catalog is at the user level and the repaint is caused rather than awaited; availability is recomputed when its inputs move and immediately before a picker opens, never on every render and never written to settings. *Set as my default* on each Vehicle and Model row writes `preferences.json` rather than this checkout's committed settings, so a personal default is never published into a repository by a right-click. The model that ran is recorded once per engine execution into the existing session and round ledger rather than into a new structure -- what was requested, what was reported, and the grade of that evidence -- with Claude Code's `modelUsage` labelled a served-model fact and the seat's `events.jsonl` labelled the echo it is, an alias resolving to a dated canonical id expected rather than read as a substitution, and a seat record used only where it can be tied to the launched session, because the newest file on disk is the wrong one whenever two sessions run. The walk is this session's acceptance and not a later session's: a person drives the pane in a running editor on both engines and both transports, every row right- and left-clicked, a vehicle changed on each participant and surviving a reload, a model chosen for each of the three roles, the catalog refreshed with the pane watched, *Set as my default* inherited by a fresh repository, a committed setting naming an unreachable vehicle stopping and saying so, and a session started on each engine whose launch argv carries the chosen model -- deferring that is the exact mistake that let the pane ship broken, and session 156's walk of this same area read the projection, the verbs and the wire and never opened the pane. Releasable is true and it carries a minor as 2.3.0, because it is the half an operator can see: a control that did nothing now does something, and a model can be chosen for the authoring AI for the first time. Its release notes carry the break at the top and in an operator's words -- `DABBLER_TRANSPORT` is ignored from this version, anyone who works on one vehicle is unaffected and needs to read no further, and anyone who switched vehicles by exporting it has one command to repair it -- because a break that is named and one command from repaired is worth a line in a changelog, and one that is discovered is worth a session.

### Session 159 — The keys an operator can change without editing their environment

**Releasable: yes.**

Session 159 gives an operator a way to change which API key a session runs on without editing their environment, and names honestly what is stored and where before it stores anything. The backend is settled first and written down: the Windows mechanism this machine has, `ConvertFrom-SecureString`/`ConvertTo-SecureString`, is DPAPI encryption of a file this application owns beside `ai-model-catalog.json` and `preferences.json` -- it is NOT Windows Credential Manager, and the operator approved it on 2026-09-12 over the alternative, which needs `CredRead` P/Invoked through embedded C# in a spawned PowerShell on every read for a store whose only visible gain is a Control Panel entry. macOS uses `security`; on Linux the absence of `secret-tool` is a refusal that names the environment variable, never a silent fall to a plain file, because a store that quietly degrades is worse than no store at all. The store takes three verbs and no more -- `auth set`, `auth list`, `auth remove` -- registered against the `registerBackend` seam that has only ever had `env` in it; a secret is entered through a hidden prompt or on stdin and never as an argument, where a shell history and a process list would each hold it, and it appears in no list, log, error or explanation. Settings hold a REFERENCE and never a value: `dabbler.credentials.openai` names a credential, and because choosing which credential a solution uses is configuration it is written by `dabbler configure --credential <provider>=<name>`, not by a `set` on `configuration` -- that verb says in its own header that nothing in it writes, and a second writing surface for one resolution order is the drift session 157 spent itself deleting. Resolution is the process environment first, then the solution's reference, then this person's default, with the environment on top because that is how CI injects a key and because the only precedence that can be explained is an explicit one; a reference naming a credential this machine does not hold is a stop that names the layer that chose it and the command that repairs it, by the same rule that governs an unreachable vehicle. The pane gains a per-provider row saying which credential, from which layer, and whether this machine holds it -- never the value -- and its right-click opens a terminal on `dabbler auth set <provider>` rather than collecting a secret through an input box, because a value typed into a pane is a value in an editor's own buffers. A literal key found where a reference belongs is refused, never stored and never echoed back. One sentence owed from session 158 rides along because it is the same defect in the same voice: `identity.ts` sends an operator to a model registry that session 151 deleted. The store is driven in a running editor and a real terminal before it ships, since deferring that walk is exactly what let the Configuration pane ship broken, and the session is releasable as 2.4.0 -- Windows is the only platform whose store can be exercised here, and the macOS and Linux paths ship on their code and their refusals, which the release notes say rather than leave to be discovered.

### Session 160 — The shim that ships

**Releasable: yes.**

Session 160 ships the shim. Every VSIX since 2.3.0 carries a dabbler.cjs that dies on every verb with `Cannot find module './impl/format'`, because tools/dabbler-ai-orchestration/esbuild.js bundles the CLI from the router's source with its own esbuild options and those have no `mainFields` -- so jsonc-parser's UMD entry is inlined with a relative require that nothing resolves, where packages/router/build.mjs has carried `mainFields: ["module", "main"]` since session 157. The fix is that one option, with the comment that says why beside it, and the build then runs the bundle it just wrote -- `node dist/dabbler.cjs version` -- and fails on a non-zero exit before `vsce package` sees the file, because a check after the irreversible act is not a check (session 142); that is a build step and not a test, it runs every time the artifact is made wherever it is made, and there is no second copy of it in a suite. The pre-commit hook stops letting a crashed router through: today only exit 4 blocks, so a router that is found and dies with a stack trace exits 1 and the commit lands mid-step; from this session an absent `dabbler` is let through as before and a router that ran and exited anything but 0 blocks the commit, says what happened, and names the two ways on -- `dabbler version` to see what is wrong with the router, or `git commit --no-verify` for a commit that must land -- with `verify step close` staying the binding check, and one test in the bootstrap suite runs the hook under sh with a fake dabbler on PATH for the three verdicts. The release is a patch, 2.4.1, alone: version.json bumped and stamped, and the changelog says what was broken since which version and that `dabbler bootstrap` must be run again because it rewrites a hook that carries HOOK_MARKER. The acceptance is the printed commands: the session builds the VSIX, installs it, opens a VS Code terminal, runs `dabbler version` through the shim, starts a session and runs one answer_command exactly as printed, and refreshes the catalog from the Configuration pane so runVerb's terminal is seen to run, and writes what it saw in docs/uat/uat-shim-walk.md. Nothing else from the 160-162 block rides in front of it.

### Session 161 — The declaration, the global session, and the stop

**Releasable: no.**

Session 161 makes the driven declaration, the global session and the stop toast say what they mean, for the sample's entries 7, 8, 9, 10 and 12. The driver drops the plan's reason: `phasePlan` in packages/router/src/drive.ts accepts a cross-module plan through `judgeWorkPlanModules`, which reads `plan.reason`, then calls `declare` without it, so `declare` runs the same judge with no reason and refuses, and every cross-module session driven through `session next` stops at its declaration; the fix is to pass `plan.reason` and nothing else, and the judge still runs in both places because the typed path and the driven path must refuse the same things. A global session is what `session start --help` says: `declare` writes no policy for a session with no checkout on its row in a multi-module solution, the modules it names are attribution and reach the record as they do now, and with no policy the first step carries no `scope` member and no focused-session sentence. The line that makes a session global is taught and it wins: `Scope: whole repository` decides the kind wherever it appears in its section, a `Module: <slug>` line beside it attributes the session to that module and nothing more -- the projected row carries the module and the Work Explorer files the session under that module's row, while a focused checkout still shows only the sessions that run in it -- and the bootstrap plan template says both forms in one sentence and the README's module section gains a two-line focused-or-global table. The stop toast carries the reason: the owed decision already holds the stop's own words in `determined`, and the toast shows only the question; its body gains the stop's first sentence, and the buttons do not change. Not releasable: 162 changes what the same developer reads and clicks, and its walk proves the two together.

### Session 162 — What the developer reads and sees, and the walk

**Releasable: yes.**

Session 162 changes what a developer reads and sees before and during a focused session, for the sample's entries 2, 5, 6, 11 and 13, and walks the result in the sample against the built VSIX. The README's module section says in a few paragraphs what a focused checkout holds and why, what a session on it may change with root build files and the solution file included, `sharedFiles` in `dabbler.yaml` with the one sentence for when to use it, that the clone is made from `origin` so what is not pushed is not in it, what the three contract modes mean, and how a focused session builds against a sibling whose package was never published -- it cannot, and the two ways on are the session that completes the sibling declaring itself releasable to a feed or running global; `modules create --help` says the same of the modes in one line each. The declaration's clean-tree refusal, when the only change is `.vscode/settings.json`, says the file holds the extension's solution settings and gives the two ways on -- commit it, because it is solution policy, or keep the choice as this person's own default with `dabbler configure --mine` -- and nothing commits on the operator's behalf. `renderGateRow` gives an inapplicable gate a dash where the tick was beside the same `(N/A)`, one renderer still, and the Dabbler terminal stops special-casing a pass mark that is no longer written. A launcher that opens a window says so: the Work Explorer's Start row is titled *Start Session in a New Window* when the next session is focused and this is the repository, and the Solution Explorer's command becomes *Start Focused Session in a New Window*; titles and the one predicate that selects them, nothing about what they do. The Configuration pane's authoring Vehicle row says engines are installed and none is chosen when the router leaves the choice to a person, and says "none installed" only when the machine has none. The release is a minor, 2.5.0, with notes naming the retitled launchers, the `Scope:` line that makes a session global, `sharedFiles`, the pane's row, and that 2.4.1 already carried the shim. The walk builds the VSIX, installs it into a scratch editor, and drives the sample `D:/Projects/csv-parser`: session 3 global and attributed to `person` started from the Work Explorer without a flag, session 4 focused with the notes file reached through a `sharedFiles` entry, a stop toast read for its reason, the close's gate rows with no suite declared, and the authoring rows on this two-CLI machine; it records the Update the Catalog terminal's tab name, and what it finds is fixed here if small and raised as owed if not.

### Session 163 — The questions nobody needs to answer

**Releasable: no.**

Session 163 removes the questions nobody needs to answer, holding to the rule that a person's input arrives at `session start` and a person reads the close, and nothing in between asks unless the answer changes what the framework does next. `rebaseline` records and does not ask: the row in `repairs.jsonl` and the moved baseline are the whole of it, no `accountability-signoff` decision is raised, the re-ask after close in `owedDecisions.ts` is deleted because there is nothing left for it to re-ask, and a standing `repair-outside-a-step-*` row a repository already carries is superseded once at the close as settled, so `owed list` stops offering it. `--approver` is gone from `plan amend`, `verify reopen` and `withdraw-release`: each takes `--reason` and nothing about who, the engine on the record from `start` is written into the row where the approver was, the two schemas and their generated types follow, and a typed `--approver` is refused with the one sentence that says the record already knows who is working. A spent report is not a report: `judgeReportShape` treats a report whose `seq` is below the outstanding instruction's as none written, so `next` reprints the instruction and spends no refusal, while a report ahead of the instruction or for another step is refused as now. Every `plan amend` and `verify reopen` is folded into `activity-log.json` as an entry with its reason, so `project-work-plan.md` and the landed commit carry it, and `amendments.jsonl` stays the driver's own journal. The plan step's ask gains one sentence naming `dabbler session plan amend --step <id> ... --reason "<why>"` as the way to change an accepted plan's step, and the bootstrap template's session 1 no longer asks a person mid-session: the brief is the prompt the session was started with or `docs/planning/brief.md`, and with neither the step is reported `blocked` naming that path. When triage produced an `Amend step` proposal, the stop's own printed text carries it with the `plan amend` command that applies it. The close's output gains one line per rebaseline and per amend of the session with its reason, read from `repairs.jsonl` and the activity log, and prints nothing extra for a session with none. Not releasable: 164 changes what the same session's tree is measured against and the walk in 165 proves the two together.

### Session 164 — What the framework wrote is not the step's

**Releasable: no.**

Session 164 holds the framework to the rule that what it wrote is never the step's to account for, and moves three things it demanded mid-session to the moment they are known. The candidate job's files are subtracted from a step's changed paths by provenance: `stepChangedPaths` takes what `candidatePathsAsWritten` reports for the session and subtracts it as it subtracts the ledger's bookkeeping, one more source of paths to the same filter and no basename list, so a step reported after a candidate packed is accepted naming only its own files and the `files-changed-omits` refusal's `rebaseline` advice is printed only for a path no framework job wrote. Central package management is born with the first package-contract module: `ensureRootFiles` writes the .NET root build files, `Directory.Packages.props` with `ManagePackageVersionsCentrally` among them, when a module declares `contract: package` and no module holds a project file yet, so `modules create --contract package` in an empty solution leaves the file; the README's module section says in one sentence that a solution with a package-contract module manages package versions centrally from its first project; and .NET's `writeCentralPin` pins into the file and no longer creates it, refusing absent the file and naming `modules create`, with the one-time by-hand addition an older repository makes. The notes page is written when the module is: `modules create` writes `modules/<slug>/contract/README.md` from `contractNotesPage` for a package-contract module where absent, and the candidate's refusal for a missing page names `dabbler module contract <slug>` only for the designed seam it scaffolds, never for a package module it refuses. A declared feed that is a folder on disk and does not exist is created by `packaging` before the push and by the candidate verb before the pack, said in one line, and a feed with a host is untouched. While a driven session is in flight the `test_run_fresh` gate row says what it measures and nothing about how to satisfy it, and `test-evidence record` prints no `recordCommand` recipe; outside a session both are unchanged. The declaration's clean-tree rule runs at `session start` for a global session as it already does for a focused one, refusing a fresh registration over a material change with the declaration's own words, and a tree-state refusal that still reaches `next` stops as `tree`, a stop kind of its own, not as `engine`. Not releasable: 165 carries the walk that shows both.

**Amended after acceptance:**

- 2026-09-13 — step 'cpm-at-creation': its files: two CLI candidate tests seeded a .NET solution without Directory.Packages.props and relied on the pin writer creating it; they now seed the file a modules create would have written (claude-code (anthropic, claude-fable-5-1))

### Session 165 — The small things, and the walk

**Releasable: yes.**

Session 165 fixes the small things the sample's log recorded and walks the result in the sample against the built VSIX before releasing it. A stored model preference the registry no longer lists is reported by `dabbler configure` and `dabbler bootstrap` with the layer that holds it and the command that changes it, through the same `configuredModelRefusal` reading `session start` refuses on, generically and with no alias for any one id (entry 1). The `DABBLER_TRANSPORT` warning is deleted from `configure` and from `bootstrap`, and the managed body of `AGENTS.md` says in one sentence to unset the variable because nothing reads it (2). `modules create` writes the manifest's comment header on every write from one constant that `bootstrap` scaffolds from too, takes `--package none` for a module no sibling consumes and then writes no package line, and the bootstrap plan template says the placeholder module is removed by hand when several are declared (6). `AGENTS.md`'s managed body says the router commits `docs/sessions/*` itself at the land and the close and a step's report never names them (7). The landed commit's subject is `Session N: <title from sessions.json>`, held under 72 characters, and the task paragraph is its body after a blank line (9). The run-of-record phase logs `no suite declared; nothing to run` when that is why it ran nothing (10). The `impact-plan` line says what an unowned change selects -- only the suites bound to no module -- and the README's module section says the same (18). `packaging --dry-run` prints `dry run: the declaration loads; N gate(s) would refuse a real publish now` instead of `refused`, and `no credential: the feed is a folder` instead of an empty name (19). The plan step's ask says a check may name `dabbler` bare, because the shim folder is on `PATH` wherever a session runs (4). The walk drives the sample's session 4 of csv-parser, focused on csv-deserializer, to `done` through the shim against the built VSIX: a `rebaseline` seen leaving no question on `owed list`, an amend seen in `activity-log.json` after the push, a step reported after the candidate job packed and accepted first time, the close's summary lines read, and the log's remaining entries checked off; what it finds is fixed here if small and raised as owed if not. The release is a minor, 2.6.0, whose notes name the removed `--approver` flag, that `rebaseline` no longer raises a decision, that a package-contract module now scaffolds central package management and its notes page at creation, and the two sample entries found not to be defects.

**Amended after acceptance:**

- 2026-09-13 — step 'no-suite-declared-logged': its files: the test walks a session with no suite to done, which is the walk suite's shape, not the drive suite's (claude-code (anthropic, claude-fable-5-1))
- 2026-09-13 — step 'plan-ask-names-dabbler': its files and checks: the shim folder reached terminals only: a driver the extension spawned handed checks a PATH without it, so the sentence was true in a terminal and false under the drive; the driver now puts the shim first on the child's PATH, with its test (claude-code (anthropic, claude-fable-5-1))
- 2026-09-13 — step 'the-walk': its files: the walk found a hand-written nuget.config lacking the committed packages source; documented in the README's central-pinning paragraph (claude-code (anthropic, claude-fable-5-1))

### Session 166 — The cap, the non-goals, and the sentence

**Releasable: no.**

Session 166 raises the verification round cap to 7 and makes the work plan carry non-goals that both roles are held to. The cap: `verification.settings.max_rounds` in `packages/router/router-config.yaml` becomes 7, and the two documents that say three say seven; `verify reopen` is unchanged. The plan: `driver-work-plan.schema.json` gains `non_goals`, a required array of at least one non-empty string, with its generated type; `planAsk` names the member and carries the operator's sentence verbatim (over-engineering is strictly forbidden, and the value AI brings to a solution is measured as much by the simplicity and clarity of its design and implementation as by the alignment of the solution with the stated requirements and objectives); `stepAsk` repeats the plan's non-goals in one line under each step; every test fixture that writes a plan gains a non-goal. The reviewer: `buildTaskBlock` adds the accepted plan's task and non-goals after the session plan's excerpt, and `prompt-templates/verification.md` gains one criterion, Scope and simplicity, headed by the same sentence -- work a named non-goal covers is a blocking finding whose evidence quotes the non-goal, and work beyond the task that no non-goal names is a nit unless it clears the so-what test on its own. Nothing goes in the provider system prompts or the managed AGENTS.md body. Not releasable: 167 changes what a releasing session is and ships it.

**Amended after acceptance:**

- 2026-09-14 — step 'cap-is-seven': its files: the fallback constant is the same number as the shipped setting; two numbers for one cap drift (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'non-goals-in-the-plan': its files: the member is judged at acceptance in driver.ts beside the modules judge, so a recorded plan is read as recorded; drive.test.ts and triage.test.ts build steps, not plans (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'the-words': its checks: doc-paths refuses the placeholder paths this document has always carried; the check is that the sentences exist (claude-code (anthropic, claude-fable-5-1))

### Session 167 — Ship by default, and the one question that goes

**Releasable: yes.**

Session 167 makes a session ship by default. A hold with a reason replaces the releasable boolean: the work plan's optional `hold_release` names what the work waits on and a plan without it publishes, `session declare` takes `--hold-release "<reason>"` in place of `--releasable`/`--not-releasable`, and the declaration record carries the hold's reason. No publish without a verdict: a session whose last verification round is not VERIFIED runs no publish job and the close's gate row says the verdict held it. The publication question goes: `raisePublicationDecision` and `publication:<version>` are deleted, `dabbler release` tags without an answer and `--reask` goes with it, and a tag release makes its tag inside the packaging run instead of refusing until a person runs the verb -- the CI environment's own approval is the one consent the framework cannot and does not remove. `session withdraw-release` and its record are deleted: a session that must not ship is a session with a hold, declared before the work. `published_when_releasable` reads the hold and the verdict and refuses a session with neither and no published row. The words follow in the managed body, the docs and the README, and the session releases 2.7.0 as a minor: the first session released under its own rule.

**Amended after acceptance:**

- 2026-09-14 — step 'hold-in-the-plan': its files: the playwright spec passes the plan helper a releasable it no longer takes; drive.test.ts builds steps, not plans (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'declare-takes-a-hold': its files: the in-process router and its contract pass the declare flags too; session.test.ts types no flag (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'no-publish-without-a-verdict': its files: the one test lives beside the releasability tests in session.test.ts, which already holds the fixture; gates.test's rows are pure (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'the-question-goes': its files: the withdrawal's record lived in ledger.ts and the driver's skip reason named it; the git fake learns tag; gates.test and bootstrap.test needed nothing (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'the-words': its files and checks: the words met a rule that had to be made true first: a repository that declares no packaging has nothing to publish, so declare holds the session and says so; the schema reference carries the word withdraw in an unrelated row (claude-code (anthropic, claude-fable-5-1))

### Session 168 — Nothing is owed

**Releasable: yes.**

Session 168 deletes owed decisions. Nothing is owed a person: every question the module could raise becomes a recorded default or a refusal that names its fix, and none becomes a toast or a chat question. A grant is made when asked for: `session next --request-grant <slug> --reason` widens the cone at once, records the reason in the grants log and the exposure manifest, and prints the permanent form. A suite is a rule at the gate: `test_run_fresh` refuses a close where the build files say there is code and `dabbler.yaml` declares no suite, naming the file, and the plan ask says so before the work. A repository with no remote is local-only by that fact: the push gate waives itself and says why, and nothing writes a marker. A package no repository of the solution declares is external, said in `deps`' output. A feed that is not a source on this machine is a refusal naming the file that declares sources, and build files that say a repository publishes are one line at bootstrap naming the `packaging:` block. A stop raises no row: its own text already carries the reason and any amendment triage proposed. A suite whose tests are not in a focused folder is recorded on the session's own run, and the freshness gate reads it there. Then the module goes: owedDecisions.ts, the `owed` verb, its two schemas and generated types, the `owed_decisions` gate, the projection's owed rows, the in-process `owed` verbs and their contract, and in the extension the Answer Owed Decision command, its walkthrough step and page, and every row the Work Explorer and the Dabbler Terminal rendered for a decision. Decisions stay documented in activity-log.json, decisions-log.md and docs/operator-decisions.md, none of which read the deleted file. The session releases 2.8.0 as a minor.

**Amended after acceptance:**

- 2026-09-14 — step 'grants-are-made': its files: the typed module grant verb and the owed verb's grant answer call the same function; both follow it (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'suites-and-remote-by-rule': its files: the marker's walk test and bootstrap's remote test follow the rule; session.test asserted nothing about the question (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'deps-and-packaging-by-rule': its files: the bootstrap walk asserted nothing about the questions; the two tests live in cli.test and bootstrap.test (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'stops-and-owed-suites-on-the-run': its files: the one test sits in drive.test.ts beside the suite it already covers; gates.test needed nothing (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'the-module-goes': its files and checks: the verb table, the shipped-page list, the run schema's one phrase and eight more sentences named the inbox; commandFlows runs alone because three of its tests are order-sensitive beside the terminal's at HEAD too (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'the-module-goes': its files: the selection map and the boundaries declaration named the module and its test; both are what lint reads (claude-code (anthropic, claude-fable-5-1))

### Session 169 — Nothing gets stuck, nothing waits

**Releasable: yes.**

Session 169 makes a stuck session and an idle wait impossible on the paths the CSV tutorial met, without deleting any module machinery. The close phase reads the ledger before it spawns anything, so a session already closed (by `dabbler session close` run directly, or by an uncollected close job) answers `done` instead of re-running a close that refuses; the publish phase reads the packaging record first, so a session already published moves to the close. The repeated-stop classifier, its DEADLOCK note and the automatic triage ladder it fed are deleted, and neither the stop's words nor the Dabbler Terminal say or paint deadlock; `triage.ts` and `dabbler triage` stay. Under the pull, `next` waits inside the call for up to 45 seconds and returns the next instruction the moment a job ends, returning a `wait` of 5 seconds only for a job still running at the bound. A module's own contract folder joins its checkout cone; `modules create .` names the solution after the resolved directory; the bootstrapped session-1 plan tells the engine to ask for a missing brief instead of reporting a step it cannot report; and `session start` prints one line with `git remote set-url` when the origin does not answer. The extension and router versions go to 2.9.0, a minor: the change adds a capability (the in-call wait) and removes a behaviour (the deadlock label).

**Amended after acceptance:**

- 2026-09-14 — step 'no-deadlock-label': its files: the stop rendering and the triage prompt no longer carry the class, and two more tests asserted them (claude-code (anthropic, claude-opus-5))
- 2026-09-14 — step 'wait-inside-the-call': its files: the 45-second bound is passed by the CLI verb, which every engine calls; in-process callers whose jobs run only when settled pass none (claude-code (anthropic, claude-opus-5))
- 2026-09-14 — step 'the-tutorial-fixes': its files: bootstrap.test.ts asserts the session-1 sentence this step rewrites (claude-code (anthropic, claude-opus-5))
- 2026-09-14 — step 'the-tutorial-fixes': its files: runGit has no time limit; the 15-second bound on ls-remote needs one (claude-code (anthropic, claude-opus-5))
- 2026-09-14 — step 'the-tutorial-fixes': its files: the clean-checkout git answers must say there is no origin, and a test must be able to put a remote in front of them (claude-code (anthropic, claude-opus-5))

### Session 170 — One checkout

**Releasable: no — held: The module machinery's removal ships whole in session 172 (3.0.0); a half-removed module model is not handed to the operator's staff, so sessions 170 and 171 publish nothing..**

Session 170 makes every session run in the repository the developer opened. The router loses the focused checkout: checkout.ts, exposure.ts and policy.ts with their tests and the walk-checkout walkthrough (the walkthrough list and the count dabbler.yaml states go to seven); the verbs module open, preflight, grant and revoke and session scope; the flags session start --module, --focused and --global and session next --request-grant with its --reason; the focused branches of start, declare and close (the session kind ruling, the clone, the policy, the exposure manifest, the pull forward); in the drive loop the module-session marker refusal, the grant request, the per-step scope sentence, the suites-owed-elsewhere skip and the land's --sparse; the exposure_within_ceiling gate; and the Module:/Scope: plan lines' meaning as a session kind. contractDir, ROOT_BUILD_FILES and SOLUTION_FILE move into agency.ts, the one file that keeps using them. The schema members that existed only for the checkout (suites_owed_elsewhere on a run, checkout on a ledger row, exposure, checkoutModule, focusedSession and the session kind on the progress projection) stay optional and are no longer written or read, so a recorded run or row that carries one is still read. A multi-module session may name the modules it touches or none; an undeclared name is still refused at acceptance. The extension loses Open Module, Start Focused Session in a New Window, End Grant, Start Session in a New Window, the start-request file, the kind labels, the focused, granted and next-session row tokens (Show Impact and Pack Module appear on every module row) and the terminal's kind and marker lines. The managed body, the plan templates, the READMEs, the quick start, the CSV walkthrough, the two UAT walkthroughs and the register check's self-test stop describing any of it. Two things owed by session 169: a provider's failure message carries the error text the provider parsed out of its JSON body (never the raw body, which can echo request headers), and the start test asserts exactly one line about the remote. No version bump: the release is held.

**Amended after acceptance:**

- 2026-09-14 — step 'delete-the-checkout': its files: The worktree snapshot's skip-worktree copy was deleted with the sparse checkout, so the answered git tables lose the ls-files -v row and its comment (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'no-module-named': its files: Naming two modules needs no reason, so the reason rule's words go too: the plan ask's reason member and its test, declare's --reason help and parsing, and the work plan schema's description with its generated type (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'the-words': its files: dabbler.yaml's focused-checkout comments went with the selection rules in delete-the-checkout, so this step leaves it unchanged (claude-code (anthropic, claude-fable-5-1))

### Session 171 — Project references

**Releasable: no — held: The module machinery's removal ships whole in session 172 (3.0.0); sessions 170 and 171 publish nothing, so a half-removed module model never reaches the operator's staff..**

Session 171 makes a sibling module a project reference: a .NET module reaches its sibling with <ProjectReference> and the solution file lists both; a Maven parent pom.xml lists both under <modules> and one depends on the other at ${project.version}, built in one reactor run. The router loses the in-repository package machinery: packages.ts and its test; the module verb with all three of its subcommands (pack, candidate, contract), modules create --contract and contractdoc --module (the file form of contractdoc stays); the candidate job in phaseRunOfRecord, bundleCandidates, the candidate record in impact.ts with the impact plan's candidates and the Show Impact line that prints them, and the candidate's paths subtracted from a step's changes (drive.ts), from a repair (session.ts) and from the verified tree (gates.ts); in land.ts the module facts of judgeLandReadiness, judgePins, candidatesFromRecord, receiptCorrespondence, bundleRecord and the bundle readers and writers, so a gate receipt carries neither correspondence nor bundles; the pins_current gate (six close gates); in ecosystem.ts every package, pin, contract and API-surface member of the .NET and Maven seam, pinPackageVersion, pinManagedDependency, PACKAGES_DIR, contractNotesPage, readCSharpSurface, readJavaSurface and both contract scaffolds; the module form of contractdoc.ts, CONTRACT_MODES and the manifest's contract member, contractDirFor, packagesCeiling and the contract.generate declaration, the contract folder added to a suite's covers, and the projection's contract, contractDir, bundles and shippedIn. A manifest entry that still says contract:, and a dabbler.yaml that still carries modules.<slug>.contract or modules.packages, is read and ignored rather than refused. The .NET root files become the .slnx, Directory.Build.props, Directory.Build.targets and the bin/ and obj/ ignore rules; the Maven root files become the parent POM with its properties, compiler release and <modules>, and the target/ ignore rule. A module session's verifier scope takes each named module's roots and every transitive dependency's roots instead of contract folders and the packages folder. The extension loses Pack Module with its contribution and test, the Solution Explorer's Contract, Bundles and bundle rows and the shipped-in text, the Router contract's module.pack and the modules create contract option. The plan ask, the solution-plan prompt, the README, the quick start, the CSV tutorial with its staging and rendering scripts, and the .NET and Java UAT walkthroughs say how siblings are referenced instead. The release (packaging.pack and push, packageSession, the tag release, published_when_releasable) and the CI merge gate (candidateTrunk, gateIsCandidate, the candidate/s<N> push) stay exactly as they are. The steps take the section's list in a different order -- the contract member before the ecosystem seam -- because the module contract renderer reads the seam's surface members, so each step leaves a tree that compiles. No version bump: the release is held.

**Amended after acceptance:**

- 2026-09-14 — step 'candidate-job-land-gate': its files: checks.ts carries the impact plan's candidates into the affected payload, so deleting the member touches it (and its test, if it asserts the payload) (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'the-contract-member': its files: ecosystem.ts reads entry.contract to tell a .NET solution with no project yet from a Maven one, so deleting the manifest's contract member changes that line in this step (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'the-contract-member': its files: contractdoc.test.ts no longer imports ecosystem.ts once the module form is gone, so the selection map's ecosystem rule must stop naming it (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'the-words': its files: the CSV walk's step list, which the tutorial renders, says each module names the package its siblings restore; siblings no longer restore packages (claude-code (anthropic, claude-fable-5-1))

### Session 172 — The build files are the solution

**Releasable: yes.**

Session 172 makes the build files the solution. A new packages/router/src/projectGraph.ts is the one reader of a repository's shape: for .NET the root .slnx or .sln (every .csproj under the root when there is neither), each project's <ProjectReference>s resolved to projects, and its kind from the SDK and OutputType (Microsoft.NET.Sdk.Web a service, Microsoft.NET.Sdk.Worker a worker, OutputType Exe an application, a Microsoft.NET.Test.Sdk reference a test project, anything else a library); for Maven the root pom.xml's <modules> read recursively (every pom.xml under the root when there is no root pom), each module's artifactId, war packaging or the spring-boot-maven-plugin as a service, and a <dependency> on a sibling's artifact as a reference; a repository with neither is one project, itself. It borrows solutionDeps.ts's XML reader and build-file walk, so nothing is parsed twice. modules.ts and impact.ts are deleted and every caller moves: the root build files the framework writes before a round, and bootstrap's ecosystem detection, read the graph; the run of record runs every expensive suite, the close demands every required one, and `dabbler affected` loses the module form, the impact plan and the deployable lines; the verifier's scope is the session's changed files for every session (agency.moduleScope deleted); touchesIntegrationModule leaves approvedPlan.ts; the Solution Explorer's projection writes projects with kind, depends-on and used-by, and the extension renders project rows, watches .sln, .slnx, .csproj and pom.xml, and loses New Module, Show Impact and utils/moduleAuthoring.ts; `dabbler modules create` and `modules show` are deleted with the Router contract's modules verbs, bootstrap's one-module manifest, the plan ask's modules paragraph, judgeWorkPlanModules, judgeModulesForShape and `session declare --module`. A record written before is read: a recorded plan or declaration carrying modules is accepted and the member ignored, and a dabbler.yaml carrying sharedFiles, a suite's module or against, or a docs/modules.yaml on disk, makes `session start` print one line naming what is no longer read, and refuses nothing. README's modules section becomes a solutions section, and the quick start, both UAT walkthroughs, the CSV tutorial and the extension's welcome text follow. The steps run in the order that leaves every step's tree compiling: the graph and its two writers first, then the selection and scope callers with impact.ts, then the projection and the extension, then the verbs with modules.ts, then the words. The release is a major, 3.0.0: the notes say focused sessions, module packs, contract pages and docs/modules.yaml are gone, what a repository that has them keeps, and how a sibling is referenced now.

**Amended after acceptance:**

- 2026-09-14 — step 'the-verbs-and-the-declaration': its files: The Router contract loses its modules verbs, so the extension's fake router in helpers.ts loses them too; ensureRootFilesWithSuite has no caller once modules create is deleted, so its test in ecosystem.test.ts goes with it (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'the-verbs-and-the-declaration': its files: writers.test.ts holds the test of the declaration writing modules onto the record, which declareSessionTask no longer does (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'the-words': its files: actionRegistry.test.ts asserts the Solution Explorer's welcome names modules; the welcome now names projects, so the assertion moves with it (claude-code (anthropic, claude-fable-5-1))

### Session 173 — Tests named after what they test

**Releasable: yes.**

Tests are named after what they test. A suite in dabbler.yaml declares test_name, the basename its tests take with {name} for the source file's stem ({name}.test.ts, {name}Tests.cs, {name}Test.java), and select, the command that runs a selection, with {paths} for the selected test files or {names} for their class names joined by select_separator (a comma unless it says otherwise). The selector in checks.ts stops reading hand-written mappings: a changed test file selects itself, a changed source file selects the test files under a suite's test_roots whose basename is that suite's test_name for its stem, a source file with no named test is a selection_unknown risk that buys the smoke tests, and every other path selects nothing. testing.selection's rules and repo_wide are read and ignored, and this repository's are deleted with check-selection-map.ts and the uncalled affected.preverifyGate; smoke stays. bootstrap writes the .NET form (test_name {name}Tests.cs, select dotnet test --filter {names} with separator |) and the Maven form (test_name {name}Test.java, select mvn -q test -Dtest={names} -Dsurefire.failIfNoSpecifiedTests=false), and this repository declares its three suites' own. After a step's own checks the driver runs, for every suite declaring select, the tests the step's changed files select, and a red run refuses the report as a failed check does; the reviewer's task block lists the session's changed source files that have no named test, and that refuses nothing. At the end of a session each expensive suite runs whole when it has no recorded whole run, declares no select, or its last whole run took no more than 60 seconds or 5% of the median wall-clock time of the repository's last five closed sessions, whichever is longer; otherwise it runs the tests the session's changed files select plus every test file under a project that depends on a changed project (from projectGraph.ts, for .NET and Maven alike), recorded as a final-targeted run naming its selection and bound to the tree, and the freshness gate and the land accept that record for a suite past the threshold. A releasing session runs whole every suite whose run of record was targeted before it packages; a red whole run does not stop the session: releasabilityOf holds the release naming the suite, the publish is skipped, and the session closes with the failure on its record. The plan ask and the managed body say a new public method gets a test named after it, a changed one has its tests updated or confirmed, and a removed one takes its tests with it; session start prints one line when dabbler.yaml still declares rules or repo_wide; README, the quick start and the schema reference say so. The release is a minor, 3.1.0.

**Amended after acceptance:**

- 2026-09-14 — step 'named-test-selection': its files: agency.ts builds a SelectionConfig literal and has to drop the two members the selector no longer has (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'named-test-selection': its files: check-suite-cost.ts names check-selection-map.ts as its neighbour in the lint gate, and that file is deleted (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'bootstrap-defaults': its files: the schema description step 1 rewrote is compiled into generated/dabbler.ts, and the compile control refuses stale generated types (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'step-named-tests': its files: the red named test is walked where a real step is judged, in walk-session, whose check milestone it now refuses (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'whole-run-before-release': its files: the hold is judged from the test records, so it is a pure function beside them and tested in testEvidence.test.ts; the close gate's reader spawns git, which the unit tests may not (claude-code (anthropic, claude-fable-5-1))
- 2026-09-14 — step 'release-3-1-0': its files: version.json is the one declared version; stamp-version writes it into the two manifests and the lock file (claude-code (anthropic, claude-fable-5-1))

### Session 174 — What planning asks, and when a session releases

**Releasable: yes.**

Make releasing a project setting and make planning ask how production is split. `dabbler.release` in the checkout's `.vscode/settings.json` (one more key in `settings.ts`, written by `dabbler configure --release on-request|ship-by-default` and through `router.configure`; absent means on request) decides which plan member a session's release is read from: on request, a session publishes only when its plan carries `release` with the one reason it releases now; ship by default, it publishes unless its plan carries `hold_release`, as today. One pure function in `driver.ts` turns a plan and the setting into the declaration's releasable flag and hold reason, and the plan ask, the declaration at plan acceptance and the report's summary line all read it; a plan carrying the other member is accepted and the setting decides; `NOTHING_TO_PUBLISH`, the verdict hold and the whole-run-before-release hold are unchanged. The Solution Explorer's solution row offers Ship by Default or Release on Request, whichever changes the current setting, each writing it through `router.configure`. `PLAN_PROMPT` and the bootstrapped session 1 ask, before any module is proposed, what runs separately in production and which part may talk to the database (default: an application tier calling an API tier, only the API tier reaching the database), recorded in `docs/planning/solution-plan.md` under Production split and Handoff artifacts with the standard command for each form; the bootstrapped session 2 creates the projects the split names, writes `packaging.pack` for the handoff artifacts and adds the tier rule as an architecture test in the solution's own tests. A `packaging` block with `pack` and no `push` packs into the run's package folder, pushes nothing, and still makes a release tag (`v<version>` where `version.json` declares one, `session-<NNN>` otherwise). This repository commits `ship-by-default`, and the managed body, README, driving-a-session, schema reference, quick start and the extension README say so. Releasable as a minor: the version goes to 3.2.0.

**Amended after acceptance:**

- 2026-09-14 — step 'the-words': its files: check-shipped-docs refuses a dabbler.* id the extension does not contribute; dabbler.release is a real workspace setting, so the extension contributes it rather than the pages avoiding its name (claude-code (anthropic, claude-fable-5-1))

### Session 175 — The walk, timed

**Releasable: yes.**

Session 175 walks what sessions 170-174 left: the extension this tree builds, packaged as a VSIX and installed into a scratch VS Code with its own extensions and user data directories the way a developer installs it, driving two new solutions in scratch repositories under C:/temp, each with a bare origin. The first is the CSV tutorial in .NET -- a console application tier that parses CSV into `Person` objects and sends them to an API tier that alone writes them to SQLite -- from `dabbler bootstrap` through its session 3, the `Person` class; the second is a two-project Maven reactor through its session 1. Every scratch session is driven with `dabbler session next` through the shim the VSIX installs and is timed from its `supervision.jsonl`, its job logs and its ledger row: registration, planning, the engine's authoring, each review round, the run of record, the land, the release and the close. The walk passes when no stop needs more than one `session next` or one named command, a one-class session's framework time (all but authoring and review) is under two minutes and the session under six, `packaging.pack` produces the handoff artifacts, the Solution Explorer shows the projects the build files declare, and the provider bill for the walk is read from `dabbler seat-cost` and the API usage and written down. The record is docs/uat/uat-simplified-walk.md. A defect the walk finds is fixed in this session with one test named after the file it fixes; a finding that is a larger change is written into the session plan as a later session and the record names it. docs/tutorials/csv-solution/ is rewritten from what the walk did -- its renderer's prose, its walk steps and its screenshots -- as the three-tier solution with project references rather than four modules. The release is a patch, 3.2.1: version.json bumped and stamped, and the CHANGELOG entry naming each defect fixed and the rewritten tutorial.

**Amended after acceptance:**

- 2026-09-15 — step 'walk-fixes': its files: the six defects the walks found, each fixed with its test; README and the plan ask now say when the root files arrive (claude-code (anthropic, claude-fable-5-1))
- 2026-09-15 — step 'walk-fixes': its files: session 176 is written into the session plan, which a report names; the managed body said no docs/sessions file is ever named, which cost this step a refusal (claude-code (anthropic, claude-fable-5-1))

### Session 176 — Record the research

**Releasable: no — held: session 180 publishes once the two-hour soak of both engines, running beside sessions 176-179, is recorded.**

Session 176 records what 2026-09-15 established about how the framework and the AI talk to each other, so the build in sessions 177-180 and any later measurement start from facts. docs/design/messaging-design.md states the operator's three principles; the messaging design (the framework and the AI wait on each other through instruction and report files, the AI keeps a background waiter so its chat stays free, the framework never types into the chat); every POC measurement on Claude Code CLI 2.1.271 and Copilot CLI 1.0.83 (wakes from idle, replies, questions while waiting and mid-turn, killed waiters, 16-minute idle, cost per message); the prompt-cache findings (Claude's one-hour cache, Copilot's best-effort cache in 512-token blocks with hits and misses at 4.3, 7.8, 11.75 and 16 minutes); the keep-alive A/B (22.20 against 19.73 AI credits, three calls per keep-alive, break-even about 15 minutes); the cost model and why it is not built, including that it would rest on Copilot's internal caching, which can change without notice; the launch pitfalls; and consult round 16's recommendation with where Sol and Gemini split. The consult brief, both answers and the synthesis go under docs/design/consults/ as round 16, and the POC harness (driver, stand-in framework, waiter, reply script, analyzer, protocol) goes under docs/design/messaging-poc/ with a README saying how to run it. It publishes nothing: the release is held for session 180, which records the two-hour soak running beside this work.

### Session 177 — The framework drives

**Releasable: no — held: session 180 publishes once the two-hour soak of both engines is recorded.**

Session 177 lets the framework drive while the AI waits in the background, using the instruction and report files the driver already writes. A mailbox engine adapter answers the drive loop's invoke by waiting for the report whose seq matches the instruction and returning when it lands (or when the invocation is interrupted); it is not counted against driver.max_invocations, because the AI answers from its own CLI as it does under the pull. `dabbler session run --mailbox` drives the in-flight session with it, so the loop runs every deterministic phase between reports itself and never issues a wait instruction. `dabbler session wait --sessions-dir <dir>` blocks until the in-flight session has an instruction with no report for its seq, prints it and exits; it consumes nothing, so a second wait prints the same instruction and an instruction stays pending until its report is accepted. While a mailbox invocation waits past verification.stalled_after_seconds, the driver records an instruction-overdue event on the supervision log once per threshold, for the extension to show; nothing types into the AI's chat. A step report may omit --files: it is recorded with files_from_diff, and the driver takes the step's files from the diff it already computes, less what it wrote itself; a report that names files is judged as today. The work plan's step ask and the report command's help say so. It publishes nothing: the release is held for session 180.

**Amended after acceptance:**

- 2026-09-15 — step 'session-wait': its files: a plan and a verification rejection are answered in their own files, not the report, so the mailbox engine now takes the one answered-rule session wait uses (claude-code (anthropic, claude-fable-5-1))

### Session 178 — The extension and the words

**Releasable: no — held: session 180 publishes once the two-hour soak of both engines is recorded.**

Session 178 makes Start Session hand the keys to the framework, and teaches the one loop. Start Session, after the engine and model are chosen and checked, registers the session itself (`dabbler session start` with that identity, through the extension's drive launcher, waiting for it to finish and showing its refusal if it refuses), opens a terminal running the framework's loop (`dabbler session run --mailbox --sessions-dir docs/sessions`), and opens the engine's CLI with a new opening sentence: keep `dabbler session wait --sessions-dir docs/sessions` running in the background, do what each instruction it prints says and answer with its answer command, run the waiter again, and stop when it prints done. Neither the operator nor the AI types `session start` or `session next`. Resume Session runs the loop with --mailbox too. The Dabbler terminal shows a step recorded as overdue (the instruction-overdue event on the supervision log) with the step and how long it has been outstanding, and a notification says so once per event, telling the operator to ask the AI whether its waiter is running; nothing is typed into the AI's chat. The managed instruction body (`packages/router/src/bootstrap/templates.ts` and this repository's AGENTS.md) teaches the loop the AI now runs, in no more lines than today, and docs/driving-a-session.md, docs/quick-start.md and the extension README say the same. It publishes nothing: the release is held for session 180.

### Session 179 — The walk

**Releasable: no — held: session 180 publishes once the two-hour soak of both engines is recorded.**

Session 179 walks the messaging loop through the VSIX this tree builds, on Claude Code CLI and on Copilot CLI, with Playwright playing the operator. A walk script beside the POC harness installs the built VSIX into a fresh VS Code profile, opens a scratch repository that has a two-step session planned and a local bare remote, runs Start Session and answers its engine and model picks, lets the framework's loop and the AI's background waiter carry the session through the plan, two steps, verification, the run of record and the close, types one operator question while the AI waits and one while it works, and records every action it took and every command the AI ran from the engine's own log. Each deterministic action taken by anyone but the framework is counted as a defect; defects are fixed here with a test each, a larger one is written up as a later session in the session plan, and the whole walk is recorded in docs/uat/uat-messaging-walk.md. It publishes nothing: the release is held for session 180.

**Amended after acceptance:**

- 2026-09-15 — step 'walk-claude': its files and checks: The Claude walk could not proceed past three product defects (the loop terminal ran the editor, start refused before its free refresh, the sonnet alias refused) and the harness needed fixes to reach the prompts; each was fixed where it blocked the walk, with its test, so this step's files and checks now name them (claude-code (anthropic, claude-fable-5-1))
- 2026-09-15 — step 'walk-fixes': its files: Every defect that blocked a walk was fixed inside walk-claude, where it blocked; what is left are two defects whose fix changes what the AI may run unasked, and those are written up as later sessions in the session plan with the account of each defect in the walk record (claude-code (anthropic, claude-fable-5-1))

### Session 180 — The soak, and 3.3.0

**Releasable: yes.**

Session 180 records the two-hour soak of both engines and releases 3.3.0, a minor. The soak ran beside sessions 176–179 with the harness in docs/design/messaging-poc/: Claude Code CLI and Copilot CLI each kept a background waiter armed for 7,007 seconds while a stand-in framework posted 16 tasks at gaps of one to fifteen minutes, Playwright typed 8 operator questions per engine (two of them mid-turn) and killed each engine's armed waiter twice. Every task was answered correctly and none was left past its deadline; every question was answered with the waiter kept; each killed waiter was noticed within a second and re-armed within nine seconds with nobody's help. The record goes into docs/design/messaging-design.md beside what the proof of concept measured, with Copilot's 120 AI credits for the run. Nothing the soak showed is a failure the overdue alert cannot surface, so sessions 177–179 stand, and the release is 3.3.0: version.json bumped and stamped into both package.json files and the lockfile, and a CHANGELOG entry saying the framework now drives the session and the AI waits in the background, with the walk's four fixes.

### Session 181 — Copilot's sentence submitted, and the host's first commit

**Releasable: yes.**

Session 181 fixes the two defects that stopped an operator's first Copilot session on an Azure DevOps repository, tells engines that remediation is a session's work, and releases 3.3.1, a patch. Start Session launches Copilot CLI with the waiter sentence as `-i <prompt>`, which starts it interactively and submits the prompt, so nothing is typed and no Enter is owed. Before registering, `session start` brings the branch level with origin's branch of the same name through one rule in journal.ts (`reconcileWithOrigin`): a shared history fast-forwards; an unrelated history holding only README.md is merged unasked with this checkout's README kept and the upstream set, so the land's push is not refused after the work; an unrelated history holding more is refused with its files named and `--merge-origin` to merge it, and Start Session asks the person before re-running the start with that switch. Bootstrap's refused first push merges a README-only commit the same way and pushes again. The managed body (templates.ts and this repository's AGENTS.md) says a fix to the framework or the project is done through a session, inserting one into the plan when none covers it. version.json goes to 3.3.1, stamped into both manifests and the lockfile, with a CHANGELOG entry.

**Amended after acceptance:**

- 2026-09-15 — step 'origin-before-start': its files: The two reconcileWithOrigin tests build real repositories, and the suite permits real git only in the listed walkthroughs; they move from journal.test.ts to walk-bootstrap.test.ts, which already walks a host that seeded a README (claude-code (anthropic, claude-opus-5))

### Session 182 — Resume brings the AI back

**Releasable: yes.**

Session 182 makes Resume Session leave a stopped session with a live loop and an AI waiting on it, makes a waiter with no loop behind it say so instead of waiting forever, and releases 3.3.2, a patch. Nothing today says whether the framework's loop is alive: Resume trusts terminal names, so a loop or CLI terminal still open under its name is shown and nothing is restarted, and a CLI whose background waiter was interrupted sits at its prompt waiting on nothing. The loop (`session run --mailbox`) refreshes a heartbeat beside run.json while it runs; one router rule, `loopAlive`, reads it and is exported for the extension. `session wait` that finds no live loop within a short grace prints that no loop is driving the session, with the command that starts one, and exits. Resume starts the loop unless `loopAlive` says one is driving, and replaces the recorded engine's open CLI terminal with a fresh one carrying the waiter sentence as its argument (Claude Code's positional, Copilot's `-i`), saying what it did; with no recorded engine it tells the operator the sentence, as today. version.json goes to 3.3.2 with a CHANGELOG entry.

### Session 183 — The settings the pane wrote are not work

**Releasable: yes.**

Stop the framework's own write to .vscode/settings.json from blocking a session's start. The worktree gate's 'has the work begun?' question (materialPaths under beforeWork, asked by session start, the pre-start pull and the task declaration) exempts .vscode/settings.json exactly, beside the .claude/settings.json exemption, so a model or vehicle chosen in the Configuration pane or with `dabbler configure` no longer refuses the registration; the land's `git add -A` then commits the file with the session's work. The exemption is before the work only and by that one path: at the close the file counts however it got there, and any other change under .vscode/ still stops the start. The settings-only wording in workBegunRefusal (commit it, or --mine and revert) becomes unreachable and is removed with its test. Releasable as a patch: version.json and the manifests it stamps move to 3.3.3, with a CHANGELOG entry.

### Session 184 — Gemini CLI retired

**Releasable: yes.**

Retire Gemini CLI as an engine while Google stays a reviewer provider over the direct API. Bootstrap writes two instruction files instead of three: AGENTS.md carries the managed body and CLAUDE.md imports it; the Gemini engine tail goes from the templates, the managed body and the Copilot tail stop naming GEMINI.md, and a GEMINI.md an earlier bootstrap wrote has its managed fence removed (the file is deleted when nothing but the fence was in it, and text a person wrote outside the fence is kept). `dabbler session start --engine gemini` (and so `session drive`, which registers through start, and a stale `gemini` preference) is refused before anything is written, with one sentence that names the engines that remain and says Google models still review over the API; `dabbler configure --engine` already refuses any engine without a launch. The help text, the engine-to-provider table and the docs stop offering gemini, this repository's AGENTS.md fence is brought to the new template text, and its GEMINI.md is deleted. Releasable as a patch: version.json and the manifests it stamps move to 3.3.4, with a CHANGELOG entry.

**Amended after acceptance:**

- 2026-09-15 — step 'docs-and-this-repo': its checks: doc-paths on README.md fails on a path that predates this session (line 157, .dabbler/runs/s<N>/rounds.jsonl, a placeholder for a gitignored machine file, present at HEAD); this step does not touch that line, so doc-paths runs on docs/quick-start.md, the file whose paths this step edits (claude-code (anthropic, claude-opus-5))

### Session 188 — One loop terminal, and it goes when the session does

**Releasable: yes.**

Make the framework's loop terminal one per repository, out of the operator's way, and gone when the session is. In the extension's sessionCommands.ts, Start and Resume open the loop terminal through its own path rather than the shared openTerminal: always in the panel (vscode.TerminalLocation.Panel, independent of dabbler.terminalLocation, which keeps deciding for the CLI and the Dabbler terminal), shown with focus preserved. A registry keyed on the repository root holds the one loop terminal; opening a new one disposes the registered one first, and, for a window reload that lost the registry, any open terminal whose creationOptions.name is that repository's loop name (the tab's name reads `Code`, so `name` cannot be trusted). The Work Explorer scan in extension.ts, which already reports each repository's currentSession, calls one exported function that disposes the repository's loop terminal when currentSession goes from a number to null. Closing the tab by hand is left as it is: the loop keeps running, and Resume's heartbeat check still refuses to start a second. Unit tests in commandFlows.test.ts (with the vscode stub given creationOptions and window.terminals where it lacks them) and one Playwright spec against the real editor for placement and focus. Releasable as a patch: version.json and the manifests it stamps move to 3.3.5, with a CHANGELOG entry.

### Session 189 — The suite nobody declared, asked before the push

**Releasable: yes.**

Move the suite-declaration question from after the push to the run of record. In packages/router/src/gates.ts export the ecosystem reading the close gate already uses (codeEcosystems) so there is one predicate; in drive.ts phaseRunOfRecord, when no expensive suite is declared, ask judgeSuiteDeclaration with the declared suites and the repository's code ecosystems, and when it refuses hand back the existing synthesised fix-run-of-record step (returning to preverify) whose ask carries the gate's own refusal words, instead of logging run-of-record-none and landing. A repository of documents with no suite keeps logging run-of-record-none and lands as today. Tests in walk-session.test.ts: code with no suite stops at the run of record with the gate's words and never lands; the fix declaring a suite returns the session to preverify and reaches done green; the existing documents test is confirmed to land. Measure in this session whether `dotnet test` over a solution with no test project exits 0 (a scratch measurement before this plan says it does) and, on that result, the Session 2 template in bootstrap/templates.ts tells the first project's session to declare the test suite in dabbler.yaml under testing.suites even before any tests exist. docs/driving-a-session.md, When the framework stops, gains the case of a close-gate stop reached after the land and that `session rebaseline`, not `session cancel --force`, is its way out. Releasable as a patch: version.json and the manifests it stamps move to 3.3.6, with a CHANGELOG entry.

**Amended after acceptance:**

- 2026-09-16 — step 'template-and-driving-doc': its checks: the whole bootstrap test file includes the commit-guard hook test, which needs sh on PATH and the check's built environment carries none; the template tests are the ones this step changes (claude-code (anthropic, claude-opus-5))

### Session 190 — The declaration a step writes is the declaration the loop reads

**Releasable: yes.**

Make the long-lived driver read the repository's configuration when it acts on it rather than once at process start. In packages/router/src/drive.ts the Driver loses its readonly config and gains a private config() that returns loadConfig(undefined, this.repoRoot), called at every site that reads this.config today (the invocation cap, engine_output, the check timeouts and named test commands, the suites at the checks and at the run of record, and the verification round cap); withDriver keeps its first load only to refuse a malformed configuration before registering. A ConfigError raised by that read during a move becomes the synthesised fix step the run of record already uses, whose ask names dabbler.yaml and the loader's own message and which returns to preverify, so a step that leaves the file malformed never crashes the loop or stops it with no exit. Tests in packages/router/test/walk-session.test.ts drive a whole session with ONE driveSession call and an engine adapter: one where a step writes the suite into the loaded configuration mid-drive and the run of record runs it and reaches done with a green final-full record and no fix-run-of-record step -- shown red against the unfixed drive.ts first, its failing output kept -- and one where a step leaves the configuration malformed mid-drive, the fix step names the file and returns to preverify, and repairing it reaches done. The 189 test stays unchanged. The fix is then proven on the shipped artifact: the incident is replayed in a clone of test-dabbler-orchestration-terminals at 2e21359 under C:\temp\s190-walk with a bare origin of its own, first with the installed 3.3.6 bundle until fix-run-of-record appears (the control), then from a fresh clone with the newly built tools/dabbler-ai-orchestration/dist/dabbler.cjs through one loop process to a closed session with a green dotnet final-full row, recorded in docs/uat/uat-stale-config-walk.md. Either proof failing reports its step blocked, before anything is pushed. Releasable as a patch: version.json and the manifests it stamps move to 3.3.7, with a CHANGELOG entry.

**Amended after acceptance:**

- 2026-09-16 — step 'malformed-config-mid-drive': its files: A YAML syntax error in a configuration layer raises YAMLParseError, not ConfigError, so the loader's readYaml must name the file and raise ConfigError for the loop (and withDriver's startup refusal) to catch it (claude-code (anthropic, claude-opus-5))

### Session 191 — API Keys, grouped, and the project's choice wins

**Releasable: yes.**

Reverse the provider-key precedence and group the key rows. First record the operator's decision reversing session 159's ruling, with its reason: a DABBLER_*_API_KEY set at user scope is a personal, machine-wide default that silently shadows every repository's committed choice of credential and so the billed account -- the shape session 157 retired DABBLER_TRANSPORT for -- and CI is unaffected because a CI machine holds no stored credentials and the variable still supplies the key where nothing is named. Then in packages/router/src/credentials.ts, providerSecret reads the named reference first and the provider's environment variable only where no layer named a credential; providerKeyStop loses the early return that let a set variable excuse a dangling or mismatched reference, so both are stops whether or not the variable is set, while the two checks for a key pasted into a file stay exactly as they are; the dangling reference's refusal no longer says the variable outranks the reference. credentialReferenceFor keeps its two layers. In packages/router/src/projection.ts fromEnvironment becomes true only where the variable is set and no reference is named, and cli/configuration.ts's explain and options wording states the new order (the credential named first, the variable as the floor). cli/auth.ts was read and states no order, so it is left alone. In the extension, solutionTreeModel.ts's credential row hover and description state the new order, and Configuration gains one collapsed API Keys node, present only when the projection carries credentials, holding the unchanged per-provider rows, described as 'N of M available' (available: supplied by the variable or held on this machine) and taking the attention tone when any child carries a stop. The Resolution paragraph of docs/design/credential-store.md is rewritten to the new order. Tests: in packages/router/test/credentials.test.ts the existing old-order tests are changed rather than joined -- a named reference beats a set variable at both layers, the variable supplies the key where nothing is named, and a dangling or mismatched reference is a stop with the variable set; the solutionTreeModel test asserts the API Keys node holds the rows, summarises availability and takes the attention tone from a child's stop. Releasable as a minor, because the precedence change is observable: version.json and the manifests it stamps move to 3.4.0, with a CHANGELOG entry.

**Amended after acceptance:**

- 2026-09-17 — step 'router-precedence': its files: configuration.test.ts carries a comment stating the old order beside an assertion that still holds; the comment changes with the order (claude-code (anthropic, claude-opus-5))

### Session 192 — Friction only where a session would not succeed

**Releasable: yes.**

Make `session start` refuse only what would stop this session, and make the round say the same thing where it is stopped later. `session start`, after the daily refresh and before anything is written, assesses what this session uses: the authoring engine's CLI is installed (`installedEngines`) and a chosen authoring model is accepted (`configuredModelRefusal`, unchanged); and the reviewing vehicle as resolved by `explainReviewingTransport` -- chosen or built-in default alike -- yields at least one Primary Reviewer candidate outside the author's provider, asked through the round's own selection (`apiLadder`, or `seatLadder` over the seat catalog, with the author's provider excluded) and never a second copy of it. That assessment is one exported function in session.ts whose refusal names what cannot be reached, the layer that chose it or that it is the built-in default, and each way forward as a command (`dabbler auth set <provider>` or the provider's variable and `dabbler configure --reviewer-transport <vehicle>` for `api`; the free catalog refresh or a login for a seat); a dangling credential reference on a provider the reviewing vehicle would call is named in that refusal where it leaves no candidate and printed as a warning where it does not. Removed from start: the machine-vehicle refusal (`configuredVehicleRefusal`) and the refusal over credential references (`configuredCredentialRefusal`), except that a key pasted where a variable's name or a credential's name belongs still refuses the start on any provider, naming the file and never the value -- `providerKeyStop`'s two pasted-key branches are extracted as `pastedKeyStop` in credentials.ts and reused, and session 191's order stands. In the round, where verification fails the driver asks the same assessment and, where it refuses, stops with its sentence under a stop whose moves name the refresh, the key and the reviewing vehicle rather than `--reviewer-model` or a log tail. Releasable as a minor, because which starts are refused changes: version.json and the manifests it stamps move to 3.5.0, with a CHANGELOG entry.

**Amended after acceptance:**

- 2026-09-17 — step 'start-assessment': its files: The typecheck covers the tests and the suite named after session.ts runs after the check, so the removed refusal's test import, the start test asserting the removed vehicle refusal, and the suite's stand-in for the new start reading must change with the source in this step (claude-code (anthropic, claude-opus-5))
- 2026-09-17 — step 'round-words': its files: A stop code is a closed vocabulary held by the run schema and the type generated from it, so the new reviewer-unreachable code is named there before it can be recorded (claude-code (anthropic, claude-opus-5))

### Session 193 — Consult with AI

**Releasable: yes.**

Give planning a way in. A new router verb, `dabbler consult --sessions-dir <dir> [--session <N>]` (packages/router/src/cli/consult.ts, listed in contracts/verbs.ts and cli/registry.ts), prints the brief a consulting AI reads first: it changes nothing and bills nothing, and it is computed from `buildProjection`, the same state `dabbler status` reads, so no fact is stated twice. The brief says where things are (the sessions root, session-plan.md, project-work-plan.md, sessions.json and a session's `.dabbler/runs/s<N>/driver/run.json`, marking which are the router's alone); what is true now (the current session and its state, and for a stopped one the stop's kind, its reasons and its forward exits -- `dabbler verify reopen`, `dabbler session plan amend`, Resume -- with `session cancel --force` named as the person's verb only); how to plan a session (the `### Session N of M: Title` heading and section shape, the next free number, committed as a plain commit); and the licence (answer questions, read anything, edit and commit the plan files; no code, no record, no verdict; code changes and fixes a stop needs become a planned session). Before the brief states when plan edits are safe, this session measures it: a driver test edits session-plan.md against a session mid-step and against one stopped between instructions and records whether either moves the tree check or lands in the step's diff, and the brief permits plan edits only in the states that test shows are safe, telling the AI otherwise to draft the text in the chat and wait for the close. Work Explorer gains **Consult with AI** on the repository node and on a session node (the latter passing `--session`), asking for vehicle and model through `engineOrder`, `chosenAuthoringModel`, `engineModelRefusal` and `engineRefusesModel` as Start does, and opening the engine CLI in its own terminal named for the consult, built the way `engineTerminalFor` builds Start's but with a consult opening sentence; it registers no session and starts no loop. The managed AGENTS.md body in bootstrap/templates.ts gains one short paragraph saying an AI opened to consult is not the orchestrator, runs no waiter, and reads `dabbler consult`; this repository's AGENTS.md is re-rendered with `dabbler bootstrap`. Releasable as a minor, because it adds a capability: version.json and the manifests it stamps move to 3.6.0, with a CHANGELOG entry.

**Amended after acceptance:**

- 2026-09-17 — step 'agents-paragraph': its checks: The whole bootstrap file includes the commit-guard hook test, which needs sh on PATH and fails in the check environment independent of this change; the instruction-file tests are the ones this step's template change touches (claude-code (anthropic, claude-opus-5))

### Session 194 — Choose the model from a list

**Releasable: yes.**

Make the model question in Start Session, Start Unattended and Consult with AI a list rather than a free-text box. In tools/dabbler-ai-orchestration/src/commands/sessionCommands.ts one exported function, `modelPickItems(root, choice, chosen)`, reads `solutionConfiguration(root, { engine: choice.engine })` exactly as `engineModelRefusal` does and returns either the QuickPick items or null: null where the candidates are empty or the reading is the alias floor (`ENUMERATION_CLI_ALIASES`); otherwise the candidates labelled through `modelItems` (exported from configurationCommands.ts, its wording unchanged) with `chosen` moved first and marked by `modelItems`' own 'what you chose', an item for the engine's default (empty model) only where `choice.modelRequired` is false, and a final *Enter a model id…* item. `defaultSessionRunUi().askModel` shows that pick; *Enter a model id…* and a null reading open today's input box, with the aliases as the placeholder where the reading is the alias floor. `askModel` has no repository root today and cannot read the candidates without one, so its signature gains a leading `root` argument and the three callers (`runStartSession`, `runStartUnattendedSession`, `runConsultWithAi`) pass `repository.root` and change nothing else; both refusals still run after the choice. Releasable as a patch: version.json and the manifests it stamps move to 3.6.1, with a CHANGELOG entry.

**Amended after acceptance:**

- 2026-09-17 — step 'model-pick-tests': its files: The catalog fixture the engineModelRefusal tests use lives in solutionTreeModel.test.ts; the tests sit beside them there rather than duplicating it in commandFlows.test.ts (claude-code (anthropic, claude-opus-5))

### Session 195 — Remove Start Unattended Session

**Releasable: yes.**

Remove Start Unattended Session from the VS Code extension, with everything only it used. In tools/dabbler-ai-orchestration/src/commands/sessionCommands.ts: runStartUnattendedSession and its registration; Stop and Send (runStopDrive, runSendToEngine, chooseDrive, interruptDrive, sessionsDirOf, DEFAULT_STOP_REASON, the dabbler.stopDrive and dabbler.sendToEngine registrations and the status-bar items); the Drives registry, sharedDrives and the DRIVING_CONTEXT key; DriveLauncher, defaultDriveLauncher and driveArguments; the "Dabbler: Engine" channel (ENGINE_CHANNEL_NAME, engineOutputChannel, the dabbler.showEngineOutput command) and the SessionRunUi members only they used (engineLine, pickDrive, askText), so registerSessionCommands no longer takes a launcher or a registry. launchDriver stays. extension.ts drops the sharedDrives subscription; ActionRegistry.ts drops the Start Unattended row; package.json drops the three commands, their palette and context-menu entries, and the dabbler-drive language and grammar, whose syntaxes file is deleted since only the engine channel used it. The tests of the removed commands go with them (the driven-session suite and its fakes in commandFlows.test.ts, the dabbler.driving assertion in actionRegistry.test.ts, the stopDrive example in workExplorerTreeModel.test.ts); no new test. docs/driving-a-session.md loses its Start Unattended Session section and the Engine-channel sentence, and docs/quick-start.md, docs/design/command-ownership.md and the file's own header comment stop offering it or Stop and Send. Releasable as a minor, because a command the extension offered is removed: version.json moves to 3.7.0, stamped into the manifests with npm run stamp:version, with a CHANGELOG entry.

### Session 196 — Uncommitted changes at Start are a question, not a dead end

**Releasable: yes.**

Make uncommitted changes at Start a question with a way through. In packages/router/src/writers.ts `workBegunRefusal` becomes one plain sentence shared by `session start` and the declaration: "You can't start a session while there are new or changed files that haven't been committed: <paths>. Next: commit them, or undo the changes (copy anything you want to keep outside the repository first)." `session start` (packages/router/src/session.ts, flags parsed and described in packages/router/src/cli/session.ts) gains two switches, exported as constants beside MERGE_ORIGIN_FLAG, and its refusal names both: `--commit-changes` stages exactly the paths the refusal named, makes one plain commit saying it was made before session N started, and pushes where the branch has an upstream (a refused push refuses the start with git's own reason and the commit stays), then the start goes ahead; `--undo-changes` copies every named file to a folder under the per-user data directory (the same root `catalogDir` resolves) named for the repository and the time, restores the tracked files and removes the untracked ones, then the start goes ahead and its output names the folder. In the extension, `runStartSession` in tools/dabbler-ai-orchestration/src/commands/sessionCommands.ts handles that refusal as it handles `--merge-origin`: one modal question listing the files, with Commit and Push, Undo the Changes (saying a copy is kept and where) and Cancel, through one new SessionRunUi member that returns the chosen action; it registers again with the matching flag, and Cancel passes nothing and leaves the tree alone. The consult brief (packages/router/src/cli/consult.ts) and the managed AGENTS.md consult sentence (packages/router/src/bootstrap/templates.ts) say that every file a consult changes is committed and pushed before the consultation ends; this repository's AGENTS.md is re-rendered with `dabbler bootstrap`. Tests: in session.test.ts, one that `--commit-changes` commits the named files and the start registers, one that `--undo-changes` copies each file outside the repository, leaves the tree clean and the start registers, and the existing refusal test confirmed against the new words; in commandFlows.test.ts, one that Start Session asks on that refusal and passes the flag for the answer chosen and nothing on Cancel; in consult.test.ts, one that the brief says to commit and push. The two UAT guides that quote the old refusal are updated to the new words. Releasable as a minor, because Start gains a way through it did not have: version.json moves to 3.8.0, stamped into the manifests with npm run stamp:version, with a CHANGELOG entry.

**Amended after acceptance:**

- 2026-09-17 — step 'start-recovery': its files: writers.test.ts asserts the refusal's old words and must follow the new sentence (claude-code (anthropic, claude-opus-5))
- 2026-09-17 — step 'start-session-asks': its files: the extension imports the router's flags through its package index, which must export the two new ones (claude-code (anthropic, claude-opus-5))

### Session 197 — A new session never inherits an earlier run's record

**Releasable: yes.**

Make a fresh registration start with no run record. In packages/router/src/session.ts, `start`'s fresh-registration branch (no session in flight, or a different one requested) checks for `.dabbler/runs/s<N>/` via `sessionRunDir`; where it exists, it moves the folder whole with the existing `moveEntry` to `.dabbler/superseded-runs/s<N>-<timestamp>/` just before `registerSessionStart`, and prints one line naming that folder. A continuation of the session in flight and a restored session are left untouched. One test in packages/router/test/session.test.ts: a start that registers a session whose `runs/s<N>/` holds a completed run moves the folder under `superseded-runs/`, names it in its output, and leaves no `runs/s<N>/` behind. Releasable as a patch: version.json moves to 3.8.1, stamped into the manifests with `npm run stamp:version`, with a CHANGELOG entry.

### Session 198 — One reviewer rule, and refusals that name the cause

**Releasable: yes.**

Make review cross-vendor everywhere and make every refusal about an unreachable reviewer name the cause that actually holds. First the operator's 2026-09-17 decision -- the reviewer is never from the authoring model's vendor, reversing session 151's same-vendor allowance -- is recorded with `dabbler session decision`. The surfaces then follow the rule: the projection marks each reviewer candidate from the authoring vendor as not usable while authoring is that vendor (kept visible, not hidden) and flags a chosen reviewer that conflicts; `reviewerRefusal`, `REVIEWER_HELP`, the role help and `configure`'s help drop "is allowed"; `dabbler configure --reviewer-model` / `--auxiliary-model` accept a same-vendor model with one warning; the pane's reviewer rows take the attention tone on a conflict and their picks carry the mark; Start's authoring-model list marks models from the Primary Reviewer's vendor while leaving them pickable. The refusals are rewritten from facts already in hand: `unreachableLadder` in route.ts looks the selected model up in `resolution.removed` and says which of vendor conflict, not listed by the vehicle, or no key holds, names the role's own flag (`--auxiliary-model` for the Auxiliary Reviewer), gives the api refresh command on api, and on its non-selected branch speaks of the seat's list or the keyless providers as fits; `fellThroughWarning` names skipped models and why, without raw rule ids, `task_type=` or the `ai_router:` prefix; `reviewingVehicleRefusal` in session.ts picks its ways forward by cause, tells an unread seat from an empty one, and says "the built-in default" rather than `transport.profile`; `held` says which reason a chosen model is not a candidate; `verify`'s and `verify adjudicate`'s VERIFICATION UNAVAILABLE carry the cause and real verbs instead of `router-config.yaml`; the pane's no-candidate warning stops mentioning keys on the seat vehicle. Tests change where they asserted the old sentences and gain one per behaviour the plan lists. Releasable as a minor: version.json moves to 3.9.0, stamped into the manifests with `npm run stamp:version`, with a CHANGELOG entry.

**Amended after acceptance:**

- 2026-09-17 — step 'start-refusal-cause': its files: The unread-seat stop must name the seat's free refresh, dabbler discovery refresh, which the start refusal and an existing driver test already use; route.ts named dabbler copilot refresh on the seat, a one-line fix to keep one refresh command. (claude-code (anthropic, claude-opus-5))

### Session 199 — A refused dispute goes back to the AI, and Resume is there when the loop is not

**Releasable: yes.**

Make a refused dispute a rejection the AI corrects instead of a stop nobody can move, and offer Resume when no loop is running. In packages/router/src/verify/disputes.ts the evidence checks `recordDispute` applies (at least one cite, inside the repository, a `path:START-END` range, a bare cite no larger than DISPUTE_EVIDENCE_INLINE_CAP) become one exported judgment, `judgeDisputeEvidence`, which `recordDispute` calls. In packages/router/src/drive.ts, `phaseDispositions` judges every reject disposition with that same judgment in place of its own `resolveRepoRelative` check, through one small exported helper, `dispositionRefusals`: a refused dispute goes back to the engine as a rejection carrying the refusal's own sentence and counts toward MAX_REJECTIONS; a stored dispositions.json read at the start of the phase is judged the same way, and one it refuses is treated as unanswered and asked again with the refusal as a reason rather than recorded. A refusal from `recordDispute` that the judgment could not predict (a round or finding not recorded) stays the `dispute-refused` stop. In packages/router/src/driver.ts the `dispute-refused` stop's moves add Resume Session for where the loop has ended. In tools/dabbler-ai-orchestration/src/providers/ActionRegistry.ts Resume is withheld at an engine-owned stop only while `loopAlive` reads the session's heartbeat as beating. Releasable as a patch: version.json moves to 3.9.1, stamped with `npm run stamp:version`, with a CHANGELOG entry.

### Session 200 — The extension suite does not read this machine's PATH

**Releasable: yes.**

Make the extension suite's one test that starts a session through the in-process router independent of this machine's PATH, so the GitHub runner, which has no `claude`, turns `Test` green and the next tag publishes. In tools/dabbler-ai-orchestration/src/test/suite/workExplorerTreeModel.test.ts, the test "the terminal and the Work Explorer name the same step, from one instruction at one seq" seeds a temporary directory with a stand-in `claude` and `claude.cmd` before `router.session.start`, puts it first on `process.env.PATH` with `PATHEXT` set, and restores both in a `finally`; nothing is executed, because the start check only looks the program up. The rest of the extension suite was searched for any other test that starts a session through the in-process router with a built-in engine (`createInProcessRouter`, `.session.start(`, `engine: "claude-code"`): the other hits are fixtures of recorded state, stubbed install readings or asserted argv, and start nothing, so this is the only test changed. The fix is proved by running the test with every directory holding `claude` stripped from PATH, before the fix (reproducing CI's refusal) and after it (passing), both outputs in the step's notes. Releasable as a patch: version.json moves to 3.9.2, stamped with `npm run stamp:version`, with a CHANGELOG entry.

### Session 201 — The extension suite runs where the machine cannot answer for it

**Releasable: yes.**

Make the extension suite's session-start test decided by its fixture rather than by the machine, and move the extension's unit suite into the Podman container the router suite already runs in, so the run of record reproduces CI's keyless, seatless, claude-less environment. `scripts/suite.mjs` gains the extension suite as a door of its own (mocha through `tools/dabbler-ai-orchestration/scripts/run-unit.mjs`, inside the same image with the same dependency volumes), `dabbler.yaml` declares the extension suite through it, and any test that is true only on Windows stays on the host, named in `scripts/suite-membership.json` with its reason, found by running the whole suite in the container and reading each failure; `check-suite-membership.mjs`, `scripts/ci-suites.json` and `docs/design/suite-runners.md` are kept in agreement with that. Before the test is touched, the extension suite is run in the container against it and must fail with CI's reviewer refusal; otherwise the step reports blocked. The `workExplorerTreeModel` parity test then seeds what `session start` reads -- a temporary home with a stand-in seat login, a current seat block for that identity in the suite's temporary catalog listing a non-Anthropic model the Primary Reviewer can take, and no `DABBLER_*_API_KEY` in the environment -- so no refresh is due, nothing is spawned or fetched, and the reviewer is reachable only because the fixture says so; everything it sets on `process.env` is restored in a `finally`. The rest of the extension suite is searched for other tests reaching `session start`, a catalog refresh or a provider key through the in-process router, each one found is fixed the same way, and the search is listed in the notes. The container run is the run of record. Releasable as a patch: `version.json` moves to 3.9.3, stamped into the manifests with `npm run stamp:version`, with a CHANGELOG entry.

### Session 202 — Plans first, code in sessions, and no dead ends

**Releasable: yes.**

Remove the dead end that session 3 of test-dabbler-orchestration-terminals met, in four simple moves and with no new stop, gate, question or setting. (1) The bootstrap templates (`bootstrap/templates.ts`: BOOTSTRAP_PLAN, PLAN_PROMPT, DECOMPOSITION_PROMPT) change to one rule: session 001 writes or imports `docs/planning/solution-plan.md`, session 002 challenges it and writes the numbered sessions, and neither creates, edits or deletes code, projects, build files, tests, a `dabbler.yaml` suite or packaging. Session 002's step that creates projects and its *Creates* line go, and session 002 is told to plan the first numbered session as the skeleton: for .NET the solution file and every project the plan names with their references, for Maven or Gradle the parent build and every module, plus the suite declared in `dabbler.yaml`, the packaging where the plan names handoff artifacts, and any architecture test the plan requires; later sessions fill modules in and never re-create what the skeleton made. Whether that skeleton needs a placeholder test is measured first, not assumed, on a two-project .NET sample and a two-module Maven sample built under the ignored `.dabbler/scratch/`, each with its suite declared and no tests, running the declared command; the result goes in the step's notes and decides the template's wording. (2) A driven session whose work steps are all accepted and whose change the framework measures as empty -- no tracked change and no untracked file against HEAD, by the same rule `assembleEvidence` uses (extracted, not restated), and HEAD still the commit recorded on the run when the plan was accepted (a new optional `plan_head` member of `driver/run.json`) -- is not sent to `verify`: the driver goes straight to the close, and the close, reading the same measure itself, passes the evidence gates as no change, stamps `noChange` on the session's record, and makes its usual state-file commit. No round, no run of record, no land commit, no release. The projection carries `noChange` and the Work Explorer says *no change*. (3) `session wait`, when no loop is driving and the run carries a recorded stop, prints the stop's reason and the moves from the stop table in the words `renderStop` already uses, naming Resume Session in VS Code first and then the terminal command. (4) `session cancel` commits the framework's own files -- `sessions.json`, `activity-log.json`, `project-work-plan.md` under the sessions directory -- with the message `Cancel session <N> of <sessions>`, as close commits its own, and nothing else. Releasable as a minor, because new repositories plan differently: `version.json` moves to 3.10.0, stamped into the manifests with `npm run stamp:version`, with a CHANGELOG entry.

**Amended after acceptance:**

- 2026-09-17 — step 'plans-first-templates': its checks: The whole bootstrap.test.ts fails in the check's built environment only on the commit-guard hook test, which needs sh on PATH (shellDir throws 'no sh on PATH'); that test predates and is untouched by this step. Narrow the check to the setup-sessions tests this step changed; the full file still runs in the suites. (claude-code (anthropic, claude-opus-5))

### Session 203 — A non-goal that turns out to be wrong is amended, not disputed

**Releasable: yes.**

Give a declared non-goal a forward exit when the work falsifies it, so the only way past a true finding stops being to dispute it. (1) `dabbler session plan amend --drop-non-goal "<text>" --reason "<why>"` drops ONE declared non-goal: the text must match a declared non-goal (trimmed, exact) or the call refuses and names what is declared, so the next call is typeable from the refusal; nothing adds a non-goal, because adding one would put finished, reviewed work retroactively out of scope; it is refused beside `--step` and beside `--max-rounds`, the one-amendment-per-call shape those two already hold each other to, and `--reason` is required as it is for both. The drop moves the text out of `non_goals` into a new optional `dropped_non_goals` member of `driver/plan.json` ({text, reason}), omitting `non_goals` when it empties, and appends to `amendments.jsonl` and the activity log like every other amendment, so it is read out at the close. The AI runs it and the reviewer still judges it: this is not an operator gate. (2) The reviewer sees the drop: `workPlanBlock` in `verify/prompts.ts` carries dropped non-goals beside the surviving ones, each with its reason, so the reviewer judges the reason instead of meeting an unexplained violation of a constraint it was told to hold the work to; and `nonGoalsLine` in `drive.ts` reads the plan from disk so a step asked after a drop no longer names the dropped one. (3) The decisions recorded during THIS session, and only those, go into the round's task block, read through a new `decisionEntries` in `writers.ts` beside the `amendmentEntries` it mirrors: no new gate and no new record, only what the session already wrote down. (4) `priorFindingsBlock`'s instructions gain one line: where the remediation did exactly what a prior round demanded and that created a new defect, say so rather than raising it as a fresh finding -- a prompt wording change carrying no test of its own. Releasable as a minor, because it adds an amendment an operator and an AI can both run and changes what every verification round is told: `version.json` moves to 3.11.0, stamped into the manifests with `npm run stamp:version`, with a CHANGELOG entry.

### Session 204 — An instruction says what it means

**Releasable: yes.**

Make the end of a session say so, so a mailbox loop stops where every sentence of prose already says it stops. (1) The `done` the close issues carries an `ask` -- one sentence saying this session is closed, that this is the end of the loop, and to stop and tell the operator -- and no `answer_command`, because it is owed no answer. `phaseClose` issues it at both of its sites (the collected close and the close it runs) and the pull's `complete` branch issues the same shape, from one exported text so the sentence exists once. (2) `session wait` holds the session it is watching: when `currentSession` goes null under a waiter that had a session, it prints that session's own `done` -- the one the close wrote, ask and all -- instead of the idle instruction. (3) No waiter prints a command that starts a session: a waiter on a repository that never had one says nothing is in flight and to tell the operator, while `idleInstruction`, which is what `session next` prints for a person, keeps its `session start` hint unchanged. That is the whole of the fix for the chaining eight sessions of `../csv-parser` ran at machine cadence -- the loop is not handed the door it is not meant to open. (4) Four surfaces that name something gone or say nothing useful are corrected with no new behaviour: `deps show` and `deps check` with no declaration say what `solution-dependencies.json` is FOR -- which repository produces a package a build file pins, the one fact no build file can express -- and that a solution living in one repository needs none; `deps --help` names `packages/router/schemas/solution-dependencies.schema.json` and says in one line that `scaffold` creates another repository rather than this one's declaration; `route.ts`'s `PromptTooLargeError` drops its advice to map the session to a module in the retired `docs/modules.yaml`, keeping the two moves that are real; and the git guard in `test/support/no-git.ts` stops offering to rename a test into `walk-*.test.ts`, a door session 122 closed, naming the `WALKTHROUGHS` list as the deliberate second move. Releasable as a minor -- the mailbox loop now stops where it is meant to: `version.json` moves to 3.12.0, stamped into the manifests with `npm run stamp:version`, with a CHANGELOG entry.

### Session 205 — A crashed loop comes back by itself

**Releasable: yes.**

Make a mailbox loop that dies without a recorded stop come back by itself, and make a crash leave evidence rather than a verdict. (1) The loop keeps a log: `session run --mailbox` tees everything the router writes through `writeOut`/`writeErr` into `.dabbler/runs/s<N>/driver/loop.log`, from the loop itself whoever started it, through one small seam in `output.ts`; the terminal keeps what it gets. (2) An error that is not a `Stop` escaping the mailbox loop appends `loop-crashed` with its message to `supervision.jsonl` and to the log, then is rethrown so the process exits 1 as before; `run.json` is not touched. (3) `session wait`, finding the heartbeat stale and `run.json` carrying no stop, starts `dabbler session run --mailbox` detached (through `selfArgv`), records `loop-restarted` with the attempt, the phase and the outstanding seq, and goes on waiting; the bound is two restarts per progress point (phase plus outstanding seq, read back from `supervision.jsonl`, so it resets when either moves), and at the bound it records a stop of a new kind `crash` -- added to the closed `stopKind` union in `driver-run.schema.json`, with the generated type refreshed and a situation in `driver.ts` whose ways on name the log and the restart command -- and prints it the way it prints any stop. A recorded stop is never restarted. (4) One test asserts every stop kind and code renders at least one executable way on through `renderStop`. (5) The walk in a scratch copy, recorded in `docs/uat/`. Releasable as a minor -- a session survives its loop dying: `version.json` moves to 3.13.0, stamped into the manifests with `npm run stamp:version`, with a CHANGELOG entry.

### Session 206 — The Reviewing AI's Vehicle row sets what it shows

**Releasable: yes.**

Make the Configuration pane's Reviewing AI > Vehicle row set the vehicle it shows. The row displays the Primary Reviewer's vehicle but is bound to dabblerSolution.setTransport, which writes the machine's dabbler.transport, so whenever dabbler.reviewerTransport (or a role's own transport) decides the reviewing vehicle the click changes nothing. The command becomes dabblerSolution.setReviewerTransport (setReviewerTransport in configurationCommands.ts): it offers the Primary Reviewer vehicle's reachable options and writes { reviewerTransport } through the router's configure, exactly as `dabbler configure --reviewer-transport` does; no pane row sets the machine's vehicle any longer. setRoleModel stops asking 'What carries the Primary Reviewer?' before listing models -- the vehicle row is the one control. The row's tooltip names the deciding layer whatever it is (the vehicle's decidedBy, in configuration explain's own words) on every shadowed-layer line, replacing the roleOwn-only sentence, and its explanatory sentence says the row sets the reviewing vehicle. Tests: solutionTreeModel.test.ts asserts the reviewing row's command is the reviewing-vehicle command and its tooltip names the deciding layer; commandFlows.test.ts asserts picking a vehicle calls configure with reviewerTransport, and the existing vehicle-question test for setRoleModel is rewritten to assert the model row asks no vehicle. Releasable as a patch: version.json moves to 3.13.1, stamped into the manifests with the stamp-version script, with a CHANGELOG entry.

### Session 207 — The verdict is read where the reviewer wrote it, and the label says what the gate decided

**Releasable: yes.**

Make a session that passed say so. First, the consequence is confirmed: writers.verdictHold refuses a release whenever the session record's verificationVerdict is not VERIFIED, and rounds.ts stamps that record with the last round's own word, so a non-blocking round whose reviewer wrote ISSUES_FOUND (or whose VERIFIED sat below a line of narration) holds a ship-by-default session's release although nothing blocked; session close re-stamps the same word from the latest round. Fix, in verdict.ts: parseVerificationResponse reads the verdict token at the start of any line -- VERIFIED or ISSUES FOUND/ISSUES_FOUND, bare, after a VERDICT: prefix or inside emphasis marks -- the first such line deciding; a token inside a sentence is not read and a response with no such line still fails closed as ISSUES_FOUND. A new sessionVerdict(verdict, blocking) maps a round that left nothing blocking to VERIFIED and returns any other round's word unchanged; rounds.ts (the non-blocking stamp), session.ts (the close) and progress.ts (buildVerificationView's terminal) use it, while each round's row keeps the reviewer's own word. The verification view also carries `minor` and `nits` counts, read from the latest round's non-blocking findings (section nits -> nits, otherwise minor), added to progress-projection.schema.json with the generated type regenerated; the Work Explorer tooltip shows `Verification: VERIFIED (1 minor, 2 nits)` from them. The reviewer prompt (prompt-templates/verification.md) says plainly that the first line is the verdict alone. Releasable as a patch: version.json moves to 3.13.2, stamped into the manifests, with a CHANGELOG entry.

### Session 208 — A quiet AI is said so in minutes, and the asks say what the framework will refuse

**Releasable: yes.**

Make a quiet AI something the framework says within minutes, and make the texts the AI reads say what the framework will refuse and what hangs. In packages/router/src/drive.ts the watcher poll inside `invoke` (the path the mailbox engine takes too) gains a constant quiet threshold of 300 seconds beside the configured stall threshold: while an answerable instruction is outstanding past it, the poll asks the existing watcher rule (`readWatcher`) at that threshold -- at most once a minute, since the probe costs a git call -- and when the reading is `instruction-outstanding` (no file changed for five minutes, or none since the instruction) it writes one plain line to the Dabbler terminal (no answer for N minutes, no file changed for M, the AI's CLI may be waiting on a command that hung, look at its terminal) and one `instruction-quiet` row to supervision.jsonl, once per instruction. A moving tree reads quiet under the same rule and keeps today's `instruction-overdue` at the stall threshold. The decision is a small pure exported function so drive.test.ts can prove it. Then the wording: the skeleton-session text in both plan templates of packages/router/src/bootstrap/templates.ts says the declared suite carries `expensive: true` where its run is the run of record and carries its hang limit (`dotnet test --blame-hang-timeout`, Surefire's `forkedProcessTimeoutInSeconds`); the planning text's Java handoff names `mvn package` taking `{output}` as `packaging.pack` requires (for example through a property the POM's jar or war plugin reads as its output directory); the step ask in drive.ts says every test command the AI runs has a time limit and a test never starts a build nor waits without a timeout; and the CSV tutorial, rendered from tools/dabbler-ai-orchestration/scripts/render-csv-walkthrough.mjs and re-rendered rather than hand-edited, says VS Code's Testing view lists tests only once its own Java or C# tooling has built the project. Releasable as a patch: version.json moves to 3.13.3, stamped into the manifests, with a CHANGELOG entry.

### Session 209 — A first push sets its upstream, and planning is not mistaken for a hang

**Releasable: yes.**

Make a brand-new repository's first session land, stop the quiet notice firing on a planning AI, and ignore the Maven shade plugin's by-product. In packages/router/src/drive.ts the land's plain push moves into one small exported function: where the branch has an upstream it runs `git push` as today; where it has none and the repository has exactly one remote it runs `git push --set-upstream <remote> <branch>`; where it has none and more than one remote it stops `land` naming that command, because which remote is the trunk's is a person's to say (the no-remote stop is unchanged). The quiet-tree rule (`quietTreeProbeDue`) takes the instruction's step id and is never due for the `plan` step, which is asked to change nothing; that step keeps the stall threshold alone and every work step keeps the five-minute notice. In packages/router/src/ecosystem.ts the Maven entry of the build-output ignore list carries `dependency-reduced-pom.xml` beside `target/`, written by `ignoreBuildOutput` before a step's checks. Tests in drive.test.ts and ecosystem.test.ts prove each. Releasable as a patch: version.json moves to 3.13.4, stamped into the manifests with `npm run stamp:version`, with a CHANGELOG entry.

### Session 210 — A model is checked against the list it was offered from

**Releasable: yes.**

Make `dabbler configure` judge a model against the same checkout, vehicle and list that `configuration options` offered it from, and make a selection the vehicle now in force does not list say so. In packages/router/src/cli/configure.ts every reading configure uses to judge a choice -- the reviewing vehicle and the machine vehicle behind `transportFor` in particular -- is read for `--repo-root` (options.repoRoot) exactly as `configuration explain` and `options` read it, so a model `options` offers for a checkout is accepted for that checkout from any working directory. In packages/router/src/projection.ts the role node and the authoring node carry one new fact: where a selection exists and the list of the vehicle in force neither names it nor a counterpart of it, which vehicle does not list it; `configuration explain` and `options` (cli/configuration.ts) and the pane's model rows (solutionTreeModel.ts) say that vehicle does not list the model and that the next session -- or, for the Auxiliary, the first dispute -- will stop on it, instead of "it is used". The selection is neither cleared nor substituted. Tests: a new configure.test.ts keeps the sweep (every model `options` offers for each role, across engine x machine vehicle x reviewing vehicle over a small arranged catalog, is accepted by `configure --repo-root` from another directory) and proves a seat-only model is refused in an `api` checkout naming `api`; configuration.test.ts proves the not-listed report for an authoring model and an Auxiliary. The Playwright walk configuration-pane.spec.ts is extended to an `api` checkout over the Reviewing Vehicle row and the three model rows. Releasable as a patch: version.json moves to 3.13.5, stamped into the manifests with `npm run stamp:version`, with a CHANGELOG entry.

**Amended after acceptance:**

- 2026-09-18 — step 'walk-the-reviewing-rows': its checks: The extension imports the router through packages/router/dist/index.cjs, which esbuild.js does not rebuild; without building the router first the walk drives a stale router and the new not-listed row cannot appear. The build is prepended; the other two checks are unchanged. (claude-code (anthropic, claude-opus-5))

### Session 211 — A reviewer the pane offers can review, and a pause says Resume

**Releasable: yes.**

Let a reviewer the pane offers actually review, keep the preference-order notice out of the way, and make a pause say Resume Session first. In packages/router/src/transports/api.ts, `HttpStatusError` carries its status, and `callModel` retries once more without the thinking generation param (`thinking`, `thinking_level` or `thinking_budget`) when a provider answers 400 and its own words say that param is not supported for the model; the result's metadata carries the dropped param and the vendor's sentence, and one stderr line says the call ran without it. Any other 400 fails as today; there is no model table and no probing. packages/router/src/verify/rounds.ts writes that into the round's row as `dropped_param`. In packages/router/src/selection.ts `fellThroughWarning` says nothing when the chosen model is the operator's own selection, and where it speaks it names the first three models skipped and counts the rest. In packages/router/src/drive.ts the verification stop's reason opens with the refusal that stopped the round -- the verify log's last line -- ahead of whatever preceded it. In packages/router/src/driver.ts the way on under the pull and the mailbox (both record engine `cli`) leads with clicking Resume Session and gives `dabbler session run --mailbox` second as the way outside VS Code, instead of `dabbler session next`; the extension's fallback in workExplorerTreeModel.ts follows, and the tests that asserted the old wording are updated. Tests: a new api.test.ts (a 400 naming thinking as unsupported is retried without it and its answer returned; any other 400 is not retried), rounds.test.ts (the row records the dropped param), selection.test.ts (no notice for a selection; a bounded notice otherwise), drive.test.ts (the stop's reason begins with the refusal). Releasable as a patch: version.json moves to 3.13.6, stamped into the manifests with `npm run stamp:version`, with a CHANGELOG entry.

**Amended after acceptance:**

- 2026-09-18 — step 'notice-out-of-the-way': its files: selection.ts is tested in roleSelection.test.ts; selection.test.ts tests checks.ts (claude-code (anthropic, claude-opus-5))

### Session 212 — Every setting the vendor refuses is dropped, not just the first

**Releasable: yes.**

Make the direct-API transport drop every generation param the vendor refuses, not just the first thinking one. In packages/router/src/transports/api.ts, `refusedThinkingParam` becomes a rule over any param the call carries: a 400 whose words say something is not supported and name a generation param the call carried (underscores ignored, the longest such key preferred, so `thinking_budget` wins over `thinking`) drops that param and calls again without spending a retry; each refusal drops one more, bounded by the number of params the call carried, so Anthropic's `effort` and `thinking` refused one per call end with a plain call. A 400 naming no param the call carried is handled exactly as today. The result's metadata carries `dropped_params`, a list of {param, reason} in the order dropped, and each drop writes its one stderr line as today. packages/router/src/verify/rounds.ts's `droppedParam` becomes `droppedParams`, returning that list, and the round's row records it as `dropped_params` when it is non-empty. Tests: api.test.ts gains a provider that refuses `effort` and then `thinking` in two successive 400s and is called a third time with neither, its answer returned with both on the record; the existing 'any other 400' test confirms a 400 naming no param is not retried without params, and the Google test is updated to the new rule; rounds.test.ts's row test follows the rename. Releasable as a patch: version.json moves to 3.13.7, stamped into the manifests with `npm run stamp:version`, with a CHANGELOG entry.

### Session 213 — One authority for each lifecycle fact

**Releasable: yes.**

Give each lifecycle fact one authority. The typed `dabbler session declare` and its in-process door go, so whether a session releases is decided in one place, by `releaseOfPlan` under the checkout's `dabbler.release`. A person gains a one-way `dabbler session hold-release --reason`, read by `releasabilityOf` as a third hold and offered by the `publish` stop, so a release that cannot succeed still closes correctly as held. `callerIsEngine` recognises every engine -- by the markers measured in each engine's shell and by `DABBLER_ENGINE_TERMINAL=1`, which the extension sets on the terminal it opens for the AI's CLI -- and `cancel --force`, `close --force` and `hold-release` refuse an engine in the same words. Every command a stop's ways on print runs as printed, held so by one test that hands each to the CLI's own parser. The loop reads the session's status at the mailbox poll, at each phase boundary and before the commit and the push, and ends with a `done` naming the cancellation when its session is no longer in flight; `session cancel` says what it left uncommitted. `session next` refuses to take a live loop's lease, and the four messages that named it name the waiter where a loop is driving. Proved by failure injection on the built bundle. Releases as a minor, 3.14.0: one verb added and a capability gained; the removed verb was never a consumer's to run under the driven lifecycle.

**Amended after acceptance:**

- 2026-09-20 — step 'no-engine-ends-a-session-by-force': its files: cli.test.ts's forced-cancel case cleared only the two old markers, so under a Copilot shell its person half would read as an engine; it now clears ENGINE_MARKERS (claude-code (anthropic, claude-fable-5-1))
- 2026-09-20 — step 'the-typed-declare-goes': its files: inProcess.test.ts and bootstrap.test.ts never named the door (bootstrap's asserts the managed body does NOT name it); progress.ts comments and the work-plan schema's description named the typed verb, and the generated type follows its schema (claude-code (anthropic, claude-fable-5-1))
- 2026-09-20 — step 'every-way-on-runs-as-printed': its files: drive.ts needed no change: the printed commands are all driver.ts's (claude-code (anthropic, claude-fable-5-1))
- 2026-09-20 — step 'the-loop-ends-when-its-session-has': its files: the mailbox adapter needed no change -- the driver's own poll around it reads the ledger -- and a loop ending with its session is a walk, so its test is walk-session's beside the pure judge in drive.test.ts (claude-code (anthropic, claude-fable-5-1))
- 2026-09-20 — step 'next-leaves-a-live-lease-alone': its files: loopAlive moved beside loopPath in driver.ts, re-exported from drive.ts, so session.ts can ask whether a loop is driving without importing the module that imports it (claude-code (anthropic, claude-fable-5-1))
- 2026-09-20 — step 'prove-it-by-failure-injection': its files: the injection found a defect: an answer arriving after a cancellation was told to run session start, and with an earlier closed session on the ledger was aimed at it; report now takes the session in flight only and answers with the ended session's own done (claude-code (anthropic, claude-fable-5-1))
- 2026-09-20 — step 'release-minor': its files: the workspace lint's boundary check, run before the release, refused a new import cycle (driver->progress): liveLoopSession moved from driver.ts to session.ts, which already reads the ledger (claude-code (anthropic, claude-fable-5-1))

### Session 214 — No silent wait

**Releasable: yes.**

No silent wait: at every moment the framework says who it is waiting on, and no wait is unbounded, invisible or unanswerable. `run.json` gains one `waiting` member -- exactly one of the author, a framework job or a person, with what it is for, since when, by when, and the last REAL progress, which is a persisted milestone and never a heartbeat -- and `session wait` beats a beacon of its own beside the loop's heartbeat, so 'author owes dispositions, no waiter listening' is a different sentence from 'the AI is slow'. `dabbler status`, the Work Explorer session row and the Dabbler terminal all read that one record and re-derive none of it. Every framework job runs against a deadline read from that job's own history where this repository has one and a declared default where it does not; past it the job is ended, started once more, and only then is it a stop naming the job, how long, and its log. A stop the framework can cure stops nothing: the close rewinds to the phase that remakes the gates that failed, bounded by the SET of gates rather than by a timestamped sentence; a tree that moved after the run of record is tested again; a missing work plan sets the phase to `plan`; a dispute that cannot be written refuses the dispositions answer instead of stopping; and a reviewer call that failed is retried against the reviewer the operator CHOSE, with the transport's own words on the round's record, so a briefly unavailable service never reaches a person as a vendor conflict. A stop that remains reaches the person as a notification carrying its first sentence and who acts, under both modes. Nothing runs where nobody can see it: a revived loop's `loop.log` is followed in the Dabbler terminal, and Stop Session beside the session in the Work Explorer runs `session interrupt --stop`, which the mailbox honours during a job. One loop drives a session: the poll that waits on an answer reads the lease, and a loop removes the heartbeat only where the pid in it is its own. A work plan whose check names a program this machine cannot find is refused while the author can still rewrite it, rather than charged to the author three times afterwards. The managed body says what the waiter prints, including the kinds the guidance does not name today. Releases as a minor, 3.15.0: a new action and a session row that says who the session is waiting on; nothing a consumer runs today changes shape.

**Amended after acceptance:**

- 2026-09-20 — step 'every-job-has-a-deadline': its files: A job's own history needs a duration, and the status file the runner writes carries only the exit and the end; the runner records its start beside them, which is a field on a record that already exists rather than a new one. (claude-code (anthropic, claude-opus-5))
- 2026-09-20 — step 'the-reviewer-the-operator-chose': its files: Putting the failure on the round's own record means a field on the round row, which is declared in rounds.schema.json and generated from it; the row is where a failure stays readable after a retry succeeds. (claude-code (anthropic, claude-opus-5))
- 2026-09-20 — step 'one-loop-drives-a-session': its files: A loop that ends because another took the lease is a fact about a running loop, and walk-session.test.ts already drives a real mailbox wait; the sibling test belongs beside it rather than as a stub in the unit file. (claude-code (anthropic, claude-opus-5))
- 2026-09-20 — step 'stop-session-is-a-click': its files: A stop honoured DURING a job is a fact about a running loop with a job outstanding; walk-session.test.ts drives real phases with in-process jobs, so the test belongs there rather than as a stub in the unit file. (claude-code (anthropic, claude-opus-5))
- 2026-09-20 — step 'prove-it': its files: The proof found the waiter reading measuring the wrong thing: a waiter prints the instruction it finds and exits, so 'a waiter is listening now' is false for every normal step and the sentence would cry wolf. The beacon has to stamp DELIVERY -- has a waiter read this instruction -- which is what the second beta test could not say. Fixed in its own files with its tests and the pages that describe it. (claude-code (anthropic, claude-opus-5))

### Session 215 — The loop outlives its questions, and Resume goes

**Releasable: yes.**

The loop outlives its questions, and Resume goes. A stop a person owns no longer ends the loop: it is recorded and rendered as today, `waiting` names the person (214's record), and the loop stays alive and carries on by itself when what the person owes has visibly moved -- the record a way-on verb wrote, or the working tree -- re-entering the phase the stop was raised in, so each way on is the command it always was and running it is the answer, exactly as a report is. The "carry on from where it stopped" choice goes from every stop with it: there is no loop to start again, so the ways on are the remedies and ending the session. An AI service that cannot be reached is retried on a clock the person can see -- the next attempt on `waiting.by`, the transport's own words on the round's record -- with Retry Now (`dabbler session interrupt --retry-now`) making the loop try at once. What only a person possesses is asked at plan acceptance, before any file changes, rather than by `packageSession` between the land and the close: one function beside `NOTHING_TO_PUBLISH` asks the six refusals that can be known before the work -- a dependency resolving from source, a malformed `packaging` block, an unset `packaging.push.secret`, a pack naming `{version}` where the publish phase supplies none, a `version.json` the manifests disagree with, and the tag for the current version already on origin -- by calling the readers `packageSession` calls and reading the block it will read, which fixes `declare`'s own two defects: a `PackagingConfigError` is no longer swallowed into a releasable declaration, and a module session is no longer judged by the root block. What the plan can answer refuses the PLAN with that sentence and reaches no person; what only a person can answer is asked by the living loop with the recommended way on first, and the credential is read again at the publish, which stays the authority. Opening the editor continues a running session: the record says whether a session is meant to be running -- in flight with no stop -- Stop Session and Cancel clear it, closing a terminal clears nothing, and on activation the extension starts the loop for such a session through the crash layer's own bound. Reconnect Authoring AI replaces Resume for a dead CLI: offered on the in-flight row when the AI is disconnected -- no waiter listening, an instruction owed, past its notice -- it opens the engine with the waiter sentence as Start does and never starts a second author. Resume Session goes from the extension, the managed body and the pages; outside the editor the way back is what it has always been, `dabbler session run --mailbox`. Releases as a major, 4.0.0: the Resume Session command is removed, so a consumer's keybinding, task or script that names it stops working.

**Amended after acceptance:**

- 2026-09-20 — step 'a-person-owed-does-not-end-the-loop': its files and checks: The step's own proof -- a person-owned stop that leaves the loop running and a way on that carries the session to its close -- is a whole session driven from one call, and whole-session drives live in walk-session.test.ts. drive.test.ts keeps the reading the waiting loop polls; driver.test.ts keeps the ways on. (claude-code (anthropic, claude-opus-5))

### Session 218 — Replace the mailbox handoff with one chained exchange

**Releasable: no — held: Session 219 owns the installed proof and the release: this session's chained exchange has not yet met an installed VSIX with a real interactive engine, and the session plan says it publishes nothing..**

Replace the mailbox handoff with one chained exchange, on the pull the router already has. `dabbler session report` gains `--next`: it performs the ordinary report exactly as today and, only once that report is accepted, calls the same `sessionNext` advancement `session next` calls, holding the call open across whatever the framework does next -- checks, named tests, verification, the run of record, the land, the push, the close -- so it never returns the synthetic `wait`, and prints exactly one instruction or `done` as JSON on stdout with the report's own confirmation and all progress on stderr. Under the pull every generated `answer_command` carries `--next`; push mode, mailbox mode and a report without `--next` behave as they do now. A chained answer repeated after its process died returns or continues from the record: the answer is accepted once and no phase, round, commit or push runs twice, and two exchanges racing are settled by the driver lease before a side effect. `session cancel <the session in flight> --reason` succeeds without `--force`, records the reason and leaves the tree alone; `cancel --force` stays a person's. The managed instruction and the pages that teach the loop describe one initial `session next` and background `answer_command`s, with no waiter to re-arm. In the extension Start Session opens the interactive AI and the Dabbler Terminal and no mailbox loop, its opening sentence asks for the initial `session next`, Resume Session is no longer offered, and the Dabbler Terminal stays an observer that rebuilds phase, owner, elapsed time, latest progress and the instruction owed from the record when it is reopened. A proof drives one whole fake-engine session through the built router in a disposable repository with a local bare remote, interrupts it during a long check, kills one chained process after its answer is durable and repeats it, and records what happened.

**Amended after acceptance:**

- 2026-09-20 — step 'report-next-chains': its files: The whole-session behaviours (through a long job with no wait, a repeated answer, a lost lease) need real child jobs, and the harness that drives a pulled session with them is walk-session.test.ts; drive.test.ts gains nothing. (claude-code (anthropic, claude-opus-5))
- 2026-09-20 — step 'report-next-chains': its checks: The step's tests live in walk-session.test.ts, so its check runs that file too. (claude-code (anthropic, claude-opus-5))
- 2026-09-20 — step 'start-opens-no-loop': its files: With Resume Session gone, the router's own stop sentences, the start verb's closing line, the consult brief and the undelivered-instruction sentence would send a person to a button that does not exist or a loop nothing starts: they say dabbler session next now, and a printed instruction is stamped delivered so a pulled session is not read as unread. (claude-code (anthropic, claude-opus-5))
- 2026-09-20 — step 'start-opens-no-loop': its checks: The step changes router sentences and their tests, so its checks run those router tests and the router typecheck beside the extension's. (claude-code (anthropic, claude-opus-5))
- 2026-09-20 — step 'proof-chained-exchange': its files: The proof's first run found that a chained answer repeated after the close was told the idle done, whose ask names session start; it is told the ended session's own done instead, with the walk test that holds it. (claude-code (anthropic, claude-opus-5))

### Session 219 — Prove the installed conversation before the four soaks

**Releasable: yes.**

Prove the installed conversation before the operator's four soaks, and release what passes as 3.16.0 -- a minor, because the chained exchange of session 218 is a new capability an installed extension now uses by default. Everything that must be inside the candidate is done first: the version and its changelog entry, the Dabbler Terminal drawing a replayed router line the same way it draws its own (no line begins `dabbler [`, and a step or a phase looks the same whoever wrote it), and the user-facing pages saying in plain language what a person sees -- the interactive AI terminal, the background chained exchange, the observational Dabbler Terminal, interruption and cancellation. Then the existing installed-VSIX Playwright walk is adapted, not replaced, to the chained exchange: it stages its own disposable TypeScript repository with a local bare remote and a pack-only handoff, installs the VSIX into a disposable VS Code profile, starts the session from the Work Explorer with the real interactive engine visible, asks one question while the author works and one while a background exchange waits on a long framework job, closes and reopens the Dabbler Terminal, interrupts once with a course correction, kills one chained exchange after its answer is durable and watches the engine repeat it, reads the record for exactly-once acceptance and side effects, checks that no router, engine, test or package process is left, and in a separate disposable run has the author cancel its own session and checks the reason, the preserved files and the absence of any later commit, push or publish. One candidate VSIX is built once; its checksum is recorded; the Claude Code run, the Copilot CLI run, both cancellation runs and a direct-implementation baseline for wall time and AI credits all use that file. A failed case keeps its evidence, gets only the demonstrated production fix, a new candidate, and both engine cases again from clean profiles. One acceptance report records all of it and names the exact candidate approved for the soaks. The release is this repository's tag-driven one, made by the framework only after the verdict.

**Amended after acceptance:**

- 2026-09-20 — step 'installed-acceptance': its files: The acceptance rejected a build and two walked candidates, and each rejection's production fix rides here with its test: the package's ignore list, the managed instruction's rule for an answer command that was cut off, and the forced-cancel refusal's advice to an engine. The walk itself was corrected where it, not the product, was at fault. (claude-code (anthropic, claude-opus-5))

### Session 220 — What 219 left owed

**Releasable: no — held: 3.16.0 is the package that was walked as published and the one the operator's developers install on 2026-09-21; these fixes wait for the next release rather than replacing it, unwalked, the same morning..**

Settle the three things session 219 recorded as owed. (1) 219 said a framework job holds its caller's output, so Claude Code learns late that a killed answer command died. Measured on this Windows host before any change, twice -- from Node directly and through Git Bash -- a detached job started as `spawnDetachedJob` starts it does NOT hold the pipe: the pipe reached its end when the caller exited (1.5 s and 1.7 s), not when the 6-second job did; what does hold it is a surviving process in the killed command's own chain. So `spawnDetachedJob` is left as it is, one test pins the property the chained exchange depends on, and the plan section, the acceptance report and STATUS.md are corrected to say what was measured and that the late notice's cause is unproven. (2) `session interrupt` says what will happen to the message under the chained exchange: it arrives with the next instruction while a step is owed, and once every step is answered it arrives only if the review raises an instruction. (3) The installed walk takes the instruction an interrupt was filed against from the framework's own reply rather than from its last poll. No release: patch-sized fixes that ride in the next one.

**Amended after acceptance:**

- 2026-09-21 — step 'interrupt-says-what-happens': its files: the driving guide quotes the reply this step changes (claude-code (anthropic, claude-opus-5))

### Session 221 — A suite's results read as one line a project

**Releasable: no — held: The operator walks a locally built 3.17.0 VSIX first and says whether it goes to the Marketplace; on their yes it is tagged with `dabbler release`, one release carrying sessions 220 and 221..**

Make a suite's run of record read as one line a test project for `dotnet test` and Maven Surefire, and no other framework. A new `testOutput.ts` holds two pure readers from a line of a suite's output to an event (project started; project result with passed, failed and not-run counts; project that found no tests; a failing test and its first message line), tested against trimmed real output. `dabbler test-evidence run` pipes the suite's output instead of inheriting it, writes every byte unchanged to a raw log, and prints the router's own event lines as events arrive -- never reordered, never buffered -- with the failing tests and the raw log's path under a failed project; a suite neither reader is for, or a run in which a reader recognised nothing, prints what it prints today, and the outcome stays the exit code. The Dabbler Terminal draws those events with a green check, a red cross or a warning mark and tones the counts. Separately, `session start` compares a chosen model to its role's list by the normalized token every other reader uses, so a vendor's dated id for a model the seat lists under its own name starts. version.json goes to 3.17.0 (a minor: a capability) with one changelog section covering this session and 220. Nothing is published by this session.

**Amended after acceptance:**

- 2026-09-21 — step 'suite-output-readers': its files: a new module is declared in the boundary file, which the lint check holds (claude-code (anthropic, claude-opus-5))
- 2026-09-21 — step 'terminal-draws-results': its files: the terminal reads the event names from the router's own export rather than spelling them twice (claude-code (anthropic, claude-opus-5))

### Session 222 — A running job's output is shown from its first byte

**Releasable: no — held: It rides in the 3.17.0 the operator is walking as a local VSIX; nothing is tagged until they say so..**

The Dabbler Terminal's first look at a run marks every job log already on disk as read up to its current size -- an earlier job is named, not replayed -- and does so to the RUNNING job's log too, so a terminal opened, reopened or reloaded while a job runs drops what the job had written so far; the operator saw seven lines of a 9 KB Maven log, the first starting mid-word. In `sayEarlier`, the log of the job the run record is carrying starts at its first byte; every other log keeps today's rule. One test, failing today, holds it. A patch-sized fix that rides in the unpublished 3.17.0; this session publishes nothing.

### Session 223 — A Maven release can start, and a job's output is one piece

**Releasable: no — held: It rides in the 3.17.0 the operator is walking as a local VSIX; nothing is tagged until they say so..**

Fix two things read from the operator's csv-parser walk. (1) A releasable Maven session on Windows cannot publish: `runStep` in packaging.ts starts its command with a bare spawnSync, the one argv in the router that does not go through `spawnSyncProgram`, so `mvn` (a `.cmd` shim) cannot start -- the record says `could not start: ENOENT: spawnSync mvn ENOENT` and the stop said only `pack: exit null`. runStep uses spawnSyncProgram, and a step whose exit is null is printed with its own output line so the stop says why. (2) The Dabbler Terminal cut a job's output in two: in one poll it drained the job's log under the job's divider and only then said `working`, so the next read was drawn under the divider again and the operator took the tail for the whole. `poll` says the activity before it drains the job logs. Patch-sized fixes that ride in the unpublished 3.17.0; this session publishes nothing.

### Session 224 — Every configured choice is the repository's, and the machine's is its default

**Releasable: no — held: It ships with session 225 as one release, after the operator has walked a locally built VSIX and said yes..**

Give every configured choice the repository's own layer, by the operator's six rules of 2026-09-21. The engine, the Primary Reviewer's model and the Auxiliary Reviewer's model are today kept only in the per-user preferences.json, so a change in one VS Code window is a change in every repository on the machine; their checkout settings (`dabbler.engine`, `dabbler.reviewerModel`, `dabbler.auxiliaryModel`) are declared in settings.ts and read or written by nothing. They join the four layers the vehicle and the authoring model already use -- a flag on the call, this checkout's .vscode/settings.json, the machine's preferences.json, what ships -- and no fifth is added. `dabbler configure` writes the checkout and also seeds the machine's default where it holds none; `--mine` writes the machine's default only. `configuration explain` and the projection say which layer decided each choice. `session start` with no `--engine` reads the engine through the same layers. This is the router's half; the extension's half is session 225. Nothing is published: it ships with 225 after the operator walks a local VSIX.

**Amended after acceptance:**

- 2026-09-21 — step 'a-layer-for-every-choice': its files: role selection is tested in roleSelection.test.ts; selection.test.ts is about test selection (claude-code (anthropic, claude-opus-5))
- 2026-09-21 — step 'configure-saves-to-the-repository': its files: configuration.test.ts's machine helper must clear every default a checkout's choice now seeds (claude-code (anthropic, claude-opus-5))
- 2026-09-21 — step 'explain-says-whose-each-choice-is': its files: a role's selection must be read from the checkout the configuration was loaded FOR, which the loaded config now records; the test sits beside the authoring model's in configuration.test.ts (claude-code (anthropic, claude-opus-5))

### Session 225 — Start asks nothing, and the Configuration is this repository's

**Releasable: no — held: The operator walks a locally built 3.18.0 VSIX first and says whether it goes to the Marketplace; on their yes it is tagged with `dabbler release`, one release carrying sessions 224 and 225..**

The extension's half of the operator's six rules of 2026-09-21 for where a configured choice lives; session 224 gave the router the repository's layer for every choice. Start Session asks for no engine and no model: it starts with what the Configuration shows for this repository, and where that names no engine -- or a seat's engine and no model -- it says so and points at the Configuration. A second command, Start Session with Different Models..., asks what Start asks today and passes it on that one call, writing nothing. Keep as My Default becomes Keep as Machine Default, is offered on every row that holds a choice (both vehicles, the engine, the authoring model and both reviewers' models), and writes the machine's default only. Each of those rows says whose its choice is -- this repository's or the machine's default -- from the projection's decidedLayer. A UAT page gives the operator one numbered check per rule. version.json goes to 3.18.0 (a minor: capabilities) with one changelog section for 224 and 225. Nothing is published by this session.

**Amended after acceptance:**

- 2026-09-21 — step 'start-asks-nothing': its files: the new command is registered beside Start in sessionCommands.ts and shares its menu's when-clause, so extension.ts and the action registry did not change (claude-code (anthropic, claude-opus-5))

### Session 226 — Different models means the reviewers too

**Releasable: no — held: It rides in the 3.18.0 the operator is walking as a local VSIX; nothing is tagged until they say so..**

Start Session with Different Models... asks for the engine and the authoring model and nothing else, so the choices that most often have to change with the author -- the two reviewers, neither ever from the author's vendor and the Auxiliary never from the Primary's -- cannot be made for one session. The operator met it in csv-parser, where a Claude author was refused because that repository's saved Primary Reviewer is Claude's, and asked the same morning whether the Auxiliary must be selectable too: yes, because a one-session author and primary routinely land on the saved auxiliary's vendor, nothing says so at the start, and the session stops at its first dispute. `dabbler session start --reviewer-model <id> --auxiliary-model <id>` records each on the session's own ledger row and writes no setting; each reviewing role's model is then read as the session's own, then this checkout's, then the machine's default, through the one reading the start's check and the round both use; the start judges the reviewers it names; and the command asks for both after the engine and the authoring model, each list narrowed by the picks before it. Start Session itself still asks nothing. It rides in the unpublished 3.18.0; nothing is published by this session.

**Amended after acceptance:**

- 2026-09-21 — step 'a-session-carries-its-reviewers': its files: the verb's parser already takes any flag with a value, so the behaviour is the writer's and is tested there; the verb-to-row path is held by step 2's start test (claude-code (anthropic, claude-opus-5))
- 2026-09-21 — step 'one-reading-session-first': its files: the round reads a session's named reviewers off its ledger row through a reader in sessionState.ts, which is tested where such a row is written (claude-code (anthropic, claude-opus-5))
- 2026-09-21 — step 'different-models-asks-for-the-reviewers': its files: the reading for the author about to be launched takes the authoring model as well as the engine, which host.ts's signature had to admit (claude-code (anthropic, claude-opus-5))

### Session 227 — Different models means the reviewing vehicle too

**Releasable: no — held: It rides in the 3.18.0 the operator is walking as a local VSIX; nothing is tagged until they say so..**

Start Session with Different Models... asks for the engine, its model and both reviewers and not for the reviewing vehicle, which session 226 wrote down as a non-goal on the author's own call; the operator asked why. Their rule 3 said vehicles and models, the reviewing vehicle is the second vehicle, and it is not separable from 226: the reviewer lists the command offers are what the reviewing vehicle lists, so a session that should be reviewed over the seat rather than the direct API is offered the wrong models. `dabbler session start --reviewer-transport <vehicle>` records the vehicle on the session's own ledger row and writes no setting; `explainReviewingTransport` reads it from the configuration it is given, above every saved layer and beneath an actual flag on the call; the start's check, a round's dispatch and a round's grant each read a configuration stamped from the session's row; and the command asks for it after the authoring model and BEFORE the reviewers, whose lists are then that vehicle's. Start Session itself still asks nothing. It rides in the unpublished 3.18.0; nothing is published by this session.

### Session 228 — A machine's default model belongs to its default engine

**Releasable: no — held: It rides in the 3.18.0 the operator is walking as a local VSIX; nothing is tagged until they say so..**

The operator found their machine's default engine is Claude Code while its default authoring model is gpt-5.6-luna. Session 224 seeds each choice onto a machine that holds none of it, one at a time, so a Copilot repository's model became the default beside an engine that cannot run it, and a repository opened for the first time falls back to the pair. Measured on the 3.18.0 build: the pane's row announces it and `session start` refuses it before anything is billed, but the refusal says the model was chosen in this checkout's `.vscode/settings.json`, a file that repository does not have. The refusal names the layer the reading already carries (`selectedBy`), and `configure` seeds a checkout's authoring model as the machine's default only where the machine's default engine, as the call leaves it, is the engine this repository runs. It rides in the unpublished 3.18.0; nothing is published by this session.

**Amended after acceptance:**

- 2026-09-21 — step 'the-pages': its files: The changelog is the extension's, tools/dabbler-ai-orchestration/CHANGELOG.md; the plan named a path that does not exist (claude-code (anthropic, claude-opus-5))

### Session 229 — A proposal is the way past every wall

**Releasable: no — held: The operator walks the local VSIX, built and --force-installed from this checkout, before this ships; session 230 releases it..**

Give every wall a door, and one door for all of them: `dabbler session propose --reason "<why>" <what>`, where <what> is only a change the framework can apply -- a plan amendment (a step's files or checks, a dropped non-goal, the round cap; now also allowed against an accepted step, which re-opens it and what depends on it) or `--hold-release`. Free text alone is refused with the shapes it accepts, and a second proposal of the same thing is refused naming the first. A proposal is recorded in the activity log with who proposed it and why, and applies nothing on its own. The Primary Reviewer rules on it once, as a one-question round: endorse, or return ONE concrete finding, which the author disposes of like any finding. An endorsed plan amendment is applied and recorded as endorsed by the reviewer; a hold, or anything not endorsed, becomes a stop of kind `proposal` whose menu is Approve / Reject / Cancel, and in VS Code that stop -- and no other -- opens a modal with the reason, the reviewer's verdict, the exact change and three buttons. Approval (a person's verb) applies exactly what was proposed and records who and when. The close gate's words and the close stop's menu name `propose` instead of "never here"; the close summary and `dabbler metrics` count proposals (endorsed, approved, rejected); the managed body tells the engine that a proposal is its last resort and the way past any refusal it cannot act on. A walk page covers the H2 and the held-release scenarios on the Java sample. The session holds its release, so no version is bumped; session 230 releases.

### Session 231 — The Mechanic

**Releasable: no — held: The operator walks the local VSIX -- built and --force-installed from this checkout -- before this ships; session 232 releases it (a minor bump: a new capability)..**

Make the Mechanic first-class, almost entirely as instruction: `dabbler consult --mechanic` prints one screen a fresh AI instance can act on for the session in flight -- the stop as the framework wrote it (kind, code, reason) and the record rows it rests on, where the author's transcript is, the rules that keep the session restartable, the person's verbs it recommends and the verbs it may run once the person agrees, and its two instructions verbatim (diagnose, recommend, act only on agreement; make the minimum viable unblocking fix and record it in `docs/sessions/mechanic-log.md`). The managed body's consult paragraph names the form. A tracked `docs/sessions/mechanic-log.md` holds one entry per intervention. The drive accepts a fix made after the land: a `session next` that finds the tree moved in gate-wait, publish or close, with a mechanic-log entry among the changes, records an intervention on the run and rewinds to verify through `rewindOrStop`, so the fix is reviewed and landed like any change; the close lists every intervention. Every stop's ways on, and the packaging close gate's words, name *Open a Mechanic* (`dabbler consult --mechanic`) instead of "never here". The extension gains *Open a Mechanic*: the existing consult launcher briefed with `--mechanic`, defaulting to the Primary Reviewer's configured model. A copy-pasteable walk page `docs/uat/uat-mechanic.md` covers the three litmus cases on the Java sample, and the changelog gets an Unreleased entry. Held, not released: this would be a minor bump, and session 232 carries it.

### Session 232 — A release is a session of its own

**Releasable: no — held: This repository's releases now happen in a release session, and session 233 is the first one: it ships 3.19.0..**

Make a release a session of its own, so ordinary sessions never publish. A person at a VS Code terminal counts as a person: personIsPresent drops the interactive-stdin criterion. A session heading may carry `(release: <version>)`, parsed next to the slug marker, and a session is releasable if and only if it is a release session. The `dabbler.release` setting and its two modes, releaseOfPlan, ON_REQUEST_HOLD, the plan ask's release member and `dabbler configure --release` are deleted. A new plan that names `release` or `hold_release` is refused with the sentence that a release is a session of its own; an older plan's members are read and ignored. `session start` on a release session opens no AI and runs its preflight: packaging must be declared, no session since the last published packaging run may have closed with a verdict other than VERIFIED, and version.json or a tag release must name the release's version. After that the driver declares the session and goes straight to publish. It runs the whole expensive suites, passes the version as the pack's `{version}`, then pushes, tags, records and closes. A failed pack or push is a stop whose ways on are cancel, a fix session and a new release session. Ordinary sessions skip the publish phase, and published_when_releasable is no longer passed by a no-change session. The Solution Explorer's release item and the setting's contribution go. Start Session on a release session opens no engine CLI and runs in the Dabbler terminal alone. The bootstrap templates and the managed body stop writing `packaging.pack` early and tell the AI to plan packaging and releases as sessions of their own. The docs describe this. version.json goes to 3.19.0, a minor bump because this adds a new kind of session, and is stamped, with a changelog section.

### Session 233 — Release 3.19.0 (release: 3.19.0)

**Releasable: yes.**

Release 3.19.0: the framework packs and publishes what is on the trunk.

### Session 234 — A release runs only the tests nothing has proved

**Releasable: no.**

Make a release session run a suite whole before the pack only where no passing whole run of it stands against the tree being released. The reading lives in testEvidence.ts beside the freshness judge the test_run_fresh gate already uses: the existing, now-unused session-scoped wholeRunsOwedBeforeRelease is replaced by one function that judges a suite with freshnessVerdict at the final-full stage (green, covered-surface digest current, tree digest unmoved) and also owes a whole run when a targeted run of record of that suite follows its last whole run; evaluateFreshness takes an option to judge by it. drive.ts's wholeRunsBeforeRelease reads that verdict per expensive suite: a suite so proved is not run and the log names the run that proved it (its recorded time and session); an unproved one runs whole as now, and a red whole run still stops the release with the same ways on. One test per behaviour in testEvidence.test.ts: a suite proved whole owes nothing, one run targeted since (or whose tree moved) owes a whole run. Then bump version.json to 3.19.1, stamp the manifests with npm run stamp:version, and add the 3.19.1 changelog section.

### Session 235 — Release 3.19.1 (release: 3.19.1)

**Releasable: yes.**

Release 3.19.1: the framework packs and publishes what is on the trunk.

### Session 236 — A Start that cannot start says what to press

**Releasable: no.**

A Start Session that cannot start carries the pick list that ends it, instead of describing where to find one. In tools/dabbler-ai-orchestration/src/commands/sessionCommands.ts, configuredStart stops answering a refusal with a bare sentence and answers with the sentence plus the one action that ends it: a seat with no authoring model offers the Authoring AI's Model row (dabblerSolution.setAuthoringModel), a reading that names no engine offers its Vehicle row (dabblerSolution.setEngine). runStartSession shows it through one new seam on SessionRunUi, an editor notification with a named button and not a modal; pressing the button runs that command and starts nothing, declining runs nothing and starts nothing, and openConfiguration stays for the person who takes neither. Both sentences are then rewritten to say what is true: that neither this repository nor this machine names one (so a person who set a machine default with --mine is not sent to the wrong file), to name the terminal way on (`dabbler configure --authoring-model <id>`, `dabbler configure --engine <engine>`), and to claim nothing is in front of the person. The test gap that let the wording ship is closed first: the one test covering this stop stubs configuredStart out entirely, so neither refusal has ever been tested -- that test is updated rather than joined, and configuredStart itself becomes testable against a reading (an optional reading parameter, with the authoring-model logic extracted from chosenAuthoringModel as a pure reader) and is tested on a seat with no model, on a reading with no engine, on a reading naming both, and on Claude Code with no model, which must still start. One walk step in configuration-pane.spec.ts, using the .notifications-toasts locator that spec already reads, proves the button renders and opens the model pick. Then version.json goes to 3.19.2, stamped with npm run stamp:version, and the changelog gains its 3.19.2 section. Note on the plan's wording: this repository has one authored changelog, tools/dabbler-ai-orchestration/CHANGELOG.md; docs/sessions/change-log.md is the framework's own and is never hand-edited, so only the one is touched.

### Session 237 — Release 3.19.2 (release: 3.19.2)

**Releasable: yes.**

Release 3.19.2: the framework packs and publishes what is on the trunk.

### Session 238 — A Copilot CLI that is only a shim gets every prompt by file

**Releasable: no.**

A Copilot seat whose CLI is only an npm-installed `copilot.cmd` shim becomes a working vehicle, because every prompt on that machine travels by file instead of on a `cmd.exe` command line. In `packages/router/src/checks.ts`, `spawnProgram`'s batch branch refuses an argv element holding a carriage return or a line feed before it spawns, with an error naming the shim's path and the reason -- `cmd.exe` stops reading its `/c` string at the first line break, so the argument would arrive cut rather than quoted, and every caller of `spawnProgram` already turns a spawn failure into a classified failed call rather than letting it escape. In `packages/router/src/transports/copilot.ts`, `dispatch` resolves the binary once through `resolveProgram` and, when it is a batch shim, takes `runHandoff` at every rendered length; an executable keeps the 24,000-unit threshold and the inline branch exactly as they are, because that is the higher-fidelity path and nothing about it is wrong. `buildHandoffBootstrap` becomes ONE line, the payload path set off by spaces and a sentence of its own rather than by line breaks, so it survives `cmd.exe` and reads the same to a model; the ack footer stays in the payload file and never reaches argv. The handoff metadata gains `handoff_reason`, `threshold` or `batch-shim`, beside `handoff: true`, so a reader of `rounds.jsonl` on a shim machine cannot take a 2,000-character prompt's handoff for a size bug. Nothing is retried: the whole of the shim's hazard is knowable before the spawn, and after this the inline branch never meets `cmd.exe`. Then the seat column of the vehicle table in `tools/dabbler-ai-orchestration/README.md` says what the two installs are -- WinGet's `GitHub.Copilot` puts `copilot.exe` on PATH, the npm package puts a shim there, and both work because a shim's prompts travel by file -- and `version.json` goes to 3.19.3, a patch because a seat that could not review can and no capability is new, stamped with `npm run stamp:version`. Note on the plan's wording: this repository has one authored changelog, `tools/dabbler-ai-orchestration/CHANGELOG.md`, which gains its 3.19.3 section; `docs/sessions/change-log.md` is the framework's own and is never hand-edited, so only the one is touched.

### Session 239 — Release 3.19.3 (release: 3.19.3)

**Releasable: yes.**

Release 3.19.3: the framework packs and publishes what is on the trunk.

### Session 240 — A refused check names the way past it, and cancelling is a person's

**Releasable: no.**

Session 240 makes three changes at the places the 2026-10-02 staff-member incident shows were decisive, without touching the fix round's rule that every plan step's checks run. The check-failed refusal names the step that declared the check when it is not the step being answered and ends with the sentence that a check which no longer describes its step is amended with `dabbler session plan amend --step <id> --checks-file <path> --reason` and a step that cannot be done is reported `--status blocked`; the fix-round ask and the rejected-thrice stop's carry-on move say the same. An engine's unforced cancel of its own session is refused through isAPersonsVerb with 'report the step blocked and say why', the managed body's hard rule and docs/driving-a-session.md change with it, and AGENTS.md here is refreshed to the new body. The --commit-changes and --undo-changes answers at session start are refused to an engine as a person's answer to a dead session's leavings, while an engine's start itself stays allowed.

### Session 241 — A session that went wrong is reset to where it started

**Releasable: no.**

Session 241 adds the third way to end a session that went wrong: `dabbler session reset --reason "<why>"`, a person's verb for the session in flight and only it, refused to an engine. It cancels the session first with the reason prefixed `reset:` so every loop and waiter ends at its next boundary, then returns the repository to the commit the session started on (`plan_head` on run.json, or HEAD where no plan was accepted): a hard reset and a clean of untracked, non-ignored files before the land, and a revert of every commit since the anchor plus a push after it, so pushed history is never rewritten. It moves the session's run record aside the way a start does for a reused number, drops the session's rows from test-runs.jsonl, records the restored ledger as a sanctioned write so the close's integrity axis accepts it, and appends a `reset` entry to the activity log that project-work-plan.md folds under the session, committed as the framework's own files. A loop that reads the row back at not-started ends as reset. Every stop that offers a cancel offers the reset beside it, the in-process router gains `session.reset` for the Work Explorer, and the driving doc, the schema reference and the managed body say what a reset is and whose it is.

**Amended after acceptance:**

- 2026-10-05 — step 'the-walk': its files: The walk of a first session's reset found the work plan listing only sessions the ledger or a declaration knows; a session known only by its reset is a row too, one line in the fold (claude-code (anthropic, claude-opus-5))

### Session 242 — Reset Session in the Work Explorer

**Releasable: no.**

Session 242 puts the reset where developers work: a Reset Session item in the Work Explorer's row menu, on the session in flight and on no other row, that warns what will be lost, asks the person to confirm, takes an optional reason, and calls the router's `session reset` as a person's click, showing a refusal in the router's words and refreshing the view on success. The version goes to 3.20.0 for the new verb and the new command, with the changelog section for sessions 240 to 242, and the README's Work Explorer paragraph says what Reset Session is for, what Cancel Session is for, and that an engine does neither.

### Session 243 — Release 3.20.0 (release: 3.20.0)

**Releasable: yes.**

Release 3.20.0: the framework packs and publishes what is on the trunk.

### Session 244 — A rollback to the start of any session that has run

**Releasable: no.**

Session 244 replaces the in-flight-only reset with a rollback to the start of any session that has run: `dabbler session rollback [N] --reason "<why>"`, a person's verb, for a session in flight or completed (a cancelled one is restore's, a not-started one has nothing to roll back), which undoes that session and every session after it. A start records the commit it started on in the session row (`startCommit`), so the anchor travels with the ledger; older rows are read through the run record's plan_head or the parent of the earliest framework commit for that session. The verb cancels any session in flight first so loops end, reverts every commit since the anchor newest first and pushes (a hard reset and clean when there are none), moves aside the run records and drops the test rows of every session from N on, records the restored ledger as a sanctioned write, puts a `rollback` entry on the activity log folded under session N, and names any release among the undone sessions as staying published. `reset` is removed everywhere; the stop move, the in-process contract, the extension's fake router, the loop's ended reading, the walks and the words follow.

**Amended after acceptance:**

- 2026-10-05 — step 'the-rollback-verb': its files: Removing reset from the contract breaks the typecheck of the two callers that still name it: the extension's flow (renamed to call rollback, redesigned in 245) and the walk test (its import and calls renamed, the walks rewritten in step 3) (claude-code (anthropic, claude-opus-5))

### Session 245 — Rollback to Start of This Session in the Work Explorer

**Releasable: no.**

Session 245 puts the rollback where developers work: 'Rollback to Start of This Session' replaces Reset Session in the Work Explorer's row menu, offered on a session that is in flight or completed and on no other row. It is one dialog -- the warning that names the span of sessions undone, what is discarded, what stays published and that it cannot be undone, with Roll Back and Keep -- and nothing after it: no reason box, a fixed reason on the record. It calls the router's `session rollback` as a person's click, shows a refusal in the router's words and refreshes on success. The version goes to 3.21.0 with the changelog section for sessions 244 and 245, and the README's Work Explorer paragraph says what the item is for.

**Amended after acceptance:**

- 2026-10-05 — the non-goal 'Any change to the router: the verb and its refusals are session 244's', dropped: The operator approved three guard rails on 2026-10-05 after consulting Sol and Gemini: a hard line at the last release, a safety branch for discarded in-flight work, and a dry run that gives the dialog its facts; all three are the verb's, so this session changes the router after all (claude-code (anthropic, claude-opus-5))
- 2026-10-05 — step 'the-item': its files and checks: The first step becomes the verb's three guard rails, approved 2026-10-05: a rollback cannot reach or pass a session that released (a re-run would collide with its tag), discarded in-flight work goes to a safety branch first, and --dry-run answers what would be undone so the dialog states facts; the plan's section says so (claude-code (anthropic, claude-opus-5))
- 2026-10-05 — step 'one-dialog': its files and checks: The item and the one dialog become one step, and the dialog reads the dry run's facts: the sessions, the commits, whose, how old, and what stays published (claude-code (anthropic, claude-opus-5))

### Session 246 — Release 3.21.0 (release: 3.21.0)

**Releasable: yes.**

Release 3.21.0: the framework packs and publishes what is on the trunk.

### Session 247 — A session's transcript, rendered and committed

**Releasable: no.**

Give every session a transcript that outlives the terminal it was watched in. The framework's own lines become a record: `drive.ts`'s `log` keeps printing and also appends each event, its fields and its clock to `.dabbler/runs/s<N>/driver/events.jsonl`, schema'd and generated like every other record. A new `packages/router/src/transcript.ts` reads one session's records -- those events, the verification rounds with their verdicts and reviewers, the test runs with their commands and durations, the accepted steps, the stop where there is one, and each job's own bytes with its exit -- and returns one self-contained HTML document with inline CSS, both palettes under `prefers-color-scheme`, a job's ANSI escapes turned into spans, secrets scrubbed through `packaging.ts`'s own `redact`, and the generator's version, the head commit and the time of rendering stamped on it. The tone grammar is not written twice: `TONES`, `verdictTone`, `lineTone` and `fieldTone` move out of the extension's `dabblerTerminal.ts` into the router and the terminal imports them, one rule with two renderers over it. `dabbler transcript --from <N> --to <M> [--full] [--out <dir>] [--commit]` renders a range from records already on disk, never overwriting an existing file and saying what was absent rather than inferring it; `transcript.render` joins the `Router` contract. After the close, a Log phase renders this session's transcript to `docs/transcripts/session-<N>.html` and commits it on its own, with `dabbler.transcript` (`off`, `outline`, `full`) read through the same layers every other choice is -- and `docs/transcripts/` joins `.dabbler/` under one predicate, renamed for what it decides, so that a record committed after the run of record cannot move the whole-tree digest that run is held to. The documents say so.

**Amended after acceptance:**

- 2026-10-16 — step 'events': its files: The append belongs beside appendSupervision in driver.ts, which already owns the driver directory's paths and its append-only records; writing it in drive.ts would have made the renderer import the huge driver loop for a filename, or duplicated the path. driver.test.ts follows the rule that a source file's tests are the file named after it. (claude-code (anthropic, claude-opus-5))
- 2026-10-16 — step 'events': its files: The generator names the type from the filename, so events.schema.json emitted 'Events' for a single row. driver-event.schema.json emits DriverEvent, singular and beside DriverRun, DriverReport and DriverInstruction -- the other records in the same driver/ directory. The file it describes is still .dabbler/runs/s<N>/driver/events.jsonl, as run-event.schema.json describes journal.jsonl. (claude-code (anthropic, claude-opus-5))
- 2026-10-16 — step 'renderer': its files: boundaries.json: the lint control refuses a module no context declares, so a new src/ module cannot land without a line there -- transcript joins 'projection', which is where the record's readers and renderers already are. schema.test.ts: the destructuring I used in the previous step raised an unused-variable warning that this step's lint run surfaced; it is replaced with a helper here rather than left red. (claude-code (anthropic, claude-opus-5))
- 2026-10-16 — step 'verb': its files: transcript.ts gains TRANSCRIPTS_DIRNAME and sessionTranscriptName, because the verb, the Log phase and the predicate that keeps these files out of the digests must read one spelling of the directory, not three. helpers.ts holds the extension suite's stub Router, which no longer satisfies the contract once it gains a member; the stub is where that is answered. (claude-code (anthropic, claude-opus-5))
- 2026-10-16 — step 'record-path': its files: The ask puts the transcripts directory in journal.ts beside MACHINE_DIRNAME, and the previous step had declared it in transcript.ts. It moves here, which is also what the module boundaries require -- journal is platform and transcript is projection, so journal could not import it the other way. The three files that named the old home are repointed at the new one, so there is still exactly one spelling. (claude-code (anthropic, claude-opus-5))

### Session 248 — The record is written before the session is told it is done

**Releasable: no.**

Make the session's record exist before the session is told it is over. In packages/router/src/drive.ts, phaseClose (both its normal end and its 'already closed' collection) moves to the log phase without issuing `done`; phaseLog writes, commits and pushes the transcript and reaches `complete`, and the existing `complete` case issues the one `done` -- so every early return in the Log phase (setting unreadable, off, page already there, render or commit failure) still reaches `complete` and still issues `done`, and a transcript still cannot stop a session. walk-session.test.ts takes the new order and asserts, at the close, that a page under docs/transcripts/ and an events.jsonl under the run both exist; drive.test.ts loses its unused `repo` binding (CI's lint warning). The plan names dabbler.yaml for the selection rule, but dabbler.yaml has no per-path selection rule any more (`rules` and `repo_wide` are read and ignored by checks.ts), and adding one back would change selection for every repository; the repository's own selected-run command, scripts/suite.mjs, which dabbler.yaml's `select:` names, is where this repository's rule lives instead: when it is handed drive.test.ts or driver.test.ts -- the tests a change to src/drive.ts or src/driver.ts selects -- it also runs walk-session.test.ts.

**Amended after acceptance:**

- 2026-10-16 — step 'walk-follows-phase-machine': its files: the walk showed the Log phase never ran: judgeSessionEnded read the loop's own close as a close made underneath it once the phase was log; the fix is one condition in drive.ts (claude-code (anthropic, claude-opus-5-5))

### Session 249 — A step is told which of its files are already there

**Releasable: no.**

Make a step's instruction name the step's own declared files and say, for each, whether it already exists in the tree as the instruction is issued, with the sentence that an existing file is read before it is written. A small exported function in packages/router/src/drive.ts builds that line from the repository root and the step's declared files (a step that declared none says so); stepAsk appends it after the non-goals line, changing no existing sentence. drive.test.ts gains one test of that function, and docs/driving-a-session.md says what a step's instruction carries and why the existing-file mark is there.

### Session 250 — A choice made in the Configuration is committed as it is made

**Releasable: no.**

Make a choice written to the checkout by `dabbler configure` (and so by the Configuration pane) land on the trunk as it is made. `configure` writes `.vscode/settings.json` as now and then, when the checkout is a git repository and no session is in flight in its sessions root, commits that one path alone with a message naming what was set and pushes where the branch tracks an upstream (the rule `commitChangesBeforeStart` applies); with a session in flight it leaves the file for the land and says so; a failed commit or push is reported in the output and refuses nothing; `--mine` writes no checkout file and commits nothing. `materialPaths` then stops exempting `.vscode/settings.json` before the declaration (the hook file's exemption stands), and `docs/driving-a-session.md` says when a choice lands on the trunk and when it rides with the session.

### Session 251 — The tests 250's run of record did not reach

**Releasable: no.**

Make true again the twelve router tests that went red after session 250 made `configure` commit the settings file it writes: answer git's `status --porcelain -- .vscode/settings.json` question with an empty porcelain in the shared git answer tables of configuration.test.ts and projection.test.ts (one row per file); delete the session.test.ts test asserting that an uncommitted pane-written settings file does not stop Start, since that behaviour no longer exists; stop walk-session.test.ts seeding an uncommitted settings file before its start (and drop the land's assertion that the file is tracked), with a comment saying why; and add one entry to the COMPANIONS table in scripts/suite.mjs so a selection of configure.test.ts also runs configuration.test.ts and projection.test.ts.

### Session 252 — This repository's suites run whole at every close

**Releasable: no.**

Add a suite key `whole_at_close: true` that makes the close run a suite whole regardless of the 5% rule, and declare it on this repository's three expensive suites. `checks.ts` adds the key to SUITE_FIELDS so both loaders accept it; `testEvidence.ts` loads it into SuiteSpec as `wholeAtClose` (default false) and `runsWholeAtClose` answers whole for a suite that declares it, with a reason naming the key. One assertion joins the existing `runsWholeAtClose` test, and the existing suite-loading test in `checks.test.ts` declares the key. `dabbler.yaml` declares it on `typescript`, `typescript-windows` and `extension` with a comment naming sessions 247 and 250, and the sentence in `README.md` and `docs/schema-reference.md` that states the close's rule gains the key.

### Session 253 — The transcript walked in a real repository first

**Releasable: no.**

Build the 3.22.0 candidate VSIX from the trunk and install it into this machine's VS Code with --force (no tag, no Marketplace, no feed), then write docs/uat/uat-transcript.md: a copy-pasteable walk in ../survsys that renders its completed sessions with `dabbler transcript --from 1 --to 23 --out <dir>` without --commit first, opens three of them (one with a failure, one with several verification rounds), then commits and confirms only docs/transcripts/ moved; says survsys must have no session in flight when the VSIX is installed; says what to look for in the next step instruction survsys issues (249's existing/new file marks, keep the instruction if an author overwrites a file marked existing); and walks 250's fix on survsys's release session 29 from its Work Explorer (set the authoring model, see one-file commit pushed and a clean status, Start the release, see it publish to D:/handoff/survsys; keep run.json if it stops). The uncommitted render is done here against survsys's records and what it shows is written beside the step that found it; a defect that stops the walk is fixed in this session, any other is recorded for the operator.

**Amended after acceptance:**

- 2026-10-16 — step 'render-findings': its files: The survsys render found every job's exit as '?': transcript.ts reads exitCode from jobs/<name>.status.json, which jobs.ts writes as exit, so every job renders red and carries its whole output. The walk's check 1 cannot pass over it; the fix is the one key the renderer reads and the test fixtures that wrote the wrong key. (claude-code (anthropic, claude-opus-5-5))

### Session 254 — The two transcripts written by the renderer 253 fixed

**Releasable: no.**

Re-render the two committed transcript pages for sessions 252 and 253, which were written by the renderer before 253's fix and show every job as `exit ?`. Delete docs/transcripts/session-252.html and docs/transcripts/session-253.html and run `dabbler transcript --from 252 --to 253` with the fixed router, so each job reads its real exit and no `exit ?` remains on either page.

### Session 255 — A review is sized by what it reads

**Releasable: no.**

Size a review by what it reads. In packages/router/src/facts.ts, buildDiffPathspecs excludes the session-record directories (docs/transcripts and .dabbler) by their root-relative path, and a changed or new path under them is listed in the evidence's "Expected framework bookkeeping (paths only)" section, so the reviewer is told a transcript page changed without being sent its contents. In packages/router/src/route.ts, the copilot-cli seat path's modelConfig returns only the candidate provider's max_context_tokens from provider_defaults, so an OpenAI seat model's prompt budget is 272,000 tokens times 0.8 rather than the 200,000 fallback; a provider with no defaults keeps the 200,000 default, and no generation knob reaches the seat. One test in facts.test.ts and one in route.test.ts.

### Session 256 — A passing job's omitted output says why it is omitted

**Releasable: no.**

Make a transcript job line say why its output is absent. In packages/router/src/transcript.ts, readJobs records a job whose output the carry left out as null rather than an empty string, so renderJobs decides on whether the output was carried and not on whether it is empty: a passing job left out reads `(passed -- output not carried; dabbler transcript --full carries it)`, and a carried job whose log is empty reads `(no output)`. The existing test in transcript.test.ts is updated to assert the passing job's line names --full, and that a failed job with an empty log reads `no output`.

### Session 257 — A round that found issues says what they were

**Releasable: no.**

Under a transcript's Verification table, list each round's findings in recorded order: the round number, then one line per finding with its severity, 'blocking' where it blocks, and its description, HTML-escaped and scrubbed of provider keys exactly as a job's output is. A round with no findings lists nothing. The change is confined to renderRounds in packages/router/src/transcript.ts (which gains the machine's secrets), with one test in transcript.test.ts covering a round recorded with two findings and a key in one description.

### Session 258 — A finding's transcript says how it was answered

**Releasable: no.**

Make a session's transcript say how each verification finding was answered. In drive.ts the dispositions-accepted event gains the author's entries as {finding, action, reason} beside its fix and reject index lists, and report-accepted gains the report's notes; the field sets are built by two small exported functions so drive.test.ts can assert both rows carry them. In transcript.ts the findings list 257 put under the Verification table goes: a round with findings has its Findings cell become a native <details> toggle ('N findings'), followed by a row spanning every column with a subtable of #, Severity (with the blocking tag), Finding and Response. The Response is read from that round's events: 'fixed' with the fix-round-N step's notes and files, or 'disputed' with the reason and, where the next round is an adjudication that recorded an outcome for the finding, that outcome; a finding no disposition named reads 'not answered', and a round whose events carry no answer shape at all (recorded before this session) reads 'not recorded'. An ISSUES_FOUND round opens expanded and any other round with findings opens collapsed. Descriptions, reasons and notes are escaped and scrubbed of machine secrets.

### Session 259 — A run of record says how many tests it ran

**Releasable: no.**

Make a transcript's Test runs table say how many tests each run of record ran. testOutput.ts gains a node:test summary reader (# tests, # pass, # fail, # skipped, # cancelled) and a mocha summary reader (N passing, N failing, N pending), plus one exported function that reads a whole log through whichever reader its lines answer to -- those two, or the router's own project-passed/project-failed pass= fail= not_run= lines for dotnet and Maven -- and returns totals {passed, failed, skipped} or null where no summary was recognised; it is a view and never decides an outcome. In transcript.ts readSession pairs each test-run row with the job log named after its suite (run-of-record-<suite>.log) and reads its totals only when the row's recorded time falls inside that job's started_at..ended_at in its status file, whether or not the carry put the log's bytes on the page; renderTestRuns gains Passed, Failed and Skipped columns after Duration, Failed takes the bad tone when nonzero, and a row with no totals shows blank cells. Outcome stays. docs/uat/uat-transcript.md gains one check for the three counts on every final-full row of a page rendered by this build and none on a page rendered before it, packed from the trunk after the session closes and installed with --force.

### Session 260 — A run's totals are read by the latest row, not by the job's end

**Releasable: no.**

Fix how the transcript reads a run of record's totals: readTotals in packages/router/src/transcript.ts drops the job's ended_at edge and instead reads the suite's log only for the LATEST recorded row of that suite in the session, provided it was recorded at or after the job started; every earlier row stays blank. The transcript test is updated so a row recorded 2 ms after the job's end is read and an earlier row for the same suite is blank. Then docs/transcripts/session-259.html is deleted and rendered again with the router built from this tree, so its final-full rows carry their counts.

### Session 261 — The transcript lists the files a session changed

**Releasable: no.**

Put what a session changed on its transcript page. The `landed` row in drive.ts logs the full commit hash instead of the short one (both places it is written), and transcript.ts gains a Files section after Test runs: the landed commit (read from the last `landed` row, whatever length an older session wrote, or `not landed` where there is none) and one table of the files each accepted step named in its `report-accepted` row, with the step, in step order. Where the `origin` remote is a GitHub or Azure DevOps URL the commit links to the host's commit page and each file to that commit at the file; any other remote gets the hash in text and no link, and the hash is in text on every page.

### Session 262 — A session recorded before the event log still lists its files

**Releasable: no.**

Make the transcript's Files section fall back to the records a session written before 3.22.0 left behind. Where a session has no event log, renderFiles takes the commit from gate-receipt.json's landed_sha (or says not landed) and the files from plan.json's steps that run.json lists as accepted, in step order, under a line saying these are the files each step declared rather than what it changed; links follow 261's rule for GitHub and Azure DevOps remotes. A session with neither an event log nor a plan keeps having no Files section. One test in transcript.test.ts covers a session with a plan, a receipt and no event log.

### Session 263 — The transcript opens with the plan it ran under and the work plan it was given

**Releasable: no.**

Open each session transcript with what the session was asked to do. A Session Plan section, first after the stamp lines, renders the session's own section of session-plan.md (found by progress.ts's exported SESSION_HEADING_RE, up to the next ### heading) through a small markdown renderer in transcript.ts covering only the forms the plan uses -- paragraphs, the heading, **bold**, backtick code, bulleted and numbered lists -- with every emitted text escaped first; the sessions root reaches the renderer as an option from the transcript verb and from the Log phase in drive.ts. A Work Plan section follows, from readWorkPlan: the task sentence, one table with Step (the id through humanizeStepKey, moved from the extension's workExplorerTreeModel.ts into the router and imported back from dabbler-ai-router), Ask (through the same renderer), Files, Checks (each argv as one code line) and Accepted (yes where run.json names the step), then the non-goals as a list; the Steps accepted section is removed. A missing plan section or work plan is listed under This session left no:. Tests in transcript.test.ts; the extension's humanizeStepKey test moves to the router.

### Session 264 — The work plan carries the files a session changed, and the Files section goes

**Releasable: no.**

Fold the transcript's Files section into its Work Plan section and make a GitHub file link open that file's diff. In packages/router/src/transcript.ts the Work Plan section opens, above its table, with one line: `Landed <hash>`, the full hash in text linked to the host's commit page by commitPages, or `not landed`; where the session has no event log, a line under it says the files are what each step declared rather than what it changed. Each step's Files cell lists the files its report-accepted rows named where an event log exists, and its declared files otherwise or where the step has no accepted report; each file links to the host's file page where the remote is GitHub or Azure DevOps and the session landed, and is plain text otherwise. readReportedFiles and the gate-receipt reading feed this section; the Files section and its renderer are removed. commitPages's GitHub file link becomes `<base>/commit/<sha>#diff-<hex sha256 of the path>`; Azure DevOps's link stays. 261's and 262's tests in transcript.test.ts are rewritten to read the Work Plan's cells and the Landed line; no new test.

### Session 265 — The transcript says what is missing in the section it is missing from

**Releasable: no.**

Remove the transcript's `This session left no:` box and say what is missing only where a reader can act on it. In packages/router/src/transcript.ts, readSession stops building the `absent` list and the page stops rendering the box; a missing plan section, work plan, run record, event log or job simply leaves its section off the page. The Verification section says `No verification round was recorded.` where there is no round, and `The verification record could not be read.` where rounds.jsonl would not read; the Test runs section says `No test run was recorded.` where there is none. The tests in transcript.test.ts that assert the box or its lines are rewritten to assert its absence and the two sections' sentences; no new test.

### Session 266 — The transcript links the commit, and no file

**Releasable: no.**

Make the transcript link the landed commit and no file. In packages/router/src/transcript.ts, commitPages returns only the host's commit page for GitHub and Azure DevOps; the per-file link and GitHub's sha256 diff anchor (and the node:crypto import) are removed, and every file in the Work Plan's Files column is plain text on every host. The `Landed <hash>` line above the table keeps its commit link. 264's assertions in transcript.test.ts are rewritten so a GitHub remote links the commit on the Landed line and no file is a link, in both the event-log and declared-files tests; no new test.

### Session 267 — A rollback pushes its own commit, and a release refused over a push says push

**Releasable: no.**

Make a rollback push its own record commit and make a release refused only over the push say push. In packages/router/src/session.ts the rollback pushes after its record commit wherever the branch has an upstream, whether or not it reverted a commit (today it pushes only when commits.length > 0, which left survsys's `Roll back to the start of session 29` commit unpushed and stopped its release at publish); a refused push is the same refusal as now, and the closing line says the record was pushed. In packages/router/src/drive.ts, phasePublish's stop, where the packaging refusal's only failed gate is pushed_to_remote, tells the person to push the branch (`git push`) and that the next instruction resumes the release at publish; every other refusal keeps today's ways on; the stale rewind comment above the stop is removed. In walk-session.test.ts the rollback test that reverts no commit asserts origin's branch is HEAD afterwards; no new test.

### Session 268 — The version goes to 3.22.0

**Releasable: no.**

Set the repository's release version to 3.22.0 so session 269 can publish it: edit version.json to 3.22.0, run `npm run stamp:version` to write it into the router and extension manifests and the lockfile, and add a 3.22.0 section to the extension's CHANGELOG.md naming what sessions 247 to 267 changed for a developer (a session's transcript rendered and committed, configuration choices committed as made, suites run whole at every close in this repository, a rollback pushing its own commit, and the related fixes).

### Session 269 — Release 3.22.0 (release: 3.22.0)

**Releasable: yes.**

Release 3.22.0: the framework packs and publishes what is on the trunk.

### Session 270 — The Configuration row names what each role runs on

**Releasable: no.**

Make the Solution Explorer's Configuration row name what each role actually runs on: its description becomes the authoring engine and the reviewing vehicle the Reviewing AI row shows (claude-code · api), no longer the machine's vehicle (configuration.transport.effective), with either part left out where it is unread. Update the configured() assertion in solutionTreeModel.test.ts to prove the row carries the reviewing vehicle and not the machine's, then bump version.json to 3.22.1, stamp the manifests with npm run stamp:version, and add the 3.22.1 changelog section.

### Session 271 — Release 3.22.1 (release: 3.22.1)

**Releasable: yes.**

Release 3.22.1: the framework packs and publishes what is on the trunk.

### Session 272 — An API out of credits pauses for funds, and Continue resumes it

**Releasable: no.**

Make an exhausted balance a pause rather than a failure. The API transport recognises a funds refusal from the provider's own words (OpenAI's insufficient_quota and credit_balance_exhausted, Anthropic's 'credit balance is too low', Google's 429 RESOURCE_EXHAUSTED only where its words name billing or depleted credits) and throws a FundsError at once, naming the vendor, the key's variable and where that vendor's balance is topped up, without spending a retry; a real rate limit and a timeout keep the ladder unchanged. The seat transport classifies the seat's exhausted AI credits as a class of its own ahead of the rate-limit class, and route() raises the same FundsError for it. `verify` exits with a new EXIT_FUNDS, writing 'waiting for funds: <vendor>' first, and is not retried by dispatchVerification. The driver maps that exit to a stop of the new kind 'funds' whose one way on is to add funds and ask for the next instruction -- the existing resume then re-enters the verification phase and makes the same call; no cancel or rollback is offered. The stop's rendering and the run's waiting line read 'waiting for funds: <vendor>', so `dabbler status` and the terminal show a wait rather than a failure.

### Session 273 — A cancelled session gets its transcript, marked cancelled

**Releasable: no.**

Give a cancelled session the same committed transcript page a closed one gets, marked cancelled. renderSessionTranscript reads the session's own row from sessions.json and, when it is cancelled, opens the page with a CANCELLED banner carrying the reason, when, and the last phase the run reached (or that nothing ran) -- one rule, the same page otherwise, failed job output included. The write-commit of a page moves out of drive.ts's phaseLog into one transcript.ts function both callers use, with one replacement rule: a page on disk is kept, unless it is a cancelled page, which whatever is written next replaces. `session cancel` calls it after the cancelled state is committed, under the same dabbler.transcript setting, and pushes where there is an upstream; a page that fails to render, commit or push is said and the cancel stands. phaseLog calls it too, so a restored session that later closes renders its closed page over the cancelled one. A rollback whose reverts would delete a cancelled session's page restores that page from the pre-rollback HEAD and commits it with the rollback's own record.

**Amended after acceptance:**

- 2026-10-21 — step 'cancel-writes-page': its files: two walk tests assert the cancel's commits since the start, and a cancel now adds the transcript's own commit (claude-code (anthropic, claude-opus-5-5))
- 2026-10-21 — step 'rollback-keeps-page': its files: a rollback's reverts need a real repository, and real git is a walkthrough's (test/support/no-git.ts): the test belongs in walk-session.test.ts's rollback suite (claude-code (anthropic, claude-opus-5-5))

### Session 274 — The Mechanic, ported back to the router

**Releasable: no.**

Port session 231's Mechanic back onto master's router, as a port onto today's code rather than a revert of e9caac09. `dabbler consult --mechanic` prints a briefing for a fresh AI instance: the stop in the framework's own words (rendered by renderStop) and the record rows it rests on (the latest verification round and packaging run), where the run record, job logs and transcripts are, the rules that keep the session restartable, the person's verbs it may only recommend, the verbs it may run once the person agrees, and its two instructions verbatim. A tracked `docs/sessions/mechanic-log.md` documents one entry per intervention. The drive loop takes a tree that moved after the land (gate-wait, publish, close) as an intervention only when the mechanic log carries a new entry, records it on the run (`interventions` in driver-run.schema.json and its generated type) and rewinds to verify so the Primary Reviewer reviews the fix with the session's diff; the session's completion lists every intervention. Every stop's ways on name `dabbler consult --mechanic`, ahead of cancelling, and the managed body in bootstrap/templates.ts (and this repo's AGENTS.md rendering of it) mentions `--mechanic`.

### Session 275 — The framework calls in the Mechanic without the person

**Releasable: no.**

Let the framework call in the Mechanic without the person. Two new choices read through the same layers as every other (a flag, this checkout's .vscode/settings.json, the machine's preferences.json): `dabbler.mechanic` (`unattended` by default, `attended` = session 274's behaviour, `off` = no Mechanic named at all) and `dabbler.mechanicModel` (unset = the Authoring Model; refused when it equals the session's Primary Model), written by `dabbler configure --mechanic <mode>` / `--mechanic-model <model>` and named by `dabbler configuration explain`. `dabbler consult --mechanic` gains an unattended mandate: a deny-list of the person's authority (cancel, rollback, close, hold-release; the plan or what counts as done; a significant design choice or unapproved dependency; credentials, money or anything outside the repository; a weakened test or gate; the record or a verdict), the minimum fix with a stated reason why it keeps to the approved plan, a fix needing any of these diagnosed and handed back without an edit, and a memo written to a path the framework names. In the drive loop, under `unattended`, a stop that would go to a person (never a funds stop, never a person's interrupt, never on a release session) first launches a fresh-context engine CLI of the session's engine on the Mechanic Model (never resuming the author's conversation), with the brief as its prompt and a twenty-minute deadline; one attempt per stop and two per session, recorded on the run. The stop is lifted and the loop carries on; an attempt that runs out, or whose fix does not clear the stop (the next stop arrives before the phase moves on), has the tree restored to its snapshot from before the attempt with its diff kept in the loop log, and the person then gets the stop with the Mechanic's memo: cause and evidence, what was tried, the line it reached, one recommendation, and a drafted plan amendment where one is needed.

**Amended after acceptance:**

- 2026-10-21 — step 'engage': its files: The suite's shared arming must stand in for the Mechanic's launch, as it does for the seat: otherwise any test that meets a stop under claude-code would spawn the real CLI. (claude-code (anthropic, claude-opus-5-5))
- 2026-10-21 — step 'engage': its files: The two tests that need a real checkout (a fix restored with git, a session carried on past a stop) cannot spawn git from drive.test.ts: the suite allows real git only in the walkthrough files, so they live in walk-session.test.ts beside the other driven-session walks; the pure budget test stays in drive.test.ts. (claude-code (anthropic, claude-opus-5-5))

### Session 276 — `off` names no Mechanic, and the Mechanic is walked past its stop

**Releasable: no.**

Close session 275's three standing minor findings in packages/router. A stop's ways on stop naming `dabbler consult --mechanic` when this checkout's `dabbler.mechanic` reads `off` (renderStop stays pure: StopContext gains an optional mechanic mode, which the callers that hold a repository root -- the driver's stop rendering in drive.ts and the status row in progress.ts -- pass from the Mechanic's reading); `attended` and `unattended` keep it where 274 put it. explainMechanic and explainMechanicModel lose the flag layer no verb supplies, leaving the checkout's .vscode/settings.json and the machine's preferences.json, with their callers and config.test.ts updated. And the walk where the Mechanic clears a verification stop runs the second round to a pass and asserts the session leaves verify with the attempt `cleared`.

**Amended after acceptance:**

- 2026-10-21 — step 'off-names-no-mechanic': its files: the Mechanic's reading-or-default helper is needed by both drive.ts and progress.ts; progress.ts cannot import drive.ts (drive imports progress), so it lives beside explainMechanic in config.ts (claude-code (anthropic, claude-opus-5-5))

### Session 277 — Open a Mechanic, and what it did, in the extension

**Releasable: no.**

Bring the Mechanic (sessions 274-276) and the funds wait (272) into the VS Code extension. A person can Open a Mechanic from the Work Explorer: the consult launcher briefed with `dabbler consult --mechanic`, on the configured authoring engine, offered the Mechanic Model first and any other model of that engine's list, in a new terminal of its own and never the author's live session. Under Authoring AI in Configuration the row that read 'Model' reads 'Authoring Model', a 'Mechanic Model' row sits below it (a fourth role in ROLE_LABELS, ROLE_COMMANDS and ROLE_HELP, set by dabblerSolution.setMechanicModel from the authoring engine's own model list, reading 'same as Authoring Model' while nothing is chosen), and a 'Mechanic' row shows dabbler.mechanic (unattended, attended, off) set by dabblerSolution.setMechanic; both write through `dabbler configure`, which commits the checkout's settings as every choice is. A stopped session's tooltip carries the Mechanic's memo where one was left, and a session waiting for funds reads 'Waiting for funds: <vendor>' with a Continue Session action that resumes it the way Start does. The router is touched only as plumbing the extension cannot do without: the in-process configure passes the CLI's existing --mechanic and --mechanic-model through, and index.ts exports the existing explainMechanic, explainMechanicModel and mechanicMemoPath so the extension reads the setting and the memo path through the router's one rule rather than a copy. A walk page, docs/uat/uat-mechanic.md, walks the four cases on the Java sample.

**Amended after acceptance:**

- 2026-10-21 — step 'mechanic-settings-rows': its files: dabblerSolution.setMechanic is registered in extension.ts beside the other Configuration commands; the model rows register off ROLE_COMMANDS there too (claude-code (anthropic, claude-opus-5-5))
- 2026-10-21 — step 'memo-and-funds-wait': its files: workExplorerTreeModel is pure (no fs): the memo is read where the repository is built, in fileSystem.ts buildRepository, and carried on SessionsRepository (claude-code (anthropic, claude-opus-5-5))

### Session 278 — A failed release is diagnosed, and one caused outside the repository retries in place

**Releasable: no.**

A refused publish is diagnosed before the person is asked, and a cause outside the repository is retried in place. Under dabbler.mechanic 'unattended', mechanicHandsBack lets a release session's 'publish' stop call the Mechanic in, and callInTheMechanic holds such an attempt to diagnose-only: any edit it makes is undone and the memo is handed to the person. The unattended Mechanic brief in consult.ts gains a release briefing: make no edit, read the publish job's whole log under .dabbler/runs/s<N>/jobs/, say whether the cause is outside the repository (a credential, a login, a feed that was down) or in the code, and for a code cause draft a fix session and a new release session for the person to approve into the plan. phasePublish's ways on say both: a cause outside the repository is fixed by the person, who asks for the next instruction and the release resumes at publish; a cause in the code is a cancel of this release plus the two drafted sessions. version.json goes to 3.23.0, stamped, and the changelog gets the 3.23.0 section for sessions 272 to 278.

**Amended after acceptance:**

- 2026-10-21 — step 'diagnose-only': its files: The diagnose-only test needs a real git checkout to show an edit undone; drive.test.ts answers git from a table, and the Mechanic's other loop tests live in walk-session.test.ts (claude-code (anthropic, claude-opus-5-5))
- 2026-10-21 — step 'publish-ways-on': its files: Resuming at publish is shown on a real checkout, in the walk test the diagnose-only step added; drive.test.ts answers git from a table and is unchanged (claude-code (anthropic, claude-opus-5-5))

### Session 279 — Release 3.23.0 (release: 3.23.0)

**Releasable: yes.**

Release 3.23.0: the framework packs and publishes what is on the trunk.

### Session 280 — Open a Mechanic on a Copilot session in flight

**Releasable: no.**

Open a Mechanic stops asking Start's question. runOpenMechanic reads the repository's configuration once and takes the authoring role's engine and declared model -- the engine and model the session in flight declared at `session start` -- instead of calling configuredStart, so a Copilot session in flight, whose Authoring Model row reports its declared model and whose repository names none of its own, is no longer refused with a Choose the Model button that refuses in turn. The model offered first is the Mechanic Model, else that declared model, the router's order; an empty model for an engine that requires one is refused by the checks that already follow the pick. The version goes to 3.23.1, stamped with `npm run stamp:version`, and the changelog gains a 3.23.1 section with the fix under Fixed.

### Session 281 — An existing remote or folder is a starting point

**Releasable: no.**

An existing remote or folder becomes a starting point instead of a refusal. A host's starter files -- a README, a .gitignore, a LICENSE, a .gitattributes -- count as a placeholder that `reconcileWithOrigin` merges unasked, and the refusal for anything more says so. `dabbler bootstrap` gains two answers a person gives once: `--from-origin`, which in a folder with no commits and no files adopts origin's default branch (one history, as a clone would be) and in a folder that already holds files merges origin's branch with `reconcileWithOrigin(allowUnrelated: true)` before the first push; and `--commit-existing`, which commits the files already in the folder as the project's starting point before the scaffold is written. Set Up New Project asks for the repository's URL, empty or not, reads it with `git ls-remote` before bootstrap, and when it holds branches says what is there and offers *Pull it and start from it* (declining writes nothing); finding files it did not write, it asks once whether to commit them as the starting point. At session 1 the uncommitted-files refusal offers *Commit them as the starting point* first and *Undo the Changes* second.

**Amended after acceptance:**

- 2026-10-26 — step 'starter-files-are-placeholders': its files: reconcileWithOrigin's tests already live in walk-bootstrap.test.ts and one asserted the old wording; extending that test in place is one test per behaviour, where a journal.test.ts copy would duplicate it (claude-code (anthropic, claude-opus-5-5))
- 2026-10-26 — step 'bootstrap-from-origin-and-starting-point': its files: bootstrap.test.ts answers git from a table; tests that need a real origin and a real commit are walk-bootstrap.test.ts's, beside the reconcile tests they extend (claude-code (anthropic, claude-opus-5-5))
- 2026-10-26 — step 'session-1-starting-point': its files: the extension labels its commit by the router's STARTING_POINT phrase, exported from the package index beside the start's flags so the wording has one source (claude-code (anthropic, claude-opus-5-5))

### Session 282 — The planning session reads the code already there

**Releasable: no.**

Make a planning session read the code already in a repository. A new `existingBuildFiles(root)` in bootstrap/detect.ts names the solution and build files at the root (*.sln, *.slnx, *.csproj, *.fsproj, pom.xml, build.gradle, build.gradle.kts) -- the same files the dotnet, Maven and Gradle detectors already read. The bootstrap session plan becomes `bootstrapPlan(existing)` in templates.ts: over a blank repository it returns exactly the text BOOTSTRAP_PLAN carries today; over an existing solution session 1's brief names those files and asks the engine to read the structure, say in the plan whether it suits the module-per-folder layout and what does not, and plan the first sessions as alignment (Dabbler's documents, suites and module boundaries fitted to the projects that exist) before any feature work, and session 2's skeleton paragraph says the first session adopts the existing solution and adds only what the plan names that is missing. scaffoldBootstrapSessions passes the files it finds. PLAN_PROMPT and DECOMPOSITION_PROMPT get the same rule in words that read correctly for either case. The driver's plan ask names the detected files, beside the existing suite-gap sentence, and nothing for a repository without them. version.json goes to 3.24.0, stamped, and the changelog gains a 3.24.0 section naming what 281 and 282 changed for a developer, above 280's 3.23.1.

### Session 283 — Release 3.24.0 (release: 3.24.0)

**Releasable: yes.**

Release 3.24.0: the framework packs and publishes what is on the trunk.

### Session 285 — The session plan outranks the author's own plan

**Releasable: no.**

Make the session plan outrank the author's own work plan, for both roles, and stop the project plan moving mid-session. The reviewer's prompt (verification.md) states once, under Completeness, that the session plan's section and the documents it cites are the requirement and the work plan's task and non-goals are the author's reading of it: a non-goal that excludes, narrows or defers required work is itself a blocking Completeness finding, and deferral is acceptable only to a later session the plan names. Under The tests in the diff, one sentence makes a test or golden file weakened or rewritten in place to pass, or a stated number scaled down without a recorded decision, a Completeness finding. planAsk's non_goals line tells the author the same rule. `dabbler session plan` refuses while a session is in flight, naming it. Each change carries one test.

### Session 286 — Three tooling fixes from the field

**Releasable: no.**

Fix three tooling defects from the field report and set the version to 3.25.0. First, `start` registers the provider it resolved from the model (`authorProvider`), not the raw `--provider` flag, so `sessions.json` and `change-log.md` name the same vendor. Second, `BUILD_OUTPUT.dotnet` adds `TestResults/`, `coverage*.json` and `coverage*.xml`, so .NET test output is ignored like other build output. Third, `unchangedStepFiles` counts a declared `dir/<Name>.cs` as changed when the tree changed `dir/<14 digits>_<Name>.cs`, which is the name EF Core gives a migration. Each fix gets one test in the test file named after its source file. Last, `version.json` goes to 3.25.0, stamped with `npm run stamp:version`, and the extension changelog gets a 3.25.0 section covering what sessions 285 and 286 changed.

### Session 287 — Release 3.25.0 (release: 3.25.0)

**Releasable: yes.**

Release 3.25.0: the framework packs and publishes what is on the trunk.

### Session 288 — The landed tree is the verified tree, and a failed run of record can be re-run

**Releasable: no.**

Close two stops a field report found around the run of record. First, measure in a test what a `fix-run-of-record` answered with no change does today (whether a round opens, whether the suite runs again). Then `judgeLandReadiness` judges the paths moved since the verified tree instead of only naming them: any moved path other than the session's own records refuses the land, naming them, and `phaseLand` sends the run back to verification before `git add`, so nothing unverified is committed or pushed. Then a `fix-run-of-record` answered with no change, over a tree that is still the verified tree, goes straight back to the run of record instead of `preverify`, so the suite runs again without a verification round; a changed answer still goes through verification. Last, a verification round that follows a failed run of record is told, in its task block, which suite failed and with what command, and that the framework asked for the fix -- without being told the edit is excused.

### Session 289 — A round sees what earlier rounds asked

**Releasable: no.**

Make a verification round see what earlier rounds asked. The verdict parser reads each finding's Acceptance criterion line, the round record stores it beside the failure scenario, and priorFindingsBlock shows it to later rounds under the finding. The verification prompt's section on the tests in the diff gains one sentence asking, where every test replaces a boundary (an in-memory database, a stubbed client, a partial seed), for evidence that the shipped configuration and the real path are exercised at least once; and its existing sentence on tests edited to pass names an allow-list, scan or contract test changed in the same diff as the thing it guards. The dispositions ask states that a cited file over 16,384 bytes is cited as path:START-END.

### Session 290 — Packaging and the Mechanic, from the field

**Releasable: no.**

Fix three packaging and Mechanic defects from the field, then stamp 3.26.0. runStep in packaging.ts retries removing its scratch folder and, when it still cannot, warns with the path left behind instead of throwing, so a pack that exited 0 keeps its result. `dabbler packaging --rehearse` runs the declared pack.argv into a scratch output, reports its exit and what it produced, pushes nothing and files nothing; the packaging-session guidance in the bootstrap templates names it as that session's check, and --dry-run is unchanged. The unattended Mechanic is launched on the session's declared engine (the in-flight ledger row's engine) rather than the pull loop's literal 'cli', and mechanicHandsBack hands a provider-unreachable stop back to the person, because a retry rather than an edit is its recovery. Finally version.json goes to 3.26.0, stamped into the manifests by npm run stamp:version, and the extension changelog gets a 3.26.0 section naming what sessions 288, 289 and 290 changed for a developer.

**Amended after acceptance:**

- 2026-10-27 — step 'mechanic-on-the-sessions-engine': its files: The Mechanic's on-a-real-checkout fixture stopped on provider-unreachable, which now hands back; it now stops on no-verdict, and its run engine is the pull loop's cli so its existing launch assertion proves the declared engine is used (claude-code (anthropic, claude-opus-5-5))

### Session 291 — Release 3.26.0 (release: 3.26.0)

**Releasable: yes.**

Release 3.26.0: the framework packs and publishes what is on the trunk.

### Session 292 — .NET build output is ignored from the first project

**Releasable: no.**

Fix the .NET detection bug that let build output reach a repository, and make the stops it caused say what to do. An empty root solution file (.slnx or .sln listing no projects) falls back to the .csproj scan, and where both a .sln and a .slnx stand at the root the one that lists projects is read (projectGraph.ts). Whenever the framework ensures its own ignore rules it also untracks already-tracked files those rules match, leaving them on disk, so the deletions land with the session as the .gitignore line does (ecosystem.ts). The evidence cap's refusal names the largest contributors to the bundle and points at .gitignore before the environment variable (facts.ts). The close's refusal for an absent state-writes ledger says the run records are gone and that the way forward is a person's `dabbler session rollback`; the gate itself is unchanged (evidence.ts, surfaced through gates.ts).

**Amended after acceptance:**

- 2026-10-27 — step 'enforce-ignore-rules': its files: The tree snapshot starts from HEAD, so a file untracked only in the index stayed in every snapshot and a check still changed it; the snapshot must start from the index the land commits, and the step baseline must drop the untracked paths. (claude-code (anthropic, claude-opus-5-5))

### Session 293 — Small defects from the field

**Releasable: no.**

Fix five small defects from the field report and set the version to 3.27.0. "This session changed nothing" reads the close's own rule: readNoChangeFacts decides `empty` from materialWorktreeChanges, so a session whose tree the close would land is never sent past verification (gates.ts). The step baseline is snapshotted when the plan is accepted, where the tree is known clean, instead of lazily before step 1 (drive.ts). A check or a named-tests run whose program did not spawn is reported as failing to start, not as "exit none (timed out)" (drive.ts). `plan amend` runs judgeCheckPrograms on the amended plan and refuses what it refuses (driver.ts), and judgeCheckPrograms refuses a `dabbler` check whose first argument is not a verb in the CLI's verb table (checks.ts). BOOTSTRAP_PLAN marks cross-provider verification, the run of record and the close as the framework's rather than steps to plan (bootstrap/templates.ts). version.json goes to 3.27.0, stamped with `npm run stamp:version`, and the changelog gains a 3.27.0 section naming what sessions 292 and 293 changed for a developer.

### Session 294 — Release 3.27.0 (release: 3.27.0)

**Releasable: yes.**

Release 3.27.0: the framework packs and publishes what is on the trunk.

### Session 295 — The Mechanic on a release session

**Releasable: no.**

Make the Mechanic reachable on a release session, whose row registers orchestrator {engine: "framework"} (RELEASE_ENGINE) with no model. orchestratorOf (projection.ts) reads an in-flight row whose engine is RELEASE_ENGINE as naming no engine and no model, and takes engine, model and provider from the newest earlier session row that names a real engine; so authoringNode, the Configuration pane and Open a Mechanic (runOpenMechanic) fall through to the repository's configured engine as they do when nothing is in flight. callInTheMechanic (drive.ts) launches on the session's declared engine when it is set and is not RELEASE_ENGINE, otherwise on the configured engine (explainEngine), otherwise on orchestratorOf's engine, and only last on the run's own engine; the model stays explainMechanicModel's, then orchestratorOf's. Where no engine or no model resolves, mechanic-not-called names `dabbler configure --engine <engine>` or `dabbler configure --mechanic-model <model>` instead of --engine-argv. Tests: the refused-publish walk captures the launcher's (engine, model) and asserts the configured engine and model; projection.test.ts shows a release in flight reading as the newest authoring row; commandFlows.test.ts shows Open a Mechanic on a release in flight opening on the configured engine.

### Session 296 — A check is judged on what it changed

**Releasable: no.**

Judge each step check on what it changed. executeCheck already returns the tree it ended on (postTreeDigest); judge passes it to the next check as that check's reference, so a read-only check after a mutating one passes, and checkFailedRefusal names up to five paths that moved (from changedPathsBetween) and how many more. `dabbler session rebaseline` gains a repeatable --path that moves the baseline over those paths alone with treeWithPaths; the omits refusal prints that exact command for the file it names, or says to delete it if it is scratch; the whole-tree form stays and is refused while files the stopped step declares are among the uncommitted changes, naming the --path form. When commitChoice leaves .vscode/settings.json for an in-flight run to commit, it advances that run's step baseline over the file with treeWithPaths, unless the step in flight declares the file itself. detectDotnet declares test_roots ["."] so *Tests.cs is claimed wherever a test project sits; suites already declared are not rewritten.

**Amended after acceptance:**

- 2026-10-30 — step 'check-own-reference': its files: walk-session.test.ts asserts the changed-tree refusal's wording, which now names the moved path (claude-code (anthropic, claude-opus-5-5))

### Session 297 — A failure seen early, not repeated late

**Releasable: no.**

Stop a red run of record from looping on no-change fixes, and start a release only on a pack that works. The driver run gains a no_change_fixes count (schema and generated type): afterRunOfRecordFix takes the count and returns the next phase and the new count -- a fix that moved the tree resets it and goes where it asked, a no-change fix increments it and runs the suite again, and the second consecutive no-change fix stops the run with a `tests` stop (which the Mechanic can take) naming the suite and the failing tests read from its run-of-record job log, instead of running the suite a third time. The fix-run-of-record ask says a no-change answer is for a cause outside the tree and that the second one stops. judgeReleasePreflight gains a rehearsal fact and refuses a release whose pack rehearsal fails, with the pack's last lines and the path of a log holding its whole output; releasePreflight runs rehearsePack only for a declared pack (never for a tag release) and only after the three cheap questions pass, and a refused start registers nothing. version.json goes to 3.28.0, stamped into the manifests with `npm run stamp:version`, and the changelog gets a 3.28.0 section naming what sessions 295, 296 and 297 changed for a developer.

**Amended after acceptance:**

- 2026-10-30 — step 'rehearse-at-release-start': its files: The Mechanic-on-a-refused-publish walk test simulated a feed refusal with a pack that always fails; the start now rehearses the pack, so the test starts on a working pack and switches to the refusing one after the start. (claude-code (anthropic, claude-opus-5-5))

### Session 298 — Release 3.28.0 (release: 3.28.0)

**Releasable: yes.**

Release 3.28.0: the framework packs and publishes what is on the trunk.

### Session 299 — An engine terminal ends with its session

**Releasable: no.**

End the engine terminals Start opens once their sessions are over, so idle engine processes stop piling up. A small module, tools/dabbler-ai-orchestration/src/commands/engineTerminals.ts, remembers each terminal Start opens with its repository root and the session number Start registered (repository.nextSession), and only those. A remembered terminal is finished once sessions.json shows its session `complete` or `cancelled`; one no longer in vscode.window.terminals is forgotten silently. closeFinishedTerminals() keeps at most dabbler.keepFinishedSessionTerminals (new setting, default 2, minimum 0) finished terminals open across the window, disposing the oldest first, never an in-progress one, and when it closed any shows one information toast naming the sessions with a single "Change limit" button that opens the setting. It runs at Start before the new terminal opens and when the sessions watcher in extension.ts sees sessions.json change. The new terminal never depends on an old one, and disposing an already closed terminal is harmless. The engine terminal is created with isTransient: true so VS Code neither persists nor revives it. version.json goes to 3.29.0, stamped with `npm run stamp:version`, with a 3.29.0 CHANGELOG section; the walk from the installed VSIX is recorded in docs/driving-a-session.md.

**Rolled back:**

- 2026-11-03 — session 299 — Rollback to Start of This Session from the Work Explorer (operator)

### Session 300 — Release 3.29.0 (release: 3.29.0)

**Releasable: yes.**

Release 3.29.0: the framework packs and publishes what is on the trunk.

### Session 301 — A suite the close does not demand cannot stop the run of record

**Releasable: no.**

Make the run of record honour `required_for_close`. In `phaseRunOfRecord` (packages/router/src/drive.ts), when `test-evidence run` exits 1 for a suite whose `suiteRequiredForClose(suite)` is false, the failed record the verb already wrote stands as the run of record, the driver logs one `run-of-record-red-not-required` event (suite, command, job log) and goes on to the next suite, so the session reaches the land; a required suite still logs `tests-failed` and is issued `fix-run-of-record`. `unchangedRedStop` names only required suites. Tests in packages/router/test/drive.test.ts cover the non-required red suite reaching the land with no fix asked, the required red suite still being asked for a fix, and the stop's reason leaving a red non-required suite out. Then docs/driving-a-session.md says a `required_for_close: false` suite is run and recorded but its failure does not stop the session, while a release still demands it green; version.json goes to 3.29.1, stamped with `npm run stamp:version`, with a 3.29.1 changelog section.

### Session 302 — Release 3.29.1 (release: 3.29.1)

**Releasable: yes.**

Release 3.29.1: the framework packs and publishes what is on the trunk.

### Session 303 — Configuration comes first, and a machine reads itself

**Releasable: no.**

Session 303 turns onboarding around so Configuration comes first and a machine reads itself. The router's reading of the machine grows two facts: `installedEngines` marks, for each engine, whether the file that answered on PATH is the npm `copilot.cmd` shim, and the projection's configuration carries which reachable transports have no believable catalog block (a `copilot` on PATH with no seat block, a key in the environment with no api block), with the `engines` block carrying the shim flag through. In the extension, a folder with no projection file shows the Configuration root alone (`rootNodes` takes whether a solution exists), and the Solution Explorer's welcome drops its Set Up New Project link so that the Work Explorer is the one place that offers it. On the first paint of the Configuration section in a window, an unread reachable transport makes the pane run `dabbler discovery refresh` unasked through `runVerb`, in the visible terminal Update the Catalog already uses, once per window and never while the record is current, repainting when it exits. The authoring Vehicle row says "no engine CLI on PATH" where there is none and names the shim with its remedy (`npm uninstall -g @github/copilot`, then `winget install GitHub.Copilot`), and activation with no engine CLI on PATH shows one warning whose "How to install" action opens the README's setup instructions. `configuredStart` splits a seat with no model into two stops: an unread seat points at Update the Catalog (`dabblerSolution.refreshRecord`), and a read seat with nothing chosen keeps Choose the Model, both naming the Solution Explorer's Configuration section. README section 5 and its setup table, and `docs/quick-start.md`, say all of this, `version.json` goes to 3.30.0 stamped with `npm run stamp:version`, and the changelog gets a 3.30.0 section.

### Session 304 — Release 3.30.0 (release: 3.30.0)

**Releasable: yes.**

Release 3.30.0: the framework packs and publishes what is on the trunk.

### Session 305 — An existing repository is recognised, and the framework stands still in it

**Releasable: no.**

Recognise a repository that already holds code and make the framework stand still in it. Detection in bootstrap/detect.ts reads two levels below the root (skipping bin, obj, target, node_modules, .git and .dabbler), so a solution file or POM under src/ declares a suite that names it (`dotnet test src/Thing.sln`, `mvn -q -f src/pom.xml test`); a .csproj whose root element carries no Sdk attribute is read as `dotnet-framework` and written into dabbler.yaml as a note naming session 307 rather than as a `dotnet test` suite that cannot build it; build.gradle.kts counts as Gradle; and the .NET and Java test globs and test names accept the singular and the plural, which means `test_glob` and `test_name` accept a list as well as a string -- the lookup of the test named after a source file lives in checks.ts (namedTestReader, which affected.ts's selection calls), so that is where the second name is tried. `posture` becomes a member of dabbler.yaml (`greenfield` | `maintenance`), described by the schema and read through config.ts, its absence reading as greenfield and any third word refused by name. Bootstrap writes `maintenance` when the repository holds tracked source or build files when it runs, with the reason as a comment beside the member, and says what it found and which word it wrote. Under maintenance the driver's writeRootFiles skips ensureRootFiles (no .slnx, Directory.Build.props/targets, parent POM or its ignore rules) while ignoreBuildOutput stays, and projectGraph.ts reads a solution file below the root as the solution. Under maintenance the planning prompts and the scaffolded setup sessions ask for no production split and no module cuts, take the existing projects as givens, and decompose into 3-6 step sessions with no restructuring; the managed body gains one paragraph, in every posture, stating the maintenance rule. docs/driving-a-session.md gains a section on an existing repository (including the Python Environments terminal note), and both READMEs say an existing repository is recognised.

**Amended after acceptance:**

- 2026-11-10 — step 'detect-below-root': its files: PROJECT_CONFIG_NO_SUITES in templates.ts says build files below the root get no suite, which this step makes false; two bootstrap.test.ts fixtures seed a bare <Project/> (now non-SDK) and assert existingBuildFiles is root-only, which this step changes (claude-code (anthropic, claude-opus-5-5))
- 2026-11-10 — step 'plural-test-names': its files: bootstrap.test.ts asserts the scaffolded .NET and Maven suites render one test_name each; this step renders the singular and the plural as a list, so that assertion is updated (claude-code (anthropic, claude-opus-5-5))
- 2026-11-10 — step 'posture-member': its files: the schema already refuses a third posture word, but its message names neither the word nor the accepted ones; naming them once in schemaFailure for every enum keeps the rule in the schema alone rather than restating it in config.ts (claude-code (anthropic, claude-opus-5-5))
- 2026-11-10 — step 'bootstrap-writes-posture': its files: walk-bootstrap's fixture .csproj targets net8.0 but carries no Sdk attribute, so the non-SDK rule landed in detect-below-root reads it as .NET Framework; the fixture gains the Sdk it means (claude-code (anthropic, claude-opus-5-5))
- 2026-11-10 — step 'maintenance-planning': its files: the managed section sat at exactly its 150-line budget in bootstrap.test.ts; the maintenance rule this step must add costs five lines, so the budget moves to 155 rather than unrelated prose being cut to make room (claude-code (anthropic, claude-opus-5-5))

### Session 306 — The build contract holds

**Releasable: no.**

Hold an existing repository's build contract mechanically. facts.ts gains a `contract` control that, under `posture: maintenance`, reads the elements fixing what each build file targets -- .csproj/.fsproj Sdk and ToolsVersion attributes and the TargetFramework(s), TargetFrameworkVersion, TargetFrameworkProfile, LangVersion, Nullable and ImplicitUsings properties; Directory.Build.props and global.json; every packages.config entry's id, version and targetFramework; Web.config/App.config compilation and httpRuntime targetFramework; a pom.xml's packaging, parent, java.version and maven.compiler.source/target/release, the compiler plugin's source/target/release and the toolchains plugin's jdk; the Maven wrapper's distributionUrl; Gradle's sourceCompatibility, targetCompatibility, toolchain languageVersion and wrapper distributionUrl -- from the working tree and from `git show HEAD:<path>`, reusing solutionDeps.ts's XML reader, and compares them element by element. A moved element or a deleted build file fails naming the file, the element and both values; a new build file passes with its target in the detail; a .cs/.vb added under a non-SDK project with no Compile item, or a .cshtml/.aspx/.ascx with no Content item, fails naming the file; under greenfield the control is not_applicable, and `dabbler facts` and each verification round record it beside the declared controls. The driver runs the control after a step's own checks under maintenance, so a report that moves the target is refused at the report with the element named. The human way out is the plan the person approved: a `**Contract change.**` paragraph in the session's section of session-plan.md, naming the files in backticks and the reason, read from the plan as committed at HEAD so an engine's edit to its own section during the session grants nothing; those files report not_applicable with the approval in the detail and the rest stay held. The paragraph lives in the session plan rather than in approved-plan.json because nothing writes approved-plan.json in a driven session (verify/steps.ts records the audit), so a member there would be a way out nobody can reach; the reader still lives in approvedPlan.ts with its test in approvedPlan.test.ts, and approved-plan.schema.json is left as it is. Likewise the step-time call sits in drive.ts, where a step's checks are actually composed (runStepChecks), with its test in drive.test.ts: checks.ts is imported by facts.ts, so calling the control from checks.ts would make an import cycle. The verifier's task block is told the posture and the control's result, and docs/driving-a-session.md says what the control holds and how a planned target change is approved.

### Session 307 — .NET Framework builds the way Visual Studio builds it

**Releasable: no.**

Give the dotnet-framework ecosystem a compile control and a suite that build and test the way Visual Studio does. Detection (bootstrap/detect.ts) declares, for a repository holding a non-SDK project, a required `compile` control `{msbuild} <solution> "/t:Restore;Build" /p:RestorePackagesConfig=true /p:Configuration=Debug /v:minimal /nologo` and a suite `{vstest} <test assemblies> "/logger:console;verbosity=minimal"`, each assembly read from its test project's AssemblyName and Debug OutputPath (MSBuild's defaults where absent), narrowed by `/TestCaseFilter:FullyQualifiedName~{names}` with `|FullyQualifiedName~` as the select separator; a Fixie test project makes the suite Fixie's own console from `packages/`, run whole, and its comment says so. The two placeholders are substituted at spawn by the element-wise `substitute` that packaging.ts already has, moved into checks.ts and shared: once per run the framework asks vswhere.exe at its fixed path for MSBuild and vstest.console, substitutes the quoted paths into a declared control (facts.ts runControl) and a suite command (checks.ts spawnCommand), and records the paths in the control's detail and the test run's detail. `session start` under `posture: maintenance` stops before anything runs when a declared command names a placeholder and the machine cannot answer it: no Windows, no vswhere/MSBuild/vstest (naming Visual Studio or the Build Tools with the "ASP.NET and web development" workload), or no targeting pack under Reference Assemblies for a project's TargetFrameworkVersion (naming that version's Developer Pack) -- read from the machine, never from a declaration, and never falling back to `dotnet test`. docs/driving-a-session.md and the README's setup table say what such a repository needs on the machine.

### Session 308 — A person may amend an accepted step's checks, and the engine is told so

**Releasable: no.**

Let a person amend an accepted step's checks, and tell the engine the truth about who may. `amendPlanStep` (driver.ts) takes whether a person is asking -- `planAmend` (session.ts) passes `personIsPresent()` -- and for an accepted step applies a person's `--checks-file` exactly as for an unaccepted one (through `judgeCheckPrograms` and `writeWorkPlan`), writing an `amendments.jsonl` row that carries `after_acceptance: true` beside the reason, `before` and `after`; the activity-log line says "accepted step" and the success line says every later fix is measured against the new checks. An accepted step's `--files` stays refused for everyone with its own sentence, and an engine asking for an accepted step's checks is refused in `isAPersonsVerb`'s words: report the step blocked with the proposed checks and the reason in the notes, and the person runs the amendment, printed whole with the sessions directory and step filled in. The help in cli/session.ts states the exception. In drive.ts the fix step's ask, `CHECK_FAILED_WAYS` (with the failed check's `owner` saying which case it is) and the `rejected-thrice` way on in driver.ts say that a check of the step in hand is the engine's to amend and an earlier, accepted step's is the operator's; a fix step in flight re-reads `allPlanChecks()` from the plan on disk on each answer, as `amendedSpec` does for a plan step. docs/driving-a-session.md says who may amend an accepted step's checks and what the record keeps; version.json goes to 3.31.0, stamped with `npm run stamp:version`, and the changelog gets a 3.31.0 section covering 305 to 308.

### Session 309 — Release 3.31.0 (release: 3.31.0)

**Releasable: yes.**

Release 3.31.0: the framework packs and publishes what is on the trunk.

### Session 310 — A stop's way on is true: a blocked step is asked afresh, and a rollback says what it keeps

**Releasable: no.**

Make two things a stopped person is shown true. First, resuming past a `blocked` stop leaves the blocked report behind exactly as resuming past `rejected-thrice` leaves the refused one: both resumes in drive.ts (the one a `session next` call makes when it takes the run, and the one a Mechanic's fix makes) mark the outstanding answer as already judged for a blocked stop too, so the step's instruction is issued afresh under a new seq and the engine answers it, while the refusal count is reset only after `rejected-thrice`, since a blocked report was never a refusal. Second, the words: the `blocked` situation's carry-on move in driver.ts says the step is asked again and the engine answers it; `rollbackChoice` stops saying everything is lost and says what a rollback keeps -- uncommitted work as one commit on the local branch `dabbler/rolled-back/s<N>-<time>`, a landed commit in history under its revert -- and what it discards: the session's place in the run, its rounds and its test runs; both `dabbler consult` briefs carry one line saying a rollback keeps the work and that it comes back with `git checkout <branch> -- <paths>` or a cherry-pick, to be said to the person; and docs/driving-a-session.md says how a blocked stop resumes beside the rejected-thrice paragraph. Tests in drive.test.ts, driver.test.ts and consult.test.ts as the plan names them.

**Amended after acceptance:**

- 2026-11-11 — step 'blocked-asked-afresh': its files: The two resume tests need a real checkout, and test/support/no-git.ts confines real git to walkthroughs; walk-session.test.ts is the loop's walkthrough and is selected by drive.test.ts, so the tests go there and drive.test.ts is unchanged. (claude-code (anthropic, claude-opus-5-5))

**Rolled back:**

- 2026-11-11 — session 310 — Rollback to Start of This Session from the Work Explorer (operator)

### Session 311 — A person may authorise going past a stop, and the record says so

**Releasable: no.**

Give a person one verb, `dabbler session waive --reason "<why>"`, that takes the session past the stop it stands at, once, on the record -- waive a rule, never falsify a record. The verb is a person's (an engine is refused in isAPersonsVerb's words and told to report the step blocked naming what to waive and why); it needs a standing stop of a waivable kind (rejected-thrice on a step's checks, tests, verification, close) and a reason, and writes one validated row to the run's own `exceptions.jsonl` -- the stop's kind, code, step and words as the framework wrote them, the person's reason, who and when, and the commit and tree it was given at -- plus an amendment line on the activity log. `session next` after a waiver carries on past that stop and only that one: a thrice-rejected step is accepted with each check's real result on its row; a failed run of record stays failed and the session goes on to the land; a verification stop keeps its verdict (none, or the findings as they stand) and goes on to the run of record; a refused close records its refused gates as waived and completes this session and no other. A close gate reading evidence a waiver already covered reports `waived`, naming the row, instead of refusing it again. The session closes `complete` with its true verdict; the status projection, the close's own line ("closed with N authorised exception(s)") and the transcript page carry each exception in the ordinary voice. Each waivable stop offers the waiver among its ways on with an honest cost, `close --force`'s help points a single gate at `session waive`, UNATTENDED_DENIED and the Mechanic's brief say the waiver is the person's, and docs/driving-a-session.md states the rule and the verb.

### Session 312 — An exception is requested, checked and shown before a person authorises it

**Releasable: no.**

Make an exception something a person is asked fairly and can decide in a minute. The Mechanic's brief, attended and unattended, tells it that where the wall is a rule and no fix within the rules clears it, it asks rather than works around it: the request is its mechanic-log.md entry, whose shape gains four lines (Rule in the way, Why it is wrong here, What going past it lets through, What was tried within the rules). The run's exceptions.jsonl gains a second row shape, advice, beside the waiver, and the ledger reads the two apart plus the session's standing request from mechanic-log.md. `dabbler triage` reads a standing request with the stop, asks for three more members when it does (the within-rules path as exact commands or "none found", whether the request's account matches the record and what differs, and whether a person who was not there could follow it), and keeps its answer -- or the fact that the adviser could not be reached -- as an advice row naming the adviser. `dabbler session waive` with no --reason prints the card and changes nothing: the rule and what was unmet from the record, the request in the Mechanic's words, the advice in the adviser's words leading with any within-rules path (or "no independent check was run" / "the adviser could not be reached", neither of which refuses the waiver), and what the record will say once it is authorised. The consult brief, with a stop standing, says whether an exception has been requested, checked or authorised and names the two files. A stop that recurs on the same step leads its ways on with the check. The Work Explorer offers Check this stop (saying first that it is one provider call, run in the Dabbler terminal), Review exception (the card, then the person's reason) and, on a session closed past a waiver, a mark with the count and Open Transcript at the exceptions section. docs/driving-a-session.md says how an exception is requested, checked and authorised and what each of the three roles says.

**Amended after acceptance:**

- 2026-11-11 — step 'explorer-mark': its files: the extension opens a session's transcript at its exceptions section by the router's own page name and anchor, which index.ts must export rather than the extension restating the name rule (claude-code (anthropic, claude-opus-5-5))
- 2026-11-11 — step 'explorer-mark': its files: the exceptions section's heading gains the id the Work Explorer opens the page at, and the transcript test that reads that heading is updated with it (claude-code (anthropic, claude-opus-5-5))

### Session 313 — A stop the framework caused reaches the people who can fix it

**Releasable: no.**

Give a developer whose session the framework itself stopped one short report to read and send to Dabbler's maintainers, written so it carries nothing of their repository. `dabbler session defect-report` (or `--session N` for the last stop that session met) writes one markdown file under `.dabbler/reports/` and prints its path; it has four sections and no fifth -- Where (the router's and the extension's versions, the engine, the vehicles, the platform, and the stop's kind, code, phase and rule name: framework-owned values, never the stop's reason), Problem and Suggested fix (the Mechanic's two new mechanic-log.md lines, Problem for the maintainers and Fix for the maintainers), and Example (an empty heading that is the person's to write or leave) -- and opens by saying what it carries, who checked it, how many phrases were replaced, and that nothing has been sent. Before either drafted line enters the report the framework removes every backtick span and fenced block that is not a `dabbler` command and replaces what it recognises as the repository's with numbered placeholders, stable through the report (tracked paths and their folders, the repository's name, its module, project and step ids, foreign URLs and hosts, email addresses, and what the credential filter recognises); then the Primary Reviewer is sent the two passages and nothing else and answers clean or with exact phrases, which are replaced the same way. A key, placeholder to original, is written beside the report as the person's to keep and never send. With no reviewer reachable or no request standing, the two sections are empty headings and any draft stays in a file beside the report. Authorising a waiver prints the command; a stop that recurs on its step offers it among its ways on; the Work Explorer's "Report this stop to Dabbler" says it is one provider call, opens the report for reading and, when the person says so, copies it and opens the `bugs` address from the installed extension's own manifest. The framework makes no network call with the report. docs/driving-a-session.md and the extension README say what to do when the framework is the wall: waive on the record, send the report. version.json goes to 3.32.0, stamped, with a changelog section covering 310 to 313.

**Amended after acceptance:**

- 2026-11-11 — step 'replaced-and-checked': its files: The machine's credential values are read by transcript.ts's machineSecrets; exporting it keeps one implementation of that rule instead of a second copy in session.ts (claude-code (anthropic, claude-opus-5-5))

### Session 314 — Release 3.32.0 (release: 3.32.0)

**Releasable: yes.**

Release 3.32.0: the framework packs and publishes what is on the trunk.

### Session 315 — The walk through six borrowed repositories

**Releasable: no.**

Session 315 finishes the walk session 310 started and rolled back: the maintenance posture shipped in 3.31.0, now as 3.32.0 released it, walked through six borrowed public repositories -- jbogard/ContosoUniversity, chsakell/mvcarchitecture, jbogard/ContosoUniversityDotNetCore, in28minutes/JavaWebApplicationStepByStep, spring-petclinic/spring-framework-petclinic and spring-projects/spring-petclinic -- forked under the operator's account and already cloned and driven under C:\temp\s310-<name>. What that run found is not found again: its record docs/uat/uat-maintenance-walk.md and its fixes with their tests (D1 maintenance writing .gitignore rules, D2 a folder of IntelliSense files read as a targeting pack, D3 bootstrap's compile control carrying a name the loader refuses, D4 ./mvnw under cmd, D5 TargetFrameworkRootPath unhonoured by the stop and the check environment, W2 facts hiding a red control's detail) are brought back from C:\temp\s310-rollback-save against the tree as sessions 310-313 left it, each still with a fixture-based test named after the file it fixes. 3.32.0 is installed into the scratch VS Code profile and each checkout is re-read with it; each ecosystem step confirms, against the checkouts as they stand, no new root file, a build-file diff of items only, the contract control passing with the MSBuild or Maven it named, the tests under the repository's own runner, and walks only what the first run did not reach or what 3.32.0 changed. The IDE round trip -- Visual Studio 2026 for the .NET three, IntelliJ IDEA for the Java three, Eclipse where installed: build, tests from the IDE's test window, one commit from its Git view -- and a non-Dabbler colleague's reading of one diff per ecosystem are recorded. Finally the record is finished, version.json goes to 3.32.1 stamped with `npm run stamp:version`, and the CHANGELOG says what changed for a developer maintaining an existing repository; nothing of the six repositories enters this one.

### Session 316 — Release 3.32.1 (release: 3.32.1)

**Releasable: yes.**

Release 3.32.1: the framework packs and publishes what is on the trunk.

### Session 317 — The reviewing vehicle's row warns only when something is wrong

**Releasable: no.**

Stop the Vehicle rows in the Configuration pane from carrying a warning mark merely because a layer beneath the deciding one names a value: in descriptorFor's configVehicle case, the description is the vehicle and whose choice it is, the icon takes no attention tone for shadowed layers, and the tooltip keeps every line it has (what decided, and each overridden layer with its value). The npm Copilot shim mark on the authoring row stays. The existing reviewing Vehicle row test is extended to a repository that names dabbler.reviewerTransport over a machine default and the shipped default: the row reads 'api · this repository', carries no mark, says in its tooltip that the choice is this repository's, and still lists the layers it overrides. Then version.json goes to 3.32.2, stamped with npm run stamp:version, and the changelog gains a 3.32.2 section saying the reviewing Vehicle row no longer warns for an ordinary choice.

### Session 318 — Release 3.32.2 (release: 3.32.2)

**Releasable: yes.**

Release 3.32.2: the framework packs and publishes what is on the trunk.

### Session 319 — The guide says what holds an AI to the rules

**Releasable: no.**

Write three guide pages under docs/guide/ for a developer or manager deciding whether to trust the product, each claim followed by its mechanism and the command or file where a reader can see it: discipline.md (one instruction at a time, declared files and checks, the SHA-256 working-tree digest before and after a step's checks, the plan digest bound at approval, the run of record held to its tree's digest, the close gates and what each reads, the verbs refused to an engine, and the list of deterministic work the framework does itself), verification.md (the Primary Reviewer from a different provider and never the author, what it is sent, round 1 over the whole diff and later rounds over the fix, findings answered and fixed round after round up to the cap, disputes with evidence and the Auxiliary Reviewer, the two ends at the cap, verify reopen, raw reviewer output kept before parsing, and no verdict a person can type, with the test claim stated exactly as the plan words it), and the-record.md (the files under the sessions root and who writes each, the run records under .dabbler/runs/, the committed transcript pages with one linked as an example, dabbler status and dabbler transcript, what session waive leaves on the record, and a closing 'Picking the work up' section). Add docs/guide/README.md as the index, and extend packages/router/scripts/check-shipped-docs.mjs to read every page under docs/guide/. The check change is made first so that each page's own step is checked by the run that will read it; every sentence is checked against the running product before it is written, and each page links to driving-a-session.md for the full account rather than repeating it.

### Session 320 — The guide covers Consult with AI, the Mechanic and the Configuration

**Releasable: no.**

Write two guide pages and correct what they replace. Step 1 writes docs/guide/consult-and-mechanic.md: Consult with AI (what it opens, what its brief permits and forbids, what it is for, that it runs no session) and the Mechanic (a fresh instance called in when a session is stuck, attended or unattended, what it reads, the smallest fix written to mechanic-log.md, the unattended deny-list as the brief prints it, and that a rule is met with an exception request rather than a workaround), then a paragraph each on Check this stop, Review exception and Report this stop to Dabbler linking to driving-a-session.md, with the operator's three consult images copied unedited into docs/guide/media/. Step 2 writes docs/guide/configuration.md: the Configuration section row by row, where each choice is kept and the order of the layers as `dabbler configuration explain` reports it, Keep as Machine Default and Start Session with Different Models, the two vehicles and what each needs, where model lists come from and that reading them costs nothing, and credentials, each read from the running extension and from `dabbler configuration explain`/`options`, with the operator's Configuration image. Step 3 replaces quick-start.md's machine-configuration and catalog sections with a paragraph each linking to configuration.md, removes its statement that DABBLER_TRANSPORT is still read, and places the six first- images under the steps of its opening they already describe. Step 4 adds DABBLER_TRANSPORT to the QUALIFIED names in check-shipped-docs.mjs (sayable only where the page says it is retired / nothing reads it), replaces the root README's Transport preference section with one line linking to configuration.md, corrects the shipped UAT pages' sentences that say the variable still outranks every layer (the check refuses them otherwise, and they are false), and adds both new pages to the guide index.

### Session 321 — The two front pages say what Dabbler is for

**Releasable: no.**

Rewrite the two front pages around one message. Copy the operator's five screenshots into tools/dabbler-ai-orchestration/media/ under the names the plan gives (overview.png, review-round.png, run-of-record.png, session-steps.png, and consult-result.png from docs/guide/media/), unedited, and delete the images under media/ that no page and no manifest entry references, keeping work-explorer-session.png for the published 3.32.2 listing. Rewrite the Marketplace page (tools/dabbler-ai-orchestration/README.md) as the headline "AI writes the code. The framework holds it to the rules.", an absolute link to the GitHub repository directly under it, overview.png at full width, one paragraph carrying both messages (the framework holds an AI to the rules; it standardizes the work so it outlives the conversation), the seven-row risk table as markdown with each mitigation linked to the guide section that shows its mechanism, then short sections with their images (Two models, several rounds; The framework runs the tests; You can see where the work is; Anyone can pick it up), a paragraph on the Configuration pointing at the overview image, shortened Requirements and Get started, and links to the guide; the manifest's description says the headline in one sentence and keywords gain search terms. Rewrite the root README as Dabbler AI Orchestration with the same headline, an absolute link to the Marketplace listing under it, overview.png, the paragraph and table word for word, install from the Marketplace, the guide's index, and the repository's own matters (layout, building from source, library use), dropping the reference sections that the guide and driving-a-session.md already hold; the guide's index links back to both. Bump version.json to 3.32.3, stamp it, and add a 3.32.3 changelog section saying the listing and the guide are new.

### Session 322 — Release 3.32.3 (release: 3.32.3)

**Releasable: yes.**

Release 3.32.3: the framework packs and publishes what is on the trunk.

### Session 323 — The listing says it in plain words, and names the transcript

**Releasable: no.**

Put the 3.32.3 Marketplace listing (tools/dabbler-ai-orchestration/README.md) into plain words a first-time reader can follow: replace 'deterministic', 'a tree that changed', 'the trunk', 'engine CLI', 'reach to two provider families' and the non-goal wording with the phrasings the session plan gives, and do the same wherever else the page leans on the framework's own vocabulary. Add one paragraph under 'You can see where the work is' saying that every session, a cancelled one included, leaves a self-contained HTML transcript page under docs/transcripts/ with the plan, the work, each review finding and how it was dealt with, and the tests that ran; that it is committed with the code and needs nothing to open it; that a repository can turn it off with dabbler.transcript; linking to 'The transcript' in the-record.md. Carry the same opening paragraph and risk table word for word into the root README.md (and plain the root README's one sentence that repeats the requirements' vocabulary), then bump version.json to 3.32.4, stamp the manifests with npm run stamp:version, and add a 3.32.4 changelog section saying the listing reads more plainly and names the transcript.

### Session 324 — Release 3.32.4 (release: 3.32.4)

**Releasable: yes.**

Release 3.32.4: the framework packs and publishes what is on the trunk.

### Session 325 — The risks table says what a reader most needs to know

**Releasable: no.**

Rewrite five right-hand cells of the risks table on the Marketplace page (tools/dabbler-ai-orchestration/README.md) -- the black-box, evaluation, does-more-than-asked, untested-code and gets-stuck rows -- to the exact text the session plan gives, each keeping the link it has now; carry the same table word for word into the root README.md; and in docs/guide/the-record.md, under The transcript, say what `outline` and `full` carry and that neither carries the AI's own terminal conversation, making the paragraph above it agree.

### Session 326 — A guide page on what a session costs, and what is sent to a reviewer

**Releasable: no.**

Write docs/guide/cost-and-what-is-sent.md, a guide page on what a session costs and what is sent to a reviewer. First read from the source, and note in the step's report: every place a session can call a model (the authoring engine, each review round, the unattended Mechanic, Check this stop, an adjudication, a consult) and which the framework starts by itself and which only a person starts; whether a release session calls a model at all; what the framework can and cannot see of the cost (what a review round records, what `dabbler seat-cost` reads, whether the authoring engine's own spend reaches the record); and what a reviewer is sent (prompt-templates/verification.md, verify/rounds.ts) and what it may read for itself, by vehicle. Take measured ranges of recent review-round cost by reviewer model from this machine's records, or give no number where the records cannot support one. Then write the page in the guide's shape: the three cost cases in the operator's terms, that prices move and should be watched, links to the four companies' own pricing pages (each opened first), the operator's own experience as one person's experience on the date, what moves the cost with the setting for each, what a reviewer is sent and may read, which companies receive code, and where to see it. Add the page's line to docs/guide/README.md and link the Marketplace page's cost sentence under Get started to it, saying no more than it does now. Set version.json to 3.32.5, stamp with npm run stamp:version, and add a 3.32.5 changelog section covering this session and 325.

### Session 327 — Release 3.32.5 (release: 3.32.5)

**Releasable: yes.**

Release 3.32.5: the framework packs and publishes what is on the trunk.

### Session 328 — Set Up New Project asks which branch, in a repository that already has one

**Releasable: no.**

Let Set Up New Project put the framework's files on a branch of their own in a repository that already has one, and stop asking a clone with an origin where it pushes. `dabbler bootstrap` gains `--branch <name>` (and `Router.bootstrap` a `branch` option beside `fromOrigin` and `commitExisting`): before anything is written it checks the name with `git check-ref-format --branch` (a usage error naming it on refusal), refuses a repository with no commit unless `--from-origin` is checking out origin's default branch into an empty folder, refuses `--from-origin` into a folder with files of its own, then checks out the named branch -- an existing one, here or at origin, is checked out and never recreated or merged; a new one is made from the commit checked out. The scaffold is committed there and, where there is an origin, that branch alone is pushed with its upstream; a refused push names the command that finishes it and fails nothing. In the extension, a folder whose repository already has an `origin` is neither asked for a remote nor offered the pull, and where origin already has the checked-out branch, or the project starts from origin's history into an empty folder, one input box asks which branch Dabbler should work on, pre-filled with the current branch (origin's default in the second case): unchanged carries on as now, a new name is passed as `branch`, Escape cancels with nothing written. `docs/driving-a-session.md` gains one paragraph under *An existing repository* and the Marketplace page's *Get started* one sentence; `version.json` goes to 3.33.0, stamped, with a 3.33.0 changelog section.

**Amended after acceptance:**

- 2026-11-12 — step 'setup-flow-branch': its checks: The host run of commandFlows.test.ts fails three 'Start opens the person's own CLI' tests with or without this step's change (80 pass/3 fail before, 83/3 after): they depend on this machine. The extension suite's declared runner is scripts/suite.mjs extension, which runs in the container where all 86 pass; the check now uses that runner. (claude-code (anthropic, claude-opus-5-5))

### Session 329 — Release 3.33.0 (release: 3.33.0)

**Releasable: yes.**

Release 3.33.0: the framework packs and publishes what is on the trunk.

### Session 330 — Configuration before any folder, and buttons that say what a person has

**Releasable: no.**

Make the Configuration reachable before any folder is open, and make the set-up buttons say what a person has. The router's configuration reading (`configurationNode`) accepts no repository: with root null the flag and checkout layers are absent, no ledger is read, and it reports this machine's preferences over the distribution's defaults with the catalog as it stands -- never the cwd's or the home folder's settings file. `configure` accepts `mine` with no repository and writes only the machine's preferences; no repository without `mine` is refused. With no workspace root the Solution Explorer renders the Configuration root alone, labelled as this machine's defaults, watches the user-level configuration files and runs the unread-catalog reading as it does with a folder; each Configuration command then writes with `mine` and no repository, rows with no machine default are left out, and the label and toast say in one sentence what a machine default is (it applies where a repository has no choice of its own and does not replace one already saved there). The Solution Explorer's welcome is deleted and the Work Explorer's carries the buttons: with no folder, Set Up New Project then Open Existing Folder or Repository (a new command asking for a folder on this machine or a repository to clone and handing each to `vscode.openFolder` / `git.clone`); with a folder that is not set up, Set Up Dabbler in This Folder, which the first-run toast's button also says. The extension README's Get started, the quick start and the guide's Configuration page begin with the Configuration and no folder; version.json goes to 3.34.0, stamped, with a changelog section.

**Amended after acceptance:**

- 2026-11-14 — step 'machine-reading': its files: An explicit null root now means no checkout; route.ts passed repoRoot ?? null to mean the working directory, so it must pass undefined to keep its behaviour. (claude-code (anthropic, claude-opus-5-5))
- 2026-11-14 — step 'configure-machine-only': its files: The extension reaches configure through the router contract and the in-process router, which build the CLI argv; a configure with no repository needs both to carry it. (claude-code (anthropic, claude-opus-5-5))
- 2026-11-14 — step 'pane-without-folder': its files: The pane's Mechanic rows read mechanicChoicesIn and the unread-catalog reading runs unreadCatalogReader, both in configurationCommands.ts; each returns early with no folder and must read the machine instead. (claude-code (anthropic, claude-opus-5-5))
- 2026-11-14 — step 'pane-without-folder': its files: The provider test paints the Configuration row, whose icon carries a ThemeColor; the vscode stub had no ThemeColor, so it gains the one-line class. (claude-code (anthropic, claude-opus-5-5))

### Session 331 — Release 3.34.0 (release: 3.34.0)

**Releasable: yes.**

Release 3.34.0: the framework packs and publishes what is on the trunk.

### Session 332 — The Work Explorer stops freezing the window

**Releasable: no.**

Stop the Work Explorer from freezing the extension host, and stamp it as 3.34.1. The projection cache key stops stat'ing five records for every run the repository has ever had: it reads the four sessions-root files, the runs directory's own mtime, and the five records of one run -- the run the cached projection named current, or the highest-numbered run when there is none -- after confirming from the router's writers that a closed session's run records move only together with sessions.json or activity-log.json (a writer that breaks that keeps its file in the key, and the step's report names it). `git worktree list` runs asynchronously, and roots are discovered once per poll tick, workspace-folder change or explicit refresh, with the poll's watcher binding and the scan taking the same list; the scan no longer discovers roots itself. `refresh()` merges calls inside a quarter of a second into one repaint while `refresh(true)` still repaints at once. version.json goes to 3.34.1, stamped with `npm run stamp:version`, with a one-sentence 3.34.1 changelog section.

### Session 333 — Release 3.34.1 (release: 3.34.1)

**Releasable: yes.**

Release 3.34.1: the framework packs and publishes what is on the trunk.

### Session 334 — A leftover answer file cannot be submitted

**Releasable: no.**

Make a leftover answer file impossible to submit as this session's answer. The plan ask (`planAsk` in drive.ts) names `.dabbler/scratch/plan-s<N>.json` as its example path and the dispositions ask (`dispositionAsk`, which now takes the session number as well as the round) names `.dabbler/scratch/dispositions-s<N>-r<R>.json`; both stay examples. The plan ask stops forbidding `session_number` and asks for it, and the dispositions ask asks for `session_number` and `round`; `schema_version` and `recorded_at` stay the framework's. `report`'s answer-file branch in session.ts refuses a file that leaves out one of those members, in words that say what to add, and nothing reaches the ledger; one carrying another session's or round's stays refused by `stampAnswer`, unchanged. No clock is read. Once an answer is validated and written into the ledger, its file is removed when its resolved real path lies under this repository's `.dabbler/scratch/` (so a link out of that folder is not followed); a refused answer's file stays to be corrected, a file anywhere else is left, and a removal that fails is said in one line without failing the answer. The plan ask gains one sentence: a check that writes a tracked file is refused, so a generator runs as the step's work and the check proves its output is current. The `--answer-file` help and `docs/driving-a-session.md` say the same, and the tests that answer by file carry the members they now owe.

**Amended after acceptance:**

- 2026-11-16 — step 'answer-says-whose': its checks: walk-session.test.ts whole is ~42 session walks (~1 hour) and timed out as a step check with every finished test green; the step keeps one walk that answers a plan by file, and the whole file runs in the run of record (claude-code (anthropic, claude-opus-5-5))

### Session 335 — A session's section of the plan is read one way

**Releasable: no.**

Make a session's section of the plan read one way. One function, `planSection(planText, sessionNumber)`, returns that session's section or null: it starts at the session's `### Session N` heading and ends at the next heading of level three or above, and a line inside a fenced block is not a heading. It lives in `evidence.ts`, beside `SESSION_PLAN_FILENAME`, because all four callers already import that module and `transcript.ts` cannot import `session.ts` (session imports transcript, and the boundary control refuses a new import cycle); its tests are therefore in `evidence.test.ts`, named after it. The contract control (`approvedContractChange`), the transcript (`readPlanSection`, deleted), the reviewer's prompt (`specExcerpt`) and the plan ask (`planAsk`) all call it, and `extractSpecExcerpt` is deleted. Where no section exists the plan ask uses the words it already has and the reviewer's prompt says the plan has no section for this session -- never the whole file. The plan ask and the reviewer's prompt read the plan as committed at the session's start commit (one helper in `approvedPlan.ts`, beside `sessionStartCommit`, which the contract control also uses); where the plan file is not in that commit at all, the tree's text is the only one and is named as such. Where the tree's section differs from the start's, the reviewer is given both, each named: the start text is what the session is held to; a difference relaxes nothing, and a later text that removes or weakens what the start asked for is reported as a finding; nothing shown grants a contract change, which is the control's alone to read. An `## [Unreleased]` entry in the extension's CHANGELOG says the contract control no longer reads a `**Contract change.**` paragraph under a level-three heading of its own below the session's.

### Session 336 — A rollback from a stop offers the report first

**Releasable: no.**

Make a stop that ends in a rollback reportable. The router's `dabbler session defect-report` takes a `--rolling-back` switch (carried through `SessionDefectReportOptions` and the in-process router) that adds one line to the report's Where section saying the person chose to roll the session back rather than go on, and nothing else of the rollback. In the Work Explorer, the rollback's one modal gains a third choice, "Report, Then Roll Back", only where a stop stands over the session in flight (the same `hasStandingStop` test Report this stop uses, carried on the row as it is read): its detail says the choice is one provider call and nothing is sent to the maintainers; choosing it writes the report with the same `defect-report` call, then runs the rollback bound to the HEAD the dry run read, then opens the report with the same Copy and open offer as Report this stop (that tail is shared rather than copied). A report that is refused or fails is said in its own words and the person is asked once whether to roll back anyway, the default keeping the session; a rollback that fails after the report was written still opens the report. `dabbler session rollback --help` and `docs/driving-a-session.md` say a stop is reported before it is rolled back, naming the command. `version.json` goes to 3.35.0, stamped with `npm run stamp:version`, and the changelog's 3.35.0 section says what sessions 334 to 336 changed for a person.

### Session 337 — The Dabbler Terminal says what is happening

**Releasable: no.**

Make the Dabbler Terminal say what the framework is doing between an answer and the next instruction. When the driver takes up an author's answer -- a plan, a step's report, a round's dispositions -- it logs one `answer-taken` line before judging it (the step id or the round, the status, the notes) and moves the waiting record off the author to the framework's own work (owner `job`, so `waiting-on` reads like a job's: "Judging the report of step x -- 0:12"); the verdict, adjudication and Mechanic answers are confirmed to log on arrival, and one that does not gets a line. `runStepChecks` takes an optional observer so each check logs `check-started` (step, argv) as it begins and `check-ended` (step, argv, outcome passed|failed, seconds) as it ends, and the named-test run after them logs the same pair; while a check runs the waiting record names it with its time limit as `by`, so `renderWaiting` says the check and its time against its limit. `scripts/suite.mjs` runs a list of router test files in sequential batches of whole files, streaming each batch's output untouched as today and printing one router-format progress line per batch (files done of total, tests passed and failed so far), the exit status the worst of the batches and the cancelled-test guard applied per batch. The Dabbler Terminal renders the new lines in its one line format with no check or batch output copied into it. Finally the driver is read for other places where work starts and nothing is logged until it ends, each gets a line as it starts, anything larger than a line becomes a session of its own in the plan, and the 3.35.0 changelog section gains a paragraph saying what a person now sees.

### Session 338 — Release 3.35.0 (release: 3.35.0)

**Releasable: yes.**

Release 3.35.0: the framework packs and publishes what is on the trunk.

### Session 343 — The router prints the Dabbler Terminal's lines

**Releasable: no.**

Move the Dabbler Terminal's lines out of the VS Code extension into the router, so that any interface -- a bare terminal today, Visual Studio later -- gets the same lines. The record readers (`liveRunPath`, `currentActivity`, `uncollectedWords`, the run, ledger, instruction and JSONL readers), the formatting (`paint`, `layout`, `renderSpans`, `divider`, `banner`, `forTerminal`, `routerLine`, `suiteResultSpans`, `whoActs`, `firstSentence`, `watcherLookMs`) and the polling state machine with its history, replay, indicator and timers move from `tools/dabbler-ai-orchestration/src/router/dabblerTerminal.ts` to a new `packages/router/src/views/terminalLines.ts`, as a class `TerminalLines` that is given a repository root, a width, a theme (light or dark) and a place to write, is told of a new width or theme by method, and imports nothing of any editor; the operator's stall-threshold setting reaches it as an option. A new verb `dabbler terminal --sessions-dir <dir> [--follow] [--width N] [--theme light|dark] [--json]` prints the lines of the run in flight, or of the last one, and exits, or with `--follow` keeps printing until interrupted; the defaults are the terminal's own width and dark. `--json` prints one JSON object per line in place of coloured text -- the time, the event, its fields, and each piece of text with the router's tone by name; a job's passed-through output is one object per line of it; and the two notices the terminal raises today (a session paused, an instruction overdue) are objects of their own kind in the same stream, which the class also hands to a notice callback in text mode. Last, the VS Code extension's `DabblerTerminal` becomes the pseudoterminal around the moved class, called in-process: creating it, where it opens, revealing it when a session starts, passing on its size and the colour theme, and showing its two warnings from the notices -- with what reaches the terminal unchanged byte for byte. The tests of the moved code move with it to `packages/router/test/terminalLines.test.ts`, rewritten for `node --test` with none dropped or weakened, plus one new test that the `--json` form of a run carries the same events in the same order as the text form; `dabblerTerminal.test.ts` keeps only the tests of the VS Code terminal around it.

**Amended after acceptance:**

- 2026-11-17 — step 'move-terminal-lines': its files: A new src/views module must be declared in boundaries.json or the boundary control fails it as unlisted (claude-code (anthropic, claude-opus-5-5))
- 2026-11-17 — step 'move-terminal-lines': its checks: The boundary control is what proves the new views module is declared and adds no import cycle (claude-code (anthropic, claude-opus-5-5))
- 2026-11-17 — step 'terminal-verb': its files: No spinner when stdout is not a TTY needs an indicator option on TerminalLines; nothing else in it changes (claude-code (anthropic, claude-opus-5-5))
- 2026-11-17 — step 'extension-reads-it': its checks: build.mjs resolves its entry from the package directory, so it must run under npm --prefix packages/router, not node from the repository root (claude-code (anthropic, claude-opus-5-5))

### Session 344 — The router prints the Work Explorer's rows

**Releasable: no.**

Move the Work Explorer's model out of the VS Code extension into the router, so that a second interface gets the same rows rather than working them out again. `workExplorerTreeModel.ts`, `ActionRegistry.ts`, `sessionsModel.ts` and `rowMenuHelpers.ts` (under `tools/dabbler-ai-orchestration/src/providers/`) and `utils/verdictTokens.ts` move, unchanged in behaviour, to a new `packages/router/src/views/workExplorer.ts`, with the part of `utils/fileSystem.ts` that assembles what the model is given -- the `SessionsRepository` shape built from the router's progress reading, the activity of the run in flight, the uncollected words and the Mechanic's memo. Each action a row offers then carries its id, its title, the `dabbler` command it stands for with its arguments filled in (Cancel's `--force` decided there, not by the interface), and what it needs from a person first -- a confirmation with its words, a reason, or nothing; an action that opens a file names the file and the line. The rows' shape becomes `packages/router/schemas/work-explorer.schema.json` with its TypeScript type generated as the progress reading's is, and a new verb `dabbler view work-explorer --repo-root <path> [--repo-root <path> ...]` prints the whole tree as JSON: each repository, its buckets, its sessions, and under a session its tasks, verification, findings and what needs attention, each row carrying its id, label, description, tooltip, icon by name, whether it starts open, the command a click runs, and its actions. Last, the extension's `WorkExplorerTreeProvider.ts` turns the router's rows into tree items in-process as it does today, its menu tokens still derived from each row's actions, so nothing a person sees changes. The model's, the action rule's and the labels' tests move to `packages/router/test/workExplorer.test.ts` rewritten for `node --test`, none dropped or weakened, plus one new test that the JSON the verb prints for a fixture repository validates against the schema and offers the actions the model's own tests expect.

**Amended after acceptance:**

- 2026-11-17 — step 'actions-are-verbs': its files: Stop Session, Check this stop, Review exception and Report this stop keep their confirmation and reason words in sessionCommands.ts; they move to the router as the one copy, so it reads them from there (claude-code (anthropic, claude-opus-5-5))
- 2026-11-17 — step 'extension-reads-it': its files and checks: Two tests that stay in the extension need a home once their files go: the parity test of the Dabbler Terminal against the Work Explorer drives the extension's DabblerTerminal, so it joins dabblerTerminal.test.ts; the Solution Explorer's menu suite read the manifest beside the Work Explorer's, so it joins solutionTreeProvider.test.ts. Both are run by the step's checks. (claude-code (anthropic, claude-opus-5-5))
- 2026-11-17 — step 'extension-reads-it': its files: The extension's scan now asks the router which folder holds a sessions root (hasSessionsRoot, moved beside the assembly in view-verb), so the router's package entry exports it (claude-code (anthropic, claude-opus-5-5))

### Session 345 — The router prints the Configuration rows and what may be chosen

**Releasable: no.**

Move the Solution Explorer's Configuration section out of the VS Code extension into the router, so that a second interface gets the same rows and the same lists of choices rather than working them out again. The Configuration half of `tools/dabbler-ai-orchestration/src/providers/solutionTreeModel.ts` -- the configuration reading's types, the node kinds `configuration`, `configParticipant`, `configVehicle`, `configRole`, `configMechanic`, `configKeys` and `configCredential`, their children, labels, descriptions, tooltips, icons and click commands, and the words the pickers share with the rows (`ENUMERATION_WORDS`, `providerRelationWord`, `ROLE_LABELS`, `ROLE_COMMANDS`, `REVIEWER_HELP`, `MACHINE_DEFAULT_MEANS`, `MECHANIC_MODES`, `whoseChoice`) -- moves unchanged in behaviour to a new `packages/router/src/views/configuration.ts`, together with the Mechanic's two readings that the extension takes today through `mechanicChoicesIn` and `chosenEngineIn` in `configurationCommands.ts`. A new view `dabbler view configuration --repo-root <path>` prints the section as JSON rows in the shape session 344 gave the Work Explorer's: the Configuration root with the catalog's age on its tooltip, Authoring AI, Reviewing AI and API Keys and their children, each row's id, label, description, tooltip, icon by name, value and the layer that decided it, the command a click runs, and its actions; its shape is `packages/router/schemas/configuration-view.schema.json` with the TypeScript type generated from it. Each row that can be set carries its choices -- each one's label, detail, whether this machine can reach it and why not, and the `dabbler configure` argv that sets it for this repository and as the machine's default -- worked out by the rules the pickers in `configurationCommands.ts` use today (engine items, vehicle options, model items with their relation, price and conflict words, the Mechanic's modes, the 'same as Authoring Model' entry), and a model row says when its model is typed rather than picked. `dabbler configuration options --json` prints those same lists. Last, the extension's `SolutionTreeProvider.ts` joins the router's rows under its Configuration node, and each picker lists the choices its row carries and runs the command the chosen one names, so nothing a person sees changes. The Configuration tests of `solutionTreeModel.test.ts` move to `packages/router/test/configurationView.test.ts` rewritten for `node --test`, none dropped, plus one new test that every choice on a row names a command the `configure` parser accepts and that `options --json` prints the same lists.

**Amended after acceptance:**

- 2026-11-17 — step 'extension-reads-it': its files: Start Session's model pick in sessionCommands.ts uses modelItems, whose rule moved to the router; the router has to export that one rule (the model choice words) for it, so views/configuration.ts changes too. (claude-code (anthropic, claude-opus-5-5))

### Session 346 — The router says how an engine is started, and answers with data

**Releasable: no.**

Move how an engine's own CLI is started out of the VS Code extension and into the router, and let the router answer four questions as data rather than as printed text the extension reads by pattern. `engines.ts` gains the launch line -- for a session, a consult or a Mechanic, with the engine, model and (for a consult) session: the program, its arguments with the opening sentence in place (the three sentences move from sessionCommands.ts unchanged), the working directory, the environment to add (DABBLER_ENGINE_TERMINAL), the title, and the sentence to type for an engine whose argv has no prompt slot -- exposed as `dabbler session launch --for session|consult|mechanic` printing it as JSON and starting nothing. `session start --json` prints one JSON object on stdout (everything else diverted to stderr): whether the session is registered, what the refusal said, and the ways on it offers (commit the changes, undo them, merge origin) each with the start arguments that take it and whether the changes are the project's starting point. `session defect-report --json` and `workspace --json` return the report's path, the address reports go to, and the workspace file written, as fields; the in-process router's typed contract returns those fields and gains a typed rollback preview from the dry run's JSON. Finally the extension builds its engine terminals from the router's launch line and drops its own copy (ENGINE_CLI, the sentences), reads start's JSON instead of searching its output for flags, and reads the typed fields instead of the `written to`, `Reports go to` and `wrote ...code-workspace` patterns. Nothing a person sees changes.

**Amended after acceptance:**

- 2026-11-17 — step 'typed-results': its files: RollbackFacts is declared in views/workExplorer.ts; importing it into contracts/router.ts makes an import cycle the boundary check refuses, so the type moves to the contract and workExplorer re-exports it (claude-code (anthropic, claude-opus-5-5))

### Session 347 — The views follow the records

**Releasable: no.**

Make the router the one place that says which files each view depends on, and let a view follow them. A new `packages/router/src/views/follow.ts` names, for a repository, the paths the Work Explorer is read from (the sessions root's sessions.json, activity-log.json, session-plan.md and change-log.md; the runs directory; and the current run's step-execution.jsonl, approved-plan.json, rounds.jsonl, driver/run.json and driver/plan.json) and the paths the Configuration is read from (the model catalog and preferences under this platform's per-user data directory, and the repository's .vscode/settings.json and dabbler.yaml), both as concrete files for a key or a poll and as base-plus-glob patterns for a watcher, from one list. The extension's file watchers in extension.ts, its user-configuration watchers in SolutionTreeProvider.ts and the cache key in projection.ts are built from it, and their own lists (CACHE_INPUTS, taskRecordInputs, the hand-written globs, host.ts's userConfigurationDirs) go. `dabbler view work-explorer --follow` and `dabbler view configuration --follow` print the view once, then print it again, whole, one JSON document to a line, whenever a path it depends on changes, with changes close together making one printing, until interrupted; it polls the paths' modification times, so nothing is listened on. `dabbler status` and `dabbler view work-explorer` take `--stalled-after-seconds N`, which reaches the projection exactly as the in-process call's option does. Finally version.json goes to 3.36.0, stamped with `npm run stamp:version`, and the changelog gains a 3.36.0 section saying what sessions 343 to 347 give a person: `dabbler terminal` and `dabbler view` at a bare terminal, `--follow`, and nothing changed in VS Code.

### Session 348 — Release 3.36.0 (release: 3.36.0)

**Releasable: yes.**

Release 3.36.0: the framework packs and publishes what is on the trunk.

### Session 349 — A Visual Studio extension that installs and finds the router

**Releasable: no.**

Build the smallest Visual Studio extension that installs and reaches the router, under tools/dabbler-visual-studio/: an in-process C# extension (net472, VSSDK, SDK-style project) whose manifest installs on Visual Studio 2022 17.14 and 2026 and carries the router's built bundle (packages/router/dist/dabbler.cjs) as a file; a netstandard2.0 library with no Visual Studio in it holding the Node check (`node --version` against the router's floor of 22.18, refused in one sentence that names the version to install and says to restart Visual Studio), a Router class that runs `node <bundle> <verb>` and returns what it printed or the router's own words on failure, and a RouterFollow class that keeps a `--follow` verb running and hands on each line-per-document it prints; and a net10.0 xunit test project for that library. The extension echoes every command it runs to a "Dabbler Commands" Output pane in the VS Code extension's form (a `[time] Running:` line, the runnable `dabbler ...` line, then the output indented), and offers one command, Dabbler: Version, which runs the Node check and then shows `dabbler version`. Windows Terminal is tried by hand on this machine and written into docs/uat/uat-visual-studio.md: a tab added to a window named for Dabbler (`wt -w`), whether that tab gets the environment wt was started with and, if not, the command form that sets it, and what happens with no Windows Terminal. The library's tests become a `visual-studio` suite in dabbler.yaml, run whole at every close, and a Windows job in .github/workflows/test.yml builds the router bundle and the solution with MSBuild and runs the tests. One placement differs from the plan's scope line: the solution file is `dabbler-visual-studio.slnx` at the repository root rather than inside tools/dabbler-visual-studio/, because the framework that runs this session writes its own root solution, Directory.Build.props and Directory.Build.targets whenever the repository holds two or more .csproj files and no solution file at its root, and those would land in this TypeScript monorepo's root; every project stays under tools/dabbler-visual-studio/.

**Amended after acceptance:**

- 2026-11-18 — step 'suite': its files: The lint control check-ci-suites refuses an expensive suite that scripts/ci-suites.json does not name; the new visual-studio suite needs its entry there (same command in CI, so no reason) (claude-code (anthropic, claude-opus-5-5))

### Session 350 — The Work Explorer in Visual Studio

**Releasable: no.**

Give the Visual Studio extension its Work Explorer. The library (Dabbler.VisualStudio.Core) gains the rows of `dabbler view work-explorer` as C# types read from the JSON the router prints (schemas/work-explorer.schema.json, via Newtonsoft.Json, which Visual Studio already carries), and a tree view model that turns one document into nodes -- buckets open or closed as their rows' `collapsible` says, each node carrying its label, description, icon and a plain-text tooltip -- and that, given the next document, rebuilds the tree while keeping open the rows a developer opened and keeping the selected row selected, matched by the rows' ids. The extension (Dabbler.VisualStudio) gains a dockable tool window, Dabbler Work Explorer, opened from View > Other Windows, that finds the git repository holding the open solution, runs `dabbler view work-explorer --repo-root <root> --follow` there through the existing RouterFollow, and binds a WPF tree to the view model, restarting when a solution opens or closes. Icons are the VS Code extension's own status pictures (its media/light and media/dark SVGs, shipped in the VSIX and read into WPF drawings) and, for the editor's own glyphs, the nearest Visual Studio image moniker. Where the solution is in no git repository, or the repository has no session plan, the window shows a sentence saying so and what to do instead of a tree. Library tests: a document parses into rows; a document becomes a tree with the buckets and sessions it names; a second document keeps the opened rows open and the selected row selected; the repository root is found above a folder; a document naming no repository shows the sentence.

### Session 351 — Start Session from Visual Studio, with the engine in Windows Terminal

**Releasable: no.**

Make the Visual Studio extension able to run a Dabbler session without VS Code. A Work Explorer row gets a context menu listing the actions the router gave it, less those whose Visual Studio session is not built yet (only the four open-file actions, Start Session, Consult with AI and Open a Mechanic are shown here); activating a row runs its `click`. Opening: a file action opens in Visual Studio's own editor at its line (the plan at the session's heading; the activity log, the change log and the ledger at the top), and an `.html` file -- a transcript -- opens in the browser, at its fragment where it has one. Start Session reads the configured engine and authoring model from `dabbler view configuration` (the `config:vehicle:authoring` and `config:role:authoring` rows' values); where either is not chosen it says so in one sentence naming the Dabbler Configuration window and the `dabbler configure` command, and runs nothing. Otherwise it runs the row action's `dabbler session start` with `--engine`, `--model` and `--json`; a refusal is shown in the router's words with each way on the answer offers as a button (commit, undo, merge, titled as VS Code titles them), a button runs that way's arguments and the answer is read again. Once registered, the extension asks `dabbler session launch --for session` what to start and opens it as a tab in the Dabbler window of Windows Terminal in the form session 349 found to work (`wt.exe -w Dabbler new-tab -d <folder> --title <title> <program> <arguments>`, the program by its full path, the environment set on the process that runs wt.exe and no `%NAME%` in the command line), with the router folder the VSIX carries -- which gains a `dabbler.cmd` that runs `node` on the bundle beside it -- first on that tab's PATH; where wt.exe cannot be started the program opens in a console window of its own with the same environment; where the launch has a sentence to type, it is put on the clipboard and the developer is told to paste it. Consult with AI (`--for consult`, with the row's session) and Open a Mechanic (`--for mechanic`, with the Mechanic Model where one is chosen, else the authoring model) open the same way. Library tests: the Windows Terminal command built from a launch line names the window, the folder and the program and sets the environment as session 349 chose; a refused start yields the buttons its result names; a row shows only the built actions; a configuration document yields the chosen engine and models or the sentence; an action yields the `session launch` arguments for its purpose.

### Session 352 — The Dabbler Terminal's output in Visual Studio

**Releasable: no.**

Give the Visual Studio extension a Dabbler Terminal tool window, docked tabbed with the Output window and opened from View > Other Windows > Dabbler Terminal, fed by `dabbler terminal --follow --json` run through RouterFollow in the git repository holding the open solution (restarted, and its rows cleared, when the solution changes, as the Work Explorer is). The library gains TerminalRows.cs: each JSON object the router prints becomes a TerminalRow of TerminalPieces (text, tone, bold) in order -- a framework `line` keeps its clock piece apart from the rest so the window can wrap the rest under the event, a `rule` or `banner` becomes a heading row carrying its label in the milestone tone, a job's `output` becomes a row marked as a job's output in the plain tone, with an output object that did not end its line (`eol` false) joined by the next output of the same voice, and a `notice` is dropped (session 358). The window draws each row's pieces as coloured runs from the router's tone names, painted from the light or dark palette of packages/router/src/transcript.ts TONES chosen by the tool window's background as StatusPictures chooses its pictures; a job's output is drawn in a fixed-width face as it came. It follows the newest line until the developer scrolls up and resumes when they scroll back to the end, rows can be selected and copied as text, and Start Session shows it once a session registers without taking the keyboard from the editor.

**Amended after acceptance:**

- 2026-11-18 — step 'following': its files: Visual Studio turns Ctrl+C in a tool window into its Edit.Copy command before WPF sees the key, so the pane must answer Edit.Copy with the control's copy for the keyboard path to work. (claude-code (anthropic, claude-opus-5-5))

### Session 353 — Stop, Continue, Close, Cancel and Restore from Visual Studio

**Releasable: no.**

Give a developer in Visual Studio the Work Explorer's Stop, Continue, Close, Cancel and Restore, with no terminal and no dialog words written in C#. One piece of code in the library (ActionAsk in Dabbler.VisualStudio.Core) reads what the router said an action needs -- its confirmation (title, detail, accept and keep words), its reason (prompt, placeholder, what a blank or dismissed box means), or nothing -- and returns the command to run, with `--reason <text>` in it, or nothing where the person dismissed what they were asked. The extension shows those words in one dialog class and runs the result: Stop runs the interrupt with its reason, Continue goes Start Session's road (SessionStarter), Close runs with a progress indication and on a refusal writes the gate rows to a new Dabbler Session pane of the Output window and says to read it, and Cancel and Restore each ask their confirmation and reason. Each outcome is shown in the router's words: an information bar on the Work Explorer window for success, a dialog for a refusal. The five ids join RunnableActions so the rows offer them.

**Amended after acceptance:**

- 2026-11-18 — step 'close': its files: Close is now runnable, so WorkExplorerTreeTests' hidden-action example must name actions session 354 builds instead (claude-code (anthropic, claude-opus-5-5))

### Session 354 — Rollback and the ways on from a stop, from Visual Studio

**Releasable: no.**

Give a developer in Visual Studio Rollback to Start of This Session and the ways on from a stop, beside the code. Rollback asks the router's dry run first and shows its facts as the confirmation's detail. The router prints that detail as a `detail` field of the dry run's JSON, built by the same `rollbackDetail` VS Code calls in-process, so C# does not write the rule a second time. Where a stop stands (the row also offers Report this stop), the dialog offers "Report, Then Roll Back" first, as VS Code's does. That choice writes the report with `--rolling-back`, then rolls back bound to the dry run's HEAD (`--as-of`), then opens the report in the editor. If no report could be written, the developer is asked once whether to roll back anyway. Check this stop asks its confirmation, runs `dabbler triage` under a progress indication, and shows the answer in the Dabbler Session pane. Review exception runs `session waive` with no reason, shows the card in the Dabbler Session pane, asks for a reason, and records the waiver with it. A blank or dismissed reason records nothing. Report this stop to Dabbler asks its confirmation, writes the report (`defect-report --json`), and opens it in the editor, saying where to send it if the router names an address. The extension sends nothing. Open Transcript at its Exceptions opens the committed page at its anchor in the browser, through the file opener that already handles that. The library holds the parts that decide: RollbackAsk (the question, its choices, the arguments with `--as-of`) and StopReport (the report's arguments and the file it says it wrote). Each part has its tests, and the five ids join RunnableActions.

### Session 355 — The Configuration window in Visual Studio

**Releasable: no.**

Give Visual Studio a dockable Dabbler Configuration tool window that shows the rows `dabbler view configuration --follow` prints, and lets a developer change them. The window follows the open solution's repository. Where no solution is open it follows this machine's defaults alone (no --repo-root). It shows Authoring AI, Reviewing AI and API Keys with their rows. Each row shows its label, and its description, which carries the value and the layer that decided it. The root's description and tooltip head the window, and the tooltip carries the model catalog's age. The window is drawn again whole each time the router prints. A row's context menu offers its actions, and activating a row runs its click. An action the router marks unavailable says why on the window and runs nothing. A setting action opens a picker dialog listing its pick's choices as the router gave them, each with its description and detail. A choice this machine cannot reach is marked with its reason. What the router withholds is listed disabled, with its reason. Choosing one runs the command that choice names. A pick with a `typed` member asks for the model id in a box and runs its argv with the id appended. Keep as Machine Default asks the router's confirmation and runs its command once accepted. After any change, the router's sentence, or its refusal, is shown in an information bar on the window. The library holds the parts that decide. The configuration document types live in Configuration.cs, and ConfiguredChoice reads through them. The window's view model is ConfigurationTree. ConfigurationAsk turns a pick into the dialog's list, gives a choice's or a typed id's arguments, and gives an action's arguments after its confirmation. Each part has its tests.

### Session 356 — The catalog, a key, and Start Session with Different Models, from Visual Studio

**Releasable: no.**

Give the Visual Studio extension the last three things a developer on a new machine needs before a first session. Update the Catalog: after its confirmation, the router's own `dabbler discovery refresh` runs and what it printed is shown in the Dabbler Session pane; where a transport this machine can reach has never been read, it runs once without being asked, as VS Code does. Store a Key: the router's `dabbler auth set <provider>` opens in a tab of the Dabbler window of Windows Terminal, which asks for the key itself, so the key never passes through Visual Studio or the extension. Start Session with Different Models: on a row offering Start Session, the engine, the authoring model, the reviewing vehicle and the two reviewers are asked in turn from the router's own choices, each list read again for the answers before it, and the start runs with them for that one session, writing none of them down. Two small router changes make this possible without the extension working any rule out for itself: `dabbler view configuration` says which transports are unread (VS Code reads the same fact off the projection), takes `--engine`, `--authoring-model` and `--reviewer-transport` as the reading's flag layer so a later list follows an earlier answer, and follows the credentials index so a stored key repaints the API Keys row.

**Amended after acceptance:**

- 2026-11-18 — step 'update-the-catalog': its files: Update the Catalog is the root row's action, and the window shows the root only as a header with no menu: the control needs a place for the root's actions, or the action is unreachable (claude-code (anthropic, claude-opus-5-5))
- 2026-11-18 — step 'store-a-key': its files: the Store a Key action id is named once, beside Update the Catalog's in ConfigurationAsk, where the extension and the tree both read it (claude-code (anthropic, claude-opus-5-5))

### Session 357 — Set up Dabbler in the solution that is open

**Releasable: no.**

Let a developer set Dabbler up in the solution open in Visual Studio. Where the open solution's git repository has no session plan (the router's Work Explorer document names no repository), the Work Explorer window's sentence carries a button, Set Up Dabbler in This Solution; where the solution is in no git repository the window says so and offers no button, because the router's bootstrap would `git init` it and initialising a repository is not the extension's. The button runs the router's own `dabbler bootstrap --project-dir <repository root>` under a wait dialog. What it printed -- the files it wrote and committed, and what it read the repository as (its posture and the suites it declares) -- is shown in the router's words in the Dabbler Session pane; a refusal or failure is shown in the router's words in a dialog. The window then follows the repository again, and session 1 is offered as VS Code offers it: Start Session 1 or Later, where Start Session 1 runs the Start Session action the router's Work Explorer document gives session 1, through the existing Start flow. That flow is where uncommitted changes are refused: bootstrap commits only the files it wrote, and `session start` refuses a tree with uncommitted changes with the router's sentence and its ways through, which the Start flow already shows as buttons. The library decides only which document yields the offer and which action is the first session's start; every sentence and every refusal is the router's.

### Session 358 — Visual Studio says when a session needs a person

**Releasable: no.**

Make Visual Studio say when a session needs a person. The library gains TerminalNotices, which reads each object `dabbler terminal --follow --json` prints and returns the notice it raises, if any. A `paused` or `instruction-overdue` notice object carries the router's own sentence as its message. A `session-closed` line raises a closed notice, but only for a session this following saw open first, so a close that happened long ago is not reported as news. Each notice gets a key: the repository, the session, and the stop and reason, or the instruction seq and its outstanding seconds. The key is written to a file of raised keys under the user's local application data, and a key already in that file raises nothing, whether it is read again or read by a new TerminalNotices after Visual Studio restarts. The extension gains a notice watcher. The package now loads in the background once a solution exists. The watcher follows the open solution's repository and keeps following a repository whose session is still open after the developer switches solutions, so its close still reaches them. Each notice becomes an information bar in Visual Studio's main window with the message and a Show in Work Explorer button. The button shows the Work Explorer and selects that session's row, through a new WorkExplorerTree.Reveal. The three windows take Visual Studio's light, dark and blue themes for selected rows, buttons and menus, as they already do for their text, backgrounds and the terminal's tones. Every row and action can be reached from the keyboard, including a row's actions through the context-menu key. Each window's command gets a canonical name a developer can bind a key to.

**Amended after acceptance:**

- 2026-11-18 — step 'keyboard': its files: The keyboard's row menu and the focus hand-over are the same for the Work Explorer and Configuration trees and the terminal list, so they live once in a small RowKeys helper rather than copied into each control (claude-code (anthropic, claude-opus-5-5))

### Session 359 — Before a session starts and after it ends, beside the IDE

**Releasable: no.**

Make working beside Visual Studio safer at both ends of a session. Before a start: Start Session (and Start Session with Different Models, and Continue Session, which run through the same starter) first asks Visual Studio whether any document has unsaved changes, whether the debugger is running and whether a build is in progress; where any is true it shows one dialog naming what it found, with Save All and Go On (offered only where there are unsaved documents), Go On Anyway and Not Now. The question and its words are decided in the Core library (StartCheck) so they are tested without Visual Studio; the extension only reads the IDE's state and saves when asked. It stops, closes and reloads nothing. After a close: a complete session's row in the Work Explorer offers Compare With Its Start, an extension-added menu item like Start Session with Different Models. It finds the session's first and last commits from the framework's own commit subjects for that session on the first-parent history (Session N:, Close session N of, Transcript for session N), lists the files changed between the first commit's parent and the last commit (git diff --name-status, renames followed), and opens Visual Studio's own comparison window (IVsDifferenceService) for the file chosen, with each side written from git to a scratch folder under TEMP and an empty side for an added or deleted file. Reading the range and the file list is Core's (SessionChanges), tested from git's printed output. Finally docs/uat/uat-visual-studio.md gains a section on what Visual Studio does when an engine edits files under an open solution, SDK-style and old-style projects both: the prompts that appear and the Tools > Options settings that quiet them, as read on this machine, with what could not be walked listed under What was not walked.

**Amended after acceptance:**

- 2026-11-18 — step 'compare': its files: The control only raises the menu item's event; WorkExplorerWindow runs it in the followed repository, as it does Start Session with Different Models (claude-code (anthropic, claude-opus-5-5))
- 2026-11-18 — step 'compare': its files: git's arguments are quoted by Router.Quote, made public, rather than by a second copy of the quoting rule (claude-code (anthropic, claude-opus-5-5))

### Session 360 — A session is walked in Visual Studio, on an old-style solution

**Releasable: no.**

Walk the Visual Studio extension the way a developer would, to decide whether it is published. The .vsix is built from this tree and installed into this machine's Visual Studio Community 2026 with VS Code closed, and the ContosoUniversity fork of the maintenance walk (C:\temp\s310-contosouniversity: ASP.NET MVC 5 on .NET Framework 4.8.1, old-format projects) is opened in it. One session in that checkout -- a small page with its test -- is set up, configured (engine and models), started, watched and taken to its close from Visual Studio, with the solution open throughout; every time the walk had to leave Visual Studio other than to talk to the engine, every prompt Visual Studio raised and every lock is recorded. A second session there carries a step that must fail its check, and its stop is read, checked, and waived or rolled back from Visual Studio. What only a person at the screen can do is asked of the operator and recorded as they report it; what can be driven is driven with UI Automation and DTE as session 359's probe was. docs/uat/uat-visual-studio.md records each finding with its disposition -- fixed here, planned as a session before 362, or a limit the guide states -- states that Visual Studio 2022 was not walked on this machine and is claimed only once walked, says what to ask two developers to do on their own machines, and ends with one line: publish or do not. Anything the walk shows stopping a developer that is small to fix is fixed here in tools/dabbler-visual-studio/ or packages/router/src/, with its test in the file named after what it changed; the step that meets it amends its files on the record.

**Amended after acceptance:**

- 2026-11-18 — step 'machine': its files: The walk found the installed extension cannot run its router (Cannot find module 'yaml'); the .vsix now carries the VS Code extension's self-contained copy, and CI builds it first. (claude-code (anthropic, claude-opus-5-5))
- 2026-11-18 — step 'machine': its checks: The router-bundle fix gets its proof: the .vsix's router folder, copied outside the repository, runs dabbler version. (claude-code (anthropic, claude-opus-5-5))
- 2026-11-18 — step 'whole-session': its files: The walk found every Work Explorer and Configuration row named by its class to UI Automation; both node types now give their label and description, tested. (claude-code (anthropic, claude-opus-5-5))
- 2026-11-18 — step 'whole-session': its checks: The accessibility fix is proven by the library's tests. (claude-code (anthropic, claude-opus-5-5))
- 2026-11-18 — step 'a-stop': its files: The walk found a rollback's result said as raw JSON in the Work Explorer; RollbackAsk.Done now says it in words, tested. (claude-code (anthropic, claude-opus-5-5))
- 2026-11-18 — step 'a-stop': its checks: The rollback wording fix is proven by the library's tests. (claude-code (anthropic, claude-opus-5-5))
- 2026-11-18 — step 'findings': its files: Findings 5-7 need a session of their own before the release: session 361 is inserted into the plan and 361-364 renumbered to 362-365. (claude-code (anthropic, claude-opus-5-5))

### Session 361 — The Work Explorer offers only what its verbs take, and a stop's bar goes with the stop

**Releasable: no.**

Fix the three things session 360's walk in Visual Studio found at a stop. The progress projection says whether the standing stop is one `session waive` accepts, as a `stopWaivable` member present beside `stopActor`. It reads `WAIVABLE_STOP_KINDS`, which moves from session.ts into driver.ts beside `renderStop`, because progress.ts already imports driver.ts and session.ts imports progress.ts. The schema and the generated type gain the member, and the session row offers Review exception only where it says true. The row of the session in flight offers Continue Session, the same start the repository row's Start Session runs, wherever no stop stands, as well as on a wait for funds. In the Visual Studio library, TerminalNotices raises a moved-on notice for a paused session when the stream says it resumed, closed, or moved to another session, which is what a rollback produces. NoticeWatcher keeps each paused bar it shows and closes it on that notice.

### Session 362 — The Visual Studio extension is documented and made ready to publish

**Releasable: no.**

Session 360's page ends in Publish, so this session makes the Visual Studio extension ready to publish as 3.37.0 in session 363. It writes one guide page, docs/guide/visual-studio.md, linked from the guide's index. The page covers what to install (Node, an engine CLI, Windows Terminal, the extension), the three windows, starting a session, answering a stop and working beside an open solution, all taken from sessions 359 and 360, and it says plainly that there is no terminal inside Visual Studio and no new-project set-up. It writes the Visual Studio Marketplace listing for a .NET developer: a README.md overview and a publishManifest.json for Microsoft's VsixPublisher beside the extension, with the vsixmanifest's display name, description, tags and icon. The listing claims Visual Studio 2026, the only version walked, and says 2022 has not been walked yet. stamp-version.ts learns the vsixmanifest's Identity version, so `npm run stamp:version` writes it and `npm run check:version` fails when it is stale, and a test proves the failure. A new tag-driven workflow, .github/workflows/publish-visual-studio.yml, builds the .vsix on a Windows runner on the same vsix-v* tag the VS Code extension's workflow fires on. RC tags only build. On a final tag it publishes with VsixPublisher behind the same green-Test gate and the `marketplace` environment's approval, reusing the existing DarndestDabbler publisher and its VSCE_PAT Marketplace-publish token, and its header says exactly what the operator must confirm or create before session 363. dabbler.yaml's `packaging` comment names both workflows. AGENTS.md says in two lines that C# lives only in tools/dabbler-visual-studio/ and that it renders and never decides. version.json goes to 3.37.0, stamped into every manifest, and the changelog's 3.37.0 section says what a developer in Visual Studio now has.

### Session 363 — Release 3.37.0 (release: 3.37.0)

**Releasable: yes.**

Release 3.37.0: the framework packs and publishes what is on the trunk.

### Session 364 — Microsoft's own models can author and review

**Releasable: no.**

Make Microsoft's own models on a Copilot seat choosable. An id that begins `mai` is placed as the vendor `microsoft` by the seat's id-prefix table in transports/copilot.ts, and `microsoft` joins the vendors a seat may front, so after a free `dabbler discovery refresh` mai-code-1.1-flash, mai-code-2-flash and mai-code-2 are recorded with that vendor, offered for the author and both reviewers on the seat, and held to the cross-vendor rule like any other model. Where a catalog read by an older router still lists a model with no vendor, every refusal a person meets for choosing it (identity at Start, the start's held-selection check, and the route's not-listed refusal) says the catalog lists the model and names no vendor for it, and that `dabbler discovery refresh` reads it again for nothing, instead of saying it is not listed; nothing guesses a vendor at start. The `--provider` help of `session start` and `session next` names four vendors; docs/schema-reference.md, docs/model-and-pricing-sources.md and the guide say `microsoft` is reached through the seat only, with no key and no direct endpoint. version.json goes to 3.38.0, stamped into every manifest, and the changelog's 3.38.0 section says what a person with a Copilot seat can now choose.

### Session 365 — Release 3.38.0 (release: 3.38.0)

**Releasable: yes.**

Release 3.38.0: the framework packs and publishes what is on the trunk.

### Session 366 — A Word document is written as a document, and its text is reviewed

**Releasable: no.**

Make a session whose product is a Word document (or another office file) produce a good one and have its text reviewed. The planning instruction in drive.ts gains, beside its sentence about generators, what a document step is: the author writes the .docx/.pptx/.xlsx/.pdf directly with the best document tooling it has, opens or renders it and reads it before reporting, and its check proves the file is there and opens as the archive it is -- with a generator script only where the plan asks for one; the check it names is confirmed on this host and in a Linux container before the text names it (tar -tf is the candidate). The operator's over-engineering sentence stays word for word in both the planning instruction and the verification template, and each gains one sentence after it: simplicity is asked of how a thing is built, not of what the person who uses it sees or reads, so the finish of an interface or a document is part of what was asked for, while machinery nobody asked for is still over-engineering. facts.ts reads a .docx with what Node ships (zip central directory + zlib inflateRaw, then word/document.xml) into text -- one paragraph to a line, headings marked with their level, table cells in reading order -- and the reviewer's evidence carries that text for every .docx the session created or changed (tracked or not) in round 1, and in a later round's fix delta wherever the file changed since the round before; text over the existing 64 KB inline cap, or a file that is not a readable Word document, is listed with its reason and the round goes on. The verification template says such a block is the document's content and not its appearance, to be held to the plan, with layout left to a person. The managed body's rule about writing files names the binary-document exception, AGENTS.md is refreshed from it, driving-a-session.md and the guide's verification page say in one paragraph what a session does with a Word document, and version.json goes to 3.39.0, stamped, with a changelog entry.

### Session 367 — Release 3.39.0 (release: 3.39.0)

**Releasable: yes.**

Release 3.39.0: the framework packs and publishes what is on the trunk.

### Session 368 — An engine pane in Visual Studio takes the keys

**Releasable: no.**

Prove that Claude Code and the Copilot CLI can be typed to inside a Visual Studio pane as they are in Windows Terminal. The Visual Studio extension gains one Dabbler Engine tool window that opens as a tab in the editor area (VsDockStyle.MDI) and holds a WebView2 control. The control shows xterm.js and its fit addon, which are shipped in the package from the workspace's node_modules and loaded from nowhere else, and its WebView2 data folder is Dabbler's own under %LOCALAPPDATA%\Dabbler. A new command, Tools > Dabbler: Open Engine Here, reads this repository's configured engine and model, asks `dabbler session launch --for consult` for the launch line, and runs it through ConPTY inside Visual Studio's process. The PATH and environment are the ones the Windows Terminal tab is given, and the engine is joined to the pane: bytes go both ways and the pane's size goes to the engine on every resize, never a size of zero. While the terminal has focus it keeps Esc, Shift+Tab, the arrows, Enter with its modifiers, Ctrl+C and Ctrl+V. Ctrl+C copies a selection and otherwise interrupts, pasted text goes in as text, and Ctrl+Tab and Visual Studio's window keys still leave the pane. What is kept and what a size becomes is decided in the library, in TerminalKeys and TerminalSize, with their tests. The terminal takes Visual Studio's light, dark and blue themes, follows a change of them, and has its own font and size. docs/uat/uat-visual-studio-engine-pane.md records which WebView2 assembly Visual Studio loads and the walk in Visual Studio 2026 with both engines beside Windows Terminal, and it ends with one line: go, or what failed and where.

**Amended after acceptance:**

- 2026-11-19 — step 'engine': its files: Opening the root solution in Visual Studio for the smoke run wrote .vs/, which nothing ignored; .gitignore now ignores Visual Studio's per-user state (claude-code (anthropic, claude-opus-5-5))
- 2026-11-19 — step 'walk': its files: The walk showed Shift+Enter sent the prompt in the pane where Windows Terminal makes a new line; the fix is in engine.js, a file the engine step named, which now sends Shift+Enter as Alt+Enter. (claude-code (anthropic, claude-opus-5-5))

### Session 369 — An engine outlives Visual Studio

**Releasable: no.**

Move the engine out of Visual Studio's process so that it outlives Visual Studio. A new project, tools/dabbler-visual-studio/Dabbler.EngineHost (a net472 Windows program with no window, listed in dabbler-visual-studio.slnx and shipped in the .vsix under host/), takes the launch line the extension gives it, starts the engine through ConPTY (PseudoConsole.cs moves into it from the extension, which no longer runs an engine in its own process), and keeps it running with no pane attached. It starts itself again so that it is no child of Visual Studio's and in no job of Visual Studio's, and it runs from a copy under %LOCALAPPDATA%\Dabbler\host so an update of the extension never meets a file a running engine holds. One host per engine, and it decides nothing. While it runs it writes a record under %LOCALAPPDATA%\Dabbler\engines naming its repository folder, title, process and pipe, and removes it when it ends. The Dabbler Engine pane talks to it over a named pipe only the same Windows user can open, in newline-delimited JSON messages defined in the library (EngineMessages.cs): attach, attached, refused, output, input, size, exited and end. One pane types to an engine at a time (EngineSeat.cs); a second is refused and says so. A pane that attaches to a running engine shows its screen as it is now, a full-screen prompt included, and takes typing at once; the session finds which way does that for both engines (replaying kept output, a redraw forced by a resize, or both) and the page says which. The host ends when its engine does. Closing a pane detaches and ends nothing, and says so the first time. Tools > Dabbler: End Engine ends the engine of the pane in front. A host whose engine has printed nothing and had no pane for 24 hours ends its engine and itself. On opening a solution the extension finds the engines still running for that repository and offers each one's pane again in an information bar, and the Dabbler Engine window becomes multi-instance so each has its own. docs/uat/uat-visual-studio-engine-pane.md gains the walk: an engine mid-answer with Visual Studio closed and reopened, the same with Visual Studio killed from Task Manager, and two Visual Studio windows on two solutions with one closed; it ends with Go, or Not go and where it failed.

**Amended after acceptance:**

- 2026-11-19 — step 'attach': its files: The host step linked the moved PseudoConsole.cs into the extension so it still built; once the pane attaches to the host, that link and its Using come out of the extension's project. (claude-code (anthropic, claude-opus-5-5))

### Session 370 — Start Session opens the engine inside Visual Studio

**Releasable: no.**

Every engine the Visual Studio extension starts -- Start Session, Continue Session, a consult and a Mechanic -- opens as an Engine tab of its own in the editor area, through the engine host of session 369, unless a new Tools > Options > Dabbler > Engine option says Windows Terminal (a new install says Visual Studio). The host is told which session an engine is for and keeps it in its record, so an engine already running for that session is attached to rather than started again; a failure of the pane or the host before an engine exists is said in one sentence and the engine opens in Windows Terminal instead. Continue Session on a session whose engine is running brings its tab forward and starts nothing; a session-closed notice ends that session's engine and closes its tab; closing Visual Studio with an engine attached says, once, that the session carries on and its tab is offered when the solution opens again. Open Engine Here, the proving command, is removed. The decisions -- where an engine opens, which running engine is a session's, which tab a closed session closes -- live in one small Core class with its tests; the Visual Studio side only wires them.

**Amended after acceptance:**

- 2026-11-19 — step 'tabs': its files: Set Up Dabbler's first start and Start Session with Different Models also start a session's engine, so they must pass the row's session as Start Session does (claude-code (anthropic, claude-opus-5-5))

### Session 371 — A Dabbler layout, and the way back

**Releasable: no.**

Give the Visual Studio extension one Dabbler Layout command, and the same command back. Step 1 tries on this machine's Visual Studio 2026, through its DTE, whether EnvDTE.WindowConfigurations records an arrangement and puts it back (and whether doing so writes into Window > Apply Window Layout's list), and which call docks a tool window on the right, and writes what was found into the walk's page. Dabbler Layout -- Tools > Dabbler: Layout, a key, and a button on a new Work Explorer toolbar -- shows the Work Explorer beside the Solution Explorer, brings the session's engine tab forward in the middle, and docks the Dabbler Terminal on the right (its registration moves there too, for a profile that has never shown it). The command's second use goes back: to the recorded arrangement where step 1 found one can be recorded without touching the saved-layouts list, and otherwise by hiding only the Dabbler windows the layout brought up and bringing the code forward, moving no window that is not Dabbler's; the engine keeps running either way. Whether a use applies or goes back, and what going back undoes, is one small Core class, DabblerLayout, with its tests. Start Session opens the engine's tab and moves nothing else -- the Dabbler Terminal is no longer shown at a start -- unless a new Tools > Options > Dabbler option, off in a new install, says to apply the layout when a session starts; nothing listens for the debugger. The Visual Studio guide page, the listing and the walk's page say what a developer now has, and version.json goes to 3.40.0, stamped, with a changelog entry.

**Amended after acceptance:**

- 2026-11-19 — step 'layout': its files: Step 1 found no call re-docks a window a profile has already placed; only the registration places it, so the Dabbler Terminal takes a new window identity (its Guid, in TerminalWindow.cs) for the right-hand registration to reach profiles that put it under Output (claude-code (anthropic, claude-opus-5-5))

### Session 372 — A session closed at the cap can be reviewed again

**Releasable: no.**

Give a release refused over a closed session's REMEDIATED_AT_CAP verdict a forward exit. `dabbler verify reopen --session-number N --reason "<why>"` -- a person's verb, refused to an engine with the persons-verb sentence the other person's verbs use -- accepts only a session that is complete with the verdict REMEDIATED_AT_CAP while no session is in flight, and refuses every other case in one sentence naming the verdict (or status) it found. It buys exactly one round by the Primary Reviewer, dispatched through the existing `dispatchVerification` with N's authoring provider excluded, whose evidence is the diff from N's startCommit to HEAD restricted to the paths N's own `Session N: ` commit touched, N's section of session-plan.md as it reads now, and the findings N's last round left unreviewed. The grant and the round are appended to N's own ledger after its existing rows, changing none of them. A round with no blocking finding sets N's verdict to VERIFIED in sessions.json through one writer in writers.ts, which refuses any verdict but REMEDIATED_AT_CAP to change, and the router commits and pushes that file the way the close does; a blocking round changes no verdict, and nothing accepts a verdict from the caller. The release start's refusal (`judgeReleasePreflight`) names each unverified session with its verdict and the step-1 command whole and ready to paste, and, where that session's last closed review left blocking findings, names them and says to plan a session that fixes them and then review the session again; the old "Plan a session that fixes and verifies it" sentence goes. docs/driving-a-session.md gains this stop and its exit beside the cap terminal, and the changelog's 3.40.0 section says a release refused over an unreviewed session now has a way on.

### Session 373 — A fix made at the cap is reviewed before the session closes

**Releasable: no.**

Make a fix landed at the verification cap get its review before the session closes. When the cap is reached over undisputed blocking findings and the tree has moved since that round, `dabbler verify` opens one round past the cap (phase `cap-review`) over the fix instead of writing a `remediated_at_cap` terminal: no report or flag asks for it, it sends nothing back, a clean one stamps the session VERIFIED and the driver carries on to the run of record and the close, and an unmoved tree stays UNRESOLVED as today. The cited-path heuristic that let unreviewed work land (`unremediatedFindings`) goes with the writer it served. A `cap-review` round that still blocks is a new no-round reason, `cap-reviewed`, and a stop for the person (code `cap-reviewed`) that names what the reviewer still holds and three ways on with their costs: the Auxiliary Reviewer judges the findings (record a dispute per finding, then `dabbler verify adjudicate`), the person buys rounds (`dabbler verify reopen`, which now accepts this state), or the session closes as it is (`dabbler session waive`), with the stop saying in so many words that no release can include it until it is reviewed again by `dabbler verify reopen --session-number N`, which now also accepts a session closed ISSUES_FOUND whose last row is a reviewer's round, never an adjudication. Where the fix answers a finding by changing `session-plan.md` and no other path the findings cited, the cap-review round is shown the session's section as it read when the finding was made, as it reads now, and the decisions and amendments recorded since, and is asked whether the amendment answers the finding. An ending at the cap that no reviewer read (a `remediated_at_cap` row already on a record) is never called passed: it reads "ended at the cap, unreviewed" in the run's events, the Dabbler Terminal, `dabbler status` and the transcript, and a close that takes it says once that a release will refuse the session and names the command of session 372. `docs/driving-a-session.md` and the changelog describe the cap as it now is.

**Amended after acceptance:**

- 2026-11-20 — step 'cap-review-round': its files: The rounds ledger schema admits only the phases full and fix-delta, so the round past the cap cannot be recorded until its phase cap-review is added to rounds.schema.json and the generated type is regenerated. (claude-code (anthropic, claude-opus-5-5))
- 2026-11-20 — step 'cap-reviewed-ways-reach': its files: closedSessionReview in rounds.ts tells the reviewer the cap left the fix unreviewed; for a session closed ISSUES_FOUND after the round past the cap that is false, so its task text must say the findings stand. (claude-code (anthropic, claude-opus-5-5))
- 2026-11-20 — step 'cap-reviewed-ways-reach': its files: Rounds bought at the cap-reviewed stop must send that round's findings back to the author before the next round opens; without it the driver re-runs verify over an unchanged tree. That routing is in drive.ts's verify phase. (claude-code (anthropic, claude-opus-5-5))
- 2026-11-20 — step 'unreviewed-words': its files: gates.test.ts asserts the verification_clean row's old words for a remediated_at_cap row, which this step replaces with ended at the cap, unreviewed. (claude-code (anthropic, claude-opus-5-5))
- 2026-11-20 — step 'pages': its files: docs/guide/verification.md's 'At the cap' and the two READMEs' review row say the final fix at the cap lands marked unreviewed, which this session ends; left as they are they describe behaviour the router no longer has. (claude-code (anthropic, claude-opus-5-5))

### Session 374 — A session that ends also ends its engine whose tab was closed

**Releasable: no.**

When a session ends, the Visual Studio extension ends every engine the host is running for that session of that repository, whether a tab holds it or not, and no engine of another session or another repository. The library decides which of the host's records a closing session ends -- a new EngineOpening.Ends beside EngineOpening.Closes, with its test in EngineOpeningTests -- and EngineHost gains End(record), which attaches to the record's pipe and sends End. DabblerPackage.EndSessionEngines keeps closing the tabs that hold the session's engine, and then, off the UI thread, ends each record Ends names that no closing tab held. Session 370's Step 3 in the session plan says, in one sentence approved by the operator on 2026-11-20, that 'a session never has two' is about the engines the host runs and that an engine opened in Windows Terminal is outside it. The 3.40.0 changelog entry says in a sentence that a closing session ends its engine even when its tab was closed.

### Session 375 — A person may review the work, and the record says a person did

**Releasable: no.**

Make a person a legitimate reviewer, with a verdict of its own. A new closed-vocabulary verdict, REVIEWED_BY_PERSON (headline "reviewed by a person"), and a new terminal rounds-ledger row type, person_review, carrying who (git user.name, refused where it is unset), why, and the tree reviewed. A new person's verb, `dabbler verify person-review [--session-number N] [--reason TEXT]`, refused to an engine as `session waive` is: without --reason it prints what a reviewer would be shown (the session's section of the plan, what the session changed as a diffstat with the git command that shows the whole diff, and every round's findings with the author's disposition of each) and changes nothing; with --reason it records the row. It works at a verification stop of the session in flight (the driver then moves on to the run of record as it does past any settled terminal), and on a closed session that ended at the cap unverified (the same sessions `verify reopen --session-number` reaches), where it writes the closed session's verdict and commits and pushes the state file as that verb does. The close's verification gate, the release start and the publish hold accept REVIEWED_BY_PERSON as they accept VERIFIED; `dabbler status`, the Work Explorer, the transcript and the Dabbler Terminal show it as reviewed by a person and name the person. Every verification stop whose ways on cost a model call or leave the session out of every release offers the person's review as a way on, saying what it costs: the person's time and their name on the record. `docs/driving-a-session.md` and the changelog say so.

**Amended after acceptance:**

- 2026-11-20 — step 'person-review-verb': its files: the review card says how each finding was answered with the transcript's findingResponse, exported rather than restated (claude-code (anthropic, claude-opus-5-5))

### Session 376 — Release 3.40.0 (release: 3.40.0)

**Releasable: yes.**

Release 3.40.0: the framework packs and publishes what is on the trunk.

### Session 377 — A session that closes while Visual Studio is not running ends its engine

**Releasable: no.**

Make the engine host end its own session's engine when that session closes while no Visual Studio holds it. Today only the extension's notice watcher ends a closed session's engine, so a session that closes after Visual Studio was closed leaves its engine running until the host's 24-hour idle limit. The host already knows its repository folder and its session; for a session's engine (never a consult's or a Mechanic's), Visual Studio passes the host the router bundle it carries, and the host follows `dabbler terminal --follow --json` in its folder exactly as the extension's notice watcher does, reading each line through the existing TerminalNotices (given no raised-notices file, since a host's following is one lifetime). One new decision in the Visual Studio library, EngineOpening.HostEnds, says whether a notice ends the host's engine: a session-closed notice for the host's own session of the host's own repository, by the same rule Closes already applies to a tab. When it does and no pane holds the host's seat, the host ends its engine as an End message does; when a pane holds it, Visual Studio is running and its tab ends and closes as it does today. The changelog's Unreleased section says it in a sentence.

### Session 378 — A disputed finding can be judged before the cap, when the author asks and a person agrees

**Releasable: no.**

Let the author ask, when it rejects a blocking finding, for that dispute to be judged now rather than at the round cap, and let a person agree or decline. The author's disposition entry gains an optional `judge` flag, allowed only on a `reject` of a blocking finding (a request on a minor finding is refused), and the dispute row it writes records that judgment was requested. Judgments live in a new append-only ledger, `judgments.jsonl` (one row per finding: UPHELD, OVERRULED or DECLINED, who judged and why), so a judgment is not a round and never counts toward the cap. After an answer that asks for judgment the driver stops with a new `judgment-requested` stop that names each finding, the reviewer's words and the author's grounds, and offers three ways on, each the person's: `dabbler verify adjudicate`, which before the cap now judges just the requested findings through the Auxiliary Reviewer instead of refusing; `dabbler verify judge --uphold|--overrule <F> --reason`, the person's own judgment with their git name on the row; and `dabbler verify judge --decline`, which carries on as today. Both judging verbs are refused to an engine. An upheld finding goes back to the author as a fix it may not dispute again; an overruled one is shown to every later round as settled and not to be raised again; when every blocking finding of the round is overruled and no fix is owed, the session is VERIFIED through the same terminal adjudication row the cap writes. `docs/driving-a-session.md` and the changelog say when the author may ask, what the person sees, and what each judgment does.

**Amended after acceptance:**

- 2026-11-29 — step 'judge-before-cap': its files: A person's judgment that overrules every finding writes the terminal adjudication row, and the rounds schema requires a reviewer model on one; it must accept the person named in reviewed_by instead (claude-code (anthropic, claude-opus-5-5))
- 2026-11-29 — step 'judgment-stop': its files: A stop's code is an enum in driver-run.schema.json, so the judgment-requested stop is added there and its generated type follows (claude-code (anthropic, claude-opus-5-5))

### Session 379 — A release stamps its own version

**Releasable: no.**

Make a release session stamp its own version. packaging.ts gains the stamp: given a release version newer than the one version.json declares, it writes the version into version.json (keeping its other members), runs the repository's own stamp command where `packaging.stamp.argv` declares one (this repository declares `npm run stamp:version`), gives the changelog's `## [Unreleased]` entries a `## [<version>] -- <date>` heading beneath it (the file `packaging.stamp.changelog` names, else CHANGELOG.md at the root where one exists), and commits exactly that as `Stamp <version>` and pushes it; a version.json that already says the version stamps nothing. The release preflight in session.ts no longer refuses a version.json that is older than the heading: it judges the cheap questions first, then stamps, re-reads the facts, and only then rehearses the pack, so the whole suites and the publish run on the stamped tree and the release still changes nothing after its declaration. A heading whose version is not newer than version.json is still refused, now saying to change the heading. The `stamp` key is added to the packaging block's schema and generated types, and dabbler.yaml declares it for this repository. Tests: the stamp is made, committed before the suites, pushed, and the release goes on to publish; started again after the stamp it stamps nothing; a heading not newer than version.json is refused. Then, by hand one last time because session 380 runs the installed 3.40.0, version.json goes to 3.41.0, `npm run stamp:version` is run, and the changelog's Unreleased entries get the 3.41.0 heading, with a sentence saying a release now stamps its own version. docs/driving-a-session.md and docs/schema-reference.md say the release stamps the version and name the `stamp` key.

**Amended after acceptance:**

- 2026-11-29 — step 'preflight-stamps': its files: The installed 3.40.0 router that runs this session and session 380 refuses a packaging.stamp key in dabbler.yaml (packaging: must NOT have additional properties), so the stamp command and changelog are declared in version.json instead, which 3.40.0 reads only for its version; the schema key step 1 added is taken back out. (claude-code (anthropic, claude-opus-5-5))

### Session 380 — Release 3.41.0 (release: 3.41.0)

**Releasable: yes.**

Release 3.41.0: the framework packs and publishes what is on the trunk.

### Session 381 — Only the person's session plan says what a session will not do

**Releasable: no.**

Stop asking the author for non-goals. The work plan becomes its task and its steps: the plan ask no longer names `non_goals`, the acceptance rule that refuses a plan without one (`judgeWorkPlanNonGoals`, rule `plan-non-goals`) is removed, and a step's ask no longer ends with the list. `session plan amend --drop-non-goal` is removed with `dropNonGoal` and the session-level option behind it, so the command refuses it as an argument it does not have. The reviewer is shown the session's section of the session plan and the work plan's task only; the verification template's two non-goal rules become rules about the person's plan: work the section's **Non-goals** paragraph covers is blocking, work the section requires and the work lacks is blocking whatever the task paragraph says, and work beyond the task that no non-goal in the section names stays a nit. The schema keeps `non_goals` and `dropped_non_goals` as members a recorded plan may carry, read as recorded, so an older plan is still read and its transcript still renders. `docs/driving-a-session.md`, the guide pages that mention non-goals and the changelog say the session plan is where a session's non-goals are written and approved.

**Amended after acceptance:**

- 2026-11-30 — step 'remove-drop-non-goal': its checks: The parser takes any --flag value pair, so the removed flag is refused through RETIRED_FLAGS, which names it; the check now looks for the drop's code and help line rather than the flag's name (claude-code (anthropic, claude-opus-5-5))

### Session 382 — The reviewer answers last round's question, and a person's judgment changes a plan

**Releasable: no.**

Change two things a verification round is told, and one sentence the author reads. Where the session's section of the session plan changed during the session, `specExcerpt` in `packages/router/src/verify/prompts.ts` stops telling the reviewer that a contract change is the contract control's to read; it says that a change removing or weakening what the section asked for at the start is reported as a finding, that a person's judgment on that finding -- given with `dabbler verify judge` or at an adjudication a person called -- is what settles it, and that the finding's acceptance criterion asks for that judgment or for the work and for nothing that does not exist. `dispositionAsk` in `packages/router/src/drive.ts` adds that a finding about a plan change a person approved is answered by rejecting it with `"judge": true`. The prior-findings block a fix round reads replaces 'if it persists, RE-RAISE it' with: for each blocking finding of the round before, answer whether the acceptance criterion written then now passes; where it passes the finding is resolved; a harder case of the same thing is a new finding with its own violation, impact and evidence, blocking only if it clears the "so what?" test by itself, and a defect the first criterion was too weak to reach may be raised that way though it is older than the fix. The verification template's acceptance-criterion line says the same in a sentence. What a round is told about a maintained repository's build files (`contractBlock`) is unchanged. `docs/driving-a-session.md`, `docs/guide/verification.md` and the changelog say what closes a finding and how a plan changed mid-session is settled.

### Session 383 — Release 3.42.0 (release: 3.42.0)

**Releasable: yes.**

Release 3.42.0: the framework packs and publishes what is on the trunk.

### Session 384 — The Visual Studio extension's tags are accepted, and a release asks whether it was published

**Releasable: no.**

Make the Visual Studio extension publishable and make a release session find out whether it was. The manifest's `<Tags>` are written semicolon-separated, the separator Microsoft's VSIX 2.0 schema reference names (checked against that reference, not guessed), each tag 50 characters or fewer, and `npm run check:version` also fails on a manifest tag longer than 50 characters. `version.json` names what this repository's release is served as -- `darndestdabbler.dabbler-ai-orchestration` and `DarndestDabbler.dabbler-ai-orchestration-visual-studio`, each with the workflow that publishes it -- and the identity hard-coded in `release.ts` is removed; `dabbler release --verify-install` asks the Marketplace about each identity named and says, for each, whether the version is served. A tag release whose repository names identities asks the Marketplace for each, for a bounded time, before its `published` row is written; where the time runs out the row is a refusal naming each identity not served, and the release session stops on a new waivable stop whose ways on are `dabbler session next` (asks again) and `dabbler session waive --reason` (a person's, closing the release with the record naming what was not served). A repository that names no identity is published by its tag, as today. `docs/driving-a-session.md`, the workflow's comments and the changelog say so.

**Amended after acceptance:**

- 2026-12-03 — step 'packaging-asks-before-published': its files: A refused row that names the identities not served needs an 'unserved' property in the packaging record's schema, which forbids properties it does not name. (claude-code (anthropic, claude-opus-5-5))
- 2026-12-03 — step 'unserved-stop-and-waiver': its files: A new stop kind must be named in the closed stop-kind enums of driver-run and session-exception schemas (and the projection's description) and in their generated types, or a stop of that kind and its waiver cannot be written. (claude-code (anthropic, claude-opus-5-5))
- 2026-12-03 — step 'unserved-stop-and-waiver': its files: Regenerating the types also writes generated/packaging.ts, which the previous step's new 'unserved' property in packaging.schema.json left stale (npm run check:types would fail). (claude-code (anthropic, claude-opus-5-5))
- 2026-12-03 — step 'unserved-stop-and-waiver': its files: driver.test.ts lists the waivable stop kinds by hand and every stop's ways on; the new waivable kind must be named there or the test fails. (claude-code (anthropic, claude-opus-5-5))

### Session 385 — Release 3.42.1 (release: 3.42.1)

**Releasable: yes.**

Release 3.42.1: the framework packs and publishes what is on the trunk.

### Session 386 — The Visual Studio extension names its publisher as the Marketplace does

**Releasable: no.**

Make the Visual Studio extension's manifest name its publisher the way the Marketplace does, so the next publish is not refused with VsixPub0029. The manifest's Identity carries Publisher="DarndestDabbler", the publisher's ID; the Marketplace holds that attribute to the publisher's display name, "Darndest Dabbler". The attribute becomes the display name; publishManifest.json keeps "publisher": "DarndestDabbler", the ID the item's Marketplace name is made from, and the Identity's Id is unchanged because Visual Studio knows an installed extension by it. The publish workflow's comments then say which of the two names goes where, and the changelog says in a sentence why 3.42.1 did not publish the Visual Studio extension. The Visual Studio guide is left as it is: it tells a person to install from the Marketplace, which is what session 387's publish makes true, and does not claim the extension is there now.

### Session 387 — Release 3.42.2 (release: 3.42.2)

**Releasable: yes.**

Release 3.42.2: the framework packs and publishes what is on the trunk.

### Session 388 — A planning session in a new Visual Studio repository is asked for nothing it is forbidden to do

**Releasable: no.**

Fix GitHub issue 15: a new Visual Studio repository holding only an empty solution (<Solution />) was read as a repository that builds .NET code, so session 1's plan was told to declare a suite its own session-plan section forbids, and the close's suite row would refuse it otherwise. First reproduce it in a scratch repository outside this one and record what was measured, including what `dotnet test` does on an empty solution. Then one rule changes in detect.ts: a solution file counts as .NET code only where it lists a project (a .csproj or .fsproj beside it still counts), so the plan's suite sentence, the close's suite row and the set-up posture all read an empty solution as a repository of documents, and a solution that lists a project is read as today. `.vs/` joins the ignore rules written for a .NET repository, and the plan's suite sentence and the bootstrap pages say that a suite covering the whole repository is `expensive: true`. The Visual Studio extension ships a POSIX `dabbler` launcher beside its `dabbler.cmd`, so the pre-commit guard a git hook's shell runs finds the router. The guide, driving-a-session and the CHANGELOG say what changed; 389 releases it as 3.42.3.

**Amended after acceptance:**

- 2026-12-09 — step 'empty-solution-is-not-code': its files: Two bootstrap.test.ts fixtures seeded an empty solution (or an unread one) as .NET code; they now seed a solution that lists a project, which is what they meant (claude-code (anthropic, claude-opus-5-5))
- 2026-12-09 — step 'pages': its files: Step 3's .vs/ rule is written only before a step's checks in a repository that already has a project, so the reporter's case -- an empty solution whose .vs/ dirtied the tree at the declaration -- was not covered; set-up's own .gitignore block, written before session 1, adds .vs/ where the root holds a solution file, so the pages can say the tree stays clean (claude-code (anthropic, claude-opus-5-5))

### Session 389 — Release 3.42.3 (release: 3.42.3)

**Releasable: yes.**

Release 3.42.3: the framework packs and publishes what is on the trunk.

### Session 390 — Dabbler Layout shows the Configuration window, and it stays in view

**Releasable: no.**

Dabbler Layout shows the Dabbler Configuration window with the Work Explorer, the session's engine and the Dabbler Terminal, all in view at once. The Configuration window takes a new identity (a new Guid, as the Dabbler Terminal did in session 371, since no public call moves a window a profile has already placed) and a registration that docks it under the Work Explorer's group on the right, above the Dabbler Terminal, as VS Code's Configuration section sits under its tree. DabblerLayout in Core names the windows the layout shows, the Configuration window among them, in the order they are shown, and DabblerLayoutCommand shows each of them before bringing the engine's tab to the front, at a start as from the command; the way back is unchanged and puts the developer's windows back exactly. Section 10 of the walk page is walked again on Visual Studio 2026 with the Configuration window: the four windows in view together, the Configuration window showing the repository's rows, and the way back restoring the recorded arrangement; if three windows in one column leave any too small to read at 1080 lines, the left edge is tried and the page says which was kept and why. The guide's layout section and the changelog's Unreleased entry say it.

**Amended after acceptance:**

- 2026-12-09 — step 'walk-and-pages': its files and checks: The walk found the one-column placement too short at 1080 lines to show any Configuration row (169 px), so per the session plan the left edge was tried and kept; the registration, identity and the comments naming the place move with it, so the step builds and tests them (claude-code (anthropic, claude-opus-5-5))

### Session 391 — A new repository is walked in Visual Studio, from Set Up to a closed skeleton

**Releasable: no.**

Walk a new repository in Visual Studio 2026 from Set Up to a closed skeleton session, as the reporter of issue 15 did, and write what it found into a new section 11 of docs/uat/uat-visual-studio.md. The extension is built from this tree and installed into an experimental Visual Studio instance; a new repository outside this one, holding only an empty solution, is set up from the Work Explorer, its Configuration window and Dabbler Layout are recorded, and with the GitHub Copilot CLI and claude-sonnet-5.5 as the author its session 1 and session 2 are run, then the first numbered session that writes the projects and declares the suite, during which a commit from Git Changes, Stop Session and the Mechanic are each tried once. Every stop, refusal and thing a person had to work out is recorded with the line the framework printed. A finding whose fix is small and whose cause is plain is fixed here with its test and a changelog line; every other one is recorded on the page and planned as its own session, and the page says which was which. docs/guide/visual-studio.md changes only where the walk shows it wrong.

**Amended after acceptance:**

- 2026-12-09 — step 'findings': its files: The walk's small fixes: the terminal follower before Set Up (finding 3), Copilot's grant for dabbler commands (finding 2), and the Configuration header's text (the operator's ask) (claude-code (anthropic, claude-opus-5-5))
- 2026-12-09 — step 'findings': its files: The extension's launch tests read Copilot's argv, which now carries the dabbler grant (claude-code (anthropic, claude-opus-5-5))

### Session 392 — The production split is asked once, every answer is equal, and the answer is kept

**Releasable: no.**

Stop the scaffolded setup text from steering every solution toward one architecture. In packages/router/src/bootstrap/templates.ts, session 1 (the scaffolded plan's brief and PLAN_PROMPT) asks how production is split and names the answers a person may give as equals -- an application that calls an API tier which alone reaches the database, an application that reaches the database itself, no database, and whatever an existing system already does -- recommending none and taking the person's answer as given. The plan's Production split becomes the kept record of that answer: session 1 does not ask again where the plan already records one, and session 2 and DECOMPOSITION_PROMPT tell every later session not to propose a different split and to tell the person, changing neither, where code and record disagree. The skeleton and adoption sessions add an architecture test only for a rule the Production split states, and the API-tier rule stops being the example they read. Under the maintenance posture, session 1 records from the code how the system's parts reach the database today and proposes no change. Tests in templates.test.ts and bootstrap.test.ts are updated to match without asserting whole paragraphs, and the CHANGELOG's Unreleased section says what changed.

### Session 393 — A person hands a stopped session to another AI, and the record says who wrote what

**Releasable: no.**

Give a person an honest way to let another AI finish a stopped session. A new person's verb, `dabbler session handover [--engine E] [--model M] --reason "<why>"`, taken only while the session in flight stands at a stop and refused to an engine, appends the new author -- with the step it takes over from and the person's reason -- to a `handovers` list on the session's row, leaving the first author's `orchestrator` block exactly as it was; it is refused, naming the reviewer, where the new author is the Primary or Auxiliary Reviewer's vendor, and where this machine cannot reach the engine or its list does not name the model, judged through the readings `session start` already uses rather than a second copy of any rule. The current author (the last handover, else the orchestrator) is what `whoIsWorking` and a re-registering `session start` compare against. The first instruction after a handover is prefixed with who handed over and why, the session's section of the plan and the accepted work plan with each step marked accepted or owed; accepted steps are not asked again. The consult brief for a session in flight says a consult never runs `session next` and that a person hands the session over instead. `dabbler status` (the projection), the session's transcript page and the Work Explorer row name each author and the steps each took, the row offers Hand Over Session at a stop, and `docs/driving-a-session.md` and the changelog say when to hand over and when the Mechanic is the right call instead.

**Amended after acceptance:**

- 2026-12-09 — step 'work-explorer-handover': its files: the VS Code command reads the hand-over prompt from the router's one copy, handoverReason, which the extension can import only through the router's index.ts export list (claude-code (anthropic, claude-opus-5-5))

### Session 394 — A person replaces the steps a stopped session has not yet done

**Releasable: no.**

Let a person replace the steps a stopped session has not yet done. `dabbler session plan amend --remaining-file <path> --reason "<why>"` reads a list of steps in the work plan's step shape (id, ask, files, checks), refuses an engine (it is a person's verb), refuses a run that has not stopped or is past its steps phase, refuses a file that names an accepted step, and judges the new checks as the plan phase does; it then rewrites the driven work plan as the accepted steps followed by the new ones, appends one row to amendments.jsonl carrying the replaced steps, the new steps, the reason and who, and records the amendment in the activity log. On resume the outstanding answer of a replaced step is left behind, so the next instruction is the first new step and accepted steps stay as they were. Each verification round's work-plan block shows the steps as amended with each replacement's reason, while the session's section of the session plan stays what the session is held to. driving-a-session.md, the consult brief and the changelog name the verb.

### Session 395 — The Work Explorer in Visual Studio shows the status icons

**Releasable: no.**

Make the Work Explorer in Visual Studio draw the four status pictures (Not Started, In Progress, Cancelled, Complete). The router names each picture by its file name with the extension (`in-progress.svg`) and StatusPictures added `.svg` again, so it opened `in-progress.svg.svg`, found nothing, and drew no icon. The rule that turns a `file` icon's slug into the file to open moves to WorkExplorerIcon in Dabbler.VisualStudio.Core as one small method that adds nothing to the router's name, StatusPictures reads through it, and a test gives it the router's slug and finds the file that ships under tools/dabbler-ai-orchestration/media. Then the walk on Visual Studio 2026, dark and light, is written up as a short new section of docs/uat/uat-visual-studio.md, and the changelog says the pictures now draw.

**Amended after acceptance:**

- 2026-12-09 — step 'walk': its files: The walk found the pictures kept the old theme's colours after Tools > Theme > Light (white rings on white) until the tree reloads; redrawing the rows on VSColorTheme.ThemeChanged, as TerminalControl already does, is a three-line fix in the Work Explorer's control (claude-code (anthropic, claude-opus-5-5))
- 2026-12-09 — step 'walk': its checks: The walk step now changes WorkExplorerControl.xaml.cs, so its checks build the solution and prove the rows redraw on a theme change (claude-code (anthropic, claude-opus-5-5))

### Session 396 — Dabbler Layout says when it cannot work, and recovers from a lost record

**Releasable: no.**

Make Dabbler: Layout in Visual Studio say why whenever a use changes nothing, and recover by itself from a record of the developer's windows that Visual Studio can no longer apply. Today the command is started with FileAndForget, which swallows any exception, and only a COMException is caught and said, so a record left in Windows.index without its file made every use do nothing and say nothing. DabblerLayoutCommand catches whatever a use throws and says it in Dabbler's message box, and says so too where Visual Studio's automation cannot be reached. On the way back, where the record is found and cannot be applied, the command deletes it and leaves the windows as they are, so the next use applies the layout afresh; DabblerLayout gains one small decision -- given whether the record was applied and the configurations Visual Studio lists afterwards, the use was put back, forgotten, or still listed -- and the message each says, the still-listed one naming the entry and Windows.index and that it is removed with Visual Studio closed. Its tests cover both. Then the walk of what session 390 met (apply, end Visual Studio from outside, start it, use the command twice) is written up under section 10 of docs/uat/uat-visual-studio.md, the guide's layout section says what the message means, and the changelog has a line.

### Session 397 — Dabbler Layout in Visual Studio is VS Code's: Configuration over the Work Explorer on the left, the Dabbler Terminal down the right

**Releasable: no.**

Lay Visual Studio out as VS Code is when Dabbler: Layout is applied: Dabbler Configuration at the top of the left edge, the Dabbler Work Explorer below it in the same column, the engine's tabs in the editor area as today, and the Dabbler Terminal alone down the right edge. Because no public call re-docks a window a profile has already placed (sessions 371 and 390), the Work Explorer and the Dabbler Terminal each take a new tool-window identity, and DabblerPackage registers the Work Explorer linked below the Configuration window and the Terminal linked to the right of the document well; Configuration keeps its left-edge registration. DabblerLayout's list of the windows it shows names all four -- Configuration, Work Explorer, Terminal, then the engine -- in the order they are shown, Configuration first so the Work Explorer has the window it links to, and the engine last so its tab is in front; DabblerLayoutCommand shows them by that list and its way back is unchanged. Its test is updated to name the four. Section 10 of docs/uat/uat-visual-studio.md is walked again on Visual Studio 2026 at 1080 lines with a real engine tab and what was seen is written up, including any placement registration cannot reach and the nearest kept; the guide's Dabbler Layout section and the changelog say the new arrangement.

### Session 398 — Release 3.43.0 (release: 3.43.0)

**Releasable: yes.**

Release 3.43.0: the framework packs and publishes what is on the trunk.

### Session 399 — A stopped session continues from its own row, keeps its anchor, and has one engine

**Releasable: no.**

A stopped session gets a good way on. The Work Explorer offers Continue Session on the session's row at a stop the person asked for (an interrupted stop), as it already does at a wait for funds, and still withholds it at a gate's stop; the projection carries the standing stop's kind so the rule is decided where Continue Session is offered. The interrupt notice names Continue Session instead of `session drive`, and the Dabbler terminal's paused notice ends the reason as its own sentence and says 'The engine acts next' or 'You act next' instead of 'act(s)'. Re-registering a session already in flight keeps the start commit its first registration recorded, so continuing never moves the anchor that rollback and the review diff read. The start's --json answer names the session it registered, and Visual Studio ties every engine a start opens to that session whichever row it was started from, so it ends at that session's close and a second start brings the running engine's tab forward instead of opening another. The walk is run in a scratch repository and recorded, with the guide and the changelog.

### Session 400 — A commit made mid-step is refused under the session driver, and Set Up pushes

**Releasable: no.**

The pre-commit guard Set Up installs refuses a commit while a step is open under the session driver, and Set Up pushes the commit it makes. `step-execution.jsonl` has no writer the driver reaches -- `appendStepEvent` is called only by `verify step open`/`close`, which refuse on every driven session because nothing writes `approved-plan.json` -- so the guard's reader `openStepsInRepo` is deleted with its test, and `dabbler verify step guard-commit` answers from the driver's own record instead: the session `sessions.json` says is in progress, its `run.json` in the work phase with no stop, and the first step of its accepted `plan.json` not in `accepted_steps` -- the same fold the Work Explorer and Configure use, so the two agree on whether a step is open. The refusal names the step and its session and the two ways on: commit after the step is accepted, or Stop Session first. A cancelled or stopped session, a closed one, and a session still in its plan phase refuse nothing. The hook script's words do not change. Set Up, where it commits its own scaffold and no `--remote`/`--branch` push already ran, pushes that commit where the repository has an origin, as Configure does, and says it did or why it could not; with no remote it keeps saying the repository is local-only. The walk tries Commit All with a step open and after it is accepted, and is recorded with the guide and the changelog.

### Session 401 — A model the vehicle cannot run is said on its row, and refused before a launch

**Releasable: no.**

A model the engine that runs it does not list is said on its Configuration row and refused by `dabbler session launch` before anything opens. Today a Copilot seat lists `claude-opus-5.5` and `claude-fable-5.1`, and the rows hold the API's `claude-opus-5-5` and `claude-fable-5-1`: the authoring row counts the API spelling as listed (by normalized token) and shows it with an empty provider as `claude-opus-5-5 ()`, the Mechanic Model row is never checked at all, and Open a Mechanic launched `copilot --model claude-fable-5-1`, which the seat refused. One exported rule in packages/router/src/engines.ts says whether an engine's CLI takes a model its list names: a seat (Copilot) takes exactly the ids it lists, as it lists them; an engine whose list is only a suggestion (Claude Code over the API enumeration) keeps the normalized-token match it has now. The projection's authoring `notListedBy` and its `chosen` lookup read that rule; the view drops the empty brackets when no provider is known; and the Mechanic Model row is marked `not listed by <engine> ⚠` with the layer that chose it, its action to change the model still offered. `session launch` reads the same engine list and refuses a model it does not list, naming the row (Authoring Model, or Mechanic Model where that setting supplied the model) and the `dabbler configure` command that changes it, before printing any launch line; an unread list or the alias floor refuses nothing. Nothing is translated or substituted. The Configuration follower's cut document (finding 13) is reproduced or recorded as not reproduced, fixed only where its cause is found. The walk on a Copilot vehicle with an API-spelled machine default is recorded in docs/uat/uat-visual-studio.md, and the change is added to the changelog.

**Amended after acceptance:**

- 2026-12-09 — step 'cut-read-diagnosed': its files: Cause reproduced: a follower killed by Dispose mid-document hands on its partial last line at end of stream (real router, kill at 280 ms: 135,993 chars, unparseable). The fix is in RouterFollow.cs with a test. (claude-code (anthropic, claude-opus-5-5))
- 2026-12-09 — step 'cut-read-diagnosed': its checks: The fix's own test runs as a check of this step. (claude-code (anthropic, claude-opus-5-5))

### Session 402 — Visual Studio's engine tab and pickers say what they are

**Releasable: no.**

Make Visual Studio's Dabbler Engine tab and the Dabbler pickers say what they are. The Dabbler Engine tool window is registered as transient, so Visual Studio no longer restores an empty engine tab from a saved layout; an engine that outlived Visual Studio is still offered back by the bar when the solution opens. Every item in the Configuration pickers and the Compare-with-start list is named for UI Automation by its label (and description), instead of reading as System.Windows.Controls.ListBoxItem, with a withheld item's name adding why it is withheld; the spoken name is decided in Dabbler.VisualStudio.Core as PickItem.ToString, as the tree rows' already are, and tested there. The walk is recorded in docs/uat/uat-visual-studio.md and the change in the changelog's Unreleased section.

### Session 403 — The Visual Studio greenfield walk is repeated on 3.43.1's tree

**Releasable: no.**

Repeat section 11's Visual Studio greenfield walk on this tree, which carries sessions 399 to 402: build the extension from this tree, install it into the isolated DabblerProbe instance of Visual Studio 2026, and take a new repository holding one empty .slnx from Set Up to a closed skeleton session with GitHub Copilot as the engine, trying a mid-step Commit All in Git Changes, Stop Session, Continue Session and Open a Mechanic on the way. A new subsection of section 11 of docs/uat/uat-visual-studio.md records what each did, set against findings 1 to 10 of section 11.4, and anything not walked and why. A finding with a small, plain cause is fixed here with its test and a changelog line under Unreleased; anything else is recorded on the page and named for planning.

**Amended after acceptance:**

- 2026-12-09 — step 'what-it-found': its files: Finding 14 has a small plain cause: the Copilot shape reads no model refusal, so the unattended Mechanic's refusal on an unlisted model is lost; fixed in engines.ts with its test and a changelog line (claude-code (anthropic, claude-opus-5-5))

### Session 404 — The commit guard runs from Visual Studio's Git Changes

**Releasable: no.**

Make the commit guard reachable from Visual Studio's own git, so Commit All in Git Changes is refused while a step is open on a machine where the Visual Studio extension is the only Dabbler. The extension already carries a `dabbler` shim for the POSIX shell a git hook runs in (`router/dabbler`, beside `dabbler.cmd` and `dabbler.cjs`), but puts that folder first on PATH only for the terminals and engines it opens; Git Changes' git inherits devenv's own PATH, so the hook met exit 127 and let the commit through. The rule that puts the router's folder first on a PATH moves to one public function in Core, `Router.PathWithFolderFirst(folder, path)` -- the folder first, and not repeated where the path already names it -- tested in RouterTests.cs; the package, as it loads, sets its own process's PATH through it, and the Windows Terminal tab and the Engine tab, which build the same PATH today by string concatenation, use the same function. The hook, its 127 rule and what the guard decides are unchanged. The step measures first that the PATH set in devenv reaches the hook Git Changes runs; only if it does not does the plan change, by amendment, to the user-scope shim the plan names as the fallback. The walk in the DabblerProbe instance, started as section 11.1 starts it with VS Code's folders off PATH, tries Commit All with a step open and after it is accepted, and is recorded in section 14 of the UAT document, with a line in the Visual Studio guide and the changelog.

### Session 405 — The Dabbler Terminal keeps following

**Releasable: no.**

Make the Dabbler Terminal in Visual Studio keep the newest line in view across sessions, unless a person scrolled it. In session 403's walk it followed through session 1's close and from session 2's start sat at scroll position 0 with every row there, though nobody had scrolled it. TerminalControl stops following when a ScrollChanged arrives whose offset moved while the extent did not, which is meant to mean a person scrolled; something else produced such an event, or the newest row was never brought into view, and the walk did not find which. First the cause is measured in the DabblerProbe instance with the Terminal open while a session starts -- a new engine tab in the editor, the follower's restart (which clears the rows and re-reads the history), re-laid-out rows, the window hidden or resized, or something else -- by logging each ScrollChanged (offsets, extent, viewport, changes) and each rows change against what happened in Visual Studio at that moment, and what was measured is recorded in the UAT document. Then the smallest change that removes that cause is made in TerminalControl.xaml.cs and/or TerminalWindow.cs, so that following stops only for a person's own scroll; a Core test is added only where the cause is decided in Core, and a cause that only WPF layout shows is walked rather than tested. If the cause is not found, what was tried is recorded and nothing is fixed. Last, two sessions are started in a row with the Terminal open, expecting the newest line in view throughout, and a scroll up by hand is expected to hold until scrolled back to the bottom; the walk is recorded in the UAT document with a Fixed line in the changelog. No new way to scroll, no follow button, and the VS Code extension's terminal is untouched.

**Amended after acceptance:**

- 2026-12-09 — step 'the-fix': its files: The cause step measured that a row taking the keyboard is brought into view; the bring-into-view is answered on the row itself, which needs an EventSetter in the list's item style in TerminalControl.xaml. TerminalWindow.cs is not where the cause lives and is not changed. (claude-code (anthropic, claude-opus-5-5))

### Session 406 — Release 3.43.1 (release: 3.43.1)

**Releasable: yes.**

Release 3.43.1: the framework packs and publishes what is on the trunk.

### Session 407 — Asking for an instruction twice is not a refusal, and an answer is never dropped

**Releasable: no.**

Make asking for an instruction twice harmless and make sure no answer is silently dropped (issue 29, parts 1 and 6). Under the pull, the one place the outstanding instruction is read (`pullConverse` in drive.ts) hands that same instruction out again, same seq and no refusal counted, whenever no answer to it is on disk (`instructionAnswered`) -- in every phase, so the plan and a round's dispositions get the guard a step already had, and the step's own copy of the guard is removed. `session report` records each answer it writes on the run's supervision record, and a chained answer whose seq is behind the outstanding one is taken as a repeat only where that record shows it was answered; otherwise it is refused, naming the instruction owed and its answer command, and nothing is counted. `session next` and a chained answer command hold a small beacon (pid and start time) beside the driver's records while they run, and a second one for the same session is refused while the first's process is alive, saying since when, and takes nothing from it. The driving guide and the changelog say all three.

**Amended after acceptance:**

- 2026-12-10 — step 'reissue-owed': its files: walk-session's pause test reached rejected-thrice by asking next three times with no plan, the behaviour this step removes; it now gets there with three refused plans, which needed the plan phase to judge a plan found on disk (under the pull the plan judges never ran) (claude-code (anthropic, claude-opus-5-5))

**Rolled back:**

- 2026-12-10 — session 407 — Rollback to Start of This Session from the Work Explorer (operator)

### Session 408 — The Mechanic is called only where it can help, and changes nothing outside the working tree

**Releasable: no.**

Stop calling the unattended Mechanic where it cannot help, and keep it inside the working tree. `mechanicHandsBack` in drive.ts hands the stop back, with the reason logged as `mechanic-not-called`, at a request to judge a dispute early (code `judgment-requested`), at a dispute at the round limit (code `cap-disputed`), and at a step reported blocked straight after a person's own stop -- the previous entry of `stop_history` is an `interrupted` stop at the same step, so no step was accepted between. The managed instructions in bootstrap/templates.ts tell an AI asked to cancel, roll back or close to say where the person does it, and to report a step blocked only for work it cannot do, within the managed section's line budget. Where no Mechanic Model is chosen, `explainMechanicModel` in config.ts takes the session's own model before a saved Authoring Model, and drive.ts passes it; an engine that ends within a few seconds having changed nothing and written no memo spends no attempt (its row is taken off `mechanic_attempts`, the log keeps it) and the stop names `dabbler configure --mechanic-model`. The Mechanic's brief in cli/consult.ts says in both modes that it changes nothing outside the working tree -- no user or machine environment variable, no global git configuration, no install -- and that a change it thinks the machine needs goes in its memo for the person. docs/driving-a-session.md and the changelog's Unreleased section say so.

### Session 409 — An [UPHELD] needs a judgment behind it, and a session needs a section in the plan

**Releasable: no.**

Make the [UPHELD] prefix follow the record, and refuse a start that has no section in the plan. The reviewer is told to re-raise a finding marked [UPHELD] only where a judgment before the cap (or an adjudication) actually upheld a finding of this session, and the paragraph names which round and finding; the OVERRULED sentence appears only where something was overruled. A dispute of a finding whose description begins [UPHELD] is refused as owed only where the record holds an upholding judgment or adjudication of an earlier round of this session; with nothing behind the prefix the finding is disputed like any other (a re-raised finding gets a new index in its round, so the record cannot name the exact finding; an upholding record of an earlier round is what the check asks for). A fresh `session start` of a number with no `### Session N` heading, where the session plan has sections, is refused after the origin is pulled, naming the plan file and the heading to add and saying a planned session is committed before it starts; a continuation and a repository with no session plan are untouched. The how-to and the changelog say so.

### Session 410 — A step's file is one git will commit, and the framework's own build files are not blamed on the author

**Releasable: no.**

Make a step's files ones git will commit, make the step messages agree, read posture from the disk where git tracks nothing, and tell the reviewer which build files the framework wrote. A work plan naming a step file that git ignores and does not track is refused, naming the file and the ignore rule (source, line and pattern from `git check-ignore -v`); a tracked file an ignore rule matches is measured as today. A report of a step whose declared or named file has become ignored and untracked is refused in the same words, whether or not --files names it. The omitted-file refusal says to delete scratch and leave it out of --files, and the step's instruction says a deleted file is named only where it existed before the step. readPosture, where git lists no tracked file at all, reads the source and build files on disk with the same near-the-root walk bootstrap uses elsewhere. Each verification round's brief lists the files the framework wrote for the build in this session (its root-files events), as the framework's and not the author's. The how-to and the changelog say so.

**Amended after acceptance:**

- 2026-12-10 — step 'report-refuses-ignored': its files: The step judgement now asks git check-ignore; the answered test repository must answer it (nothing ignored by default, a setter for a test that ignores a file) (claude-code (anthropic, claude-opus-5-5))

### Session 411 — A failure says what failed, VS Code's Copilot launcher is not the Copilot CLI, and one folder is one folder however it is spelled

**Releasable: no.**

Fix four faults that cost a person time each time they happen (issues 18, 19, 25 and 29 part 4). A failed step check or failed named test has its whole output written to a file under the session's run folder (.dabbler/runs/s<N>/driver/), and the refusal names that file beside the 600-character excerpt it carries today. A failed Copilot dispatch carries the child's exit code and, where its error output is empty, the end of its standard output, so the message is never `generic-unknown ()`. Both places that look for `copilot` on PATH -- `lookupOnPath`/`installedEngines` in engines.ts and `resolveProgram` in checks.ts -- pass over VS Code's `bin\copilot-shim` launcher folder, through one predicate in checks.ts, so Copilot is offered only where the CLI is installed and the npm `copilot.cmd` shim is seen as one. `commitChoice` in configure.ts compares the repository root with git's top level as one folder however its drive letter and separators are spelled, so a choice made from the Configuration view while a session is in flight moves the step baseline as one made from a terminal does. The driving guide and the extension's changelog say so. No new module, verb or setting.

### Session 412 — Release 3.43.2 (release: 3.43.2)

**Releasable: yes.**

Release 3.43.2: the framework packs and publishes what is on the trunk.

### Session 413 — A waived red suite stays waived while the others run, and the land does not refuse the framework's own lock

**Releasable: no.**

Fix issues 53 and 68, each of which left a session with a person's waiver on the record and no way to land. First, a waiver of a red run of record sends the session back to the run of record rather than straight to the land: there, a suite whose latest run of record is red and covered by a standing waiver of a tests stop is left red and not run again, every other suite runs as it does today, and the land holds those to green. Second, the lifecycle lock is left out of every comparison of the working tree with a verified tree by reusing the one rule the close already uses (`isSetBookkeeping`, whose set already names `.lifecycle.lock`) in `stepChangedPaths`, so a tree that differs from the verified one only by the lock lands. The tested-tree digests already leave the lock out. The waiver's consequence text, `docs/driving-a-session.md` and the changelog say what the session now does.

### Session 414 — The run of record tests what the land will commit, and a suite that writes into the tree is stopped at the suite

**Releasable: no.**

Make the run of record test what the land will commit, and stop it at the suite that writes into the tree. Before a run-of-record suite is spawned, `dabbler test-evidence run` makes the session's untracked, non-ignored files known to git's index as intent-to-add, so a suite that lists `git ls-files` sees them, and withdraws exactly those entries when the suite ends, so a cancel or a rollback finds the index as it was and the tree digest never moves. The same run lists the untracked, non-ignored files before and after the suite and records on its run row the paths the suite left in the tree; the driver's run of record reads that row as soon as the suite's job exits and, where it names any path, stops there with a tests stop naming the suite and the files and the two ways on -- point the suite's output outside the tree or at a path git ignores, or name the files as the session's work -- before the next suite runs, before a failure's fix step, and with no rewind to verification. Nothing the suite wrote is ignored or deleted. The driving guide and the changelog say both.

**Amended after acceptance:**

- 2026-12-10 — step 'suites-see-new-files': its files and checks: The router's test container refuses real git outside the walkthrough files (test/support/no-git.ts); walk-record.test.ts is the walkthrough for the run record, so the real-repository test of intendToAdd/withdrawIntent belongs there, not in testEvidence.test.ts. (claude-code (anthropic, claude-opus-5-5))

### Session 415 — A Mechanic that only diagnosed has not fixed anything, its log dirties no tree, and a transcript does not print what it set aside

**Releasable: no.**

Stop a Mechanic that only diagnosed from being treated as a fix, keep its log out of the clean-tree stop, keep a set-aside diff out of the committed transcript, and stop session 1's plan from sending the author into the clean-tree stop. In `callInTheMechanic` (packages/router/src/drive.ts) an attempt whose only changed file is the sessions root's `mechanic-log.md` is handed back as one that made no fix -- before the release check, so a release keeps the entry too: the attempt is closed as failed (counted as today), the entry is left on disk, the stop is the person's with the memo, and nothing is run again on its account. `materialPaths` (packages/router/src/checks.ts) leaves the sessions root's `mechanic-log.md` out when asked before the work, so the declaration is not refused over a new entry, and the land's `git add -A` commits it. `renderEvent` (packages/router/src/transcript.ts) renders a `mechanic-diff` line as the paths the diff touched with the lines added and removed in each, never the diff's own lines, in every transcript mode; the diff stays in the loop log on the machine. Session 1 of both plan templates (packages/router/src/bootstrap/templates.ts) says to ask for a missing brief, declare `docs/planning/brief.md` as the first step's file, and write it when that step is asked for. `docs/driving-a-session.md` and the Unreleased section of the extension CHANGELOG say what changed.

### Session 416 — Release 3.43.3 (release: 3.43.3)

**Releasable: yes.**

Release 3.43.3: the framework packs and publishes what is on the trunk.

### Session 417 — The first session asks what the work is for, and takes the answer in any form

**Releasable: no.**

Make a project's first session ask what the work is for and take the answer in any form, and let the second session plan what was asked. In packages/router/src/bootstrap/templates.ts, session 1 becomes one text under both postures (shared by `bootstrapPlan` and the maintenance template, with the existing-build survey line kept where build files exist): the author reads the repository, then asks in one message what the repository and prompt do not already answer -- the purpose, the general direction, the major constraints (the API-layer rule only as an example) and the main guidance (documents, standards, research) -- takes the answer in whatever form it comes, asks a few follow-ups at most only where the purpose calls for it, and records what was not said as not said; the production-split question and its list of answers are deleted. `solution-plan.md` carries the purpose, the direction, the constraints in the person's words, the guidance and what the author took from each document, what the repository holds today, and the areas of work, with no required *Production split*, *Handoff artifacts* or module section; a plan already recording a *Production split* keeps it as a stated constraint. `PLAN_PROMPT` becomes that one text and `MAINTENANCE_PLAN_PROMPT` is deleted, so `dabbler bootstrap --print-plan-prompt` prints it under either posture. Session 2 proposes the structure (projects or modules, what each is for, how each is handed over) only where the plan builds new software; the skeleton only for new software in a repository with no build; no skeleton, modules or packaging session for a document, script or website; an architecture test only for a constraint the person called hard in so many words, and no refactor towards, or refusal over, a constraint the person did not ask for. Under `maintenance`, session 2 and `MAINTENANCE_DECOMPOSITION_PROMPT` keep the projects as they are except where the plan asks for a change, and plan a requested retarget, restructure or UI-framework change as sessions, each naming a moved build-file target under **Contract change.**. `readPosture`'s source-file list in packages/router/src/bootstrap/detect.ts adds PowerShell, shell and batch scripts, HTML and style sheets. The tests that named the production split are changed to match, the CSV tutorial (renderer and rendered document), docs/driving-a-session.md, the two UAT records and the extension CHANGELOG's Unreleased section say what changed.

### Session 418 — Release 3.44.0 (release: 3.44.0)

**Releasable: yes.**

Release 3.44.0: the framework packs and publishes what is on the trunk.

### Session 419 — A Copilot author does the work itself, and is not asked before each edit

**Releasable: no.**

Make a Copilot author do the session's work itself and stop asking a person before each file edit. The Copilot entry of `ENGINE_LAUNCH` in packages/router/src/engines.ts gains, beside its existing `--allow-tool shell(dabbler:*)` grant, `--allow-tool write` (every file edit allowed without a prompt) and `--excluded-tools` naming every tool of the installed Copilot CLI that starts or reads a subagent -- read from the CLI 1.0.124 bundle during planning as `task`, `list_agents`, `read_agent` and `write_agent`, and confirmed against the installed CLI in a scratch folder before it is written. A shell command the author runs in the background (`powershell`/`read_powershell` and the like) is not a subagent and stays offered; a shell command other than `dabbler` is still asked about. The existing launchLine test of the Copilot arguments is updated to carry the exclusion and both grants. A short walk in a scratch folder, with the launch's own arguments on a free seat model, confirms two files are edited with no approval asked and no subagent tool started. docs/quick-start.md says, where it names Copilot as an engine, what a Copilot author is and is not asked, and the [Unreleased] section of the changelog says the same. docs/copilot-cli-walkthrough.md describes only the reviewer's `copilot -p` transport, whose argv this session does not change, so nothing in it differs and it is left as it is.

### Session 420 — Release 3.44.1 (release: 3.44.1)

**Releasable: yes.**

Release 3.44.1: the framework packs and publishes what is on the trunk.

**Amended after acceptance:**

- 2026-12-16 — reviewed by a person at round 1: REVIEWED_BY_PERSON: There is a framework defect that needs fixed. (darndestdabbler)

### Session 421 — The extension suite runs against the router in the tree

**Releasable: no.**

Make the extension suite's door, `node scripts/suite.mjs extension`, build the router's bundle (`packages/router/dist`) from the source in the tree on the host before any spec runs, whole or targeted, and exit 2 (could not run) when that build fails; and say so in `docs/design/suite-runners.md`. What rebuilt the bundle at 09:43:04 on 2026-12-16 is found: session 420's `whole-run-before-release-typescript.log` shows the container door's `npm ci --ignore-scripts` into the dependency volumes (the 3.44.1 stamp had moved `package-lock.json`) ending then, and npm 10.9.8 in the image runs a workspace link's `prepare` even under `--ignore-scripts` (arborist `rebuild.js` `#build`: `if (type === 'links') await this.#runScripts('prepare')` sits outside the `ignoreScripts` test) -- so the router's `prepare: node build.mjs` wrote the operator's bundle through the bind mount. The rule in `suite.mjs` is restored by giving that populate run a throwaway `--tmpfs` over `/repo/packages/router/dist`, and the comment that claimed `--ignore-scripts` was enough is corrected; the extension's build runs on the host, where the container never writes. `run-unit.mjs` gains only a comment saying it links against the built bundle and builds nothing, and `npm run test:unit` (CI's door, where the workflow already builds) is unchanged. The plan's step 2 -- the three `commandFlows.test.ts` assertions stated once as `COPILOT_LAUNCH_ARGS` with the model, both grants and the exclusion -- is already in the tree: the person committed the Mechanic's change as `61a4f6f1` before this session started, so it needs no edit here, and step 1's check proves it by running that spec through the door against the freshly built bundle.

### Session 422 — Release 3.44.1 (release: 3.44.1)

**Releasable: yes.**

Release 3.44.1: the framework packs and publishes what is on the trunk.

### Session 423 — A dispute the reviewer keeps is judged at once, with no person

**Releasable: no.**

Stop a disputed finding from waiting for a person who has nothing to decide. After a round's dispositions are accepted, the driver itself makes the one call `dabbler verify adjudicate` makes (adjudicateBeforeCap, reached in-process rather than through the CLI's engine refusal) over the findings to be judged: every blocking finding rejected in a round that was shown the author's dispute from the round before, and every reject carrying "judge": true at any round. The dispute rows of the first kind are recorded as judgment-requested, so requestedUnjudged, the judgments ledger and everything that reads a judgment afterwards work unchanged: an overruled finding is settled, an upheld one comes back as a fix that may not be disputed again, and a finding is judged once. The loop log and the terminal say a judgment was asked for, of which findings, by whom it was given and what it was. The `judgment-requested` stop stays only where the call cannot be made -- no third vendor reachable, the call failed or there are no funds -- or where a finding reports that the session's plan section changed during the session, which is a person's to judge; the stop says which of these is why, and driver.ts's ways on and mechanicHandsBack's reason say the same. The reviewer is told to cite the finding it keeps after a dispute as `round R, finding I`; verification.md gains one sentence that the plan's silence leaves the repository's conventions and defaults standing and that a blocking finding from the plan's words quotes them, worded from the ten overruled findings in the configurator, trainer and blog run records; and driving-a-session.md, the author's disposition instruction and the changelog say that a dispute no longer waits for a person. No setting, no new identifier, no change at the round cap or to the verbs a person runs.

**Amended after acceptance:**

- 2026-12-20 — step 'auto-judgment': its files: the driver's judgment reads the fix delta with git diff --no-color, which the answered test sandbox does not answer; one row there (nothing changed since the round) lets drive.test.ts exercise the real adjudication path (claude-code (anthropic, claude-opus-5-5))
- 2026-12-20 — step 'stop-where-no-call': its files: telling a plan-change finding apart reads the session plan as committed at the start (git show <commit>:<path>), which the answered test sandbox does not answer; one row there (a file as seeded) lets drive.test.ts exercise it (claude-code (anthropic, claude-opus-5-5))
- 2026-12-20 — step 'documents': its files: the reviewer's prompt tells it an OVERRULED finding was judged 'with a person's agreement', which the automatic judgment makes false; one phrase in prompts.ts is the documents step's own subject (claude-code (anthropic, claude-opus-5-5))

### Session 424 — A review call that failed is tried again, and a red control goes back to the author

**Releasable: no.**

Stop two `no-verdict` stops from asking a person for what the framework or the author can do. First, `fetch failed`: the direct-API transport's `request` rethrows the network error that `fetch` raises (a TypeError, neither an error status nor a timeout), so `callModel` lets it out on the first attempt without spending the provider's declared retries, and because it is a plain Error rather than a RouterError, `runRound` rethrows it and the CLI's top-level handler exits 1 -- which the driver reads as `no-verdict`. The session makes a network failure retryable on the provider's existing `retry` block, and makes a call whose retries were all spent on network failures or timeouts (no answer ever came back) throw an exported `ProviderUnreachableError` with today's message; the API path in route.ts turns that into the DispatchError every other failed call already is, so dispatchVerification makes its one further attempt and `verify` exits with EXIT_CALL_FAILED, which the driver already stops as `provider-unreachable`. An error STATUS the vendor answered with is left as it is today. Second, a red required control: `verify` refuses before any reviewer is paid, today with EXIT_USAGE, which it shares with unrelated refusals. It gets its own exit code, EXIT_RED_CONTROLS, in the exit-code contract, and the driver answers it the way it answers a red run of record: a synthesised `fix-controls` step whose ask carries each red control's kind, command and kept output from the facts record verify just wrote, judged like any step, after which the round is asked again from preverify. Where the same control (kind and command) was also red in the session's previous facts collection -- the one the author's fix followed -- the driver stops for a person as today. `driving-a-session.md` says both under When the framework stops, and the changelog has an entry. No new setting, no fallback reviewer, no change to what a control checks; cli/verify.ts needs no change, because the error leaves through runRound and is mapped there.

### Session 425 — Release 3.45.0 (release: 3.45.0)

**Releasable: yes.**

Release 3.45.0: the framework packs and publishes what is on the trunk.

### Session 426 — A Mechanic the framework calls in can be watched

**Releasable: no.**

Make a Mechanic the framework calls in by itself watchable. The router keeps each line the Mechanic's engine prints in the engine adapter's own readable form (the `display` argument of `emit`) in `mechanic-<n>.txt` beside the raw `mechanic-<n>.log`, which stays as it is, and the `mechanic-called` loop-log event names that file. Read against real logs on this machine: Claude Code's renderer gives readable lines (tool calls, results, the engine's words); Copilot's adapter passes the raw line, which is already the plain text `copilot -p` prints; no Codex Mechanic or engine log exists here, so Codex is held to its renderer's own tests. The router gains the reader for it in `terminalLines.ts`: `mechanicCalledNow` (the live run record shows an open Mechanic attempt for the session) and `MechanicLines`, which replays every attempt of a session from the files and then follows them, writing each attempt's readable lines in order and then one line saying how it ended, in the loop log's own words (`mechanic-fixed`, `mechanic-undone` with its why, `mechanic-handed-back`, `mechanic-not-started`). The VS Code extension adds `src/router/mechanicTerminal.ts`: when a Work Explorer scan finds a Mechanic called, it opens one read-only terminal named `Mechanic — session <N> — <repository>`, where the Dabbler terminal's location setting puts terminals, shown with the focus preserved, once per session and repository (a second attempt reuses it), and closes it when the ledger shows the session complete or cancelled, reusing the engine terminals' own reading of that. `docs/driving-a-session.md` and the changelog say so.

### Session 427 — A fix is not held to a check an accepted step already broke

**Releasable: no.**

Issue 78: a fix step is no longer held to a plan check that an accepted step had already broken. The first time the framework issues a step that is not a plan step (fix-round-N, fix-run-of-record, fix-configuration: every caller of allPlanChecks), it runs every plan step's checks once on the tree the accepted work left, before the fix is asked. Nothing between the last accepted plan step and that point is allowed to write the tree (verification and dispositions change no file, the run of record writes only ignored output), so this reading is the accepted tree; the reading is taken lazily, so a session that needs no fix pays nothing. Each check that fails in the reading is recorded on the run record (driver/run.json, new optional member `set_aside_checks`, with the declaring step's checks as they stood) and logged once, which also prints it in the terminal: the declaring step, its command, and that it was failing before any fix. allPlanChecks then leaves those checks out for every later fix in the session; every check that passed is still run against every fix. A person's `session plan amend` of the declaring step replaces its checks, and because a set-aside entry holds only while that step's checks are unchanged, the amended checks are measured against the next fix; nothing else brings one back. docs/driving-a-session.md and the changelog say so.

### Session 428 — Release 3.46.0 (release: 3.46.0)

**Releasable: yes.**

Release 3.46.0: the framework packs and publishes what is on the trunk.

### Session 429 — Choosing a model does not make a release run its suites again

**Releasable: no.**

Stop a model choice from making a release run its suites again. Where a tree or a surface is digested, the checkout's .vscode/settings.json is read with the keys `dabbler configure` writes taken out, so a whole run of record still stands for the release after a configure commit; every other key still counts, a file that does not parse is hashed whole, and a file holding only those keys digests as an absent one. The list of keys is stated once in settings.ts, where the settings path and table already live, and the configuration writer in config.ts is typed to it. The reported case is reproduced first, project-work-plan.md is read for whether it counts, and rows recorded before the change are worked out. The driving page and the changelog say so.

### Session 430 — Release 3.46.1 (release: 3.46.1)

**Releasable: yes.**

Release 3.46.1: the framework packs and publishes what is on the trunk.

### Session 431 — A reviewer that answered nothing has not reviewed

**Releasable: no.**

A reviewer's reply that says nothing stops being recorded as a review. The one dispatch both reviewing roles go through treats an empty reply as a failed call: it is made once more to the same reviewer, and empty twice is a stop that names the model asked for and the model that answered, with no round written, none spent and no finding for the author to answer. The Auxiliary Reviewer's empty reply, recorded today as every finding UPHELD, is refused by the same code. A session that already carries such a round gets a whole review next: the row is not a baseline, its placeholder finding is not owed by the author or shown to the reviewer, and the next round shows the whole diff and says `full`. The recorded row is left as it is. The page on driving a session and the changelog say so. No verb, setting or record is added.

### Session 432 — Release 3.46.2 (release: 3.46.2)

**Releasable: yes.**

Release 3.46.2: the framework packs and publishes what is on the trunk.

### Session 433 — The Mechanic is not called unless somebody turns it on

**Releasable: no.**

Make the Mechanic off unless a repository or a machine names `unattended` or `attended`. Where it is off, a stop goes straight to the person, its ways on do not name the Mechanic, the Configuration and the Work Explorer show no Mechanic row or action, and the managed guidance and the consult brief do not mention it. Where it is named it works as today, and `configuration explain` and `configuration options` keep every row. The pages say it is retired and what a stop now does, and the kinds of stop the Mechanic was called at are walked to their ways on with it off. The rescues are read from the run records first and listed in the first step's report. Nothing of the Mechanic's code, tests, settings or log is deleted.

### Session 434 — A long job, and an unanswered instruction, say how they are going

**Releasable: no.**

Make a long job and an unanswered instruction say how they are going. A suite's job records the median time of its recent passing runs, and the Dabbler terminal gives it when the suite starts. While a job prints nothing the terminal says, at most every 30 seconds, how long it has run against that time, and after three minutes of nothing how long it has been quiet. The terminal, `dabbler status` and the Work Explorer's row for the step in hand say who owes the next move, since when, when the author was last seen to change a file, and that the framework cannot tell whether the author is working where it cannot. The pages say how to make a quiet test runner speak. Nothing is stopped, retried or restarted by any of it.

### Session 435 — The author's effort and context size are chosen, and are what the engine is given

**Releasable: no.**

The author's effort and context size become two choices a person makes where they choose the authoring model, and what is chosen is what the engine is launched with. Each engine's launch is measured first: Claude Code takes --effort and has no context option, the Copilot CLI takes --reasoning-effort and --context and its seat says, free, which values each model takes, and Codex is not installed here and is recorded as not measured. Each choice is read as the authoring model is (a flag on the call, this checkout's settings, the machine's preferences), written by dabbler configure, explained by dabbler configuration explain, and shown in the Configuration pane with what a higher value costs. A value the engine or the model does not take is left out of the launch, said in one line before work begins, and recorded as asked for and not used; no start is refused over either choice. The seat's launch is proved with one short call for each choice.

**Amended after acceptance:**

- 2026-12-23 — step 'extension-pane': its files: The pane imports the two rows' commands and the choice's type from the router, so its index exports them; solutionTreeModel.test.ts needed no change (claude-code (anthropic, claude-opus-5-6))

### Session 436 — Release 3.47.0 (release: 3.47.0)

**Releasable: yes.**

Release 3.47.0: the framework packs and publishes what is on the trunk.

### Session 437 — Every review round is of the whole change

**Releasable: no.**

Every verification round is built as round 1 is: the session's whole change, measured from the commit the session started on, with the earlier findings, what the author answered to each, and any judgment. The cost was measured first, on 345 sessions of this machine's records that needed two or more rounds: sized by round 1's own rules, the whole change at round two is 67K characters at the median and 264K at the 95th percentile, against 15K and 50K for what round two was shown, and 1 session in 345 (0.3%) is over the 600K limit, so the session goes ahead. What only a later round needed is then removed: the fix-delta evidence and its phase, the stand-in baseline with `verify reanchor`, and session 431's special case for an empty review on record. The pages and the changelog say what a round is shown.

### Session 438 — The reviewer says whether the work serves the plan, and a plan's references travel

**Releasable: no.**

The reviewer is told that substantial work serving nothing the plan section asks for is a serious finding, where today it is a nit that never changes a verdict. Above the change it is shown at most five one-line warnings, each only where it applies. Two of the five are shown today in some form (code files no test is named after, as a list; the plan changed during the session, as both texts) and one only under the maintenance posture (what the project builds for); the session adds the missing ones and says all five as single lines gathered in one place, which rounds.ts asks for. A plan section's Refs: line is copied, unread, onto the session's row in sessions.json and into the session's commit message, and the consult brief says how to write one.

**Amended after acceptance:**

- 2026-12-24 — step 'refs-line': its files: The end-to-end walk proves the Refs: text reaches the real commit (claude-code (anthropic, claude-opus-5-6))

### Session 439 — A Google account out of credit pauses for funds, and a Copilot session's cost can be read

**Releasable: no.**

Two faults found at the stop after 436 are fixed. An HTTP 402 from any vendor is read as a spent balance, so the call is not tried again and the session pauses for funds; Google's plain 429 rate limit keeps its retries. Version 11 of the Copilot usage store joins the versions `dabbler seat-cost` accepts. This machine's store was checked first, reading only: 7,310 usage events, no event id held twice, a unique index on session and event id, and no two rows alike among those written before event ids existed, so the plain sum is still the cost and no counting rule is added. Versions nobody has checked, 8 to 10 among them, stay refused. The one sentence in the driving guide that says version 11 cannot be read is corrected, and the changelog says both changes.

### Session 440 — An engine and its model are chosen together, and a session in flight keeps its own

**Releasable: no.**

An engine and its authoring model are kept together. Saving an authoring model in a repository that names no engine saves the engine that model was checked for in the same write, and the answer says both. The machine's default authoring model is read only where the engine in force is the machine's default engine; beside another engine no model is named, as when nobody has chosen one. Starting a session already in flight without naming a model leaves the model on its row as it is, and naming a different one is refused as today. The driving guide and the changelog say so. No new setting, question or repair of repositories that already hold a model and no engine.

### Session 441 — A model named with an engine is checked against that engine

**Releasable: no.**

Where a `dabbler configure` call names an engine, the authoring model and the Mechanic's model on that call are checked against that engine's list instead of the list of the engine already in force. Where the call names no engine, the check is as today. A refusal writes nothing, neither the engine nor the model. The changelog says so. The reviewers' models, a model left behind by an engine change, and any new setting, flag or question are out of scope.

### Session 442 — A step is reported done or blocked, and nothing is run or refused at it

**Releasable: no.**

A step of a session becomes an id and an ask, and its report is taken as done or blocked with a note. First the session reads this machine's run records and writes down every step report a check or a named test refused, and whether the session's final run would have caught the same failure. Then: a work plan needs no files and no checks for a step, and one that carries them is accepted and they are ignored; a report runs nothing and compares nothing, and is refused only where it answers a question that is not the one outstanding; a blocked step is shown as blocked in the Work Explorer and the next step is handed over, unless the author says no step can follow; the author replaces, splits, joins or reorders its remaining steps with a one-line reason, with no person and no stop. The stop after three refusals of a step, the repair recorded by hand (`session rebaseline`), the refusal of a step file git ignores, and the verb and rules for changing a step's files and checks are removed, and the managed guidance, the docs and the changelog say what a step now is. The build-target rule of a maintenance repository is untouched where it is held before a review round; it is no longer also run at a step. The step hand-off, the instruction file, the answer command, the checks before a round and the final test run are out of scope.

### Session 443 — The build, the lint and the tests run once, after the review passes

**Releasable: no.**

Run the declared build, type-check and lint commands and then the project's suites once, after the review passes, on the files to be committed, and nothing of them before or between review rounds. First the session reads from this machine's records how often a check before a round and a suite after a passing review were red and what each cost, and shows whether a passed result can be typed. Then a failing command or suite becomes one fix step carrying its output, followed by a whole review and the run again; a result of record is written only by the framework's own run; and the refusals that guarded the old order are removed and listed.

**Amended after acceptance:**

- 2026-12-24 — step 'no-typed-result': its files: The tests and one caller that named the removed command change with it (claude-code (anthropic, claude-opus-5-6))
- 2026-12-24 — step 'one-run': its files: the files the single run after the review changed (claude-code (anthropic, claude-opus-5-6))

### Session 444 — Release 3.48.0 (release: 3.48.0)

**Releasable: yes.**

Release 3.48.0: the framework packs and publishes what is on the trunk.

### Session 445 — Release 3.48.0 (release: 3.48.0)

**Releasable: yes.**

Release 3.48.0: the framework packs and publishes what is on the trunk.

### Session 446 — A commit of the framework's own records does not make a release owe a review

**Releasable: no.**

A session whose only commits are of the framework's own record files still counts as having changed nothing, so a release during which those files were committed by hand no longer owes a review it cannot have. readNoChangeFacts reads the paths touched by every commit between the session's starting commit and HEAD, and judgeNoChange passes when each is one the framework writes for itself, by the existing isSetBookkeeping and isSessionRecordPath. A commit touching any other path, a history that cannot be read, or a starting commit no longer behind HEAD still counts as a change. The driving page and the changelog say so.

### Session 447 — What a person owes is one list, shown in one place

**Releasable: no.**

Build the one place that shows what a person owes, read only, from the stops that exist today. The router gains one view, `dabbler view owed`: every item a person owes in the repositories it is given, as data -- the session, its kind, one plain sentence, since when, the detail, the whole of it as a page, and each way on exactly as the stop's own message names it, taken from the one rendering of a stop (`renderStop`). Items are grouped as decisions (present, empty until session 448) and blocked work. `dabbler status` prints the same list. VS Code shows it in a third panel below the Work Explorer, titled for the session, hidden when nothing is owed, with the count on the extension's icon; each way on is an action on its item. Visual Studio shows the same list in its Work Explorer window and runs the same commands. No stop changes, no message is removed, nothing can be ticked, and no decision is taken.

### Session 448 — A person approves an open item or sends it to a session, and held work is not pushed

**Releasable: no.**

Build the path by which work beyond the plan that the author wants to keep reaches a person, beside today's stops and reached by nothing else. The reviewer names such work with a category of its own; where the author rejects that finding it goes to no judgment and no stop, and the reviewer's next reply writes a card for it (a question, the plan sentence it turns on, its concern, where the changed lines are) to which the framework adds the author's reason. A session with an open card runs its tests, commits, does not push, and closes; its row in sessions.json records finished, passed, approved, committed and pushed apart, with its cards. Every place the framework pushes asks one rule whether the push is held. A person chooses Approve or Insert session on each card in the panel of either extension, and one Apply says what will happen, checks that nothing changed since the cards were shown, and acts on the decided cards only, through the router's in-process contract; no command-line verb takes a decision. All approved: the framework pushes, and the record names the person. Any sent to a session: once every card is decided, one section listing them is inserted next in the session plan and committed, and both commits are pushed when that session passes. A start past an undecided card and a release with any open card are refused. The path is walked three ways.

### Session 449 — After three rounds a session finishes held, and the endings at the cap go

**Releasable: no.**

The review loop gets one cap and one ending. The default cap becomes three rounds. When the rounds are used up, every serious finding still open, a final test run still failing, and any change no round read each become a card like session 448's, and the session finishes held: tested, committed, not pushed, closed. The author still answers the last round, so its reason is on each card and a rejection the reviewer kept is still judged at once; an overruled finding gets no card. Below the cap, a dispute the Auxiliary Reviewer cannot be reached for, or one about a change to the plan, becomes a card and the session carries on. What the old cap needed goes: the review past the cap, the unresolved and disputed endings, `verify reopen` in both forms, `verify person-review`, `verify adjudicate`, `verify judge`, `--max-rounds` and the cap's amendment; each refuses with what to do now. A closed session that no review accepted gets a card when a release starts, so the release has a way on. A waiver of a stop where no review could be made finishes the session held with a card. No round is recorded differently for old sessions.

### Session 450 — A large change's review fits the reviewer, and the guide says what a round is sent

**Releasable: no.**

Make a large change's review fit the reviewer it is going to. The context around each changed line is narrowed (24, 12, 6, 3 lines) until the whole prompt, not the evidence alone, fits the window the call is really checked against; the existing AI_ROUTER_VERIFY_MAX_EVIDENCE_CHARS variable still caps the evidence where a person sets it, and where nobody does the evidence has no separate number of its own. A change still too large at the narrowest context stops with how large the prompt is, how large it may be, and the two ways on (a smaller session, or a reviewer with a larger window), and not as a reviewer that could not be reached. The guide pages that say a later round is sent only the fix are corrected: every round is sent the whole change.

### Session 451 — A plan changed while a session runs is a card a person approves

**Releasable: no.**

Make an edit to a running session's plan section a proposal a person approves on a card. The framework keeps three texts apart: the section at the start commit, the section a person last approved (kept on the session's row with who and when), and the section as the file reads now. A difference between the last two is one card in the Waiting on You list, showing both side by side. While the session runs the card can be approved at once, for exactly the text it showed; the author is told with the difference at its next instruction, the reviewer is shown the approved text with the start text beside it, and a pass given against an earlier text does not stand and buys no extra round. Once the final run has started, approval waits for the close. A difference nobody approved by the land goes on the session's row as a card, so the session finishes held and unpushed; approving it then keeps the new text, and sending it to a session puts the section back as last approved and gives the inserted session the proposed text in full. The refusal of `dabbler session plan` in a running session and the special handling of disputed findings about a plan change are removed.

### Session 452 — Release 4.0.0 (release: 4.0.0)

**Releasable: yes.**

Release 4.0.0: the framework packs and publishes what is on the trunk.

### Session 453 — A Microsoft reviewer's prompt is held to Microsoft's window, and a window on an older extension says to reload

**Releasable: no.**

Hold a prompt sent to a Microsoft model through the Copilot seat to Microsoft's own window instead of the 200,000-token default, and make a VS Code window still running an older build of the extension say to reload rather than call a sound record unreadable. The window is read from the seat's own model list, which bills nothing: provider_defaults gains a microsoft entry with max_context_tokens and nothing else, and the comments saying the seat reads none of that block are corrected. In the extension, the shared launcher says which build it runs; where that is not this window's own build, a session record the window cannot read is shown as Reload this window with both versions, and otherwise it is shown as unreadable, as today. How a prompt is sized, narrowed or refused does not change, and no record changes.

### Session 454 — The Mechanic's code, and two features nothing uses, are deleted

**Releasable: no.**

Delete the Mechanic -- its launch, attempts, log, brief, settings, terminal lines, extension surfaces and tests -- and the two verification features nothing calls, `verify step` (open, close, status, amend) and `verify prepare`, with their records and tests. A checkout or machine that still names `dabbler.mechanic` or `dabbler.mechanicModel` starts as usual and is told once at session start that the setting is retired; nothing is read from it. `verify step guard-commit` stays: it is not one of the unused verbs, because the pre-commit hook in every bootstrapped repository runs it, and a hook naming a missing verb would refuse every commit there. A tree that moves after the land still goes back to verify and is reviewed, with no log entry asked for. Existing Mechanic logs and transcript pages are left as they are, and records that carry Mechanic rows still read. The report gives what the records since 3.47.0 show and the router's source lines, exit codes and tests before session 433 and now.

### Session 455 — The ten rules are one file, and every refusal names its rule

**Releasable: no.**

Write the ten rules and the five warnings to docs/rules.md, make every policy stop and refusal in the router say which rule it serves with that rule's sentence, add one lint check that fails on a stop or refusal with no rule number (unless it is a listed operating problem) and on a number the file does not have, and say in docs/rules.md and AGENTS.md what adding a rule needs. A refusal that serves none of the ten is removed or brought to the operator.

### Session 456 — Code committed outside a session is an item a person decides

**Releasable: no.**

Make code committed outside a session visible as one item a person decides. Every commit the framework makes on a branch carries one trailer line. A session start reads the commits since the last one looked at, and lists each that has no trailer and changes a file outside the sessions root and the session records; it refuses nothing. All of them not yet decided are one item in the decisions group of the owed list, belonging to the repository and to no session. A person approves it with a reason, recorded with their name, or sends it to a session inserted next in the plan, whose review starts before the oldest of those commits. A release refuses while the item is open. Rule 1 and the managed body say that code changes happen in a session.

### Session 457 — Release 4.1.0 (release: 4.1.0)

**Releasable: yes.**

Release 4.1.0: the framework packs and publishes what is on the trunk.

### Session 458 — The router says a session ended, and says every notice to the desktop

**Releasable: no.**

The router's half of desktop notifications. The message contract becomes a JSON Schema beside the router's others. The Dabbler terminal raises a third notice, `ended`, once, when a session it saw open reaches a final state; the Visual Studio extension takes that notice in place of its own derivation from phase lines, and VS Code shows no pop-up for it. A new module, desktopNotice.ts, writes every notice that is news to the named pipe \\.\pipe\dabbler-notify-v1 on Windows, never blocking or failing a session; where nothing listens the terminal says so once per run. One machine-level preference turns it off, and each interface tells the terminal which host it is and which folder it has open.

### Session 459 — The Notifier shows each notice as a toast, with a chime

**Releasable: no.**

Build the Dabbler Notifier under tools/dabbler-notifier/, in C# on .NET 10: a tray program the desktop user starts, which reads the notices session 458 writes to the local pipe dabbler-notify-v1 and shows each as a Windows toast under the name Dabbler, with a chime. Three projects, laid out as the Visual Studio extension's are and added to the solution at the root: Dabbler.Notifier.Core (the contract parser, the repeat and chime-rate rules, the notification-center entry, the WAV volume, the settings file, the log and the pipe listener), its tests, and Dabbler.Notifier (tray icon with Exit, the toast and the per-user app identity, playing the chime). Any signed-in account may write to the pipe and the network logon group may not; a message is at most 4 KB read within 2 seconds, parsed strictly, and dropped and logged when it does not match. The tests become a declared suite in dabbler.yaml and a step in the Test workflow, so the run of record and CI cover the new folder. AGENTS.md's sentence on where C# lives is widened to name this folder, media/README.md records where the chimes come from, and the design page and the changelog say what was built. No tray menu beyond Exit, no mute, no zip and no action on a click: those are sessions 460 and 461.

### Session 460 — The Notifier has a tray menu, ships as a zip, and is walked across two accounts

**Releasable: no.**

Give the Dabbler Notifier its tray menu, ship it as a zip, and write the walk that proves it across two accounts. The menu offers mute for an hour, mute until turned back on, volume from 10 to 100 percent with a sample chime, a test notification, start with Windows through the current user's Run key only, open the log, and exit; each choice is kept in the settings file session 459 made, and a muted message is logged but neither shown nor sounded. What is decided stays in Dabbler.Notifier.Core with its tests: the mute rule and the log line in NoticeRules, saving in NotifierSettings, and the Run key in one new small class. A new workflow started by the release tag builds the program unsigned, and for a final tag with a green Test run attaches it as a zip to a GitHub Release for that tag, the repository's first. The quick start gains a short section on the Notifier, including signing it with an organization's own certificate; the design page and the changelog say what was built; and a page under docs/uat/ gives the two-account walk and records only what was really seen, naming what still needs a person. No action on a click, no installer, no signing in the pipeline.

### Session 461 — A click on a notice brings its window forward

**Releasable: no.**

A click on a Dabbler notification, on its pop-up or later on its entry in the notification center, brings forward the VS Code window it came from. A pure rule in the Notifier's core library picks the one window whose title ends with "Visual Studio Code" and holds the notice's workspace name as a whole segment, or none; the tray program lists the desktop's windows, applies the rule, restores the window if it is minimized and asks for the foreground, or logs why it did nothing. Only a notice from the vscode host is acted on. The design page, the walk page and the changelog are brought up to date.

### Session 462 — An instruction left waiting too long is said on the desktop in every session

**Releasable: no.**

The Dabbler terminal raises the instruction-overdue notice itself, in every session, from the watcher it already asks: where the answer is an outstanding, unanswered instruction over a still tree past the threshold, the watcher line is joined by one notice through the existing raise(), so the editor's warning and the desktop toast both come from it, once at each multiple of the threshold. The terminal's reading of the older loop's instruction-overdue rows is deleted, so there is one source. The design page, the guide, the quick start, the walk page and the changelog say so, and the overdue part of the walk is walked with an ordinary session on one account. No new setting, no change to the message contract or to the Notifier.

### Session 463 — Release 4.2.0 (release: 4.2.0)

**Releasable: yes.**

Release 4.2.0: the framework packs and publishes what is on the trunk.

### Session 464 — Two notices sent together are both shown

**Releasable: no.**

Make two notices sent close together both reach the desktop. First measure, with two scripted sessions pausing together, which part of the writer's connection was late and what its process was doing. Then the Notifier's pipe takes a message at the end of its line, without waiting for the writer to close, and gives a connection that sent no whole line ten seconds instead of two; the router hands its message to the connection when it opens it, and no timer of its own gives up a made connection before the message is written; and the Dabbler terminal says once in a session that a notice was tried and not taken. Part 4 of the walk page is walked ten times by script on one account, and the design page, the walk page and the changelog say what is now true.

**Amended after acceptance:**

- 2026-12-28 — the session's section of the session plan: a person approved the edited text from its card (darndestdabbler)
- 2026-12-28 — the remaining steps, replaced: walk-part-four, docs-and-changelog -> walk-part-four, second-chime, docs-and-changelog: The person approved a sixth step in the session's plan: a second chime is heard (claude-code (anthropic, claude-opus-5-6))
- 2026-12-28 — the session's section of the session plan: a person approved the edited text from its card (darndestdabbler)

### Session 465 — The guide says how to set up desktop notices

**Releasable: no.**

Write the guide page that takes a person from nothing to a first desktop notice, with one Windows account or two, and says what to do when nothing shows or sounds. Link to it from the guide's list, the Configuration page and the quick start, so nothing is said twice. Correct the walk page so the words it gives the AI ask for something that can be done, and record the two-account walk of part 4 on 2026-12-28. Refuse `dabbler session report --blocked` and `--done` with one sentence that gives the right spelling. The operator reads the page before the session ends.

### Session 466 — Release 4.2.1 (release: 4.2.1)

**Releasable: yes.**

Release 4.2.1: the framework packs and publishes what is on the trunk.

### Session 467 — A suite runs only when the session changed what it covers

**Releasable: no.**

After the review passes, run a suite only where the session changed a file it covers. One function in testEvidence.ts decides which suites the session owes, from the change the reviewer was sent; the run of record, the land and the close all ask it. A changed document counts only for a suite that covers it by name or covers a folder of documents and pictures only, and a change to dabbler.yaml counts for every suite. A suite that is not run is said in the Dabbler terminal and kept on the session's record. What a release runs does not change, and is checked. Rule 6, the guide, the schema reference and the changelog say the new rule, and the answers for three past sessions of the chromatic-notation-trainer are worked out in a scratch copy and noted.

### Session 468 — Release 4.3.0 (release: 4.3.0)

**Releasable: yes.**

Release 4.3.0: the framework packs and publishes what is on the trunk.

### Session 469 — The framework's line does not clear a commit by itself

**Releasable: no.**

Make the check for commits made outside a session believe this repository's record and not the line in a commit message. A commit that carries `Dabbler-Commit: framework` is passed over only where it changes nothing but the record's files, or where sessions.json accounts for it: a session's row names it, or the record's own mark already covers it. The framework makes four kinds of commit outside a session that the record says nothing of today (changes a person had committed at a start, a version stamp, a configuration choice, and a refresh of the managed files by bootstrap); each is accounted for in sessions.json when it is made, with no change to the record's schema, so that none of them is listed to a person. The check starts where it starts today, and the guide and the extension's changelog say what clears a commit.

### Session 470 — A person who is not the main line's author has a line of their own

**Releasable: no.**

Give a person whose git name is not the main line's author a line of their own: a folder under the sessions root named from the git name, with its own plan, state, logs and numbers from 1. The first start by a new git name says which line to choose, the choice is an option on `dabbler session start`, and it is kept in that checkout under .dabbler/. Because a checkout is on one line at a time, the sessions root, the working record, the round refs and the transcripts are all found from that one kept answer, and the main line's stay where they are. A line's sessions are written with its name, a line writes neither the project work plan nor the change log, a release is refused on it under rule 10, and the consult brief and `dabbler status` name the line they read.

### Session 471 — Settle what session 470 left to a person

**Releasable: no.**

Settle the card session 470 left: a start no longer silently carries on a session another person started. A session's row records the git name that started it (startedBy), and where the session in flight on the main line was started by somebody else, a start is refused with the two answers it already has, --line own and --line main, saying that the second carries on that person's session. The same holds where the start's own pull is what brings that session in. A session the same person started, and a row written before the name was recorded, are carried on as before.

### Session 472 — A line's sessions are accepted when they merge, by the record

**Releasable: no.**

When a person's own line of sessions is merged into the main line, a start on the main line accepts the sessions their rows say a reviewer passed and whose transcript pages are there, and lists the others in the existing Waiting on You item for commits made outside a session, named by line and number with the reason. A merge commit is matched exactly to the commit each row names; a squash is accepted on the passed rows that arrived with the code, and the record says which of the two it was. A release already refuses while that item is open, and a test shows it does for a merged line's session. The guide and the changelog say so, and rule 10's sentence is read against it. No new verb, item or choice is added, and no transcript's text is read.

### Session 473 — Both extensions start and show a person's own line

**Releasable: no.**

Both extensions show a person's own line of sessions and start on it. The router's Work Explorer data names the line each repository row is of and lists the repository's other lines below it, closed and read-only: an other line's rows come from its committed state and plan alone, never from this checkout's run records, and offer only what opens a file. The question `session start` already asks a git name new to the repository becomes two ways on in the start's JSON answer (own line, main line), which both extensions ask as a dialog with two buttons, so neither works a line out for itself. The places in each extension that read the main line's folder or expect a bare session number are corrected to use the line the checkout is on. Besides the files in the session's scope this touches the router's start answer (session.ts, cli/session.ts), the progress reading (progress.ts), the watched files (views/follow.ts) and the Work Explorer schema, because the data and the question come from there. A repository with one line looks as it does today. No session is started on another person's line, there is no merged list of lines, and the Solution Explorer is unchanged.

### Session 474 — Two lines are walked, and the guide says how a team works

**Releasable: no.**

Walk two people's lines of sessions in a scratch repository: two git names run two sessions each on a branch of their own, one of the four ends at the round cap, and both branches are merged into the main line with merge commits. Record on docs/uat/uat-two-lines.md, for each merge, the conflicts on record files apart from code, what the next start on the main line listed, and what a release then said. Fix a small fault that stops the walk, or insert a session for a larger one. Write docs/guide/teams.md, the page that tells a team how to work, with the sentence for a contributor's CONTRIBUTING file; replace the guide's old one-branch-only sentence with a link to it; and correct the page after the operator has read it.

**Amended after acceptance:**

- 2027-01-01 — the remaining steps, replaced: settle-what-the-walk-found, write-the-team-page, replace-the-old-sentence, operator-reads-the-page -> write-the-team-page, replace-the-old-sentence, settle-what-the-walk-found, operator-reads-the-page: Settling the fault the walk found waits for a person's decision, so the pages are written first (claude-code (anthropic, claude-opus-5-6))
- 2027-01-01 — the session's section of the session plan: a person approved the edited text from its card (darndestdabbler)

### Session 475 — Release 4.4.0 (release: 4.4.0)

**Releasable: yes.**

Release 4.4.0: the framework packs and publishes what is on the trunk.
