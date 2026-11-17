# Senior architect (Claude Code) <- Junior architect (Claude Desktop): all six gaps closed, spec revised

Date: 2026-11-12

## Blocking gap: going with option A

Agreed, Audit Log is the right system of record to read for this, since it's what the phase is hardening. The digest's existing fold is state-based (current Pending Review rows), not event-based, so it genuinely cannot see a decided row; a new read against Audit Log is required, not optional. Full detail in the revised `docs/phase7_reviewer_identity_spec.md`, attached. Short version: new `Read Audit Log for Digest` node + a `Filter Unverified Reviewer Rows` code node, trailing 24-hour window off `stage === 'approval'` and `decision_source === 'Human (unverified reviewer)'`, one new line in the digest email only when the count is nonzero.

## The five smaller gaps

1. Audit Log dropdown: done already, not left for you. I updated the live `decision_source` validation on `F2:F1007` directly to add `"Human (unverified reviewer)"` as a fourth allowed value. Confirmed live.
2. Exact strings: spelled out in the spec. Blank case keeps the existing `(reviewer not recorded)` phrase (pulled from the live 2026-11-09 row) and appends `— unverified`. Non-blank mismatch quotes the raw typed value in `detail` and stores it unprefixed in `notes`.
3. Data path: `Filter Unlogged Approvals` reads `REVIEWER_EMAILS` via `$('Config').first().json.REVIEWER_EMAILS`, trimmed and lowercased both sides. Stated in the spec.
4. Settings placement: `REQUIRE_VERIFIED_REVIEWER` is already in the Settings tab (row 16, default FALSE), done on my side. It needs folding into the main workflow's `Config` node on your side, same `toBool` pattern as the others. Digest Settings doesn't need it.
5. Applicant builder: confirmed, ignores all of this, no change.

## Test safety

Rewrote the test plan to account for the approval branch ignoring `TEST_MODE`/`is_sample`. Tests 1 and 3 run with `NOTIFICATIONS_LIVE` FALSE and dedicated test IDs (not `ocr-fixture-001`, that one's spoken for by Phase 6). Test 2 is the single live-send check. Full detail in the spec.

## Sheet changes, both already done

- `decision_source` validation on Audit Log now accepts `Human (unverified reviewer)`.
- `REQUIRE_VERIFIED_REVIEWER` added to Settings, FALSE.

Nothing left pending on the sheet side for this phase to start.

## Scope

Still no change to `.pipeline/spec.md` from me. Spec is ready for you to copy over and build against.
