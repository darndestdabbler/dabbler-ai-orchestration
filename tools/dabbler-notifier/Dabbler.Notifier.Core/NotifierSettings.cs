using System.Text.Json;

namespace Dabbler.Notifier.Core;

/// <summary>What the person chose, one JSON file under their roaming app data.</summary>
/// <param name="NeedsInputChime">A WAV file of their own for a pause or an overdue instruction; null is Dabbler's.</param>
/// <param name="EndedChime">The same, for a session that ended.</param>
/// <param name="Volume">Percent, from 10 to 100.</param>
public sealed record NotifierSettings(string? NeedsInputChime = null, string? EndedChime = null, int Volume = 50)
{
    private static readonly JsonSerializerOptions Json = new() { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

    /// <summary>
    /// The settings in <paramref name="path"/>, or the defaults where there is
    /// no file or it cannot be used; <paramref name="problem"/> says why.
    /// </summary>
    public static NotifierSettings Load(string path, out string? problem)
    {
        problem = null;
        try
        {
            var settings = JsonSerializer.Deserialize<NotifierSettings>(File.ReadAllText(path), Json);
            if (settings is { Volume: >= 10 and <= 100 }) return settings;
            problem = $"the settings in {path} are not used: `volume` is not from 10 to 100";
        }
        catch (Exception missing) when (missing is FileNotFoundException or DirectoryNotFoundException)
        {
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException or JsonException)
        {
            problem = $"the settings in {path} are not used: {error.Message}";
        }
        return new NotifierSettings();
    }
}
