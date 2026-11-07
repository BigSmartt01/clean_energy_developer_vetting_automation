# Pipeline review: Phase 2 risk scoring + Audit Log writes

## Checks (2026-11-06, execution 198, local script PASS)

1. Spec scope: rule-based risk scoring after eligibility in the same execution, no new AI call. Execution 198 run data lists one Extract Document Fields call and Risk Scoring at executionIndex 18. Hold.
2. Config: RISK_CONFIDENCE_HIGH_FLOOR 0.75, RISK_CAPACITY_MISMATCH_MEDIUM_PCT 20, RISK_CAPACITY_MISMATCH_HIGH_PCT 50 added live and in repo JSON. Low floor reuses CONFIDENCE_REVIEW_THRESHOLD 0.6, no duplicate constant. Select Unprocessed passes all three on both TEST_MODE and normal paths. Hold.
3. Mismatch rule: abs(stated minus extracted) / stated * 100, skipped when extracted is UNREADABLE or stated missing/zero. Live Risk Scoring code matches, including the stated !== 0 guard. Hold.
4. Levels first match High/Medium/Low per spec. Fixture (stated 234, extracted 12, Pass, conf 0.9) returns High with the 94.9 pct signal, which is the correct first-match outcome. Local reference covers clean Low exact copy, Needs Review High, UNREADABLE High, Fail Medium, confidence band Medium, mismatch bands inclusive, zero-stated skip. Hold.
5. risk_reason lists every fired signal; clean Low writes the exact clean copy. Live code concatenates high plus medium signals and uses the verbatim clean string. Hold.
6. Write-back: single Update Application Row extended with risk_level and risk_reason, no second pass. Live chain is Eligibility Filter -> Risk Scoring -> Update Application Row -> Build Audit Rows -> Append Audit Rows -> Wait -> Loop Over Rows. Status still hardcoded Pending Review. Hold.
7. Audit Log: 3 items per application (extraction/AI with fields and confidences, eligibility/System verbatim, risk_scoring/System verbatim), same application_id and timestamp 2026-11-06T23:53:20.361Z, notes blank. Execution 198 Append Audit Rows confirms; sheet read-back holds Applications row 5 plus Audit Log rows 2-4. Hold.
8. Hard constraints: status never auto-set Approved/Rejected, reasons written on eligibility and risk, no silent drop (Fetch Documents reconciles expected URLs, fetchNotes present), cheap checks before AI intact, TEST_MODE only changes row selection. Hold.
9. Mailboxes and changelog: `.pipeline/changes.md` matches the live workflow (25 nodes, edges, TEST_MODE reuse). `docs/changelog.md` has the Phase 2 entry. Repo JSON parses and holds all 25 node names including Risk Scoring, Build Audit Rows, Append Audit Rows. Hold.
10. Test evidence: `.pipeline/test-results.md` ends TESTS PASS with execution 198 actuals, and `node scripts/riskScoring.check.mjs` re-ran PASS this turn. Hold.

Verdict: SHIP
