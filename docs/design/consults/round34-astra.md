# Round 34 recommendation

**Continue the Blazor rebuild for the first application, but stop adding ordinary business pages until the shared architecture has been corrected.** Move it to .NET 10, simplify the Web/API arrangement, establish a proper grid implementation, and settle the reporting strategy.

For the remaining applications, I would provisionally standardize on the resulting Blazor architecture, subject to an inventory of each application's exceptional features. I would retain MVC 5 removal-in-place as an option for applications that are substantially different from the first one.

I would not make ASP.NET Core MVC the default migration route.

Round 33's recommendation was reasonable on the information available then. The new information changes the decision, particularly the extent to which Telerik is embedded in the application's behaviour rather than merely its presentation.

## 1. Which path should staff take?

### Ranking for the first application

| Rank | Path | Recommendation |
|---|---|---|
| 1 | **A — Continue Blazor, with architectural corrections** | Preferred |
| 2 | **B — Remove Telerik in place on MVC 5** | Credible fallback |
| 3 | **C — Move page by page to ASP.NET Core MVC** | Not the default choice |

### Why the new inventory changes the answer

The most important new fact is not that the Blazor rebuild has reached its 24th session. Completed sessions are not a reason to continue an unsuitable architecture.

It is that the original application has three substantially different kinds of Telerik dependency.

| Dependency | What replacing it involves | Nature of work |
|---|---|---|
| Approximately 2,310 simple input helpers | Replace helper syntax while preserving names, values, attributes and validation | Largely mechanical |
| Approximately 270 data-source endpoints | Replace Telerik's request protocol, filtering, sorting, paging and result conventions | Shared engineering followed by mechanical conversion, with exceptions |
| Hundreds of JavaScript widget interactions | Understand what the page actually does and reproduce that behaviour | Frequently requires judgment |

The third category changes the picture considerably.

An ordinary MVC view containing a Telerik date picker that is never touched by JavaScript is a good candidate for mechanical replacement.

A view containing code that obtains several Kendo widget instances, changes their data sources, reacts to their events, enables and disables controls, and refreshes a grid is a different proposition.

Removing Telerik in place does not preserve that behaviour automatically. The developer must either:

- Reproduce Kendo-like behaviour through a compatibility layer.
- Rewrite the JavaScript against replacement widgets.
- Redesign the interaction using ordinary HTML and JavaScript.

In each case, somebody has to understand the behaviour.

Moving to Blazor also requires understanding it, but the resulting implementation can express that behaviour through typed C# state, component parameters, event callbacks and shared services.

For an operation based on AI authoring sessions and independent AI review, that is a material advantage.

### What the existing rebuild demonstrates

The rebuild has established several things that were previously uncertain:

- Legacy password hashes can be accepted by the new authentication implementation.
- The application can operate without `System.Web`.
- A shared component library exists.
- Business pages can be implemented using MudBlazor.
- The existing database can be accessed through the new data architecture.
- Automated component and browser testing infrastructure exists.
- Telerik can be absent from the new application.

Those are useful proofs of feasibility.

However, the rebuild has **not** established that its present architecture reproduces the application's most important reusable behaviours.

In particular:

- A grid that successfully displays records is not necessarily a working replacement for a Kendo grid.
- A page that restricts access is not necessarily a secure implementation of the underlying operation.
- A working sign-in is not proof that all legacy session-based access rules have been preserved.
- A generated PDF is not a replacement for a reporting subsystem.

I would treat the current rebuild as a promising implementation that needs a foundation review, not as an established template that should already be copied across the application.

Also, I would not derive a completion percentage from 31 versus 64 controllers, or 22 grid pages versus 112 original grid views. The architectural units are different, and the outstanding features are not evenly distributed.

### What a developer will live with on each path

| Consideration | A. Corrected Blazor | B. MVC 5 in place | C. Core MVC migration |
|---|---|---|---|
| Ordinary form development | Typed components and C# | Razor helpers, HTML, JavaScript and validation conventions | Razor, tag helpers, HTML, JavaScript |
| Interactive page behaviour | Mostly C# component state | Existing and replacement JavaScript | Mostly rewritten or adapted JavaScript |
| Grid implementation | Shared component and query contract | Replacement JavaScript grid and server adapter | Replacement JavaScript grid and server adapter |
| Existing business behaviour | Must be deliberately preserved | Best opportunity to preserve unchanged behaviour | Mixed preservation and rewriting |
| Existing reports | Requires a solution | Can remain unchanged | Requires a solution |
| Authentication and session | New semantics must be verified | Existing semantics retained | Migration or coexistence required |
| Platform | Modern .NET | .NET Framework and legacy web stack | Modern .NET |
| Distinctive failure mode | Circuit state, component lifecycle and behavioural omissions | JavaScript compatibility and legacy dependencies | Migration boundaries plus JavaScript compatibility |
| Suitability for repeatable AI guides | High after patterns are established | High for simple replacements, variable for interactive pages | Reasonable, but more migration patterns to document |

