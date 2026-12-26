using System.Text;
using System.Text.Json.Nodes;
using Xunit;

namespace Dabbler.Notifier.Core.Tests;

public sealed class DesktopNoticeTests
{
    [Fact]
    public void Parse_accepts_each_of_the_schemas_examples()
    {
        var examples = Messages.Examples();
        Assert.Equal(["paused", "ended", "instruction-overdue"], examples.Select(example => (string?)example["event"]));
        foreach (var example in examples)
        {
            var notice = DesktopNotice.Parse(Messages.Line(example.ToJsonString()), out var reason);

            Assert.Equal("", reason);
            Assert.Equal(
                new DesktopNotice(
                    (string)example["event"]!, (string)example["session"]!, (string)example["repo"]!, (string)example["workspace"]!,
                    (string)example["host"]!, (string)example["message"]!, (string?)example["stop"], (string?)example["outcome"]),
                notice);
        }
    }

    [Fact]
    public void Parse_ignores_a_member_it_does_not_know() =>
        Assert.NotNull(DesktopNotice.Parse(Messages.Paused(("later", 1)), out _));

    public static TheoryData<byte[], string> Malformed() => new()
    {
        { [], "it does not end in a newline" },
        { Messages.Paused()[..^1], "it does not end in a newline" },
        { Messages.Paused(("message", new string('x', DesktopNotice.MaxBytes))), "it is longer than 4096 bytes" },
        { Messages.Line("paused"), "it is not JSON in UTF-8" },
        { Messages.Line("{\"v\":1}{\"v\":1}"), "it is not JSON in UTF-8" },
        { Messages.Line("{\"v\":1,\"v\":1}"), "it is not JSON in UTF-8" },
        { [.. "{\"v\":1,\"at\":\""u8, 0xFF, .. "\"}\n"u8], "it is not JSON in UTF-8" },
        { Messages.Line("{\"v\":1,\"at\":\"\\ud800\"}"), "it is not JSON in UTF-8" },
        { Messages.Line("[1]"), "it is not a JSON object" },
        { Messages.Paused(("v", null)), "`v` is not a whole number" },
        { Messages.Paused(("v", "1")), "`v` is not a whole number" },
        { Messages.Paused(("v", 2)), "contract version 2 is not known" },
        { Messages.Paused(("event", "")), "`event` is missing or empty" },
        { Messages.Paused(("session", 458)), "`session` is not text" },
        { Messages.Paused(("repo", null)), "`repo` is missing or empty" },
        { Messages.Paused(("workspace", null)), "`workspace` is missing or empty" },
        { Messages.Paused(("host", "emacs")), "`host` is not one the contract names" },
        { Messages.Paused(("message", null)), "`message` is missing" },
        { Messages.Paused(("stop", 1)), "`stop` is not text" },
        { Messages.Paused(("at", null)), "`at` is missing or empty" },
    };

    [Theory]
    [MemberData(nameof(Malformed))]
    public void Parse_drops_what_does_not_match_and_says_why(byte[] message, string reason)
    {
        Assert.Null(DesktopNotice.Parse(message, out var said));
        Assert.Equal(reason, said);
    }

    [Fact]
    public void Title_and_Body_are_the_repository_the_session_and_the_message_as_plain_text()
    {
        var notice = DesktopNotice.Parse(Messages.Paused(("message", "<b>&\u0000one\ntwo 🎵")), out _)!;

        Assert.Equal("shop — session 458", notice.Title);
        Assert.Equal("<b>& one two 🎵", notice.Body);
    }

    [Fact]
    public void Body_is_cut_between_characters()
    {
        var notice = DesktopNotice.Parse(Messages.Paused(("message", string.Concat(Enumerable.Repeat("🎵", 300)))), out _)!;

        Assert.Equal(string.Concat(Enumerable.Repeat("🎵", 249)) + "…", notice.Body);
    }

    [Fact]
    public void Entry_is_the_sessions_one_place_in_the_notification_center()
    {
        string Entry(params (string, JsonNode?)[] changes) => DesktopNotice.Parse(Messages.Paused(changes), out _)!.Entry;
        var paused = Entry();

        Assert.Equal(paused, Entry(("stop", "judgment"), ("message", "A newer pause.")));
        Assert.Equal(paused, Entry(("event", "ended"), ("stop", null), ("outcome", "complete")));
        Assert.NotEqual(paused, Entry(("session", "459")));
        Assert.NotEqual(paused, Entry(("repo", "bank")));
        Assert.InRange(Encoding.UTF8.GetByteCount(paused), 1, 64);
    }

    [Theory]
    [InlineData("vscode", "shop")]
    [InlineData("visualstudio", "")]
    [InlineData("cli", "")]
    public void Click_carries_the_folder_only_where_VS_Code_sent_the_notice(string host, string carried) =>
        Assert.Equal(carried, DesktopNotice.Parse(Messages.Paused(("host", host), ("workspace", "shop")), out _)!.Click);
}
