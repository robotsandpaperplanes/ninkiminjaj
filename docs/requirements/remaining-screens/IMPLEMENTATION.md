# Remaining administration screens and shared Branding

## Pre-implementation inventory

The nine files in `src/figma/` were opened before implementation. The current sidebar is authoritative. No On-Prem screenshots are present; On-Prem Branding uses the supplied Cloud structure as explicitly requested. Existing On-Prem administration and Cloud SSO, employees, groups, roles, organization, API and federations are preserved.

| Application | Page / sidebar entry | Initial state | Required work | Reference |
| --- | --- | --- | --- | --- |
| Cloud | Branding / Брендирование | Sidebar only; no route | Create shared template gallery and editor | cloud-branding-main.png |
| Cloud + On-Prem | Branding editor / Брендирование | Missing | Shared fields, validation, preview, Save/Cancel and isolated persistence | cloud-branding-form.png |
| Cloud | Certificate / Сертификат | Sidebar only; no route | Create course certificate appearance form and preview | cloud-certificate.png |
| Cloud | Analytics / Аналитика | Sidebar only; no route | Create counter add/edit and event-code reference | cloud-analytics.png |
| Cloud | Paid events / Платные мероприятия | Sidebar only; no route | Create monthly statistics, totals and sortable table | cloud-paid-events.png |
| Cloud | Integrations / Интеграции | Sidebar only; no route | Create categorized catalog and local request feedback | cloud-integration.png |
| Cloud | Devices / Устройства | Sidebar only; no route | Create search, sorting, add/edit/delete SIP directory | cloud-devices.png |
| Cloud | SIEM / SIEM | Sidebar only; no route | Create local connection configuration | cloud-siem.png |
| Cloud | DLP / DLP | Sidebar only; no route | Create local ICAP connection configuration | cloud-dlp.png |
| On-Prem | Branding / Брендирование | Sidebar only; no route | Connect same Branding component with separate state | cloud-branding-main.png + cloud-branding-form.png |

## Reference interpretation and missing specifications

- Branding's two organization-name examples demonstrate valid/invalid states of one field, not two separate settings. The 32-character limit is visible. The gallery's selected legacy sidebar item conflicts with its content; it is treated as Branding.
- Branding exposes mailing reply address, sender, signature, reminder HTML/macros, external SMTP fields/SSL, webinar names/redirect/social/question options, two logos, pause image, virtual backgrounds, accent color, and additional agreements/required/default checks. Defaults use synthetic content and existing supplied brand assets. No legal consent policy is inferred from these editable mock settings.
- SIEM/DLP transport authentication, delivery, event selection, retention, and enforcement are unspecified. Only local configuration is implemented. DLP's only visible format is `Body`; alternative formats are not invented. Port zero in the legacy screenshot is an incomplete value, not a valid configured endpoint.
- Analytics counter-provider detection rules are unspecified. IDs are treated as non-empty unique strings, without imposing current provider-specific syntax. Goal-table checkboxes have no specified operation and are not turned into invented event-delivery controls.
- Request submission/contact destinations, FAQ URLs and integration installation/authentication contracts are absent. Requests receive explicit local-only feedback; integrations display reference descriptions. No external messages or network operations are sent.
- The Integrations screenshot mislabels the Bitrix section as LMS; it is placed under its visible CRM category. No additional integrations are invented for unseen categories.
- Device form fields are limited to the two visible columns: name and SIP URI. No credentials, dialing, registration, device policy or ownership model is inferred.
- Cloud course certificates are distinct from On-Prem TLS certificates; their pages and data must remain separate.
- No screenshot supports replacing the existing Cloud Security placeholder or implementing additional placeholder sections. No system overview dashboard is introduced.

## Implementation and verification

Implementation was sequential. The existing MUI theme, semantic palette, local typography, shell, navigation, table and portal-visibility conventions are reused. No dependencies or backend APIs were added.

## Final inventory

| Application | Route | Final state | Frontend behavior |
| --- | --- | --- | --- |
| Cloud | `/cloud/branding` | Created | Shared template gallery/editor, create/edit/default selection, validation, image upload/removal, HTML preview, Save/Cancel/discard, scoped reset |
| On-Prem | `/on-prem/branding` | Created | Same shared implementation, independent configuration and reset |
| Cloud | `/cloud/certificate` | Created | Course certificate issuer, logo/background upload/removal, live preview, Save/Cancel/reset |
| Cloud | `/cloud/analytics` | Created | Counter add/edit, duplicate/empty validation, event-code table, local request receipt/reset |
| Cloud | `/cloud/paid-events` | Created | Monthly filter, sortable table, derived totals and empty month |
| Cloud | `/cloud/integrations` | Created | All six referenced categories, 13 catalog entries, detail dialogs and local suggestion receipt |
| Cloud | `/cloud/devices` | Created | Search, name sorting, pagination, add/edit validation, row menus, confirmed delete and reset |
| Cloud | `/cloud/siem` | Created | Enable switch, host/port validation, Save/Cancel/reset |
| Cloud | `/cloud/dlp` | Created | Same connection-field presentation plus the referenced `Body` format; independent Save/Cancel/reset |

Existing pages were preserved. The existing shell, route parser and sidebar destination mappings were extended. No new sidebar sections or nested Branding entries were introduced. Cloud Security remains its existing placeholder because no corresponding reference or approved specification was supplied.

## Shared architecture and state

`src/shared/branding/BrandingPage.tsx` is the single gallery/editor implementation consumed directly by both applications. `BrandingForm.tsx` presents all fields, while `model.ts` owns common types, validation, seed and reminder macro preview. The preview is part of the same shared page; no environment wrappers or parallel page copies are needed.

