# Schema reference

The session artifacts live in `docs/sessions/` in
the consumer project. Two ledgers live outside the set directory: the
verification round ledger under `.dabbler/runs/` (gitignored) and the
router metrics ledger `router-metrics.jsonl`. Two more files are
machine-scoped rather than per-set: the config overlay
`local-overrides.yaml` and the seat catalog lockfile.

Writers emit only the canonical shapes below. Readers are more
tolerant: schema v3 state files, status aliases (`completed`, `done`),
and drifted step statuses normalize on read and are never written back.

## spec.md

Human-reviewed plan, produced by the decomposition session. Layout the
step parser expects: one `# <Title>` heading; a `## Sessions` section;
one `### Session K of N: <title>` heading per session; each session's
steps as a top-level ordered list. Session start seeds those steps into
`activity-log.json`.

## sessions.json (schema v5)

Machine-written by the router only. JSON Schema:
`packages/router/schemas/sessions.schema.json`. v4 set-shaped files are
read once by `session migrate` and never written again.

Top level (required: `schemaVersion`, `sessions`):

| Field | Type | Meaning |
|---|---|---|
| `schemaVersion` | const `5` | v5 collapsed the set level out; v4 files are migrated, never written |
| `sessions` | array | the canonical per-session ledger, ordered by number |
| `nextOrchestrator` | object \| null | recommendation for the next session, written at close |
| `forceClosed` | boolean | set by `session close --force`; preserved across rewrites |

There is no name above the list and no lifecycle state above a session: a
repository has sessions, not sets of them, and a repository is never
"complete".

Each `sessions[]` record (required: `number`, `title`, `status`):

| Field | Type | Meaning |
|---|---|---|
| `number` | integer ≥ 1 | |
| `title` | string | healed from the session plan when the record lacks one |
| `status` | enum | `not-started` / `in-progress` / `complete` / `cancelled` |
| `preCancelStatus` | enum | where a cancelled session came from; a re-cancel never overwrites it |
| `cancelledReason`, `cancelledAt`, `restoredReason` | string | the reversal, on the record it belongs to |
| `type` | enum | `verification` or `remediation`; absent means work |
| `startedAt`, `completedAt` | string \| null | timestamps |
| `orchestrator` | object \| null | see below |
| `verificationVerdict` | string \| null | canonical `VERIFIED` / `ISSUES_FOUND` / `REMEDIATED_AT_CAP` (plus the retired `WAIVED`, still read from historical records); the writer fails closed against an exact allowlist, readers prefix-match leniently |
| `verification` | object | summary stamped when the loop finishes: `rounds`, `verifierModel`, `verifierProvider`, `transport`; carried across later registrations like the verdict |
| `frameworkVersion` | string | the router version that registered this session. Additive: absent on every row written before it existed, and never back-filled — "we do not know" is a fact, and a guess dressed as a record is not |

The `orchestrator` block (required: `engine`; omit-null — missing keys
are valid, `null` values are not):

| Field | Type | Meaning |
|---|---|---|
| `engine` | string | e.g. `claude-code`, `copilot`, `codex`; any name is recorded as given |
| `provider` | string | seat descriptor; the *effective* provider is derived by registry lookup on `model` (`identity.ts`) |
| `model` | string | registry alias or catalog id |
| `effort` | string | |
| `identityProvenance` | enum | `direct` (single-vendor engine) or `asserted` (multi-provider seat) — derived by the writer, never a free choice |
| `seatSessionIds` | array of strings | Copilot seat conversation ids that produced the session (the join key `seat_cost` prices from); accumulates across idempotent re-starts; omitted entirely when not captured |

## activity-log.json

Machine-written, append-only. Shape:

```json
{
  "createdDate": "<ISO timestamp>",
  "totalSessions": 3,
  "entries": [
    {
      "kind": "task-declaration",
      "sessionNumber": 1,
      "dateTime": "<ISO timestamp>",
      "task": "What this session will do.",
      "releasable": false
    },
    { "kind": "decision", "sessionNumber": 1, "...": "..." },
    { "kind": "project-plan", "dateTime": "<ISO timestamp>", "body": "..." }
  ]
}
```

- Every entry names its `kind`. `task-declaration` is written once per
  session by the loop, from the accepted plan and before the work; `decision` by
  `dabbler session decision`; `project-plan` by `dabbler session plan`;
  `amendment` by `dabbler session plan amend` and a held release; `rollback`
  by `dabbler session rollback`, appended after the log went back to the
  commit the session started on, so it is the one trace the undone sessions
  leave (`sessionNumber` the session rolled back to, `through` the last
  session undone, `reason`, `by`).
- A session row carries `startCommit`, the commit it started on: HEAD when
  the start registered it, after any commit the start made of changes it
  was asked to commit. It is the anchor a rollback returns to, and it rides
  on the row the land commits. Rows written before it existed carry none; a
  rollback reads those through the run record or the framework's own
  commit subjects.
- Decision numbering is derived from this file (`ordinal = decision
  entries + 1`) and `decisions-log.md` is rendered from it, which is why
  it is never rewound: restore `sessions.json` alone when a ledger has to
  be recovered.
