# Shared design tokens

## Architecture and audit

Active Cloud and On-Prem already use one React/MUI 7 shell, `src/theme.ts`, and the `ThemeProvider` in `src/App.tsx`. On-Prem has no separate active theme or global stylesheet. The historical migration theme is not an application source and was not modified. This consolidation keeps the existing palette-mode implementation; it does not enable MUI CSS color schemes or change providers, dependencies, fonts, spacing, or component APIs.

The audit found a shared light/dark palette, one typography configuration, duplicated table/paper/input colors in theme overrides, and identical Cloud/On-Prem sidebar text styles. No intentional application-specific color or font differences were found in active source. Secondary, information, neutral shades, contrast colors, and disabled/focus states that previously came from MUI still come from MUI. Alpha colors are preserved verbatim.

## Source of truth

| File | Responsibility |
| --- | --- |
| `src/design-system/tokens/colors.ts` | Shared light/dark palette and semantic input/border/global-interaction colors |
| `src/design-system/tokens/typography.ts` | Existing MUI typography configuration and shared partial label/table/chip/navigation styles |
| `src/theme.ts` | Single effective-theme factory and existing component overrides consuming those tokens |
| `src/design-system/catalog.ts` | Catalog metadata and CSS variable names derived from the effective theme; contains no copied color values |
| `src/design-system/pages/DesignSystemPage.tsx` | Live colors/typography reference and isolated preview |
| `src/styles.css` | Unchanged local Cyrillic/Latin Roboto font loading; global focus/selection now consume generated CSS variables |

`makeTheme(dark)` resolves one shared theme for the whole system. Cloud and On-Prem use the same colors, typography, component defaults, and component style overrides. There are no application-specific theme parameters, override slots, or separate component foundations. Future shared components must consume this common foundation. Product navigation and business workflows can differ without creating separate design systems.

## Files changed in this task

New files: `src/design-system/tokens/colors.ts`, `src/design-system/tokens/typography.ts`, `src/design-system/catalog.ts`, `src/design-system/environment.ts`, `src/design-system/pages/DesignSystemPage.tsx`, and this document.

Updated integration files: `src/theme.ts`, `src/styles.css`, `src/App.tsx`, `src/app/routes.ts`, `src/app/useAdminRoute.ts`, and `src/on-prem/OnPremSidebar.tsx`.

Updated verification: `scripts/test-routes.mjs` and `scripts/test-render.mjs`. Pre-existing unrelated workspace changes were preserved. Screenshots generated for this task use the `output/playwright/design-system-` prefix.

## Names and usage

Use existing MUI roles first: `primary.main`, `text.primary`, `text.secondary`, `background.default`, `background.paper`, `divider`, `action.hover`, `action.selected`, and status palettes. Links currently use `primary.main`; elevated paper uses the existing paper background without an overlay. Avoid creating aliases without a distinct semantic need.

Roles outside the standard palette live under `theme.foundation.colors`: `border.outlined`, `surface.input`, and `interaction.focus` / `interaction.selection`. Global focus and selection intentionally retain their original fixed values in both modes. The theme exposes generated `--admin-…` variables through `CssBaseline`; the reference page applies the same variables only to its preview subtree.

```tsx
<Box sx={{ color: 'text.secondary', bgcolor: 'background.paper', borderColor: 'divider' }} />
<Box sx={theme => ({ backgroundColor: theme.foundation.colors.surface.input })} />
```

There is no second manually maintained CSS palette. For example, `styles.css` uses `var(--admin-interaction-focus)`. Variable names and values shown in the catalog come from `colorEntries(theme)` / `colorVariables(theme)`.

## Changing a color

To change primary actions across both applications, update `sharedPalettes.light.primary.main` and/or `sharedPalettes.dark.primary.main` in `colors.ts`. MUI continues to derive light/dark/contrast colors. Change `text.primary` for default text, or dark `text.secondary` for secondary dark-mode text. Update the semantic colors separately when the intended role differs, such as keyboard focus.

All token edits apply to both product modes. Change the shared source rather than adding a product-specific palette or component style fork. The effective-theme catalog updates automatically. Check both product modes in light and dark after editing shared values.

The dark-mode success, warning, and error main colors were subsequently adjusted at user request to be less pale: stronger green, orange, and red. Their values remain owned only by `colors.ts`; light-mode colors are unchanged.

To add a semantic color, first check whether MUI already has the role. Otherwise add it to `sharedSemanticColors`, consume it from `theme.foundation.colors` in the relevant existing styles, and add a Russian usage description/category in `catalog.ts`. The catalog and generated CSS variables enumerate its value automatically.

## Typography

`sharedTypography` configures MUI variants without replacing MUI's default variants. `h4` is used for page titles, `h6` for section/dialog titles, `subtitle1` for card headings, `body1` for default text, `body2` for compact/secondary text, `caption` for captions, and `button` for button text. All MUI variants, including unchanged defaults, are visible in the catalog. Secondary body text changes color through `text.secondary`, rather than introducing another font variant.

`typographyRoles` preserves existing partial overrides for field labels, table headers/cells, chips, navigation items, and navigation headings. Table-header line height explicitly retains MUI's existing `1.5rem` default. These roles are not new MUI variants. The preview combines them with their actual base variant, including body1 inheritance for chips and MUI's table-header line height.

