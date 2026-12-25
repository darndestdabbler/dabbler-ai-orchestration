// What the rows of the panel of what a person owes do when they are clicked.
//
// A way on runs what the stop's message names. Where the Work Explorer has an
// action for it, that action's own flow runs, so a cancel asks the same
// question from either place. What the session's AI is asked to run is typed
// into that AI's terminal and never run here: its answer is the AI's next
// instruction. Everything else is the router's command, once the person has
// filled in its blanks, with what it prints shown in the Output panel.
//
// A card is decided here and by no command: a click picks, and Apply shows the
// router's own statement of what will happen before it acts.

import * as vscode from "vscode";
import type { OwedItem, Router, SessionDecideOptions, SessionNode } from "dabbler-ai-router";
import type { OwedNode, OwedTreeProvider } from "../providers/OwedTreeProvider";
import { launchDriver } from "../router/driveProcess";
import { productionRouter } from "../router/host";
import { resolveRouterCli } from "../router/terminalShim";
import { openEngineTerminal } from "./engineTerminals";

type WayNode = Extract<OwedNode, { kind: "way" }>;

export interface OwedUi {
  /** Run one of the Work Explorer's commands on a session's row. */
  runAction: (command: string, row: SessionNode) => Thenable<unknown>;
  /** The session's AI terminal, where this window opened it and it is still open. */
  aiTerminal: (repoRoot: string, session: number) => Pick<vscode.Terminal, "show" | "sendText"> | undefined;
  /** A modal yes-or-no; true only for `accept`. */
  confirm: (question: string, detail: string, accept: string) => Thenable<boolean>;
  /** One blank's value; undefined when the box was dismissed. */
  ask: (title: string, prompt: string) => Thenable<string | undefined>;
  /** Run the router's command, show what it prints, and answer its exit code; null where it did not run to its end. */
  run: (repoRoot: string, title: string, args: readonly string[]) => Promise<number | null>;
  /** Run the router's command in a terminal of its own, for one that reads a key or lasts the session. */
  openTerminal: (repoRoot: string, title: string, args: readonly string[]) => void;
  /** Say that a command was refused, and where its words are. */
  refused: (title: string) => void;
  /** Say something with one button; true where it was pressed. */
  offer: (message: string, button: string) => Thenable<boolean>;
  /** Say what was done, or why nothing was. */
  say: (message: string, refused: boolean) => void;
  /** Do something that takes seconds, saying so until it ends. */
  during: <T>(title: string, work: () => Promise<T>) => Thenable<T>;
}

let output: vscode.OutputChannel | undefined;

/** `dabbler <args>` as a child process, never a shell: what a person typed into a blank reaches it as it is. */
async function runShowingOutput(repoRoot: string, title: string, args: readonly string[]): Promise<number | null> {
  const cli = resolveRouterCli();
  if (cli === null) {
    void vscode.window.showErrorMessage("The bundled `dabbler` command was not found beside the extension, so nothing was run.");
    return null;
  }
  const channel = (output ??= vscode.window.createOutputChannel("Dabbler: Waiting on You"));
  channel.clear();
  channel.appendLine(title);
  channel.show(true);
  return vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title },
    () => launchDriver({ execPath: process.execPath, cli, cwd: repoRoot, args }, (line) => channel.appendLine(line)).exited,
  );
}

function openTerminal(repoRoot: string, title: string, args: readonly string[]): void {
  const terminal = vscode.window.createTerminal({ name: title, cwd: repoRoot });
  terminal.show();
  terminal.sendText(["dabbler", ...args].join(" "));
}

export function defaultOwedUi(): OwedUi {
  return {
    runAction: (command, row) => vscode.commands.executeCommand(command, row),
    aiTerminal: openEngineTerminal,
    confirm: (question, detail, accept) =>
      vscode.window.showWarningMessage(question, { modal: true, detail }, accept).then((picked) => picked === accept),
    ask: (title, prompt) => vscode.window.showInputBox({ title, prompt, ignoreFocusOut: true }),
    run: runShowingOutput,
    openTerminal,
    refused: (title) =>
      void vscode.window.showWarningMessage(`${title}: it was refused. The Output panel says why.`),
    offer: (message, button) => vscode.window.showInformationMessage(message, button).then((picked) => picked === button),
    say: (message, refused) =>
      void (refused ? vscode.window.showWarningMessage(message) : vscode.window.showInformationMessage(message)),
    during: (title, work) =>
      vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title }, async () => {
        // The router's git calls hold this process, so the message is let out first.
        await new Promise((resolve) => setTimeout(resolve, 100));
        return work();
      }),
  };
}

/** What the session's AI is asked, in its own chat. */
const ASK_AI = "Run `dabbler session next --sessions-dir docs/sessions` once, and carry on from what it prints.";

/**
 * Hand the session back to its AI: the sentence is typed at its prompt for
 * the person to send. Where this window has no terminal of that AI, a new one
 * is offered, because a second AI on a session whose first is still open
 * somewhere else would be two authors.
 */
async function askTheAi(row: SessionNode, ui: OwedUi): Promise<void> {
  const terminal = ui.aiTerminal(row.repository.root, row.session.number);
  if (terminal !== undefined) {
    terminal.show();
    terminal.sendText(ASK_AI, false);
    return;
  }
  const open = await ui.confirm(
    `Open an AI to carry on session ${row.session.number}?`,
    "This window has no terminal of the session's AI. If that AI is still open somewhere else, cancel this and " +
      `tell it there: ${ASK_AI}`,
    "Open an AI",
  );
  if (open) await ui.runAction("dabblerSessionSets.continueSession", row);
}

