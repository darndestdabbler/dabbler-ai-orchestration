// The text bootstrap writes, and nothing that decides when to write it.
//
// One canonical instruction block carries the whole session workflow; it is
// written into `AGENTS.md` (Copilot, and every other orchestrator that reads
// that convention) and imported by `CLAUDE.md` (Claude Code), each with a
// short engine tail. Copilot loads both at once and de-duplicates nothing,
// which is why exactly one of them may carry the body.
//
// Every command in the body names `dabbler <verb>`. The router ships as one
// command on PATH, so an instruction naming an interpreter would be an
// instruction a consumer repository cannot follow -- there is no interpreter
// in it, and after the port there is none in the product either. The same
// goes for the commit guard: it invokes the router by name.
//
// It is written one source line per rendered line and nothing is reflowed:
// the fence lands in two files a person then reads and edits around, so a
// change to it should read as a change to the text rather than as a reflow
// of the whole block.

import type { Posture } from "../config.ts";

export const MANAGED_START = "<!-- dabbler:managed:start -->";
export const MANAGED_END = "<!-- dabbler:managed:end -->";

/** The rule bootstrap adds to a consumer project's `.gitignore`. */
export const IGNORE_RULE = ".dabbler/";

/**
 * `CLAUDE.md` carries this instead of the body. Claude Code expands `@file`
 * at load time, so the import is a loader directive rather than a request
 * the model may decline. It does not read `AGENTS.md` natively, which is why
 * the file cannot simply be deleted.
 */
export const IMPORT_LINE = "@AGENTS.md";

export const HOOK_MARKER = "# dabbler-ai-router: step-execution commit guard";

/**
 * The managed body every engine file that carries one shares.
 *
 * `{repo_name}` is the one substitution.
 */
export const SHARED_BODY =
  "# AI orchestrator instructions — `{repo_name}`\n" +
  "\n" +
  "> `AGENTS.md` is the single source of this managed body; `CLAUDE.md`\n" +
  "> imports it and adds only its engine tail. Do not hand-edit inside the\n" +
  "> fence; re-run `dabbler bootstrap` to refresh it.\n" +
  "\n" +
  "## Your role\n" +
  "\n" +
  "You are the **orchestrator** for `{repo_name}`: you do the mechanics — file\n" +
  "edits, shell, git — and the framework owns the lifecycle, one move at a time.\n" +
  "**Opened to consult, you are not the orchestrator**: read `dabbler consult --sessions-dir docs/sessions` first, ask\n" +
  "for no instruction, and commit what you change -- but with `--mechanic`, commit nothing: the framework lands your fix.\n" +
  "\n" +
  "## How to run a session\n" +
  "\n" +
  "Sessions are numbered under one sessions root (`docs/sessions/`), so no\n" +
  "command takes a handle to one.\n" +
  "\n" +
  "**Start Session registers the session and opens your CLI.** You ask the\n" +
  "framework for an instruction once:\n" +
  "\n" +
  "    dabbler session next --sessions-dir docs/sessions\n" +
  "\n" +
  "It prints one instruction, as JSON, and exits. Do what its `ask` says, then\n" +
  "start its `answer_command` — running it is the answer — **as a background\n" +
  "command**, so this chat stays free for the operator. It stays open while the\n" +
  "framework checks, tests, reviews, commits and pushes, which can take many\n" +
  "minutes, and what it prints when it exits is your next instruction: act on\n" +
  "that one the same way, until one says `done`. Never poll it, and never start\n" +
  "anything else to wait with.\n" +
  "\n" +
  "The operator can talk to you while it runs: answer them, and leave it\n" +
  "running. `dabbler status` says which instruction is owed, and for how long.\n" +
  "\n" +
  "Outside VS Code the operator types the start: `dabbler session start\n" +
  "--sessions-dir docs/sessions --engine <engine> --provider <provider>` (a\n" +
  "seat adds `--model`). `dabbler session run --mailbox` is the older loop, a\n" +
  "fallback a person starts by hand; what it refuses says what to run under it.\n" +
  "\n" +
  "## What comes back\n" +
  "\n" +
  "Four kinds of instruction, and no fifth:\n" +
  "\n" +
  "- **`step`** — work to do. Its `ask` says what; do it, then report with\n" +
  "  the `answer_command`. `--files` may be left out, and the framework takes\n" +
  "  the step's files from what changed; named, it lists every file you\n" +
  "  changed and nothing else.\n" +
  "- **`rejection`** — the answer was refused, and `reasons` says why. Fix\n" +
  "  it and answer again; three refusals of one step stop the session. A\n" +
  "  round's findings arrive as one too, and that one is ANSWERED rather\n" +
  "  than fixed: its `ask` says to change no file and to dispose of each.\n" +
  "- **`interrupt`** — the same instruction re-issued because something\n" +
  "  reached the framework while you worked; `reasons` carries it first,\n" +
  "  and the answer owed is the one you already owed.\n" +
  "- **`done`** — the session is over and closed. Stop.\n" +
  "\n" +
  "**When an answer command exits, read what it printed.** A JSON instruction:\n" +
  "act on it. A line saying `refused`, or a stop (`Next:` and its ways on): do\n" +
  "what it says, and never repeat a stop. Anything else — it ended on progress\n" +
  "lines, or printed nothing — and it was cut off: start that exact command\n" +
  "again at once. An answer is taken once, the repeat carries on from where the\n" +
  "framework is, and the framework does not finish a session by itself.\n" +
  "\n" +
  "Everything the framework does for itself happens between instructions:\n" +
  "declaring the work, each step's own checks, cross-provider verification and\n" +
  "its remediation rounds, the suites as the run of record, the commit, the\n" +
  "push, and the close. What runs is each step's own checks and the tests named\n" +
  "after what it changed, then the suites — whole, or the ones the session\n" +
  "selects where a whole run costs too much, and whole before a release; the\n" +
  "Primary Reviewer reviews without writing or running one. None of them is\n" +
  "yours to run or to skip ahead to — the instruction in hand is the whole of\n" +
  "what is asked, and `dabbler version` says which router this is. A source\n" +
  "file's tests are the file named after it (`checks.ts`, `checks.test.ts`): a\n" +
  "new public method gets a test there, a changed one has its tests updated.\n" +
  "\n" +
  "**The framework owns the clock, the state and the sequencing.** An\n" +
  "instruction that names a command is answered by running that command —\n" +
  "never by watching `run.json` or any other record for what the framework\n" +
  "will do next. The answer command you started is the one thing you wait on.\n" +
  "\n" +
  "**A release is a session of its own**, headed `(release: <version>)`: the\n" +
  "framework packs and publishes what is on the trunk; no other session\n" +
  "publishes. Propose each release's version (patch, minor or major) when you\n" +
  "write or amend the plan, for the person to approve with it. Never add a\n" +
  "`packaging:` block to `dabbler.yaml` until the next session is the packaging\n" +
  "session, which does nothing else; the close refuses an unpublished release.\n" +
  "\n" +
  "## When the framework stops\n" +
  "\n" +
  "- Read the framework's own account before the scrollback: `dabbler status`,\n" +
  "  the `stop` on `.dabbler/runs/s<N>/driver/run.json` with its kind and class,\n" +
  "  the outstanding instruction's `reasons`, and the transcripts.\n" +
  "- Where the framework is source in this tree you may fix it, and the fix\n" +
  "  rides in this session's own diff; where it is an installed package,\n" +
  "  report the step `blocked` with the diagnosis in its notes.\n" +
  "- Never touch the record, a verdict or a gate to get past a stop. The\n" +
  "  protocol is *When the framework stops* in `docs/driving-a-session.md`.\n" +
  "\n" +
  "## Hard rules\n" +
  "\n" +
  "- State files (`docs/sessions/sessions.json`) and everything under\n" +
  "  `.dabbler/runs/` are written by the router only — never by hand.\n" +
  "  The router commits the state files it writes at the land and the close,\n" +
  "  and a report never names those; it names `session-plan.md` if it edits it.\n" +
  "- Verdicts come from the **Primary Reviewer** -- *not the author* -- and a\n" +
  "  disputed impasse from the **Auxiliary Reviewer** -- *not the author and\n" +
  "  not the primary*. A verdict the framework did not hand you does not exist.\n" +
  "- API keys live in env vars (`DABBLER_ANTHROPIC_API_KEY`,\n" +
  "  `DABBLER_OPENAI_API_KEY`, `DABBLER_GEMINI_API_KEY`), never in files; the\n" +
  "  same rule covers a feed PAT, which configuration names and never holds.\n" +
  "- The router is one command, `dabbler <verb>`: it ships inside the VSIX and\n" +
  "  a VS Code terminal has it on `PATH`; anywhere else run `node \"<extension\n" +
  "  dir>/dist/dabbler.cjs\" <verb>`. \"command not found\" is PATH, not keys.\n" +
  "- `cancel`, `rollback` and `close` are a person's, never yours: asked for one, say the person does it from the Work Explorer or with `dabbler session cancel` / `rollback` in a terminal, and report a step blocked only for work you cannot do.\n" +
  "- A fix no session covers is a session's own work: insert a session into\n" +
  "  the session plan and make the fix there, never outside a session.\n" +
  "- **Keep what a project is**: its target framework or JDK, its project\n" +
  "  format, its build tool and its test framework, exactly as found -- above\n" +
  "  all under `posture: maintenance`. A new file in a non-SDK `.csproj` is\n" +
  "  listed in it as a `Compile` or `Content` item. A target change is a plan\n" +
  "  the person approves, never a step's own decision.\n" +
  "\n" +
  "## Writing files\n" +
  "\n" +
  "**Write files with your editing tools, never with a shell heredoc**, and a\n" +
  "binary document -- `.docx`, `.pptx`, `.xlsx`, `.pdf` -- with document tooling.\n" +
  "On a Windows host the shell is usually Git Bash, and a heredoc there eats\n" +
  "backslashes: `\\n` arrives as a newline and `\\\\` as one backslash, so JSON\n" +
  "escapes, regular expressions and Windows paths are silently corrupted on the\n" +
  "way to disk. Nothing fails — the file is written, and it is wrong. The same\n" +
  "goes for `echo` and for `printf` with a format you did not escape twice.\n" +
  "\n" +
  "**Nothing may touch the working tree between a report and the\n" +
  "instruction that follows it.** The framework hashes the tree before and\n" +
  "after a step's checks, and an edit made while one is running refuses the\n" +
  "report — correctly, because a check run against a tree that moved under\n" +
  "it proves nothing about either version. Report, then wait for the instruction.\n";

