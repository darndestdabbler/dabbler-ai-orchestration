// `dabbler verify step guard-commit`: what the pre-commit hook `bootstrap`
// installs asks before a commit is made by hand.

import { isWorkPhase, readRun, readWorkPlan } from "../driver.ts";
import { repoRootFor, sessionsDirFor } from "../evidence.ts";
import { LedgerError } from "../ledger.ts";
import { writeErr } from "../output.ts";
import { readRawSessionState } from "../sessionState.ts";
import { inFlightSession } from "../testEvidence.ts";
import { EXIT_BLOCKING, EXIT_OK, EXIT_STATE } from "./errors.ts";
import { underRule } from "../rules.ts";

/**
 * The pre-commit guard: refuse a manual commit while a step is open.
 *
 * The framework commits a step, after its evidence is satisfied. A commit
 * made while a step is open leaves the step with no diff of its own to be
 * judged by, which is why this is a refusal and not advice.
 *
 * Answered from the driver's own record -- the session in progress, its run
 * in the work phase with no stop, and the first step of its plan not yet
 * accepted -- which is the fold the Work Explorer reads, so the two agree on
 * whether a step is open. A stopped run has no open step: Stop Session is one
 * of the two ways on.
 */
export function runStepGuardCommit(cwd = "."): number {
  const repoRoot = repoRootFor(cwd);
  if (repoRoot === null) return EXIT_OK;
  let open: { session: number; stepId: string } | null;
  try {
    open = openDriverStep(repoRoot);
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
    writeErr(`verify step guard-commit: ${error.message}\n`);
    return EXIT_STATE;
  }
  if (open === null) return EXIT_OK;
  writeErr(
    `${underRule(7, `commit refused -- step ${open.stepId} of session ${open.session} is open.`)}\n` +
      "The framework commits the step's work once the step is accepted. Either:\n" +
      "  commit after the step is accepted, or\n" +
      "  Stop Session first, and commit then.\n",
  );
  return EXIT_BLOCKING;
}

function openDriverStep(repoRoot: string): { session: number; stepId: string } | null {
  const session = inFlightSession(readRawSessionState(sessionsDirFor(repoRoot)));
  if (session === null) return null;
  const run = readRun(repoRoot, session);
  if (run === null || run.stop !== null || !isWorkPhase(run.phase)) return null;
  const accepted = run.accepted_steps;
  const step = readWorkPlan(repoRoot, session)?.steps.find((candidate) => !accepted.includes(candidate.id));
  return step === undefined ? null : { session, stepId: step.id };
}
