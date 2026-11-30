# Administration UI corrections

Implemented the requested presentation corrections without changing routes, state models, operation execution or product availability.

## Changes and files

- `src/on-prem/Accounts.tsx`: MUI leading search icon, requested placeholder, conditional clear button; existing filtering and query owner retained.
- `src/shared/branding/BrandingPage.tsx`: shared mode-aware fullscreen editor, viewport-level portal, fixed Back/title/Save header and scrollable form body. Existing validation, discard confirmation, preview and isolated persistence retained for both environments. The fullscreen surface remains behind confirmation/preview overlays so the shell is never exposed during editing.
- `src/on-prem/Security.tsx`: settings titles/helpers on the left and accessible switches aligned to the title at the right edge; no extra cards.
- `src/on-prem/Servers.tsx`: filled UP/ACTIVE chips, compact right-aligned actions, cleaned Add Server dialog, FQDN Alert with existing network navigation. UP and ACTIVE are the only supported registry values; no additional states were invented.
- `src/on-prem/SolutionManagement.tsx`: semantic current-service and latest-operation Alerts; right-aligned InfoOutlined history actions retain the existing detail handler, tooltip and keyboard accessibility. Actual stopped status is plural “Сервисы остановлены” in this implementation; no lifecycle logic was changed.
- `src/on-prem/AdministrationShared.tsx`: targeted shared `productTableDensity` presentation style, derived from Accounts control size and cell padding.
- `src/on-prem/MeetingsMedia.tsx`, `ProductFeatures.tsx`, `ProductAdministration.tsx`: apply that shared style to product tables, including their feature histories and detail tables. No global theme change.

## Density

Accounts body rows measure approximately 49.5 px (36 px action, existing 6 px top/bottom padding, border and fractional typography). Previously plain small MUI product rows used content-driven approximately 32–36 px heights. The scoped style sets a 48 px cell minimum with the existing 6 px padding; a rendered product row now measures 49 px. Headers receive the same comfortable minimum. Multiline content can grow naturally; no fixed row-height clipping is introduced.

## Verification

- `npm run build`: TypeScript and production build passed; existing bundle-size warning remains.
- `npm test`: full model and static/render suite passed.
- Browser inspection at 1440, 1280 and 1024 px: Security, Servers, Solution, Meetings Media and Boards organization layouts have no document-level horizontal overflow. Representative screenshots were inspected inline.
- Accounts uppercase email search reduced the visible rows to the matching record; clear restored all 12 rows on the current page.
- Both Cloud and On-Prem template creation produced a 1024 × 900 fullscreen dialog in a matching viewport, with no accessible navigation behind it. Back/discard returned to the gallery without saving.
- Add Server retains fields and Save/Cancel without the redundant heading/informer. FQDN action opened `/on-prem/network?tab=fqdn`.
- History information action opened the existing operation report. Browser error logs were empty.
- No backend operation was launched, and no fixture/model or permission changes were made. Existing unrelated workspace changes were preserved.

Coverage is representative Chromium verification, not exhaustive cross-browser certification. No unresolved implementation issue was found in the requested scope.
