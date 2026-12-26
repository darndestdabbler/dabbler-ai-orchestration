using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Xml;

namespace Dabbler.Notifier.Core;

/// <summary>
/// One message from the pipe, as `desktop-notice.schema.json` defines it.
/// Any signed-in account can write one, so its text is only ever shown.
/// </summary>
public sealed record DesktopNotice(
    string Event,
    string Session,
    string Repo,
    string Workspace,
    string Host,
    string Message,
    string? Stop,
    string? Outcome)
{
    /// <summary>The most one message may be, in bytes, its newline included.</summary>
    public const int MaxBytes = 4096;

    // Windows refuses a toast of more than 5 KB and shows about four lines of one.
    private const int MaxName = 80;
    private const int MaxBody = 500;

    // One more than Windows allows a folder's name, so no real one is cut.
    private const int MaxFolder = 256;

    private static readonly UTF8Encoding StrictUtf8 = new(encoderShouldEmitUTF8Identifier: false, throwOnInvalidBytes: true);

    public string Title => $"{Plain(Repo, MaxName)} — session {Plain(Session, MaxName)}";

    public string Body => Plain(Message, MaxBody);

    /// <summary>
    /// The notice's entry in the notification center. A session has one, so a
    /// newer notice takes the older one's place and an end takes the pause's.
    /// Hashed because Windows caps the length of an entry's tag.
    /// </summary>
    public string Entry => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes($"{Repo}\0{Session}")))[..32];

    /// <summary>
    /// What a click on the notice carries: the folder its window has open, or
    /// nothing where the notice did not come from VS Code.
    /// </summary>
    public string Click => Host == "vscode" ? Plain(Workspace, MaxFolder) : "";

    /// <summary>The notice, or null with the reason it is dropped.</summary>
    public static DesktopNotice? Parse(ReadOnlySpan<byte> message, out string reason)
    {
        reason = "";
        if (message.Length > MaxBytes)
        {
            reason = $"it is longer than {MaxBytes} bytes";
            return null;
        }
        if (message.IsEmpty || message[^1] != (byte)'\n')
        {
            reason = "it does not end in a newline";
            return null;
        }
        try
        {
            using var document = JsonDocument.Parse(
                StrictUtf8.GetString(message),
                new JsonDocumentOptions { AllowDuplicateProperties = false });
            return Read(document.RootElement);
        }
        catch (FormatException problem)
        {
            reason = problem.Message;
        }
        // InvalidOperationException is a string holding half of a surrogate pair.
        catch (Exception problem) when (problem is JsonException or DecoderFallbackException or InvalidOperationException)
        {
            reason = "it is not JSON in UTF-8";
        }
        return null;
    }

    private static DesktopNotice Read(JsonElement root)
    {
        if (root.ValueKind != JsonValueKind.Object) throw new FormatException("it is not a JSON object");
        if (!root.TryGetProperty("v", out var v) || v.ValueKind != JsonValueKind.Number || !v.TryGetInt32(out var version))
            throw new FormatException("`v` is not a whole number");
        if (version != 1) throw new FormatException($"contract version {version} is not known");

        // Required and never shown, so it is checked and not kept.
        Required(root, "at");
        var host = Required(root, "host");
        if (host is not ("vscode" or "visualstudio" or "cli")) throw new FormatException("`host` is not one the contract names");
        return new DesktopNotice(
            Required(root, "event"),
            Required(root, "session"),
            Required(root, "repo"),
            Required(root, "workspace"),
            host,
            Text(root, "message") ?? throw new FormatException("`message` is missing"),
            Text(root, "stop"),
            Text(root, "outcome"));
    }

    private static string Required(JsonElement root, string name) =>
        Text(root, name) is { Length: > 0 } text ? text : throw new FormatException($"`{name}` is missing or empty");

    private static string? Text(JsonElement root, string name)
    {
        if (!root.TryGetProperty(name, out var value)) return null;
        return value.ValueKind == JsonValueKind.String ? value.GetString() : throw new FormatException($"`{name}` is not text");
    }

    /// <summary>
    /// One line of at most <paramref name="max"/> characters, with nothing in
    /// it that a toast's XML refuses or that starts a new line in the log.
    /// </summary>
    internal static string Plain(string text, int max)
    {
        var plain = new StringBuilder(Math.Min(text.Length, max));
        foreach (var rune in text.EnumerateRunes())
        {
            if (plain.Length + rune.Utf16SequenceLength > max - 1)
            {
                plain.Append('…');
                break;
            }
            var unshowable = rune.IsBmp && (Rune.IsControl(rune) || rune.Value is 0x2028 or 0x2029 || !XmlConvert.IsXmlChar((char)rune.Value));
            plain.Append(unshowable ? " " : rune.ToString());
        }
        return plain.ToString();
    }
}
