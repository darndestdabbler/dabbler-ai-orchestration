# Driving a session

This is for the person about to run a session with an AI engine for the
first time. It says what to type, what comes back, what to do with it, how
to interrupt, and what to do when the framework stops.

Every example line below came from one walk on a scratch repository on
2026-08-31 — a single-step session taken from `session next` through to
`done`, with one refused report, one message sent mid-session and one halt
— and the lines are as they were printed. Nothing here is illustrative.

**"Starting from the Work Explorer" below came from a second walk**, on
2026-08-31 after session 62, on a scratch repository at `C:\temp\s62-walk`
with the Copilot seat named as the engine: a session registered, one step
done, a `wait` while the affected tests ran, a halt from `session
interrupt --stop`, and the decision that halt raised — answered, after
which the session resumed. Its lines are as they were printed too.

## The shape of it

A session is a numbered block of work in `docs/sessions/session-plan.md`
with a lifecycle around it: register, declare, work (each step reported
done or blocked), verify with a different provider, run the whole suite,
commit and push, close. Following that list in prose is what an engine is
worst at — it wanders, and a less capable engine wanders further.

So the framework owns the list, and every answer moves it on. **Start
Session** registers the session and opens the engine's own CLI, and the
engine asks for an instruction once:

```
dabbler session next --sessions-dir docs/sessions
```

It prints one instruction, as JSON, and exits. The engine does what the
instruction says and starts the command it names — its `answer_command`,
which carries `--next` — as a background command:

```
dabbler session report --sessions-dir docs/sessions --seq 4 --next --step widget --status done --notes "..."
```

That one command is the answer and the request for what follows it. It
takes the report exactly as a plain `session report` does, and then stays
open while the framework does everything the answer caused — the step's
checks, the named tests, verification and its rounds, the suites, the
commit, the push, the close — and prints the next instruction when there is
one for somebody to act on. It never prints a `wait`. Its own confirmation
and the framework's progress go to stderr and to the Dabbler Terminal, so
stdout is one instruction or `done` and nothing else.

**No framework process waits for the engine.** Once an instruction is
printed the process exits; the record under `.dabbler/runs/` holds the
session between an instruction and its answer. So there is nothing to
re-arm and nothing to resume: an engine that answers has asked, and
`dabbler status` says which instruction is owed and for how long.

**The Dabbler Terminal only watches.** It reads the record and the jobs'
logs and owns nothing: closing it changes nothing about the session, and
reopening it shows the phase, who owes what and for how long, and what the
framework is running. Every framework line in it reads one way, `20:02:12
event key=value`, whether the terminal said it or replayed it from a job's
log, so a step or a phase looks the same whoever reported it.

**A repeated answer takes nothing twice.** A chained command whose process
died — a closed terminal, a killed task — is run again exactly as it was.
The engine tells by what the output ends with: a JSON instruction is acted
on; a line saying `refused`, or a stop with its `Next:` and its ways on, is
read and obeyed, and a stop is never repeated; anything else — progress
lines and then nothing — was cut off, and the command is started again at
once, because the framework does not finish a session by itself. (The rule
used to turn on whether anything had been printed at all. Walked on the
installed extension, an engine read a killed command's progress lines,
decided the framework would finish the job alone, and ended its turn.)
If its report was already taken, the framework carries on from the phase
and the job the record names, and no check, round, commit or push runs
twice; if the next instruction had already been issued, that instruction is
what it prints.

**An answer is taken or refused, never dropped.** An answer whose seq is
behind the outstanding instruction is a repeat only where that instruction
was in fact answered. Where it was never answered — it was issued again
under a later seq before any answer reached it — the answer is refused,
nothing is written, and the refusal names the instruction owed and its
answer command. It counts nothing against the session.

**Asking again counts nothing.** `dabbler session next` called while an
instruction is owed and no answer to it is on disk prints that same
instruction, under the same seq, in every phase — a step, the work plan, a
round's dispositions. Only an answer is judged, so only an answer can be
refused.

**One answer command at a time.** While `session next` or an answer
command runs for a session, a second one for the same session is refused:
an answer command is already running, since when, and under which process.
It takes nothing from the first and writes nothing; wait for the first to
exit and act on what it prints. A command whose process has ended holds
nothing, so starting a cut-off command again is never refused for it.

**The engine stays in its own CLI.** Nothing spawns Claude Code or a
Copilot seat; you are already talking to one, in the terminal you like,
with your own context, your own scrollback and your own interrupt key —
and because the answer command runs in the background, the chat stays
yours to type into while the framework works. The whole instruction an
engine needs is the sentence Start gives it: *run `dabbler session next
--sessions-dir docs/sessions`; do what the instruction's `ask` says and
start its `answer_command` as a background command; what that prints when
it exits is the next instruction; stop at `done`.*

**The older loop is a fallback, started by hand.** `dabbler session run
--mailbox --sessions-dir docs/sessions` in a terminal of its own drives
the session as a long-lived process, and the engine keeps `dabbler session
wait --sessions-dir docs/sessions` running in the background and starts it
again after every answer. It stays until the chained exchange has been
proved on an installed extension, and every passage below that speaks of
*the loop*, *the waiter* or its heartbeat describes that fallback. Under a
live loop `session next` refuses, naming the waiter. There is no Resume
Session: a stopped session is carried on by asking the AI, in its chat, to
run `dabbler session next`, which re-enters the phase the stop was in.

The walks quoted below were printed under the earlier pull, where the
engine called `session next` after each answer. The instructions, the
reports and the framework's lines are the same; what differs is that the
answer now asks, and that a `wait` never reaches the engine.

## Before the first call

- The repository has a `docs/sessions/session-plan.md` with a
  `### Session N of M:` block for the next session, and a `dabbler.yaml`
  at the root. (`dabbler bootstrap` makes both; see `quick-start.md`.)
  A start of a session that has no section in a plan with sections is
  refused, naming the file and the heading to add: the section is what
  the session is held to, so a planned session is committed before it
  starts. A repository with no session plan starts as it always has.
- The Primary Reviewer needs a provider key in the environment —
  `DABBLER_ANTHROPIC_API_KEY`, `DABBLER_OPENAI_API_KEY` or
  `DABBLER_GEMINI_API_KEY` — for a provider *other* than the engine's.
  Verification is cross-provider and there is no way to skip it.
- **Start Session** registers the session before it opens anything, and
  registration is the one call that carries who is working. Outside VS
  Code it is typed:

  ```
  dabbler session start --sessions-dir docs/sessions \
      --engine claude-code --provider anthropic
  ```

  A registration the router refuses opens nothing, and says why.

  The AI's own CLI is the other thing opened there, and outside VS Code it
  is opened by you. Nothing needs setting for it. The verbs that are a
  person's ask where a person is, and an AI's tool runs its commands with no
  terminal, whichever engine it is;
  `docs/design/engine-environment-markers.md` has the readings and the limit.

- The vehicle a review goes through is decided by configuration, not typed
  on a driving call: `dabbler configure --transport <vehicle>` sets this
  checkout's, and `dabbler configuration explain` says which layer decided
  it.

- **Every choice is this repository's, and the machine's is only its
  default.** The engine, the authoring model and each reviewer's model are
  read the way a vehicle is: a flag on the call, then this checkout's
  `.vscode/settings.json`, then this machine's `preferences.json`. `dabbler
  configure` writes the checkout, and the machine's default as well where
  the machine has none; with `--mine` it writes the machine's default and
  nothing else. So two repositories open in two windows keep their own
  reviewers, and a repository opened for the first time starts from what
  the machine already prefers. `session start` with no `--engine` uses the
  engine those layers name. The checkout's settings file is committed: a
  choice travels to the next clone, and where their seat does not list it
  the start refuses, naming the file and the one command that changes it.
  A choice written to the checkout is committed the moment it is made --
  that one file and nothing else, pushed where the branch tracks an
  upstream -- so no session, a release least of all, meets it as
  undeclared work. With a session in flight it rides with that session
  instead, and its land commits it. A commit or push that fails is said
  and refuses nothing: the next Start meets the file as an uncommitted
  change and offers Commit and Push.

- **An authoring model is saved with its engine.** Saving a model in a
  repository that names no engine saves the engine in force there too, in
  the same write, and the answer lists both. The machine's default model is
  read only beside the machine's default engine: in a repository whose
  engine is another, or on a start that names another, no model is named
  and that engine's own default runs, as when nobody has chosen one.

- **A session in flight keeps its model.** Started again without a
  `--model`, it carries on with the one on its record, whatever has been
  saved since. Naming a different one is refused.

- **The author's effort and context size are read the same way**, from
  `--effort` and `--context-size` on the start, then the checkout's
  settings file, then the machine's default. `dabbler configure
  --authoring-effort <level>` and `--authoring-context-size <size>` write
  them. They reach the author's CLI and no other: a reviewer, a consult and
  a Mechanic run as they did. From `high` up, and with `long_context`,
  turns take longer and cost more.

  | Engine, as measured on 2026-12-23 | Effort | Context size |
  | --- | --- | --- |
  | Claude Code 2.1.357 | `--effort`: `low`, `medium`, `high`, `xhigh`, `max` | no option; the model decides the window |
  | Copilot CLI 1.0.129 | `--reasoning-effort`: the levels the seat lists for the model | `--context`: `default` or `long_context`, where the seat lists them |

  **Neither ever refuses a start.** A value the engine or the model does not
  take is left out of the launch, and one line before the work begins says
  which and why. The session's opening line names the model, the effort and
  the context size, and its record keeps what was asked for (`effort`,
  `contextSize`) beside what the launch passed (`effortUsed`,
  `contextSizeUsed`), or `engine default` where it passed nothing. Two
  things the record cannot see: `CLAUDE_CODE_EFFORT_LEVEL` in your
  environment outranks the flag, and Claude Code runs a level a model lacks
  as the nearest one below it. A CLI you open yourself takes them only if
  you type them, and `session start` prints the flags to type.

  Both were tried on a real seat on 2026-12-23, once each, with the prompt
  "Hi" on `claude-haiku-5.5`. The CLI's own record gave `reasoningEffort:
  high` for one and `contextTier: long_context` for the other, and 0.379
  and 0.380 AI credits spent. So short a prompt shows that each choice is
  taken, not what it costs in a session. `dabbler seat-cost` priced neither,
  before or after: this CLI's usage store is at schema version 11, which
  the reader did not accept that day. It reads versions 6, 7 and 11.

- **The round cap is not typeable on a driving call.** It is
  `verification.settings.max_rounds` in the configuration, and `next` and
  `drive` refuse `--max-rounds` rather than accepting it. It moved in both
  directions and recorded nothing: a cap at or below the rounds already run
  ends verification on the spot, which is a verification-reducing act
  reachable by anyone who typed a command and attributable to nobody.

  For one run it moves through one verb, `session plan amend --max-rounds`:

  ```
  dabbler session plan amend --sessions-dir docs/sessions \
      --max-rounds 4 --reason "<why this tree is worth another round>"
  ```

  which writes the cap to `run.json` and appends the before, the after, the
  rounds already run, the reason and who was working to `amendments.jsonl`.
  **State what that buys and no more.** Who was working is read from the
  record `session start` wrote, never typed: a name an engine types proves
  nothing, so there is no `--approver` — and no gate reads the row. What it
  buys is that the reason exists, next to the rounds it is being spent
  past, reviewable at the close, instead of a bare number appearing on
  `run.json` with no reason at all.

  `dabbler verify --max-rounds` is unchanged: that is the verb's own flag,
  for a round run by hand outside a driven session.

- **The steps not yet reported are the author's to change.** They are its
  own division of the work, and changing them needs no person and no stop.
  The author writes the steps that are left -- replaced, split, joined or
  reordered -- to a JSON file outside the tracked tree, a list of
  `{"id", "ask"}`, and runs:

  ```
  dabbler session plan amend --sessions-dir docs/sessions \
      --remaining-file <path> --reason "<why>"
  ```

  Every step not yet reported is replaced by the file's steps; reported
  steps stay, and a file that names one is refused. The Work Explorer shows
  the new list. A person can run it too. The row in `amendments.jsonl` carries the steps replaced,
  the steps that replaced them, the reason and who; the next instruction
  is the first new step, asked afresh even where it reuses a replaced
  step's id. Each verification round after it is shown the steps as
  amended and the reason. The session's section of the session plan is
  not changed and is still what the session is held to: work it does not
  ask for is a finding, as it always was. Changing that section is a
  different session, reached by finishing or rolling back this one.

- **A session's non-goals are written in the session plan.** Each
  section's **Non-goals** paragraph is where a person says what that
  session will not do, and they are approved with the plan. The work plan
  names none: it is the task and the steps. The reviewer is shown the
  section and the task, and holds the work to the section — work its
  **Non-goals** paragraph covers is a blocking finding, work it requires
  and the work lacks is a blocking finding whatever the task paragraph
  says. A non-goal the work has to cross is a change to the plan, and a
  person decides it by the ways a finding already has.

- **Work past the plan is a serious finding.** Substantial work that
  serves nothing the section asks for blocks, whether or not a non-goal
  names it. The finding quotes what the section asks for beside the part
  of the change that goes past it. Answer it like any other: remove the
  work, or reject the finding with a reason. Work the asked-for work
  needs, and tidying inside the files it touched, are not findings.

- **The reviewer is shown at most five warnings.** Each is one line above
  the change, and is there only where it applies:

  1. test files or the test settings changed;
  2. code files changed that no test is named after;
  3. the session's plan section changed during the session;
  4. what the project builds for changed: its framework, language or
     platform version;
  5. the project depends on a neighbouring source folder and not on a
     published package. This is read from .NET project files.

  A warning refuses nothing, and you are not asked to answer one. It
  matters only where the reviewer makes a finding of it.

- **A section may name what it serves.** Write one line beginning
  `Refs:` in the section, as in `Refs: REQ-12, #340`, all on that line.
  When the session starts, the framework copies the text onto the
  session's row in `sessions.json`, and at the land it is the last line
  of the session's commit message. The framework does not read or check
  it: the tracker does. A section without the line changes nothing.