Blazor is not automatically simpler. Interactive Server introduces its own concerns: circuit lifetime, reconnects, component disposal, asynchronous state changes, database context lifetime, and server-side resource consumption.

But those concerns can largely be addressed through shared infrastructure and a limited collection of approved patterns.

The important question is whether the developer repeatedly encounters the same patterns or repeatedly has to investigate individual exceptions.

For this application, I favour the former.

### Why not path C?

ASP.NET Core MVC is a perfectly good destination for many applications. It also avoids the persistent circuit model of Interactive Server.

But here it combines two separate migrations:

1. Moving the application off MVC 5 and `System.Web`.
2. Moving its client-side behaviour off Telerik.

It does not provide the same opportunity as Blazor to move the existing widget interaction logic into a common C# component model.

A page-by-page migration can additionally introduce:

- Authentication coexistence.
- Routing between old and new applications.
- Session and temporary-state boundaries.
- Two sets of validation conventions.
- Shared layout and navigation complications.
- Cross-application handling of uploads, downloads and reports.

These are legitimate problems with established solutions, but they become part of what the developer has to understand.

I would choose C if there were a positive reason to prefer ordinary server-rendered MVC, such as unsuitable Interactive Server hosting conditions, a predominantly request/response application, or extensive valuable JavaScript that should be retained independently of Telerik.

I have not been given such a reason here.

### What about applications not yet started?

I would **not automatically return to B merely because an application has no Blazor rebuild yet**.

One of the operator's goals is to make the work repeatable across several applications. A mature set of shared components, migration guides, test fixtures and application conventions becomes more valuable when it can be used repeatedly.

My provisional decision rule would be:

| Application characteristics | Preferred path |
|---|---|
| Similar to the first application, with substantial Kendo interaction and standard administrative CRUD | A — Blazor |
| Mostly simple MVC forms, little widget JavaScript, existing platform acceptable | B — MVC 5 removal in place |
| Extensive specialised functionality tied to Web Forms, legacy libraries or local reporting | B, or a hybrid |
| Modern .NET required, but persistent Blazor circuits unsuitable | C — Core MVC |
| New application sharing the operator's Blazor components and business conventions | A — Blazor |

The operator should establish the reference architecture on the first application before committing the others to it.

**Missing facts that could change this ranking:**

- The deployment environment, network reliability and concurrent user characteristics.
- Whether users need to keep long-lived forms open across disconnects or deployments.
- How much business logic is embedded in the original controllers, Razor and JavaScript.
- The actual functional coverage of the rebuilt pages.
- The complexity and number of custom spreadsheet operations.
- The corresponding Telerik and reporting inventories for the other applications.

---

## 2. What should happen to the 48 RDLC reports?

**Preserve the report definitions. Do not make rewriting all 48 reports a prerequisite for completing the Blazor application.**

The discovery that these are local RDLC reports is important.

There is no existing SSRS installation in the supplied architecture to reconnect the Blazor application to. The existing application is itself hosting the report-processing and viewing infrastructure.

The Web Forms ReportViewer control cannot simply be dropped into an ASP.NET Core or Blazor application.

But the report definitions, report data preparation and report viewer are three separate concerns. They should now be treated separately.

### Options I would consider

| Option | Preserves RDLC definitions? | Preserves existing viewer? | Assessment |
|---|---|---|---|
| Retain the existing .NET Framework reporting application or extract a reporting host | Yes | Yes | Safest compatibility option |
| Use a community RDLC renderer on modern .NET | Potentially | No | Worth a compatibility trial |
| Convert suitable reports to `Dabbler.Reports` | No, requires conversion | No | Preferred owned destination for compatible reports |
| Recreate selected documents with QuestPDF | No | No | Good for particular document types |
| Introduce SSRS or another report server | Potentially, with adaptation | Different viewer | Consider only if justified by reporting requirements |
| Buy a replacement reporting suite | Varies | Different viewer | Excluded by the operator's purchasing policy if it requires a purchase |

### Option 1 — Retain a small .NET Framework reporting host

This is the option I would use as the initial fallback and, if necessary, the production bridge.

