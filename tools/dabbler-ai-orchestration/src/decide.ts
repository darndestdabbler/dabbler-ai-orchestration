// Takes a person's decisions on cards for the Visual Studio extension, which
// has no Node of its own to call the router in.
//
// It reads one request on stdin -- `{ repoRoot, asOf, decisions, preview }`,
// the options `session.decide` takes -- and prints `{ ok, says }`. It is not a
// `dabbler` verb and the VS Code package does not carry it: a decision is made
// in a panel, and a command line that took one would let an AI approve its own
// work by typing it.

import { createInProcessRouter, type SessionDecideOptions } from "dabbler-ai-router";

async function main(): Promise<void> {
  let text = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) text += String(chunk);
  const { preview, ...options } = JSON.parse(text.replace(/^\uFEFF/, "")) as SessionDecideOptions & { preview?: boolean };
  const session = createInProcessRouter().session;
  const result = await (preview === true ? session.decidePreview(options) : session.decide(options));
  process.stdout.write(`${JSON.stringify({ ok: result.ok, says: result.ok ? result.value.says : result.message })}\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
