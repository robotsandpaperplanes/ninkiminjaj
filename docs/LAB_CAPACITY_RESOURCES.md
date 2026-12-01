# LAB capacity, resource monitoring and service controls

## Scope and implementation

Implemented in the existing `feat/system-overview` worktree at `/Users/js/Documents/ninkiminjaj-overview`. This extends the previously implemented LAB Overview. Cloud and Standard On-Prem retain their current pages, data and operations. Earlier uncommitted LAB/header work remains in this worktree.

The full page now combines overall status, three compact KPIs, prioritized attention, license utilization, resource summaries, product/component status, existing operations, maintenance information and one grouped resource table. A shared service-details Drawer offers State, Resources, Settings and Operations tabs. The compact preview uses the same selectors and widgets for meeting capacity, CPU/RAM, critical storage risks, top-three attention items, component counts and latest operation. It contains no disruptive controls.

The existing content-container breakpoints, maximum three KPI columns, maximum two major columns, maximum three product columns, sidebar dimensions, 380px preview, 1600px preview default, temporary preview behavior, disabled full-page preview toggle and LAB routing remain intact. Resource-table overflow is confined to its own scroll container.

## Data contracts and experimental assumptions

Operational states, inventories, service dependencies, installed-product availability, current license limits and operation history come from existing LAB feature-owner snapshots. Missing product-readiness probes, certificate validity/deadlines and telemetry remain unconfirmed. Existing diagnostic samples do not establish matching guest resource allocation definitions; they are not silently joined to the Solution inventory. Cloud event monitoring does not provide an approved LAB meeting-to-server relationship.

`resource-model.ts` supplies a small fixed LAB-only illustrative resource snapshot dated `2026-11-30T12:00:00+03:00`. It is restricted to nodes in the current inventory; unavailable nodes and unknown allocation profiles have no sample. Scenarios are normal, localized overload, incomplete data and reached meeting capacity. Values do not fluctuate or poll. The shared scenario owner persists only `mts-link-on-prem-lab-monitoring-demo-v1`, tolerates unavailable storage and remains independent of existing feature reset owners.

- CPU: sum of used vCPU equivalents divided by sum of allocated vCPU capacity. The 2-vCPU/90% plus 8-vCPU/20% example yields 34%. This represents allocated guest vCPU capacity, not physical host utilization or equivalent performance across different processors.
- RAM: sum of compatible illustrative guest used/allocated memory, in GiB. It is not physical host memory consumption.
- Service attribution: equal shares within each guest for illustration only. Shares conserve guest totals; they are not measured container usage. A stopped service may retain a value in this dated illustrative snapshot; the details explicitly disclose that it is not a current measurement.
- Product attribution: each service is assigned once. Ambiguous/shared dependencies use one shared-services group rather than being duplicated for every product. Incomplete product groups remain unknown.
- Storage: one unique illustrative logical shared pool. It is counted once. Guest disks and physical free capacity are never summed; per-service/per-VM storage is unavailable.
- Coverage: observed/current-inventory VM counts. Missing measurements are excluded from aggregate denominators, never converted to zero. Warning/critical entity counts expose localized pressure even when the aggregate is low.
- Thresholds: 80% warning and 95% critical resource values are experimental LAB assumptions. Resource warnings indicate possible risk, not confirmed outage, sustained utilization, or participant-connection causality.
- Capacity: current limits come from existing license rows. Illustrative consumption is 380 for Meetings, 420 for Chats, 400 for Platform and 175 for Boards. Meetings uses participants in one demo meeting; other current rows use users in the demo configuration. These are explicitly experimental units requiring product confirmation, not approved production licensing semantics. Remaining = max(0, limit minus illustrative consumption); percentage = illustrative consumption / current limit. The demo warning begins at 80%; reached/exceeded current limits show red, unknown consumption/limits remain gray. The reached-limit scenario sets meeting consumption to its current limit.

License validity/deadlines and illustrative consumption remain separate. No large-event readiness guarantee, licensing purchase flow, real telemetry backend, historical chart, invented measurement history or automatic repair was introduced.

## Service operations and investigation

