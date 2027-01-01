# Dabbler desktop notifications spec

Design page for sessions 458 to 462. Written December 2026.

## Summary

Dabbler will raise a Windows toast with a chime when a session pauses for a person or ends. The toast names the session, and clicking it brings the right VS Code window forward.

Two parts do this:

- **Emitter**, inside the router. It writes one small JSON message to a local named pipe whenever a notice is raised.
- **Dabbler Notifier**, a new Windows tray app. It runs as the person signed in to the desktop, listens on the pipe, shows the toast, plays the chime, and handles the click.

The split exists because AI work may run under a special AD account while the person watches a desktop owned by their regular account. A toast has to come from a process the desktop user started. The same design works unchanged when only one account is involved.

The assumptions the design rests on were checked before the sessions were planned. “Feasibility spikes” records what was asked.

## Scope and non-goals

In scope, for Windows 10 and 11 with Dabbler and the desktop on the same machine:

- A toast and chime when a session pauses for a person.
- A toast and a different chime when a session ends.
- The session and repository named in the toast.
- Click-to-focus for the VS Code window that raised it.

Non-goals:

- Phone push (Pushover). The message contract leaves room for a later channel.
- Dabbler running in WSL, a container, or a remote host. A Windows named pipe does not reach those.
- Click-to-focus for Visual Studio. The toast and chime still work there.
- A Windows Service, an HTTP or MQTT listener, or anything on a network port.
- An MSI or any step that needs admin rights.
- Replacing the notices Dabbler already shows inside the editor. Those stay.

## Architecture

```
 AI account, or the same user             Desktop user, regular account
+-------------------------------+        +--------------------------------+
| VS Code window                |  click | Toast and chime                |
| Dabbler terminal raises a     | <----- | Names the repository and       |
| notice when a session pauses  |        | session, says why it stopped   |
| or ends                       |        |                                |
+-------------------------------+        +--------------------------------+
               |                                         ^
               v                                         |
+-------------------------------+  JSON  +--------------------------------+
| Emitter, in the router        |  over  | Dabbler Notifier, tray app     |
| Writes one JSON message       |  a     | Started by the desktop user    |
| No listener: skips silently   | -----> | Listens, validates, drops      |
|                               |  pipe  | repeats                        |
+-------------------------------+        +--------------------------------+
```

Read it clockwise from the top left: the terminal raises a notice, the emitter writes it to the pipe, the Notifier shows it, and a click returns to the window. Only the pipe and the click cross the account boundary, and neither needs a port, a shared folder, or a credential.

## Message contract

The emitter connects to the pipe `\\.\pipe\dabbler-notify-v1`, writes one UTF-8 JSON object ending in a newline, and closes. One connection carries one message, at most 4 KB. The message is whole at its newline: the Notifier takes it there and does not wait for the emitter to close. The Notifier sends nothing back.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `v` | integer | yes | Contract version, `1`. |
| `event` | string | yes | `paused`, `ended`, or `instruction-overdue`. |
| `session` | string | yes | The session as Dabbler prints it, for example `458`. |
| `repo` | string | yes | The repository’s label, as the Work Explorer shows it. |
| `workspace` | string | yes | Base name of the folder open in the editor. Used to find the window. |
| `host` | string | yes | `vscode`, `visualstudio`, or `cli`. |
| `message` | string | yes | The sentence Dabbler already writes for this notice. Shown as the toast body. |
| `stop` | string | no | For `paused`: the stop’s name. Used to tell one pause from the next. |
| `outcome` | string | no | For `ended`: how the session ended, in the ledger’s own word. |
| `at` | string | yes | ISO 8601 time the notice was raised. |

Rules for both sides:

- The Notifier ignores fields it does not know.
- An `event` it does not know still gets a toast with `message` and the default chime.
- A `v` it does not know is dropped and logged.
- The contract is published as a JSON Schema beside the router’s other schemas, and both sides test against it.

## Emitter requirements

The router already raises notices for the operator. `TerminalNotice` in `packages/router/src/views/terminalLines.ts` has the kinds `paused`, `instruction-overdue` and `ended`, and `raise()` hands each one to the interface and to the sink in `packages/router/src/desktopNotice.ts`. Session 458 built this half.

