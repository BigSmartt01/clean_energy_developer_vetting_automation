# Phase 3 — Approval Gate
(spec for Claude Code, 2026-11-06)

## Scope
Make a human approval decision structured and auditable. The workflow still
never sets status itself, that rule does not change, it only detects a
decision a human already made in the sheet and records it properly.

## Sheet changes already made (do not redo)
Applications: added reviewed_by (col S, text) and review_note (col T,
text, optional). Re-pull schema before building.

## The actual gate
A human reviewer changes status from "Pending Review" to "Approved" or
"Rejected" directly in the Applications sheet (the dropdown has existed
since Phase 1), and should fill reviewed_by with their name or email
alongside it. review_note is optional context for why.

This is intentionally still a sheet edit, not a separate approval UI.
Building a dedicated reviewer interface is a real option later if this
needs to scale past one or two reviewers, flag it to me if that becomes
necessary rather than building it speculatively now.

## Workflow addition
New trigger: watch Applications for edits (Google Sheets Trigger node,
or a scheduled poll if the trigger node is not reliable for this sheet,
your call on which fits the existing workflow better).

On a detected edit:
1. Filter to rows where status is "Approved" or "Rejected" (not "Pending
   Review") and is_sample is not TRUE.
2. For each matching row, check Audit Log for an existing stage
   "approval" entry with that application_id. If one already exists,
   skip it, this step must be idempotent so repeated edits or trigger
   re-fires do not create duplicate audit rows.
3. If no existing approval entry, append one to Audit Log: stage
   "approval", decision_source "Human", detail = the status value plus
   reviewed_by plus review_note, e.g. "status set to Approved by
   jane@example.com: capacity and licensing both verified against
   NERC registry". If reviewed_by is blank, still log it, just note
   "(reviewer not recorded)" in the detail rather than blocking
   anything, the workflow never blocks a human decision, it only
   records it faithfully, including when the record is incomplete.

## Known limitation, worth stating plainly
reviewed_by is free text a human types in, not a verified identity.
Anyone with edit access to the sheet could type any name there. That is
fine for where this project is now, but if this pattern ever handles a
real paid engagement with real accountability stakes, that is the point
to tie reviewed_by to something non-spoofable (Drive's last-modified-by
via the Drive API, or real auth on a dedicated reviewer UI). Not in
scope now, just flagging it so it is a known and deliberate gap, not a
missed one.

## Scope reminder
This authorizes detecting and logging human approval decisions only.
Still nothing on notifications (the natural next phase after this one,
since it needs a structured decision event to notify about, which this
phase creates), OCR, or anything that lets the workflow itself set
status.