## An existing repository

The framework is used to maintain repositories that already hold code: an
ASP.NET MVC application on .NET Framework, an ASP.NET Core service, a
Maven WAR or a Spring Boot service. Those repositories are often opened in
Visual Studio, IntelliJ or Eclipse by people who never use this framework.
Set up in one, the framework recognises it and does not change it.

**Which branch.** The framework commits to the branch checked out, and has
no branch name of its own. Where origin already has that branch, Set Up New
Project asks which branch Dabbler should work on. A new name is created
from the current branch and pushed, and the framework's files are committed
to it and to no other branch. Outside VS Code, `dabbler bootstrap --branch
<name>` does the same. Merging that branch back is a pull request that a
person opens. Until it merges, run sessions on one branch only: the two
branches would take the same session numbers.

**What detection reads.** `dabbler bootstrap` reads the repository root
and two levels below it, skipping `bin`, `obj`, `target`, `node_modules`
and `.git`. So a solution file or a POM under `src/` is found. A suite
declares a command and no working directory, so the suite it writes names
the file: `dotnet test src/Thing.sln`, `mvn -q -f src/pom.xml test`. A
build file at the root keeps the plain `dotnet test` and `mvn -q test`.

- A `.csproj` whose root element carries no `Sdk` attribute is a .NET
  Framework project, which `dotnet test` cannot build. Such a repository is
  `dotnet-framework`, and it builds the way Visual Studio builds it: see
  *A .NET Framework repository* below.
- `build.gradle.kts` counts as Gradle.
- A solution file counts as .NET code only where it lists a project or a
  project file sits near it. A new repository holding only `<Solution />`,
  which Visual Studio needs before it opens a folder, builds nothing: it
  is set up as a new repository, its plan is asked for no suite, and its
  close owes none until a project exists.
- A suite that covers the whole repository (`covers: ["."]`) is
  `expensive: true`. Its run is the run of record, and a suite that is not
  expensive and covers what no expensive suite covers is refused.
- Tests are read by both spellings, in both languages: `*Test.cs` and
  `*Tests.cs`, `*Test.java` and `*Tests.java`. `test_glob` and `test_name`
  take a list, so a Spring Boot repository's `FooServiceTests.java` is the
  test named after `FooService.java`, as `FooServiceTest.java` would be.
- The Solution Explorer reads a solution file below the root the way it
  reads one at the root, and draws the projects that solution lists.

**The posture, in `dabbler.yaml`.** One member says how the framework
stands in the repository:

```yaml
posture: maintenance  # 214 tracked source or build file(s) when bootstrap ran (src/Thing.sln): the framework fits itself to them and writes no root build files. Changing this word to greenfield changes it.
```

- `greenfield` is what every repository was before the member existed, and
  an absent member reads as `greenfield`. A repository that never wrote the
  member behaves exactly as it did.
- Bootstrap writes `maintenance` when git already tracks a source or build
  file there, and `greenfield` when it tracks none. It writes the reason
  beside the word and says both in its output.
- Between `git init` and the first commit, with nothing tracked yet,
  bootstrap reads the source and build files on disk near the root
  instead: a repository holding a solution and its projects is
  `maintenance` before anything is committed.
- There is no prompt. The confirmation is the commit: you read one line in
  a file you are about to commit, and changing it is changing one word.
- A third word is refused at load, naming the word and the two accepted
  ones.

**What is never written under `maintenance`.** The framework writes nothing
at the root:

- no `.slnx` beside the repository's own solution file;
- no `Directory.Build.props` or `Directory.Build.targets`, which MSBuild
  imports into non-SDK projects too, so their settings would stop a C# 7.3
  project compiling;
- no parent POM;
- no line in the repository's `.gitignore`, and no tracked file untracked.

An existing repository already ignores what its build writes, in its own
words — `[Bb]in/` and `[Oo]bj/` from Visual Studio's template, a bare
`target` — and appending `bin/` beside them is a change to a file the
person did not ask to change. Where one does not, what a build
writes is part of the change the reviewer sees and the land commits, and the
rule is the person's to add.
Under `greenfield` the framework still writes the ignore rules for `bin/`,
`obj/` and `target/`.

Planning fits the repository. Session 1 is the same under both postures:
the engine reads what the repository holds, then asks in one message what
the repository and the brief do not already answer -- the purpose, the
general direction, the major constraints and the main guidance -- and takes
the answer in whatever form it comes. What the person did not say is
recorded as not said. A constraint is kept in the person's words, and an
architecture test is planned for one only where the person called it hard.
Under `maintenance`, session 2 keeps the projects as they are except where
the plan asks for a change to them, writes no skeleton, and breaks the work
into sessions of three to six steps. A retarget, a restructure or a change
of UI framework the plan asks for is planned as sessions, and each session
that moves a build file's target names that file under **Contract
change.**, below. The managed body tells the engine to keep each project's
target framework or JDK, project format, build tool and test framework as
found. A new file in a non-SDK project is listed in its `.csproj` as a
`Compile` or `Content` item, and a target change is a plan the person
approves.

Set-up reads a repository as `maintenance` where git tracks a source or
build file, and a script or a page counts: PowerShell, shell and batch
scripts, HTML and style sheets. A repository already set up keeps the word
it was given; its `dabbler.yaml` says how to change it.

**The build contract.** Under `maintenance`, the framework tells the
reviewer whether the target a session finds is the target it leaves. It
refuses nothing: the reviewer judges what it lists. `testing.controls`
cannot declare this comparison, replace it or drop it. It compares the working tree, element by
element, with the commit the session started on, which the router records
as the session's `startCommit` when it registers the session. That is not
HEAD at the time of the check: an engine that moves a target and commits
it has still moved it. The comparison covers every build file:

- `.csproj`, `.vbproj` and `.fsproj`: the root element's `Sdk` and
  `ToolsVersion`, and the `TargetFramework`, `TargetFrameworks`,
  `TargetFrameworkVersion`, `TargetFrameworkProfile`, `LangVersion`,
  `Nullable` and `ImplicitUsings` properties. Each declaration is compared
  on its own, under its condition or its `PropertyGroup`'s, so a Debug
  `LangVersion` that moved is not hidden by a Release one that did not.
  `Directory.Build.props` is read the same way. `global.json` is read for its `sdk` and `msbuild-sdks`.
- `packages.config`: every package's id, version and target framework.
- `Web.config` and `App.config`: the `targetFramework` of `compilation`
  and `httpRuntime`.
- `pom.xml`: `packaging`, `parent` and its `relativePath`, the `java.version` and
  `maven.compiler.source`, `target` and `release` properties, the compiler
  plugin's `source`, `target` and `release`, and the toolchains plugin's
  `jdk`. `.mvn/wrapper/maven-wrapper.properties` is read for its
  `distributionUrl`.
- Gradle: `sourceCompatibility`, `targetCompatibility`, the toolchain's
  `languageVersion` and the wrapper's `distributionUrl`.

The comparison reads declared text only. It runs no MSBuild, Maven or Gradle,
it stores no baseline, and it ignores SDK-style `PackageReference`
versions, which are the engine's to change within the target.

The comparison reads `fail` in these cases. Each names the file, the element,
the value at the session's start and the value in the tree:

- a moved element;
- an element added or removed: `<Nullable>enable</Nullable>` added to an
  SDK project, or `<maven.compiler.release>` added to a POM that built on
  JDK 8;
- a deleted build file;
- a new `.cs` or `.vb` file under a non-SDK project that no `Compile` item
  of that project lists;
- a new `.cshtml`, `.aspx` or `.ascx` file under a non-SDK project that no
  `Content` item lists.

A new build file, such as a test project the session adds, has nothing to
be held to. It passes, and its target is recorded in the detail. Under
`greenfield` nothing is compared.

**Where a moved target is caught.** Every round's brief carries the
posture and the comparison, with every moved element and unlisted file
named, and a moved target is one of the one-line warnings as well. The
reviewer raises a finding on a move the work did not ask for. Before
3.48.0 a moved target refused the round before a reviewer was asked.

**A target change that is the work.** Sometimes moving the target is the
work itself, for example when the shop moves a service from 4.5.1 to 4.8.
That change is approved in the session plan, by the person, before the
session starts. Put a paragraph in that session's section of
`session-plan.md`, naming each file in backticks and giving the reason:

```markdown
**Contract change.** `src/Web/Web.csproj`, `src/Web/Web.config` -- the
shop moves this service from 4.5.1 to 4.8.
```

Commit it with the plan, before the session starts. The framework reads
the paragraph from the session plan as committed at the commit the
session started on. The files it names report `not_applicable`, with the
reason in the detail, and every other build file is still compared. An engine
that writes the paragraph into its own section during the session
approves nothing, whether it leaves the edit in the working tree or
commits it, because neither is in the commit the session started on. A
session with a pre-registered `approved-plan.json` may record the change
there too, as `contract_change` with `files` and `reason`, bound into the
plan's hash. That record grants nothing and withholds nothing, whether it
is there or deleted. The engine being reviewed can write under
`.dabbler/`, and the file is bound to no commit. There is no flag on a
report, no override in a step and no environment variable. The plan the
person approved is the only way to approve a target change.

### A .NET Framework repository

A non-SDK project builds the way Visual Studio builds it. That needs
`MSBuild.exe` from a Visual Studio installation, the .NET Framework
targeting pack for the project's version, NuGet restoring
`packages.config`, and `vstest.console.exe` to run the test assembly. None
of that is `dotnet test`, and none of it runs anywhere but Windows.

**What the machine needs.**

- Windows.
- Visual Studio, or the Visual Studio Build Tools, with the "ASP.NET and
  web development" workload. Either one brings MSBuild, vstest and
  `vswhere.exe`.
- The targeting pack for each project's `TargetFrameworkVersion`, under
  `%ProgramFiles(x86)%\Reference Assemblies\Microsoft\Framework\.NETFramework`.
  A version Visual Studio did not install, such as 4.8.1, comes with that
  version's Developer Pack.

**What bootstrap declares.** `dabbler.yaml` gets a required `compile`
control and, where there is a test project, a suite:

```yaml
testing:
  suites:
    - name: dotnet-framework
      command: '{vstest} "Thing.Tests\bin\Debug\Thing.Tests.dll" "/logger:console;verbosity=minimal"'
      select: '{vstest} "Thing.Tests\bin\Debug\Thing.Tests.dll" "/logger:console;verbosity=minimal" /TestCaseFilter:FullyQualifiedName~{names}'
      select_separator: "|FullyQualifiedName~"
  controls:
    - name: compile
      kind: compile
      command: '{msbuild} "Thing.sln" /restore /t:Build /p:RestorePackagesConfig=true /p:Configuration=Debug /v:minimal /nologo'
      required: true
```

- The control builds the first solution near the root, or the first
  non-SDK project where there is no solution. `/restore` runs the
  `packages.config` restore in its own pass first, so the build sees the
  targets the restored packages bring.
- vstest runs a non-SDK test project whose `packages.config` or project
  file names a vstest adapter: `xunit.runner.visualstudio`,
  `NUnit3TestAdapter`, `NUnitTestAdapter` or `MSTest.TestAdapter`. A test
  project with a framework and no adapter package, an MSTest v1 project
  among them, is left out of the suite, and a comment above the suite names
  it, because vstest would run it and find nothing. Each assembly path
  comes from the project's Debug `OutputPath` and its `AssemblyName`. Where
  the project gives neither, MSBuild's defaults apply: `bin\Debug\` and the
  project file's name.
- Selection runs the tests named after the changed files through
  `/TestCaseFilter`. Two classes read
  `FullyQualifiedName~FooTests|FullyQualifiedName~BarTests`, one argument
  quoted for the shell.
