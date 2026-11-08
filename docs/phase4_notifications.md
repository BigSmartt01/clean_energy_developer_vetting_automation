# Phase 4 — Notifications
(spec for Claude Code, 2026-11-08, answers Ayodele's scope decisions)

## Scope decided
Two email flows, both HTML, both built from maintained template files
(in templates/), not inline strings buried in node parameters:

1. Applicant-facing: sent the moment a human sets Approved or Rejected.
   This is the core of this phase, applicants get their outcome and
   the reason, the way a loan decision letter would read, not silence.
2. Internal reviewer digest: a once-daily summary of applications that
   need a human's attention (eligibility Fail/Needs Review, or risk_level
   High), so reviewers know what is waiting without staring at the sheet.

Neither flow lets the workflow set status, approve, or reject anything.
Email is purely a notification layer on decisions/states that already
exist.

## Recipients (brainstormed, Ayodele's call on actual addresses)
Rather than one hardcoded address, add to Config:
- REVIEWER_EMAILS: a list, not a single string. Placeholder value
  [bigsmartt@protonmail.com] until real programme-manager or
  onboarding-lead addresses are known. Built as a list from day one
  specifically so accountability can spread across multiple people
  later (programme manager, a compliance reviewer, etc.) without a
  workflow change, just a Config edit.
- Everyone in REVIEWER_EMAILS gets the same daily digest for now. Splitting
  by role (e.g., only compliance sees High-risk rows, only the programme
  manager sees the full digest) is a real option once there is an actual
  team to split across. Don't build that routing now on a placeholder
  address, there is nothing to route yet. Flag it to me if/when real
  reviewer roles exist and this becomes worth doing.
- Applicant email recipient is simply that row's developer_email,
  always. CC REVIEWER_EMAILS on every applicant decision email too
  (APPLICANT_EMAIL_CC_REVIEWERS: true in Config, toggle-able), so
  reviewers see every outcome as it goes out, not just the flagged ones.
  Good governance habit: decisions are visible, not just logged.

## Applicant-facing email logic
Trigger: same place Claude Code already proposed, off Filter Unlogged
Approvals' output, right after Append Approval Rows succeeds. Same
idempotent dedupe, no second source of truth.

Reason shown to the applicant, in priority order:
1. If review_note is filled in (a human reviewer wrote something), use
   it verbatim as the reason. A human's own words take priority over
   the system's.
2. Otherwise, humanize eligibility_reason. Do not show the applicant
   raw internal phrasing like "capacity 3kW below 5kW minimum" or
   confidence scores, they are not meaningful to them and expose
   internal thresholds unnecessarily. The eligibility rule engine only
   has two Fail conditions, so this mapping is small and complete:
   - capacity below minimum -> "The stated project capacity did not
     meet our minimum capacity requirement for this program."
   - licensing unlicensed -> "We were unable to confirm an active
     license or permit for this project."
   - both present -> combine both sentences.
   - Approved, no review_note -> "Your submission met our eligibility
     criteria for project capacity and licensing."
   Build this as a small lookup/Code node, not an AI call, these
   mappings are fixed and deterministic.

Template: templates/applicant_decision_email.html (attached, draft
copy, see note below). Banner color and heading depend on status:
Approved -> green banner, "Application Approved". Rejected -> a
measured red/amber, not alarming, "Application Not Approved" rather
than a harsher phrase. Fill {{ORGANIZATION}}, {{PROJECT_TYPE}},
{{APPLICATION_ID}}, {{REASON_TEXT}} from the row.

## Reviewer digest logic
New Schedule Trigger, once daily (e.g., 08:00), separate from the
existing 5-minute pipeline trigger, a digest running every 5 minutes
would be noise, not a digest.

On fire: read Applications, filter to status = "Pending Review" AND
is_sample is not TRUE AND (eligibility_result in [Fail, Needs Review]
OR risk_level = High). If zero rows match, send nothing, an empty
digest is worse than no email. If one or more match, build one email:
one row block per application (templates/reviewer_digest_row.html,
repeated and concatenated into {{ROW_BLOCKS}}), wrapped in
templates/reviewer_digest_email.html, sent to REVIEWER_EMAILS.

Row block badge/accent color: High risk -> red accent, Needs Review ->
amber, Fail -> amber. reason_summary pulls eligibility_reason and, if
risk_level is High, appends the risk_reason too, this is the one place
raw internal reasoning is appropriate, the audience is the reviewer.

## Templates (attached, drafts, not final copy)
- templates/applicant_decision_email.html
- templates/reviewer_digest_email.html
- templates/reviewer_digest_row.html
All three are plain HTML with inline CSS (email clients need inline
styles, external stylesheets get stripped), table-based layout for
client compatibility, {{TOKEN}} placeholders a Code node fills before
the Gmail node sends. Keep them as standalone files Claude Code reads
and fills, not strings pasted into node parameters, so they stay
editable without touching workflow logic.

## Before this goes live
These are draft templates and draft applicant-facing copy, not
approved final wording. Applicant-facing email carries real tone and
brand stakes, a rejection letter people actually read and feel.
Ayodele reviews and signs off on the banner headings, intro lines, and
the humanized reason mapping above before this sends a single real
email to a real applicant. Test with fixture rows (is_sample TRUE)
freely, just don't let a real send happen pre-approval.

## Config additions
- REVIEWER_EMAILS (list, placeholder [bigsmartt@protonmail.com])
- APPLICANT_EMAIL_CC_REVIEWERS (boolean, default true)
- DIGEST_HOUR or equivalent schedule setting for the new trigger

## Scope reminder
This authorizes the two email flows above, built from the attached
templates. Still nothing that lets the workflow set status, approve,
reject, or auto-escalate anything. OCR stays conditional and unrelated
to this phase.
