// The native TreeDataProvider for the Solution Explorer.
//
// Deliberately thin, matching WorkExplorerTreeProvider: everything deciding
// WHAT a row says lives in solutionTreeModel.ts, which imports no vscode and is
// driveable from the unit suite. This class converts descriptors into TreeItems
// and owns the platform lifecycle.
//
// It reads a projection written by the router (`projection.ts`, written by
// every command that moves a declaration); it never reads the build files
// itself.

import * as fs from "fs";
import * as path from "path";
import * as vscode from "vscode";
import {
  PROJECTION_RELPATH as PROJECTION_GLOB,
  PROJECTION_SOURCE_GLOBS,
  Projection,
  SolutionContext,
  SolutionNode,
  childrenOf,
  descriptorFor,
  rootNodes,
} from "./solutionTreeModel";
import { reprojectSolution, solutionConfiguration } from "../router/host";
import { configurationContext, followedPatterns, type FollowedPattern } from "dabbler-ai-router";
import { hasSessionsRoot } from "../utils/fileSystem";

const PROJECTION_RELPATH = path.join(".dabbler", "solution", "solution.json");

/**
 * How long a burst of source events is allowed to settle.
 *
 * A re-derivation folds the event log and reads every member repository's
 * build files, so it is not something to run once per keystroke of an
 * editor's autosave. Short enough that the tree moves while the operator is
 * still looking at it, long enough that a save which touches four files is
 * one derivation.
 */
const SETTLE_MS = 300;

/**
 * How long one configuration reading is reused.
 *
 * Its inputs -- the model catalog and this operator's preferences -- sit at
 * the USER level, outside every repository. They ARE watched, over an
 * absolute base, and that watcher is what causes a repaint; this window is
 * the second half, so a reading is current whenever a row asks for it even
 * where the event was missed. Re-reading is a few file reads with no network
 * and no process.
 *
 * Not zero: one repaint asks for many rows, and they must all describe the
 * same machine. Short enough that the next repaint after a command is a
 * fresh reading.
 */
export const CONFIGURATION_TTL_MS = 1_000;

const TONE: Record<string, string> = {
  attention: "charts.yellow",
  done: "charts.green",
  muted: "disabledForeground",
  // The milestone blue the Dabbler terminal says a lifecycle milestone in,
  // so the two surfaces agree.
  milestone: "charts.blue",
};

