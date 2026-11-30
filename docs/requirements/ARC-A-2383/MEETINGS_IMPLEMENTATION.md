# Meetings administration prototype

## Scope

Two On-Prem routes: `/on-prem/meetings-media` and `/on-prem/meetings-settings`.
The previous Meetings children were disabled navigation entries without route owners or implemented settings. The settings entry keeps its existing ID and is renamed to «Управление функциональностью». Parent expansion, other product groups, and sidebar scroll handling are preserved; Meetings expands initially for direct links into its pages.

Implementation follows ARC-A-2383 BR-03–BR-06 and BR-16, using the two supplied HTML references for behavior only. Media configuration, users, capabilities, operation checks and feature state are synthetic. No backend endpoints, real restarts, identity policy, production feature inventory or bitrate values are introduced.

## Requirement mapping

| Requirements | Prototype behavior | Verification |
| --- | --- | --- |
| BR-03, AC-05 | Current confirmed profile, configured supported profiles up to 720p, missing bitrate explicitly indicated; identical/unsupported requests rejected | Model tests: no-op, unsupported and reduced profiles; routed render |
| BR-03, AC-06 | Edit and confirmation stages, explicit restart acknowledgement, simulated asynchronous execution, per-Odin media results, partial/unavailable outcomes, previous profile rollback and confirmed-configuration recovery | Model tests: delayed commit, partial/unavailable and recovery; browser checks recorded separately |
| BR-04, AC-07–AC-08 | IPv4 external addresses only for this demo installation; dual mode capability; address validation and duplicate rejection; old/new comparison; fixed port 1030; automatic Odin listener handling; checked results per node | Model tests: invalid formats, duplicate/unsupported dual mode, successful dual change |
| BR-05–BR-06, AC-09–AC-10 | Supported-catalogue selection, allowed scopes, unique existing user IDs, meaningful state changes, confirmation and actual resulting state/scope; failed application leaves state intact | Model tests: organisation/user changes, inheritance, unsupported feature/scope, invalid user, no-op, failure |
| BR-16, AC-25 | Meetings-only state and history; no product selector; date/time in Moscow, feature, requested action, actual result, scope, user and demo initiator | Model tests: history isolation, idempotence; routed render |

## Demonstration

- The default media fixture supports one external IPv4, all five profiles and port 1030. Documentation-only address ranges are used. No bitrate is supplied.
- Header scenario menu: successful application, dual-IP capability, partial failure, unavailable node, limited profiles. Dual capability remains enabled when selecting an execution-outcome scenario. Entering/leaving limited-profile topology deliberately starts a fresh media fixture. Switching execution outcomes preserves current configuration and history.
- A partial result commits only successful node readbacks. The last globally confirmed configuration stays unchanged and new edits are blocked. Select a successful execution scenario to simulate restored connectivity, then use the recovery action, review and acknowledge the restart. Recovery can fail again under a failure scenario; it never assumes connectivity has returned.
- Profile rollback changes quality only and goes through the same confirmation/acknowledgement flow. It preserves the current external IP configuration.
- Feature management initially has no approved catalogue and disables edits. Select the demonstration catalogue through the scenario menu. Artificial functions A/B are not copies of prototype production-like identifiers. A supports organization scope; B supports organization and individual users. The demo defines explicit organization defaults and user inheritance, without asserting production semantics.
- Select a target by its unique synthetic ID, email and display name. Unsupported combinations are absent from controls and rejected again by the model. Invalid requests are covered by model tests.
- The failure scenario reports unchanged actual state and a failed audit record. No-op requests do not add history.
- Media and feature working copies have independent versioned local storage keys. Media operations persist start time and captured outcome scenario, resume after reload, and continue across navigation. Reset affects only its page. History retains up to 50 media operations / 100 feature records for this prototype.

## Production dependencies

Approved bitrate mapping, actual installation discovery, supported IP families/modes and port behavior, production feature catalogue/scopes/defaults/inheritance, organization identity, authoritative user lookup and administrator identity, backend authorization, idempotent execution, media restart orchestration, node readback/reconciliation and durable audit remain unresolved. UI/model simulations do not establish production compliance.

## Files and verification

Application additions: `src/on-prem/MeetingsMedia.tsx`, `MeetingsFeatures.tsx`, `meetings-model.ts`.
Integration edits: `src/on-prem/OnPremAdmin.tsx`, `navigation.ts`, `OnPremSidebar.tsx`, and `src/app/routes.ts`.
Checks: `scripts/test-meetings.mjs`, new routed cases in `scripts/test-render.mjs`, and inclusion in `package.json` test command.
No Cloud implementation, Chats feature management, Solution Management, Diagnostics, License, Certificates, Network Settings, theme, or migration reference was edited by this task. Existing unrelated working-tree edits are retained.

### Verification performed

- `npm test`: 47 model tests pass in the combined working tree, including 9 Meetings tests and the concurrently added Chats tests. Static/routed render checks pass for both Meetings pages and existing routes.
- `npm run build`: TypeScript and Vite production build pass. The existing large bundle warning remains.
- `git diff --check`: passes.
- Playwright/Chromium: current-quality no-op, acknowledgement guard, successful profile change, invalid IPv4 rejection, external-IP comparison and successful apply, organization change, missing user rejection, identified user change, result/history updates, independent sidebar expansion and scroll preservation pass.
- Partial media operation survives browser reload, reports partial configuration, and successfully restores the last confirmed configuration through the supported workflow after simulated connectivity recovery.
- Desktop light/dark, narrow 390px layout, and confirmation dialog screenshots inspected. Artifacts: `output/playwright/meetings/`. Browser error check returned no application errors.
- Concurrent Chats implementation extracted the feature presentation/engine into `ProductFeatures.tsx` and `product-features-model.ts`. Meetings now uses those shared modules with its own catalogue and storage key. These concurrent edits were preserved; this task did not implement or alter Chats policies.
