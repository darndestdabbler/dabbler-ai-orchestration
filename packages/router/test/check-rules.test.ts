import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { type OperatingProblem, checkSentences, checkSource, checkTree, readRules } from "../scripts/check-rules.ts";

const PAGE = [
  "# The rules",
  "",
  "1. **Planned.** A session starts from a plan",
  "   a person wrote.",
  "2. **Independent.** The reviewer is another company's.",
  "",
  "## The warnings",
  "",
  "3. **Not a rule.** A warning.",
  "",
].join("\n");
const rules = readRules(PAGE);
const operating: OperatingProblem[] = [{ why: "git", sites: ["a.ts:land: git commit failed: ${why}"] }];

describe("the rule check", () => {
  it("reads the numbered sentences above the page's first section, each on one line", () => {
    assert.deepEqual([...rules], [
      [1, "A session starts from a plan a person wrote."],
      [2, "The reviewer is another company's."],
    ]);
  });

  it("fails a stop and a refusal that name no rule, by line, and passes the ones that do", () => {
    const source = [
      'if (dirty) throw new Stop("tree", "the tree moved");',
      'writeErr("start: refused -- no plan\\n");',
      'throw new Stop("tree", underRule(1, "the tree moved"));',
      'writeErr(underRule(2, "start: refused -- same company\\n"));',
    ].join("\n");
    const problems = checkSource("a.ts", source, rules, []);
    assert.deepEqual(problems.map((problem) => problem.split(": ")[0]), ["a.ts:1", "a.ts:2"]);
  });

  it("judges each side of a condition by itself", () => {
    const source = [
      'throw new Stop("tree", dirty ? underRule(1, "unclean") : "never reviewed");',
      'throw new Stop("tree", "the tree: " + (dirty ? underRule(1, "unclean") : "never reviewed"));',
      'throw new Stop("tree", dirty ? underRule(1, "unclean") : underRule(2, "never reviewed"));',
    ].join("\n");
    const problems = checkSource("a.ts", source, rules, []);
    assert.deepEqual(problems.map((problem) => problem.split(": ")[0]), ["a.ts:1", "a.ts:2"]);
  });

  it("passes a listed operating problem at its own place only, and fails a listed one that has gone", () => {
    const site = 'function land() { throw new Stop("land", `git commit failed: ${why}`); }';
    assert.deepEqual(checkSource("a.ts", site, rules, operating), []);
    const elsewhere = checkSource("a.ts", site.replace("land()", "close()"), rules, operating);
    assert.equal(elsewhere.length, 2);
    assert.match(elsewhere[0] ?? "", /names no rule/);
    assert.match(elsewhere[1] ?? "", /no longer there/);
  });

  it("fails a number the file does not have, and a sentence the two places say differently", () => {
    assert.match(checkSource("a.ts", 'refuse(underRule(11, "no"));', rules, []).join(), /rule 11 is not in docs\/rules\.md/);
    const said = { 1: "A session starts from a plan a person wrote.", 2: "The reviewer is anyone." };
    assert.match(checkSentences(said, rules).join(), /^rule 2: /);
  });

  it("passes this repository", () => {
    assert.deepEqual(checkTree(), []);
  });
});
