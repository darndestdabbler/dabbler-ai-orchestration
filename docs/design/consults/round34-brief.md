# Round 34 brief: a Blazor rebuild is already under way; continue it, or change path?

Asked by the operator on 2026-12-15. This follows round 33, which
recommended removing Telerik in place on .NET Framework MVC 5. That
recommendation was made without two facts the staff have now supplied.
Please answer from the facts below and say where a fact you need is
missing.

**Do not argue from effort or time estimates.** AI estimates of
development time have been wrong by large factors on this operator's
work. Rank the paths by what a developer lives with day to day, by what
can go wrong, and by what is mechanical against what needs judgment.

## The operator's goal

Staff must move several ASP.NET MVC 5 applications that use Telerik
(Kendo UI 2021.3) off Telerik, with the least friction for the
developers. Work is done by AI coding sessions (an authoring model and a
cross-provider reviewer). The operator wants step-by-step guides so that
cheap models can do most of the work. The operator will not buy a UI
framework. The target may be MVC or Blazor, whichever is easier.

## New fact 1: a Blazor rebuild of the first application already exists

It is in progress, at its 24th AI session, not finished.

- .NET 9. Projects: Web (Blazor, interactive server), Api (ASP.NET Core
  controllers), Data (EF Core 9), Contracts (DTOs), Components (shared
  wrappers over MudBlazor 9.14). QuestPDF for generated PDFs. Tests:
  bUnit, NUnit, Playwright.
- 31 API controllers exist; the original has 64 MVC controllers.
- 24 uses of a shared grid component (a wrapper over `MudDataGrid`) in 22
  pages; the original has about 112 view files with a grid and 393 views
  with script blocks.
- No Telerik, no Kendo script, no `System.Web`, no session state.
- Sign-in works: ASP.NET Core Identity over the legacy user tables, with
  existing password hashes accepted. The Web application issues the
  cookie; the API checks the password. Both hosts share data-protection
  keys, and a handler forwards the cookie from the Blazor circuit to the
  API.

Weak points the staff's own review found in the rebuild:

- **Authorization is not uniform on the API.** One page requires the
  Admin role while its API controller carries no `[Authorize]`.
- **Grid sorting and filtering do not reach the server on business
  pages.** The shared grid passes MudBlazor's grid state, but one page
  passes paging only and another returns the fetched list unchanged.
- **Inline row editing is not reproduced.** The shared grid has in-cell
  editing, enabled only in a gallery page that saves nothing; business
  pages use edit dialogs.
- **No detail rows or nested grids yet.**
- **Reports are not replaced** (see fact 3).

## New fact 2: how tightly the original is tied to Telerik

- 49 of 64 controllers use `[DataSourceRequest]` / `ToDataSourceResult`:
  about 270 endpoints.
- Inline script in views: 852 `.data("kendo...")` widget lookups in 155
  views, and 62 `kendo.` calls in 20 views. Standalone scripts add 18.
- Grids: no grouping anywhere. Inline row editing at 8 sites in 5 views,
  in-cell editing at 1, popup editing in others. Detail-row templates at
  5 sites.
- About 2,800 `Html.Kendo()` call sites, of which about 2,310 are simple
  inputs configured only with HTML attributes (round 33's inventory).

## New fact 3: reports are local RDLC, not a report server

The operator had said "SSRS"; the source shows otherwise.

- 48 `.rdlc` report definitions, rendered in the web process with
  `ProcessingMode.Local` by the Web Forms ReportViewer control, hosted in
  one `.aspx` page through the `ReportViewerForMvc4` package.
- No `ServerReport` or report-server URL anywhere in the source.
- 47 admin report pages share one layout: a parameter pane above the
  viewer frame.
- The Blazor rebuild has no report viewer; it generates a few specific
  PDFs with QuestPDF.
- The operator owns a free, data-defined banded report package
  (`Dabbler.Reports`, `.rdf.json` definitions, PDF output, no charts or
  matrix layouts).

## Other facts about the original

- Project targets .NET Framework 4.7.2. Sign-in is ASP.NET Identity 2.2.3
  with OWIN cookies; external providers are commented out.
- `HttpContext.Current`: 16 uses in 5 files. `Session`: 83 references
  (login state, upload and record-access grants, form and payment ids).
  `Html.Action`: none.
- Packages that matter: EntityFramework 6.4.4, Foolproof 0.9.4518
  (conditional validation attributes), iTextSharp 5.5.13.2,
  Select.HtmlToPdf 20.2, NPOI 2.5.2, log4net 2.0.8, Application
  Insights 2.21, Microsoft.AspNet.Web.Optimization, jQuery 3.5.1,
  Bootstrap 4.3.1, jQuery Validation, the ReportViewer packages, and
  Telerik assemblies (`Kendo.Mvc` and a spreadsheet library) referenced
  outside NuGet.

## The paths

- **A. Continue the Blazor rebuild** to the end, and fix its weak points.
- **B. Stop it and remove Telerik in place** on .NET Framework MVC 5
  (round 33's recommendation).
- **C. Stop it and move page by page to ASP.NET Core MVC** on .NET 10,
  each page losing Telerik as it moves.
- Any mix you think is better, for example A for this application and a
  different path for the next ones.

## Questions

1. Which path should the staff take now for this first application, given
   the rebuild exists and given how tightly the original is tied to
   Telerik in script and controllers? Does the answer differ for the
   applications not yet started?
2. On the path you choose, what should happen to the 48 RDLC reports and
   the viewer? Name the options you would consider on modern .NET and say
   which facts you are unsure of.
3. If the rebuild continues: which of its weak points must be fixed in
   shared code before more pages are built, and how (one line each)?
4. If the rebuild continues: what is the best way to turn its finished
   pages into guides a cheap model can follow for the remaining pages,
   and what should a capable model produce once per application before
   the cheap models start?
5. Is the Web + API split worth keeping for these applications, or is it
   a source of friction (two hosts, shared keys, cookie forwarding, a DTO
   and an endpoint for every screen)? Say what you would do.
6. The rebuild targets .NET 9 and the operator's own Blazor packages
   target .NET 10. Does that matter now?
