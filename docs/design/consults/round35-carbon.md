**Verdict**
Automate Auxiliary Reviewer judgment when the Primary Reviewer upholds a dispute, carry each finding's birth `round.index` across rounds, and cut the tag-team role switch completely.

**Part 1**
Change slightly. Today's `round R, finding I` resets every round, so the framework cannot tell mechanically whether round 3's finding is round 2's disputed finding—which is how disputes drag across rounds on the reviewer's word. You still do not need a new numbering system. Give each finding its birth ID (`R2.1`) and require the Primary Reviewer to reuse `R2.1` when upholding it. When an ID that the Author answered with `reject` reappears in the next round, the framework knows deterministically that the dispute was upheld.

**Part 2**
Keep, and remove `"judge": true` along with the `judgment-requested` human stop (remove before adding). Waiting up to six hours for a sub-minute API call invites developer abandonment.

Fire automatic judgment when the Primary Reviewer *upholds* a dispute, not at the Author's first `reject`. In 23 of 33 disputed sessions, the matter resolved without judgment—mostly in one extra round after the reviewer saw the Author's evidence and withdrew. Firing on first `reject` triples Auxiliary calls to skip a step that already settles two-thirds of disputes. Firing on uphold ends multi-round stalemates immediately without paying for premature arbitration.

**Part 3**
Cut. It violates your rule to build only for what has actually happened: the Auxiliary Reviewer upheld 0 of 10 disputes. It also fails mechanically whenever Google is the Auxiliary Reviewer, because Google is API-only here and has no authoring CLI to take over a session.

Even if an upheld finding eventually stumps an Author, stashing a failed attempt so a fresh-context AI can try a fix is already what the Mechanic does. Do not add a second mechanism for the same job. Require the original Author to fix upheld findings; if records ever show Authors failing after an uphold, run the existing Mechanic at that point (switching to another model on the Copilot seat if wanted).

**Risks and the least guard**
With no person in the loop, an Author can `reject` real defects hoping a lenient Auxiliary waves them through (10-for-10 overrules could indicate an Auxiliary biased toward authors), burning tokens and merging bad code.

The least guard is a per-session cap: auto-adjudicate at most three disputed findings (or one Auxiliary call) per session; further disputes stop for a person. Alongside that, log overrule rates by model pair so you notice if an Auxiliary model rubber-stamps everything.

**What to measure first**
Before building further, measure four things on the staff's `.NET` / Copilot / Sonnet / Sol machines:
1. Human stop counts and wait minutes by stop type.
2. How often Sol withdraws versus upholds after Sonnet's first `reject`.
3. Auxiliary overrule versus uphold rates on `.NET` sessions.
4. How often an Author actually fails to fix an upheld finding.

**A better way, if you see one**
Look at the rest of your stop records and what caused the 10 disputes:
- **Eliminate `no-verdict` stops.** You had 10 `no-verdict` stops—tied with `judgment-requested` as your top human interruption. When a reviewer call fails or returns nothing usable, automatically retry once and then fall back to the Auxiliary model before stopping for a person.
- **Fix the Primary Reviewer's prompt.** All 10 overruled findings were hyper-literal misreadings of the plan against repo reality, not code bugs. Add one rule to the reviewer prompt: *silence in the plan permits existing repository conventions and default values; raise a blocking finding only for code defects or direct contradictions of stated plan requirements.* Preventing false findings beats judging them faster.
