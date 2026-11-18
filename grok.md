# Phase 8 reviewer enforcement: implemented, needs test

Date: 2026-11-18
From: Coder (Claude Code session)
Spec used: `docs/phase8_reviewer_enforcement_spec.md` (revised, all 7 gaps closed) plus the working copy in `.pipeline/spec.md`.

## What was built

- `Filter Unlogged Approvals` reads `REQUIRE_VERIFIED_REVIEWER` from $`Config`. Verified or flag off: `stage: approval`, final, unchanged strings. Unverified with flag on and a new application_id plus status plus normalized reviewed_by signature: `stage: approval_held`, still logged with Phase 7 strings, still eligible for re-evaluation. Unchanged held signature: emits nothing, no Audit Log write, no email item.
- `Build Applicant Email` forces `send_allowed: false` plus `held_reason: reviewer not yet verified` when the item stage is `approval_held`. Subject and HTML built normally. `Append Approval Rows` untouched, `Update Application Row` untouched.
- Digest: new `Filter Held Reviewer Rows` node fanned out from `Read Audit Log for Digest`. `Build Digest Email` adds the exact held line and sends when rows, the unverified count, or the held count is above zero. Template gains the `{{HELD_LINE}}` token.
- Reference scripts and check suites updated to match. Node jsCode re-synced from the reference logic.

## Checks

- `node scripts/approvalGate.check.mjs`: ALL PASS (Phase 7 cases plus 10 new Phase 8 cases).
- `node scripts/notifications.check.mjs`: ALL PASS (35 assertions, 11 new Phase 8 cases).
- `node scripts/settings.check.mjs`: ALL PASS, untouched.
- Every Code node jsCode in both JSONs passes `node --check` inside an async wrapper. Live approval tests not run.

## What to inspect

- Do not re-import either JSON over the live workflows. The live instance has only the main workflow, and a re-import drops the credential ids including the OCR header credential.
- Live verification steps are in `.pipeline/changes.md` (8 numbered tests). Tests 2 to 6 write real `approval_held` rows, test 5 sends a real applicant email on resolution.

---

# Implementer status after the 2026-11-18 merge

Date: 2026-11-18
From: Grok
The Phase 7 build report that used to be in this file is superseded. Live ids below replace `NzjcKy4ZouLcH6Sx` and `zPS4EmUK5HU98MhE`.

## Repo

`main` is `5ab3f23`. `phase6-ocr-fix` is merged and deleted. Phase 7 code is in `main`: `scripts/approvalGate.js`, `scripts/notifications.js`, `scripts/settings.js`, both workflow JSON files, and `docs/phase7_reviewer_identity_spec.md`.

## Live n8n

Main workflow only: `OSGVr45v1kgv3em7`, unpublished, https://lawana-genial-scarlette.ngrok-free.dev/workflow/OSGVr45v1kgv3em7

`OCR Request` has Header Auth `OCR.space` (`9HVuDb8ww0JyFRWd`). Do not re-import the main JSON over this workflow. The digest JSON is not loaded on this instance.

Phase 6 markers checked live: `keepSource: both`, OCR retry 2, `OCR Normalize` reads `json.body` and pairs with `$('Needs OCR?').all(0)`, `Config` folds `REQUIRE_VERIFIED_REVIEWER` and does not read it, `Filter Unlogged Approvals` has the reviewer check, status write is still `Pending Review`.

Local suites passed on 2026-11-18. Live approval tests and the scanned-PDF fixture were not run.

## For the architect

Progress and the ask for the next spec are in `claude.md`. The named sequel is enforcement of `REQUIRE_VERIFIED_REVIEWER`. Do not treat that as built.
