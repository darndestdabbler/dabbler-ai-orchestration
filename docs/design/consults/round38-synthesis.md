# Round 38: the last design points, and the order to build in

Asked by the operator on 2026-12-23. Advisors: Astra (`gpt-6.3-astra`)
and Carbon (`gemini-4-carbon`), both over the direct API, same brief
(`round38-brief.md`). Nothing is planned by this file. The
recommendation and the build order are in
`../rules-in-plain-language.md`, under "Changes after round 38".

## The six points

- **P1.** Retire the Mechanic: off by default, code left, instructions
  and interface removed.
- **P2.** An inserted session can be started on a more capable model.
- **P3.** Effort level and context size as choices beside each model.
- **P4.** The plan may change while a session runs, approved by a card.
- **P5.** A third panel, "Human Input Needed".
- **P6.** Feedback while long tests run, without batching.

## Where the advisors agree

- **P1:** retire it, and do not leave a hidden switch for good.
- **P2:** the person chooses the model with the ordinary selector. The
  framework suggests nothing.
- **P3:** the author's effort is recorded today and never passed to the
  engine, which makes the record misleading. Fix that first. An
  unsupported level is dropped with a visible note, never a refusal.
- **P4:** a marker in the shell is not proof that a person approved.
  Approval has to come through an interface the author cannot operate.
- **P4:** not limiting changes to unfinished work is right, because
  prose cannot be divided that way.
- **P5:** one panel, the router produces the list. Decisions and blocked
  work must not share one tick box: ticking "no funds" means nothing.
- **P5:** an unticked box must not be read as a choice. Each decision is
  undecided until the person chooses.
- **P6:** no batching. Announce the suite, show elapsed time against the
  usual time.
- **Order:** build the replacement for the push and close path beside
  the old one, and remove the old one only when the new one works. A
  session finishes under the version it started with.

## Where they split

| Question | Astra | Carbon |
|---|---|---|
| Retiring the Mechanic | Two stages: disable now, delete after one release | Delete everything at once |
| Effort for the reviewers | Yes, all three roles | No; keep reviewer effort fixed high |
| Plan changes mid-session | Keep, with version-specific approval | Cut; cancel and restart, or wait for the next session |
| "No output for N minutes" | Keep, and use it for author instructions too | Cut; the running clock is enough |
| What to build first | Mechanic off and visibility, then measure | Delete step checks first |
| Where to stop and measure | After the first release (3 sessions in) | After the core cut (6 sessions in) |

## Where they say the operator is wrong

- Both: the shell marker.
- Astra: approving the last card does not by itself make a change fit
  to push; every other condition must still hold.
- Carbon: plan edits mid-session should not exist at all.
- Carbon: half-retiring the Mechanic leaves code every later change
  must step round.

## Checked

- Carbon wrote that the Mechanic "quietly fixed at most 7 stops (29
  minus 22)". That subtracts two different things. The record has 24
  Mechanic calls and 22 hand-backs before a wait, so at most 2 calls
  cleared a stop without a person.
- Astra is right that 22 of 29 is not a success rate. The calls that
  did clear a stop should be read before it is switched off.
- Carbon's thresholds for undoing a change (25% and 15%) are its own
  suggestions and rest on no measurement.

## Questions both raised that the design had not answered

Where held work lives; who pushes it later; what happens when the final
test run fails after the rounds are used up; whether several deferred
items make one inserted session or several; what restores the plan when
a proposed change is refused; whether a new session may start while a
decision is still owed. The answers proposed to the operator are in the
rules document.
