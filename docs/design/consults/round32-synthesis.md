# Round 32 synthesis: design documents written outside Dabbler

Asked by the operator on 2026-12-15. Advisors: Astra (`gpt-6.3-astra`) and
Carbon (`gemini-4-carbon`), same brief (`round32-brief.md`).

## What the records say

- 57 document-only sessions since 2026-10-16 on the operator's machine,
  all Claude Code. Framework time: median 2.2 minutes, against 5.2 for a
  code session. 95% closed in one review round, and the findings were
  mostly real contradictions.
- 84% ran a whole suite a document cannot affect. Cheap here (median 0.3
  minutes); unmeasured on a .NET solution.
- 16 of 57 had one author turn open from 30 minutes to many hours, on
  steps where a person reads, answers or approves.
- None is Copilot, Sonnet, or .NET. Nobody but the operator has been
  measured, and what a person spends before a session starts and between
  sessions is in no record.

## Where the advisors agree

- The framework's own time is not the likely cause. The likely causes are
  the ceremony around a document (a plan section before any writing, a new
  session to revise after reading) and the Copilot engine's interruptions.
  They differ only on which comes first.
- Change now what already happened: no suite for a change no suite covers,
  and the Copilot launch.
- Ask him and walk one real design document on his setup before building
  anything about the writing process itself.
- No document mode, and no five-phase lifecycle copied from the blog.

## Where they split

- Carbon would also change the reviewer's instructions now, so it stops
  asking for proof of an approval given in conversation. Astra would hold
  it. It happened (blog 37, tower-of-hanoi 7) but closed as minor in one
  round each time; held for a second report.
- Carbon would exclude Copilot's subagent tool now; Astra would wait for
  it to be seen in his sessions. The staff have seen it, which is the
  report; it rides with the launch change planned from round 31.

## Recommendation

1. Five questions to him, and the run folder of his last document session.
2. A walk: one design document on a .NET MVC repository, Copilot with
   Sonnet, Sol reviewing, done as he would do it.
3. Planned now: the Copilot launch (round 31), and a suite that covers
   none of the changed files does not run.
4. Held for his answers: a worked design-document plan section; guidance
   for drafting and revising inside one session; anything about review.
