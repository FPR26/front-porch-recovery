# Restricted app key and launch status

October 25, 2026. Payments remain closed. Owner confirmed Utah business location, U.S.-only initial sales, and no Utah sales-tax license. These answers are recorded; do not ask them again.

## Completed and accepted

Owner terminal reported PREPARATION COMPLETE: live product/prices and period-end cancellation portal configured, live webhook disabled, disabled Supabase configuration uploaded. Preparation key was not saved or uploaded. Stripe Workbench independently showed successful product/price creation and the precise two-option cancellation validation error; the corrected preparation then completed. Do not rerun catalog setup or repeat sandbox payment tests.

## Separate app key

Completed October 25, 2026: the owner created the reviewed custom restricted LIVE key named FPR live app. This credential is separate from FPR setup / FPR setup 2. The app key needs these individual resources (not whole Core/Billing groups):

| API endpoint search | Permission |
| --- | --- |
| /v1/customers | Write |
| /v1/products | Read |
| /v1/prices | Read |
| /v1/subscriptions | Read |
| /v1/invoices | Read |
| /v1/checkout/sessions | Write |
| Customer Portal: /v1/billing_portal/sessions and /v1/billing_portal/configurations | Write |

Verified live Dashboard summary: 7 resource groups, 3 write and 4 read. Stripe combines portal sessions and configurations in one Customer Portal resource, so Write also permits portal configuration changes; separate session-write/config-read scopes are not available in this UI. The app code still uses a fixed configured portal ID. No Accounts, product/price creation, webhook configuration, payouts, refunds, transfers or event reading is requested for the application. Do not duplicate the preparation key and leave its provisioning permissions enabled.

Historical alternative installer instructions (not needed for the completed Dashboard installation below). Do not run this installer again merely to duplicate the saved key:

~~~powershell
& "C:\Users\jwlds\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" "C:\Users\jwlds\front-porch-recovery\tools\install-runtime-key.mjs" --apply
~~~

The installer requires an rk_live_ key, verifies the prepared product/prices/portal plus read access for customers, subscriptions (expanded invoice), invoices and Checkout Sessions, then stores only STRIPE_LIVE_SECRET_KEY and FPR_MEMBERSHIP_LIVE_ENABLED=false in Supabase Secrets. It does not store this app key in the local checkpoint; only a success marker/time. A protected temporary env file is removed afterward. Already marked success returns before requesting another key. Product/price IDs bind the checks to the prepared catalog without granting Accounts read.

All Stripe verification calls are GET. These checks prove accessible read paths, not write permission or absence of every extra permission: inspect the key's final scope summary before creating it. Portal session/Checkout write capabilities remain explicitly assigned and are not exercised by creating dummy customers, sessions or charges. The app's eventual first real purchase still requires express launch approval. No invoice/customer data is printed. Failure diagnostics use safe error metadata only.

Plan mode (no clipboard, network or secrets): run the same command without --apply. The agent tested synthetic catalog/permission/closed-state cases and syntax, not a real runtime-key upload. The owner did not run this installer; the key was installed directly through the authenticated Dashboard, as recorded below.

## Receipt review — implementation need not copy account email

Stripe's Checkout API documentation confirms that when an existing Customer has no valid email, Checkout stores the email entered during the session on that Customer. The current customer creation intentionally supplies only internal FPR identity metadata; that is compatible with Checkout collecting the billing contact. Do not add an unnecessary second transfer of the member's account email. An existing valid Customer email is prefilled and not editable in Checkout; the prepared portal allows email updates.

Receipt emails are a separate live Dashboard setting: Settings → Business → Customer emails. With explicit owner approval on October 25, 2026, Successful payments and Refunds were both enabled directly and observed ON after a page reload. The preparation tool did not change them. No receipt was sent or real payment attempted in this review. Actual email delivery remains part of eventual controlled live acceptance; support replies already use frontporchrecovery@gmail.com.

Sources: https://docs.stripe.com/api/checkout/sessions/create (customer parameter); https://docs.stripe.com/receipts .

## Utah tax and U.S.-only policy — HOLD

Owner has no Utah sales-tax license. Publication 25 says Utah sellers with an established presence must have a sales-tax license and provides the official TC-69 registration route. Publication 64 treats remotely accessed prewritten software used in Utah as taxable and discusses bundled taxable/nontaxable charges. FPR combines app functionality with digital content; treating it as exempt simply because its purpose is peer recovery support is not established. Confirm classification/registration and destination sourcing with Utah Tax Commission or a qualified tax adviser before the first paid sale. This review is not a determination of the exact bundled tax code, every state's nexus, or a filing obligation in all states.

Official registration: https://tap.tax.utah.gov/ — Apply for a tax account(s), TC-69. Identity/banking/tax identifiers belong only in the official registration flow, not chat or repo. No application was filed by the agent. Skipping optional Stripe Tax onboarding did not resolve the tax obligation. Do not add a Stripe registration date/number that has not been obtained from the state.

