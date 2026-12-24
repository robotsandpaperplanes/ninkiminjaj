# Admin UI public API

Import the components and their public types from `src/admin-ui`. Render them under the same MUI provider used by the app. Each component's source is the authoritative TypeScript definition. Stable string IDs are unique within each collection, including search results across groups and sidebar items across branches.

| Component and types | Inputs and states | Events and integration |
| --- | --- | --- |
| `AdminPageLayout` · `AdminPageLayoutProps`, `AdminPageTabs` | `title`, optional `caption`, `actions`, `titleRef`, `breadcrumb`, `tabs`, and `children`. Breadcrumb accepts a link or nonempty array of links with `label`, `href`, optional `onNavigate`. `adminPageFrame` provides responsive frame styles for the host. | `tabs` accepts MUI value, change handler, accessible label and children. The host renders matching content and may focus the heading with the supplied ref. Breadcrumbs preserve modified and middle-click navigation. |
| `AdminPageHeader`, `AdminBreadcrumb` · `AdminPageHeaderProps`, `AdminBreadcrumbProps`, `AdminBreadcrumbLink` | Responsive heading with caption and actions, plus a standalone ordered trail of ancestor links. | Breadcrumbs use real links. Optional `onNavigate` handles ordinary clicks and keyboard activation while preserving native modified clicks. |
| `AdminAppHeader` · `AdminAppHeaderProps` | MTS Link or corporate branding, shared selector, responsive toolbar, and independently configurable actions. | See [AdminAppHeader](#adminappheader) for the action and composition contracts. |
| `AdminSidebar` · `AdminSidebarProps`, `SidebarLink`, `SidebarButton`, `SidebarBranch`, `SidebarAction`, `SidebarTrailingElement`, `SidebarWidth` | Labelled groups contain destinations and expandable branches. Rows accept a leading `icon` and an optional trailing element. `activeId` and `expandedIds` are controlled. | See [AdminSidebar](#adminsidebar) for destination, action, and responsive behavior. |
| `AdminTabs` · `AdminTabsProps` | `label`, `items` of `{ id, label, content, disabled? }`, current `value`, optional `keepMounted`. Panels are linked to tabs by ARIA IDs. | `onChange(id)` requests the next value. Use `keepMounted` if hidden panels contain in-progress local edits. |
| `GlobalSearch` · `GlobalSearchProps`, `SearchGroup`, `SearchResult` | `open`, `query`, grouped results with ID, title and optional description/icon, `loading`, `error`, optional `shortcut` (`control` or `meta`). The most recent valid active option receives visual focus. | `onOpenChange`, `onQueryChange` and `onSelect` are caller-owned. Arrow keys move through the supplied result sequence and Enter selects. Select closes the panel and sends the selected result. Mount only one global shortcut listener per workspace. |
| `AdminDataTable<Row>` · `AdminDataTableProps<Row>`, `TableColumn<Row>`, `TableSort`, `TablePaginationState`, `TableSelection<Row>` | `label`, `rows`, `rowId`, and `columns` with `id`, `header`, `cell(row)`, optional `sortable` and `align`. Optional controlled filter, filter slot, sort, pagination, selection, row actions, loading/error, retry, empty/no-match copy and minimum width. Supply at least one column. | Sort and filter callbacks request new state. Pagination is zero-based; `total: -1` denotes unknown count. The caller supplies a valid page and resets or clamps it when results change. Select-all toggles eligible rows on the supplied page, preserves selection outside that page, and emits a new ID set. Exclude row actions and selection for a read-only host. |
| `EntityDetailsDrawer` · `EntityDetailsDrawerProps` | `open`, `title`, optional `summary`, ordered `sections` with ID/title/React content, optional `tabs` using `AdminTabsProps`, `headerActions`, footer `actions`, loading, pending, error, read-only and Save disabling. Save is available only with `onSave` and edit capability. | `onClose` handles close, Escape, backdrop and Cancel. `onSave` requests a save. Pending locks built-in close/save controls. The host disables custom form fields and actions as appropriate, and handles dirty cancellation. |
| `ConfirmationDialog` · `ConfirmationDialogProps` | `open`, `title`, description content, localized defaults for action labels, `destructive`, `pending`, `error`. Initial focus moves to Cancel when enabled. | `onConfirm` initiates work. `onCancel` handles Cancel, Escape and backdrop. Pending locks these actions. Use the same dialog with appropriate labels and copy for an unsaved-changes check. |
| `AdminWorkflowDialog` · `AdminWorkflowDialogProps`, `WorkflowStep`, `WorkflowStatus`, `WorkflowAction` | `open`, `title`, optional `caption`, ordered `steps` with unique IDs, `activeStep` matching one ID, and current-step `children`. Pass `error` for a blocking or recoverable validation message. A busy `status` has a title, optional description, and optional percentage from 0 to 100. A result `status` carries a title and an outcome of success, partial, error, or unknown. | Primary, secondary, Back, and dismiss actions take labels, callbacks and optional disabled state. Busy disables advance, Back and secondary actions. Supply an enabled dismiss action to allow Escape, backdrop and close while an independent operation runs. The caller owns validation, acknowledgement, operation identity, retry eligibility and history. |
| `EntitySummary` · `EntitySummaryProps`, `DetailField`, `DetailStatus` | `title`, optional subtitle, avatar, status chip, metadata fields, related fields and actions. | Supply values, links and optional actions from the feature. Status text and color come from the caller. |
| `EffectivePermissionsView` · `EffectivePermissionsViewProps`, `EffectivePermissionRow`, `PermissionSource` | Rows carry the resolved status, inherited state, sources, individual override and optional override action. View props include `readOnly`, loading, error and retry. | The host supplies override actions only where available and receives intent through row callbacks. Read-only suppresses the action column. |
| `AuditEventDetails` · `AuditEventDetailsProps`, `AuditChange` | Actor, target, formatted timestamp with optional machine-readable datetime, event type and result. Optional event ID, before/after changes, structured metadata, actions and notice. | Embed in a dialog, drawer or page. Set heading level to match the surrounding heading structure. The caller maps event semantics and relevant metadata. |

## AdminAppHeader

`AdminAppHeader` uses the surrounding MUI theme. Match the optional `appearance` prop to the theme mode when supplying it explicitly. `onAppearanceChange(next)` requests a new preference from the host. The same callback serves the toolbar toggle and the profile appearance menu. `position` defaults to `static`. Reserve header space when using `fixed`, including for configurations that wrap.

| Area | Props and behavior |
| --- | --- |
| Branding | `brand` defaults to `{ type: 'mts-link' }`. Use `{ type: 'corporate', customLogoSrc, customLogoAlt }` for a logo bounded by a 32px height and a responsive maximum width. An empty or failed image falls back to MTS Link. |
| Mode and navigation | `mode`, `onModeChange(mode)`, and optional `onComponents()` use the shared selector. `mobileNavigation` accepts `onOpen`, optional `open`, and the controlled region's ID as `controls`. `modeControl` and `menuControl` can override the standard controls. |
| Appearance and notifications | `showThemeToggle` and `showNotifications` both default to true. Use `onAppearanceChange` and `onNotificationsClick` to handle actions. Notifications follow the application breakpoint and are hidden below 600px. |
| Scenarios and search | Set `prototypeScenarios` and `search` to the host's compositions. `showPrototypeScenarios` and `showGlobalSearch` default to the presence of the corresponding slot. Pair `GlobalSearch.renderTrigger` with `AdminHeaderSearchTrigger` for the responsive label and shortcut hint. The search owner handles Ctrl/Command+K and the search dialog. |
| Profile | `showProfile` defaults to true. `profile` accepts custom `avatar` content and `label`. Supply `open` and `onOpenChange` to control the menu. `menuContent` accepts menu content or a function that receives a close callback. |
| Employee and Overview | `showAddEmployee` and `showSystemOverview` default to false. The icon-only Employee action calls `onAddEmployeeClick()`. `systemOverview` accepts `open`, `disabled`, `onToggle()`, and an optional controlled region ID. |
| Contextual actions | `actions` is an optional slot beside the appearance toggle for controls owned by the active page. |

The default Storybook examples use the actual shared selector and brand. Cloud adds global search, Standard On-Prem uses scenarios and local section search, and LAB adds global search and the Overview action. The prototype's Accounts page supplies the icon reference for the optional Employee action. A separate On-Prem story demonstrates it. The stories allow independent visibility overrides, session-only PNG/JPEG/SVG upload, and configuration through Controls.

The toolbar retains the application's 64px minimum content height, with a 1px divider. Below 600px the default brand uses the mark alone. Below 768px global search uses the icon alone. Below 900px the mobile navigation trigger can appear. If the identity and actions cannot fit together, the actions flow onto a second right-aligned row at full size. Hosts adopting very dense configurations should measure the rendered height when allocating space for a fixed toolbar.

## AdminSidebar

Use `href` for a native destination and `onNavigate` to handle ordinary internal activation through the host router. Modified clicks retain native link behavior. Rows with an `onNavigate` callback alone render as buttons. Rows with neither render as unavailable. Give an unavailable row a `description` to expose a focusable explanation. External links open in a separate tab. Use `trailingIndicator` for decorative artwork.

Set `showIcons` to hide the leading icons. Use `trailingElement` with one of five types.

- `{ type: 'hidden' }` leaves the right side empty.
- `{ type: 'action', label, icon, onClick, disabled? }` renders an independent button on the right. Cloud uses **Добавить сотрудника** for Employees. Both server modes use **Добавить аккаунт** for Accounts. The action leaves selection and navigation alone.
- `{ type: 'expand' }` renders a branch disclosure chevron. Put it on a `SidebarBranch` with child items; `expandedIds` and `onToggle` control expansion. Branches show the chevron by default.
- `{ type: 'redirect' }` shows the existing Products redirect icon on a destination row. Supply the actual link or navigation callback as usual.
- `{ type: 'warning', label }` shows a filled exclamation circle in `error.main`. The localized label is available through the hover tooltip and the row's accessible description.

Existing `action` and `trailingIndicator` props retain their behavior when `trailingElement` is omitted. Use `onToggle(id, expanded)` to update the controlled branches. `renderBranchIndicator` allows the caller to supply the mode's chevron.

All populated trailing elements use the same centered 24px icon box inside a 40px slot (44px for coarse pointers). Long labels wrap with their leading icons aligned to the first line. On pointer hover, the background of a row with an action spans both the label and button. The button also has its own hover highlight.

The rail is 240px by default. From 1440px, `width="cloud"` uses 320px and `width="lab"` uses 280px. Place the rail in a bounded container to enable independent scrolling. The host can use a temporary Drawer below 900px, as the Storybook examples do. The examples use the application's navigation definitions and record the add action in Storybook.

Hosts can set `idPrefix` to keep navigation landmark IDs stable and use `ref` and `onScroll` to restore scroll position. Set `highlightCollapsedBranch` to `false` when only directly selected destinations should be highlighted.

## AdminDataTable integration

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
