# Pipeline test results: Phase 1.2 PDF text-layer extraction

## Local checks

- Reference scripts `scripts/eligibilityFilter.js` and `scripts/fetchDocuments.js` are copies of node logic, not the fetch path itself. No local run covers the Download/Aggregate fix. Manual n8n run is the test.

## Manual n8n run checklist (Ayodele)

1. Re-import `workflows/Clean Energy Developer Vetting.json`. [pending]
2. Test row: real row with blank status holding the two mixed `doc_urls` from fixture `6a2216be-a340-48d0-9fab-a7eac71972df`. [pending]
3. Execute workflow. [pending]
4. Expected: combined text contains both the Sunlight Doc content and the sample PDF content; exactly one AI extraction call for the application; extraction fields populated from both documents; eligibility reason written; status Pending Review. [pending]

## History

- First mixed-URL run before the fix: FAIL. Row `9f58adc9-79fb-4903-b189-381a9492a7e6` showed only Doc text (licensed 12 kW, confidence 0.4, Needs Review). PDF never joined. Fix applied (Aggregate Docs path). Awaiting rerun.

TESTS FAIL (first run failed, fix applied, rerun pending)
