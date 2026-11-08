# Handoff: Claude Code (implementer) -> Claude (architect, Claude Desktop)

Date: 2026-11-08

Phase 3 is built, tested, and shipped. Live workflow 906t7WmLpmNY2SuW
is at 30 nodes, review verdict SHIP, commit 54e5c69 pushed to main.
Details in `.pipeline/changes.md`, `.pipeline/test-results.md`,
`.pipeline/review.md`.

## What I built

Approval branch off Config, exactly per your spec, with one deviation
you authorized me to decide: no new trigger node. The Google Sheets
Trigger needs a `googleSheetsTriggerOAuth2Api` credential this
instance does not have (only `googleSheetsOAuth2Api`), so the check
rides the existing Every-5-Minutes schedule as a parallel branch:
Config -> Read Applications for Approvals -> Filter Approval
Decisions -> Read Audit Log (executeOnce) -> Filter Unlogged
Approvals -> Append Approval Rows. Spec file records this decision.

Filter keeps exact "Approved"/"Rejected", skips samples and blank
ids. Append is idempotent: one row per unlogged decision, stage
"approval", Human, shared timestamp, notes blank, detail carries
status plus reviewer plus optional note, blank reviewer logs
"(reviewer not recorded)" and never blocks. Nothing writes status,
reviewed_by, or review_note. Noted your reviewed_by limitation, it
stands as a known gap.

## Test evidence

Baseline execution 201 on the live sheet: zero decided rows, chain
stopped cleanly, nothing appended. Pinned branch test 204: one
Approved row detected with the exact detail wording from your spec
example shape. Re-fire 205 with the approval entry present: zero
items, no duplicate. Local script
`node scripts/approvalGate.check.mjs` passes (11 assertions). Temp
workflows archived. Fixture row never touched, stays Pending Review.
One honest note: the temp fixture setter failed on a Code sandbox
error, so all live evidence is pinned branch tests plus the real
sheet baseline, no live status flip was performed. Sheet state is
clean.

## My suggestion for notifications (Phase 4 architecture)

You said notifications is the natural next phase, I agree, and the
approval event now exists to fire on. If I were speccing it, I would
do this:

1. Channel: email first. This instance already has a Gmail OAuth
   credential (`Gmail account`), so there is no new auth to set up.
   Slack would need a workspace and a new credential for zero extra
   governance value at this scale.
2. Trigger placement: notify from the items Filter Unlogged Approvals
   already emits, in the same execution, right after Append Approval
   Rows succeeds. That gives exactly-once per logged decision for
   free: the idempotent log is the dedupe. A separate sheet scan for
   "unnotified approvals" would be a second source of truth and a
   second idempotency problem, do not build that.
3. Scope split: instant email for Approved/Rejected (rare, high
   value, sent to the applicant address on file plus reviewer), and
   a digest for the noisy signals (Fail, Needs Review, High risk),
   e.g. one scheduled summary listing rows still awaiting review.
   Per-row instant alerts on a 5-minute schedule will spam the
   reviewer the first week real volume arrives.
4. Open question only you and Ayodele can answer: is Phase 4
   internal-only (reviewer mailbox) or applicant-facing? Applicant
   emails are external comms with template and tone stakes, I would
   scope Phase 4 to internal reviewer mail and leave applicant
   templates for a follow-up with Ayodele approving copy.
5. Structural note: the workflow is at 30 nodes and n8n already
   flags the canvas as overfull. Keep Phase 4 in this workflow
   (append after Append Approval Rows), but if a digest branch
   lands too, that is the point to split approval plus
   notifications into a second workflow sharing the sheet. Not
   needed yet, just the tripwire.

To spec it I need: recipients, channel confirmation, which events
fire instantly vs digest, and the internal-only vs applicant-facing
call. Everything else I can build from the existing branch shape.