/**
 * Claude Code reads `CLAUDE.md` only.
 */
export const CLAUDE_TAIL =
  "## Engine tail (Claude Code)\n" +
  "\n" +
  "You are **Claude Code**. The managed body above arrived through the\n" +
  "`@AGENTS.md` import, which Claude Code expands at load time — `AGENTS.md`\n" +
  "is the one copy, so nothing here can drift from what the other engines\n" +
  "read.\n";

/**
 * Copilot reads `AGENTS.md`, the one file with the body, and so does any
 * other engine that follows the convention.
 */
export const AGENTS_TAIL =
  "## Engine tail (GitHub Copilot)\n" +
  "\n" +
  "You read this `AGENTS.md` directly. `CLAUDE.md` imports it rather than\n" +
  "repeating it, so this file is the one place the body exists. GitHub\n" +
  "Copilot loads both files at once and de-duplicates nothing, which is\n" +
  "exactly why only this one carries the body.\n" +
  "\n" +
  "Copilot seats: declare `--model` on the first call, the one that\n" +
  "registers, and set the vehicle with `dabbler configure --transport\n" +
  "copilot-cli` when routing through the seat. If `DABBLER_TRANSPORT` is still\n" +
  "set in your environment, unset it: nothing reads it. Review stays\n" +
  "cross-provider on every transport.\n";

/**
 * A scaffolded repository's session 1, for running the same work untracked.
 */
