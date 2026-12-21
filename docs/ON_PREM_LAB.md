# On-Prem LAB implementation

Implemented on `feat/system-overview` in `/Users/js/Documents/ninkiminjaj-overview`, based on `339f74f`.

## Architecture and feature boundaries

One React/MUI application now offers exactly three administration modes. Cloud uses its existing implementation. Standard On-Prem remains the control. `Серверное (LAB)` reuses `OnPremAdmin`, every existing On-Prem page, the operation models, forms, fixtures, theme and navigation definitions through explicit LAB configuration. No page directory or dataset was copied.

Standard and LAB have separate stable React page instances. Drafts and operation clocks remain mounted across section and mode changes. `ProductInstallationVariant` supplies each instance with its own installation configuration. The active sidebar consumes the selected environment's configuration. Cloud has its original state and visibility boundary.

System Overview is user-approved experimental LAB functionality. It is not an ARC-A-2383 requirement. No story requirements or historical files in `migration/on-prem/` were changed. No backend monitoring, hypervisor or snapshot API was introduced.

## Routes and switching

- Cloud routes remain `/cloud/...`.
- Standard routes remain `/on-prem/...`.
- Every existing On-Prem section is also available at `/on-prem-lab/...`.
- The full Overview is `/on-prem-lab/overview`. `/on-prem/overview` and `/cloud/overview` are rejected.
- `/on-prem-lab` uses the existing Certificates default.
- Switching between server variants preserves the current section and Network tab. Overview falls back to Certificates in Standard. Matching Cloud sections are preserved, including Employees/Accounts; other transitions use the destination's existing remembered/default route.
- URLs determine the mode on refresh. The existing History API adapter handles Back/Forward. Separate tabs can use the two namespaces concurrently.
- Production hosting still needs the existing SPA fallback to `index.html`.

The existing selector component, styles, menu and original `Облако`/`Сервер` labels were preserved; only the LAB option was added. Existing On-Prem has no global Search control. The new Overview icon sits between Notifications and the existing nine-dot scenario/application-menu control. On full Overview, the nine-dot menu opens existing feature sections for scenario selection.

## LAB layout

The existing sidebar width is 240px. At 1440px and above, LAB uses 280px and Cloud uses 320px. Cloud and LAB administration pages use the shared page frame with 40px desktop padding and a 1500px content cap. The LAB System Overview uses the available width with 24px desktop padding. Standard On-Prem retains its existing 40px desktop padding and 1500px content cap.

The 380px preview belongs to the application shell. Its paper starts below the 64px header, has a semantic surface and divider, and scrolls independently. It uses the same component in docked and temporary presentations. Scroll is restored when MUI attaches a different Drawer paper at the breakpoint.

| Viewport | LAB navigation | Preview without a manual preference |
| --- | --- | --- |
| 1920 / 1600px | 280px | Open, docked; reserves 380px |
| 1599 / 1440px | 280px | Closed; temporary right Drawer on demand |
| 1439 / 1280 / 1024px | 240px | Closed; temporary right Drawer on demand |
| 768px | Existing responsive navigation | Closed; temporary right Drawer on demand |

The existing navigation becomes temporary below the project's 900px `md` breakpoint; it was not redesigned. Temporary Overview does not reserve content width. Close action, header toggle, backdrop and Escape use the MUI Drawer behavior. Underlying page scroll is preserved.

A manual open/close preference is stored in `sessionStorage` as `mts-link-on-prem-lab-overview-open-v1`. It survives navigation, refresh and breakpoint changes in the tab. With no preference, visibility follows the 1600px breakpoint. Full Overview hides the preview, disables its visible header toggle and reserves no right-side width. Leaving it restores the preference. Opening operation details does not overwrite that preference.

## Overview data sources

Both presentations call the same `deriveOverview` selectors and render the same widgets. Feature owners publish their actual state into a LAB-only read-only session registry from `useStoredState`; widgets do not poll storage, own separate mock fixtures, execute operations or synthesize audit events. In-memory changes still publish if persistence is unavailable.

