using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Dabbler.VisualStudio.Core;
using Microsoft.VisualStudio.Shell;
using Task = System.Threading.Tasks.Task;

namespace Dabbler.VisualStudio
{
    /// <summary>
    /// Runs a way on a developer chose from the list of what is waiting on
    /// them. One that is a Work Explorer action runs as that action does from
    /// the session's row; one the session's AI runs brings that AI forward;
    /// any other is the router's command, once its blanks are filled in.
    /// </summary>
    internal sealed class OwedActions
    {
        // The longest of these commands makes one provider call.
        private static readonly TimeSpan Limit = TimeSpan.FromMinutes(15);

        private const string AskTheAi = "Run `dabbler session next --sessions-dir docs/sessions` once, and carry on from what it prints.";

        private readonly DabblerPackage package;

        public OwedActions(DabblerPackage package)
        {
            this.package = package;
        }

        /// <summary>
        /// Takes <paramref name="way"/> on from <paramref name="item"/>.
        /// <paramref name="row"/> is the session's row in the Work Explorer,
        /// or null where the tree does not show it yet.
        /// </summary>
        public async Task TakeAsync(string repositoryRoot, WorkExplorerNode? row, OwedItem item, OwedWay way)
        {
            await package.JoinableTaskFactory.SwitchToMainThreadAsync();
            if (way.IsTheAis)
            {
                await HandToTheAiAsync(repositoryRoot, row, item);
                return;
            }
            var verbs = new LifecycleActions(package);
            if (way.Action != null)
            {
                var action = row?.Actions.FirstOrDefault(offered => offered.Id == way.Action);
                if (row != null && action != null) await new RowActions(package).RunAsync(repositoryRoot, row, action);
                else verbs.ShowRefusal($"The Work Explorer does not offer {way.Title} on session {item.SessionNumber} at this moment. Try again once its tree has been read.");
                return;
            }
            if (way.Preview != null)
            {
                var preview = await verbs.RunRouterAsync(repositoryRoot, way.Preview.Skip(1).ToList(), null, null);
                if (preview == null) return;
                if (!preview.Succeeded)
                {
                    verbs.ShowRefusal(preview.Words);
                    return;
                }
                package.Session?.Show(way.Title, preview.Printed);
            }
            var args = way.Arguments(
                () => ActionDialog.Choose($"{way.Title}?", $"{way.Cost}\n\n{way.Command}", new[] { "Run", "Cancel" }, "Run", "Cancel") == "Run",
                blank => ActionDialog.AskText(blank.Prompt));
            if (args == null) return;
            if (way.NeedsTerminal)
            {
                if (!await package.EnsureNodeAsync() || !await new EngineTab(package).OpenRouterAsync(repositoryRoot, way.Title, args)) return;
                await package.SayDoneAsync(way.CarriesOn
                    ? $"{way.Title}: running in the terminal that opened, which carries the session on."
                    : $"{way.Title}: finish it in the terminal that opened. {ThenAsk}");
                return;
            }
            var result = await verbs.RunRouterAsync(repositoryRoot, args, Limit, way.Title);
            if (result == null) return;
            if (!result.Succeeded)
            {
                verbs.ShowRefusal(result.Words);
                return;
            }
            package.Session?.Show(way.Title, result.Printed);
            await package.SayDoneAsync($"{way.Title}: done. {ThenAsk}");
        }

        /// <summary>
        /// Acts on every card the developer decided in <paramref name="owed"/>,
        /// once they have given the reasons those choices need and read the
        /// router's statement of what will happen.
        /// </summary>
        public async Task ApplyAsync(string repositoryRoot, OwedList owed)
        {
            await package.JoinableTaskFactory.SwitchToMainThreadAsync();
            if (!owed.AskReasons(prompt => ActionDialog.AskText(prompt))) return;
            var preview = owed.Request(repositoryRoot, preview: true);
            var request = owed.Request(repositoryRoot, preview: false);
            if (preview == null || request == null)
            {
                await package.SayDoneAsync("No card is decided yet. Tick Approve or Insert session under one, then Apply.");
                return;
            }
            var verbs = new LifecycleActions(package);
            var would = await verbs.DecideAsync(repositoryRoot, preview, null);
            if (would == null) return;
            if (!would.Succeeded)
            {
                verbs.ShowRefusal(would.Words);
                return;
            }
            if (ActionDialog.Choose("Apply your decisions?", would.Words, new[] { "Apply", "Cancel" }, "Apply", "Cancel") != "Apply") return;
            var result = await verbs.DecideAsync(repositoryRoot, request, "Applying your decisions");
            if (result == null) return;
            if (result.Succeeded) await package.SayDoneAsync(result.Words);
            else verbs.ShowRefusal(result.Words);
        }

        private static string ThenAsk => $"When nothing else is needed, tell the session's AI: {AskTheAi}";

        /// <summary>
        /// Brings the session's AI forward and says what to tell it. Where it
        /// is not running here a new one is offered, which is told as it opens.
        /// </summary>
        private async Task HandToTheAiAsync(string repositoryRoot, WorkExplorerNode? row, OwedItem item)
        {
            if (await new EngineTab(package).ShowRunningAsync(repositoryRoot, item.SessionNumber))
            {
                await package.SayDoneAsync($"Tell the session's AI: {AskTheAi}");
                return;
            }
            await package.JoinableTaskFactory.SwitchToMainThreadAsync();
            const string open = "Open an AI";
            var chosen = ActionDialog.Choose(
                $"Open an AI to carry on session {item.SessionNumber}?",
                $"The session's AI is not running in an Engine tab. If it is still open somewhere else, cancel this and tell it there: {AskTheAi}",
                new[] { open, "Cancel" },
                open,
                "Cancel");
            if (chosen != open) return;
            var action = row?.Actions.FirstOrDefault(offered => offered.Id == ActionIds.ContinueSession);
            if (row != null && action != null) await new RowActions(package).RunAsync(repositoryRoot, row, action);
            else new LifecycleActions(package).ShowRefusal($"The Work Explorer does not offer Continue Session on session {item.SessionNumber} at this moment, so no AI was opened.");
        }

        /// <summary>The row of session <paramref name="session"/> among <paramref name="nodes"/> and all below them, or null.</summary>
        public static WorkExplorerNode? RowOf(IEnumerable<WorkExplorerNode> nodes, int session)
        {
            foreach (var node in nodes)
            {
                if (node.Session == session) return node;
                var below = RowOf(node.Children, session);
                if (below != null) return below;
            }
            return null;
        }
    }
}
