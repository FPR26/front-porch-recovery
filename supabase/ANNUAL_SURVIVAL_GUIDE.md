# Annual Porch Supporter welcome guide

The full *Early Sobriety Survival Guide* PDF is a download for an active, verified paid annual Porch Supporter. It is not part of monthly, sandbox, free trial, administrator, or no-charge access alone. Annual supporters can download a copy to keep; online re-download requires active annual access. The free seven readings, Find Support and the separate retail listing are unchanged.

## Deploy without enabling payments

1. With approved operator access to the existing Supabase project, apply only `migrations/phase21a_annual_survival_guide.sql` against the existing production billing migration. Confirm that the new bucket is private and direct access stays service-only. No billing flags should change.
2. Deploy `annual-survival-guide`, `membership-live-api`, and `stripe-live-webhook` from this exact branch. The two existing functions share the updated verified-plan snapshot code. Do not alter Stripe secrets, launch flags, products or prices. Keep the handler's explicit Supabase Auth verification and caller-scoped eligibility check.
3. Upload the owner's actual published full PDF to private bucket `porch-annual-guide`, name `early-sobriety-survival-guide.pdf`. The correct original is a 32-page PDF, about 1.3 MB, "A Real-World Manual for the Messy, Honest First Steps of Recovery" by Justin Whetstone. Never commit the book to GitHub Pages or place it in another, public bucket. Upload only after the private policies and endpoint are deployed.
4. Verify the live endpoint rejects signed-out and noneligible callers and that Storage denies direct anonymous/ordinary authenticated reads. Check that public status reports document availability but never declares anonymous eligibility. Run the Node/SQL fixtures in this branch to verify annual, monthly, expired and legacy-runtime cases without real purchases; use a distinct controlled test project for a hosted eligible-user download if live sales are still closed. Do not manually grant test entitlements in production.
5. Publish the website only after verification. While public signup remains closed, the offer is not advertised on the production checkout panel. The first verified annual checkout returns to the Porch Supporter page with the download, also available in Account. No email is sent by this feature.

Roll back the new web UI normally. Removing the PDF through Supabase Storage disables both readiness and download. Older billing runtimes remain compatible with the migration and clear the verified-plan field on updates. Do not set the storage bucket public.
