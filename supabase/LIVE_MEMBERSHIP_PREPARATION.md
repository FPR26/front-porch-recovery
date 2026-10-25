# Live membership preparation — checkout stays closed

Built October 24, 2026. This tool prepares configuration; it does not launch payments. No live Stripe request was made while developing or testing it.

## Run once from the owner's signed-in VS Code terminal

~~~powershell
& "C:\Users\jwlds\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" "C:\Users\jwlds\front-porch-recovery\tools\prepare-live-membership.mjs" --apply
~~~

The tool prompts for an existing live Stripe setup key with hidden input. Obtain/manage the key only in the owner's Stripe account: https://dashboard.stripe.com/apikeys. Do not paste any key into chat, a screenshot, source code, or a terminal command. The setup key needs account-read, product/price read-write, portal-configuration read-write and webhook-endpoint read-write permissions, including Stripe's resource dependencies. A restricted provisioning key may be used if it has these permissions. The app's eventual restricted runtime key is a different credential; this tool does not create or configure it.

The direct Node launcher collects the setup key through a hidden terminal prompt, without echo or input history, and uses it in Authorization headers only to api.stripe.com. It is not put in command arguments, shell history, source files, the checkpoint or Supabase Secrets. Process memory is not a secret vault against the same logged-in user or a compromised PC; close the prompt/program after use. The direct launcher needs no PowerShell script execution-policy change. The optional older PowerShell wrapper also clears its temporary environment values in finally.

## Exact actions

1. Require public membership-live-api to report processing=false and checkout=false. Require the live account to report charges_enabled and payouts_enabled. A missing/incomplete account stops preparation before catalog writes.
2. Create or reuse a uniquely tagged product and two active USD recurring licensed prices: 300/month and 2500/year, one interval. Tax behavior is left unspecified; no tax setting is chosen. Existing mismatched objects are not silently rewritten.
3. Create/reuse a dedicated portal configuration: period-end cancellation, no proration, payment method/email and invoice management, no subscription/quantity switching, no hosted standalone login page. Existing configurations must pass validation. No existing customer's subscription is changed.
4. Create a separate live webhook with the 13 canonical-billing event types and snapshot API version 2025-09-30.clover. Store the returned signing secret in a Windows-DPAPI protected checkpoint immediately, then disable webhook delivery and reread it to confirm. Stripe creates webhook endpoints enabled initially: a brief enabled interval is possible. If preparation is interrupted during this step, inspect the live destination; resuming uses the checkpoint to disable it. The FPR processing route remains disabled throughout.
5. Upload only the product/price/portal IDs, webhook signing secret and FPR_MEMBERSHIP_LIVE_ENABLED=false to project ptmazxslypzslhhcqudn using the owner's authenticated Supabase CLI. No app API key, database gate or existing sandbox configuration is written. Reread the disabled endpoint after upload.

No customers, Checkout Sessions, subscriptions, payments, refunds, tax registrations, receipt settings or notifications are created/changed. No email is sent. The tool makes no account-activation or compliance submission. No launch command exists in it.

## Retry and storage

A DPAPI-encrypted checkpoint is kept at %LOCALAPPDATA%\FrontPorchRecovery\membership-setup.dpapi, outside the repository. It includes object IDs/account binding and the signing secret, not the setup key. It is decryptable by the same Windows user. Keep this file until provisioning is accepted; do not copy it to another machine expecting it to decrypt. Each successful step saves state. Object metadata plus bounded list queries avoid duplicating objects on a normal rerun. Conflicting objects, more than 100 list entries, changed account, changed launch state or an existing endpoint without a recoverable signing secret stop for review.

The Supabase upload uses a short-lived env file in a directory whose inherited permissions are removed before writing the plaintext; access is granted to the current Windows user. The directory/file are removed in finally. This is cleanup, not a claim of forensic erasure. CLI output is captured without printing credentials. If the upload fails, the protected checkpoint remains and the command can resume after CLI sign-in; it never asks for a Supabase access token in chat. A previously marked successful upload is not repeated.

Preview without prompts/network/writes:

~~~powershell
& "C:\Users\jwlds\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" "C:\Users\jwlds\front-porch-recovery\tools\prepare-live-membership.mjs"
~~~

## Remaining after successful preparation

The runtime key, tax treatment/regions, receipt identity/email behavior, monitoring responsibility and final paid legal copy still require completion. The webhook is deliberately disabled and processing remains off. Database checkout_enabled and benefits_enabled remain false. Do not turn any switch on as part of this tool. A restricted application key and delivery/processing activation belong to a later explicit configuration step; a real purchase requires separate launch approval.

Eight synthetic orchestration tests and four hidden-input/launcher checks cover exact catalog/portal/event configuration, no transaction endpoints, duplicate-free resume, account/closed-state rejection, conflicting configuration, protected-state handoff semantics and interrupted webhook recovery. The direct Node launcher is syntax-checked, plan mode is executed and the DPAPI/temporary-directory access-control primitives are checked with dummy data. No live provisioning, secret upload or live payment is claimed by these local checks.

Primary references: https://docs.stripe.com/api/prices/create ; https://docs.stripe.com/api/customer_portal/configurations/create ; https://docs.stripe.com/api/webhook_endpoints/create ; https://docs.stripe.com/api/webhook_endpoints/update .

Hidden-input correction: the original 512-character bound was too restrictive and could stop a long paste. The private prompt now accepts up to 32,768 characters, with tests for long/split terminal pastes. Oversized input stays hidden and is drained until Enter before returning an error. This change does not relax live-key prefix validation or enable payments.

## Clipboard handoff when terminal paste fails

Run the direct Node command with `--apply --clipboard`. Start the program first, then copy the live key using Stripe's Copy button. No terminal paste or Enter is required. For up to three minutes the local tool checks the Windows clipboard for an exact live-key value, without printing or saving clipboard contents. It ignores command text, images, test keys, publishable keys and embedded/multi-line keys. After accepting a live key it stops inspecting the clipboard and starts the same disabled preparation flow. This is an explicit local handoff, not an agent reading the clipboard through chat. It does not change the clipboard. Synthetic tests cover rejected input, busy clipboard, long keys and timeout. No real clipboard content was read during agent testing.

Portal request correction: pinned Stripe 19.1.0 ConfigurationCreateParams requires cancellation_reason.options whenever that object is supplied, even when enabled=false. The request now includes the required other option while collection remains disabled, and uses a fresh portal-request idempotency version. Synthetic portal fixtures enforce that requirement. HTTP failures now report method/endpoint plus allowlisted error type/code, known request-field names and Stripe request ID; raw messages, credentials and payload values remain suppressed. The exact original HTTP 400 cause was not observable from the old generic diagnostic, so hosted recovery is not yet claimed.

Hosted portal diagnosis confirmed from Stripe Workbench (October 24, 2026): the POST response requires at least two cancellation-reason options across options/feedback_options even when collection is disabled. The earlier single-option correction was insufficient. Portal preparation now supplies unused and other, retains enabled=false, and uses portal-v3-two-reasons for idempotency. The synthetic provider fixture now enforces the observed minimum of two. This is a configuration-validation failure, not evidence of missing key permissions. Hosted recovery is pending the next operator run.