- vstest cannot drive Fixie 1. A Fixie test project restored through
  `packages.config` gets Fixie's own console from the solution's
  `packages\` folder instead, and that suite runs whole. A comment above
  the suite says why. Fixie restored by `<PackageReference>` lands in the
  per-user NuGet folder, which no committed command can name, so it is
  left out and named the same way.

**How the tools are found.** `{msbuild}` and `{vstest}` are placeholders.
The framework fills them in when it runs the command. It asks `vswhere.exe`
at `%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\` for the latest
installation with MSBuild, once per run, and records the paths it used in
the control's detail and in the test run's detail. The record says which
MSBuild built the evidence. No path is stored anywhere. A Developer Command
Prompt is not needed, because the binaries are found rather than taken from
a shell.

**The stops at `session start`.** Under `maintenance`, a repository whose
suites or controls name either placeholder is checked against the machine
before the session is registered. The check reads the machine, never a
declaration. It stops, naming what to install, in three cases:

- the machine is not Windows: this project builds on Windows;
- `vswhere` is missing, or finds no MSBuild or vstest: install Visual
  Studio, or the Build Tools, with the "ASP.NET and web development"
  workload;
- a project's `TargetFrameworkVersion` has no targeting pack: install that
  version's Developer Pack, for example the .NET Framework 4.8.1 Developer
  Pack.

The framework never runs `dotnet test` in their place.

**A script typed into the engine's prompt at Start is not this framework.**
It is another extension activating an environment in every new terminal.
The Python Environments extension does this for a Python virtual
environment it finds in the folder. This framework creates none and needs
none. The remedy is on that machine, in that extension's settings.

## What comes back

Stdout carries exactly one thing — the instruction, as JSON. Everything
else the framework says goes to stderr, where you can read it and a
parser does not have to.

```
dabbler [11:31:20] run-started session=001 mode=pull
dabbler [11:31:20] instruction-issued seq=1 kind=step step=plan
```

```json
{
  "schema_version": 1,
  "seq": 1,
  "session_number": 1,
  "kind": "step",
  "step_id": "plan",
  "ask": "Plan session 001 of this repository. Its section of the session plan (session-plan.md) follows between the markers...",
  "answer_schema": "driver-work-plan.schema.json",
  "answer_command": "dabbler session report --sessions-dir C:\\temp\\pull-walk-61\\repo\\docs\\sessions --seq 1 --answer-file <path to the JSON you wrote>"
}
```

Three kinds reach the engine under the loop, and no fourth — the same
three the managed body names. A `wait` is the loop's own: it sleeps out the
framework's long work itself and never hands it to the engine. An
`interrupt` exists only under `session drive`, where the framework is the
one running the engine.

| `kind` | what it means | what you do |
| --- | --- | --- |
| `step` | work to do — the plan, or one step of it | do it, and start `answer_command` in the background: what it prints is the next instruction |
| `rejection` | your last answer was refused; `reasons` says why | put them right, answer again with **this** seq |
| `done` | the session is closed | stop |

`answer_command` is always literal and always right: run it as printed,
filling in the placeholders. It carries the seq the answer must name, so
an answer to a superseded instruction cannot be mistaken for the current
one.

## Answering

The first instruction asks for a work plan — the task in a paragraph and
the ordered steps, each with the files it will touch and at least one mechanical check that
proves it. Write it as JSON somewhere outside the tracked tree, carrying
`"session_number": 1` beside those members, and hand the file over:

```
dabbler session report --sessions-dir docs/sessions --seq 1 --answer-file .dabbler/scratch/plan-s1.json
report: session 001 seq 1 answered; work plan (1 step(s)) written to .dabbler/runs/s1/driver/plan.json; the driver reads it next.
```

An answer file says whose it is: a plan carries its session's
`session_number`, and a round's dispositions carry `round` as well. One
that leaves either out is refused with the member to add, and one that
names another session or round is refused too, so a file left over from
an earlier session cannot be declared as this one's. An accepted file
under `.dabbler/scratch/` is removed, so it cannot be answered again; a
refused one stays, to be corrected.

The next call accepts it, declares the session from it, and asks for the
first step:

```
dabbler [11:31:21] plan-accepted steps=["widget"]
declare: session 001 declared; releasable=no.
dabbler [11:31:21] phase phase=work
dabbler [11:31:22] instruction-issued seq=2 kind=step step=widget
```

A step's instruction carries the step's ask as the plan wrote it, the
time-limit line for any test command, and how to report. A step is
answered with its status and a line of notes:

```
dabbler session report --sessions-dir docs/sessions --seq 3 --step widget \
    --status done --notes "widget returns 2"
```

**The report is taken as given.** The framework runs no check and no test
at it and compares no list of files; what changed is read from the tree, for
the record alone. `--files` is accepted from an older author and read by
nothing. Tests run once the review is done, so a failure the author misses
is found then rather than at the step: an author runs what tests it likes
while it works. What the framework sees of the tree:

- **Only what git will commit is seen.** A file `.gitignore` covers --
  `bin/`, `obj/`, `node_modules/` -- is invisible to the review and to the
  land, so work left in one is not in the session.
- **The reviewer is told what the framework wrote.** The root build files
  and ignore rules the framework writes for the build in a session are in
  its diff; each round's brief lists them as the framework's, not the
  author's.
- **The router's own state writes are in the change set.** Registering a
  session writes `docs/sessions/sessions.json`, and `dabbler affected`
  measures everything since `HEAD`, so a repository maps `docs/sessions`
  (or `docs`) to no test — the scaffolded `dabbler.yaml` does, and one
  that was narrowed by hand must keep doing it. The one file the framework
  installs at registration, `.claude/settings.json`, is mapped to no test
  by the framework itself.

The plan's optional `repositories` member is for a plan whose *steps*
need the solution's other repositories on disk — it places each beside
this one, declaring only which solution it belongs to. A plan for one
repository of a many-repository solution leaves it out: the other
repositories existing is not the same as this plan needing them.

## When an answer is refused

A report is refused for one thing: it answers a question other than the one
outstanding. A plan or a disposition is refused where it does not fit its
schema or what was asked. The next `next` hands it back:

```json
{
  "seq": 3,
  "kind": "rejection",
  "step_id": "widget",
  "ask": "Change `widget()` in src/widget.mjs to return 2.\n\n...",
  "reasons": [
    "[report-step] the report names step 'gadget' and the instruction asked for 'widget'"
  ],
  "answer_schema": "driver-report.schema.json",
  "answer_command": "dabbler session report --sessions-dir C:\\temp\\pull-walk-61\\repo\\docs\\sessions --seq 3 --step widget --status done ..."
}
```

The slug in brackets is the rule that refused it, and it is stable: the
same name reaches the `reasons` here, the `rejected-thrice` stop that
quotes the last reasons, and anyone — a person or `dabbler triage` — asked
to say what went wrong.

Answer it with the new seq. A step is asked until it is answered; three
refusals of a plan or of a disposition stop the session
(`rejected-thrice`), with the last reasons on the run state, and carrying
on asks it afresh with the count at zero.

**A step that cannot be done is reported `--status blocked`**, with what is
in the way in `--notes`. The Work Explorer shows it as blocked and
the next step is handed over. The review still holds the change to the whole
of the session's plan section, so work left undone is a finding there.
The session stops where the author adds `--no-step-can-follow`, where a fix
is blocked, and where steps were blocked and nothing at all was changed. Once the person has cleared what was
in the way, `dabbler session next` asks the step afresh under a new seq. A
Mechanic's fix resumes it the same way.

The same shape carries the Primary Reviewer's findings. When a round is blocking
you are asked for a **disposition** per finding — `fix`, or `reject` with
a reason and evidence paths — as JSON. A `fix` becomes a step named
`fix-round-<N>`; a `reject` becomes a
dispute the next round must engage. A `reject` of a blocking finding may
also carry `"judge": true`, which asks for the dispute to be judged now
rather than at the cap — see
[A dispute judged before the cap](#a-dispute-judged-before-the-cap). A red run of record comes back the
same way, as a step named `fix-run-of-record` that carries the command, the
end of its output and where the rest is: your fix is reported like any
step, the whole change is reviewed again, and only then is the run made
again. Where your fix changed no file, the run is made once more with no
review. The step the framework is waiting on is written on `run.json` as
`pending_step` until its report is accepted, which is what lets the call
that resumes the session judge it before the phase's own work.

**The run of record is one run, made once a round has passed**, on exactly
the files to be committed: the commands under `testing.controls` (compile,
typecheck, lint, analyzer) first, then the suites. No declared command and
no suite runs before a round or between two. A command is recorded like a
suite, under the name `control:<kind>`, and one that is `required: true` is
held to green at the land and the close. One that is not has its failure
recorded and no more. A release session runs its whole suites and not
these commands, because the session before it was held to them.

A result cannot be typed. `dabbler test-evidence run --suite <name> --stage
final-full` runs the declared command and records what it exited with;
`test-evidence record` refuses.

Where the review that follows such a fix still blocks at the round cap, the
session stops there as any review at the cap does, and `dabbler verify
reopen` buys the next round.

Only a suite the close demands green comes back as that step. A suite
declared `required_for_close: false` in `dabbler.yaml` is still run as the
run of record and its red result is recorded, but its failure does not stop
the session: the framework logs `run-of-record-red-not-required` and goes on
to the next suite and the land. A release still demands it green — the
whole suites a release session runs stop it on any red expensive suite,
required for close or not.

The suites run against the tree as git will commit it. A file the session
created is not in git's index until the land adds it, so a test that lists
files with `git ls-files` — an architecture rule over the source is the
usual one — would not see it. For the length of each suite's run of record,
the session's untracked files that no ignore rule covers are made known to
the index as intent-to-add, and they are taken back out when the suite
ends. A cancel or a rollback afterwards finds the index as it was, and the
tree's digest does not move.

A suite that leaves files in the working tree that were not there when it
started stops the run of record at that suite, as a tests stop naming the
suite and the files. Left alone, the land would find files no round
reviewed and go back to verification, and the next run would write more.
There are two ways on: point the suite's output outside the tree or at a
path git ignores, or name the files as the session's work, and continue.
Nothing the suite wrote is ignored or deleted for you, and the stop comes
before the next suite runs and before any round is spent.

### What the Primary Reviewer can see, and what it may ask for

**Every round is of the whole change.** The first round and every later
one show the reviewer everything the session changed since the commit it
started on, work committed on the way included. A later round also shows
each earlier finding with what the author answered and any judgment, and
the reviewer says whether each one is answered. A new finding may concern
any part of the change. Generated output and the framework's own files are
left out, and a change over the size limit is refused, at every round
alike. A session started under an older version gets the whole change at
its next round.

A round on the **Copilot seat** holds three tools — list, search, read —
and the CLI runs them in its own process, so the framework can only
measure what was done. A round on the **direct-API path** holds none:
what it sees is the evidence bundle in front of it, and nothing else.

That second case has one opening, and it is off unless your repository
turns it on. With `verification.settings.api_file_requests: true`, an
API reviewer may **ask for files by path** — it emits a fenced
`file-request` block naming them, and the framework is what opens them.
Four things follow from the framework doing the opening rather than the
model:

- The request is **confined to the round's scope** and **counted against
  the same read budget** as a seat round's reads. A path outside either
  never reaches the filesystem: it is refused before a file is opened,
  and the refusal — with the boundary it met — is written onto the
  round's `agency` block. Nothing is dropped silently.
- What comes back is **the contents on disk**. There is no scrubbing
  layer between the file and the model on this path, so a read here is
  verbatim by construction and can never be recorded as `transformed`.
  The one thing a fenced block cannot express is a missing final
  newline, so a file without one arrives with one; nothing else is
  altered, and a file ending in blank lines keeps them.
- There is **exactly one further turn**. The files go back, and the
  answer to that turn is the verdict — not a loop, so a round costs at
  most twice its payload. A request the framework refused entirely buys
  no second turn at all: the first answer stands.
- The round records `mode: tools` **only if a file was actually
  delivered**. `operations_granted` says what was offered — `["read"]`
  where the setting is on — and `mode` says what the round had in front
  of it, so a reviewer that asked for nothing, or for nothing the
  framework could give it, records `mode: none` exactly as a blind round
  does. That is the distinction the measurement rests on: a round that
  saw only the evidence bundle is one of those, whatever it was offered.

`dabbler status` and the round's ledger row carry the whole account.
None of this is yours to drive: the framework decides, reads and records
it inside the verification job.

**A Word document is reviewed as its text.** Where a session's plan asks
for a `.docx`, the author writes the document directly with the best
document tooling it has and reads it before reporting the step; the step's
check proves the file opens, not that a script reproduces it. A reviewer
cannot read a Word file's bytes, so the evidence carries the document's
text instead, at every round, for every `.docx` the session created or
changed. The reviewer holds that text
to the plan and says nothing about layout, which it is not shown: how the
document looks is the person's to judge before they rely on it.

## `wait`: the framework's own long work

Three things take longer than a tool call: a verification round, the
build, the lint and the suites as the run of record, and the close. A release session has
no round and no step: its whole suites, its publish and its close are all
it runs, and the close's `published_when_releasable` row says whether it
shipped. (The preverify phase runs nothing: the tests that run are the
suites as the run of record — whole, or `final-targeted` where a whole run
costs more than a session should spend, with the whole suite before a
release — and the Primary Reviewer reviews without writing or running one.)
None
of them blocks an answer. The framework starts each one detached, and its
loop sleeps the wait out itself while the engine's waiter keeps waiting for
the next step. Under the bare pull, where an engine calls `next`, the wait
was handed to the engine instead, and this is what it looked like:

```
dabbler [11:31:30] phase phase=preverify
dabbler [11:31:30] phase phase=verify
dabbler [11:31:30] job-started name=verification pid=28444 log=.dabbler/runs/s1/driver/jobs/verification.log
dabbler [11:31:30] instruction-issued seq=4 kind=wait reasons=1
```

```json
{
  "seq": 4,
  "kind": "wait",
  "retry_after_seconds": 60,
  "log": ".dabbler/runs/s1/driver/jobs/verification.log",
  "answer_command": "dabbler session next --sessions-dir C:\\temp\\pull-walk-61\\repo\\docs\\sessions"
}
```

Nothing was owed there but a later look, and the look after the job
finished reported progress and collected the result:

```
dabbler [11:32:05] job-finished name=verification exit=0 log=.dabbler/runs/s1/driver/jobs/verification.log
dabbler [11:32:05] verification-passed
dabbler [11:32:05] phase phase=run-of-record
dabbler [11:32:05] job-started name=run of record: unit pid=49320 log=.dabbler/runs/s1/driver/jobs/run-of-record-unit.log
```

The log is the job's own output, whole:

```
running unit: node tests/run.mjs
widget ok
recorded unit [final-full]: passed in 1s (timed here)
```

`retry_after_seconds` is advice, not a floor: the driver judges the job's
real state on every look, and a look before the number is up is answered
with progress if the job has finished and with another `wait` if it has
not. The number is honest where it can be: a run-of-record wait names a
quarter over the suite's last recorded duration (floor ten seconds,
ceiling sixty), and a verification wait names sixty. Nothing needs
watching: `run.json` is the driver's state and only the driver moves it,
and the job writes its own status file beside its log
(`<job>.status.json`) at its exit.

**A `wait` is never the engine's to hold.** An engine that blocks for four
minutes waiting on a verification round hits whatever timeout its harness
puts on a command, and the harness kills the call rather than the work —
this is exactly how the driver spike died. The loop holds every wait, and
the engine's waiter is a background command that leaves its turn free.

Nothing holds the engine's turn for it: there is no hook. What tells a
person that nothing is answering an instruction is the Dabbler terminal's
silence watcher — a line once the engine has been quiet over an unmoved
tree for longer than the threshold, and again at each multiple of it — and
the Work Explorer's attention row. One session lost three hours to an
engine that answered a `wait` by polling `run.json` for a field only the
driver clears; the answer to that is a loop that owns the waits and a
person who can see the silence, not a hook that blocks every end of turn
in the repository. (`session start` for a
`claude-code` registration, and `bootstrap` under Claude Code, remove the
Stop hook an earlier framework installed: a hook whose verb no longer
exists would block every turn.)

**Under the loop, the silence is the loop's to notice.** Once an
instruction has waited past the threshold, and again at each multiple of
it, the loop records `instruction-overdue` in the session's
`supervision.jsonl`. The Dabbler terminal says it once and raises one VS
Code warning, which suggests asking the AI whether its waiter is still
running — the usual cause, and one the AI can put right itself. Nothing is
typed into the AI's chat on your behalf: a typed nudge would be logged as
your words.

### Who the session is waiting on, and for how long

At every moment exactly one thing is true, and `run.json` says which on its
`waiting` member: the **author** owes an answer, a framework **job** is
running against a deadline, or a **person** owes something. It carries what
the wait is for, since when, by when where there is a bound, and the last
REAL progress — the moment a persisted milestone changed (a phase, an
accepted step, a recorded round, a job started or collected), never a
heartbeat. `dabbler status`, the Work Explorer's session row and the
Dabbler terminal all read that one record and derive none of it a second
time:

```
Author owes step 4 — 2:13, handed over 14:27, nothing has read it
Author owes step 4 — 19:00, handed over 14:27, last seen 14:36; the framework cannot tell whether it is working
Reviewer: verification — 3:42 of 10:00
Framework: run of record: unit — 0:41 of 5:45
You: the reviewer is unreachable.
```

The first word is who owes the next move. In the Work Explorer the row of
the step in hand says the same in short: `Author since 14:27, last seen
14:36`.

**The only sign of an author the framework has is a changed file.** It does
not see the chat, and an author that is reading or thinking leaves nothing
behind. So "last seen" is when a file in the working tree last changed, and
after three minutes with no change the line says the framework cannot tell
whether the author is working. It never says the author is idle. The
terminal says the line again after three minutes and each time the silence
doubles; look at the author's own chat to know. Nothing is stopped or sent
because of it.

**"Nothing has read it" is its own sentence.** `dabbler session wait`
stamps a beacon beside the loop's heartbeat while it waits and again as it
hands an instruction over, so an instruction nothing ever picked up reads
differently from one an AI is working on. Delivery, not presence: a waiter
prints what it finds and exits, so "is one listening right now" is false
for every step an AI is busy answering. The second beta test spent six
hours with nobody reading its instruction and nothing on the screen could
say so.

**Every framework job runs against a deadline**, read from how long jobs of
that name have actually taken in this repository — three times the longest,
with a floor — or from a declared default for its family where this
repository has no history. Past it the job is ended and started once more,
because the framework cannot tell a hung job from a slow one and the cheap
way to ask is to run it again; a second deadline on the retry is a stop
that says which job, how long it ran, and where its log is. An author past
the threshold is told and is never failed: a person is not a job.

## Talking to the engine, and stopping the framework

They are two different things. Your CLI's own Esc or Ctrl+C interrupts the
engine; `dabbler session interrupt --stop` halts the framework. Neither
does the other's job.

**Talking to the engine is between you and your CLI.** It is your session:
press Esc or Ctrl+C, say what you meant, let it carry on. The framework
is not involved and does not need to be — nothing of yours is lost,
because the framework's state only moves when `next` is called.

**Stopping the framework** is `session interrupt`. Without `--stop` it is
a message that travels with the next instruction, so it reaches an engine
that is working from a script rather than reading your terminal:

```
dabbler session interrupt --sessions-dir docs/sessions --reason "the release notes want the version bumped too"
interrupt: held for session 001 (instruction 3); nothing is ended, and it arrives first among the reasons of the next instruction.
```

Sent once every step has been answered, it says that instead: the message
arrives only if the review raises another instruction, and the AI's own chat
is where to say it now.

```
dabbler [11:31:29] interrupt-deferred reason=the release notes want the version bumped too why=no invocation was running; it travels with the next instruction
```

and it arrives first among the next instruction's `reasons`:

```json
  "reasons": [
    "sent: the release notes want the version bumped too"
  ]
