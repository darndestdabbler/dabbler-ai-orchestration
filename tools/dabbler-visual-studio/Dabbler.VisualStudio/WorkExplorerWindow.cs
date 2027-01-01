using System;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using Dabbler.VisualStudio.Core;
using Microsoft.VisualStudio.Imaging;
using Microsoft.VisualStudio.Shell;
using Microsoft.VisualStudio.Shell.Interop;
using Microsoft.VisualStudio.Threading;
using SolutionEvents = Microsoft.VisualStudio.Shell.Events.SolutionEvents;
using Task = System.Threading.Tasks.Task;

namespace Dabbler.VisualStudio
{
    /// <summary>
    /// The Dabbler Work Explorer: the tree `dabbler view work-explorer --follow`
    /// prints for the git repository holding the open solution, shown again
    /// whole each time the router prints it.
    /// </summary>
    // A profile places a window once, where its registration says, and
    // keeps it there; this identity is the one registered below the
    // Configuration window on the left.
    [Guid("d808b905-30d8-432e-8153-8dd924e9b087")]
    public sealed class WorkExplorerWindow : ToolWindowPane
    {
        private readonly WorkExplorerTree tree = new WorkExplorerTree();

        // What is waiting on a person, shown above the tree.
        private readonly OwedList owed = new OwedList();

        private RouterFollow? follow;

        private RouterFollow? owedFollow;

        // The repository being followed, which a row's action runs in; main thread only.
        private string? repositoryRoot;

        // Which following is current. A document or a restart that belongs to
        // an earlier one is dropped; read and written on the main thread only.
        private int generation;

        // The information bar the window shows last; main thread only.
        private IVsInfoBarUIElement? infoBar;

        public WorkExplorerWindow()
            : base(null)
        {
            Caption = "Dabbler Work Explorer";
            ToolBar = new System.ComponentModel.Design.CommandID(DabblerPackage.CommandSet, DabblerPackage.WorkExplorerToolbarId);
            var control = new WorkExplorerControl { DataContext = tree };
            control.ActionChosen += OnActionChosen;
            control.DifferentModelsChosen += OnDifferentModelsChosen;
            control.CompareChosen += OnCompareChosen;
            control.SetUpChosen += OnSetUpChosen;
            control.WayChosen += OnWayChosen;
            control.OwedPageChosen += OnOwedPageChosen;
            control.ApplyChosen += OnApplyChosen;
            control.ShowOwed(owed);
            Content = control;
        }

        // Whether a set-up is running, so a second click does not start another; main thread only.
        private bool settingUp;

        private void OnSetUpChosen(object sender, EventArgs e)
        {
            var root = repositoryRoot;
            if (root == null || settingUp) return;
            settingUp = true;
            Dabbler.JoinableTaskFactory.RunAsync(async () =>
            {
                try
                {
                    await new SolutionSetUp(Dabbler).RunAsync(root, Restart);
                }
                finally
                {
                    await Dabbler.JoinableTaskFactory.SwitchToMainThreadAsync();
                    settingUp = false;
                }
            }).FileAndForget("dabbler/work-explorer/set-up");
        }

        private void OnDifferentModelsChosen(object sender, (WorkExplorerNode Node, WorkExplorerAction Action) chosen)
        {
            var root = repositoryRoot;
            if (root == null) return;
            Dabbler.JoinableTaskFactory.RunAsync(() => new SessionStarter(Dabbler).StartWithDifferentModelsAsync(root, chosen.Action, chosen.Node.Session))
                .FileAndForget("dabbler/work-explorer/different-models");
        }

        private void OnCompareChosen(object sender, string session)
        {
            var root = repositoryRoot;
            if (root == null) return;
            Dabbler.JoinableTaskFactory.RunAsync(() => new CompareWithStart(Dabbler).CompareAsync(root, session))
                .FileAndForget("dabbler/work-explorer/compare");
        }

