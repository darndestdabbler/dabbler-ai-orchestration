// The message to the desktop notifier: what is written, and when nothing is.
import assert from "node:assert/strict";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";

import { writeDesktopNotice, type DesktopTarget } from "../src/desktopNotice.ts";
import { currentPreferencesPath, setPreferencesPath, writePreferences } from "../src/preferences.ts";
import { loadSchemaFile, schemaFailure } from "../src/schema/validate.ts";
import type { TerminalNotice } from "../src/views/terminalLines.ts";
import { tempDir } from "./support/answers.ts";
import { listen, unusedPipe } from "./support/noticePipe.ts";

const ARMED = currentPreferencesPath();
afterEach(() => setPreferencesPath(ARMED));

const ROOT = join("work", "shop");
const PAUSED: TerminalNotice = {
  notice: "paused", session: "062", stop: "blocked", reason: "It is.", who: "you", message: "Dabbler: session 062 is paused.",
};
const OVERDUE: TerminalNotice = {
  notice: "instruction-overdue", step: "window", seq: "2", outstandingSeconds: 1860, message: "Dabbler: owed an answer.",
};
const ENDED: TerminalNotice = { notice: "ended", session: "062", outcome: "complete", message: "Dabbler: session 062 is closed." };

/** The platform is said, so every branch is walked wherever the suite runs; a loaded machine may be slow to connect. */
function target(pipe: string, extra: Partial<DesktopTarget> = {}): DesktopTarget {
  return { host: "vscode", workspace: "web", pipe, platform: "win32", connectTimeoutMs: 10_000, ...extra };
}

describe("writeDesktopNotice", () => {
  it("writes each kind of notice as one message that passes the schema", async () => {
    const listener = await listen();
    try {
      for (const notice of [PAUSED, OVERDUE, ENDED]) {
        assert.equal(await writeDesktopNotice(notice, "062", ROOT, target(listener.pipe)), "written");
      }
      await listener.arrived(3);
      const schema = loadSchemaFile("desktop-notice.schema.json");
      const messages = listener.received.map((text) => {
        assert.ok(text.endsWith("}\n") && text.indexOf("\n") === text.length - 1, text);
        return JSON.parse(text) as Record<string, unknown>;
      });
      for (const message of messages) {
        assert.equal(schemaFailure(message, schema, "desktop notice"), null);
        assert.deepEqual(
          [message["session"], message["repo"], message["workspace"], message["host"]],
          ["062", "shop", "web", "vscode"],
        );
      }
      const facts = messages.map(({ event, stop, outcome }) => [event, stop, outcome]);
      assert.deepEqual(facts.sort(), [
        ["ended", undefined, "complete"],
        ["instruction-overdue", undefined, undefined],
        ["paused", "blocked", undefined],
      ]);
    } finally {
      await listener.close();
    }
  });

  it("cuts a sentence that would take the message past 4096 bytes", async () => {
    const listener = await listen();
    try {
      await writeDesktopNotice({ ...PAUSED, message: "\u{1F514}".repeat(5000) }, "062", ROOT, target(listener.pipe));
      await listener.arrived(1);
      const text = listener.received[0]!;
      assert.ok(Buffer.byteLength(text) <= 4096, String(Buffer.byteLength(text)));
      assert.match((JSON.parse(text) as { message: string }).message, /^(\u{1F514})+…$/u);
    } finally {
      await listener.close();
    }
  });

  it("writes to a listener that is slow to read, and after a time this process was too busy to write", async () => {
    const listener = await listen(400);
    try {
      const sent = writeDesktopNotice(PAUSED, "062", ROOT, target(listener.pipe, { connectTimeoutMs: 50, readTimeoutMs: 5000 }));
      const busy = Date.now() + 200;
      while (Date.now() < busy);
      assert.equal(await sent, "written");
      await listener.arrived(1);
      assert.match(listener.received[0]!, /"event":"paused"/);
    } finally {
      await listener.close();
    }
  });

  // Only a named pipe says whether what was written has been read.
  it("gives up on a listener that accepts and never reads", { skip: process.platform !== "win32" }, async () => {
    const listener = await listen(Infinity);
    try {
      assert.equal(await writeDesktopNotice(PAUSED, "062", ROOT, target(listener.pipe, { readTimeoutMs: 200 })), "skipped");
    } finally {
      await listener.close();
    }
  });

  it("says nothing is listening within 300 ms", async () => {
    const started = Date.now();
    assert.equal(await writeDesktopNotice(PAUSED, "062", ROOT, target(unusedPipe(), { connectTimeoutMs: undefined })), "absent");
    assert.ok(Date.now() - started < 300);
  });

  it("opens nothing where this machine turned it off, or on another platform", async () => {
    const listener = await listen();
    try {
      setPreferencesPath(join(tempDir("notify-off-"), "preferences.json"));
      assert.equal(await writeDesktopNotice(PAUSED, "062", ROOT, target(listener.pipe, { platform: "linux" })), "off");
      writePreferences({ desktopNotices: "off" });
      assert.equal(await writeDesktopNotice(PAUSED, "062", ROOT, target(listener.pipe)), "off");
      writePreferences({ desktopNotices: "on" });
      assert.equal(await writeDesktopNotice(ENDED, "062", ROOT, target(listener.pipe)), "written");
      await listener.arrived(1);
      assert.equal(listener.received.length, 1);
    } finally {
      await listener.close();
    }
  });
});
