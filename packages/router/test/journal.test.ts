// How the router spells a path and a moment, and what it hands the OS.
import assert from "node:assert/strict";
import { mkdirSync, symlinkSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { describe, it } from "node:test";

import {
  asFrameworkMessage,
  canonicalPath,
  commitAsFramework,
  hiddenSpawn,
  TRANSCRIPTS_DIRNAME,
  isSessionRecordPath,
  keepLine,
  keptLine,
  lineNameOf,
  lineOf,
  nowIso,
  platformNewlines,
  repoRelativePath,
  snapshotWorktreeTree,
} from "../src/journal.ts";
import { gitAnswers, tempDir } from "./support/answers.ts";

describe("snapshotting a tree git refused to read", () => {
  it("repeats a refusal that did not last, and stops repeating a refusal that did", () => {
    // The git calls behind a snapshot only READ, so repeating one cannot
    // change what it sees -- and on a machine running several sessions at
    // once a plumbing call fails for a moment for reasons outside the
    // repository. Giving up on the first refusal stopped a session with
    // `could not snapshot the working tree`, which a re-run then cleared.
    let refusals = 0;
    const settles = (): string | null => {
      refusals += 1;
      return refusals < 3 ? null : "tree-sha";
    };
    assert.equal(snapshotWorktreeTree("nowhere", { snapshot: settles }), "tree-sha");
    assert.equal(refusals, 3);

    // Bounded: a repository that genuinely cannot be read still fails, and
    // fails after a countable number of attempts rather than eventually.
    let always = 0;
    const never = (): string | null => {
      always += 1;
      return null;
    };
    assert.equal(snapshotWorktreeTree("nowhere", { attempts: 2, snapshot: never }), null);
    assert.equal(always, 2);
  });
});

describe("what the router hands the OS", () => {
  it("adds the hidden window without disturbing what the caller asked for", () => {
    // The VS Code extension host has no console of its own, so a console
    // child gets one, and Windows gives that window the foreground. The
    // helper composes; a call site's own options survive it.
    assert.deepEqual(hiddenSpawn({ cwd: "/repo", timeout: 30_000 }), {
      cwd: "/repo",
      timeout: 30_000,
      windowsHide: true,
    });
  });
});

describe("telling the record from the work", () => {
  it("counts everything under .dabbler as the record, whichever separator spells it", () => {
    assert.equal(isSessionRecordPath(".dabbler/runs/s1/rounds.jsonl"), true);
    assert.equal(isSessionRecordPath(".dabbler\\runs\\s1\\rounds.jsonl"), true);
  });

  it("counts a committed transcript too, because it is written after the tree it describes", () => {
    // The whole-tree digest is stamped on every run-of-record row and read
    // back at a release. A transcript is committed after the close, so
    // counting it would move that digest past the row it belongs to and the
    // next release would read a tree that no longer matches.
    assert.equal(isSessionRecordPath(`${TRANSCRIPTS_DIRNAME}/session-247.html`), true);
    assert.equal(isSessionRecordPath(TRANSCRIPTS_DIRNAME), true);
    assert.equal(isSessionRecordPath(`./${TRANSCRIPTS_DIRNAME}/session-247.html`), true);
  });

  it("does not count a path that merely starts with the same letters", () => {
    assert.equal(isSessionRecordPath(".dabblerish/notes.md"), false);
    // Everything else under docs/ is the work of a session like any other
    // file: the exclusion is this one directory, not the documents.
    assert.equal(isSessionRecordPath("docs/transcripts-archive/old.html"), false);
    assert.equal(isSessionRecordPath("docs/driving-a-session.md"), false);
  });
});

describe("the line a checkout is on", () => {
  it("is a folder named from the git name, in lower case with one hyphen for every run of other characters", () => {
    assert.equal(lineNameOf("Kim Mills"), "kim-mills");
    assert.equal(lineNameOf("  José O'Neill (work)"), "josé-o-neill-work");
    assert.equal(lineNameOf("Jose\u0301"), "josé", "one name typed two ways is one folder");
    assert.notEqual(lineNameOf("José"), lineNameOf("Jose"));
    assert.equal(lineNameOf("李雷"), "李雷");
    assert.equal(lineNameOf("--"), "");
  });

  it("is the answer the checkout keeps, and the main line where there is none or it is no folder's name", () => {
    const root = tempDir();
    assert.equal(keptLine(root), null);
    assert.equal(lineOf(root), null);
    keepLine(root, { gitName: "Kim Mills", line: "kim-mills" });
    assert.deepEqual(keptLine(root), { gitName: "Kim Mills", line: "kim-mills" });
    assert.equal(lineOf(root), "kim-mills");
    keepLine(root, { gitName: "Kim Mills", line: "../elsewhere" });
    assert.equal(keptLine(root), null);
  });
});

describe("the writer's clock", () => {
  it("prints milliseconds to exactly three places", () => {
    assert.match(nowIso("milliseconds", new Date(2026, 0, 2, 3, 4, 5, 60)), /^2026-01-02T03:04:05\.060[+-]\d{2}:\d{2}$/);
  });

  it("omits the fraction entirely when it is zero, as isoformat does", () => {
    assert.match(nowIso("microseconds", new Date(2026, 0, 2, 3, 4, 5, 0)), /^2026-01-02T03:04:05[+-]\d{2}:\d{2}$/);
  });
});

describe("the line-ending seam", () => {
  it("writes what this host's text mode writes, and does not double an ending already there", () => {
    const expected = process.platform === "win32" ? "a\r\nb\r\n" : "a\nb\n";
    assert.equal(platformNewlines("a\nb\n"), expected);
    assert.equal(platformNewlines(platformNewlines("a\n")), platformNewlines("a\n"));
  });
});

describe("the framework's own commits", () => {
  it("carry one trailer line, in a paragraph of its own or beside the trailer that ends the message", () => {
    assert.equal(asFrameworkMessage("Close session 4 of sessions"), "Close session 4 of sessions\n\nDabbler-Commit: framework");
    assert.equal(asFrameworkMessage("Session 4: Add\n\nWhy.\n\nRefs: #12"), "Session 4: Add\n\nWhy.\n\nRefs: #12\nDabbler-Commit: framework");
    const calls: string[][] = [];
    const restore = gitAnswers([[["commit"], (args) => (calls.push([...args]), {})]]);
    try {
      commitAsFramework("repo", "Configure engine", [".vscode/settings.json"]);
    } finally {
      restore();
    }
    assert.deepEqual(calls, [["commit", "-m", "Configure engine\n\nDabbler-Commit: framework", "--", ".vscode/settings.json"]]);
  });
});

describe("one spelling for a path, whoever handed it over", () => {
  // Windows hands out more than one spelling for a directory -- the 8.3
  // short name, a junction, a mapped drive -- and git answers with its own.
  // Comparing two of them unresolved is what made twelve CI runs red, and
  // the same comparison decides a plan's file envelope and a verifier's
  // read scope.
  function aliased(): { real: string; alias: string } {
    const real = tempDir("canonical-");
    mkdirSync(join(real, "docs", "sessions"), { recursive: true });
    const alias = join(dirname(real), `${basename(real)}-alias`);
    symlinkSync(real, alias, process.platform === "win32" ? "junction" : "dir");
    return { real, alias };
  }

  it("answers the same repository-relative path through an alias as through the real one", () => {
    const { real, alias } = aliased();
    assert.equal(repoRelativePath(real, join(alias, "docs", "sessions")), "docs/sessions");
    assert.equal(repoRelativePath(alias, join(real, "docs", "sessions")), "docs/sessions");
    assert.equal(canonicalPath(alias), canonicalPath(real));
  });

  it("canonicalises a path that does not exist yet as far as it goes", () => {
    // Half the callers name an output before anything has written it: the
    // deepest ancestor that exists is canonicalised and the rest re-appended.
    const { real, alias } = aliased();
    assert.equal(repoRelativePath(real, join(alias, "not", "written", "yet.json")), "not/written/yet.json");
    assert.equal(repoRelativePath(alias, join(real, "docs", "sessions", "sessions.json")), "docs/sessions/sessions.json");
    assert.equal(repoRelativePath(real, join(real, "nothing", "here.json")), "nothing/here.json");
  });
});
