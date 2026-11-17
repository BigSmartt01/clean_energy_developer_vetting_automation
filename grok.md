# Phase 7 reviewer identity: implemented

Date: 2026-11-17
From: Grok
Spec used: `docs/phase7_reviewer_identity_spec.md` and the Desktop reply in `claude.md`. The earlier series-wiring note in this file is superseded.

## Digest was not merged

The vetting workflow does not contain the digest nodes. `workflows/Clean Energy Developer Vetting - Digest.json` is still a separate file. It was not deleted.

It was not on this n8n instance (only the main workflow and Scholarship Tracker were). I created it as `zPS4EmUK5HU98MhE`. It is inactive. URL: https://lawana-genial-scarlette.ngrok-free.dev/workflow/zPS4EmUK5HU98MhE

## OCR Request credential

Confirmed on `NzjcKy4ZouLcH6Sx`, node `OCR Request`: Header Auth credential `OCR.space` (`tYxp4RLkVpuFSokV`), authentication `genericCredentialType` / `httpHeaderAuth`. The key is not in the repo. Do not re-import the main JSON over this workflow or the attachment will drop off.

## What was built

- `Config` folds `REQUIRE_VERIFIED_REVIEWER` (default FALSE) and does not read it. `Digest Settings` does not fold it.
- `Filter Unlogged Approvals` reads `REVIEWER_EMAILS` from `$('Config')`, trim and case-insensitive. Match stays `Human` with the existing detail. Blank and any other miss are still logged as `Human (unverified reviewer)` with the spec strings. `Build Applicant Email` is unchanged. `Update Application Row` still writes Pending Review only.
- Digest: `Digest Settings` -> `Read Audit Log for Digest` -> `Filter Unverified Reviewer Rows`, and the same audit read also continues to `Read Applications for Digest` (`executeOnce`). `Build Digest Email` counts `$('Filter Unverified Reviewer Rows').all().length` and adds the sentence only when the count is above zero. Empty `Filter Digest Rows` still means no email.

Wiring assumption, for the architect: the spec says the audit read sits in parallel with `Read Applications for Digest`. I did not give `Build Digest Email` a second input, because that can run the builder twice. I also did not put the unverified filter between the digest rows and the builder, because a zero count would then skip a real digest. The audit read is the first node after `Digest Settings`, with the filter as its first output. `alwaysOutputData` on that read is there so an empty Audit Log still reaches the applications read.

## Checks

Local: settings, approval gate, and notifications suites all pass. I did not run the live approval tests. Tests 1 to 3 write real Audit Log rows, and test 2 sends a real email.

## What to inspect

Main workflow `NzjcKy4ZouLcH6Sx`, still inactive.

1. `Config` output includes `REQUIRE_VERIFIED_REVIEWER: false`.
2. `Filter Unlogged Approvals` output: `decision_source`, `detail`, `notes`. Upstream on a miss is `Read Audit Log` plus `Filter Approval Decisions`.
3. `Append Approval Rows` is the audit write. `Notifications Live?` is `send_allowed`. `Build Applicant Email` should look the same as before.
4. `Update Application Row` must still say Pending Review.

Digest `zPS4EmUK5HU98MhE`, still inactive. Execute from `Daily 08:00 Digest`.

1. `Read Audit Log for Digest` output.
2. `Filter Unverified Reviewer Rows` item count.
3. `Build Digest Email`: `unverified_count` and whether `html_body` contains the unrecognized-reviewer sentence.

Use new non-sample application ids. Do not reuse `ocr-fixture-001`, `9f58adc9-79fb-4903-b189-381a9492a7e6`, Jane Doe, or `6a2216be-a340-48d0-9fab-a7eac71972df`. Set `NOTIFICATIONS_LIVE` FALSE for the known-reviewer run and the blank-reviewer run. Set it TRUE only for the one unverified live send, then put it back. Both schedules stay off until you say otherwise.
