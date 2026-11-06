# Clean Energy Developer Vetting Automation — Phase 1 Spec
(for Grok CLI / Codex CLI implementation, n8n workflow)

## Scope
Build stages 1-3 only: Intake -> AI Document Extraction -> Rule-Based Eligibility Filter.
Do not build risk scoring, audit log, approval gate, or notifications yet (future phases).

## Sheet
Google Sheet (already created, do not recreate):
https://docs.google.com/spreadsheets/d/1_1ShmXRxPUj-cZY1ZoiWr-iK9NwUq2bypWFFs-VlWmg/edit
Tabs (already built, with headers and data validation dropdowns in place):
- "Applications" (main tracker) — row 2 holds a sample row, delete it before real use
- "Audit Log" — headers only, future phase writes to it

## Applications tab columns
developer_name, developer_email, organization, project_type, capacity_kw, region,
doc_urls (raw, plain text, comma-separated),
extracted_capacity_kw, extracted_certifications, extracted_licensing_status,
extraction_confidence (0-1 float, lowest of the three extracted-field confidences),
eligibility_result (Pass / Fail / Needs Review),
eligibility_reason (plain text, why it passed/failed),
status (always "Pending Review" at end of phase 1, no other value allowed yet)

## Stage 1: Intake
- Trigger: Google Form submission -> appends a row to Applications with developer_name,
  developer_email, organization, project_type, capacity_kw, region, doc_urls filled in by the form;
  all extracted_/eligibility_/status columns start blank.
- Every form question has response validation (email format, number > 0 for capacity,
  min length for name/org, http(s) URL in document links, required dropdowns).

## Stage 2: AI Document Extraction
- For each new row (status blank), fetch each URL in doc_urls.
- Send document text to the AI model with instructions to extract: capacity_kw,
  certifications (list), licensing_status (licensed / unlicensed / unclear).
- For each extracted field, also have the model return a confidence score 0-1.
- extraction_confidence = the minimum of the three per-field confidence scores.
- If a doc URL is unreachable or unreadable, do not drop the row. Set that field's
  value to "UNREADABLE" and its confidence to 0.

## Stage 3: Rule-Based Eligibility Filter
Run only after Stage 2 completes for a row. Deterministic, no AI call.
- Fail if extracted_capacity_kw is below a configurable minimum threshold
  (default: 5kW, make this a workflow variable, not hardcoded inline).
- Fail if licensing_status is "unlicensed".
- Needs Review if licensing_status is "unclear", or extraction_confidence < 0.6,
  or any field is "UNREADABLE".
- Pass only if capacity meets threshold, licensing_status is "licensed", and
  extraction_confidence >= 0.6.
- Write the specific reason to eligibility_reason (e.g. "capacity 3kW below 5kW minimum",
  not just "Fail").

## Hard constraints
- status column must remain "Pending Review" for every row processed in this phase.
  No workflow logic in this phase may ever set it to Approved or Rejected.
- No row is ever deleted or silently skipped. A failed extraction still produces
  a row with eligibility_result = "Needs Review" and a clear reason.
- Keep AI calls to Stage 2 only. Stage 3 is pure rule logic, zero AI cost.

## Deliverables
- n8n workflow JSON
- Brief CHANGES.md entry: which nodes were added, the eligibility threshold variable
  name and where it lives, and any assumptions made about the AI extraction prompt.
