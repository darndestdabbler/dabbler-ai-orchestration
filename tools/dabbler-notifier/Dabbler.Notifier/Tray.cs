using Dabbler.Notifier.Core;

namespace Dabbler.Notifier;

/// <summary>The icon by the clock, and what is done with each message while it is there.</summary>
internal sealed class Tray : ApplicationContext
{
    private readonly NoticeRules rules = new();
    private readonly CancellationTokenSource stop = new();
    private readonly NotifyIcon icon;
    private readonly string settingsFile;
    private readonly RollingLog log;

    public Tray(NoticePipe pipe, string settingsFile, RollingLog log)
    {
        this.settingsFile = settingsFile;
        this.log = log;
        var menu = new ContextMenuStrip();
        menu.Items.Add("Exit", null, (_, _) => ExitThread());
        icon = new NotifyIcon
        {
            Icon = Icon.ExtractAssociatedIcon(Environment.ProcessPath!),
            Text = "Dabbler Notifier",
            ContextMenuStrip = menu,
            Visible = true,
        };
        log.Write("started");
        Listen(pipe);
    }

    // Not a task, so that a failure nobody foresaw is shown and not lost.
    private async void Listen(NoticePipe pipe) =>
        await pipe.Listen(Receive, reason => log.Write($"dropped: {reason}"), stop.Token);

    private void Receive(byte[] message)
    {
        var answer = rules.Receive(message, TimeSpan.FromMilliseconds(Environment.TickCount64));
        if (answer.Notice is not { } notice)
        {
            log.Write($"dropped: {answer.Dropped}");
            return;
        }
        log.Write($"received {notice.Event} from {notice.Host}, {notice.Title}: {notice.Body}");
        try
        {
            Toast.Show(notice);
        }
        catch (Exception error)
        {
            // Whatever keeps Windows from showing it, the chime is still owed.
            log.Write($"not shown: {error.Message}");
        }
        if (answer.Chime is not { } chime) return;
        var settings = NotifierSettings.Load(settingsFile, out var unused);
        if (unused is not null) log.Write(unused);
        var sound = ChimeSound.Load(chime, settings, out var problem);
        if (problem is not null) log.Write(problem);
        if (!Speaker.Play(sound)) log.Write("the chime could not be played");
    }

    protected override void ExitThreadCore()
    {
        stop.Cancel();
        icon.Dispose();
        log.Write("exited");
        base.ExitThreadCore();
    }
}
