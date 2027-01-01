namespace Dabbler.Notifier.Core;

/// <summary>
/// Gives each notice's chime to its own pop-up. Windows shows one pop-up at a
/// time and holds the next until it has gone, so a chime waits as its pop-up
/// does.
/// </summary>
/// <remarks>
/// Every sound is one <see cref="ChimeSound"/> made, every time is of one clock
/// that only goes forward, and a pop-up is whatever object the caller has for it.
/// </remarks>
public sealed class ChimeTurns
{
    // Longer than Windows leaves a pop-up up unless told otherwise. It may say
    // nothing of one it never showed.
    private static readonly TimeSpan Limit = TimeSpan.FromSeconds(10);

    private readonly Queue<(object PopUp, byte[] Sound)> waiting = new();
    private object? up;
    private TimeSpan upUntil;
    private TimeSpan soundUntil;

    public bool IsWaiting => waiting.Count > 0;

    /// <summary>A notice's chime: the sound to play now, or null where its pop-up waits for its turn.</summary>
    public byte[]? Ask(object popUp, byte[] sound, TimeSpan now)
    {
        waiting.Enqueue((popUp, sound));
        return Due(now);
    }

    /// <summary>The next sound that waited, once its turn has come.</summary>
    public byte[]? Due(TimeSpan now)
    {
        if (!IsWaiting || (up is not null && now < upUntil) || now < soundUntil) return null;
        (up, var sound) = waiting.Dequeue();
        upUntil = now + Limit;
        return AtOnce(sound, now);
    }

    /// <summary>Windows says a pop-up has gone. It says so of old ones too, which changes nothing.</summary>
    public void Gone(object popUp)
    {
        if (ReferenceEquals(up, popUp)) up = null;
    }

    /// <summary>A sample, played whatever is playing; a chime that waits does not cut it off.</summary>
    public byte[] AtOnce(byte[] sound, TimeSpan now)
    {
        soundUntil = now + ChimeSound.Length(sound);
        return sound;
    }

    /// <summary>Forgets the chimes that wait.</summary>
    public void Silence() => waiting.Clear();
}
