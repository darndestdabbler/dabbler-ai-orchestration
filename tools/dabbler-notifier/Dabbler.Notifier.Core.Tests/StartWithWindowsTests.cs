using Microsoft.Win32;
using Xunit;

namespace Dabbler.Notifier.Core.Tests;

public sealed class StartWithWindowsTests : IDisposable
{
    private const string Run = @"Software\Microsoft\Windows\CurrentVersion\Run";

    // Stands in for the current user's part of the registry, so a test never changes what starts here.
    private readonly string name = $@"Software\dabbler-notifier-test-{Guid.NewGuid():N}";
    private readonly RegistryKey user;

    public StartWithWindowsTests() => user = Registry.CurrentUser.CreateSubKey(name);

    public void Dispose()
    {
        user.Dispose();
        Registry.CurrentUser.DeleteSubKeyTree(name);
    }

    [Fact]
    public void Set_writes_and_removes_one_value_under_the_users_Run_key_and_touches_nothing_else()
    {
        using var run = user.CreateSubKey(Run);
        run.SetValue("Another program", "other.exe");

        StartWithWindows.Set(true, @"C:\My tools\DabblerNotifier.exe", user);

        Assert.Equal(["Another program", "Dabbler Notifier"], run.GetValueNames().Order());
        Assert.Equal("\"C:\\My tools\\DabblerNotifier.exe\"", run.GetValue("Dabbler Notifier"));
        Assert.Equal([$@"\{Run}"], KeysWithValues(user, ""));

        StartWithWindows.Set(false, @"C:\My tools\DabblerNotifier.exe", user);
        StartWithWindows.Set(false, @"C:\My tools\DabblerNotifier.exe", user);

        Assert.Equal(["Another program"], run.GetValueNames());
    }

    private static IEnumerable<string> KeysWithValues(RegistryKey key, string path)
    {
        if (key.ValueCount > 0) yield return path;
        foreach (var child in key.GetSubKeyNames())
        {
            using var below = key.OpenSubKey(child)!;
            foreach (var found in KeysWithValues(below, $@"{path}\{child}")) yield return found;
        }
    }
}
