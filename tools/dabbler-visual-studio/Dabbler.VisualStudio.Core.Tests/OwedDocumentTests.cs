using System;
using System.Collections.Generic;
using System.Linq;
using Dabbler.VisualStudio.Core;
using Newtonsoft.Json;
using Xunit;

namespace Dabbler.VisualStudio.Core.Tests
{
    public class OwedDocumentTests
    {
        private static object Way(string command, string by = "person", string? action = null, params string[] blanks) => new
        {
            title = "Buy one more round",
            cost = "One more review.",
            command,
            argv = command.Split(' '),
            by,
            action,
            preview = (string[]?)null,
            blanks = blanks.Select(token => new { token, prompt = "Why?" }),
        };

        private static OwedDocument Document(int schemaVersion, params object[] ways) =>
            OwedDocument.Parse(JsonConvert.SerializeObject(new
            {
                schemaVersion,
                title = "Waiting on You: Session 007",
                count = ways.Length == 0 ? 0 : 1,
                groups = new object[]
                {
                    new { id = "decisions", title = "Decisions", items = Array.Empty<object>() },
                    new
                    {
                        id = "blocked-work",
                        title = "Blocked work",
                        items = ways.Length == 0 ? Array.Empty<object>() : new object[]
                        {
                            new
                            {
                                id = "C:/repo/7/blocked", repositoryRoot = "C:/repo", sessionNumber = 7, kind = "blocked",
                                sentence = "The feed needs a key.", since = "2026-12-24T10:00:00-05:00",
                                detail = "Nobody here has one.", page = "# Blocked", ways,
                            },
                        },
                    },
                },
            }));

        private static OwedWay Only(object way) => Document(1, way).Groups[1].Items[0].Ways[0];

        [Fact]
        public void Parse_reads_an_item_and_its_ways_on()
        {
            var document = Document(1, Way("dabbler session next", by: "ai"), Way("dabbler session cancel", action: ActionIds.CancelSession));

            var item = Assert.Single(document.Groups[1].Items);
            Assert.Equal(7, item.SessionNumber);
            Assert.Equal("The feed needs a key.", item.Sentence);
            Assert.Equal("Nobody here has one.", item.Detail);
            Assert.Equal("# Blocked", item.Page);
            Assert.Equal(new DateTimeOffset(2026, 12, 24, 15, 0, 0, TimeSpan.Zero), item.Since);
            Assert.True(item.Ways[0].IsTheAis);
            Assert.False(item.Ways[1].IsTheAis);
            Assert.Equal(ActionIds.CancelSession, item.Ways[1].Action);
        }

        [Fact]
        public void Parse_refuses_what_is_not_the_list_or_is_in_another_shape()
        {
            Assert.Throws<FormatException>(() => OwedDocument.Parse("dabbler: no such view"));
            Assert.Throws<FormatException>(() => OwedDocument.Parse("{}"));
            Assert.Contains("shape 2", Assert.Throws<FormatException>(() => Document(2)).Message);
        }

        [Fact]
        public void Show_hides_the_list_while_it_is_empty_and_leaves_out_an_empty_group()
        {
            var list = new OwedList();
            Assert.False(list.IsShown);

            list.Show(Document(1, Way("dabbler session next", by: "ai")));
            Assert.True(list.IsShown);
            Assert.Equal("Waiting on You: Session 007", list.Title);
            Assert.Equal("Blocked work", Assert.Single(list.Groups).Title);

            var changed = new List<string?>();
            list.PropertyChanged += (_, e) => changed.Add(e.PropertyName);
            list.Show(Document(1));
            Assert.False(list.IsShown);
            Assert.Contains(nameof(OwedList.IsShown), changed);
        }

        private static OwedDocument Cards(string asOf, params string[] ids) =>
            OwedDocument.Parse(JsonConvert.SerializeObject(new
            {
                schemaVersion = 1,
                title = "Waiting on You: Session 007",
                count = ids.Length,
                groups = new[]
                {
                    new
                    {
                        id = "decisions",
                        title = "Decisions",
                        items = ids.Select(id => new
                        {
                            id = $"C:/repo/7/card/{id}", repositoryRoot = "C:/repo", sessionNumber = 7, kind = "card",
                            sentence = $"Keep {id}?", since = "2026-12-24T10:00:00-05:00", detail = "d", page = "p", ways = Array.Empty<object>(),
                            card = new
                            {
                                id,
                                asOf,
                                choices = new[] { new { id = "approve", title = "Approve", cost = "Keep it." }, new { id = "insert", title = "Insert session", cost = "Send it." } },
                            },
                        }),
                    },
                },
            }));