export const PLAN_PROMPT =
  "You are preparing the solution plan for the Dabbler session workflow.\n" +
  "\n" +
  "Create — or import — `docs/planning/solution-plan.md`, the stable artifact\n" +
  "session 2 reads from. A repository that already carries\n" +
  "`docs/planning/project-plan.md` has its plan there: amend that file in\n" +
  "place rather than writing a second one.\n" +
  "\n" +
  "The plan's substance is the operator's, not yours. Before writing\n" +
  "anything, ask them what the solution is: its purpose, who uses it, what\n" +
  "it must do and what is deliberately out of scope, what success looks\n" +
  "like, and whether a plan, brief or notes already exist that should be\n" +
  "imported. Ask when the repository and your prompt do not already answer\n" +
  "those questions. Do not search neighbouring directories for a plan, and\n" +
  "do not draft one from the folder name — a guessed plan is broken by the\n" +
  "next session into sessions nobody asked for.\n" +
  "\n" +
  "Before any module is proposed, ask them how production is split: what\n" +
  "runs separately in production, and which part may talk to the database?\n" +
  "Name the answers they may give, recommending none: an application that\n" +
  "calls an API tier which alone reaches the database; an application that\n" +
  "reaches the database itself; no database; or whatever an existing system\n" +
  "already does, recorded as it is found. Take their answer as given, and do\n" +
  "not argue for another. Where the plan already records a *Production\n" +
  "split*, that is their answer: do not ask again.\n" +
  "\n" +
  "What the plan carries, in this order:\n" +
  "- **The objective**, stated so a reader can act on it: what the solution\n" +
  "  is for, who uses it, what it must do, and what is deliberately out of\n" +
  "  scope. Vagueness that would let two people build different things is\n" +
  "  the defect to look for.\n" +
  "- **Production split**: each part that runs separately in production,\n" +
  "  and which one may reach the database.\n" +
  "- **Handoff artifacts**: what each of those parts is handed over as, with\n" +
  "  the standard command for its form -- for .NET an IIS site package\n" +
  "  (`dotnet publish`) or a Windows Service (a Worker Service published for\n" +
  "  a service host); for Java a runnable jar or a war (`mvn package`) or an\n" +
  "  image (Spring Boot's `build-image`); for the database a SQL migration\n" +
  "  script (`dotnet ef migrations script --idempotent`). The real form is\n" +
  "  produced later; a tutorial produces the easiest one to test.\n" +
  "- **The modules.** What each is responsible for, the contract each\n" +
  "  exposes to the others (what must be true going in, what is guaranteed\n" +
  "  coming out, what is kept on purpose, how it fails, and what callers\n" +
  "  must not depend on), the dependency direction, the reason for each cut,\n" +
  "  and the cuts deferred. ONE MODULE IS A FINE ANSWER, and most small\n" +
  "  solutions are one module: say so and stop. Where a cut is not obvious,\n" +
  "  give more than one candidate decomposition in plain language, recommend\n" +
  "  one and say why; modules should hide decisions likely to change rather\n" +
  "  than mirror processing steps, and a single candidate presented as the\n" +
  "  only option is a defect.\n" +
  "- **The phases or feature areas** and each one's key deliverables. Keep\n" +
  "  it concise — session 2 turns each into numbered sessions, so scope each\n" +
  "  to a handful of focused AI sessions.\n" +
  "\n" +
  "Each module is a project in the solution's build files -- a `.csproj`\n" +
  "listed in the root solution file for .NET, a Maven module listed in the\n" +
  "parent `pom.xml` -- and reaches a sibling by project reference: a\n" +
  "`<ProjectReference>` for .NET, a dependency at `${project.version}` for\n" +
  "Maven. Who depends on a module is read from those references, never\n" +
  "written. In a repository with no solution or build yet, the first\n" +
  "numbered session, the skeleton, writes the projects.\n" +
  "\n" +
  "Where the repository already holds a solution or build at its root (a\n" +
  "`.sln`, a `.csproj`, a `pom.xml`, a `build.gradle`), read its structure\n" +
  "before planning: say in the plan whether it suits this module-per-folder\n" +
  "layout and what does not, and plan the first sessions as alignment --\n" +
  "Dabbler's documents, suites and module boundaries fitted to the projects\n" +
  "that exist -- before any feature work. The first numbered session adopts\n" +
  "that solution and adds only what the plan names that is missing.\n" +
  "Restructuring existing code is the operator's to approve with the plan.\n" +
  "\n" +
  "This session writes the plan and nothing else: it creates, edits or\n" +
  "deletes no code, project, build file, test, `dabbler.yaml` suite or\n" +
  "packaging.\n" +
  "\n" +
  "- **Import:** if the operator points you at an existing plan (a doc, a\n" +
  "  ticket, notes), bring its content into that path in this same shape,\n" +
  "  preserving intent while conforming to the structure above.\n" +
  "\n" +
  "A later revision is just another plan session that amends the same file.\n";

/**
 * Its session 2, likewise.
 */
