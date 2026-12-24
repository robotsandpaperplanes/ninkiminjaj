# Cloud and On-Prem integration

## Remaining screens and shared Branding

The existing Cloud sidebar now connects Branding, course certificates, analytics counters, paid-event statistics, integrations, SIP devices, SIEM and DLP to explicit Cloud routes. The existing On-Prem Branding entry opens the same reusable `src/shared/branding/BrandingPage.tsx` UI with a separate storage key and configuration. New feature working copies stay mounted across navigation; resets are feature-scoped. The current theme, Cloud Security placeholder and existing On-Prem product navigation are preserved. See [the complete screenshot inventory, implementation boundaries, file list and verification](requirements/remaining-screens/IMPLEMENTATION.md). All operations are frontend/browser mocks; no delivery, enforcement, payment or installation backend is connected.

The approved integration uses one React 19/MUI 7 application, the existing Cloud theme and shell, and Russian interface copy. Real data, backend integration and editing/authorization policies remain deferred. No production permissions are inferred from Cloud roles.

The primary Cloud Employees seed now contains 200 records. Its version-3 working-copy migration preserves the original 74 users and existing edits/deletions while adding 126 fixed users. See [EMPLOYEES_DECISIONS.md](EMPLOYEES_DECISIONS.md) for counts and data boundaries. On-Prem fixtures and the independent Cloud group/role/API datasets remain separate.

## Routes and shell

`src/App.tsx` remains the shared shell and Cloud state owner. Keeping it in place limits changes to existing Cloud components. `src/app/` adds the mode menu and a small History API adapter; no routing dependency is added.

- Cloud: `/cloud/federations`, `/cloud/organization`, `/cloud/employees`, `/cloud/groups`, `/cloud/multi-groups`, `/cloud/roles`, `/cloud/api`, `/cloud/audit`; group/role detail routes append an encoded entity ID.
- On-Prem: `/on-prem/certificates`, `/on-prem/license`, `/on-prem/network`, `/on-prem/solution`; network tabs use `?tab=fqdn` or `?tab=history` (IP is the default).
- `/`, `/cloud`, `/#employees` and `/#api` resolve to explicit Cloud routes. `/on-prem` opens Certificates. Unknown initial paths fall back to the remembered Cloud section. Missing entity IDs show a notice and a list action.
- The header selector shows `Облако` / `Сервер`. Each mode remembers its own last destination. Explicit routes take precedence over preferences.
- The existing nine-dot menu remains the scenario control. On-Prem sections render their scenarios into the shared header slot.

Path-based deployment requires an SPA fallback to `index.html`. Vite supports local deep links. Existing root-relative fonts and logos still assume root hosting. The original offline exporter is not a replacement for a routed HTTP preview.

## State and persistence

Cloud Organization stores As-Is visibility, rights, settings, and identity under `mts-link-admin-organization-v1`. Its section reset restores only that working copy. The saved name is shared with the Cloud shell and employee profiles, while each API audit entry retains its own organization label. In As Is, logo files are previewed locally and only the name is saved. See the [Organization plan](requirements/organization/IMPLEMENTATION_PLAN.md) for scope and unresolved contracts.

Cloud storage keys and datasets are unchanged. The Cloud content remains mounted, hidden, while On-Prem is active so mode changes preserve drafts. Context-aware MUI wrappers suspend dialogs, menus and select popups in inactive modes without discarding drafts. Ordinary Cloud section navigation retains its existing behavior, including the existing group/role Save/Cancel guard and employee settings draft loss when leaving that section. Back/Forward through Cloud detail routes uses the same guard; confirmed reset/deletion bypasses it after the user has explicitly discarded that state.

On-Prem feature components remain mounted across section and mode changes. Their operation clocks therefore continue during navigation. Each feature owns its fixtures, draft, operation and history, with separately versioned keys:

- `mts-link-on-prem-certificates-v1`
- `mts-link-on-prem-license-v1`
- `mts-link-on-prem-network-v1`
- `mts-link-on-prem-solution-v1`

Navigation preferences use `mts-link-admin-last-cloud` and `mts-link-admin-last-on-prem`. The existing theme preference is shared. Reset is scoped to the current feature; it does not clear other modes or features.

Simulated operations persist their start time and outcome inputs and can finish after refresh. Manual files require reselection after reload; file contents are never read or stored. Demo files are synthetic filename placeholders. Storage failures retain in-memory use.