        private void OnActionChosen(object sender, (WorkExplorerNode Node, WorkExplorerAction Action) chosen)
        {
            var root = repositoryRoot;
            if (root == null) return;
            Dabbler.JoinableTaskFactory.RunAsync(() => new RowActions(Dabbler).RunAsync(root, chosen.Node, chosen.Action))
                .FileAndForget("dabbler/work-explorer/action");
        }

        private void OnOwedPageChosen(object sender, OwedItem item)
        {
            ThreadHelper.ThrowIfNotOnUIThread();
            if (item.Change == null || !(item.SessionNumber is int session))
            {
                Dabbler.Session?.Show(item.Sentence, item.Page);
                return;
            }
            Dabbler.JoinableTaskFactory.RunAsync(() => new CompareWithStart(Dabbler).ComparePlanAsync(session, item.Change))
                .FileAndForget("dabbler/work-explorer/compare-plan");
        }

        private void OnWayChosen(object sender, (OwedItem Item, OwedWay Way) chosen)
        {
            var root = repositoryRoot;
            if (root == null) return;
            var row = chosen.Item.SessionNumber is int session ? OwedActions.RowOf(tree.Roots, session) : null;
            Dabbler.JoinableTaskFactory.RunAsync(() => new OwedActions(Dabbler).TakeAsync(root, row, chosen.Item, chosen.Way))
                .FileAndForget("dabbler/work-explorer/way-on");
        }

        // Whether an Apply is running, so a second click does not start another; main thread only.
        private bool applying;

        private void OnApplyChosen(object sender, EventArgs e)
        {
            var root = repositoryRoot;
            if (root == null || applying) return;
            applying = true;
            Dabbler.JoinableTaskFactory.RunAsync(async () =>
            {
                try
                {
                    await new OwedActions(Dabbler).ApplyAsync(root, owed);
                }
                finally
                {
                    await Dabbler.JoinableTaskFactory.SwitchToMainThreadAsync();
                    applying = false;
                }
            }).FileAndForget("dabbler/work-explorer/apply");
        }

        private DabblerPackage Dabbler => (DabblerPackage)Package;

        /// <summary>
        /// Says <paramref name="text"/> in an information bar across the top
        /// of the window, in place of the one it said last.
        /// </summary>
        internal void Say(string text)
        {
            ThreadHelper.ThrowIfNotOnUIThread();
            infoBar?.Close();
            infoBar = null;
            if (!(GetService(typeof(SVsInfoBarUIFactory)) is IVsInfoBarUIFactory factory)) return;
            infoBar = factory.CreateInfoBar(new InfoBarModel(text, KnownMonikers.StatusInformation));
            AddInfoBar(infoBar);
        }

        /// <summary>
        /// Selects session <paramref name="session"/> of the repository at
        /// <paramref name="root"/>. Where the window is still filling with
        /// that repository, it is selected once the document arrives. Where
        /// the session is in another repository -- one the developer has moved
        /// away from -- the window shows that repository instead, until the
        /// solution changes, and selects it there.
        /// </summary>
        internal void Reveal(string root, string session)
        {
            ThreadHelper.ThrowIfNotOnUIThread();
            pendingReveal = null;
            if (tree.Reveal(root, session)) return;
            pendingReveal = (root, session);
            if (string.Equals(root, repositoryRoot, StringComparison.OrdinalIgnoreCase))
            {
                if (tree.Roots.Count == 0 && tree.Message == null) return;
                pendingReveal = null;
                SayNotShown(root, session);
                return;
            }
            shownInstead = root;
            Restart();
        }

        private void SayNotShown(string root, string session)
        {
            ThreadHelper.ThrowIfNotOnUIThread();
            Say($"Session {session} of {root} is not in the Work Explorer's tree.");
        }

        // The session to select once the next document is shown; main thread only.
        private (string Root, string Session)? pendingReveal;

        // The repository shown in place of the open solution's, because a
        // notice asked for one of its sessions; null once the solution
        // changes. Main thread only.
        private string? shownInstead;