        [Fact]
        public void Parse_reads_the_two_texts_of_a_plan_change()
        {
            var item = OwedDocument.Parse(
                "{\"schemaVersion\":1,\"groups\":[{\"title\":\"Decisions\",\"items\":[{\"change\":{\"approved\":\"Do it.\",\"proposed\":\"Do half.\"}}]}]}").Groups[0].Items[0];

            Assert.Equal("Do it.", item.Change!.Approved);
            Assert.Equal("Do half.", item.Change.Proposed);
            Assert.Null(Cards("m1", "a").Groups[0].Items[0].Change);
        }

        [Fact]
        public void A_card_is_undecided_until_one_choice_is_picked_and_only_decided_cards_are_sent()
        {
            var list = new OwedList();
            list.Show(Cards("m1", "a", "b"));
            var items = list.Groups[0].Items;
            Assert.True(list.HasCards);
            Assert.False(items[0].HasWays);
            Assert.Equal("0 of 2 decided", list.Decided);
            Assert.Null(list.Request("C:/repo", preview: true));

            var choices = items[0].Card!.Choices;
            choices[0].IsPicked = true;
            choices[1].IsPicked = true;
            Assert.False(choices[0].IsPicked);
            Assert.Equal("1 of 2 decided", list.Decided);
            Assert.Equal(
                "{\"repoRoot\":\"C:/repo\",\"asOf\":\"m1\",\"decisions\":[{\"card\":\"a\",\"choice\":\"insert\"}],\"preview\":false}",
                list.Request("C:/repo", preview: false));

            choices[1].IsPicked = false;
            Assert.Null(list.Request("C:/repo", preview: false));
        }

        [Fact]
        public void AskReasons_sends_the_reason_a_choice_needs_and_applies_nothing_without_one()
        {
            var list = new OwedList();
            list.Show(OwedDocument.Parse(
                "{\"schemaVersion\":1,\"groups\":[{\"title\":\"Decisions\",\"items\":[{\"sessionNumber\":null,\"card\":{\"id\":\"outside-commits\",\"asOf\":\"m1\",\"choices\":[{\"id\":\"approve\",\"title\":\"Approve\",\"reason\":\"Why?\"}]}}]}]}"));
            var item = list.Groups[0].Items[0];
            Assert.StartsWith("since ", item.Description);
            Assert.True(list.AskReasons(_ => throw new InvalidOperationException("nothing is picked")));

            item.Card!.Choices[0].IsPicked = true;
            Assert.False(list.AskReasons(_ => "  "));
            Assert.True(list.AskReasons(prompt => prompt == "Why?" ? " A typo. " : null));
            Assert.Equal(
                "{\"repoRoot\":\"C:/repo\",\"asOf\":\"m1\",\"decisions\":[{\"card\":\"outside-commits\",\"choice\":\"approve\",\"reason\":\"A typo.\"}],\"preview\":false}",
                list.Request("C:/repo", preview: false));
        }

        [Fact]
        public void Show_keeps_a_pick_only_while_the_card_is_as_it_was_shown()
        {
            var list = new OwedList();
            list.Show(Cards("m1", "a"));
            list.Groups[0].Items[0].Card!.Choices[0].IsPicked = true;

            list.Show(Cards("m1", "a"));
            Assert.Equal("1 of 1 decided", list.Decided);
            list.Show(Cards("m2", "a"));
            Assert.Equal("0 of 1 decided", list.Decided);
            list.Show(null);
            Assert.False(list.HasCards);
        }

        [Fact]
        public void Arguments_is_the_command_with_its_blanks_filled_in()
        {
            var way = Only(Way("dabbler session waive --reason <why>", blanks: "<why>"));

            Assert.Equal(
                new[] { "session", "waive", "--reason", "the \"tree\" moved" },
                way.Arguments(() => throw new InvalidOperationException("its blank is its question"), blank => $" the \"tree\" moved{(blank.Token == "<why>" ? "" : "?")} "));
            Assert.Null(way.Arguments(() => true, _ => null));
            Assert.Null(way.Arguments(() => true, _ => "  "));
        }

        [Fact]
        public void Arguments_with_no_blank_runs_only_once_confirmed()
        {
            var way = Only(Way("dabbler discovery refresh"));

            Assert.Null(way.Arguments(() => false, _ => "x"));
            Assert.Equal(new[] { "discovery", "refresh" }, way.Arguments(() => true, _ => "x"));
        }

        [Theory]
        [InlineData("dabbler auth set <provider>", true, false)]
        [InlineData("dabbler session run --max-invocations <larger>", true, true)]
        [InlineData("dabbler discovery refresh", false, false)]
        public void NeedsTerminal_is_a_command_that_reads_a_key_or_runs_the_whole_session(string command, bool terminal, bool carriesOn)
        {
            var way = Only(Way(command));
            Assert.Equal(terminal, way.NeedsTerminal);
            Assert.Equal(carriesOn, way.CarriesOn);
        }
    }
}