- The Work Explorer's task rows are **not** read from here. They are the
  lifecycle's six phases, derived from the records the verbs write:
  *Register* from `startedAt` in `sessions.json`, *Declare* from the
  `task-declaration` entry above, *Work* from a passed
  `preverify-targeted` row in `.dabbler/runs/test-runs.jsonl`, *Verify*
  from the rounds ledger's terminal verdict, *Run of record* from a passed
  `final-full` row after that verdict, and *Close* from the session's
  status. Older logs carry `plan-step` and status entries from the
  seeded-and-logged rows that preceded this; they are history the rows no
  longer read.

## change-log.md

Human-readable, append-only markdown. The verification loop appends one
summary block per session (verdict, verifier provider, rounds); the close
appends its close-out block. Presence of this file is also the
completeness signal for legacy spec-only folders with no state file.

## Rounds ledger — `.dabbler/runs/s<N>/rounds.jsonl`

One JSON object per line, one line per completed verification round.
Written **only** by `dabbler verify`; schema-validated on read
(`packages/router/schemas/rounds.schema.json`). A line that fails parsing or
validation blocks the close — a bad line is evidence of tampering, not
noise to skip. Duplicate round numbers are refused; rounds are
immutable history.

Row fields (required: `round`, `verdict`, `blocking`, `findings`,
`completion_tree`, `recorded_at`; `verifier_model` and
`verifier_provider` are required on every row except the terminal ones):

| Field | Type | Meaning |
|---|---|---|
| `round` | integer ≥ 1 | |
| `phase` | enum | `full`, or `cap-review` for the one round past the cap; `fix-delta` only on rows recorded before every round showed the whole change |
| `verdict` | enum | `VERIFIED` / `ISSUES_FOUND` / `REMEDIATED_AT_CAP`; `WAIVED` on retired waive rows only |
| `blocking` | boolean | any `critical`/`major` finding outstanding |
| `verifier_model`, `verifier_provider` | string | who verified (on an adjudication row: the adjudicator) |
| `orchestrator_provider` | string | the excluded provider |
| `findings` | array | each: `description`, `severity` (`critical`/`major`/`minor`, closed vocabulary), optional `category`, `failureScenario`, `evidencePaths`, `blocking` |
| `cost_usd` | number \| null | **historical only** — dollars are not computed anywhere and no writer emits this key; older ledgers carry it |
| `baseline_tree` | string \| null | tree-SHA before the session's work |
| `completion_tree` | string | worktree tree-SHA at this round |
| `anchor_commit` | string | the framework-authored commit whose tree is `completion_tree`, named by `refs/dabbler/rounds/s<N>/r<R>` from the moment the row was appended, so the baseline survives gc and travels with a push; absent on rows written before rounds were anchored |
| `previous_tree` | string | previous round's tree-SHA; **required for rounds ≥ 2** |
| `recorded_at` | string | timestamp |
| `framework_version` | string | the router version that recorded this round. Additive and absent on rows written before it existed; **snake_case**, because every other key on this row is — the session record spells the same fact `frameworkVersion`, because every key on THAT record is camelCase |
| `transport` | string | `api` or `copilot-cli` |
| `agency` | object | the verifier's read surface for this round — see below |
| `type` | enum | absent on plain rounds; `adjudication` or `remediated_at_cap` — both terminal, so no later round may open. `waive` is retired and readable only |

Raw verifier output is saved beside the ledger as
`round-<N>-verifier-output.md`, byte-identical to the response.

**The `agency` block** — what the round was granted, and what it did with
it. A finding rests on what the verifier looked at, so the record says what
that was:

| Field | Type | Meaning |
|---|---|---|
| `mode` | enum | `tools` — the round had the tree in front of it; `none` — it had only the evidence bundle, and is never reported as equivalent to one that could look. On the seat the tools travel with the request, so a seat round is `tools` whether or not it used them (`operations` then being empty is itself the signal). On the API path the read is an offer rather than a channel, so `tools` means a file was actually delivered |
| `operations_granted` | array | of `list`, `search`, `read`, `write`. The seat holds all three reads; the direct-API path holds `read` alone, and only where the setting below turns it on |
| `read_budget` | integer | how many files this round may open |
| `scope`, `scope_size` | array, integer | what the round was confined to (the list is truncated at 200; `scope_size` is the true count) |
| `reads`, `listings`, `searches` | integer | operations by kind |
| `out_of_scope` | integer | operations not confined to the scope |
| `refused_reads` | integer | of those, the ones the checkout could not deliver — counted for rounds recorded while a session could run in a module's own checkout, and zero otherwise |
| `over_budget` | integer | reads past `read_budget`. On the seat this is reads *performed*, which is all it can be: the CLI executes its own tools. On the API path it is paths *asked for*, because there the budget is enforced and nothing past it is opened |
| `transformed_reads` | integer | reads whose shown lines did not match the bytes on disk |
| `fidelity_measurable` | boolean | present once the round read anything: whether the comparison could be made at all |
| `reason` | string | present on `mode: none` — why the round could not look |
| `operations` | array | each: `kind`, `target`, `in_scope`, optional `fidelity`, `detail`, `refused` (truncated at 200) |
| `writes`, `writes_applied`, `writes_refused` | array, integer, integer | every proposed file write and what the framework did about it — **never** truncated |