```

With `--stop` it halts the session instead:

```
dabbler session interrupt --sessions-dir docs/sessions --reason "I want to look at the diff first" --stop
interrupt: stop requested for session 001 (instruction 5); the driver ends the running invocation and halts -- the session stays in flight, and `session drive` re-runs it.
```

The stop lands on the next call, which prints no instruction and exits 1:

```
dabbler [11:31:38] run-resumed session=001 phase=verify mode=pull
dabbler: Session 001 paused (interrupted) in phase 'verify' after 0 invocation(s).
Somebody asked it to stop. I want to look at the diff first.
The dabbler command that met it has ended; session 001 remains in flight. Next: you. `dabbler session drive` resumes it from 'verify'; `dabbler session cancel` ends it instead.
```

**A Send reaches a stopped run too.** There is no invocation to end, so
the request is held and handed to the instruction that resumes the
session — which is exactly where you want a "and while you're at it"
to land. Only two things are refused: a session nothing ever drove, and
one whose drive completed, because a message queued for a closed session
would never be read and "Sent" would be a promise the framework broke.

**Stop Session** is the same verb as a click: it sits on the in-flight
session's row in the Work Explorer, asks for your reason, and runs
`session interrupt --stop` with it. It is honoured **inside a job** as well
as between phases — a verification round or a whole suite ends where you
asked rather than minutes later — and while the AI is working a step it is
read when the AI's answer arrives. The way back is `dabbler session next`,
run by the AI when you ask it to.

## When the framework stops

A stop closes nothing and loses nothing. The phase, the accepted steps,
the tree the next report is measured against and any job still running are
on `run.json` under `.dabbler/runs/s<N>/driver/`, and `stop` says in words which
bound was met. **The same call resumes** — there is no separate resume
verb, and no flag to remember:

```
dabbler [11:31:42] run-resumed session=001 phase=verify mode=pull after=interrupted
dabbler [11:31:42] job-finished name=verification exit=0 log=.dabbler/runs/s1/driver/jobs/verification.log
dabbler [11:31:42] verification-passed
```

Note what the second line says: the verification round the stop
interrupted kept running, and the resuming call collected its result. A
stop halts the framework's *loop*, not work already in flight.

**What is waiting on you is one list.** It holds the stops below, and the
[cards](#work-beyond-the-plan-that-the-author-wants-to-keep) of work a
finished session left for you to decide. In VS Code it is a panel below the
Work Explorer, *Waiting on You*, there only while something is and counted
on the extension's icon; in Visual Studio it is above the Work Explorer's
tree. `dabbler view owed` prints it, and `dabbler status` carries it as
`owed`. An item says what is owed and since when, shows the detail on hover,
and opens the whole of it: in VS Code by clicking it, in Visual Studio with
**Read All of It**. A stop's ways on are the ones the stop's own message names,
beneath it in VS Code and under **Ways On...** in Visual Studio, and choosing
one does what that message says:

- one the Work Explorer has, such as Cancel or Roll Back, asks and runs
  exactly as it does from the session's row;
- one the session's AI runs brings that AI's terminal forward. VS Code types
  the sentence at its prompt for you to send; Visual Studio says what to tell
  it. Where that AI is not open here, you are asked before another is opened;
- any other asks for what the command needs, such as your reason, or for a
  yes where it needs nothing, then runs it. What it printed is in the Output
  panel. Storing a key, and a command that runs the whole session, open in a
  terminal instead.

An item stays until the stop is over, which for most of them is when the AI
carries on: running a command here does not carry the session on by itself.

Three things that look like a failed review spend no round:

- **A review call that got no answer is tried again.** A request that got
  no answer from the reviewer's provider — `fetch failed`, a reset
  connection, a timeout — is retried on the provider's own `retry` block,
  and the round makes one further attempt after that. Only a call that
  still gets no answer stops, as `verification` with the code
  `provider-unreachable`: no verdict came back and no round was written,
  and the way on is to call `dabbler session next` again once the service
  answers. A call the provider answered with an error, on any attempt,
  stops as before.
- **A reviewer that answers nothing has not reviewed.** A reply with no
  text, or a bare `ISSUES FOUND` with nothing under it, is asked for once
  more from the same reviewer. Empty twice is the same
  `provider-unreachable` stop: it names the model you asked for and the
  model that answered, and no round and no finding is written. Call
  `dabbler session next` again, or choose another reviewer first with
  `dabbler configure --reviewer-model <id>`. An empty reply from the
  Auxiliary Reviewer is refused the same way and judges nothing.
  Before 3.46.2 an empty reply was recorded as a round, with the finding
  "(unparseable verifier response)". A session that carries one owes no
  answer to it: call `dabbler session next`, and the next round reviews the
  whole change, as every round does. The recorded round stays as it was
  written and counts towards the round cap; where it was the last one the
  cap allows, `dabbler verify reopen --rounds 1 --reason "<why>"` buys the
  review.
- **A red build or lint is no longer met here.** `verify` runs no declared
  command. They run after a round passes, and a red one is a
  `fix-run-of-record` step.

The stop kinds mean what they say: `rejected-thrice` (a plan or a
disposition), `blocked` (a step no later step can follow, or a fix, was
reported as impossible, with its notes), `tests`, `verification`,
`land` (the commit or push), `close` (a gate refused; its rows are in the
close's log), `interrupted` (you asked), `budget` (the invocation bound,
which only `session drive` below can meet), `tree` (the working tree
already carried changes when the declaration was made -- commit or revert
them; `session start` asks the same question first, so this one is met only
when the tree moved between the registration and the plan), `engine`,
`crash` (below).

**A loop that dies is started again, and a stop is not.** `session run
--mailbox` copies everything it writes to `.dabbler/runs/s<N>/driver/loop.log`,
whoever started it — the terminal the extension opens for it may never show a
word. An error it did not mean leaves `loop-crashed` on `supervision.jsonl`
and in the log, and **no stop** on `run.json`: nobody decided anything. The
waiter reads that absence. Finding the heartbeat stale and no stop recorded,
it starts the loop again itself, records `loop-restarted`, and goes on
waiting; the AI never sees the gap. It does this at most twice for one point
— the phase and the seq last issued — and the count starts afresh once the
loop gets past it. A third death at the same point is recorded as a `crash`
stop, whose ways on name the log and the restart, and the waiter prints it
like any other. **A recorded stop is never restarted**: every other kind was
meant, and the way past one is the stop's own.

`stop_history` keeps the last few stops, oldest first, if you want to see
the shape of a run. A close or a publish that has already happened is
collected by the next call rather than made again, so running `next` after
closing or packaging by hand moves the session on.

**A close stop after the land** is the one stop that finds the work already
committed and pushed: a gate refused at the close, after the verified tree
reached the remote. The run of record asks the suite question before it
lands — a repository that builds code with no suite declared gets a
`fix-run-of-record` step there, before the commit — but a run that
reached the close before that, or a gate only the close can judge, still
leaves you here. The way out is to repair it:
declare the suite (or fix what the gate named), and the next call resumes and
takes the session back through the phase the refused gate owes. **Not
`session cancel --force`**: a cancel ends the session's record, and it
does not unpush what was pushed.

If a job **vanished** — no process and no recorded result, which is what a
machine restart leaves — that is a stop too, and deliberately: re-running
a verification round nobody recorded would spend another round's worth of
provider calls on a fact that was never written down.

### Who ends a session, and who holds a release

**Whether a session releases is decided in one place**: its heading in the
session plan. A session headed `(release: <version>)` is a release session
and is the only kind that publishes; `session start` on one opens no AI and
drives it through the whole suites, the publish and the close. A work plan
that names `release` or `hold_release` is refused: an ordinary session never
publishes. There is no typed declaration and no second door.

**A release stamps its own version.** No ordinary session needs to bump
it first. Where `version.json` says an older version than the heading, the
release's start writes the heading's version into it, runs the
repository's stamp command (`stamp` in `version.json`; this repository's
is `npm run stamp:version`), and gives the changelog's Unreleased entries
the version and the date as their heading. It commits that as its own
commit, `Stamp <version>`, and pushes it before the whole suites run, so
the suites run on the tree that is published. Started again, it finds the
version already set and stamps nothing. A heading whose version is not
newer than `version.json` is refused: change the version in the heading.

**A release runs a suite again only where its last whole run no longer
proves the tree.** That run is bound to the whole tree, not only to what
the suite `covers`: change any file after it and the release runs the
suite whole. The framework's own record of its sessions is left out, and
the choices `dabbler configure` writes — the engine, the models, the
vehicles, the Mechanic and the credential names —
in `.vscode/settings.json` do not count either. Choosing a model just
before a release runs nothing again. Any other setting in that file does
count, and a file that does not parse counts whole.

**Committing the framework's own files during a release is harmless.** The
start leaves `sessions.json`, `activity-log.json` and
`project-work-plan.md` modified, and committing them while the suites run
changes nothing: the release still owes no review. The same is true of the
other files the framework writes, `change-log.md`, `decisions-log.md` and
the pages in `docs/transcripts/`. A commit that touches any other file,
`session-plan.md` included, is a change, and so is a history rewritten so
that the commit the session started on is no longer behind HEAD.

**A release that cannot or should not happen is held, by a person:**

    dabbler session hold-release --reason "<why>"

The session then closes as held — landed, verified, nothing published — and
the close says so in your words. It is one way only: nothing releases a
hold, because releasing afterwards is deciding in hindsight what may reach a
feed, and it is refused once the session has published. The `publish` stop
offers it as its second way on. Before it existed a release that could not
succeed left two exits, publish or cancel.

**A release asks the Marketplace before it says published.** A tag on
origin is what CI publishes from, not proof that it did: six releases of
the Visual Studio extension were refused by Microsoft's publishing tool
while each release session recorded `published`. Where `version.json`
names `served_as` — each Marketplace identity the release must be served
under, with the workflow that publishes it — the release session, once the
tag is on origin, asks the Marketplace about each identity, once a minute
for up to twenty minutes, because the publish job waits for a person's
approval in GitHub and then takes some minutes. The `published` row is
written when every identity serves the version. Otherwise the session
stops on `unserved`, naming each identity not served and its workflow.
Its ways on:

- `dabbler session next` asks again — for a publish that was only slow,
  waited on its approval, or failed and was re-run in GitHub. Nothing is
  tagged or pushed again.
- `dabbler session waive --reason "<why>"` is a person's: the release
  closes, and the record names what the Marketplace did not serve. Of a
  release session's stops, this is the only one a person may go past.

A repository that names no `served_as` is asked nothing and is published
by its tag, as before. `dabbler release --verify-install` asks the same
question by hand and prints one line per identity.

**Ending a session by force is a person's act, whichever engine asks.**
`session cancel --force` and `session close --force` are refused to an
engine in the same words, as `session hold-release` is: report the step
blocked and say why. The router reads the caller: a click in the editor is a
person, an engine's marker is an engine, and anything else is a person. The
markers — each vendor's own, and `DABBLER_ENGINE_TERMINAL`, which the
extension and the framework set on every engine they start — make a known
engine an engine wherever it runs. An interactive terminal is not asked
for: the `dabbler` command the extension installs runs the router under the
editor's Node, which reports none, and a person at a VS Code terminal is still
a person.
`docs/design/engine-environment-markers.md` has the readings and says what
this is not. The cancel a stop prints runs as
printed: `dabbler session cancel --force --reason "<why>"` means the session
in flight. It says what it left uncommitted, and the next `session start`
offers to commit that or undo it.

**Cancelling is a person's, forced or not.** A cancel is for objectives no
longer wanted, which an engine cannot judge, so `session cancel` is refused
to an engine in the same sentence as the forced form: report the step
blocked and say why, and the person cancels from the Work Explorer. An
engine that could cancel the session it was working did so over a check it
could have amended, then started and cancelled the five sessions after it
chasing the one it had ended (2026-10-02); a blocked report leaves the
session in flight, names the person as the next move, and every start of a
later session is refused until they decide. The reason goes on the record,
the working tree is left exactly as it was, and the framework reads the
ledger again before every commit, push, publish and close, so nothing of a
cancelled session is landed afterwards.

**Rollback: the third way.** A cancel is for objectives no longer wanted; a
session whose implementation went wrong, or a problem that spans several
sessions, is rolled back instead -- to the start of whichever session you
name:

    dabbler session rollback [N] --reason "<why>"

N is a session in flight or completed; omitted, it is the session in
flight. It and every session after it are undone and return to
not-started. A cancelled session is restore's, and one that has not started
has nothing to roll back. A person's verb, refused to an engine like the
cancel; every stop offers it beside the cancel. What it does, in order: any
session in flight is cancelled with the reason marked `rollback:`, which is
the write every loop and waiter reads at its next boundary and ends on; the
repository goes back to the commit session N started on -- recorded on its
row as `startCommit` when it was started -- by reverting every commit since
it, newest first, and pushing, so pushed history is never rewritten (a
hard reset and a clean of untracked files where nothing was committed;
ignored files stay); the run record of every undone session is moved aside
the way a start moves a reused number's, their test runs leave the record,
and the restored ledger is recorded as a sanctioned write, so the close's
integrity axis accepts it -- which is why a `git checkout` of an older
ledger by hand never worked. The rollback goes on the activity log, under
session N in `project-work-plan.md` with the span it undid, and is
committed as the framework's own files: "Roll back to the start of session
N of sessions". Three guard rails, and no more. A rollback stops short of a
release: it refuses to reach or pass a session that released, because a tag
and a listing cannot be unpublished and a release run again would collide
with its own tag. Work no commit holds is kept first, as one commit on a
local branch named `dabbler/rolled-back/s<N>-<time>`, so nothing a rollback
touches is gone: it comes back with `git checkout <branch> -- <paths>` or a
cherry-pick -- and what it reverted is still in history, so a rollback
itself is undone with `git revert` of its commits, which the ledger's
integrity check accepts because the restored file is one the router wrote.
`--dry-run` says what would be undone -- the sessions, the commits, whose
and how old, and what the tree carries -- as JSON and changes nothing; the
Work Explorer's dialog reads it, so the person decides on facts, and the
rollback it then runs carries `--as-of <HEAD>`, the commit those facts were
read at: a repository that moved while the dialog was open is refused
rather than rolled back on facts it no longer states. A stop is reported
before it is rolled back, never after: the rollback moves aside the run
record a report is read from, and the tracked file the Mechanic's lines for
the maintainers are in goes back with everything else. At a terminal, run
`dabbler session defect-report --rolling-back` first, which says in the
report that you chose to roll back and nothing else of it; where a stop
stands, the Work Explorer's dialog offers Report, Then Roll Back, which
does the same in one choice and still sends nothing. The
sessions are at not-started with the plan as it was at that start; amend
the plan, then Start Session again. A job still running finishes into a
directory nothing reads. Nothing under `.dabbler/` is tracked for any of
this.

**Going past a stop with `session waive`: waive a rule, never falsify a
record.** Where a gate is wrong for this session and you have read it, you
may take the session past the stop it stands at, once, on the record:

    dabbler session waive --reason "<why>"

`session waive` is a person's verb, refused to an engine like the cancel:
an engine reports the step blocked and says which stop to go past and why,
and you decide. It writes
one row to the run's `exceptions.jsonl` -- the stop as the framework wrote
it, your reason, who was working, and the commit and tree it was given at --
and a line on the activity log. The next `session next` goes past that stop
instead of into it, and what was unmet stays written as unmet:

- a test run stays a failed run, and the session
  goes on to the run of record, which runs every other suite and does not
  run the waived one again; the land holds the others to green;
- a verification -- every code of it -- keeps its verdict, none or the
  findings as they stand, and the session goes on to the run of record;
- a refused close records the gates it named as waived, and completes this
  session and no other.

A gate over evidence a `session waive` row covered reports `waived`,
naming the row, rather than refusing the same fact again. The
session closes `complete` with its verdict what it truly was; the close's
line says "closed with N authorised exception(s)", `dabbler status` carries
each one, and the transcript shows what was unmet, who authorised going on,
and why. One `session waive` is of that stop only: the next stop, or the
same rule refusing a tree that has moved since, needs its own. It cannot
reach an `engine`, `crash`, `interrupted`, `budget`, `funds`, `tree`,
`land` or `blocked` stop, or three refusals of a plan or a disposition, because
going past cannot make a push or a provider answer; nor a release session,
because an unpublished release is not closed as one. `session close
--force` is not this: it abandons a whole plan, and a single gate is passed
with `dabbler session waive`.

**An exception is requested, checked and authorised -- by three roles, each
in its own words.** Most stops that end here are real blockers, not anyone
trying to cheat, and what must not happen is a person handed something that
makes no sense. So what you read before typing a reason is assembled by the
framework from parts it does not paraphrase:

- **The Mechanic requests, where one is turned on.** It is retired and off
  by default; with none, no request is written, and the card says so and is
  otherwise the same. Where the wall is a rule and no fix within the
  rules clears it, the Mechanic does not work around it: it asks, with its
  `mechanic-log.md` entry carrying more lines -- **Stop at** (the stop's own
  timestamp, so the request is of that stop and no later one),
  **Rule in the way** (the rule's own words, from the stop),
  **Why it is wrong here**, **What going
  past it lets through**, **What was tried within the rules**, and two
  lines for the framework's maintainers, **Problem for the maintainers** and
  **Fix for the maintainers**, which name nothing of the repository. Its
  **Deterministic fix** line is the framework change the exception argues
  for. Called in unattended, it writes the request, says so in its memo and
  hands back: going past a stop is never its to do.
- **An adviser checks, when you ask.** `dabbler triage` (*Check this stop* in
  the Work Explorer, which says first that it is one provider call, and is:
  an answer that does not fit is refused, not asked again) has a
  provider that is not the author's read the record and the request, and
  answer three more things: the path within the rules, as the exact commands
  or "none found" -- which is never agreement with the request; whether the
  request's account of the stop matches the record, and what differs; and
  whether a person who was not there could follow it. The answer is kept as
  an advice row in the run's `exceptions.jsonl`, the adviser named; advice
  authorises nothing and no gate reads it. A path it names is tried rather
  than argued: the Mechanic runs it and adds what happened to its entry. A
  second opinion is `dabbler triage --provider <the first adviser's>`, run
  when you want one. Nothing runs a check on its own, and a stop that keeps
  coming back on the same step leads its ways on with the offer.
