# Pipeline spec: Phase 7 reviewer identity

Working copy of docs/phase7_reviewer_identity_spec.md (revised 2026-11-12). On conflict the docs file wins.

# Phase 7: Reviewer Identity Validation

Date: 2026-11-12 (revised after Claude Code review, gaps closed)
Author: Claude Desktop (junior architect)
Status: ready for build

## Why this phase

Every handoff since Phase 3 has carried the same unresolved line: `reviewed_by` is spoofable free text. With Phase 6 closed, this is the clearest remaining gap in a governance-first system, since it sits directly under the audit log's credibility. This phase adds no new automated decision-making. It strengthens the record of an existing human decision. Human-only status changes, written reasons, no silent drops: unchanged.

## Design

### 1. Validation in the approval gate

`Filter Unlogged Approvals` reads `REVIEWER_EMAILS` via `$('Config').first().json.REVIEWER_EMAILS` (Config already runs earlier in the same execution chain for every row that reaches the approval branch). Compare `reviewed_by` against the list, both sides trimmed and lowercased.

- Match: unchanged from today. `decision_source: "Human"`.
- No match, including blank: still log, never drop. `decision_source: "Human (unverified reviewer)"`.

Exact strings:

- Blank `reviewed_by`: `detail` = `status set to {status} by (reviewer not recorded) — unverified`. This keeps the exact existing phrase for the blank case (see the live Audit Log row from 2026-11-09) and appends the unverified marker rather than inventing new wording. `notes` = empty string.
- Non-blank mismatch: `detail` = `status set to {status} by '{reviewed_by}' — unverified (not in REVIEWER_EMAILS)`. `notes` = the raw typed value, unprefixed, exactly as entered.
- Match: unchanged, whatever `detail`/`notes` pattern the approval gate already produces today for a recognized reviewer.

### 2. Audit Log dropdown, already done

The `decision_source` column had a strict `ONE_OF_LIST` validation of `AI`/`System`/`Human`. I updated it directly (`F2:F1007` on the live tracker) to add `Human (unverified reviewer)` as a fourth allowed value. No sheet step needed from you for this; it's done and confirmed live.

### 3. Settings

`REQUIRE_VERIFIED_REVIEWER`, boolean, default FALSE, already added to the Settings tab (row 16) and should be folded into the main workflow's `Config` node the same way the other booleans are (`toBool`, default FALSE if absent). This phase does not read or act on this flag anywhere, it exists only as the plumbing for a later, separate enforcement decision. Digest Settings (the separate digest workflow's own settings fold) does not need this key.

Update `scripts/settings.js`, `scripts/approvalGate.js`, and their check suites to match: `approvalGate.js` gets the whitelist-comparison logic and the exact strings above, with new test cases for match, blank, and mismatch.

### 4. Digest count, resolved: option A

Going with your recommendation. The digest's existing fold (`Filter Digest Rows`) only reads current `Applications` rows with `status === 'Pending Review'`, which a decided (Approved/Rejected) row is not, so it structurally cannot surface this. The Audit Log is the right system of record to read instead, since that's exactly what this phase is hardening.

Add to the digest workflow (`ffTWNQYrR3USshti`):

- New node `Read Audit Log for Digest` (Google Sheets, same spreadsheet, `Audit Log` tab), placed in parallel with `Read Applications for Digest`, reading right after `Digest Settings`.
- New Code node `Filter Unverified Reviewer Rows`: keep rows where `stage === 'approval'`, `decision_source === 'Human (unverified reviewer)'`, and `timestamp` falls within the trailing 24 hours of the digest's own run time (`$now.minus({hours: 24})` to `$now`). This is a trailing window, not "since last digest run", since nothing currently tracks a last-run timestamp; 24 hours matches the daily cadence closely enough and keeps the logic simple.
- `Build Digest Email` reads the count via `$('Filter Unverified Reviewer Rows').all().length`, same pattern it already uses for `$('Filter Digest Rows').all()`. Add one line to the email body only when the count is nonzero, e.g. `{{count}} approval decision{{s}} in the last 24 hours came from an unrecognized reviewer and should be double-checked.` No line at all when the count is zero, not a "0 unverified" line.
- Update `scripts/notifications.js` with the new helper (count/format the line) and extend its check suite with a nonzero case and a zero case.

### 5. Applicant notification

`Build Applicant Email` ignores all of this. No copy change, no gating change. This phase is about the audit record, not about gating or altering communication.

### 6. Test plan, with sandboxing

The approval branch ignores `is_sample` and `TEST_MODE` by design, so these tests write real Audit Log rows and one of them sends a real email. Sandbox accordingly, on dedicated test application IDs created for this phase (not `ocr-fixture-001`, which Phase 6 already uses):

1. Known reviewer, `NOTIFICATIONS_LIVE` set FALSE for this run: set `reviewed_by` to one of the two `REVIEWER_EMAILS` addresses, approve. Assert `decision_source: "Human"`, unchanged detail pattern, `send_allowed: false` on the applicant email builder, and confirm the audit row anyway (the audit log write doesn't depend on `NOTIFICATIONS_LIVE`).
2. Unverified reviewer, arbitrary string, `NOTIFICATIONS_LIVE` TRUE, the one live-send check in this test plan: approve a fresh test row. Assert `decision_source: "Human (unverified reviewer)"`, `notes` holds the raw string, `detail` matches the mismatch string above, and confirm the applicant still actually receives their decision email.
3. Blank reviewer, `NOTIFICATIONS_LIVE` FALSE: same as test 1's sandboxing, confirm the blank-case string and `send_allowed: false`.
4. Digest: with at least one `"Human (unverified reviewer)"` Audit Log row inside the trailing 24 hours, trigger the digest manually. Confirm the new line appears with the correct count. Re-run (or reason about a window with zero qualifying rows) and confirm the line is absent.

## Scope boundary, restated

Human-only status changes, written reasons for every decision, no silent drops, cheap checks before AI/OCR spend, build only what's scoped here. This phase changes none of those constraints. It adds one new read-only classification to an existing human decision, and one new read-only count to the digest. Nothing here lets the workflow set or override a human decision.
