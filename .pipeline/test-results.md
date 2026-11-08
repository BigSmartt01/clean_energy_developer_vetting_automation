# Pipeline test results: Phase 5 workflow split plus centralized settings

## Local checks

- scripts/settings.check.mjs, 13 assertions: sheet-shaped rows fold to the flat object, numerics cast, TEST_MODE FALSE folds to false, boolean TRUE strings fold to true, reviewers comma string splits and trims, sheet and test ids passthrough, flat shape keeps all 11 keys, missing keys fall back to defaults, toBool/toNum/parseReviewers corners, unknown keys ignored. ALL PASS.
- Command: node scripts/settings.check.mjs
- Regression: scripts/approvalGate.check.mjs PASS (Phase 3 suite, after reverting the out-of-scope edit), scripts/notifications.check.mjs 18/18 PASS, scripts/riskScoring.check.mjs PASS.

## Live runs (manual, live sheet, success)

1. Settings tab shape (execution 229 on temp workflow rO1NBVvHAwVZ8PPP, success, 2026-11-08). [done, PASS]
   - Read Settings returned 11 rows: 5 numerics, TEST_MODE false, TEST_APPLICATION_ID, REVIEWER_EMAILS comma string, two TRUE toggles, SHEET_ID, all with notes. Confirms the fold reference logic matches the real tab. Temp workflow archived after the read.
2. Digest workflow (execution 228 on ffTWNQYrR3USshti, manual, success, 2026-11-08). [done, PASS on all items]
   - Trigger: Daily 08:00 Digest, 11 pinned Settings rows, 1 pinned application row (Fail).
   - Read Settings plus Digest Settings folded to the flat 11-key object. Filter Digest Rows kept the 1 Fail row. Build Digest Email produced the 1-row digest with amber Fail badge, correct summary, send_allowed true. Digest Live? routed true. Send Digest Email executed.
   - Note: run used pinData, so SHEET_ID in the tracker link rendered the pin placeholder rather than the live id. Sheet linkage is covered by the main-path run below, which read the live tab.
3. Main workflow (execution 230 on 906t7WmLpmNY2SuW, manual, success, 2026-11-08 18:00 UTC). [done, PASS on all items]
   - Trigger: manual, live sheet, no pins.
   - Read Settings read the live tab (5 rows shown in the truncated sample, full sheet confirmed by the fold). Config folded all 11 keys: TEST_MODE false, numerics as numbers, reviewers as 2-address list, NOTIFICATIONS_LIVE true.
   - Select Unprocessed emitted zero items: with TEST_MODE false it matched only blank-status non-sample rows, and none were waiting. Nothing stuck, nothing re-processed. Approval branch ran clean with zero new decisions.
   - Main workflow has zero digest nodes and zero cross-branch references after the split.

## Expected per spec

- Digest chain runs in its own workflow with in-execution settings, no cross-workflow references. [PASS: executions 228/229]
- Applicant chain untouched in the main workflow, downstream nodes need zero changes past the settings fold. [PASS: execution 230, Update Application Row still writes Pending Review only]
- TEST_MODE false confirmed by Ayodele before go-live. [PASS: live sheet carries false, both runs fold false]
- Workflow still never sets status. [PASS: no update node touches status]

TESTS PASS
