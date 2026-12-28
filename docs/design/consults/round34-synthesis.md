# Round 34 synthesis: a Blazor rebuild is already under way; continue it

Asked by the operator on 2026-12-15. Advisors: Astra (`gpt-6.3-astra`) and
Carbon (`gemini-4-carbon`), same brief (`round34-brief.md`), which carries
the staff's source review of the original application against the Blazor
rebuild.

## What changed since round 33

Round 33 recommended removing Telerik in place on MVC 5. It was made
without three facts:

- A Blazor rebuild of the first application exists and is at its 24th
  session, with sign-in over the legacy user tables already working.
- The original is tied to Telerik in behaviour, not only in markup: 852
  widget lookups in the inline script of 155 views, and about 270
  endpoints on Telerik's request and result types.
- The reports are 48 local RDLC definitions rendered inside the web
  process by the Web Forms viewer. There is no report server.

## Agreed by both advisors, and the recommendation

**Continue the Blazor rebuild for the first application, and stop adding
ordinary pages until its shared code is corrected.** Round 33's answer is
withdrawn for this application.

The reason is the inline script. Replacing a Telerik input that no script
touches is mechanical on any path. A view whose script reads and drives
several widgets must be understood on every path; in Blazor that
behaviour ends as typed C# the compiler and component tests check, and in
MVC it ends as script nothing checks. Neither advisor counted the 24
sessions already spent as a reason.

Both advisors also agree on these:

- **Move the rebuild to .NET 10 now.** .NET 9 left support in November
  2026, and a .NET 9 project cannot reference the operator's .NET 10
  packages.
- **Drop the separate API host** unless something other than the Blazor
  application calls it. Interactive Server code already runs on the
  server; the second host adds shared keys, cookie forwarding, a DTO and
  an endpoint per screen, and a second place to enforce authorization,
  which is where the unprotected Admin endpoint came from. Pages call
  in-process services; the services own authorization and data access.
- **Fix in shared code before more pages:**
  - authorization denied by default, enforced in the service, with a
    test that fails when an operation has no policy;
  - one grid query contract that sorts, filters and pages in the
    database, with no page allowed to bypass it;
  - one proven, saving example each of row editing and a detail row,
    before the pages that need them;
  - one report page component.
- **Guides are patterns, not pages.** A few approved reference pages, a
  recipe per legacy idiom pointing at them, and a reviewer checklist. A
  capable model writes one worklist per application: each page, its
  pattern, its roles, the session values it used, and what its script
  does stated as behaviour. A page whose rule is unknown is marked
  blocked, not guessed.
- **Path C (ASP.NET Core MVC page by page) is not the default.** It joins
  the platform move to the script rewrite and gains no typed model.
- **Later applications:** Blazor again where they resemble this one.
  Removal in place stays the choice for an application with little
  Telerik script. Each needs the same counts first.

## Where the advisors differ: the reports

- **Carbon:** convert the banded reports to `Dabbler.Reports`; QuestPDF
  or the community RDLC renderer for what it cannot express.
- **Astra:** keep the report definitions. Keep the old application
  serving only the report pages as a bridge, trial the community RDLC
  renderer on modern .NET, and convert to `Dabbler.Reports` only what
  fits. Do not make rewriting 48 reports a condition of finishing.

**Recommendation: Astra's order.** Trial the community renderer
(`ReportViewerCore.NETCore`) on three or four real reports first, because
if it renders them the 48 definitions move untouched behind one report
page. If it does not, the old application keeps serving the report pages
until each report has a replacement. `Dabbler.Reports` is where reports
go when they are next changed, not a gate.

Unverified, to check before relying on it: the renderer's licence,
whether it supports .NET 10, whether it needs Windows, and whether it
handles these reports' expressions and subreports.

## Facts still needed

- Per RDLC file: charts, matrix layouts, subreports, custom code. A text
  search of the 48 files answers it.
- What users do in the viewer: view and print only, or Excel export,
  drill-down and search.
- Whether anything other than the Blazor application calls the API.
- Whether production is Windows.
- What the Telerik spreadsheet assembly is used for.
- What the 83 session references protected (upload grants, record-access
  grants, payment ids), and where the rebuild enforces each now.
- Whether `Dabbler.Api.Querying` and `Dabbler.Security` in
  dabbler-platform already supply the grid contract and the authorization
  the rebuild needs, once it is on .NET 10.

## Not adopted

Astra's full programme (a twelve-pattern reference set, a seven-part
dossier, a five-stage sequence) is more than the operator's standing rule
against over-engineering allows. Taken from it: the shared fixes above,
the per-application worklist, and the rule that an unknown is recorded as
blocked.
