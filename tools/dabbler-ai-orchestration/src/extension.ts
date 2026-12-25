import * as vscode from "vscode";
import * as path from "path";
import { chosenEngineOf, followedPatterns } from "dabbler-ai-router";
import { registerOpenFileCommands } from "./commands/openFile";
import { registerTroubleshootCommand } from "./commands/troubleshoot";
import { registerCancelLifecycleCommands } from "./commands/cancelLifecycleCommands";
import {
  defaultSessionRunUi,
  registerSessionCommands,
} from "./commands/sessionCommands";
import { registerBootstrapProjectCommand } from "./commands/bootstrapProject";
import { installTerminalShim } from "./router/terminalShim";
import {
  disposeDabblerTerminals,
  openDabblerTerminal,
  revealDabblerTerminal,
  revealOnSessionStart,
  watchClosedTerminals,
} from "./router/dabblerTerminal";
import {
  closeFinishedMechanicTerminals,
  disposeMechanicTerminals,
  revealMechanicTerminal,
  watchClosedMechanicTerminals,
} from "./router/mechanicTerminal";
import {
  asRepositoryNode,
  registerWorkExplorerTreeCommands,
} from "./commands/workExplorerTreeCommands";
import { discoverRoots, hasSessionsRoot } from "./utils/fileSystem";
import { closeFinishedTerminals } from "./commands/engineTerminals";
import { SolutionTreeProvider } from "./providers/SolutionTreeProvider";
import type { ConfigRoleName, SolutionNode } from "./providers/solutionTreeModel";
import { ROLE_COMMANDS } from "./providers/solutionTreeModel";

/**
 * The three model rows, each with the command id its row carries.
 *
 * Read off `ROLE_COMMANDS` rather than spelled again here: the row's `command`
 * and the registration are the same fact, and two statements of it is how a
 * menu comes to name a command nothing registered.
 */
const ROLE_COMMAND_ENTRIES = Object.entries(ROLE_COMMANDS) as Array<
  [ConfigRoleName, string]
>;
import {
  cloneRepository,
  createRepository,
  identifyRemote,
  locateRepository,
  openExistingFolderOrRepository,
  openRepository,
  openRepositoryInNewWindow,
  openSolutionWorkspace,
  revealRepository,
} from "./commands/openRepository";
import {
  refreshRecord,
  storeCredential,
  setAsMyDefault,
  setAuthorDial,
  setMechanic,
  setEngine,
  setRoleModel,
  setReviewerTransport,
  unreadCatalogReader,
  warnWhenNoEngine,
} from "./commands/configurationCommands";
import { WorkExplorerTreeProvider } from "./providers/WorkExplorerTreeProvider";
import { OWED_PAGE_SCHEME, OwedTreeProvider } from "./providers/OwedTreeProvider";
import { registerOwedCommands } from "./commands/owedCommands";
import { productionRouter, solutionConfiguration } from "./router/host";

/** The set-up offer for a folder that is not set up: the welcome's button and the toast's say the same. */
const SET_UP_THIS_FOLDER = "Set Up Dabbler in This Folder";

