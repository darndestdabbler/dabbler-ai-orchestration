using System.Text;

namespace Dabbler.Notifier.Core;

/// <summary>One log file that drops its oldest half when it would pass its cap.</summary>
public sealed class RollingLog(string path, int maxBytes = 1024 * 1024)
{
    // A message is at most 4 KB, and a log line needs no more of it than this.
    private const int MaxLine = 1000;

    public string Path => path;

    /// <summary>Adds one line. A log that cannot be written stops nothing.</summary>
    public void Write(string text)
    {
        var line = Encoding.UTF8.GetBytes($"{DateTimeOffset.Now:yyyy-MM-dd HH:mm:ss zzz} {DesktopNotice.Plain(text, MaxLine)}{Environment.NewLine}");
        try
        {
            Directory.CreateDirectory(System.IO.Path.GetDirectoryName(path)!);
            var file = new FileInfo(path);
            if (file.Exists && file.Length + line.Length > maxBytes) DropOldest();
            using var log = new FileStream(path, FileMode.Append, FileAccess.Write, FileShare.ReadWrite);
            log.Write(line);
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
        }
    }

    private void DropOldest()
    {
        var kept = File.ReadAllBytes(path).AsSpan();
        kept = kept[^Math.Min(kept.Length, maxBytes / 2)..];
        File.WriteAllBytes(path, kept[(kept.IndexOf((byte)'\n') + 1)..]);
    }
}
