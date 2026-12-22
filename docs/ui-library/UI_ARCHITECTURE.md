# Admin UI architecture

The in-repository public API is [`src/admin-ui/index.ts`](../../src/admin-ui/index.ts). Consumers import from that entry point. The library uses the app's React, MUI, Roboto assets, Material icons, and [theme factory](../../src/theme.ts). The sidebar uses the existing navigation styling constants. `AdminPageLayout` is a direct export of the app's domain-neutral shared layout. The other eight components are standalone implementations prepared for future adoption.

| Layer | Responsibility |
| --- | --- |
| Layout and navigation | Page frame, scrollable tabs, brand and toolbar slots, navigable trees |
| Data display and search | Render supplied views of records and results, report UI intent through callbacks |
| Overlays | Present content and actions while delegating mutations, pending state, and errors to callers |
| Feature adapters | Future feature code supplies data, capability state, URLs, draft validation, and callbacks |
| Demo hosts | Storybook and the prototype catalog share synthetic examples and keep interactions local |

## Modes and routing

The Cloud and LAB examples share the existing page frame with the same title, action and tab structure. Standard On-Prem settings content is shown in that frame as an adoption example. The current standard On-Prem renderer retains its own spacing, heading and tabs. Sidebar config captures the different observed widths and sample sections in each mode. Toolbar slots supply Cloud/LAB search, LAB Overview, and server-specific actions. Drawer docking, navigation visibility, product capabilities and feature routes remain with the host.

The prototype catalog is available at `/components` through **Компоненты** in the existing mode switch. Its lazy route stores the exact administration origin in the browser history entry, including relevant resource IDs and tabs. The existing selector identifies the same three administration modes. The catalog suspends administration visibility while keeping workspace state in the app shell. Its examples use React state local to the catalog and never receive live admin data. A direct visit with no saved history origin starts from the Cloud default path. Deployments need the same SPA fallback used by the existing path-based routes.

## Backend boundaries

- Bind `AdminDataTable` to the current query response. Supply one page of rows, stable IDs, count, sort, filter and independent loading/error signals. A feature adapter owns debounce, cancellation or stale-response handling, pagination reconciliation, and capabilities. The table never re-sorts or re-paginates the supplied rows.
- Bind `GlobalSearch` to a caller-owned index or query provider. Return authorized results with stable IDs. Context, ranking, keyboard shortcut scope, and destination navigation are host decisions.
- Let the feature own drawer form state, validation and async saves. Set `pending` before dispatch, pass an error on failure, and close after success. On actions with administrative consequences, use the backend's authorization and concurrency semantics when a contract exists.
- Map workflow step IDs and statuses through a feature adapter. The wizard can keep showing progress between requests or be closed and reopened while a caller-owned operation continues. The host chooses how to handle draft cancellation, retries, or unknown targets.
- Permission-dependent actions use optional slots and caller-provided capability state. Endpoint schemas, permission models, operation semantics and retries need explicit product/backend contracts.

The examples use fixed synthetic records and short local operation timers. They do not issue network requests, so there is no request-interception dependency. The public contracts allow a future API adapter. Integration, cross-browser validation, and feature-level authorization acceptance remain necessary before real deployment.

## Development and verification

```sh
npm ci
npm run dev
npm run storybook
npx playwright install chromium
npm run test:components
npm run typecheck
npm test
npm run build
npm run build:storybook
```

Storybook publishes to `storybook-static/` and uses `public/` for the brand and font assets. Use its toolbar to switch Light/Dark themes or phone (390px), tablet (768px), desktop (1440px), and wide (1600px) viewports. The catalog width selector changes preview container width. For actual media query breakpoints and modal widths, resize the browser or use Storybook viewports.

The Vitest addon runs Storybook stories in Chromium and runs accessibility checks on the rendered state. Interaction stories use the real exported components, including portal content. Set `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome` if testing against an installed Google Chrome instead of Playwright's bundled Chromium. See the [Storybook Vitest integration](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon) and [viewport configuration](https://storybook.js.org/docs/essentials/viewport).
