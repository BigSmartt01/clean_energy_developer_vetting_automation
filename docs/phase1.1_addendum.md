# Phase 1.1 Addendum — Clean Energy Developer Vetting Automation
(answers to grok.md, 2026-11-06)

## 1. Production document store
Use public Google Doc / Drive export links in doc_urls, as already built in
createSampleDocs. This project runs on mock data for public portfolio use, so
OAuth-gated private file access is not needed yet. If this pattern is later
adapted for a real paid engagement handling actual confidential applicant
documents, that is the point to switch doc_urls to n8n's Google Drive OAuth
node. Not in scope now, do not build it preemptively.

## 2. PDFs (scoped as Phase 1.2, do not build yet)
Most real intake packs (certs, proposals) are text-layer PDFs, not scanned
images, so the next increment is text extraction, not OCR:
- Google Drive Download node (binary) for each PDF in doc_urls
- PDF text-layer extraction (code node, e.g. pdf-parse or equivalent)
- Feed extracted text into the same AI extraction step used in Phase 1
- If the text layer comes back empty or near-empty, treat as UNREADABLE,
  same as today. Do not silently fall back to OCR.
OCR for scanned/image-only PDFs is a separate future phase (1.3), not this
one. It is a real cost and complexity jump and most submissions will not be
scanned images, so it is not worth building until there is evidence it is
needed.

## 3. Unique row key
Add application_id as column A on Applications (already added to the live
sheet). Generate a UUID at intake, when the form submission trigger first
writes the row, before any other field is filled. All future write-back logic
(extraction results, eligibility, risk scoring, audit log references) matches
on application_id, not on the developer_name + organization + doc_urls triple.
Audit Log rows should also carry application_id once that tab starts getting
writes, so entries tie back to a specific application unambiguously.

## 4. Jane Doe sample row
Kept as a fixture, not deleted. Already updated on the live sheet:
- organization = "SAMPLE - DO NOT PROCESS"
- is_sample = TRUE (new column P, boolean checkbox, already added)
Any workflow branch that iterates over Applications rows should skip rows
where is_sample is TRUE. This is safer than "delete before real use" since it
does not depend on anyone remembering to delete it at the right moment.

## 5. Fetch-failed path
Confirmed: skipping the AI extraction node and writing UNREADABLE directly on
a failed fetch is correct and intended. Matches the project rule of running
cheap deterministic checks before paying for an AI call, and the no-silent-
drop rule, since the row still gets a clear status and reason.

## 6. Changelog location
CHANGELOG.md at repo root is canonical, matching the convention already used
on the Scholarship Tracker project. Move docs/changelog.md content into it
and stop maintaining a separate docs/changelog.md. AGENTS.md already says
root, the repo drifted from its own spec, fix the repo not the doc.

## Scope reminder
This addendum authorizes: application_id generation + write-back matching,
is_sample skip logic, and the changelog consolidation. PDF handling (item 2)
is Phase 1.2 and starts only after this lands and Ayodele has tested it in
n8n. Still nothing on risk scoring, audit writes, approval, or notifications.
