# UAT: the Dabbler Notifier, across two accounts

What this page covers: a real session whose notices reach the desktop when
VS Code runs under one account and the desktop belongs to another. The
session side is the emitter in the router; the desktop side is the program
in `tools/dabbler-notifier/`, started by the desktop's own user.

## What has been seen, and what has not

**The two-account walk was done on 2026-12-28**, by a person, on another
machine than the one the program was built on, with 4.2.0 from the release.
Both accounts were domain accounts. Every part was as this page expects but
part 4: with two sessions paused, the notification center held one entry and
not two. Part 4 was walked again that day with the fix, and both entries were
there. Two more things were noticed, and neither is a part of this page:

- A question the AI asks in its chat raises no notice until the limit of
  part 3 has passed, which is half an hour unless it is shortened.
- A session keeps one entry, so an earlier notice of the same session is not
  there to read once a later one has come. That is as designed; the log has
  them all.

On 2026-12-26 everything one account can show from a
script was walked, with the program from the zip and real sessions in two
scratch repositories, followed by `dabbler terminal --follow --host vscode`
from this checkout's router. No VS Code window and no person took part: the
toasts were read back from the notification center. A person listened to the
chimes separately. The click, part 8, was walked the same day with real VS Code
windows and made-up messages, by a script that pressed the entries.

| Part | One account, 2026-12-26 | Two accounts |
| --- | --- | --- |
| 1. A pause | Seen, by script | Seen, 2026-12-28 |
| 2. An end | **Owed** | Seen, 2026-12-28 |
| 3. An overdue instruction | Seen, by script | Seen, 2026-12-28 |
| 4. Two repositories at once | Seen ten times, by script, 2026-12-28, with the fix | Seen, 2026-12-28, with the fix; one entry, not two, with 4.2.0 |
| 5. The Notifier not running | Seen, by script | Seen, 2026-12-28 |
| 6. Mute | Seen, by script | Seen, 2026-12-28 |
| 7. A malformed message | Seen, by script | Seen, 2026-12-28 |
| 8. A click on an entry in the notification center | Seen, by script | Seen, 2026-12-28 |
| 8. A click on the pop-up | **Owed** | Seen, 2026-12-28 |
| How the chimes sound | Heard by a person, who found them good | Heard, 2026-12-28 |

Whoever walks a part writes the date, the two accounts' kinds (local or
domain) and what they saw under that part, and changes its cell above.

## Set up

You need two accounts on one Windows 10 or 11 machine: the **desktop
account**, which you sign in to Windows with, and the **AI account**, which
VS Code runs under. Below, `MACHINE\ai` stands for the AI account; put your
own in its place.

**VS Code has to be installed for all users** (its System Installer, in
`C:\Program Files\Microsoft VS Code`). The usual per-user install is inside
your own profile, where the AI account cannot run it.

### The Notifier, as the desktop account

From 4.2.0 on, take `DabblerNotifier-<version>.zip` from the GitHub Release
and unzip it. Before that release, build it from the root of this checkout,
in PowerShell:

```powershell
dotnet publish tools/dabbler-notifier/Dabbler.Notifier/Dabbler.Notifier.csproj -c Release -r win-x64 --self-contained false -p:PublishSingleFile=true -p:DebugType=none -o "$HOME\DabblerNotifier"
& "$HOME\DabblerNotifier\DabblerNotifier.exe"
```

**Expect** one Dabbler icon by the clock (it may be behind the `^`).
Right-click it and choose **Send a test notification**. **Expect** a toast
from Dabbler, with a chime. If no toast shows, Windows has Dabbler's
notifications off or Do Not Disturb is on.

Then choose **Open the log**, and keep it at hand. Notepad does not follow a
file, so this shows it as it grows:

```powershell
Get-Content "$env:LOCALAPPDATA\Dabbler Notifier\notifier.log" -Wait -Tail 5 -Encoding UTF8
```

### VS Code, as the AI account

From a terminal of the desktop account:

```powershell
runas /user:MACHINE\ai "C:\Program Files\Microsoft VS Code\Code.exe"
```

**Expect** a prompt for the AI account's password, then a VS Code window
with none of your own settings. In that window:

1. Install the Dabbler extension, 4.2.0 or later. Before that release, build
   it with `npm run package -w dabbler-ai-orchestration`, copy the `.vsix`
   from `tools\dabbler-ai-orchestration\` to a folder the AI account can
   read, and use **Extensions: Install from VSIX...**.
2. Open a terminal and check whose it is, give the account a git name and
   email where it has none (a commit needs them; leave the two `git config`
   lines out where it has), then make two repositories:

   ```powershell
   whoami
   git config --global user.name "Notifier walk"
   git config --global user.email "walk@example.com"
   foreach ($name in 'shop', 'bank') {
     New-Item -ItemType Directory "$HOME\notifier-walk\$name" -Force | Set-Location
     git init -b main
     dabbler bootstrap
   }
   ```

   **Expect** `whoami` to name the AI account. `dabbler` is found in a terminal
   only once the Dabbler view has been opened in that window: click its icon
   in the activity bar, then open a new terminal.
3. Open `notifier-walk\shop` in that window, and `notifier-walk\bank` in a
   second one (**File > New Window**), both still the AI account's.

## 1. A pause

In the `shop` window, choose **Start Session** on the repository's row in the
Work Explorer. The AI's first instruction asks for a plan, and only a step can
be reported blocked, so when the AI asks what the project is, tell it:

> Answer with a plan of one step: choose the database. Do not ask me anything
> else. When you are handed that step, do no work on it and report it blocked,
> with this command, putting in the instruction's own seq and step id:
>
> `dabbler session report --sessions-dir docs/sessions --seq <seq> --next --step <step id> --status blocked --no-step-can-follow --notes "which database should the shop use?"`

**Expect**, within about two seconds of the Dabbler terminal's `paused` line:

- one toast titled `shop — session 001`, whose text says the session is
  paused and gives the reason, with the needs-input chime;
- in the log, `received paused from vscode, shop — session 001: ...`;
- the entry still in the notification center, under Dabbler, once the toast
  has faded.

*2026-12-26, one account, by script:* the entry and the log line were as
above. A second Dabbler terminal on the same repository was dropped as a
repeat: `dropped: it repeats paused of shop — session 001, less than 10
seconds old`.

## 2. An end

Answer the AI, ask it to run `dabbler session next`, and let the session run
to its close. (Session 1 of a new repository writes a plan; a sentence each
for its four questions is enough.)

**Expect** one toast with the **other** chime, saying that session 001 is
closed, and the pause's entry gone from the notification center: the end has
taken its place.

*Not yet seen from a real session.* A made-up `ended` message was shown, with
its own chime asked for, in session 459.

## 3. An overdue instruction

An ordinary session sends this one when the AI owes an answer and no file has
changed for longer than the limit, which is half an hour. Make it a minute,
in the `bank` window's terminal:

```powershell
Set-Content local-overrides.yaml "verification:`n  stalled_after_seconds: 60"
```

Choose **Start Session** on the repository's row, let the AI ask what the
project is, and **do not answer it**.

**Expect**, between one minute and a minute and a half later:

- a `watcher` line in the Dabbler terminal, with
  `state=instruction-outstanding`;
- a warning in VS Code and one toast with the needs-input chime, both saying
  that nothing has been seen from the AI for 1 min on a step they name, and
  that it may have stopped or may be waiting for an answer in its chat;
- another of each about a minute later, and so on while you wait.

Answer the AI. **Expect** none while it changes files. Then take the short
limit away:

```powershell
Remove-Item local-overrides.yaml
```

*2026-12-26, one account, by script, two ordinary sessions at a limit of 30
seconds:* the session left alone was received at 31, 61 and 92 seconds, one
each time, beside its `watcher` lines. The other had a file changed every 12
seconds for 47 seconds: nothing came while it changed, and one notice came
once it had stopped for longer than the limit. Both entries were in the
notification center. Under a minute the text says "0 min". The warning in a VS
Code window was not looked at, and no AI took part: the instruction was asked
for and left.

## 4. Two repositories at once

Bring both sessions to a pause as in part 1, within a few seconds of each
other. **Expect** two toasts, one after the other, each with its chime as it
appears, and two entries under Dabbler: `shop — session 001` and `bank — session 001`.

*2026-12-26, one account, by script:* both entries were there, received one
second apart.

*2026-12-28, two domain accounts, by a person:* only the later entry was in
the notification center, and only one pop-up was seen. The log shows both
were received, one for `shop` and one for `bank`, so the Notifier handed both
to Windows. Why Windows showed one is not known.

*2026-12-28, a second machine, the AI account local, by a person:* two
sessions, `store` and `bank`, were brought to a pause at one clock time and
nothing was clicked. One pop-up and one chime came, and one entry was kept.
The log says why, and it is not Windows:

```
12:52:16 received paused from vscode, bank — session 001: ...
12:52:22 dropped: it was not finished within 2 seconds
```

The second connection was made and its message was not whole two seconds
later, so the Notifier gave it up and showed nothing for it.

*2026-12-28, what kept the writer:* Windows makes the connection as soon as it
is asked for, and the message follows once VS Code's extension process is free.
Refreshing the Dabbler views runs git and stops that process: for half a second
to two seconds after most of the pauses measured. The writer gave a connection
up after a quarter of a second, and the Notifier after two seconds. Both now
wait, and a notice that is lost all the same is said in the Dabbler terminal as
`notice-lost`.

*2026-12-28, one account, by script, with that fix:* two real sessions in two
VS Code windows, ten times. Both records of the pause were written in the same
hundredth of a second each time, and both entries were there each time,
received within two seconds of each other. In one round a message was taken 570
ms after its connection was made, which the earlier writer would have lost.

*2026-12-28, one account, the chimes, heard by a person:* the second pop-up of
two had been silent, because its chime had played while the first was still up.
With the fix, four made-up notices were sent, two of them two seconds apart and
two at the same moment, and each of the four pop-ups had its own chime.

*2026-12-28, two accounts, by a person, with local builds of session 464:* the
`bank` and `shop` sessions were brought to a pause, and the log has both
received, six seconds apart. Each pop-up had its chime, and both entries were in
the notification center.

## 5. The Notifier not running

Choose **Exit** in the Notifier's menu, and bring a session to a pause.
**Expect** no toast, the session paused as it would have been, and one line
in the Dabbler terminal:

```
notifier-absent reason=the desktop notifier is not running, so no desktop notice was shown
```

Start the Notifier again afterwards. **Expect** no toast for the pause it
missed.

*2026-12-26, one account, by script:* as above.

## 6. Mute

1. Choose **Mute until turned back on**, and bring a session to a pause.
   **Expect** no toast, no chime, and `received while muted: paused from
   vscode, ...` in the log.
2. Open the menu. **Expect** a check mark on **Mute until turned back on**.
   Choose it again, and the mark is gone and the next pause is shown.
3. Choose **Mute for an hour** and open the menu again. **Expect** the item
   to read **Muted until** and the time an hour from now, with a check mark.
   Choose it to turn it off.

*2026-12-26, one account, by script:* all as above. That the hour ends by
itself is held by a test, and was not waited for.

## 7. A malformed message

In the AI account's VS Code terminal, in PowerShell:

```powershell
function Send-Notice([string]$Text) {
  $pipe = New-Object System.IO.Pipes.NamedPipeClientStream '.', 'dabbler-notify-v1', 'Out'
  $pipe.Connect(1000)
  $bytes = [Text.Encoding]::UTF8.GetBytes("$Text`n")
  try { $pipe.Write($bytes, 0, $bytes.Length) } catch {}
  $pipe.Dispose()
}
Send-Notice 'not json'
Send-Notice '{"v":1,"event":"paused"}'
Send-Notice ('x' * 5000)
```

**Expect** nothing on the desktop, the Notifier's icon still there, and three
lines in the log:

```
dropped: it is not JSON in UTF-8
dropped: `at` is missing or empty
dropped: it is longer than 4096 bytes
```

*2026-12-26, one account, by script:* as above, with the program still
running.

## 8. A click brings the window forward

The windows are the AI account's and the click is the desktop account's.
Where a window is said to come forward, its taskbar button flashing instead
is a pass too: Windows may decline to change the foreground. The log then
says `Windows declined`.

1. **One window.** Close the `bank` window. Bring the `shop` session to a
   pause, cover its window with another program's, and click the pop-up.
   **Expect** the `shop` window in front, and in the log
   `clicked: the VS Code window of shop was brought forward`.
2. **From the notification center, minimized.** Pause it again, let the
   pop-up fade, and minimize the window. Press Windows+N and click the
   entry. **Expect** the window restored and in front.
3. **Two repositories.** Open `bank` again and bring both sessions to a
   pause. Once the pop-ups have faded, click the `shop` entry, then the
   `bank` entry. **Expect** each to bring its own window forward.
4. **Two folders of the same name.** In a terminal of the AI account:

   ```powershell
   New-Item -ItemType Directory "$HOME\notifier-walk\copy\shop" -Force
   ```

   Open that folder in a third window, bring the first `shop` session to a
   pause, put `bank` in front, and click the entry. **Expect** no VS Code
   window to move, and in the log
   `clicked, and nothing was done: 2 VS Code windows name shop`.

*2026-12-26, one account, by script, from the notification center:* 2, 3 and
4 as above, and 1 with the entry in place of the pop-up and `bank` still open.
No pop-up appeared
on that desktop while the script looked, so none was clicked. An entry from
Visual Studio moved nothing: `the notice did not come from VS Code`. With the
Notifier stopped, clicking an entry started it, and the window came forward.

*2026-12-28, two domain accounts, by a person:* the pop-up and the entry each
brought the window forward. Step 3 expects two entries, and 4.2.0 kept one, so
step 3 is not settled with two accounts.

## The rest of the menu

*2026-12-26, one account, by script:* each volume wrote the settings file and
moved the check mark; a settings file that could not be written gave a message
box naming the item and the reason, and a line in the log; **Start with
Windows** wrote one value to the current user's Run key and took it away
again; **Open the log** opened it in Notepad; starting the program twice left
one running; **Exit** ended it.

## Clean up

As the AI account, take away the git name and email if you gave it them only
for this. As the desktop account, turn **Start with Windows** off, choose **Exit**, and
delete the `DabblerNotifier` folder. As the AI account, delete
`notifier-walk`.
