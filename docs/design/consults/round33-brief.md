# Consult: the least-friction way to get several MVC + Telerik applications off Telerik

## The situation

A small team must take several ASP.NET MVC applications (.NET Framework
4.8, MVC 5, Razor views, Telerik UI for ASP.NET MVC / Kendo UI 2021.3,
Bootstrap, jQuery, SSRS reports, role-gated menus, delegated user
administration) to a state **without Telerik**. AI models write the code
in supervised sessions (an author model, a reviewer from another vendor,
the test suites run by a framework). The owner wants cheap models to do
most of it from step-by-step guides kept in git.

The owner's words: "How could we get over the finish line with the least
friction. I want to make it super easy for the developers. So, if
migrating from .NET Framework 4.8 MVC with Telerik to .NET 10 MVC without
Telerik would be way easier, let's do that. If Blazor would be better,
I'm fine with that."

The owner also owns free Blazor Server packages on MudBlazor (.NET 10):
filter panel with server-side querying, edit sessions, runtime-configurable
security with admin pages, a banded report engine to PDF, an app template
and a CRUD generator. Separately the team migrates Access databases (CRUD
plus reports) to Blazor on those packages; that is not in question here.

## The first application's control inventory (staff survey, one app)

About 2,800 `Html.Kendo()` call sites, 22 control types, each used at 5%
to 25% of its features:

- Simple inputs, about 2,310 sites: TextBoxFor 962, CheckBoxFor 375,
  DropDownListFor 291, DatePickerFor 259, MaskedTextBoxFor 227 (nearly
  all one US phone mask), NumericTextBoxFor 187, a few date-time, time,
  integer, currency. Configured with `HtmlAttributes` and little else.
- Button 156: `Name`, `Content`, one click handler calling a JS function.
- Grid 82: nearly all `Pageable/Sortable/Filterable`, a server
  `DataSource`, bound columns and a command column calling a controller
  action; a minority `Groupable` or inline `Editable`; no export, no
  virtualization, no batch edit.
- Window 67: hidden modal, opened from script to show an AJAX-loaded
  partial view.
- Splitter 47: all in the admin report pages — a fixed parameter pane
  over an `iframe` showing an SSRS report; never resized or collapsed.
- Upload 45: async single file to a controller action, allowed
  extensions, extra form fields attached.
- Lookups: MultiColumnComboBoxFor 28 (3 to 6 columns, one remote read,
  client-side contains filter), MultiSelectFor 21 (same, with chips),
  DropDownList 21 (unbound toolbar filter defaulting to "All"),
  ComboBoxFor 16 (11 with a client change handler that cascades).
- TabStrip 8 (one inside a grid row's detail template), Menu 2 (the one
  shared, role-gated navigation partial), Tooltip 2.

Not counted by the survey: server-side `Kendo.Mvc` use in controllers
(`[DataSourceRequest]`, `ToDataSourceResult`), JavaScript that calls
Kendo (`$("#x").data("kendoGrid")`, `kendo.*`), Kendo's theme CSS, the
number of views, the hand-written JavaScript, and the test coverage.

The staff's own draft proposes, per control, mostly in-place MVC
replacements: native inputs with Bootstrap, Bootstrap modals loading the
same partials, the same controller actions, the same JS handlers
reattached — and MudBlazor named only for the grid and the searchable
selects.

## Three paths

A. **Stay on .NET Framework 4.8 MVC 5; remove Telerik in place**, view by
   view. Stock MVC helpers (`Html.TextBoxFor`, `CheckBoxFor`,
   `DropDownListFor`), Bootstrap, and a few free (MIT) script libraries
   for the grid, searchable selects, date picker and mask. Controllers,
   sign-in, data access and SSRS untouched. The app runs after every
   session.
B. **Move to .NET 10 ASP.NET Core MVC without Telerik.** Razor views and
   JavaScript largely carry over; System.Web, sign-in, configuration,
   bundling, data access and the SSRS viewer page do not.
C. **Rebuild in Blazor Server on .NET 10** with MudBlazor and the owner's
   packages. Every view and its JavaScript become components; controllers
   become services.

A may be followed later by B, or by C. The owner has not said that
leaving .NET Framework is itself a requirement.

## Questions

1. Which path gets these applications off Telerik with the least
   friction for the developers and the least risk to the applications'
   users? Is "A now, B later if wanted" sound, or does A waste work that
   B or C would redo?
2. For the 2,310 simple-input sites: a deterministic rewrite script
   (Kendo helper to stock MVC helper) reviewed by diff and a browser
   regression baseline, or a model editing view by view? What goes wrong
   with each?
3. For path A, what would you use for the grid (82 sites, server
   paging/sort/filter, row command), the searchable and multi-column
   lookups, the date picker and the phone mask — named free libraries
   that run on MVC 5 with jQuery and Bootstrap — and what would you check
   before committing to each? Mark what you know from what you infer.
4. What must be counted in the code base before the choice is final
   (name the searches)?
5. Which guides, written once by a capable model, would let a cheap
   model do the remaining work on the path you chose? List them.
6. Where, if anywhere, does Blazor belong for these MVC applications?

## Rules

- Do not estimate calendar time or effort, and do not argue from effort.
  AI estimates of "months" have repeatedly been weeks here. Argue from
  what developers and users experience, from risk, and from lasting
  obligations.
- Plain language. Mark knowledge versus inference about any library's
  current state and licence. Under 1,000 words. Begin with a one-paragraph
  recommendation, then answer the six questions in order.