1. **Add an `ended` notice.** Raise it once when the session being watched reaches a final state. It carries the session, the outcome, and a sentence. The terminal already prints a `session-closed` line at that point; the notice is raised beside it. The VS Code extension shows no pop-up for it: the desktop toast is what says a session ended. The Visual Studio extension takes this notice in place of working out a close from phase lines, and that derivation is deleted, so the rule exists once. A final state is a session closed (`complete`) or cancelled (`cancelled`); one rolled back has not ended and raises nothing. A session already over when the terminal first looks raises nothing either.
2. **Add a desktop sink.** A new router module takes a `TerminalNotice`, builds the contract message, and writes it to the pipe. `raise()` calls it for every notice. An overdue notice does not name its session, so the sink is given the one the terminal is watching.
3. **Old news is not sent.** A terminal's first look at a run restates what already happened: a pause still in force, a session already ended. Those are said in the terminal as today and are not written to the pipe, so opening a window does not raise a toast for something the person has seen.
4. **Never block or fail a session.** Connect with a 250 ms timeout. Hand the message over as the connection is opened. Windows makes the connection at once, but the emitter’s process may be busy for seconds before it can write, so a connection that was made is not given up for that. The Notifier then has ten seconds to read. Nothing waits on any of it. Swallow every error. A missing Notifier is normal.
5. **Say so once.** When the pipe is absent, print one line per run in the Dabbler terminal: the desktop notifier is not running. When a notice was tried and not taken, print one line per session, `notice-lost`: it was not shown, and the session goes on. A notice that was not tried, because the sink is off or this is not Windows, prints nothing.
6. **Windows only.** On other platforms the sink does nothing.
7. **One setting.** A machine-level setting turns the sink off. It is on by default on Windows. It is `desktop_notices` in this machine's `preferences.json`, set with `dabbler configure --desktop-notices on|off`, and read at each notice, so a change needs no restart. No repository can set it.
8. **No new dependencies.** Node’s `net` module connects to a named pipe.
9. **Each interface says who it is and what it has open.** The router knows the repository's root, which is not always the folder a window has open, so `host` and `workspace` are handed to the terminal by whatever builds it. The VS Code extension passes `vscode` and its workspace folder's name. The Visual Studio extension follows `dabbler terminal --follow --json`, so that verb takes both as flags and the extension passes `visualstudio`. Run by hand, the verb says `cli` and the base name of the repository's root.

The terminal raises an overdue notice itself, in every session (session 462). It asks the router’s watcher whether an instruction is unanswered and no file has changed for longer than the threshold, `verification.stalled_after_seconds` or the editor’s own setting, and raises one notice at that point and one at each further multiple of it. A changed file starts the count over. The AI’s chat is not seen, so the sentence says the AI may have stopped or may be waiting for an answer there. A framework job that has gone quiet raises none, and neither does a session that is paused or has ended. The older loop, `dabbler session run --mailbox`, still records its own `instruction-overdue` row, and no notice comes from it.

A notice is raised only while a Dabbler terminal is reading the run record.

## Notifier requirements

The Notifier is a single-file Windows tray app in C#, in a new folder beside the two extensions. It targets .NET 10 and needs the .NET 10 Desktop Runtime, which a machine with the .NET 10 SDK already has.

**Listening**

1. Create the pipe server named in the contract and accept connections in a loop. Four connections can be open at once, so a writer that stalls does not hold up the others.
2. Allow any signed-in account on the machine to write. Refuse connections from the network. A writer is granted what Node asks for when it opens a pipe to write: write, and the reading of attributes and permissions. Write alone refuses it. A writer is not granted the right to create a pipe of the same name.
3. Read at most 4 KB per connection, up to the end of the first line. A connection that has sent no whole line within ten seconds is dropped. Parse strictly. Drop and log anything that does not match the contract.
4. Allow one instance per desktop. A second start exits quietly.

**Notifying**

5. Show a toast under the app’s own name, “Dabbler”. The title is the repository and session. The body is `message`. The program registers an app identity for the current user, with no admin rights, so the toast is listed under that name and a click still reaches the program later from the notification center. The identity is `Dabbler.Notifier` under the current user’s `Software\Classes\AppUserModelId`, with a COM class for clicks beside it, and is written again at every start. A click starts the program again where it has exited.
6. Silence the toast’s own sound and play a WAV file instead. `paused` and `instruction-overdue` share one chime. `ended` has another.
7. Ship two chimes of Dabbler’s own as WAV files kept in the repository: SG-1 for needs-input and SG-2 for session-ended. Both are short horn-fifths excerpts from “Simple Gifts” (1848, public domain), and the repository records that source beside them. Each can be replaced with a 16-bit PCM WAV file the user picks. A file that cannot be used is logged, and Dabbler’s own chime plays.
8. Drop a repeat of the same `repo`, `session`, `event`, and `stop` within 10 seconds. Two Dabbler terminals watching one repository must not double the toast.
9. Sound each notice’s chime with its own pop-up, at the volume chosen in the tray menu. Windows shows one pop-up at a time, for about seven seconds, and holds the next until it has gone. So a chime plays at once where no pop-up is up, and otherwise when Windows says the one before it has gone, or after ten seconds where Windows says nothing. No notice’s chime cuts off another’s. A sample chosen in the menu plays at once, and a mute silences the chimes that wait. The Notifier scales the samples itself before playing, so no audio library is needed. Each step of 10 percent lowers the level by 3 dB, so 50 percent sounds about a third as loud as 100.