Solution Management uses a separate synthetic inventory and operation model. Its scenario menu covers all-in-one, distributed and reduced installations, dedicated infrastructure nodes, shared dependencies, partial or failed execution, unavailable VMs, restart and recovery. The preflight blocks separate stops that would interrupt running dependents; whole-solution shutdown follows the dependency order. Per-service and per-node results, readiness checks and history are stored in the browser. Snapshot readiness is a simulated result only and requires every modeled managed component and consistency check to succeed. No infrastructure, hypervisor, backup, VM power, or backend operation API is connected. Production capability discovery, dependency policy, ordered execution, consistency evidence, service readiness probes, operation reconnection and administrator identity require approved contracts under ARC-A-2383 P-1–P-3/P-5.

## Cloud role audit

The existing Event Log navigation entry opens `/cloud/audit`. It shows role creation, deletion, renaming, permission changes, assignments and revocations. The Cloud shell captures records from committed Roles updates, including immediate membership changes. A bulk assignment produces one record for the role and exposes the affected employee count and a paginated list that reads the saved snapshots when expanded in the centered event details dialog. Earlier single-employee records remain readable. A role save groups permission, product access, role type, scope, quota and recording access changes into one permission event. Deleting a role records the role snapshot and its final assignment count. The journal uses the existing demo administrator, organization name, role catalog and membership IDs. Employee IDs use the established crosswalk where available. Role-only members keep their original identity.

The existing Roles key, `mts-link-roles-prototype-v1`, accepts legacy role arrays and now writes a version-2 working copy containing roles and interaction history together. Demonstration history is derived from fixed seed data and marked in the event details. Temporary role scenario events are marked and kept with the scenario in memory. The Roles fixture reset preserves prior history without recording fixture restoration as role activity. Personal defaults such as camera and microphone are outside the access audit. Event Log filters and selection are local UI state. The calendar range filter includes both endpoints in Moscow time. On-Prem and On-Prem LAB keep their existing navigation. Production identities, ingestion, retention and delivery remain future contracts.

## Cloud Employee Profile

`/cloud/employees/:id` opens a dedicated profile using the saved Cloud employee ID. It reads saved Roles, Groups (multi), and Everyone, links to the existing detail pages, and opens the existing identity editor. The profile and shared Roles preview shell use one prototype access calculation. Experimental chat and channel creation exceptions stay Cloud-only, and the Event Log actor filter uses the same records as the profile activity Drawer. See [profile architecture, precedence, audit coverage, and persistence](EMPLOYEE_PROFILE.md).

## Feature boundaries

Certificates, License and Network retain independent fixtures. Their product IDs, domain conventions and topology are not interchangeable. Network certificate replacement does not mutate the separate Certificates dataset. Cloud employees, memberships and API administrators are likewise not reconciled by this integration.

The native port uses themed MUI components, existing icons, tables, dialogs and alerts. It imports no On-Prem global CSS, embedded React/MUI bundles, theme, Lucide helper or host widget bridge. Page-style wizards are retained; the modal exploration remains a reference only.

License and Network use unique operation IDs rather than deriving IDs from capped history length. Retry updates the same operation entry and preserves successful targets. Unknown network results require reconciliation. Network's uncovered-FQDN flow retains the source's demo-certificate helper requirement: manually selected filenames do not supply certificate coverage metadata.

## Verification

Run `npm run build` and `npm test`. The render harness supports nested source modules; routing tests cover legacy URLs, mode boundaries, entity IDs, network tabs and unavailable storage. Browser verification should cover mode transitions, deep links, refresh/history, draft retention, all operation scenarios, scoped reset, both themes, narrow layouts and console errors.

The migration package remains an immutable reference under `migration/on-prem/`; verify it with `shasum -a 256 -c SHA256SUMS.txt` from that directory. No real certificate parsing, license verification, DNS/IP requests, infrastructure operations, or server-side authorization are implemented.

### Completed validation

