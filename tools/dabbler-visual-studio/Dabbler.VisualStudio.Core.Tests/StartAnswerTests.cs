using System.Linq;
using Dabbler.VisualStudio.Core;
using Xunit;

namespace Dabbler.VisualStudio.Core.Tests
{
    public class StartAnswerTests
    {
        [Fact]
        public void Buttons_are_the_ways_on_a_refused_start_names()
        {
            var refused = StartAnswer.Parse(
                "{\"registered\":false,\"refusal\":\"the tree has uncommitted changes\",\"starting_point\":true," +
                "\"ways_on\":[{\"way\":\"commit\",\"args\":[\"session\",\"start\",\"--json\",\"--commit-changes\"]}," +
                "{\"way\":\"undo\",\"args\":[\"session\",\"start\",\"--json\",\"--undo-changes\"]}]}\n");

            Assert.False(refused.Registered);
            Assert.Equal("the tree has uncommitted changes", refused.Refusal);
            Assert.Equal(new[] { "Commit them as the starting point", "Undo the Changes" }, refused.Buttons.Select(b => b.Title));
            Assert.Equal(new[] { "session", "start", "--json", "--commit-changes" }, refused.Buttons[0].Args);
            Assert.Equal(new[] { "session", "start", "--json", "--undo-changes" }, refused.Buttons[1].Args);

            var registered = StartAnswer.Parse("{\"registered\":true,\"refusal\":null,\"starting_point\":false,\"ways_on\":[]}");
            Assert.True(registered.Registered);
            Assert.Empty(registered.Buttons);
        }

        [Fact]
        public void Buttons_answer_which_line_a_start_asks_for()
        {
            var asked = StartAnswer.Parse(
                "{\"registered\":false,\"session\":null,\"refusal\":\"Which line?\",\"starting_point\":false," +
                "\"ways_on\":[{\"way\":\"own\",\"args\":[\"session\",\"start\",\"--line=own\"]},{\"way\":\"main\",\"args\":[\"session\",\"start\",\"--line=main\"]}]}");

            Assert.Equal("Dabbler: which line of sessions?", asked.Title);
            Assert.Equal(new[] { "Use My Own Line", "Use the Main Line" }, asked.Buttons.Select(b => b.Title));
            Assert.Equal(new[] { "session", "start", "--line=own" }, asked.Buttons[0].Args);
        }

        [Fact]
        public void Session_is_the_one_the_start_registered_and_null_where_it_registered_none()
        {
            Assert.Equal(7, StartAnswer.Parse("{\"registered\":true,\"session\":7,\"refusal\":null,\"starting_point\":false,\"ways_on\":[]}").Session);
            Assert.Null(StartAnswer.Parse("{\"registered\":false,\"session\":null,\"refusal\":\"no\",\"starting_point\":false,\"ways_on\":[]}").Session);
        }
    }
}