- **You authorise.** `dabbler session waive` with no `--reason` (*Review
  exception* in the Work Explorer) prints the card and changes nothing: the
  rule and what was unmet, from the record; the request, in the Mechanic's
  words; the advice, in the adviser's words, leading with a within-rules path
  where one was named; and what the record will say once you authorise. Where
  no check was run the card says "no independent check was run", and where
  the adviser could not be reached, or answered in a shape that could not be
  used, it says so -- none of these refuses you. Then
  `dabbler session waive --reason "<why>"` is the decision, on the record.

A consult opened to help you decide reads what you read: with a stop
standing, `dabbler consult` says whether an exception has been requested,
checked or authorised, and names `mechanic-log.md` and the run's
`exceptions.jsonl`. A session closed past one carries a mark with the count
in the Work Explorer, and *Open Transcript at its Exceptions* opens its page
at the section that says what was unmet, who authorised going on, and why.

**When the framework itself is the wall: go past it on the record with
`session waive`, then send the report.** In a repository where the framework
is an installed package, a rule that is wrong is fixed nowhere you can reach.
Go past it with `session waive` as above, and then tell the people who can
fix it:

    dabbler session defect-report

(*Report this stop to Dabbler* in the Work Explorer; `--session N` reports
the last stop session N met.) It writes one markdown file under
`.dabbler/reports/` and prints its path, and it has four sections. **Where**
holds only values the framework owns: the router's and the extension's
versions, the engine, the vehicles, the platform, and the stop's kind, code,
phase and rule. **Problem** and **Suggested fix** are the Mechanic's two
lines for the maintainers, from its request, written in the framework's
terms. **Example** is yours to write or to leave empty. The stop's reason,
the engine's notes, the request's other lines and the advice are never in
it, and neither is the reason you gave `session waive`: they are about your
repository, and they stay in its record.

