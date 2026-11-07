# Pipeline test results: Phase 2 risk scoring + Audit Log writes

## Local checks

- scripts/riskScoring.js reference logic, 11 cases: clean Low exact copy, Needs Review High, UNREADABLE High, Fail Medium, confidence 0.6-0.75 Medium, mismatch 20-50 Medium inclusive, mismatch over 50 High, zero stated capacity skips mismatch, 15 pct mismatch stays Low. ALL PASS.
- scripts/riskScoring.check.mjs simulates the node code against the fixture shape: Risk Scoring returns Medium for confidence 0.7, Build Audit Rows emits exactly 3 rows (extraction/AI, eligibility/System, risk_scoring/System) with verbatim reasons and shared timestamp, fetch-failed path returns High. ALL PASS.
- Command: node scripts/riskScoring.check.mjs

## Manual n8n run checklist (executed directly, 2026-11-06 23:53 UTC)

1. Re-import: not needed, build applied live to workflow 906t7WmLpmNY2SuW. Repo JSON re-synced afterward.
2. Test row: 9f58adc9-79fb-4903-b189-381a9492a7e6 via TEST_MODE true. No status clearing needed.
3. Execute workflow (manual trigger). [done, execution 198, success, 17 s]
4. Expected per spec:
   - Risk Scoring runs after eligibility in the same execution, no new AI call. [PASS: ran at executionIndex 18, one AI call total for the run]
   - risk_level High on the fixture (stated 234 vs extracted 12, mismatch 94.9 pct over 50). [PASS]
   - risk_reason names the fired signal with stated vs extracted figures. [PASS]
   - Applications write-back holds risk_level plus risk_reason, status Pending Review, single write per application. [PASS on sheet read-back]
   - Three Audit Log appends: extraction/AI with fields and confidences, eligibility/System verbatim, risk_scoring/System verbatim. Same application_id and timestamp, notes blank. [PASS on sheet read-back, rows 2-4, ts 2026-11-06T23:53:20.361Z]
   - Loop completes, no second write pass, no approval/reject status. [PASS]

TESTS PASS
