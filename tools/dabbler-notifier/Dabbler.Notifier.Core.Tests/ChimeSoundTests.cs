using System.Buffers.Binary;
using Xunit;

namespace Dabbler.Notifier.Core.Tests;

public sealed class ChimeSoundTests : IDisposable
{
    private readonly TempFolder folder = new();

    public void Dispose() => folder.Dispose();

    /// <summary>A WAV holding these samples, one channel at 8 kHz.</summary>
    private static byte[] Wav(short[] samples, short bits = 16, uint? dataLength = null)
    {
        using var stream = new MemoryStream();
        using var writer = new BinaryWriter(stream);
        writer.Write("RIFF"u8);
        writer.Write(36 + samples.Length * 2);
        writer.Write("WAVEfmt "u8);
        writer.Write(16);
        writer.Write((short)1);
        writer.Write((short)1);
        writer.Write(8000);
        writer.Write(8000 * bits / 8);
        writer.Write((short)(bits / 8));
        writer.Write(bits);
        // A chunk nobody plays, of an odd length, between the two that matter.
        writer.Write("LIST"u8);
        writer.Write(3);
        writer.Write(new byte[4]);
        writer.Write("data"u8);
        writer.Write(dataLength ?? (uint)samples.Length * 2);
        foreach (var sample in samples) writer.Write(sample);
        return stream.ToArray();
    }

    private static short[] Samples(byte[] sound)
    {
        Assert.Equal(sound.Length - 44, BinaryPrimitives.ReadInt32LittleEndian(sound.AsSpan(40)));
        return Enumerable.Range(0, (sound.Length - 44) / 2).Select(at => BinaryPrimitives.ReadInt16LittleEndian(sound.AsSpan(44 + at * 2))).ToArray();
    }

    [Fact]
    public void Length_is_the_time_the_samples_take() =>
        Assert.Equal(TimeSpan.FromSeconds(0.5), ChimeSound.Length(ChimeSound.AtVolume(Wav(new short[4000]), 50)));

    [Fact]
    public void AtVolume_100_leaves_the_samples_as_the_file_has_them() =>
        Assert.Equal([short.MinValue, -1, 0, 1, short.MaxValue], Samples(ChimeSound.AtVolume(Wav([short.MinValue, -1, 0, 1, short.MaxValue]), 100)));

    [Fact]
    public void AtVolume_lowers_the_samples_by_3_dB_for_each_step_of_10()
    {
        for (var percent = 90; percent >= 10; percent -= 10)
        {
            var lowered = Samples(ChimeSound.AtVolume(Wav([30000, -30000]), percent));

            Assert.Equal(-3.0 * (100 - percent) / 10, 20 * Math.Log10(lowered[0] / 30000.0), 0.01);
            Assert.Equal(-lowered[0], lowered[1]);
        }
    }

    [Fact]
    public void AtVolume_believes_the_bytes_there_are_and_not_the_length_the_file_claims() =>
        Assert.Equal([1, 2], Samples(ChimeSound.AtVolume(Wav([1, 2], dataLength: uint.MaxValue), 100)));

    [Fact]
    public void Load_plays_Dabblers_own_chime_for_each_where_none_is_named()
    {
        var needsInput = ChimeSound.Load(Chime.NeedsInput, new NotifierSettings(Volume: 100), out var problem);
        var ended = ChimeSound.Load(Chime.Ended, new NotifierSettings(Volume: 100), out _);

        Assert.Null(problem);
        Assert.Equal(ChimeSound.AtVolume(ChimeSound.Own(Chime.NeedsInput), 100), needsInput);
        Assert.Equal(ChimeSound.AtVolume(ChimeSound.Own(Chime.Ended), 100), ended);
        // SG-1 is the longer of the two.
        Assert.True(needsInput.Length > ended.Length);
    }

    [Fact]
    public void Load_plays_the_persons_own_file_at_the_volume_they_chose()
    {
        File.WriteAllBytes(folder.File("mine.wav"), Wav([10000]));
        var settings = new NotifierSettings(EndedChime: folder.File("mine.wav"), Volume: 80);

        Assert.Equal([5012], Samples(ChimeSound.Load(Chime.Ended, settings, out var problem)));
        Assert.Null(problem);
    }

    [Fact]
    public void Load_falls_back_to_Dabblers_own_and_says_why()
    {
        File.WriteAllText(folder.File("text.wav"), "not a sound at all");
        File.WriteAllBytes(folder.File("deep.wav"), Wav([1, 2, 3], bits: 24));
        var own = ChimeSound.Load(Chime.Ended, new NotifierSettings(), out _);

        foreach (var (name, why) in new[] { ("absent.wav", "Could not find"), ("text.wav", "not a WAV"), ("deep.wav", "not 16-bit PCM") })
        {
            Assert.Equal(own, ChimeSound.Load(Chime.Ended, new NotifierSettings(EndedChime: folder.File(name)), out var problem));
            Assert.Contains(why, problem);
        }
    }
}
