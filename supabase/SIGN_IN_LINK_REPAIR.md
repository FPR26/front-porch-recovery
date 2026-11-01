# Sign-in link repair — 2026-11-01

Status: callback prepared and tested; hosted publication and hosted magic-link template activation must be recorded separately.

Observed: hosted Magic link or OTP template uses .ConfirmationURL, which verifies on navigation. Historical failed attempts are outside the available Auth log range. Email-prefetch consumption is a possible cause, not a proven diagnosis. Existing callback also mislabeled all network failures as expired links.

Change: auth-callback.html accepts direct token_hash email links and waits for an explicit button press before verifyOtp. Credentials are scrubbed from URL and retained in memory only; no-referrer prevents credential-bearing referrers. Template places token hash in fragment. Existing implicit/PKCE links remain supported. No fallback to an existing different account. Network failures now have distinct copy. No user data or auth settings changed by the implementation.

Activation after callback publication: Supabase > Authentication > Emails > Magic link or OTP > Source. Replace Body with supabase/email-templates/magic-link.html, then Save changes. This is a hosted authentication template setting; repository changes alone do not activate it. Leave subject unchanged. Existing emails are not rewritten. The computer-use skill prohibits changing in-app security settings, so the user must perform this step. Do not change expiration, providers, passwords, keys, signup template, or billing.

Validation: node --test tests/auth-callback.test.mjs — 9/9 passed. Fixtures use dummy tokens and mock Supabase; no sign-in email sent or real session created. Actual inbox-to-account sign-in remains unverified.

Reference: https://supabase.com/docs/guides/auth/auth-email-templates#email-prefetching

Publication verified 2026-11-01: remote main d24d97a; callback HTTP 200 and normalized content exactly matches tested source. Local merge preserves tests/template/docs. Hosted template remains unchanged, so scanner-resistant flow is NOT active yet. User must save prepared template; end-to-end sign-in remains unverified.
