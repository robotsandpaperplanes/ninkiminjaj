# Future page adoption

Adopt the library in small, reversible feature changes. Keep each existing renderer available until its replacement passes the relevant acceptance and regression checks.

| Order | Candidate pages | Dependencies and review requirements |
| --- | --- | --- |
| 1. Page framing | Cloud employee detail and On-Prem LAB Network already use the source behind `AdminPageLayout`. Start with those import boundaries, then consider standalone tabs on a tab-heavy page. | Preserve breadcrumb URLs, heading focus, Network tab history, action wrapping and accessibility. Review desktop spacing separately for the legacy standard server frame. |
| 2. Read-only table | Standard On-Prem Accounts or Cloud read-only audit listing. Trial LAB Accounts separately where route-backed detail links are enabled. | Map record IDs, search behavior, pagination and sorting. Verify empty, error, loading and permission-dependent actions. Keep platform-specific columns and audit time formatting in the feature. |
| 3. Overlays and mutations | Common confirmations for Cloud groups and server settings, then a Cloud entity Drawer or LAB detail overlay. Review the multi-step dialog independently with Cloud SSO, standard On-Prem License, and LAB Certificates. | Preserve cancellation and dirty-state behavior. Verify repeated submissions, async errors, keyboard/focus restoration, and resource URLs. Keep LAB's docked Overview and existing operation handoff with the shell. |
| 4. Search adapter | Cloud Global Search, followed by LAB. | Reuse existing ranking and index builders, preserve account scenarios, translated matches, result authorization, route destinations, shortcut behavior, ordering and responsive placement. Standard On-Prem keeps local filters. |
| 5. Shared header and navigation | Cloud, Standard On-Prem, and LAB sidebars use `AdminSidebar`. The shared header remains a separate adoption step. | Capture mode-toolbar variants, URL and state handling, narrow Drawer behavior, wider sidebar widths, external links, LAB installation capability visibility, scenario anchors and overview panel behavior. |
| 6. Domain-specific views | Effective permissions, audit details, product templates. | Integrate the typed presentation views through feature-specific adapters. Keep Cloud access resolution, affected-employee pagination, server diagnostic actions and LAB operation handoff with the corresponding feature. Validate separate Cloud and server contracts. |

For each step, run the existing prototype suite and Storybook browser tests. Compare before/after screenshots in all affected modes at mobile and desktop sizes and both themes. Verify direct URLs, Back/Forward, mode switching, pending requests, persisted fixture state and unsaved edits. Run feature-level permission and concurrency checks once real contracts exist.

Keep the adopter's integration diff separate from library API updates. To roll back, restore that feature's previous renderer and routing adapter while leaving the library reachable for comparison. UI-only adoption should retain existing storage keys and data structures, so rollback can reuse the same working copies.
