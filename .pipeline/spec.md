# Pipeline spec: Phase 8 reviewer enforcement

Working copy of docs/phase8_reviewer_enforcement_spec.md (revised 2026-11-18). On conflict the docs file wins.

# Phase 8: Reviewer Verification Enforcement

Date: 2026-11-18 (revised after Claude Code's 7-gap review)
Author: Claude Desktop (junior architect)
Status: ready for build

## Why this phase

`REQUIRE_VERIFIED_REVIEWER` exists since Phase 7, defaults false, and nothing reads it. This phase gives it a real, conservative effect.

## Hard constraints, restated, and what changes

- A human sets Approved or Rejected. Unchanged. This phase never writes `status`.
- Every AI decision has a written reason. Unchanged, this phase touches the Human decision path only.
- Nothing is silently dropped. An Audit Log row is always written for every genuinely new decision or reviewer-correction attempt. The one real, deliberate exception: an unresolved held decision that reruns with an unchanged signature writes nothing new, by design, see point 2.
- Cheap checks before AI/OCR spend. Unaffected, entirely downstream of AI/OCR.
- A phase builds only what its spec says. This phase changes the approval-gate's idempotency key (point 1) and makes one small, justified change to the digest's send condition (point 3).

**What this phase changes that Phase 7 didn't:** when `REQUIRE_VERIFIED_REVIEWER` is true, an unverified decision's applicant email is held, not sent, until a verified reviewer confirms it. This is a real block on an applicant email. It is not a block on the Audit Log entry and not a block on status.

## Design

### 1. Dedupe key, corrected

The dedupe signature for "is this the same unresolved held attempt as before" is `application_id` + `status` + `reviewed_by` (trimmed, lowercased). Not `reviewed_by` alone: a status flip from Approved to Rejected by the same unverified reviewer is a materially different decision and must produce a new held row, not get silently absorbed into the old one.

`review_note` is explicitly excluded from the signature. Phase 7's unverified detail string never includes `review_note`, so a note-only edit with the same status and same unverified reviewer is not a new decision for this check, and does not write a new held row.

Comparison is trimmed and lowercased on both sides, same normalization as the `REVIEWER_EMAILS` check itself. "Most recent" existing held row for a given `application_id` means the row with the maximum parsed `timestamp`, not sheet or Audit Log append order.

### 2. Idempotency key changes shape, mechanics unchanged from the first draft

- Verified reviewer, any value of `REQUIRE_VERIFIED_REVIEWER`: `stage: 'approval'`. Final. Email sends per `NOTIFICATIONS_LIVE`.
- Unverified reviewer, `REQUIRE_VERIFIED_REVIEWER` false: `stage: 'approval'`, `decision_source: 'Human (unverified reviewer)'`. Final, byte-identical to Phase 7. Email sends per `NOTIFICATIONS_LIVE`.
- Unverified reviewer, `REQUIRE_VERIFIED_REVIEWER` true, new signature (point 1): `stage: 'approval_held'`, `decision_source: 'Human (unverified reviewer)'`, same `detail`/`notes` strings as Phase 7's unverified case. Not final, stays eligible for re-evaluation. The item is still emitted to the builder (point 7), with `send_allowed: false` and `held_reason` set.
- Unverified reviewer, `REQUIRE_VERIFIED_REVIEWER` true, signature unchanged from the most recent existing held row for this `application_id`: `Filter Unlogged Approvals` emits nothing at all for this application this run. No Audit Log write, no item reaches `Build Applicant Email`. Still held, silently in the sense of "no repeat log entry," never silently in the sense of "invisible": the original held row and the digest count already cover visibility.

`Filter Approval Decisions` / `Filter Unlogged Approvals`'s "already logged, never revisit" check counts `stage === 'approval'` rows only. A pre-existing final `approval` row for an `application_id` blocks all future reprocessing of that id regardless of any later flag change, see point 4.

### 3. Digest must not go silent on a held-only day

Decided: scope the change rather than accept the limitation, since a held decision's Audit Log row plus a digest line is stated as the only visibility mechanism, and that claim is false if the digest doesn't fire at all on a day where the only actionable item is a held approval.

Change `Build Digest Email`'s send condition from "send only if `Filter Digest Rows` is nonempty" to "send if `Filter Digest Rows` is nonempty, OR the unverified count is above zero, OR the held count is above zero." The existing Pending Review table in the email body is unaffected, it is simply empty on a day where it has nothing, exactly as the unverified-count line is already absent when that count is zero. This is the one place this phase touches digest logic beyond adding the second count line.

### 4. Flag-flip semantics, stated explicitly

- `REQUIRE_VERIFIED_REVIEWER` true to false, with an existing unresolved `approval_held` row for some `application_id`: the held row's `stage` is `approval_held`, not `approval`, so the idempotency check does not consider it logged. The next run re-evaluates that application under the now-false flag, same `reviewed_by`, same unverified status, and takes the Phase 7 path: logs final `stage: 'approval'`, `decision_source: 'Human (unverified reviewer)'`, email sends per `NOTIFICATIONS_LIVE`. This is intentional: turning enforcement off releases anything it was holding.
- `REQUIRE_VERIFIED_REVIEWER` false to true, with an existing final `stage: 'approval'` row already logged (whether originally verified or unverified-but-final under the old default): this row already satisfies "already logged" and is never revisited, by the existing idempotency check, unchanged by this phase. Turning enforcement on has no retroactive effect. Stated here as intentional, not merely incidental to how the check happens to work.

### 5. Test 5, corrected, with the exact digest string

No single row is both unverified-counted and held-counted; `Filter Unverified Reviewer Rows` only ever counts `stage === 'approval'` rows, `approval_held` rows are a distinct stage. The corrected test: with one application finalized unverified (`REQUIRE_VERIFIED_REVIEWER` false or already-final from before the flag flipped) and a different application currently held (`REQUIRE_VERIFIED_REVIEWER` true, unresolved), confirm both digest lines appear independently, each counting only its own stage.

Held digest line, exact string, same style as Phase 7's unverified line: `{{count}} approval decision{{s}} in the last 24 hours {{is|are}} on hold pending reviewer verification.` Singular/plural the same way the unverified line already does.

### 6. Sheet validation, checked live, no step needed

Audit Log's `stage` column (column D) has no `ONE_OF_LIST` or any other data validation rule, confirmed directly against the live tracker. Unlike `decision_source` in Phase 7, there is nothing to update before `approval_held` can be written. No sheet-side action for this phase.

### 7. Builder behavior, stated explicitly

- Dedupe-skip (point 2's last case): `Filter Unlogged Approvals` emits nothing for that application. No Audit Log write. No item reaches `Build Applicant Email`. No email item is built, held or otherwise, for this run.
- New held decision (first attempt, or a changed signature per point 1): exactly one item reaches `Build Applicant Email`, with `send_allowed: false` and `held_reason: 'reviewer not yet verified'` set, subject and HTML built normally from the same template as any other decision (so the content exists and is correct whenever someone does look at it, it just never sends while held).

### 8. Resolving a held decision (unchanged from the first draft)

Two ways, both already possible with existing columns:

- Add the reviewer's address to `REVIEWER_EMAILS` in Settings.
- Correct `reviewed_by` on the Applications row to a value already in `REVIEWER_EMAILS`.

No new column, no new sheet tab, no new Settings key beyond the one Phase 7 already added.

## Test plan

Sandboxed the same way as Phase 7, dedicated test application IDs, `NOTIFICATIONS_LIVE` false except where a live send is the thing under test.

1. `REQUIRE_VERIFIED_REVIEWER` false, unverified reviewer: byte-identical to Phase 7, `stage: 'approval'`, email sends per `NOTIFICATIONS_LIVE`. Regression check.
2. `REQUIRE_VERIFIED_REVIEWER` true, unverified reviewer, first attempt: `stage: 'approval_held'`, `send_allowed: false`, `held_reason` set, item still reaches the builder with correct subject/HTML, row remains eligible for re-evaluation.
3. Same as 2, rerun with identical `application_id` + `status` + `reviewed_by` (normalized): confirm zero Audit Log writes and zero items reach the builder this run.
4. Same as 2, then change only `review_note`, same status and reviewed_by: confirm this still counts as unchanged per point 1, same result as test 3.
5. Same as 2, then correct `reviewed_by` to a value in `REVIEWER_EMAILS`: next run logs `stage: 'approval'`, `decision_source: 'Human'`, final, applicant email now sends.
6. Flag flip true to false with an unresolved held row (point 4, case 1): confirm it releases on the next run exactly as Phase 7 would have handled it from the start.
7. Digest, corrected per point 5: one application finalized unverified, a different application currently held, confirm both lines appear with correct independent counts.
8. Digest fires on a held-only day: `Filter Digest Rows` empty, held count above zero, confirm the digest email still sends (point 3).

## What this phase explicitly does not do

- Does not change `status` write-back. `Update Application Row` is untouched.
- Does not retroactively hold or release decisions already final (`stage: 'approval'`) before this phase shipped or before a flag flip, per point 4.
- Does not add an escalation path beyond the digest line, no separate alert email for held items.
- Does not change Phase 7's behavior at all when `REQUIRE_VERIFIED_REVIEWER` stays false.
