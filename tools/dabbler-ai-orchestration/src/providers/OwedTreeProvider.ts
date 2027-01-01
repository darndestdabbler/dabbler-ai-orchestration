// What a person owes, as the panel below the Work Explorer.
//
// The list is the router's (`views/owed.ts`, called in-process, the same one
// `dabbler view owed` prints): which items there are, their words and their
// ways on. This class turns them into rows, keeps what a person has picked for
// each card until they apply it, and says to the view what the
// list says of itself -- its title, its count on the extension's icon, and
// whether there is anything to show at all.

import * as vscode from "vscode";
import { owedView, type CardChoice, type Owed, type OwedCard, type OwedGroup, type OwedItem, type OwedWay, type SessionsRepository } from "dabbler-ai-router";

/** The context key the panel's `when` reads: set only while something is owed. */
export const OWED_CONTEXT = "dabbler.somethingIsOwed";

/** The scheme an item's page is opened under. */
export const OWED_PAGE_SCHEME = "dabbler-owed";

export type OwedNode =
  | { readonly kind: "group"; readonly group: OwedGroup }
  | { readonly kind: "item"; readonly item: OwedItem }
  | { readonly kind: "way"; readonly item: OwedItem; readonly way: OwedWay }
  | { readonly kind: "choice"; readonly item: OwedItem; readonly card: OwedCard; readonly choice: OwedCard["choices"][number] }
  | { readonly kind: "apply"; readonly cards: number; readonly decided: number };

/** The picked cards of one repository, as `session.decide` takes them. */
export interface PickedDecisions {
  readonly repository: SessionsRepository;
  readonly asOf: string;
  /** `asks` is what to ask the person before the choice is taken, where it needs their reason. */
  readonly decisions: readonly { readonly card: string; readonly choice: CardChoice; readonly asks?: string }[];
}

/** The part of a TreeView the list speaks for. */
export type OwedPanel = Pick<vscode.TreeView<OwedNode>, "title" | "badge">;

/** When an item began, as this machine's clock reads it, with the date where it is not today. */
function sinceWords(since: string, now: Date = new Date()): string {
  const at = new Date(since);
  if (Number.isNaN(at.getTime())) return since;
  const time = at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return at.toDateString() === now.toDateString() ? time : `${at.toLocaleDateString()} ${time}`;
}

