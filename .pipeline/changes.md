# Pipeline changes: Phase 1.2 PDF text-layer extraction

## What changed (this turn)

Fourth run finished. Doc SOURCE only, `fetchNotes` empty (PDF silent), capacity UNREADABLE, licensing unclear, confidence 0, empty `parseNote`.

1. Silent drop: Fetch Documents now walks every comma-separated `doc_urls` value. Any URL not present on an Aggregate item is noted as `missing from fetch path (no item reached Aggregate)`. Failed items that do arrive get `url: reason`.
2. Download File and Extract PDF Text: `onError: continueRegularOutput` plus existing continueOnFail. Detect/Normalize always keep `originalUrl`. Drive HTML interstitial (virus scan) is a fetch note, not a SOURCE block.
3. Extraction: empty parseNote means Parse got JSON. Certifications came from the Doc; capacity/licensing were the model's UNREADABLE/unclear. System prompt now requires extracting explicit kW figures and licensed/unlicensed phrases with confidence >= 0.7.

## Files touched

- `workflows/Clean Energy Developer Vetting.json` (re-import required)
- `docs/changelog.md`
- `.pipeline/changes.md`
- `grok.md`

## Config

Unchanged.

## Failures reversed

- PDF URL disappearing with empty fetchNotes.
- Over-cautious extract on explicit Doc sentences (prompt only; confirm with Extract Document Fields output).

## What Ayodele must do next

Re-import the JSON, clear status on row `9f58adc9-79fb-4903-b189-381a9492a7e6`, Execute.

Paste into `prompt.txt` the nodes listed in `grok.md` (not only Update Application Row).
