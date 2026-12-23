# Admin UI public API

Import the components and their public types from `src/admin-ui`. Render them under the same MUI provider used by the app. Each component's source is the authoritative TypeScript definition. Stable string IDs are unique within each collection, including search results across groups and sidebar items across branches.

| Component and types | Inputs and states | Events and integration |
| --- | --- | --- |
| `AdminPageLayout` · `AdminPageLayoutProps`, `AdminPageTabs` | `title`, optional `caption`, `actions`, `titleRef`, `breadcrumb`, `tabs`, and `children`. Breadcrumb accepts a link or nonempty array of links with `label`, `href`, optional `onNavigate`. `adminPageFrame` provides responsive frame styles for the host. | `tabs` accepts MUI value, change handler, accessible label and children. The host renders matching content and may focus the heading with the supplied ref. Breadcrumbs preserve modified and middle-click navigation. |
| `AdminPageHeader`, `AdminBreadcrumb` · `AdminPageHeaderProps`, `AdminBreadcrumbProps`, `AdminBreadcrumbLink` | Responsive heading with caption and actions, plus a standalone ordered trail of ancestor links. | Breadcrumbs use real links. Optional `onNavigate` handles ordinary clicks and keyboard activation while preserving native modified clicks. |
| `AdminAppHeader` · `AdminAppHeaderProps` | `appearance` selects the logo asset. `position` defaults to static; optional `menuControl`, `modeControl`, `search`, and `actions` slots compose the header. | Slot owners handle click, permission, and route logic. The host reserves space when using a fixed header. |
| `AdminSidebar` · `AdminSidebarProps`, `SidebarLink`, `SidebarBranch`, `SidebarWidth` | Labelled groups contain links and optional expandable branches. Each link has a real `href` and may have an icon or external marker. `width` selects the observed desktop variant. `activeId` and `expandedIds` are controlled. | `onToggle(id, expanded)` requests a new expansion state. `onNavigate` intercepts ordinary internal link activation. External links open in a separate tab. Place the sidebar inside a bounded container for independent scrolling and inside the host's temporary Drawer on phones. |
| `AdminTabs` · `AdminTabsProps` | `label`, `items` of `{ id, label, content, disabled? }`, current `value`, optional `keepMounted`. Panels are linked to tabs by ARIA IDs. | `onChange(id)` requests the next value. Use `keepMounted` if hidden panels contain in-progress local edits. |
| `GlobalSearch` · `GlobalSearchProps`, `SearchGroup`, `SearchResult` | `open`, `query`, grouped results with ID, title and optional description/icon, `loading`, `error`, optional `shortcut` (`control` or `meta`). The most recent valid active option receives visual focus. | `onOpenChange`, `onQueryChange` and `onSelect` are caller-owned. Arrow keys move through the supplied result sequence and Enter selects. Select closes the panel and sends the selected result. Mount only one global shortcut listener per workspace. |
| `AdminDataTable<Row>` · `AdminDataTableProps<Row>`, `TableColumn<Row>`, `TableSort`, `TablePaginationState`, `TableSelection<Row>` | `label`, `rows`, `rowId`, and `columns` with `id`, `header`, `cell(row)`, optional `sortable` and `align`. Optional controlled filter, filter slot, sort, pagination, selection, row actions, loading/error, retry, empty/no-match copy and minimum width. Supply at least one column. | Sort and filter callbacks request new state. Pagination is zero-based; `total: -1` denotes unknown count. The caller supplies a valid page and resets or clamps it when results change. Select-all toggles eligible rows on the supplied page, preserves selection outside that page, and emits a new ID set. Exclude row actions and selection for a read-only host. |
| `EntityDetailsDrawer` · `EntityDetailsDrawerProps` | `open`, `title`, optional `summary`, ordered `sections` with ID/title/React content, optional `tabs` using `AdminTabsProps`, `headerActions`, footer `actions`, loading, pending, error, read-only and Save disabling. Save is available only with `onSave` and edit capability. | `onClose` handles close, Escape, backdrop and Cancel. `onSave` requests a save. Pending locks built-in close/save controls. The host disables custom form fields and actions as appropriate, and handles dirty cancellation. |
| `ConfirmationDialog` · `ConfirmationDialogProps` | `open`, `title`, description content, localized defaults for action labels, `destructive`, `pending`, `error`. Initial focus moves to Cancel when enabled. | `onConfirm` initiates work. `onCancel` handles Cancel, Escape and backdrop. Pending locks these actions. Use the same dialog with appropriate labels and copy for an unsaved-changes check. |
| `AdminWorkflowDialog` · `AdminWorkflowDialogProps`, `WorkflowStep`, `WorkflowStatus`, `WorkflowAction` | `open`, `title`, optional `caption`, ordered `steps` with unique IDs, `activeStep` matching one ID, and current-step `children`. Pass `error` for a blocking or recoverable validation message. A busy `status` has a title, optional description, and optional percentage from 0 to 100. A result `status` carries a title and an outcome of success, partial, error, or unknown. | Primary, secondary, Back, and dismiss actions take labels, callbacks and optional disabled state. Busy disables advance, Back and secondary actions. Supply an enabled dismiss action to allow Escape, backdrop and close while an independent operation runs. The caller owns validation, acknowledgement, operation identity, retry eligibility and history. |
| `EntitySummary` · `EntitySummaryProps`, `DetailField`, `DetailStatus` | `title`, optional subtitle, avatar, status chip, metadata fields, related fields and actions. | Supply values, links and optional actions from the feature. Status text and color come from the caller. |
| `EffectivePermissionsView` · `EffectivePermissionsViewProps`, `EffectivePermissionRow`, `PermissionSource` | Rows carry the resolved status, inherited state, sources, individual override and optional override action. View props include `readOnly`, loading, error and retry. | The host supplies override actions only where available and receives intent through row callbacks. Read-only suppresses the action column. |
| `AuditEventDetails` · `AuditEventDetailsProps`, `AuditChange` | Actor, target, formatted timestamp with optional machine-readable datetime, event type and result. Optional event ID, before/after changes, structured metadata, actions and notice. | Embed in a dialog, drawer or page. Set heading level to match the surrounding heading structure. The caller maps event semantics and relevant metadata. |

Example integration for a server-paginated table:

```tsx
<AdminDataTable
  label="Учётные записи"
  rows={pageResult.rows}
  rowId={row => row.id}
  columns={accountColumns}
  pagination={{
    page: query.page,
    pageSize: query.size,
    total: pageResult.total,
    onPageChange: page => setQuery(previous => ({ ...previous, page })),
  }}
  loading={isLoading}
  error={errorMessage}
  onRetry={reload}
/>
```

The account row type, fetch lifecycle, and response mapping live in the consumer. This example assumes a count is available. See [architecture](UI_ARCHITECTURE.md) for the adoption boundary and [inventory](COMPONENT_INVENTORY.md) for the mode-specific mapping and deferred workflows.
