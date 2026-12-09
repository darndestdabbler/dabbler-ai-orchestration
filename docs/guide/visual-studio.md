# Dabbler in Visual Studio

The Visual Studio extension puts Dabbler's windows in Visual Studio, beside
the solution you already have open. It is the same framework the VS Code
extension carries, and it works the same way: the same `dabbler` command
decides everything, and the extension shows what that command prints and
runs the verbs it names. The engine, the AI that writes the code, runs in
a tab of its own in Visual Studio's editor area, beside your files.

The windows, the set-up, a session and a stop were walked on 2026-11-18 in
Visual Studio 2026 (18.12), on an ASP.NET MVC 5 solution on .NET Framework
4.8.1 whose projects are all in the old format, with the engine in Windows
Terminal. The engine's tab and Dabbler Layout came in 3.40.0; what Visual
Studio does with the layout was tried on 2026-11-19, and the layout has a
walk of its own. Both records, with every dialog Visual Studio raised, are
on [the Visual Studio UAT page](../uat/uat-visual-studio.md).

## What is not there

Read this first, because each one is a choice you would otherwise go
looking for:

- **The Dabbler Terminal is not the engine.** The engine's tab is where
  the AI works and where you answer its own questions. The **Dabbler
  Terminal** window shows the framework's lines, not the engine's.
- **No new-project set-up.** Dabbler sets itself up in a solution that
  already exists. It does not create a solution or a project for you.
- **No coding layout of Dabbler's.** Dabbler Layout arranges Dabbler's
  own windows and, used again, puts back what you had. Which
  windows you code with is yours.
- **Visual Studio 2022 has not been walked.** The extension installs on
  Visual Studio 2022 17.14 and later, but nobody has walked a session on
  it yet. Only Visual Studio 2026 has been walked.

## What to install

