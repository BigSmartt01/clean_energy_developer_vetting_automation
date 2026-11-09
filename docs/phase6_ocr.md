# Phase 6 — OCR Fallback for Scanned PDFs
(spec for Claude Code builder, senior-architect design, 2026-11-09)

## Why this phase, and what triggered it

Execution 217 gave the concrete case the Phase 1 scope was waiting for:
UNREADABLE certifications from a document with no usable text layer, driving
a Fail. The conditional bar for OCR is met. This phase adds OCR as a
per-document fallback inside the fetch path only. Nothing else changes.

## Scope

Fetch path only: when a PDF carries bytes but its text layer yields nothing
usable, send those bytes to OCR once, then feed any recovered text through
the exact same concatenation, AI extraction, eligibility, risk, and audit
path as today. No new sheet columns. No new audit stages. No digest,
applicant, approval, or eligibility-rule changes. No status writes.

## 1. Trigger (exact, cheap, deterministic)

Per-document routing, not a sheet column. After Normalize Doc Text, a new
IF node `Needs OCR?` sends an item down the OCR branch only when ALL hold:

- `OCR_ENABLED` from settings is true. When false, every item takes the
  non-OCR output. Zero behavior change, zero spend. This is checked first.
- `isPdf` is true (from Detect Content Type).
- `docOk` is false (Normalize found under 50 characters).
- Bytes exist and fit: `_byteLength` is present, greater than 0, and less
  than or equal to `OCR_MAX_FILE_BYTES`. Pure numeric check, no fetch.
- The failure note is OCR-worthy, meaning `docNote` is one of: `text under
  50 characters`, `PDF bytes with no extracted text layer`, `empty body`.
  Notes naming `Drive download returned HTML interstitial`, any HTTP 4xx or
  auth wording, or `binary payload missing` take the non-OCR output. OCR
  cannot rescue those, so do not spend on them.

IF nodes route per item, so mixed sets split correctly: rescued docs go to
OCR, good docs pass through, hopeless docs stay UNREADABLE with their note.

## 2. Order of operations

Text layer first, OCR as fallback, per document. The existing path
(Download -> Detect -> Is PDF? -> Extract PDF Text -> Merge -> Normalize)
runs unchanged. `Needs OCR?` sits after Normalize. Its false output and
the OCR branch rejoin at a new `Merge OCR Results` node feeding Aggregate
Docs. Concatenation, the single AI call per application, and the
skip-AI-when-all-UNREADABLE rule are unchanged.

## 3. Wiring (exact nodes)

- `Needs OCR?` (IF, per-item): condition is the conjunction in section 1,
  reading `$('Config')` for `OCR_ENABLED` and `OCR_MAX_FILE_BYTES`.
- False output -> `Merge OCR Results` input 0 (passthrough, fields untouched).
- True output -> `OCR Request` -> `OCR Normalize` -> `Merge OCR Results`
  input 1 -> `Aggregate Docs`.
- `OCR Request` (HTTP Request): POSTs the item's PDF bytes to the OCR
  provider (section 4), language from `OCR_LANGUAGE`, timeout 30s, retry 2.
  `alwaysOutputData` true, `continueOnFail` with `continueRegularOutput`,
  so a provider error becomes an item with an error payload, never a thrown
  run and never a dropped document.
- `OCR Normalize` (Code): loops `$input.all()`, reads OCR text per index,
  preserves `originalUrl` plus the Split fields exactly like Normalize does
  (match by `originalUrl` first, claim one unclaimed Split row only when the
  URL was stripped, never `$input.first()` for routing). Applies the same
  50-character floor and the same 12000-character cap. Sets `docOk`,
  `docNote`, and an internal `docSource` flag (`ocr` vs `text-layer`,
  pipeline-only, never written to the sheet) so Fetch Documents and the
  audit detail can record provenance.
- `Merge OCR Results` (Merge): explicit merge node, not implicit
  multi-input, so item pairing stays deterministic.

## 4. Provider, credential, cost, limits

- Default provider: OCR.space via HTTP Request. No Docker image change, no
  community node install, no new binary.
- Secret handling: the API key lives in an n8n credential attached to `OCR
  Request` only. It never appears in the Settings tab, the repo, node
  notes, or logs. Only non-secret tunables live in Settings (section 5).
- Cost and volume: portfolio traffic is a handful of documents per run;
  free-tier volume covers it. Ayodele confirms the current free-tier limits
  at build time. Any provider 4xx, over-limit, or timeout becomes
  UNREADABLE-for-that-doc with a note, never a failed run.