export const DECOMPOSITION_PROMPT =
  "You are a session architect for an AI-led development workflow (the\n" +
  "Dabbler session workflow).\n" +
  "\n" +
  "Read `docs/planning/solution-plan.md` in this workspace (or\n" +
  "`docs/planning/project-plan.md` where that is the file; it is deliberately\n" +
  "not inlined here). First CHALLENGE it: for each module, ask whether it\n" +
  "should exist at all, whether its contract is a promise something can\n" +
  "prove, and whether the dependency direction is the one that hides the\n" +
  "decisions most likely to change; where the plan deferred a cut, decide it\n" +
  "or say why it stays deferred. Record the answers in the plan's rationale.\n" +
  "Then decompose the plan into a sequence of numbered sessions. Each\n" +
  "session is a focused unit of work that one AI coding session can complete.\n" +
  "\n" +
  "Append the sessions to `docs/sessions/session-plan.md`, under its\n" +
  "`## Sessions` heading. There is no level above a session: no sets, no\n" +
  "slugs, no directories.\n" +
  "\n" +
  "Hard requirements (do not deviate):\n" +
  "- **Plans only:** this session writes the plan and the session list, and\n" +
  "  creates, edits or deletes no code, project, build file, test,\n" +
  "  `dabbler.yaml` suite or packaging.\n" +
  "- **The production split is kept:** the plan's *Production split* is the\n" +
  "  person's answer. No session asks it again or proposes a different one,\n" +
  "  and a session that finds the code and the recorded split disagree says\n" +
  "  so to the person instead of changing either.\n" +
  "- **The skeleton comes first:** the first numbered session is the\n" +
  "  skeleton. For .NET it writes the solution file and every project the\n" +
  "  plan names, with their references; for Maven or Gradle, the parent\n" +
  "  build and every module. Either way it declares the test suite in\n" +
  "  `dabbler.yaml` under `testing.suites` -- a suite that covers the whole\n" +
  "  repository (`covers: [\".\"]`) is `expensive: true` -- with a hang limit\n" +
  "  in its command --\n" +
  "  `dotnet test --blame-hang-timeout 5m`, or Surefire's\n" +
  "  `forkedProcessTimeoutInSeconds` -- so every later run inherits it,\n" +
  "  and adds an architecture test for the rule the *Production split*\n" +
  "  states, and none where it states none. Later sessions fill the modules\n" +
  "  in and never re-create what the skeleton made. The skeleton is for a\n" +
  "  repository with no solution or build yet: where one already exists, the\n" +
  "  first numbered session adopts it instead, adding only the projects,\n" +
  "  references and suite the plan names that are missing, and the\n" +
  "  architecture test for a rule the *Production split* states; and\n" +
  "  no session re-creates a project that exists.\n" +
  "- **Packaging and releases are sessions of their own:** where the plan\n" +
  "  names *Handoff artifacts*, plan one packaging session -- early, with\n" +
  "  project files only, or later -- that writes the `packaging:` block in\n" +
  "  `dabbler.yaml` and does nothing else; no other session writes it. Its\n" +
  "  check is `dabbler packaging --rehearse`, which runs the pack and pushes\n" +
  "  nothing. A release is a session with no steps, headed `### Session <N>: Release\n" +
  "  <version> (release: <version>)`: the framework packs and publishes what\n" +
  "  is on the trunk, with no AI work, no tests of its own and no review.\n" +
  "  Propose its version -- patch, minor or major by what the sessions it\n" +
  "  releases change -- and the person approves it with the plan.\n" +
  "- **Numbering:** continue from the highest session number the plan already\n" +
  "  declares. Numbers are never reused and never renumbered, including for\n" +
  "  cancelled sessions.\n" +
  "- **Layout:** one `### Session <N>: <title>` heading per session, and its\n" +
  "  steps as a top-level ordered list. Step 1 registers the session and the\n" +
  "  rest are the work. Cross-provider verification, the run of record and\n" +
  "  the close are the framework's, never steps to plan. The\n" +
  "  only tests that run before the round are each step's own checks; never\n" +
  "  write a step that says \"run the tests\" without saying which run it\n" +
  "  means.\n" +
  "- A session may declare `Policy: fast` or `Policy: verified` on its own\n" +
  "  line; omitting it uses the repository default.\n" +
  "- Do NOT hand-author `sessions.json`: the first `session start` bootstraps\n" +
  "  it from this plan — state files are the runtime writers' job, never\n" +
  "  authored by hand.\n" +
  "\n" +
  "Authoring guidance:\n" +
  "- Order sessions so earlier ones unblock later ones: a module before the\n" +
  "  modules that depend on it, and the module that composes the others\n" +
  "  last.\n" +
  "- Keep scope tight: at most ~3 work steps per session. A session whose\n" +
  "  evidence bundle a reviewer cannot read is too large, and the evidence cap\n" +
  "  is the measure of that — treat it as a planning signal, not a threshold\n" +
  "  to get under.\n";

/**
 * Session 1 for a repository under `posture: maintenance`: a plan of changes
 * to the projects as they are, with no production split and no new cuts --
 * the projects are the givens, and the plan is what changes in them.
 */
export const MAINTENANCE_PLAN_PROMPT =
  "You are preparing the change plan for the Dabbler session workflow, in a\n" +
  "repository that already holds code (`dabbler.yaml` says `posture:\n" +
  "maintenance`).\n" +
  "\n" +
  "Create — or import — `docs/planning/solution-plan.md`, the stable artifact\n" +
  "session 2 reads from. A repository that already carries\n" +
  "`docs/planning/project-plan.md` has its plan there: amend that file in\n" +
  "place rather than writing a second one.\n" +
  "\n" +
  "The plan's substance is the operator's, not yours. Before writing\n" +
  "anything, ask them what is to change and why: the defects, the features\n" +
  "or the upgrades they want, what is out of scope, and whether a ticket, a\n" +
  "brief or notes already exist that should be imported. Do not search\n" +
  "neighbouring directories for a plan, and do not draft one from the code.\n" +
  "\n" +
  "Read the repository before planning: its projects, their target\n" +
  "frameworks or JDKs, their project formats, their build tools, their test\n" +
  "frameworks and their folders. Those are the plan's givens. Do not ask how\n" +
  "production is split: read it from the code, and propose no change to it\n" +
  "and no new boundaries between projects.\n" +
  "\n" +
  "What the plan carries, short:\n" +
  "- **The repository as found**: one paragraph naming the projects and what\n" +
  "  each is built and tested with, and how the system's parts reach the\n" +
  "  database today, as the code shows it.\n" +
  "- **One section per change**: what changes, in which project, and how it\n" +
  "  is shown to work.\n" +
  "\n" +
  "Fit this framework's documents and suites to the projects that exist, and\n" +
  "change nothing else: where `dabbler.yaml` declares no suite that runs the\n" +
  "tests these projects have, say which session declares one. Restructuring,\n" +
  "retargeting or reformatting a project is not a change this plan makes\n" +
  "unless the operator asks for it by name.\n" +
  "\n" +
  "This session writes the plan and nothing else: it creates, edits or\n" +
  "deletes no code, project, build file, test, `dabbler.yaml` suite or\n" +
  "packaging.\n" +
  "\n" +
  "A later revision is just another plan session that amends the same file.\n";

/**
 * Its session 2: the changes broken into sessions of three to six steps,
 * with no skeleton and no restructuring.
 */