        public override void OnToolWindowCreated()
        {
            base.OnToolWindowCreated();
            SolutionEvents.OnAfterOpenSolution += OnSolutionChanged;
            SolutionEvents.OnAfterCloseSolution += OnSolutionChanged;
            Restart();
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                SolutionEvents.OnAfterOpenSolution -= OnSolutionChanged;
                SolutionEvents.OnAfterCloseSolution -= OnSolutionChanged;
                generation++;
                Stop();
            }
            base.Dispose(disposing);
        }

        private void OnSolutionChanged(object sender, EventArgs e)
        {
            shownInstead = null;
            Restart();
        }

        private void Restart()
        {
            Dabbler.JoinableTaskFactory.RunAsync(RestartAsync).FileAndForget("dabbler/work-explorer/follow");
        }

        /// <summary>
        /// Stops what is followed, and follows the repository a notice asked
        /// for, or else the open solution's, where there is one.
        /// </summary>
        private async Task RestartAsync()
        {
            await Dabbler.JoinableTaskFactory.SwitchToMainThreadAsync();
            var mine = ++generation;
            Stop();
            repositoryRoot = null;
            tree.Roots.Clear();
            tree.Message = null;
            owed.Show(null);
            var root = shownInstead;
            if (root == null)
            {
                var folder = await Dabbler.SolutionFolderAsync();
                if (mine != generation) return;
                if (folder == null)
                {
                    tree.Message = WorkExplorerTree.NoSolution;
                    return;
                }
                root = WorkExplorerTree.RepositoryRootOf(folder);
                if (root == null)
                {
                    tree.Message = WorkExplorerTree.NotInRepository;
                    return;
                }
            }
            if (!await Dabbler.EnsureNodeAsync() || mine != generation) return;
            var router = Dabbler.Router;
            if (router == null) return;
            repositoryRoot = root;
            follow = new RouterFollow(
                router,
                root,
                new[] { "view", "work-explorer", "--repo-root", root, "--follow" },
                line => OnDocument(mine, line),
                Dabbler.Commands);
            owedFollow = new RouterFollow(
                router,
                root,
                new[] { "view", "owed", "--repo-root", root, "--follow" },
                line => OnOwed(mine, line),
                Dabbler.Commands);
        }

        /// <summary>One line of the list of what is waiting on a person, shown as the tree's documents are.</summary>
        private void OnOwed(int mine, string line)
        {
            OwedDocument document;
            try
            {
                document = OwedDocument.Parse(line);
            }
            catch (FormatException error)
            {
                Dabbler.Commands?.Wrote(error.Message);
                return;
            }
            Dabbler.JoinableTaskFactory.RunAsync(async () =>
            {
                await Dabbler.JoinableTaskFactory.SwitchToMainThreadAsync();
                if (mine == generation) owed.Show(document);
            }).FileAndForget("dabbler/work-explorer/owed");
        }

        /// <summary>
        /// One line the router printed, read off the main thread and shown on
        /// it. A line that is not a document is said in the Dabbler Commands
        /// pane, and the tree stays as it was.
        /// </summary>
        private void OnDocument(int mine, string line)
        {
            WorkExplorerDocument document;
            try
            {
                document = WorkExplorerDocument.Parse(line);
            }
            catch (FormatException error)
            {
                Dabbler.Commands?.Wrote(error.Message);
                return;
            }
            Dabbler.JoinableTaskFactory.RunAsync(async () =>
            {
                await Dabbler.JoinableTaskFactory.SwitchToMainThreadAsync();
                if (mine != generation) return;
                tree.Show(document);
                if (pendingReveal is (string root, string session))
                {
                    if (!tree.Reveal(root, session)) SayNotShown(root, session);
                    else if (shownInstead != null) Say($"This window shows {root}, where session {session} is, until a solution is opened or closed.");
                }
                pendingReveal = null;
            }).FileAndForget("dabbler/work-explorer/show");
        }

        private void Stop()
        {
            follow?.Dispose();
            follow = null;
            owedFollow?.Dispose();
            owedFollow = null;
        }
    }
}
