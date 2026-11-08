# Pipeline changes: Phase 3 approval gate

## What changed (this turn)

Human approval decisions detected in the sheet and logged to Audit Log.
The workflow still never sets status itself. No notifications, no OCR.

1. No new trigger node. The Google Sheets Trigger needs a
   `googleSheetsTriggerOAuth2Api` credential this instance does not have
   (only `googleSheetsOAuth2Api`), so the approval check rides the existing
   Every-5-Minutes schedule as a separate branch off Config: Config ->
   Read Applications for Approvals -> Filter Approval Decisions ->
   Read Audit Log (executeOnce) -> Filter Unlogged Approvals ->
   Append Approval Rows. Runs on every scheduled and manual execution,
   independent of TEST_MODE.
2. Filter Approval Decisions keeps rows where status is exactly "Approved"
   or "Rejected", is_sample is not TRUE, application_id non-blank.
   Pending Review and blank-status rows never pass.
3. Filter Unlogged Approvals reads decisions via
   `$('Filter Approval Decisions')` and Audit Log rows via `$input`,
   builds the set of application_ids already carrying stage "approval",
   emits only unlogged decisions. Repeated edits or re-fires never
   duplicate. Empty decisions stop the branch before Read Audit Log
   (zero-item safety, no IF gate needed).
4. Append Approval Rows: one row per newly detected decision, stage
   "approval", decision_source "Human", timestamp shared per execution,
   notes blank. detail = "status set to <status> by <reviewed_by>[:
   <review_note>]". Blank reviewed_by logs "(reviewer not recorded)",
   blank review_note omits the suffix. Nothing blocks a human decision.
5. Update Application Row untouched: status still hardcoded Pending
   Review on the main path, reviewed_by and review_note never written
   by the workflow.

## Test evidence (executions 201, 204, 205, manual, success, 2026-11-08)

- Baseline execution 201 on the live sheet: zero decided rows,
  Filter Approval Decisions emitted 0 items, chain stopped cleanly,
  nothing appended.
- Branch test execution 204 with pinned Applications row (Approved,
  reviewer phase3-test@example.com, note present) and pinned Audit Log
  holding only Phase 2 stages: Filter emitted 1 decision, unlogged
  filter emitted 1 row with detail "status set to Approved by
  phase3-test@example.com: capacity and licensing both verified",
  stage approval, Human, notes blank.
- Idempotency execution 205 with the same Applications pin but Audit Log
  pin now including the approval entry: Filter Unlogged Approvals
  emitted 0 items. Second fire appends nothing.
- Local logic checks: scripts/approvalGate.js holds the tested reference
  logic; scripts/approvalGate.check.mjs covers decided filter, unlogged
  filter, detail with/without reviewer and note, skip of logged ids.
  ALL PASS.
- Temp workflows (Approval Branch Test, Fixture Setter) archived after
  testing. The SDK-built fixture setter failed with a task-runner
  sandbox error on its Code node, so the live fixture row was never
  touched; all live evidence above comes from pinned branch tests plus
  the real-sheet baseline. Fixture row stays Pending Review.

## Retest path (unchanged)

- Config carries TEST_MODE true plus TEST_APPLICATION_ID
  9f58adc9-79fb-4903-b189-381a9492a7e6. The approval branch ignores
  TEST_MODE by design (it always scans the full sheet). No new flag.

## Files touched

- Live n8n workflow 906t7WmLpmNY2SuW (30 nodes)
- workflows/Clean Energy Developer Vetting.json (re-synced with live ids, positions, and Phase 3 nodes)
- workflows/approval_branch_test.sdk.ts (temp builder source, kept for reference)
- scripts/approvalGate.js (reference logic, tested)
- scripts/approvalGate.check.mjs (local simulation, PASS)
- docs/changelog.md
- .pipeline/changes.md, test-results.md, review.md
- grok.md (implementer status)
- AGENTS.md (Applications columns now include reviewed_by, review_note)

## Config

MIN_CAPACITY_KW 5, review threshold 0.6, high floor 0.75, mismatch bands
20/50, TEST_MODE true for the fixture row. Still no notifications,
no OCR.
