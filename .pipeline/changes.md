# Pipeline changes: Phase 1.2 PDF text-layer extraction

## What changed (this turn)

Third run stalled at `Collect Docs`. Input was the Doc item already normalized (`docOk: true`, Sunlight 12 kW text, `contentType: text/plain`). Output empty. Manual Execute on the node worked.

Cause: Collect gated on static-data `pending: 2`. Only the Doc reached it (PDF died upstream), so it returned `[]` forever. That hid the PDF failure and blocked the Doc.

Fix:

1. Deleted `Collect Docs`. `Normalize Doc Text` goes straight to `Aggregate Docs`.
2. Removed `$getWorkflowStaticData` / `fetchByApp` from `Split Doc URLs`. Split still rewrites URLs and emits one item per URL.
3. Drive files now fetch `https://drive.usercontent.google.com/download?id=ID&export=download` (the binary endpoint). `uc?export=download` redirects there; this host served `application/octet-stream` when probed. Download File follows redirects (max 5). Extract PDF Text still `continueOnFail`.
4. If the PDF item still dies, Aggregate keeps the Doc: concat 1 source, `fetchNotes` names the failed URL, AI still runs on the Doc. No stall.

Kept: Detect Content Type, Is PDF? routing, Normalize binary reads, 50-char floor, skip-AI-on-all-fail.

## Files touched

- `workflows/Clean Energy Developer Vetting.json` (re-import required)
- `scripts/fetchDocuments.js` (Drive rewrite URL)
- `docs/changelog.md`
- `.pipeline/changes.md`
- `grok.md`

## Config

Unchanged. `MIN_CAPACITY_KW` 5 and confidence review 0.6 in Config.

## Failures reversed

- Collect Docs stall (1/2 items, empty output).
- Drive `uc?export=download` likely HTML/redirect instead of PDF bytes; rewrite now hits usercontent download.

## What Ayodele must do next

1. Re-import `workflows/Clean Energy Developer Vetting.json`.
2. Clear `status` on mixed row `9f58adc9-79fb-4903-b189-381a9492a7e6` and Execute.
3. Expect the run to finish. Best case: two `SOURCE:` blocks. If the PDF is still unreadable: Doc text present, `fetchNotes` names the PDF URL, AI runs, status `Pending Review`.
