Take **Path A**: stay on .NET Framework 4.8 and MVC 5, and remove Telerik in place. It is the only option where the application still builds, signs users in, and runs SSRS reports after every single edit. Developers and AI models change one thing at a time—UI controls—while URLs, controllers, security, and data access stay fixed as a safety net. Do not mix a UI library removal with a runtime upgrade (Path B) or an architectural rewrite (Path C), and correct the staff draft now: MudBlazor requires .NET Core/.NET 10 and cannot run inside a .NET Framework 4.8 MVC process.

**1. Path choice and whether A survives into B or C**

Path A creates the least developer friction and lowest user risk because failures stay isolated to the view being edited. Path B breaks `System.Web`, authentication, bundling, configuration, and the SSRS viewer all at once, forcing developers to debug platform plumbing and UI regressions simultaneously while the app cannot run end to end. Path C adds user risk by replacing every screen, script, and controller at once, and adds a lasting operational obligation: stateful SignalR circuits instead of stateless HTTP requests.

"A now, B later if wanted" is sound. Stock Razor helpers (`Html.TextBoxFor`), Bootstrap markup, plain endpoints, and MIT JavaScript libraries carry directly into ASP.NET Core MVC without being redone. Path C would discard Path A’s Razor views and scripts, so only skip A if retiring MVC itself is already a firm business requirement.

**2. Deterministic script versus model edits for the 2,310 simple inputs**

Use a deterministic rewrite script first, audited by git diff and automated browser regression checks, and route only parser-rejected call sites to a model.

*What goes wrong with a script:* Razor allows nested parentheses, multi-line fluent chains, and inline C# expressions that trip naive parsers. More subtly, Kendo wraps inputs in extra `<span>` tags, emits hidden companion inputs (for checkboxes and numeric boxes), and exposes `.data("kendo...")` objects; swapping to `Html.TextBoxFor` alters the DOM and silently breaks CSS rules or JavaScript targeting Kendo’s wrapper structure.

*What goes wrong with a model view-by-view:* Across 2,310 repetitions, cheap models drift—dropping `HtmlAttributes`, altering element IDs or model-binding `name` attributes, or inventing inconsistent Bootstrap classes. Reviewers end up auditing thousands of unique diffs instead of verifying one script’s rules once.

**3. Free libraries for Path A and pre-commitment checks**

- **Grid:** **DataTables** or **Tabulator**. *[Known]* DataTables core is MIT-licensed, integrates natively with jQuery and Bootstrap, and handles server paging, sorting, filtering, and row command buttons—but its official inline-editing plugin (Editor) is commercial. *[Known]* Tabulator is MIT-licensed, includes free inline editing and server paging/sorting/filtering, and needs no paid plugins. *[Inferred]* Both current releases load cleanly as plain scripts in MVC 5 without a Node bundler. *Check:* Count how many grids use inline `.Editable()`; if you keep inline editing rather than switching those few grids to modal edits, verify Tabulator’s Bootstrap theme against your CSS or confirm custom row inputs in DataTables.
- **Searchable and multi-column lookups:** **Select2**. *[Known]* MIT-licensed, jQuery-based, supports remote reads, multi-select chips, cascading via standard jQuery `change` events, and multi-column rows using custom HTML `templateResult` functions. *[Inferred]* Community Bootstrap themes cover your Bootstrap version. *Check:* Confirm your exact Bootstrap version (3, 4, or 5) has an active, matching Select2 CSS theme, and verify keyboard navigation on 6-column templates.
- **Date picker:** **Flatpickr**. *[Known]* MIT-licensed, dependency-free, handles date, time, and date-time pickers uniformly. *[Inferred]* Default formatting aligns cleanly with standard MVC model binding. *Check:* Verify submitted date/time strings match your server culture and model-binder formats.
- **Phone mask:** **Inputmask** (RobinHerbots) or **jQuery Mask Plugin** (igorescobar). *[Known]* Both are MIT-licensed and attach directly to jQuery inputs. *[Inferred]* Current versions still support your jQuery version. *Check:* Verify whether your database and validators expect formatting characters `(555) 555-5555` or raw digits on POST; Kendo submits mask literals by default.

**4. Searches to run before finalizing the plan**

Count these exact patterns across the repository:
1. `\.data\(["']kendo` and `kendo\.` in `.js` and `.cshtml` (imperative JavaScript coupled to Kendo APIs).
2. `DataSourceRequest` and `ToDataSourceResult` in `.cs` (controller actions coupled to `Kendo.Mvc.dll`).
3. `\.Editable\(`, `\.Groupable\(`, and `ClientDetailTemplate` in `.cshtml` (isolates complex grids from standard read/command grids).
4. `\.Events\(` in `.cshtml` (widgets relying on Kendo lifecycle callbacks).
5. `\bk-[a-z-]+` in custom `.css` and `.js` (custom styling or selectors hooked into Kendo’s DOM classes).
6. Exact jQuery and Bootstrap versions in `BundleConfig.cs`, `packages.config`, or script headers.

**5. Step-by-step guides to write once for cheap models**

1. **Server Grid Contract Guide:** Replacing `[DataSourceRequest]` and `ToDataSourceResult` with one shared C# paging/sorting/filtering helper matching your chosen grid’s JSON payload.
2. **Standard Grid Guide:** Converting read-only and command-column Kendo Grids to the new grid and wiring row action URLs.
3. **Complex Grid Guide:** Approved replacement patterns for the minority grouping, inline-edit, and detail-row grids.
4. **Lookups & Cascading Guide:** Converting `ComboBox`, `MultiSelect`, and `MultiColumnComboBox` to Select2, including multi-column HTML templates and cascading `change` handlers.
5. **Containers & Navigation Guide:** Replacing `Window` with Bootstrap modals (`$.load`/`fetch`), `Splitter` with fixed CSS flex/grid around the SSRS `iframe`, plus `TabStrip`, `Tooltip`, and the role-gated `Menu`.
6. **Async Upload Guide:** Replacing Kendo `Upload` with `<input type="file">`, extension checks, and `FormData` AJAX posts carrying extra fields.
7. **JS & residual-input cleanup Guide:** Rewriting `.data("kendo...")` calls to standard DOM/jQuery events and handling complex inputs skipped by the deterministic script.

**6. Where Blazor belongs**

Nowhere inside these existing MVC applications. Embedding Blazor alongside MVC 5 means running a separate .NET 10 host, splitting authentication, and maintaining two UI stacks in one product. Reserve Blazor and the owner’s MudBlazor packages for greenfield internal tools, the ongoing Access migrations, or a future full replacement of an entire standalone application whose business workflows specifically benefit from replacing SSRS with the owner’s PDF engine.