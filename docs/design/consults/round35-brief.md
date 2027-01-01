# Consult: disputes wait on a person, and the operator proposes a tag team

## What Dabbler is

An AI-led session framework. A person writes a section of the session
plan and starts the session. The authoring AI (the Author) declares three
to six steps, does each, and reports; the framework runs checks and
suites, has a model from another vendor (the Primary Reviewer) review the
diff in rounds, commits, pushes and closes. A third vendor's model (the
Auxiliary Reviewer) exists to judge a dispute between the two. The round
cap is 7.

## How a dispute runs today

1. The reviewer raises a blocking finding. The author answers each
   finding `fix` or `reject` (a dispute, with grounds and evidence).
2. The next round the reviewer either withdraws the finding or upholds it.
3. On a `reject` the author may add `"judge": true`. The session then
   STOPS FOR A PERSON (stop `judgment-requested`). The person runs one of:
   `verify adjudicate` (one call to the Auxiliary Reviewer, which judges
   only those findings), `verify judge` (the person rules), or `--decline`.
   The framework never sends a dispute to the Auxiliary Reviewer by
   itself, and no setting permits it in advance.
4. OVERRULED: the finding is settled and later rounds may not raise it.
   UPHELD: the author must fix it and may not dispute it again.
5. A finding is identified as `round R, finding I`. It has no identity
   that survives from one round to the next: whether round 3's finding is
   round 2's is the reviewer's word.
6. Separately there is a Mechanic: at some stops the framework opens a
   fresh-context AI (by default the session's own model and engine) that
   tries a fix; two attempts a session; a failed attempt is undone. It is
   deliberately NOT used at dispute stops today.
7. Engines that can author: Claude Code, Copilot CLI, Codex. Google has no
   engine CLI here (retired); it is reached only as a reviewer, by API.
   A Copilot seat can run several vendors' models.

## What the records say

The operator's own machine only, 278 sessions in 22 repositories since
2026-11-29. The staff's machines (Copilot CLI, Sonnet author, Sol
reviewer, .NET) are NOT measured.

- 33 sessions had a dispute. In 23 the reviewer withdrew or the matter
  ended without a judgment, mostly in one extra round. 7 were disputed in
  two or more rounds; one ran 8 rounds.
- 10 disputes went to judgment (7 Auxiliary Reviewer, 3 the person).
  **All 10 OVERRULED the Primary Reviewer. None was upheld.**
- The person's wait between the stop and the judgment: 1, 2, 3, 45, 67,
  144, 152, 192, 325 and 356 minutes. The Auxiliary Reviewer's call
  itself takes under a minute.
- The disputes judged were readings of the plan, not code defects: for
  example "no fixture sets the field" read as forbidding the field's
  default value in a saved file; "package.json and the page's version"
  where package.json has never carried one.
- Stops recorded for a person in the same period: 10 `judgment-requested`,
  10 `no-verdict` (the reviewer's call failed or returned nothing usable),
  4 blocked steps, 2 tree, 1 cap dispute, 1 tests.

## The operator's proposal

"My staff and I are spending way too long handling disputes and issues."

1. Every issue has a tracking number or label.
2. Every disputed-and-upheld issue (disputed by the Author, upheld by the
   Reviewer) goes at once to the Auxiliary Reviewer, with no person.
3. If the Auxiliary Reviewer upholds it, the roles switch: the Auxiliary
   AI becomes the author in a new chat window (the original author's work
   may need stashing). If it cannot satisfy the Reviewer, the dispute is
   upheld, the stash is restored and the original Author finishes;
   otherwise the Auxiliary AI finishes the session. A tag team.

The operator also says: do not over-engineer, keep sessions as cheap as
possible, and "if there is a better way to handle this, let's do it."

## The question

Is this the right change? Say what you would keep, cut or replace, part
by part (1, 2, 3). In particular:

a. Should the automatic judgment fire when the reviewer upholds a
   dispute, or earlier, at the author's first `reject`?
b. Part 3 fires only when the Auxiliary Reviewer UPHOLDS. That has
   happened 0 times in 10. Is the role switch worth building now, and if a
   second author is wanted, is it the same thing as the Mechanic at that
   stop?
c. What can go wrong with no person in the loop (an author that disputes
   everything, an auxiliary that sides with authors, cost), and what is
   the least that guards against it?
d. Does part 1 need a new identifier, or is `round R, finding I` enough?
e. What would you measure on the staff's machines before building more?

## Rules

- No estimates of calendar time or effort, and no argument from effort.
- The operator's standing rules: remove before adding; a change is planned
  for something that happened, not a candidate found by reasoning; every
  stop needs a way forward; developer abandonment outranks most risks of
  loosening the framework.
- Plain language. Shape: **Verdict** (one sentence); **Part 1**, **Part
  2**, **Part 3** (keep, cut or change, and why); **Risks and the least
  guard**; **What to measure first**; **A better way, if you see one**.
  Under 700 words.
