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
        icon = new NotifyIcon
        {
            Icon = Icon.ExtractAssociatedIcon(Environment.ProcessPath!),
            Text = "Dabbler Notifier",
            ContextMenuStrip = new TrayMenu(settingsFile, log, Play, ExitThread),
            Visible = true,
        };
        log.Write("started");
        KeepStartingWithWindows();
        Listen(pipe);
    }

    // Written again at every start, because the program may have been moved.
    private void KeepStartingWithWindows()
    {
        if (!NotifierSettings.Load(settingsFile, out _).StartWithWindows) return;
        try
        {
            StartWithWindows.Set(true, Environment.ProcessPath!);
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException or System.Security.SecurityException)
        {
            log.Write($"start with Windows could not be set: {error.Message}");
        }
    }

    // Not a task, so that a failure nobody foresaw is shown and not lost.
    private async void Listen(NoticePipe pipe) =>
        await pipe.Listen(Receive, reason => log.Write($"dropped: {reason}"), stop.Token);

    private void Receive(byte[] message)
    {
        var settings = NotifierSettings.Load(settingsFile, out var unused);
        if (unused is not null) log.Write(unused);
        var answer = rules.Receive(message, TimeSpan.FromMilliseconds(Environment.TickCount64), settings.IsMuted(DateTimeOffset.Now));
        log.Write(answer.Log);
        if (answer.Notice is not { } notice) return;
        try
        {
            Toast.Show(notice.Title, notice.Body, notice.Entry, notice.Click);
        }
        catch (Exception error)
        {
            // Whatever keeps Windows from showing it, the chime is still owed.
            log.Write($"not shown: {error.Message}");
        }
        if (answer.Chime is { } chime) Play(chime, settings);
    }

    private void Play(Chime chime, NotifierSettings settings)
    {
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
