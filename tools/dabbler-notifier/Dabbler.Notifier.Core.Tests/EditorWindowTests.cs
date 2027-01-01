using Xunit;

namespace Dabbler.Notifier.Core.Tests;

public sealed class EditorWindowTests
{
    private static (nint? Window, string Reason) Find(string workspace, params string[] titles)
    {
        var window = EditorWindow.Find(titles.Select((title, at) => ((nint)(at + 1), title)), workspace, out var reason);
        return (window, reason);
    }

    [Theory]
    [InlineData("shop - Visual Studio Code")]
    [InlineData("● app.ts - shop - Visual Studio Code")]
    [InlineData("app.ts - shop - Work profile - Visual Studio Code")]
    public void Find_returns_the_one_window_that_names_the_folder(string title) =>
        Assert.Equal((2, ""), Find("shop", "app.ts - bank - Visual Studio Code", title, "shop"));

    [Fact]
    public void Find_takes_a_folder_name_that_holds_the_separator() =>
        Assert.Equal((1, ""), Find("shop - old", "app.ts - shop - old - Visual Studio Code"));

    [Fact]
    public void Find_returns_none_where_no_window_names_the_folder() =>
        Assert.Equal((null, "no VS Code window names shop"), Find("shop", "app.ts - bank - Visual Studio Code"));

    [Fact]
    public void Find_returns_none_where_two_windows_name_the_folder() =>
        Assert.Equal((null, "2 VS Code windows name shop"), Find("shop", "shop - Visual Studio Code", "app.ts - shop - Visual Studio Code"));

    [Theory]
    [InlineData("shop-old - Visual Studio Code")]
    [InlineData("old shop - Visual Studio Code")]
    [InlineData("shop.ts - bank - Visual Studio Code")]
    public void Find_does_not_take_a_name_that_is_part_of_another(string title) => Assert.Null(Find("shop", title).Window);

    [Theory]
    [InlineData("shop - Microsoft Visual Studio")]
    [InlineData("shop - Visual Studio Code - Notepad")]
    public void Find_does_not_take_a_title_without_the_VS_Code_ending(string title) => Assert.Null(Find("shop", title).Window);

    [Fact]
    public void Find_acts_on_no_notice_from_another_host()
    {
        var notice = DesktopNotice.Parse(Messages.Paused(("host", "visualstudio"), ("workspace", "shop")), out _)!;

        Assert.Equal((null, "the notice did not come from VS Code"), Find(notice.Click, "shop - Visual Studio Code"));
    }
}
