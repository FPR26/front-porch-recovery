# Phase 18B — workbook trial and linked Journal reflections

Owner approved October 28, 2026. Paid signup remains closed. This phase does not change billing flags, Stripe, the card collection, no-charge grants, or Phase 9B mutes.

One seven-day (168-hour) trial per confirmed account starts only on explicit Start my seven-day free trial. Read-only visits do not start it. The private server row and conflict-safe insert prevent reloads, multiple tabs, new devices, answer clearing or expiry from restarting it. Backend entitlement uses the server clock; the page also locks when the server-reported interval ends and rechecks when visible. No card, subscription, or automatic charge is created. Existing valid access takes priority and does not consume a trial.

Answers remain in supporter_workbook_answers with existing optimistic versions, owner-only RPCs and maintenance guards. The trial overlay applies only to workbook reads/saves, not collection benefits. Start is paused under supporter maintenance. After expiry, reads and owner clearing remain allowed; writes require other active workbook access. A no-charge grant restores edits without recreating answers.

Journal has a separate Workbook reflections panel showing the SAME canonical question/answer records. Saving or clearing in the workbook immediately updates that panel; opening Journal reloads it. There are no copied freeform entries, duplicate saves, text truncation to the freeform Journal limit, or hidden overwrites of independently edited Journal entries. Edit opens the specific numbered reflection in the workbook. Expired reflections remain readable there and in Journal. Freeform Journal entries, search and editing remain unchanged. Workbook reflections are not counted as freeform Journal entries in Recovery History.

No new answers or trial records are stored in browser storage. Logout/account changes clear all private workbook and linked Journal UI immediately; late old-account responses are ignored. Unsaved drafts survive failed refreshes, failed saves and trial expiry within the open page. Saving remains explicit. Only saved answers are guaranteed after closing the page.

## Deployment

Apply ONLY migrations/phase18b_workbook_trial.sql once after Phase 18A, then publish index.html. No Edge Function or Stripe changes are needed. Do not replay historical migrations or fabricate migration history. Trial start is NEVER called for live verification on an owner's or member's account. Verify public page source and anonymous RPC denial; use local fixtures for activation, expiry and private-answer checks.

## Validation

Database fixture uses real migrations and roles: no automatic trial start; exact 168-hour duration; repeat starts preserve dates; expiry preserves answers and denies edits/restarts; owner can clear after expiry; no-charge access resumes edits; other members/admins cannot read private records; unconfirmed email and anonymous calls denied; maintenance blocks starts/saves; ordinary Journal stays free; collection access and paid flags unchanged. UI fixtures cover explicit activation, no automatic payment calls, inline questions, canonical Journal display with escaped member text, updates without duplicates, selected-reflection return, expiry with unsaved draft retained, failed activation and account switching during activation. Deployment evidence to be appended after installation.

Server installation, October 28, 2026: applied ONLY phase18b_workbook_trial.sql through the authenticated Supabase SQL Editor for ptmazxslypzslhhcqudn. The query completed and returned checkout_enabled=false, benefits_enabled=false. No live account trial was started and no member answers were entered or read for verification. Frontend publication pending at this checkpoint.