export class OwedTreeProvider
  implements vscode.TreeDataProvider<OwedNode>, vscode.TextDocumentContentProvider, vscode.Disposable
{
  public static readonly viewType = "dabblerOwed";

  private readonly changed = new vscode.EventEmitter<OwedNode | undefined>();
  public readonly onDidChangeTreeData = this.changed.event;
  private readonly pageChanged = new vscode.EventEmitter<vscode.Uri>();
  public readonly onDidChange = this.pageChanged.event;

  private owed: Owed = owedView([]);
  private repositories: readonly SessionsRepository[] = [];
  private panel: OwedPanel | undefined;
  private reading = 0;
  /** A pick stands only for the card as it was shown: `asOf` is the mark it was made under. */
  private readonly picks = new Map<string, { readonly asOf: string; readonly choice: CardChoice }>();

  /** `scan` answers the Work Explorer's own reading of each repository, so the two views read once. */
  constructor(private readonly scan: () => Promise<readonly SessionsRepository[]>) {}

  /** The view the list's title and count are shown on. */
  public attach(panel: OwedPanel): void {
    this.panel = panel;
  }

  public dispose(): void {
    this.changed.dispose();
    this.pageChanged.dispose();
  }

  /** Read the list again and show it; an older reading that ends later is dropped. */
  public async refresh(): Promise<void> {
    const mine = ++this.reading;
    const repositories = await this.scan();
    if (mine !== this.reading) return;
    this.repositories = repositories;
    this.owed = owedView(repositories);
    const { count, title } = this.owed;
    await vscode.commands.executeCommand("setContext", OWED_CONTEXT, count > 0);
    if (this.panel) {
      this.panel.title = title;
      this.panel.badge = count === 0 ? undefined : { value: count, tooltip: `${count} waiting on you` };
    }
    this.changed.fire(undefined);
    for (const item of this.items()) {
      this.pageChanged.fire(this.pageUri(item));
      if (item.change === undefined) continue;
      this.pageChanged.fire(this.changeUri(item, "approved"));
      this.pageChanged.fire(this.changeUri(item, "proposed"));
    }
  }

  public getChildren(node?: OwedNode): OwedNode[] {
    if (node === undefined) {
      return this.owed.groups.filter((group) => group.items.length > 0).map((group) => ({ kind: "group", group }));
    }
    if (node.kind === "group") {
      const items = node.group.items.map((item): OwedNode => ({ kind: "item", item }));
      const cards = node.group.items.filter((item) => item.card !== undefined);
      if (cards.length === 0) return items;
      const decided = cards.filter((item) => this.pickOf(item) !== undefined).length;
      return [...items, { kind: "apply", cards: cards.length, decided }];
    }
    if (node.kind === "item") {
      const { item } = node;
      const { card } = item;
      if (card !== undefined) return card.choices.map((choice) => ({ kind: "choice", item, card, choice }));
      return item.ways.map((way) => ({ kind: "way", item, way }));
    }
    return [];
  }

  public getTreeItem(node: OwedNode): vscode.TreeItem {
    if (node.kind === "group") {
      const row = new vscode.TreeItem(node.group.title, vscode.TreeItemCollapsibleState.Expanded);
      row.id = node.group.id;
      return row;
    }
    if (node.kind === "item") {
      const { item } = node;
      const row = new vscode.TreeItem(item.sentence, vscode.TreeItemCollapsibleState.Expanded);
      row.id = item.id;
      // The panel's title names the session where there is one item.
      const picked = item.card?.choices.find((choice) => choice.id === this.pickOf(item))?.title;
      row.description =
        (item.card === undefined ? "" : `${picked ?? "undecided"}, `) +
        `since ${sinceWords(item.since)}${this.owed.count > 1 && item.sessionNumber !== null ? `, session ${item.sessionNumber}` : ""}`;
      row.tooltip = new vscode.MarkdownString(item.detail);
      row.iconPath =
        item.card === undefined
          ? new vscode.ThemeIcon("warning", new vscode.ThemeColor("list.warningForeground"))
          : new vscode.ThemeIcon("question");
      row.command = {
        command: "dabblerOwed.openPage",
        title: item.change === undefined ? "Open the Whole of It" : "Compare the Two Texts",
        arguments: [node],
      };
      return row;
    }
    if (node.kind === "choice") {
      const { item, choice } = node;
      const row = new vscode.TreeItem(choice.title, vscode.TreeItemCollapsibleState.None);
      row.id = `${item.id}/${choice.id}`;
      row.tooltip = new vscode.MarkdownString(choice.cost);
      row.iconPath = new vscode.ThemeIcon(this.pickOf(item) === choice.id ? "pass-filled" : "circle-large-outline");
      row.command = { command: "dabblerOwed.pick", title: choice.title, arguments: [node] };
      return row;
    }
    if (node.kind === "apply") {
      const row = new vscode.TreeItem("Apply", vscode.TreeItemCollapsibleState.None);
      row.id = "apply";
      row.description = `${node.decided} of ${node.cards} decided`;
      row.tooltip = new vscode.MarkdownString("Says what will happen, asks, and then acts on the cards you decided.");
      row.iconPath = new vscode.ThemeIcon("check-all");
      row.command = { command: "dabblerOwed.apply", title: "Apply" };
      return row;
    }
    const { item, way } = node;
    const row = new vscode.TreeItem(way.title, vscode.TreeItemCollapsibleState.None);
    row.id = `${item.id}/${way.title}`;
    row.tooltip = new vscode.MarkdownString(`${way.cost}\n\n\`${way.command}\``);
    row.iconPath = new vscode.ThemeIcon(way.by === "ai" ? "comment-discussion" : "play");
    row.command = { command: "dabblerOwed.takeWay", title: way.title, arguments: [node] };
    return row;
  }

  /** Pick a card's choice; picking it again leaves the card undecided. Nothing is written until Apply. */
  public pick(item: OwedItem, choice: CardChoice): void {
    if (item.card === undefined) return;
    if (this.pickOf(item) === choice) this.picks.delete(item.id);
    else this.picks.set(item.id, { asOf: item.card.asOf, choice });
    this.changed.fire(undefined);
  }

  /** What is picked, for each repository with a decided card. */
  public picked(): PickedDecisions[] {
    return this.repositories.flatMap((repository) => {
      const cards = this.items().filter((item) => item.repositoryRoot === repository.root && this.pickOf(item) !== undefined);
      const asOf = cards[0]?.card?.asOf;
      if (asOf === undefined) return [];
      const decisions = cards.map((item) => {
        const choice = this.pickOf(item)!;
        const asks = item.card!.choices.find((each) => each.id === choice)?.reason;
        return { card: item.card!.id, choice, ...(asks === undefined ? {} : { asks }) };
      });
      return [{ repository, asOf, decisions }];
    });
  }

  private pickOf(item: OwedItem): CardChoice | undefined {
    const pick = this.picks.get(item.id);
    return pick !== undefined && pick.asOf === item.card?.asOf ? pick.choice : undefined;
  }

  /** The repository an item is in, as the scan read it. */
  public repositoryOf(item: OwedItem): SessionsRepository | undefined {
    return this.repositories.find((repository) => repository.root === item.repositoryRoot);
  }

  /** Where an item's page is opened from; it is a markdown file by its name. */
  public pageUri(item: OwedItem): vscode.Uri {
    const name = item.sessionNumber === null ? "Commits made outside a session" : `Session ${item.sessionNumber}`;
    return vscode.Uri.from({ scheme: OWED_PAGE_SCHEME, path: `/${name}.md`, query: item.id });
  }

  /** Where one of a plan change's two texts is opened from, for the editor's own comparison. */
  public changeUri(item: OwedItem, side: keyof NonNullable<OwedItem["change"]>): vscode.Uri {
    return vscode.Uri.from({ scheme: OWED_PAGE_SCHEME, path: `/Session ${item.sessionNumber}, ${side}.md`, query: item.id, fragment: side });
  }

  public provideTextDocumentContent(uri: vscode.Uri): string {
    const item = this.items().find((each) => each.id === uri.query);
    if (item === undefined) return "This is no longer waiting on you.\n";
    if (uri.fragment === "approved" || uri.fragment === "proposed") return `${item.change?.[uri.fragment] ?? ""}\n`;
    return item.page;
  }

  private items(): OwedItem[] {
    return this.owed.groups.flatMap((group) => group.items);
  }
}