- Language default `eng`; file cap from `OCR_MAX_FILE_BYTES`. Both enforced
  before spend.
- If Ayodele prefers Google Cloud Vision or another provider, the builder
  stops and asks. Do not substitute silently.

## 5. Settings additions (exact keys)

Same Settings tab, same fold pattern as Phase 5. The builder extends the
fold in `Config` and `Digest Settings` is untouched (digest never OCRs):

- `OCR_ENABLED`: boolean, default false. Ayodele flips to true at go-live
  after the fixture passes. Ships disabled, so import alone changes nothing.
- `OCR_LANGUAGE`: string, default `eng`.
- `OCR_MAX_FILE_BYTES`: number, default 1048576.

Reference logic in `scripts/settings.js` plus new assertions in
`scripts/settings.check.mjs` covering the three keys (booleans parse,
numeric cast, missing keys fall back). New routing reference
`scripts/ocrRouting.js` with `scripts/ocrRouting.check.mjs` covering the
trigger truth table: worthy PDF goes, good doc passes, interstitial skips,
missing binary skips, oversize skips, disabled flag skips everything.

## 6. Output schema

OCR output writes back to the same pipeline fields and the same sheet
columns: `docText`/`docOk` per document, then the existing
`extracted_capacity_kw`, `extracted_certifications`,
`extracted_licensing_status`, `extraction_confidence`. No new Applications
columns. Eligibility and risk read them exactly as today, which is the
point: a rescued document is indistinguishable downstream except for
provenance in notes. This answers the open schema question: same columns,
no new ones.

## 7. Near-empty rule

The 50-character floor applies to OCR text per document before
concatenation, same as text-layer text. Below it, the doc stays UNREADABLE
with a note naming OCR (`ocr text under 50 characters`), the row-level
Fail/Needs Review rules apply unchanged, and Fetch Documents still names
every unreadable URL in `fetchNotes`. Nothing goes silent.

## 8. Audit Log

Keep the 3-row pattern (extraction/AI, eligibility/System,
risk_scoring/System), same timestamp, same blank notes. The extraction
detail appends provenance when OCR was used, e.g. `... extraction_confidence
0.8 (OCR used for 1 of 2 docs)`. Decision_source stays AI for extraction.
No new stage, no schema change.

## 9. Test plan

Ayodele creates one scanned fixture (print or photo-scan of the
business-registration body as an image-only PDF, one page, no text layer,
shared anyone-with-the-link) and confirms the direct-download URL returns
bytes that Extract PDF Text reads as under 50 characters. Fixture row on
Applications: new `application_id`, `is_sample` TRUE, `doc_urls` holding the
existing sample Doc plus the scanned PDF, status blank, expected
`TEST_APPLICATION_ID`-style run via TEST_MODE.

- Manual run checklist: re-import, set TEST_MODE to the fixture id, Execute,
  expect 2 SOURCE blocks in Fetch Documents, one AI call, capacity 15,
  licensed, confidence at or above 0.6, eligibility Pass with reason, status
  Pending Review, single write-back, 3 audit rows with the OCR provenance
  suffix. Negative run: oversized or corrupt PDF takes the non-OCR output,
  stays UNREADABLE with a named note, row goes Needs Review, run succeeds.
- Local: `node scripts/ocrRouting.check.mjs` plus the extended settings
  checks and the Phase 2/3/4 regression suites, all PASS before review.

## Hard constraints (apply to this phase, no exceptions)

- status stays human-only. This phase adds no write to status anywhere.
- Every AI-driven decision keeps its written reason. OCR adds provenance
  text, it never replaces reasons.
- Nothing silently dropped. Every doc that fails, before or after OCR, is
  named in `fetchNotes` with its reason.
- Cheap deterministic checks run before any OCR or AI spend: settings flag,
  PDF flag, byte size, note denylist, then OCR, then the single AI call.
- Build only what this spec scopes.

## Scope reminder

This authorizes the OCR fallback branch only: `Needs OCR?`, `OCR Request`,
`OCR Normalize`, `Merge OCR Results`, the three Settings keys, the fold
extension, reference scripts plus checks, and the fixture-driven test. Still
nothing on role-based digest routing, `reviewed_by` identity, form
ownership, auto-escalation, or anything that lets the workflow set status.
The stale Config note ("change it here only") stays parked for the next
touch, not this phase.
