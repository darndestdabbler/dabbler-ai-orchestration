// Every stop and refusal names one of the ten rules, or is a listed
// operating problem.
//
// A site is a `new Stop(...)`, a call that refuses by name, or a string that
// says "refused --". It passes where the statement it sits in calls
// `underRule`, and where `operating-problems.json` lists the file or words of
// that statement. The rules themselves are read from `docs/rules.md`.
//
// `workspace-check.ts` runs it inside the lint control.

import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import ts from "typescript";

import { RULES } from "../src/rules.ts";

/** One kind of operating problem: why it is no rule's, and the statements it covers. */
export interface OperatingProblem {
  readonly why: string;
  /** Files, relative to `src`, whose refusals are all of this kind. */
  readonly files?: readonly string[];
  /** Words of the refusing statement, in any file. */
  readonly says?: readonly string[];
}

/** The functions whose call is a refusal. */
const REFUSING_CALLS = new Set(["refuse", "refuseStart", "refusal", "refusedDispute"]);
const SAYS_REFUSED = /(?<!not )\brefused -- /;

/** The numbered sentences under the page's first heading, each on one line. */
export function readRules(page: string): Map<number, string> {
  const ten = page.split(/^## /m)[0] ?? "";
  const rules = new Map<number, string>();
  for (const match of ten.matchAll(/^(\d+)\. \*\*[^*]+\*\* ((?:.+\n?)(?: {2,}.+\n?)*)/gm)) {
    rules.set(Number(match[1]), (match[2] ?? "").replace(/\s+/g, " ").trim());
  }
  return rules;
}

function statementOf(node: ts.Node): ts.Node {
  let at = node;
  while (!ts.isStatement(at) && at.parent !== undefined) at = at.parent;
  return at;
}

function isSite(node: ts.Node): boolean {
  if (ts.isNewExpression(node)) return node.expression.getText() === "Stop";
  if (ts.isCallExpression(node)) return REFUSING_CALLS.has(node.expression.getText());
  return (
    (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) &&
    SAYS_REFUSED.test(node.text)
  );
}

/** What is wrong in one source file, a line each; `file` is relative to `src`. */
export function checkSource(
  file: string,
  text: string,
  rules: ReadonlyMap<number, string>,
  operating: readonly OperatingProblem[],
): string[] {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const problems: string[] = [];
  const seen = new Set<ts.Node>();
  const line = (node: ts.Node): number => source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && node.expression.getText() === "underRule") {
      const rule = node.arguments[0];
      if (rule !== undefined && ts.isNumericLiteral(rule) && !rules.has(Number(rule.text))) {
        problems.push(`${file}:${line(node)}: rule ${rule.text} is not in docs/rules.md`);
      }
    }
    const statement = isSite(node) ? statementOf(node) : null;
    if (statement !== null && !seen.has(statement)) {
      seen.add(statement);
      const said = statement.getText();
      const listed = operating.some(
        (entry) => entry.files?.includes(file) || entry.says?.some((words) => said.includes(words)),
      );
      if (!/\bunderRule\(/.test(said) && !listed) {
        problems.push(`${file}:${line(node)}: a refusal names no rule: ${said.replace(/\s+/g, " ").slice(0, 120)}`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return problems;
}

/** Where the sentences a refusal says and the page a person reads differ. */
export function checkSentences(said: Readonly<Record<number, string>>, rules: ReadonlyMap<number, string>): string[] {
  const numbers = new Set([...Object.keys(said).map(Number), ...rules.keys()]);
  return [...numbers]
    .filter((number) => said[number] !== rules.get(number))
    .map((number) => `rule ${number}: src/rules.ts and docs/rules.md do not say the same sentence`);
}

/** Every problem in this repository's own tree. */
export function checkTree(): string[] {
  const router = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const rules = readRules(readFileSync(join(router, "..", "..", "docs", "rules.md"), "utf8").replace(/\r\n/g, "\n"));
  const operating = JSON.parse(readFileSync(join(router, "scripts", "operating-problems.json"), "utf8")) as OperatingProblem[];
  const src = join(router, "src");
  const files = readdirSync(src, { recursive: true, encoding: "utf8" })
    .map((path) => path.replace(/\\/g, "/"))
    .filter((path) => path.endsWith(".ts"))
    .sort();
  return [
    ...checkSentences(RULES, rules),
    ...files.flatMap((file) => checkSource(file, readFileSync(join(src, file), "utf8"), rules, operating)),
  ];
}
