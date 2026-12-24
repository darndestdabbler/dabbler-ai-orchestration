// What a person owes, as the panel below the Work Explorer.
//
// The list is the router's (`views/owed.ts`, called in-process, the same one
// `dabbler view owed` prints): which items there are, their words and their
// ways on. This class turns them into rows, and says to the view what the
// list says of itself -- its title, its count on the extension's icon, and
// whether there is anything to show at all.

import * as vscode from "vscode";
import { owedView, type Owed, type OwedGroup, type OwedItem, type OwedWay, type SessionsRepository } from "dabbler-ai-router";

/** The context key the panel's `when` reads: set only while something is owed. */
export const OWED_CONTEXT = "dabbler.somethingIsOwed";

/** The scheme an item's page is opened under. */
export const OWED_PAGE_SCHEME = "dabbler-owed";

export type OwedNode =
  | { readonly kind: "group"; readonly group: OwedGroup }
  | { readonly kind: "item"; readonly item: OwedItem }
  | { readonly kind: "way"; readonly item: OwedItem; readonly way: OwedWay };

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
    for (const item of this.items()) this.pageChanged.fire(this.pageUri(item));
  }

  public getChildren(node?: OwedNode): OwedNode[] {
    if (node === undefined) {
      return this.owed.groups.filter((group) => group.items.length > 0).map((group) => ({ kind: "group", group }));
    }
    if (node.kind === "group") return node.group.items.map((item) => ({ kind: "item", item }));
    if (node.kind === "item") return node.item.ways.map((way) => ({ kind: "way", item: node.item, way }));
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
      row.description = `since ${sinceWords(item.since)}${this.owed.count > 1 ? `, session ${item.sessionNumber}` : ""}`;
      row.tooltip = new vscode.MarkdownString(item.detail);
      row.iconPath = new vscode.ThemeIcon("warning", new vscode.ThemeColor("list.warningForeground"));
      row.command = { command: "dabblerOwed.openPage", title: "Open the Whole of It", arguments: [node] };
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

  /** The repository an item is in, as the scan read it. */
  public repositoryOf(item: OwedItem): SessionsRepository | undefined {
    return this.repositories.find((repository) => repository.root === item.repositoryRoot);
  }

  /** Where an item's page is opened from; it is a markdown file by its name. */
  public pageUri(item: OwedItem): vscode.Uri {
    return vscode.Uri.from({ scheme: OWED_PAGE_SCHEME, path: `/Session ${item.sessionNumber}.md`, query: item.id });
  }

  public provideTextDocumentContent(uri: vscode.Uri): string {
    return this.items().find((item) => item.id === uri.query)?.page ?? "This is no longer waiting on you.\n";
  }

  private items(): OwedItem[] {
    return this.owed.groups.flatMap((group) => group.items);
  }
}
