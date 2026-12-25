# Round 37: traceability, an approval list at the end, and step-by-step progress

Asked by the operator on 2026-12-23, after reading round 36. Advisors:
Astra (`gpt-6.3-astra`) and Carbon (`gemini-4-carbon`), both over the
direct API, same brief (`round37-brief.md`). Nothing is planned by this
file. The recommendation is in `../rules-in-plain-language.md`, under
"Changes after round 37".

## The three proposals

- **A.** Everything the AI does serves an approved requirement or issue,
  and every requirement or issue is explicitly handled.
- **B.** Disputed work is surfaced at the end of a session as a list a
  person approves item by item. An unapproved item gets a session
  inserted next in the plan.
- **C.** Keep the framework handing the author one step at a time,
  because that is what keeps the Work Explorer current.

## Where the advisors agree

- **A:** the tracker, not the framework, owns "every requirement is
  handled". The framework sees one session at a time.
- **A:** delete the instruction that work beyond the plan is always a
  minor note. The reviewer must be able to challenge substantial work
  that serves no stated objective.
- **B:** yes for decisions only a person can make. No for defects, which
  are still fixed before the session finishes.
- **B:** the list holds only what is left after the author has fixed
  what it accepts. Settled arguments never appear on it.
- **B:** do not push disputed work to a shared branch before a person
  has decided. A release hold protects the people who receive releases,
  not colleagues who pull.
- **B:** the Primary Reviewer writes the plain question and the author's
  reply sits beside it. No separate summarising call.
- **B:** silence must not start work.
- **Stuck or working:** show the current step, the time of the last
  observed activity, and who owes the next move.

## Where they split

| Question | Astra | Carbon |
|---|---|---|
| Traceability | A project setting, off by default; the framework checks references and reports to the tracker | A writing convention; an optional `Refs:` line copied into the record and the commit message |
| Disputes about what the plan meant | The third vendor settles them; a person decides only whether to change the plan | A person settles them on the list |
| The round cap | Seven, and stop | Three; defects stop, plan disputes go to the list |
| Holding disputed work | Neither commit nor push | Commit locally, hold the push |
| An undecided item | Waits; explicit approve, keep the plan, or defer | Waits, and no next session may start until the list is cleared |
| Step hand-off | Keep it, with nothing refused | Delete it; the author keeps its own checklist |
| A silent author | Flag it | Flag it, then stop the command, retry once and stop the session |

## Where they say the operator is wrong

- Both: an unticked box usually means "not looked at yet". It should
  not schedule work.
- Both: a release hold is not enough protection on a shared branch.
- Carbon: stepping does not keep an author on the plan. Authors build
  past the plan under today's stepping.
- Carbon: broken code does not belong on an approval list.

## Checked

- Carbon's "roughly nine sessions in ten would have an empty list" is
  an estimate. The record gives 33 sessions with a dispute out of 309,
  which is about one in nine, and says nothing about how many sessions
  built beyond the plan.
- Carbon's claim that each hand-off "multiplies" stalls is not in the
  record. The record shows the ten longest sessions each had an
  instruction left unanswered, and cannot say why.
