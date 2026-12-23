// What a repository's setup sessions are told, by whether code is already
// there: a blank repository plans a skeleton, and one that holds a solution
// plans to read it and fit the framework to it.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DECOMPOSITION_PROMPT,
  MAINTENANCE_DECOMPOSITION_PROMPT,
  PLAN_PROMPT,
  SHARED_BODY,
  bootstrapPlan,
} from "../src/bootstrap/templates.ts";

describe("bootstrapPlan", () => {
  it("over an existing solution, names it as what the repository holds and adopts rather than re-creates", () => {
    const text = bootstrapPlan(["Acme.sln", "Acme.Api.csproj"]);
    const [first, second] = text.split("### Session 2:") as [string, string];
    assert.match(first, /`Acme\.sln`, `Acme\.Api\.csproj`/);
    assert.match(second, /adopts the solution already there/);
    assert.match(second, /No session re-creates a\s+project that exists/);
    assert.doesNotMatch(text, /the skeleton/);
  });

  it("over a blank repository, plans the skeleton and surveys nothing", () => {
    const text = bootstrapPlan([]);
    assert.match(text, /new software,\s+the first numbered session is the skeleton/);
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

describe("session 1", () => {
  it("is one text under both postures, and asks what the work is for rather than how production is split", () => {
    for (const existing of [[], ["Acme.sln"]]) {
      const first = (posture: "greenfield" | "maintenance") =>
        bootstrapPlan(existing, posture).split("### Session 2:")[0] as string;
      assert.equal(first("maintenance"), first("greenfield"));
      for (const text of [PLAN_PROMPT, first("greenfield")]) {
        for (const question of ["purpose", "general direction", "major constraints", "main guidance"]) {
          assert.match(text, new RegExp(`\\*\\*The ${question}:\\*\\*`));
        }
        assert.doesNotMatch(text, /production is split|which part may talk to the\s+database/);      }
    }
  });
});

describe("session 2's constraints", () => {
  it("are followed as stated, and an architecture test is planned only for one the person called hard", () => {
    // The API-layer rule, given as session 1's example, was read as the rule wanted.
    const second = (existing: string[], posture: "greenfield" | "maintenance") =>
      bootstrapPlan(existing, posture).split("### Session 2:")[1] as string;
    for (const text of [
      DECOMPOSITION_PROMPT,
      MAINTENANCE_DECOMPOSITION_PROMPT,
      second([], "greenfield"),
      second(["Acme.sln"], "greenfield"),
      second(["Acme.sln"], "maintenance"),
    ]) {
      assert.match(text, /architecture test is planned only for a constraint the\s+person said, in so many words, is hard/);
      assert.match(text, /none refuses work because\s+existing code breaks one/);
      assert.doesNotMatch(text, /Production split|API (tier|layer)/);
    }
  });
});

describe("DECOMPOSITION_PROMPT", () => {
  it("writes the skeleton only where no solution exists, and otherwise adopts it", () => {
    assert.match(DECOMPOSITION_PROMPT, /no solution or build yet, the first\s+numbered session is the skeleton/);
    assert.match(DECOMPOSITION_PROMPT, /first\s+numbered session adopts it instead/);
    assert.match(DECOMPOSITION_PROMPT, /no session re-creates a project that exists/);
  });
});

describe("planning under maintenance", () => {
  it("names no tier and no module cut, and sizes sessions at three to six steps", () => {
    const plan = bootstrapPlan(["src/Thing.sln"], "maintenance");
    for (const text of [MAINTENANCE_DECOMPOSITION_PROMPT, plan]) {
      assert.doesNotMatch(text, /\btiers?\b|\bmodules?\b|alignment/i);
    }
    assert.match(plan, /`src\/Thing\.sln`/);
    for (const text of [MAINTENANCE_DECOMPOSITION_PROMPT, plan]) {
      assert.match(text, /three to six work steps/);
      assert.match(text, /no session writes a skeleton/i);
    }
  });

  it("plans a retarget the plan asks for under Contract change, and proposes structure for new software beside the projects", () => {
    const second = bootstrapPlan(["src/Thing.sln"], "maintenance").split("### Session 2:")[1] as string;
    for (const text of [MAINTENANCE_DECOMPOSITION_PROMPT, second]) {
      assert.match(text, /A retarget, a restructure or a change of UI framework the plan asks\s+for is planned as sessions/);
      assert.match(text, /names that file in backticks in a `\*\*Contract change\.\*\*`/);
      assert.match(text, /Where the plan builds new software -- beside the projects that exist, or\s+in a repository that has none yet -- propose its structure/);
    }
  });
});

describe("SHARED_BODY", () => {
  it("does not mention the Mechanic, which is off unless somebody turns it on", () => {
    assert.doesNotMatch(SHARED_BODY, /--mechanic|\bMechanic\b/);
  });

  it("carries the maintenance rule in every posture", () => {
    assert.match(SHARED_BODY, /target framework or JDK, its project\s+format, its build tool and its test framework, exactly as found/);
    assert.match(SHARED_BODY, /non-SDK `\.csproj` is\s+listed in it as a `Compile` or `Content` item/);
    assert.match(SHARED_BODY, /A target change is a plan\s+the person approves, never a step's own decision/);
  });
});
