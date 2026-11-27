# Phase 19A — Founding supporters and sponsored access

Built 2026-11-01. Paid checkout and paid benefit flags remain unchanged/OFF.

Confirmed accounts opt in to one 365-day founding year. Starts on successful claim, not signup. Existing accounts can claim too while enrollment is open. No automatic grants, card, Stripe subscription, emails, or renewal. Closing enrollment stops new claims without affecting claimed years. Claims cannot be repeated to extend a year or undo an admin revocation. Longer active grants are preserved. Expired access retains owner read/clear of workbook answers through existing APIs.

No-charge grants already cover workbook and card collection. Sponsored access continues through Admin > Member Profiles > Supporter and sponsored access > choose 365 days > Grant no-charge access. Private codes and automated delivery are deferred; direct grants avoid a shared public code being reused. Future newsletter remains deferred.

Database: apply supabase/migrations/phase19a_founding_supporters.sql once. It creates private settings/claim tables and three RPCs. Enrollment defaults CLOSED. Admin > Member Profiles > Founding supporter enrollment > Open enrollment activates the reviewed offer. Public/member pages show offer only when open or already claimed. Server enforces confirmed email, once per account, closure and maintenance; profile row lock serializes per-member claims with admin grants. Claim history contains no workbook answers. Only admins receive aggregate claim count. Local authorization tests cover RLS, RPC privileges, repeat claims, revoked grants, closure, maintenance and billing gates.

Public files: index.html, admin.html, founding-supporters.js, app-version.json, app-updates.js, sw.js. Release 2026.11.01.19A. Core cache includes new module; no claim credentials or private content cached. No background email or payment action.

Validation: founding database integration passed; 44 UI/regression checks passed across founding offer, admin grants, app updates, workbook and card collection. Tests use isolated synthetic identities. No real founding claim made by tests.

Deployment and activation: pending. Do not describe enrollment as live until migration, public-file publication and open status are verified.

Deployment confirmed 2026-11-01: phase19a migration applied successfully and returned paid flags false/false. Enrollment opened with explicit settings update after source publication 1491112. Public get_supporter_founding_offer returned enrollment_open=true without identities or private dates. User confirmed a real claim on 11/1/2026 through 11/1/2027.

## Future paid seven-day trial requirements — owner approved November 27, 2026

Implement a separately consented seven-day supporter subscription trial when paid checkout is ready. Show the selected recurring price, billing interval, exact first charge date, automatic conversion after seven days unless cancelled, and an accessible cancellation method before confirmation. Collect payment details using the payment provider. Verify trial/subscription states and entitlement changes through authenticated backend and webhook handling, including cancellation before the first charge, failed payments, retries, and duplicate requests. Test before enabling public checkout.

Existing no-card workbook trials retain their original terms and never silently convert. Existing founding years and no-charge grants retain their promised duration and require a separate explicit subscription opt-in for billing. Preserve read access to saved workbook answers after expiry. New guided plan/review/progress features are planned membership benefits; existing free tools and saved information retain current access. Paid automatic trial billing is still pending implementation.