Before either drafted line goes in, the framework removes every code snippet
that is not a `dabbler` command. It replaces what it recognises as your
repository's -- tracked paths and their folders, the repository's name, its
modules, projects and step ids, URLs and hosts that are not the
framework's, email addresses, credentials -- with numbered placeholders
such as `<file-1>`. Then the Primary Reviewer is sent those two passages
and nothing else, and names any phrase that is still yours; each one is
replaced the same way, and nothing is rewritten. The key, placeholder to
original, sits beside the report: it is yours to keep and never to send.
Where no reviewer can be reached, or no request stands, the two sections
are left for you to write, and any draft stays in a separate file beside
the report. Drafted prose that nobody checked never goes into the report.

Writing it is one provider call, made when you ask and not before. Sending
it is yours: the last line names the `bugs` address in the installed
extension's own manifest, and the Work Explorer copies the report and opens
that address only when you say so. The framework makes no network call with
a report, and nothing in configuration can make it. The replacement and the
check do not catch everything, so read the report before you send it -- it
is short so that you can.

**A cancelled session ends its loop.** The loop reads the ledger at every
phase boundary, while it waits for an answer, while a job runs, and again
before the commit and before the push. A session cancelled or force-closed
from another process is not driven one phase further: nothing of its work is
added, committed or pushed, no stop is recorded, and the AI's waiter prints a
`done` that says the session was cancelled, by whom and why, and to stop.

**Under a live loop the waiter is what is run again — never `session
next`.** `session next` registers and takes the lease, which ends a mailbox
loop mid-save with no stop recorded and its last accepted answer lost, so it
refuses while a loop's heartbeat is live and says to run `dabbler session
wait`. A report that answers an instruction already replaced is refused with
the same advice; nothing already done is lost.

### When you ask your engine for help

Sooner or later you will type "it's stuck — sort it out" into your CLI.
This is the protocol the engine should follow, in this order, because the
order is what keeps it honest.

**1. Read the framework's own account first, and never the scrollback.**
There are four places and they are all files:

```
dabbler status --sessions-dir docs/sessions
```

`status` says where the session is. `run.json` under `.dabbler/runs/s<N>/driver/`
carries the `stop` — its `kind`, its `reason` in words, and the step it was
on. A run written before 2.9.0 may also carry a `class`; nothing reads it. The outstanding `instruction.json` carries `reasons` when
the last answer was refused, each one opening with the rule that refused
it in brackets. The transcripts, `engine-NN.log` beside them, are what the
engine actually did. The scrollback is what the engine *remembers*; these
are what happened, and the two differ exactly when it matters most.

**2. Verify the claim before acting on it.** A stop's reason is a
symptom. The rule slug it carries — `[report-step]`,
`[report-seq]`, `[no-work-plan]` — names a rule that is a readable line
of code, and the condition it describes can be reproduced. An engine that
skips this fixes the story it told itself about the failure. Nothing below
is worth doing until the diagnosis survives being checked.

**3. Then work out whose it is to fix**, because that is the question
that stalls a session:

- **On this repository, the framework is source in the tree.** The engine
  may fix it. The fix is ordinary work — it rides in the session's own
  diff and the reviewer reviews it with everything else. Sessions 60 and
  62 both did exactly that on the operator's word. This is written down
  because session 62's engine wrote a correct diagnosis of a framework
  defect and then waited, believing the change was somebody else's to
  make; the session stayed stopped on a gate that one edit would have moved.
- **On a consumer repository, the framework is an installed package** the
  session did not write, and editing it there is a fix that vanishes at
  the next `npm i`. Report the step `blocked` with the diagnosis in
  `--notes`, and raise an owed item pointing at dabbler. The fix ships as
  a release, and the session says plainly what it is waiting for.

**4. Four things are never touched, on either.** Anything under
`.dabbler/runs/`; `sessions.json`; a verification verdict; a gate. These
are the record and the judgment over it, and a session that edits them has
stopped being evidence of anything. If a gate is wrong, prove it is wrong
and say so — do not step around it.

**5. And stopping costs nothing.** If it is late, or the diagnosis needs
someone who is not at the keyboard, stop calling `next`. Nothing expires.
The session resumes from the phase it is in, and nothing already accepted
is asked for again.

### Handing a session to another AI

Sometimes the AI authoring a session cannot finish it, and a more capable
one could. Do not close its chat and have another AI run `dabbler session
next`: that works, and it leaves the record naming the first AI as the
author of work it never did. It also skips the check that the AI
finishing the work is not from the Primary Reviewer's vendor. Hand the
session over instead:

1. **Stop it.** Stop Session on the row is enough; it lands between steps.
2. **Hand it over**, from your own terminal:

   ```
   dabbler session handover --engine <engine> --model <model> --reason "<why>"
   ```

   or choose **Hand Over Session** on the stopped session's row in the
   Work Explorer, which asks for the engine, the model and your reason.
   Left out, `--engine` and `--model` are this checkout's own choices.
3. **Open that AI and have it run `dabbler session next`.** In VS Code,
   Hand Over Session opens it for you.

**What the record keeps.** The AI that began the session stays its
author on the record; the handover adds the new one, with the step it
took over from and your reason. Nothing already written is rewritten.
`dabbler status`, the row's tooltip and the session's transcript page name
each author and the steps each one took.

**What is refused**, before anything is written:

- an engine running it -- a handover is a person's verb, as `session waive` is;
- a session that is not stopped;
- a new author from the vendor of the Primary Reviewer or the Auxiliary
  Reviewer, naming which -- the reviewers do not change mid-session;
- an engine this machine does not have, or a model its list does not name.

**What the new AI is told.** Its first instruction opens with who handed
the session over, your reason, the session's section of the plan, and the
work plan with each step marked done, blocked or owed. It starts from a fresh
context and needs nothing from the old chat. Steps already accepted are
not asked for again.

**A consult never carries a session on.** An AI opened to consult reads
and advises. It never runs `session next`, and where you want another AI
to finish the work, the consult tells you to hand the session over.

**What a stop does.** It comes to you. The message says what happened, who
acts next and the ways on, each with what it costs and its command. No
other AI is called first. Hand over when the *author* is the problem: the
work is plain and this AI cannot get it right. Where the *framework* is in
the way, such as a rule that misfires, **Consult with AI** helps you decide,
and `session waive` goes past a stop that has a rule to go past.

**The Mechanic is retired.** It was a fresh AI the framework called in at a
stop before the stop became yours. In the run records of this framework's
own author it never cleared one, so it is off unless a repository or a
machine turns it on, and a later release removes it. Off, no stop names it
and neither extension shows it. A choice of `unattended` or `attended` made
before still holds; `dabbler configure --mechanic off` ends it. The rest of
this section is about a repository that keeps it on.

**When the framework calls the Mechanic by itself.** With the Mechanic
set to `unattended` (`dabbler configure --mechanic unattended`), the
framework calls a Mechanic at
a stop before the stop becomes yours, and never at a stop only you can
decide: a request to judge a dispute early, a dispute at the round limit,
or a step reported blocked at the step where you stopped the session.
Those come straight to you, and the loop log says why. Where no Mechanic
Model is chosen, the Mechanic runs on the model the session was started
on, which its engine has already accepted. An engine that ends at once,
changing nothing and writing no memo, spends none of the session's two
attempts; the stop says so and names `dabbler configure --mechanic-model`.
An attempt that only wrote its `mechanic-log.md` entry is a diagnosis,
not a fix: the entry is kept, the stop comes to you with the memo, and
nothing is run again on its account. That log is not an uncommitted
change before the work is declared, and the session's land commits it.
Where an attempt is undone, the transcript names the files it touched,
with the lines added and removed in each; the diff itself stays in the
session's log on this machine.

While it works, VS Code opens a terminal named `Mechanic — session <N> —
<repository>`, in the place the Dabbler terminal's setting puts terminals.
It doesn't take the focus. It shows what the Mechanic does, as the engine
puts it in readable form, and the loop log's line when each attempt is
called. The terminal is read-only, and you can't type to the Mechanic
there. Its last line says how the attempt ended: the fix was taken
(`mechanic-fixed`), the attempt was undone and why (`mechanic-undone`),
or the stop came back to you (`mechanic-handed-back`,
`mechanic-not-started`). It stays open so you can read it, and a second
attempt in the same session uses the same terminal. If you opened it
after the Mechanic began, it shows everything from the start. It closes
when the session ends. To talk to a Mechanic yourself, set it to
`attended` (`dabbler configure --mechanic attended`) and open one from
the stop.

Attended or not, a Mechanic changes nothing outside the working tree: no
user or machine environment variable, no global git configuration, no
install. A change it thinks the machine needs is written for you to make.

### What closes a finding

Every blocking finding carries an **acceptance criterion**: the closed
question that settles whether it is fixed. The round after a fix answers,
for each blocking finding of the round before, whether that criterion now
passes, and where it passes the finding is resolved. A reviewer may not
keep a finding open by asking for more each round.

A **harder case of the same thing** is a new finding, not the old one
re-raised. It states its own violation of the session plan, its own impact
and its own evidence, and it blocks only if it clears the "so what?" test
by itself. A defect the first criterion was too weak to reach may be
raised that way. Nothing in the framework
checks that a round kept to its earlier criterion: this is what the
reviewer is told.

**A plan changed during the session.** Where the session's section of
`session-plan.md` differs from the text at the session's start, the
reviewer is shown both and holds the work to the start. A change that
removes or weakens what the section asked for is reported as a finding,
and a person's judgment settles it: `dabbler verify judge`, or an
adjudication a person called. That finding's acceptance criterion asks for
the judgment or for the work, and for nothing else. When a person approved
the change, the author answers the finding by rejecting it with `"judge":
true`, and the session stops for that person, as below. What a maintained
repository's build files are compared with is a separate matter, set out
under *The build contract*.

### A dispute judged before the cap

When the author disputes a finding and the Primary Reviewer upholds it, the
same finding comes back round after round, and only the cap used to end
that. Now the framework has the dispute judged before the cap, by the
Auxiliary Reviewer, and nobody waits for a person to say yes.

- **Which disputes are judged.** Two answers send a dispute to judgment,
  and only of a **blocking** finding. A minor finding never holds a session
  back, so there is nothing to judge: an answer that asks for one is
  refused.
  - A `reject` of a blocking finding in a round that was shown the
    author's dispute from the round before. The reviewer has had its second
    look and kept the finding. It is told to begin a finding it keeps with
    `[KEPT round R, finding I]`, naming the one it keeps, so the author's
    instruction, a stop and the transcript show which it is. That mark is
    the reviewer's label: what sends the dispute to judgment is the record,
    not the mark.
  - A `reject` that carries `"judge": true`, at any round, the first
    included. The author asks for the dispute to be judged now.

  A dispute the author makes at a first `reject` without asking is not
  judged: the reviewer's second look settles most of them.
- **What happens next.** The dispute is recorded as it always is, and the
  framework makes the one call `dabbler verify adjudicate` makes, over
  those findings only: a provider that has neither written nor reviewed
  the session judges them, and raises none of its own. The session carries
  on. The terminal and the loop log say that a judgment was asked for
  (`judgment-asked`), of which findings, and who gave it and what it was
  (`judgment-given`).
- **When it stops for you instead.** The session stops (stop code
  `judgment-requested`) only where the call cannot be made or should not
  be, and the stop says which:
  - no third vendor is reachable on this machine;
  - the call failed, or the account that pays for it has no funds;
  - the finding reports that this session's plan section changed during
    the session — the section differs from the one committed at the start,
    and the finding cites the session plan. Only you know whether you
    approved the change, so only that finding waits for you, and the
    others of the round are judged.

  The stop names each finding to be judged, in the reviewer's words,
  beside the author's grounds and what they cite, and gives three ways on.
  Running one of them is your decision. The author runs none of them, and
  each is refused to an engine.
  1. **The Auxiliary Reviewer judges them**: `dabbler verify adjudicate`,
     the same call the framework could not make, once what stopped it is
     put right.
  2. **You judge them**: `dabbler verify judge --uphold <F> --reason
     "<why>"`, or `--overrule <F>`, once for each finding. No model is
     called, and the record carries your name and your reason.
  3. **Neither**: `dabbler verify judge --decline`. It costs nothing. The
     next round takes the dispute up beside the reviewer's findings, as it
     did before.

  Then carry on with `dabbler session next`.
- **What a judgment does to the rounds that follow.**
  - An **overruled** finding is settled. Every later round is shown the
    judgment, who gave it and why, and is told not to raise the finding
    again.
  - An **upheld** finding goes back to the author as a fix, and the author
    may not dispute it again. The next round is shown the judgment and says
    whether the fix resolves it. If the fix does not, the reviewer raises it
    again marked `[UPHELD]`, and the author can only answer that `fix`.
    The reviewer is told of the mark only where a judgment or an
    adjudication upheld a finding, and the mark names which —
    `[UPHELD round 2, finding 0]`. The mark is the reviewer's label and not
    the record: one that names no finding an earlier round's judgment
    upheld is disputed like any other.
  - If **every** blocking finding of the round is overruled, no fix is
    owed, and nothing reviewable has changed since the round, the session
    is `VERIFIED`, recorded the same way as an adjudication at the cap.
    Otherwise the rounds carry on, and the next round reads whatever
    changed.
  - A judgment is not a round and does not count toward the cap. A finding
    is judged once, and a session may hold more than one judgment.

At the cap nothing changes: a dispute in the cap's own round is answered by
the cap's stop, below.

### Work beyond the plan that the author wants to keep

The reviewer may find work the plan's section neither asks for nor needs,
or names as a non-goal: a finding of category **Beyond the plan**. The author
answers it by removing the work, or by rejecting the finding with a reason.
A rejected one is not judged, and it does not stop the session. You decide
it, when you are ready, after the session has finished.

1. **The reviewer writes a card.** Its next reply carries one question in a
   plain sentence, the sentence of the plan it turns on and its concern. The
   author's reason and where the changed lines are go beside them. No other
   call is made. The reviewer may withdraw the finding instead.
2. **The session finishes, held.** The suites run, the work is committed, and
   it is **not pushed**. The record keeps five facts apart: finished, passed
   by the reviewer, approved by a person, committed, pushed. The Work Explorer
   shows the session as *held*, and nothing else pushes this branch until the
   cards are settled: not a transcript, a changed setting or a release. Do not
   push it by hand with `git push`, which no Dabbler rule can see.
3. **You decide, in the editor.** Each card is under *Decisions* in the
   **Waiting on You** list, undecided until you pick:
   - **Approve** keeps the work as it is;
   - **Insert session** sends it to a session of its own.

   One **Apply** says what will happen, asks, and then acts on the cards you
   decided. It refuses, and does nothing, where the cards or the committed
   work changed since they were shown. No command takes a decision:
   `dabbler view owed` and `dabbler status` show the cards and say where to
   decide them.
4. **What a decision does.** While any card is undecided, a decision is
   recorded and nothing else moves. Once every card is decided:
   - all approved: the framework pushes. The record says you approved each, by
     the name git has for you, and never that the reviewer passed it. Where a
     gate moves the trunk (`release.gate: candidate`), the work goes up as a
     `candidate/s<N>` branch, and the record says that until the next session
     to close finds it on the trunk;
   - any sent to a session: **one** session is inserted next in the plan,
     listing each of those cards in full, and the sessions still to run after
     it move up one number. It is committed and not pushed. Start it like any
     other, on whichever model you choose. When it passes, the framework pushes
     both. If it closes without passing, its cards come back to you; if you
     cancel it, its cards are set aside and no longer hold the work.

**Nothing starts past an undecided card.** `session start` refuses, and says how
many cards wait and where. A release refuses while any card is open, one sent
to a session included. Rolling a held session back takes its commits off the
branch, never pushes them, and keeps them on a local branch it names.

### At the cap: the last fix is reviewed, once

The round cap counts the rounds that may send work back to the author.
When it is reached with blocking findings the author has answered, the
framework does not land that answer unread. It opens **one more round**,
past the cap, over the change since the last one. No report or flag asks
for it, and it sends nothing back:

- **It finds nothing blocking.** The session is `VERIFIED` and goes on to
  the run of record and the close, like any clean round.
- **The tree has not moved since the last round.** Nothing answers the
  findings, and the session is UNRESOLVED: nothing lands but the record.
- **It still finds something blocking.** The session stops for a person
  (stop code `cap-reviewed`). No terminal row is written. The stop names
  what the reviewer still holds and gives four ways on:
  1. **The Auxiliary Reviewer judges the findings.** Record a dispute
     against each finding (`dabbler verify dispute`), then run `dabbler
     verify adjudicate`. That is one call to a provider that has neither
     written nor reviewed the session, and its judgment ends the loop.
  2. **Buy further rounds** with `dabbler verify reopen --rounds N
     --reason "<why>"`. The findings go back to the author first, and
     reaching the new cap stops the session again.
  3. **Review the work yourself** with `dabbler verify person-review`. No
     model is called; see [A person's review](#a-persons-review) below.
  4. **Close the session as it is** with `dabbler session waive --reason
     "<why>"`. The verdict stays `ISSUES_FOUND`, and **no release can
     include the session until it has been reviewed again**. Once it is
     closed, `dabbler verify reopen --session-number N` does that.

If the author answered a finding by changing `session-plan.md` and no
other path the findings cited, the round past the cap is told so. It is
shown the session's section as it read when the finding was made, as it
reads now, and the decisions and amendments recorded since then. The
reviewer judges the work against the plan as amended, and says whether the
amendment answers each finding. Narrowing a plan so that a finding no
longer applies is a decision about scope, not a fix.

#### A person's review

Every other way on from a verification stop costs a model call or leaves
the session out of every release. You are a reviewer too, and you are not
paid by the token. At any verification stop you can answer, the stop
offers:

```
dabbler verify person-review --reason "<why>"
```

**Run it without `--reason` first.** It prints what a reviewer would be
shown and changes nothing:

1. the session's section of the session plan;
2. what the session changed, as a `git diff --stat` from its start
   commit, with the `git diff` command that shows all of it. New files git
   does not track yet, which `git diff` does not show, are listed with
   their size, and each comes with a `git -C <root> diff --no-index --
   /dev/null <path>` that shows it whole. Every command names the
   repository root, so it runs from any folder; a name with a space is
   quoted, and a name holding a character a shell would read is never put
   in a command — open that file in your editor;
3. every round's findings, whole: each description in full, with its
   failure scenario and the paths it cites, and what the author did about
   each one: fixed, with the step's notes, or disputed, with the reason and
   any judgment.

**Run it with `--reason`** once you have read the work and accept it. It
records:

- a `person_review` row in the session's rounds ledger, with your name as
  git's `user.name` gives it, your reason, and the tree you reviewed;
- the verdict `REVIEWED_BY_PERSON`. It is its own verdict, never
  `VERIFIED` under another name. `dabbler status`, the Work Explorer, the
  transcript and the Dabbler Terminal all say "reviewed by a person" and
  name you. `sessions.json` keeps your name, your reason and the tree too,
  because the rounds ledger never leaves this machine, so another checkout
  still shows who reviewed the session.

It never replaces the Primary Reviewer's `VERIFIED`. Every stop that offers
it says so, and where a session is already verified and its tree moved
since, the verb refuses: a round reviews the change, through the stop's
other ways on. A tree is reviewed by a person once.

The close's `verification_clean` gate and a release start accept
`REVIEWED_BY_PERSON` as they accept `VERIFIED`. The review is held to the
tree you read: if the tree changes after it, the gate refuses again, and
the change needs a review of its own. Then carry on with `dabbler session
next`.

**An engine can never run it.** The verb is refused to an engine, as
`session waive` is, and no instruction asks an engine to run it. The
closed verdict list exists because an engine once wrote its own verdict.
A person reviewing the work is not that, and the record says who it was.
Git must know your name (`git config user.name "<your name>"`), or the
verb refuses: a review nobody signed is not a review.

#### Ended at the cap, unreviewed

A ledger may still carry a `remediated_at_cap` row, written before the
round past the cap existed: a fix that landed at the cap and that no
reviewer read. It is never reported as passed. The run's events, the
Dabbler Terminal, `dabbler status` and the transcript all say "ended at
the cap, unreviewed". A close that takes it says once, as it closes, that
a release will refuse the session, and gives the command that reviews it.

#### The one stop with no forward exit, and the verb that is one

A cap that ended over a clean round can still meet a tree that moved
afterwards. Now the close's `verification_clean` gate says re-run `dabbler
verify`, and `dabbler verify` says the cap is spent. Raising the cap does
not help: `session plan amend --max-rounds` refuses once a terminal row
stands. Session 137, 2026-09-09, sat in that loop. The cap is a spent
**budget**, not a judgment, so the operator may buy the review it refused:

```
dabbler verify reopen --rounds 1 --reason "<why>"
```

That records a grant in `verification-reopens.jsonl` under
`.dabbler/runs/s<N>/` and reopens the loop. Read what it is carefully,
because it is easy to mistake for a waiver of the verdict:

- **It buys rounds, never a verdict.** Nothing is verified until a round
  says so, and `verification_clean` refuses while a grant stands that no
  round has spent — so a session cannot close on the grant itself.
- **It buys named rounds, never a mode.** Reaching the new cap stops the
  session again and needs a new grant. There is no state in which the cap
  is off.
- **It never reaches an adjudication.** That is a third provider's judgment
  of the disputes, and no grant buys a different answer to a judged
  question. A cap reached with findings still *disputed* goes to `dabbler
  verify adjudicate` instead.
- **It is refused where nothing is stuck**, so it cannot quietly become the
  ordinary way a cap is raised. Before the cap is reached, the cap is what
  moves: `session plan amend --max-rounds`.
- **The reason is permanent**, beside who was working as the record from
  `session start` says it — there is no `--approver`, because a name an
  engine types proves nothing — and no gate reads either. What the row
  buys is that the reason exists, beside the rounds it authorised.

#### After the close: a release refused over a session closed at the cap

A session may close at the cap unverified, in one of two ways. Its verdict
is `REMEDIATED_AT_CAP` (ended at the cap, unreviewed), or `ISSUES_FOUND`
because a person closed it as it was after the round past the cap still
blocked. A release publishes only verified work, so the start of the next
release refuses while such a session stands, and names each one with the
verdict it carries.

The way on is a review of what that session changed, bought by a person:

```
dabbler verify reopen --session-number N --reason "<why>"
```

It runs only while no session is in flight, and an engine is refused it.
It is refused for a session an adjudication ended, because that is a
judgment rather than a budget. It buys one round by the Primary Reviewer,
who is not the provider that wrote the session. The reviewer is shown the
session's section of the session plan as it reads now, the findings its
last round left standing, and what the session changed **as the trunk
holds it now**: the difference from the session's start commit to `HEAD`,
over the paths its own commit touched. A later session's change to one of
those paths is in it, because that is the text the release would ship.

The grant and the round go on the session's own record, after the rows
already there. A round with no blocking finding makes the verdict
`VERIFIED`, and the router commits and pushes `sessions.json` as a close
does; start the release again. A round that finds something blocking
changes no verdict, and the release start then names those findings: plan
a session that fixes them, and when it closes, review the session again.

Or review it yourself, with no model call:

```
dabbler verify person-review --session-number N
dabbler verify person-review --session-number N --reason "<why>"
```

The first shows you the card described in [A person's
review](#a-persons-review), over what the session changed as the trunk
holds it now. The second records `REVIEWED_BY_PERSON` with your name, and
commits and pushes `sessions.json` as a close does. It runs only while no
session is in flight, for the same sessions `verify reopen --session-number`
reaches. Then start the release again.

## The end

```
dabbler [11:31:48] job-finished name=close exit=0
dabbler [11:31:48] instruction-issued seq=8 kind=done
dabbler [11:31:48] phase phase=complete
dabbler: session 001 complete.
```

```json
{
  "schema_version": 1,
  "seq": 8,
  "session_number": 1,
  "issued_at": "2026-09-05T11:31:48-04:00",
  "kind": "done",
  "ask": "Session 001 is closed: the work is landed, verified and recorded. This is the end of the loop -- there is nothing to answer and no waiter to start again. Stop, and tell the operator the session is done."
}
```

It states its own meaning, as every other instruction does: the session is
closed, the loop ends here, tell the operator. It carries no
`answer_command`, because a closed session is owed no answer — and it
names no command at all, so nothing in the loop is handed the next
`session start`. That one is the operator's to type.

Behind that, in the close's own log:

```
  verification_clean  PASS
  working_tree_clean  PASS
  pushed_to_remote    PASS
  test_run_fresh      PASS
  verdict_vocabulary  PASS
