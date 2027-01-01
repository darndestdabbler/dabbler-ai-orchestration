using System.Buffers.Binary;

namespace Dabbler.Notifier.Core;

/// <summary>The sound of a chime at a volume, ready to play from memory.</summary>
public static class ChimeSound
{
    private const int HeaderBytes = 44;

    /// <summary>
    /// The chime the settings name, or Dabbler's own where they name none or
    /// theirs cannot be used; <paramref name="problem"/> says which and why.
    /// </summary>
    public static byte[] Load(Chime chime, NotifierSettings settings, out string? problem)
    {
        problem = null;
        var file = chime == Chime.Ended ? settings.EndedChime : settings.NeedsInputChime;
        if (!string.IsNullOrEmpty(file))
        {
            try
            {
                return AtVolume(File.ReadAllBytes(file), settings.Volume);
            }
            catch (Exception error) when (error is IOException or UnauthorizedAccessException or ArgumentException or NotSupportedException or FormatException)
            {
                problem = $"the chime {file} cannot be used, so Dabbler's own is played: {error.Message}";
            }
        }
        return AtVolume(Own(chime), settings.Volume);
    }

    /// <summary>Dabbler's own chime, as its file is.</summary>
    public static byte[] Own(Chime chime)
    {
        using var file = typeof(ChimeSound).Assembly.GetManifestResourceStream(chime == Chime.Ended ? "ended.wav" : "needs-input.wav")!;
        var wav = new byte[file.Length];
        file.ReadExactly(wav);
        return wav;
    }

    /// <summary>
    /// A 16-bit PCM WAV with its samples lowered by 3 dB for each 10 percent
    /// below 100. It is written anew, its lengths taken from the bytes there
    /// are, because what plays it from memory trusts the lengths it is told.
    /// </summary>
    public static byte[] AtVolume(byte[] wav, int percent)
    {
        var (format, samples) = Read(wav);
        var sound = new byte[HeaderBytes + samples.Count];
        "RIFF"u8.CopyTo(sound);
        BinaryPrimitives.WriteInt32LittleEndian(sound.AsSpan(4), sound.Length - 8);
        "WAVEfmt "u8.CopyTo(sound.AsSpan(8));
        BinaryPrimitives.WriteInt32LittleEndian(sound.AsSpan(16), format.Length);
        format.CopyTo(sound.AsSpan(20));
        "data"u8.CopyTo(sound.AsSpan(36));
        BinaryPrimitives.WriteInt32LittleEndian(sound.AsSpan(40), samples.Count);

        var gain = Math.Pow(10, -3 * ((100 - percent) / 10.0) / 20);
        for (var at = 0; at < samples.Count; at += 2)
        {
            var sample = BinaryPrimitives.ReadInt16LittleEndian(samples.AsSpan(at));
            BinaryPrimitives.WriteInt16LittleEndian(sound.AsSpan(HeaderBytes + at), (short)Math.Round(sample * gain));
        }
        return sound;
    }

    /// <summary>How long a sound that <see cref="AtVolume"/> made plays.</summary>
    public static TimeSpan Length(byte[] sound)
    {
        var bytesPerSecond = (double)BinaryPrimitives.ReadUInt32LittleEndian(sound.AsSpan(24)) * BinaryPrimitives.ReadUInt16LittleEndian(sound.AsSpan(32));
        return bytesPerSecond == 0 ? TimeSpan.Zero : TimeSpan.FromSeconds((sound.Length - HeaderBytes) / bytesPerSecond);
    }

    private static (byte[] Format, ArraySegment<byte> Samples) Read(byte[] wav)
    {
        if (wav.Length < 12 || !wav.AsSpan(0, 4).SequenceEqual("RIFF"u8) || !wav.AsSpan(8, 4).SequenceEqual("WAVE"u8))
            throw new FormatException("it is not a WAV file");
        byte[]? format = null;
        for (long at = 12; at + 8 <= wav.Length;)
        {
            var name = wav.AsSpan((int)at, 4);
            var length = BinaryPrimitives.ReadUInt32LittleEndian(wav.AsSpan((int)at + 4));
            var body = new ArraySegment<byte>(wav, (int)at + 8, (int)Math.Min(length, wav.Length - at - 8));
            if (name.SequenceEqual("fmt "u8) && body.Count >= 16) format = body[..16].ToArray();
            if (name.SequenceEqual("data"u8) && format is not null)
            {
                var channels = BinaryPrimitives.ReadUInt16LittleEndian(format.AsSpan(2));
                var pcm = BinaryPrimitives.ReadUInt16LittleEndian(format) == 1;
                var frame = BinaryPrimitives.ReadUInt16LittleEndian(format.AsSpan(12));
                var bits = BinaryPrimitives.ReadUInt16LittleEndian(format.AsSpan(14));
                if (!pcm || bits != 16 || channels == 0 || frame != channels * 2) throw new FormatException("it is not 16-bit PCM");
                return (format, body[..(body.Count - body.Count % frame)]);
            }
            at += 8 + length + length % 2;
        }
        throw new FormatException("it has no sound in it");
    }
}
