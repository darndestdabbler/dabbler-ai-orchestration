// The exit codes every verify command answers with, and the one error type
// its refusals are carried on.
//
// They live in their own file because all six seams below `verify/` return
// them and none of the six owns them. A code is not a detail of the loop: an
// orchestrator branches on it, and a refusal that answered 3 where its twin
// answered 2 would be drift the record could not see.

// The table lives with the shared shapes (`contracts/exitCodes.ts`):
// callers outside verify branch on these too, which is what makes them
// contract. Re-exported here so every existing consumer keeps its import;
// the error classes below stay this module's own.
export {
  EXIT_BLOCKING,
  EXIT_CALL_FAILED,
  EXIT_OK,
  EXIT_STATE,
  EXIT_UNAVAILABLE,
  EXIT_USAGE,
} from "../contracts/exitCodes.ts";

export class VerifyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VerifyError";
  }
}

