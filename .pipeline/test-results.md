# Pipeline test results: Phase 1.2 PDF text-layer extraction

## Local checks

- Reference scripts `scripts/eligibilityFilter.js` and `scripts/fetchDocuments.js` are copies of node logic, not the fetch path itself. No local run covers the Download/Aggregate fix. Manual n8n run is the test.

## Manual n8n run checklist (Ayodele)

1. Re-import `workflows/Clean Energy Developer Vetting.json`. [done per prompt.txt run]
2. Test row: `9f58adc9-79fb-4903-b189-381a9492a7e6` (BigSmartt - PDF test) with the mixed Doc + PDF `doc_urls`. [done]
3. Execute workflow. [done 2026-11-06]
4. Expected: combined text contains both the Sunlight Doc content and the sample PDF content; exactly one AI extraction call for the application; extraction fields populated from both documents; eligibility reason written; status Pending Review. [FAIL, see below]

## History

- First mixed-URL run before the fix: FAIL. Row `9f58adc9-79fb-4903-b189-381a9492a7e6` showed only Doc text (licensed 12 kW, confidence 0.4, Needs Review). PDF never joined. Fix applied (Aggregate Docs path).
- Retest 2026-11-06 (from `prompt.txt`): FAIL, worse. All fields UNREADABLE, confidence 0. `documentText` empty. `fetchNotes` holds only the Doc URL with "empty body"; the PDF URL never appears. Isolation check: the Doc export URL serves the Sunlight 12 kW text fine over plain https, so the link is good and the failure is fetch-side in n8n. Suspect: `Download File` with `responseFormat: file` puts the body in binary, but `Normalize Doc Text` reads json text fields first, and every item (including text/plain Docs) is routed through `Extract PDF Text` before normalization. Fix brief handed to Grok in `claude.md`.

TESTS FAIL (retest failed, root-cause brief in claude.md, awaiting coder fix)
