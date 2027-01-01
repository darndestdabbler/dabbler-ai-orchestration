**Most likely causes, in order**

1. **Copilot permission prompts and .NET suite runs on every step.** Unlike the operator’s Claude Code setup, Dabbler grants Copilot only `dabbler` commands, leaving file edits to trigger manual approval prompts. Furthermore, 84% of document sessions run full test suites, and legacy .NET MVC suites are far heavier than the operator's measured suites. *Confirmation:* Watching or logging one of his sessions shows him babysitting edit prompts and waiting on .NET builds for markdown changes.
2. **Planning ceremony before thinking, and new-session ceremony to revise.** Design writing is exploratory—you often write to discover the Why, What, and Non-goals. Requiring a full plan upfront forces the hardest design decisions before drafting begins. Then, because one session is one pass, minor prose or design tweaks require planning a fresh session, whereas outside Dabbler he edits inline. *Confirmation:* He says writing the plan felt like doing the work twice, or that revising a draft took multiple sessions.
3. **Unstructured mid-session human waits and false review catches.** Without guidance, the authoring AI invents ad-hoc steps (`interview`, `operator-approval`) where the session sits open while the human reads, followed by a reviewer flagging "approval not shown" because it cannot see chat history. *Confirmation:* His session transcripts show invented interview steps, long pauses mid-session, or reviewer pushback on unrecorded approvals.
4. **Absence of a design-document lifecycle.** Like the operator's first blog post, he faces an empty plan with no framework-driven way to move from legacy .NET discovery to options to final spec. *Confirmation:* He reports staring at a blank plan unsure how to decompose design work into Dabbler steps.

**What to ask him**

1. Walk me through the last design document you tried in Dabbler: at what exact moment did you decide it was faster outside?
2. During that session, how often did Copilot pause to ask permission to edit files or run subagents, and did the .NET test suite run?
3. What felt heavier: writing the session plan before you had a draft, or starting a whole new session to revise the draft after reading it?
4. Did you and Sonnet go back-and-forth inside the session (like an interview or draft review), or did you hand off the plan and wait?
5. When you write a design document outside Dabbler, what is your actual workflow with AI?

**What to change now**

Only changes backed by events and known defects already in the record:

- **Skip repository test suites when the diff touches only non-code/document paths.** 84% of document sessions ran suites a document cannot affect. Keep step checks and cross-vendor review (which caught real consistency bugs and closed 95% of sessions in one round), but skip the suite when no code, build, or test files changed.
- **Fix the known Copilot CLI parity gaps.** Grant Copilot file-edit permissions within the session scope and exclude its subagent tool, matching the intended single-author flow.
- **Stop "approval not shown" review noise.** Update reviewer instructions (or require author steps to record human decisions in the plan/document itself) so the reviewer never asks for proof of unlogged chat approvals.

**What to hold until he answers**

- **Design-document guidance (lifecycle vs. a light template).** Do not write a five-phase, blog-style lifecycle yet. A blog post is a repeatable production pipeline; a design document varies widely by problem. Wait to hear whether he lacked structure (pointing toward lightweight activity cards, e.g., *Context & Codebase Read → Options Form → Draft Spec*) or drowned in structure (pointing toward a tiny plan starter where `Tests` and `Releasable` have sensible defaults for docs).
- **How drafting and revision fit into sessions.** Wait to learn whether his pain is upfront planning or multi-session revision before deciding whether to guide authors to use a short structured form inside one session or keep sessions strictly hands-off.
- **A live reproduction.** Run one real design-document walk using Copilot, Sonnet, Sol, and his .NET repo to measure actual wall-clock friction before designing workflow changes.

**What not to build**

- **A lighter "doc mode" or second Dabbler.** Round 28 settled this, and the records validate keeping the core loop: cross-vendor review caught real contradictions between designs, plans, and mock-ups while closing in one round 95% of the time.
- **Speculative planning shortcuts or UI changes.** Per the standing rule, build nothing for upfront plan ceremony or revision friction until his answers prove they actually happened to him.