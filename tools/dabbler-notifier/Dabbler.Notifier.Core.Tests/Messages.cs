using System.Text;
using System.Text.Json.Nodes;

namespace Dabbler.Notifier.Core.Tests;

/// <summary>Messages as the router writes them, made from the contract's own examples.</summary>
internal static class Messages
{
    public static JsonObject[] Examples() =>
        JsonNode.Parse(File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "desktop-notice.schema.json")))!["examples"]!
            .AsArray().Select(example => example!.AsObject()).ToArray();

    /// <summary>The contract's example of a pause with some members changed; null removes one.</summary>
    public static byte[] Paused(params (string Name, JsonNode? Value)[] changes)
    {
        var message = Examples().Single(example => (string?)example["event"] == "paused");
        foreach (var (name, value) in changes)
        {
            if (value is null) message.Remove(name);
            else message[name] = value;
        }
        return Line(message.ToJsonString());
    }

    public static byte[] Line(string json) => Encoding.UTF8.GetBytes(json + "\n");
}
