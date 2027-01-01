# Round 35: disputes wait on a person, and a proposed tag team

Asked by the operator on 2026-12-20. Advisors: Astra (`gpt-6.3-astra`) and
Carbon (`gemini-4-carbon`), both over the router's API transport, same
brief (`round35-brief.md`). Nothing is planned by this file.

## The evidence

The operator's machine only: 278 sessions in 22 repositories since
2026-11-29. Staff machines are not measured.

- 33 sessions had a dispute. In 23 the reviewer withdrew or the matter
  ended without a judgment, mostly in one extra round.
- 10 went to judgment (7 the Auxiliary Reviewer, 3 the person). All 10
  overruled the Primary Reviewer. None was upheld.
- The person's wait before those ten judgments totals 21 hours 27
  minutes. The call itself takes under a minute.
- All ten were readings of the plan's words, not code defects.
- `no-verdict` stopped a person as often (10): 4 were `fetch failed`, 3 a
  failing lint control, 2 session 420's provider dead end, 1 an evidence
  bundle over its size cap.

## Where the advisors agree, and the recommendation follows them

- **Part 2, automatic judgment: keep.** Fire when the Primary Reviewer
  upholds a dispute, not at the first `reject`, because the reviewer's
  second look already settles two disputes in three. It replaces the
  author's `"judge": true` and the `judgment-requested` stop, so it is a
  removal as much as an addition.
- **Part 3, the role switch: cut for now.** Its trigger, an Auxiliary
  Reviewer upholding, has happened 0 times in 10. Google is reached by API
  only and cannot author. Once the judge has authored, no vendor is left
  that has neither written nor reviewed the session. If an author is ever
  recorded failing to fix an upheld finding, the Mechanic at that failed
  fix is the same help with nothing new to build.
- **Part 1, tracking: no new numbering.** `round R, finding I` is the
  number. What is missing is that a later round cites it when it upholds
  the same finding; the `[UPHELD round R, finding I]` mark already does
  this after a judgment.
- **`no-verdict` deserves the same attention.**

## Where they split

- **A cap on automatic judgments.** Carbon: at most three findings or one
  call a session. Astra: no cap; one judgment a finding, and a person
  samples rulings afterwards. Recommendation: Astra's. A finding is
  already judged once, the round cap already bounds the session, and the
  judgments are already recorded with their reasons.
- **The reviewer's prompt.** Carbon would tell the reviewer that silence
  in the plan permits existing conventions and defaults. Astra did not
  raise it. Recommendation: take it, narrowly worded, because it removes
  the cause of all ten rather than judging them faster.

## Checked against the tree

- Both said "retry `no-verdict`". Only the four `fetch failed` stops are
  ones a retry answers. The three lint failures are the author's to fix
  and should reach it as an instruction rather than stop a person.
- A failed Auxiliary call must fall back to today's stop with its three
  ways on, and so must a machine with no third vendor to call.