**Tray menu**

10. Mute for one hour, and mute until turned back on. Volume from 10 to 100 percent in steps of 10, set to 50 on a fresh install, applied to both chimes and heard at once through a sample chime. A mute that is on has a check mark, and choosing it again turns it off; the hour’s says when it ends. A muted message shows no toast and plays no chime, and the log records it as received while muted.
11. Send a test notification. It is shown and sounded while muted too, because the person asked for it.
12. Start with Windows, off by default. It writes the current user’s Run key only, and writes it again at each start while it is on, because the program may have been moved.
13. Open the log, in Notepad, and Exit.

**Logging**

14. Keep a rolling log under the user’s local app data, capped at 1 MB. Log each message received and each one dropped, with the reason.

**Notification center**

15. Every toast stays in the Windows notification center until it is dismissed, listed under Dabbler. Windows itself removes an entry after three days, and a program cannot ask for longer. When several VS Code windows notify, each has its own entry.
16. Each entry carries the folder of the notice it is for. Clicking any of them, at any time, brings forward the window that sent it, as “Click-to-focus” says.
17. A newer notice for the same repository and session replaces the older one, so the list holds one entry per session that needs attention. Every notice of a session has the same tag, made from its repository and session, and Windows replaces a toast with a newer one of the same tag.
18. An `ended` notice also removes that session’s earlier pause entry, by the same replacement.

## Click-to-focus

Clicking a toast brings forward the VS Code window whose title names the message’s `workspace`. The Notifier does this itself, because a `vscode://` link clicked on the desktop would open a second VS Code under the desktop user’s account.

1. On click, list the top-level windows on the desktop.
2. Keep those whose title ends with “Visual Studio Code” and contains `workspace` as a whole title segment. VS Code puts “ - ” between the segments of a title. The case of letters counts.
3. If exactly one remains, restore it if minimized and bring it to the foreground.
4. If none or several remain, do nothing and log it. Never guess.
5. Only act when `host` is `vscode`. A notice from another host carries no folder, so a click on it is a line in the log.

Known limits, accepted for this version:

- Two windows open on folders with the same name cannot be told apart.
- A customized `window.title` setting that drops the folder name defeats the match.
- If Windows declines the foreground request, the taskbar button flashes instead.
- A VS Code window run as administrator adds “[Administrator]” to the end of its title, so it is not matched.

The matching rule is a pure function over a list of titles, so it is unit tested without a desktop.

## Configuration and installation

Installing is copying one folder and running the program. Nothing needs admin rights.

- **Delivery.** Each release attaches the Notifier as an unsigned zip to a GitHub Release for the release tag. A workflow the tag starts builds it, as the tag starts the two extensions' publishing. The workflow is `.github/workflows/publish-notifier.yml`; a release candidate’s tag builds the zip and makes no release. An organization signs it with its own certificate before handing it to staff. It cannot ride inside the VSIX, because under a special account the extension installs into a profile the desktop user may not be able to read.
- **Install.** The desktop user unzips it anywhere in their own profile and runs `DabblerNotifier.exe`.
- **Start.** By hand from a shortcut, or at sign-in if the user turns that on in the tray menu.
- **Settings.** Chime files, volume, mute state, and start-at-sign-in live in one JSON file under the user’s roaming app data. The tray menu edits it. There are no settings on the Dabbler side beyond the emitter’s on/off. The file is `%APPDATA%\Dabbler Notifier\settings.json`, read at each message, so a change needs no restart. A file that cannot be used is logged and the defaults stand; the next choice made in the menu keeps a copy of it as `settings.json.unused` before writing over it. The log is `%LOCALAPPDATA%\Dabbler Notifier\notifier.log`. Its members, all of them optional; `muted_until` is null when nothing is muted, and in the year 9999 for “until turned back on”:

  ```json
  {
    "needs_input_chime": "C:\\Sounds\\ask.wav",
    "ended_chime": "C:\\Sounds\\done.wav",
    "volume": 50,
    "muted_until": null,
    "start_with_windows": false
  }
  ```

- **Uninstall.** Exit, turn off start-at-sign-in, delete the folder.

The quick-start page gains one short section: what the Notifier is, where to get it, and that it must be started by the desktop user.

## Security considerations

