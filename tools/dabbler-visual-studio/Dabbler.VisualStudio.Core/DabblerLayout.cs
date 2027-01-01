using System;
using System.Collections.Generic;
using System.Linq;

namespace Dabbler.VisualStudio.Core
{
    /// <summary>What one use of the Dabbler Layout command does.</summary>
    public enum LayoutMove
    {
        /// <summary>Record the developer's arrangement, then arrange the Dabbler windows.</summary>
        Apply,

        /// <summary>Put back the arrangement recorded before the layout.</summary>
        GoBack,

        /// <summary>
        /// Forget a record Visual Studio lists and cannot read, leaving the
        /// windows as they are.
        /// </summary>
        Forget,
    }

    /// <summary>How a way back ended.</summary>
    public enum LayoutBack
    {
        /// <summary>The recorded arrangement is back and the record gone.</summary>
        PutBack,

        /// <summary>The record could not be read or applied; it is gone and the windows are as they were.</summary>
        Forgotten,

        /// <summary>Visual Studio lists a record it can neither read nor delete.</summary>
        StillListed,
    }

    /// <summary>A Dabbler window the layout shows.</summary>
    public enum LayoutWindow
    {
        WorkExplorer,
        Terminal,
        Configuration,

        /// <summary>The tab of the session's engine, in the editor area.</summary>
        Engine,
    }

    /// <summary>
    /// One use of the command: the move, the window configuration that holds
    /// the developer's arrangement, and the configuration that was active
    /// when it was recorded, which the way back puts that arrangement into.
    /// </summary>
    public sealed class LayoutUse
    {
        public LayoutUse(LayoutMove move, string record, string over)
        {
            Move = move;
            Record = record;
            Over = over;
        }

        public LayoutMove Move { get; }

        public string Record { get; }

        public string Over { get; }
    }

    /// <summary>
    /// Dabbler Layout's one decision. Whether the layout is applied is kept
    /// in Visual Studio, as the window configuration recording the
    /// arrangement before it, so it survives Visual Studio closing; the
    /// record's name carries the configuration that was active then, since
    /// the active configuration takes in every window moved while it is.
    /// </summary>
    public static class DabblerLayout
    {
        private const string Prefix = "Dabbler: before the layout, over ";

        /// <summary>
        /// The windows the layout shows, in the order it shows them:
        /// Configuration before the Work Explorer, which is placed below it,
        /// and the engine last, so that its tab is the one in front.
        /// </summary>
        public static IReadOnlyList<LayoutWindow> Shows { get; } = new[]
        {
            LayoutWindow.Configuration,
            LayoutWindow.WorkExplorer,
            LayoutWindow.Terminal,
            LayoutWindow.Engine,
        };

        /// <summary>
        /// Go back where <paramref name="configurations"/> holds a record,
        /// into the configuration it was recorded over. Otherwise forget
        /// where Visual Studio lists configurations it cannot read
        /// (<paramref name="unreadable"/>) -- a Visual Studio ended while the
        /// layout was applied lists a record whose file it never wrote --
        /// and apply where it does not, recording over <paramref name="active"/>.
        /// </summary>
        public static LayoutUse Use(IEnumerable<string> configurations, string active, int unreadable = 0)
        {
            var record = configurations.FirstOrDefault(name => name.StartsWith(Prefix, StringComparison.Ordinal));
            if (record != null) return new LayoutUse(LayoutMove.GoBack, record, record.Substring(Prefix.Length));
            return new LayoutUse(unreadable > 0 ? LayoutMove.Forget : LayoutMove.Apply, Prefix + active, active);
        }

        /// <summary>
        /// The names a record Visual Studio cannot read may have, the one over
        /// <paramref name="active"/> first: Visual Studio does not say the
        /// name of a configuration it cannot read, and a record made under a
        /// name it lost takes that name's place, so one of these, recorded
        /// and deleted, forgets it.
        /// </summary>
        public static IReadOnlyList<string> Lost(IEnumerable<string> configurations, string active)
        {
            return new[] { active }.Concat(configurations).Distinct(StringComparer.Ordinal).Select(name => Prefix + name).ToList();
        }

        /// <summary>
        /// How a way back or a forgetting ended: the record
        /// <paramref name="applied"/> or not, then the configurations Visual
        /// Studio lists and the number it cannot read once the record was
        /// deleted.
        /// </summary>
        public static LayoutBack Back(bool applied, IEnumerable<string> configurations, int unreadable, string record)
        {
            if (unreadable > 0 || configurations.Contains(record, StringComparer.Ordinal)) return LayoutBack.StillListed;
            return applied ? LayoutBack.PutBack : LayoutBack.Forgotten;
        }

        /// <summary>What a use that put no windows back says; null where it put them back.</summary>
        public static string? Message(LayoutBack back) => back switch
        {
            LayoutBack.Forgotten =>
                "Your windows from before the Dabbler layout could not be put back: Visual Studio has lost their record, "
                + "usually because it ended while the layout was applied. Dabbler has forgotten the record and left your windows as they are; "
                + "use Dabbler: Layout again to apply the layout afresh.",
            LayoutBack.StillListed =>
                "Your windows from before the Dabbler layout could not be put back, and Visual Studio still lists their record, "
                + $"an entry named \"{Prefix}...\", which it can neither read nor delete. With Visual Studio closed, remove that entry, "
                + "and the file name after it, from Windows.index in Visual Studio's WindowLayouts folder; Dabbler: Layout works again at the next start.",
            _ => null,
        };

        /// <summary>
        /// Whether a session's start applies the layout: where Tools >
        /// Options says so (<paramref name="option"/>), and the layout is not
        /// applied already -- a start never takes it back.
        /// </summary>
        public static bool AtStart(bool option, IEnumerable<string> configurations)
        {
            return option && Use(configurations, "").Move == LayoutMove.Apply;
        }
    }
}