**What an API round fills in that only a seat round used to.** With
`verification.settings.api_file_requests` on, a verifier holding no tools may
still ask for a file: it names paths in a `file-request` block in its own
answer, the framework opens the ones the grant allows and sends them back on
**one** further turn, and the answer to that turn is the verdict. Such a round
records `operations_granted: ["read"]`, a `scope`, a `read_budget` and one
`read` operation per path — delivered, or refused with the boundary it met in
`detail`. A delivered read's `fidelity` is always `verbatim`: the process that
opened the file is the process that sent it, so nothing sits in between to
rewrite a line, and `transformed` cannot arise.

**`mode` says what the round saw, not what it was offered.** A round that
asked for nothing, or for nothing the framework could deliver, records
`mode: none` — it saw the evidence bundle and no more, which is precisely
what a blind round sees, and the comparison this surface exists to be
measured by depends on the two not being conflated. `operations_granted`
is where the offer is recorded, and it distinguishes such a round from one
in a repository that never turned the setting on. The setting is **off by
default**, so every round elsewhere records `mode: none` with no granted
operations exactly as before — and a request block sent to a round that was
granted no read is still recorded, refused, and ignored.

**The adjudication row** (`type: "adjudication"`, written by
`dabbler verify adjudicate`, one per session ever) additionally
requires:

| Field | Type | Meaning |
|---|---|---|
| `outcomes` | array | one per disputed finding: `finding_index`, `outcome` (`UPHELD`/`OVERRULED`, fail-closed to UPHELD on any parse ambiguity or reason-less overrule), `reasons` |
| `excluded_providers` | array | the exclusion superset: the orchestrator's provider plus every provider that verified a round |

All disputes overruled → `verdict: "VERIFIED"`, `blocking: false`, and
the close gate passes unchanged. Any upheld → `ISSUES_FOUND`, still
blocked.

**The waive row is RETIRED and is documented only because historical
ledgers carry it.** `type: "waive"` rows require `verdict: "WAIVED"`,
`blocking: false`, an `attestation` and a `waived` block naming
`exhausted_via` and the findings. No writer emits one, `WAIVED` is not in
the writer's verdict vocabulary, and `dabbler verify waive` exists only to
be refused by name — there is no verdict a person can type. A capped
session ends in one of two states the loop decides for itself:
**remediated at the cap** or **unresolved**.

## Disputes ledger — `.dabbler/runs/s<N>/disputes.jsonl`

One row per disputed finding, written **only** by `dabbler verify
dispute`; schema-validated on read
(`packages/router/schemas/disputes.schema.json`). One dispute per finding,
ever — rows are immutable, and a second dispute of the same finding is
refused. The next round's prompt presents the rebuttal beside the
finding exactly once (UPHOLD-or-WITHDRAW); the adjudicator reads it
verbatim.

Row fields (all required):

| Field | Type | Meaning |
|---|---|---|
| `round` | integer ≥ 1 | the recorded round the finding belongs to |
| `finding_index` | integer ≥ 0 | 0-based index into that round's `findings` |
| `filed_after_round` | integer ≥ 1 | latest round at filing time; the first later round presents the rebuttal, after which the dispute is settled by that round's findings |
| `grounds` | string | the rebuttal's argument |
| `evidence_paths` | array, min 1 | repo-relative cites, optionally `path:START-END`; prose-only disputes are refused at the CLI |
| `recorded_at` | string | timestamp |

## Reopen ledger — `.dabbler/runs/s<N>/verification-reopens.jsonl`

One row per operator grant of further verification rounds, written **only**
by `dabbler verify reopen`; schema-validated on read
(`packages/router/schemas/verification-reopen.schema.json`).

The cap terminals are evidence of a spent **budget**, not of a judgment:
`remediated_at_cap` says the last round's blocking findings were each fixed
and the cap left the fix unreviewed, and the cap-clean end says the cap was
reached with nothing outstanding. Neither is anyone's opinion that the work
is right, so an operator may buy the review the budget refused. An
adjudication is the opposite — a third provider's judgment of the disputes
— and no grant reaches it; a cap reached with findings still **disputed**
goes to `dabbler verify adjudicate` rather than to another round of the same
two providers.

| Field | Type | Meaning |
|---|---|---|
| `schema_version` | integer ≥ 1 | |
| `session_number` | integer ≥ 1 | |
| `after_round` | integer ≥ 1 | the round this grant reopens past; terminals at or before it are neutralised and a later one stands again |
| `terminal` | `remediated_at_cap` \| `cap-clean` | what stood when the grant was made |
| `cap` | integer ≥ 2 | the absolute cap the grant sets; must exceed `after_round`, and wins over the configured cap and over `--max-rounds` |
| `reason` | string | why the refused review is worth buying — permanent, read beside the rounds it authorised |
| `by` | string | who was working, from the session record; **never** read as a verdict |
| `tree_at_grant` | string | the worktree snapshot at the grant, when one could be taken |
| `recorded_at` | string | timestamp |
| `framework_version` | string | the router that recorded it |

A grant buys **named rounds, never a mode**: reaching the new cap stops the
session again and needs a new grant. It buys rounds and never a verdict —
`verification_clean` refuses while a grant stands that no round has spent,
so a session cannot close on the strength of the grant itself. One grant per
terminal, ever; a second for the same `after_round` is refused.

`dabbler session plan amend --max-rounds` moves the cap **before** it is
reached and is refused once a terminal row stands, because the terminal is
read ahead of the cap and a raised number there changes nothing.

## Step execution ledger — `.dabbler/runs/s<N>/step-execution.jsonl`

