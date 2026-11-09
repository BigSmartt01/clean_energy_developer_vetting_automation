# Pipeline changes: Phase 6 OCR fallback for scanned PDFs

## What changed (this turn)

Phase 6 per `docs/phase6_ocr.md` (durable). Fetch path only, no sheet, digest,
applicant, approval, eligibility, or risk rule changes. No status writes.

1. New OCR branch on the main workflow (`906t7WmLpmNY2SuW`, now 38 nodes):
   `Normalize Doc Text` -> `Needs OCR?` (IF, 3-boolean AND over `OCR_ENABLED`,
   `isPdf`, `ocrEligible`) -> true to `OCR Request` (HTTP POST to
   `https://api.ocr.space/parse/image`, multipart PDF bytes, language from
   `OCR_LANGUAGE`, 30s timeout, retry 3, alwaysOutputData, continueOnFail with
   continueRegularOutput) -> `OCR Normalize` (Code: parses OCR.space JSON per
   document, 50-char floor, 12000 cap, sets `docSource` ocr, index-paired
   against the true branch so Split-row sourcing is exact, strips the HTTP
   response envelope) -> `Merge OCR Results` (append merge, input 1). False
   output feeds `Merge OCR Results` input 0 untouched. Merge feeds
   `Aggregate Docs`. Concatenation, the single AI call, and the
   skip-AI-when-all-UNREADABLE rule are unchanged.
2. `Config` fold extended with `OCR_ENABLED` (bool, default false),
   `OCR_LANGUAGE` (string, default eng), `OCR_MAX_FILE_BYTES` (number, default
   1048576). Ships disabled: with the flag false, `Needs OCR?` routes zero
   items to OCR. `Digest Settings` intentionally untouched (digest never OCRs;
   the durable spec overrides the working copy on this point).
3. `Normalize Doc Text` stamps `ocrEligible` (docOk false, real PDF, bytes
   present within the cap, OCR-worthy note) plus pipeline-only `docSource`
   (`text-layer` vs `ocr`), and passes binary only for OCR-bound docs.
   `Fetch Documents` counts `readable_doc_count` and `ocr_doc_count` without
   changing SOURCE/fetchNotes behavior.
4. `Build Audit Rows` appends the OCR provenance suffix to the extraction
   detail only when OCR rescued docs, e.g. `... extraction_confidence 0.8
   (OCR used for 1 of 2 docs)`. Decision sources, stages, and the verbatim
   eligibility/risk reasons are unchanged.
5. Reference: `scripts/settings.js` (OCR keys), `scripts/ocrRouting.js`
   (already present: `computeOcrEligible`, `needsOcr`, `parseOcrResponse`),
   `scripts/riskScoring.js` (`extractionDetail` suffix). Checks:
   `scripts/settings.check.mjs` (Phase 6 assertions),
   `scripts/ocrRouting.check.mjs` (new: trigger truth table plus response
   parsing), `scripts/riskScoring.check.mjs` (provenance assertions).

## Predicate placement (from spec)

The durable spec lists six checks. Implementation consolidates: Normalize
computes `ocrEligible` via the unit-tested helper; `Needs OCR?` is a
3-condition AND of booleans. Same six checks, fewer novel IF operators.

## Credential (Ayodele step in n8n UI, not in repo)

`OCR Request` ships with no credential attached. Ayodele creates an
`httpHeaderAuth` credential holding the OCR.space key (header `apikey`) and
attaches it to `OCR Request`. No key in Settings, the repo, node params, or
logs. Only non-secret tunables live in Settings.

## Test evidence

- Local: settings (18 incl. Phase 6), ocrRouting (26), riskScoring (with
  provenance assertions), approvalGate Phase 3, notifications 18/18. All PASS.
- Wrapped syntax compile of all Code nodes (n8n-style async body): pass.
- Graph validation (unique names, ids, every connection target exists): pass.
- Live no-regression: manual execution 240 (via MCP, no re-import) with
  `OCR_ENABLED` unset (false) — fold carries the three new keys at defaults,
  Config shows the flat 14-key object, Select Unprocessed zero items,
  approval branch zero new decisions. Groups restored live plus param drift
  fixed (see review.md). Repo JSON re-synced from live: groups, ids,
  positions, settings, meta.
- Ayodele follow-up (blocks final sign-off, not the build): add the three
  Settings rows, attach the OCR.space credential, create the scanned-PDF
  fixture row, run TEST_MODE against it, report in prompt.txt. No re-import
  or no-regression run needed from Ayodele; those are done.

## Files touched

- Live main workflow (to re-import): `workflows/Clean Energy Developer Vetting.json` (38 nodes)
- scripts/settings.js, scripts/settings.check.mjs
- scripts/ocrRouting.js (already present), scripts/ocrRouting.check.mjs (new)
- scripts/riskScoring.js, scripts/riskScoring.check.mjs
- docs/changelog.md
- .pipeline/spec.md, changes.md (this file), test-results.md, review.md
- Digest workflow JSON untouched. Digest Settings untouched.
