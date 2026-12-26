using Xunit;

namespace Dabbler.Notifier.Core.Tests;

public sealed class RollingLogTests : IDisposable
{
    private readonly TempFolder folder = new();

    public void Dispose() => folder.Dispose();

    [Fact]
    public void Write_makes_the_folder_and_adds_one_line_whatever_the_text_holds()
    {
        var log = new RollingLog(folder.File(@"logs\notifier.log"));
        log.Write("started");
        log.Write("dropped\r\n2026-12-26 a line of its own");

        var lines = File.ReadAllLines(log.Path);
        Assert.Equal(2, lines.Length);
        Assert.EndsWith(" started", lines[0]);
        Assert.EndsWith(" dropped  2026-12-26 a line of its own", lines[1]);
    }

    [Fact]
    public void Write_keeps_the_newest_whole_lines_under_the_cap()
    {
        var log = new RollingLog(folder.File("notifier.log"), maxBytes: 1000);
        for (var line = 1; line <= 100; line++)
        {
            log.Write($"line {line}");
            Assert.InRange(new FileInfo(log.Path).Length, 1, 1000);
        }

        var numbers = File.ReadAllLines(log.Path).Select(line => int.Parse(line[(line.LastIndexOf(' ') + 1)..])).ToArray();
        Assert.Equal(Enumerable.Range(numbers[0], numbers.Length), numbers);
        Assert.Equal(100, numbers[^1]);
        Assert.InRange(numbers.Length, 10, 30);
    }

    [Fact]
    public void Write_stops_nothing_where_the_file_cannot_be_written()
    {
        var log = new RollingLog(folder.File("notifier.log"));
        using var held = new FileStream(log.Path, FileMode.Create, FileAccess.Write, FileShare.None);

        log.Write("unwritten");

        Assert.Equal(0, held.Length);
    }
}
