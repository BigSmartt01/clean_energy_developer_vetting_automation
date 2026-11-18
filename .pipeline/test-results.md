# Pipeline test results: Phase 8 reviewer enforcement

## Local checks (runnable, all pass)

- `node scripts/settings.check.mjs`: ALL PHASE 5 SETTINGS CHECKS PASS. Untouched by this phase.
- `node scripts/approvalGate.check.mjs`: ALL PASS, 25 ok lines (15 Phase 7 plus 10 new Phase 8: flag omitted is false, first hold, held row not logged, unchanged signature emits nothing, status flip writes a second held row, note-only emits nothing, verified under enforcement is final, flag-off release, max timestamp wins, blank hold).
- `node scripts/notifications.check.mjs`: ALL PASS (35 assertions, 11 new: held line empty/singular/plural/html, held filter window, both lines together, held-only line, held-only day sends, unverified-only day sends, both-zero still null, hold helper forces unsent, non-held unchanged).
- Node syntax: every `n8n-nodes-base.code` node's `jsCode` in both workflow JSONs passes `node --check` inside an async wrapper.

## Manual n8n run checklist (Ayodele clicks Execute)

Sandbox: dedicated non-sample application IDs. Do not reuse `ocr-fixture-001` or its successors. `NOTIFICATIONS_LIVE` false except where a live send is the thing under test. Live instance has only the main workflow; rebuild the digest there first (separate task) before tests 7 and 8.

1. Flag FALSE, unverified reviewer: approve a fresh test row. Expect on `Filter Unlogged Approvals`: `stage: 'approval'`, `decision_source: 'Human (unverified reviewer)'`, Phase 7 detail strings. Applicant email sends per flag. Actual: ___. Pass/Fail: ___.
2. Flag TRUE, unverified reviewer, first attempt: expect `stage: 'approval_held'`, item reaches `Build Applicant Email` with `send_allowed: false`, `held_reason: 'reviewer not yet verified'`, subject and HTML built normally. Rerun the gate branch and confirm the row is still picked up. Actual: ___. Pass/Fail: ___.
3. Same as 2, rerun unchanged (`application_id` + `status` + `reviewed_by` normalized identical): expect zero new Audit Log rows and zero items reaching the builder. Actual: ___. Pass/Fail: ___.
4. Same as 2, change only `review_note`: expect the same as 3, no new row. Actual: ___. Pass/Fail: ___.
5. Same as 2, correct `reviewed_by` to a `REVIEWER_EMAILS` value: expect next run logs `stage: 'approval'`, `decision_source: 'Human'`, final, and the applicant email now sends per `NOTIFICATIONS_LIVE`. This test sends a real email on resolution. Actual: ___. Pass/Fail: ___.
6. Flag TRUE to FALSE with an unresolved held row: next run logs final `stage: 'approval'` per Phase 7 rules. Actual: ___. Pass/Fail: ___.
7. Digest: one application finalized unverified plus a different one currently held. On `Filter Unverified Reviewer Rows` and `Filter Held Reviewer Rows`, confirm each counts only its own stage. On `Build Digest Email`, confirm both lines appear with the exact spec strings. Actual: ___. Pass/Fail: ___.
8. Digest on a held-only day (`Filter Digest Rows` empty, held count above zero): confirm the digest still sends. Actual: ___. Pass/Fail: ___.

Inspect `Update Application Row` only to confirm it still writes `Pending Review`. The workflow must not set Approved or Rejected.

## Verdict

TESTS PENDING. Local checks pass. Manual n8n runs not yet executed.