- Production TypeScript/Vite build passes. The existing large-JavaScript-chunk warning remains (approximately 852 kB before gzip); the global CSS bundle is unchanged.
- `npm test` passes 22 model tests and 10 static/routed renders. Tests cover routing compatibility, fixture relationships, address/coverage validation, partial IP commits, atomic FQDN/certificate completion, reconciliation, operation ID uniqueness, and the 200-record employee seed and working-copy migration.
- Independent read-only review completed. Reported issues with hidden-mode dialogs, confirmed reset/deletion routing, and installed-certificate status labels were corrected.
- Chromium browser checks passed for the header selector, certificate partial failure/retry across mode switches, license reduction acknowledgement and resulting limits, and FQDN/certificate execution restored after refresh followed by unknown-result reconciliation.
- Network browser checks also cover blocked IP preflight, partial multi-VM application, prevention of new changes while unresolved, and successful retry.
- Certificate browser checks verify mismatched-key blocking, manual-file reselection after refresh and reset isolation (all other storage entries remain unchanged). No application errors were logged in the final browser session.
- Cloud employee settings drafts survive mode switches. Browser Back hides an open employee dialog in On-Prem; Forward restores it in Cloud. Dirty group Back navigation remains blocked, while confirmed reset returns to the list URL.
- Light On-Prem and dark Cloud layouts were inspected at 320 px. Header controls fit; wide data tables scroll inside their containers. Screenshots are under `output/playwright/`.
- All 17 original migration-package checksum entries pass.

Full cross-browser/accessibility certification and exhaustive Cloud interactive coverage remain outside the checks performed. Existing placeholder sections remain placeholders. Real-data integration, authorization, and editing policies are explicitly deferred.

## Chats feature management

`/on-prem/chats-settings` now owns Chats > Feature Management. It reuses the Meetings MUI workflow through shared On-Prem components and keeps a separate synthetic catalog, state, history and reset under `mts-link-on-prem-chats-features-v1`. The default scenario blocks edits until the demonstration catalog is selected. No production Chats feature inventory, licensing or precedence policy is inferred from HTML examples. See [Chats implementation and BR/AC mapping](requirements/ARC-A-2383/CHATS_IMPLEMENTATION.md) for mock semantics, verification and backend dependencies.

## Existing administration pages

Accounts (`/on-prem/accounts`), Security (`/on-prem/security`), Servers (`/on-prem/servers`) and SMTP (`/on-prem/smtp`) now use the shared MUI shell. Existing sidebar entries receive these destinations; “Серверы и сеть” opens the registry with an action to the unchanged Network Settings route. Accounts references the central immutable employee seed without a separate persisted identity list. Security, server registry and SMTP configuration use separate scoped storage/reset keys. SMTP password text is never persisted. Account creation rules and additional server actions/catalog values remain unestablished. See [implementation boundaries and verification](requirements/on-prem-administration/IMPLEMENTATION.md).

## Cloud SSO identification

The existing SSO sidebar placeholder now opens `/cloud/sso` without changing sidebar structure. Identification contains provider metadata/editing, simulated verification, domain management, independent SSO switches and none/all/selected meeting policy. The employee picker reads the current Cloud employee working copy. Synchronization now includes LDAP connector and rule workflows; see the synchronization reference below. SSO state and the selected local tab persist independently under `mts-link-admin-sso-v1`; the existing reset action affects only SSO. Mode-aware portals preserve Cloud/On-Prem isolation. Provider and domain verification are explicitly mock-only; no real credentials, DNS or identity-provider APIs are used. See [scope, behavior and backend dependencies](requirements/cloud-sso/IMPLEMENTATION.md).


## Cloud SSO employee synchronization

The existing synchronization tab now owns connector configuration/actions, structured AD/LDAP rule conditions, read-only previews, confirmed background application and immutable historical results. State is stored separately under `mts-link-admin-sso-sync-v1`. The Cloud shell advances persisted operations across section/mode changes and reload. Explicit identity mappings reuse the Employee working copy; confirmed changes update only ordinary Groups (multi) memberships. A membership-only reconciliation in the existing group detail preserves open settings drafts and avoids legacy/canonical duplicate additions. Roles, current-groups comparison, sidebar and routes are unchanged. Channel/Group Chat targets are represented but unavailable because their directories are absent. See [evaluation semantics, limitations, dependencies and verification](requirements/cloud-sso/SYNCHRONIZATION.md).

## Cloud event monitoring

The existing Monitoring sidebar entry now opens `/cloud/monitoring` and event details at `/cloud/monitoring/:eventId`. A single mode-aware MUI diagnostics dialog supports individual connection sessions, all four metric tabs, missing telemetry and fullscreen behavior at exactly 1024px and below. Tables retain compact density and internal horizontal scrolling. Read-only monitoring fixtures reference the current Cloud employee working copy; diagnostic data are static synthetic snapshots with no live backend or simulated update timer. Sidebar definitions and On-Prem source are unchanged. See [reference coverage, data model, interaction behavior, telemetry boundaries and verification](requirements/cloud-monitoring/IMPLEMENTATION.md).

## Cloud employee deletion policy

