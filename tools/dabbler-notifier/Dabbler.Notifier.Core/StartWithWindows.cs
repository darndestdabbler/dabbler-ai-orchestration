using Microsoft.Win32;

namespace Dabbler.Notifier.Core;

/// <summary>Whether Windows starts the program when this person signs in: one value under their own Run key.</summary>
public static class StartWithWindows
{
    private const string Run = @"Software\Microsoft\Windows\CurrentVersion\Run";
    private const string Name = "Dabbler Notifier";

    /// <param name="user">The current user's part of the registry; a test gives a key of its own.</param>
    public static void Set(bool on, string program, RegistryKey? user = null)
    {
        using var run = (user ?? Registry.CurrentUser).CreateSubKey(Run);
        if (on) run.SetValue(Name, $"\"{program}\"");
        else run.DeleteValue(Name, throwOnMissingValue: false);
    }
}
