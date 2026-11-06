# Pipeline test results: Phase 1.2 PDF text-layer extraction

## Local checks

- Reference scripts `scripts/eligibilityFilter.js` and `scripts/fetchDocuments.js` are copies of node logic, not the fetch path itself. No local run covers the Download/Aggregate fix. Manual n8n run is the test.

## Manual n8n run checklist (Ayodele)

1. Re-import `workflows/Clean Energy Developer Vetting.json`. [done per prompt.txt run]
2. Test row: `9f58adc9-79fb-4903-b189-381a9492a7e6` (BigSmartt - PDF test) with the mixed Doc + PDF `doc_urls`. [done]
3. Execute workflow. [done 2026-11-06, fifth run]
4. Expected: combined text contains both the Sunlight Doc content and the sample PDF content; exactly one AI extraction call for the application; extraction fields populated from both documents; eligibility reason written; status Pending Review. [PARTIAL: Doc path green, PDF join open, see below]

## History

- First mixed-URL run before the fix: FAIL. Row `9f58adc9-79fb-4903-b189-381a9492a7e6` showed only Doc text (licensed 12 kW, confidence 0.4, Needs Review). PDF never joined. Fix applied (Aggregate Docs path).
- Retest 2026-11-06 (from `prompt.txt`): FAIL, worse. All fields UNREADABLE, `documentText` empty, only the Doc URL in fetchNotes with "empty body". Isolation check: the Doc export URL serves the Sunlight 12 kW text fine over plain https, so the failure is fetch-side in n8n. Suspect: `Download File` with `responseFormat: file` puts the body in binary, but `Normalize Doc Text` reads json text fields first, and every item (including text/plain Docs) is routed through `Extract PDF Text` before normalization. Fix brief handed to Grok in `claude.md`.
- Third run 2026-11-06 (from `prompt.txt`): FAIL, stalls at `Collect Docs`. Input shows the Doc item arriving normalized fine (`docOk: true`, full 12 kW text). Output: none. Manual Execute on the node works. Diagnosis: static-data gate (`pending: 2`) never opens because the PDF item dies upstream and only 1/2 arrives; gate is also redundant next to Aggregate Docs. Fix brief in `claude.md`: delete Collect Docs, wire Normalize straight to Aggregate, remove static bookkeeping, trace the PDF leg in the execution log.
- Fourth run 2026-11-06 (from `prompt.txt`, committed as `655bcff`): FAIL, partial progress. Stall gone, run finishes end to end. But `documentText` holds only the Doc SOURCE block, `fetchNotes` empty (PDF not even flagged), capacity UNREADABLE, licensing "unclear", confidence 0 with empty parseNote. Two open items for Grok: (1) PDF item vanishes silently between Download and Aggregate, likely via continueOnFail error items; (2) AI output on the Doc text alone looks wrong, need Extract Document Fields raw output to tell Parse bug from prompt problem.
- Fifth run 2026-11-06 (from `prompt.txt`, committed as `77206bc`): PARTIAL PASS. Extraction fixed: capacity 12, licensed, confidence 0.9, eligibility Pass with proper reason, status Pending Review. Prompt tightening worked. PDF still not joined, but now honestly flagged in `fetchNotes` ("missing from fetch path") instead of vanishing. Genuine text-layer PDF still unread through the usercontent download leg; root cause of the missing PDF item still open.

TESTS PASS WITH FLAG (Doc path green and correct; PDF join still open, now surfaced not silent)
