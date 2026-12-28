### 1. Which path to take now, and whether later applications differ

**For this first application: take Path A (continue the Blazor rebuild, pausing new pages until its shared weak points are fixed).**

New Fact 2 tips the balance decisively against Paths B and C:

* **Mechanical work vs. judgment:** Removing Telerik in place (Path B) or while porting to Core MVC (Path C) forces AI models to untangle 852 `.data("kendo...")` jQuery widget lookups across 155 views and 270 `[DataSourceRequest]` endpoints. Imperative JavaScript reaching into Kendo internals requires bespoke judgment on view after view, with no compiler to tell a cheap model it broke a screen. In Blazor with MudBlazor, grids, forms, and events are strongly typed C#; the compiler and bUnit catch cheap-model mistakes mechanically.
* **What can go wrong:** Path B leaves the team with Web Forms (`.aspx`), `System.Web`, 83 untyped `Session` references, and silent client-side script regressions. Path C combines framework migration (replacing OWIN, EF6, and `Session`) with delicate JavaScript surgery at the same time. Path A has already retired the highest-judgment risks on this application—ASP.NET Core Identity over legacy password hashes, EF Core 9 against the database, and an automated bUnit/Playwright test harness are already working.
* **Day-to-day developer life:** Maintaining one strongly typed C# component model on modern .NET has far less friction than debugging string-ly typed jQuery selectors, legacy bundling, and `.NET Framework 4.7.2` tooling.

**For the applications not yet started: also take Path A (Blazor on .NET 10), minus the separate API host (see Question 5).** Once the shared MudBlazor wrappers, server-grid pipeline, report viewer, and AI guides are hardened on the first application, later applications inherit a proven kit where most page conversion is mechanical.

**Missing facts that could change the answer for later applications:**
* Whether later applications have the same heavy `.data("kendo...")` script coupling, or mostly simple `Html.Kendo()` form inputs (if an app has almost no Kendo JavaScript or grids, Path C becomes viable).
* Whether any application faces high-concurrency public internet traffic or unreliable mobile networks, where Blazor Interactive Server's persistent SignalR circuits break down.

---

### 2. What should happen to the 48 RDLC reports and the viewer

Because all 48 reports use `ProcessingMode.Local` and 47 of them share one layout, replace the `.aspx` viewer host with **one shared Blazor Report Shell component**: a typed parameter bar above an `<iframe src="/reports/...">` (plus a download button) served by a minimal endpoint that streams a rendered PDF.

On modern .NET, there are three realistic options for the engine behind that endpoint:

1. **`Dabbler.Reports` (your `.rdf.json` package):** Have AI sessions translate `.rdlc` XML datasets and bands into `.rdf.json` definitions—a mechanical XML-to-JSON task—and render PDFs. Best day-to-day fit because you own the code and JSON definitions are easy for cheap models to author and verify, *where* the layout is purely banded/tabular.
2. **`ReportViewerCore.NETCore` (MIT-licensed community port of Microsoft's local RDLC engine):** Runs existing `.rdlc` files untouched on modern .NET and renders PDF or Excel (`EXCELOPENXML`) bytes in memory. Best mechanical bridge if reports have complex layouts, because zero report files need redesigning; the risk is relying on an unofficial recompilation of Microsoft's legacy engine (and Windows/`System.Drawing` font dependencies).
3. **QuestPDF (already in the rebuild):** C# fluent layout code. Good as an escape hatch for a few complex documents, poor as the default for 48 reports because spatial layout in C# requires visual judgment rather than mechanical translation.

**Recommended mix:** Build the single Blazor Report Shell once. Convert standard tabular reports mechanically to **`Dabbler.Reports`**, and use **QuestPDF** (or `ReportViewerCore.NETCore` as an interim fallback) only for reports `Dabbler.Reports` cannot express.

**Missing facts needed before locking this in:**
* How many of the 48 `.rdlc` files use **charts, matrix/cross-tab (`Tablix` pivot) layouts, subreports, or drill-through links**?
* Do users require **Excel or Word export** from the report toolbar, or is viewing/printing PDF enough?
* Do production servers run **Windows or Linux** (which affects `ReportViewerCore.NETCore` GDI+ rendering)?

---

### 3. Weak points to fix in shared code before more pages are built

* **Uniform authorization:** Configure an ASP.NET Core `FallbackPolicy` that denies unauthenticated access by default, and add an NUnit reflection test that fails the build if any page or endpoint lacks an explicit `[Authorize]` policy (or `[AllowAnonymous]`) matching the legacy controller.
* **Server-side grid sorting and filtering:** Remove static `Items` binding from the shared `MudDataGrid` wrapper so every business grid must supply a `ServerData` callback backed by one shared `GridState`-to-`IQueryable<T>` EF Core extension that filters, sorts, and pages in SQL.
* **Inline row editing:** Confirm whether business owners accept modal edit dialogs for the original's 8 inline-edit sites (preferable); if not, wire `MudDataGrid` row-edit mode (`CommittedItemChanges`) with save/cancel callbacks once inside the shared grid wrapper before porting those 5 views.
* **Detail rows and nested grids:** Expose MudBlazor's `<ChildRowContent>` as an optional `RenderFragment<TItem>` parameter on the shared grid wrapper and prove it on one master-detail page before porting the 5 legacy sites.
* **Reports:** Build the single shared parameter-pane + PDF `<iframe>` viewer component and convert one end-to-end RDLC report before handing the remaining 47 to cheap models.

---

### 4. Turning finished pages into guides for cheap models, and what a capable model produces once

**How to turn finished pages into cheap-model guides:**
1. **Curate 4–5 "golden reference" pages** after fixing the shared code in Question 3: one standard server-paged grid with dialog CRUD, one form with conditional validation, one master-detail or inline-edit grid, one multi-step workflow replacing `Session`, and one report page.
2. **Write pattern-matching recipes ("If legacy MVC has X, emit Y")** that point directly to those golden files and forbid cheap models from modifying the `Components` project. Each recipe should translate a specific legacy idiom—`[DataSourceRequest]`, `.data("kendoGrid")`, `Foolproof` conditional attributes, `Session["..."]`—into one fixed target pattern.
3. **Pair every recipe with a mechanical reviewer checklist** that the cross-provider reviewer enforces: builds with zero warnings, passes the auth reflection test, uses `ServerData` on grids, and passes a bUnit render/interaction test.

**What a capable model must produce once per application before cheap models start:**
1. **A complete page-by-page migration manifest:** Every legacy controller action mapped to its required roles, `Session` keys read or mutated, non-trivial `.data("kendo...")` JavaScript behaviors, `Foolproof` validation rules, and target Blazor route/service methods.
2. **Data and identity plumbing:** The EF Core `DbContext`, entity mappings, and legacy Identity wiring verified against the application's database.
3. **App-specific shared patterns and golden slices:** The replacement for `Session`-backed access/upload grants (scoped state or short-lived DB tokens), conditional validation pattern (e.g., FluentValidation replacing `Foolproof`), and one golden page per UI archetype in that app.
4. **Automated architecture tests:** NUnit tests asserting that no endpoint lacks auth attributes and no grid service calls `.ToListAsync()` before applying `GridState`.

---

### 5. Keep or drop the Web + API split?

**Drop it. For an internal Blazor Interactive Server application, a separate API host is pure day-to-day friction and an active source of bugs.**

Blazor Interactive Server already runs on the server in a trusted .NET process. Splitting out an HTTP API forces two running hosts, shared data-protection keys, cookie-forwarding handlers, extra DTO serialization, and two separate places to enforce `[Authorize]`—which is why your review already caught an unprotected API controller behind an Admin page. It also gives cheap models twice as many files to keep in sync per screen.

**What I would do:**
* **Use a single ASP.NET Core Blazor host** that injects C# application services directly into Razor pages.
* **Keep lightweight DTOs/view-models and use `IDbContextFactory<T>` inside those services** rather than binding tracked EF Core entities directly to long-lived Blazor circuits (this avoids EF Core concurrency errors while keeping clean boundaries).
* **Use minimal `MapGet` endpoints inside that same Blazor host** only where the browser needs a raw file URL (such as streaming a PDF into the report `<iframe>` or downloading an Excel export via NPOI); because it is the same host, standard cookie auth works automatically with zero forwarding plumbing.
* **On this first application:** Do not build API controllers for the remaining 33 legacy controllers—write in-process services instead, and mechanically fold the existing 31 API controllers into in-process services (strip `[ApiController]` and HTTP route attributes, inject the class directly, and retire the second host).

**Missing fact:** Whether an external mobile app, partner integration, or separate frontend consumes (or is planned to consume) this HTTP API directly. If none exists, collapse the split.

---

### 6. Does the .NET 9 vs. .NET 10 target mismatch matter now?

**Yes—retarget the rebuild from .NET 9 to .NET 10 right now, before building more pages.**

* **Hard build blocker:** A `net9.0` project cannot reference your own Blazor packages or `Dabbler.Reports` if those packages target `net10.0` exclusively.
* **Support lifecycle risk:** As of December 2026, .NET 9 (a Short-Term Support release) has passed its November 2026 End of Support date, while .NET 10 is the active Long-Term Support release. Continuing on an out-of-support runtime creates unnecessary security and deployment friction.
* **Guide stability:** Updating `<TargetFramework>net10.0</TargetFramework>`, EF Core, and MudBlazor once now ensures the golden pages and AI guides match the exact runtime used for the rest of this application and all subsequent applications.