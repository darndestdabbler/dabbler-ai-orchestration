# Consult: slow modernization sessions, the authoring model, and a free UI framework

## What Dabbler is

Dabbler is an AI-led coding-session framework. A person plans numbered
sessions in prose. The framework drives each session one instruction at a
time: an authoring AI (Claude Code or the GitHub Copilot CLI, in a
terminal) edits the files; the framework runs each step's checks and the
test suites, has a model from a different vendor review the diff (up to a
cap of rounds, the author fixing or disputing findings between rounds),
then commits, pushes and closes.

## The situation

The operator's staff use Dabbler to modernize ASP.NET MVC applications
whose front end is Telerik UI for MVC. The target is a Blazor Server front
end with the Telerik controls replaced. They run the GitHub Copilot CLI
with Claude Sonnet as the author and OpenAI's Sol as the reviewer.

They are frustrated: some sessions take many hours. They have seen the
authoring model hand work to background agents (Copilot's subagents).

## What was measured (this machine's records; the staff's are elsewhere)

- 706 authored sessions from 2026-10-01 to 2026-12-15, in 22 repositories,
  nearly all Claude Code with an Opus author. **None is Copilot with
  Sonnet**, so nothing below measures the staff's combination directly.
- Median wall clock per session stayed between 11 and 24 minutes every
  week with a real sample. The framework's own share (checks, suites,
  review, commit) stayed at 3 to 7 minutes median. A review round takes a
  median 1.0 to 1.5 minutes; an author turn 1.3 to 2.8 minutes.
- Of 657 hours of wall clock, 524 were the author's turns, 24 checks, 26
  suites, 18 review, 57 recorded waits for a person. 322 of the 524
  authoring hours were 42 single turns longer than two hours. The records
  cannot tell an engine working from an engine waiting on a permission
  prompt or on a person.
- Rounds lengthen a session: median 14 minutes at one round, 29 at two, 34
  at three, 65 at four. Only 16 sessions had four or more.
- Framework changes in the last six weeks that add work to a session: a
  fix made at the round cap is now reviewed once more before the close; a
  disputed finding can go to a second reviewer before the cap; suite runs
  per session rose from a median of 1 to 4 (suite time stayed under two
  minutes median here, but these repositories have fast suites — a .NET
  solution with a slow build or a browser suite would pay four times).
  Changes that remove work: author-invented non-goals were deleted and the
  reviewer was told to answer the previous round's question, both aimed at
  long review loops.
- For Copilot, Dabbler's launch grants only `shell(dabbler:*)` without
  asking. Every other tool call (edit, `dotnet build`, and so on) is
  approved by a person unless they set `COPILOT_ALLOW_ALL` or allow tools
  themselves. A prompt waiting in a tab behind another window is invisible
  to the framework.
- GitHub wrote on 2026-06-12 that the Copilot CLI's main agent delegated
  too eagerly (main agent idling while subagents repeat searches and hit
  stale paths) and changed its delegation guidance in CLI 1.0.42; it named
  no model. The CLI has `--excluded-tools` and `--deny-tool`; the subagent
  tool is `task`. Dabbler passes neither today. Dabbler's own guidance does
  not tell an author to delegate.
- The Copilot seat lists `claude-sonnet-5.5`, `claude-sonnet-5`,
  `gemini-4-argon`, `gemini-4-carbon`, `mai-code-2`, `mai-code-2-flash`,
  `mai-code-1.1-flash`, and the GPT Sol and Astra lines.

## What the operator already owns (all free, MIT unless said)

**dabbler-platform**, 12 NuGet packages at 2.0.2, .NET 10, Blazor Server,
on MudBlazor 9 (MIT), about 1,100 tests, XML docs on every public member:

- `Dabbler.Components`: a query-by-example filter panel with server-side
  filter and sort, an edit session with dirty tracking, master-detail
  shell, pick-or-add dialog, CSV export, mask validation.
