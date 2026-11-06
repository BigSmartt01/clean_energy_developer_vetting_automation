# Pipeline changes: Phase 1.2 PDF text-layer extraction

## What changed

- Fetch path: Split Doc URLs -> Download File (binary) -> Mark Pdf Flag -> Is PDF? -> Extract From File (PDF) or Strip Html Text -> concat per application in Fetch Documents, then one AI call.
- Drive `/file/d/ID` links rewrite to `uc?export=download`. No Drive OAuth. No pdf-parse. Trimmed text under 50 characters is UNREADABLE per document before concat.
- Concat fix: Fetch Documents previously ran once per URL (n8n v1 item behavior), so the two URLs never concatenated and the PDF never joined. Path is now one stream: Download File -> Extract From File -> Normalize Doc Text (PDF text or HTML fallback, 50-char floor) -> Aggregate Docs -> Fetch Documents.

## Files touched

- `workflows/Clean Energy Developer Vetting.json` (re-import required to pick up both the 1.2 path and the concat fix)
- `docs/changelog.md` (Phase 1.2 and concat-fix entries)
- `README.md` (fetch behavior updated)

## Config

- No new credentials. Same Google Sheets (`ayosmart Sheet`) and Anthropic (`BrewKeg - Claude`) credentials.
- Thresholds unchanged: `MIN_CAPACITY_KW` 5 and 0.6 confidence review threshold in the Config node.

## Failures reversed

- First mixed-URL test (row `9f58adc9-79fb-4903-b189-381a9492a7e6`): only the Google Doc text reached the AI (licensed 12 kW, confidence 0.4, Needs Review). PDF missing because of the per-item fetch behavior above. Fixed with the Aggregate Docs path.

## What Ayodele must do next

1. Re-import `workflows/Clean Energy Developer Vetting.json` in n8n.
2. Retest the mixed row: copy the two `doc_urls` from fixture `6a2216be-a340-48d0-9fab-a7eac71972df` onto a real row with blank status (or unflag the fixture temporarily) and Execute.
3. Expect both Doc and PDF text in the combined string, one AI call, and extraction covering both documents.