Service links from product/component rows, resource rows and service-specific attention share one details experience. Individual on/off/restart actions use existing `buildPlan` targets (`service:<id>`), current availability, no-op/restart checks and external dependency blockers. Unsupported/busy actions are disabled with existing blocker explanations. Actions open the existing Solution Management composer with the service selected: impact review, explicit acknowledgment and confirmation, execution progress, result and durable LAB history are reused. The composer duplicate-start guard resets for each new service intent.

The prototype has an existing synthetic administrator context and no production service-operation authorization contract. No Cloud RBAC mapping or fabricated permission policy was introduced. The UI explicitly states that execution is demonstrational and real-server authorization is not connected. Production integration must supply approved authorization checks before enabling real execution.

Settings and diagnostics navigate to supported existing pages; the dashboard duplicates no configuration editors. Service history filters actual Solution operations and opens their existing report. Whole-installation shutdown/startup and snapshot checks remain in Solution Management.

Attention combines actual component/operation/license signals and explicitly illustrative resource/capacity signals. Severity ordering separates confirmed failures, reached capacity, warnings and unknown coverage. Reached capacity sorts ahead of deadline errors so it remains visible in the compact preview. An unavailable component and its matching latest failed operation do not produce duplicate attention items; the operation remains in history. Unknown observation times are shown as unavailable rather than replaced with current time.

## Files in this iteration

Created:
- `src/on-prem/lab/resource-model.ts`
- `src/on-prem/lab/MonitoringState.tsx`
- `src/on-prem/lab/dashboard-ui.tsx`
- `src/on-prem/lab/OperationalWidgets.tsx`
- `scripts/test-lab-resources.mjs`
- `docs/LAB_CAPACITY_RESOURCES.md`

Updated:
- `src/on-prem/lab/Overview.tsx`
- `src/on-prem/lab/dashboard-model.ts`
- `src/on-prem/lab/session.tsx`
- `src/App.tsx` (shared monitoring owner, LAB scenario entries and service-intent handoff)
- `src/on-prem/SolutionManagement.tsx` (consume LAB service intent using existing composer)
- `package.json` (include resource regression tests)
- `docs/INTEGRATION.md` (reference this iteration)

MUI Paper, Stack, Typography, Chip, Tabs, Table, TableSortLabel, Collapse, Drawer, Alert, Button and LinearProgress follow existing patterns. Styles use semantic `text.secondary`, `divider`, `action.hover`, `success`, `warning`, `error` and `info` theme roles. No global token changes or dependencies were added. Sidebar icons, shared header actions and Cloud/Standard behavior are unchanged by this iteration.

## Verification

- Project test suite: 109 model tests passed, zero failures, plus existing static, routed and product render checks. Nine resource regression tests cover weighted aggregation, deterministic inventory scoping, attribution conservation, shared grouping, localized pressure, coverage/unknown data, capacity units/limits, service preflight, issue priority and deduplication.
- TypeScript and production Vite build passed. Existing bundle-size advisory remains (approximately 1.404MB before gzip).
- Whitespace validation passed.
- Browser: normal, localized overload, incomplete-data and reached-capacity scenarios inspected. Meeting reached capacity led the attention list; incomplete capacity was gray/unknown and coverage was 9/10; 97% local CPU remained visible despite 40.4% aggregate CPU.
- Browser: service stop, start and restart each completed successfully through impact review and confirmation. A subsequent action completed without reloading. Overview showed stopped/running state and actual history. Standard On-Prem retained no LAB operation records.
- Browser: resource search, product/server/service grouping, CPU sorting, shared-dependency expansion and service details verified.
- Browser: full dashboard and temporary compact preview inspected in dark theme; light theme restored. No browser console errors observed.
- Responsive DOM checks at 1920, 1600, 1440, 1280, 1024, 768 and 390px found no horizontal page overflow. The 900px resource table scrolls internally at narrower widths. Screenshot review covered wide, medium and narrow layouts; viewport override was reset.
- Read-only architecture and QA review informed service-contract reuse and regression corrections. These checks do not certify every browser, keyboard sequence or production authorization flow.
