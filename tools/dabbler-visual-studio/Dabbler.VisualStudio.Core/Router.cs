using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace Dabbler.VisualStudio.Core
{
    /// <summary>Where the commands the extension runs are shown: before each runs, and what it printed after.</summary>
    public interface IRouterEcho
    {
        /// <summary>The line a person could type to run the same verb: `dabbler &lt;args&gt;`.</summary>
        void Running(string commandLine);

        void Wrote(string output);
    }

    /// <summary>A verb the router refused or failed, in the router's own words.</summary>
    public sealed class RouterFailure : Exception
    {
        public RouterFailure(string words, int exitCode, string output = "")
            : base(words)
        {
            ExitCode = exitCode;
            Output = output;
        }

        /// <summary>The router's exit code, or -1 where it never ran or was stopped.</summary>
        public int ExitCode { get; }

        /// <summary>What the verb printed on standard output before it failed: a `--json` verb prints its answer when it refuses too.</summary>
        public string Output { get; }
    }

    /// <summary>Runs one router verb with `node` on the bundle the extension carries, and returns what it printed.</summary>
    public sealed class Router
    {
        private static readonly TimeSpan DefaultTimeout = TimeSpan.FromMinutes(5);

        private readonly IRouterEcho? echo;

        public Router(string bundlePath, IRouterEcho? echo = null)
        {
            BundlePath = bundlePath;
            this.echo = echo;
        }

        public string BundlePath { get; }

        /// <summary>
        /// Runs `dabbler <paramref name="args"/>` in <paramref name="workingFolder"/>
        /// and returns its standard output; throws <see cref="RouterFailure"/>
        /// carrying what it printed when it exits other than 0, cannot start,
        /// or outlasts <paramref name="timeout"/> (five minutes when not given).
        /// </summary>
        public string Run(string workingFolder, IReadOnlyList<string> args, TimeSpan? timeout = null)
        {
            echo?.Running(CommandLine(args));
            return Run(StartInfo(BundlePath, workingFolder, args), CommandLine(args), null, timeout);
        }

        /// <summary>
        /// Takes a person's decisions on cards, or says what taking them would
        /// do: <paramref name="request"/> is what <see cref="OwedList.Request"/>
        /// wrote, given to the script beside the bundle on its standard input.
        /// The router's words, and whether it did it. No `dabbler` command
        /// does this, so none is echoed.
        /// </summary>
        public (bool Done, string Words) Decide(string workingFolder, string request, TimeSpan? timeout = null)
        {
            var script = Path.Combine(Path.GetDirectoryName(BundlePath)!, "decide.cjs");
            var output = Run(StartInfo(script, workingFolder, Array.Empty<string>()), "Applying your decisions", request, timeout);
            try
            {
                var answer = JObject.Parse(output);
                return ((bool)answer["ok"]!, (string)answer["says"]!);
            }
            catch (Exception error) when (error is JsonException || error is ArgumentException)
            {
                throw new RouterFailure($"The router's answer could not be read: {error.Message}", -1, output);
            }
        }

        /// <summary>Runs one process to its end, named <paramref name="named"/> where it fails, with <paramref name="input"/> on its standard input.</summary>
        private string Run(ProcessStartInfo info, string named, string? input, TimeSpan? timeout)
        {
            info.RedirectStandardInput = input != null;
            using var process = new Process { StartInfo = info };
            try
            {
                process.Start();
            }
            catch (Win32Exception error)
            {
                throw new RouterFailure($"node could not be started: {error.Message}", -1);
            }
            var stdout = process.StandardOutput.ReadToEndAsync();
            var stderr = process.StandardError.ReadToEndAsync();
            if (input != null)
            {
                // As bytes: the writer's own encoding is this machine's code page, and a path may hold any letter.
                var bytes = Encoding.UTF8.GetBytes(input);
                try
                {
                    process.StandardInput.BaseStream.Write(bytes, 0, bytes.Length);
                    process.StandardInput.Close();
                }
                catch (IOException)
                {
                    // It ended before it read; what it printed says why.
                }
            }
            var limit = timeout ?? DefaultTimeout;
            if (!process.WaitForExit((int)limit.TotalMilliseconds))
            {
                try { process.Kill(); } catch (InvalidOperationException) { }
                throw new RouterFailure($"`{named}` did not finish within {limit.TotalSeconds:0} seconds and was stopped.", -1);
            }
            process.WaitForExit();
            var output = stdout.Result;
            var errors = stderr.Result;
            echo?.Wrote(output + errors);
            if (process.ExitCode != 0)
            {
                var words = errors.Trim().Length > 0 ? errors.Trim() : output.Trim();
                throw new RouterFailure(words.Length > 0 ? words : $"`{named}` exited {process.ExitCode}.", process.ExitCode, output);
            }
            return output;
        }

        /// <summary>
        /// <paramref name="path"/> with <paramref name="folder"/> first, so
        /// `dabbler` resolves to the router the extension carries: in Visual
        /// Studio's own process, whose git runs the commit guard, and in each
        /// terminal it opens. An entry already naming the folder is dropped,
        /// so adding it again does not repeat it.
        /// </summary>
        public static string PathWithFolderFirst(string folder, string path)
        {
            var bare = folder.TrimEnd('\\');
            var rest = path.Split(';').Where(entry => entry.Length > 0 && !string.Equals(entry.TrimEnd('\\'), bare, StringComparison.OrdinalIgnoreCase));
            return string.Join(";", new[] { folder }.Concat(rest));
        }

        /// <summary>The verb as a person types it, each argument quoted where it needs to be.</summary>
        internal static string CommandLine(IEnumerable<string> args)
        {
            return string.Join(" ", new[] { "dabbler" }.Concat(args.Select(Quote)));
        }

        internal static ProcessStartInfo StartInfo(string bundlePath, string workingFolder, IEnumerable<string> args)
        {
            return new ProcessStartInfo("node", string.Join(" ", new[] { bundlePath }.Concat(args).Select(Quote)))
            {
                WorkingDirectory = workingFolder,
                UseShellExecute = false,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                StandardOutputEncoding = Encoding.UTF8,
                StandardErrorEncoding = Encoding.UTF8,
                CreateNoWindow = true,
            };
        }

        /// <summary>
        /// One argument as the Windows C runtime reads it back: quoted where it
        /// holds a space, a tab or a quote, with the backslashes before a quote
        /// doubled. netstandard2.0 has no argument list to do it.
        /// </summary>
        public static string Quote(string arg)
        {
            if (arg.Length > 0 && arg.IndexOfAny(new[] { ' ', '\t', '"' }) < 0) return arg;
            var quoted = new StringBuilder("\"");
            var backslashes = 0;
            foreach (var c in arg)
            {
                if (c == '\\')
                {
                    backslashes++;
                    continue;
                }
                quoted.Append('\\', c == '"' ? backslashes * 2 + 1 : backslashes);
                backslashes = 0;
                quoted.Append(c);
            }
            quoted.Append('\\', backslashes * 2);
            return quoted.Append('"').ToString();
        }
    }
}
