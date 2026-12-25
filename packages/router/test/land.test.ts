// The atomic land: the judge of whether the tested bytes are the landed
// bytes, from facts alone.

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { type LandFacts, heldBy, judgeLandReadiness, openCards } from "../src/land.ts";
import { stepChangedPaths } from "../src/drive.ts";

const GREEN = { outcome: "passed", treeDigest: "tree-a", surfaceDigest: "surface-a", recordedAt: "2026-09-07T00:00:00Z" };

describe("the land", () => {
  it("refuses a tree that moved after a green run of record, naming the path, and lands the tree the run tested", () => {
    const moved: LandFacts = {
      treeNow: "tree-b",
      suites: [{ name: "persister-unit", latest: GREEN, surfaceNow: "surface-a" }],
      moved: [],
    };
    const refusal = judgeLandReadiness(moved);
    assert.match(refusal?.reason ?? "", /the tree moved after persister-unit's run of record/);
    assert.equal(refusal?.rewindTo, "run-of-record");

    // The same facts with the digest matching: nothing to refuse.
    assert.equal(judgeLandReadiness({ ...moved, treeNow: "tree-a" }), null);
    // A targeted run of record that selected nothing is not red, and lands the tree it was bound to.
    assert.equal(
      judgeLandReadiness({ ...moved, treeNow: "tree-a", suites: [{ name: "persister-unit", latest: { ...GREEN, outcome: "none-selected" }, surfaceNow: "surface-a" }] }),
      null,
    );

    // A red or missing run refuses too, and a stale surface says so.
    assert.match(judgeLandReadiness({ ...moved, treeNow: "tree-a", suites: [{ name: "x", latest: null, surfaceNow: null }] })?.reason ?? "", /x has no run of record/);
    assert.match(
      judgeLandReadiness({ ...moved, treeNow: "tree-a", suites: [{ name: "x", latest: { ...GREEN, surfaceDigest: "old" }, surfaceNow: "new" }] })?.reason ?? "",
      /x is stale/,
    );
  });

  it("refuses a path that moved since the verified tree, naming it, and sends it back to verification; a session record alone does not", () => {
    // The run of record was taken after the path appeared, so its digest matches.
    const facts: LandFacts = {
      treeNow: "tree-a",
      suites: [{ name: "unit", latest: GREEN, surfaceNow: "surface-a" }],
      moved: ["assets/logo.png"],
    };
    const refusal = judgeLandReadiness(facts);
    assert.match(refusal?.reason ?? "", /assets\/logo\.png/);
    assert.equal(refusal?.rewindTo, "verify");

    assert.equal(judgeLandReadiness({ ...facts, moved: ["docs/transcripts/session-001.html"] }), null);
  });

  it("lands a tree that differs from the verified one only by the lifecycle lock", () => {
    const moved = stepChangedPaths(["docs/sessions/.lifecycle.lock"], "docs/sessions");
    const facts: LandFacts = { treeNow: "tree-a", suites: [{ name: "unit", latest: GREEN, surfaceNow: "surface-a" }], moved };
    assert.equal(judgeLandReadiness(facts), null);
  });
});

describe("held work", () => {
  const card = (decision?: Record<string, unknown>) => ({
    id: "s7-r1-f0", question: "q", plan: "", concern: "c", reason: "r", where: [], ...(decision ? { decision } : {}),
  });
  const left = (decision?: Record<string, unknown>) => ({ number: 7, status: "complete", cards: [card(decision)] });
  const sent = { choice: "insert", by: "Pat", at: "2026-12-24", session: 8 };
  const states = (...rows: Record<string, unknown>[]) => openCards(rows).map((item) => item.state);

  it("is held while a card is undecided, and not once a person approved it", () => {
    assert.deepEqual(states(left()), ["undecided"]);
    assert.match(heldBy([left()]) ?? "", /^1 card of session 7 waits for a person's decision$/);
    assert.equal(heldBy([left({ choice: "approve", by: "Pat", at: "2026-12-24" })]), null);
    assert.equal(heldBy([{ number: 7, status: "complete" }]), null);
  });

  it("follows the session a card was sent to: waiting until it passes, and back to the person where it closed without passing", () => {
    const to = (row: Record<string, unknown>) => states(left(sent), { number: 8, ...row });
    assert.deepEqual(to({ status: "not-started" }), ["waiting"]);
    assert.deepEqual(to({ status: "in-progress", verificationVerdict: null }), ["waiting"]);
    // Reviewed is not closed: its tests are still to run. Only its own land counts it as passed.
    const reviewed = [left(sent), { number: 8, status: "in-progress", verificationVerdict: "VERIFIED" }];
    assert.deepEqual(states(...reviewed), ["waiting"]);
    assert.equal(heldBy(reviewed, 8), null);
    assert.notEqual(heldBy([left(sent), { number: 8, status: "in-progress", verificationVerdict: "LEFT_TO_A_PERSON" }], 8), null);
    for (const passed of ["VERIFIED", "REVIEWED_BY_PERSON"]) {
      assert.deepEqual(to({ status: "complete", verificationVerdict: passed }), []);
    }
    assert.deepEqual(to({ status: "complete", verificationVerdict: "LEFT_TO_A_PERSON" }), ["undecided"]);
    assert.deepEqual(to({ status: "cancelled" }), []);
    assert.deepEqual(to({ status: "complete", verificationVerdict: "ISSUES_FOUND" }), ["undecided"]);
    assert.deepEqual(to({ status: "complete", verificationVerdict: null, noChange: true }), ["undecided"]);
  });
});