close: session 001 of sessions closed (VERIFIED).
```

### The Log phase: what the session looked like

One phase runs after the close, and it is the only one that happens with
nothing owed to anybody:

```
dabbler [11:31:49] phase phase=log
dabbler [11:31:49] transcript-committed path=docs/transcripts/session-001.html carry=outline
dabbler [11:31:50] transcript-pushed path=docs/transcripts/session-001.html
dabbler [11:31:50] phase phase=complete
```

It renders this session into one self-contained HTML page — the
framework's own lines, the verification rounds with their verdicts and
reviewers, the test runs, the steps accepted, the stop where there was
one, and each job's own bytes with its colour intact — commits it in a
commit of its own, and **pushes it**.

The push is not decoration. The land's push has already happened by the
time this phase runs, so a transcript that was only committed would sit on
one machine until some later session's push happened to carry it — and the
last session of a repository would leave its page nowhere a second clone
could ever see. That is the whole purpose of the phase, so the phase
finishes the job.

A page already at that path is **kept**, exactly as `dabbler transcript`
keeps one: it carries the commit it was rendered against on its face, and
replacing it would describe one session under another session's stamp.

**Why it is a phase and not part of the close.** A record describing a
verified tree can only be committed once that tree is committed and
pushed. And the commit is its own because the land's commit is the WORK; a
record of the work does not belong inside it.

**Why a page rather than the records.** Everything the Dabbler Terminal
shows is reconstructed from `.dabbler/`, which is gitignored whole and
stays that way — rollback depends on nothing there being tracked. So a
second developer who clones the repository can read what every session
DECIDED and see nothing of what any session LOOKED like. A record only
`dabbler` can parse is also worth nothing the day `dabbler` is replaced,
and an HTML file opens in any browser with no tooling at all.

**It cannot stop a session.** A render that throws, a commit that refuses
or a push that is rejected is said in a line and the phase moves on to
`complete`. The transcript is the record of the run and not the run, and a
session that passed every gate must not end un-closed over a page.

`dabbler.transcript` in this checkout's `.vscode/settings.json` decides
what it carries:

| value     | what is committed                                           |
| --------- | ----------------------------------------------------------- |
| `off`     | nothing; the session's record then lives only under `.dabbler/` |
| `outline` | the default: the session's shape, and the output of jobs that FAILED |
| `full`    | the same, plus every job's own output                        |

It belongs to the repository rather than to the machine: whether a
codebase keeps a readable record of how its sessions ran is a fact about
the codebase, and it travels to the next clone. A value nobody declared is
refused rather than quietly read as the default.

### `dabbler transcript`: the sessions that came before

A driven session renders its own. For the ones that came before the one
you are in — a developer a dozen sessions into a project wanting the
dozen — the verb reads records already on disk and dispatches nothing:

```
dabbler transcript --from 1 --to 12
```

| flag       | what it does                                                     |
| ---------- | ---------------------------------------------------------------- |
| `--from N` | the first session to render; required                             |
| `--to M`   | the last; the same as `--from` when absent                        |
| `--full`   | carry every job's output, not only the failed ones'               |
| `--out`    | where the pages land; `docs/transcripts/` when absent             |
| `--commit` | commit what was written, in one commit                            |

A page that already exists is left exactly as it is and said so. It
carries the head commit it was rendered against, so replacing it quietly
would describe one session under another session's stamp. A session whose
records are missing or partial is rendered from what there is, and the
page SAYS what was absent rather than omitting the section — a reader who
cannot tell "this session had no verification round" from "this session's
ledger is gone" has been told nothing by the omission.

## Starting from the Work Explorer

Everything above is what you type. The extension's job is to open the
right things and to be loud when the framework needs you — it does not
run the session for you, and it never stands between you and your engine.

### What Start opens

**Start Session** on a repository row asks which engine, registers the
session, and only then opens terminals at the repository root: *Framework
loop*, running the bundled router's `session run --mailbox`; *that engine's
own CLI*, interactively; and the Dabbler terminal beside the CLI. Where the
CLI takes an opening prompt in its arguments the sentence is already there;
where it does not, the sentence is typed at the prompt for you to press
Enter on. For the two engines whose CLIs were measured:

```
TERMINAL Framework loop
  command:  node <extension>/dist/dabbler.cjs session run --mailbox --sessions-dir docs/sessions