The existing reporting subsystem has an unusually helpful characteristic: 47 report pages already share one layout and one viewer mechanism.

That suggests a relatively clean boundary:

```text
Blazor application
    |
    +-- Report catalogue
    +-- Shared parameter components
    +-- Report authorization
    |
    +-- Reporting integration
            |
            +-- Existing .NET Framework reporting host
                    |
                    +-- RDLC definitions
                    +-- Existing dataset preparation
                    +-- Web Forms ReportViewer
```

The Blazor application could initially link to the reporting host or embed its viewer, subject to the authentication and browser security arrangements.

The host should be treated as a narrowly scoped reporting application, not as a second general-purpose business application.

It must independently enforce report access and record-level permissions. A report name, customer number or other parameter supplied by the browser must not be accepted as proof of authorization.

I would prefer a supported and patched .NET Framework version appropriate to the hosting OS, rather than assuming that the existing 4.7.2 target should remain indefinitely.

The advantage is behavioural fidelity. If users rely on interactive report features, the original viewer remains available while the permanent solution is determined.

The disadvantage is retaining a Windows/.NET Framework deployment component.

### Option 2 — Render existing RDLC definitions on modern .NET

I would investigate **ReportViewerCore**, including its `ReportViewerCore.NETCore` package, as a candidate for rendering RDLC reports outside the original Web Forms application.

This is a community solution rather than Microsoft's supported ASP.NET Core ReportViewer control.

The possible architecture is:

```text
Blazor report page
    |
    +-- Parameter form
    |
    +-- Report rendering service
            |
            +-- Existing RDLC definition
            +-- Supplied datasets
            +-- Render to PDF or another supported format
    |
    +-- Browser PDF viewer / download
```

This could provide a useful middle ground: keep the existing definitions but replace the viewer.

I would not adopt it based solely on a successful demonstration report.

The following require verification:

- Compatibility with the application's actual RDLC schema versions.
- Support for expressions, custom code and external assemblies.
- Subreports and their data sources.
- Charts, matrices and complex tablix layouts.
- Page breaks, pagination, fonts and printer-sensitive layouts.
- Required export formats.
- Windows-specific dependencies and the intended deployment OS.
- Compatibility with the chosen .NET 10 environment.
- Current maintenance, licensing and redistribution suitability.

I cannot establish those facts from the supplied inventory.

In particular, successful PDF rendering does not demonstrate that the existing viewer's interactive functionality has been replaced.

### Option 3 — Convert compatible reports to Dabbler.Reports

The operator's own reporting package changes the long-term recommendation.

For reports that are genuinely banded, data-defined reports, I would prefer an owned, shared reporting package over introducing another dependency whose compatibility the operator does not control.

Candidates include:

- Lists.
- Invoices.
- Statements.
- Grouped listings with ordinary headers and footers.
- Simple summaries.
- Letters.
- Labels, if supported by the package.

I would build a report converter only after examining the definitions and determining which structures recur.

The converter might mechanically transfer:

- Data field references.
- Text boxes and literal text.
- Basic positioning and dimensions.
- Fonts and alignment.
- Number and date formats.
- Ordinary bands.
- Straightforward calculated values.
- Headers and footers.

The following are much less likely to be mechanical:

- Complex RDLC expressions.
- Nested grouping and aggregate scope.
- Dynamic columns.
- Matrix layouts.
- Charts.
- Subreport behaviour.
- Conditional layout and visibility.
- Precise pagination requirements.

The fact that Dabbler.Reports lacks charts and matrix layouts is not necessarily a problem. It becomes a problem only if the actual reports need them.

We do not yet know whether they do.

### Option 4 — QuestPDF

Keep QuestPDF for documents where code-defined layout is the right abstraction.

I would not automatically rewrite 48 data-defined reports as 48 C# implementations.

That could replace a declarative reporting system with a collection of bespoke programs that developers must maintain individually.

Also, QuestPDF's applicable licence should be checked against the operator's organisational circumstances. Its presence in the rebuild does not establish that the intended use qualifies for its free licence.

### Option 5 — A real report server

An actual SSRS deployment could be considered if the business requires report-server features such as central management, scheduled execution or its particular interactive viewing capabilities.

However, this would introduce infrastructure that does not currently exist. RDLC-to-server-report migration is not simply changing a URL; datasets, data sources, processing and security arrangements may need to change.

I would not choose this merely because the original reports were informally called SSRS reports.

### My reporting recommendation

Use a mixed strategy:

1. **Keep the existing reports operational through the existing reporting host.**
2. Inventory all 48 definitions mechanically.
3. Identify which viewer functions users actually require.
4. Test representative definitions with a modern .NET RDLC renderer.
5. Convert suitable banded reports to Dabbler.Reports.
6. Retain QuestPDF for appropriate purpose-built documents.
7. Retire the legacy reporting host only when every required report and viewer function has a verified replacement.

The new application should have a common report abstraction, for example:

```csharp
public interface IReportRenderer
{
    Task<RenderedReport> RenderAsync(
        ReportRequest request,
        CancellationToken cancellationToken);
}
```

This would be accompanied by a report catalogue describing the report identifier, required permission, parameter definitions, supported output formats and rendering strategy.

The application should not need 47 unrelated implementations of report parameter pages.

### Facts missing from the reporting inventory

I would ask for a machine-generated table with one row per RDLC definition containing:

- Dataset names and sources.
- Parameters and available-value dependencies.
- Number and structure of tablixes.
- Row and column groups.
- Charts.
- Subreports.
- Embedded images and external assets.
- Custom code and assemblies.
- Expressions and unusual aggregate functions.
- Interactive sorting, drilldown and visibility settings.
- Page size, margins and print requirements.
- Required export formats.

I would also ask users which viewer operations they actually use.

If the viewer is used merely to display, print and download a report, a PDF-based replacement is much more plausible than if users depend on drilldown, searching, interactive sorting, Excel export and document maps.

---

## 3. What must be fixed in shared code before more pages are built?

I would suspend ordinary page replication and establish the following shared patterns.

### Corrections to the weaknesses already identified

| Priority | Weak point | Shared correction |
|---|---|---|
| Mandatory | Authorization | Establish authenticated-by-default access, named policies, operation-level checks and explicit record-level authorization, enforced below the page as well as at entry points. |
| Mandatory | Server-side grid operations | Translate grid state into a shared typed paging, sorting and filtering contract, apply it to the database query, and return the filtered total and requested page. |
| Mandatory | Inline row editing | Implement a reusable row-edit transaction with original values, validation, save, cancel, failure handling and concurrency behaviour. |
| Mandatory | In-cell editing | Establish a working persisted in-cell editing example rather than using the non-saving gallery example as a precedent. |
| Mandatory | Detail rows | Provide an approved expandable-row pattern supporting lazy loading, child authorization, stable parent keys and nested grids. |
| Mandatory | Reporting | Establish a common report catalogue, parameter-page pattern and integration boundary before building replacement report pages. |

For edit modes and detail rows, I would require a working reference implementation before authorizing migration of pages that use those features. Ordinary pages need not depend on every specialist feature being finished.

### Other shared issues I would examine at the same point

| Issue | Required convention |
|---|---|
| Session replacement | Define explicit replacements for login state, grants, temporary form identifiers, payment identifiers and upload state, with appropriate lifetimes and access checks. |
| Database context lifetime | Use short-lived EF Core contexts per operation, normally through `IDbContextFactory`, rather than retaining a context for the lifetime of a Blazor circuit. |
| Form validation | Provide one pattern for ordinary and conditional validation, including server-side enforcement of rules formerly expressed through Foolproof. |
| Save and concurrency | Standardize validation failures, conflicts, duplicate submissions, successful saves and safe retries. |
| Component failure | Standardize loading, empty, forbidden, failed and retry states. |
| Navigation | Define return-to-list behaviour, preservation of grid state, unsaved-change handling and deep links. |
| File operations | Provide shared upload, authorized download and cleanup mechanisms rather than letting pages invent their own. |
| Circuit behaviour | Define how reconnects, expired authentication and interrupted operations affect editable pages. |
| Testing | Require reusable authorization, grid, validation and persistence test fixtures. |

### The most serious weakness: authorization

The Admin page whose corresponding API controller has no `[Authorize]` is the first thing I would investigate.

The absence of the attribute is not by itself proof that the endpoint is publicly accessible. There might be a global fallback policy or another authorization mechanism.

But even a global authenticated-user policy would not necessarily enforce the Admin requirement.

The required convention should be:

> A user who is forbidden to perform an operation must remain forbidden regardless of which page, component, HTTP endpoint or application service initiates it.

If the API remains, test its endpoints directly with:

- No authenticated user.
- An authenticated user without the required role.
- A user with the required role but without access to the requested record.
- A properly authorized user.

The same principles apply if the API is replaced by in-process services.

### The most important reusable engineering work: the grid

The grid should have an explicit application-level contract, independent of both Telerik and MudBlazor.

For example:

