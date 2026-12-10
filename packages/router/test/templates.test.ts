// What a repository's setup sessions are told, by whether code is already
// there: a blank repository plans a skeleton, and one that holds a solution
// plans to read it and fit the framework to it.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DECOMPOSITION_PROMPT,
  MAINTENANCE_DECOMPOSITION_PROMPT,
  MAINTENANCE_PLAN_PROMPT,
  PLAN_PROMPT,
  SHARED_BODY,
  bootstrapPlan,
} from "../src/bootstrap/templates.ts";

describe("bootstrapPlan", () => {
  it("over an existing solution, asks for the survey and alignment and adopts rather than re-creates", () => {
    const text = bootstrapPlan(["Acme.sln", "Acme.Api.csproj"]);
    const [first, second] = text.split("### Session 2:") as [string, string];
    assert.match(first, /`Acme\.sln`, `Acme\.Api\.csproj`/);
    assert.match(first, /Read its structure before\s+planning/);
    assert.match(first, /module-per-folder\s+layout/);
    assert.match(first, /first sessions as alignment/);
    assert.match(first, /before any feature work/);
    assert.match(first, /first numbered session adopts the solution/);
    assert.match(second, /adopts the solution already there/);
    assert.match(second, /No session re-creates a\s+project that exists/);
    assert.doesNotMatch(text, /the skeleton/);
  });

  it("over a blank repository, plans the skeleton and surveys nothing", () => {
    const text = bootstrapPlan([]);
    assert.match(text, /The first numbered session is the skeleton/);
    assert.match(text, /The first numbered session, the skeleton, writes\s+the projects/);
    assert.doesNotMatch(text, /already holds a solution|alignment|adopts/);
  });

  it("marks verification, the run of record and the close as the framework's, not as items to plan", () => {
    // Numbered beside the author's items, a planner made them steps with
    // `dabbler noop` checks.
    const text = bootstrapPlan([]);
    assert.doesNotMatch(text, /^\d+\. (Cross-provider verification|Full test suite|Close-out)/m);
    for (const session of text.split("### Session 2:")) {
      assert.match(session, /The framework then verifies the work cross-provider, runs the suites as\s+the run of record and closes the session\. These are the framework's,\s+not steps to plan\./);
    }
  });
});

describe("session 1's production split", () => {
  it("names more than one split and recommends none", () => {
    // Naming one answer alone, the text was read as the answer wanted.
    const first = bootstrapPlan([]).split("### Session 2:")[0] as string;
    for (const text of [PLAN_PROMPT, first]) {
      assert.match(text, /API tier which alone reaches the database/);
      assert.match(text, /application that\s+reaches the database itself/);
      assert.match(text, /no database/);
      assert.match(text, /recommending none/);
      assert.match(text, /do\s+not argue for another/);
      assert.doesNotMatch(text, /\bdefault\b/);
    }
  });

  it("is kept once answered: not asked again, not changed, and a disagreement with the code goes to the person", () => {
    const [first, second] = bootstrapPlan([]).split("### Session 2:") as [string, string];
    for (const text of [PLAN_PROMPT, first]) {
      assert.match(text, /already records a \*Production\s+split\*, that is their answer/);
    }
    for (const text of [DECOMPOSITION_PROMPT, second]) {
      assert.match(text, /No session asks\s+it again or proposes a different one/i);
      assert.match(text, /says\s+so to the person instead of\s+changing either/);
    }
  });

  it("asks the skeleton for an architecture test only where the split states a rule", () => {
    // The API-tier rule, given as the example, was read as the rule wanted.
    const skeleton = bootstrapPlan([]).split("### Session 2:")[1] as string;
    const adopting = bootstrapPlan(["Acme.sln"]).split("### Session 2:")[1] as string;
    for (const text of [DECOMPOSITION_PROMPT, skeleton, adopting]) {
      assert.match(text, /architecture test for\s+the rule the \*Production split\*\s+states/);
      assert.doesNotMatch(text, /API tier/);
    }
    for (const text of [skeleton, adopting]) assert.match(text, /none where it states none/);
  });
});

describe("PLAN_PROMPT", () => {
  it("keeps the skeleton for a blank repository and has an existing solution read and adopted", () => {
    assert.match(PLAN_PROMPT, /no solution or build yet, the first\s+numbered session, the skeleton/);
    assert.match(PLAN_PROMPT, /read its structure\s+before planning/);
    assert.match(PLAN_PROMPT, /first sessions as alignment/);
    assert.match(PLAN_PROMPT, /first numbered session adopts\s+that solution/);
  });
});

describe("DECOMPOSITION_PROMPT", () => {
  it("writes the skeleton only where no solution exists, and otherwise adopts it", () => {
    assert.match(DECOMPOSITION_PROMPT, /skeleton is for a\s+repository with no solution or build yet/);
    assert.match(DECOMPOSITION_PROMPT, /first numbered session adopts it instead/);
    assert.match(DECOMPOSITION_PROMPT, /no session re-creates a project that exists/);
  });
});

describe("planning under maintenance", () => {
  it("names no tier and no module cut, takes the projects as givens, and sizes sessions at three to six steps", () => {
    const plan = bootstrapPlan(["src/Thing.sln"], "maintenance");
    for (const text of [MAINTENANCE_PLAN_PROMPT, MAINTENANCE_DECOMPOSITION_PROMPT, plan]) {
      assert.doesNotMatch(text, /\btiers?\b|\bmodules?\b|alignment/i);
    }
    for (const text of [MAINTENANCE_PLAN_PROMPT, plan]) {
      assert.match(text, /plan's givens/);
      assert.match(text, /change nothing else/);
      // The split is read from the code and recorded as found, never asked.
      assert.match(text, /read it from the code, and propose no change to it/);
      assert.match(text, /how the system's parts reach the\s+database today/);
    }
    assert.match(plan, /`src\/Thing\.sln`/);
    for (const text of [MAINTENANCE_DECOMPOSITION_PROMPT, plan]) {
      assert.match(text, /three to six work steps/);
      assert.match(text, /no session writes a skeleton/i);
    }
  });
});

describe("SHARED_BODY", () => {
  it("carries the maintenance rule in every posture", () => {
    assert.match(SHARED_BODY, /target framework or JDK, its project\s+format, its build tool and its test framework, exactly as found/);
    assert.match(SHARED_BODY, /non-SDK `\.csproj` is\s+listed in it as a `Compile` or `Content` item/);
    assert.match(SHARED_BODY, /A target change is a plan\s+the person approves, never a step's own decision/);
  });
});
