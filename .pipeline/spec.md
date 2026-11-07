# Pipeline spec: Phase 2 risk scoring + Audit Log writes

Working copy. Durable record: `docs/phase2_risk_audit.md`. On conflict the docs file wins.

## Scope

Rule-based risk scoring (no AI call) plus the first real Audit Log writes.
No approval gate, no notifications, no OCR. Status handling unchanged:
this phase never sets status.

## Sheet changes (already made by the architect, do not redo)

- Applications: `risk_level` (col Q, dropdown Low/Medium/High), `risk_reason` (col R).
- Audit Log: `application_id` inserted as col B. `decision_source` allows
  AI, System, Human.

## Rules

1. Risk runs after eligibility in the same execution. Reads values already
   computed (extraction_confidence, eligibility_result, UNREADABLE fields,
   stated vs extracted capacity). No new AI call.
2. Config adds RISK_CONFIDENCE_HIGH_FLOOR 0.75, RISK_CAPACITY_MISMATCH_MEDIUM_PCT
   20, RISK_CAPACITY_MISMATCH_HIGH_PCT 50. The low confidence floor reuses the
   existing CONFIDENCE_REVIEW_THRESHOLD (0.6), no duplicate constant.
3. Capacity mismatch = abs(stated - extracted) / stated * 100. Skip when
   extracted is UNREADABLE or stated capacity is missing/zero.
4. Levels, first match wins: High = Needs Review OR any UNREADABLE OR
   mismatch > high pct. Medium = Fail OR confidence in [low, high) OR
   mismatch in [medium pct, high pct]. Low = everything else.
5. risk_reason lists every fired signal, not just the level setter. Clean Low
   writes "no risk signals, clean extraction and eligibility pass".
6. One write-back per application: extend the existing Update node with
   risk_level and risk_reason. No second write pass.
7. Three Audit Log appends per application: extraction (AI), eligibility
   (System, reason verbatim), risk_scoring (System, reason verbatim). Same
   application_id and timestamp. Notes blank.
8. Reuse TEST_MODE / TEST_APPLICATION_ID for retests. No new flag.

## Status

Built live in n8n (workflow 906t7WmLpmNY2SuW, 25 nodes), tested green in
execution 198, repo JSON re-synced. Review recorded in `.pipeline/review.md`.
