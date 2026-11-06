# Clean Energy Developer Vetting Automation

n8n workflow for Phase 1 of clean-energy developer vetting: intake rows on a Google Sheet, AI document extraction, then a deterministic eligibility filter. Risk scoring, audit log writes, approval, and notifications are out of scope.

## What it does

1. A 5-minute schedule (or a manual run) reads the `Applications` tab.
2. Rows with a blank `status` are processed; rows already set to `Pending Review` are skipped.
3. `Fetch Documents` downloads each comma-separated URL. PDFs go through Extract From File (text layer). HTML/text is stripped. Per-document text under 50 characters is UNREADABLE. Remaining texts are concatenated for one AI call. The row is never dropped.
4. If at least one document is readable, Anthropic Haiku extracts `capacity_kw`, `certifications`, `licensing_status`, and per-field confidences. `extraction_confidence` is the minimum of those three scores.
5. `Eligibility Filter` (Code, no AI) applies `MIN_CAPACITY_KW` (default 5) and the 0.6 confidence review threshold, then writes Pass / Fail / Needs Review plus a specific reason.
6. The row is updated in place. `status` is always `Pending Review`.

## Target sheet

[Clean Energy Developer Vetting Tracker](https://docs.google.com/spreadsheets/d/1_1ShmXRxPUj-cZY1ZoiWr-iK9NwUq2bypWFFs-VlWmg/edit)

Tabs: `Applications`, `Audit Log` (headers only in this phase). Row 2 on Applications is a sample; delete it before real use.

## Requirements

- n8n with Code, Schedule, IF, Wait, Anthropic, and Google Sheets nodes.
- Google Sheets OAuth credential `ayosmart Sheet` (same as Scholarship Tracker).
- Anthropic credential `BrewKeg - Claude` (same as Scholarship Tracker).
- Publicly reachable `http(s)` document URLs. Native PDF bytes are treated as `UNREADABLE` in this phase (no PDF text layer).

## Import and configure

1. Import `workflows/Clean Energy Developer Vetting.json` from **Workflows > Import from File**.
2. Confirm the Google Sheets and Anthropic credentials on the matching nodes.
3. Change `MIN_CAPACITY_KW` only in the `Config` node if the 5 kW floor should move.
4. Create the intake form with `scripts/create_intake_form.gs` (see below). Do not use Form → Linked sheet; that creates a separate response tab with different headers.
5. Run once manually against a test row with blank `status`, then activate the schedule.

## Intake form (Apps Script)

There is no Google Forms connector. Create the form from the tracker spreadsheet so `onIntakeSubmit` can append to `Applications`.

1. Open [the tracker](https://docs.google.com/spreadsheets/d/1_1ShmXRxPUj-cZY1ZoiWr-iK9NwUq2bypWFFs-VlWmg/edit).
2. Menu: **Extensions → Apps Script**.
3. Paste the current `scripts/create_intake_form.gs`, save (Ctrl+S).
4. Function dropdown: **`createIntakeForm`** → **Run**. That is the only form setup. It trashes any old form with the same title, then creates one form with email + validation.
5. Sample Google Docs: **`createSampleDocs`**.
6. Copy **Form URL** from Logs. Region is 36 states plus FCT. `developer_email` is required.

Do not use Form → Linked sheet. Native linking creates a separate response tab with different headers.

## Sample documents the AI can read

Phase 1 fetches public `http(s)` **text/HTML**, not PDF bytes. Store packs as Google Docs, share **Anyone with the link**, and paste this URL in the form:

`https://docs.google.com/document/d/FILE_ID/export?format=txt`

Starter packs are in `scripts/sample_docs/` (licensed 12 kW Pass case, unlicensed 3 kW Fail case). Copy the HTML body into a Google Doc, share, use the export URL.

## Project files

- `workflows/Clean Energy Developer Vetting.json` — importable Phase 1 workflow.
- `scripts/eligibilityFilter.js` — reference copy of Stage 3 rules.
- `scripts/fetchDocuments.js` — reference copy of URL fetch / HTML strip.
- `scripts/create_intake_form.gs` — one-shot Form creator + onSubmit append.
- `docs/changelog.md` — dated project history.
- `docs/clean_energy_vetting_spec_phase1.md` — architect spec.
- `grok.md` — Grok to Claude handoff.
- `claude.md` — Claude to Grok handoff.
- `AGENTS.md` — project conventions.

## Troubleshooting

- **No rows processed:** `status` must be blank. The sample Jane Doe row is already `Pending Review`.
- **Needs Review / UNREADABLE:** the URL 404’d, blocked the n8n host, or returned PDF/binary. Use HTML or plain-text URLs for Phase 1 tests.
- **Wrong row updated:** write-back matches `developer_name` + `organization` + `doc_urls`. Duplicate triples will update the first match.
- **AI JSON parse note:** inspect `Extract Document Fields` output; `Parse Extraction` falls back to UNREADABLE fields and a review reason.
