# LAB operational dashboard redesign

Implemented in the existing `/Users/js/Documents/ninkiminjaj-overview` worktree on `feat/system-overview`. This is a LAB-only experiment, not an ARC-A-2383 requirement.

## Changes and shared architecture

Replaced the text-heavy Overview composition with a compact installation summary, numeric KPI cards, navigable product tiles, expandable component status, operation progress/results, infrastructure, activity, attention and maintenance sections. The preview has its own composition: summary, three compact KPIs, top three issues, compact product list, latest operation and snapshot readiness. It excludes the full infrastructure/license/activity sections.

New: `src/on-prem/lab/dashboard-model.ts`. Modified: `src/on-prem/lab/Overview.tsx`, `scripts/test-lab.mjs`. This reference is `docs/LAB_DASHBOARD_REDESIGN.md`.

Both presentations consume the same reactive LAB session snapshots through `dashboardModel`, which extends existing `deriveOverview`. No operational owner, seed, workflow, storage namespace, shell, route, sidebar, breakpoint or toggle implementation was changed by this redesign. Cloud and Standard On-Prem implementations are unchanged by this task; the older uncommitted LAB architecture remains in the feature worktree.

## KPI sources

| KPI | Calculation |
| --- | --- |
| Installed product areas | Installed ancillary product catalog plus operational inventory areas for Meetings, Chats, Platform, Monitoring and WRC; Disk/Documents and Mail/Calendar stay separate |
| Component errors | Explicit unavailable solution nodes or failed checks from the latest settled Solution operation |
| Active operations | Existing merged operational records in pending/running state |
| Registered hosts (full only) | Distinct host names in Servers registry |

Ancillary administration availability remains explicitly labeled as administration availability; it is not joined to independent operational fixtures. Meetings and other operational product tiles reflect owned components and modeled dependencies without claiming verified product readiness.

## Widget sources and semantics

Installation status and component breakdown use Solution inventory and state. Active progress counts settled targets from the actual Solution operation, never elapsed-time estimates. Result-distribution chips count actual existing merged operation records; no charting dependency or fabricated series is added. Recent activity retains existing timestamps and detail requests. Infrastructure distinguishes role records, unique hosts, UP status, ACTIVE state, and independent unavailable Solution nodes. Snapshot readiness still requires the original whole-solution shutdown checks. Licenses use actual entitlement dates against the Moscow calendar date. The header labels the latest record time, not a fictional monitoring refresh time.

Green with check icon means explicitly available administration, running components at component level, successful operations or verified snapshot checks. Red with error icon means confirmed unavailable nodes/products, failed checks/operations or expired licenses. Amber with warning icon means partial results, approaching expiration or incomplete preparation. Blue with information icon means pending/running operations. Gray with question icon means unknown/unverified state or neutral execution state. Mixed and unknown operational states do not imply product availability. Each colored status has text and a semantic icon; metrics carry explicit labels and category icons.

## Local iconography

Uses existing outlined SVG assets for videocam, forum, view_kanban, data_usage, docs, mail, calendar_month, shield, troubleshoot and sync. The same mapping serves full and preview tiles. Existing MUI outlined icons supply status and KPI categories; no new package, remote font or unrelated icon library was added.

## Actions

Primary actions navigate to LAB Solution Management and Logs & Diagnostics. Tiles navigate to Meetings media, Chats settings, Boards organizations, Disk employees, Documents access, Mail people, Calendar resources, Solution or Logs as appropriate. Infrastructure opens Servers; license and certificate links open their existing pages. Operation actions pass the actual selected record to the existing detail workflow. No restart, shutdown, repair or snapshot execution action was introduced.

## Verification

- Production build and TypeScript check passed. Existing large-chunk warning remains (~1,386kB JS / 395kB gzip).
- All 100 model tests and existing static/routed renders passed. New scenario assertions cover normal execution, unavailable product administration, critical/partial/verification failures, unknown state and verified readiness.
- Visually inspected full Overview screenshots at 1920, 1600, 1440 and 1024px; also captured 768px. Inspected the docked preview at 1920px, temporary drawer at 1440px and light dashboard. No horizontal page/panel overflow detected in these checks.
- Narrow composition prioritizes the attention column before product details. Existing full-page preview suppression and disabled header toggle are retained.
- Review caught and corrected a Node-render-incompatible icon import and inaccurate mixed/unknown-state labels. Console inspection showed development information messages only.
- Existing shell, mutable isolation, navigation and operational workflows were preserved by limiting runtime edits to LAB Overview and its derived selector.

## Data limits

No uptime, SLA, live host probes, independent product readiness or certificate-expiration metadata exist in these sources. Those claims/widgets are omitted or explicitly unconfirmed. No decorative time series, random polling or inferred VM health was introduced. Product catalog and Solution inventory retain separate fixture semantics. UI inspection used Chromium; scenario semantics were checked through deterministic model tests rather than exhaustive browser execution of every scenario.
