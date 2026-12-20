# Round 31 synthesis: slow modernization sessions, the authoring model, a free UI framework

Asked by the operator on 2026-12-15. Advisors: Astra (`gpt-6.3-astra`) and
Carbon (`gemini-4-carbon`), both over the router's API transport, same
brief (`round31-brief.md`). Neither was allowed to argue from effort.

## What the records say

- 706 authored sessions on the operator's machine since 2026-10-01. Median
  wall clock 11 to 24 minutes every week; the framework's own share 3 to 7
  minutes. No slowdown by release.
- The many-hour sessions are single author turns left open: 42 turns over
  two hours are 322 of 524 authoring hours.
- None of the 706 is Copilot with Sonnet. The staff's combination is
  unmeasured here.
- Suite runs per session rose from a median of 1 to 4 between late October
  and early December. Cheap here; not cheap on a slow .NET build.
- Copilot is launched with `--allow-tool shell(dabbler:*)` and nothing
  else (`packages/router/src/engines.ts`). No guide page says a Copilot
  author asks a person before each edit or build.
- Dabbler does not exclude Copilot's `task` tool, which is what starts a
  subagent.

## Where the advisors agree

1. Look first at permission prompts nobody saw, then subagents, then
   repeated suites. Change the Copilot launch before changing models.
2. Do not blame Sonnet without a test. The harness is as likely as the
   model. Compare authors on the same real screens with Sol held fixed.
3. Build on dabbler-platform. What is missing is a Telerik-to-Dabbler
   mapping guide written for the AI, from an inventory of the controls the
   applications really use, with named free packages for the gaps.
4. No universal configuration-driven page renderer. Stay on MudBlazor; do
   not revive AppDef whole. Configuration for security, reports and
   approval states; code for layout, validation and events.

## Where they split

- **Form layout and navigation as configuration.** Astra would allow
  limited runtime configuration where an administrator needs it, and
  generate readable Razor from definitions. Carbon would keep both in
  code. Recommendation: Astra's generation half (the CRUD slice tool
  already does it), Carbon's refusal of a runtime renderer.
- **MAI as author.** Carbon doubts Microsoft's models are independent
  enough of OpenAI's to be reviewed by Sol. That is an inference neither
  advisor could support; treat it as a reason to try Argon first, not as a
  finding.
- **This week's change.** Astra: an activity monitor. Carbon: exclude
  `task` and grant edits and `dotnet` at launch. Recommendation: Carbon's,
  because it removes the cause rather than showing it; Astra's caution
  that `COPILOT_ALLOW_ALL` must not become the default stands.

## Recommendation

1. Ask the staff for three facts before anything is built: the Copilot CLI
   version, whether `COPILOT_ALLOW_ALL` or an allow list is set, and the
   run folder (`.dabbler/runs/s<N>/driver/events.jsonl`) of two slow
   sessions.
2. Plan one session: a Copilot authoring launch that excludes `task` and
   grants file edits and the repository's declared build and test
   commands; a guide line saying what a Copilot author asks for.
3. Keep Sonnet 5.5 pinned; try `gemini-4-argon` as author on two real
   screens with Sol reviewing. Try `mai-code-2` after.
4. Use dabbler-platform for the modernization, led by a mapping guide.
5. No new renderer. Add to the platform only what two migrated
   applications both needed: likely Excel export, a scheduler choice, and
   an approvals module with states as data and actions in code.
