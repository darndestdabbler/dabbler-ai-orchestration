// A notice written to the desktop notifier's pipe.
//
// The session may run under one account and the desktop belong to another, so
// the program that shows a notice is one the desktop's user started, and this
// is the message to it: `schemas/desktop-notice.schema.json`, one object on
// one connection to a local named pipe. A session never waits on it and never
// fails over it: nothing listening is the ordinary case.

import * as net from "node:net";
import { basename, resolve } from "node:path";

import type { DesktopNotice } from "./generated/desktop-notice.ts";
import { readPreferences } from "./preferences.ts";

export const NOTIFIER_PIPE = "\\\\.\\pipe\\dabbler-notify-v1";

/** The most one message may be, in bytes, its newline included. */
const MAX_BYTES = 4096;

const CONNECT_TIMEOUT_MS = 250;
/** How long a listener that accepted has to read, before the message is given up. */
const READ_TIMEOUT_MS = 10_000;

export type NoticeHost = DesktopNotice["host"];

export const NOTICE_HOSTS: readonly NoticeHost[] = ["vscode", "visualstudio", "cli"];

/** Who is watching, as the interface that built the terminal says it. */
export interface DesktopTarget {
  readonly host: NoticeHost;
  /** Base name of the folder the interface has open. */
  readonly workspace: string;
  /** Where to write; the notifier's own pipe when absent. */
  readonly pipe?: string;
  /** This process's platform when absent. */
  readonly platform?: NodeJS.Platform;
  /** How long a connection may take; 250 ms when absent. */
  readonly connectTimeoutMs?: number;
  /** How long a listener has to read; ten seconds when absent. */
  readonly readTimeoutMs?: number;
}

/** What of a terminal's notice goes to the desktop; every `TerminalNotice` is one. */
export interface NoticeToWrite {
  readonly notice: string;
  readonly message: string;
  /** For a pause, the stop's kind. */
  readonly stop?: string;
  /** For an end, the session's status in the ledger. */
  readonly outcome?: string;
}

/** `off` is not attempted; `absent` is nothing listening; `skipped` is attempted and lost. */
export type NoticeWritten = "written" | "off" | "absent" | "skipped";

/** The message as it goes on the pipe, its sentence cut where the whole would be too long. */
function encode(notice: DesktopNotice): string {
  let line = `${JSON.stringify(notice)}\n`;
  let message = notice.message.slice(0, MAX_BYTES);
  while (Buffer.byteLength(line) > MAX_BYTES && message !== "") {
    // Never half of a surrogate pair, which is not text.
    message = message.slice(0, -100).replace(/[\uD800-\uDBFF]$/, "");
    line = `${JSON.stringify({ ...notice, message: `${message}…` })}\n`;
  }
  return line;
}

/** Writes one notice of `session` to the notifier. Never rejects, and never throws. */
export async function writeDesktopNotice(
  notice: NoticeToWrite,
  session: string,
  repoRoot: string,
  target: DesktopTarget,
): Promise<NoticeWritten> {
  if ((target.platform ?? process.platform) !== "win32") return "off";
  try {
    if (readPreferences().desktop_notices === "off") return "off";
    return await send(
      target.pipe ?? NOTIFIER_PIPE,
      encode({
        v: 1,
        event: notice.notice,
        session,
        repo: basename(resolve(repoRoot)) || "solution",
        workspace: target.workspace,
        host: target.host,
        message: notice.message,
        ...(notice.stop === undefined ? {} : { stop: notice.stop }),
        ...(notice.outcome === undefined ? {} : { outcome: notice.outcome }),
        at: new Date().toISOString(),
      }),
      target.connectTimeoutMs ?? CONNECT_TIMEOUT_MS,
      target.readTimeoutMs ?? READ_TIMEOUT_MS,
    );
  } catch {
    return "skipped";
  }
}

function send(pipe: string, line: string, connectTimeoutMs: number, readTimeoutMs: number): Promise<NoticeWritten> {
  return new Promise((settle) => {
    const socket = net.connect(pipe);
    let timer: NodeJS.Timeout | undefined;
    const finish = (outcome: NoticeWritten): void => {
      clearTimeout(timer);
      socket.destroy();
      settle(outcome);
    };
    // The connection is made inside the call above and heard of on a later
    // turn. After this process has been busy its timers run first, so one that
    // is due waits for what has already happened to be heard.
    const giveUpAfter = (ms: number): void => {
      clearTimeout(timer);
      const mine = setTimeout(() => setImmediate(() => {
        if (timer === mine) finish("skipped");
      }), ms);
      timer = mine;
    };
    giveUpAfter(connectTimeoutMs);
    socket.on("error", (error: NodeJS.ErrnoException) => finish(error.code === "ENOENT" ? "absent" : "skipped"));
    socket.on("connect", () => giveUpAfter(readTimeoutMs));
    // On a named pipe this ends once the listener has read it all.
    socket.end(line, () => finish("written"));
  });
}