```csharp
public sealed record GridQuery(
    int PageIndex,
    int PageSize,
    IReadOnlyList<GridSort> Sorts,
    IReadOnlyList<GridFilter> Filters);

public sealed record GridResult<T>(
    IReadOnlyList<T> Items,
    int TotalCount);
```

The shared implementation should own:

- Translation from MudBlazor's grid state.
- Supported filter operators.
- Typed filter values.
- Allowed sortable and filterable fields.
- Stable secondary sorting.
- Page-size limits.
- Empty and null value behaviour.
- Cancellation of superseded requests.
- Consistent error handling.

The application query should apply the operations in the correct order:

```text
Authorized data
    → business restrictions
    → user filters
    → filtered total count
    → requested sorting
    → stable tie-breaker
    → paging
    → projected result
```

The exact EF Core implementation can differ by query, particularly where calculated fields or joins are involved.

The business page should not decide independently how to interpret MudBlazor filtering or sorting.

Nor should it fetch an arbitrary page and then apply filtering to that page in memory.

The absence of grouping in the original application is useful information. **Do not build grouping support unless a subsequent inventory establishes a requirement.**

Similarly, distinguish actual inline row editing from in-cell editing. A component library offering one does not demonstrate that it reproduces the other.

---

## 4. How should the finished pages become guides for cheap models?

I would make the guides **pattern-based rather than page-based**.

The operator should not produce 112 independently worded instructions for migrating 112 grid views.

Instead, classify the views into a limited number of implementation patterns, complete and verify an example of each, and generate a structured migration specification for each remaining page.

There are two different deliverables here:

1. A reusable migration manual shared across applications.
2. An application-specific migration dossier prepared before page conversion begins.

### 4.1 Establish canonical reference implementations

I would select or build a reference implementation for each of the following patterns.

| Pattern | Reference implementation must demonstrate |
|---|---|
| Read-only list | Server paging, filtering, sorting, authorization and empty state |
| List with create/edit dialog | Validation, persistence, refresh and error handling |
| Inline-edit grid | Row edit, save, cancel, validation and conflict |
| In-cell-edit grid | Cell commit, validation and persistence |
| Master/detail grid | Lazy child loading and parent-specific authorization |
| Standalone form | Binding, validation, save, cancel and navigation |
| Dependent inputs | Parent/child selections, clearing invalid values and asynchronous lookup |
| Complex business form | Conditional fields, calculations and business rules |
| Upload | File validation, temporary state and authorized attachment |
| Report page | Parameter entry, authorization, viewing and output |
| Permission-sensitive page | Role checks and record-level restrictions |
| Multi-step workflow | Durable progress, back navigation and interruption recovery |

Some patterns may be combined in the same reference page.

A reference page becomes canonical only after:

- Its intended business behaviour has been checked against the original.
- Its architecture has been reviewed.
- Its shared component usage has been approved.
- Its tests demonstrate the significant behaviours.
- The cross-provider reviewer has accepted it.

The present sorting, filtering and editing examples do not yet qualify.

### 4.2 Produce executable guides, not just prose

A guide should point to real repository files, real types, real test fixtures and real commands.

For example:

```text
Guide: CRUD-02 — Server grid with edit dialog

Use when:
    A list has server paging, search filters and dialog editing.

Reference:
    [approved page]
    [approved query service]
    [approved edit dialog]
    [approved tests]

Inputs:
    Page migration specification
    Authorization policy
    Entity and DTO definitions
    Column and validation mappings

Procedure:
    1. Create or reuse the query service.
    2. Apply the specified authorization policy.
    3. Define the permitted grid-field mappings.
    4. Create the page from the approved template.
    5. Add the specified columns.
    6. Implement the approved edit-dialog pattern.
    7. Apply mapped validation rules.
    8. Add the standard failure states.
    9. Generate the required tests.
   10. Run the verification commands.

Do not:
    Introduce a new grid query protocol.
    Access the database directly from the component.
    Replace server filtering with client filtering.
    Invent an authorization policy.
    Change the shared grid for a page-specific workaround.

Escalate when:
    A legacy rule has no documented equivalent.
    A required control behaviour is unsupported.
    A filter cannot be translated to the database.
    An operation's permission is uncertain.
```

The actual repository paths should be supplied by the model inspecting the source, not invented in a generic guide.

Where practical, use templates and code generators rather than asking a model to reconstruct standard boilerplate from prose.

The cheaper model should be making constrained substitutions in an established pattern.

### 4.3 What a capable model should produce once per application

This is the part I would reserve for a capable model, with cross-provider review.

I would ask for an **application migration dossier** consisting of the following.

#### A. Complete source inventory

A machine-readable inventory covering:

- Controllers and actions.
- Views, partials and layouts.
- Routes and navigation.
- Telerik helpers.
- Grid configuration.
- Data-source endpoints.
- Inline and standalone JavaScript.
- Widget events and interactions.
- Validation rules.
- Database operations.
- Reports.
- File and spreadsheet operations.
- Session usage.
- Permissions.
- External integrations.

The inventory should capture relationships, not merely counts.

For example:

```text
View
  → grid
    → read action
    → update action
    → JavaScript read-parameter function
    → toolbar command
    → export action
    → shared permission check
```

That relationship information is what lets an authoring model work on a complete feature rather than an isolated file.

#### B. Page-by-page behavioural specifications

For each business page, record what it does without defining it in Telerik terminology.

For example, instead of:

> Calls `data("kendoDropDownList").enable(false)`.

Record:

> The account selector becomes read-only after the transaction has been approved.

Instead of:

> Calls `grid.dataSource.read()` in the change handler.

Record:

> Changing the selected customer refreshes the transaction list, resets paging and invalidates the previous selection.

This translation from implementation to business behaviour is one of the most important judgment-based tasks.

A capable model should perform it once. Subsequent authoring sessions should not have to rediscover it independently.

#### C. A migration classification for every page

For example:

```yaml
page: CustomerTransactions
pattern: CRUD-02
source_files:
  - Views/Customer/Transactions.cshtml
  - Controllers/CustomerController.cs

features:
  server_paging: true
  server_sorting: true
  server_filtering: true
  edit_mode: dialog
  detail_rows: false

dependencies:
  - customer_lookup
  - transaction_query
  - transaction_update

authorization:
  policy: confirmed-policy-name
  record_rule: confirmed-record-access-rule

special_behaviour:
  - Changing customer resets paging
  - Approved records cannot be edited

unresolved:
  - Confirm export permission

status: blocked-pending-permission-review
```

This is an illustrative format, not a claim about an actual page in the application.

The important feature is that uncertainty is a first-class entry. A cheap model must not silently invent the missing rule.

#### D. An authorization and state-transition matrix

Map:

- Which roles can see a page.
- Which roles can invoke each operation.
- Which records they can access.
- Which state transitions are allowed.
- Which fields they can change.
- Which legacy session values influence the decision.
- Where the replacement enforces each rule.

I would give special attention to the 83 session references.

Some may become ordinary authentication claims or component state. Others, particularly upload grants, record-access grants and payment identifiers, may represent important security or workflow invariants.

The absence of `Session` in the rebuild does not demonstrate that those invariants have been reproduced.

#### E. A dependency disposition document

For each legacy package or facility, specify one of:

- Retain.
- Replace with platform functionality.
- Replace with an owned shared component.
- Replace with another verified free dependency.
- Isolate behind a compatibility host.
- Remove because the corresponding requirement no longer exists.
- Escalate for a decision.

This must include dependencies other than Telerik.

For this application, I would explicitly examine Foolproof, the PDF libraries, the Telerik spreadsheet library, NPOI, ReportViewer, authentication, logging, bundling and telemetry.

The Telerik spreadsheet assembly deserves its own inventory. Removing the UI widgets does not establish that all Telerik dependencies have been removed.

#### F. An executable acceptance-test catalogue

The capable model should specify tests against business behaviour, not merely the component structure.

For a grid:

- Filtered count is correct.
- Sorting works across multiple pages of results.
- Clearing filters restores records.
- A saved row persists after reload.
- Cancelling an edit leaves stored data unchanged.
- An unauthorized update fails.
- Detail rows display the correct parent's records.

For a business workflow:

- Exercise allowed transitions.
- Reject prohibited transitions.
- Verify database changes.
- Verify required side effects.
- Check behaviour after interruption or expiry.

Where possible, run equivalent Playwright scenarios against the old and new applications with controlled test data.

Do not require identical HTML or identical visual styling. Require equivalent business outcomes unless a difference has been expressly approved.

#### G. An exception register

Separate the ordinary page conversions from the decisions needing a capable model or human owner.

Each exception should identify:

- The source evidence.
- The missing or ambiguous requirement.
- The affected pages.
- The proposed options.
- The person or model responsible for the decision.
- The eventual approved resolution.

A resolved exception that recurs should become a new shared pattern or guide.

### 4.4 Divide the model responsibilities explicitly

