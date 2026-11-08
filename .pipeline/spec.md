# Pipeline spec: Phase 5 workflow split plus centralized settings

Working copy. Durable record: `docs/phase5_structure.md`. On conflict the docs file wins.

## Scope

Structural only. No eligibility, risk, approval, or notification logic changes. No OCR work.

1. Digest chain moves to a second workflow, `Clean Energy Developer Vetting - Digest` (ffTWNQYrR3USshti): Daily 08:00 Digest, Read Settings, Digest Settings, Read Applications for Digest, Filter Digest Rows, Build Digest Email, Digest Live?, Send Digest Email. Logic unchanged.
2. Both workflows replace the hardcoded settings Code node with a Google Sheets node reading the Settings tab plus a small Code node folding key/value rows into the same flat object downstream nodes already expect. REVIEWER_EMAILS splits from comma string to array in the fold; numeric strings cast to numbers. Reference logic in `scripts/settings.js`, checks in `scripts/settings.check.mjs`.
3. Applicant chain stays in the main workflow: it shares the approval dedupe (Filter Unlogged Approvals) with the approval gate, splitting it would duplicate that logic.

## TEST_MODE

Live Config had TEST_MODE true, meaning Select Unprocessed only ever matched TEST_APPLICATION_ID. The Settings tab carries TEST_MODE FALSE as the likely-correct value. Ayodele confirmed FALSE before this phase went live.

## Test plan

- Local: node scripts/settings.check.mjs (13 assertions: sheet-shaped rows fold to the flat object, numerics cast, booleans parse, reviewers split, defaults hold for missing keys, unknown keys ignored). Must print ALL PASS.
- Local regression: node scripts/approvalGate.check.mjs (Phase 3 suite, unchanged), node scripts/notifications.check.mjs (18), node scripts/riskScoring.check.mjs (Phase 2).
- Live: verifier run on the separate digest workflow over pinned rows (settings fold from the sheet, filter, badges, guard, no-send on empty); manual run of the main workflow (settings fold, Select Unprocessed over live rows, approval branch no-op). Ayodele re-runs the end-to-end after merge and reports in prompt.txt.

## Status

Built live in n8n, tested green (see test-results), both repo JSONs re-synced. Review recorded in `.pipeline/review.md`.
