using System.Text.Json.Nodes;
using Xunit;

namespace Dabbler.Notifier.Core.Tests;

public sealed class NoticeRulesTests
{
    private readonly NoticeRules rules = new();

    private NoticeAnswer At(double seconds, params (string, JsonNode?)[] changes) =>
        rules.Receive(Messages.Paused(changes), TimeSpan.FromSeconds(seconds), muted: false);

    [Theory]
    [InlineData("paused", Chime.NeedsInput)]
    [InlineData("instruction-overdue", Chime.NeedsInput)]
    [InlineData("ended", Chime.Ended)]
    [InlineData("an-event-of-a-later-router", Chime.NeedsInput)]
    public void Receive_shows_every_event_with_its_chime(string name, Chime chime)
    {
        var answer = At(0, ("event", name));

        Assert.Equal(name, answer.Notice?.Event);
        Assert.Equal(chime, answer.Chime);
        Assert.Equal($"received {name} from {answer.Notice?.Host}, {answer.Notice?.Title}: {answer.Notice?.Body}", answer.Log);
    }

    [Fact]
    public void Receive_drops_a_version_it_does_not_know() =>
        Assert.Equal(new NoticeAnswer(null, null, "dropped: contract version 2 is not known"), At(0, ("v", 2)));

    [Fact]
    public void Receive_drops_a_repeat_inside_ten_seconds_and_keeps_one_after()
    {
        Assert.NotNull(At(0).Notice);
        Assert.Equal(new NoticeAnswer(null, null, "dropped: it repeats paused of shop — session 458, less than 10 seconds old"), At(9.9));
        Assert.NotNull(At(10).Notice);
    }

    [Fact]
    public void Receive_keeps_a_notice_that_differs_in_repository_session_event_or_stop()
    {
        At(0);

        Assert.NotNull(At(1, ("stop", "judgment")).Notice);
        Assert.NotNull(At(1, ("session", "459")).Notice);
        Assert.NotNull(At(1, ("repo", "bank")).Notice);
        Assert.NotNull(At(1, ("event", "ended")).Notice);
    }

    [Fact]
    public void Receive_asks_for_no_toast_and_no_chime_while_muted_and_still_logs_the_message()
    {
        var notice = At(0).Notice!;

        var answer = rules.Receive(Messages.Paused(("session", "459")), TimeSpan.FromSeconds(20), muted: true);

        Assert.Equal(
            new NoticeAnswer(null, null, $"received while muted: paused from {notice.Host}, {notice.Title.Replace("458", "459")}: {notice.Body}"),
            answer);
    }

    [Fact]
    public void Receive_plays_at_most_one_chime_a_second()
    {
        Assert.NotNull(At(0, ("session", "1")).Chime);
        var second = At(0.9, ("session", "2"));
        Assert.NotNull(second.Notice);
        Assert.Null(second.Chime);
        Assert.NotNull(At(1, ("session", "3")).Chime);
    }
}