- `Dabbler.Security` and `.Blazor`: magic link, TOTP, Entra/OIDC sign-in;
  five fixed roles plus runtime-editable column, row and UI restrictions
  and field masking; admin pages; `<DabblerSecured>`.
- `Dabbler.Reports.*`: a banded report engine whose reports are data
  (`.rdf.json`: bands, grouping, aggregates, subreports), a viewer, a
  parameter form, PDF export through DabblerPdf (LGPL/MPL). No charts, no
  designer.
- `Dabbler.Templates` and a CRUD slice tool: `dotnet new dabbler-app`, and
  a generator that reads an entity JSON file and emits a list page, an edit
  page and the service tier once. Navigation and wiring stay manual.
- Pages are otherwise hand-composed. Its docs say "There is no
  metadata-driven UI generator" and record a lesson: metadata-driven pages
  were tried (the earlier `dabbler-components` 1.0: `DabblerDataGrid`,
  `DabblerShell`, `DabblerQueryPage`, `DabblerDetailForm`, driven by
  `EntityMetadata`, about 1,345 tests) and dropped as hard to debug and
  test; further automation is frozen until two or three downstream uses.

**AppDef / AppDefToBlazor** (dormant since March): twelve JSON definition
types (data, query, form, grid, app, security, authorization, workflow,
API and others) and a generator that emits a Blazor Server + Web API + EF
Core application. Built for Access migration; its workflow type models
Access macros, not approvals. About 1,044 tests. No packages published.

**A draft plan** (2026-10-29) for database-held form definitions with a
native MudBlazor renderer and a validation rules engine; not started.

**Nothing exists** for: workflow and approvals; a scheduler; a rich-text
editor; Excel export; charts in reports; a Telerik-to-MudBlazor mapping
guide for an AI; any runtime renderer of pages, forms or navigation from
configuration in the current platform.

The operator will not buy a UI framework: a paid licence makes it harder
and costlier for all staff to contribute.

## The questions

1. **Slowness.** Given the measurements, where would you look first for
   the staff's many-hour sessions, and what would you have them record or
   change to find out? What should Dabbler itself change, if anything —
   for example excluding Copilot's `task` tool for an authoring session,
   or granting more tools at launch?
2. **The authoring model.** Is it plausible that Sonnet's behaviour in the
   Copilot CLI changed in a way that slows sessions? Would you move the
   author to `mai-code-2`, to `gemini-4-argon`, or elsewhere for this
   work (reading Telerik MVC Razor views and writing Blazor Server
   components), keeping in mind that the reviewer must be a different
   vendor? Say what you know about each model's fit and what you do not
   know.
3. **The existing Dabbler packages.** Would building the modernized
   applications on dabbler-platform's packages make the work significantly
   easier for an AI author and for the staff, or add complexity? Which
   packages, and what is missing before they help (for example a mapping
   guide from each Telerik control to its replacement)?
4. **A free, partly configuration-driven framework.** Should the operator
   build one for form layout, navigation, security, UI controls, workflows
   and approvals, and reports — layout and tooling by configuration,
   validation rules and event handling in code? Build on MudBlazor, on
   another free library (Radzen Blazor is MIT with a data grid and a
   scheduler), or revive AppDef? Which parts are worth making
   configuration and which should stay code? Weigh the recorded lesson
   that metadata-driven pages were hard to debug and test against the fact
   that an AI, not a person, now writes most of the code — and that an AI
   can write configuration as easily as code.

## Rules for your answer

- **Do not estimate calendar time or effort, and do not use effort as a
  reason for or against anything.** AI estimates of "months" have
  repeatedly turned out to be weeks here. Rank by what the staff and the
  applications' users experience, and by lasting obligations (something
  that must be maintained forever is a fair consequence to name).
- Plain language. Say what you do not know rather than guess; mark a
  claim about a model's or a product's current behaviour as knowledge or
  as inference.
- Shape: for each of the four questions, **Answer** (two or three
  sentences), **Why**, **What I would do first**, **What I am unsure
  of**. Then one closing paragraph: the single change you would make this
  week. Under 1,400 words in all.
