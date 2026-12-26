using Xunit;

namespace Dabbler.Notifier.Core.Tests;

public sealed class NotifierSettingsTests : IDisposable
{
    private readonly TempFolder folder = new();

    public void Dispose() => folder.Dispose();

    private NotifierSettings Load(string? json, out string? problem)
    {
        if (json is not null) File.WriteAllText(folder.File("settings.json"), json);
        return NotifierSettings.Load(folder.File("settings.json"), out problem);
    }

    [Fact]
    public void Load_is_50_percent_and_Dabblers_own_chimes_where_there_is_no_file()
    {
        Assert.Equal(new NotifierSettings(null, null, 50), Load(null, out var problem));
        Assert.Null(problem);
    }

    [Fact]
    public void Load_reads_the_two_chimes_and_the_volume()
    {
        var settings = Load("""{"needs_input_chime":"C:\\a.wav","ended_chime":"C:\\b.wav","volume":80}""", out var problem);

        Assert.Equal(new NotifierSettings(@"C:\a.wav", @"C:\b.wav", 80), settings);
        Assert.Null(problem);
        Assert.Equal(new NotifierSettings(null, @"C:\b.wav", 50), Load("""{"ended_chime":"C:\\b.wav"}""", out _));
    }

    [Theory]
    [InlineData("{")]
    [InlineData("null")]
    [InlineData("""{"volume":0}""")]
    [InlineData("""{"volume":"loud"}""")]
    public void Load_is_the_defaults_where_the_file_cannot_be_used_and_says_so(string json)
    {
        Assert.Equal(new NotifierSettings(), Load(json, out var problem));
        Assert.Contains("settings.json", problem);
    }

    [Fact]
    public void IsMuted_ends_after_the_hour_and_until_turned_back_on_does_not()
    {
        var now = new DateTimeOffset(2026, 12, 26, 9, 0, 0, TimeSpan.FromHours(-5));
        var hour = Saved(settings => settings with { MutedUntil = now.AddHours(1) });
        var untilTurnedBackOn = Saved(settings => settings with { MutedUntil = NotifierSettings.UntilTurnedBackOn });

        Assert.True(hour.IsMuted(now.AddMinutes(59)));
        Assert.False(hour.IsMuted(now.AddHours(1)));
        Assert.True(untilTurnedBackOn.IsMuted(now.AddYears(10)));
        Assert.False(Saved(settings => settings with { MutedUntil = null }).IsMuted(now));
    }

    [Fact]
    public void Change_writes_the_volume_chosen_and_the_next_chime_plays_at_it()
    {
        Load("""{"ended_chime":"C:\\b.wav"}""", out _);

        var settings = Saved(settings => settings with { Volume = 30 });

        Assert.Equal(new NotifierSettings(null, @"C:\b.wav", 30), settings);
        Assert.Equal(ChimeSound.AtVolume(ChimeSound.Own(Chime.NeedsInput), 30), ChimeSound.Load(Chime.NeedsInput, settings, out _));
    }

    [Fact]
    public void Change_keeps_a_copy_of_a_file_it_could_not_use()
    {
        Load("{ by hand", out _);

        Assert.Equal(80, Saved(settings => settings with { Volume = 80 }).Volume);
        Assert.Equal("{ by hand", File.ReadAllText(folder.File("settings.json.unused")));
    }

    // What the file holds after the choice, read as the next message reads it.
    private NotifierSettings Saved(Func<NotifierSettings, NotifierSettings> choice)
    {
        NotifierSettings.Change(folder.File("settings.json"), choice);
        var settings = Load(null, out var problem);
        Assert.Null(problem);
        return settings;
    }
}
