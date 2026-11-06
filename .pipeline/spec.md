# Pipeline spec: Phase 1.2 PDF text-layer extraction

Working copy. Durable record: `docs/phase1.2_pdf_extract.md`. If they disagree, the docs file wins.

## Scope

PDF text-layer extraction only. No OCR, no risk scoring, no audit writes, no approval, no notifications.

## Rules

1. `doc_urls` accepts plain public https file links and Drive `/file/d/ID` links. Rewrite Drive links to `https://drive.google.com/uc?export=download&id=ID` before fetching. No OAuth.
2. Extract PDF text with the n8n Extract From File node (PDF operation). No pdf-parse, no Docker image change.
3. Branch on response Content-Type: `application/pdf` goes the PDF branch, everything else keeps the existing Doc/text branch.
4. Concatenate every extracted text for one application into a single string, then one AI extraction call per application.
5. Trimmed per-document text under 50 characters counts as UNREADABLE. Apply per document before concatenation.
6. If every URL for an application fails or is unreadable, skip the AI call and write UNREADABLE, as built in Phase 1.
7. No sheet or form changes. `application_id` and `is_sample` already exist from Phase 1.1.

## Fixtures

- Sample PDF: `SAMPLE_do_not_use_business_registration.pdf`, public link in the durable spec.
- Mixed Doc+PDF fixture row on Applications: application_id `6a2216be-a340-48d0-9fab-a7eac71972df`, `is_sample` TRUE, organization `SAMPLE - DO NOT PROCESS`. To test in n8n, copy its two `doc_urls` onto a real row with blank status, or temporarily set `is_sample` FALSE and clear status.

## Status

Spec answered and handed to the coder. Build is done including the Aggregate Docs concat fix. Awaiting Ayodele retest (see `.pipeline/test-results.md`).
