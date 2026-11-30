# Existing On-Prem administration

## Scope and sources

The supplied “On-Prem — Existing Administration Pages” request and six legacy screenshots define the scope. Screenshots provide fields and information architecture, not visual styling or provisioning policy. The existing MUI theme, compact tables, visibility providers, scenario menu and scoped reset remain authoritative. `docs/reference/ARC-A-2383/` confirms legacy navigation but does not establish account creation fields, additional server enum values or infrastructure actions. No corresponding `docs/references/` directory exists.

## Pages and behavior

- `/on-prem/accounts`: read-only identities reference `employeeSeed` directly. Search covers names and email, dates sort both ways, and pagination supports 12/25/50 rows. Profile details preserve existing identity information without exposing Cloud roles as On-Prem authorization. Missing phones display “Не указан”; deterministic registration dates are explicitly demo data. There is no second persisted employee list. The account creation entry point explains that the creation contract is missing; it does not invent password, invitation or provisioning rules.
- `/on-prem/security`: registration and SSO availability switches use a draft, Save/Cancel and a confirmation dialog. Provider configuration and Cloud SSO remain separate.
- `/on-prem/servers`: an independent synthetic installation FQDN and eight reference roles populate the registry. Add Server validates hostname, required role/status/state and uniqueness by host plus role. IDs increase from the current maximum. Only observed `UP` and `ACTIVE` values are offered; the role catalog is a reference subset. The contextual menu offers read-only details. Restart, shutdown, deletion and provisioning are absent because their contracts are not established.
- `/on-prem/smtp`: a structured configuration summary opens a single edit dialog. Authentication and encryption controls reveal their dependent fields. Validation covers host, port, sender, conditional username/password and encryption type. Saving requires explicit acknowledgement; dirty cancellation requires discard confirmation. Password visibility affects only newly typed demo input. Password text is cleared on close/save and never persisted; only a synthetic configured flag is stored. SSL and TLS selections do not impose unapproved port coupling. The priority-host switch has no invented per-priority configuration fields.

The existing “Серверы и сеть” sidebar entry opens the registry. Its Network Settings action uses the existing navigation callback to `/on-prem/network?tab=fqdn`; existing IP, FQDN, certificate and history workflows remain intact. Accounts, Security and SMTP entries now receive destinations without duplicate navigation items.

## State and simulation

Security, servers and SMTP have separate version-1 keys: `mts-link-on-prem-security-v1`, `mts-link-on-prem-servers-v1`, and `mts-link-on-prem-smtp-v1`. Only confirmed settings/registry records persist; drafts remain in mounted components. Loading rejects malformed stored configuration and falls back to synthetic defaults. Storage errors retain in-memory usability through the existing hook. Resets affect only the selected section.

The shared scenario menu provides normal, save failure, unavailable and loading demonstrations. Loading is a manually selected preview state, not a fake timed operation. Save failure preserves the existing configuration. Accounts uses a refresh-failure notice with its immutable demo list. No backend, authentication, DNS, SMTP connection test, delivery diagnostic or infrastructure API is invoked.

## Verification

Model tests cover central identity reuse, case-insensitive search, sorting, source immutability, server validation/duplicates/IDs and SMTP conditional validation/password exclusion. Route round trips and static application renders include all four new destinations. Full build and existing test suite remain the regression checks for Cloud and previously implemented On-Prem sections.

Backend account creation/provisioning, server capability catalogs/actions, installation FQDN integration and SMTP secret storage/transport require approved contracts. The registry FQDN is an independent demo value and is not synchronized with per-product Network Settings.

### Completed browser checks

Chromium checks passed for account search, next-page navigation, date sort and the account creation notice; Security confirmation and persistence after reload; server required-field validation, creation/persistence and Network Settings navigation; SMTP conditional controls, port validation, password visibility, password exclusion from storage, persistence, dirty cancellation, simulated save failure and reset isolation. SMTP save/reset comparisons preserved every unrelated browser storage entry. The mobile dialog was checked at 390 × 844 with at least 40 px vertical margins; dark mobile and light desktop screenshots are under `output/playwright/administration-*`. No application errors were reported in the browser console. Full cross-browser/accessibility certification is not claimed.

### Files added or updated for this change

- `src/on-prem/Accounts.tsx`, `accounts-model.ts`
- `src/on-prem/Security.tsx`
- `src/on-prem/Servers.tsx`, `servers-model.ts`
- `src/on-prem/SMTP.tsx`, `smtp-model.ts`
- `src/on-prem/AdministrationShared.tsx`
- `src/on-prem/OnPremAdmin.tsx`, `OnPremSidebar.tsx`, `navigation.ts`
- `src/app/routes.ts`
- `scripts/test-administration.mjs`, `test-routes.mjs`, `test-render.mjs`
- `package.json`, `docs/INTEGRATION.md`, this implementation note

Pre-existing workspace edits were retained. Cloud source, original Network workflows, Solution Management, Logs, License, Certificates, product administration and migration sources were not edited by this change.
