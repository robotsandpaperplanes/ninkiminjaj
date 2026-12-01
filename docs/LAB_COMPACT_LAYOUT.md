# Compact LAB System Overview

Implemented in the existing `feat/system-overview` worktree at `/Users/js/Documents/ninkiminjaj-overview`. Runtime changes for this request are limited to `src/on-prem/lab/Overview.tsx`. New documentation: `docs/LAB_COMPACT_LAYOUT.md`. Earlier uncommitted LAB work remains present.

## Composition

Full page: requested compact header and last recorded timestamp; status informer with actionable-issue count; three consolidated KPIs; priority issues and license/certificate dates; compact product rows; infrastructure summary, component breakdown/details and snapshot readiness; up to five Solution operations; up to five actual Network/License/Certificate configuration-operation records. No invented state-transition feed is generated.

Preview: compact informer; product/active-operation summary row; top three issues with full-view link; four mutually exclusive component-state counts; latest actual operation with detail action; snapshot readiness. The former long product list and nested KPI cards were removed.

## Actual-content responsive strategy

The full Overview establishes a named inline-size container. Columns respond to this container, not the viewport:

| Content width | KPIs | Major widgets |
| --- | --- | --- |
| Below 520px | 1 | 1 |
| 520–999px | 2 | 1 |
| 1000–1039px | 3 | 1 |
| 1040px and above | 3 | 2 |

Product rows establish their own container: one column below 560px, two from 560px, and at most three from 1000px. Their icon, product name and readable status share a compact row, with natural wrapping and no fixed clipping height. Main gaps are 16px, product gaps 8px and widget padding 16px. KPI padding is 12px and numeric typography uses the theme h5 role. The mobile informer action moves below its text, fixing a cramped390px layout found during review.

Existing380px preview width, independent scrolling,1600px default visibility, temporary Drawer behavior, full-route suppression and disabled toggle remain unchanged. The full Overview cannot coexist with an open preview by design. Narrow navigation retains the existing temporary sidebar.

## Shared data and metric sources

Both presentations still use the same `dashboardModel`, `deriveOverview`, LAB session snapshots, status classification and metadata. No seed, model, persistence namespace, operation algorithm or shell was edited.

- Products: installed product areas from the existing product-installation and Solution inventories, preserving separate Disk/Documents and Mail/Calendar navigation.
- Components: actual Solution inventory length; running count from aggregate state; errors from confirmed unavailable nodes or failed settled checks.
- Infrastructure: unique Servers registry hosts; supporting active-operation count from existing pending/running records.
- Preview component counts: mutually exclusive error, running, stopped and unconfirmed categories from the same existing component view; no overlapping progress percentages.
- Dates, activity and operation rows: real existing records and Moscow timestamps; snapshot readiness retains the existing verification model.

Existing outlined local product SVG mappings and MUI outlined category/status icons are reused. Success uses check/green, confirmed error uses error/red, partial/warning uses amber, transitional information uses blue, and unknown uses help/neutral. Unknown license dates now explicitly say that the deadline is unconfirmed.

Every product/issue row retains its existing navigation or operation-detail callback. “Все операции” opens Solution Management, where its existing history resides. No dangerous direct operational action was introduced.

## Design and visual QA

Applied the installed Product Design index/audit guidance to screenshot-based hierarchy, density, wrapping, action and semantic review. Used the in-app browser, including its viewport capability. The specialized `qa_reviewer` performed a read-only implementation review; no `ui-visuals` agent was defined in the inspected project instructions. Product Design preflight reported no saved context. The existing rendered dashboard and pasted composition requirements grounded the redesign; no newly supplied conceptual image was attached to this request.

1. Existing full dashboard: reviewed; four-column KPI layout and long preview product list identified for correction.
2. Full Overview: inspected at1920,1600,1440,1280,1024,768 and390px. Layout remained readable; the390px informer action needed wrapping and was corrected/reinspected.
3. Docked preview: inspected at1920px with expanded left navigation; concise summary and count list visible.
4. Temporary preview: inspected at1280px; measured380px paper, no horizontal preview or page overflow. Open/close controls worked.
5. Light theme: inspected full Overview at1280px; semantic status and text remained legible. Viewport override reset and completed Overview left available in the in-app browser.

Measured full content widths were1592,1272,1112,952,736,720 and358px respectively. KPI columns were3,3,3,2,2,2,1; major-widget columns were2,2,2,1,1,1,1. No global horizontal overflow was detected at any required width. QA found no material grid/CTA issues; its minor unknown-license-label finding was corrected. Screenshot review does not certify complete accessibility or cross-browser behavior.

## Verification and boundaries

Production TypeScript/Vite build passed. All100 model tests and existing static/routed renders passed; whitespace validation passed. Existing bundle-size warning remains. No dependencies were added. This request changes no Cloud/Standard source, routing, header, sidebar, mutable isolation or operational workflow. `migration/on-prem/` remains untouched. This is a LAB experiment, not an ARC-A-2383 requirement.

CPU/RAM/disk utilization, uptime history, verified host telemetry, certificate validity/deadlines and independent product-readiness probes are unavailable in the existing model; those widgets/claims remain omitted or explicitly unconfirmed. Recent configuration operations are labeled as records rather than fabricated incidents. No maintenance schedule or backend integration was added.
