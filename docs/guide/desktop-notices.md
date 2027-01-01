# Desktop notices

A session can run for a long time without you, and then need you. On
Windows, Dabbler shows a notification on your desktop, with a chime, when
that happens and when the session ends. The **Dabbler Notifier**, a small
program with an icon by the clock, is what shows it.

This page takes you from nothing to a first notice. The set-up is short
where VS Code runs under the account you sign in to Windows with, and has a
second half where it runs under another account.

- [What raises a notice, and what does not](#what-raises-a-notice-and-what-does-not)
- [Install and start the Notifier](#install-and-start-the-notifier)
- [Set up with one account](#set-up-with-one-account)
- [Set up with two accounts](#set-up-with-two-accounts)
- [Check the way from VS Code to the desktop](#check-the-way-from-vs-code-to-the-desktop)
- [Settings, the log, and turning notices off](#settings-the-log-and-turning-notices-off)
- [When nothing shows or sounds](#when-nothing-shows-or-sounds)

## What raises a notice, and what does not

| What happens | Notice | Chime |
| --- | --- | --- |
| A session pauses and a person or the AI has to act | Yes, with the reason | Needs you |
| A session is closed or cancelled | Yes | Ended |
| Nothing has been seen from the AI for half an hour while it owes an answer | Yes, and again each half hour | Needs you |
| **The AI asks you a question in its chat** | **No.** Dabbler does not see the chat. If the question waits half an hour with no file changed, the notice in the row above comes | |
| A session is rolled back | No | |
| A step is finished, a review comes back, tests pass or fail | No, unless the session pauses over it | |
| A pause or an end from before you opened the window | No. You see it in the Work Explorer | |

Half an hour is `verification.stalled_after_seconds` in the repository's
`dabbler.yaml`, or `dabbler.stalledAfterSeconds` in VS Code's settings,
which wins.

A notice comes from the Dabbler terminal, so the repository has to be open
in VS Code or Visual Studio. In VS Code, if you closed that terminal, bring
it back with **Dabbler: Show Framework Terminal** in the Command Palette.

The Notifier has to be on the same Windows machine as the session. A session
in WSL, in a container or on another machine does not reach it.

## Install and start the Notifier

Do this **as the account you sign in to Windows with**, even where VS Code
runs under another one. Windows shows a notification only from a program the
desktop's own user started. Open PowerShell from the Start menu.

1. Install the .NET 10 Desktop Runtime. If the machine has it already, this
   says so. It may ask for an administrator's approval:

   ```powershell
   winget install --id Microsoft.DotNet.DesktopRuntime.10 --exact
   ```

2. Download the Notifier, unzip it in your own profile and start it. This
   part needs no administrator:

   ```powershell
   $release = Invoke-RestMethod https://api.github.com/repos/darndestdabbler/dabbler-ai-orchestration/releases/latest
   $asset = $release.assets | Where-Object name -like 'DabblerNotifier-*.zip'
   Invoke-WebRequest $asset.browser_download_url -OutFile "$env:TEMP\DabblerNotifier.zip" -UseBasicParsing
   Expand-Archive "$env:TEMP\DabblerNotifier.zip" $HOME -Force
   & "$HOME\DabblerNotifier\DabblerNotifier.exe"
   ```

3. Find its icon by the clock. It may be behind the `^`. Right-click it and
   choose **Send a test notification**. A notification from Dabbler appears,
   with a chime.
4. In the same menu, choose **Start with Windows** if you want it there
   after the next sign-in. Otherwise, start it by hand each time.

To update it, choose **Exit** in its menu and run step 2 again. Your settings
are kept.

The program is not signed, and your organization may block it for that. The
[quick start](../quick-start.md#the-dabbler-notifier-windows) says how an
organization signs it.

## Set up with one account

There is nothing more to set up. Notices are on unless someone turned them
off. Open a repository that Dabbler is set up in and start a session: the
first notice comes when it pauses or ends. To see one now, go to
[the check](#check-the-way-from-vs-code-to-the-desktop).

## Set up with two accounts

Here you sign in to Windows with one account, the **desktop account**, and
VS Code and the AI run under another, the **second account**. You need the
second account's password.

**As the desktop account:**

1. Install and start the Notifier, as above.
2. Install VS Code for all users: take the **System Installer** from
   <https://code.visualstudio.com/download>. It asks for an administrator's
   approval. The usual install, the User Installer, is inside your own
   profile, where the second account cannot run it. This says `True` where
   the right one is installed:

   ```powershell
   Test-Path "C:\Program Files\Microsoft VS Code\Code.exe"
   ```

3. Start VS Code under the second account. This asks for the account's name,
   as `MACHINE\name` or `DOMAIN\name`, and then for its password:

   ```powershell
   runas /user:$(Read-Host 'Second account') "C:\Program Files\Microsoft VS Code\Code.exe"
   ```

   Start it this way each time. A VS Code window you open from the Start menu
   is the desktop account's.

**In the VS Code window that opens, which is the second account's:**

4. Install the **Dabbler AI Orchestration** extension from the Extensions
   view. Nothing carries over from the desktop account: not extensions, not
   settings, not API keys, and not the sign-in of the AI's own command line.
   Set those up here as you did the first time; the
   [quick start](../quick-start.md) lists them.
5. Click the Dabbler icon in the activity bar **once**. Only then does a new
   terminal know the `dabbler` command.
6. Open a **new** terminal and check whose it is, and that `dabbler` is
   found. The first line names the second account:

   ```powershell
   whoami
   dabbler version
   ```

7. Give the account a git name and email. Dabbler commits its work, and git
   refuses a commit without them:

   ```powershell
   git config --global user.name (Read-Host 'Name for commits')
   git config --global user.email (Read-Host 'Email for commits')
   ```

8. Clone or create your repository from this window, in a folder of the
   second account's. Git refuses to work in a repository that another account
   owns.

Then start a session. The Notifier needs no account names and no password:
any account signed in on this machine may send it a notice.

## Check the way from VS Code to the desktop

**Send a test notification** checks the desktop only. This sends a made-up
notice the way a session does, so you need not wait for one. Run it in a
PowerShell terminal in VS Code, under whichever account VS Code runs:

```powershell
$notice = @{ v = 1; event = 'paused'; session = 'test'; repo = 'first notice'; workspace = 'none'; host = 'cli'; message = "Sent by $(whoami)."; at = (Get-Date -Format o) } | ConvertTo-Json -Compress
$pipe = New-Object System.IO.Pipes.NamedPipeClientStream '.', 'dabbler-notify-v1', 'Out'
$pipe.Connect(1000)
$bytes = [Text.Encoding]::UTF8.GetBytes("$notice`n")
$pipe.Write($bytes, 0, $bytes.Length)
$pipe.Dispose()
```

A notification titled `first notice — session test` appears, and names the
account it was sent by. If `Connect` times out, the Notifier is not running.

## Settings, the log, and turning notices off

**On the desktop account's side**, the Notifier's menu has everything but the
chimes' files:

- **Mute for an hour** and **Mute until turned back on**. Choose the one with
  the check mark to turn it off. What arrives while muted is only in the log.
- **Volume**, for both chimes.
- **Open the log**. Every message is there, received or dropped, with the
  reason.

| File | Where |
| --- | --- |
| Settings | `%APPDATA%\Dabbler Notifier\settings.json` |
| Log | `%LOCALAPPDATA%\Dabbler Notifier\notifier.log` |

To use a chime of your own, name a 16-bit PCM WAV file in the settings file,
as `needs_input_chime` or `ended_chime`, with each `\` in its path doubled.
The file is read at each notice, so nothing needs a restart.

**On the side VS Code runs on**, one command stops notices from being sent,
in every repository, and another starts them again. Run it under the account
VS Code runs under, because each account has its own setting:

```powershell
dabbler configure --desktop-notices off
```

```powershell
dabbler configure --desktop-notices on
```

It is kept in `%LOCALAPPDATA%\dabbler\preferences.json` and holds from the
next notice on.

A notification you do not dismiss stays in the notification center
(**Windows+N**, or **Windows+A** on Windows 10) for three days, one for each
session: a later notice of the same session takes the place of the earlier
one.

## When nothing shows or sounds

Start with **Send a test notification** in the Notifier's menu. It is shown
and sounded even while notices are muted. If it works, the desktop side is
fine, and the log says what became of the session's own notice.

| What you see | What it means | What to do |
| --- | --- | --- |
| No Dabbler icon by the clock, nor behind the `^` | The Notifier is not running | Start it, as the account you sign in to Windows with |
| The test chimes and no pop-up shows | Windows has Dabbler's notifications off, or Do Not Disturb is on. The chime still plays under Do Not Disturb | In Windows **Settings > System > Notifications**, turn **Dabbler** on and Do Not Disturb off (Focus assist on Windows 10). An entry kept back by Do Not Disturb is in the notification center |
| The test pops up with no chime | The sound is too low or off | Choose a higher **Volume** in the Notifier's menu, which plays a sample. Then check Windows' own volume, and `DabblerNotifier` in its volume mixer |
| The test works, a session's notice does not, and the log says `received while muted` | Notices are muted | In the Notifier's menu, choose the mute that has a check mark |
| The Dabbler terminal says `notifier-absent` | The Notifier was not running when the notice was sent. That notice is not sent again | Start the Notifier. The line comes once for a session, so its later notices are shown and nothing more is said |
| The Dabbler terminal says `notice-lost` | The Notifier did not take the notice in time. The session goes on | Look at the session in VS Code. If it happens again, choose **Exit** in the Notifier's menu and start it again |
| The log says `dropped: it repeats ...` | Two Dabbler terminals watch the same repository, and the first one's notice was shown | Nothing |
| The log says `dropped:` and another reason | A message came that the Notifier could not read, or that was not finished in ten seconds | Update the Notifier and the extension to the same version |
| The session paused, and neither the log nor the Dabbler terminal says anything of a notice | Notices are turned off for the account VS Code runs under, or no Dabbler terminal was open | Run `dabbler configure --desktop-notices on` in VS Code's terminal, and **Dabbler: Show Framework Terminal** from the Command Palette |
| The AI waits for an answer in its chat and nothing came | Dabbler does not see the chat | Nothing is wrong. [What raises a notice](#what-raises-a-notice-and-what-does-not) says when one comes |

**A click brings no window forward.** The log says why, in a line that starts
with `clicked`:

| The log says | What to do |
| --- | --- |
| `Windows declined to bring the VS Code window of ... forward` | Click the window's button in the taskbar, which may be flashing |
| `no VS Code window names ...` | The window is closed, or its title does not end in "Visual Studio Code" with the folder's name before it. A changed `window.title` setting does that, and so does running VS Code as administrator |
| `2 VS Code windows name ...` | Two windows have folders of the same name open, and the Notifier does not guess. Go to the right one yourself |
| `the notice did not come from VS Code` | A click opens only VS Code windows, not Visual Studio's |
