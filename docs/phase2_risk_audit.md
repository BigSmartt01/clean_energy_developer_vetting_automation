# Phase 2 — Risk Scoring + Audit Log Write Path
(spec for Claude Code, 2026-11-06)

## Scope
Add risk scoring (rule-based, no AI call) and start writing to Audit Log.
Do not touch the approval gate or notifications. status stays exactly as
Phase 1/1.1/1.2 leave it, this phase never sets it.

## Sheet changes already made (do not redo)
Applications: added risk_level (col Q, dropdown Low/Medium/High) and
risk_reason (col R, text). Audit Log: inserted application_id as col B,
between timestamp and developer_name. decision_source dropdown now has
three values: AI, System, Human (was AI/Human only). Re-pull the sheet
schema before building, this changed since the Phase 1.2 handoff doc.

## Risk scoring logic
Runs immediately after eligibility, in the same workflow execution, same
trigger. Pure rule-based, reading values already computed earlier in the
run (extraction_confidence, eligibility_result, which fields are
UNREADABLE, stated capacity_kw vs extracted_capacity_kw). No new AI call.

Add these Config node variables, same pattern as MIN_CAPACITY_KW:
- RISK_CONFIDENCE_HIGH_FLOOR: 0.75 (default)
- RISK_CONFIDENCE_LOW_FLOOR: 0.6 (default, matches existing eligibility
  confidence floor, do not duplicate the constant, reference the same one
  if the workflow structure allows it)
- RISK_CAPACITY_MISMATCH_MEDIUM_PCT: 20 (default)
- RISK_CAPACITY_MISMATCH_HIGH_PCT: 50 (default)

Capacity mismatch = abs(capacity_kw - extracted_capacity_kw) /
capacity_kw * 100. Skip this check (do not count it as a signal either
way) if extracted_capacity_kw is UNREADABLE, that case is already covered
by the UNREADABLE signal below.

risk_level rules, evaluate top to bottom, first match wins:
- High: eligibility_result is "Needs Review", OR any extracted_* field is
  UNREADABLE, OR capacity mismatch > RISK_CAPACITY_MISMATCH_HIGH_PCT
- Medium: eligibility_result is "Fail", OR extraction_confidence is
  between RISK_CONFIDENCE_LOW_FLOOR and RISK_CONFIDENCE_HIGH_FLOOR, OR
  capacity mismatch between RISK_CAPACITY_MISMATCH_MEDIUM_PCT and
  RISK_CAPACITY_MISMATCH_HIGH_PCT
- Low: everything else (eligibility_result Pass, extraction_confidence >=
  RISK_CONFIDENCE_HIGH_FLOOR, capacity mismatch <=
  RISK_CAPACITY_MISMATCH_MEDIUM_PCT, no UNREADABLE fields)

risk_reason: plain-text, list every signal that actually fired, not just
the one that set the level. Example: "capacity mismatch 35% (stated
10kW vs extracted 13.5kW); extraction_confidence 0.62 below 0.75
comfort floor". If no signals fired (clean Low case), write "no risk
signals, clean extraction and eligibility pass".

## Write-back
Extend the existing write-back node that already sets eligibility_result
and eligibility_reason, add risk_level and risk_reason to the same row
update. Do not add a second write pass, one write per application covers
both eligibility and risk fields now.

## Audit Log writes
Three append rows per processed application, same execution:
1. stage "extraction", detail = which fields were extracted and their
   confidence scores (or "fetch failed, UNREADABLE" if that path was
   taken), decision_source "AI"
2. stage "eligibility", detail = eligibility_reason value verbatim,
   decision_source "System"
3. stage "risk_scoring", detail = risk_reason value verbatim,
   decision_source "System"
All three carry the same application_id and timestamp (execution time is
fine, they do not need to be sequential timestamps). notes column stays
blank for now, reserved for a human reviewer to annotate later.

## Test mode
Reuse the existing TEST_MODE / TEST_APPLICATION_ID pattern from Phase
1.2 for retesting this phase, no new flag needed.

## Scope reminder
This authorizes risk scoring and Audit Log writes only. Still nothing on
the approval gate or notifications. OCR (Phase 1.3) stays conditional,
not part of this phase either.
