using System;
using System.Collections.Generic;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using Dabbler.VisualStudio.Core;
using EnvDTE;
using Microsoft.VisualStudio;
using Microsoft.VisualStudio.Shell;
using Microsoft.VisualStudio.Shell.Interop;
using Task = System.Threading.Tasks.Task;

namespace Dabbler.VisualStudio
{
    /// <summary>
    /// Tools > Dabbler: Layout, its key and the Work Explorer's button. The
    /// first use records the developer's arrangement as a window
    /// configuration, which Visual Studio puts back exactly and which never
    /// joins the layouts Window > Apply Window Layout lists, and then
    /// arranges Dabbler's windows as VS Code's are: the Dabbler Configuration
    /// window at the top of the left edge with the Work Explorer below it,
    /// the session's engine in the editor, and the Dabbler Terminal alone
    /// down the right edge. The
    /// next use puts the recorded arrangement back, and ends
    /// no engine. A window moves only where its registration puts it the
    /// first time a profile shows it; no call re-docks a window already
    /// placed (docs/uat/uat-visual-studio.md section 9).
    /// </summary>
    internal sealed class DabblerLayoutCommand
    {
        private readonly DabblerPackage package;

        public DabblerLayoutCommand(DabblerPackage package)
        {
            this.package = package;
        }

        /// <summary>The command: the layout applied, or the developer's windows put back.</summary>
        public Task RunAsync() => UseAsync(atStart: false);

        /// <summary>
        /// A session's engine has opened: the layout applied where Tools >
        /// Options says a start applies it, as the command would, so the
        /// command's next use goes back.
        /// </summary>
        public Task StartedAsync() => UseAsync(atStart: true);

        /// <summary>
        /// One use, and whatever it throws said rather than left to
        /// FileAndForget, which swallows it: a use that changes nothing
        /// always says why.
        /// </summary>
        private async Task UseAsync(bool atStart)
        {
            try
            {
                await TryUseAsync(atStart);
            }
            catch (Exception error) when (!(error is OperationCanceledException))
            {
                await package.JoinableTaskFactory.SwitchToMainThreadAsync(package.DisposalToken);
                Say($"Dabbler: Layout did not finish ({error.Message.TrimEnd('.')}).");
            }
        }

        private async Task TryUseAsync(bool atStart)
        {
            await package.JoinableTaskFactory.SwitchToMainThreadAsync(package.DisposalToken);
            if (!(await package.GetServiceAsync(typeof(SDTE)) is DTE dte))
            {
                await package.JoinableTaskFactory.SwitchToMainThreadAsync(package.DisposalToken);
                Say("Visual Studio's window configurations could not be reached, so nothing was moved.");
                return;
            }
            await package.JoinableTaskFactory.SwitchToMainThreadAsync(package.DisposalToken);
            var configurations = dte.WindowConfigurations;
            var names = Read(configurations, out var unreadable);
            if (atStart && !DabblerLayout.AtStart(package.LayoutAtStart, names)) return;
            var active = configurations.ActiveConfigurationName;
            var use = DabblerLayout.Use(names, active, unreadable);
            if (use.Move == LayoutMove.GoBack)
            {
                GoBack(configurations, use);
                return;
            }
            if (use.Move == LayoutMove.Forget)
            {
                Forget(configurations, DabblerLayout.Lost(names, active));
                Tell(configurations, applied: false, use.Record);
                return;
            }
            try
            {
                configurations.Add(use.Record);
            }
            catch (Exception error) when (error is ArgumentException || error is COMException)
            {
                // Nothing is moved that could not be put back.
                Say($"Your windows could not be recorded, so nothing was moved ({error.Message.TrimEnd('.')}).");
                return;
            }
            await ApplyAsync();
        }

        /// <summary>The Dabbler windows shown in the order the layout gives.</summary>
        private async Task ApplyAsync()
        {
            foreach (var window in DabblerLayout.Shows)
            {
                if (window == LayoutWindow.Engine) await ShowEngineAsync();
                else await package.ShowToolWindowAsync(TypeOf(window), 0, create: true, package.DisposalToken);
            }
        }

        /// <summary>The tab of the engine of a session, or of any engine, brought forward; none where no tab holds one.</summary>
        private async Task ShowEngineAsync()
        {
            await package.JoinableTaskFactory.SwitchToMainThreadAsync(package.DisposalToken);
            var attached = package.EngineWindows.Where(pane => pane.Pipe != null).ToList();
            var engine = attached.FirstOrDefault(pane => pane.Session != null) ?? attached.FirstOrDefault();
            if (engine != null) ErrorHandler.ThrowOnFailure(((IVsWindowFrame)engine.Frame).Show());
        }

