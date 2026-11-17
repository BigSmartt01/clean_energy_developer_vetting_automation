# Pipeline changes: Phase 7 reviewer identity

## What changed

Built `docs/phase7_reviewer_identity_spec.md`. No status writes. The applicant email builder is unchanged. `REQUIRE_VERIFIED_REVIEWER` is folded and never read.

1. `scripts/settings.js` and the main `Config` node now fold `REQUIRE_VERIFIED_REVIEWER` (boolean, default FALSE). `Digest Settings` does not.
2. `scripts/approvalGate.js` and `Filter Unlogged Approvals` compare `reviewed_by` to `$('Config').first().json.REVIEWER_EMAILS` (trim, case-insensitive). Match: `decision_source` `Human`, existing detail, empty notes. Blank: `Human (unverified reviewer)`, detail `status set to {status} by (reviewer not recorded) — unverified`, empty notes. Typed miss: same source, detail `status set to {status} by '{reviewed_by}' — unverified (not in REVIEWER_EMAILS)`, notes equal to the raw typed value. A miss is still logged.
3. Digest nodes `Read Audit Log for Digest` and `Filter Unverified Reviewer Rows`. The filter keeps `stage` approval, `decision_source` exactly `Human (unverified reviewer)`, and a timestamp inside the trailing 24 hours. `Build Digest Email` reads `$('Filter Unverified Reviewer Rows').all().length` and adds one sentence only when that count is above zero. Empty `Filter Digest Rows` still returns no items, so no email.
4. Check suites updated with the new strings, the zero and nonzero digest lines, and the 24-hour filter.

## Where it lives

- Live main workflow `NzjcKy4ZouLcH6Sx` (inactive). `Config` and `Filter Unlogged Approvals` updated in place. `OCR Request` still has Header Auth `OCR.space` (`tYxp4RLkVpuFSokV`). The key is not in the repo.
- Live digest `zPS4EmUK5HU98MhE` (inactive), created on this instance because the old digest id is not here. Sheets credential `Google Sheets account`, Gmail credential `Gmail account`.
- Repo: `workflows/Clean Energy Developer Vetting.json`, `workflows/Clean Energy Developer Vetting - Digest.json` (repo file still has the old credential ids), `scripts/settings.js`, `scripts/approvalGate.js`, `scripts/notifications.js`, their check scripts, `templates/reviewer_digest_email.html`.

## Wiring assumption

The spec places the audit read in parallel with `Read Applications for Digest`. A second input on `Build Digest Email` can run that node twice, and an empty unverified filter in the middle of the chain would skip the email on a day with pending rows and zero unverified decisions. The built graph runs `Read Audit Log for Digest` immediately after `Digest Settings`, then fans out to the filter first and to `Read Applications for Digest` second (`executeOnce`). `alwaysOutputData` on the audit read lets an empty Audit Log still reach the applications read. The builder still has one input, from `Filter Digest Rows`.

## Checks

`node scripts/settings.check.mjs`, `node scripts/approvalGate.check.mjs`, and `node scripts/notifications.check.mjs` all pass. Live approval runs were not executed. Those runs write real Audit Log rows, and test 2 sends a real applicant email.

## What Ayodele does next

Do not re-import either JSON over the live workflows. A re-import drops the credential ids that exist on this instance, including the OCR header credential.

Leave both workflows inactive. Use Execute on dedicated non-sample application ids. Do not reuse `ocr-fixture-001`, `9f58adc9-79fb-4903-b189-381a9492a7e6`, Jane Doe, or `6a2216be-a340-48d0-9fab-a7eac71972df`.

1. Set `NOTIFICATIONS_LIVE` FALSE. Approve with `reviewed_by` set to one of the two `REVIEWER_EMAILS`. On `Filter Unlogged Approvals`, expect `decision_source` `Human`, the old detail line, empty notes. On `Build Applicant Email` / `Notifications Live?`, expect `send_allowed` false. `Append Approval Rows` still writes the audit row.
2. Set `NOTIFICATIONS_LIVE` TRUE for one fresh id. Set `reviewed_by` to a string that is not in the list. Expect `Human (unverified reviewer)`, notes equal to that string, the mismatch detail, and one real applicant email.
3. Set `NOTIFICATIONS_LIVE` FALSE again. Leave `reviewed_by` blank. Expect the blank unverified detail, empty notes, and `send_allowed` false.
4. With at least one unverified approval row inside 24 hours, Execute the digest from `Daily 08:00 Digest`. On `Filter Unverified Reviewer Rows`, confirm the count. On `Build Digest Email`, confirm `unverified_count` and the sentence in `html_body`. A window with zero qualifying rows must omit the sentence. Restore `NOTIFICATIONS_LIVE` to its previous value when finished.

Inspect `Update Application Row` only to confirm it still writes `Pending Review`. The workflow must not set Approved or Rejected.