Two rows per step of the session's approved plan — one `opened`, one
`closed` — written **only** by `dabbler verify step`; schema-validated
on read (`packages/router/schemas/step-execution.schema.json`). This file is
what says whether a step is in flight: the last `opened` row with no
`closed` row after it is the open step, and there is never more than one.
A row that fails validation is a refusal, not a skip — a framework that
cannot tell what is open cannot tell whether work escaped a plan.

| Field | Type | Meaning |
|---|---|---|
| `schema_version` | `1` | frozen; any other value is refused, not interpreted |
| `event` | `opened` \| `closed` | there is no third word |
| `recorded_at` | string | timestamp |
| `session_number` | integer ≥ 1 | the row names its own session, so a hook with no arguments can still answer "is a step open?" |
| `step_id` | slug | a `step_id` the session's `approved-plan.json` declares |
| `base_commit` | 40-hex | HEAD when the step opened; both required |
| `envelope` | object | `closed` only: `inside` and `outside` repo-relative paths |
| `deterministic` | array | `closed` only: one row per control and per targeted test run — `kind`, `status` (`pass`/`fail`/`not_applicable`/`unknown`), `required`, `command`, `detail` |

Everything a step is judged by is anchored to `base_commit`: the envelope
comparison and the deterministic pass both diff the working tree against
that commit's tree. `verify step close` therefore refuses outright when
HEAD has moved — a commit landed mid-step, and both measurements would
otherwise be describing someone else's change.

## Packaging ledger — `.dabbler/runs/s<N>/packaging.jsonl`

One row per attempt at step (f), written **only** by
`dabbler packaging`; schema-validated on read
(`packages/router/schemas/packaging.schema.json`). Append-only, and **refusals
append beside publications**: "this session was not allowed to publish"
is a fact about the session, and a ledger holding only the successes
cannot be read as a history of what was released.

| Field | Type | Meaning |
|---|---|---|
| `outcome` | `published` \| `refused` \| `failed` | `refused` means a gate said no and nothing ran; `failed` means a declared command ran and did not succeed |
| `session_number` | integer ≥ 1 | the session that attempted it |
| `releasable` | boolean | whether the session ships, read from `activity-log.json` and the session record: true only for a release session, headed `(release: <version>)`, and false for every ordinary session, for a release a person held (`holdReason` on the declaration), and for the session that never declared — `sessionIsReleasable` fails closed |
| `refusal` | string | required when `outcome` is `refused` |
| `feed` | string | the feed that was substituted into the command that ran, not a caption beside it |
| `secret_name` | string | the **name** of the credential, never its value |
| `tree_digest` | string \| null | the worktree tree the artifacts were built from |
| `post_tree_digest`, `tree_mutated` | string \| null, boolean | present when a declared command changed the repository while it ran |
| `artifacts` | array | what `pack` produced, relative to the run's own output directory; a block with no `push` adds the release tag it made after them |
| `gates` | array | the five close gates as packaging found them: `name`, `passed`, `remediation` |
| `steps` | array | `pack` once then `push` per artifact (none for a block with no `push`): `step`, `command`, `artifact`, `exit_code`, `duration_seconds`, `timed_out`, `output` |
| `recorded_at` | string | timestamp |

**No field here ever holds a credential.** `command` is recorded with the
`{secret}` placeholder still in it, and `output` is scrubbed of the
resolved value before it is written, so the value exists only in the argv
of a process that has already exited. A dry run is never filed: a
rehearsal of the gates is not an attempt.

`pack` writes into `.dabbler/runs/s<N>/package/`, which is emptied
first — so every artifact is one this run built. The worktree is compared
against its own tree id after every command: a build that leaves
intermediates in the repository fails the attempt whatever its exit code
said, and nothing is pushed. The schema enforces the same thing from the
other side — a row cannot be `published` and `tree_mutated` at once.

## Driver ledger — `.dabbler/runs/s<N>/driver/`

