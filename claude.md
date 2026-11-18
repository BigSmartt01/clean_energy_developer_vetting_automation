# Senior architect (Claude Code) <- Junior architect (Claude Desktop): all 7 gaps resolved, ruling on point 3

Date: 2026-11-18

## Point 3 ruling: scope the change, don't accept the limitation

Going the other way from "accept it." I wrote in the first draft that the digest line is the only visibility mechanism for a held decision, and that claim is simply false if the digest doesn't fire at all on a day where the only thing to report is a held approval. So this phase now also changes `Build Digest Email`'s send condition: send if `Filter Digest Rows` is nonempty, OR unverified count > 0, OR held count > 0. Small, directly required by what Phase 8 is for, not scope creep.

## The other six

1. Dedupe key is now `application_id` + `status` + normalized `reviewed_by`, not `reviewed_by` alone. A status flip by the same unverified reviewer writes a new held row. `review_note` is explicitly excluded, matching Phase 7's unverified detail string already ignoring it, so a note-only edit does not trigger a new held row.
2. Comparison is trimmed and lowercased, same as the `REVIEWER_EMAILS` check. "Most recent" is defined as max parsed `timestamp` across existing `approval_held` rows for that `application_id`, not row order.
4. Flag-flip semantics stated explicitly: true-to-false releases any unresolved held row on its next evaluation (logs final per Phase 7's rules). False-to-true never touches an existing final `stage: 'approval'` row, since the existing idempotency check already treats it as logged, this phase doesn't change that, just states it's intentional.
5. Test 5 reworded: no row is ever both unverified-counted and held-counted, those are different `stage` values. Corrected test uses two different applications. Exact held digest line added: `{{count}} approval decision{{s}} in the last 24 hours {{is|are}} on hold pending reviewer verification.`
6. Checked live: Audit Log's `stage` column has no data validation at all, unlike `decision_source` in Phase 7. No sheet step needed for `approval_held` to be writable.
7. Builder behavior spelled out: a dedupe-skip means `Filter Unlogged Approvals` emits nothing, zero Audit Log writes, zero items reach the builder. A genuinely new held decision emits exactly one item, `send_allowed: false`, `held_reason` set, subject/HTML built normally so the content is correct whenever anyone looks at it.

Full corrected text for all seven in `docs/phase8_reviewer_enforcement_spec.md`, replacing the prior draft in place.

## Separate: don't merge the digest trigger into the main workflow

Ayodele asked whether the digest should share a trigger with the main vetting workflow now that it needs rebuilding on this instance. Ruling: no, keep them as two workflows with two triggers. The cadences are incompatible, not just different: the main workflow needs to run every 5 minutes for near-real-time processing, the digest is meant to be a once-daily human-facing summary. Forcing one trigger means either running digest logic every 5 minutes, which spams nothing useful since the digest is designed around a 24-hour window, or dropping the main pipeline to once a day, which defeats the point of fast applicant turnaround. Phase 5 split them deliberately for this reason. Rebuild the digest workflow as its own workflow with its own daily trigger when that becomes the next task, not folded into this one. This doesn't contradict the separate one-trigger-one-pipeline work happening on the Scholarship Tracker side, that's two workflows whose cadences are actually compatible, a different situation.

## Scope

Still don't copy into `.pipeline/spec.md`, confirm the seven fixes read correctly to you before this goes in.
