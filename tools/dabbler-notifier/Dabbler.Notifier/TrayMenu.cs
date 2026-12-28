using System.Diagnostics;
using Dabbler.Notifier.Core;

namespace Dabbler.Notifier;

/// <summary>
/// What a person can turn down or off. Every choice is kept in the settings
/// file, and the marks are read from it each time the menu opens, because a
/// mute ends by itself and the file can be edited by hand.
/// </summary>
internal sealed class TrayMenu : ContextMenuStrip
{
    private readonly string settingsFile;
    private readonly RollingLog log;
    private readonly ToolStripMenuItem muteForAnHour;
    private readonly ToolStripMenuItem muteUntilTurnedBackOn;
    private readonly ToolStripMenuItem volume = new("Volume");
    private readonly ToolStripMenuItem startWithWindows;

    /// <param name="play">Plays a chime at once, as a sample of a notice's.</param>
    public TrayMenu(string settingsFile, RollingLog log, Action<Chime, NotifierSettings> play, Action exit)
    {
        this.settingsFile = settingsFile;
        this.log = log;

        muteForAnHour = Item("", () => Mute(muteForAnHour!, DateTimeOffset.Now.AddHours(1)));
        muteUntilTurnedBackOn = Item("Mute until turned back on", () => Mute(muteUntilTurnedBackOn!, NotifierSettings.UntilTurnedBackOn));
        for (var percent = 10; percent <= 100; percent += 10)
        {
            var chosen = percent;
            var item = Item($"{percent}%", () => play(Chime.NeedsInput, Change(settings => settings with { Volume = chosen })));
            item.Tag = percent;
            volume.DropDownItems.Add(item);
        }
        startWithWindows = Item("Start with Windows", () =>
        {
            var on = !startWithWindows!.Checked;
            // The file first: where the key then fails, the mark still lets a person take it back.
            Change(settings => settings with { StartWithWindows = on });
            Core.StartWithWindows.Set(on, Environment.ProcessPath!);
        });

        Items.AddRange([
            muteForAnHour,
            muteUntilTurnedBackOn,
            volume,
            // Shown while muted too: a person asked for this one.
            Item("Send a test notification", () =>
            {
                play(Chime.NeedsInput, NotifierSettings.Load(settingsFile, out _));
                Toast.Show("Dabbler Notifier", "This is a test. A session that needs you, or ends, looks like this.", "test");
            }),
            new ToolStripSeparator(),
            startWithWindows,
            // Notepad by name: a machine may have nothing chosen to open a .log file with.
            Item("Open the log", () => Process.Start("notepad.exe", [log.Path]).Dispose()),
            new ToolStripSeparator(),
            Item("Exit", exit),
        ]);
        ShowChoices();
        Opening += (_, _) => ShowChoices();
    }

    private void ShowChoices()
    {
        var settings = NotifierSettings.Load(settingsFile, out _);
        var muted = settings.IsMuted(DateTimeOffset.Now);
        var forGood = settings.MutedUntil == NotifierSettings.UntilTurnedBackOn;
        muteUntilTurnedBackOn.Checked = muted && forGood;
        muteForAnHour.Checked = muted && !forGood;
        muteForAnHour.Text = muteForAnHour.Checked ? $"Muted until {settings.MutedUntil!.Value.ToLocalTime():t}" : "Mute for an hour";
        foreach (ToolStripMenuItem item in volume.DropDownItems) item.Checked = settings.Volume == (int)item.Tag!;
        startWithWindows.Checked = settings.StartWithWindows;
    }

    // Choosing the mute that is on turns it off.
    private void Mute(ToolStripMenuItem item, DateTimeOffset until) =>
        Change(settings => settings with { MutedUntil = item.Checked ? null : until });

    private NotifierSettings Change(Func<NotifierSettings, NotifierSettings> choice) => NotifierSettings.Change(settingsFile, choice);

    private ToolStripMenuItem Item(string text, Action chosen)
    {
        var item = new ToolStripMenuItem(text);
        item.Click += (_, _) =>
        {
            try
            {
                chosen();
            }
            catch (Exception error)
            {
                log.Write($"{item.Text}: {error.Message}");
                MessageBox.Show($"{item.Text} did not work.\n\n{error.Message}", "Dabbler Notifier", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
        };
        return item;
    }
}
