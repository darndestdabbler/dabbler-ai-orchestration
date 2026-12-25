// The verification protocol's exit codes: what an orchestrator branches on.
//
// A table, not a detail of any loop -- every seam below `verify/` returns
// these, and callers OUTSIDE verify (the driver, bootstrap's guidance)
// branch on them too, which is what makes them contract rather than
// internals. `verify/errors.ts` re-exports the table beside the error
// classes that stay its own.

export const EXIT_OK = 0;
export const EXIT_USAGE = 2;
export const EXIT_STATE = 3;
export const EXIT_BLOCKING = 4;
export const EXIT_CALL_FAILED = 6;
export const EXIT_UNAVAILABLE = 7;
/**
 * The reviewer's account has no funds left. Nothing was asked and nothing
 * was written; the same call answers once the account is funded, so this is
 * a wait for a person and never a failed round.
 */
export const EXIT_FUNDS = 8;