export const MAINTENANCE_DECOMPOSITION_PROMPT =
  "You are a session architect for an AI-led development workflow (the\n" +
  "Dabbler session workflow), in a repository that already holds code\n" +
  "(`dabbler.yaml` says `posture: maintenance`).\n" +
  "\n" +
  "Read `docs/planning/solution-plan.md` in this workspace (or\n" +
  "`docs/planning/project-plan.md` where that is the file). Break each change\n" +
  "it names into numbered sessions appended to `docs/sessions/session-plan.md`,\n" +
  "under its `## Sessions` heading.\n" +
  "\n" +
  "Hard requirements (do not deviate):\n" +
  "- **Plans only:** this session writes the session list, and creates,\n" +
  "  edits or deletes no code, project, build file, test, `dabbler.yaml`\n" +
  "  suite or packaging.\n" +
  "- **The projects stay as they are:** no session writes a skeleton, and\n" +
  "  none proposes restructuring, retargeting or reformatting a project. A\n" +
  "  step that adds a file to a non-SDK project lists it in that project's\n" +
  "  `.csproj`.\n" +
  "- **Size:** each session is three to six work steps, one concern each.\n" +
  "- **Releases are sessions of their own:** a release is a session with no\n" +
  "  steps, headed `### Session <N>: Release <version> (release: <version>)`;\n" +
  "  propose its version -- patch, minor or major -- for the person to\n" +
  "  approve with the plan.\n" +
  "- **Numbering:** continue from the highest session number the plan already\n" +
  "  declares. Numbers are never reused and never renumbered.\n" +
  "- **Layout:** one `### Session <N>: <title>` heading per session, and its\n" +
  "  steps as a top-level ordered list. Step 1 registers the session and the\n" +
  "  rest are the work. Cross-provider verification, the run of record and\n" +
  "  the close are the framework's, never steps to plan; never write a step\n" +
  "  that says \"run the tests\" without saying which run it means.\n" +
  "- Do NOT hand-author `sessions.json`: the first `session start` bootstraps\n" +
  "  it from this plan.\n";

/**
 * The two setup sessions, written only into a repository with no plan.
 *
 * `existing` is the solution and build files already there. Empty, the
 * first numbered session is the skeleton that writes them; named, the plan is
 * fitted to them and the first session adopts them, because a skeleton
 * written over a solution that exists re-creates its projects. Under
 * `maintenance` the plan is a plan of changes to those projects as they are.
 */
export function bootstrapPlan(existing: readonly string[], posture: Posture = "greenfield"): string {
  if (posture === "maintenance") return maintenancePlan(existing);
  const adopting = existing.length > 0;
  return (
    BOOTSTRAP_PLAN_BRIEF +
    (adopting ? existingSurvey(existing) : "") +
    BOOTSTRAP_PLAN_PROJECTS +
    (adopting ? FIRST_SESSION_ADOPTS : FIRST_SESSION_SKELETON) +
    BOOTSTRAP_PLAN_DECOMPOSITION +
    (adopting ? ADOPTION_SESSION : SKELETON_SESSION) +
    BOOTSTRAP_PLAN_TAIL +
    (adopting ? "starting with the session that adopts the solution.\n" : "starting with the skeleton session.\n") +
    BOOTSTRAP_PLAN_END
  );
}

function existingSurvey(existing: readonly string[]): string {
  return (
    "   This repository already holds a solution or build at its root:\n" +
    `   ${existing.map((name) => `\`${name}\``).join(", ")}. Read its structure before\n` +
    "   planning -- the projects, their references and their tests -- and\n" +
    "   say in the plan whether it suits the framework's module-per-folder\n" +
    "   layout, a project each reaching a sibling by project reference, and\n" +
    "   what does not. Plan the first sessions as alignment: Dabbler's\n" +
    "   documents, suites and module boundaries fitted to the projects that\n" +
    "   exist, before any feature work. Restructuring existing code is the\n" +
    "   person's to approve with the plan.\n"
  );
}

/** The setup sessions under `posture: maintenance`: a change plan, then sessions of three to six steps. */
function maintenancePlan(existing: readonly string[]): string {
  const found =
    existing.length > 0 ? `: ${existing.map((name) => `\`${name}\``).join(", ")}` : "";
  return (
    "# Session plan\n" +
    "\n" +
    "> **Purpose:** the numbered sessions this repository runs, in order. The\n" +
    "> first two set the work up; everything after them is the work.\n" +
    "> **Workflow:** Full\n" +
    "\n" +
    "---\n" +
    "\n" +
    "## Sessions\n" +
    "\n" +
    "### Session 1: Author or import the change plan\n" +
    "\n" +
    "1. Register.\n" +
    "2. The brief is the prompt this session was started with, or\n" +
    "   `docs/planning/brief.md`: what is to change in this repository and\n" +
    "   why -- the defects, the features or the upgrades wanted, and what is\n" +
    "   out of scope. With neither, ask the person who started the session\n" +
    "   for it, declare that path as the first step's file in the work plan,\n" +
    "   and write their answer to it when that step is asked for. The\n" +
    "   plan's substance is theirs: do not search neighbouring directories\n" +
    "   for one, and do not draft one from the code.\n" +
    `3. This repository already holds code${found}, and\n` +
    "   `dabbler.yaml` says `posture: maintenance`. Read it before planning --\n" +
    "   its projects, their target frameworks or JDKs, their project formats,\n" +
    "   their build tools, their test frameworks and their folders -- and take\n" +
    "   all of them as the plan's givens. Do not ask how production is split:\n" +
    "   read it from the code, and propose no change to it and no new\n" +
    "   boundaries between projects. Then create — or\n" +
    "   import — `docs/planning/solution-plan.md`, short: one paragraph on the\n" +
    "   repository as found, recording how the system's parts reach the\n" +
    "   database today, and one section per change, saying what changes,\n" +
    "   in which project, and how it is shown to work. A repository that\n" +
    "   already has `docs/planning/project-plan.md` amends that file instead.\n" +
    "4. Fit this framework's documents and suites to the projects that exist,\n" +
    "   and change nothing else: where `dabbler.yaml` declares no suite that\n" +
    "   runs the tests these projects have, say which session declares one.\n" +
    "   Restructuring, retargeting or reformatting a project is not a change\n" +
    "   this plan makes unless the person asks for it by name.\n" +
    FRAMEWORK_STEPS +
    "\n" +
    "This session writes the plan and nothing else: it creates, edits or\n" +
    "deletes no code, project, build file, test, `dabbler.yaml` suite or\n" +
    "packaging.\n" +
    "\n" +
    "**Creates:** `docs/planning/solution-plan.md`. A later revision is just\n" +
    "another plan session that amends the same file.\n" +
    "\n" +
    "### Session 2: Break the change plan into numbered sessions\n" +
    "\n" +
    "1. Register.\n" +
    "2. Read `docs/planning/solution-plan.md` (or `docs/planning/project-plan.md`\n" +
    "   where that is the file this repository keeps its plan in) and break\n" +
    "   each change into numbered sessions appended to this file, each of\n" +
    "   three to six work steps: one `### Session <N>: <title>` heading, and\n" +
    "   its steps as a top-level ordered list. Step 1 registers the session\n" +
    "   and the rest are the work: cross-provider verification, the run of\n" +
    "   record and the close are the framework's, never steps to plan. Never\n" +
    "   write a step that says \"run the tests\" without saying which run it\n" +
    "   means.\n" +
    "3. No session writes a skeleton, and none proposes restructuring,\n" +
    "   retargeting or reformatting a project: the projects stay as they are,\n" +
    "   and a step that adds a file to a non-SDK project lists it in that\n" +
    "   project's `.csproj`. A release is a session with no steps, headed\n" +
    "   `### Session <N>: Release <version> (release: <version>)`; propose its\n" +
    "   version -- patch, minor or major -- for the person to approve with\n" +
    "   the plan.\n" +
    FRAMEWORK_STEPS +
    "\n" +
    "This session writes the plan and nothing else: it creates, edits or\n" +
    "deletes no code, project, build file, test, `dabbler.yaml` suite or\n" +
    "packaging.\n" +
    "\n" +
    "**Creates:** the numbered session list the rest of this repository runs.\n" +
    BOOTSTRAP_PLAN_END
  );
}

