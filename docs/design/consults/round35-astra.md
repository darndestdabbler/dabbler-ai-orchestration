## Verdict

Keep issue tracking, automate judgment after the Primary Reviewer upholds a dispute, and drop the tag team unless experience shows that the original Author cannot carry out a ruling.

## Part 1 — Keep the tracking, not a new numbering system

`round R, finding I` is enough as a permanent reference **if later rounds refer back to it**.

When the Primary Reviewer upholds a disputed finding, require it to cite the original reference. Carry that reference through judgment and settlement. Give genuinely new findings their own references.

That lets the framework tell which disputes need judgment and which rulings already bind the participants. A new numbering scheme would not solve the harder problem: recognizing the same complaint expressed differently. That still depends on the Reviewer.

## Part 2 — Keep automatic judgment, after the Reviewer upholds

Give the Primary Reviewer one chance to reconsider. In 23 of 33 disputed sessions, the matter ended without judgment, mostly in one extra round. Calling the Auxiliary Reviewer on every first `reject` would give up that opportunity to avoid a call.

A review round also costs money. Measure both routes before concluding which is cheaper.

Replace the Author’s `"judge": true` request and the routine `judgment-requested` stop with automatic adjudication of upheld disputes. Send all eligible findings together, as the existing adjudication command can do. Keep the existing consequences of both rulings.

The recorded waits total **21 hours and 27 minutes**. Removing the need for someone to notice and authorize a call addresses the demonstrated problem directly.

## Part 3 — Cut the role switch

There has not been one Auxiliary Reviewer ruling that required the Author to fix anything, let alone one the Author then failed to implement. Let the original Author fix an upheld finding.

The tag team is not the Mechanic. The Mechanic makes a bounded repair in fresh context and hands back control. The proposal transfers ownership of the session to the judge. It also assumes a reviewer model can run as an author, which is not generally true here.

If Authors demonstrably get stuck implementing rulings, try the existing Mechanic **at the failed repair**, not at the ruling. Keep the ruling binding regardless of who attempts the fix.

## Risks and the least guard

- **An Author disputes everything:** Retain the requirement for grounds and evidence. Allow one judgment per finding, with no appeal by either model.
- **The Auxiliary Reviewer favors Authors:** All seven Auxiliary rulings favored the Author. The three human rulings did too, but on different cases. That is not independent confirmation. Retain the evidence and rulings, and have a person sample them afterward rather than approve them beforehand.
- **Cost and loops:** Batch judgments, retain the round cap, and count calls and spend. At the cap, route unresolved disputes to the existing human decision path rather than silently extending the session.
- **Judgment fails:** Preserve the dispute and offer retry, human ruling or decline. Never treat a failed call as a ruling.

## What to measure first

On staff machines, record by engine, model pairing and repository:

- Disputed sessions, withdrawals, upheld disputes and repeat findings.
- Human waiting time by stop type, including sessions never resumed.
- Cost and duration of the reconsideration round versus adjudication.
- Rulings, subsequent repair failures, and sampled cases where a valid blocker was dismissed.

Separate plan disagreements from code defects. The operator’s results are not a baseline for the staff’s setup.

## A better way, if you see one

Investigate `no-verdict` alongside disputes. It stopped someone just as often as `judgment-requested`. Check whether those calls already retry, why they fail, and whether rerunning unchanged succeeds. If it does and there is no retry today, give the framework one automatic retry before asking a person.

That addresses another observed interruption before introducing a second author for a failure nobody has recorded.
