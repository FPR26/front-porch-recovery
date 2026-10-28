# Phase 18A — per-section maintenance

October 28, 2026. Owner authorized this phase. Paid membership launch remains on hold. Phase 9B mute migration/behavior is unchanged.

## Admin use

Open Admin → Section maintenance. Each section has Available / Under maintenance, a plain-text visitor message (1–500 characters), and its own Save button. Nothing changes until Save is confirmed. Reopen a section with Available. New installs seed all 21 switches OFF (available). Home, Rough day?, Contact, Account, app-install and legal pages cannot be closed from these controls.

Menus, bookmarks and child routes use the same gate. Story / story-submit share Porch Stories; porch topics share The Porch; resource detail pages share Resources. Verified admins see an Admin preview notice instead of the maintenance page. Preview does not grant extra data access. Status is checked on startup, when the tab becomes visible, and every minute while visible. A first status-fetch failure leaves the free app usable; a later failure retains the last good status. Offline or older app copies cannot receive a new switch instantly. Maintenance is a presentation/operational control, not a replacement for RLS or a way to make existing public content confidential.

## Saved data and writes

The additive migration `migrations/phase18a_section_maintenance.sql` creates private settings/history tables, a public status-only RPC, admin-only optimistic-version updates, and insert/update statement guards on the affected content tables. A transaction already writing finishes before a switch can be confirmed, due to a shared settings-row lock. Member writes are refused while closed, including requests from an already-open old page. Existing ownership checks/RLS still apply. Admin-authenticated DB writes can continue for maintenance. Anonymous/service-only story submissions have no admin user identity and remain paused even if the submitting browser is an admin preview.

Guarded areas: Community posts/comments/reactions; My Recovery logs/goals; Daily Porch reflections/bookmarks; recovery plans; toolbox pins; meetings/support items/check-ins; wins; weekly reviews; Journal entries; supporter workbook answers; Porch Story submissions/updates. Tables for mutes, blocks, follows, reports, notifications, profiles, billing snapshots and access grants are not guarded. Deletes remain available for privacy/account cleanup; switches never delete or rewrite member content. Device-local Check In data is controlled by the updated page UI, not a remote database trigger.

Supporter maintenance stops new production Checkout Sessions through `checkoutAllowed` when the updated live function is deployed. Portal/sync, renewals, webhook processing and existing grants remain independent. A previously issued Stripe Checkout URL is not automatically expired by a maintenance switch; do not use this as the financial emergency stop procedure. Existing billing management in Account remains available. Saved workbook read/clear APIs remain available under their existing owner-only permissions.

## Deployment

1. Apply ONLY phase18a_section_maintenance.sql to ptmazxslypzslhhcqudn after the existing Phase 11/12/15 tables. Do not replay Phase 9B or other historic migrations. The new migration is transactional; a failure rolls it back. No migration-history row is fabricated by hand.
2. Deploy membership-live-api and submit-porch-story from the updated repo. Keep all billing launch flags OFF. The story endpoint returns a friendly 503 on the maintenance database error. The live webhook does not need redeployment for a checkout-only gate.
3. Publish index.html, admin.html, section-maintenance.js, admin-section-maintenance.js and sw.js together. Service-worker cache version v8 includes the public maintenance module for offline app startup. Admin HTML/module and settings RPC results are never added to the service-worker cache.
4. Confirm the public status RPC returns 21 available sections and the published HTML/modules are present. Do not switch a live member area OFF merely for a test. Local DB/DOM fixtures cover closed/reopen paths without disrupting members.

## Validation

Local Postgres-compatible fixture passed defaults, public status/private settings, denied anonymous/member edits, protected-route rejection, stale-admin version rejection, member save blocking, unaffected comments, admin preview writes, reopening and preserved data. Eighteen DOM regression tests passed across maintenance, existing production billing and admin access grants. Both changed Edge Function entry points typechecked; app/admin inline scripts, maintenance modules and service worker parse successfully. No live migration or publication is claimed by these local checks; append exact deployment evidence below.


## Live installation evidence

October 28, 2026: applied ONLY phase18a_section_maintenance.sql through the authenticated Supabase SQL Editor for ptmazxslypzslhhcqudn. Query returned sections=21, closed_sections=0 after commit. Earlier migrations were not replayed and no migration-history row was inserted manually. Frontend publication and function deployments still pending at this checkpoint.

Server deployment checkpoint, October 28, 2026: updated membership-live-api runtime with the section_is_available checkout guard and updated submit-porch-story with the maintenance 503 response through Supabase's authenticated Code editor. The story deployment displayed Successfully updated edge function. All five closed-membership deployment checks passed afterward. Public maintenance status returned 21 available sections and anonymous control writes were denied. Website publication is pending at this checkpoint. The local verifier tools/verify-section-maintenance.mjs checks both backend status/permissions and published app/admin/assets without closing any section.


Publication completed October 28, 2026: GitHub browser upload commit b155b885f4fec07d411fd7baf36278a0cad27f24 published the five public files to main. GitHub Pages verification passed all six checks (21 sections available, anonymous writes denied, app routing markup, admin control markup, both modules). All five hosted file bodies matched the tested local source after newline normalization, including sw.js v8. No live section was closed for verification. The browser commit was fetched and merged locally; conflicts were only newline differences and were resolved using the identical tested source. Local main preserves the backend migration/tool commits as well. Direct agent git push remains blocked by Windows credential-manager process permissions; no credential was extracted.