        private static System.Type TypeOf(LayoutWindow window) => window switch
        {
            LayoutWindow.WorkExplorer => typeof(WorkExplorerWindow),
            LayoutWindow.Terminal => typeof(TerminalWindow),
            LayoutWindow.Configuration => typeof(ConfigurationWindow),
            _ => throw new ArgumentOutOfRangeException(nameof(window)),
        };

        /// <summary>
        /// The arrangement recorded before the layout, put back exactly and
        /// the record forgotten. The active configuration takes in whatever
        /// is moved while it is active, so the record is applied, the
        /// configuration it was recorded over takes it in and becomes active
        /// again, and only then is the record deleted: deleting it while it
        /// is active would re-apply the moved arrangement. An Engine tab the
        /// record does not know is shown again, so no engine loses its tab.
        /// A record Visual Studio lists and cannot apply is forgotten and the
        /// windows left as they are, so the next use applies the layout.
        /// </summary>
        private void GoBack(WindowConfigurations configurations, LayoutUse use)
        {
            ThreadHelper.ThrowIfNotOnUIThread();
            var showing = new List<IVsWindowFrame>();
            foreach (var pane in package.EngineWindows)
            {
                if (pane.Pipe != null && pane.Frame is IVsWindowFrame frame && frame.IsVisible() == VSConstants.S_OK) showing.Add(frame);
            }
            var applied = false;
            try
            {
                configurations.Item(use.Record).Apply(true);
                applied = true;
            }
            catch (Exception error) when (error is ArgumentException || error is COMException)
            {
                Forget(configurations, new[] { use.Record });
            }
            if (applied)
            {
                var over = configurations.Item(use.Over);
                over.Update();
                over.Apply(true);
                configurations.Item(use.Record).Delete();
            }
            foreach (var frame in showing) frame.ShowNoActivate();
            Tell(configurations, applied, use.Record);
        }

        /// <summary>
        /// The configurations Visual Studio can read, and how many it lists
        /// and cannot. Enumerating them throws at one whose file Visual
        /// Studio lost, so each is read by its position.
        /// </summary>
        private static List<string> Read(WindowConfigurations configurations, out int unreadable)
        {
            ThreadHelper.ThrowIfNotOnUIThread();
            var names = new List<string>();
            unreadable = 0;
            for (var position = 1; position <= configurations.Count; position++)
            {
                try
                {
                    names.Add(configurations.Item(position).Name);
                }
                catch (ArgumentException)
                {
                    unreadable++;
                }
            }
            return names;
        }

        /// <summary>
        /// A record that cannot be read or applied deleted without moving a
        /// window. Visual Studio deletes no record whose file it lost, but a
        /// record made under that name takes its place, so the windows as
        /// they are are recorded under each name it may have until Visual
        /// Studio lists nothing it cannot read, and each such record deleted.
        /// </summary>
        private static void Forget(WindowConfigurations configurations, IEnumerable<string> names)
        {
            ThreadHelper.ThrowIfNotOnUIThread();
            foreach (var name in names)
            {
                try
                {
                    configurations.Add(name);
                    configurations.Item(name).Delete();
                }
                catch (Exception error) when (error is ArgumentException || error is COMException)
                {
                    // Still listed: the developer is told how to remove it.
                }
                Read(configurations, out var unreadable);
                if (unreadable == 0) return;
            }
        }

        /// <summary>What a use that put no windows back says.</summary>
        private void Tell(WindowConfigurations configurations, bool applied, string record)
        {
            ThreadHelper.ThrowIfNotOnUIThread();
            var names = Read(configurations, out var unreadable);
            var message = DabblerLayout.Message(DabblerLayout.Back(applied, names, unreadable, record));
            if (message != null) Say(message);
        }

        private void Say(string text)
        {
            ThreadHelper.ThrowIfNotOnUIThread();
            VsShellUtilities.ShowMessageBox(package, text, "Dabbler", OLEMSGICON.OLEMSGICON_WARNING, OLEMSGBUTTON.OLEMSGBUTTON_OK, OLEMSGDEFBUTTON.OLEMSGDEFBUTTON_FIRST);
        }
    }
}
