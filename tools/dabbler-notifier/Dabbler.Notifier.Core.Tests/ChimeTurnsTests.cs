using Xunit;

namespace Dabbler.Notifier.Core.Tests;

public sealed class ChimeTurnsTests
{
    private readonly ChimeTurns turns = new();
    private readonly (object PopUp, byte[] Sound) first = (new(), ChimeSound.Own(Chime.NeedsInput));
    private readonly (object PopUp, byte[] Sound) second = (new(), ChimeSound.Own(Chime.Ended));
    private readonly (object PopUp, byte[] Sound) third = (new(), ChimeSound.Own(Chime.NeedsInput));

    private byte[]? Ask((object PopUp, byte[] Sound) notice, double seconds) => turns.Ask(notice.PopUp, notice.Sound, TimeSpan.FromSeconds(seconds));

    private byte[]? Due(double seconds) => turns.Due(TimeSpan.FromSeconds(seconds));

    [Fact]
    public void Ask_makes_each_chime_wait_until_the_pop_up_before_its_own_has_gone()
    {
        Assert.Same(first.Sound, Ask(first, 0));
        Assert.Null(Ask(second, 2));
        Assert.Null(Ask(third, 2));

        Assert.Null(Due(6.5));
        turns.Gone(first.PopUp);
        Assert.Same(second.Sound, Due(6.6));
        // Said again of an old one, as when its entry is cleared away.
        turns.Gone(first.PopUp);
        Assert.Null(Due(13));
        turns.Gone(second.PopUp);
        Assert.Same(third.Sound, Due(13.6));
        Assert.False(turns.IsWaiting);
    }

    [Fact]
    public void Due_waits_no_longer_than_ten_seconds_for_a_pop_up_nothing_is_said_of()
    {
        Ask(first, 0);
        Ask(second, 1);
        Assert.Null(Due(9.9));
        Assert.Same(second.Sound, Due(10));
    }

    [Fact]
    public void Due_does_not_cut_off_a_chime_whose_pop_up_was_closed_early()
    {
        var length = ChimeSound.Length(first.Sound).TotalSeconds;
        Ask(first, 0);
        Ask(second, 0);
        turns.Gone(first.PopUp);
        Assert.Null(Due(length - 0.1));
        Assert.Same(second.Sound, Due(length + 0.1));
    }

    [Fact]
    public void AtOnce_does_not_wait_and_is_not_cut_off()
    {
        Ask(first, 0);
        Ask(second, 0);
        Assert.Same(third.Sound, turns.AtOnce(third.Sound, TimeSpan.FromSeconds(6)));
        turns.Gone(first.PopUp);
        Assert.Null(Due(6.5));
        Assert.Same(second.Sound, Due(9));
    }

    [Fact]
    public void Silence_forgets_the_chimes_that_wait()
    {
        Ask(first, 0);
        Ask(second, 0);
        turns.Silence();
        Assert.Null(Due(60));
    }
}
