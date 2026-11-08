# Pipeline test results: Phase 4 notifications

## Local checks

- scripts/notifications.js reference logic, 16 assertions: HTML escaping,
  reviewer-note priority, approved default, capacity and licensing mapping
  singly and combined, generic fallback with no raw leak, approved/rejected
  email fill with no tokens left, digest filter keeps Fail/Needs Review/High
  pending only, badge priority and colors, risk appended on High only,
  singular/plural digest, empty digest null, reviewer-note injection escaped.
  ALL PASS.
- Command: node scripts/notifications.check.mjs

## Live branch tests (workflow 906t7WmLpmNY2SuW, 39 nodes)

1. Applicant chain (execution 208, manual, success, 2026-11-08 08:05 UTC).
   [done, PASS on all items]
   - Pinned: one Approved row (reviewer note, escaped org, applicant
     address). Audit Log pin holds only the eligibility stage row.
   - Filter Unlogged Approvals emitted the decision with full context.
     Build Applicant Email: subject approved, green banner
     "Application Approved", verbatim reason, escaped org, CC
     bigsmartt@protonmail.com, send_allowed false.
   - Notifications Live? routed to false output. Send Applicant Email
     never executed. No email sent.
2. Digest chain (execution 211, manual, success, 2026-11-08 08:08 UTC).
   [done, PASS on all items]
   - Pinned: Fail row, High-risk Pass row, clean Pass row.
   - Filter Digest Rows kept Fail + High, dropped clean.
   - Build Digest Email: 2-row digest, amber Fail badge, red High risk
     badge, risk_reason appended on the High row only, sheet link correct.
   - Digest Live? routed to false output. Send Digest Email never
     executed. No email sent.
   - Empty-digest behavior covered locally (null build) and structurally
     (executeOnce builder emits zero items when Filter passes none, so
     Digest Live? never fires).

## Notes

- Execution 206 fired the live main path alongside the test: the manual
  trigger also runs the fixture pipeline (TEST_MODE true), one Anthropic
  call, extraction/eligibility/risk audit rows appended. Pre-existing
  behavior, not caused by Phase 4, and worth knowing: manual test runs on
  this workflow always re-process the fixture unless Read Applications is
  pinned empty.
- NOTIFICATIONS_LIVE stayed false for every run. No Gmail node executed.
- 207 was a no-data run (live sheet has zero decided rows, Filter emitted
  0 before the branch). 206/208/211 are the evidence runs.

## Expected per spec

- Workflow never sets status. [PASS: no update node touches status]
- Applicant email fires off the unlogged-approval output, same dedupe.
  [PASS: chained after Append, one item per unlogged decision]
- Reviewer note verbatim first, deterministic mapping second, no raw
  internal phrasing to the applicant. [PASS: local + execution 208]
- Digest covers Fail/Needs Review/High pending rows only, zero rows means
  no send. [PASS: execution 211 + local empty case]
- Draft copy gated from any real send. [PASS: both Live? gates false,
  Gmail nodes never executed]

TESTS PASS
