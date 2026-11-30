# Cloud employee deletion policy in SSO

## Scope and approved configuration

The supplied deletion-policy informer/header request and the user's follow-up define this configuration. The LDAP header places its title and existing Add action on one row, with supporting copy beneath. A shared-policy informer appears before the unchanged connector grid.

The user approved retention options in ascending order: immediately (`0` days), 1, 7, 30 and 60 days. Incomplete-transfer actions are pause deletion (`pause`) and delete anyway (`delete-anyway`). The default is enabled, 30 days, pause. Enabled messages derive from both values, including immediate-deletion wording; disabled messages contain only the disabled statement.

## Shared state and persistence

`src/employee-lifecycle-model.ts` is the policy contract and catalog. `App.tsx` owns one Cloud working copy, persisted under `mts-link-cloud-employee-lifecycle-v1`, and exposes it through `src/app/EmployeeLifecyclePolicy.ts`. No earlier Cloud lifecycle policy or supported-option catalog existed. Future Cloud policy consumers should use this context rather than create page-specific copies. On-Prem has no consumer or writable connection to this policy.

`src/EmployeeDeletionPolicy.tsx` implements the informer and settings dialog. Dialog selections remain a local draft until validated Apply; Cancel, Escape and backdrop dismissal discard the draft. Disabled dependent fields retain their values. The existing snackbar confirms successful Apply. Reopening loads committed settings. Cloud/On-Prem switching suspends the dialog and preserves its draft through the existing mode-aware wrappers; leaving SSO follows existing section unmount behavior. The SSO reset preserves this shared employee policy. The existing Employees reset restores its default alongside the employee working copy.

The dialog uses standard, unoutlined selects with external accessible labels, shared theme tokens, a 720px preferred width, a viewport-limited height, scrollable content and a fixed footer. The disabled informer composes the installed outlined person and small exclamation glyphs; no matching combined asset was present in the supplied icon catalog.

## Lifecycle boundary

The user's explanation establishes the intended production trigger: an AD/SSO offboarding flag places an employee in a pending-deletion queue, with this policy determining the delay and handling of incomplete transfers. This task edits configuration only. No incoming-flag contract, queue UI, blocked-account state, data-transfer executor or deletion service is implemented or inferred. Applying a policy never changes employee accounts, group membership, rules, roles, permissions or synchronization operations.

## Verification

`npm test` includes policy catalog, notice accuracy for every interval/action, disabled-only messaging, dependent-value preservation, persistence and corrupt/unavailable-storage checks. Existing SSO, synchronization, employee, routing and routed-render checks remain in the full suite. Browser verification covers draft cancellation, Apply, disabled controls, refresh, isolated storage, mode/tab visibility, the existing Add workflow, responsive header/dialog layout and both themes. Evidence is recorded under `output/playwright/sso-deletion-policy-*`.
