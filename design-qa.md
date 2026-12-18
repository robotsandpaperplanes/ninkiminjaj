# On-Prem sidebar validation

final result: passed

The implemented sidebar scope passes visual and interaction checks. Product-child navigation cannot be exercised because none of those destinations exist in the current application. No routes or placeholder pages were added.

## Changes

- `src/on-prem/navigation.ts`: ordered navigation configuration, stable IDs, supplied SVG references and existing On-Prem destinations.
- `src/on-prem/OnPremSidebar.tsx`: themed MUI navigation, independent Collapse groups, native keyboard buttons, selected-route semantics and a stable scroll container.
- `src/App.tsx`: selects the new sidebar only in On-Prem. Cloud retains its existing items, rendering, styles and handlers.

## Visual evidence

Source visual truth:

- Collapsed: `/var/folders/yw/2h23yqz108910yxhl9d5b08w0000gn/T/codex-clipboard-60d31768-a971-4727-9ff3-a349bf75d57b.png`
- Expanded: `/var/folders/yw/2h23yqz108910yxhl9d5b08w0000gn/T/codex-clipboard-ed356471-b392-44a6-a1fc-1ecdf1535b3f.png`

Browser-rendered implementation and comparison evidence in `output/playwright/on-prem-sidebar/`:

- `collapsed-light.jpg`: all seven product groups collapsed, Certificates selected.
- `expanded-light.jpg`: all seven groups expanded, License selected.
- `expanded-dark.jpg`: expanded dark navigation at a scrolled position.
- `cloud-dark.jpg`: original Cloud menu after switching modes.
- `collapsed-comparison.png` and `expanded-comparison.png`: reference on the left, implementation on the right, opened and visually reviewed together.
- `products-comparison.png`: focused comparison of icons, chevrons, labels and child indentation.

Both source images are 2560 x 3722 pixels and are normalized to 1280 x 1861 at 50%. The implementation uses a 1280 px CSS viewport and screenshots at one image pixel per CSS pixel. The collapsed viewport/capture is 1280 x 1861; the expanded viewport/capture is 1280 x 1869. The additional eight bottom pixels are blank and outside the compared navigation content. Comparisons isolate the 240 px sidebar below the existing 64 px application header. The screenshots' main page and header content are outside this task.

## Findings

No actionable P0/P1/P2 visual differences remain within the requested scope.

- Typography: existing local Roboto, 16 px navigation labels, 14 px section headings and original weight hierarchy are retained. Labels fit the existing 240 px shell.
- Spacing: 40 px rows, aligned 16 px icons, 56 px text origin and text-only children match the references. Existing section heading/divider styling is retained. Coarse pointers retain 44 px minimum targets.
- Tokens: selected, hover, focus, text and divider styles use the current theme. Supplied SVG masks retain their original alpha and use theme black/white foregrounds in light/dark modes.
- Assets: all 19 supplied SVG files match `src/icons.zip` byte-for-byte. Their original viewBoxes are preserved; no artwork was redrawn.
- Copy: all requested Russian labels and section order are present. There is no System Overview sidebar item. Main pages were not changed.

Expected differences: the selected item follows the actual existing route, rather than the screenshot's unavailable Accounts or Media destination. Missing destinations are disabled native buttons. `Импорт из CSV` follows the explicit request's capitalization. The application keeps its existing header, main content and theme.

Comparison history: the first complete visual comparison found no P0/P1/P2 implementation differences. The initial collapsed evidence capture was only 800 px tall; it was replaced with a full 1861 px capture before final comparison. No implementation repair iteration was required.

## Interaction verification

Verified in the in-app Chromium browser:

- Fresh On-Prem load exposes seven `aria-expanded="false"` product buttons.
- Clicking the whole Meetings row expands children without changing the URL or main page.
- Meetings and Chats remain open together; all seven groups can be expanded simultaneously.
- Enter and Space toggle Meetings. Collapsing Meetings leaves Chats open.
- Navigation to existing Network, License, Solution and Logs routes preserves expanded groups and updates `aria-current="page"` and the selected background. Certificates also renders on direct load.
- At a 1280 x 800 viewport, native pointer expansion, collapse and navigation preserve sidebar `scrollTop` at 273.5 px. Checked after Network-to-License-to-Solution-to-Logs transitions. Locator helpers can scroll their targets before clicking, so the preservation checks used direct visible pointer targets.
- Light and dark icons and selected backgrounds render correctly. Theme changes retain the sidebar's state and position.
- Cloud shows its original 20 navigation entries and no On-Prem navigation. No Cloud feature code or route definitions were changed by this task.
- Browser error/warning log inspection returned no entries.

