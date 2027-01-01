// A listener standing where the desktop notifier would, on a pipe of its own.
import * as net from "node:net";
import { join } from "node:path";

import { tempDir } from "./answers.ts";

let opened = 0;

/** A pipe name nothing listens on; a socket path where there are no named pipes. */
export function unusedPipe(): string {
  opened += 1;
  const name = `dabbler-notify-test-${process.pid}-${opened}`;
  return process.platform === "win32" ? `\\\\.\\pipe\\${name}` : join(tempDir("notify-"), "p");
}

export interface NoticePipe {
  readonly pipe: string;
  /** What each connection sent, whole, in the order they closed. */
  readonly received: string[];
  /** Resolves once `count` connections have closed; rejects after ten seconds. */
  arrived(count: number): Promise<void>;
  close(): Promise<void>;
}

/** `readAfterMs` is how long a connection waits to be read; nothing is ever read where it is infinite. */
export async function listen(readAfterMs = 0): Promise<NoticePipe> {
  const pipe = unusedPipe();
  const received: string[] = [];
  const open = new Set<net.Socket>();
  const server = net.createServer({ pauseOnConnect: true }, (socket) => {
    let text = "";
    open.add(socket);
    if (Number.isFinite(readAfterMs)) setTimeout(() => socket.resume(), readAfterMs);
    socket.setEncoding("utf8");
    socket.on("data", (chunk: string) => (text += chunk));
    socket.on("error", () => undefined);
    socket.on("end", () => {
      received.push(text);
      server.emit("message");
    });
  });
  await new Promise<void>((ready) => server.listen(pipe, ready));
  return {
    pipe,
    received,
    arrived: (count) =>
      new Promise((settle, fail) => {
        const timer = setTimeout(() => fail(new Error(`${received.length} of ${count} messages arrived`)), 10_000);
        const look = (): void => {
          if (received.length < count) return;
          clearTimeout(timer);
          server.off("message", look);
          settle();
        };
        server.on("message", look);
        look();
      }),
    close: () =>
      new Promise((settle) => {
        server.close(() => settle());
        for (const socket of open) socket.destroy();
      }),
  };
}