const FIRST_SESSION_SKELETON =
  "   `${project.version}`. The first numbered session, the skeleton, writes\n" +
  "   the projects.\n";

const FIRST_SESSION_ADOPTS =
  "   `${project.version}`. The first numbered session adopts the solution\n" +
  "   already there and adds only what the plan names that is missing.\n";

const SKELETON_SESSION =
  "   The first numbered session is the skeleton. For .NET it writes the\n" +
  "   solution file and every project the plan names, with their\n" +
  "   references; for Maven or Gradle, the parent build and every module.\n" +
  "   Either way it declares the test suite in `dabbler.yaml` under\n" +
  "   `testing.suites`, even before any tests exist -- a suite that covers\n" +
  "   the whole repository (`covers: [\".\"]`) is `expensive: true` -- with\n" +
  "   a hang limit in its command --\n" +
  "   `dotnet test --blame-hang-timeout 5m`, or Surefire's\n" +
  "   `forkedProcessTimeoutInSeconds` -- so every later run inherits it,\n" +
  "   and adds an architecture test for the rule the *Production split*\n" +
  "   states, and none where it states none. Later sessions fill the\n" +
  "   modules in and never re-create what the skeleton made.\n";

const ADOPTION_SESSION =
  "   The first numbered session adopts the solution already there rather\n" +
  "   than writing a skeleton over it: it adds only the projects and\n" +
  "   references the plan names that are missing, an architecture test for\n" +
  "   the rule the *Production split* states and none where it states none,\n" +
  "   and makes sure\n" +
  "   `dabbler.yaml` declares the test suite under `testing.suites` -- a\n" +
  "   suite that covers the whole repository (`covers: [\".\"]`) is\n" +
  "   `expensive: true` -- with a hang limit in its command --\n" +
  "   `dotnet test --blame-hang-timeout 5m`, or\n" +
  "   Surefire's `forkedProcessTimeoutInSeconds`. No session re-creates a\n" +
  "   project that exists.\n";

const BOOTSTRAP_PLAN_BRIEF =
  "# Session plan\n" +
  "\n" +
  "> **Purpose:** the numbered sessions this repository runs, in order. The\n" +
  "> first two set the project up; everything after them is the work.\n" +
  "> **Workflow:** Full\n" +
  "\n" +
  "---\n" +
  "\n" +
  "## Sessions\n" +
  "\n" +
  "### Session 1: Author or import the solution plan\n" +
  "\n" +
  "1. Register.\n" +
  "2. The brief is the prompt this session was started with, or\n" +
  "   `docs/planning/brief.md`: what the solution is — its purpose, who uses\n" +
  "   it, what it must do and what is out of scope, what success looks like,\n" +
  "   and whether a plan or notes already exist. With neither, ask the person\n" +
  "   who started the session for it, declare that path as the first step's\n" +
  "   file in the work plan, and write their answer to it when that step is\n" +
  "   asked for. The plan's substance is theirs: do not search\n" +
  "   neighbouring directories for one, and do not draft one from the folder\n" +
  "   name. Before any module is proposed, ask them how production is split:\n" +
  "   what runs separately in production, and which part may talk to the\n" +
  "   database? Name the answers they may give, recommending none: an\n" +
  "   application that calls an API tier which alone reaches the database;\n" +
  "   an application that reaches the database itself; no database; or\n" +
  "   whatever an existing system already does, recorded as it is found.\n" +
  "   Take their answer as given, and do not argue for another; where the\n" +
  "   plan already records a *Production split*, that is their answer, and\n" +
  "   it is not asked again. Then create — or\n" +
  "   import — `docs/planning/solution-plan.md`: the\n" +
  "   objective a reader can act on; the *Production split* they answered;\n" +
  "   the *Handoff artifacts*, what each separately running part is handed\n" +
  "   over as, with the standard command for its form -- for .NET an IIS site\n" +
  "   package (`dotnet publish`) or a Windows Service (a Worker Service\n" +
  "   published for a service host), for Java a runnable jar or a war (`mvn\n" +
  "   package` writing into `{output}`, which `packaging.pack` requires --\n" +
  "   say through a property the POM's jar or war plugin takes as its\n" +
  "   output directory, `-Dhandoff.dir={output}`) or an image (Spring\n" +
  "   Boot's `build-image`), for the database a\n" +
  "   SQL migration script (`dotnet ef migrations script --idempotent`); the\n" +
  "   real form is produced later, and a tutorial produces the easiest one to\n" +
  "   test; the modules, with what each is\n" +
  "   responsible for, the contract each exposes (what must be true going\n" +
  "   in, what is guaranteed coming out, how it fails), the dependency\n" +
  "   direction, the reason for each cut and the cuts deferred — one module\n" +
  "   is a fine answer, and most small solutions are one; and the phases or\n" +
  "   feature areas with their key deliverables, each scoped to a handful of\n" +
  "   focused AI sessions. A repository that already has\n" +
  "   `docs/planning/project-plan.md` amends that file instead.\n";

