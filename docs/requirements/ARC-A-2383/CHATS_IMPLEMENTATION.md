# Chats feature management prototype

## Scope and sources

`/on-prem/chats-settings` implements Chats > Feature Management, retaining the existing navigation ID. ARC-A-2383 BR-05, BR-06, BR-16 and AC-09, AC-10, AC-25 define the behavior. The supplied `02` HTML is a functional reference only. Meetings supplies the existing MUI page, wizard, confirmation and result conventions, now shared through `ProductFeatures.tsx` and `product-features-model.ts`.

Meetings retains its catalog, storage key, default scenario, validation behavior, columns and modal presentation. Chats has its own component instance, catalog, draft, results, scenarios, reset and storage key (`mts-link-on-prem-chats-features-v1`). Cloud and historical migration files are unchanged by this task. Product groups still expand independently and existing sidebar scroll handling is retained. Direct Chats links expand Chats initially.

## Demonstration and limitations

No approved production Chats feature catalog was found. The initial unconfigured scenario disables changes and explains the missing dependency. Select the synthetic success or application-failure catalog from the existing header scenario menu to exercise changes. No product selector is present.

`demo-chats-a` permits organization scope; `demo-chats-b` permits organization and user scope. Both default to disabled. In this mock only, users without explicit settings inherit the organization value; explicit user settings remain unchanged by organization commands. These artificial definitions and their scope/default/inheritance rules establish no production capability or policy. HTML examples `meetingToChatCall` and `autoBroadcatingOnCalls` are not enabled or treated as an approved inventory. No licensing rule is introduced.

User selection displays a unique synthetic ID, email and name. Unsupported features/scopes, missing or unknown users, non-boolean actions and inconsistent targets are rejected before mutation. Repeated commands matching the effective value do not write an override or add history. Successful changes affect one feature and target only. Failure simulation retains previous values and records the unchanged actual state. Result dialogs show actual mock state and scope.

History stores Moscow date/time, feature, requested activation/deactivation, resulting state, scope, user identity, demo initiator and simulated success/error. The latest successful record per exact feature/scope/user is current; older successful records are archived. Failed attempts are marked unapplied and never supersede success. These labels describe command records, not production scope precedence. History is capped at 100 records; it is browser-local rather than a durable audit log. Restore filters unsupported and cross-product records from the Chats working copy.

## BR/AC mapping

| Requirements | Implemented prototype behavior | Evidence |
| --- | --- | --- |
| BR-05, AC-10 | Catalog allowlist, allowed scopes, unique existing synthetic user, invalid/incomplete request rejection without mutation | Chats model rejection tests; modal scope/user controls |
| BR-06, AC-09 | Review and explicit confirmation, actual state and scope, success/failure history, safe no-op handling, preservation of unrelated values | Organization/user toggles, no-op and failed-result tests; result/history render |
| BR-16, AC-25 | Navigation determines product, Chats-only catalog/history, separate persistence and reset, no repeated product field | Route, isolation, restore and static render tests; existing Meetings regression suite |

These are simulated acceptance behaviors, not production compliance.

## Backend integration dependencies

Production requires an approved Chats catalog with IDs, scopes, defaults and precedence; authoritative organization/user resolution and administrator identity; approved authorization contracts; idempotent backend execution; actual state/scope readback and error/reconciliation semantics; durable product-scoped audit history and retention/status rules. No backend API is introduced. MUI core tables match the installed Meetings implementation; MUI X is not installed and no new UI dependency is added.

## Files and verification

Application: `ChatsFeatures.tsx`, `chats-model.ts`, `ProductFeatures.tsx`, `product-features-model.ts`; shared extraction in `MeetingsFeatures.tsx` and `meetings-model.ts`. Integration: `OnPremAdmin.tsx`, `OnPremSidebar.tsx`, `navigation.ts`, `src/app/routes.ts`. Tests: `scripts/test-chats.mjs`, Chats cases and explicit TS import handling in `scripts/test-render.mjs`, and test registration in `package.json`.

`npm run build` passed (existing large bundle warning remains). `npm test` passed 47 model tests and all static/routed renders, including existing Cloud, On-Prem and Meetings coverage. Chromium checks passed: direct Chats entry and default catalog blocking; organization activation; missing-user validation; identified user deactivation; actual result dialogs; history and reload persistence; absent product selector; independent Meetings/Chats expansion; sidebar scroll preservation after expansion settles; navigation and failure isolation from Meetings; simulated failed application with unchanged actual state and unapplied history record. Desktop and 375 px screenshots were inspected; tables retain internal horizontal scrolling. No application errors were logged. A read-only QA review found no actionable issues. Screenshots: `output/playwright/chats-features-desktop.png` and `chats-features-mobile.png`.
