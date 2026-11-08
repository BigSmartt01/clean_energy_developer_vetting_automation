# Pipeline spec: Phase 4 notifications

Working copy. Durable record: `docs/phase4_notifications.md`. On conflict the docs file wins.

## Scope

Two email flows, both HTML from maintained template files. Neither flow sets
status, approves, rejects, or auto-escalates anything.

1. Applicant decision email: fired off Filter Unlogged Approvals output, after
   Append Approval Rows succeeds. Same idempotent dedupe, no second source.
2. Reviewer digest: once-daily 08:00 trigger, separate branch. Pending Review
   rows that are Fail, Needs Review, or High risk. Zero rows means no send.

## Reason mapping (deterministic Code lookup, no AI)

1. review_note filled: used verbatim (HTML-escaped at fill time).
2. Otherwise: capacity-below-minimum and licensing-unlicensed sentences from
   eligibility_reason (both present: combined).
3. Approved with no note: eligibility-criteria-met default.
4. Anything else Rejected with no mapping: generic fallback, no raw internal
   phrasing or confidence scores leak.

Template: templates/applicant_decision_email.html. Approved: green banner,
"Application Approved". Rejected: measured amber, "Application Not Approved".
Filled: organization, project type, reference id, reason text (all escaped).

## Digest mapping

Row badges: High risk red, Needs Review amber, Fail amber. reason_summary is
eligibility_reason plus risk_reason appended when risk is High (internal
audience). Wrapped in templates/reviewer_digest_email.html, sent to
REVIEWER_EMAILS. Sent from the live run only when Build Digest Email emits an
item and the Digest Live? gate passes.

## Config additions

- REVIEWER_EMAILS (list, placeholder [bigsmartt@protonmail.com])
- APPLICANT_EMAIL_CC_REVIEWERS (boolean, default true)
- NOTIFICATIONS_LIVE (boolean, default false). False means build everything
  but short-circuit both IF gates so no Gmail node executes. Ayodele flips to
  true only after signing off the draft copy.

## Test plan

- Local: scripts/notifications.js reference logic plus
  scripts/notifications.check.mjs (16 assertions: reason priority, mapping,
  escaping, filter, badges, digest counts, null-on-empty, injection). Must
  print ALL PASS.
- Live: pinned branch tests on the 39-node workflow. Applicant chain:
  pinned decided row with reviewer note, assert green banner, verbatim
  reason, escaped org, CC set, Notifications Live? false output, Gmail not
  executed. Digest chain: pinned mixed rows, assert Fail and High kept,
  clean row dropped, badges and summary correct, Digest Live? false output,
  empty-digest case emits nothing.

## Status

Built live in n8n (workflow 906t7WmLpmNY2SuW, 39 nodes), tested green in
executions 208/211 plus local script, repo JSON re-synced. Review recorded
in `.pipeline/review.md`.