const BOOTSTRAP_PLAN_PROJECTS =
  "3. Where the plan has several modules, say in it how each is a project:\n" +
  "   a `.csproj` listed in the root solution file for .NET, or a Maven module\n" +
  "   listed in the parent `pom.xml`, each reaching a sibling by project\n" +
  "   reference -- a `<ProjectReference>`, or a dependency at\n";

/**
 * What follows every session's work without being planned. Listed as items
 * beside the author's, a planner wrote them as steps with `dabbler noop`
 * checks.
 */
const FRAMEWORK_STEPS =
  "\n" +
  "The framework then verifies the work cross-provider, runs the suites as\n" +
  "the run of record and closes the session. These are the framework's,\n" +
  "not steps to plan.\n";

const BOOTSTRAP_PLAN_DECOMPOSITION =
  FRAMEWORK_STEPS +
  "\n" +
  "This session writes the plan and nothing else: it creates, edits or\n" +
  "deletes no code, project, build file, test, `dabbler.yaml` suite or\n" +
  "packaging.\n" +
  "\n" +
  "**Creates:** `docs/planning/solution-plan.md`. A later revision is just\n" +
  "another plan session that amends the same file.\n" +
  "\n" +
  "### Session 2: Challenge the plan, then break it into numbered sessions\n" +
  "\n" +
  "1. Register.\n" +
  "2. Read `docs/planning/solution-plan.md` (or `docs/planning/project-plan.md`\n" +
  "   where that is the file this repository keeps its plan in) and challenge\n" +
  "   its cuts: for each\n" +
  "   module, whether it should exist, whether its contract is a promise\n" +
  "   something can prove, and whether the dependency direction hides the\n" +
  "   decisions most likely to change; decide each deferred cut or say why it\n" +
  "   stays deferred. Record the answers in the plan's rationale. The\n" +
  "   *Production split* is the person's answer and is kept: no session asks\n" +
  "   it again or proposes a different one, and a session that finds the\n" +
  "   code and the recorded split disagree says so to the person instead of\n" +
  "   changing either.\n" +
  "3. Break the plan into numbered sessions appended to this file. Each\n" +
  "   session is a focused unit of\n" +
  "   work one AI coding session can complete: one\n" +
  "   `### Session <N>: <title>` heading, and its steps as a top-level\n" +
  "   ordered list. Step 1 registers the session and the rest are the\n" +
  "   work: cross-provider verification, the run of record and the close\n" +
  "   are the framework's, never steps to plan. Never\n" +
  "   write a step that says \"run the tests\" without saying which run it\n" +
  "   means. Order sessions so earlier ones unblock later ones — a module\n" +
  "   before the modules that depend on it — and keep at most ~3 work steps\n" +
  "   per session.\n" +
  "\n";

const BOOTSTRAP_PLAN_TAIL =
  "\n" +
  "   Packaging and releases are sessions of their own. Where the plan\n" +
  "   names *Handoff artifacts*, plan one packaging session -- early, with\n" +
  "   project files only, or later -- that writes the `packaging:` block in\n" +
  "   `dabbler.yaml` and does nothing else; its check is `dabbler packaging\n" +
  "   --rehearse`, which runs the pack and pushes nothing. A release is a\n" +
  "   session with no steps, headed `### Session <N>: Release <version> (release:\n" +
  "   <version>)`; propose its version -- patch, minor or major by what the\n" +
  "   sessions it releases change -- for the person to approve with the plan.\n" +
  FRAMEWORK_STEPS +
  "\n" +
  "This session writes the plan and nothing else: it creates, edits or\n" +
  "deletes no code, project, build file, test, `dabbler.yaml` suite or\n" +
  "packaging.\n" +
  "\n" +
  "**Creates:** the numbered session list the rest of this repository runs,\n";

const BOOTSTRAP_PLAN_END =
  "\n" +
  "> Do NOT hand-author `sessions.json`. The first `session start`\n" +
  "> bootstraps it from this plan — state files are the writers' job.\n";

/**
 * The scaffolded `dabbler.yaml`, in the four pieces it is assembled from.
 */
export const PROJECT_CONFIG_HEADER =
  "# dabbler.yaml -- what this repository declares about itself.\n" +
  "#\n" +
  "# Tracked, unlike local-overrides.yaml, because CI reads these facts and so\n" +
  "# does the next machine to pick up a session. Precedence is the packaged\n" +
  "# router-config.yaml, then this file, then local-overrides.yaml. Providers,\n" +
  "# models, roles and transports are deliberately absent: those are\n" +
  "# distribution facts, and a repository that restated them here would fork\n" +
  "# the model registry in order to say how to run a test suite.\n" +
  "schema_version: 1\n";