| Widget | Existing authoritative source |
| --- | --- |
| Installation and component states | Solution Management state; `inventoryFor`, `solutionAggregate` |
| Readiness | Latest Solution operation, checks and `currentSnapshotReady` |
| Latest operation and recent activity | Existing Solution, Network, License and Certificates histories/current operations; sorted by recorded Moscow time and deduplicated by operation ID |
| Attention | Current unknown/unavailable managed services, latest unresolved feature operations, known license deadlines, unavailable installed-product administration |
| Infrastructure | Unique hosts and role entries from Servers; node availability from the independent Solution inventory; Network's saved domains on the full page |
| License | Actual current entitlement dates/limits from License state; deadline classification uses the Moscow calendar date |
| Certificates | Existing Certificates section is linked; expiration/validity is explicitly unconfirmed because the model has no expiration metadata |
| Products | Existing ProductInstallation scenario and `productAvailability`; separate from the operational inventory |

Running/stopped component state is not treated as proven product readiness. A stopped installation is not marked snapshot-ready unless every existing readiness requirement passes. Server roles do not imply health, and independent fixture inventories are not silently joined.

Detail links navigate to the existing feature and open its existing history/report dialog. Requests are consumed after opening, so revisiting a history tab does not reopen a closed dialog. No parallel detail workflow was created.

## Mutable state isolation

All existing `useStoredState` owners keep their original schemas, seeds, restoration, sanitization and reset functions. Under `LabSessionContext`, a key beginning `mts-link-on-prem-` is mapped to `mts-link-on-prem-lab-`. Standard keys are unchanged. LAB starts from the same seed functions, not from Standard's current edited working copy.

This scopes Servers, Solution operations/history, Network, License, Certificates, Security, SMTP, Logs, Meetings media, both feature catalogs, product settings and product installation. Branding uses its existing working-copy helpers with an explicitly scoped key. Accounts share an immutable identity seed; mutable view/draft state is held in separate page instances. Sidebar expansion/scroll keys are also separate for LAB. Feature resets retain their existing scope. Theme remains the existing shared preference.

Same-mode browser-tab storage synchronization was not added; the original architecture keeps mounted feature owners in memory. Different modes use independent storage keys and may be compared in separate tabs.

## Build and model verification

- `npm run build`: passed TypeScript (`tsc -b`) and Vite production build after the final scroll fix.
- `npm test`: passed all 99 model tests, including six new LAB tests, and the existing static/routed render suite. The final Employees/Accounts mapping additionally passed the focused LAB suite.
- `git diff --check`: passed.
- No changes under `migration/on-prem/`; no Cloud files, theme or global styles changed.
- Vite still reports the large-chunk warning: approximately 1,362kB JS / 387kB gzip. There are no new dependencies.

## Browser and visual verification

Chromium via the installed Playwright CLI was used for actual UI interactions and screenshots.

- Inspected all eight requested widths: 1920, 1600, 1599, 1440, 1439, 1280, 1024 and 768px. Computed sidebar widths, preview defaults, content margins and absence of page overflow matched the table above.
- Verified exact three-choice selector, section-preserving transitions, deep links, refresh, Back/Forward and simultaneous Standard/LAB tabs.
- Added `lab-only.example.test` through the real LAB server form. Every Standard feature-storage value remained unchanged; the LAB server survived refresh in a separate tab and did not appear in Standard.
- Executed the existing partial-shutdown scenario through confirmation. Its clock continued while Standard was active, Standard Solution state stayed unchanged, and the LAB preview showed actual partial/unverified results on return.
- Verified existing operation-detail dialog navigation, consumed requests, disabled full-page toggle, hidden full-page preview, restored visibility preference and full-page application menu.
- Verified manual closing across resize/refresh, 180px preview-scroll retention across docked/temporary presentation, and 153px underlying page-scroll retention when opening/closing temporary Overview through the header. Escape also passed.
- Checked Accounts, Servers, Network history, Meetings, Chats and Mail tables at 1600, 1024 and 768px. Internal scrolling worked where required; no horizontal page overflow occurred.
- Inspected full Overview in dark desktop and light 768px layouts.
- Compared unchanged baseline `339f74f` against the modified app at 1920px. Standard Solution screenshots are byte-identical. Cloud Groups differs by 23 edge pixels out of 2,073,600, with no visible layout/content change.
- The inspected browser console contains React development-information messages, with no application errors.
- Independent read-only QA review found no outstanding material regression issues after the navigation fixes.

