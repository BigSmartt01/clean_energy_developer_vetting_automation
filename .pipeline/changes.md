# Pipeline changes: Phase 2 risk scoring + Audit Log writes

## What changed (this turn)

Rule-based risk scoring plus the first Audit Log writes, all live in n8n. No approval gate, no notifications, no OCR. Status handling unchanged: nothing new writes status, Update Application Row still hardcodes Pending Review.

1. Config: added RISK_CONFIDENCE_HIGH_FLOOR 0.75, RISK_CAPACITY_MISMATCH_MEDIUM_PCT 20, RISK_CAPACITY_MISMATCH_HIGH_PCT 50. The low confidence floor reuses the existing CONFIDENCE_REVIEW_THRESHOLD (0.6), no duplicate constant.
2. Select Unprocessed: passes the three RISK_* thresholds through on both the TEST_MODE and normal paths, same pattern as MIN_CAPACITY_KW.
3. New Risk Scoring node (Code) after Eligibility Filter: first-match High/Medium/Low per spec, mismatch = abs(stated - extracted) / stated * 100, skipped when extracted is UNREADABLE or stated is missing/zero. risk_reason lists every fired signal; clean Low writes the exact clean copy.
4. Update Application Row extended with risk_level and risk_reason in the same single write-back. No second write pass.
5. New Build Audit Rows node (Code): emits exactly 3 items per application (extraction/AI, eligibility/System with reason verbatim, risk_scoring/System with reason verbatim), same timestamp, notes blank. Reads Risk Scoring output explicitly so the Sheets API response from Update cannot clobber the fields.
6. New Append Audit Rows node (Google Sheets append to Audit Log): timestamp, application_id, developer_name, stage, detail, decision_source, notes.
7. Wiring: Eligibility Filter -> Risk Scoring -> Update Application Row -> Build Audit Rows -> Append Audit Rows -> Wait -> Loop Over Rows. The old direct Update -> Wait edge is removed so the audit chain owns the loop-back.

## Test evidence (execution 198, manual, success, 2026-11-06 23:53 UTC)

- Fixture row 9f58adc9-79fb-4903-b189-381a9492a7e6 (TEST_MODE, no status clearing needed). Both documents concatenated, one AI call, extraction 12 kW licensed 0.9, eligibility Pass, status Pending Review.
- Risk Scoring: High, "capacity mismatch 94.9% exceeds 50% high threshold (stated 234kW vs extracted 12kW)". Correct first-match High: the fixture's stated 234 kW vs extracted 12 kW genuinely trips the high band.
- Build Audit Rows emitted 3 items with one shared timestamp 2026-11-06T23:53:20.361Z. Append Audit Rows wrote all 3 in ~1.4 s. Loop finished done with no items left.
- Sheet read-back: Applications row 5 holds risk_level High plus the full reason, status still Pending Review, no other cells touched. Audit Log holds exactly rows 2-4 from this run: extraction/AI with field confidences, eligibility/System verbatim, risk_scoring/System verbatim, notes blank on all three.
- Local logic checks: scripts/riskScoring.js holds the tested reference logic; scripts/riskScoring.check.mjs simulates the fixture shape (Medium on confidence 0.7 in [0.6, 0.75), 3 audit rows with verbatim reasons) plus the fetch-failed path (High on UNREADABLE). ALL PASS.

## Retest path (unchanged)

- Config carries TEST_MODE true plus TEST_APPLICATION_ID 9f58adc9-79fb-4903-b189-381a9492a7e6. Flip the flag false to restore the normal blank-status path. No new flag added.
- Probe workflow "Sheet Header Probe (temp)" archived after verifying live headers and the written rows.

## Files touched

- Live n8n workflow 906t7WmLpmNY2SuW (25 nodes)
- workflows/Clean Energy Developer Vetting.json (re-synced with live ids, positions, and Phase 2 nodes)
- scripts/riskScoring.js (reference logic, tested)
- scripts/riskScoring.check.mjs (local simulation, PASS)
- docs/changelog.md
- .pipeline/changes.md, test-results.md, review.md
- grok.md (implementer status)
- AGENTS.md (data store column lists now include risk_level, risk_reason, and Audit Log application_id)

## Config

MIN_CAPACITY_KW 5, review threshold 0.6, high floor 0.75, mismatch bands 20/50, TEST_MODE true for the fixture row. Still no OCR, approval gate, or notifications.