export function activate(context: vscode.ExtensionContext): void {
  // Activation must NOT bail when no folder is open: the bootstrap and
  // install commands exist for exactly that fresh-window case.
  // Everything below is folder-defensive — discoverRoots() returns []
  // with no folders, and onDidChangeWorkspaceFolders re-binds the
  // folder-dependent runtime the moment a folder is added.

  // createTreeView rather than registerTreeDataProvider because the
  // former returns the TreeView handle that .message and reveal() live on.
  // A transport this machine can reach and has never read is read the first
  // time the Configuration is painted: free, no prompt, and every model
  // choice on it fails until it is.
  const readUnreadCatalog = unreadCatalogReader();
  const solutionProvider: SolutionTreeProvider = new SolutionTreeProvider(
    vscode.workspace.workspaceFolders?.[0]?.uri.fsPath,
    (projection) => void readUnreadCatalog(projection, () => solutionProvider.refresh()),
  );
  context.subscriptions.push(
    solutionProvider,
    vscode.window.createTreeView(SolutionTreeProvider.viewType, {
      treeDataProvider: solutionProvider,
      showCollapseAll: true,
    }),
  );

  const treeProvider = new WorkExplorerTreeProvider(context.extensionUri);
  context.subscriptions.push({ dispose: () => treeProvider.dispose() });
  // Roots are discovered here and handed on, never by the scan itself:
  // discovery spawns git, and a scan runs on every watcher event.
  const initialRoots = discoverRoots();
  treeProvider.setRoots(initialRoots);
  const treeView = vscode.window.createTreeView(WorkExplorerTreeProvider.viewType, {
    treeDataProvider: treeProvider,
    showCollapseAll: true,
  });
  context.subscriptions.push(treeView);
  // Scan faults (invalid manifest, projections that failed) render
  // directly above the rows, where the operator is already looking; the
  // provider reports on every recompute including the clean one, so a
  // repaired workspace clears the message.
  treeProvider.onDiagnostic((message) => {
    treeView.message = message;
  });
  treeProvider.onScan((repositories) => {
    // A session starting anywhere -- the operator's own CLI, most often --
    // brings the framework's terminal into view. The scan is the reading
    // that knows; the transition rule is the terminal's.
    for (const repository of repositories) {
      revealOnSessionStart(repository.root, repository.currentSession);
      // A Mechanic the framework called in is shown as it works, read-only.
      revealMechanicTerminal(repository.root, repository.currentSession);
    }
  });

  // What a person owes, below the Work Explorer and read from its scan. The
  // view is hidden until the first reading finds something, so it is read
  // here and not when it is shown.
  const owedProvider = new OwedTreeProvider(() => treeProvider.repositories());
  const owedTree = vscode.window.createTreeView(OwedTreeProvider.viewType, { treeDataProvider: owedProvider });
  owedProvider.attach(owedTree);
  context.subscriptions.push(
    owedProvider,
    owedTree,
    vscode.workspace.registerTextDocumentContentProvider(OWED_PAGE_SCHEME, owedProvider),
    treeProvider.onDidChangeTreeData(() => void owedProvider.refresh()),
  );
  void owedProvider.refresh();

  // First-run on-ramp: the first time the view becomes visible in a
  // workspace with no session sets at all, offer to set it up -- the same
  // command and the same label as the Work Explorer's welcome -- in one
  // confirmation prompt, once per window, never silently. A declined offer
  // stays declined for this window; the command remains in the palette.
  let setupOffered = false;
  const maybeOfferSetup = async (): Promise<void> => {
    if (setupOffered || !treeView.visible) return;
    const root = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
    if (!root || hasSessionsRoot(root)) return;
    setupOffered = true;
    const choice = await vscode.window.showInformationMessage(
      // Survey finding F2, and a correctness fix rather than copy: this
      // claimed setup creates a .venv and installs the router, which it has
      // not done since the cutover bundled the router into the extension.
      // It is the first sentence a new operator reads.
      "This workspace has no Dabbler sessions yet. Set it up now? " +
        "Nothing is installed: this writes the guidance files, the ignore " +
        "rule and the first two sessions, and commits them.",
      SET_UP_THIS_FOLDER,
      "Not Now",
    );
    if (choice === SET_UP_THIS_FOLDER) {
      void vscode.commands.executeCommand("dabbler.setupNewProject");
    }
  };
  context.subscriptions.push(
    treeView.onDidChangeVisibility(() => void maybeOfferSetup()),
  );
  // The view can already be visible at activation (restored layout).
  void maybeOfferSetup();

  // A machine with no engine CLI is told now, once per window, rather than
  // by the first session that fails for it. With no folder open the reading
  // is the machine's own: what is on PATH is the machine's.
  void warnWhenNoEngine(
    solutionConfiguration(vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? null),
  );

  // --- File watchers ---
  let watcherSubs: vscode.Disposable[] = [];
  let boundRoots = new Set<string>();

  function bindWatchers(roots: readonly string[]): void {
    const want = new Set(roots.map((r) => r.toLowerCase()));
    if (want.size === boundRoots.size && [...want].every((r) => boundRoots.has(r))) {
      return;
    }
    for (const sub of watcherSubs) sub.dispose();
    watcherSubs = [];
    boundRoots = want;
    for (const root of roots) {
      // Exactly the records the Work Explorer is read from, as the router
      // names them; the projection cache is keyed on the same files, so a
      // watcher tick re-projects only repositories that actually changed.
      // A step opening, a round landing or a stop being written must move
      // its row on the event, not at the backstop poll.
      const patterns = followedPatterns("work-explorer", root).map(
        ({ base, glob }) => new vscode.RelativePattern(base, glob),
      );
      const onEvent = (uri: vscode.Uri) => {
        treeProvider.refresh();
        // A session closing is when its engine terminal may be past the limit.
        if (path.basename(uri.fsPath) === "sessions.json") {
          closeFinishedTerminals();
          closeFinishedMechanicTerminals();
        }
      };
      for (const pattern of patterns) {
        const watcher = vscode.workspace.createFileSystemWatcher(pattern);
        watcher.onDidCreate(onEvent);
        watcher.onDidDelete(onEvent);
        watcher.onDidChange(onEvent);
        watcherSubs.push(watcher);
        context.subscriptions.push(watcher);
      }
    }
  }

  // The *Dabbler* terminal, for the repository this window is showing: the
  // framework's background work, beside the engine's own CLI and never
  // carrying a word of what it says. One per window, disposed with the
  // extension, and not shown on creation -- it is something the operator
  // looks at, not something that takes focus while they are typing.
  // Start opens (and shows) one for the repository it was pressed on, so a
  // repository bootstrapped after activation, a second folder or a worktree
  // is not left without one.
  context.subscriptions.push(
    disposeDabblerTerminals(),
    watchClosedTerminals(),
    disposeMechanicTerminals(),
    watchClosedMechanicTerminals(),
  );
  void initialRoots.then((roots) => {
    for (const root of roots) {
      if (hasSessionsRoot(root)) openDabblerTerminal(root);
    }
  });

  // The way back to it. Activation creates the terminal and does not show
  // it, which makes closing it the easiest thing in the world to do by
  // accident -- and until this there was nothing that opened another. A
  // session driven from a CLI the person opened themselves could otherwise
  // run with no sight of what the framework was doing at all.
  context.subscriptions.push(
    vscode.commands.registerCommand("dabbler.showFrameworkTerminal", async (arg: unknown) => {
      const roots = (await discoverRoots()).filter(hasSessionsRoot);
      const asked = asRepositoryNode(arg)?.repository.root;
      const root =
        asked ??
        (roots.length <= 1
          ? roots[0]
          : await vscode.window.showQuickPick(roots, {
              title: "Which repository's Dabbler terminal?",
              ignoreFocusOut: true,
            }));
      if (root === undefined) return;
      revealDabblerTerminal(root);
    }),
  );

  // One discovery feeds both the watchers and the scan.
  const rediscover = async (hard = false): Promise<void> => {
    const roots = await discoverRoots();
    treeProvider.setRoots(roots);
    bindWatchers(roots);
    treeProvider.refresh(hard);
  };
  const refreshAll = () => void rediscover();

  // Defensive: a thrown error from createFileSystemWatcher (e.g. a
  // permission issue on a workspace folder) shouldn't kill activation.
  void initialRoots.then(bindWatchers).catch((err) => {
    console.error(
      "[dabbler-ai-orchestration] activation: bindWatchers() threw — " +
        "live refresh may not work; manual refresh still functions.",
      err,
    );
  });
  context.subscriptions.push(vscode.workspace.onDidChangeWorkspaceFolders(refreshAll));
  // The backstop behind the file watchers, and now a declared number rather
  // than a literal: a repository whose sessions are minutes long and one
  // whose rounds take ten of them cannot share a refresh rate.
  const pollHandle = setInterval(
    refreshAll,
    Math.max(
      5,
      vscode.workspace
        .getConfiguration("dabbler")
        .get<number>("refreshSeconds", 30),
    ) * 1000,
  );
  context.subscriptions.push({ dispose: () => clearInterval(pollHandle) });

  context.subscriptions.push(
    // The explicit refresh is HARD: it also drops the mtime-keyed
    // projection cache, so it recovers from anything (a projection
    // failure cached against an unchanged set, a python install that
    // just finished).
    vscode.commands.registerCommand("dabblerSolution.openWorkspace", () =>
      openSolutionWorkspace(
        productionRouter(),
        vscode.workspace.workspaceFolders?.[0]?.uri.fsPath,
      ),
    ),
    vscode.commands.registerCommand("dabbler.openExistingFolderOrRepository", () =>
      openExistingFolderOrRepository(),
    ),
    vscode.commands.registerCommand(
      "dabblerSolution.openRepository",
      (node?: SolutionNode) =>
        openRepository({ node, projection: solutionProvider.currentProjection() }),
    ),
    vscode.commands.registerCommand(
      "dabblerSolution.openRepositoryInNewWindow",
      (node?: SolutionNode) =>
        openRepositoryInNewWindow({
          node,
          projection: solutionProvider.currentProjection(),
        }),
    ),
    vscode.commands.registerCommand(
      "dabblerSolution.revealRepository",
      (node?: SolutionNode) =>
        revealRepository({ node, projection: solutionProvider.currentProjection() }),
    ),
    // The Configuration section's three controls. Two settings, two
    // controls, and a third for whichever model row was clicked: the engine
    // every one of them is the router's, because every one of them has to be
    // readable from a terminal as well as from this pane. Each refreshes the
    // tree, because the row the operator just set is the one they are
    // looking at.
    vscode.commands.registerCommand("dabblerSolution.setEngine", async (node?: SolutionNode) => {
      // What Start Session can open is the router's list, which the pick
      // offers from.
      await setEngine(
        productionRouter(),
        // `freshProjection` and not the painted one: what a machine can
        // reach decides what a list may offer, and a list is where an
        // operator acts on that answer. The rows are painted from a short
        // reuse window, which is a reuse window and not freshness anybody
        // may choose from.
        { node, projection: solutionProvider.freshProjection() },
        () => solutionProvider.refresh(),
      );
      solutionProvider.refresh();
    }),
    vscode.commands.registerCommand("dabblerSolution.setReviewerTransport", (node?: SolutionNode) =>
      setReviewerTransport(
        productionRouter(),
        { node, projection: solutionProvider.freshProjection() },
        () => solutionProvider.refresh(),
      ),
    ),
    // The one thing in the Configuration section that reaches a vendor or a
    // seat. It asks first, with the cost in the question -- which is nothing
    // -- and runs in a terminal rather than in-process, because it is work an
    // operator should watch happen.
    // Keep this row's value as THIS PERSON's default rather than this
    // checkout's. Offered only where the ordinary control writes the
    // checkout; a reviewing model's selection already lives in the
    // preferences, and a second entry beside it would be two controls
    // performing one write.
    vscode.commands.registerCommand("dabblerSolution.setAsMyDefault", (node?: SolutionNode) =>
      setAsMyDefault(
        productionRouter(),
        { node, projection: solutionProvider.freshProjection() },
        () => solutionProvider.refresh(),
      ),
    ),
    vscode.commands.registerCommand("dabblerSolution.setAuthoringEffort", () =>
      setAuthorDial(productionRouter(), { projection: solutionProvider.freshProjection() }, "effort", () =>
        solutionProvider.refresh(),
      ),
    ),
    vscode.commands.registerCommand("dabblerSolution.setAuthoringContextSize", () =>
      setAuthorDial(productionRouter(), { projection: solutionProvider.freshProjection() }, "contextSize", () =>
        solutionProvider.refresh(),
      ),
    ),
    vscode.commands.registerCommand("dabblerSolution.setMechanic", () =>
      setMechanic(productionRouter(), () => solutionProvider.refresh()),
    ),
    vscode.commands.registerCommand("dabblerSolution.refreshRecord", (node?: SolutionNode) =>
      refreshRecord({ node, projection: solutionProvider.freshProjection() }, () =>
        solutionProvider.refresh(),
      ),
    ),
    // Store a provider key on this machine. The secret is asked for in a
    // terminal and never in this window: what goes into an input box lives
    // in the editor's own buffers, and none of that is somewhere this
    // framework can reach in to clear afterwards.
    vscode.commands.registerCommand("dabblerSolution.storeCredential", (node?: SolutionNode) =>
      storeCredential({ node, projection: solutionProvider.freshProjection() }, () =>
        solutionProvider.refresh(),
      ),
    ),
    // One command per model row, and the role is the ARGUMENT rather than
    // something read off whichever row was clicked: a `view/item/context`
    // entry carries no arguments, so the participant rows offer one command
    // per model beneath them and none of the three has to guess.
    ...ROLE_COMMAND_ENTRIES.map(([role, command]) =>
      vscode.commands.registerCommand(command, (node?: SolutionNode) =>
        setRoleModel(
          productionRouter(),
          { node, projection: solutionProvider.freshProjection() },
          role,
          () => solutionProvider.refresh(),
        ),
      ),
    ),
    // The four an ABSENT row has: a row that could only say "not on this
    // machine" is where this journey used to end. Each writes through the
    // router -- the extension never authors the declaration itself -- and
    // each refreshes the tree, because the row the operator just acted on is
    // the one they are looking at.
    ...(
      [
        ["dabblerSolution.identifyRemote", identifyRemote],
        ["dabblerSolution.locateRepository", locateRepository],
        ["dabblerSolution.cloneRepository", cloneRepository],
        ["dabblerSolution.createRepository", createRepository],
      ] as const
    ).map(([name, run]) =>
      vscode.commands.registerCommand(name, (node?: SolutionNode) =>
        run(
          productionRouter(),
          { node, projection: solutionProvider.currentProjection() },
          () => solutionProvider.refresh(),
        ),
      ),
    ),
    vscode.commands.registerCommand("dabblerSessionSets.refresh", () => rediscover(true)),
  );

  // --- Feature command groups ---
  // Each register call is wrapped so a throw in one group does not
  // silently skip the registrations that follow.
  const safeRegister = (name: string, fn: () => void): void => {
    try {
      fn();
    } catch (err) {
      console.error(
        `[dabbler-ai-orchestration] activation failed in ${name} — ` +
          `subsequent command groups still register.`,
        err,
      );
    }
  };

  safeRegister("workExplorerTreeCommands", () =>
    registerWorkExplorerTreeCommands(context),
  );
  safeRegister("owedCommands", () => registerOwedCommands(context, owedProvider));
  safeRegister("openFileCommands", () => registerOpenFileCommands(context));
  // Start and Consult open the engine's own CLI; Close runs the gates.
  safeRegister("sessionCommands", () => {
    registerSessionCommands(
      context,
      productionRouter(),
      // The engine this machine chose, read off the projection at the moment
      // the pick opens rather than at registration: the projection moves
      // whenever a declaration does, and a default captured once would go
      // stale the first time the operator changed it.
      defaultSessionRunUi(() => chosenEngineOf(solutionProvider.currentProjection()?.configuration)),
    );
  });
  safeRegister("cancelLifecycleCommands", () =>
    registerCancelLifecycleCommands(context, { refreshView: refreshAll }),
  );
  safeRegister("bootstrapProjectCommand", () =>
    registerBootstrapProjectCommand(context, { refreshView: refreshAll }),
  );
  safeRegister("troubleshootCommand", () => registerTroubleshootCommand(context));
  // The integrated terminal gets `dabbler` on PATH, run on the extension
  // host's own Node. It is registered like a command because it can fail the
  // same way one can, and for the same reason it must not take activation
  // down with it: the extension's own router calls do not go through the
  // shim, so a failure here costs the terminal convenience and nothing else.
  safeRegister("terminalShim", () => {
    installTerminalShim(context);
  });
}

export function deactivate(): void {}
