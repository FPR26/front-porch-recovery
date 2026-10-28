# Phase 18D — free-tool save feedback and in-flight draft protection

Approved October 28, 2026 as the next free-app usability phase. No SQL, Edge Function, Stripe, access, mute/block, or existing stored-record changes.

My Recovery daily logs, freeform Journal entries, and My Recovery Plan now lock their editing controls during an explicit Save request. Previously only Save was disabled, allowing newer typing to be replaced when the earlier response arrived. Controls resume after success or failure; failed requests leave the draft in place. Identity guards remain and account switching resets locked controls. Plan cancel/contact actions also pause during saving; Journal cannot open a different editor while busy. My Recovery cannot switch edited dates during a save.

Save messages distinguish unsaved, saving and confirmed saved account data, with plain information about where to find it. Recovery Plan gains an editor status. My Recovery shows a confirmed saved state only after the save response; it cancels older refresh results when saving and skips new refreshes during a save. Its Save button waits for the initial load, allowing typing to remain a draft until account data arrives. The existing free-tool save RPCs, ownership and validation are unchanged.

Local regression fixtures cover delayed requests, locked controls, editable drafts after failures, confirmed responses, account switching with old requests still pending, initial-load draft preservation, and stale My Recovery refresh ordering. No live recovery text is created, edited or deleted for verification.

Phase 18C deployment record: GitHub commit 59db851d03b0a54dcb4accaf6080f090823a3bc2 published the new-member guide. Hosted source matched tested source and 38 local UI tests passed. Browser visual verification stopped because Computer Use could not confidently determine the browser URL. Existing browser tabs may need a later reload to show the current build. The newsletter remains a deferred idea; no emails or automation were created.

Deploy index.html only after UI checks. Evidence to be appended after publication.

Published October 28, 2026: GitHub browser upload commit e89dcff80f79a29df87e556db4e619b699da4c3e published index.html. The live HTTP 200 page includes all three save-protection helpers and matches tested local source after newline normalization. All 46 DOM/regression tests passed, including eight new save-ordering and draft-protection cases. The browser commit was fetched and merged locally. No live personal records were created, saved, edited, cleared, or deleted for verification; interactive save requests were tested in local fixtures. No SQL, server functions, billing flags, trial start, or newsletter changes were made.
