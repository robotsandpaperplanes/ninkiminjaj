# Cloud SSO identification

The supplied Cloud SSO request defines the interactions. Its production screenshots are functional references; the implementation uses the current Cloud MUI components and theme.

## Integration and state

The previous SSO entry was a notice-only placeholder, with no route, provider implementation, supported-option catalog or mock configuration. The existing sidebar entry now opens `/cloud/sso`; its position, label and styling are unchanged. No On-Prem source is changed.

`src/SsoSection.tsx` renders Identification and the synchronization placeholder. `src/sso-model.ts` owns a versioned synthetic seed, validation and defensive loading. The shared Cloud state owner persists the working copy under `mts-link-admin-sso-v1`. The existing profile-menu reset resets only SSO and closes SSO drafts. Local tabs and committed settings survive tab changes, section navigation, mode changes and reload. Mode-aware dialog, menu and select wrappers suspend popups when Cloud is inactive.

The two switches are independent. Meeting policy is independent of those switches and has none/all/selected states. Switching policy retains committed employee IDs. Empty selected policy applies to no meetings, as explicitly explained in the UI. The picker reads the current Cloud Employees working copy, deduplicates by ID, searches names/emails and retains pending selections across filters. Cancel discards its draft; Apply commits. Counts include only IDs still in the current directory. This does not introduce employee eligibility or provisioning rules.

## Mock boundaries and missing production contracts

- OAuth / Google Workspace is the only demonstrated combination supplied by the screenshots. No additional protocols, providers or capabilities are inferred. A production supported-option catalog remains unspecified.
- Provider check is a delayed local configuration check with explicit mock loading/result copy. No identity-provider connection, token exchange or sign-in is attempted.
- Client ID, scopes and optional certificate are editable demo metadata. Certificate validation checks only the demo text size, not cryptographic validity. Client secret is always masked; replacement input is discarded after save and only its configured marker is retained. No plaintext secret is persisted.
- Domain input is trimmed and lowercased; required values, DNS-style ASCII labels, maximum lengths and case-insensitive duplicates are validated. International domains can be entered in ASCII/punycode form. New domains are unverified. Confirmation/revocation are explicit local state changes without DNS ownership verification. Deletion identifies the domain in a separate confirmation dialog; Cancel preserves it.
- Synchronization is an explanatory empty state without LDAP, imports or synchronization actions.
- Production provider catalogs, certificate/secret handling, DNS ownership evidence, authorization, sign-in enforcement and meeting-policy backend execution require approved contracts. This implementation changes no real authentication or meeting access.

## Verification

Model tests cover normalized domain validation, duplicates, working-copy persistence, independent settings, meeting policy/tab retention, ID deduplication, storage failures, provider validation and Cloud-only route handling. Routed rendering covers the page, required sections, actions, masked secret and existing SSO sidebar selection. Build and the full existing test suite are regression checks. Browser verification results are recorded after the interaction pass.

Chromium checks passed for both tabs and tab retention on reload; mock provider-check loading/result; provider required fields, cancel, save and secret exclusion; domain required/syntax/duplicate/whitespace validation, unverified creation, confirmation/revocation and confirmed/canceled deletion; independent switches; all three meeting policies; empty selection; employee name/email search, multiple selection, selection retained through filtering, committed preselection, cancel and reload. Desktop picker width (760 px), desktop/mobile vertical margins, fixed footer, narrow-page overflow and both themes were checked. Browser Back to On-Prem hides the open picker; Forward restores its search draft. Reset restored the SSO baseline while preserving every other local-storage entry. No application errors were logged; browser informational messages are not application failures. Evidence is under `output/playwright/sso-*`. An independent read-only QA review found no material issues. The production build and full suite pass (59 model tests plus all static/routed renders); Vite retains its existing large-chunk warning.
