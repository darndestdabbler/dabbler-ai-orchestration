// The critique subtree: `.dabbler/runs/s<N>/critique/<change-id>/`.
//
// The frozen layout, one directory per reviewed change:
//
//   checks.json
//   worker-results.jsonl  dispositions.jsonl  audits.jsonl
//
// Every surface here is machine-only: validate against the frozen schema
// first, then atomic-replace or append. A record that fails validation is
// never partially written and never best-effort skipped -- it is refused
// and a copy is quarantined beside the subtree, so the rejected payload
// survives for diagnosis without ever being mistaken for the record.
//
// It is the same Python module as the round ledger and is split from it
// here because the two answer different readers: the round ledger is read
// by the close gate and the verification loop, and this subtree by the
// code-review loop alone. Nothing is duplicated across the seam -- the
// JSONL primitives, the validators and the atomic write all come from
// `ledger.ts`.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import {
  LedgerError,
  type Row,
  type Validator,
  atomicWriteJsonIndented,
  readJsonl,
  sessionRunDir,
} from "./ledger.ts";
import { platformNewlines } from "./journal.ts";
import { dumps, pythonRepr } from "./pythonJson.ts";
import { loadSchemaFile, schemaFailure } from "./schema/validate.ts";

export const CRITIQUE_DIRNAME = "critique";
export const QUARANTINE_DIRNAME = "quarantine";

export const G0_SUMMARY_FILENAME = "g0-summary.json";
export const CHECKS_FILENAME = "checks.json";
export const WORKER_RESULTS_FILENAME = "worker-results.jsonl";
export const DISPOSITIONS_FILENAME = "dispositions.jsonl";
export const AUDITS_FILENAME = "audits.jsonl";

/**
 * A change-id is a digest, so it is lowercase hex and nothing else.
 *
 * The constraint is a path guard as much as a format one: a value that is
 * not a digest never becomes a directory name.
 */
const CHANGE_ID_RE = /^[0-9a-f]{7,64}$/;

function requireChangeId(changeId: unknown): string {
  if (typeof changeId !== "string" || !CHANGE_ID_RE.test(changeId)) {
    throw new LedgerError(
      `change-id ${pythonRepr(changeId)} is not a derived digest (7-64 ` +
        "lowercase hex characters). It is computed from the reviewed tree; it " +
        "is never supplied.",
    );
  }
  return changeId;
}

// --- Paths -------------------------------------------------------------------

export function critiqueRoot(repoRoot: string, sessionNumber: number): string {
  return join(sessionRunDir(repoRoot, sessionNumber), CRITIQUE_DIRNAME);
}

export function critiqueDir(
  repoRoot: string,
  sessionNumber: number,
  changeId: string,
): string {
  return join(critiqueRoot(repoRoot, sessionNumber), requireChangeId(changeId));
}

export function critiquePath(
  repoRoot: string,
  sessionNumber: number,
  changeId: string,
  filename: string,
): string {
  return join(critiqueDir(repoRoot, sessionNumber, changeId), filename);
}

// --- Validators ---------------------------------------------------------------

function validateAgainst(record: Row, schemaName: string, noun: string): Row {
  const failure = schemaFailure(record, loadSchemaFile(schemaName), `${noun} record`);
  if (failure) throw new LedgerError(failure);
  return record;
}

export function validateCheck(record: Row): Row {
  return validateAgainst(record, "check-ir.schema.json", "check");
}

export function validateWorkerResult(record: Row): Row {
  return validateAgainst(record, "worker-results.schema.json", "worker result");
}

export function validateDisposition(record: Row): Row {
  return validateAgainst(record, "dispositions.schema.json", "disposition");
}

// --- Quarantine ---------------------------------------------------------------

/**
 * Beside the per-change subtree, never inside it: the frozen layout lists
 * seven files and a rejected payload is none of them.
 */
export function quarantineDir(repoRoot: string, sessionNumber: number): string {
  return join(critiqueRoot(repoRoot, sessionNumber), QUARANTINE_DIRNAME);
}

/** `20260828T141522123456Z` -- the UTC stamp a quarantined file is named by. */
function quarantineStamp(now: Date): string {
  const pad = (value: number, width = 2): string => String(value).padStart(width, "0");
  return (
    `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}` +
    `T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}` +
    // Python's `%f` is microseconds; JavaScript's clock stops at
    // milliseconds, so the last three places are zeros rather than noise.
    `${pad(now.getUTCMilliseconds(), 3)}000Z`
  );
}

function quarantine(
  repoRoot: string,
  sessionNumber: number,
  noun: string,
  record: unknown,
  reason: string,
): string | null {
  const directory = quarantineDir(repoRoot, sessionNumber);
  const slug =
    noun.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "record";
  const path = join(directory, `${slug}-${quarantineStamp(new Date())}.json`);
  try {
    mkdirSync(directory, { recursive: true });
    const payload = { kind: noun, reason, record };
    writeFileSync(path, platformNewlines(dumps(payload, { indent: 2 }) + "\n"), {
      encoding: "utf8",
    });
  } catch {
    return null;
  }
  return path;
}

/**
 * Validate before anything is written.
 *
 * On failure the record is refused *and* preserved: a rejected payload that
 * is silently dropped leaves an operator with a refusal message and no way
 * to see what was rejected, which is how a bad writer gets blamed on a bad
 * reader.
 */
