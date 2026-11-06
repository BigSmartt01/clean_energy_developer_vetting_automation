# Pipeline changes: Phase 1.2 PDF text-layer extraction

## What changed (this turn)

Root cause from live execution 192: Split 2 items out, Download 2 items out (Doc text/plain 330B, PDF octet-stream 1.12 kB), Detect 1 item out. The PDF died inside Detect Content Type, never reaching Extract, Normalize, or Aggregate. Fetch Documents then reported it as missing from fetch path.

1. Detect Content Type: was `$input.first()` with binary index 0. Now loops `$input.all()`, reads `getBinaryDataBuffer(i, prop)` per item, merges the matching Split Doc URLs row by index, and returns every item with its binary and pairedItem.
2. Normalize Doc Text: was `$input.first()` with `$('Split Doc URLs').item`. Now loops all inputs, matches `originalUrl` against the Split rows, claims the unclaimed Split row when Extract PDF Text strips the URL, and reports `binary payload missing at Normalize (Detect saw N bytes)` when binary is gone instead of writing empty body.
3. The octet-stream PDF legitimately flagged isPdf through the Drive-file fallback already in the node, so the Is PDF branch routes it to Extract PDF Text.

## Local check

Node logic run under Node 24 with simulated execution 192 inputs: Detect outputs 2 items (PDF isPdf true with byte length), Normalize keeps both originalUrls (Doc docOk true, PDF honestly UNREADABLE as `PDF bytes with no extracted text layer` when only magic bytes arrive). Check script in temp, not committed.

## Files touched

- `workflows/Clean Energy Developer Vetting.json` (re-import not needed, applied live in n8n; repo copy matches)
- `docs/changelog.md`
- `.pipeline/changes.md`
- `grok.md`

## Config

Unchanged. `MIN_CAPACITY_KW` stays 5, review threshold stays 0.6. No node added, no connection changed, no Docker or library change. Still no OCR, risk scoring, audit, approval, or notifications.

## What Ayodele must do next

Clear status on row `9f58adc9-79fb-4903-b189-381a9492a7e6`, Execute the workflow, and confirm `documentText` has both the Doc and PDF SOURCE blocks. Paste only these into `prompt.txt`: Aggregate Docs output (docs count), Fetch Documents output (`documentText` block count, full `fetchNotes`), Normalize Doc Text output for both items (originalUrl, docOk, first 80 chars of docText), and Extract PDF Text output or error for the PDF item. If the PDF item errors in Extract, paste its input too.
