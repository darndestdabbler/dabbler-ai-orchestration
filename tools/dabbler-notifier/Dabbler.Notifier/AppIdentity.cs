using System.Runtime.InteropServices;
using Dabbler.Notifier.Core;
using Microsoft.Win32;

namespace Dabbler.Notifier;

/// <summary>
/// Who Windows says a toast is from, registered for the current user alone.
/// It names a COM class for clicks, because an entry in the notification
/// center outlives the toast, and Windows reaches the program only that way.
/// </summary>
internal static class AppIdentity
{
    public const string Id = "Dabbler.Notifier";

    private const string Classes = @"HKEY_CURRENT_USER\Software\Classes";
    private const uint LocalServer = 4;
    private const uint MultipleUse = 1;

    /// <summary>Written at every start, because the program may have been moved.</summary>
    public static void Register(RollingLog log)
    {
        var clicks = typeof(ToastClicks).GUID;
        var app = $@"{Classes}\AppUserModelId\{Id}";
        Registry.SetValue(app, "DisplayName", "Dabbler");
        Registry.SetValue(app, "IconUri", Path.Combine(AppContext.BaseDirectory, "dabbler.png"));
        Registry.SetValue(app, "CustomActivator", clicks.ToString("B"));
        Registry.SetValue($@"{Classes}\CLSID\{clicks:B}\LocalServer32", "", $"\"{Environment.ProcessPath}\"");
        Marshal.ThrowExceptionForHR(CoRegisterClassObject(clicks, new ToastClicksFactory(log), LocalServer, MultipleUse, out _));
    }

    [DllImport("ole32.dll", ExactSpelling = true)]
    private static extern int CoRegisterClassObject(
        in Guid id, [MarshalAs(UnmanagedType.Interface)] IClassFactory factory, uint context, uint flags, out uint registration);
}

/// <summary>Where Windows reports a click on a toast or on its entry, and the window it came from is brought forward.</summary>
[ComVisible(true)]
[ClassInterface(ClassInterfaceType.None)]
[Guid("7E9C2C5B-6D0B-4C1E-9C57-2B8E1F0A4D63")]
internal sealed class ToastClicks(RollingLog log) : INotificationActivationCallback
{
    /// <param name="arguments">What the toast was given to carry.</param>
    public void Activate(string app, string? arguments, nint inputs, uint count)
    {
        var workspace = arguments ?? "";
        if (EditorWindow.Find(DesktopWindows.All(), workspace, out var reason) is not { } window)
            log.Write($"clicked, and nothing was done: {reason}");
        else if (DesktopWindows.BringForward(window))
            log.Write($"clicked: the VS Code window of {workspace} was brought forward");
        else
            log.Write($"clicked: Windows declined to bring the VS Code window of {workspace} forward");
    }
}

[ComVisible(true)]
[ClassInterface(ClassInterfaceType.None)]
internal sealed class ToastClicksFactory(RollingLog log) : IClassFactory
{
    private const int NoAggregation = unchecked((int)0x80040110);

    public int CreateInstance(nint outer, in Guid wanted, out nint made)
    {
        made = 0;
        if (outer != 0) return NoAggregation;
        var clicks = Marshal.GetIUnknownForObject(new ToastClicks(log));
        try
        {
            return Marshal.QueryInterface(clicks, wanted, out made);
        }
        finally
        {
            Marshal.Release(clicks);
        }
    }

    public int LockServer(bool hold) => 0;
}

[ComImport]
[Guid("53E31837-6600-4A81-9395-75CFFE746F94")]
[InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
internal interface INotificationActivationCallback
{
    void Activate(
        [MarshalAs(UnmanagedType.LPWStr)] string app, [MarshalAs(UnmanagedType.LPWStr)] string? arguments, nint inputs, uint count);
}

[ComImport]
[Guid("00000001-0000-0000-C000-000000000046")]
[InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
internal interface IClassFactory
{
    [PreserveSig]
    int CreateInstance(nint outer, in Guid wanted, out nint made);

    [PreserveSig]
    int LockServer([MarshalAs(UnmanagedType.Bool)] bool hold);
}