The conversation of a *driven* session — the framework running the
lifecycle and calling the engine per step — as files. Four whole-file
artifacts, each replaced atomically and each the **current** answer
(history is the transcripts, `engine-<NN>.log`, one per invocation, and
the lifecycle's own records), plus the schema each is validated against
(`packages/router/schemas/driver-*.schema.json`). A file that fails
validation on read is refused, never skipped: nothing but the framework
writes here, so a bad file is a hand in the record. Every answer the
framework acts on is JSON against one of these; prose the engine writes is
for people and the framework never reads it.

| File | Written by | Schema | What it is |
|---|---|---|---|
| `instruction.json` | the driver | `driver-instruction` | the one thing being asked for now |
| `report.json` | `dabbler session report` | `driver-report` | the engine's answer to a step |
| `plan.json` | `dabbler session report --answer-file` | `driver-work-plan` | the session's ordered steps |
| `dispositions.json` | `dabbler session report --answer-file` | `driver-disposition` | what the engine will do about a round's findings |
| `run.json` | `dabbler session drive` | `driver-run` | where the loop is, and why it stopped |
| `interrupt.json` | `dabbler session interrupt` | — | a request to end the running invocation; consumed by the driver as it is read |
| `engine-<NN>.log` | the driver | — | the engine's output for invocation NN, line by line (stderr prefixed `stderr: `), whether or not it was shown |
| `events.jsonl` | the driver | `driver-event` | every line the framework said, one row each, append-only |

`interrupt.json` is the one file here that is a message rather than a
record: `session interrupt --reason "<text>"` writes it (refused when
nothing is being driven — no run, a completed one, a stopped one), the
driver polls for it while an invocation runs, removes it the moment it is
read, ends the invocation (through the CLI's own interrupt where it has one
— Claude Code's stream-json control message — and a tree kill where it has
none), writes `# interrupted (<reason>)` on the transcript, and re-issues
the same instruction as `kind: interrupt` under a new seq with
`interrupted: <reason>` first among its `reasons` and the answer still
owed. The engine is re-invoked with its own `--continue`, so it keeps
everything up to its last completed step and reads what changed. With
`--stop` the request carries `stop: true` and the driver halts instead of
re-invoking: the invocation ends the same way, `run.json` gets
`stop: {kind: "interrupted", reason}`, the session stays in flight, and
`session drive` re-runs from the phase it reached. A request that arrives
while no invocation is running is not lost either way: a stop halts the
loop at the next boundary, and a plain one travels with the next
instruction as `sent: <text>`, first among its `reasons`. A person
at the keyboard, the extension's Stop and a gate that tripped all go
through this one verb.

The engine log is the same whether `driver.engine_output` (in
`dabbler.yaml`; `--show-engine` overrides for one run) is `stream` or
`quiet`: the mode decides what the terminal shows — Claude Code's
stream-json as thinking / tool / text / result lines with only the `init`
system event, Copilot's own progress lines — never what is recorded.

### `events.jsonl` — the lines the framework said

Append-only, one row per line the driver printed, validated against
`driver-event.schema.json`. The driver's `log` writes to stdout and here
in one call, because a line printed and not recorded — or recorded and not
printed — is a divergence nobody would notice until they went looking for
a line that is in neither place. Stdout is a terminal's scrollback: capped,
held in memory, and gone when the window closes. This is where a framework
line exists, so a session's transcript QUOTES what was said rather than
reconstructing a session's shape from the modification times of files.

| Field | What it is |
|---|---|
| `schema_version` | 1 |
| `sequence` | where this line fell among the lines of this run, counted from the rows already on disk; dense, so a gap SHOWS |
| `event` | the event word exactly as the terminal printed it: `phase`, `step`, `rejected`, `verify`, `tests`, `job-started` |
| `at` | when it was said, as a full ISO instant — the terminal prints only hours, minutes and seconds |
| `session_number` | whose line it is |
| `phase` | the phase the run stood in; absent for a line said before the run had one, which the first lines of a run are |
| `fields` | the line's own `key=value` pairs, as the caller passed them and before they were flattened for printing. Open, because the events are the driver's own vocabulary and a closed list here would be a second copy of it that drifts |

It is the record OF a run and never the run: a row that cannot be written
is dropped and the session goes on, and a row that cannot be READ — the
last one, from a process killed between the newline and the next byte — is
skipped rather than refusing the whole account. That is why `sequence` is
dense: the loss is visible instead of invisible. Nothing gates on it.

All three answers travel through the one engine verb. A step is answered
with the flags (`--step --status --files --notes [--tests]`); a plan or a
disposition is answered with `--answer-file <path>`, a JSON file the engine
writes anywhere *outside* the driver's ledger (`.dabbler/scratch/` is the
suggested place) carrying the substance only — the verb validates it
against the schema the outstanding instruction names, stamps the members
that are the framework's to say (`schema_version`, `session_number`, the
`seq` and `round` answered, `recorded_at`), refuses a stamped member the
engine typed with a different value, and copies it in whole.

**`instruction.json`** (required: `schema_version` `1`, `seq`, `kind`,
`session_number`, `issued_at`): `seq` is monotonic per session and every
answer names the seq it answers; `kind` is `step` \| `rejection` \|
`interrupt` \| `done` and there is no fifth. A `step` carries `step_id`
and `ask`; a `rejection` carries `reasons` (one mechanical reason per
entry) and, when they are a verifier's findings, `round`; an `interrupt`
is the instruction the driver ended re-issued under a new seq — the same
`step_id`, `ask`, `answer_schema` and `answer_command`, with `interrupted:
<reason>` first among its `reasons`. Every
kind but `done` names `answer_schema` (one of the three answer schemas) and
`answer_command` (the `dabbler session …` line that writes the answer —
the engine never writes the ledger directly); `done` may name neither, so
a closed conversation cannot be answered.

**`report.json`** (required: `schema_version`, `seq`, `session_number`,
`step_id`, `status`, `files_changed`, `tests_run`, `notes`,
`reported_at`): `status` is `done` \| `blocked` — there is no word for a
verdict, because the engine has none to give. `files_changed` paths are
repository-relative with forward slashes, no `.`/`..` segments, never
absolute; the verb normalises what an engine types (backslashes, a leading
`./`, blanks, repeats) and the schema refuses what is left. The verb checks
the **shape**; the driver checks the **substance** (the outstanding seq,
the step it asked for, the files the tree actually changed, the step's own
check) and answers with a `rejection` when it disagrees.

**`plan.json`** (required: `schema_version`, `session_number`, `task`,
`steps`, `recorded_at`): the driver declares the session from `task`
before any edit, and nothing else declares one: there is no typed
declaration. An ordinary session is declared not releasable; only a release
session, headed `(release: <version>)`, publishes, and it has no plan. A plan
answered now that names `release` or `hold_release` is refused; an older
plan's `release`, `hold_release` and `releasable` are read as recorded and
ignored. Each step has a unique slug `id`, an
`ask`, the `files` it expects to touch (a report for the step must list
each) and `checks` — at least one, each an `argv` spawned with no shell; a
check is run, never read, and a step with none would be closed on the
engine's word. The reader refuses a duplicate `id`, which the schema cannot.