function validatedOrQuarantined(
  repoRoot: string,
  sessionNumber: number,
  record: Row,
  validate: Validator,
  noun: string,
): Row {
  try {
    return validate(record);
  } catch (error) {
    if (!(error instanceof LedgerError)) throw error;
    const path = quarantine(repoRoot, sessionNumber, noun, record, error.message);
    const where = path ? ` A copy is quarantined at ${path}.` : "";
    throw new LedgerError(
      `${error.message} Nothing was written to the run directory.${where}`,
    );
  }
}

// --- Whole-file reads ---------------------------------------------------------

function readJson(
  path: string,
  validate: (record: unknown) => unknown,
  noun: string,
): unknown {
  if (!existsSync(path)) return null;
  let record: unknown;
  try {
    record = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new LedgerError(`${path} is not valid JSON: ${error.message}`);
    }
    throw new LedgerError(
      `${path} is unreadable: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (typeof record !== "object" || record === null) {
    throw new LedgerError(`${path} does not hold a ${noun} record`);
  }
  return validate(record);
}

// --- checks.json --------------------------------------------------------------

export function checksPath(
  repoRoot: string,
  sessionNumber: number,
  changeId: string,
): string {
  return critiquePath(repoRoot, sessionNumber, changeId, CHECKS_FILENAME);
}

export function readChecks(
  repoRoot: string,
  sessionNumber: number,
  changeId: string,
): Row[] {
  const records = readJson(
    checksPath(repoRoot, sessionNumber, changeId),
    (value) => {
      if (!Array.isArray(value)) {
        throw new LedgerError("checks.json does not hold a list of checks");
      }
      for (const record of value) validateCheck(record as Row);
      return value;
    },
    "checks",
  ) as Row[] | null;
  return records ?? [];
}

export function writeChecks(
  repoRoot: string,
  sessionNumber: number,
  changeId: string,
  records: readonly Row[],
): string {
  for (const record of records) {
    validatedOrQuarantined(repoRoot, sessionNumber, record, validateCheck, "check");
  }
  return atomicWriteJsonIndented(checksPath(repoRoot, sessionNumber, changeId), [
    ...records,
  ]);
}

// --- worker-results.jsonl and dispositions.jsonl ------------------------------

export function workerResultsPath(
  repoRoot: string,
  sessionNumber: number,
  changeId: string,
): string {
  return critiquePath(repoRoot, sessionNumber, changeId, WORKER_RESULTS_FILENAME);
}

export function dispositionsPath(
  repoRoot: string,
  sessionNumber: number,
  changeId: string,
): string {
  return critiquePath(repoRoot, sessionNumber, changeId, DISPOSITIONS_FILENAME);
}

export function auditsPath(
  repoRoot: string,
  sessionNumber: number,
  changeId: string,
): string {
  return critiquePath(repoRoot, sessionNumber, changeId, AUDITS_FILENAME);
}

function appendValidated(
  repoRoot: string,
  sessionNumber: number,
  record: Row,
  validate: Validator,
  noun: string,
  pathFor: (repoRoot: string, sessionNumber: number, changeId: string) => string,
  precheck?: (record: Row) => void,
): Row {
  validatedOrQuarantined(repoRoot, sessionNumber, record, validate, noun);
  if (precheck) precheck(record);
  const path = pathFor(repoRoot, sessionNumber, String(record["change_id"]));
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, platformNewlines(dumps(record) + "\n"), {
    encoding: "utf8",
    flag: "a",
  });
  return record;
}

export function readWorkerResults(
  repoRoot: string,
  sessionNumber: number,
  changeId: string,
): Row[] {
  return readJsonl(
    workerResultsPath(repoRoot, sessionNumber, changeId),
    validateWorkerResult,
  );
}

/**
 * One result per check per attempt.
 *
 * A second row for a check already decided in this attempt is not an
 * append, it is a supersession -- and a superseded `blocked` is exactly how
 * "we ran it again with more context" turns into a pass. A remediation
 * records a new attempt.
 */
export function appendWorkerResult(
  repoRoot: string,
  sessionNumber: number,
  record: Row,
): Row {
  const oneResultPerAttempt = (row: Row): void => {
    for (const prior of readWorkerResults(
      repoRoot,
      sessionNumber,
      String(row["change_id"]),
    )) {
      if (
        prior["check_id"] === row["check_id"] &&
        prior["attempt"] === row["attempt"]
      ) {
        throw new LedgerError(
          `check ${String(prior["check_id"])} already has a ` +
            `${pythonRepr(prior["result"])} result for attempt ` +
            `${String(prior["attempt"])}; worker results are append-only and ` +
            "a recorded result is never superseded within an attempt.",
        );
      }
    }
  };
  return appendValidated(
    repoRoot,
    sessionNumber,
    record,
    validateWorkerResult,
    "worker result",
    workerResultsPath,
    oneResultPerAttempt,
  );
}

export function readDispositions(
  repoRoot: string,
  sessionNumber: number,
  changeId: string,
): Row[] {
  return readJsonl(
    dispositionsPath(repoRoot, sessionNumber, changeId),
    validateDisposition,
  );
}

export function appendDisposition(
  repoRoot: string,
  sessionNumber: number,
  record: Row,
): Row {
  return appendValidated(
    repoRoot,
    sessionNumber,
    record,
    validateDisposition,
    "disposition",
    dispositionsPath,
  );
}
