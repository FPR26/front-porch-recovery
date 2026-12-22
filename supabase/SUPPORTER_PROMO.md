# FPR2026: one free Porch Supporter year

The existing Stripe live and sandbox ledgers and flags are never modified. No customer, Checkout Session, card or subscription is created by the promo. It has its own one-per-confirmed-account redemption ledger and access source. Closed/past cutoff affects new claims only.

## Controlled rollout

1. Apply only `migrations/phase22a_supporter_promo.sql` after the existing production entitlement/annual guide migrations. New campaign starts paused. Confirm checkout and benefits flags have not changed.
2. Deploy the updated `supporter-medallions` Edge function so server-side medallion authorization recognizes the distinct promo source; existing cards and annual-guide handlers use the updated entitlement/guide RPCs. Confirm the annual PDF is readable by the existing private server path; never make the bucket public.
3. Publish the app and v65 cache, verify signed-out #supporter and confirmed isolated test account acceptance with operator-approved staging. Do not fake live entitlements or use Stripe.
4. With the approved launch action, set the campaign enabled only if cutoff is still future. To pause, set it false. Both operations are private/service-operator only; neither changes redeemed access. New redemptions always stop at January 22, 2027 00:00 America/Denver (07:00 UTC).
5. A redemption gives one Denver calendar year from server acceptance. The only approved code is `FPR2026`; repeated requests return the original end date. An expired promo cannot be redeemed twice. Existing paid and reviewer/no-charge records remain untouched. Guide eligibility additionally requires the private PDF and an active promo or the established verified paid annual rules.

## Disposable regression

Install `@electric-sql/pglite@0.3.14` in a disposable Node workspace; copy this test there together with candidate SQL as `promo.sql` and phase14a SQL as `benefits.sql`. Run `node supporter-promo-postgres.test.mjs`. It creates disposable synthetic data only. Browser acceptance varies guest/verified account, invalid/correct code, exact date, free tools, and no payment; never create a transaction for the promotion.
