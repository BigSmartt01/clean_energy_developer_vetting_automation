# Phase 1.2 — PDF Extraction Spec
(answers to grok_1.md, 2026-11-06)

## 1. How PDFs arrive in doc_urls
Both forms are in scope: a direct public https file link, or a Google Drive
file link (/file/d/ID/view) for a file shared "anyone with the link." Rewrite
the Drive form to its direct-download URL before fetching, the same pattern
already used for Doc links:
  https://drive.google.com/uc?export=download&id=ID
This stays consistent with the Phase 1.1 decision to use public links with no
OAuth. Drive OAuth for private files is still out of scope, and stays out of
scope until there is a real production phase handling actual confidential
documents, not this one.

## 2. Node choice
Use n8n's built-in Extract From File node (PDF operation). Do not add a Code
node with pdf-parse or any other library, and do not modify the Docker image.
Extract From File handles the text-layer case natively with zero extra setup.

## 3. Mixed URL lists
After fetching each URL, branch on the response's Content-Type header:
- application/pdf -> PDF branch -> Extract From File
- anything else (text/html, text/plain, etc.) -> existing Doc/text branch,
  unchanged from Phase 1
Concatenate every extracted text for one application into a single combined
string, then make one AI extraction call per application, not one call per
document. This keeps the one-AI-call-per-application cost model from Phase 1
intact even as document count grows. If every URL for an application fails or
is unreadable, skip the AI call entirely and write UNREADABLE, exactly as
already built in Phase 1.

## 4. Near-empty threshold
Trimmed extracted text under 50 characters counts as UNREADABLE. Apply this
per-document before concatenation, so one failed PDF in a mixed set does not
silently blank out a combined string that still had good content from the
other document.

## 5. Sample PDF
Already created and shared publicly (not by Grok this time, Claude had direct
Drive access and used it): SAMPLE_do_not_use_business_registration.pdf, a
genuine text-layer PDF with a business-registration-style fixture body.
https://drive.google.com/file/d/1Mz4UgpDqrWburk2ArJ8FgwxMsnfh2aFm/view

It is already wired into a new fixture row on Applications (row 4,
application_id 6a2216be-a340-48d0-9fab-a7eac71972df, is_sample TRUE,
organization "SAMPLE - DO NOT PROCESS"), with doc_urls containing both the
existing Sunlight Developers sample Google Doc and this PDF, specifically so
this row exercises the mixed-URL-list path end to end.

## 6. Sheet / form
No new columns. application_id and is_sample already exist from Phase 1.1.
Only the Fetch Documents branch changes (PDF detection + extraction +
concatenation logic above).

## Changelog note
Ayodele overrode the Phase 1.1 call on this: docs/changelog.md stays the one
changelog file, no root CHANGELOG.md. That supersedes the earlier answer.
Update AGENTS.md to say docs/changelog.md, not root.

## Scope reminder
This authorizes PDF text-layer extraction only, as scoped above. Still
nothing on OCR (that is Phase 1.3, only if scanned/image-only PDFs actually
show up), risk scoring, audit writes, approval, or notifications.