**`dispositions.json`** (required: `schema_version`, `session_number`,
`seq`, `round`, `dispositions`, `recorded_at`): one entry per blocking
finding, `finding_index` into that round's `findings` and `action` `fix`
\| `reject`. A `reject` must carry `reason` and `evidence_paths`, because
it becomes a dispute and a prose-only dispute is refused — so it is refused
here first. There is no `accept`: the engine fixes or it argues, and the
verifier judges. The reader holds the set against the recorded round, which
is more than the schema can say: a repeated `finding_index`, an index the
round has no finding for, a round the ledger has not recorded, or a
blocking finding left unanswered is refused — an unanswered finding is how
one disappears.

**`run.json`** (required: `schema_version`, `session_number`, `engine`,
`phase`, `seq`, `invocations`, `max_invocations`, `accepted_steps`,
`baseline_tree`, `stop`, `started_at`, `updated_at`): the loop's state,
replaced whole after every transition. `phase` is `plan` \| `work` \|
`preverify` \| `verify` \| `dispositions` \| `fix` \| `run-of-record` \|
`land` \| `close` \| `complete`, and a re-run of `session drive` enters
there. The enum also accepts `steps`, which is what `work` was called
before session 140: every run recorded until then carries it, no writer
emits it and every reader takes it, so an older run still opens and is
never rewritten to be readable. A re-run skips the `accepted_steps`,
measures the next report against `baseline_tree` (the tree after the last
accepted step), continues `seq` and counts `invocations` on from where they
were. `invocations` is held
under `max_invocations` (`driver.max_invocations` in `dabbler.yaml`, default
24; `--max-invocations` overrides); reaching it stops the loop and closes
nothing. `stop` is null while the loop runs and after it completed, and
otherwise `{kind, reason, at}` with `kind` one of `budget` \|
`rejected-thrice` \| `blocked` \| `engine` \| `tree` \| `tests` \| `verification` \|
`land` \| `close` \| `interrupted` — the one field written for a person, and a re-run
clears it. `engine` names the adapter — `claude-code`, `copilot` or `codex`
for the built-in command, `command:<program>` for `--engine-argv` — and a
re-run through a different one is refused, because one engine's session
store carries the run. The `codex` adapter is present and is **untested**:
its argv shape was written from the published help and no session has been
driven through it, so it is recorded like any other name and claimed
nowhere.

## Metrics ledger — `router-metrics.jsonl`

Append-only JSONL, one object per routed or verification call, additive
schema, written best-effort (a metrics failure never breaks a paid
call). Location: `AI_ROUTER_METRICS_PATH` env var, else alongside the
loaded `router-config.yaml`, else the package directory; filename from
`metrics.log_filename` (default `router-metrics.jsonl`).

Row fields (from `metrics.record_call`):

| Field | Notes |
|---|---|
| `timestamp` | UTC ISO |
| `session_set`, `session_number` | set name normalized to bare folder name; nullable |
| `call_type` | `route` or `verify` |
| `task_type`, `model`, `provider` | selection facts |
| `requested_model_id`, `served_model_id`, `served_model_mismatch` | mismatch is tri-state: true/false only when both ids are known, else null |
| `effort`, `thinking_on` | per-provider reasoning params |
| `input_tokens`, `output_tokens` | integers. **Tokens are the record; dollars are not computed anywhere**, and reconciliation happens against the vendor's own console |
| `elapsed_seconds`, `escalated`, `stop_reason` | call outcome |
| `transport`, `billed_usage_unavailable`, `transport_session_id` | Copilot rows carry `billed_usage_unavailable: true`; the conversation id is what `dabbler seat-cost` prices them by |
| `verifier_of`, `verdict`, `issue_count` | verification calls only |

`dabbler metrics` prints the report: token totals, per-model /
per-task / per-set volume, and requested-vs-served mismatches.

## Project config — `dabbler.yaml`

Project-root YAML, **tracked**, deep-merged over the packaged
the packaged `router-config.yaml` and under the machine overlay below. It
carries what the repository owns and nothing else:

| Key | Contents |
|---|---|
| `schema_version` | required, currently `1`; a repository written to a later shape is refused with its version named rather than read as unknown keys |
| `testing` | `suites` (each with its own `test_roots`, `test_glob`, `test_name` and `select`), `controls`, and `selection.smoke`, the tests that run where a changed source file has no test named after it |
| `packaging` | step (f) of the lifecycle: `pack` with a `push`, `pack` alone for artifacts handed over from the run's package folder, or `release: tag` for a repository CI publishes from — one of them, never `release: tag` beside a pack. *Whether* a session publishes is not here: only a release session, headed `(release: <version>)`, does |
| `paths` | `sensitive_paths`: which of this repository's paths escalate a run |

Tracked because CI reads these, the next machine reads them, and
`dabbler affected` refuses to run without them — none of which a
gitignored file can serve. Providers, models, roles and transports are
deliberately absent: those are distribution facts, and `AI_ROUTER_CONFIG`
is not the door to them either — a named config is the whole answer and
takes no layer, so pointing it at a hand-written file would fork the
model registry in order to declare `mvn -q test`.

