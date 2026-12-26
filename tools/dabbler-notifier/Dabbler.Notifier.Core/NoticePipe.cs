using System.IO.Pipes;
using System.Security.AccessControl;
using System.Security.Principal;

namespace Dabbler.Notifier.Core;

/// <summary>
/// The pipe notices arrive on, one message to a connection. Nothing is ever
/// written back.
/// </summary>
public sealed class NoticePipe : IDisposable
{
    public const string Name = "dabbler-notify-v1";

    // One waits while another reads, so a writer that stalls holds up nobody.
    private const int Instances = 4;

    private static readonly TimeSpan ReadTimeout = TimeSpan.FromSeconds(2);

    private readonly string name;
    private readonly NamedPipeServerStream[] servers;

    /// <summary>Takes the name, or throws <see cref="IOException"/> where another program has it.</summary>
    public NoticePipe(string name = Name)
    {
        this.name = name;
        servers = new NamedPipeServerStream[Instances];
        try
        {
            for (var at = 0; at < Instances; at++) servers[at] = Create(at == 0 ? PipeOptions.FirstPipeInstance : PipeOptions.None);
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
            Dispose();
            throw new IOException($"The pipe {name} is already in use by another program.", error);
        }
    }

    private NamedPipeServerStream Create(PipeOptions first) => NamedPipeServerStreamAcl.Create(
        name, PipeDirection.In, Instances, PipeTransmissionMode.Byte, PipeOptions.Asynchronous | first,
        inBufferSize: DesktopNotice.MaxBytes, outBufferSize: 0, Access());

    /// <summary>
    /// Any signed-in account may write and nobody may over the network. The
    /// rights are what a writer's open asks for, less the one that would let
    /// it make a pipe of this name itself; <see cref="PipeAccessRights.Write"/>
    /// alone refuses Node.
    /// </summary>
    internal static PipeSecurity Access()
    {
        const PipeAccessRights writer =
            PipeAccessRights.Write | PipeAccessRights.ReadAttributes | PipeAccessRights.ReadPermissions | PipeAccessRights.Synchronize;
        using var me = WindowsIdentity.GetCurrent();
        var access = new PipeSecurity();
        access.AddAccessRule(new PipeAccessRule(
            new SecurityIdentifier(WellKnownSidType.NetworkSid, null), PipeAccessRights.FullControl, AccessControlType.Deny));
        access.AddAccessRule(new PipeAccessRule(
            new SecurityIdentifier(WellKnownSidType.AuthenticatedUserSid, null), writer, AccessControlType.Allow));
        access.AddAccessRule(new PipeAccessRule(me.User!, PipeAccessRights.FullControl, AccessControlType.Allow));
        return access;
    }

    /// <summary>
    /// Reads until <paramref name="stop"/>. Both callbacks run where this was
    /// called from: one at a time on a window's thread, and on any thread
    /// where there is no such place.
    /// </summary>
    /// <param name="received">What one connection wrote, never more than one byte past the most a message may be.</param>
    /// <param name="dropped">Why a connection gave no message.</param>
    public Task Listen(Action<byte[]> received, Action<string> dropped, CancellationToken stop) =>
        Task.WhenAll(Enumerable.Range(0, Instances).Select(at => Serve(at, received, dropped, stop)));

    private async Task Serve(int at, Action<byte[]> received, Action<string> dropped, CancellationToken stop)
    {
        while (!stop.IsCancellationRequested)
        {
            var server = servers[at];
            byte[]? message = null;
            var problem = "";
            using var limit = CancellationTokenSource.CreateLinkedTokenSource(stop);
            try
            {
                await server.WaitForConnectionAsync(stop);
                limit.CancelAfter(ReadTimeout);
                message = await ReadMessage(server, limit.Token);
                // The same server takes the next connection, so the name is never let go.
                server.Disconnect();
            }
            catch (OperationCanceledException)
            {
                if (stop.IsCancellationRequested) return;
                problem = $"it was not finished within {ReadTimeout.TotalSeconds:0} seconds";
                server.Disconnect();
            }
            catch (IOException error)
            {
                // A writer that left before it was waited for: this server can
                // neither wait again nor disconnect. The others hold the name.
                problem = error.Message;
                server.Dispose();
                servers[at] = Create(PipeOptions.None);
            }
            if (message is null) dropped(problem);
            else received(message);
        }
    }

    private static async Task<byte[]> ReadMessage(NamedPipeServerStream server, CancellationToken limit)
    {
        var buffer = new byte[DesktopNotice.MaxBytes + 1];
        var length = 0;
        while (length < buffer.Length)
        {
            var read = await server.ReadAsync(buffer.AsMemory(length), limit);
            if (read == 0) break;
            length += read;
        }
        return buffer[..length];
    }

    public void Dispose()
    {
        foreach (var server in servers) server?.Dispose();
    }
}
