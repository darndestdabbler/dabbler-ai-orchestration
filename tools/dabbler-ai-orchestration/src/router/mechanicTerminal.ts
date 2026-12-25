// The *Mechanic* terminal: what a Mechanic the framework called in by itself
// is doing, read-only, one per session and repository.
//
// What it says is the router's (`MechanicLines`, read from the run's own
// files); this file only decides where the terminal opens and when it goes.
// It takes no typing: a person who wants to talk to a Mechanic sets it to
// `attended` and opens one.

import * as path from "path";
import * as vscode from "vscode";

import { MechanicLines, mechanicCalledNow } from "dabbler-ai-router";

import { isOver } from "../commands/engineTerminals";
import { frameworkTerminalLocation, terminalLocation } from "./dabblerTerminal";

class MechanicTerminal implements vscode.Pseudoterminal {
  private readonly writer = new vscode.EventEmitter<string>();
  readonly onDidWrite: vscode.Event<string> = this.writer.event;
  private readonly lines: MechanicLines;

  constructor(repoRoot: string, session: number) {
    this.lines = new MechanicLines({ repoRoot, session, write: (text) => this.writer.fire(text) });
  }

  open(): void {
    this.lines.start();
  }

  close(): void {
    this.dispose();
  }

  dispose(): void {
    this.lines.dispose();
    this.writer.dispose();
  }
}

interface Entry {
  readonly terminal: vscode.Terminal;
  readonly pty: MechanicTerminal;
  readonly repoRoot: string;
  readonly session: number;
}

const open: Entry[] = [];

/** The terminal's name, which says whose Mechanic it is. */
export function mechanicTerminalName(repoRoot: string, session: number): string {
  return `Mechanic — session ${session} — ${path.basename(repoRoot)}`;
}

/**
 * Open the Mechanic terminal for this session where a Mechanic is working
 * on it, focus left where it was. A second attempt in the same session uses
 * the terminal already open.
 */
export function revealMechanicTerminal(repoRoot: string, session: number | null): void {
  if (session === null || !mechanicCalledNow(repoRoot, session)) return;
  if (open.some((entry) => entry.repoRoot === repoRoot && entry.session === session)) return;
  const pty = new MechanicTerminal(repoRoot, session);
  const location = frameworkTerminalLocation(terminalLocation(), undefined);
  const terminal = vscode.window.createTerminal({
    name: mechanicTerminalName(repoRoot, session),
    pty,
    ...(location ? { location } : {}),
  });
  open.push({ terminal, pty, repoRoot, session });
  terminal.show(true);
}

/** Close the Mechanic terminals whose session is over, as the engine's are. */
export function closeFinishedMechanicTerminals(): void {
  for (let at = open.length - 1; at >= 0; at -= 1) {
    const entry = open[at];
    if (!isOver(entry.repoRoot, entry.session)) continue;
    open.splice(at, 1);
    entry.terminal.dispose();
    entry.pty.dispose();
  }
}

/** A Mechanic terminal the person closed is forgotten, and its reader stopped. */
export function watchClosedMechanicTerminals(): vscode.Disposable {
  return vscode.window.onDidCloseTerminal((closed) => {
    const at = open.findIndex((entry) => entry.terminal === closed);
    if (at < 0) return;
    open[at].pty.dispose();
    open.splice(at, 1);
  });
}

/** Every one of them, when the extension goes away. */
export function disposeMechanicTerminals(): vscode.Disposable {
  return {
    dispose: () => {
      for (const entry of open.splice(0)) {
        entry.pty.dispose();
        entry.terminal.dispose();
      }
    },
  };
}
