# Pipeline test results: Phase 3 approval gate

## Local checks

- scripts/approvalGate.js reference logic, 11 assertions: decided filter
  keeps Approved/Rejected only, skips samples, blanks, and missing ids;
  shared timestamp; stage approval with Human source and blank notes;
  detail with reviewer plus note, without reviewer, note-only suffix;
  logged ids skipped; fully-logged means zero rows. ALL PASS.
- Command: node scripts/approvalGate.check.mjs

## Live branch tests (temp workflow wNQ5v9IkylEez8xv, archived after)

1. Baseline on the real sheet (execution 201, manual, success,
   2026-11-08 02:36 UTC). [done, FILTER ZERO, PASS]
   - Read Applications returned the live sheet; no row has status
     Approved or Rejected, so Filter Approval Decisions emitted 0 items
     and the chain stopped. Nothing appended to Audit Log.
2. Unlogged approval detected (execution 204, manual, success,
   2026-11-08 02:39 UTC). [done, PASS on all items]
   - Pinned Applications: fixture Approved with reviewer and note, one
     Pending Review row. Pinned Audit Log: Phase 2 stages only.
   - Filter Approval Decisions emitted exactly the Approved row.
   - Filter Unlogged Approvals emitted 1 row: timestamp shared
     2026-11-08T02:39:25.628Z, stage approval, Human source, notes
     blank, detail "status set to Approved by phase3-test@example.com:
     capacity and licensing both verified".
   - Append Approval Rows reached (Sheets read/write simulated by pins,
     Code nodes executed for real).
3. Idempotency on re-fire (execution 205, manual, success, 2026-11-08
   02:39 UTC). [done, PASS]
   - Same Applications pin, Audit Log pin now includes the approval
     entry for the fixture. Filter Unlogged Approvals emitted 0 items.
     No duplicate append.
4. Live main workflow untouched by testing: fixture row never flipped
   (temp setter failed on a Code sandbox error, executions 202-203).
   Fixture stays Pending Review; no status, reviewer, or note written
   by any workflow. Audit Log gained no test rows from these runs
   (append in execution 204 ran against pinned simulated data).

## Expected per spec

- Workflow never sets status. [PASS: no update node touches status]
- Approved/Rejected rows detected, Pending Review ignored. [PASS]
- Samples and blank-id rows skipped. [PASS]
- One approval row per decision, verbatim reviewer and note. [PASS]
- Re-fires append nothing. [PASS]
- Blank reviewer logged, never blocking. [PASS, local + pinned path]

TESTS PASS
