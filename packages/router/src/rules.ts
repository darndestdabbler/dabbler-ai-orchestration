// The ten rules, as a refusal says them.
//
// `docs/rules.md` is where a person reads them, and it does not travel with
// the package, so the sentences are here too; `scripts/check-rules.ts` fails
// the lint where the two differ. A stop or a refusal that serves none of
// them is an operating problem, and carries no number.

export const RULES = {
  1: "A session starts from a plan section a person wrote, in a folder with no uncommitted work. Code changes happen in a session, and what no session committed has not been reviewed.",
  2: "The reviewer comes from a different AI company than the author, and the reviewer you chose is never swapped for another.",
  3: "Nothing is pushed until the reviewer has explicitly passed the whole change, including whether the work serves the plan.",
  4: "Every serious finding is fixed or rejected with evidence, and a third company's model settles a rejection the reviewer does not accept, without changing the plan.",
  5: "After three rounds, whatever is still open goes on an approval list and the session finishes without stopping.",
  6: "When the review has passed, the test suites that cover what the session changed run once on exactly the files to be committed and must pass, and if anything changes after that, review and tests happen again.",
  7: "The framework commits exactly what was reviewed and tested, and pushes it only when nothing is waiting for a person's approval.",
  8: "Only the framework writes the record of tests, reviews and verdicts, and nobody types a verdict or a test result.",
  9: "Cancelling, rolling back, going past a stop, approving an open item and approving a change to the plan are a person's to do, each with a reason that is recorded.",
  10: "A release is a session of its own, and publishes only reviewed and tested work, after every test suite has passed whole on exactly the files released.",
} as const;

export type RuleNumber = keyof typeof RULES;

/**
 * A refusal with the rule it serves, on the refusal's own last line: a job's
 * log is read back by its last line. Words that already name a rule are
 * passed on as they are, so a refusal quoted by a stop names one rule.
 */
export function underRule(rule: RuleNumber, said: string): string {
  if (/\(rule \d+: /.test(said)) return said;
  const text = said.trimEnd();
  return `${text} (rule ${rule}: ${RULES[rule]})${said.slice(text.length)}`;
}