| Task | Cheap authoring model | Capable model | Cross-provider reviewer |
|---|---|---|---|
| Extract syntactic inventory | Yes | Supervise | Sample-check |
| Interpret unusual business behaviour | Escalate | Yes | Verify |
| Design shared architecture | No | Yes | Challenge |
| Create canonical implementations | Assist | Yes | Verify |
| Convert ordinary pages from approved patterns | Yes | Exceptions only | Review |
| Generate standard tests | Yes | Define requirements | Verify coverage |
| Decide authorization semantics | No | Investigate and document | Independently verify |
| Resolve feature gaps | No | Yes | Review |
| Approve changes to shared components | No | Yes | Review |

I would also give the reviewer both the legacy specification and the new implementation.

A reviewer looking only at the new code may quite reasonably conclude that a well-written grid is correct without discovering that it has lost filtering, an approval restriction or a dependent refresh from the original.

---

## 5. Is the Web + API split worth keeping?

**On the facts provided, I would remove the mandatory HTTP boundary between the Blazor Web application and its own business operations.**

I would keep logical separation, but not require separate hosts.

Interactive Server already executes the component's C# code on the server. It does not need an HTTP API merely to communicate with server-side business logic.

The current architecture appears to be:

```text
Browser
    |
    | Blazor interactive connection
    |
Web host
    |
    | HTTP, forwarded cookie, DTOs
    |
API host
    |
    | EF Core
    |
Database
```

This introduces additional concerns:

- Two host configurations.
- Cookie compatibility.
- Shared data-protection configuration.
- Forwarding authentication from a long-lived circuit.
- Authentication expiry and renewal behaviour.
- HTTP failure handling.
- DTO and serialization conventions.
- Endpoint authorization.
- Logging and tracing across hosts.
- Additional integration-test boundaries.

These concerns can be justified, but the existence of an API project is not itself a justification.

### What I would use instead

A modular application with one primary ASP.NET Core host:

```text
Browser
    |
    | Blazor interactive connection
    |
Web
    |
    +-- Blazor pages
    +-- Identity and authentication endpoints
    +-- Authorized download endpoints
    +-- Optional external API endpoints
    |
Application
    |
    +-- Use cases
    +-- Query services
    +-- Commands
    +-- Validation
    +-- Authorization
    +-- Reporting coordination
    |
Data
    |
    +-- EF Core
    +-- Database mappings
    |
Database
```

The existing projects could evolve into something like:

```text
Application.Web
Application.Application
Application.Data
Application.Contracts
Application.Components
Application.Tests
```

The exact project names are unimportant.

The boundaries are important.

### Keep the contracts; remove unnecessary transport

I would not respond to removing the API by allowing every `.razor` file to inject a database context and implement its own queries.

Instead, a page should invoke an application service:

```csharp
var result = await customerQueries.SearchAsync(
    query,
    cancellationToken);
```

The service remains responsible for:

- Authorization.
- Record-level restrictions.
- Validation.
- Database access.
- Transaction boundaries.
- Business rules.
- Appropriate return models.

DTOs and view models remain useful where they express the data needed by an operation.

What disappears is the obligation to serialize them through HTTP for communication between code that can execute in the same process.

The existing API controllers should be examined and their business operations extracted into application services. Controllers that remain necessary can delegate to those same services.

### Authentication

I would consolidate authentication into the main host unless a separate identity service has an independent purpose.

The current arrangement in which the API verifies passwords and the Web application issues cookies is an additional boundary that needs a clear justification.

With one host:

- Identity can validate the existing password hashes.
- The Web application issues and validates its own authentication cookie.
- Login and logout can use ordinary HTTP endpoints.
- Blazor can use the framework authentication-state mechanisms.
- Application services can perform explicit policy and record-access checks.

Cookie issuance and renewal still need proper HTTP request/response handling; a long-lived Blazor circuit is not a substitute for that.

Removing the second host does not eliminate the need to address stale authentication or revoked access in existing circuits.

### When I would keep the API

I would keep a genuinely separate API if there is a requirement such as:

- Other applications consume it.
- A mobile client consumes it.
- Third parties integrate with it.
- Different teams independently own and deploy it.
- Network or security boundaries require it.
- A separate scaling or availability requirement exists.
- A future non-Blazor client is an established requirement rather than a speculative possibility.

Even then, I would normally put the business operations into the application layer and have both the API and Blazor use that layer where deployment arrangements permit.

**Missing fact:** the brief does not establish whether any real consumer other than the Blazor Web application needs the API.

Absent that fact, I would favour the single-host arrangement.

A separately retained .NET Framework reporting host is a different matter. That boundary has a concrete platform-compatibility reason to exist.

---

## 6. Does .NET 9 versus .NET 10 matter now?

**Yes. Move the rebuild to .NET 10 now, before making it the reference implementation.**