export const PROJECT_CONFIG_TESTING_HEADER =
  "\n" +
  "# Which tests answer for which path, and what proves the suite was green.\n" +
  "# Nothing runs the selected tests before verification: the tests that run\n" +
  "# are each step's own checks, and the complete suite is recorded once,\n" +
  "# against the final verified tree. The Primary Reviewer reviews without\n" +
  "# or running one. The selection is what the record NAMES as affected by a\n" +
  "# change, and what `dabbler affected` prints.\n" +
  "#\n" +
  "# One suite per ecosystem whose build file says how its tests run, so\n" +
  "# a repository that is Java and .NET at once hands each runner its own\n" +
  "# tests. Check the command before you rely on it: it is read from what this\n" +
  "# repository already carries, and a repository can carry a runner it does\n" +
  "# not actually use. One field is the scaffold's, not yours to keep:\n" +
  "#\n" +
  "#   covers      claims the whole repository, because setup cannot know this\n" +
  "#               layout. The failure direction is fixed -- run a suite you\n" +
  "#               did not need rather than skip one you did -- so narrow it as\n" +
  "#               the layout settles.\n" +
  "#\n" +
  "# A source file's tests are the tests named after it, and two fields say\n" +
  "# how that reads here:\n" +
  "#\n" +
  "#   test_name   the name a source file's tests take, `{name}` standing for\n" +
  "#               its stem: CsvSerializer.cs is tested by CsvSerializerTests.cs.\n" +
  "#               A list where tests are named both ways, as test_glob may be.\n" +
  "#   select      the command that runs a selection: `{names}` the selected\n" +
  "#               test classes joined by `select_separator`, `{paths}` their\n" +
  "#               files. A suite without it runs whole.\n" +
  "#\n" +
  "# Beside the suites, `controls` are the deterministic checks that run\n" +
  "# before every verification round, one entry per kind -- compile,\n" +
  "# typecheck, lint, analyzer -- each a `command` (argv for `node`, never a\n" +
  "# shim like `npm`) whose exit code is the fact; `required: true` sends a red\n" +
  "# result back to the author instead of buying a reviewer's opinion on it:\n" +
  "#\n" +
  "#   controls:\n" +
  "#     - kind: typecheck\n" +
  "#       command: node scripts/typecheck.mjs\n" +
  "#       required: true\n" +
  "testing:\n" +
  "  suites:\n";

export const PROJECT_CONFIG_SELECTION =
  "\n" +
  "  # A source file with no test named after it is shown to the reviewer,\n" +
  "  # and runs the smoke tests where the repository declares some -- a few\n" +
  "  # broad tests that notice a structural break:\n" +
  "  #\n" +
  "  #   selection:\n" +
  "  #     smoke:\n" +
  "  #       - tests/Csv.Tests/SmokeTests.cs\n";

export const PROJECT_CONFIG_NO_SUITES =
  "\n" +
  "# No suite is declared, because nothing in this repository says how its\n" +
  "# tests run. Setup reads what is there -- a pytest section, a\n" +
  "# `scripts.test`, a POM or a solution at the root or two levels below it\n" +
  "# -- and where none of it says how the tests run, it declares nothing\n" +
  "# rather than emitting a command that would fail on its first use. That is\n" +
  "# a declaration, not an omission.\n" +
  "#\n" +
  "# Declare the suite yourself -- a name, the command that runs it, the paths\n" +
  "# it covers, and where its tests live:\n" +
  "#\n" +
  "#   testing:\n" +
  "#     suites:\n" +
  "#       - name: python\n" +
  "#         command: python -m pytest\n" +
  "#         expensive: true\n" +
  "#         covers: [\".\"]\n" +
  "#         test_roots: [tests]\n" +
  "#         test_glob: \"test_*.py\"\n";

export const PROJECT_CONFIG_PACKAGING =
  "\n" +
  "# Step (f) of the lifecycle: pack, then push to a feed. A session that\n" +
  "# declared itself releasable publishes through these -- both argv, never\n" +
  "# shell strings, and `push` naming the credential rather than holding it.\n" +
  "# This repository declares none, and that is the declaration: it publishes\n" +
  "# to no feed today. A feed that is a folder on disk -- a drive path, a UNC\n" +
  "# path or file:// -- takes no credential: leave `secret` out, and the push\n" +
  "# runs without one. `dabbler packaging --dry-run` rehearses the block and\n" +
  "# exits 0 when it loads, in a session that may not publish too;\n" +
  "# `dabbler packaging --rehearse` runs the pack and pushes nothing.\n" +
  "#\n" +
  "#   packaging:\n" +
  "#     pack:\n" +
  "#       argv: [\"dotnet\", \"pack\", \"-c\", \"Release\", \"-o\", \"{output}\"]\n" +
  "#     push:\n" +
  "#       argv: [\"dotnet\", \"nuget\", \"push\", \"{artifact}\",\n" +
  "#              \"--source\", \"{feed}\", \"--api-key\", \"{secret}\"]\n" +
  "#       feed: https://pkgs.dev.azure.com/<org>/_packaging/<feed>/nuget/v3/index.json\n" +
  "#       secret: DABBLER_FEED_PAT\n";

/**
 * The guard that refuses a manual commit while a plan step is open.
 *
 * `{marker}` and `{blocking}` are the substitutions. The router is invoked
 * by name and PATH resolves it: there is no interpreter to bake in, and a
 * consumer repository is not required to contain the thing that guards it.
 */
export const PRE_COMMIT_HOOK =
  "#!/bin/sh\n" +
  "{marker}\n" +
  "# The framework commits a step, and only once the step's evidence is\n" +
  "# satisfied. A commit landed mid-step leaves the step with no diff of its\n" +
  "# own to be judged by, so this refuses rather than advises.\n" +
  "#\n" +
  "# Exit {blocking} is the guard's verdict -- \"a step is open\" -- and blocks the\n" +
  "# commit in the guard's own words. A router that is not on PATH at all\n" +
  "# (exit 127) is let through: a repository nobody can commit to is a worse\n" +
  "# failure than an unguarded one, and the binding check is `verify step\n" +
  "# close`, which refuses outright when HEAD has moved off the commit the\n" +
  "# step opened on. Every other failure is a router that RAN and could not\n" +
  "# judge -- a crash, an unreadable ledger -- and that blocks too, naming the\n" +
  "# two ways on: a guard that let a crashed router through is how a broken\n" +
  "# router shipped twice with every commit landing.\n" +
  "#\n" +
  "# SIGPIPE is ignored: where git's error output is a pipe already closed,\n" +
  "# writing the refusal would kill this script, and git lets a commit\n" +
  "# through a hook killed by that signal.\n" +
  "trap '' PIPE\n" +
  "dabbler verify step guard-commit\n" +
  "status=$?\n" +
  "if [ $status -eq 0 ] || [ $status -eq 127 ]; then\n" +
  "  exit 0\n" +
  "fi\n" +
  "if [ $status -ne {blocking} ]; then\n" +
  "  echo \"dabbler: the router ran and could not judge this commit (exit $status).\" >&2\n" +
  "  echo \"  dabbler version         to see what is wrong with the router\" >&2\n" +
  "  echo \"  git commit --no-verify  for a commit that must land\" >&2\n" +
  "fi\n" +
  "exit 1\n";
