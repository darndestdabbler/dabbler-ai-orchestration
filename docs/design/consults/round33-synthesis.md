# Round 33 synthesis: the least-friction way off Telerik for the MVC applications

Asked by the operator on 2026-12-15. Advisors: Astra (`gpt-6.3-astra`) and
Carbon (`gemini-4-carbon`), same brief (`round33-brief.md`), which carries
the staff's control inventory of the first application.

## Agreed by both advisors, and the recommendation

**Remove Telerik in place: stay on .NET Framework 4.8 and MVC 5.** The
application builds, signs users in and shows its SSRS reports after every
session; only controls change. A move to .NET 10 MVC later reuses the
views, markup, scripts and browser tests; a Blazor rebuild would discard
them. Leaving .NET Framework is a separate decision.

- **Simple inputs (about 2,310 of 2,800 call sites):** a deterministic
  rewrite tool, Kendo helper to stock MVC helper, that converts only the
  patterns it recognises and lists the rest. A model takes the rest.
  Checked by diff and a browser baseline that submits forms, not only
  screenshots.
- **Free script libraries (all MIT, to be verified at the chosen
  release):** Tabulator for the grid (DataTables' inline editing is paid),
  Select2 for searchable, multi and multi-column lookups, flatpickr for
  dates, an input-mask library for the phone mask.
- **One shared server-side grid contract** in place of
  `[DataSourceRequest]` and `ToDataSourceResult`.
- **MudBlazor is not used in these applications.** It cannot run in a
  .NET Framework 4.8 process; the staff draft names it for the grid and
  the searchable selects and must be corrected.
- **Blazor stays the target for the Access migrations and new
  applications**, on dabbler-platform.

## To count before the choice is final

`DataSourceRequest` / `ToDataSourceResult` in `.cs`; `.data("kendo` and
`kendo.` in `.js` and `.cshtml`; `.Editable(`, `.Groupable(`,
`ClientDetailTemplate`; `.Events(`; `k-` classes in the application's own
CSS and scripts; the jQuery and Bootstrap versions; the number of views.

## Guides, written once by a capable model

1. Rules, definition of done, browser baseline.
2. The input rewrite tool and its exceptions.
3. Grid server contract.
4. Standard grid.
5. Grouped, editable and detail-row grids.
6. Lookups and cascades.
7. Modals, report page layout, tabs, tooltip, menu.
8. Upload.
9. Removing Kendo JavaScript, CSS and the package itself.