Screenshots delivered alongside this report include `lab-solution-{width}.png` for every required width, `lab-overview-1920.png`, `lab-overview-light-768.png`, `lab-drawer-768.png`, `lab-operation-details.png`, `lab-partial-operation.png`, `lab-server-table-1024.png` and before/after Cloud/Standard comparisons. Some screenshots deliberately retain the synthetic LAB server and partial-failure scenario used for validation.

## Changed files

Created:

- `src/on-prem/lab/session.tsx`: namespace, read-only snapshot registry and operation-detail request context.
- `src/on-prem/lab/overview-model.ts`: shared selectors, classification, source-specific destinations and time ordering.
- `src/on-prem/lab/Overview.tsx`: shared compact/full widgets and responsive MUI Grid.
- `src/on-prem/lab/OverviewPanel.tsx`: application-level docked/temporary right Drawer.
- `src/on-prem/lab/useOverviewPreference.ts`: tab-session visibility preference.
- `scripts/test-lab.mjs`: six focused regression tests.
- `docs/ON_PREM_LAB.md`: this implementation/removal reference.

Modified:

- `src/App.tsx`: explicit LAB shell, stable environment instances, header/navigation/routing integration.
- `src/app/ModeSwitch.tsx`, `src/app/routes.ts`: third choice, namespace and corresponding-section switching.
- `src/on-prem/shared.tsx`: context-scoped persistence/publication and existing-history detail requests.
- `src/on-prem/OnPremAdmin.tsx`: explicit Branding key; existing page reuse.
- `src/on-prem/OnPremSidebar.tsx`: LAB-only Overview entry and saved-navigation namespace.
- `src/on-prem/ProductInstallation.tsx`: independent Standard/LAB owners and stable per-environment values.
- `src/on-prem/SolutionManagement.tsx`, `Network.tsx`, `License.tsx`, `Certificates.tsx`: export existing state types and receive Overview detail requests.
- `src/shared/branding/BrandingPage.tsx`: optional explicit storage key, preserving its default.
- `package.json`: include LAB tests in the existing test command.
- `docs/INTEGRATION.md`: link this isolated experiment reference.

## Known limitations

This remains a frontend mock. No real health probes or snapshot orchestration exist. Certificate expiration cannot be calculated from the available model. Activity covers the four existing operational histories listed above, rather than inventing a comprehensive audit feed. Independent fixture inventories retain their original semantics. Validation used Chromium, not an exhaustive cross-browser/accessibility certification. The existing large-bundle warning remains.

## Removing the experiment

Remove the LAB-specific code rather than rewriting the existing pages:

1. Remove `src/on-prem/lab/`, `scripts/test-lab.mjs`, this document and its integration link; remove the LAB test from `package.json`.
2. In `ModeSwitch.tsx` and `routes.ts`, remove the third mode, LAB namespace, Overview label/section and LAB switching cases. Retain the original Cloud/On-Prem paths.
3. In `App.tsx`, remove LAB imports/session/request state, the LAB page instance, right panel, full Overview/menu/toggle and LAB width/padding branches. Restore the original single On-Prem instance and root ProductInstallation wrapper.
4. In `ProductInstallation.tsx`, remove the second owner and `ProductInstallationVariant`; retain the original installation state/context.
5. In `shared.tsx`, remove LAB namespace/publication and Overview request handling. In the four feature pages, remove the request integration and optional type exports if unused. Keep their original models, workflows and data.
6. In the sidebar, remove the LAB prop, conditional Overview entry/icon and separate key prefix. In `OnPremAdmin`, remove the LAB Branding key override. The optional Branding storage-key prop can remain as a general backward-compatible option, or be removed to restore the previous signature.
7. Optional manual browser cleanup may remove only keys beginning `mts-link-on-prem-lab-` and `mts-link-admin-last-on-prem-lab`. Never clear Standard or Cloud storage. No destructive experiment-deletion control is included in the UI.

The accompanying `mts-link-on-prem-lab.patch` records the complete isolated change against `339f74f`, including new files, for review or reversal before unrelated work is added. No commit, merge or deployment was performed.
