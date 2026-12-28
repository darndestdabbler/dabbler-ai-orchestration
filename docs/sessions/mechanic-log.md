# Mechanic log

One entry per intervention, written by the Mechanic -- a fresh AI instance a
person opens with `dabbler consult --mechanic` when a session is stuck -- in
the same change as its fix. The file is tracked, so the Primary Reviewer reads
the entry beside the fix in the session's diff and judges "minimum" against
what actually changed. A fix made after the land is taken by the framework
only with an entry here, and the entry's heading is the reason it records.

The list is also the defect report: each entry is a wall a person met, and
enough entries on one wall earn the framework a deterministic fix.

Newest entry last. Each entry has this shape:

```markdown
## Session <N> -- <the stop, in a few words>

- **Stop:** the kind, the code and the reason, as the framework wrote them.
- **Diagnosis:** why the session could not go on.
- **Agreed:** what the person agreed to, and any verb they typed themselves.
- **Files:** every file the fix changed.
- **Why this was the minimum:** what was left alone, and why the author's work
  still stands.
- **Deterministic fix:** what the framework would do so that no Mechanic is
  needed here next time.
```

Where the wall is a rule and no fix within the rules clears it, the entry is
a **request for an exception**, and it carries seven more lines. A person
decides it with `dabbler session waive`, which prints these lines on its card
in the Mechanic's words; the **Deterministic fix** line is the framework
change the exception argues for.

```markdown
- **Stop at:** `<the stop's at, from run.json>` -- the request is of that
  stop only, and a later stop needs its own.
- **Rule in the way:** the rule, in its own words, from the stop.
- **Why it is wrong here:** why this case is not the one the rule is for.
- **What going past it lets through:** what stays unmet, plainly.
- **What was tried within the rules:** each attempt and what happened.
- **Problem for the maintainers:** the framework's behaviour that is wrong,
  in the framework's terms.
- **Fix for the maintainers:** the change to the framework asked for, in the
  framework's terms.
```

The last two lines may be offered to the framework's maintainers by
`dabbler session defect-report`, so they name nothing of this repository: no
path, step, module, project, URL or person. The entry's other lines were
written for this repository's record and stay in it.

<!-- Entries follow. -->

## Session 420 -- the whole extension run failed before the release of 3.44.1

- **Stop:** kind `tests`, no code, at `2026-12-16T09:45:43.606-05:00`: "the
  whole extension run before the release of 3.44.1 failed, and a release
  publishes only what its whole suites pass."
- **Diagnosis:** 190 passing, 3 failing, all three in
  `tools/dabbler-ai-orchestration/src/test/suite/commandFlows.test.ts` and all
  one stale expectation. Session 419 lengthened the Copilot author's launch
  arguments in `packages/router/src/engines.ts` -- `--allow-tool write` and
  `--excluded-tools` naming the subagent tools -- and updated the router's own
  test of them. These three extension tests still expected `-i` straight after
  `shell(dabbler:*)` and the launch sentence at index 5. The launch is as 419
  meant it; the tests were behind it. Both router suites passed.
- **Agreed:** the person agreed to the three assertions being brought up to
  the launch 419 wrote, and to this entry, left uncommitted. They typed no
  verb.
- **Files:** `tools/dabbler-ai-orchestration/src/test/suite/commandFlows.test.ts`,
  `docs/sessions/mechanic-log.md`.
- **Why this was the minimum:** no product code changed, and nothing of 419's
  work or of the 3.44.1 stamp. The three assertions now expect the whole
  argument list before the sentence -- both grants and the exclusion -- where
  they expected its first four and `-i`, so they hold the launch to more than
  they did. The spec file run alone through `node scripts/suite.mjs extension`
  passed, 92 of 92; the whole extension suite has not been run again, and the
  framework's run on `dabbler session next` is the one that counts.
- **Deterministic fix:** a session that changes a router source the extension
  suite reads would have the extension suite in its run of record, so the
  session that makes the change is the one that meets the failure, not the
  release after it. Why 419's close did not run it was not looked into here.