The pinned hosted Checkout API has an allowed_countries parameter for SHIPPING addresses, not billing-address country selection. This digital membership has no shipping fulfillment. Do not pretend a shipping field or USD-only pricing enforces the requested U.S.-only buyer policy. The U.S.-only payment restriction remains a launch gate requiring a supported pre-payment country check/checkout design (or an explicitly approved supported Stripe rule). No international payment has been enabled. The public free site remains available worldwide.

Sources: https://tax.utah.gov/forms-pubs/pub-25/ ; https://tax.utah.gov/forms-pubs/pub-64/ ; pinned Stripe 19.1.0 Checkout SessionCreateParams billing_address_collection, ShippingAddressCollection and Card.Restrictions.

## Monitoring — configured process still pending

Before launch, designate who receives/handles failed live webhook deliveries, disputes/refunds and payment failures, plus Supabase production function errors. Use current Stripe/Supabase notification destinations and access controls; a public HTTP check alone cannot prove a private billing snapshot is current. Existing handler logs contain fixed stage/category only, and operation errors return retryable responses. No background monitor or notification subscription has been installed. Do not describe a documented runbook as a running monitor.

## Remaining sequence

1. Completed: separate app key created and privately installed through Supabase Dashboard; processing remains OFF.
2. Resolve Utah registration/classification and U.S.-only pre-payment enforcement; set correct tax/receipt settings and final disclosures.
3. Configure/verify operational notifications and responsibility.
4. Review launch readiness and obtain explicit approval before processing/delivery activation or the one controlled real purchase. Keep independent free tools and no-charge grants available throughout.

## Direct live Dashboard receipt review — October 25, 2026

Read the live Customer emails page in a separate browser tab so the existing API-key page was preserved. At the initial read-only review, Successful payments and Refunds switches were both OFF. Support replies already point to frontporchrecovery@gmail.com. No switches were changed during read-only review. The owner subsequently approved both changes explicitly; both switches were enabled and observed ON after refreshing the live settings page. This is not a repeat request about tax/geography.

Latest public disabled-deployment verification: all five checks passed on October 25, 2026. Local runtime-key tests: five passed. Full preparation/handoff regressions are run only for relevant code changes; prior payment acceptance is not repeated.

Receipt configuration completion — October 25, 2026: Successful payments ON; Refunds ON; saved values observed after refresh. No other email switches were changed. All five public disabled-deployment checks passed after this operation, including checkout_open=false and service_ready=false. Do not request the same receipt approval or repeat payment tests for this setting change.

October 25, 2026: prepared the FPR live app creation form directly in the owner browser with Checkout Sessions, Customer Portal and Customers Write; Invoices, Prices, Products and Subscriptions Read. Note names only intended Supabase Secrets storage and disabled launch state. Final review confirmed 7 permissions / 4 read / 3 write. Stopped before Create key pending action-time approval; key not created in this record.

## Runtime key installed directly — October 25, 2026

Owner approved Create key for FPR live app and subsequently created it in the prepared Stripe form. The one-time new-secret-key dialog was observed without printing or capturing the secret. The agent used its Copy key control and pasted directly into the masked Value field at the authenticated Supabase project ptmazxslypzslhhcqudn, Edge Function Secrets, name STRIPE_LIVE_SECRET_KEY. The target field was checked only for the rk_live_ restricted-live format; no raw credential was emitted. Supabase confirmed: Successfully created new secret "STRIPE_LIVE_SECRET_KEY", and the new secret appeared in the custom-secrets list.

The existing FPR_MEMBERSHIP_LIVE_ENABLED secret was left unchanged. The public closed-deployment checker passed all five checks at 2026-10-25T17:24:07Z after saving: production checkout closed, service not ready, live webhook refuses processing, and anonymous access denied to the two member RPCs. No real Stripe read probes or payment/write acceptance were performed with this credential. The local DPAPI installer's runtimeKeyStored marker was not updated because that installer was not run. Do not rerun setup or the installer based only on the absent marker; the Dashboard installation is the accepted evidence. No credential was saved in this document or source files. Tax, U.S.-only enforcement, operational monitoring and explicit launch approval remain pending.

## Billing address preparation and Radar pricing — October 25, 2026

Local source now requires billing_address_collection=required and customer_update.address=auto for newly created production Checkout Sessions. Client-supplied collection/address/shipping overrides are ignored. Sandbox settings are unchanged. This is preparation for destination tax/country checks, NOT U.S.-only enforcement, and is not yet deployed. Existing open-session reuse is unchanged; any future checkout activation must review/expire old sessions created before this setting, if any exist. Fifteen production server tests and sixteen shared sandbox handler regressions passed; no payment acceptance flow was repeated.

