# Consult: a developer writes design documents outside Dabbler because inside it takes too long

## What Dabbler is

An AI-led session framework. A person writes a section of the session
plan (title, scope, Why, What, Non-goals, Tests, Releasable) and starts
the session. The authoring AI declares three to six steps, does each,
and reports; the framework runs each step's checks and the repository's
suites, has a model from another vendor review the diff, commits, pushes
and closes. One session is one pass: a person who reads the result and
wants changes plans another session. Round 28 decided there is one
Dabbler and no lighter mode for non-code work.

## The complaint

The operator's most enthusiastic staff member is frustrated. He uses the
GitHub Copilot CLI with Claude Sonnet as author and OpenAI's Sol as
reviewer, on .NET MVC applications being modernized. Beyond slow UI
sessions, he finds a design document takes too long in Dabbler and
prefers to write it outside. The operator: "It should be both better and
easier to develop things in dabbler. The developer experience is
absolutely paramount. If developers don't like the framework, they won't
use it."

We do not yet know what, exactly, took too long for him.

## What the records say (the operator's machine, Claude Code with Opus; none is Copilot)

- 57 sessions since 2026-10-16 changed documents only; 544 changed code.
- A document session's framework time (checks, suites, review, commit)
  is a median 2.2 minutes, 6.2 at the 90th percentile; a code session's
  is 5.2 and 15.1. The smallest document session carried 0.6 minutes.
- 95% of document sessions closed in one review round (code: 69%).
  Round-one findings on documents were mostly real consistency catches
  (a design contradicting its own mock-up or the plan). The weakest kind
  was "approval not shown": the reviewer cannot see the conversation in
  which the person approved something.
- 84% of document sessions ran a whole test suite a document cannot
  affect. It cost a median 0.3 minutes here, with fast suites.
- Median wall clock is 17 minutes, but the 90th percentile is 388: 16 of
  57 had one author turn open for 30 minutes to many hours, on steps
  named `operator-approval`, `operator-tryout`, `draft`, `interview` —
  a person reading, answering or approving inside the session.
- The operator writes a blog in Dabbler and it works for him, by a
  different approach: he wrote a lifecycle for a post (five phases, named
  activities, a card per activity saying what it reads, its task, what it
  may change, what it leaves, how it is known done; forms he answers; a
  gate at the end of each). He wrote it after a first post "stood with an
  empty plan ... there was no lifecycle driving the process." Nothing like
  it exists for a design document.
- Known and unfixed for his engine: Dabbler grants Copilot only `dabbler`
  commands, so each file edit may wait on an approval prompt; Copilot's
  subagent tool is not excluded; a .NET suite is slower than the ones
  measured.
- No walk of "a person writes a design document in Dabbler" has been done
  with Copilot, Sonnet, or a .NET repository.

## The question

What makes writing a design document feel slower inside Dabbler than
outside, and what is the smallest change that makes it both better and
easier? Consider at least:

a. the ceremony a person meets before any writing starts (a plan
   section) and after reading the draft (another session to revise);
b. the engine-side causes above, which would slow any session of his;
c. whether a design document needs what the blog has — a written
   lifecycle and activity cards shipped as guidance — or less than that;
d. whether a suite should run when a session changed only documents;
e. what must be learned from him before anything is built.

## Rules

- No estimates of calendar time or effort, and no argument from effort.
- Do not propose a second, lighter Dabbler or a mode; that is decided.
- The operator's standing rule: a change is planned only for something
  that happened, never for a candidate found by reasoning. Separate what
  you would ask or measure first from what you would build.
- Plain language. Shape: **Most likely causes, in order** (with what
  would confirm each); **What to ask him** (five questions at most);
  **What to change now** (only what the evidence above already
  supports); **What to hold until he answers**; **What not to build**.
  Under 800 words.
