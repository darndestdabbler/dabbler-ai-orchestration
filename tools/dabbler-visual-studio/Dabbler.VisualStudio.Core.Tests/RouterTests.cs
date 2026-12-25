using System;
using System.Collections.Generic;
using System.IO;
using Dabbler.VisualStudio.Core;
using Xunit;

namespace Dabbler.VisualStudio.Core.Tests
{
    /// <summary>A stand-in bundle: a script run by the same `node` the router is.</summary>
    internal sealed class FakeBundle : IDisposable
    {
        public FakeBundle(string script)
        {
            Path = System.IO.Path.Combine(System.IO.Path.GetTempPath(), $"dabbler-fake-{Guid.NewGuid():N}.js");
            File.WriteAllText(Path, script);
        }

        public string Path { get; }

        public string Folder => System.IO.Path.GetTempPath();

        public void Dispose() => File.Delete(Path);
    }

    internal sealed class RecordingEcho : IRouterEcho
    {
        public List<string> Lines { get; } = new List<string>();

        public void Running(string commandLine) => Lines.Add(commandLine);

        public void Wrote(string output) => Lines.Add(output);
    }

    public class RouterTests
    {
        private static readonly TimeSpan Limit = TimeSpan.FromSeconds(30);

        [Fact]
        public void Run_returns_what_the_verb_printed_and_echoes_the_command()
        {
            using var bundle = new FakeBundle("process.stdout.write(JSON.stringify(process.argv.slice(2)) + '\\n');");
            var echo = new RecordingEcho();
            var output = new Router(bundle.Path, echo).Run(bundle.Folder, new[] { "version", "--reason", "a \"quoted\" word\\" }, Limit);
            Assert.Equal("[\"version\",\"--reason\",\"a \\\"quoted\\\" word\\\\\"]\n", output);
            Assert.Equal("dabbler version --reason \"a \\\"quoted\\\" word\\\\\"", echo.Lines[0]);
            Assert.Equal(output, echo.Lines[1]);
        }

        [Fact]
        public void Run_reports_a_failure_in_the_routers_words()
        {
            using var bundle = new FakeBundle("console.log('{\"registered\":false}'); console.error('refused: no session is open'); process.exit(3);");
            var failure = Assert.Throws<RouterFailure>(() => new Router(bundle.Path).Run(bundle.Folder, new[] { "session", "next" }, Limit));
            Assert.Equal("refused: no session is open", failure.Message);
            Assert.Equal(3, failure.ExitCode);
            Assert.Equal("{\"registered\":false}", failure.Output.Trim());
        }

        [Fact]
        public void Decide_gives_the_request_to_the_script_beside_the_bundle_and_reads_its_answer()
        {
            var folder = Directory.CreateDirectory(Path.Combine(Path.GetTempPath(), $"dabbler-decide-{Guid.NewGuid():N}")).FullName;
            try
            {
                File.WriteAllText(
                    Path.Combine(folder, "decide.cjs"),
                    "let t = ''; process.stdin.setEncoding('utf8').on('data', (c) => { t += c; }).on('end', () => " +
                    "{ const r = JSON.parse(t); console.log(JSON.stringify({ ok: r.ok, says: r.repoRoot })); });");
                var echo = new RecordingEcho();
                var router = new Router(Path.Combine(folder, "dabbler.cjs"), echo);

                Assert.Equal((true, "C:/r\u00e9po"), router.Decide(folder, "{\"ok\":true,\"repoRoot\":\"C:/r\u00e9po\"}", Limit));
                Assert.Equal((false, "changed"), router.Decide(folder, "{\"ok\":false,\"repoRoot\":\"changed\"}", Limit));
                Assert.DoesNotContain(echo.Lines, line => line.StartsWith("dabbler ", StringComparison.Ordinal));
            }
            finally
            {
                Directory.Delete(folder, recursive: true);
            }
        }

        [Fact]
        public void PathWithFolderFirst_puts_the_folder_first_and_keeps_the_rest_in_order()
        {
            Assert.Equal(@"C:\Ext\router;C:\Windows;C:\Tools", Router.PathWithFolderFirst(@"C:\Ext\router", @"C:\Windows;C:\Tools"));
        }

        [Fact]
        public void PathWithFolderFirst_does_not_repeat_a_folder_the_path_already_holds()
        {
            Assert.Equal(@"C:\Ext\router;C:\Windows;C:\Tools", Router.PathWithFolderFirst(@"C:\Ext\router", @"C:\Windows;c:\ext\ROUTER\;C:\Tools"));
        }
    }
}
