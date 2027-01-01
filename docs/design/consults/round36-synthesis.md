# Round 36: 195 rules, and the framework author wants ten

Asked by the operator on 2026-12-23. Advisors: Astra (`gpt-6.3-astra`)
and Carbon (`gemini-4-carbon`), both over the direct API, same brief
(`round36-brief.md`). Nothing is planned by this file.

The recommendation, the ten rules, the ranking of all 39 groups and the
checks made against the advisors' claims are in
`../rules-in-plain-language.md`. The 195 rules are listed one line each
in `../rules-inventory-2026-12-23.md`. This file records only where the
advisors stood.

## Where they agree

- Police the start of a session and the result, and nothing in between.
- Delete step checks, the tests named after changed files, and the
  file-list bookkeeping.
- Review the whole change every round. "Only what changed since last
  time" is what made the empty-reply bug possible.
- An empty, cut-off or unclear reply is no review.
- Delete rules; do not demote them to warnings.
- Any code that refuses work must name one of the ten rules.
- Remove the Mechanic.
- The rules do not explain the long sessions on the measured machine.
  Measure the staff's machines first.

## Where they split

| Question | Astra | Carbon |
|---|---|---|
| Compile and lint before review | Remove; once, with the end tests | Keep, when files changed |
| Round cap | Seven | Three |
| Dispute goes to the third vendor | At the first rejection | After the reviewer's second look |
| Sign-off by a person | Remove | Keep |
| Every session since the last release verified | Remove | Keep |
| Warning types | Three | Five |
| Release after only a version stamp | Run everything | Skip tests, keep the build |
| The author's step list | Housekeeping | A rule |

## Where they say the operator is wrong

- Carbon: turning leftover rules into warnings hands the complexity to a
  reviewer that lost every judged dispute.
- Carbon: "understandable to the framework author" is too low a bar; it
  should be understandable to a developer the first time it stops them.
- Astra: ten minutes is too narrow a test of friction; many small
  interruptions count too.
- Astra: "tests once a session" is too literal; it is once for each
  version offered for commit.
- Both: ten is a management number, not a safety number, and both
  support it.