SSO Synchronization now shows the shared Cloud employee deletion policy above its LDAP connectors. A configuration-only dialog supports enabled/disabled, immediately/1/7/30/60-day retention and pause/delete-anyway transfer handling, as approved in the user follow-up. `App.tsx` owns one policy context and storage key (`mts-link-cloud-employee-lifecycle-v1`); Employees reset restores it, while SSO reset and On-Prem remain isolated. No employee deletion or pending-deletion queue is executed. See [policy scope, state relationship and verification](requirements/cloud-sso/EMPLOYEE_DELETION_POLICY.md).


## Cloud Products navigation

Cloud uses the supplied `src/icons/icons-sidebar` artwork, the reference row spacing, and a 320 px drawer from 1440 px. LAB uses a 280 px drawer at that breakpoint. Cloud and LAB use a 240 px drawer below it and the temporary drawer below 900 px. Standard On-Prem uses 240 px navigation. The Cloud organization group includes Branding and separate Groups and Roles routes that share the same artwork. Domains shows an availability hint. The LAB System Overview navigation icon uses the shared secondary text color.

The Cloud Products group contains Chats, Meetings and events, Boards, Drive, Mail, Calendar and Documents. Chats has one Moderation submenu item that opens `/cloud/chats-moderation`, with tabbed empty states for channels, group chats and direct messages. The catalog at `/cloud/products` links to the same page. Meetings retains its prototype submenu items. Boards, Drive, Mail, Calendar and Documents display an external navigation indicator and stay on the current page until their administration URLs and authentication handoff are verified. Server modes retain Chats feature management.

`/cloud/teams` opens the Teams empty state. Its Add Team action displays an availability notice because the prototype has no team creation workflow.

## Experimental On-Prem LAB

`/on-prem-lab/...` is a third selectable administration mode that reuses the existing On-Prem pages and models with isolated mutable working copies. LAB adds the responsive System Overview preview and full page. This user-approved experiment does not extend ARC-A-2383 requirements. See [architecture, data sources, validation, limitations and removal instructions](ON_PREM_LAB.md).

The LAB Overview capacity/resource iteration adds shared illustrative monitoring selectors and existing individual-service operation handoff. See [data definitions, limitations, changed files and verification](LAB_CAPACITY_RESOURCES.md).

## Active project directory

The current project directory is `/Users/js/Documents/ninkiminjaj`, on `main`, with remote `https://github.com/robotsandpaperplanes/ninkiminjaj.git`. All future development, validation and pushes must use this directory. The complete latest LAB and shared-header implementation was migrated from `/Users/js/Documents/ninkiminjaj-overview` on December 1, 2026. That directory remains preserved as a historical copy; references to it in earlier implementation reports describe the former development location.

### Cloud Organization 2B

The existing `to-be` scenario uses the single-column organization layout and the same organization identity, domain-joining flag and storage quota as the existing application. Organization name changes update the shared identity. The organization page slug is immutable and is presented as the domain. Group defaults use the existing `@everyone` routes. Telephony has no separate implemented Cloud destination and remains accessible in As Is.

The 2B logo adapter stores one image asset under `mts-link-admin-organization-logos-v1`. Each image has a name, size and image data URL, with the shared uploader's 1 MB per-file limit. Both previews show the same original image. Selection, replacement and removal persist immediately. Existing two-variant records retain the primary image, or the dark variant if the primary is absent. TIFF preview requires browser decoding support. The legacy filename is preserved for As Is, and cannot restore a file that was never persisted. Product branding storage is independent.

The domain-joining switch persists its existing prototype flag immediately. The displayed mail domain is the synthetic organization's established employee mail domain. Password protection is available as disabled presentation until organization enrollment, password handling and enforcement rules are approved. The mobile-browser security setting retains its stored value independently.

The invitation collection is versioned under `mts-link-admin-organization-invitations-v1`. First entry into 2B migrates the existing legacy token into the primary record without fabricating a creation date or creator. Later 2B link operations and legacy token rotation are independent, preserving both scenarios' histories. New invitations default to seven days and unlimited uses. If no usable primary exists, the next created invitation becomes primary. Expiration and exhaustion are derived from saved timestamps and simulated use counts. Link tokens are generated using browser cryptography and use the existing `.example` URL convention. The prototype has no invitation acceptance events or backend enforcement, so aggregate joining analytics are omitted. Limit, expiry and revoke states demonstrate lifecycle presentation only. Real enforcement and acceptance require a backend contract.

Resetting 2B restores its logo and invitation collections and the shared identity and joining settings. Legacy invitation, rights, product visibility and settings remain available in the original scenario. The As Is reset continues to restore its original working copy.
