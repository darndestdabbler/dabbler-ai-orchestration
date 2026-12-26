using System.IO.Pipes;
using System.Security.AccessControl;
using System.Security.Principal;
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

    private async Task<NamedPipeClientStream> Connect()
    {
        var client = new NamedPipeClientStream(".", name, PipeDirection.Out, PipeOptions.Asynchronous);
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
    public async Task Listen_gives_up_on_a_writer_that_stalls_and_reads_another_meanwhile()
    {
        await using var stalled = await Connect();
        await stalled.WriteAsync("{"u8.ToArray());

        await Send(Messages.Paused());

        Assert.Equal(Messages.Paused(), await Next(received));
        Assert.Equal("it was not finished within 2 seconds", await Next(dropped));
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