Owner requested exact Radar cost review before choosing an approach. Stripe's United States public Radar Plus pricing dialog was opened directly: pay as you go is USD 0.07 per screened transaction, no recurring fee. Alternative subscription: USD 14/month includes 200 transactions, then USD 0.07 per additional screened transaction. Plus includes custom rules; Standard does not. Examples for the pay-as-you-go fee alone: 100 screened transactions = USD 7; 200 = USD 14; 1,000 = USD 70. These are screening counts, not a promise of fees only on successful purchases. Ordinary payment/Billing fees remain separate. This is public U.S. pricing, not a negotiated account-specific quote. No Radar upgrade, trial, rule, or paid subscription was activated. Source: https://stripe.com/radar/pricing (United States, For your business, Radar Plus, Show pricing).

A proposed country rule still needs supported payment-method coverage, missing-country handling and account-rule review before activation. Address collection alone, card-issuer country and IP location do not prove U.S. billing residency. Tax registration and operational monitoring remain open launch gates.

## Radar Plus activated — October 25, 2026

Owner chose pay as you go and explicitly approved the final live-account confirmation including daily deductions and payout-bank fallback. The agent clicked Confirm in the live Stripe account. Stripe displayed "Plan changed to Radar Plus"; the resulting plan page showed Radar Plus, Pay as you go, USD 0.07 per screened transaction. This is an active paid screening plan starting today, with no monthly subscription selected. Fees are deducted daily from the Stripe balance, or collected from the payout bank account when that balance is insufficient. It can be canceled or changed through Stripe.

No country-blocking rule was created or enabled by this plan change. Production processing and checkout gates were not changed. The local billing-address preparation remains undeployed. Continue with country-rule coverage and missing-country handling; do not describe the U.S.-only restriction as implemented yet. Tax registration/classification, monitoring and separate paid-launch approval remain pending.

## U.S. billing-country Radar rule enabled — October 25, 2026

Live account acct_1UT0DXA3b6Rx7oa0 now has custom Block rule ssr_1UUVNnA3b6Rx7oa05UTyJMcd, category Policy abuse, condition:

Block if is_missing(:billing_address_country:) OR :billing_address_country: != 'US'

Stripe accepted the condition and the saved rule list showed Enabled and 100% traffic. All seven rows were visible in the live rule list, with no Allow rule. Existing risk and verification rules were left unchanged. Validation used Stripe's historical rule preview (October 21–25, no matching payments); this confirms accepted syntax, not live payment acceptance or demonstrated payment-method coverage. No purchase was created.

This rule applies across this Stripe account's Radar-screened transactions, including renewals; it is not scoped to membership metadata. Future unrelated Stripe sales must review this account-wide policy. It checks the provided billing country, not physical residence or card issuing country. Missing countries are blocked explicitly because Stripe comparisons against missing attributes otherwise do not match. Do not add Allow rules or allow-list bypasses that defeat the country restriction without reviewing their effect. Current documentation says supported payment methods inherit active Radar rules; actual launch-method acceptance remains unverified.

Required next deployment: production Checkout billing_address_collection=required and customer_update.address=auto are committed locally in d5be2b5 but not deployed. Deploy membership-live-api from the original repo while FPR_MEMBERSHIP_LIVE_ENABLED stays false, then retain the separate launch gates. Without collection, even a U.S. buyer with missing billing country can be declined. This saved rule does not open payments, resolve tax registration or install monitoring. Sources: https://docs.stripe.com/radar/rules/reference ; https://docs.stripe.com/radar/rules/supported-attributes ; https://docs.stripe.com/radar/supported-payment-methods .

## Production billing-address change deployed — October 25, 2026

With owner authorization to deploy, updated ../_shared/membership-handlers.mjs inside the authenticated Supabase Code editor for membership-live-api in project ptmazxslypzslhhcqudn. Source came from the tested local file committed in d5be2b5. Before deployment, editor search found exactly one billing_address_collection setting, visibly required, together with customer_update.address=auto inside the liveMode-only branch. Supabase's final deployment confirmation was submitted and it reported Successfully updated edge function. A fresh page reload loaded the deployed function's file tree without an unsaved-change marker.

At 2026-10-25T17:43:53Z, all five closed-deployment checks passed: published membership interface, service_ready=false and checkout_open=false, disabled live webhook returning service-not-open, and anonymous denial for both installed member-status RPCs. No key, launch flag, billing database setting, webhook delivery state, customer, session or payment was changed during this deployment. No actual Checkout payment/address acceptance is claimed. Sandbox functions and stripe-live-webhook were not redeployed: this address-only behavior is used by membership-live-api, while the webhook entry point does not create Checkout Sessions.

Completed: restricted key privately installed; Radar Plus pay as you go active; missing/non-U.S. billing-country block enabled for all screened traffic; production billing-address collection deployed. Remaining before paid launch: Utah tax registration/classification and correct tax setup, operational notification ownership/configuration, final paid disclosures, and separate express launch approval followed by controlled real acceptance. Existing completed sandbox tests must not be repeated merely because this deployment occurred.
