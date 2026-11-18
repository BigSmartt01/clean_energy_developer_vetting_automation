# Pipeline changes: Phase 8 reviewer enforcement

## What changed

Built `docs/phase8_reviewer_enforcement_spec.md` (revised 2026-11-18, all 7 gaps closed). No status writes. `REQUIRE_VERIFIED_REVIEWER` is now read in one place only: `Filter Unlogged Approvals`.

1. `scripts/approvalGate.js`: new `isEnforced`, `heldSignature`, `latestHeldSignature` helpers. `buildApprovalRows` takes a fifth param `requireVerifiedReviewer` (omitted behaves like false, Phase 7 byte-identical). Verified or flag off: `stage: 'approval'`, final. Unverified with flag on and a new application_id + status + normalized reviewed_by signature: `stage: 'approval_held'`, not final, never counted by `loggedApprovalIds`. Unchanged held signature: emits nothing.
2. Main workflow JSON: `Filter Unlogged Approvals` node mirrors the reference logic, reading the flag from `$('Config')`; `Build Applicant Email` forces `send_allowed: false` plus `held_reason: 'reviewer not yet verified'` when the triggering item's stage is `approval_held`. `Append Approval Rows` untouched, `stage` flows through the existing column mapping.
3. `scripts/notifications.js` plus template: new `heldReviewerLine`, `heldReviewerHtml`, `filterHeldReviewerRows`, `applyApplicantHold`, `HELD_REASON`. `buildDigestEmail` takes a seventh param `heldCount`, sends when rows or either count is above zero, fills the new `{{HELD_LINE}}` token added to `templates/reviewer_digest_email.html`.
4. Digest workflow JSON: new `Filter Held Reviewer Rows` node fanned out from `Read Audit Log for Digest`; `Build Digest Email` counts it, adds the exact spec line, and sends on held-only days per point 3.
5. Check suites extended: approvalGate (10 new: hold, dedupe, status flip, note-only, verified-under-enforcement, flag-off release, max-timestamp, blank hold, plus the no-longer-logged check), notifications (11 new: held line singular/plural/html, held filter, both-lines, held-only send, release on empty, hold helper). One Phase 7 assertion superseded in writing (empty digest with a count now builds instead of returning null, per spec point 3).

## Where it lives

- Repo: `workflows/Clean Energy Developer Vetting.json` (38 nodes, only the two approval nodes changed, connections untouched), `workflows/Clean Energy Developer Vetting - Digest.json` (11 nodes, builder plus new node and fan-out), `scripts/approvalGate.js`, `scripts/notifications.js`, `templates/reviewer_digest_email.html`, both check suites.
- Node-code syntax verified by extracting every Code node `jsCode` and running `node --check` inside an async wrapper. Reference suites: approvalGate ALL PASS, notifications ALL PASS (35 assertions), settings ALL PASS.

## Wiring assumption

`Filter Held Reviewer Rows` runs in the same fan-out as the unverified filter, off `Read Audit Log for Digest`, so `Build Digest Email` still has one input (from `Filter Digest Rows`) and never runs twice. `Build Applicant Email` keys the hold off the emitted item's own `stage`, not off a Config re-read, so a dedupe-skip emits nothing and no email item is built.

## Checks

`node scripts/approvalGate.check.mjs`, `node scripts/notifications.check.mjs`, `node scripts/settings.check.mjs` all pass. Live approval runs were not executed. Phase 8 tests write real Audit Log rows including `approval_held` rows, and resolution test 5 sends a real applicant email.

## What Ayodele does next

Do not re-import either JSON over the live workflows. A re-import drops the credential ids on this instance, including the OCR header credential.

The live instance currently has only the main workflow; the digest JSON is not loaded there. Live verification below assumes the digest is rebuilt on the instance first (separate task, not this phase).

Leave both workflows inactive. Use Execute on dedicated non-sample application IDs. Do not reuse `ocr-fixture-001` or its successors.

1. Flag FALSE, unverified reviewer: approve a fresh test row. Expect `stage: 'approval'`, Phase 7 unverified strings, email sends per `NOTIFICATIONS_LIVE`. Regression check.
2. Flag TRUE, unverified reviewer, first attempt: expect `stage: 'approval_held'`, `send_allowed: false`, `held_reason` set, subject and HTML built normally. Rerun the gate branch and confirm the row is still picked up (eligible for re-evaluation).
3. Same as 2, rerun unchanged: expect zero new Audit Log rows and zero items reaching the builder.
4. Same as 2, change only `review_note`: expect the same as 3, no new row.
5. Same as 2, correct `reviewed_by` to a `REVIEWER_EMAILS` value: expect `stage: 'approval'`, `decision_source: 'Human'`, final, and the applicant email now sends per `NOTIFICATIONS_LIVE`.
6. Flag TRUE to FALSE with an unresolved held row: next run logs final `stage: 'approval'` per Phase 7 rules.
7. Digest: one application finalized unverified plus a different one currently held. Confirm both lines appear with independent counts and exact spec wording.
8. Digest on a held-only day (`Filter Digest Rows` empty, held count above zero): confirm the digest still sends.

Inspect `Update Application Row` only to confirm it still writes `Pending Review`. The workflow must not set Approved or Rejected.
