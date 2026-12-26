using System.Text.Json;

namespace Dabbler.Notifier.Core;

/// <summary>What the person chose, one JSON file under their roaming app data.</summary>
/// <param name="NeedsInputChime">A WAV file of their own for a pause or an overdue instruction; null is Dabbler's.</param>
/// <param name="EndedChime">The same, for a session that ended.</param>
/// <param name="Volume">Percent, from 10 to 100.</param>
/// <param name="MutedUntil">When notices are shown and sounded again; <see cref="UntilTurnedBackOn"/> is never by itself.</param>
/// <param name="StartWithWindows">Whether the program starts when the person signs in.</param>
public sealed record NotifierSettings(
    string? NeedsInputChime = null,
    string? EndedChime = null,
    int Volume = 50,
    DateTimeOffset? MutedUntil = null,
    bool StartWithWindows = false)
{
    public static readonly DateTimeOffset UntilTurnedBackOn = DateTimeOffset.MaxValue;

    private static readonly JsonSerializerOptions Json = new() { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower, WriteIndented = true };

    public bool IsMuted(DateTimeOffset now) => now < MutedUntil;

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

    /// <summary>
    /// Writes one choice to the file, over what it holds now. A file that
    /// cannot be used is copied beside itself first, because a person may have
    /// written it by hand. Throws where the file cannot be written.
    /// </summary>
    public static NotifierSettings Change(string path, Func<NotifierSettings, NotifierSettings> choice)
    {
        var settings = choice(Load(path, out var problem));
        if (problem is not null) File.Copy(path, path + ".unused", overwrite: true);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        File.WriteAllText(path, JsonSerializer.Serialize(settings, Json));
        return settings;
    }
}
