# Admin UI architecture

The in-repository public API is [src/admin-ui/index.ts](../../src/admin-ui/index.ts). Consumers render these components under the project's [MUI theme factory](../../src/theme.ts). Storybook uses the same factory, global styles, Material icons, and brand assets, with Inter for the manager, Docs, and component previews. The admin app uses Roboto. The header reuses the shared brand, the sidebar uses the app's navigation styling, the page layout exposes its page header, breadcrumb and tab styling for reuse, and the audit view uses the existing changes table.

| Layer | Responsibility |
| --- | --- |
| Layout and navigation | Frame, header and breadcrumb, scrollable tabs, brand and toolbar slots, navigable trees |
| Data display and search | Render supplied records and results, report UI intent through callbacks |
| Details and access | Render identity, metadata, permission sources, resolved states and event changes supplied by the feature |
| Overlays | Present content and actions while delegating mutations, pending state, and errors to callers |
| Feature adapters | Supply data, capability state, URLs, draft validation, and callbacks |
| Storybook | Host synthetic examples and controlled state, document contracts, and verify interaction, accessibility and appearance |

## Modes and routing

Cloud and LAB use the same page frame. Standard On-Prem settings content appears in that frame as a library adoption example and retains its separate spacing and tabs in the app. All three application modes and Storybook render `AdminSidebar` with the same navigation adapters and repository icons. The app retains its existing drawer widths, mode-specific routes, product visibility, and server expansion and scroll preferences. The Employees and Accounts rows have independent add buttons that open dialogs on the current page. Cloud opens an empty employee dialog with a Close button. Both server modes reuse the Accounts page dialog and its availability rules. Storybook demonstrates the same sidebar buttons with synthetic feedback. Header variants show Cloud/LAB search, LAB Overview, and server-specific composition. Feature adapters own docking, navigation visibility, product capabilities and resource deep links.

**Компоненты** uses the existing selector and opens the actual Storybook application in a new tab. The app checks Storybook's index before navigating that tab and shows a notice if the deployment is missing, unavailable, or blocked. The retired `/components` catalog path falls back through the app’s existing unknown-route behavior. The developer-only Design System token page retains its existing route.

## Backend boundaries

- Bind `AdminDataTable` to the current query response. Supply one page of rows, stable IDs, count, sort, filter and loading/error signals. A feature adapter owns debounce, cancellation or stale-response handling, pagination reconciliation, and capabilities.
- Bind `GlobalSearch` to a caller-owned index or query provider. Return authorized results with stable IDs. Context, ranking, keyboard shortcut scope, and destination navigation are host decisions. Standard On-Prem uses section filters.
- Let the feature own drawer form state, validation and async saves. Set `pending` before dispatch, pass an error on failure, and close after success. The feature also owns action availability, unsaved-change prompts and async operation lifetime.
- Map workflow step IDs and statuses through a feature adapter. The wizard can be closed and reopened while a caller-owned operation continues when the caller provides a dismiss action. The host chooses how to handle draft cancellation, retries, or unknown targets.
- Supply precomputed permission statuses and sources to `EffectivePermissionsView`. Supply displayable event or operation data to `AuditEventDetails`. Cloud role events, server diagnostics and LAB operation history retain separate adapters. Authorization, permission precedence, retention and endpoint definitions require approved feature contracts.

The examples use fixed synthetic records and local operation timers. They do not issue API requests.

## Local development and verification

Use the repository's Node 24 and npm setup. Storybook uses the pinned official React/Vite 11.1.0 framework with Docs, Accessibility and Vitest addons.

```sh
npm ci
npm run dev:all              # Admin on 5173 and Storybook on 6006
npm run dev                  # Admin only
npm run storybook            # Storybook only
npx playwright install chromium
npm run typecheck
npm test
npm run test:components
npm run build
npm run build:storybook
```

Open [Storybook directly](http://127.0.0.1:6006/). Start with **Playground** for each of the 14 component families. Canvas exposes Controls for public scalar props and fixture state, with Actions for instrumented callbacks. Platform presets provide starting points for actual mode differences. Use **Reset controls** to restore story args and **Reload story** to reset in-canvas interactions.

The global theme toolbar controls the previewed MUI components. The App Header theme button updates that same setting. The manager and Docs use independent dark themes. Autodocs shows one interactive Playground, a property reference, and integration code. Switch the Canvas viewport between 320, 390, 768, 1024, 1280, 1440, 1600, and 1920px without leaving the story.

Storybook serves the [Google Fonts Inter](https://fonts.google.com/specimen/Inter) Latin and Cyrillic subsets, including both extended subsets and variable upright and italic weights. The webfonts and SIL Open Font License are bundled in [`.storybook/fonts`](../../.storybook/fonts). **Foundations → Typography** includes Serbian Cyrillic, Serbian Latin, Macedonian, and extended Cyrillic samples. The bundled fonts use the default Cyrillic shapes in italic and cover part of the extended Cyrillic Unicode blocks.

Regression stories retain their original IDs. The sidebar excludes the `regression` tag by default. Use its tag filter or direct story links to inspect keyboard, error, destructive, and visual cases. Dedicated regression stories may lock a theme or viewport for repeatability.

Vitest runs the stories in Chromium, executes their play functions and fails on accessibility violations. Use `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome` to use an installed Google Chrome. [Storybook Vitest integration](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon)

### Visual regression

With Storybook running, use `npm run test:visual -- --update` once to record local references and `npm run test:visual` to compare screenshots. The cases cover desktop, tablet and phone, including the shared layout, Standard header and LAB table and audit view. Review differences before explicitly refreshing references. Use the same browser build and host environment when comparing. The script writes reference and changed screenshots under `output/playwright/storybook-visual/`. Override the URL or artifact path with `STORYBOOK_VISUAL_URL` and `STORYBOOK_VISUAL_DIR`.

## Deployment and URL configuration

Build Storybook with `npm run build:storybook`. Serve the `storybook-static/` directory on the root of a static HTTP(S) origin. The existing app font and brand paths resolve from the origin root. For a subpath deployment, arrange for those assets at the origin root as well. A static host must serve Storybook files directly, including `index.json` and `iframe.html`.

The header opens `http://127.0.0.1:6006/` in development and the [published Storybook](https://ninkiminjaj-storybook.vercel.app/) in production. To use another deployment, set `VITE_STORYBOOK_URL` in the admin app's Vite build environment and rebuild the app. The variable is public client configuration. For separate origins, allow the admin origin to read Storybook's `index.json` via CORS and allow that URL in the app's `connect-src` policy if one is configured. The availability check expects a successful JSON index response. A same-origin deployment can use a root-relative URL. The two build outputs are independent.