1. **Node.js 22.18 or later**, from [nodejs.org](https://nodejs.org).
   Visual Studio reads PATH only when it starts, so restart it after
   installing. Without Node, every Dabbler command says so and names the
   version it needs.
2. **An engine CLI you are logged in to**: Claude Code, or the GitHub
   Copilot CLI. The first time it runs in a folder it asks its own
   questions, such as whether to trust the folder, in its own tab.
3. **Windows Terminal**, only if you want engines there instead (see
   *The engine's tab*, below). It comes with Windows 11.
4. **The extension**, from the Visual Studio Marketplace: in Visual Studio,
   **Extensions > Manage Extensions**, search for Dabbler, install, and
   restart Visual Studio.

The reviewers are models from other providers than the engine's, reached
with API keys. The Configuration window shows which keys this machine
has and stores one for you. See [The Configuration](configuration.md).

To check the install, choose **Tools > Dabbler: Version**. It shows the
router's version, and the **Dabbler Commands** pane of the Output window
shows the command it ran, so you can copy it and run it yourself.

## The three windows

All three are under **View > Other Windows**:

- **Dabbler Work Explorer**: the sessions of the repository your solution
  is in, under Not Started, In Progress and Complete, with each session's
  steps, its review and its findings. Right-click a row for what you can do
  with it: Start Session, Rollback to Start of This Session, Cancel
  Session, Compare With Its Start, and the rest. A row offers only what
  its command accepts at that moment.
- **Dabbler Configuration**: who writes the code and who reviews it, with
  which model and through what, and which setting decided each. Right-click
  a row to change it. A choice is the repository's own: it is written to
  `.vscode/settings.json` in the repository and committed, so it travels
  with the next clone. Visual Studio does not show that folder in Solution
  Explorer, because it belongs to no project.
- **Dabbler Terminal**: the framework's own lines for the session in
  flight, each with its time: the plan, each step it hands the engine, the
  checks, the review, the tests and the close.

## Setting up a solution

Open a solution in a git repository that Dabbler has never seen. The Work
Explorer says the repository is not set up yet and offers **Set Up Dabbler
in This Solution**. One click reads the solution, writes and commits
Dabbler's few files (its instructions for the engine, `dabbler.yaml` with
the test suite and the build it found, and a first session plan), and
offers to start session 1. Where the repository has a remote, Set Up
pushes that commit too, and says so; where it has none, it says the
repository is local-only. It refuses to start while the repository has
uncommitted changes, and says which.

Then choose the models in the Configuration window, or keep this machine's
defaults.

**A new repository with an empty solution.** Visual Studio opens a folder
as a solution only once it holds one, so a new repository often starts
with an empty solution, `<Solution />`, and nothing else. Dabbler reads
that as a repository that builds nothing yet: its first session writes the
plan and is asked for no test suite, and no suite is owed until a project
exists. A solution that lists a project is read as code, as before.

**What Dabbler ignores and runs.** Setting up a repository whose root
holds a solution adds Visual Studio's own `.vs/` folder to `.gitignore`,
and the rules Dabbler writes for a .NET repository's build output name it
beside `bin/` and `obj/`, so having the solution open does not leave the
tree dirty when a session starts. The
extension ships a `dabbler` that the shell running a git hook can find,
beside the one Windows finds, so the commit guard Dabbler installs runs under
Visual Studio and does not print `dabbler: command not found`. When the
extension loads, it puts that router first on Visual Studio's own PATH,
which is the PATH Git Changes' git hands to the hook. So the guard runs
from Git Changes with no other Dabbler installed.

**A commit while a step is open is refused.** While a session is in
flight and the engine is working on a step, the commit guard refuses a
commit, including **Commit All** in Git Changes. Git Changes shows its
words: *"commit refused -- step `<step>` of session N is open."*, then
the two ways on. Either commit after the step is accepted, or press
**Stop Session** first and commit then. The next step opens as soon as
one is accepted, so a commit goes through once the session's last step
is. The guard reads the same record as the Work Explorer, so a step the
Work Explorer shows as in flight is the one it names. Between sessions,
and after a stop, a commit goes through.

## Starting a session

Write the session into the plan, `docs/sessions/session-plan.md`, or let
the engine write it with you. Then right-click the session's row and
choose **Start Session**.

- If you have uncommitted changes, Start Session lists them and offers
  **Commit and Push**, **Undo the Changes** and **Close**.
- If a document has unsaved changes, the debugger is running or a build is
  in progress, it asks first and offers **Save All and Go On**, **Go On
  Anyway** and **Not Now**. It never stops a build or closes a document.

The engine then opens in a tab of its own in the editor area, with its
first instruction already typed, and nothing else moves. From there the
session runs without you: the
framework hands the engine one step at a time, runs the checks and the
tests, has a model from another provider review the work, commits it and
closes the session. You watch it in the Work Explorer and the Dabbler
Terminal. When it closes, Visual Studio shows a bar across the editor,
*"Dabbler: session N is closed."*, with **Show in Work Explorer**.

**Compare With Its Start**, on a session's row, lists every file the
session changed and opens Visual Studio's own comparison window on the one
you choose.

## The engine's tab

Each engine Dabbler starts -- a session's, a consult's or a Mechanic's --
has a tab of its own in the editor area, titled with the engine. A
session never has two. Choosing Start Session or Continue Session while
its engine runs brings its tab forward and starts nothing, whether you
choose it on the session's row or on the repository's. An engine a start
opens is always the session's, from either row, so it ends when that
session closes. Continuing a session never moves the commit it started
on, which rollback and the review both read.

- **Closing the tab ends nothing.** The engine carries on, and the first
  time, the tab says so. **Continue Session** on the session's row brings
  its tab back, attached to the same engine. **Tools > Dabbler: End
  Engine** ends the engine of the tab in front.
- **When the session closes**, its engine ends and its tab closes.
- **Closing Visual Studio ends nothing either.** It says once that the
  session carries on, and when you open the solution again a bar offers
  the engine's tab.

**Tools > Options > Dabbler > Engine**, *Open engines in*, says where an
engine opens: **Visual Studio**, the default, or **Windows Terminal**,
where each engine is a tab in a Dabbler window beside Visual Studio (or a
console window of its own, without Windows Terminal), and stays open with
the engine idle in it after its session closes. If an engine cannot open
in Visual Studio, it opens in Windows Terminal, and Dabbler says why in
one sentence.

## Dabbler Layout

**Tools > Dabbler: Layout**, or **Ctrl+Shift+Alt+L**, or the button on
the Work Explorer's toolbar, arranges Dabbler's windows for a session as
VS Code arranges them:

- **Dabbler Configuration** at the top of the left edge, so the engine,
  the models and the vehicle the session runs with are in view without a
  click,
- the **Work Explorer** below it, in the same column,
- the session's **engine tab** in the editor area, in front,
- the **Dabbler Terminal** on the right of the editor, as tall as the
  editor is.

Before it moves anything it records your arrangement, and **using it
again puts back exactly what you had**, every window where it was. The
engine keeps running either way. A window Visual Studio first opened
after the layout, such as **Diagnostic Tools** at a first debugging run,
is not in the record, so it stays where Visual Studio put it. The record is Dabbler's own: it never
appears among your saved layouts.

Each window goes to that place the first time Visual Studio shows it,
whichever way you open it. After that each stays wherever you put it, as
any window does, and the layout shows it there. The Terminal sits between
the editor and whatever Visual Studio already keeps on the right, such as
the Solution Explorer, rather than at the outer edge: that is the one
place Visual Studio offers beside the editor in every arrangement. If an
earlier version of Dabbler put the Work Explorer beside the Solution
Explorer or the Terminal under it, this version's windows are new to
Visual Studio and go to the places above. The left-hand windows start
narrow, so the longest model names are cut short; drag the column's edge
once to widen it, and Visual Studio keeps the width.

**Tools > Options > Dabbler > Engine**, *Apply the Dabbler layout when a
session starts*, off in a new install, makes Start Session and Continue
Session apply the layout once they have started the engine and opened
its tab. Continue Session on a session whose engine is still running
only brings that engine's tab back, and moves nothing else. A start never
takes the layout back off; the command does. With it off, a start opens
the engine's tab and moves nothing else.

**Debugging is Visual Studio's own.** Starting a debugger switches Visual
Studio to its debugging arrangement, without the Dabbler windows, and
stopping it switches back, with them. Dabbler applies nothing on either.
Use the command again after the debugger stops to put your windows back.

**When the command cannot do what it would.** Every use that moves
nothing says why, in a Dabbler message box. Two of those messages are
about the record of your windows:

- *Your windows from before the Dabbler layout could not be put back:
  Visual Studio has lost their record.* Visual Studio ended -- a crash,
  or ended from Task Manager -- while the layout was applied, and never
  wrote the record's file. Your earlier arrangement is gone; Dabbler has
  forgotten the record and left your windows as they are. **Use the
  command again** and it applies the layout afresh, recording the windows
  you have now.
- *... Visual Studio still lists their record ... which it can neither
  read nor delete.* Dabbler could not forget it. Close Visual Studio, open
  `Windows.index` in its `WindowLayouts` folder (under
  `%APPDATA%\Microsoft\VisualStudio\`, in the folder for your version),
  remove the entry named *Dabbler: before the layout, over ...* together
  with the file name that follows it, and start Visual Studio again.

For more than these two arrangements, Visual Studio's own
**Window > Save Window Layout** keeps as many as you like, and
**Window > Apply Window Layout** brings one back.

## Answering a stop

When a session needs a person, Visual Studio shows a warning bar across
the editor, *"Dabbler: session N is paused"*, with the reason and **Show
in Work Explorer**. The session's row in the Work Explorer starts with
*"You:"*, and the Dabbler Terminal shows what failed and the ways on. The
bar closes by itself once the session has moved on.

Right-click the session's row:

- **Check this stop** asks a model that did not write the code to read the
  record and say whose the stop is. It is one call to a provider, it asks
  before it runs, and its answer is advice only: it appears in the
  **Dabbler Session** pane of the Output window, and nothing is changed
  for you.
- **Review exception** shows the card for `session waive`, which goes
  past a stop that has a gate to go past, such as failed tests. It never
  changes a reviewer's verdict, and it is offered only on a stop it can
  go past.
- **Rollback to Start of This Session** shows what it will do first. The
  work is kept on a safety branch, and the session goes back to Not
  Started with its plan kept, so you can amend the plan and start it
  again.
- **Consult with AI**, **Open a Mechanic**, **Stop Session** and **Cancel
  Session** are there too, as in VS Code. See
  [Consult with AI, and the Mechanic](consult-and-mechanic.md).

**After you stop a session yourself**, with **Stop Session**, the bar
says *"... paused (interrupted) — <your reason>. The engine or you act
next."* The session's row offers **Continue Session**. Choose it to carry
on. If the engine is still running, its tab comes forward: tell the
engine in its tab to carry on. If the engine has ended, Continue Session
opens it again, and it picks the session up by itself. Nothing needs
putting right first.

## Working beside an open solution

The engine writes files under the solution you have open, from outside
Visual Studio. Visual Studio reacts in its own way, and these are its
prompts, not Dabbler's:

- **An open file you have not changed** reloads without asking, as long
  as **Tools > Options > Environment > Documents** has *Detect when file
  is changed outside the environment* and *Reload modified files unless
  there are unsaved changes* on, which is how Visual Studio ships.
- **An open file you have changed** makes Visual Studio ask whether to
  reload it and lose your edits. **No** keeps your edits, and your next
  save overwrites the engine's work. Use **Save All and Go On** before a
  start, and leave the session's files alone while it runs.
- **File Modification Detected** appears when the engine changes an
  old-style project file, for example by adding a `Compile` item. The
  dialog is modal, so the Dabbler windows behind it cannot be used until
  you answer it. Answer **Reload All**. No Visual Studio option quiets it,
  and SDK-style projects do not raise it.
- **The solution file changing raises it too**, with *"The solution ...
  has been modified outside the environment"* and **Reload** or
  **Ignore**. An engine adding projects writes them into the `.sln` or
  `.slnx` before it creates them. If you reload at that moment, Visual
  Studio reports that projects could not be loaded. Answer **Ignore**
  while the step runs, and reload the solution once the step is
  accepted.
- **Inconsistent Line Endings** appears where the engine writes line
  endings unlike the rest of a file. A `.gitattributes` or `.editorconfig`
  that settles line endings stops it at the source.
- **A build you start in Visual Studio saves every open document first**,
  by default. A build started while the engine is working can write your
  unsaved editor contents over its work.

The walk met no lock: nothing the framework built failed on a file Visual
Studio held, and Visual Studio's own build afterwards found nothing the
framework held.

**Start Visual Studio from the Start menu or Explorer, never from an
engine's terminal.** Started from one, it inherits the variable that says
an engine is at work, and the framework then takes every click in Visual
Studio for the engine's. Start Session's **Commit and Push** is refused,
for example, because committing your changes is a person's act.
