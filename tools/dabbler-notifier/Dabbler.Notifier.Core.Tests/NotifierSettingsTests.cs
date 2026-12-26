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
}