/** Take one way on from an item. */
export async function takeWay(node: WayNode, owed: Pick<OwedTreeProvider, "repositoryOf">, ui: OwedUi): Promise<void> {
  const { item, way } = node;
  const repository = owed.repositoryOf(item);
  const session = repository?.sessions.find((row) => row.number === item.sessionNumber);
  if (repository === undefined || session === undefined) return;
  const row: SessionNode = { kind: "session", repository, session };
  if (way.by === "ai") return askTheAi(row, ui);
  if (way.action !== null) {
    await ui.runAction(way.action, row);
    return;
  }
  if (way.preview !== null && (await ui.run(repository.root, `${way.title}: read this first`, way.preview.slice(1))) !== 0) {
    ui.refused(way.title);
    return;
  }
  // Its blanks are its question: a way on with none is asked about, since a click alone may spend a provider call.
  if (way.blanks.length === 0 && !(await ui.confirm(`${way.title}?`, `${way.cost}\n\n${way.command}`, "Run"))) return;
  let args = way.argv.slice(1);
  for (const blank of way.blanks) {
    const given = (await ui.ask(way.title, blank.prompt))?.trim();
    if (!given) return;
    args = args.map((element) => (element === blank.token ? given : element));
  }
  // `session run` and `session drive` carry the session on themselves.
  const carriesOn = args[0] === "session" && (args[1] === "run" || args[1] === "drive");
  const inTerminal = carriesOn || args[0] === "auth";
  if (inTerminal) ui.openTerminal(repository.root, way.title, args);
  else if ((await ui.run(repository.root, way.title, args)) !== 0) {
    ui.refused(way.title);
    return;
  }
  if (carriesOn) return;
  const said = inTerminal ? "finish it in the terminal that opened" : "done";
  const ask = await ui.offer(`${way.title}: ${said}. When nothing else is needed, ask the AI to carry on.`, "Ask the AI");
  if (ask) await askTheAi(row, ui);
}

/** Act on every card the person decided, once they have given the reasons those choices need and read what will happen. */
export async function applyDecisions(
  owed: Pick<OwedTreeProvider, "picked" | "refresh">,
  session: Pick<Router["session"], "decide" | "decidePreview">,
  ui: Pick<OwedUi, "ask" | "confirm" | "during" | "say">,
): Promise<void> {
  const picked = owed.picked();
  if (picked.length === 0) {
    ui.say("No card is decided yet. Pick Approve or Insert session under one, then Apply.", false);
    return;
  }
  const requests: { label: string; options: SessionDecideOptions }[] = [];
  for (const { repository, asOf, decisions } of picked) {
    const given: SessionDecideOptions["decisions"][number][] = [];
    for (const { card, choice, asks } of decisions) {
      const reason = asks === undefined ? undefined : (await ui.ask("Your reason", asks))?.trim();
      if (asks !== undefined && !reason) return;
      given.push({ card, choice, ...(reason === undefined ? {} : { reason }) });
    }
    requests.push({ label: repository.label, options: { repoRoot: repository.root, sessionsDir: repository.sessionsDir, asOf, decisions: given } });
  }
  const named = (label: string, words: string): string => (requests.length > 1 ? `${label}: ${words}` : words);
  const statements: string[] = [];
  for (const { label, options } of requests) {
    const preview = await session.decidePreview(options);
    if (!preview.ok) {
      ui.say(named(label, preview.message), true);
      await owed.refresh();
      return;
    }
    statements.push(named(label, preview.value.says));
  }
  if (!(await ui.confirm("Apply your decisions?", statements.join("\n\n"), "Apply"))) return;
  for (const { label, options } of requests) {
    const done = await ui.during(named(label, "Applying your decisions"), () => session.decide(options));
    ui.say(named(label, done.ok ? done.value.says : done.message), !done.ok);
  }
  await owed.refresh();
}

/** Open the whole of an item: its page, or the approved and proposed texts side by side where it is a plan change. */
export async function openPage(item: OwedItem, owed: Pick<OwedTreeProvider, "pageUri" | "changeUri">): Promise<void> {
  if (item.change === undefined) await vscode.commands.executeCommand("markdown.showPreview", owed.pageUri(item));
  else {
    await vscode.commands.executeCommand(
      "vscode.diff", owed.changeUri(item, "approved"), owed.changeUri(item, "proposed"),
      `Session ${item.sessionNumber}'s plan: last approved and proposed`,
    );
  }
}

export function registerOwedCommands(
  context: vscode.ExtensionContext,
  owed: OwedTreeProvider,
  ui: OwedUi = defaultOwedUi(),
): void {
  context.subscriptions.push(
    vscode.commands.registerCommand("dabblerOwed.openPage", async (node?: OwedNode) => {
      if (node?.kind === "item") await openPage(node.item, owed);
    }),
    vscode.commands.registerCommand("dabblerOwed.takeWay", async (node?: OwedNode) => {
      if (node?.kind === "way") await takeWay(node, owed, ui);
    }),
    vscode.commands.registerCommand("dabblerOwed.pick", (node?: OwedNode) => {
      if (node?.kind === "choice") owed.pick(node.item, node.choice.id);
    }),
    vscode.commands.registerCommand("dabblerOwed.apply", () => applyDecisions(owed, productionRouter().session, ui)),
  );
}
