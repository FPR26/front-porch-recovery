# Phase 19B — Clear navigation and a dedicated workbook

Release 2026.11.01.19B. No database changes or new access grants. Paid launch remains closed.

Primary paths: Today, My Recovery, Pull Up a Chair Workbook, Community, Find Support. Home presents five choices; the menu groups primary tools, optional exploration, and account/about links without nested dropdowns. My Recovery groups Counter, Progress & History, Milestones & Wins, Journal, Plan, Weekly Review; History has direct links from the hub and Progress. Today links directly to Check-In and Daily Porch. Find Support groups meetings, resources, Toolbox, personal plan, and Rough day.

Workbook moved intact to #workbook, with all original IDs and owner-only RPCs unchanged. Account, Home, menu, footer, Journal, and membership overview link directly to it. Legacy programmatic supporter links aimed at workbook anchors redirect there. Supporter maintenance also covers #workbook. Questions, answers, seven tabs, progress, trial and save behavior remain in one place. On a fresh signed-in workbook load, Continue resumes the most recently updated saved reflection; selection stays in memory during navigation, and account switching resets it. No answer or new private preference is persisted to browser storage. Journal explains that workbook reflections are the same records, not copies.

Account, workbook top, and supporter overview display server-verified access status and end date. Founding label requires a live no-charge entitlement and active founding claim; test/admin access gets distinct labels. Status reads metadata only and clears on signout/account switch; failed checks do not claim membership is active.

Tests: 61 DOM/regression checks passed (navigation/access, home identity, workbook editing/privacy, maintenance, safe app updates, guidance, founding enrollment). Deployment/visual verification pending.

Live 19B verified: all seven public files HTTP 200 and normalized source matches. Browser menu directly opens #workbook; signed-in founding member status correctly shows active through 11/1/2027. A separate review tab was used; no answers or grants were created. Resume-latest-saved-reflection test also passed (62 checks total). Visual polish 19B.1 adds five compact Home tabs above the welcome hero and high-contrast menu headings; 23 affected checks passed. No saved data moves. Final polish publication pending.