There are two separate reasons.

### .NET 9 is out of support on the stated date

The question is dated **15 December 2026**.

Under Microsoft's published .NET support schedule:

| Version | Release type | End of support |
|---|---|---|
| .NET 9 | STS | 10 November 2026 |
| .NET 10 | LTS | 14 November 2028 |

Consequently, .NET 9 is already outside its support period on the date of this brief.

This is not just a preference between two currently supported platforms.

### The operator's own packages target .NET 10

A project targeting `net9.0` cannot ordinarily reference a library available exclusively for `net10.0`.

That creates an unnecessary division between:

- The application being rebuilt.
- The operator's shared Blazor components.
- The operator's future application templates.
- The migration guides.
- The test infrastructure.
- The operator's reporting package, if it has the same target restriction.

I would establish a common .NET 10 baseline.

That includes:

- Web.
- API, while it still exists.
- Application services.
- Data and EF Core.
- Contracts.
- Shared Blazor components.
- Test projects.
- Build and deployment environments.

I would normally align EF Core with the .NET 10 generation as well, after verifying the database provider and testing generated queries and migrations.

I would verify the actual supported versions of MudBlazor, bUnit, NUnit, Playwright integration, QuestPDF and the operator's packages rather than infer compatibility from their names or version numbers.

I cannot establish their complete compatibility from the supplied facts.

The reference pages and migration guides should describe the final supported baseline, not conventions that the next application must immediately change.

---

# Recommended sequence of work

I would give the operator the following instructions for the next stages.

## Stage 1 — Establish the supported architecture

1. Move the rebuild to .NET 10.
2. Verify package and deployment compatibility.
3. Establish whether the API has any independent consumers.
4. Adopt the single-host application-service architecture unless a real separation requirement is identified.
5. Audit existing authorization and legacy session semantics.
6. Correct the known authorization inconsistencies.

**Exit condition:** the application has an agreed, supported architecture and a tested authorization model.

## Stage 2 — Complete the shared component foundation

1. Implement and verify the server grid contract.
2. Establish persisted dialog, row and in-cell editing patterns.
3. Establish the master/detail pattern.
4. Establish validation, save, conflict and error-handling conventions.
5. Establish dependent-input, upload and navigation conventions.
6. Correct existing pages that contradict those conventions.

**Exit condition:** every common interaction has at least one approved working example.

## Stage 3 — Establish the reporting boundary

1. Inventory all 48 RDLC definitions.
2. Inventory actual viewer requirements.
3. Establish a working legacy reporting integration.
4. Test a modern RDLC renderer against representative reports.
5. Identify Dabbler.Reports conversion candidates.
6. Select a disposition for every report.

**Exit condition:** no report is dependent on an unidentified future solution.

## Stage 4 — Produce the migration factory

1. Generate the application migration dossier.
2. Produce the behavioural specifications.
3. Classify pages by approved patterns.
4. Write repository-specific authoring guides.
5. Produce templates and generators for repetitive structures.
6. Establish automated acceptance tests and independent review instructions.
7. Separate ordinary conversions from unresolved exceptions.

**Exit condition:** a cheap authoring model can convert an ordinary feature without making architectural or business-policy decisions.

## Stage 5 — Resume page conversion

Assign the cheap models the classified, ordinary features.

Assign the capable model the unresolved exceptions, unsupported interactions, shared component changes and business-rule ambiguities.

Use the cross-provider reviewer to verify behaviour against the original application, not merely to assess the quality of the new code.

Apply the resulting architecture and guides to subsequent applications where their inventories show a sufficiently close match.

---

## Final judgment

The decisive issue is not Blazor versus MVC in isolation. It is **where the application-specific judgment will reside after the migration**.

With MVC 5 removal in place, a substantial amount of that judgment remains distributed across legacy Razor views, JavaScript widget interactions and controller protocols.

With a properly designed Blazor implementation, much of the recurring behaviour can be concentrated into shared components, typed application services and independently tested conventions.

That is particularly attractive for an operator whose normal development process consists of separate AI authoring and reviewing sessions.

The existing rebuild is evidence that this destination is feasible. Its weaknesses are evidence that the shared patterns have not yet been sufficiently defined.

**Continue A, simplify its architecture, preserve RDLC through a compatibility boundary, move to .NET 10, and turn verified reference implementations into the basis of the migration guides.**

Retain B as a deliberate exception for applications whose existing behaviour is already largely independent of Telerik or whose legacy dependencies make preservation especially valuable. Do not adopt C without a specific requirement that makes Core MVC preferable to Blazor.