// Consumer-project bootstrap: orchestrator instruction files, the `.dabbler/`
// ignore rule, the repository's own `dabbler.yaml`, and the two setup sessions
// that plan the project and break the plan into the rest.
//
// Into a project with no session plan at all, bootstrap scaffolds sessions 1
// and 2 -- author or import the project plan, then break it into numbered
// sessions. They are ordinary sessions and run the ordinary lifecycle
// (register, work, cross-provider verification, close); neither is an approval
// gate, because what makes them safe is being verified hardest, not being
// parked in front of a person. A project that already has a plan keeps its
// numbering and its history; scaffolding is skipped.
//
// Beside them goes `dabbler.yaml`, and it is the piece without which the
// scaffold is unrunnable: `test-evidence` refuses a suite the repository never
// declared, so a project handed a lifecycle with nowhere to declare one cannot
// reach step 4 of it.
//
// Bootstrap also writes the `.dabbler/` rule into the project's `.gitignore`.
// That directory is the router's machine-side record, and every round lands
// there *after* the tree snapshot it describes -- so a tracked ledger presents
// itself to the close gate as work done after verification, and no number of
// re-verifications can clear it.
//
// The last piece of setup is the `pre-commit` guard that refuses a manual
// commit while a plan step is open. It belongs here rather than at step open:
// the guard has to exist in the clone before the first step does, and a guard
// installed by the thing it guards is installed too late.

import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

import { parse as parseYaml } from "yaml";

import { PROJECT_CONFIG_FILENAME, type Posture, postureOf } from "../config.ts";
import { SESSIONS_DIRNAME, SESSION_PLAN_FILENAME } from "../evidence.ts";
import { readText } from "../textfile.ts";
import { EXIT_BLOCKING } from "../contracts/exitCodes.ts";
import {
  AGENTS_TAIL,
  bootstrapPlan,
  CLAUDE_TAIL,
  HOOK_MARKER,
  IGNORE_RULE,
  IMPORT_LINE,
  MANAGED_END,
  MANAGED_START,
  PRE_COMMIT_HOOK,
  SHARED_BODY,
} from "./templates.ts";
import { existingBuildFiles } from "./detect.ts";

export * from "./templates.ts";
export * from "./detect.ts";

/**
 * Scaffold the two setup sessions into a repository that has no session plan
 * at all, fitted to the solution or build already at its root; return the
 * written path.
 *
 * A repository that already has a plan has its own numbering and its own
 * history, so nothing is written and nothing is ever overwritten.
 */
export function scaffoldBootstrapSessions(projectDir: string): string[] {
  const root = join(projectDir, "docs", SESSIONS_DIRNAME);
  const plan = join(root, SESSION_PLAN_FILENAME);
  if (existsSync(plan)) return [];
  mkdirSync(root, { recursive: true });
  writeFileSync(plan, bootstrapPlan(existingBuildFiles(projectDir), declaredPosture(projectDir)), "utf8");
  return [plan];
}

/**
 * The posture this repository's `dabbler.yaml` declares, read the way the
 * router reads it; `greenfield` where the file says none or cannot be read,
 * which is what an absent member always meant.
 */
export function declaredPosture(projectDir: string): Posture {
  try {
    const parsed: unknown = parseYaml(readText(join(projectDir, PROJECT_CONFIG_FILENAME)), { version: "1.1" });
    return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
      ? postureOf(parsed as Record<string, unknown>)
      : "greenfield";
  } catch {
    return "greenfield";
  }
}

/**
 * Ensure the consumer project ignores the router's machine-side `.dabbler/`
 * directory; return true when a rule was added.
 *
 * The run ledger is appended *after* the tree snapshot each round describes. A
 * tracked ledger therefore reports itself as work done after verification, and
 * the close gate correctly refuses -- so the ignore rule is part of setup, not
 * a convention the operator is trusted to know. Existing content is preserved;
 * each rule is added once and never duplicated. Where the root holds a
 * solution file, Visual Studio's `.vs/` is ignored too, whether or not
 * `.dabbler/` already was.
 */
