using System.IO.Pipes;
using System.Security.AccessControl;
using System.Security.Principal;
using System.Text;
using System.Threading.Channels;
using Xunit;

namespace Dabbler.Notifier.Core.Tests;

public sealed class NoticePipeTests : IDisposable
{
    private static readonly TimeSpan Patience = TimeSpan.FromSeconds(10);

    private readonly string name = $"dabbler-notify-test-{Guid.NewGuid():N}";
    private readonly CancellationTokenSource stop = new();
    private readonly Channel<byte[]> received = Channel.CreateUnbounded<byte[]>();
    private readonly Channel<string> dropped = Channel.CreateUnbounded<string>();
    private readonly NoticePipe pipe;

    public NoticePipeTests()
    {
        pipe = new NoticePipe(name);
        _ = pipe.Listen(message => received.Writer.TryWrite(message), reason => dropped.Writer.TryWrite(reason), stop.Token);
    }

    public void Dispose()
    {
        stop.Cancel();
        pipe.Dispose();
        stop.Dispose();
    }

    private async Task<NamedPipeClientStream> Connect(string? to = null)
    {
        var client = new NamedPipeClientStream(".", to ?? name, PipeDirection.Out, PipeOptions.Asynchronous);
        await client.ConnectAsync((int)Patience.TotalMilliseconds);
        return client;
    }

    private async Task Send(byte[] message)
    {
        await using var client = await Connect();
        await client.WriteAsync(message);
    }

    private static Task<T> Next<T>(Channel<T> channel) => channel.Reader.ReadAsync().AsTask().WaitAsync(Patience);

    [Fact]
    public async Task Listen_hands_on_each_connections_message_and_goes_on()
    {
        // More than the servers there are, so each is used again.
        for (var session = 1; session <= 12; session++)
        {
            var message = Messages.Paused(("session", $"{session}"));
            await Send(message);
            Assert.Equal(message, await Next(received));
        }
    }

    [Fact]
    public async Task Listen_reads_one_byte_past_the_most_a_message_may_be_and_no_more()
    {
        await using (var client = await Connect())
        {
            try
            {
                await client.WriteAsync(new byte[100_000]);
            }
            catch (IOException)
            {
                // Hung up on, which is the point.
            }
        }

        var message = await Next(received);
        Assert.Equal(DesktopNotice.MaxBytes + 1, message.Length);
        Assert.Null(DesktopNotice.Parse(message, out var reason));
        Assert.Equal("it is longer than 4096 bytes", reason);
    }

    [Fact]
    public async Task Listen_takes_a_whole_line_from_a_writer_that_stays_connected()
    {
        await using var client = await Connect();
        var line = Messages.Paused();
        // In two parts, so the line's end is looked for in what came later too.
        await client.WriteAsync(line.AsMemory(0, 10));
        await client.FlushAsync();
        await client.WriteAsync(line.AsMemory(10));

        // Sooner than the limit, which is not what ended it.
        Assert.Equal(line, await received.Reader.ReadAsync().AsTask().WaitAsync(TimeSpan.FromSeconds(5)));
    }

    [Fact]
    public async Task Listen_takes_two_writers_at_once()
    {
        await using var shop = await Connect();
        await using var bank = await Connect();
        await bank.WriteAsync("bank\n"u8.ToArray());
        await shop.WriteAsync("shop\n"u8.ToArray());

        string[] both = [Encoding.UTF8.GetString(await Next(received)), Encoding.UTF8.GetString(await Next(received))];
        Assert.Equal(["bank\n", "shop\n"], both.Order());
    }

    [Fact]
    public async Task Listen_drops_writers_that_send_no_whole_line_and_reads_the_next()
    {
        var brief = $"{name}-brief";
        using var limited = new NoticePipe(brief, TimeSpan.FromSeconds(1));
        _ = limited.Listen(message => received.Writer.TryWrite(message), reason => dropped.Writer.TryWrite(reason), stop.Token);

        // Every server is held, so the next writer is read only once one is let go.
        await using var silent = await Connect(brief);
        await using var second = await Connect(brief);
        await using var third = await Connect(brief);
        await using var begun = await Connect(brief);
        await begun.WriteAsync("{"u8.ToArray());
        for (var writer = 0; writer < 4; writer++) Assert.Equal("it was not finished within 1 seconds", await Next(dropped));

        await using var next = await Connect(brief);
        await next.WriteAsync("next\n"u8.ToArray());
        Assert.Equal("next\n"u8.ToArray(), await Next(received));
    }

    [Fact]
    public async Task Listen_goes_on_after_writers_that_left_before_it_began()
    {
        var early = $"{name}-early";
        using var waiting = new NoticePipe(early);
        for (var writer = 0; writer < 4; writer++)
        {
            await using var client = new NamedPipeClientStream(".", early, PipeDirection.Out, PipeOptions.Asynchronous);
            await client.ConnectAsync((int)Patience.TotalMilliseconds);
        }
        _ = waiting.Listen(message => received.Writer.TryWrite(message), _ => { }, stop.Token);

        await using (var client = new NamedPipeClientStream(".", early, PipeDirection.Out, PipeOptions.Asynchronous))
        {
            await client.ConnectAsync((int)Patience.TotalMilliseconds);
            await client.WriteAsync("late\n"u8.ToArray());
        }

        byte[] message;
        do message = await Next(received);
        while (message.Length == 0);
        Assert.Equal("late\n"u8.ToArray(), message);
    }

    [Fact]
    public void A_name_already_taken_is_refused() =>
        Assert.Contains("already in use", Assert.Throws<IOException>(() => new NoticePipe(name)).Message);

    [Fact]
    public void Access_lets_any_signed_in_account_write_and_nobody_over_the_network()
    {
        var rules = NoticePipe.Access().GetAccessRules(true, false, typeof(SecurityIdentifier)).Cast<PipeAccessRule>().ToArray();
        PipeAccessRule Of(WellKnownSidType who) => rules.Single(rule => rule.IdentityReference == new SecurityIdentifier(who, null));

        var network = Of(WellKnownSidType.NetworkSid);
        Assert.Equal((AccessControlType.Deny, PipeAccessRights.FullControl), (network.AccessControlType, network.PipeAccessRights));

        var signedIn = Of(WellKnownSidType.AuthenticatedUserSid);
        Assert.Equal(AccessControlType.Allow, signedIn.AccessControlType);
        Assert.True(signedIn.PipeAccessRights.HasFlag(PipeAccessRights.Write | PipeAccessRights.ReadAttributes | PipeAccessRights.ReadPermissions));
        // Nor may a writer read what others send, or make a pipe of this name.
        Assert.False(signedIn.PipeAccessRights.HasFlag(PipeAccessRights.ReadData));
        Assert.False(signedIn.PipeAccessRights.HasFlag(PipeAccessRights.CreateNewInstance));
        Assert.Equal(3, rules.Length);
    }
}