```tsx
<Typography variant="h4">Заголовок страницы</Typography>
<Typography sx={theme => theme.foundation.typography.navigationHeading}>Организация</Typography>
```

Change `sharedTypography.h4` to update page titles centrally. Change a role in `typographyRoles` to update its consumers. The live reference reads the same theme styles, including family, size, weight, line height, and letter spacing. It contains Russian and Latin samples. Local `Roboto, Arial, sans-serif` and both existing Cyrillic/Latin font files remain unchanged.

## Development reference and routing

Run `npm run dev`, then open **Дизайн-система** in either application's existing avatar menu, or visit `/design-system`. The requested reference title is **Design System**; controls and explanatory UI remain Russian. The two sections are Colors and Typography; no component gallery or future-section placeholders are implemented. The section registry can be extended later.

The light/dark control constructs a nested preview of the common theme. It does not update the active theme preference, product mode, or data. The reference has no application selector because its tokens and component foundation are system-wide. Copy actions cover color names/values and typography names, with a visible manual-copy fallback when clipboard access fails.

The reference is an optional utility page on the existing route model. Its origin stays in History state, so refresh and Back/Forward retain the product destination. It does not overwrite remembered product destinations. Product components remain mounted with their portals suspended while previewing; drafts and operation clocks retain the shell's existing behavior. A dirty Cloud draft still blocks navigation to another Cloud section, with visible guidance to return and save/cancel.

`src/design-system/environment.ts` permits access only when Vite `DEV` is true. The avatar entry, parser and navigation adapter enforce that gate. The direct Vite condition on the lazy page import also excludes the page chunk from production builds. Production `/design-system` follows the existing unknown-route fallback; it does not render the reference. No new environment opt-in or authorization policy was added.

## Remaining styling exceptions

This is a theme and shared-style consolidation, not complete elimination of every local style:

- `UnsavedChangesBar.tsx` retains specialized translucent backgrounds, fallback surfaces, borders, blur and shadows. Moving these into generic surfaces would conflate independent visual roles.
- `RoleExplanation.tsx` retains its specialized shadow.
- `ProfileTextField.tsx`, `EmployeeProfileDialog.tsx`, `ApiSection.tsx`, and several group/profile controls retain local typography/monospace/size overrides. They are contextual styles with distinct inheritance; changing them requires separate visual coverage.
- Local emphasis (`fontWeight`), icon sizes, fixed SVG fills/artwork, and inline synthetic preview content remain outside the foundational catalog. SVG masks continue to consume existing theme colors.
- MUI's built-in palette and typography defaults remain owned by the installed MUI version. They are resolved and displayed rather than copied into token files.

Future shared typography/color edits affect theme consumers and the migrated roles. Local legacy overrides can intentionally take precedence. Do not claim full token adoption until those exceptions have been reviewed individually.

## Verification

Run `npm run build` and `npm test`. The existing render harness now checks the common catalog in light/dark modes and development-only routing; route tests cover origin preservation and production denial. Browser verification should include copy actions, the theme selector, preview isolation, history/refresh, dirty drafts, narrow layouts, production menu/direct-route denial, and screenshots of representative product pages in both modes.

Initial consolidation verification (before the subsequent status-color adjustment and removal of the application selector):

- `npm run build`: passed TypeScript and Vite production compilation; the existing large-bundle warning remains. The production output contains no DesignSystemPage chunk.
- `npm test`: passed 74 model/route tests and 53 static/render checks, including the new four-configuration catalog checks and non-development denial.
- Compared serialized palette, typography, and component options with the pre-change theme in all four application/mode combinations. Values match after excluding generated CSS variables and the explicit, visually unchanged MUI header line height.
- Cloud Employees and On-Prem Certificates before/after screenshots at 1440×1000 are byte-identical in light and dark modes. Artifacts: `output/playwright/design-system-before-*.png` and `design-system-after-*.png`.
- Chromium checks passed for both avatar entry points, both selectors, actual color values, clipboard names/values/variant names, persisted-theme isolation, refresh, Back/Forward, return to the origin, dirty Cloud draft retention and visible blocked-navigation guidance.
- The production preview omits the avatar entry in both modes and rejects direct `/design-system` access through the normal unknown-route fallback.
- Colors and Typography layouts were inspected at 320px with no document-level horizontal overflow. Cyrillic samples render with the existing local font. No application console errors were observed.

These are representative regression checks, not exhaustive visual certification of every product screen or browser. The legacy exceptions above remain deliberately unmigrated.

Verification after the shared-foundation clarification and status-color update:

- Removed the application theme parameter, application override slots, reference-page application selector, and application-specific catalog attributes. Both product modes now call the same `makeTheme(dark)` factory and retain shared component defaults/styles.
- `npm run build` and `npm test` pass (74 model/route tests and 53 static/render checks). The existing large-bundle warning remains.
- Chromium verified the common saturated dark status tokens in the actual root CSS variables and catalog after entering from both Cloud Employees and On-Prem Certificates. Light-mode tokens remain unchanged; preview changes do not alter the saved active theme.
- The reference contains no application selector and fits a 320px viewport. Updated screenshots use `output/playwright/shared-design-system-` and `shared-status-` prefixes.