- Cloud storage: `mts-link-cloud-branding-v1`.
- On-Prem storage: `mts-link-on-prem-branding-v1`.
- Other new Cloud working copies: `mts-link-cloud-course-certificate-v1`, `mts-link-cloud-analytics-v1`, `mts-link-cloud-devices-v1`, `mts-link-cloud-siem-v1`, and `mts-link-cloud-dlp-v1`.
- Saves update in-memory state immediately and attempt browser persistence. Storage failures explicitly report session-only saving. The Cloud state owner stays mounted during unrelated section navigation, matching the stable On-Prem mounts.
- Each new feature's reset restores only its own key. Existing profile reset behavior remains unchanged outside the new pages; new features expose their own scoped reset action.
- SMTP password text is transient and cleared when the editor closes or saves. It is absent from the persisted model.
- Images use local data URLs with an explicit 1 MB per-file prototype limit; formats and size guidance are shown in Russian. Reader callbacks use the latest form state and cancel stale results/removal/unmount updates.
- Reminder HTML is rendered in an iframe with an empty sandbox and restrictive CSP. No script execution or external resource fetching is enabled by this preview.
- Each stable page has a `ModeVisibility` boundary, including dialogs, menus and select popups.

## Reused data and mock boundaries

The existing employee/group/role/organization/installation datasets and their owners are unchanged. These pages do not need a second employee directory. Branding reuses the supplied local MTS Link logo assets; integration cards use existing MUI category icons rather than inventing vendor artwork. New synthetic datasets are limited to four SIP rooms, two reference-style counters, three paid-event rows and the screenshot's integration catalog. The September totals match the reference: revenue 4,000; commission 320; payout 3,680 RUB. October and an empty November are deterministic demonstration filter states, not a commission policy.

Fully implemented frontend behavior includes all listed local editing, validation, preview, filtering, sorting, row actions and confirmations. Persistence is browser-only. Requests provide a local receipt within the current session; no recipient is contacted. Integration installation, SMTP delivery, analytics script injection/event delivery, certificate issuance, payment processing, SIEM transport and DLP enforcement remain backend dependencies. No security/RBAC/SSO policy is added.

## Files created or extended for this task

Created:

- `src/shared/admin-ui.tsx`: shared form dialogs, confirmation, image fields, settings sections and working-copy helpers.
- `src/shared/branding/BrandingPage.tsx`, `BrandingForm.tsx`, `model.ts`: shared Branding UI and rules.
- `src/cloud/RemainingCloudPages.tsx`: stable Cloud feature mounts with visibility boundaries.
- `src/cloud/AnalyticsPage.tsx`, `CourseCertificatePage.tsx`, `DevicesPage.tsx`, `EndpointPage.tsx`, `IntegrationsPage.tsx`, `PaidEventsPage.tsx`: new Cloud screens.
- `src/cloud/feature-state.tsx`, `remaining-model.ts`: scoped working copies, reset and synthetic fixtures/validation.
- `scripts/test-remaining-screens.mjs`: new model and route regression cases.
- This implementation inventory.

Extended:

- `src/App.tsx`: connect existing Cloud entries, preserve stable new page mounts, select correct headings and scope resets.
- `src/app/routes.ts`: explicit destinations and remembered-route support.
- `src/on-prem/navigation.ts`, `OnPremAdmin.tsx`: connect the existing Branding entry to the shared implementation.
- `scripts/test-render.mjs`, `package.json`: new routed renders, persistence checks and test command inclusion. The SSO domain-action regex was narrowed to one HTML attribute so hidden sibling pages cannot produce false matches.
- `docs/INTEGRATION.md`: link current screen/state boundaries.
- `design-qa.md`: append current task's visual review while preserving previous reviews.

`output/remaining-screens/reference.html` is a local QA-only reference viewer that displays the supplied screenshots at 1280 px width; it is not an application route or production source. Build and test logs are retained in the same output directory. Existing unrelated workspace changes were retained, and `migration/on-prem/` was not modified.

## Verification results

- Production build / TypeScript: passed; the existing large JavaScript chunk warning remains.
- Full `npm test`: 80 model/route tests plus 63 render/persistence checks passed.
- Independent read-only QA identified and verified corrections for whitespace-normalized SIP validation, stable session data during navigation, contrasting logo surfaces and asynchronous file-read updates.
- Browser inspection covered all nine supplied reference images against the rendered pages using paired captures in the same comparison output. Current theme, shell and synthetic content intentionally differ from the legacy references.
- Browser interactions covered Cloud/On-Prem Branding saves and isolation, reload, draft retention through Employees, Cancel/discard, HTML macro preview, local SVG upload, agreement creation, device add/search/delete, analytics duplicate rejection/add, SIEM/DLP validation/save, certificate issuer/live preview, integration category/request receipt and monthly totals/empty state.
- All eight Cloud pages were inspected at 320 px; document scroll width equaled client width. Wide tables scroll inside their containers. The shared On-Prem Branding editor was separately inspected at 320 px. Desktop checks used 1280 px width, light and dark themes were inspected, and collected console warning/error logs were empty.
- Current-feature resets were exercised for all new persisted pages; On-Prem Branding reset left the edited Cloud template unchanged. Test edits were reset afterward. The existing On-Prem Solution state was left intact.
- `git diff --check`: passed.

No unresolved implementation blocker remains for the specified frontend/mock scope. Browser storage-denial fallback is covered by helper tests and the stable-owner code review; denial was not injected into the connected browser. Cross-browser certification and live backend behavior were not tested.
