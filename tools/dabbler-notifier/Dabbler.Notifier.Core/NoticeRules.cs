namespace Dabbler.Notifier.Core;

/// <summary>Which of the two sounds a notice has.</summary>
public enum Chime
{
    NeedsInput,
    Ended,
}

/// <summary>What to do with one message: show <paramref name="Notice"/>, or drop it for <paramref name="Dropped"/>.</summary>
/// <param name="Chime">The sound to play with it; null where one played less than a second ago.</param>
public sealed record NoticeAnswer(DesktopNotice? Notice, Chime? Chime, string? Dropped);

/// <summary>
/// Decides what each message becomes. Not safe across threads: the caller
/// hands it one message at a time.
/// </summary>
public sealed class NoticeRules
{
    // Two Dabbler terminals watching one repository each send the same notice.
    private static readonly TimeSpan RepeatWindow = TimeSpan.FromSeconds(10);
    private static readonly TimeSpan BetweenChimes = TimeSpan.FromSeconds(1);

    private readonly Dictionary<(string Repo, string Session, string Event, string? Stop), TimeSpan> shown = [];
    private TimeSpan? lastChime;

    /// <param name="now">Any clock that only goes forward.</param>
    public NoticeAnswer Receive(ReadOnlySpan<byte> message, TimeSpan now)
    {
        var notice = DesktopNotice.Parse(message, out var reason);
        if (notice is null) return new NoticeAnswer(null, null, reason);

        foreach (var (old, at) in shown)
        {
            if (now - at >= RepeatWindow) shown.Remove(old);
        }
        if (!shown.TryAdd((notice.Repo, notice.Session, notice.Event, notice.Stop), now))
            return new NoticeAnswer(null, null, $"it repeats {notice.Event} of {notice.Title}, less than {RepeatWindow.TotalSeconds:0} seconds old");

        if (now - lastChime < BetweenChimes) return new NoticeAnswer(notice, null, null);
        lastChime = now;
        return new NoticeAnswer(notice, notice.Event == "ended" ? Chime.Ended : Chime.NeedsInput, null);
    }
}