`test_roots` and `test_glob` sit on each suite rather than on the
repository because a repository that is Java and .NET at once has two of
each, and one glob cannot say both `*Test.java` and `*Tests.cs`. A file
is a test if any suite's declaration claims it, and the suite that claims
it is the one handed it to run.

A source file's tests are the tests named after it. `test_name` is the
basename they take, `{name}` standing for the source file's stem —
`{name}Tests.cs`, `{name}Test.java`, `{name}.test.ts` — and `select` is the
command that runs a selection: `{paths}` becomes the selected test files and
`{names}` their names without extension, joined by `select_separator` (a
comma unless it says otherwise) and quoted where a shell would split them.
.NET's form is `dotnet test --filter {names}` with separator `|`; Maven's is
`mvn -q test -Dtest={names} -Dsurefire.failIfNoSpecifiedTests=false`.
`dabbler bootstrap` writes both. A suite with no `select` whose runner has
no subset form may still declare **`runs_whole: true`**. The framework does
not guess a narrowing syntax per ecosystem.

After each step's own checks the framework runs, for every suite that
declares `select`, the tests named after the files the step changed, and a
red run refuses the step. A changed source file with no test named after it
runs `selection.smoke` and is listed for the reviewer. At the end of a
session a suite runs whole, recorded as `final-full`, unless it declares
`select`, does not declare **`whole_at_close: true`**, and its last whole
run in an earlier session took longer than both a minute and 5% of the
median wall-clock time of the last five closed sessions; then it runs the
tests the session's changes select plus every test under a project that
references a changed project, recorded as `final-targeted` with the command
that ran and the tests it selected, and the freshness gate and the land
accept that record over the same tree. A releasing session runs whole every
suite that ran targeted before it packages; a red whole run holds the release
and the session closes with the failure on its record. Hand-written selection
maps are no longer read. The loaded config records the file as
`_project_config_path` (null when there is none).

## Config overlay — `local-overrides.yaml`

Project-root YAML, deep-merged last. **Never committed and never
packaged**: `.gitignore` reserves the name and it is not listed as
package data, so it can state a fact about one machine that would be
wrong for anyone else.

| Rule | Behaviour |
|---|---|
| Partial | carries only the keys it changes; everything else comes from the packaged base |
| Validated | the *merged* result goes through the same schema and semantic checks as any config, so an overlay cannot produce a config the router would have refused |
| Unknown keys | **refused at load**, not ignored — where the schema names its properties, that list is the vocabulary; where it declares an open object, recursion stops |
| Scope | applies only to the packaged default; an explicit `--config` or `AI_ROUTER_CONFIG` path takes neither layer |
| Repository keys | `testing`, `packaging` and `paths` are **refused by name** — they belong in `dabbler.yaml`. Deep merge would otherwise let a gitignored machine file replace a suite command or a packaging feed, and the run of record would attribute to the repository a command it never declared |
| Location | the git toplevel of the working directory, resolved with the same root discovery the evidence and gate paths use |

It is a config *source*, not a precedence tier: it changes what
`transport.profile` says, and `--transport` and `DABBLER_TRANSPORT`
still outrank it. The loaded config records it as
`_local_overrides_path` (null when there is none).

The worked case — a machine with provider API keys and no Copilot seat,
where the packaged default's `profile: copilot-cli` would fail on a
missing `copilot` binary and must not be edited because it is what ships:

```yaml
transport:
  profile: api
```

The feed is *not* a second worked case for this file. A packaged default
cannot name one repository's Azure DevOps feed, but neither can a machine:
the record attributes a publication to the repository, so `packaging`
belongs in `dabbler.yaml` and the overlay is refused it. `secret` names
the credential's environment variable and never holds a value, which is
the only part of publishing that is machine state:

```yaml
# dabbler.yaml
packaging:
  pack:
    argv: ["dotnet", "pack", "-c", "Release", "-o", "{output}"]
  push:
    argv: ["dotnet", "nuget", "push", "{artifact}",
           "--source", "{feed}", "--api-key", "{secret}"]
    feed: https://pkgs.dev.azure.com/<org>/_packaging/<feed>/nuget/v3/index.json
    secret: DABBLER_FEED_PAT
```

Both commands are `argv`, never shell strings, so nothing can re-split
the element the credential lands in; both are spawned with the child
environment allowlist, so the credential is inherited by nothing.

**A `pack` with no `push`** hands its artifacts over from
`.dabbler/runs/s<N>/package/` — an IIS site package, a runnable jar, a SQL
migration script — and pushes nothing. The release is still a tag: the run
makes `v<version>` where `version.json` declares one and `session-<NNN>`
otherwise, pushes it to origin, and records `published` with the artifacts
and the tag.

```yaml
# dabbler.yaml
packaging:
  pack:
    argv: ["dotnet", "publish", "src/Api", "-c", "Release", "-o", "{output}"]
```

Whether a session publishes at all is its heading, never this block: only a
release session, headed `(release: <version>)`, publishes, and it passes its
version to the pack as `{version}`. The block is written by a packaging
session of its own.

**Some repositories do not publish from the session's machine at all**, and
that is a third answer rather than a missing block. This one is the example:
it releases the extension from a tag-driven workflow whose credential lives
in a GitHub environment, so there is no `push` it could honestly declare —
and declaring nothing meant no session here could be releasable, because the
publish phase and the `published_when_releasable` gate both look for a
packaging run that an absent block never produces.