export function ensureGitignore(projectDir: string): boolean {
  const path = join(projectDir, ".gitignore");
  let existing = "";
  try {
    existing = readText(path);
  } catch {
    existing = "";
  }
  const lines = splitLines(existing);
  // `.dabbler/*` governs the same directory as `.dabbler/`, and a repository
  // that wrote it that way did so to re-include something underneath. Adding
  // the blunter rule after it would exclude the parent directory outright,
  // and git cannot re-include through an excluded parent -- the ledger a
  // project deliberately tracks would silently stop being added. `.vs/*` is
  // read the same way.
  const governed = (rule: string): boolean =>
    lines.some((line) => {
      let stripped = line.trim();
      if (stripped.endsWith("/*")) stripped = stripped.slice(0, -2);
      stripped = stripped.replace(/\/+$/, "").replace(/^\//, "");
      return stripped === rule.replace(/\/+$/, "") || stripped === "*";
    });
  const ignored = governed(IGNORE_RULE);
  // Visual Studio writes `.vs/` beside a solution the moment it opens it,
  // before session 1 declares anything, and an unignored folder there is a
  // dirty tree the declaration refuses.
  const solution = existsSync(projectDir) && readdirSync(projectDir).some((name) => /\.slnx?$/i.test(name));
  const vs = solution && !governed(".vs/");
  if (ignored && !vs) return false;
  let block =
    existing.trim() === ""
      ? ""
      : existing.endsWith("\n")
        ? existing
        : existing + "\n";
  if (block) block += "\n";
  if (!ignored) {
    block +=
      "# Dabbler router machine-side state: the run ledger records each\n" +
      "# verification round after the tree it describes, so committing it\n" +
      "# makes verified work look like it changed post-verification.\n" +
      `${IGNORE_RULE}\n`;
  }
  if (vs) block += "# Visual Studio's own folder, written beside the solution it opens.\n.vs/\n";
  try {
    writeFileSync(path, block, "utf8");
  } catch {
    return false;
  }
  return true;
}

/** `str.splitlines()`: no trailing empty element for a final newline. */
function splitLines(text: string): string[] {
  if (text === "") return [];
  const lines = text.split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  return lines;
}

/**
 * Install the pre-commit guard that refuses a manual commit while a step is
 * open; return the hook path when it was written.
 *
 * An existing hook this function did not write is never clobbered -- a
 * project's own pre-commit checks are not ours to delete, and a guard that
 * silently ate them would be worse than no guard.
 *
 * The guard invokes the router by name and lets PATH resolve it. There is no
 * interpreter to bake in: the router ships as one command, and a consumer
 * repository is not required to contain the thing that guards it. A machine
 * where the name does not resolve is let through; a router that resolves,
 * runs and fails blocks the commit and names the two ways on, because the
 * one failure that must not pass silently is the router itself.
 */
export function ensureCommitGuard(projectDir: string): string | null {
  const hooks = join(projectDir, ".git", "hooks");
  if (!isDirectory(join(projectDir, ".git"))) return null;
  const path = join(hooks, "pre-commit");
  let existing = "";
  try {
    existing = readText(path);
  } catch {
    existing = "";
  }
  if (existing && !existing.includes(HOOK_MARKER)) return null;
  const content = PRE_COMMIT_HOOK.replace("{marker}", HOOK_MARKER).replace(
    /\{blocking\}/g,
    String(EXIT_BLOCKING),
  );
  if (existing === content) return null;
  try {
    mkdirSync(hooks, { recursive: true });
    writeFileSync(path, content, "utf8");
    chmodSync(path, 0o755);
  } catch {
    return null;
  }
  return path;
}

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

/**
 * The managed section replaced in place, or appended after existing user
 * content. User text outside the fence is never modified.
 *
 * `body` defaults to the shared managed body; the importing files pass the
 * one-line `@AGENTS.md` directive instead, so the body exists in exactly one
 * file.
 */
export function renderEngineFile(
  existing: string,
  repoName: string,
  tail: string,
  body?: string | null,
): string {
  const renderedBody =
    body === undefined || body === null
      ? replaceAll(SHARED_BODY, "{repo_name}", repoName)
      : body.replace(/\n+$/, "") + "\n";
  const managed =
    `${MANAGED_START}\n` +
    renderedBody +
    "\n---\n\n" +
    tail +
    `\n${MANAGED_END}\n`;
  if (existing.includes(MANAGED_START) && existing.includes(MANAGED_END)) {
    const startAt = existing.indexOf(MANAGED_START);
    const head = existing.slice(0, startAt);
    const rest = existing.slice(startAt + MANAGED_START.length);
    const endAt = rest.indexOf(MANAGED_END);
    const tailText = endAt === -1 ? "" : rest.slice(endAt + MANAGED_END.length);
    return head + managed.replace(/\n+$/, "") + tailText;
  }
  if (existing.trim() !== "") {
    return existing.replace(/\n+$/, "") + "\n\n" + managed;
  }
  return managed;
}

function replaceAll(text: string, needle: string, value: string): string {
  return text.split(needle).join(value);
}

/**
 * Write the two engine files. `AGENTS.md` carries the body; `CLAUDE.md`
 * imports it.
 *
 * Both are written because no engine reads both: Codex and Copilot read
 * `AGENTS.md`, and Claude Code reads only `CLAUDE.md`. Copilot reads each of
 * them and de-duplicates nothing, so only one may carry the body.
 */
export function writeInstructionFiles(
  projectDir: string,
  repoName?: string | null,
): string[] {
  const name = repoName || basename(resolve(projectDir));
  const written: string[] = [];
  for (const [filename, tail, body] of [
    ["AGENTS.md", AGENTS_TAIL, null],
    ["CLAUDE.md", CLAUDE_TAIL, IMPORT_LINE],
  ] as const) {
    const path = join(projectDir, filename);
    let existing = "";
    try {
      existing = readText(path);
    } catch {
      existing = "";
    }
    writeFileSync(path, renderEngineFile(existing, name, tail, body), "utf8");
    written.push(path);
  }
  return written;
}

/**
 * Take the managed section out of a `GEMINI.md` bootstrap once wrote; return
 * the path when the file changed, or null when it carries no fence.
 *
 * Gemini CLI is not an engine, and a file still carrying the fence reads as
 * one that is. Only the fence goes: text a person wrote around it stays, and
 * a file with nothing else in it is deleted.
 */
export function removeGeminiInstructions(projectDir: string): string | null {
  const path = join(projectDir, "GEMINI.md");
  let existing: string;
  try {
    existing = readText(path);
  } catch {
    return null;
  }
  const startAt = existing.indexOf(MANAGED_START);
  const endAt = startAt === -1 ? -1 : existing.indexOf(MANAGED_END, startAt);
  if (endAt === -1) return null;
  // Blank lines around the fence go with it; nothing inside a line does, so
  // indentation and trailing spaces a person wrote survive.
  const head = existing.slice(0, startAt).replace(/(\r?\n)+$/, "");
  const tail = existing.slice(endAt + MANAGED_END.length).replace(/^(\r?\n)+/, "");
  const kept = head !== "" && tail !== "" ? `${head}\n\n${tail}` : head || tail;
  try {
    if (kept.trim() === "") unlinkSync(path);
    else writeFileSync(path, /\n$/.test(kept) ? kept : `${kept}\n`, "utf8");
  } catch {
    return null;
  }
  return path;
}

/**
 * The Claude Code Stop hook the framework used to install, taken out.
 *
 * Every repository where a Claude Code session ever registered carries the
 * entry, and a hook whose verb no longer exists exits 2 -- which Claude
 * Code reads as a block on every end of turn. So the removal runs at both
 * places the install ran: a `claude-code` registration and a bootstrap
 * under Claude Code. Only the framework's own entries go -- the ones whose
 * command is `dabbler session hook-stop` -- and every other hook and key
 * is written back exactly as it was, because the settings file is the
 * operator's. An emptied `Stop` array and an emptied `hooks` object are
 * dropped rather than left as debris. Returns the path it wrote, or null
 * when there was nothing to remove. What tells a person nothing is
 * answering an instruction is the Dabbler terminal's silence watcher and
 * the Work Explorer's attention row, not a hook.
 */
export function removeStopGate(projectDir: string): string | null {
  const path = join(projectDir, ".claude", "settings.json");
  let settings: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    settings = parsed as Record<string, unknown>;
  } catch {
    return null;
  }
  const hooks = settings["hooks"];
  if (hooks === null || typeof hooks !== "object" || Array.isArray(hooks)) return null;
  const stop = (hooks as Record<string, unknown>)["Stop"];
  if (!Array.isArray(stop)) return null;
  const ours = (entry: unknown): boolean =>
    /\bdabbler session hook-stop\b/.test(JSON.stringify(entry ?? null));
  const kept = stop.filter((entry) => !ours(entry));
  if (kept.length === stop.length) return null;
  if (kept.length > 0) {
    (hooks as Record<string, unknown>)["Stop"] = kept;
  } else {
    delete (hooks as Record<string, unknown>)["Stop"];
    if (Object.keys(hooks as Record<string, unknown>).length === 0) delete settings["hooks"];
  }
  try {
    writeFileSync(path, `${JSON.stringify(settings, null, 2)}\n`, "utf8");
  } catch {
    return null;
  }
  return path;
}
