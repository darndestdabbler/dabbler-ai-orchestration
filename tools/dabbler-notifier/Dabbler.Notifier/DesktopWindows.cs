using System.Runtime.InteropServices;

namespace Dabbler.Notifier;

/// <summary>The windows on this desktop, whichever account's programs they belong to.</summary>
internal static class DesktopWindows
{
    private const int Restore = 9;

    private delegate bool Visit(nint window, nint extra);

    public static List<(nint Window, string Title)> All()
    {
        var windows = new List<(nint, string)>();
        EnumWindows((window, _) =>
        {
            if (IsWindowVisible(window)) windows.Add((window, Title(window)));
            return true;
        }, 0);
        return windows;
    }

    /// <summary>False where Windows declines; it may flash the window's taskbar button instead.</summary>
    public static bool BringForward(nint window)
    {
        // Asked for and not waited on, because the program that owns the window may be hung.
        if (IsIconic(window)) ShowWindowAsync(window, Restore);
        return SetForegroundWindow(window);
    }

    private static string Title(nint window)
    {
        var text = new char[GetWindowTextLength(window) + 1];
        return new string(text, 0, GetWindowText(window, text, text.Length));
    }

    [DllImport("user32.dll", ExactSpelling = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool EnumWindows(Visit visit, nint extra);

    [DllImport("user32.dll", ExactSpelling = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool IsWindowVisible(nint window);

    [DllImport("user32.dll", ExactSpelling = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool IsIconic(nint window);

    [DllImport("user32.dll", EntryPoint = "GetWindowTextLengthW", ExactSpelling = true)]
    private static extern int GetWindowTextLength(nint window);

    [DllImport("user32.dll", EntryPoint = "GetWindowTextW", ExactSpelling = true, CharSet = CharSet.Unicode)]
    private static extern int GetWindowText(nint window, [Out] char[] text, int size);

    [DllImport("user32.dll", ExactSpelling = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool ShowWindowAsync(nint window, int how);

    [DllImport("user32.dll", ExactSpelling = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool SetForegroundWindow(nint window);
}