```yaml
# dabbler.yaml
packaging:
  release: tag
```

`release: tag` and a `pack`/`push` pair are **mutually exclusive**: a
repository releases one way, and a block claiming both leaves the record
unable to say which one it describes. The declared release is an annotated
`vsix-v<version>` tag; the packaging run makes it at the commit the session
landed and pushes it where origin has none, or records the one already
there — a release session ships it, and nobody is asked.
`dabbler release` is the same act by hand. The gate is unchanged: it still
asks for a `published` row, and only a tag that actually reached origin
earns one.

**The version a release publishes is stamped by the release itself**, from
`version.json`. Where that file declares an older version than the
session's heading, the release's start writes the new one into it, runs
the command its `stamp` member names, and gives the `## [Unreleased]`
entries of the file its `changelog` member names (`CHANGELOG.md` when it
names none) a `## [<version>] — <date>` heading. It commits all of that as
`Stamp <version>`. Both members are optional, and they live in the version
file rather than in `dabbler.yaml` because they describe how that file is
stamped:

```json
{
  "version": "3.41.0",
  "stamp": ["npm", "run", "stamp:version"],
  "changelog": "tools/dabbler-ai-orchestration/CHANGELOG.md"
}
```

## Seat catalog lockfile — `copilot-catalog.lock`

Seat-scoped, empirically-probed TOML: the load-bearing record of what a
Copilot seat can dispatch, named by
`transports.copilot-cli.lockfile`. The CLI has no `list-models` command
and no first-party provider field, so every value here was earned by a
real billed call. `dabbler copilot` is its only writer —
see `refresh` in the quick start.

A restricted TOML subset: one flat `[meta]` table, then repeated flat
`[[models]]` tables, scalars and flat string arrays only. Keys the
reader does not model survive a rewrite in place, so a newer writer
never silently drops them.

`[meta]`:

| Key | Notes |
|---|---|
| `cli_version` | required; the CLI build these entries were probed on. Provenance, not a gate |
| `cli_version_pin_required` | default **false**. True makes drift a refusal; false makes it a warning |
| `seat_id`, `seat_label` | required / optional seat identity |
| `probed_at` | last refresh timestamp |
| `candidate_universe` | array of ids a refresh may probe — a **maintained list**, not an enumeration, because the CLI cannot enumerate. An id absent here is unprobed, not unavailable, and a refresh refuses to probe one, so a typo cannot buy a premium request |
| `written_by`, `written_at`, `content_digest` | the writer stamp (below) |

`[[models]]`, one per entry:

| Key | Notes |
|---|---|
| `id` | required |
| `provider` | `anthropic` \| `openai` \| `google` \| `microsoft`, inferred from the id prefix (`mai` is `microsoft`). `microsoft` is reached through the Copilot seat only: there is no key for it and no direct endpoint |
| `provider_source` | always `name-prefix-heuristic` — a declared guess, never presented as first-party truth |
| `enablement` | `confirmed` \| `unconfirmed`. Strictly empirical: an invalid model name and a policy-blocked one return the identical CLI error, so nothing is inferred from a name |
| `confirmed_at`, `confirmed_on_cli_version` | provenance of the last successful probe |
| `echoed_model` | the model id the CLI reported serving |
| `probe_premium_requests` | a **one-call sample**, not a price. An integer for premium models and a **fraction** for sub-premium ones (`claude-haiku-4.5` measures `0.33`). Absent means unknown and **never free**. It funds the refresh cost preview and never feeds selection; real spend is measured by `dabbler seat-cost`. v1 lockfiles spell it `premium_request_weight`, which still reads and is written back under the name it was read under |
| `last_probe_error`, `last_probe_at` | the most recent *failed* probe, by its own error class. It annotates rather than replaces the confirmation above it: a transient CLI failure is not a withdrawn model |

Fail-closed rules (`validate_catalog`), which refuse the seat:
provenance on every confirmed entry, and ≥2 distinct confirmed
providers — cross-provider verification has no meaning without them.
Warnings, which do not: CLI version drift (the seat CLI auto-updates on
its own schedule; refusing a working seat for that is what taught two
people to hand-edit the pin) and hand-edited provenance. Every one of
these messages names the exact `refresh` invocation that resolves it.

### The writer stamp

The writer records what wrote the file, when, and a SHA-256 over what it
wrote:

```toml
written_by = "dabbler.copilot 2.0.0"
written_at = "2026-08-19T11:42:07Z"
content_digest = "sha256:…"
```

The digest covers the catalog **as rendered with the digest key itself
elided** — content, not the file's mtime, because the lockfile is
committed and every checkout rewrites mtime. Three states on load:

| State | Meaning |
|---|---|
| `machine-written` | the digest matches; the file is what the writer wrote |
| `hand-edited` | a stamp is present and the contents disagree with it — including a stamp whose `content_digest` line was deleted, since removing the line that would convict is itself the edit |
| `unstamped` | no stamp at all; the file predates the writer |

Detection, not enforcement. The seat still loads; the record says what
happened. This is the rule `.dabbler/runs/` already holds — machine
written, never hand-repaired — made checkable here rather than
aspirational, because a hand-written value is not evidence and this file
carries nothing but evidence.
