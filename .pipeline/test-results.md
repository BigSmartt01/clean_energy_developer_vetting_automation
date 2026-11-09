# Pipeline test results: Phase 6 OCR fallback for scanned PDFs

## Local checks (all PASS, this turn)

- scripts/settings.check.mjs: 18 assertions. Phase 5 fold behavior unchanged
  (numerics cast, booleans parse, reviewers split, defaults hold, unknown keys
  ignored) plus Phase 6: OCR_ENABLED TRUE folds true, OCR_LANGUAGE passes
  through, OCR_MAX_FILE_BYTES casts, missing OCR keys fall back to disabled
  defaults, garbage cap falls back to 1048576, flat shape is 14 keys.
  ALL PHASE 5 SETTINGS CHECKS PASS.
- scripts/ocrRouting.check.mjs: 26 assertions. Trigger truth table: worthy PDF
  goes; good doc, HTML interstitial, HTTP/auth failure, missing binary,
  zero-byte, oversize, and non-PDF all skip; at-cap size goes; disabled flag
  (false, missing, 'FALSE') skips everything; string TRUE enables; all three
  worthy notes go; binary-missing note skips; cap falls back to default when
  unset; defaults ship disabled. Response parsing: valid body (object and
  string) parses with whitespace collapsed; provider error, empty results,
  blank text, invalid JSON, and empty body each become named UNREADABLE notes;
  parse never throws. ALL PHASE 6 OCR ROUTING CHECKS PASS.
- scripts/riskScoring.check.mjs: Phase 2 behavior unchanged (Medium on 0.7
  confidence band, 3 rows, verbatim reasons, fetch-failed High) plus Phase 6:
  no suffix without OCR counts, suffix exact `(OCR used for 1 of 2 docs)`,
  zero OCR count stays clean, audit extraction row carries suffix with AI
  source, eligibility/risk rows stay verbatim. ALL PHASE 2 NODE-CODE CHECKS PASS.
- Regression: scripts/approvalGate.check.mjs PASS (Phase 3 suite),
  scripts/notifications.check.mjs 18/18 PASS.
- Code-node compile (all Code nodes wrapped n8n-style): pass.
- Graph validation (38 nodes, unique names and ids, every connection target
  exists, Normalize -> Needs OCR? -> OCR Request -> OCR Normalize -> Merge OCR
  Results -> Aggregate Docs wired): pass.

## Live runs (MCP execution 240, manual, live sheet, success, 2026-11-09 16:03 UTC)

1. No-regression run (manual, live sheet, OCR_ENABLED unset/false). [done, PASS]
   - Repo JSON (38 nodes, groups restored) already live; ran it directly via
     MCP, no re-import needed. Ayodele does not need to touch n8n for this.
   - Config folded the full flat 14-key object from the live Settings tab:
     TEST_MODE false, numerics as numbers, reviewers as 2-address list, both
     live toggles true, plus OCR_ENABLED false, OCR_LANGUAGE eng,
     OCR_MAX_FILE_BYTES 1048576 (new keys at defaults, zero OCR spend).
   - Select Unprocessed emitted zero items (no blank-status non-sample rows
     waiting). Approval branch ran through Filter Unlogged Approvals with zero
     new decisions.
   - Groups restored live (wiped when the 38-node JSON went live): Read and
     Select Applications, OCR Fallback (scanned PDFs), Risk Scoring and Audit
     Log, Approval Gate. Param drift fixed in the same pass (Merge OCR Results
     append mode, OCR Request language formData type, Send Applicant Email
     resource/operation/emailType).
2. Fixture run (TEST_MODE against a scanned-PDF row, after Ayodele adds the
   three Settings rows and attaches the OCR.space credential). [pending,
   blocks final sign-off, not the build]
   - Expect per spec: 2 SOURCE blocks in Fetch Documents, one AI call,
     capacity 15, licensed, confidence at or above 0.6, eligibility Pass,
     status Pending Review, single write-back, 3 audit rows with the OCR
     provenance suffix.
3. Negative run (oversized or corrupt PDF). [pending, same fixture session]
   - Expect: item takes the non-OCR output, stays UNREADABLE with a named
     note, row goes Needs Review, run succeeds.

## Expected per spec

- Ships disabled: import alone changes nothing. [confirmed live: execution 240]
- OCR output writes the same pipeline fields and sheet columns. [holds:
  OCR Normalize emits docText/docOk/docNote/docSource plus the Split row]
- Same 3-row audit pattern with provenance suffix only. [holds locally; live
  confirm comes with the fixture run]
- No digest, applicant, approval, eligibility, or risk rule changes.
  [holds: diff touches only fetch-path nodes plus Config, Fetch Documents
  counters, and the extraction detail suffix]
- No status writes. [holds: Update Application Row untouched]

TESTS PASS (local plus live no-regression execution 240). Fixture and negative runs pending Ayodele (credential plus fixture).
