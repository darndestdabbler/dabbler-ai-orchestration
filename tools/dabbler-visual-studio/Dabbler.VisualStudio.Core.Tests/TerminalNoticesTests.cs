using System;
using System.IO;
using Dabbler.VisualStudio.Core;
using Xunit;

namespace Dabbler.VisualStudio.Core.Tests
{
    public sealed class TerminalNoticesTests : IDisposable
    {
        private const string Root = @"C:\work\shop";

        private const string Paused =
            "{\"kind\":\"notice\",\"notice\":\"paused\",\"session\":\"358\",\"stop\":\"blocked\",\"reason\":\"The step is blocked.\",\"who\":\"You\"," +
            "\"message\":\"Dabbler: session 358 is paused (blocked) — The step is blocked. You act next.\"}";

        private const string Executing =
            "{\"kind\":\"line\",\"at\":null,\"clock\":\"10:01:35\",\"event\":\"phase\",\"fields\":{\"session\":\"358\",\"now\":\"work\"},\"voice\":\"358 ─ framework\",\"spans\":[]}";

        private const string Complete =
            "{\"kind\":\"line\",\"at\":null,\"clock\":\"11:02:00\",\"event\":\"phase\",\"fields\":{\"session\":\"358\",\"now\":\"complete\"},\"voice\":\"358 ─ framework\",\"spans\":[]}";

        private const string Closed =
            "{\"kind\":\"line\",\"at\":null,\"clock\":\"11:02:00\",\"event\":\"session-closed\",\"fields\":{\"session\":\"358\"},\"voice\":\"358 ─ framework\",\"spans\":[]}";

        private const string Ended =
            "{\"kind\":\"notice\",\"notice\":\"ended\",\"session\":\"358\",\"outcome\":\"complete\",\"message\":\"Dabbler: session 358 is closed.\"}";

        private readonly string raisedFile = Path.Combine(Path.GetTempPath(), $"dabbler-notices-{Guid.NewGuid():N}", "raised.txt");

        public void Dispose()
        {
            var folder = Path.GetDirectoryName(raisedFile)!;
            if (Directory.Exists(folder)) Directory.Delete(folder, recursive: true);
        }

        [Fact]
        public void FollowArguments_name_Visual_Studio_and_the_folder_open()
        {
            Assert.Equal(
                new[] { "terminal", "--follow", "--json", "--host", "visualstudio", "--workspace", "shop" },
                TerminalNotices.FollowArguments(Root + @"\"));
        }

        [Fact]
        public void Read_raises_a_notice_once_and_not_again_after_a_restart()
        {
            var notices = new TerminalNotices(Root, raisedFile);

            var notice = notices.Read(Paused);
            Assert.NotNull(notice);
            Assert.Equal((TerminalNotice.Paused, "358"), (notice!.Kind, notice.Session));
            Assert.Equal("Dabbler: session 358 is paused (blocked) — The step is blocked. You act next.", notice.Message);

            Assert.Null(notices.Read(Paused));
            Assert.Null(new TerminalNotices(Root, raisedFile).Read(Paused));
        }

        [Fact]
        public void Read_takes_a_sessions_end_from_the_routers_notice_and_not_from_its_lines()
        {
            var notices = new TerminalNotices(Root, raisedFile);
            Assert.Null(notices.Read(Executing));
            Assert.True(notices.SessionOpen);
            Assert.Null(notices.Read(Complete));
            Assert.Null(notices.Read(Closed));

            var ended = notices.Read(Ended);
            Assert.NotNull(ended);
            Assert.Equal((TerminalNotice.Ended, "358", "Dabbler: session 358 is closed."), (ended!.Kind, ended.Session, ended.Message));
            Assert.False(notices.SessionOpen);
            Assert.Null(notices.Read(Ended));
        }

        [Fact]
        public void Read_takes_a_pause_as_its_session_seen_open()
        {
            var notices = new TerminalNotices(Root, raisedFile);
            Assert.NotNull(notices.Read(Paused));
            Assert.True(notices.SessionOpen);

            Assert.NotNull(notices.Read(Ended));
            Assert.False(notices.SessionOpen);
        }

        private const string Overdue =
            "{\"kind\":\"notice\",\"notice\":\"instruction-overdue\",\"step\":\"window\",\"seq\":\"2\",\"outstandingSeconds\":600," +
            "\"message\":\"Dabbler: step window (instruction 2) has been owed an answer for 10 min.\"}";

        [Fact]
        public void Read_raises_an_overdue_instruction_once_in_the_session_last_named()
        {
            var notices = new TerminalNotices(Root, raisedFile);
            Assert.Null(notices.Read(Executing));

            var notice = notices.Read(Overdue);
            Assert.NotNull(notice);
            Assert.Equal(
                (TerminalNotice.InstructionOverdue, "358", "Dabbler: step window (instruction 2) has been owed an answer for 10 min."),
                (notice!.Kind, notice.Session, notice.Message));

            Assert.Null(notices.Read(Overdue));
            var restarted = new TerminalNotices(Root, raisedFile);
            Assert.Null(restarted.Read(Executing));
            Assert.Null(restarted.Read(Overdue));
        }

        private const string Resumed =
            "{\"kind\":\"line\",\"at\":null,\"clock\":\"10:20:00\",\"event\":\"progress-resumed\",\"fields\":{\"past\":\"blocked\",\"from\":\"work\",\"phase\":\"verify\"},\"voice\":\"358 ─ framework\",\"spans\":[]}";

        // What the stream says after a rollback: the run it reads now is the session before.
        private const string Earlier =
            "{\"kind\":\"line\",\"at\":null,\"clock\":\"10:30:00\",\"event\":\"phase\",\"fields\":{\"session\":\"357\",\"now\":\"complete\"},\"voice\":\"357 ─ framework\",\"spans\":[]}";

        [Fact]
        public void Read_says_a_paused_session_moved_on_when_it_resumes_or_another_session_runs()
        {
            var resumed = new TerminalNotices(Root, raisedFile);
            Assert.Null(resumed.Read(Resumed));
            Assert.NotNull(resumed.Read(Paused));
            var moved = resumed.Read(Resumed);
            Assert.NotNull(moved);
            Assert.Equal((TerminalNotice.MovedOn, "358"), (moved!.Kind, moved.Session));
            Assert.Null(resumed.Read(Resumed));

            var rolledBack = new TerminalNotices(@"C:\work\other", raisedFile);
            Assert.Null(rolledBack.Read(Executing));
            Assert.NotNull(rolledBack.Read(Paused));
            var gone = rolledBack.Read(Earlier);
            Assert.NotNull(gone);
            Assert.Equal((TerminalNotice.MovedOn, "358"), (gone!.Kind, gone.Session));
            Assert.False(rolledBack.SessionOpen);
        }
    }
}
