# Phase 18E — safe updates and site cleanup

Owner approved October 28, 2026. Release 2026.10.28.18E, build 2026102801, offline cache v9. No billing launch, newsletter, notification permission, server migration or recovery-data changes.

## Visitor behavior

A public version manifest is checked on page startup, tab return and every ten minutes while visible; automatic checks are throttled to once per minute. Manual checks are in Get the App. Current version is shown there and in the footer. A nonmodal Update available notice has Update app / Later. No service-worker event reloads the page automatically. Offline or failed checks leave the app usable. This new manager cannot retrofit a notice into a tab still running a pre-18E page: those tabs need a normal reopen/reload once to get this first release.

Update app first checks in-memory draft/save guards, then verifies both the fresh manifest and fresh HTML identify the same non-older release. This prevents partial deployments and stale manifests from causing a reload loop. It checks drafts again after downloading and after worker activation, so writing started during a slow request also blocks reload. Failure or worker timeout leaves the current page intact. Only the explicit button can request activation and reload; another tab activating a worker does not reload this tab.

Known private tools register their existing state: My Recovery and goal editor, Journal, Recovery Plan, Daily Porch reflection drafts, Weekly Review, workbook, and Account profile/handle. In-flight saves also block updates. Other writing forms (Community, stories, contact, wins, etc.) have conservative in-memory change tracking. Closed/removed/reset forms do not block; search and daily-jump navigation are excluded. Because a generic form can retain state after application-driven edits, a conservative false positive may require closing/canceling that form before updating. No drafts, signatures, identities or account records are persisted or transmitted by this manager. Standard beforeunload protection also uses these guards.

## Offline worker

v9 caches only the existing public shell/assets plus app-updates.js. app-version.json and auth/admin pages are never added to the offline cache. Removed forced skipWaiting from install; explicit FPR_APPLY_UPDATE message requests activation. Existing old worker versions may still claim automatically while transitioning to v9, but no controllerchange handler reloads a page. Fresh HTML is cached before resolving its page response, so an update preparation fetch leaves a current offline fallback. Notification settings, preferences, IndexedDB and local recovery keys are untouched.

## Site scrub

Checked all static data-nav routes, scroll targets, duplicate IDs and local script/image/link assets. No missing targets/assets or duplicate IDs were found. Corrected Get the App copy to explain a free account saves personal tools. Clarified workbook-only trial versus separately approved card-collection access, removed public implementation jargon from that note, made maintenance wording accurate for both account and device saves, and reinforced hidden styling on the admin-only growth-preview panel. Its existing verified-admin check and public member counter are unchanged. Newsletter and paid launch remain deferred.

## Future releases

Run tools/prepare-app-release.mjs --version NEW-LABEL before publishing future changes. It increments the monotonic build number, updates HTML metadata and visible version labels, writes app-version.json and bumps the worker cache. Publish index.html, app-updates.js, app-version.json and sw.js together. Any changed public dependencies must be included too. The helper prepares local files only; it does not publish or activate anything.

## Validation and installation

Update-manager tests cover notification without reload, explicit updates, unsaved and in-flight guards, writing during network/activation waits, offline retry, failed/mismatched deployment, activation timeout, generic Community/story drafts and native leave protection. Actual worker checks verify no forced activation, explicit message activation, cache-before-response ordering, correct offline assets, and auth/admin cache exclusion. Existing guidance, recovery-save, workbook and maintenance regressions also run. Live verification must not create personal drafts, save recovery records, start trials or open paid checkout. Deployment evidence to be appended after publication.

Deployment completed October 28, 2026: GitHub browser upload commit 6a145073faab9dcc8f50d36371385372a23cc212 published index.html, app-updates.js, app-version.json and sw.js together. All four public URLs returned HTTP 200 and matched the tested local source after newline normalization. Release version 2026.10.28.18E/build 2026102801 and worker cache v9 are live. The browser commit was fetched and merged locally; add/add conflicts in the two new text files were verified to contain identical source after newline normalization and resolved using the tested local source. No existing member data was entered, saved, deleted or reset; paid launch flags, trial accounts, newsletter settings and notification permissions were unchanged. Prior validation passed 60 interface checks plus actual-worker and isolated release-helper checks. This deployment verified public file responses; it did not force reload any member tab or activate a trial. Tabs from before 18E need one normal reload/reopen to receive the new update manager.
