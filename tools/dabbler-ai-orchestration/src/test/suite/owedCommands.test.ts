import * as assert from "assert";
import type { OwedItem, OwedWay } from "dabbler-ai-router";
import { applyDecisions, takeWay, type OwedUi } from "../../commands/owedCommands";
import { fakeRouter, makeRepository, makeSession } from "./helpers";

const session = makeSession({ number: 7, status: "in-progress" });
const repository = makeRepository({ currentSession: 7, sessions: [session] });
const owed = { repositoryOf: () => repository };
const item: OwedItem = {
  id: "i", repositoryRoot: repository.root, sessionNumber: 7, kind: "verification", sentence: "s", since: "now",
  detail: "d", page: "p", ways: [],
};
const way = (command: string, overrides: Partial<OwedWay> = {}): OwedWay => ({
  title: "Do it", cost: "One call.", command, argv: command.split(" "), by: "person", action: null, preview: null, blanks: [],
  ...overrides,
});

/** A UI that answers as told and remembers what it was asked to do. */
function fakeUi(answers: { confirm?: boolean; typed?: string; terminal?: boolean; codes?: number[] } = {}) {
  const did: string[] = [];
  const codes = [...(answers.codes ?? [])];
  const ui: OwedUi = {
    runAction: async (command, row) => did.push(`action ${command} ${row.session.number}`),
    aiTerminal: () =>
      answers.terminal
        ? { show: () => did.push("shown"), sendText: (text, send) => did.push(`typed ${send} ${/dabbler session next/.test(text)}`) }
        : undefined,
    confirm: async () => (did.push("confirm"), answers.confirm ?? false),
    ask: async () => (did.push("ask"), answers.typed),
    run: async (_root, _title, args) => (did.push(`run ${args.join(" ")}`), codes.shift() ?? 0),
    openTerminal: (_root, _title, args) => did.push(`terminal ${args.join(" ")}`),
    refused: () => did.push("refused"),
    offer: async () => (did.push("offer"), false),
    during: async (title, work) => (did.push(`during ${title}`), work()),
    say: (message, refused) => did.push(`${refused ? "refused" : "said"} ${message}`),
  };
  return { did, ui };
}

const take = (chosen: OwedWay, ui: OwedUi) => takeWay({ kind: "way", item, way: chosen }, owed, ui);

suite("owedCommands: taking a way on", () => {
  test("one of the Work Explorer's actions runs that action on the session's row", async () => {
    const { did, ui } = fakeUi();
    await take(way("dabbler session cancel", { action: "dabblerSessionSets.cancel" }), ui);
    assert.deepStrictEqual(did, ["action dabblerSessionSets.cancel 7"]);
  });

  test("what the AI is asked is typed into its open terminal and not sent, and never run here", async () => {
    const { did, ui } = fakeUi({ terminal: true });
    await take(way("dabbler session next", { by: "ai" }), ui);
    assert.deepStrictEqual(did, ["shown", "typed false true"]);
  });

  test("with no terminal of the AI's in this window, one is opened only on a yes", async () => {
    for (const confirm of [false, true]) {
      const { did, ui } = fakeUi({ confirm });
      await take(way("dabbler session next", { by: "ai" }), ui);
      assert.deepStrictEqual(did, confirm ? ["confirm", "action dabblerSessionSets.continueSession 7"] : ["confirm"]);
    }
  });

  test("a command with a blank runs with what was typed, as one argument, and an empty box runs nothing", async () => {
    const waive = way("dabbler session waive --reason <why>", { blanks: [{ token: "<why>", prompt: "Why?" }] });
    const given = fakeUi({ typed: 'it "moved" $HOME' });
    await take(waive, given.ui);
    assert.deepStrictEqual(given.did, ["ask", 'run session waive --reason it "moved" $HOME', "offer"]);
    const empty = fakeUi({ typed: "  " });
    await take(waive, empty.ui);
    assert.deepStrictEqual(empty.did, ["ask"]);
  });

  test("a command with no blank is asked about first", async () => {
    const { did, ui } = fakeUi({ confirm: false });
    await take(way("dabbler discovery refresh"), ui);
    assert.deepStrictEqual(did, ["confirm"]);
  });

  test("a refused command says so, and does not offer to carry on", async () => {
    const { did, ui } = fakeUi({ confirm: true, codes: [2] });
    await take(way("dabbler discovery refresh"), ui);
    assert.deepStrictEqual(did, ["confirm", "run discovery refresh", "refused"]);
  });

  test("one that reads a key or runs the whole session opens in a terminal", async () => {
    const key = fakeUi({ typed: "openai" });
    await take(way("dabbler auth set <provider>", { blanks: [{ token: "<provider>", prompt: "Whose?" }] }), key.ui);
    assert.deepStrictEqual(key.did, ["ask", "terminal auth set openai", "offer"]);
    const run = fakeUi({ typed: "30" });
    await take(way("dabbler session run --max-invocations <larger>", { blanks: [{ token: "<larger>", prompt: "How many?" }] }), run.ui);
    assert.deepStrictEqual(run.did, ["ask", "terminal session run --max-invocations 30"]);
  });

  test("a preview is run before the blanks are asked, and a refused one asks nothing", async () => {
    const review = way("dabbler session waive --reason <why>", {
      preview: ["dabbler", "session", "waive"], blanks: [{ token: "<why>", prompt: "Why?" }],
    });
    const { did, ui } = fakeUi({ typed: "read it" });
    await take(review, ui);
    assert.deepStrictEqual(did.slice(0, 3), ["run session waive", "ask", "run session waive --reason read it"]);
    const refused = fakeUi({ codes: [1] });
    await take(review, refused.ui);
    assert.deepStrictEqual(refused.did, ["run session waive", "refused"]);
  });
});