The pipe lets a limited account cause something to happen on another account’s desktop, so the Notifier treats every message as untrusted.

- **What a message can do.** Show text, play one of two configured sounds, and bring an existing VS Code window forward. Nothing else.
- **No execution.** The Notifier never runs a command, opens a file, or follows a link taken from a message.
- **Text only.** Message fields are placed into the toast as plain text through an API that escapes them. Lengths are capped.
- **Local only.** The pipe’s access list refuses the network logon group. No port is opened.
- **Wide write access, on purpose.** Any signed-in account on the machine may write, so no account names are configured. The worst a local account can do is raise a false toast, which mute silences.
- **Low-sensitivity content.** Messages carry repository and session names and one sentence. The emitter must not put secrets, tokens, or file contents in `message`.
- **Name already taken.** If the pipe name exists when the Notifier starts, it exits with a clear message instead of joining it.
- **Account separation stays intact.** Nobody types desktop credentials into the AI account’s environment, and the Notifier holds no credentials.

## Feasibility spikes

Four throwaway checks, with VS Code started the way staff start it, decide whether the design holds. The operator ran all four in December 2026, before the sessions were planned, and the design stands as written. The table is kept as the record of what was asked and what would have replaced each part.

| # | Question | What to run | If it fails |
| --- | --- | --- | --- |
| 1 | Can the AI account write to a pipe the desktop user owns? | A 20-line pipe server as the desktop user. From the AI account’s VS Code terminal, a one-line Node script that connects and writes. | Replace the pipe with a drop folder both accounts can reach. The contract’s JSON stays the same. |
| 2 | Does policy allow a toast from an ordinary program? | A console program, run as the desktop user, that shows one toast. | Keep the chime and use a tray balloon for the text. |
| 3 | Does application control allow the program to run once it is signed? | The same console program, copied from a zip into the user’s profile. | Ask for an allow rule for the signing certificate, or ship the Notifier as a PowerShell script with a plain toast and no click handling. |
| 4 | Can the desktop user’s program bring the AI account’s VS Code window forward? | A console program that lists window titles, finds VS Code by title, and requests the foreground. | Taskbar flash only: accept it. Titles not visible: drop the click-to-focus session. |

None of the fallbacks in the last column is planned.


## Acceptance tests

A person walks these on a work machine, once with one account and once with VS Code under a special account and the Notifier under the desktop account.

| # | Do this | Expect |
| --- | --- | --- |
| 1 | Start the Notifier. Run a session to a pause, with VS Code behind another window. | One toast naming the repository and session, with the needs-input chime, within 2 seconds. |
| 2 | Let the session run to its end. | One toast with the session-ended chime. The earlier pause entry is gone from the notification center. |
| 3 | Click the pause toast. | The VS Code window for that repository comes forward, or its taskbar button flashes. |
| 4 | Pause sessions in two VS Code windows on different repositories. Wait for both pop-ups to fade, then open the notification center. | Two entries under Dabbler. Clicking each brings its own window forward. |
| 5 | Open a second Dabbler terminal on the same repository and repeat test 1. | Still one toast. |
| 6 | Exit the Notifier and run a session to a pause. | The session is unaffected. The Dabbler terminal says once that the notifier is not running. |
| 7 | Start the Notifier twice. | One tray icon. |
| 8 | Mute, then pause a session. | No toast and no chime. The log records the message. |
| 9 | Write a malformed message and an oversized one to the pipe by hand. | Neither shows. Each is logged with its reason. The Notifier keeps running. |
| 10 | Turn on Do Not Disturb and pause a session. | The chime still plays. |
| 11 | Under `dabbler session run --mailbox`, leave an instruction unanswered past the threshold. | One toast with the needs-input chime. |

## Decisions

The sessions follow these.

- **How staff start VS Code.** They sign in to Windows with their regular account and launch VS Code with `runas` under the special account. The design must work the same with a single account.
- **Shared machines.** None. One pipe name per machine stands.
- **Code signing.** The Notifier is signed, provided the cost stays small. A certificate from the organization’s own authority costs nothing and covers machines it manages. Microsoft’s Artifact Signing is the low-cost public option.
- **Runtime.** .NET 10.
- **Overdue instructions.** They notify, with the needs-input chime.
- **Do Not Disturb.** The chime still plays. Mute in the tray menu is how a person silences it.
- **A session ending, inside the editors.** VS Code shows no pop-up for it; the toast says it. Visual Studio keeps the notice it has, now taken from the router.
- **Where the zip is.** A GitHub Release for the release tag.
- **Sounds.** Dabbler’s own two chimes (SG-1 for needs-input, SG-2 for session-ended, both from “Simple Gifts”), not Windows’ built-in sounds.
