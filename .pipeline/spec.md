# Pipeline spec: Phase 3 approval gate

Working copy. Durable record: `docs/phase3_approval_gate.md`. On conflict the docs file wins.

## Scope

Detect a human setting status to Approved/Rejected in Applications and log
it to Audit Log as a Human decision. The workflow still never sets status
itself. No notifications, no OCR.

## Sheet changes (already made by the architect, do not redo)

- Applications: `reviewed_by` (col S, text), `review_note` (col T, text, optional).

## Trigger decision (implementer call, authorized by spec)

No new trigger node. The Google Sheets Trigger would need a
`googleSheetsTriggerOAuth2Api` credential this instance does not have (only
`googleSheetsOAuth2Api`), and a second trigger complicates the run model.
Instead the approval check rides the existing Every-5-Minutes schedule as a
separate branch off Config: Config -> Read Applications for Approvals ->
Filter Approval Decisions -> Read Audit Log -> Filter Unlogged Approvals ->
Append Approval Rows. It runs on every scheduled and manual execution,
independent of TEST_MODE (TEST_MODE only changes which row Select
Unprocessed loads; the approval scan always reads the full sheet).

## Rules

1. Filter Approval Decisions keeps rows where status is exactly "Approved"
   or "Rejected", is_sample is not TRUE, and application_id is non-blank.
   Pending Review and blank-status rows never pass.
2. Filter Unlogged Approvals reads decisions via
   `$('Filter Approval Decisions')` and Audit Log rows via `$input`. It
   builds the set of application_ids already carrying stage "approval" and
   emits only unlogged decisions. Repeated edits or re-fires never
   duplicate. If Filter Approval Decisions emits nothing, the branch stops.
3. One Audit Log append per newly detected decision: stage "approval",
   decision_source "Human", timestamp = execution time shared across the
   emitted items, notes blank. detail = "status set to <status> by
   <reviewed_by>: <review_note>", review_note part omitted when blank.
   Blank reviewed_by logs "(reviewer not recorded)" rather than blocking.
4. Nothing else changes. Update Application Row mapping untouched (status
   still hardcoded Pending Review on the main path; reviewed_by and
   review_note are never written by the workflow).
5. TEST_MODE / TEST_APPLICATION_ID reused for main-path retests. No new
   flag. The approval branch ignores TEST_MODE by design.

## Test plan

- Local: scripts/approvalGate.js reference logic plus
  scripts/approvalGate.check.mjs (decided-row filter, unlogged filter,
  detail format with/without reviewer and note, idempotent skip). Must
  print ALL PASS.
- Live: temp setup workflow flips the fixture row to Approved with a test
  reviewer, manual execution appends exactly one approval row, second
  execution appends nothing (idempotent), fixture reset to Pending Review
  afterward. Stale TEST approval entry in Audit Log documented, not
  hidden.

## Status

Built live in n8n (workflow 906t7WmLpmNY2SuW, 30 nodes), tested green in
executions 201/204/205 plus local script, temp workflows archived, repo
JSON re-synced. Review recorded in `.pipeline/review.md`.
