# Cloud SSO employee synchronization

The supplied Cloud SSO Employee Synchronization request and production screenshots define this prototype. The existing `/cloud/sso` route, sidebar, theme, Identification UI/state and On-Prem modules are preserved.

## State and integration

`src/sso-sync-model.ts` defines connectors, structured conditions, rules, preview snapshots, ownership and background operations. `src/SsoSyncSection.tsx` owns connector actions and modal presentation; `SsoSyncRuleDialog.tsx` implements configuration/preview; `SsoSyncResults.tsx` is shared by previews and historical success/partial/error results. MUI dialogs have fixed headers/footers, an 800 px preferred width and `calc(100dvh - 80px)` maximum height. Mode-aware wrappers and selected-tab visibility suspend their portals without discarding drafts.

`App.tsx` owns the independent working copy under `mts-link-admin-sso-sync-v1` and advances operations independently of page/dialog visibility. Captured start times allow operation completion after refresh. The existing SSO reset restores both SSO configurations and histories; it does not roll back previously committed group membership or modify unrelated storage. There is no production operation service or atomic multi-store backend transaction. Changed target membership or source data causes the operation to fail without overwriting concurrent edits.

Group updates target existing ordinary **Groups (multi)** entities only. The current-groups comparison assumes a single group per person, and Roles is an independent model. Neither store is synchronized by this feature. System/administrative groups are excluded. Membership updates preserve permissions, settings, quotas, managers, invitation configuration and unrelated groups. A focused dependency adjustment in `MultiGroupPage.tsx` reconciles incoming committed membership with an open settings draft and excludes legacy aliases from duplicate manual addition.

## Connector workflows

The deterministic inventory demonstrates synchronized, problem, never-synchronized and disabled connectors. Cards show dates, demo token expiry and LDAP group counts. Menus support ID copying, confirmed one-time demo-token replacement/copy, confirmed read-only directory synchronization, connection editing, confirmed disable/re-enable, LDAP group selection and confirmed deletion. Running operations lock conflicting connector edits. Token/password text is not persisted; only presence/revision metadata is stored. Connector runs refresh only mock source status and never apply destination rules without a separate preview/Apply.

Removing a connector leaves linked rules visibly unavailable and preserves employees, memberships and captured results. Removing a rule also preserves applied memberships; no unapproved cleanup/cascade is inferred. LDAP group management selects from a deterministic source catalog; it does not create, edit or delete actual AD groups.

## Evaluation and safe membership behavior

LDAP records have separate IDs and an explicit `cloudId` crosswalk to existing Employee IDs. Names/emails are displayed from the current employee working copy; email is not an identity key. A curated map recognizes only the legacy group identities actually used by the demo (`obrien`, `yorke`, `bellamy`). It does not migrate the independent group directory.

The mock records demonstrate `city`, `dept` and AD-group membership, including unlinked and erroneous records. Structured conditions are evaluated deterministically using AND/OR. Preview is read-only and includes employee-level additions, exclusions, missing records and errors, with a separate unchanged count. Counts come from the detailed records. Reopening preview recalculates from current source/configuration/membership. Applying captures that result, waits for the simulated operation to finish, and commits only valid membership changes. Partial completion retains missing/error records in the report.

Mixed mode preserves manual and pre-existing SSO membership. Exclusions are limited to IDs owned by the applying demo rule. Matching memberships owned by another demo rule may be shared; an exclusion does not remove another rule's assignment. Invalid or unresolved LDAP records never remove their known previous assignment. This explicit demo provenance is not a production multi-rule precedence policy. Moving an already-applied rule to another target is blocked; creating a separate rule avoids undocumented cleanup of its previous destination.

Historical results retain executed rule/source/target/condition/employee snapshots instead of recalculating from edited rules. Rule edits preserve operation history. All dates use the Moscow time zone.

## Unsupported or ambiguous contracts

- No authoritative Channel or Group Chat directory exists in this Cloud prototype. Both target types are represented, with an explicit unavailable-target message and blocked progression; no parallel fake directory is created.
- Only the supplied generic MTS Link/local connector types exist. An organization using one type is restricted to that same type. Additional local-type compatibility permissions are unspecified and are not inferred.
- Only FreeIPA (Ald Pro), LDAP 3, the screenshot's no-encryption example and mixed membership mode have documented demonstration values. Existing provider text is preserved on editing; an additional production provider/version/encryption/mode catalog requires approval. No secure connection capability is implied by the demo.
- The base-filter field is connection metadata, not an arbitrary LDAP query engine. Identity matching, provisioning/deprovisioning, directory schema, connector availability, credential handling, token lifetime/revocation, authorization, deletion cascades and production rule precedence require backend/product contracts.
- Seed connector/rule statuses are synthetic examples. Completed execution history is recorded only for operations actually performed in this mock session. No LDAP contact, real token or production synchronization occurs.

## Verification

Fourteen focused model tests cover preview immutability/counts, explicit identity matching, AD/attribute AND/OR evaluation, delayed/partial commit, ownership-safe exclusions, manual/permission/unrelated-group preservation, overlapping rules, idempotence, immutable history, stale preview/in-flight rejection, invalid/unresolved records, compatibility/field validation, unavailable targets, recovery after reload and defensive secret-free loading. The full model suite contains 73 passing tests; the production build and existing static/routed renders pass. Vite retains the existing bundle-size warning.

Chromium interaction checks passed for connector required fields, incompatible-type disabling, port validation, password visibility/exclusion, connection prefill/cancel, LDAP group selection, one-time token replacement/copy, ID copy, confirmed disable/re-enable and deletion. Rule checks passed for all three represented target types, unavailable target blocking, condition add/remove, preview recalculation, exact category counts, error details, read-only preview, partial application, owned exclusions, background continuation through tab changes, section navigation, reload and On-Prem, draft creation/deletion and linked-connector deletion consequences.

The group-detail regression pass confirmed that a pending group-name change survives background completion, saving it retains the new members, and the manual picker does not offer canonical employees again through legacy aliases. Historical results preserve the original target name after renaming the group. Identification provider state and all On-Prem storage entries remained unchanged. Scoped reset preserved every non-SSO storage entry, including committed memberships.

Light/dark desktop and 390 × 844 layouts were inspected. Dialog width/margins, scrollable contents, fixed footers, target-picker portal isolation and pending-rule draft retention across browser Back/Forward were checked. Final mobile close-button and empty-result readability checks pass. Evidence is under `output/playwright/sso-sync-*`. Browser logs contain no application errors; environment MUI focus-visible warnings were observed. Independent read-only QA findings were fixed and re-reviewed.

Manager cleanup follows the existing group membership invariant: only an authorized exclusion that removes the current manager clears that reference. Manual or unrelated manager assignments are preserved.
