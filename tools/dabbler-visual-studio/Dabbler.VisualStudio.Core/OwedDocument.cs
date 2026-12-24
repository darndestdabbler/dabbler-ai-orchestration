using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Linq;
using Newtonsoft.Json;

namespace Dabbler.VisualStudio.Core
{
    /// <summary>
    /// What a person owes, as `dabbler view owed` prints it
    /// (packages/router/schemas/owed.schema.json). Which items there are,
    /// their words and their ways on are the router's: these types carry them.
    /// </summary>
    public sealed class OwedDocument
    {
        /// <summary>The one shape this extension reads.</summary>
        public const int ReadableSchemaVersion = 1;

        [JsonProperty("schemaVersion")]
        public int SchemaVersion { get; private set; }

        /// <summary>What the list is called, naming the session where every item concerns one.</summary>
        [JsonProperty("title")]
        public string Title { get; private set; } = "";

        [JsonProperty("groups")]
        public IReadOnlyList<OwedGroup> Groups { get; private set; } = null!;

        /// <summary>
        /// One line the router printed, as a document; a <see cref="FormatException"/>
        /// naming the problem where it is not one, or is in a shape other than
        /// <see cref="ReadableSchemaVersion"/>.
        /// </summary>
        public static OwedDocument Parse(string json)
        {
            OwedDocument? document;
            try
            {
                document = JsonConvert.DeserializeObject<OwedDocument>(json);
            }
            catch (JsonException error)
            {
                throw new FormatException($"The router printed something that is not the list of what is waiting on you: {error.Message}", error);
            }
            if (document == null || document.Groups == null)
            {
                throw new FormatException("The router printed something that is not the list of what is waiting on you: it has no groups.");
            }
            if (document.SchemaVersion != ReadableSchemaVersion)
            {
                throw new FormatException($"The router printed the list of what is waiting on you in shape {document.SchemaVersion}, and this extension reads shape {ReadableSchemaVersion}: update the extension or the router so they match.");
            }
            return document;
        }
    }

    /// <summary>Items of one sort, under the name they are shown by.</summary>
    public sealed class OwedGroup
    {
        [JsonProperty("title")]
        public string Title { get; private set; } = "";

        [JsonProperty("items")]
        public IReadOnlyList<OwedItem> Items { get; private set; } = Array.Empty<OwedItem>();
    }

    /// <summary>One thing a person owes, and its ways on.</summary>
    public sealed class OwedItem
    {
        [JsonProperty("id")]
        public string Id { get; private set; } = "";

        [JsonProperty("sessionNumber")]
        public int SessionNumber { get; private set; }

        /// <summary>What is owed, in one plain sentence.</summary>
        [JsonProperty("sentence")]
        public string Sentence { get; private set; } = "";

        [JsonProperty("since")]
        public DateTimeOffset Since { get; private set; }

        /// <summary>What happened and who acts next.</summary>
        [JsonProperty("detail")]
        public string Detail { get; private set; } = "";

        /// <summary>The whole of it, as markdown.</summary>
        [JsonProperty("page")]
        public string Page { get; private set; } = "";

        [JsonProperty("ways")]
        public IReadOnlyList<OwedWay> Ways { get; private set; } = Array.Empty<OwedWay>();

        /// <summary>Which session it concerns and when it began, on this machine's clock.</summary>
        public string Description => $"session {SessionNumber}, since {Since.ToLocalTime():g}";

        /// <summary>The item as a screen reader says it.</summary>
        public override string ToString() => $"{Sentence} {Description}";
    }

    /// <summary>One way on from an item: the command it runs and what a person gives first.</summary>
    public sealed class OwedWay
    {
        [JsonProperty("title")]
        public string Title { get; private set; } = "";

        /// <summary>What choosing it costs or gives up.</summary>
        [JsonProperty("cost")]
        public string Cost { get; private set; } = "";

        /// <summary>The command as the stop's message prints it.</summary>
        [JsonProperty("command")]
        public string Command { get; private set; } = "";

        [JsonProperty("argv")]
        public IReadOnlyList<string> Argv { get; private set; } = Array.Empty<string>();

        /// <summary>person, or ai where the session's AI runs the command in its own chat.</summary>
        [JsonProperty("by")]
        public string By { get; private set; } = "person";

        /// <summary>The Work Explorer action this is, run in the command's place; null where it is none.</summary>
        [JsonProperty("action")]
        public string? Action { get; private set; }

        /// <summary>A command that changes nothing, whose output the person reads before the blanks are asked.</summary>
        [JsonProperty("preview")]
        public IReadOnlyList<string>? Preview { get; private set; }

        [JsonProperty("blanks")]
        public IReadOnlyList<OwedBlank> Blanks { get; private set; } = Array.Empty<OwedBlank>();

        /// <summary>Whether the command is run by the session's AI and never from here.</summary>
        public bool IsTheAis => By == "ai";

        /// <summary>Whether the command carries the session on by itself, for as long as the session takes.</summary>
        public bool CarriesOn => Argv.Count > 2 && Argv[1] == "session" && (Argv[2] == "run" || Argv[2] == "drive");

        /// <summary>Whether the command needs a terminal: it reads a key with the echo off, or runs for the whole session.</summary>
        public bool NeedsTerminal => CarriesOn || (Argv.Count > 1 && Argv[1] == "auth");

        /// <summary>
        /// The router arguments this runs (its argv without the leading
        /// `dabbler`), each blank replaced whole by what
        /// <paramref name="ask"/> answers for it; null, so nothing runs, where
        /// one is dismissed or left empty. With no blank to fill in,
        /// <paramref name="confirm"/> is asked instead: a click alone runs nothing.
        /// </summary>
        public IReadOnlyList<string>? Arguments(Func<bool> confirm, Func<OwedBlank, string?> ask)
        {
            if (Blanks.Count == 0 && !confirm()) return null;
            var args = Argv.Skip(1).ToList();
            foreach (var blank in Blanks)
            {
                var given = ask(blank)?.Trim();
                if (string.IsNullOrEmpty(given)) return null;
                for (var at = 0; at < args.Count; at++)
                {
                    if (args[at] == blank.Token) args[at] = given!;
                }
            }
            return args;
        }
    }

    /// <summary>Something a person fills in before a command runs.</summary>
    public sealed class OwedBlank
    {
        [JsonProperty("token")]
        public string Token { get; private set; } = "";

        [JsonProperty("prompt")]
        public string Prompt { get; private set; } = "";
    }

    /// <summary>The list as a window shows it: its title and the groups that hold something, and nothing at all while none does.</summary>
    public sealed class OwedList : INotifyPropertyChanged
    {
        public event PropertyChangedEventHandler? PropertyChanged;

        public string Title { get; private set; } = "";

        public IReadOnlyList<OwedGroup> Groups { get; private set; } = Array.Empty<OwedGroup>();

        /// <summary>Whether the window shows the list.</summary>
        public bool IsShown => Groups.Count > 0;

        /// <summary>Shows <paramref name="document"/>'s items; null empties the list.</summary>
        public void Show(OwedDocument? document)
        {
            Title = document?.Title ?? "";
            Groups = document?.Groups.Where(group => group.Items.Count > 0).ToList() ?? new List<OwedGroup>();
            PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(nameof(Title)));
            PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(nameof(Groups)));
            PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(nameof(IsShown)));
        }
    }
}
