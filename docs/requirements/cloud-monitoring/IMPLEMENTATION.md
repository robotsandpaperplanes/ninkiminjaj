# Cloud Event Monitoring

## Scope and navigation

The existing Cloud sidebar item now opens `/cloud/monitoring`. Selecting an event opens `/cloud/monitoring/:eventId`; diagnostics remain a dialog on that event route. Browser Back/Forward, refresh and unavailable-event navigation use the existing History API adapter and shell. Sidebar definitions and On-Prem source are unchanged.

The monitoring view stays mounted like the other recent Cloud features. List filters, sorting and per-event participant searches survive navigation within the current application session. Dialog state uses event, participant and session IDs. Selecting another participant mounts a fresh diagnostics state; closing the dialog does not mutate records. The current session tab survives switching between a participant's sessions. Reload resets local filters/tab selections; the event route survives. Mode-aware portals suppress the dialog outside its visible Cloud section. There is no persisted monitoring working copy and no monitoring mutation/reset operation; the filter reset affects only monitoring filters.

## Source and reference inspection

All 11 screenshots under `src/figma/monitoring/` were inspected:

- `1-events.png`: filters and seven event columns.
- `2-event-breakdown.png`: event metadata and eight participant columns/actions.
- `3-active-session-stats-network.png`: participant metadata, RTT/statistics, traffic, session and connection details.
- `3-active-session-audio.png`: incoming/outgoing packets, bytes, loss and jitter charts.
- `3-active-session-video.png`: the same structures for video, including multiple incoming streams.
- `3-active-session-media-presenter.png`: incoming/outgoing section headings only; no defined charts or measurements.
- `3-ended-session.png`: a completed session selected alongside an active connection.
- `3-single-session.png`: full-width content without a sidebar; device details.
- `3-tablet-wide.png`, `3-tablet-narrow.png`: fullscreen, readable session navigation and responsive metadata.
- `3-mobile.png`: legacy mobile fallback. The explicit task requirement to retain the diagnostics interface takes precedence; narrow viewports retain tabs and sessions rather than the fallback banner.

The existing Cloud Paid Events MUI Table/TableContainer pattern, mode-aware Dialog/TextField wrappers, PageHeading, theme palettes, typography and spacing are reused. MUI X and charting libraries are not installed. No dependency was added; a reusable responsive SVG chart renders real arrays of synthetic points, with theme colors, axes, legends and point tooltips. The diagnostics action uses the installed MUI outlined chart icon.

## Data model and scenarios

`MonitoringEvent → MonitoringParticipant → MonitoringSession → MonitoringSeries` is defined in `src/cloud/monitoring/model.ts`. Participant employee references resolve against the current Cloud employee working copy from `App`, originally seeded by `src/employee-data.ts`. No second employee directory or independent persisted identity snapshot exists. Employee changes resolve by ID; deleted employees are omitted from participant lists, with counts derived from remaining records. Missing owners display the standard unavailable label. These read-only event fixtures do not alter employees, permissions, group membership or other event datasets.

Six events cover active, completed and scheduled states. Participant counts with the standard employee seed are 12, 4, 3, 0, 3 and 2. Their 39 unique connection sessions cover:

- Multiple sessions, numbered oldest to newest and displayed newest first.
- Completed single-session participants, including Matvey Bellamin in event `245690378`.
- Active latest sessions, including Eduard Obrin's session 3 in event `245690378`.
- Explicit time gaps between completed connections and re-established sessions.
- Unavailable RTT/traffic/media and partially missing metadata, including Foma Yorkin in event `245690378`.
- Elevated RTT with flagged unstable samples, including that event's organizer session 3.

Event fixtures are deterministic for the supplied employee data and Moscow calendar date captured when the view mounts. Five events fall on that day and one three days earlier. Timestamps, completed durations, session totals and series time ranges are consistent. Session connection/device data are logically compatible. Public IP examples use the documentation-only `192.0.2.0/24` block.

## Frontend interactions

- Date presets: today, last seven days, all time, and an inclusive custom date interval. Inverted ranges show an error and empty results.
- Owner and participant selections compose with case-insensitive, trimmed event ID/title search.
- Title and scheduled-start sorting; table rows and keyboard-accessible title buttons open events.
- Participant name/email search, actual session counts, aggregate OS/client values, first join, last exit and accumulated connected time.
- Search empty states, scheduled event with no participants, unknown event route and unavailable measurements.
- Readable minimum column widths, compact density, sticky headers, bounded table height and focusable internal scroll regions.

## Diagnostics and responsive layout

