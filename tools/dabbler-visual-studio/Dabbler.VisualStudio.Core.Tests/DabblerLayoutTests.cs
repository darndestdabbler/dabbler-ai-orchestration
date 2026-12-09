using Dabbler.VisualStudio.Core;
using Xunit;

namespace Dabbler.VisualStudio.Core.Tests
{
    public class DabblerLayoutTests
    {
        private static readonly string[] VisualStudios = { "Design", "Debug", "NoToolWin" };

        [Fact]
        public void Use_applies_and_records_over_the_active_configuration_where_nothing_is_recorded()
        {
            var use = DabblerLayout.Use(VisualStudios, "Design");

            Assert.Equal(LayoutMove.Apply, use.Move);
            Assert.Equal("Design", use.Over);
            Assert.DoesNotContain(use.Record, VisualStudios);
        }

        [Fact]
        public void Use_goes_back_to_what_the_first_use_recorded_and_then_applies_again()
        {
            var first = DabblerLayout.Use(VisualStudios, "Design");
            // The layout ran under Design, so Design is active at the second use too.
            var second = DabblerLayout.Use(new[] { "Design", "Debug", first.Record, "NoToolWin" }, "Design");

            Assert.Equal(LayoutMove.GoBack, second.Move);
            Assert.Equal(first.Record, second.Record);
            Assert.Equal("Design", second.Over);
            Assert.Equal(LayoutMove.Apply, DabblerLayout.Use(VisualStudios, "Design").Move);
        }

        [Fact]
        public void Use_goes_back_into_the_configuration_recorded_over_whatever_is_active_now()
        {
            var first = DabblerLayout.Use(VisualStudios, "Design");
            // A debugger started since: Visual Studio made Debug active.
            var second = DabblerLayout.Use(new[] { "Design", "Debug", "NoToolWin", first.Record }, "Debug");

            Assert.Equal("Design", second.Over);
        }

        [Fact]
        public void Use_forgets_where_visual_studio_lists_a_configuration_it_cannot_read()
        {
            // Visual Studio ended while the layout was applied: the record is listed, its file never written.
            var use = DabblerLayout.Use(VisualStudios, "Design", unreadable: 1);

            Assert.Equal(LayoutMove.Forget, use.Move);
        }

        [Fact]
        public void Lost_tries_the_record_over_the_active_configuration_first()
        {
            var lost = DabblerLayout.Lost(VisualStudios, "Debug");

            Assert.Equal(DabblerLayout.Use(VisualStudios, "Debug").Record, lost[0]);
            Assert.Equal(VisualStudios.Length, lost.Count);
        }

        [Fact]
        public void Back_forgets_a_record_that_could_not_be_read_so_the_next_use_applies_afresh()
        {
            var record = DabblerLayout.Use(VisualStudios, "Design").Record;

            var back = DabblerLayout.Back(false, VisualStudios, 0, record);

            Assert.Equal(LayoutBack.Forgotten, back);
            Assert.NotNull(DabblerLayout.Message(back));
            Assert.Equal(LayoutMove.Apply, DabblerLayout.Use(VisualStudios, "Design").Move);
        }

        [Fact]
        public void Back_names_a_record_still_listed_and_the_index_it_is_removed_from()
        {
            var record = DabblerLayout.Use(VisualStudios, "Design").Record;

            var back = DabblerLayout.Back(false, VisualStudios, 1, record);
            var message = DabblerLayout.Message(back);

            Assert.Equal(LayoutBack.StillListed, back);
            Assert.Contains("Dabbler: before the layout", message);
            Assert.Contains("Windows.index", message);
        }

        [Fact]
        public void Back_that_put_the_windows_back_says_nothing()
        {
            var record = DabblerLayout.Use(VisualStudios, "Design").Record;

            var back = DabblerLayout.Back(true, VisualStudios, 0, record);

            Assert.Equal(LayoutBack.PutBack, back);
            Assert.Null(DabblerLayout.Message(back));
        }

        [Fact]
        public void Shows_the_configuration_window_with_the_work_explorer_and_the_terminal()
        {
            Assert.Contains(LayoutWindow.Configuration, DabblerLayout.Shows);
            Assert.Contains(LayoutWindow.WorkExplorer, DabblerLayout.Shows);
            Assert.Contains(LayoutWindow.Terminal, DabblerLayout.Shows);
        }

        [Fact]
        public void AtStart_applies_the_layout_only_where_the_option_says_and_never_takes_it_back()
        {
            var applied = new[] { "Design", "Debug", "NoToolWin", DabblerLayout.Use(VisualStudios, "Design").Record };

            Assert.True(DabblerLayout.AtStart(true, VisualStudios));
            Assert.False(DabblerLayout.AtStart(false, VisualStudios));
            Assert.False(DabblerLayout.AtStart(true, applied));
        }
    }
}
