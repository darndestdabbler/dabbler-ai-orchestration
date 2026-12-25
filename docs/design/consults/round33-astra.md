**Choose A: remove Telerik in place, keeping MVC 5, with the option of moving to .NET 10 MVC later.** Standardize on ordinary HTML, Bootstrap, stock MVC helpers and a small set of JavaScript libraries. Automate the repetitive conversions, and give the models tested replacement patterns for everything else. The inventory suggests that these applications use Telerik primarily as a presentation layer, not as an application architecture. Confirm that through a code inventory and representative conversions before committing across all applications.

## 1. Which path has the least friction and risk?

| Path | Developer experience | Risk to users |
|---|---|---|
| A. MVC 5 | Familiar application, localized changes, immediately runnable | Primarily control behavior, appearance and validation |
| B. .NET 10 MVC | Control replacement alongside framework migration | Also authentication, authorization, configuration and integration regressions |
| C. Blazor Server | Consistent new architecture, but different programming model | Also navigation, state management, connectivity and application behavior changes |

B does not solve the Telerik replacement problem. It adds another migration to it. C changes the application much more fundamentally.

**A now, B later is sound.** HTML, CSS, JavaScript libraries, grid request contracts and browser regression tests can carry forward to ASP.NET Core MVC. Keep application-specific JavaScript independent of MVC 5 and avoid building elaborate replacement server-side helper libraries.

C would discard considerably more of A's presentation work.

A retains the obligation to maintain a supported Windows/.NET Framework environment and monitor dependency support. Make platform modernization a separate decision.

## 2. Script or model for the simple inputs?

**Deterministic rewrite for recognized patterns; model for exceptions.**

Have a capable model produce a conversion tool that:

1. Inventories distinct helper chains and their frequencies.
2. Recognizes explicitly supported patterns using Razor-aware parsing or conservative token matching.
3. Converts only those patterns.
4. Reports everything it cannot safely convert.
5. Produces reviewable, repeatable diffs.

Avoid broad regular-expression replacements across Razor files.

The dangers are behavioral, not syntactic:

- Checkboxes posting hidden false values.
- Changed field names, IDs and model binding.
- Dropdown selected values and empty options.
- Date and decimal culture differences.
- Validation attributes and error messages.
- JavaScript depending on widget-generated markup or APIs.

A script can replicate one mistake everywhere. Models editing individual views can introduce inconsistent solutions and unrelated changes.

Establish browser baselines first. Test rendered controls, actual submitted values, invalid submissions and redisplayed forms—not merely screenshots. Convert in independently reversible batches.

## 3. Which replacement libraries?

These are my candidates, not a claim that their latest releases have been verified. The licences below reflect known published versions. Verify the exact selected release, licence, dependencies, maintenance status and browser compatibility before adoption.

| Requirement | Candidate | Known capability | Check before committing |
|---|---|---|---|
| Grid | **Tabulator** (MIT) | Remote pagination, sorting, filtering, formatting and editing | Filter semantics, grouping with remote paging, inline editing, accessibility |
| Searchable selects | **Select2 4.x** (MIT) | jQuery integration, search, multiple selection, custom result templates | Cascades, initial values, validation, modal focus |
| Multi-column lookup | **Select2** with custom result templates | Can render structured result rows | Column alignment, keyboard navigation, search across fields |
| Date picker | **flatpickr** (MIT) | Date/time selection and configurable formats | Localization, manual entry, MVC binding, accessibility |
| Phone mask | **IMask** (MIT) | Pattern masks | Paste, deletion, incomplete values, submitted format |

These libraries operate in the browser; MVC 5 is not inherently an obstacle. Compatibility with the application's particular jQuery and Bootstrap versions needs testing.

**My inference:** Tabulator is the strongest initial grid candidate for this inventory. Prove it against an ordinary grid, a grouped grid and an editable grid before standardizing.

Create one shared grid request/response contract and server-side query implementation. Preserve database-side filtering and paging, whitelist sortable/filterable fields, and enforce authorization server-side. Replace `DataSourceRequest` and `ToDataSourceResult`; do not recreate the entire Kendo protocol.

For lookups that load once, retain local filtering. Use native date inputs where their behavior is acceptable.

Use Bootstrap modals, ordinary file inputs with AJAX, and CSS layout instead of the noninteractive splitters.

## 4. What must be counted?

Run repository-wide searches, including layouts, partials, templates and shared scripts:

| Search terms | What to establish |
|---|---|
| `Html.Kendo`, `Kendo.Mvc`, `Telerik` | Helpers, wrappers, imports and dependencies |
| `DataSourceRequest`, `ToDataSourceResult`, `DataSourceResult`, `FilterDescriptor`, `SortDescriptor` | Server-side coupling |
| `kendo.`, `.kendo`, `data("kendo`, `data('kendo`, `data-role=` | JavaScript initialization and widget access |
| `kendo.template`, `text/x-kendo-template`, `#=`, `#:` | Client rendering templates |
| `.k-`, `kendo.css`, `kendo.common`, `kendo.bootstrap` | Styling dependencies |
| `BundleConfig`, `packages.config`, `.csproj`, `Web.config` | Installation and deployment dependencies |
| `EditorFor`, `EditorTemplates`, `ClientTemplate`, `DetailTemplate` | Indirect and nested usage |

Also count distinct views, shared partials, custom JavaScript files, grid configuration variants, controller endpoints and existing browser tests. Inventory Bootstrap/jQuery versions and role-dependent workflows.

Count **distinct replacement patterns**, not just occurrences.

## 5. Which guides should be written once?

Keep these in git alongside working reference implementations:

1. Migration rules, prohibited changes and definition of done.
2. Project inventory and dependency mapping.
3. Browser baseline capture and regression testing.
4. Automated input conversion and exception handling.
5. Form binding, validation, dates and numeric formats.
6. Buttons, events and Kendo JavaScript removal.
7. Grid server contract and query handling.
8. Grid columns, commands, filtering and paging.
9. Grid grouping, editing and detail templates.
10. Searchable selects, multi-column lookups and cascades.
11. Modals and AJAX-loaded partials.
12. Uploads, additional fields and server validation.
13. Report layouts, SSRS integration and tabs.
14. Role-gated navigation and authorization regression tests.
15. Styling, accessibility and final Telerik dependency removal.

Every guide should contain before/after examples, permitted variations, executable acceptance checks and explicit conditions for escalating to a capable model.

## 6. Where does Blazor belong?

Keep Blazor as the preferred platform for the Access migrations and suitable new applications.

For these MVC applications, consider it when there is an independent reason to replace the application architecture and adopt the owner's packages.

**Do not introduce MudBlazor just for grids and searchable selects.** Mixing interactive Blazor components into MVC 5 introduces hosting, authentication, state and integration obligations disproportionate to the problem.

The owner's Blazor packages are a valuable destination when rebuilding is justified. They are not a reason to turn a control-library removal into an application rewrite.