One reusable mode-aware MUI Dialog uses `useMediaQuery('(max-width:1024px)')` and the responsive `fullScreen` prop. Above 1024px its maximum width is 1040px, constrained by 24px horizontal and 40px vertical margins. At 1024px and below it has viewport dimensions, no margins and no rounded outer corners. Header and tabs remain outside the vertically scrolling diagnostic panel. Multi-session navigation scrolls independently when necessary and remains accessible; it becomes a horizontal session selector below the existing `sm` breakpoint. Exactly one session renders no navigation element or reserved sidebar space.

General/network includes participant metadata, RTT with unstable-point indicators, calculated minimum/maximum/mean, packet loss from mock sent/lost counters, incoming/outgoing TCP/UDP quantities, session details, connection metadata and devices. Units are explicit. Charts resize through ResizeObserver, retain a 200px height, adapt horizontal ticks, handle gaps and unavailable arrays, and are memoized. Only the selected diagnostic tab is rendered.

Audio/video implement the screenshot structures for both directions: packets per second, KiB per second, percentage loss and jitter in milliseconds; incoming examples contain several mock streams. Some sessions deliberately have no video measurements. Presenter provides the two documented headings with unavailable-data states. Stream identifiers, telemetry semantics, real presenter metrics and update contracts remain unspecified; no media-server controls or production diagnostic policies were added.

## Telemetry boundary

All diagnostic arrays and traffic values are static deterministic mock snapshots. An active session's informer identifies its session number and snapshot time. There is no simulated update timer, production monitoring connection, network probe or real-time diagnostic service. Backend telemetry, authorization, retention, stream identity and refresh semantics require approved contracts. The UI does not claim real-time updates.

## Changed files

Created:

- `src/cloud/monitoring/model.ts`
- `src/cloud/monitoring/MonitoringPage.tsx`
- `src/cloud/monitoring/ParticipantDiagnostics.tsx`
- `src/cloud/monitoring/DiagnosticChart.tsx`
- `scripts/test-monitoring.mjs`
- `docs/requirements/cloud-monitoring/IMPLEMENTATION.md`

Updated:

- `src/App.tsx`: monitoring entry activation, mounted view, selected event routing and feature isolation from the legacy group reset/missing-record UI.
- `src/app/routes.ts`: Cloud monitoring list/detail parsing and remembered destination.
- `package.json`: adds monitoring model tests to the existing test command.
- `scripts/test-render.mjs`: monitoring list/detail/missing-event render cases.
- `docs/INTEGRATION.md`: integration reference entry.

Pre-existing workspace edits were preserved. No On-Prem source, sidebar definitions, shared theme or existing employee records were edited for this feature.

## Verification

- `npm run build`: TypeScript and Vite production build pass. Existing large-bundle warning remains; no new library was installed.
- `npm test`: 85 model tests pass, including five monitoring tests, plus the existing static/routed render harness with three new monitoring routes. Coverage includes IDs, employee reuse/immutability, date/time consistency, reconnections, missing/unstable measurements, computed statistics, filter combinations, empty results and mode boundaries.
- Independent read-only QA review found no material findings in the scoped implementation and integration.
- Isolated headless Chrome checks passed for combined filters, ID/title and participant searches, custom dates, list/detail/modal navigation, tab changes, distinct sessions, active/completed informers, single-session sidebar removal, missing RTT/audio/video states, Close/Escape, filter retention, Back/Forward and refreshed deep links.
- Modal rectangles: 1440px → `(200,40,1040,920)`; 1280px → `(120,40,1040,920)`; 1025px → `(24,40,977,920)`; 1024px → `(0,0,1024,1000)`; 768px → `(0,0,768,1000)`; 360px → `(0,0,360,1000)`. All use a 1000px test viewport height. The boundary was verified at exactly 1024/1025px.
- Header/session navigation accessibility during internal scrolling, chart containment, internal event and participant table scrolling at 1440/1280/1024/768px, dialog suspension/restoration through Cloud/On-Prem Back/Forward navigation, document overflow, light/dark layouts, On-Prem Certificates smoke navigation and browser console were checked. No browser errors were captured.
- Screenshots are under `output/playwright/monitoring-*.png`, including list, details, multi-session active/completed states, all tabs, single-session, unavailable data, themes and responsive widths.

The Playwright CLI package could not be fetched because npm registry DNS was unavailable. Browser verification used the already cached Playwright library with installed Chrome in an isolated profile. Cross-browser certification, real backend integration and exhaustive accessibility certification remain outside this frontend prototype verification.