`npm run build` passes, with the existing large-chunk warning. `npm test` passes all 32 model tests and all static/routed render checks. `git diff --check` passes for the changed application files. An independent read-only sidebar review found no actionable regression.

## Missing route mappings

Existing destinations retained:

| Navigation item | Existing route |
| --- | --- |
| Серверы и сеть | `/on-prem/network` (existing IP default and FQDN/history query tabs retained) |
| Сертификаты | `/on-prem/certificates` |
| Лицензия | `/on-prem/license` |
| Управление решением | `/on-prem/solution` |
| Логи и диагностика | `/on-prem/logs` |

Missing destinations are displayed without inventing routes:

| Section/group | Unmapped items |
| --- | --- |
| Organization | Аккаунты, Брендирование, Безопасность, Федерации |
| Infrastructure | SMTP |
| Встречи | ВКС и медиа, Параметры |
| Чаты | Параметры |
| Доски | Организации, Домены, Импорт из CSV |
| Почта | Люди и адреса, Ящики и алиасы, Настройки, Хранение |
| Календарь | Ресурсы, Делегирование |
| Диск | Диски сотрудников, Общие диски, Корзина |
| Документы | Доступ к документам, Контроль, Шаблоны |

Acceptance scenarios 3, 5 and 8 involving actual product-child navigation and active-child highlighting are unavailable: all 18 product children lack existing On-Prem destinations. The renderer supports a configured destination's selected state, but this was not claimed as verified for nonexistent product routes. Cloud destinations were not reused for On-Prem.

## Implementation checklist

- Completed the scoped navigation, SVG reuse, independent accordions, keyboard controls and stable On-Prem scrolling.
- Retained all existing routes and Cloud behavior.
- Completed build, test, browser and visual checks.
- Reported the missing mappings for a future approved implementation; no further changes are required in the current scope.

Follow-up polish: none required. Full cross-browser certification and future product destination implementation are outside this verification.

---

# Remaining screens and shared Branding — November 30, 2026

final result: passed

This review covers only the remaining-screen implementation documented in `docs/requirements/remaining-screens/IMPLEMENTATION.md`. Earlier sidebar reviews above are preserved as historical evidence.

## Source and implementation evidence

All nine source images in `src/figma/` were opened before implementation. Browser reference/implementation pairs were then captured together in the same comparison output for Branding gallery, Branding form, devices, SIEM, DLP, analytics, course certificates, paid events and integrations. The QA reference viewer is `output/remaining-screens/reference.html?image=<filename>`, served by Vite. It displays original source images at exactly 1280 CSS pixels wide. Browser screenshots are embedded in this chat's tool output; the connected screenshot API did not export them as local files. No screenshot-file paths are claimed.

| Source file | Original pixels | Reference display size |
| --- | --- | --- |
| cloud-branding-main.png | 2560 × 1600 | 1280 × 800 |
| cloud-branding-form.png | 2560 × 8068 | 1280 × 4034 |
| cloud-certificate.png | 2560 × 1960 | 1280 × 980 |
| cloud-analytics.png | 2560 × 2158 | 1280 × 1079 |
| cloud-paid-events.png | 2560 × 1792 | 1280 × 896 |
| cloud-integration.png | 2560 × 4128 | 1280 × 2064 |
| cloud-devices.png | 2560 × 1600 | 1280 × 800 |
| cloud-siem.png | 2560 × 1600 | 1280 × 800 |
| cloud-dlp.png | 2560 × 1600 | 1280 × 800 |

The implementation was inspected at a 1280 px desktop width and at 320 × 800 CSS pixels. Captures use one image pixel per CSS pixel, while the references are normalized from 2×. Full-page heights vary with the current MUI components. Some browser full-page captures reposition fixed shell elements while stitching; viewport captures were used to inspect the actual fixed header, navigation and sticky action bar. The legacy shell is not a fidelity target: the user explicitly requires the existing sidebar, theme and modern component patterns.

## Fidelity surfaces

- Typography: shared local Roboto and theme heading/body/label/table styles are retained. Russian copy fits desktop and narrow layouts. Registered integration product names and machine-readable event codes remain unchanged.
- Spacing and layout: existing responsive shell gutters, section spacing, outlined MUI cards, compact tables and 800 px dialogs are used. Tables scroll within their containers. All eight Cloud pages and the shared On-Prem Branding editor have document scroll width equal to client width at 320 px. The long form's sticky actions wrap without losing Save/Cancel access.
- Colors/tokens: light/dark surfaces, borders, actions and status notices use the common theme. Branding's configurable accent is limited to its preview; it does not modify the administration theme. Intentional image backing surfaces make both ordinary and light logos readable.
- Images/assets: supplied local MTS Link logos are reused as synthetic Branding defaults. Integration cards use standard MUI category icons, a deliberate modernization rather than fabricated vendor logos. User-selected images are local uploads with previews. Reference-only background illustrations/customer logos are not baked into the prototype as customer configuration.
- Content: the functional sections, table columns, fields, controls, reference event codes and September totals are represented. The duplicate name field is treated as a validation example. Integration categories are local tabs rather than all sections in one long page; all 13 referenced catalog items remain available. Unknown FAQ/contact/install contracts are documented instead of invented.

