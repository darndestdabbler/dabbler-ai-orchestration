# The ten rules

A session is stopped, or an author's answer refused, for one of these ten
reasons of policy and for no other. The message says which: *rule 6*, with
the rule's sentence. How the ten were chosen is in
[rules-in-plain-language.md](design/rules-in-plain-language.md).

1. **Planned.** A session starts from a plan section a person wrote, in a
   folder with no uncommitted work. Code changes happen in a session, and what
   no session committed has not been reviewed.
2. **Independent.** The reviewer comes from a different AI company than the
   author, and the reviewer you chose is never swapped for another.
3. **Reviewed whole.** Nothing is pushed until the reviewer has explicitly
   passed the whole change, including whether the work serves the plan.
4. **Findings answered.** Every serious finding is fixed or rejected with
   evidence, and a third company's model settles a rejection the reviewer
   does not accept, without changing the plan.
5. **Bounded.** After three rounds, whatever is still open goes on an
   approval list and the session finishes without stopping.
6. **Tested once.** When the review has passed, the test suites that cover
   what the session changed run once on exactly the files to be committed and
   must pass, and if anything changes after that, review and tests happen
   again.
7. **The framework commits.** The framework commits exactly what was reviewed
   and tested, and pushes it only when nothing is waiting for a person's
   approval.
8. **The framework writes the record.** Only the framework writes the record
   of tests, reviews and verdicts, and nobody types a verdict or a test
   result.
9. **A person's powers stay a person's.** Cancelling, rolling back, going
   past a stop, approving an open item and approving a change to the plan are
   a person's to do, each with a reason that is recorded.
10. **Releases.** A release is a session of its own, and publishes only
    reviewed and tested work, after every test suite has passed whole on
    exactly the files released.

**What carries no number.** A call that failed, another session or process
holding the folder, a tool, key or setting that does not work, an answer
that is missing or cannot be read: these are operating problems. The message
says what is wrong and the way on. They are listed in
`packages/router/scripts/operating-problems.json`, each at its own place in
the code.

## The five warnings

A warning is one line shown to the reviewer above the change. It refuses
nothing, and the author is not asked to answer it. It matters only if the
reviewer makes a finding of it.

1. Test files were changed or deleted, or the test settings changed.
2. Code files changed that no test is named after.
3. The plan was changed during the session.
4. What the project builds for was changed: its framework, language or
   platform version.
5. The project depends on a neighbouring source folder, not a published
   package.

## Adding a rule

Ten rules and five warnings are the cap. A new one needs all three of these,
and a person approves it:

- **Something that happened.** The session or the project, and what went
  wrong. Something that might happen is not enough.
- **Why nothing here covers it.** No existing rule does, and a reviewer
  reading the change would not catch it.
- **What makes room.** The rule or warning it replaces, or an exception
  below.

The lint holds the count: a stop or a refusal with no rule number fails it,
and so does a number this file does not have.

## Exceptions

A rule or a warning past the cap, each with its date, its reason and who
approved it.

None.
