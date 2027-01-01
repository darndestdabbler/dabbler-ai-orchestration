import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RULES, underRule } from "../src/rules.ts";

describe("a refusal under a rule", () => {
  it("carries the rule's number and sentence on its own last line", () => {
    assert.equal(underRule(8, "refused -- a result cannot be typed.\n"), `refused -- a result cannot be typed. (rule 8: ${RULES[8]})\n`);
  });

  it("keeps the rule a quoted refusal already names", () => {
    const quoted = underRule(6, "the suite is red");
    assert.equal(underRule(3, `verify refused: ${quoted}`), `verify refused: ${quoted}`);
  });
});
