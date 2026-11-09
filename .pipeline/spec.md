# Pipeline spec: Phase 6 OCR fallback for scanned PDFs

Working copy. Durable record: `docs/phase6_ocr.md`. On conflict the docs file wins.

## Scope

Fetch path only. Per-document OCR fallback after Normalize, gated by
`OCR_ENABLED` plus `isPdf`, `ocrEligible` (docOk false, OCR-worthy note,
byte size fits cap). No new sheet columns, no new audit stages, no digest,
applicant, approval, eligibility, or risk rule changes. No status writes.

1. New nodes on the main workflow (`906t7WmLpmNY2SuW`): `Needs OCR?` (IF)
   after Normalize, `OCR Request` (HTTP POST to OCR.space, multipart PDF
   bytes, credential-held key), `OCR Normalize` (Code, parses OCR JSON,
   50-char floor, 12000 cap, sets `docSource` ocr), `Merge OCR Results`
   (append merge back into Aggregate Docs).
2. `Config` fold extended with `OCR_ENABLED` (bool, default false),
   `OCR_LANGUAGE` (string, default eng), `OCR_MAX_FILE_BYTES` (number,
   default 1048576). Ships disabled. `Digest Settings` intentionally
   untouched (digest never OCRs; the durable `docs/phase6_ocr.md` overrides
   the earlier byte-comparability note on this point).
3. Reference logic in `scripts/settings.js` plus `scripts/ocrRouting.js`
   (`needsOcr` truth table, `parseOcrResponse`, eligibility helper);
   checks in `scripts/settings.check.mjs` and
   `scripts/ocrRouting.check.mjs`.
4. OCR output writes the same pipeline fields and sheet columns. Audit
   extraction detail gains an OCR provenance suffix when OCR rescued docs.
   Reference in `scripts/riskScoring.js`, node `Build Audit Rows` updated
   identically.

## Predicate placement (tightened from draft)

The durable spec lists six checks. Implementation consolidates: Normalize
computes `ocrEligible` (docOk false, OCR-worthy note, size fits) via the
unit-tested helper; `Needs OCR?` is a 3-condition AND of booleans
(`OCR_ENABLED`, `isPdf`, `ocrEligible`). Same six checks, fewer novel IF
operators. Recorded in `.pipeline/changes.md`.

## Credential (Ayodele step)

`OCR Request` uses generic header auth; the OCR.space key lives in an n8n
`httpHeaderAuth` credential (header `apikey`) Ayodele creates and attaches
in the n8n UI. No key in Settings, repo, or node params. Node ships with
no credential attached; with `OCR_ENABLED` false nothing reaches it.

## Test plan

- Local: `node scripts/settings.check.mjs` (Phase 6 assertions),
  `node scripts/ocrRouting.check.mjs` (routing truth table plus OCR
  response parsing), regression suites (approvalGate, notifications 18/18,
  riskScoring with provenance assertion). All must print ALL PASS.
- Live no-regression: manual execution with `OCR_ENABLED` unset (false) —
  fold carries the three new keys at defaults, zero items route to OCR,
  approval branch idempotent no-op.
- Ayodele follow-up (blocks final sign-off, not the build): add the three
  Settings rows, attach the OCR.space credential, create the scanned-PDF
  fixture row, run TEST_MODE against it, report in prompt.txt.

## Status

Spec approved by senior architect; build authorized by Ayodele 2026-11-09.
Desktop reviews on return.
