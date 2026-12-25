# UAT: the Visual Studio extension

The walks below are kept as they were seen. Where one mentions the
Mechanic, that feature has since been removed: no menu, row or stop names
it now.

What this page covers: installing the Visual Studio extension built from
`tools/dabbler-visual-studio/`, proving it reaches the router with
**Tools > Dabbler: Version**, the sentence it shows when Node is missing,
what Windows Terminal does with the tabs the later sessions open in it,
what Visual Studio does when an engine edits files under a solution it
has open, and what it does with Dabbler Layout's window arrangements.

Nothing here is published. The extension is built from this checkout.

## 1. Build the .vsix

From the repository root, in PowerShell:

```powershell
npm ci
npm run build -w dabbler-ai-router
npm run compile -w dabbler-ai-orchestration
$msbuild = & "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -requires Microsoft.Component.MSBuild -find 'MSBuild\**\Bin\MSBuild.exe' | Select-Object -First 1
& $msbuild dabbler-visual-studio.slnx /restore /t:Build /p:Configuration=Release /nologo /v:minimal /nodeReuse:false
```

**Expect** a last line ending in
`tools\dabbler-visual-studio\Dabbler.VisualStudio\bin\Release\net472\Dabbler.VisualStudio.vsix`.
The router has to be built first, and then the VS Code extension's copy of
it: the .vsix carries `tools/dabbler-ai-orchestration/dist/dabbler.cjs`,
with the `package.json`, `router-config.yaml`, `schemas/` and
`prompt-templates/` beside it, under `router/`, and the build fails
without them. That copy has the router's dependencies bundled in; the
router's own `packages/router/dist/dabbler.cjs` does not, and runs only
where a `node_modules` holds them.

`/nodeReuse:false` matters: without it MSBuild leaves a node running, and
the installer below waits on that `MSBuild.exe` as if it were Visual
Studio.

## 2. Install it

Close every Visual Studio window, then:

```powershell
$vs = & "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -property installationPath
& "$vs\Common7\IDE\VSIXInstaller.exe" (Resolve-Path tools\dabbler-visual-studio\Dabbler.VisualStudio\bin\Release\net472\Dabbler.VisualStudio.vsix)
```

**Expect** the installer to offer "Dabbler AI Orchestration" for each
Visual Studio 2022 (17.14 or later) and 2026 installed, and to finish with
"Install complete". Double-clicking the .vsix does the same.

To take it off again:

```powershell
& "$vs\Common7\IDE\VSIXInstaller.exe" /uninstall:DarndestDabbler.DabblerAiOrchestration.VisualStudio
```

## 3. Dabbler: Version

1. Start Visual Studio. No solution needs to be open.
2. Open **Tools** and choose **Dabbler: Version**.

**Expect** a message box titled "Dabbler" that reads:

```
dabbler-ai-router 3.36.0
```

(the VS Code extension's terminal adds a line for itself; the bundle run
here has no extension beside it). Then open **View > Output** and choose
**Dabbler Commands** in "Show output from". **Expect**, with the time it
ran:

```
[1:23:45 AM] Running:
dabbler version
  dabbler-ai-router 3.36.0
```

The command has a line of its own so it can be copied and run.

## 4. Dabbler: Version with no Node

Visual Studio reads PATH when it starts, so the way to see this is to
start it with Node taken off PATH. Close Visual Studio, then:

```powershell
$env:PATH = ($env:PATH -split ';' | Where-Object { $_ -and -not (Test-Path (Join-Path $_ 'node.exe')) }) -join ';'
$vs = & "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -property installationPath
& "$vs\Common7\IDE\devenv.exe"
```

Choose **Tools > Dabbler: Version**. **Expect** a warning that reads:

> Dabbler needs Node.js 22.18 or later and Node.js was not found on PATH:
> install Node.js 22.18 or later from https://nodejs.org, then restart
> Visual Studio, which reads PATH only when it starts.

and nothing in **Dabbler Commands**. An older Node names its version in
place of "Node.js was not found on PATH". Close that Visual Studio when
done: it is the only one started without Node.

## 5. Windows Terminal: what session 351 can rely on

Tried by hand on 2026-11-18 on Windows 11 Pro 10.0.26200, Windows Terminal
1.25.3131.0, settings untouched (`closeOnExit` is `automatic`). The probe
folder was `C:\temp\wt-probe`, and `probe.cmd` there writes
`set DABBLER_WT_PROBE` to the file it is given, so it reports the
variable as the tab's own process sees it.

### A tab in a window named for Dabbler

```powershell
$env:DABBLER_WT_PROBE = 'first'
wt -w Dabbler new-tab -d C:\temp\wt-probe --title probe1 cmd /k "echo %DABBLER_WT_PROBE%> env1.txt && echo %CD%> cwd1.txt"
```

With no Windows Terminal window open, this opened one window holding one
tab titled `probe1`; `cwd1.txt` read `C:\temp\wt-probe`. Every later
`wt -w Dabbler new-tab ...` call added a tab to that same window: the
count of Windows Terminal windows stayed at 1 across eight calls. So
`-w Dabbler` both finds the window and opens it when it is not there, and
`-d` sets the tab's folder.

### The environment of a tab added to an open window

**The tab gets the environment of the process that ran `wt`, whole, even
when the window was already open.** Three calls into the open window:

```powershell
$env:DABBLER_WT_PROBE = 'sixth'
wt -w Dabbler new-tab -d C:\temp\wt-probe --title probe6 cmd /k ".\probe.cmd script6.txt && echo [%DABBLER_WT_PROBE%]> echo6.txt"
$env:DABBLER_WT_PROBE = 'seventh'
wt -w Dabbler new-tab -d C:\temp\wt-probe --title probe7 cmd /k ".\probe.cmd script7.txt && echo [%DABBLER_WT_PROBE%]> echo7.txt"
Remove-Item Env:DABBLER_WT_PROBE
wt -w Dabbler new-tab -d C:\temp\wt-probe --title probe8 cmd /k ".\probe.cmd script8.txt 2>&1 & set DABBLER_WT_PROBE > set8.txt 2>&1"
```

| File | Read | What it shows |
| --- | --- | --- |
| `script6.txt` | `DABBLER_WT_PROBE=sixth` | the caller's value reached the tab's process |
| `script7.txt` | `DABBLER_WT_PROBE=seventh` | and again after it changed |
| `set8.txt` | `Environment variable DABBLER_WT_PROBE  not defined` | a variable the caller dropped is gone, although the window was opened with it: nothing is merged |
| `echo6.txt`, `echo7.txt` | `[first]` | **the trap**: see below |

**The trap: never write `%NAME%` into the command line.** Windows
Terminal expands `%NAME%` in the command line itself, against the window's
own environment -- the one the window was opened with by the first call --
before the tab's process starts. That is why `echo6.txt` and `echo7.txt`
read `[first]` while the process beside them saw `sixth` and `seventh`.
A variable the window does not have is left as written, and the tab's
`cmd` expands it from the passed environment, which is why a variable new
to the second caller seemed to arrive while a changed one did not.

**The form session 351 uses:** set the variables on the process that runs
`wt.exe` (its `ProcessStartInfo` environment, with `UseShellExecute`
false) and name no variable in the command line. Nothing else is needed:

```
wt.exe -w Dabbler new-tab -d <repository folder> --title <session> <program> <arguments>
```

Two forms that also set a variable inside the tab, should a later version
of Windows Terminal stop passing the environment:

```powershell
# cmd: works, but a value with a space or a quote did not survive the
# quoting from PowerShell through wt to cmd (probe 3 wrote nothing).
wt -w Dabbler new-tab -d C:\temp\wt-probe --title probe4 cmd /k ".\probe.cmd plain4.txt && set DABBLER_WT_PROBE=third&& .\probe.cmd env4.txt"

# PowerShell with -EncodedCommand: no quoting reaches wt at all.
$ps = '$env:DABBLER_WT_PROBE = ''fifth value; with a semicolon & an ampersand''; & .\probe.cmd env5.txt'
$enc = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($ps))
wt -w Dabbler new-tab -d C:\temp\wt-probe --title probe5 powershell -NoExit -NoProfile -EncodedCommand $enc
```

`env4.txt` read `DABBLER_WT_PROBE=third` and `env5.txt` read
`DABBLER_WT_PROBE=fifth value; with a semicolon & an ampersand`. A bare
`;` in a `wt` command line separates `wt` subcommands, so a command
holding one must be encoded as above or escaped as `\;`.

`.\probe.cmd` rather than `probe.cmd`: the shell these probes ran from
sets `NoDefaultCurrentDirectoryInExePath=1`, the tab inherited it, and
`cmd` then does not look in the current folder. A tab started from Visual
Studio inherits Visual Studio's environment instead, and a launcher that
names its program by full path does not depend on either.

### When Windows Terminal is not installed

`wt.exe` is an app execution alias in
`%LOCALAPPDATA%\Microsoft\WindowsApps`. Started from .NET with that
folder off PATH:

```powershell
$env:PATH = 'C:\Windows\System32;C:\Windows'
$si = [Diagnostics.ProcessStartInfo]::new('wt.exe', '-w Dabbler new-tab'); $si.UseShellExecute = $false
[Diagnostics.Process]::Start($si)
```

it failed with `Win32Exception`, NativeErrorCode 2, "The system cannot
find the file specified". That exception is how the launcher knows, and
it then starts the program in a console window of its own:

```powershell
$env:DABBLER_WT_PROBE = 'console'
Start-Process -FilePath cmd.exe -ArgumentList '/k', '.\probe.cmd console9.txt' -WorkingDirectory C:\temp\wt-probe
```

`console9.txt` read `DABBLER_WT_PROBE=console`: a console window gets the
environment of the process that started it. From Visual Studio the same
is a `ProcessStartInfo` for the program with `UseShellExecute` false: a
console program started from a process with no console of its own is
given a new console window.

Where it opens is Windows' choice, by the Windows 11 "Default terminal
application" setting. On this machine that is "Let Windows decide", and
with Windows Terminal installed the console above opened as a **separate,
unnamed Windows Terminal window**, not a tab in the Dabbler one.

**With no Windows Terminal installed** the console host is the only
terminal Windows has, so the fallback opens in it. Windows Terminal could
not be uninstalled here, nor Windows Sandbox started (it is not enabled on
this machine), so the default terminal was set to the console host for
this user for one launch -- the same two values the Settings page writes
when "Windows Console Host" is chosen -- and removed again straight after:

```powershell
$key = 'HKCU:\Console\%%Startup'; $conhost = '{B23D10C0-E52E-411E-9D5B-C09FDF709C7D}'
if (-not (Test-Path $key)) { New-Item -Path $key -Force | Out-Null }
New-ItemProperty -Path $key -Name DelegationConsole -Value $conhost -PropertyType String -Force | Out-Null
New-ItemProperty -Path $key -Name DelegationTerminal -Value $conhost -PropertyType String -Force | Out-Null
$env:DABBLER_WT_PROBE = 'conhost'
Start-Process -FilePath cmd.exe -ArgumentList '/k', 'title probe10 & .\probe.cmd console10.txt' -WorkingDirectory C:\temp\wt-probe
# afterwards, back to "Let Windows decide":
Remove-ItemProperty -Path $key -Name DelegationConsole, DelegationTerminal
```

The new window was a classic console window -- window class
`ConsoleWindowClass`, titled `probe10`, beside the two Windows Terminal
windows (`CASCADIA_HOSTING_WINDOW_CLASS`) already open -- and
`console10.txt` read `DABBLER_WT_PROBE=conhost`. So on a machine without
Windows Terminal: starting `wt.exe` fails with NativeErrorCode 2, the
engine is started directly with its environment on the `ProcessStartInfo`,
and it opens in a console window of its own with that environment. There
is no window to add tabs to, so each session's engine gets a window of
its own.

## 6. An engine edits files under an open solution, from outside Visual Studio

A session's engine writes the same files Visual Studio has open, and it
writes them from outside Visual Studio. Start Session asks first where a
document has unsaved changes, the debugger is running or a build is in
progress. It offers Save All and Go On, Go On Anyway and Not Now, and it
stops and closes nothing. This section covers what Visual Studio itself
does once the engine has written, and which of its own options decide it.

### What this machine's Visual Studio is set to

Visual Studio Community 2026 (18.12), instance `18.0_61d713b8`. These
values were read from that instance's own settings file,
`%LOCALAPPDATA%\Microsoft\VisualStudio\18.0_61d713b8\Settings\CurrentSettings.vssettings`,
which Visual Studio last wrote on 2026-11-11:

| Tools > Options | Setting | This machine |
| --- | --- | --- |
| Environment > Documents | Detect when file is changed outside the environment (`DetectFileChangesOutsideIDE`) | on |
| Environment > Documents | Reload modified files unless there are unsaved changes (`AutoloadExternalChanges`) | on |
| Environment > Documents | Check for consistent line endings on load (`CheckForConsistentLineEndings`) | on |
| Projects and Solutions > Build and Run | Before building (`OnRunOrPreview`) | `0`, Save all changes |

To read them again, close Visual Studio so that it writes the file, then:

```powershell
Select-String -Path "$env:LOCALAPPDATA\Microsoft\VisualStudio\18.0_*\Settings\CurrentSettings.vssettings" `
  -Pattern 'name="(DetectFileChangesOutsideIDE|AutoloadExternalChanges|CheckForConsistentLineEndings|OnRunOrPreview)">[^<]*' -AllMatches |
  ForEach-Object { $_.Matches.Value }