export class SolutionTreeProvider
  implements vscode.TreeDataProvider<SolutionNode>, vscode.Disposable
{
  public static readonly viewType = "dabblerSolutionTree";

  private readonly onDidChangeEmitter =
    new vscode.EventEmitter<SolutionNode | undefined>();
  public readonly onDidChangeTreeData = this.onDidChangeEmitter.event;

  private readonly watchers: vscode.FileSystemWatcher[] = [];
  private cached: Projection | undefined;

  /** The last configuration reading and when it was taken; see CONFIGURATION_TTL_MS. */
  private configuration: { value: Projection["configuration"]; at: number } | undefined;

  private settling: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly workspaceRoot: string | undefined,
    /** Called whenever the Configuration root is painted, with what it was painted from. */
    private readonly onConfigurationPainted?: (projection: Projection) => void,
  ) {
    // **With no folder open, the Configuration alone**, read for this
    // machine: its inputs are the user-level files, and they are watched the
    // same way whether or not a folder is.
    if (!workspaceRoot) {
      this.watchUserConfiguration();
      return;
    }
    // The document itself: something rewrote it, so read it again.
    this.watch(PROJECTION_GLOB, () => this.refresh());
    // And the declarations it is derived from. A change to one of these
    // makes the projection stale without touching it, which is why the tree
    // spent a whole session showing what was true when the last declaration
    // was recorded: refreshing over a file nothing rewrote re-reads the
    // same bytes.
    for (const glob of PROJECTION_SOURCE_GLOBS) {
      this.watch(glob, () => this.rederive());
    }
    // **And the files a configuration is derived from**, as the router
    // names them: this repository's settings and dabbler.yaml, and the
    // user-level files.
    //
    // The model catalog and this operator's preferences sit outside every
    // repository, so no workspace-relative glob reaches them -- which is
    // why a pane that watched only this workspace showed a configuration
    // nothing could ever invalidate: a `dabbler configure` or a catalog
    // refresh typed in a terminal reached it only when something unrelated
    // fired. A `RelativePattern` over an ABSOLUTE base does reach them, so
    // the answer is to watch them rather than to declare them unwatchable.
    //
    // `refresh` and not `rederive`: nothing about the module graph changed,
    // and the configuration is joined on at read.
    this.watchUserConfiguration();
    // Derive once at activation, WHATEVER is on disk.
    //
    // Not one of the six paths above is a configuration input: the model
    // catalog and this operator's preferences live at the user level, and
    // are watched separately, over an absolute base. Deriving
    // only over a MISSING file left a projection that exists and is wrong
    // standing until a manifest happened to move -- which is how the pane
    // spent a session rendering a file eight minutes old against a router
    // that had shipped both, and came right only when an operator typed a
    // configure command by hand. It is a disk read the router already does,
    // and it is what makes an extension upgrade show its own work.
    this.rederive();
  }

  private watch(glob: string, onEvent: () => void): void {
    if (!this.workspaceRoot) return;
    this.watchAt(this.workspaceRoot, glob, onEvent);
  }

  /**
   * A watcher over any base, which is what a user-level file needs.
   *
   * Wrapped in a try: a host that cannot build a watcher outside the
   * workspace must leave the tree working rather than fail activation, and
   * the pane then behaves exactly as it did before -- stale until something
   * else fires, which is a worse pane and not a broken one.
   */
  private watchAt(base: string, glob: string, onEvent: () => void): void {
    try {
      const watcher = vscode.workspace.createFileSystemWatcher(
        new vscode.RelativePattern(vscode.Uri.file(base), glob),
      );
      watcher.onDidChange(onEvent);
      watcher.onDidCreate(onEvent);
      watcher.onDidDelete(onEvent);
      this.watchers.push(watcher);
    } catch {
      // Nothing to recover: the view still renders, and every other watcher
      // it has is unaffected.
    }
  }

  /** The files a configuration reading is joined from, as the router names them. */
  private watchUserConfiguration(): void {
    let patterns: FollowedPattern[];
    try {
      patterns = followedPatterns("configuration", this.workspaceRoot ?? null);
    } catch {
      return;
    }
    for (const { base, glob } of patterns) {
      this.watchAt(base, glob, () => this.refresh());
    }
  }

  /**
   * Ask the router for a current projection, then render it.
   *
   * Debounced, and it refreshes whether or not the derivation changed the
   * file: an identical rewrite fires no watcher event, and a view that
   * refreshed only on one would sit on a cleared cache it never re-read.
   */
  private rederive(): void {
    if (!this.workspaceRoot) return;
    if (this.settling) clearTimeout(this.settling);
    this.settling = setTimeout(() => {
      this.settling = undefined;
      if (this.workspaceRoot) reprojectSolution(this.workspaceRoot);
      this.refresh();
    }, SETTLE_MS);
  }

  public refresh(): void {
    this.cached = undefined;
    // A refresh is a caller saying something moved. The configuration's own
    // inputs are unwatchable, so this is the one moment it can be told.
    this.configuration = undefined;
    this.onDidChangeEmitter.fire(undefined);
  }

  public dispose(): void {
    // A pending derivation outliving the window would write a projection
    // for a workspace nothing is showing any more.
    if (this.settling) clearTimeout(this.settling);
    this.watchers.forEach((w) => w.dispose());
    this.onDidChangeEmitter.dispose();
  }

  /**
   * Read lazily; a missing or unreadable projection is an empty tree.
   *
   * **Two caches, because only one of them can be invalidated.** The module
   * graph comes off the disk and is invalidated by watchers over files in
   * this workspace. The configuration cannot be: its inputs -- the model
   * catalog, this operator's preferences -- live at the USER level, outside
   * every `RelativePattern` this window could build, so nothing here can
   * ever be told they moved. It is therefore joined on at read, inside a
   * short reuse window, rather than frozen into the document beside the
   * graph -- which made the freshness this split exists for last exactly
   * until the first read.
   */
  private projection(): Projection | undefined {
    if (!this.workspaceRoot) {
      return { projects: [], configuration: this.currentConfiguration() } as unknown as Projection;
    }
    if (!this.cached) {
      const file = path.join(this.workspaceRoot, PROJECTION_RELPATH);
      try {
        this.cached = JSON.parse(fs.readFileSync(file, "utf8")) as Projection;
      } catch {
        // No solution here yet, or it is mid-write. The configuration never
        // came from this file, so it is shown alone: setting the vehicle and
        // the model is the first thing a new project needs, and none of it
        // waits on one.
        return { projects: [], configuration: this.currentConfiguration() } as unknown as Projection;
      }
    }
    return { ...this.cached, configuration: this.currentConfiguration() };
  }

  /**
   * Whether there is a solution to show, or the configuration alone.
   *
   * Not whether the file exists, nor whether it lists a project: the
   * derivation at activation writes one in every folder, and an empty folder
   * projects as one project named after itself. A solution is a folder that
   * has been set up -- it has a sessions root -- and a clone of one carries
   * its sessions root with it.
   */
  private hasSolution(): boolean {
    return this.cached !== undefined && !!this.workspaceRoot && hasSessionsRoot(this.workspaceRoot);
  }

  /**
   * The configuration as it is NOW, within a short reuse window.
   *
   * Held apart from `cached` deliberately. The module graph is invalidated
   * by watchers over files in this workspace; the configuration cannot be,
   * because the catalog and the preferences it derives from are at the user
   * level. Sharing one cache made the freshness this split exists for last
   * exactly until the first read.
   */
  private currentConfiguration(): Projection["configuration"] {
    const now = Date.now();
    if (this.configuration !== undefined && now - this.configuration.at < CONFIGURATION_TTL_MS) {
      return this.configuration.value;
    }
    const value = solutionConfiguration(this.workspaceRoot ?? null) as Projection["configuration"];
    this.configuration = { value, at: now };
    return value;
  }

  /**
   * The projection a command should resolve a row against.
   *
   * Exposed so the navigation commands read the same document the rows were
   * rendered from. A command reading the file again could get a newer one,
   * and opening a different repository than the row named is worse than the
   * command not existing.
   */
  public currentProjection(): Projection | null {
    return this.projection() ?? null;
  }

  /**
   * The same document with the configuration read again, now.
   *
   * **For a PICKER, and for nothing that merely renders.** What a machine
   * can reach decides which vehicles and which models a list may offer, and
   * a list is the one place an operator acts on that answer -- so it is
   * taken at the moment the list opens rather than out of the reuse window
   * the rows are painted from. A TTL is a reuse window for painting; it is
   * not a repaint, and it is not freshness anybody may choose from.
   *
   * Recomputing on every render instead would put three transport probes
   * and a catalog read behind every expand of every row.
   */
  public freshProjection(): Projection | null {
    this.configuration = undefined;
    return this.projection() ?? null;
  }

  /**
   * What the Configuration rows need beside the reading -- the Mechanic's two
   * choices, and whether a folder is open -- read by the router at paint time
   * rather than cached: a setting changed in the settings editor must not need
   * a window reload to reach the row that reports it.
   */
  private context(p: Projection): SolutionContext {
    return configurationContext(this.workspaceRoot ?? null, p.configuration);
  }

  public getChildren(element?: SolutionNode): SolutionNode[] {
    const p = this.projection();
    if (!p) return [];
    return element ? childrenOf(element, p, this.context(p)) : rootNodes(this.hasSolution());
  }

  public getTreeItem(element: SolutionNode): vscode.TreeItem {
    const p = this.projection();
    if (!p) return new vscode.TreeItem("");
    if (element.kind === "configuration") this.onConfigurationPainted?.(p);
    const d = descriptorFor(element, p, this.context(p));

    const item = new vscode.TreeItem(
      d.label,
      d.expandable
        ? vscode.TreeItemCollapsibleState.Collapsed
        : vscode.TreeItemCollapsibleState.None,
    );
    item.id = d.id;
    item.description = d.description;
    item.tooltip = d.tooltip;
    item.contextValue = d.contextValue;
    if (d.icon) {
      item.iconPath = new vscode.ThemeIcon(
        d.icon.id,
        d.icon.tone ? new vscode.ThemeColor(TONE[d.icon.tone]) : undefined,
      );
    }
    // A row whose whole purpose is one action runs it when it is clicked,
    // and takes the node so the handler knows which row it was.
    if (d.command) {
      item.command = { command: d.command, title: d.label, arguments: [element] };
    }
    return item;
  }
}
