namespace Dabbler.Notifier.Core;

/// <summary>Finds the VS Code window a notice came from, by the windows' titles alone.</summary>
public static class EditorWindow
{
    private const string Between = " - ";
    private const string Ending = "Visual Studio Code";

    /// <summary>The one window that has the folder open, or null with the reason. It never guesses.</summary>
    /// <param name="workspace">What the notice's click carries; empty where it did not come from VS Code.</param>
    public static nint? Find(IEnumerable<(nint Window, string Title)> windows, string workspace, out string reason)
    {
        reason = "";
        if (workspace.Length == 0)
        {
            reason = "the notice did not come from VS Code";
            return null;
        }
        // Searched for with what surrounds it, because a folder's own name can hold a separator.
        var found = windows
            .Where(window => window.Title.EndsWith(Ending, StringComparison.Ordinal)
                && (Between + window.Title).Contains(Between + workspace + Between, StringComparison.Ordinal))
            .ToList();
        if (found.Count == 1) return found[0].Window;
        reason = found.Count == 0 ? $"no VS Code window names {workspace}" : $"{found.Count} VS Code windows name {workspace}";
        return null;
    }
}
