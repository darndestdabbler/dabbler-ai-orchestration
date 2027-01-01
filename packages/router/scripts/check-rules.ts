// Every stop and refusal names one of the ten rules, or is a listed
// operating problem.
//
// A site is a `new Stop(...)`, a call that refuses by name, or a string that
// says "refused --". Each message it can give is judged by itself, both sides
// of a condition included: it names its rule through `underRule`, or
// `operating-problems.json` lists that message at that place. The rules
// themselves are read from `docs/rules.md`.
//
// `workspace-check.ts` runs it inside the lint control.

import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import ts from "typescript";

import { RULES } from "../src/rules.ts";

/** One kind of operating problem: why it is no rule's, and each place it is met. */
export interface OperatingProblem {
  readonly why: string;
  /** `<file>:<function>: <the first words of the message>`, as the check prints them. */
  readonly sites: readonly string[];
}

/** The functions whose call is a refusal, and which argument is its message. */
const REFUSING_CALLS = new Map([["refuse", 0], ["refuseStart", 0], ["refusedDispute", 1]]);
/** `refusal` is two functions, and each puts its message in its own place. */
const REFUSAL_MESSAGE = new Map([["drive.ts", 1], ["packaging.ts", 2]]);
const WORDS_KEPT = 90;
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

const isPlus = (node: ts.Node): node is ts.BinaryExpression =>
  ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken;
const isUnderRule = (node: ts.Node): node is ts.CallExpression =>
  ts.isCallExpression(node) && node.expression.getText() === "underRule";

/** Whether `node` or anything in it calls `underRule`. */
function mentionsRule(node: ts.Node): boolean {
  return isUnderRule(node) || (ts.forEachChild(node, (child) => mentionsRule(child) || undefined) ?? false);
}

/** Each message an expression can give that names no rule. */
function unruled(node: ts.Expression): ts.Expression[] {
  if (ts.isParenthesizedExpression(node)) return unruled(node.expression);
  if (isUnderRule(node) || (ts.isStringLiteralLike(node) && node.text === "")) return [];
  // A refusal passed to a stop is a site of its own.
  if (ts.isCallExpression(node) && node.expression.getText() === "refusal") return [];
  if (ts.isConditionalExpression(node)) return [...unruled(node.whenTrue), ...unruled(node.whenFalse)];
  if (
    ts.isBinaryExpression(node) &&
    (node.operatorToken.kind === ts.SyntaxKind.BarBarToken ||
      node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken)
  ) {
    return [...unruled(node.left), ...unruled(node.right)];
  }
  // A message built of parts names a rule where one part always does.
  const parts = isPlus(node)
    ? [node.left, node.right]
    : ts.isTemplateExpression(node)
      ? node.templateSpans.map((span) => span.expression)
      : [];
  const judged = parts.filter(mentionsRule).map(unruled);
  if (judged.length === 0) return [node];
  return judged.some((left) => left.length === 0) ? [] : judged.flat();
}

/** The words of a message as its source has them, without the quotes and joins. */
function wordsOf(node: ts.Expression): string {
  if (ts.isParenthesizedExpression(node)) return wordsOf(node.expression);
  if (isPlus(node)) return wordsOf(node.left) + wordsOf(node.right);
  if (ts.isStringLiteralLike(node)) return node.text;
  const text = node.getText();
  return ts.isTemplateExpression(node) ? text.slice(1, -1) : text;
}

/** The message a site gives, or null where `node` is no site. */
function messageOf(file: string, node: ts.Node): ts.Expression | null {
  if (ts.isNewExpression(node)) {
    return node.expression.getText() === "Stop" ? (node.arguments?.[1] ?? node) : null;
  }
  if (ts.isCallExpression(node)) {
    const name = node.expression.getText();
    const at = name === "refusal" ? REFUSAL_MESSAGE.get(file) : REFUSING_CALLS.get(name);
    return at === undefined ? null : (node.arguments[at] ?? node);
  }
  const text = ts.isTemplateExpression(node)
    ? [node.head.text, ...node.templateSpans.map((span) => span.literal.text)].join(" ")
    : ts.isStringLiteralLike(node)
      ? node.text
      : "";
  if (!SAYS_REFUSED.test(text)) return null;
  let whole = node as ts.Expression;
  while (isPlus(whole.parent) || ts.isParenthesizedExpression(whole.parent)) whole = whole.parent;
  return whole;
}

/** Whether `node` is already inside a message `underRule` is given. */
function insideRule(node: ts.Node): boolean {
  for (let at = node; at !== undefined && !ts.isStatement(at); at = at.parent) if (isUnderRule(at)) return true;
  return false;
}

/** The named function, method or constant a site is in. */
function placeOf(node: ts.Node): string {
  for (let at = node.parent; at !== undefined; at = at.parent) {
    if (
      ts.isFunctionDeclaration(at) ||
      ts.isMethodDeclaration(at) ||
      (ts.isVariableDeclaration(at) && (ts.isSourceFile(at.parent.parent.parent) || at.initializer?.kind === ts.SyntaxKind.ArrowFunction))
    ) {
      return at.name?.getText() ?? "";
    }
  }
  return "";
}

/** What is wrong in one source file, a line each; `file` is relative to `src`. */
export function checkSource(
  file: string,
  text: string,
  rules: ReadonlyMap<number, string>,
  operating: readonly OperatingProblem[],
): string[] {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const listed = new Set(operating.flatMap((entry) => entry.sites).filter((site) => site.startsWith(`${file}:`)));
  const met = new Set<string>();
  const seen = new Set<ts.Node>();
  const problems: string[] = [];
  const line = (node: ts.Node): number => source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
  const visit = (node: ts.Node): void => {
    if (isUnderRule(node)) {
      const rule = node.arguments[0];
      if (rule !== undefined && ts.isNumericLiteral(rule) && !rules.has(Number(rule.text))) {
        problems.push(`${file}:${line(node)}: rule ${rule.text} is not in docs/rules.md`);
      }
    }
    const message = insideRule(node) ? null : messageOf(file, node);
    for (const left of message === null ? [] : unruled(message)) {
      if (seen.has(left)) continue;
      seen.add(left);
      const words = wordsOf(left).replace(/\s+/g, " ").trim().slice(0, WORDS_KEPT).trim();
      const site = `${file}:${placeOf(left)}: ${words}`;
      met.add(site);
      if (!listed.has(site)) problems.push(`${file}:${line(left)}: names no rule and is not listed: ${JSON.stringify(site)}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  for (const site of listed) if (!met.has(site)) problems.push(`listed and no longer there: ${JSON.stringify(site)}`);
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