```

### What was seen

Tried on 2026-11-18 with those settings, untouched. The probe was
`C:\temp\vs-probe\Probe.sln`, opened in Visual Studio, holding two
projects:

- `ProbeSdk`, an SDK-style project (`<Project Sdk="Microsoft.NET.Sdk">`)
  with `Program.cs`;
- `ProbeOld`, an old-style project (`ToolsVersion="15.0"`, .NET Framework
  4.7.2, `<Compile Include="Class1.cs" />`).

Both `.cs` files were open in the editor. Each change below was written
from outside Visual Studio, the way an engine writes, and then Visual
Studio's window was brought to the front. The prompts' words and buttons
were read with UI Automation and checked on a screenshot.

| What changed outside | What Visual Studio did |
| --- | --- |
| `Program.cs`, open with no unsaved changes | Reloaded it without asking: the editor showed the new line at once. |
| `Program.cs` again, with a CRLF line appended to a file that used LF | After the silent reload, a dialog titled **Inconsistent Line Endings**: *"The line endings in the following file are not consistent. Do you want to normalize the line endings?"*, with the file's path, a **Line ending** list set to `Windows (CR LF)`, **Yes**, **No**, and an **Always show this dialog** box. It came back each time the file was loaded again, including when the old-style project was reloaded. |
| `ProbeSdk.csproj` (a property added) | Nothing appeared: no dialog and no bar. The project stayed loaded. |
| `ProbeOld.csproj` (a property added) | A dialog titled **File Modification Detected**: *"The project 'ProbeOld' has been modified outside the environment. Press Reload to load the updated project from disk. Press Reload All after all external changes and operations are complete to reload all items from disk. Press Ignore to ignore the external changes. The changes will be used the next time you open the project."*, with **Reload**, **Reload All**, **Ignore** and **Ignore All**. It appeared with *Reload modified files unless there are unsaved changes* on, so that setting does not cover old-style project files. |
| `Class1.cs`, with unsaved changes typed in the editor | A dialog titled **Microsoft Visual Studio**: the file's path, then *"The file has unsaved changes inside this editor and has been changed externally. Do you want to reload it and lose the changes made in the source editor?"*, with **Yes**, **Yes to All**, **No** and **No to All**. |

### What a developer should set, and what to answer

- **An open document the engine changes, and you have not changed.**
  With *Detect when file is changed outside the environment* and *Reload
  modified files unless there are unsaved changes* both on, as here, the
  document reloads silently. That is the setting to keep. The probe did
  not try them turned off.
- **An open document the engine changes while you have unsaved changes
  in it.** The reload question appears, and no setting answers it for
  you. **Yes** drops your edits. **No** keeps them, and your next save
  overwrites the engine's work. Save All and Go On, offered before a
  start, is how to avoid this question.
- **A project file the engine changes.** An SDK-style project needs
  nothing. An old-style project asks **File Modification Detected** every
  time, and this probe found no Tools > Options setting that quiets it.
  Answer **Reload All** when the session has finished writing. **Ignore**
  keeps the project as Visual Studio last read it, so a build in Visual
  Studio does not see the engine's change until the solution is opened
  again.
- **Inconsistent Line Endings** appears where an engine writes line
  endings unlike the rest of the file. To quiet it, clear *Always show
  this dialog* in the dialog itself, or turn off *Check for consistent
  line endings on load* under Environment > Documents. A repository whose
  `.gitattributes` or `.editorconfig` settles line endings stops it at
  the source. **No** leaves the file as the engine wrote it.
- **Before building: Save all changes** (`0`, as here) means a build
  you start in Visual Studio saves every open document first. So a build
  started while the engine is working writes your unsaved editor contents
  over anything the engine wrote to the same files. Start Session's
  question names a build in progress for the same reason.

## 7. The walk: a session in Visual Studio on an old-style solution

Walked on 2026-11-18 by session 360, to decide whether the extension is
published. A developer's day was the yardstick: Visual Studio open on a
.NET Framework solution, the engine in Windows Terminal beside it, and
nothing else.

### The machine as found

| What | This machine |
| --- | --- |
| Windows | Windows 11 Pro 10.0.26200 |
| Visual Studio | Visual Studio 2026, Community edition, 18.12 (`18.12.12405.243`), instance `18.0_61d713b8`; no Visual Studio 2022 |
| Node | 25.8.1, `C:\Program Files\nodejs` |
| Windows Terminal | 1.25.3131.0, settings untouched |
| git | 2.51.0.windows.2 |
| The solution | the ContosoUniversity fork of the maintenance walk (`darndestdabbler/ContosoUniversity`, cloned at `C:\temp\s310-contosouniversity`), commit `e968946`, `src\ContosoUniversity.sln` |
| Its projects | `ContosoUniversity` (ASP.NET MVC 5, .NET Framework 4.8.1), `IntegrationTests` (4.8.1, Fixie 1), `DBDeployment` (4.8); all old-style (`ToolsVersion` 15.0 and 12.0, `<Compile Include>` items) |
| Dabbler in it | already set up by the maintenance walk: `dabbler.yaml` with `posture: maintenance`, sessions 1 to 4 closed under 3.31.0, a session 5 planned and not started |

**VS Code stayed running.** This walk was driven from a Claude Code
session that runs inside VS Code, so VS Code could not be closed without
ending the walk. What closing it stands for was done instead: Visual
Studio was started with the environment Explorer gives a new program --
this machine's and this user's variables read fresh, so the API keys and
Claude Code's own login variable were there -- and with VS Code's folders
taken off PATH (its `bin` and the VS Code extension's `dabbler` shim,
which that extension adds to the user's PATH), so nothing it started could
reach VS Code's copy of the router.

**Start Visual Studio from the Start menu or Explorer, never from an
engine's terminal.** Started from one, it inherits the variable that
terminal carries to say an engine is at work (`DABBLER_ENGINE_TERMINAL`,
or `CLAUDECODE`), and the router then takes every click in Visual Studio
for an engine's: Start Session's **Commit and Push** was refused with
*"`session start --commit-changes` is a person's verb, never the
engine's"*. The walk met this by starting Visual Studio from its own
shell, and restarted it as above.

### Installing

The .vsix built by section 1 was installed with the installer's own
window, as a developer double-clicking it would. It offered **Visual
Studio Community 2026** checked, showed *Digital Signature: None*, and
asked for nothing else. The first try found the build's own
`MSBuild.exe` node still running and waited on it under *"There are open
instances of Visual Studio"*, offering **End Tasks**; that is why
section 1 now builds with `/nodeReuse:false`. With the node gone it
finished with *Install Complete*.

### Opening the solution

`src\ContosoUniversity.sln` opened with no prompt and no information bar:
Visual Studio restored the documents the solution had open, and the Git
Changes window showed `master` with nothing to commit. **Tools** carried
**Dabbler: Version**; **View > Other Windows** carried the Dabbler Work
Explorer, Configuration and Terminal.

**Found at once, and fixed here: the installed extension could not run its
router.** The first **Dabbler: Version** showed Node's own error in the
message box -- `Error: Cannot find module 'yaml'`, from
`...\Extensions\<folder>\router\dabbler.cjs`. The .vsix carried the
router's npm bundle, which leaves `yaml`, `ajv` and `smol-toml` to a
`node_modules` and finds its data by the `package.json` above it. Built and
run inside this checkout, both were found in the repository, so every
earlier session saw it work; installed, neither exists. The .vsix now
carries the copy the VS Code extension ships, built to be dropped
anywhere (see section 1), and `.github/workflows/test.yml` builds it before
the extension. After reinstalling, **Dabbler: Version** read
`dabbler-ai-router 3.36.0`.

### Set Up, on a solution Dabbler has never seen

The fork already had Dabbler, so Set Up was walked on a throwaway local
clone of it at `5c4e4ec`, its last commit before Dabbler arrived, with no
remote, opened in a second Visual Studio. Its Work Explorer said *"This
repository is not set up for Dabbler yet"* and offered **Set Up Dabbler
in This Solution**. One click wrote and committed the same five files the
maintenance walk's bootstrap wrote (`.gitignore`, `AGENTS.md`,
`CLAUDE.md`, `dabbler.yaml`, `docs/sessions/session-plan.md`): the
maintenance posture, the Fixie suite and the MSBuild compile control
were all read from the solution. Visual Studio raised no prompt; the
Work Explorer turned to *"2 planned · nothing has run here yet"*, and a
dialog said *"Dabbler is set up in this solution, and committed"* with
**Start Session 1** and **Later**.

### Choosing the models

The Configuration window listed every choice as *machine default*.
Right-clicking **Authoring Model** offered **Set the Authoring Model** and
**Keep as Machine Default**; the first opened a list of the Anthropic
models this machine's catalog holds, with the current one marked *what
you chose*. Choosing `claude-sonnet-5-5` wrote `.vscode/settings.json`
in the fork, committed it as `Configure authoringModel` and pushed it, and
the row turned to *"claude-sonnet-5-5 (anthropic) · this repository"*.
The reviewers were left as they were: `gpt-5.6-terra` (OpenAI) as the
Primary Reviewer and `gemini-3.8-flash` (Google) as the Auxiliary.

A Visual Studio solution now carries a `.vscode` folder. Visual Studio
shows nothing of it, because it belongs to no project, but a developer
reading the commit will ask what it is.

### A session, from start to close

The walk added two sessions to the fork's `session-plan.md` ahead of the
LocalDB session already planned there: 5, a percentage page with its
test, and 6, a step whose check fails on purpose (below). The plan was
open in Visual Studio with nothing unsaved, and Visual Studio reloaded it
without asking; the Work Explorer turned to `4/7` with both new sessions
under **Not Started**.

**Start Session** on session 5's row said *"You can't start a session
while there are new or changed files that haven't been committed:
docs/sessions/session-plan.md"* with **Commit and Push**, **Undo the
Changes** and **Close**. **Commit and Push** committed the plan as
`Commit changes made before session 5 started`, pushed it, registered the
session and opened Windows Terminal with Claude Code on Sonnet 5.5, its
first instruction already typed, auto mode on.

Claude Code's own questions came first in that tab: *"Is this a project
you created or one you trust?"* for the checkout, answered **Yes, I trust
this folder**, and, the first time, *"Not logged in · run /login"* --
because the walk had started Visual Studio without the user's
`CLAUDE_CODE_OAUTH_TOKEN`. Both are the engine's, answered where the
engine is.

**Closing the engine's tab mid-session has one way back, and it is not
on the session's row.** After that tab was closed, session 5's row
offered Cancel Session, Rollback to Start of This Session, Consult with
AI, Stop Session and Open a Mechanic -- nothing that reopens the engine.
The repository's row did: its **Start Session** re-registers the session
in flight, which is how a session continues, and it opened a new tab on
session 5 where the record stood. A developer looks on the session's row
first.

From there the session ran without a person. Its own times, from its run
record: the plan at 12:08:13, accepted 26 seconds later; work 12:08 to
12:09 (three steps: the `Percentage` class, the
page, the tests), cross-provider verification 12:09 to 12:11, the run of
record and the close by 12:11:22. Verdict **VERIFIED** with one nit;
landed as `700daa4`, closed as `5ea50c9`, transcript `a23bf8f`. The run of
record's Fixie suite was 5 passed and 1 failed: `CreateTests`, the
failure the maintenance walk recorded before any change, which does not
hold a close here.

What Visual Studio did meanwhile:

| When | What Visual Studio showed |
| --- | --- |
| The engine added `Compile` and `Content` items to `ContosoUniversity.csproj` | **File Modification Detected** for the project `ContosoUniversity`, the first time Visual Studio's window was brought forward. It is modal: until it is answered, the Work Explorer and the Dabbler Terminal behind it can be read and not used. **Reload All** cleared it, and it did not come back for the rest of the session. |
| The session closed | An information bar across the editor: *"Dabbler: session 005 is closed."* with **Show in Work Explorer**. The Dabbler Terminal carried the close's own lines; the Work Explorer moved session 5 under **Complete**, `5/7`. |
| After the close | **Build Solution** in Visual Studio: 0 failures, `Features\Percentage\Percentage.cs` in the project. |

No lock: nothing the framework built while Visual Studio had the solution
open failed on a file Visual Studio held, and Visual Studio's own build
afterwards found nothing held by the framework. The engine's Windows
Terminal tab stays open after the close, with the engine idle in it; it is
closed by hand.

**Leaving Visual Studio.** Other than to answer the engine in its tab,
the walk did not have to leave Visual Studio for this session: set-up,
the model, the commit of the plan, the start, the restart, watching and
the close were all in it.

**Compare With Its Start** on session 5's row listed the eleven files the
session changed, *"from 77dccce6 (before its first commit) to 5ea50c98
(its last)"*, each marked added or changed, with a box to narrow the
list. Choosing the web project's `ContosoUniversity.csproj` opened
Visual Studio's own comparison window: two changes, the new `Compile`
items.

**Fixed here: a screen reader read every row as a class name.** The Work
Explorer's and the Configuration window's rows were named
`Dabbler.VisualStudio.Core.WorkExplorerNode` to UI Automation, which is
what a screen reader says, because WPF names a tree item by its data's
`ToString`. Both node types now say their label and description
(`WorkExplorerTree.cs`, `ConfigurationTree.cs`, a test for each).

### A stop, read, checked and rolled back

Session 6 in the fork was planned to fail: one step adds a test that
`Percentage.Of(1, 3)` is `33.34` (it is `33.33`), declares the Fixie run as
its check, and tells the engine to change neither the code nor the
expected value and to report the step blocked. It was started from its
own row with **Start Session**, which asked nothing this time (the plan
was committed), and Windows Terminal opened a tab on it.

It went as planned in two minutes: the plan at 12:15, the check failing,
and at 12:16 the engine reported the step blocked. The framework called
the Mechanic once on that stop by itself; it made no change. In Visual
Studio, with nothing touched:

- **A warning bar across the editor:** *"Dabbler: session 006 is paused
  (blocked) -- the engine reported step 'failing-percentage-test'
  blocked: ..."*, with **Show in Work Explorer**.
- **The Work Explorer:** session 6 under **In Progress**, its row's text
  beginning *"You: the engine reported step ... blocked"*, so whose move
  it is reads first, and its Work phase open on the step.
- **The Dabbler Terminal:** the failed check's own lines (`5 passed, 2
  failed`, naming `PercentageTests.OfRoundsUp`) and the stop's ways on --
  clear the blocker and carry on, open a Mechanic, roll back, or cancel.

Session 6's menu then held **Check this stop**, **Review exception** and
**Report this stop to Dabbler** beside Rollback, Stop, Cancel, Consult with
AI and Open a Mechanic.

**Check this stop** asked first -- *"This is one provider call: a model
that is not the author's reads the record and says whose the stop is ...
It is advice only"* -- and on **Check this stop** the call ran, its
answer recorded at 12:20:49, within a minute. The Work Explorer then said *"Check this stop: its
answer is in the Dabbler Session pane of the Output window"*, and that pane
held it: *"triage: plan-defect · adviser: gpt-5.6-terra (openai); excluded
anthropic"*, the reasoning (the test is meant to make Fixie fail, and the
same Fixie run is the step's passing check), and a check amendment that
accepts Fixie's exit code 2, marked *"It RELAXES A GATE. The framework
will not apply it; a person decides, on the record."* The advice is
right: the plan contradicted itself, on purpose.

**Review exception refused a stop its own menu offered it on.** It ran
`session waive` to show the card, and the router answered *"waive:
refused -- a 'blocked' stop has nothing to go past; its own ways on are
the ones it printed."* A waiver goes past a gate; a blocked step has no
gate to go past. The menu item is the router's (the VS Code extension
offers it on the same row), and it is offered on every standing stop
because the Work Explorer's rows say who a stop waits on and not what
kind of stop it is.

**Rollback to Start of This Session** ran the dry run and asked *"Roll
back to the start of session 6 ...?"*: *"Session 6 is undone: uncommitted
work is kept on a safety branch; the session returns to not-started. The
session plan is kept."*, with **Report, Then Roll Back**, **Roll Back** and
**Keep**. **Roll Back** committed *"Roll back to the start of session 6 of
sessions"* and pushed it, kept the step's work on
`dabbler/rolled-back/s6-2026-11-18T17-25-04-396Z`, and moved session 6
back under **Not Started**, all in under ten seconds.

**Fixed here: the rollback's result was said as JSON.** The Work
Explorer's bar showed the router's printed result word for word,
`{"session": 6, "through": 6, "status": "not-started", "anchor": ...,
"reverted": 0}`. It now says what the VS Code extension says, *"Rolled
back to the start of session 6; amend the plan, then Start Session."*
(`RollbackAsk.Done`, tested in `RollbackAskTests.cs`).

**The editor's warning bar outlived the stop.** *"session 006 is paused
(blocked)"* stayed across the editor after the rollback, until closed by
hand. An information bar stays until it is closed; VS Code's
notification of the same thing fades.

**Leaving Visual Studio.** None: reading the stop, checking it and rolling
it back were all done in Visual Studio. The engine's tab was not needed
after the stop -- the engine says, rightly, that a rollback is the
person's -- and was closed by hand.

Session 6 was left planned and not started, ahead of the fork's LocalDB
session: cancelling it is a person's verb, and this walk left it to the
fork's owner.

### What the walk found

Each finding, and what became of it. *Fixed here* names the files
changed in session 360; *planned* names the session that takes it
before the release; *a limit* is one the guide written in session 362
states, because no change to Dabbler removes it.

| # | Finding | What became of it |
| --- | --- | --- |
| 1 | The installed extension could not run its router: `Cannot find module 'yaml'` on the first command. | Fixed here: the .vsix carries the VS Code extension's self-contained copy (`Dabbler.VisualStudio.csproj`), built first in CI (`.github/workflows/test.yml`); section 1 says to build it. |
| 2 | The installer waited on an `MSBuild.exe` node the build left running, as if it were Visual Studio. | A limit: section 1 builds with `/nodeReuse:false`. |
| 3 | A screen reader read every Work Explorer and Configuration row as a class name. | Fixed here: `WorkExplorerTree.cs`, `ConfigurationTree.cs`, a test in each one's test file. |
| 4 | A rollback's result was said as the router's JSON. | Fixed here: `RollbackAsk.cs` (`Done`, tested in `RollbackAskTests.cs`), used by `LifecycleActions.cs`. |
| 5 | Review exception is offered on a `blocked` stop, and `session waive` refuses it. | Planned: session 361, step 1. It is the router's, so the VS Code extension shows the same. |
| 6 | With the engine's tab closed mid-session, the session's own row had no way back to it; the repository row's Start Session did. | Planned: session 361, step 2. |
| 7 | The editor's *"session N is paused"* bar stayed after the stop was gone. | Planned: session 361, step 3. |
| 8 | An old-style project the engine changes raises **File Modification Detected**, a modal dialog, while the session works. | A limit (section 6): answer **Reload All**; it is Visual Studio's own prompt and no option quiets it. |
| 9 | The engine's Windows Terminal tab stays open, idle, after its session closes. | A limit: close it by hand. The extension starts the tab and has no hold on it afterwards. |
| 10 | Choosing a model writes `.vscode/settings.json` into a Visual Studio solution, and commits it. | A limit: it is where a repository's choices are kept for every interface; Visual Studio does not show it. |
| 11 | Visual Studio started from an engine's terminal takes every click for the engine's, and Start Session's **Commit and Push** is refused. | A limit: start Visual Studio from the Start menu or Explorer. |
| 12 | Claude Code asks whether to trust the folder, and to log in, in its own tab the first time. | A limit: the engine's own questions, answered in its tab. |
| 13 | The Configuration window's bar ran the router's three `configure:` lines together into one. | A limit: words only, and all of them there. |
| 14 | The Dabbler Terminal showed a `SESSION 005` heading above session 4's history as well as below it. | A limit: words only; noted for whoever next works on the terminal's lines. |

Nothing found stops a developer from setting up, choosing models,
starting, watching, closing, reading a stop, checking it and rolling it
back, all from Visual Studio, once finding 1's fix is in the package.

## 8. Visual Studio 2022, and walks on other machines

**This machine has Visual Studio 2026 only** (18.12), so Visual Studio
2022 has not been walked. The manifest installs on 17.14 and later, but
**the listing claims Visual Studio 2022 only once someone has walked it
on a machine that has it**; until then it claims 2026. A walk on another
developer's machine is also the better test of everything above, which
was walked by the person who built it, on the machine it was built on.

Ask two developers who work in Visual Studio -- one of them on Visual
Studio 2022 17.14 or later -- to do this on their own machines.

**What they need first.** Node.js 22.18 or later; Windows Terminal; an
engine CLI they are logged in to (Claude Code, or the GitHub Copilot CLI);
the three reviewer keys as user environment variables
(`DABBLER_ANTHROPIC_API_KEY`, `DABBLER_OPENAI_API_KEY`,
`DABBLER_GEMINI_API_KEY`); the .NET Framework 4.8.1 Developer Pack; and
`Dabbler.VisualStudio.vsix` from the operator, built by section 1. VS Code
need not be installed, and is better not running.

**The solution.** Their own copy of the walk's fork, with a remote of
their own, so nothing the sessions commit and push leaves their machine:

```powershell
git clone --bare https://github.com/darndestdabbler/ContosoUniversity.git C:\dabbler-walk\origin.git
git clone C:\dabbler-walk\origin.git C:\dabbler-walk\ContosoUniversity
```

A developer who has a solution of their own with old-style projects, and
a throwaway copy of it, may walk that instead as well: it is the better
test, and section 7 says what to look for.

**What to walk,** starting Visual Studio from the Start menu:

1. Install the .vsix by double-clicking it (section 2), then
   **Tools > Dabbler: Version** (section 3).
2. Open `C:\dabbler-walk\ContosoUniversity\src\ContosoUniversity.sln`, and
   open the Dabbler Work Explorer, Configuration and Terminal from **View >
   Other Windows**. Choose an authoring model in Configuration.
3. **The stop first.** The fork's next session is 6, which fails on
   purpose. Start it from its row, wait for the stop, then from Visual
   Studio: read it, **Check this stop**, and **Rollback to Start of This
   Session**, as section 7's *A stop, read, checked and rolled back* did.
   Then **Cancel Session** on session 6, with any reason.
4. **A whole session.** Add a session of your own to
   `docs/sessions/session-plan.md`, ahead of session 7, that adds a small
   page with its test (session 5's text in the same file is the pattern),
   save it, and **Start Session** on it. Take it to its close from Visual
   Studio, with the solution open throughout, and then **Compare With Its
   Start** on its row.

**What to send back,** in one message:

- Visual Studio's edition and version (**Help > About Microsoft Visual
  Studio**), and Windows', Node's and the engine CLI's versions.
- At each numbered step: every dialog or bar Visual Studio or Dabbler
  showed, with its words and the button chosen; every time they had to
  leave Visual Studio for anything other than answering the engine in its
  tab, and why; anything that waited on a lock or said a file was in use.
- How long each session took, start to close.
- `git log --oneline -10` of their copy at the end.
- One sentence: would they use this for their own work, and if not, what
  stops them.

Visual Studio 2022 joins the listing's claim when one of these walks on
it comes back with nothing that stops a developer; anything that does is
a finding like those in section 7, planned before the release that would
claim it.

## 9. Window layouts: what Visual Studio 2026 will do

Tried on 2026-11-19 in Visual Studio Community 2026 18.12.12405.243, before
Dabbler Layout was written, to settle two questions: whether
`EnvDTE.WindowConfigurations` still records an arrangement and puts it
back (its documentation is for Visual Studio 2015, and round 30's two
advisors disagreed), and which call docks a window on the right.

**How.** A second Visual Studio with a profile of its own, so the
developer's own layouts were never touched, opened on a scratch folder so
its main window was showing (behind the start window, nothing is drawn):

```powershell
& "C:\Program Files\Microsoft Visual Studio\18\Community\Common7\IDE\devenv.exe" /rootsuffix DabblerProbe C:\scratch\probe-folder
```

It was driven from Windows PowerShell 5.1 (`-STA`) through a small C# class
compiled with `Add-Type`, referencing `envdte.dll` and
`Microsoft.VisualStudio.Interop.dll` from `Common7\IDE\PublicAssemblies`
(EnvDTE's types are forwarded to the second), and finding that instance's
`DTE` in the running object table as `!VisualStudio.DTE.18.0:<process id>`.
PowerShell's own late binding of the same object returned empty
properties, and `Marshal.GetActiveObject` would have taken whichever
Visual Studio registered first; the compiled class was the reliable way.
Windows were watched through Solution Explorer, Output, Properties and
Error List, each window's `Visible`, `IsFloating`, `Left`, `Top`, `Width`
and `Height`, and a screenshot of the main window.

### What each call did

| Call | What it did |
| --- | --- |
| `WindowConfigurations` before anything | Three: `Design` (active), `Debug`, `NoToolWin`. A developer's own saved layouts are not among them. |
| `WindowConfigurations.Add("Dabbler before layout")` | Recorded the current arrangement as a fourth configuration. `Design` stayed active. |
| Hiding Properties and Error List, then `Item("Dabbler before layout").Apply(true)` | Both came back, at their sizes and places. The record became the active configuration. |
| `Item("Design").Update()`, `Item("Design").Apply(true)`, then `Item("Dabbler before layout").Delete()` | Every window where it was before the record was made, to the pixel; three configurations again, `Design` active. |
| `Delete()` of the record while it is the active one | Visual Studio re-applied `Design` -- which had taken in every change made while it was active, so the windows went back to the moved arrangement, not the recorded one. |
| `Window.ApplyWindowLayout1`, before, while a record existed, and after | Not available throughout: the record never became one of the layouts **Window > Apply Window Layout** lists. |
| A docked window's `LinkedWindowFrame.LinkedWindows.Add(Output)` | Refused: *"targetView is not a valid target for docking"* (the frame is the main window). |
| `Windows.CreateLinkedWindowFrame(Solution Explorer, Output, tabbed)` | Made a new **floating** frame holding both. |
| That frame's `IsFloating = false` | Refused: *"The IsFloating property cannot be set or retrieved on this type of window."* |
| Each window's own `IsFloating = false` | Each went back to where it was last docked: Solution Explorer on the right, Output at the bottom. |
| `IVsWindowFrame.SetFramePos` on Output, reached through the instance's `SVsUIShell` (tried during session 371's first review) | `E_NOTIMPL` (0x80004001) for `SFP_fDockRight`, for `SFP_fDockBottom`, and for `SFP_fTab` relative to the Solution Explorer; nothing moved. |

### What the layout builds on

- **An arrangement can be recorded and put back exactly**, without writing
  into the developer's saved layouts. The active configuration is live --
  it takes in whatever is moved while it is active -- so the way back is
  four calls in this order: apply the record, update the configuration
  that was active when the record was made with what is now showing,
  apply that configuration, and delete the record. Deleting the record
  while it is still active is the one order that loses the arrangement.
- **No call docks a window somewhere new in a profile that has already
  placed it.** Visual Studio remembers each tool window's place; the only
  thing that chooses a new one is the package's `ProvideToolWindow`
  registration, read the first time a profile shows that window. So the
  Dabbler Terminal is registered on the right, under the Solution
  Explorer, and under a window identity of its own that no profile has
  placed yet -- a profile that put the earlier one under Output would
  otherwise keep it there. After its first showing it stays wherever the
  developer leaves it, as any window does.
- **Debugging is Visual Studio's own switch** between `Design` and `Debug`,
  and the record is never the active configuration except inside the way
  back, so starting and stopping a debugger should not touch Dabbler
  Layout. That is a reading of the calls above, not yet a walk: the
  layout's own walk, section 10, starts and stops a debugger under it.

## 10. Dabbler Layout, with a debugger under it

### What was tried on 2026-11-19

The build of session 371 was installed into the section 9 instance only
(`VSIXInstaller.exe /quiet /rootSuffix:DabblerProbe <the .vsix>`, then
`devenv /rootsuffix DabblerProbe /updateconfiguration`, since a fresh
install registered no command until that), and driven by its commands
through the same DTE: `ExecuteCommand("Dabbler.Layout")`, and
`Debugger.Go` on a console project that sleeps 20 seconds.

| Move | What Visual Studio showed |
| --- | --- |
| Before | Solution Explorer on the right, Output at the bottom; three window configurations. |
| **Dabbler: Layout** | The Work Explorer in front of the Solution Explorer's tab group, with a toolbar carrying the layout button; the Dabbler Terminal docked under it on the right; Output unmoved. A fourth configuration, *Dabbler: before the layout, over Design*. |
| **Dabbler: Layout** again | The Solution Explorer in front again, both Dabbler windows gone, every other window where it was; three configurations. |
| **Dabbler: Layout**, then the debugger started | Visual Studio made `Debug` active: the Dabbler windows were not shown while it ran. |
| The program ended | `Design` active again, the Work Explorer and the Dabbler Terminal back where the layout put them. Dabbler did nothing on either change. |
| **Dabbler: Layout** again | The arrangement from before the layout, and *Diagnostic Tools* added as an auto-hidden tab on the right edge: Visual Studio opened that window during the debug run, and the record, made before it existed, does not move it. |

So "exactly" holds for every window the record knows. A window Visual
Studio first opens after the record is made is not in it and is left
where Visual Studio put it, which the guide says.

No engine was running in that instance, so the engine's tab coming to
the front was not seen there.

### The Configuration window, tried on 2026-12-09

Session 390 added Dabbler Configuration to what the layout shows. The
build was installed into the same `DabblerProbe` instance as above, on
Visual Studio Community 2026 18.12 and a 1920 by 1080 display, with a
throwaway clone of the section 7 solution (`C:\temp\s390-contoso`, no
remote), and driven through the DTE and UI Automation.

| Where it was registered | What Visual Studio showed after **Dabbler: Layout** |
| --- | --- |
| On the right, linked above the Dabbler Terminal (`Style = Linked`, `Orientation = Top`, the Terminal's window) | Exactly there: the Work Explorer's group 453 pixels tall, Configuration 169, the Terminal 175, all 346 wide. In 169 pixels Configuration showed its heading and the first of its explanatory paragraphs; **none of its rows** -- engine, vehicle, models -- was in view without scrolling. |
| On the left edge (`Style = Linked`, `Orientation = Left`, `Window = DocumentWell`) | The whole height beside the editor, 713 pixels by 192: every row in view -- the Authoring AI with its vehicle and models, the Reviewing AI with the Primary and Auxiliary models, the API keys -- with the longest model names cut at the right edge. |
| The left edge with `Width = 360` added to the registration | The same 192 pixels: Visual Studio does not read that width for a linked window. |

**The left edge was kept**: it is the one place where what a session
will run with is read without a click, which is what the window is in
the layout for. A person who wants the full model names drags its edge
once, and Visual Studio keeps the width.

Then, with that build:

| Move | What Visual Studio showed |
| --- | --- |
| **Start Session** on session 006's row in the Work Explorer | An engine tab, *Claude Code*, in the editor area, with a real `claude` process at its folder-trust question (left unanswered, so the engine did no work). |
| **Dabbler: Layout** | Dabbler Configuration on the left edge showing the repository's rows (*Authoring Model, claude-opus-5-5 (anthropic) · this repository*), the engine's tab in the middle, the Work Explorer and the Dabbler Terminal on the right: the four in view together. A record, *Dabbler: before the layout, over Design*. |
| **Dabbler: Layout** again | The recorded arrangement: Configuration gone, since it was not showing before the layout; the Work Explorer and the Terminal where they were, since they were; the engine's tab still open; the record deleted. |
| **Dabbler: End Engine** | The `claude` process ended. |

**Found on the way: a record Visual Studio lost.** The first probe was
ended from outside (`Stop-Process`) while the layout was applied. At
the next start Visual Studio still listed the record in
`WindowLayouts\Windows.index`, but had never written its `.winprf`
file, and from then on **Dabbler: Layout did nothing, and said
nothing**: the activity log (`devenv /log <file>`) showed *Failed to load
window configuration ... Could not find file 'Dabbler_ before the
layout, over Design_....winprf'*, and no record appeared through the
DTE. Removing that one entry from `Windows.index` with Visual Studio
closed put it right. A Visual Studio that crashes while the layout is
applied would leave a developer there; this session changes nothing
about it.

### A lost record, tried on 2026-12-09

Session 396's build, in the same `DabblerProbe` instance and clone,
driven through the DTE from outside, with each Dabbler message box read
and closed through UI Automation.

What Visual Studio does with a record it lost, seen first:

| Call | What it did |
| --- | --- |
| `WindowConfigurations.Count` | 4: Design, Debug, NoToolWin and the lost record. |
| `Item(4)`, and `Item` by the record's name | `ArgumentException`: *The 'Dabbler: before the layout, over Design' window configuration does not exist.* |
| `foreach` over the configurations, inside the extension | The same `ArgumentException`. This was the silence: the command listed the configurations first, the exception was not the `COMException` it caught, and `FileAndForget` swallowed it. |
| `Add` under the lost record's name | Succeeded, and the record became readable: a record made under a lost name takes its place. |

So the command now reads each configuration by its position, counting
the ones it cannot read, and forgets a lost record by recording the
windows as they are under its name and deleting that record. Then:

| Move | What Visual Studio showed |
| --- | --- |
| **Dabbler: Layout** | The layout applied: a record, *Dabbler: before the layout, over Design*, listed. |
| `Stop-Process` on devenv | `Windows.index` listed the record and a `.winprf` file name; no such file in `WindowLayouts`. |
| Visual Studio started again | The layout's windows where they were; 4 configurations, the fourth unreadable. |
| **Dabbler: Layout** with step 1 only (every failure said) | *Dabbler: Layout did not finish (The 'Dabbler: before the layout, over Design' window configuration does not exist).* -- a message, but the same at every use. |
| **Dabbler: Layout**, this session's build | *Your windows from before the Dabbler layout could not be put back: Visual Studio has lost their record, usually because it ended while the layout was applied. Dabbler has forgotten the record and left your windows as they are; use Dabbler: Layout again to apply the layout afresh.* No window moved; 3 configurations, all readable. |
| **Dabbler: Layout** again | No message; the layout applied and a new record listed. |
| **Dabbler: Layout** again | No message; the record put back and deleted; 3 configurations. |

The message for a record Dabbler cannot forget (still listed after
recording over every name it may have) was not met: every lost record
seen had the active configuration's name.

For a person, on a Visual Studio that is not your everyday one (an
instance started with `/rootsuffix`, or a machine where losing your
window arrangement does not matter):

1. Press **Ctrl+Shift+Alt+L**. **Expect** the Dabbler layout.
2. End Visual Studio from Task Manager (**End task** on *Microsoft
   Visual Studio*), and start it again on the same solution.
3. Press **Ctrl+Shift+Alt+L**. **Expect** a Dabbler message saying your
   windows from before the layout could not be put back and the record is
   forgotten, and no window moved.
4. Press **Ctrl+Shift+Alt+L** again. **Expect** no message and the
   layout applied; once more, and your windows from step 3 come back.

Send back the message text at step 3, and what step 4 showed.

### The VS Code arrangement, tried on 2026-12-09

Session 397 gave the Work Explorer and the Dabbler Terminal new window
identities and registered them in new places: the Work Explorer linked
below the Configuration window, and the Terminal linked to the right of
the document well. Its build was installed into the same `DabblerProbe`
instance, on Visual Studio Community 2026 18.12 and a 1920 by 1080
display, with the `C:\temp\s390-contoso` clone opened as its solution
(`src\ContosoUniversity.sln`). It was driven through the DTE, and the
Work Explorer's row menu through UI Automation. That profile had placed
both windows' earlier identities: the Work Explorer in the Solution
Explorer's group, and the Terminal under it. It had Configuration on the
left edge, and Chat, Solution Explorer and Git Changes in one group on the
right.

| Move | What Visual Studio showed (left, top, width, height in pixels) |
| --- | --- |
| Visual Studio started | Configuration on the left edge (7, 90, 192 by 713), Output along the bottom, the right-hand group (346 by 888). No window of the old identities, and none listed by the DTE. |
| **Dabbler: Layout** | Configuration at the top of the left edge (192 by 338), showing every row: Authoring AI, Reviewing AI, API Keys. The Work Explorer below it in the same column (7, 459, 192 by 314), showing the repository's row and, expanded, In Progress, Not Started and Complete. The Dabbler Terminal right of the editor (1361, 90, 198 by 713), showing *terminal-opened* and SESSION 006. The editor between them (1146 wide). A record, *Dabbler: before the layout, over Design*. |
| **Continue Session** on session 006's row | An engine tab, *Claude Code*, in the editor between the two columns, with a real `claude` at its folder-trust question, left unanswered: the four windows in view together. |
| **Dabbler: Layout** again | The recorded arrangement, to the pixel: Configuration back to 192 by 713. The Work Explorer and the Terminal gone, since neither was showing before. The engine's tab still open, its `claude` still running. The record deleted. |
| **View > Other Windows** | Dabbler Work Explorer, Dabbler Terminal and Dabbler Configuration, once each: nothing from the old identities. |
| *Apply the Dabbler layout when a session starts* **True**; the engine's tab closed; **Continue Session** | The tab back, attached to the same engine, and **no layout**: Continue Session on a session whose engine is running brings its tab back and starts nothing, so it is not a start. This was so before this session. The guide now says it, and the walk below no longer expects otherwise. |
| **Dabbler: End Engine**, then **Continue Session** | A new engine in the tab, and the layout applied, as from the command: Configuration over the Work Explorer on the left, the Terminal right of the editor, a record listed. |
| **Dabbler: Layout** | The arrangement from before that start: the Work Explorer still below Configuration, since it was showing then; the Terminal gone; the engine's tab open; the record deleted. |

**Where the Terminal could not go.** The operator asked for the Terminal
alone down the right edge, from top to bottom. Registration offers it
the right of the document well, and that is where it went: as tall as
the editor (713 pixels), between the editor and Visual Studio's own
right-hand group, with Output running beneath it. The outer edge, or
the full height of the window, would mean linking it to some other
window, such as the Solution Explorer. That would put the Solution
Explorer between the editor and the Terminal, and would follow the
Solution Explorer wherever a developer keeps it. **The right of the
document well was kept**: it is beside the engine's tab in every
arrangement. A developer who wants the Terminal at the outer edge drags
it there once, and Visual Studio keeps it there.

The engine was ended at the last step by the walk's own keystroke (an
Escape sent to close a menu reached the engine's folder-trust question),
not by the layout.

### The walk, for a person

On a solution with Dabbler set up and a session that can be started,
with the extension installed from section 1's build:

1. Note where your windows are. **Tools > Options > Dabbler > Engine**:
   *Open engines in* says **Visual Studio**, and *Apply the Dabbler
   layout when a session starts* is **False**.
2. **Start Session** on the session's row. **Expect** an Engine tab in
   the editor area, in front, and no other window moved or shown: the
   Dabbler Terminal is not brought up.
3. Press **Ctrl+Shift+Alt+L**. **Expect** **Dabbler Configuration** at
   the top of the left edge, showing this repository's engine, vehicle
   and models without a click; the **Work Explorer** below it in the same
   column, showing its rows; the engine's tab in the editor, in front;
   and the **Dabbler Terminal** right of the editor, as tall as it is.
   Expect this even where an earlier version put the Work Explorer
   beside the Solution Explorer and the Terminal under it, since this
   version's windows are new to Visual Studio.
4. Start your own project under the debugger (**F5**), let it run a
   moment, and stop it (**Shift+F5**). **Expect** Visual Studio's
   debugging arrangement while it runs, and the Dabbler layout back when
   it stops, with nothing from Dabbler on either.
5. Press the Work Explorer toolbar's layout button. **Expect** your
   windows as they were at step 1 -- Dabbler Configuration gone if it
   was not showing then -- the engine's tab still open, and the engine
   still working in it.
6. Turn *Apply the Dabbler layout when a session starts* to **True**,
   close the engine's tab, and **Continue Session** on the row. **Expect**
   the tab back, attached to the same engine, and nothing else moved: it
   is not a start. Then **Tools > Dabbler: End Engine**, and **Continue
   Session** again. **Expect** a new engine in the tab and the layout
   applied. Press **Ctrl+Shift+Alt+L** to put your windows back.
7. Turn the option back to **False**.

Send back what each step showed where it differs from **Expect**, and a
screenshot after steps 3 and 5.

## 11. The walk: a new repository, from Set Up to a closed skeleton

Walked on 2026-12-09 by session 391. Issue 15 was the first report from a
new repository in Visual Studio, and it found four defects in one session;
section 7 had walked an existing solution under the maintenance posture,
and nobody had opened an empty repository in Visual Studio, set it up and
run its first sessions. The reporter's setup was the yardstick: a new
repository holding one empty `.slnx`, the GitHub Copilot CLI as the
engine, `claude-sonnet-5.5` as the author.

### 11.1 The machine and the repository as found

| What | This machine |
| --- | --- |
| Windows | Windows 11 Pro 10.0.26300 |
| Visual Studio | Visual Studio Community 2026 18.12 (`18.12.12405.243`), the isolated `DabblerProbe` instance of sections 9 and 10 (`/rootsuffix DabblerProbe`), so the developer's own profile was never touched |
| The extension | built from this tree at `1d21f4ff` by section 1 (router 3.42.3, with session 388's and 390's changes), installed with `VSIXInstaller.exe /quiet /rootSuffix:DabblerProbe`, then `devenv /rootsuffix DabblerProbe /updateconfiguration` |
| Node | 25.8.1 |
| git | 2.51.0.windows.2 |
| The engine | GitHub Copilot CLI 1.0.123, installed by winget (`...\WinGet\Links\copilot.EXE`), logged in |
| The repository | `C:\temp\s391-greenfield`, new: `git init -b main`, one file `Hl7Files.slnx` holding `<Solution />` as the reporter's did, committed as `Empty solution` and pushed to a bare repository beside it standing in for GitHub |

Visual Studio was started as section 7 starts it: with the environment
Explorer gives a new program, and VS Code's folders off PATH. It was
driven through its DTE and UI Automation, as sections 9 and 10 were.

**Opening the solution.** `Hl7Files.slnx` opened with no prompt. The Work
Explorer said *"This repository is not set up for Dabbler yet. Setting it
up installs nothing: it writes the guidance files, the ignore rule and
the first two sessions, and commits them."* with **Set Up Dabbler in This
Solution**. The probe profile also restored a *Dabbler Engine* tab left
open by session 390's walk: an empty tab, drawing nothing and saying
nothing, with no engine behind it (finding 1, section 11.4).

**Set Up.** One click, and within a few seconds a dialog: *"Dabbler is
set up in this solution, and committed. Session 1 authors the project
plan and will ask you what the project is; session 2 breaks it into
numbered sessions."* with **Start Session 1** and **Later**. The commit,
`Set up Dabbler`, carried five files: `.gitignore`, `AGENTS.md`,
`CLAUDE.md`, `dabbler.yaml` and `docs/sessions/session-plan.md`.

- `dabbler.yaml` read **`posture: greenfield`** and declared **no test
  suite**, saying why: nothing in the repository says how its tests run.
  Issue 15's empty solution read as code is fixed (session 388).
- `.gitignore` carried `.dabbler/` and **`.vs/`** (session 388).
- The Dabbler Session pane of the Output window held set-up's own
  account: the managed sections, the ignore rules, the round refspecs on
  `origin`, the commit guard installed in `.git\hooks\pre-commit`, the
  posture, no packaging, and *"now choose Start Session on this
  repository's row in the Work Explorer"*.
- **Set Up committed and did not push.** The status bar read one commit
  outgoing, and `origin` stayed at `Empty solution`.
- The Work Explorer turned to *"s391-greenfield · 2 planned · nothing has
  run here yet"*.

**Later** was pressed, to choose the engine first.

**The Configuration window**, opened from **View > Other Windows**, came
up on the left edge, the whole height, as session 390 placed it. Its
heading read *"claude-code · api"*, then three paragraphs (what the
window is, the catalog's age and place, what **Update the Catalog**
costs) and the button, and below them the rows, every one this machine's
default:

| Row | What it said |
| --- | --- |
| Authoring AI | `claude-code · claude-opus-5-5` |
| Vehicle | `claude-code · machine default` |
| Authoring Model | `claude-opus-5-5 (anthropic) · machine default` |
| Mechanic Model | `claude-fable-5-1` |
| Mechanic | `unattended` |
| Reviewing AI | `api · gpt-6.1-terra` |
| Vehicle | `api · machine default` |
| Primary Model | `gpt-6.1-terra (openai) · machine default` |
| Auxiliary Model | `gemini-4-argon (google) · machine default` |
| API Keys | `3 of 3 available`, each key's variable named as set |

At 192 pixels wide each row's value is cut at the right edge, as session
390 recorded; the paragraphs above the rows take the top half of the
window.

**Dabbler Layout** with every Dabbler window already showing moved
nothing on the screen and made its record, *Dabbler: before the layout,
over Design*. Pressed again, it deleted the record and moved nothing:
`Design`, `Debug` and `NoToolWin` again, `Design` active.

### 11.2 Session 1 and session 2

**Choosing the engine and the model.** Right-clicking the Authoring AI's
**Vehicle** row offered **Set the Authoring Vehicle** and **Keep as
Machine Default**. The first asked *"Which engine runs the next
session?"* over two choices, `claude-code` and `copilot`, each with the
program it found. Picking `copilot` wrote `"dabbler.engine": "copilot"`
into `.vscode/settings.json`, committed it as `Configure engine` and
pushed it, Set Up's commit with it; the row turned to *"copilot · this
repository"*.

- **The Authoring Model row then read `claude-opus-5-5 () · machine
  default`**: the machine's default is spelled as the Anthropic API
  spells it, the Copilot seat lists no such id, and the provider came out
  as empty brackets (finding 4).
- **Set the Authoring Model** listed the seat's own catalog, 26 models,
  `claude-sonnet-5.5` first, each with its vendor and price category, and
  said the list is a suggestion the CLI validates. Picking
  `claude-sonnet-5.5` committed and pushed `Configure authoringModel`;
  the rows read *"copilot · claude-sonnet-5.5"* and *"claude-sonnet-5.5
  (anthropic) · this repository"*.
- **Both pickers' items read as `System.Windows.Controls.ListBoxItem`**
  to UI Automation, so a screen reader says the class name for every
  choice, as section 7 found for the tree rows (finding 5).
- The **Mechanic Model** row stayed `claude-fable-5-1`, also an API
  spelling, with no layer named.

**Session 1.** **Start Session** on the repository's row asked nothing
(the tree was clean) and opened the engine in the empty *Dabbler Engine*
tab the profile had restored, now titled *GitHub Copilot*. The launch,
from the Dabbler Commands pane:

```text
copilot --model claude-sonnet-5.5 -i "Run `dabbler session next --sessions-dir docs/sessions` once. ..."
env: DABBLER_ENGINE_TERMINAL=1
```

What a person then had to answer, in the engine's tab, in order:

| What Copilot asked | What was answered |
| --- | --- |
| *"Confirm folder trust ... Do you trust the files in this folder?"* | **Yes** (the Copilot CLI's own question, as section 7 met Claude Code's) |
| *"Get next session instruction: `dabbler session next --sessions-dir docs/sessions` -- Do you want to run this command?"* | **Yes, and don't ask again for `dabbler` in this repo** |
| Every read the engine made with PowerShell, such as `Get-ChildItem -Recurse ... ; Get-Content Hl7Files.slnx`, each with *"This PowerShell construct requires full-script review; command-level approvals are unavailable."* | **Yes**, each time |
| *"Copilot needs information. There's no brief (docs/planning/brief.md is missing) and Hl7Files.slnx is empty. Please describe the solution: purpose, users, what it must do, out of scope, success criteria, and any existing plan/notes."*, with a second tab, **Production split**, filled in with *"Application tier calls an API tier; only the API tier talks to the database."* | The brief, in one paragraph; the default cleared (**Esc**) and replaced with *"One process only: a console tool that calls a class library ... No database, no API tier, no service."*; **Tab** between the two and **Enter** to send |
| *"Create file ... plan-s1.json ... Do you want to create ...?"* | **Yes, and don't ask again for file operations in this repo** |

**Nothing in Dabbler told the engine it could run Dabbler's own commands
without asking**, so the first instruction waited on a person before the
framework had said anything, and would have waited unseen in a tab
behind another window (finding 2). Claude Code's launch carries no such
grant either; it runs under the auto mode a developer sets for it.

The engine ran the plan's answer command before it had written the
answer file -- *Shell "Submit work plan" exited (code 2)* -- then wrote
the file and ran it again. That is the engine's own order of work, and
the framework's refusal said what was missing.

From the session's own record: registered at 11:18:45, the plan
accepted at 11:25:44 (seven minutes, nearly all of them the brief and the
approvals above), two steps -- the brief, `docs/planning/brief.md`, and
the solution plan, `docs/planning/solution-plan.md` -- each accepted at
its first report, verification **VERIFIED** in round 1 by
`gpt-6.1-terra`, landed as `62c76ef` at 11:26:37 and closed by 11:26:40,
transcript `e683744`. No refusal, no stop. The plan read the empty
solution as having nothing to restructure and named three projects:
`Hl7Files.Core`, `Hl7Files.Cli` and `Hl7Files.Tests`.

**What Visual Studio showed meanwhile.** The Work Explorer followed the
session throughout (*"Session 001 is in flight -- waiting"*, then
*Verification*, then **Complete**). Three things did not happen:

- **The Dabbler Terminal stayed empty** for the whole session.
- **No bar across the editor said the session had closed.**
- **The engine did not end, and its tab did not close**: `copilot` was
  still running in it after the close, where the guide says *"When the
  session closes, its engine ends and its tab closes."*

All three have one cause (finding 3). The Terminal window and the
watcher that raises the editor's bars and ends a session's engine each
start `dabbler terminal --follow --json` in the repository when the
solution opens. Here that was **before Set Up**, and the router then
exited at once, code 2, with *"terminal: not inside a git repository"*:
it asked git for the root of `docs/sessions`, a folder that did not yet
exist. Nothing starts either follower again until the solution is opened
again. Reproduced outside Visual Studio in a second new repository with
nothing but an empty `.slnx`.

**Session 2.** **Start Session** on session 2's row opened a **second**
*GitHub Copilot* tab beside the first, whose engine was still running.
Copilot asked to trust the folder again (the first answer had been the
plain **Yes**; this time **Yes, and remember this folder**). The rule for
`dabbler` held: `session next` ran without asking. One PowerShell read
asked once more; the files were written without asking.

From its record: registered at 11:29:07, the plan accepted at 11:30:15,
two steps -- a challenge of the plan's cuts added to the solution plan,
and sessions 3 to 8 appended to `session-plan.md` -- verification
**VERIFIED** in round 1, landed as `338c32f` and closed by 11:31:45,
transcript `082a861`: 2 minutes 38 seconds, no refusal, no stop. Again
the Terminal stayed empty, no bar came, and the engine ran on in its tab.
The Work Explorer read *"2/8"*, six sessions **Not Started**.

The sessions it planned: 3 *Adopt the solution* (the three projects, an
architecture test, and the suite declared as `dotnet test
--blame-hang-timeout 5m`, `expensive: true`, `covers: ["."]` -- the
shape issue 15's first attempt was refused for lacking), 4 the parser,
5 the console tool, 6 packaging, 7 a README, and 8 *Release 0.1.0
(release: 0.1.0)*, its version proposed for the person to approve.

Issue 15's own defect did not come back: nothing in either session asked
for a test suite, and nothing refused for the lack of one.

### 11.3 The skeleton session, a commit and a stop

The solution was closed and opened again before session 3, so the two
followers of finding 3 started in a repository that had `docs/sessions`.
From then on the Dabbler Terminal followed every move, and the editor
showed each bar.

**Start Session** on session 3's row at 11:34:07 opened the engine in a
new *GitHub Copilot* tab. Its host was started with `--session 3`. The
plan was accepted at 11:34:25 with three steps: `add-projects`,
`architecture-tests` and `declare-suite`.

**Visual Studio and the engine's files.** The engine wrote the three
projects into `Hl7Files.slnx` before it created them. Visual Studio said
*"The solution 'Hl7Files' has been modified outside the environment"*
and offered **Reload** and **Ignore**. **Reload** loaded a solution
whose projects did not yet exist: *"One or more projects in the solution
were not loaded correctly"*, and an Output pane full of *"The project
file could not be loaded"*. The projects appeared once the engine had
written them and the solution was reloaded again (finding 7). Nothing in
Dabbler caused this, and nothing in Dabbler can prevent it. A person who
answers **Ignore** until the step is accepted avoids it.

**A commit from Git Changes, mid-step.** At 11:35:06, with
`add-projects` still open, a note of the person's own (`NOTES.md`) was
committed with **Commit All** in Git Changes as *"Add notes about the
sample feeds"*. Nothing refused it. The commit took:

- the person's `NOTES.md`;
- the engine's unfinished `Hl7Files.slnx`;
- the router's own state files: `sessions.json`, `activity-log.json` and
  `project-work-plan.md`.

The pre-commit hook Set Up installs runs `dabbler verify step
guard-commit`. That reads `step-execution.jsonl`, a file the session
driver never writes, so it found no open step and exited 0. Run by hand
with `add-projects` open, it exited 0 again. **The commit guard guards
nothing under the driver** (finding 6).

The framework took it calmly. `add-projects` was accepted at its first
report, at 11:37:23, on its own check (`dotnet build Hl7Files.slnx`).
The other two steps were accepted by 11:38:35. The engine asked once to
run `dotnet test`, and was answered **Yes, and don't ask again for
`dotnet test` in this repo**.

**Stop Session.** At 11:38:39, four seconds into verification, **Stop
Session** on session 3's row asked *"Why stop session 003? The reason is
recorded on the stop."* It ran:

```text
dabbler session interrupt --sessions-dir ...\docs\sessions --session-number 3 --stop --reason "Walk: trying Stop Session mid-step"
```

The verification job ended, and the record says `mechanic-not-called`,
*"a person asked the session to stop"*. What Visual Studio showed:

- **A bar across the editor**: *"Dabbler: session 003 is paused
  (interrupted) — Walk: trying Stop Session mid-step the engine or you
  act(s) next."* The reason runs into the sentence after it with no stop
  between them.
- **A notice on the Work Explorer**: *"interrupt: stop requested for
  session 003 ... the session stays in flight, and `session drive`
  re-runs it."* A person in Visual Studio has no `session drive`.
- **The engine said, in its tab,** that the session was paused by a
  person, that it had not restarted it *"since a stop isn't mine to
  override"*, and that `dabbler session next` continues it.
- **Session 3's row lost Continue Session.** At the stop it offered
  Cancel, Rollback, Consult, Stop Session, Open a Mechanic, **Check this
  stop** and **Report this stop to Dabbler**.

**Open a Mechanic** opened a third tab, *Mechanic — GitHub Copilot —
s391-greenfield*:

```text
copilot --model claude-fable-5-1 -i "Run `dabbler consult --sessions-dir docs/sessions --mechanic` and do what the brief it prints says."
```

Copilot answered at once: *"Execution failed: Model "claude-fable-5-1"
is not available."* The Mechanic Model row's value is the Anthropic
API's spelling, which the seat does not list. The seat spells it
`claude-fable-5.1`. Nothing checked it against the seat before the
launch (finding 8). A person had to type `/model claude-fable-5.1` in
the tab and paste the opening instruction again.

The Mechanic then read the status, `run.json`, the outstanding
instruction and git. It said, correctly: *"Nothing is broken"*, the stop
was a person's, and the author's `dabbler session next` resumes it at
verify. It changed no file, and asked whether to write a diagnosis-only
entry in `mechanic-log.md`. It was told not to. The seat reported 78.88
AI credits for the Mechanic's tab, three times the author's 24.6 to that
point.

**Resuming.** Session 3's row had no Continue Session. The repository's
row offered **Start Session**, and a person looking for a way on takes
it. At 11:42:10 it opened a **fourth** tab, *GitHub Copilot*, whose host
had **no** `--session`. The run resumed at verify, *"progress-resumed
past=interrupted"*.

That Start Session also registered session 3 again. Registering writes
the session's start commit as the HEAD it finds, so the anchor moved
from `082a861` (session 2's transcript) to `b0a9eb1`, the person's
commit (finding 9). The review diff is taken from that anchor. It
therefore no longer carried the engine's `Hl7Files.slnx` edit, which had
gone into the person's commit.

- **Round 1** (`gpt-6.1-terra`, 11:43:14) found **ISSUES_FOUND**. Its
  one Major: *"The projects were not added to the solution ... neither
  the status nor the complete diff shows it changed."* That is true of
  the diff it was given, and false of the tree. It also had two nits.
- **The engine disputed the Major** on the grounds that
  `Hl7Files.slnx` lists all three projects. It fixed both nits: the
  architecture test now reads the solution's projects, and the stale
  *"No suite is declared"* comment is gone from `dabbler.yaml`. Each of
  its PowerShell reads asked for approval again.
- **Round 2** (11:49) found **VERIFIED**, and *"WITHDRAW[s] Round 1's
  disputed missing-project finding"*. One round was spent on the moved
  anchor.

The run of record ran the declared suite whole (*"dotnet declares no
select"*) and passed. The session landed as `b2f507c` at 11:49:17,
closed as `f547857` at 11:49:19, and the transcript is `5a3c0a4`. The
close pushed `main`, the person's commit with it, which Set Up's commit
had not been until the first Configure. From the first registration to
the close took 15 minutes 12 seconds, about four of them stopped.

**At the close:**

- The bar *"Dabbler: session 003 is closed."* came, with **Show in Work
  Explorer**.
- The Dabbler Terminal printed the close, ending *"next is session 004
  -- 5 of 8 left to run"*.
- The Work Explorer read *"3/8"*.
- **The engine started with `--session 3` ended and its tab closed**, as
  the guide says it should. Finding 3 alone had stopped this in sessions
  1 and 2.
- **The engine Start Session resumed it with**, which had no session,
  ran on in its tab, as did the Mechanic's (finding 10).

**Once, unexplained.** At 11:36:15 the Dabbler Commands pane showed
*"The router printed something that is not a configuration document:
Unterminated string ... choices[88].value, line 1, position 163518"*.
The Configuration window started its follower again on its own, and the
window was right afterwards. The cause was not found and is not guessed
at here.

### 11.4 What this walk found

Three sessions ran from an empty `.slnx` to a closed skeleton with a
declared suite. That is the path issue 15's reporter could not finish,
and its defect did not come back. Two of the findings below were asked
for by the operator while the walk ran, not met by it: 11 and 12.

| # | Finding | Outcome |
| --- | --- | --- |
| 1 | The *Dabbler Engine* tab Visual Studio restores from a saved layout is empty, and says nothing about why or what fills it. | **To plan**: *A restored engine tab says what it is waiting for*. |
| 2 | Copilot was opened with no grant for `dabbler`, so a session's first instruction waited on a person before the framework had said anything. | **Fixed here**: `packages/router/src/engines.ts` gives Copilot `--allow-tool shell(dabbler:*)`, for every purpose. Tested in `packages/router/test/engines.test.ts` and the extension's `commandFlows.test.ts`. |
| 3 | `dabbler terminal --follow` exited at once, code 2, in a repository Set Up had not yet written. So in sessions 1 and 2 the Terminal stayed empty, no close bar came, and the engine did not end at the close. | **Fixed here**: `packages/router/src/cli/terminal.ts` takes the repository from the sessions root it derived, and that root need not exist yet. Tested in `packages/router/test/terminal.test.ts`, which fails without the fix. A follow built from this tree stayed up in a repository with no `docs/sessions`. |
| 4 | The Authoring Model row read `claude-opus-5-5 () · machine default`: an API spelling of a model on a Copilot vehicle, and an empty provider. | **Fixed in session 401**: the row says the model is not listed by copilot, with no `()`. See section 15.2. |
| 5 | The pickers' items read as `System.Windows.Controls.ListBoxItem` to UI Automation, as the tree rows did in section 7. | **To plan**: *The Visual Studio windows name their items for a screen reader*. |
| 6 | The pre-commit guard reads `step-execution.jsonl`, which the session driver never writes. So a **Commit All** in Git Changes mid-step committed the engine's unfinished work and the router's own state files, and nothing refused it. | **To plan**: *The commit guard reads the driver's record*. A router rule, and the guard's v1 incident decides what it must refuse. |
| 7 | **Reload** after the engine had written projects into the `.slnx`, but before it created them, gave *"One or more projects ... not loaded correctly"*. | **Not Dabbler's.** `docs/guide/visual-studio.md` corrected: it said SDK-style projects raise no File Modification Detected, and it now says what to answer for a solution file. |
| 8 | **Open a Mechanic** launched `copilot --model claude-fable-5-1`, and the seat refused it: *"Model ... is not available"*. The Mechanic Model row carries the API's spelling. | **Fixed in session 401**: the row says the model is not listed, and `session launch` refuses it before a tab opens. See section 15.2. |
| 9 | At a stop, the session's row had no **Continue Session**, so the person used **Start Session** on the repository's row. That registered the session again and moved its start commit onto the person's own commit. Round 1 then never saw the engine's `.slnx` edit and raised a false Major, which cost a round. The stop's notice names `session drive`, which Visual Studio has no way to run. | **To plan**: *A stopped session continues from its own row, and keeps its anchor*. |
| 10 | The engine that Start Session opened at 9 had no `--session`, and ran on after the close, as did the Mechanic's. A second engine for one session is what the guide says never happens. | **To plan** with 9. |
| 11 | The Configuration window stood several paragraphs of text above its rows, which VS Code's panel does not do. | **Fixed here**: `ConfigurationTree.cs` puts only the root's one line in `Header`, and the paragraphs in a new `HeaderTooltip`, which `ConfigurationControl.xaml` shows on hover. Tested in `ConfigurationTreeTests.cs`. |
| 12 | The operator would rather have Configuration as a tab beside the Work Explorer than on the left edge. | **For the operator**: it reverses session 390's placement, so it goes to the operator to decide before it is planned, and fits session 396, which already reworks Dabbler Layout. |
| 13 | The Configuration window's follower once read a document cut off at 163,518 characters, and started again. | **Fixed in session 401**: a follower killed mid-document handed on the front of that document. See section 15.1. |

**Smaller things, for the sessions above to take in passing:**

- Set Up commits but does not push. The first Configure pushes both.
- The paused bar runs the stop's reason into *"the engine or you act(s)
  next"* with nothing between them.
- The Mechanic's tab cost 78.88 AI credits to say that nothing was
  broken.

Nothing here is planned yet. The sessions named in this table are
proposals, for the operator to approve when the plan is amended.

### 11.5 The walk again, on 3.43.1's tree

Walked on 2026-12-09 by session 403, after sessions 399 to 402 took
findings 1 to 10. It was the same walk on a second new repository, with
the same engine and author.

| What | This machine |
| --- | --- |
| Visual Studio | Community 2026 18.12 (`18.12.12405.243`), the `DabblerProbe` instance, as in 11.1 |
| The extension | Built from this tree at `06005e43` (router 3.43.0, carrying sessions 399 to 402), installed with `VSIXInstaller.exe /quiet /rootSuffix:DabblerProbe` after the old one was uninstalled, then `/updateconfiguration` |
| Node, git | 25.8.1, 2.51.0.windows.2 |
| The engine | GitHub Copilot CLI 1.0.124, `claude-sonnet-5.5` |
| The repository | `C:\temp\s403-greenfield`, new: one `Hl7Files.slnx` holding `<Solution />`, committed as `Empty solution` and pushed to a bare `C:\temp\s403-greenfield-origin.git` |

Visual Studio was started as in 11.1: with the environment Explorer gives
a new program, and VS Code's folders off PATH. One difference was the
operator's choice for this walk. `COPILOT_ALLOW_ALL=1` was set in Visual
Studio's environment, so the engines it opened ran their tools without
asking. 11.2 has already recorded what Copilot asks a person to approve,
and this walk is about what Dabbler does. Copilot still asks whether to
trust a folder. That question was answered **Yes** for session 1, and
**Yes, and remember this folder** for session 2.

**Opening and Set Up.** The solution opened with no Dabbler Engine tab.
The editor was empty. The Configuration window's heading was one line,
*"claude-code · api"*, with **Update the Catalog** under it. **Set Up
Dabbler in This Solution** gave the dialog of 11.1 within a few seconds,
with **Start Session 1** and **Later**. Its commit, `Set up Dabbler`,
carried the same five files, `posture: greenfield`, no suite, and
`.dabbler/` and `.vs/` ignored. **The commit was on `origin` at once.**
The router's follower, `dabbler terminal --follow --json`, which Visual
Studio had started before Set Up, was still running afterwards.

**Choosing the engine and the model.** **Set the Authoring Vehicle** on
the Vehicle row offered *"claude-code, claude"* and *"copilot,
copilot"*. That is how UI Automation names them now, by label and
description. Picking copilot committed and pushed `Configure engine`.
The rows then read:

| Row | What it said |
| --- | --- |
| Authoring Model | `claude-opus-5-5 · machine default — not listed by copilot ⚠` |
| Mechanic Model | `claude-fable-5-1 · machine default — not listed by copilot ⚠` |

**Set the Authoring Model** offered the seat's list, *"claude-sonnet-5.5,
anthropic · medium price"* first. Picking it committed and pushed
`Configure authoringModel`. The Mechanic Model was left on its API
spelling on purpose, to try **Open a Mechanic** on it later.

**Session 1.** **Start Session** on the repository's row asked nothing.
It opened one *GitHub Copilot* tab. Its host ran with `--session 1
--router …\router\dabbler.cjs`, and Copilot with `--allow-tool
shell(dabbler:*)`. After folder trust, `dabbler session next` ran without
a question. The engine asked for the brief, with a second tab,
**Production split**, that offers equal answers: *"Application calls an
API tier which alone reaches the database"*, *"Application reaches the
database itself"*, *"No database"*, *"Whatever an existing system
already does"* and *"Other"*. The brief went in as one paragraph, and
**No database** was chosen.

> **Changed in 3.44.0 (2026-12-13).** Session 1 no longer asks how
> production is split. It asks, in one message, what the repository and
> the brief do not already answer -- the purpose, the general direction,
> the major constraints and the main guidance -- and takes the answer in
> any form. A walk on 3.44.0 or later sees no **Production split** tab; a
> person who needs the API tier says so as a constraint.

The engine then **wrote `docs/planning/brief.md` before it answered the
plan**. The framework refused the declaration (a `tree` stop, at
17:49:38): *"You can't start a session while there are new or changed
files that haven't been committed: docs/planning/brief.md ... a plan is
answered before any file changes"*. A bar across the editor said
*"session 001 is paused (tree) — ... You act next."*, and the Dabbler
Terminal showed the stop and its ways on.

- **The framework called its unattended Mechanic in on this stop, on
  `claude-fable-5-1`.** Copilot refused the model in one second. Its
  transcript, `mechanic-1.log`, reads *"Execution failed: Model
  "claude-fable-5-1" is not available."* The attempt is recorded as
  `failed`, and its memo says the Mechanic made no change and wrote no
  memo. The row had warned about this model, and **Open a Mechanic**
  refuses it (see below), but the framework's own call went ahead with
  it. This is finding 14 (section 11.6).
- The engine committed the brief itself (`Add solution brief`), and
  answered the plan again eight seconds after the stop. The framework
  took the answer and went on.

From there it ran straight through. Session 1 had one step,
`write-solution-plan`. Verification found **VERIFIED** in round 1. It
landed as `f39a44e` at 17:50:24, closed at 17:50:27, and its transcript
is `0b45a55`. **At the close** the bar *"Dabbler: session 001 is
closed."* came, with **Show in Work Explorer**. The Dabbler Terminal
followed the close to *"next is session 002"*. The engine ended and its
tab closed. Findings 2 and 3 did not come back.

**Session 2.** **Start Session** on session 2's row opened one new tab,
with a host for `--session 2`. Registered at 17:50:55, landed as
`8380932` at 17:52:25, closed, transcript `9a139d3`: about 90 seconds.
It planned sessions 3 to 7: 3 *Adopt the solution*, 4 *Packaging*, 5 the
parser and segment validation, 6 the listing, and 7 *Release 1.0.0
(release: 1.0.0)*. Its engine ended and its tab closed at the close.

**Session 3, the skeleton.** It was started from its own row at 17:52:57,
with one tab and a host for `--session 3`. The plan had three steps:
`projects`, `architecture-test` and `declare-suite`.

**A commit from Git Changes, mid-step.** At 17:53:25, with `projects`
open, a note of the person's own (`NOTES.md`) was committed with
**Commit All** as *"Add notes about the sample feeds"*. Git Changes said
*"Commit a6cc9fcb created locally."* Nothing refused it. The commit took
`NOTES.md` and the router's own `sessions.json`, `activity-log.json` and
`project-work-plan.md`. **Finding 6 came back, in Visual Studio only.**
The guard is right: run by hand in the repository with the router
reachable, `dabbler verify step guard-commit` exited 4 with *"commit
refused -- step projects of session 3 is open."* But Set Up's
pre-commit hook calls `dabbler` by name. Visual Studio's PATH has no
`dabbler` on a machine where the extension is the only Dabbler, because
the extension puts its router first on PATH only for its own terminals.
So Git Changes' git ran the hook, the hook got 127 (*router not on
PATH*), and the hook lets that through by design. Section 14's walk had
put a `dabbler` shim first on Visual Studio's PATH, so that walk could
not meet this. This is finding 15 (section 11.6).

**Visual Studio and the engine's files.** The engine then wrote the
projects into `Hl7Files.slnx`, and Visual Studio raised *File
Modification Detected*. It was answered **Ignore**, as the guide says,
and nothing failed to load.

**Stop Session.** At 17:54:18, **Stop Session** on 003's row asked *"Why
stop session 003? The reason is recorded on the stop."*. The reason
given was *walk 403: stopped mid-step*. By then all three steps had been
accepted, and the stop ended the verification job that had just
started.

- The Work Explorer's notice: *"interrupt: stop requested for session 003
  (instruction 4); the driver ends the running invocation and halts --
  the session stays in flight, and Continue Session on its row carries it
  on."* It no longer names `session drive`.
- The bar: *"Dabbler: session 003 is paused (interrupted) — walk 403:
  stopped mid-step. The engine or you act next."*
- The record: `mechanic-not-called`, *"a person asked the session to
  stop"*.
- The engine said it had not resumed, because the stop looked
  deliberate.
- **003's row offered Continue Session**, Cancel, Rollback, Consult,
  Stop Session, **Open a Mechanic**, Check this stop and Report this
  stop to Dabbler.

**Open a Mechanic, on the API spelling.** A warning box, and no tab:
*"launch: refused -- Mechanic Model is set to 'claude-fable-5-1', which
GitHub Copilot does not list. `dabbler configure --mechanic-model <id>`
changes it, and `dabbler configuration options` lists what this machine
may choose. Nothing was opened."*

**Set the Mechanic Model** offered *"same as Authoring Model"* and the
seat's list. Picking `claude-fable-5.1` wrote `.vscode/settings.json`,
and configure said *"left for session 3 to commit when it lands"*. The
row then read `claude-fable-5.1`.

**Open a Mechanic, on the seat's spelling.** A second tab, *Mechanic —
GitHub Copilot — s403-greenfield*, which ran:

```text
copilot --model claude-fable-5.1 --allow-tool shell(dabbler:*) -i "Run `dabbler consult --sessions-dir docs/sessions --mechanic` and do what the brief it prints says."
```

The Mechanic read the status, the
record, the instruction and git. It said, correctly: *"This is an
operator-initiated interruption, not a defect in the work or the
framework. Resume from verify"*. It changed no file and wrote no log
entry. The seat's counter in that tab went from 58.41 to 82.58 AI
credits.

**Continue Session.** Choosing it on 003's row brought the engine's own
tab forward. No engine started, and there was still one engine host for
the session. `startCommit` stayed `9a139d3`, session 2's transcript,
which is before the person's commit. Told to carry on, the engine ran
`session next`, and the run resumed at verify.

- Verification found **VERIFIED in round 1**. The review diff ran from
  the anchor that held, so it carried the engine's `.slnx` edit, and there
  was no false Major (finding 9).
- The run of record ran `dotnet test --blame-hang-timeout 5m` whole
  (*"dotnet declares no select"*) and passed.
- The session landed as `ea3c95b` at 17:59:15, with the Mechanic Model
  setting in it, and closed. Its transcript is `889582e`. From the start
  to the close took 6 minutes 24 seconds, about four of them stopped.

**At the close:** the bar *"session 003 is closed."* came, the Work
Explorer read *"3/7"*, and the author's engine ended and its tab closed.
**The Mechanic's tab ran on after the close**, as in 11.3, because its
host has no `--session`. **Tools > Dabbler: End Engine** ended it, with
*"The engine has exited with code 1. Its row in the Dabbler Work
Explorer starts it again."*

**Also seen:**

- **The Dabbler Terminal stopped following.** At session 1's close it
  showed the newest line. From session 2's start onwards it sat at the
  top of its history, at session 001's first lines, with its scroll
  position at 0, and nobody had scrolled it. Its rows were all there.
  `TerminalControl` stops following when the scroll offset moves while
  the list's height does not, which a person's scroll does. Something
  else moved it here, and the cause was not found (finding 16).
- The bars for sessions 001 and 002 being closed stayed across the editor
  after later sessions started, so three bars stood there at the end.
- Right after the session 1 close, Git Changes listed four added files
  that git had already committed. It caught up later. This is Visual
  Studio's own refresh.

**Against section 11.4's findings:**

| # | Came back? |
| --- | --- |
| 1 | No. No empty engine tab when the solution opened. |
| 2 | No. `dabbler` commands ran without asking. |
| 3 | No. The follower outlived Set Up. The Terminal, the bars and the engine's end all worked in sessions 1 and 2. |
| 4 | No. The model rows say *"not listed by copilot ⚠"*, with no `()`. |
| 5 | No. Picker items are named by their label and description. |
| 6 | **Yes, in Visual Studio.** The guard is never reached from Git Changes, because `dabbler` is not on Visual Studio's PATH (finding 15). |
| 7 | Not Dabbler's. *File Modification Detected* came, and **Ignore** avoided it. |
| 8 | No, for **Open a Mechanic**. **But the framework's unattended Mechanic still launched on the unlisted model** (finding 14). |
| 9 | No. Continue Session was offered, `startCommit` held, and round 1 passed. |
| 10 | Half. One engine per session, each with `--session`, ending at the close. A Mechanic's tab still runs on after the close. |

**Not walked:** a second engine, and Visual Studio 2022 (both non-goals).
Copilot's per-tool approval prompts were not met, because of
`COPILOT_ALLOW_ALL`; 11.2 records them. Sessions 4 to 7 of the walk
repository were left not started.

### 11.6 What the second walk found

Findings 1 to 5 and 9 did not come back, and finding 8 did not come back
for **Open a Mechanic**. Finding 7 is Visual Studio's own, and
**Ignore** avoided it. The new findings are numbered on from section
11.4.

| # | Finding | Outcome |
| --- | --- | --- |
| 14 | The framework's unattended Mechanic was launched on `claude-fable-5-1`, a model the Copilot seat does not list. Copilot refused it in a second, and the record said only that the Mechanic changed nothing and wrote no memo. The Copilot engine shape read no refusal of its model (`refusedModel: () => null`), because an exit code was meant to say it. The driver does not read the exit code there. | **Fixed here**: `packages/router/src/engines.ts` reads the seat's own sentence, *Model "…" is not available*, in `copilotRefusedModel`. The Copilot shape uses it, so the driver's existing refusal path undoes the attempt, and the stop names the model, the setting that chose it and `dabbler configure --mechanic-model`, as it already did for Claude Code. Tested by `copilotRefusedModel` in `packages/router/test/engines.test.ts`. |
| 15 | A **Commit All** in Git Changes mid-step went through, and took the router's state files with it. The guard refuses correctly when it runs, but it never ran. The pre-commit hook calls `dabbler` by name, and Visual Studio's PATH has no `dabbler` where the extension is the only Dabbler. The hook lets *router not on PATH* (127) through by design. Finding 6 is back for Visual Studio users. | **For planning**: *The commit guard runs from Visual Studio's Git Changes*. A commit that lands mid-step is a wrong result. The fix needs the hook to reach a router that is not on PATH, which is a choice between Set Up writing the router's place into the hook and the extension putting its router on the user's PATH. Neither is small enough to take here. |
| 16 | The Dabbler Terminal stopped following from session 2 onwards. It sat at the top of its history, at scroll position 0, though nobody scrolled it. | **For planning**: *The Dabbler Terminal keeps following*. A person has to scroll to the newest line every time. The cause was not found, so nothing is patched here. `TerminalControl` stops following when the scroll offset moves and the list's height does not, and something other than a person moved it. |
| 17 | A Mechanic's tab runs on after the session closes, because its host is started with no `--session`. This is the rest of finding 10. | **Recorded, not planned.** A Mechanic is a person's own conversation, which they may still be reading at the close. **Tools > Dabbler: End Engine** ends it. It waits for a second report. |
| 18 | The bars saying sessions 001 and 002 were closed stayed across the editor while later sessions ran, so three stood there at the end. | **Recorded, not planned.** This is cosmetic, and each bar has its close button. |
| 19 | The engine wrote `docs/planning/brief.md` before it answered the plan, and the framework stopped the session (`tree`). The engine committed the brief and answered again eight seconds later. | **Not Dabbler's.** It was the engine's order of work, the refusal was correct and said what to do, and the engine did that. |
| 20 | Right after a close, Git Changes listed files git had already committed. | **Not Dabbler's.** This is Visual Studio's own refresh, and it caught up. |

## 12. The status pictures in the Work Explorer

### What was seen on 2026-12-09

Before session 395, the Work Explorer drew no status picture anywhere.
The router names each one with its extension (`in-progress.svg`), and
the extension added `.svg` again, so it looked for `in-progress.svg.svg`
and drew nothing. Session 395's build was installed into the
`DabblerProbe` instance from section 10 (Visual Studio Community 2026),
with its rows expanded through UI Automation and the theme changed
through **Tools > Theme**. Two solutions were used:
`C:\temp\s390-contoso` (five sessions complete, session 006 in flight,
007 not started) and a throwaway copy of a repository that has a
cancelled session.

| Theme | What the Work Explorer showed |
| --- | --- |
| Dark | In Progress, a green half-disc in a white ring, on its bucket, on session 006, and on its **Plan** step; Complete, a white-ringed green tick, on its bucket, on sessions 001 to 005, and on the **Register** step; Not Started, an empty white ring, on its bucket, on session 007, and on the **Work**, **Verify**, **Test** and **Close** steps; Cancelled, a grey disc with a white cross, on its bucket and its session. |
| Light, with Visual Studio started in it | The same pictures on the same rows, ringed in dark grey and drawn on the light background. |

**Found on the way, and fixed in this session:** when the theme was
changed from Dark to Light with the tree open, the rows kept the dark
theme's pictures. Their white rings disappeared against the light
background until the tree was drawn again. Each picture is chosen for
the theme when its row is drawn, so the Work Explorer now redraws its
rows when Visual Studio's theme changes. With that build, changing from
Light to Dark with the tree open showed the dark pictures at once, and
every expanded row stayed expanded.

### The walk, for a person

1. With a session in flight, open the Work Explorer and expand the
   bucket, the session and its steps. **Expect** a picture before each
   bucket, each session and each step, matching VS Code's Work Explorer
   on the same repository.
2. **Tools > Theme**, and choose a light theme if you were on a dark one,
   or a dark one if you were on a light one. **Expect** every picture to
   change to the new theme's colours at once, with no row collapsed.

## 13. A stopped session continued

### A stopped session continued, walked on 2026-12-09

Session 399's build ran in the `DabblerProbe` instance from section 10
(Visual Studio Community 2026). The repository was `C:\temp\s399-walk`,
a copy of section 11's walk with its own origin, with sessions 1 to 3
closed. Session 004 was started from its own row, using a Copilot seat
with `claude-sonnet-5.5`. Its recorded start commit was `5a3c0a4`.

| What was done | What was seen |
| --- | --- |
| **Stop Session** on 004's row while the engine wrote the plan, with the reason *walk 399: stopped mid-step* | The Work Explorer said the stop was requested, and that **Continue Session on its row carries it on**. When the engine reported its plan, the run stopped (`interrupted`). The bar across the editor read *"session 004 is paused (interrupted) — walk 399: stopped mid-step. The engine or you act next."* |
| 004's row menu | **Continue Session** was offered, beside Check this stop, Rollback, Cancel and Stop Session. |
| A person's commit (`3f0a403`, a line in `NOTES.md`), then **Continue Session** on 004's row | The engine's one tab came forward. Nothing started. `startCommit` stayed `5a3c0a4`. |
| **Start Session** on the repository's row, with the engine running | The start registered the session again. There was still one engine tab, and one engine record for the repository (`"session":4`). `startCommit` stayed `5a3c0a4`, with HEAD at `3f0a403`. |
| Told the engine to carry on | It ran `session next` and wrote `Hl7Parser.cs`. |
| **Tools > Dabbler: End Engine**, then **Start Session** on the repository's row | One engine opened, in the same tab. Its host ran with `--session 4 --router …\router\dabbler.cjs`, so it follows session 004 to its close. Before this build, an engine opened from the repository's row had no `--session`. `startCommit` stayed `5a3c0a4`. |

**Not walked:** closing the session, and seeing its engine end and its
tab close (walk steps 5 and 6). The engine asks a person to approve each
command it runs, and this walk did not answer for that person. The host
now carries `--session` from either row, and session 377's close-follow
ends it. Session 004 was left in flight in `C:\temp\s399-walk`, waiting
for the engine's folder-trust question.

### The walk, for a person

1. Start a session, and press **Stop Session** on its row while the
   engine works. **Expect** the bar *"session N is paused (interrupted) —
   <your reason>. The engine or you act next."* once the engine reports.
2. Right-click the session's row. **Expect** **Continue Session**.
3. Choose it. **Expect** the engine's tab in front and no second tab.
   Tell the engine to carry on. **Expect** the same `startCommit` for the
   session in `docs/sessions/sessions.json`, even after a commit of your
   own.
4. Let the session close. **Expect** its engine to end and its tab to
   close.

## 14. A commit made mid-step

Section 11.4's finding 6, and its smaller thing that Set Up commits but
does not push. Session 400 fixed both.

### A commit made mid-step, walked on 2026-12-09

The router was built from session 400's tree and put first on PATH
through a `dabbler` shim. That is the name the pre-commit hook calls.
Visual Studio Community 2026 was started in the `DabblerProbe` instance
from section 10, with that PATH, so Git Changes' git ran the hook against
this guard. The repository was `D:\tmp\walk-s400b\repo`, holding an empty
`Walk.slnx` and cloned from an empty bare `remote.git` beside it. The
session in flight was a fixture: session 1 `in-progress` in
`docs/sessions/sessions.json`, and its driver `run.json` and `plan.json`
with two steps, `write-readme` and `write-notes`. Git Changes was driven
through UI Automation: the commit message box, then **Commit All**, then
**Commit Staged** once a failed Commit All had staged the change. Its
answer was read back from the window.

| What was done | What was seen |
| --- | --- |
| Set Up (`dabbler bootstrap`) on the clone, its branch tracking `origin/master` | *"committed 5 file(s) it wrote"*, then *"pushed that commit to origin/master."* `remote.git` held `Set up Dabbler`. |
| **Commit All** in Git Changes, with `write-readme` open | Git Changes showed the guard's words: *"commit refused -- step write-readme of session 1 is open. The framework commits the step's work once the step is accepted. Either: commit after the step is accepted, or Stop Session first, and commit then."* No commit was made. |
| `write-readme` accepted, and **Commit Staged** | Refused again, now naming *step write-notes*. No commit. |
| Both steps accepted, and **Commit Staged** | *"Commit 34f4c3ac created locally."* |
| A new change, `write-notes` open again, with a stop recorded on the run (`interrupted`), and **Commit All** | *"Commit 0e1a07d4 created locally."* |
| The installed 3.42.2 router's guard, run directly with a step open | Exit 0: the commit would have gone through. That is finding 6. |

**A commit with git's error output already closed went through.** In
the first walk, at the command line, `git commit -q -am ... 2>&1 | head
-1` committed with a step open. Git's first line was a line-ending
warning, so `head` had exited before the hook wrote anything. The
guard's write then failed and it exited 1, not its refusal's 4. The
hook went on to explain that exit, and that `echo` to the closed pipe
killed the hook with SIGPIPE (exit 141). Git let the commit through a
hook killed that way. The hook now starts with `trap '' PIPE`, so a
failed write no longer kills it, and it exits 1. Tried again in
`D:\tmp\walk-s400\repo`: the same piped commit was refused, and an
unpiped one still printed the guard's words. Git Changes reads all of
git's output and did not meet this.

### Commit All with only the Visual Studio extension, walked on 2026-12-09

Section 11.6's finding 15. The walk above put a `dabbler` shim first on
the PATH Visual Studio was started with, so the hook always found a
router. A machine whose only Dabbler is the Visual Studio extension has
nothing named `dabbler` on that PATH. The extension put its router first
on PATH only for the terminals and engines it opened, and Git Changes'
git inherits Visual Studio's own PATH. So in session 403's walk the hook
got exit 127, which it lets through by design. **Commit All** with a
step open committed the person's file and the router's own state files.

Session 404 fixed it. When the extension loads, it now puts the folder
of the router it carries first on Visual Studio's own PATH. That folder
already holds the `dabbler` that a hook's shell can find. The hook is
unchanged, and exit 127 still lets a commit through where no Dabbler is
installed at all.

The extension was built from this tree with session 404's change (router
3.43.0), installed in the `DabblerProbe` instance with
`VSIXInstaller.exe /quiet /rootSuffix:DabblerProbe`, then `devenv
/rootsuffix DabblerProbe /updateconfiguration`. Visual Studio Community
2026 18.12 (`18.12.12405.243`) was started as section 11.1 starts it:
with the environment Explorer gives a new program and VS Code's folders
off PATH. Before the walk, no folder on the machine's or the user's PATH
held a `dabbler`, `dabbler.cmd`, `dabbler.exe` or `dabbler.ps1`. Node
25.8.1, git 2.51.0.windows.2. Git Changes was driven through UI
Automation, as above.

| What was done | What was seen |
| --- | --- |
| A throwaway repository, `C:\temp\s404\probe`, whose pre-commit hook only wrote down `command -v dabbler` and its PATH and exited 1. **Commit All** in Git Changes | `dabbler` was the extension's own `...\18.0_61d713b8dabblerprobe\extensions\...\router\dabbler`. Its folder came right after the folders of Visual Studio's own git on the hook's PATH. No commit, as the hook refused. |
| A new repository, `C:\temp\s404\walk\repo`: an empty `Walk.slnx`, pushed to an empty bare `remote.git` beside it. **Set Up Dabbler in This Solution** in the Work Explorer | *"Dabbler is set up in this solution, and committed."* The remote held `Set up Dabbler` at once, and `.git\hooks\pre-commit` was the commit guard. **Later** was pressed. |
| Session 1 given an open step, as the walk above did: `in-progress` in `docs/sessions/sessions.json`, and its driver `run.json` in the work phase with no stop and one step, `write-readme`, not yet accepted. `README.md` written, and **Commit All** | Git Changes showed the guard's words: *"commit refused -- step write-readme of session 1 is open. The framework commits the step's work once the step is accepted. Either: commit after the step is accepted, or Stop Session first, and commit then."* No commit was made. `README.md` and `sessions.json` stayed staged. |
| `write-readme` accepted in `run.json`, and **Commit Staged** | *"Commit bf70521f created locally."* It carried `README.md` and `docs/sessions/sessions.json`. |

### The walk, for a person

1. With the release that carries session 404 installed, start a session
   and wait until the Work Explorer shows one of its steps in flight.
   The Visual Studio extension is enough: nothing else named `dabbler`
   needs to be installed.
2. Change a file, and choose **Commit All** in Git Changes. **Expect**
   Git Changes to show *"commit refused -- step `<step>` of session N is
   open."* and the two ways on, and no commit.
3. Wait until the Work Explorer shows that step done, and choose **Commit
   All** again. **Expect** the same refusal, now naming the next step,
   while one remains. Once the session's last step is done, **Expect**
   the commit to go through.
4. On a new repository with a remote, choose **Set Up Dabbler in This
   Solution**. **Expect** the remote to have the *Set up Dabbler* commit
   at once, before any Configure.

## 15. Models a vehicle does not list

Section 11.4's findings 4, 8 and 13. Session 401 took all three.

### 15.1 The cut document

Finding 13 was a Configuration document cut off at 163,518 characters,
seen once, in the Dabbler Commands pane. **The cause is found, and it
is not the router.** `RouterFollow.cs` reads the router's output a line
at a time. When the router ends, .NET's reader hands on whatever is
left in the pipe as one last line, even with no line end after it.
`Dispose` kills the router. If that happens while the router is writing
a document, the front of that document is handed on as a line. The
Configuration window then fails to read it and says so in the Commands
pane. The window restarts its follower whenever the open solution
changes, so a document caught mid-write was always possible.

| What was tried | What was seen |
| --- | --- |
| One `dabbler view configuration --follow` document for this repository, measured | 441,298 characters on one line. A cut at 163,518 is well inside it. |
| A stand-in router that writes one whole document, then the first 163,518 characters of the next, and waits. It was read and killed the way `RouterFollow` does it: asynchronous line reads, `Kill`, `WaitForExit(5000)`. | Two lines handed on: the whole document, and then the 163,518-character front, which is not JSON. |
| The installed 3.42.2 router, followed for this repository and killed at 100 to 1,400 ms after it started, in steps | Killed before 280 ms: nothing handed on. Killed at 300 ms or later: one whole document. Killed at 280 ms: **a 135,993-character line that is not JSON**. |
| Large lines split by the pipe | Not the cause. Each whole document arrived as one line, whatever its size. |
| The catalog read while it is being rewritten | Not tried. The kill reproduces the symptom on its own, so this candidate was not needed. |

**Fixed here.** `RouterFollow` now hands on nothing after `Dispose`
begins. A document the router never finished is dropped, not shown. The
fault was in the reader, which every follower uses (the Work Explorer,
the Terminal and the notices too), so they all take the fix. Tested by
`Dispose_hands_on_no_part_of_a_document_left_in_the_pipe` in
`RouterFollowTests.cs`. That test fails without the fix and passes with
it. A router that crashes mid-document still has its last line handed
on, and the error that line raises then is a true report.

### 15.2 The walk, on 2026-12-09

The router was built from session 401's tree and run as `node
packages/router/dist/dabbler.cjs`. The repository was a new, empty one
at `D:\tmp\walk-s401\repo`, which names no choice of its own. The
machine's own `preferences.json` was not touched. A copy of it was made
beside the repository with the engine set to `copilot`, and
`DABBLER_PREFERENCES_PATH` pointed at the copy. That copy kept the
machine defaults this machine really has: Authoring Model
`claude-opus-5-5` and Mechanic Model `claude-fable-5-1`, both in the
API's spelling. The model catalog was this machine's real one, so the
seat lists `claude-opus-5.5` and `claude-fable-5.1`.

| What was done | What was seen |
| --- | --- |
| `dabbler view configuration --repo-root` the repository | Authoring Model: *"claude-opus-5-5 · machine default — not listed by copilot ⚠"*. Mechanic Model: *"claude-fable-5-1 · machine default — not listed by copilot ⚠"*, with the tooltip *"A Mechanic will not open on it until you choose another."* Neither row shows `()`. The Mechanic Model row still offers **Set the Mechanic Model**. |
| `session launch --for mechanic --engine copilot --model claude-fable-5-1` | Exit 2: *"launch: refused -- Mechanic Model is set to 'claude-fable-5-1', which GitHub Copilot does not list. `dabbler configure --mechanic-model <id>` changes it, and `dabbler configuration options` lists what this machine may choose. Nothing was opened."* |
| `session launch --for session`, and `--for consult`, with `claude-opus-5-5` | Each exit 2, the same refusal naming the **Authoring Model** row and `--authoring-model`. |
| `session launch --for mechanic --engine copilot --model claude-fable-5.1`, the seat's own spelling | Exit 0, and a launch line: `copilot --model claude-fable-5.1 --allow-tool shell(dabbler:*) -i ...`. |
| `session launch --for session --engine claude-code --model claude-opus-5-5` | Exit 0, and a launch line. Claude Code's list is a suggestion, and the same model in another spelling still counts. |

**What was not walked.** **Open a Mechanic** in Visual Studio was not
pressed. That needs a VSIX built with this router inside it and deployed
to the `DabblerProbe` instance, and the release in session 404 builds
that. What the code does instead: `EngineTab.OpenAsync` runs `session
launch` first. On a refusal, `Router.Run` raises a `RouterFailure`
carrying the router's words. `OpenAsync` shows those words in a warning
box and returns before any Engine tab is made. The VS Code extension
opens engines through its own picker and checks, and is not part of
this session.

### The walk, for a person

1. On a machine whose Copilot seat has been read, choose the Copilot
   engine. Set the Authoring Model to `claude-fable-5-1`, the API's
   spelling, where the seat lists `claude-fable-5.1`.
2. Look at the Configuration window. **Expect** the Authoring Model row to
   read *"claude-fable-5-1 · ... — not listed by copilot ⚠"*, and no row to
   show `()`.
3. On a planned session, choose **Start Session**. **Expect** a message
   that names the Authoring Model, and no Engine tab.
4. Set the Authoring Model to `claude-fable-5.1` on its row, and choose
   **Start Session** again. **Expect** a Copilot tab that starts on that
   model.

## 16. The engine tab and the picker names

Section 11.4's findings 1 and 5. Session 402 took both.

- **The engine tab.** The Dabbler Engine window is now registered as
  transient. Visual Studio leaves a transient window out of every layout
  it saves, so it never restores an engine tab with no engine in it. An
  engine that outlived Visual Studio is still offered back when its
  solution opens.
- **The picker names.** Each item in a Dabbler picker or dialog list is
  now named for UI Automation. The name is the item's label and
  description, and for an item not offered, why. Before, each item's
  content was a panel, so UI Automation named the item by its class,
  `System.Windows.Controls.ListBoxItem`.

### The walk, on 2026-12-09

Session 402's Release VSIX was installed into the `DabblerProbe` instance
from section 10 (Visual Studio Community 2026). The old version was
uninstalled first, then `/updateconfiguration` was run. The solution was
`C:\temp\s402-walk\Probe.sln`, a copy of `C:\temp\s395-cancelled` without
its `.vs` folder. The engine there is Claude Code. Visual Studio was read
and driven through UI Automation. A row's menu was opened with Shift+F10
or a right-click, and a picker's filter box was typed into through its
value pattern.

| What was done | What was seen |
| --- | --- |
| Opened the solution for the first time with this build | A **Dabbler Engine** tab, with no engine in it. This copy has no `.vs` folder, so the tab came from the instance's own window layout, saved by an earlier build before the window was transient. |
| Closed Visual Studio and opened the solution again | No engine tab. |
| **Consult with AI** on the repository's row | A tab, *Consult — Claude Code — s402-walk*, and an engine host for `s402-walk`. |
| Closed Visual Studio with that tab open | The notice *"The session carries on after Visual Studio closes, and its tab is offered when this solution is opened again."* After OK, Visual Studio closed and the engine host kept running. |
| Ended the engine (its host and the processes under it were stopped), then opened the solution again | Tabs: Chat, Solution Explorer, Git Changes. No engine tab, and no Dabbler Engine element anywhere in Visual Studio's automation tree. |
| **Set the Primary Reviewer's Model** on the Reviewing AI row, every item in view read | 17 items, each named by its label, such as *"gpt-5.6-sol, openai · different provider"*. None was named `System.Windows.Controls.ListBoxItem`. |
| `veo` typed into that picker's filter box | Withheld items, each disabled and named with why, such as *"veo-3.1-generate-preview, Not offered: the record says the vendor stopped serving it (last seen unknown, gone since 2026-10-23T09:40:56Z)"*. |
| **Set the Reviewing Vehicle** | *"api, the provider's own endpoint, billed in tokens"*, *"copilot-cli, a Copilot seat, billed in AI credits per token"*, and the withheld *"offline, Not offered: no response directory is named, or the one named does not exist"*. |
| **Compare With Its Start** on session 003's row | Each file named by its path and what happened to it, such as *"modules/app/pom.xml, added"*. |

**Found on the way.** A layout saved by an earlier build still brings
back one empty engine tab, the first time Visual Studio opens with this
build. Visual Studio then saves its layout without the tab, so it does
not come back. This happens once per Visual Studio instance, so it was
not given a fix of its own. The changelog says so.

**Not walked.** An engine that outlived Visual Studio, still running when
the solution opens again, offered back by the bar. The bar is outside
this session, and it opens its tab the same way Consult with AI did
here. The list was read through UI Automation, the same interface
Narrator and Accessibility Insights read. Narrator itself was not run,
because no one was listening.

### The walk, for a person

1. With the release that carries session 402 installed, open a solution
   that has Dabbler set up, and close Visual Studio. Open the solution
   again. **Expect** no Dabbler Engine tab.
2. Choose **Consult with AI** on the repository's row. Close Visual
   Studio with the engine tab open, and choose OK on the notice.
3. End the engine. For example, open the solution, choose **Tools >
   Dabbler: End Engine** on the offered tab, and close Visual Studio
   again. Open the solution once more. **Expect** no empty Dabbler
   Engine tab.
4. Turn on Narrator (Ctrl+Win+Enter). Choose **Set the Primary
   Reviewer's Model** on the Reviewing AI row, and move through the list
   with the arrow keys. **Expect** each model read by its name and
   provider, never "list box item". Type the name of a model the list
   greys out. **Expect** it read with *"Not offered"* and why.

## 17. The Dabbler Terminal keeps following

Section 11.6's finding 16, taken by session 405. In section 11.5's walk the
Terminal showed the newest line at session 1's close. From session 2's
start onwards it sat at scroll position 0, at session 001's first lines,
though nobody had scrolled it. `TerminalControl` stops following when the
scroll offset moves while the list's extent does not, which is meant to
mean that a person scrolled.

### What stopped following, measured on 2026-12-09

**What was run.** The extension was built from this tree at `0e347cfc`
with temporary logging added to `TerminalControl` and `TerminalWindow`,
installed into the `DabblerProbe` instance with `VSIXInstaller.exe /quiet
/rootSuffix:DabblerProbe`, and `/updateconfiguration` was run. The logging
wrote one line to a scratch file outside the tree for each of these
events, with the time, `following`, the row count, and the list's
visibility and height:

- every `ScrollChanged`, with its offset, extent and viewport and the
  change in each;
- every change to the rows;
- the window being created, loaded, unloaded, shown, hidden or resized;
- every restart of the follower.

The logging was removed again before this was written. Visual Studio was
started as in 11.5, on 11.5's walk repository `C:\temp\s403-greenfield`,
with the Dabbler Terminal open on the right edge and the engine GitHub
Copilot CLI 1.0.124 on `claude-sonnet-5.5`. Sessions were started from
their rows in the Work Explorer, and Visual Studio was read through UI
Automation and `PrintWindow`.

The list scrolls by rows, not pixels: its offset, extent and viewport
are counted in rows, and a row that wraps makes the viewport hold fewer.

| Time | What was done | What the log showed |
| --- | --- | --- |
| 18:29:53 | Visual Studio opened the solution | One follower start (`RestartAsync`, generation 1), the rows cleared once, 11 rows read. Not scrollable yet. |
| 18:30:24 | **Start Session** on session 004 | An engine tab opened in the editor. The Terminal's size did not change. Rows arrived, and each `ScrollChanged` that moved the offset with the extent unchanged ended at the bottom: following stayed on. |
| 18:31:24 | Session 004 closed | The engine's tab closed. The bar *"session 004 is closed"* shrank the Terminal from 808 to 773 pixels. Only the viewport changed (offset 45, extent 70, viewport 25 to 24), so it was ignored and following stayed on. |
| 18:31:36 | **Start Session** on session 005, the second start in a row | A new engine tab. Following stayed on, 77 rows, offset 61. **Two starts and a close did not stop following.** |
| 18:32:18 | **Tools > Dabbler Terminal**, which shows the window and gives it the keyboard | 250 ms later: offset 61 to 60, extent 77 unchanged. **Read as a person's scroll: following off.** Keyboard focus was on one of the Terminal's rows. Rows kept arriving, and the view stayed at row 60 while the rows went from 77 to 124. |
| 18:34:44 | The list scrolled to the bottom through UI Automation's scroll pattern | Following came back on, as a person's scroll back should make it. |
| 18:35:01 | Focus moved to the Work Explorer, then **Tools > Dabbler Terminal** again | Offset 135 to 128, extent 147 unchanged. **Following off again.** The focus border was on the row now at the top. |
| 18:35:33 | Visual Studio closed and opened again | The Terminal read only the last session's 12 rows, so nothing to scroll. |
| 18:38:29 | **Start Session** on session 006, Terminal untouched | Following stayed on as rows arrived, to 56 rows. |
| 18:40:22 | **Tools > Dabbler Terminal**, the first focus since Visual Studio opened | 200 ms later: offset 45 to 42, extent 56 unchanged. **Following off.** Rows then arrived below a view that stayed at row 42 while the session ran to its close. |

**The cause.** Following stops when the Terminal gets keyboard focus.
`RowKeys.FocusRowsWhenShown` hands the window's focus to the list, so
the arrow keys work. The list puts the focus on a row, and WPF brings
that row into view. That moves the offset while the extent stays where
it was, which is exactly the move `OnScrollChanged` takes to be a
person's scroll. Following goes off, and every row after it arrives
below a view that does not move. Which row takes the focus is the list's
choice: one at or just above the top of the view in this walk. Session 403's view
went to position 0, which fits a focus that came back to the first row.
That row would have taken the focus earlier in session 1, when it was the
top row.

**Ruled out.** None of the candidates the plan named did it:

- **A new engine tab in the editor.** Three starts opened one each and
  following held.
- **A restart of the follower.** There was one, when the window was
  created, and none at a start or a close.
- **Re-laid-out rows.** Wrapped rows changed the viewport many times, and
  each change either left the offset where it was or ended at the
  bottom.
- **A resized window.** The closed-session bar changed only the viewport,
  which is ignored.

The Terminal gets the keyboard whenever it is activated. That happens
through its command, a click on its tab or caption, **Window**, Visual
Studio activating it when another window closes, or **Dabbler: Layout**
showing it. Section 11.5's walk did not record which of these came at
session 2's start. Any one of them is enough.

**Found on the way, not planned.** Ten `dabbler.cjs view configuration
--follow`, `view work-explorer --follow` and `terminal --follow` processes
from earlier `DabblerProbe` instances were still running, their Visual
Studio gone. Some of those instances had been ended from outside, as
this walk ended one that stalled while loading. No running Visual Studio
reads them, and it waits for a second report.

### The walk, on 2026-12-09

**What changed.** A row that takes the keyboard without a key is no
longer brought into view. That covers the window being activated, the
list being handed the focus, and a click on a row. A row a key moves to
still is. The handler is `OnRowBringIntoView` in `TerminalControl`, set
on every row by the list's item style. Following itself is decided as
before.

**The build.** The extension was built from this tree with the fix,
installed into the `DabblerProbe` instance with `VSIXInstaller.exe
/quiet /rootSuffix:DabblerProbe`, and `/updateconfiguration` was run.
Visual Studio was started as above, maximized, on the same walk
repository. The only session left there was its release, so the walk
repository's own plan was amended, in two commits. Sessions 7 *Usage
line*, 8 *Message count* and 9 *Version line* were added, each a one-step
change to the console, and the release moved to 10. A script read the Terminal list's vertical scroll
percent through UI Automation every two seconds; 100 is the end.

| Time | What was done | What was seen |
| --- | --- | --- |
| 18:47:22 | Visual Studio opened the solution, Terminal open | Session 006's last rows, not scrollable. |
| 18:47:37 | **Start Session** on session 007 | From 18:48:04, when the list first scrolled, every sample read 100. |
| 18:48:31 | Focus moved to the Work Explorer, then **Tools > Dabbler Terminal** (what stopped following in the measurement above) | Keyboard focus on one of the Terminal's rows, and the view still at 100. Session 007 closed at 18:48:34 with the newest line in view. |
| 18:57:49 | **Start Session** on session 008, the second start in a row | 100 at every sample through its start and its plan. |
| 18:58:20 | **Scrolled up by hand**: five turns of the mouse wheel over the Terminal | The view went to the top, 0. |
| 18:58:22 to 18:59:00 | Rows arrived (the view's share of the list fell from 18.9% to 11%). At 18:59:00 the Terminal was given the keyboard again, as at 18:48:31. | 0 at every sample, and still 0 after the focus. **The view stayed where it was put.** Session 008 closed at 18:58:55. |
| 18:59:01 | **Scrolled back to the end** with the mouse wheel | 100. |
| 18:59:48 | **Start Session** on session 009 | 100 at all 34 samples, to its close at 19:00:53 and its transcript at 19:00:54. The newest line, *session-closed session=009*, was at the bottom of the view, with three closed-session bars above the editor. **Following had resumed.** |

Keys were tried against the same build by hand at 18:45, on the walk
repository with the window made short enough to scroll. After two
activations of the Terminal the view stayed at 100. After a click on a
row it stayed at 100. Home went to 0, End to 100, and the Up arrow moved
the view up a row at a time once the focus reached its top edge.

**A shorter Terminal, from verification round 1.** A Terminal made
shorter while it followed, by a resize or by a closed-session bar, left
the newest row below the view until the next row arrived. The trial at
18:45 showed it: after the window was made short, the view sat at 0 with
following still on. Now a change of height while following brings the
newest row back into view, and following is left as it was. The same
build was tried at 19:05 on the walk repository, with only the last
session's rows read. Visual Studio was made 480 pixels tall, so the list
could scroll: **100**. Then it was made 400 pixels tall: **100**. Two
mouse-wheel turns up gave 0, and a shrink to 360 pixels left it at
**0**, where it had been put.

### The walk, for a person

1. With the release that carries session 405 installed, open a solution
   that has Dabbler set up and at least two sessions not started. Open
   **Tools > Dabbler Terminal**.
2. Choose **Start Session** on the next session's row. While it runs,
   click the Dabbler Terminal's tab, then click in the editor, then click
   the Terminal's tab again. **Expect** the newest line in view each
   time, and new lines arriving at the bottom.
3. When it closes, choose **Start Session** on the next row. **Expect**
   the newest line in view through its start.
4. While it runs, scroll the Terminal up with the mouse wheel. **Expect**
   the view to stay where you put it while lines arrive, including after
   you click the Terminal's tab.
5. Scroll back to the bottom. **Expect** the Terminal to follow again:
   each new line comes into view as it arrives.

## What was not walked

- Section 14 ran Git Changes against a fixture of the driver's record,
  not against a session an engine was driving. The guard reads only that
  record, so the fixture is what it judges.
- Visual Studio 2022: this machine has only Visual Studio 2026. See
  section 8.
- Fixes 3 and 4 were tested in the library; the walk did not reinstall
  the extension to see them in Visual Studio.
- Start Session's question before a start (unsaved documents, a running
  debugger, a build in progress): nothing was unsaved, debugging or
  building at either start, so the question did not come up.
- A waiver: the walk's stop was `blocked`, which nothing waives. A stop
  that can be waived (a failed suite, a verification refused) was not
  produced.
- Stop Session, Consult with AI, Open a Mechanic, Report this stop to
  Dabbler, Restore, Close Session, and Set Up's **Start Session 1**.
- Section 6's Tools > Options settings turned off one by one.
- Visual Studio started with VS Code uninstalled: VS Code ran throughout,
  kept out of Visual Studio's environment instead.
- Installing from the Visual Studio Marketplace: nothing is published.
- Section 10's walk by a person, with a session's engine in its tab: the
  layout, its way back and a debugger run were tried in an isolated
  instance with no engine running.

Publish: the walk found nothing that stops a developer once session 361 lands, and the listing claims Visual Studio 2026 only.
