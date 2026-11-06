# Pipeline changes: Phase 1.2 PDF text-layer extraction

## What changed (this turn)

Two fixes, both live in n8n with the repo JSON re-synced.

1. PDF single-item drop: Detect Content Type and Normalize Doc Text used `$input.first()` with binary index 0, so the PDF died at Detect. Both now loop `$input.all()` with per-item binary reads and keep the matching Split Doc URLs row. Local Node check passed.
2. Branch double-run: after fix 1, Normalize and Aggregate ran once per Is PDF branch, so Fetch Documents still held 1 SOURCE. New Merge Branches node (mode append, 2 inputs): Extract PDF Text feeds input 0, Is PDF false feeds input 1, Merge feeds Normalize once with both items.

## Test evidence (execution 195, manual, success, 2026-11-06 22:22 UTC)

- Split 2 items, Download 2 items, Detect 2 items (Doc 330B isPdf false, PDF 1119B isPdf true).
- Extract PDF Text: real SAMPLE text (Project Capacity 15 kW, Licensing Status Licensed).
- Merge 2 items, Normalize 2 items (PDF originalUrl restored via leftover-row fallback, docOk true), Aggregate docs count 2.
- Fetch Documents: SOURCES 2, `fetchNotes` empty.
- One AI call, extraction capacity 15, licensed, confidence 0.7, eligibility Pass with reason, status Pending Review. Single write-back.

## Retest path (no more status clearing)

- Config carries `TEST_MODE: true` and `TEST_APPLICATION_ID: 9f58adc9-79fb-4903-b189-381a9492a7e6`. When true, Select Unprocessed loads that application ignoring status. Set false to restore the normal blank-status path.
- A second Manual Trigger was rejected by n8n (one per workflow). No Drive MCP: n8n credentials plus public links cover Sheets and Drive.

## Files touched

- `workflows/Clean Energy Developer Vetting.json` (re-synced with live node id and position)
- `docs/changelog.md`
- `.pipeline/changes.md`
- `.pipeline/test-results.md`
- `.pipeline/review.md`
- `grok.md`

## Config

`MIN_CAPACITY_KW` 5, review threshold 0.6, TEST_MODE true for the fixture row. No node besides Merge added, no connection besides the merge edges changed, no OAuth, no Docker change. Still no OCR, risk scoring, audit, approval, or notifications.
