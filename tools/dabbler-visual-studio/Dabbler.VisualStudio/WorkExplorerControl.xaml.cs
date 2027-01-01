using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Input;
using Dabbler.VisualStudio.Core;
using Microsoft.VisualStudio.PlatformUI;

namespace Dabbler.VisualStudio
{
    /// <summary>
    /// The Work Explorer's content: a tree bound to a <see cref="WorkExplorerTree"/>
    /// as its data context. It decides nothing about an action: it says which
    /// one a developer chose, and the window runs it.
    /// </summary>
    public partial class WorkExplorerControl : UserControl
    {
        public WorkExplorerControl()
        {
            InitializeComponent();
            RowKeys.FocusRowsWhenShown(this, Rows);
            // A status picture is chosen for the theme as its row is drawn, so a theme change redraws the rows.
            Loaded += (_, _) => VSColorTheme.ThemeChanged += OnThemeChanged;
            Unloaded += (_, _) => VSColorTheme.ThemeChanged -= OnThemeChanged;
        }

        private void OnThemeChanged(ThemeChangedEventArgs e)
        {
            Rows.Items.Refresh();
        }

        /// <summary>
        /// A menu item was clicked, or a row with a `click` was double-clicked
        /// or had Enter pressed on it: the action, and the row it was chosen on.
        /// </summary>
        public event EventHandler<(WorkExplorerNode Node, WorkExplorerAction Action)>? ActionChosen;

        /// <summary>Start Session with Different Models was clicked: the row, and its Start Session to be run with other answers.</summary>
        public event EventHandler<(WorkExplorerNode Node, WorkExplorerAction Action)>? DifferentModelsChosen;

        /// <summary>Compare With Its Start was clicked on a complete session's row: that session's number.</summary>
        public event EventHandler<string>? CompareChosen;

        /// <summary>Set Up Dabbler in This Solution was clicked, under the sentence saying the repository has no session plan.</summary>
        public event EventHandler? SetUpChosen;

        /// <summary>A way on was chosen from an item of the list of what is waiting on a person.</summary>
        public event EventHandler<(OwedItem Item, OwedWay Way)>? WayChosen;

        /// <summary>Read All of It was clicked on an item of that list.</summary>
        public event EventHandler<OwedItem>? OwedPageChosen;

        /// <summary>Apply was clicked, for every card decided in that list.</summary>
        public event EventHandler? ApplyChosen;

        /// <summary>Shows <paramref name="owed"/> above the tree, whenever it holds anything.</summary>
        internal void ShowOwed(OwedList owed)
        {
            OwedPanel.DataContext = owed;
        }

        /// <summary>Opens the item's ways on as a menu under the button, each with its cost on hover.</summary>
        private void OnWaysOnClick(object sender, RoutedEventArgs e)
        {
            var button = (Button)sender;
            if (!(button.DataContext is OwedItem item)) return;
            var menu = button.ContextMenu;
            menu.Items.Clear();
            foreach (var way in item.Ways)
            {
                var choice = new MenuItem { Header = new TextBlock { Text = way.Title }, ToolTip = $"{way.Cost}\n\n{way.Command}" };
                choice.Click += (_, _) => WayChosen?.Invoke(this, (item, way));
                menu.Items.Add(choice);
            }
            menu.PlacementTarget = button;
            menu.Placement = PlacementMode.Bottom;
            menu.IsOpen = true;
        }

        private void OnReadOwedClick(object sender, RoutedEventArgs e)
        {
            if (((FrameworkElement)sender).DataContext is OwedItem item) OwedPageChosen?.Invoke(this, item);
        }

        private void OnApplyClick(object sender, RoutedEventArgs e)
        {
            ApplyChosen?.Invoke(this, EventArgs.Empty);
        }

        private void OnSetUpClick(object sender, RoutedEventArgs e)
        {
            SetUpChosen?.Invoke(this, EventArgs.Empty);
        }

        private void OnRowMenuOpening(object sender, ContextMenuEventArgs e)
        {
            if (!Fill((FrameworkElement)sender)) e.Handled = true;
        }

        /// <summary>The context-menu key or Shift+F10 on the selected row opens its menu, as a right-click does.</summary>
        private void OnRowsMenuKey(object sender, ContextMenuEventArgs e)
        {
            RowKeys.OpenMenu(e, Fill);
        }

        /// <summary>A row selected -- by the keyboard or a notice's button -- is scrolled into view.</summary>
        private void OnItemSelected(object sender, RoutedEventArgs e)
        {
            if (e.OriginalSource is TreeViewItem item) item.BringIntoView();
        }

        /// <summary>Fills a row's menu with its actions; false where it has none.</summary>
        private bool Fill(FrameworkElement row)
        {
            if (!(row.DataContext is WorkExplorerNode node) || (node.Actions.Count == 0 && node.CompleteSession == null) || row.ContextMenu == null) return false;
            node.IsSelected = true;
            row.ContextMenu.Items.Clear();
            foreach (var action in node.Actions)
            {
                var item = new MenuItem { Header = action.Title };
                item.Click += (_, _) => ActionChosen?.Invoke(this, (node, action));
                row.ContextMenu.Items.Add(item);
                // The same start, asked: offered wherever Start Session is, as VS Code offers it.
                if (action.Id != ActionIds.StartSession) continue;
                var different = new MenuItem { Header = "Start Session with Different Models" };
                different.Click += (_, _) => DifferentModelsChosen?.Invoke(this, (node, action));
                row.ContextMenu.Items.Add(different);
            }
            // What the session committed, offered where its work is finished.
            if (node.CompleteSession is string session)
            {
                var compare = new MenuItem { Header = "Compare With Its Start" };
                compare.Click += (_, _) => CompareChosen?.Invoke(this, session);
                row.ContextMenu.Items.Add(compare);
            }
            return true;
        }

        private void OnRowMouseDown(object sender, MouseButtonEventArgs e)
        {
            if (e.ClickCount != 2 || !(((FrameworkElement)sender).DataContext is WorkExplorerNode node)) return;
            if (Activate(node)) e.Handled = true;
        }

        private void OnRowsKeyDown(object sender, KeyEventArgs e)
        {
            if (e.Key == Key.Enter && Rows.SelectedItem is WorkExplorerNode node && Activate(node)) e.Handled = true;
        }

        /// <summary>Runs the row's own `click`; false where it has none.</summary>
        private bool Activate(WorkExplorerNode node)
        {
            var click = node.Row.Click;
            if (click == null) return false;
            ActionChosen?.Invoke(this, (node, click));
            return true;
        }
    }
}