Focused review used the actual Branding editor/preview, paired logo previews, SIP table/row-action dialogs, endpoint validation errors, certificate live preview, integration request dialog and 320 px layouts. These states expose the controls more clearly than the full-page comparison alone.

## Findings and correction history

No actionable P0/P1/P2 finding remains within the frontend/mock scope.

1. P2: dark Branding logo and white light-logo previews lacked contrast. Added explicit light/dark image backing surfaces; the subsequent browser gallery/form captures show both assets legibly.
2. P2: ordinary Cloud navigation destroyed new in-memory working copies. Kept the state owner mounted with section/mode visibility boundaries. Browser checks confirmed a dirty Branding name survived Employees navigation, then Cancel opened the discard confirmation.
3. P2: a trailing-space SIP URI could bypass port bounds. Normalize once before syntax and port checks; the new regression case passes.
4. P2: asynchronous image reads could restore an older draft. Use the latest callback and cancel superseded/deleted/unmounted reads. Certificate Cancel/reset also remounts image controls to cancel pending reads. A local SVG upload was exercised in the browser, with subsequent edits and discard behavior verified.
5. P2: an empty upload icon was too faint on the intentional white image surface in dark mode. Use the common neutral palette token; subsequent captures show the icon clearly.

The first visual pass was blocked by logo contrast. Post-fix paired captures and dark/mobile gallery/editor inspection resolved it. The async certificate reset edge was found in the final read-only code review and corrected before the final build/test run.

## Interaction and regression evidence

- Shared Branding saved different Cloud/On-Prem names and retained each on mode changes and reload. Resetting On-Prem restored only its seed while the edited Cloud template remained present.
- Branding draft retention, discard confirmation, local image upload, agreement creation and sandboxed HTML macro preview were exercised.
- Devices: empty-form validation, add, search, row action and confirmed deletion updated the directory.
- Analytics: duplicate rejection and adding a new ID worked; event-code reference remained intact.
- SIEM/DLP: enable, host/port editing, port-zero rejection and local saves worked. No server connection or enforcement occurred.
- Certificate: issuer editing changed the preview and saved locally.
- Integrations: CRM tab displayed Bitrix 24; the suggestion dialog returned an explicit local-only receipt.
- Paid events: September totals matched the source; the November filter produced a coherent empty state and zero totals.
- All newly persisted features' scoped reset actions were exercised, and test edits were reset. Existing On-Prem Solution operation state was left untouched.
- Warning/error console logs collected during final browser checks were empty.
- `npm run build`: passed with the existing bundle-size warning. `npm test`: passed 80 model/route tests and 63 render/persistence checks. `git diff --check`: passed.

## Open requirements and limitations

Live delivery, integration installation, payment processing, certificate issuance, analytics scripts, SIEM transport and DLP enforcement remain outside the prototype because their contracts are absent. Storage-denial handling is covered by helper tests and a stable-owner code review; denial was not injected into the connected browser. Browser verification is representative Chromium coverage, not cross-browser or exhaustive accessibility certification.

Implementation checklist: complete for all nine supplied references and shared Branding in both environments. Follow-up polish: none required for this scope.

## Cloud sidebar artwork and layout

Final result: passed.

- Compared the 640 × 3000 px reference at half scale against the 320 × 1500 CSS px light-theme sidebar at a 1440 px desktop viewport. The post-fix capture aligns the divider spacing and the shorter Meetings and events row. [Side-by-side comparison](/Users/js/.codex/visualizations/2026/12/17/01a28386-1eda-74f3-a576-ecb190df3755/sidebar-reference/comparison.png)
- The reference indentation, row rhythm, muted icon color, and selected background are represented. All 30 supplied SVGs decoded in Chromium. The application uses its bundled Roboto typography and the localized API label. Selection follows the open route. The three separately requested Groups and Roles rows add 80 px above the later sections and share one icon.
- Verified the three routes and their selected states, Branding, both product disclosures, the Teams and Domains availability hints, and the placeholder behavior for Boards. Measured the 240 px drawer at 1024 px and 390 px and confirmed mobile dismissal after selecting a route. The server mode drawers measured 280 px for LAB and 240 px for Standard at 1440 px.
- All 110 tests, the static render checks, and the production build passed. Vite reported the existing bundle-size warning.