suite("owedCommands: applying a person's decisions", () => {
  const picked = [{ repository, asOf: "mark", decisions: [{ card: "a", choice: "approve" as const }] }];
  const list = (picks: typeof picked) => ({ picked: () => picks, refresh: async () => undefined });

  test("the router's statement is confirmed, then the decided cards go to it with the mark they were shown with", async () => {
    for (const confirm of [true, false]) {
      const { did, ui } = fakeUi({ confirm });
      const fake = fakeRouter(0, "It is pushed.");
      await applyDecisions(list(picked), fake.router.session, ui);
      assert.deepStrictEqual(did, confirm ? ["confirm", "during Applying your decisions", "said It is pushed."] : ["confirm"]);
      assert.deepStrictEqual(
        fake.decideOptions.map(({ asOf, decisions }) => ({ asOf, decisions })),
        confirm ? [{ asOf: "mark", decisions: [{ card: "a", choice: "approve" }] }] : [],
      );
    }
  });

  test("a choice that needs a reason asks for it first, and an empty one applies nothing", async () => {
    const asked = [{ repository, asOf: "mark", decisions: [{ card: "outside-commits", choice: "approve" as const, asks: "Why?" }] }];
    for (const typed of ["  ", " A typo. "]) {
      const { did, ui } = fakeUi({ typed, confirm: true });
      const fake = fakeRouter(0, "Approved.");
      await applyDecisions(list(asked), fake.router.session, ui);
      assert.deepStrictEqual(did.slice(0, 2), typed.trim() === "" ? ["ask"] : ["ask", "confirm"]);
      assert.deepStrictEqual(
        fake.decideOptions.map(({ decisions }) => decisions),
        typed.trim() === "" ? [] : [[{ card: "outside-commits", choice: "approve", reason: "A typo." }]],
      );
    }
  });

  test("nothing picked asks nothing, and a refusal is said before anything is confirmed", async () => {
    const none = fakeUi();
    await applyDecisions(list([]), fakeRouter(0).router.session, none.ui);
    assert.match(none.did.join(), /^said No card is decided yet/);
    const refused = fakeUi({ confirm: true });
    const fake = fakeRouter(3, "The cards changed.");
    await applyDecisions(list(picked), fake.router.session, refused.ui);
    assert.deepStrictEqual(refused.did, ["refused The cards changed."]);
    assert.strictEqual(fake.decideOptions.length, 0);
  });
});
