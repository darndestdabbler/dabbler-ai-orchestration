using Dabbler.Notifier.Core;

namespace Dabbler.Notifier;

internal static class Program
{
    private const string Folder = "Dabbler Notifier";

    [STAThread]
    private static int Main()
    {
        // `Local` is this desktop's own: another person signed in has theirs.
        using var one = new Mutex(initiallyOwned: false, @"Local\DabblerNotifier", out var first);
        if (!first) return 0;

        ApplicationConfiguration.Initialize();
        var log = new RollingLog(InFolder(Environment.SpecialFolder.LocalApplicationData, "notifier.log"));
        NoticePipe pipe;
        try
        {
            pipe = new NoticePipe();
        }
        catch (IOException taken)
        {
            log.Write($"not started: {taken.Message}");
            MessageBox.Show(
                $"{taken.Message}\n\nThe Notifier may be running already for another person signed in to this computer.",
                "Dabbler Notifier", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }

        using (pipe)
        {
            // Set before the pipe is listened to, so every message is taken on this thread.
            SynchronizationContext.SetSynchronizationContext(new WindowsFormsSynchronizationContext());
            AppIdentity.Register(log);
            Application.Run(new Tray(pipe, InFolder(Environment.SpecialFolder.ApplicationData, "settings.json"), log));
        }
        return 0;
    }

    private static string InFolder(Environment.SpecialFolder parent, string name) =>
        Path.Combine(Environment.GetFolderPath(parent), Folder, name);
}
