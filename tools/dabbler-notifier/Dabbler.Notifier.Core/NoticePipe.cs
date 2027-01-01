using System.IO.Pipes;
using System.Security.AccessControl;
using System.Security.Principal;

namespace Dabbler.Notifier.Core;

/// <summary>
/// The pipe notices arrive on, one message to a connection and one line to a
/// message. Nothing is ever written back.
/// </summary>
public sealed class NoticePipe : IDisposable
{
    public const string Name = "dabbler-notify-v1";

    // One waits while another reads, so a writer that stalls holds up nobody.
    private const int Instances = 4;

    // A writer is connected before its process is free to write, and an editor
    // can be busy for several seconds.
    private static readonly TimeSpan ReadTimeout = TimeSpan.FromSeconds(10);

    private readonly string name;
    private readonly TimeSpan readTimeout;
    private readonly NamedPipeServerStream[] servers;

    /// <summary>Takes the name, or throws <see cref="IOException"/> where another program has it.</summary>
    /// <param name="readTimeout">How long a connection has to send its line; ten seconds when absent.</param>
    public NoticePipe(string name = Name, TimeSpan? readTimeout = null)
    {
        this.name = name;
        this.readTimeout = readTimeout ?? ReadTimeout;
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
    /// <param name="received">What one connection wrote, up to the end of its line and never more than one byte past the most a message may be.</param>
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
                limit.CancelAfter(readTimeout);
                message = await ReadMessage(server, limit.Token);
                // The same server takes the next connection, so the name is never let go.
                server.Disconnect();
            }
            catch (OperationCanceledException)
            {
                if (stop.IsCancellationRequested) return;
                problem = $"it was not finished within {readTimeout.TotalSeconds:0} seconds";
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

    /// <summary>The first line, without waiting for the writer to close; all it wrote where it closed with no line's end.</summary>
    private static async Task<byte[]> ReadMessage(NamedPipeServerStream server, CancellationToken limit)
    {
        var buffer = new byte[DesktopNotice.MaxBytes + 1];
        var length = 0;
        while (length < buffer.Length)
        {
            var read = await server.ReadAsync(buffer.AsMemory(length), limit);
            if (read == 0) break;
            var end = Array.IndexOf(buffer, (byte)'\n', length, read);
            if (end >= 0) return buffer[..(end + 1)];
            length += read;
        }
        return buffer[..length];
    }

    public void Dispose()
    {
        foreach (var server in servers) server?.Dispose();
    }
}