TERMINAL Claude Code
  command:  claude "Run `dabbler session wait --sessions-dir docs/sessions` as a background command, so this chat stays free. Each time it prints an instruction, do what its `ask` says and answer with its `answer_command`, then run the waiter in the background again. Stop when it prints `done`."
  typed:    (nothing; the sentence is in argv)

TERMINAL GitHub Copilot
  command:  copilot --model gpt-5-6-luna
  typed:    (the same sentence)
```

The identity — engine, provider, model — is on the registration, and the
sentence carries none of it.

Claude Code takes a positional prompt and starts interactive by default.
The Copilot CLI has no positional prompt — its `-p` is documented as
non-interactive — so the sentence is typed and left for you. Any engine
whose CLI has not been measured here is launched the same way, for a
plainer reason: an argument a CLI does not take is a launch that fails in
front of you, and a typed sentence costs one keypress instead.

**What Start does not do.** It spawns no engine. It copies nothing to the
clipboard and pastes nothing into a chat beyond the opening sentence. A
registration the router refuses opens nothing at all, and the error says
why. After it opens the terminals, the chat is yours: your scrollback,
your Esc, and a waiter in the background you can talk over.

**When the engine's terminal closes.** The CLI's terminal *is* the engine:
its process lives until the tab closes. Dabbler remembers the terminals
Start opened, and only those. Once a session is `complete` or `cancelled`
its terminal is finished, and when more finished terminals are open than
`dabbler.keepFinishedSessionTerminals` allows (default 2), the oldest
close, which ends their engines. The check runs when a session closes and
when Start opens the next one. A terminal whose session is in progress,
and one you opened yourself, is never closed. One information toast names
what closed -- *"Closed 1 earlier session terminal (session 1) to free
memory."* -- and its one button, **Change limit**, opens the setting. `0`
closes a session's terminal as soon as it closes. The engine terminals are
transient, so a window reload neither keeps nor revives them, whatever
`terminal.integrated.persistentSessionReviveProcess` says.

Walked on 2026-11-03 from the installed 3.29.0 VSIX, on a scratch
repository of eight sessions, each started and then cancelled from the
Work Explorer:

1. At the default limit, session 1's terminal closed when session 3 was
   cancelled -- the current terminal and two finished ones stay open --
   with the information toast naming it, and each later cancel closed the
   next oldest. The process table showed the engines of sessions 1-4 gone
   and those of 5 and 6, the two finished terminals the limit keeps,
   still running.
2. With the limit at 0, starting session 7 closed the terminals of
   sessions 5 and 6, and cancelling session 7 closed its own at once. No
   engine from those sessions was left running.
3. A finished terminal closed by hand just before Start opened the next
   session's terminal with no error.
4. With `persistentSessionReviveProcess` at its default, reloading the
   window during session 8 brought no engine terminal back, and session
   8's engine process was gone.

### The Dabbler terminal

Start opens a second terminal beside your CLI, named *Dabbler — <your
repository>*, and shown without taking the caret from what you are typing.
A session started from your own CLI brings it into view too, the moment the
first `next` writes the run record. It shows what the framework is doing —
the phase the run moved to, the background job it started, and that job's
own output as it arrives. This is what that terminal printed on the walk:

```
────────────────────────── framework ──────────────────────────
14:21:30 terminal-opened repository=s62-walk

═══════════════════════════════════════════════════════════════
                          SESSION 001
═══════════════════════════════════════════════════════════════
14:21:30 phase session=001 now=preverify
14:21:30 job-started name=affected tests: unit log=.dabbler/runs/s1/driver/jobs/affected-tests-unit.log
14:21:30 working

──────────────────── affected-tests-unit ──────────────────────
running unit: node tests/run.mjs tests/test_widget.mjs
recorded unit [preverify-targeted]: passed in 1s (timed here)

────────────────────────── framework ──────────────────────────
14:21:31 tests suite=unit stage=preverify-targeted outcome=passed
14:21:31 job-collected name=affected tests: unit
```

(The lines are the walk's; the layout is the current one.) A session
opens under a banner of its own, whenever the run record moves to a new
one. Two voices speak beneath it, and a rule with the voice's name in it
is drawn wherever one gives way to the other, with an empty line before
it: `framework` over the framework's own lines, the job's name over its
output. The framework's lines are an outline: the
clock stands at the left edge, and a line that wraps — or carries git's own
newlines in a stop's reason — continues under the text rather than under
the clock. Both the rules and the wrapping follow the terminal's width,
and a resize lays the whole scrollback out again. The job's lines arrive
exactly as the runner wrote them — colours, checkmarks and spinner
included. That is the whole reason it is a terminal and not an output
channel.

A terminal opened part-way through a session, or after one, does not
replay the job logs. It says what the records say happened, one dated line
each in the order it happened — the verification rounds, this session's
test runs, and each job log already on disk as `earlier-job` with its exit
and where the log is — and then where the run is now. Only bytes a job
writes after that pass through.

`working` and `waiting` are the indicator: it says `working` while a
background job is running and `waiting` when there is none and the session
is between your calls. It says each of them once, when the state changes.

A job that prints nothing is said to be running. A suite's `job-started`
line gives its usual time, the median of its last five passing runs here.
Then, whenever the job has printed nothing for 30 seconds, one line says how
long it has run, and after three minutes of nothing how long it has been
quiet:

```
14:21:30 job-started name=run of record: unit log=.dabbler/runs/s1/driver/jobs/run-of-record-unit.log usual=5:10
14:22:00 still-running name=run of record: unit ran=0:30 usual=5:10
14:24:30 still-running name=run of record: unit ran=3:00 usual=5:10 quiet=3:00
```

A suite that has never passed here, and a job that is not a suite, such as a
review or a publish, gives the time it has run alone. A quiet job is not a
failed one, and nothing is ended because of the line. A review usually
prints nothing until its verdict. [Quick start](quick-start.md#this-repositorys-config-dabbleryaml)
says how to make a quiet test runner speak.

The two surfaces name the same events differently, and it is worth knowing
which you are reading. The Dabbler terminal says `job-started` and
`job-collected`; `dabbler session next` in your own CLI says `job-started`
and `job-finished … exit=0`, because the CLI is the side that collected the
exit code. Every block in this section says which of the two it came from.

**It never carries engine chat.** Not one line of it, ever. The framework
does not see your chat at all — you are reading it in your own CLI. Chat in
the CLI, work in the Dabbler terminal; there is no setting to get this
wrong.

### When the framework stops, it says so

A halt is printed where you are: the Dabbler terminal carries the stop's
own sentence — what happened, that the command ended and the session did
not, who acts next — and its ways on with the command for each. Nothing is
raised for anyone to answer, and nothing waits. The next `session next`
resumes it, from the phase it stopped in, and nothing already accepted is
asked for again. That call is the one you make in your own CLI, and this
is what it printed there:

```
dabbler [14:22:18] run-resumed session=001 phase=preverify invocations=0 max_invocations=24 after=interrupted
dabbler [14:22:19] job-finished name=affected tests: unit exit=0 log=.dabbler/runs/s1/driver/jobs/affected-tests-unit.log
dabbler [14:22:19] phase phase=verify
```

The liveness row beside it says which of the two states the session is in
— `working` while a job is running, `waiting` between calls:

```
ROW  Session 001 is in flight — waiting
     Nothing is running; the session is between calls. Last written less than 2 minutes ago. This is the record moving, not the work.
```

It reports the record moving, not the thinking. A `waiting` session is one
the framework is not running something for; it is not a judgment about
whether the work is going well.

A third state is the one that used to read as `working`: the job the
record names has exited, its status file holds the exit code, and nothing
has made the call that collects it. The row, the `dabbler status` task row
and the Dabbler terminal all say so in the router's one wording:

```
ROW  Session 001 is in flight — finished, waiting to be collected
     Session 001: the framework's job 'run of record: unit' finished at 2026-09-05T15:37:41.973Z (exit 0) and its result has not been collected. Nothing is running, and collecting it takes a moment. Next: whoever calls `dabbler session next` -- the engine if its loop is still running, otherwise you; `dabbler session next` collects the result and carries on from 'run-of-record'.
```

## `session drive`: the same loop, unattended

`dabbler session drive` is this loop with the framework invoking a
headless engine between the moves instead of waiting for you to call back.
It is the same code — the same phases, the same judging, the same
detached jobs — and it exists for the case where nobody is at a keyboard:
CI, an overnight run.

```
dabbler session drive --engine claude-code --provider anthropic
```

It is the only mode with an invocation budget, because it is the only mode
where the *framework* is spending: `driver.max_invocations` in
`dabbler.yaml` (default 24), and on a Copilot seat each invocation is one
premium request. Reaching it is a `budget` stop, and continuing is
`--max-invocations <larger>` — a person deciding to spend more, which is
why the bound is in the tracked `dabbler.yaml` and not a per-machine
overlay.

Under the pull there is no such bound. The engine is your own CLI, and its
bill is yours.

An engine's conversation is resumed **by its id** — the `session_id`
Claude Code reports, whatever its own protocol calls the same thing on
another engine — never by asking for
the most recent conversation in the directory. Session 60 asked for the
most recent one and got an interactive session somebody had opened in the
same working directory since.

A Copilot seat reports no id, so there is nothing to name: every
invocation of it is a fresh conversation, carrying only what the
instruction file carries. That costs a re-read per step, and it is the
right way round — a seat you also use interactively in the same
repository is exactly where continuing "whatever ran last" goes wrong.
Resume-by-id for the seat is owed, once one is measured.

## Where the record is

```
.dabbler/runs/s<N>/driver/
  run.json            where the loop is, and why it stopped
  instruction.json    the current ask
  report.json         your current answer
  plan.json           the work plan
  dispositions.json   the answer to the reviewer's findings
  events.jsonl        every line the framework said, as it said it
  jobs/*.log          what the framework's own long work printed
  jobs/*.status.json  the exit code it ended on
  engine-01.log ...   one log per engine invocation, under `session drive`
```

Machine-owned, like everything under `.dabbler/runs/`: never hand-edited,
and not the place a verdict can be typed. The lifecycle's own records —
`docs/sessions/sessions.json`, `activity-log.json`, the rounds ledger —
are written by the same verbs a typed session uses, so a driven session
leaves exactly the record a typed one leaves.

One record is TRACKED, and it is the only one: `docs/transcripts/` holds
the rendered page the Log phase commits. Everything above stays untracked,
permanently — rollback reads it, and a tracked ledger would make every
verified session look like it drifted the moment it was verified. The
transcript travels and the ledger does not, which is why the transcript is
a rendering and not a copy.
