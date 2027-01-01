using System.Runtime.InteropServices;

namespace Dabbler.Notifier;

/// <summary>Plays a WAV from memory, cutting off the one before it.</summary>
internal static class Speaker
{
    private const uint Async = 0x0001;
    private const uint NoDefault = 0x0002;
    private const uint Memory = 0x0004;

    // Windows reads the sound while it plays, so it is kept, and kept in place, until the next.
    private static byte[] playing = [];

    public static bool Play(byte[] wav)
    {
        var next = GC.AllocateUninitializedArray<byte>(wav.Length, pinned: true);
        wav.CopyTo(next, 0);
        var played = PlaySound(Marshal.UnsafeAddrOfPinnedArrayElement(next, 0), 0, Async | NoDefault | Memory);
        GC.KeepAlive(playing);
        playing = next;
        return played;
    }

    [DllImport("winmm.dll", EntryPoint = "PlaySoundW", ExactSpelling = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool PlaySound(nint sound, nint module, uint flags);
}
