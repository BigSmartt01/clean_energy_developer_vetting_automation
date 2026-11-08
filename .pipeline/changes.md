# Pipeline changes: Phase 4 notifications

## What changed (this turn)

Two email flows on the live workflow, both gated by NOTIFICATIONS_LIVE=false
until Ayodele signs off the draft copy. The workflow still never sets status.

1. Config gains REVIEWER_EMAILS (list, placeholder [bigsmartt@protonmail.com]),
   APPLICANT_EMAIL_CC_REVIEWERS (true), NOTIFICATIONS_LIVE (false).
2. Filter Unlogged Approvals now passes full decision context downstream
   (developer_email, organization, project_type, status, reviewer, note,
   eligibility_reason). Approval Audit Log shape unchanged.
3. Applicant chain off Append Approval Rows: Build Applicant Email ->
   Notifications Live? (IF on send_allowed) -> Send Applicant Email (Gmail,
   credential "Gmail account"). Reason: reviewer note verbatim, else the
   deterministic capacity/licensing mapping, else the approved default or
   generic fallback. CC goes to REVIEWER_EMAILS when the toggle is on.
   send_allowed is false unless NOTIFICATIONS_LIVE is true and a recipient
   exists, so the Gmail node never executes pre-approval.
4. Digest chain off a new Daily 08:00 Digest schedule trigger: Read
   Applications for Digest -> Filter Digest Rows (Pending Review, not sample,
   Fail/Needs Review/High risk) -> Build Digest Email (executeOnce, emits one
   item or zero) -> Digest Live? -> Send Digest Email (Gmail, same
   credential). Empty digest emits zero items, no email is sent.
5. Templates moved to templates/ per spec paths (identical copies of the
   architect originals in docs/). Node jsCode mirrors the templates inline
   because n8n cannot read repo files at runtime; scripts/notifications.js
   is the tested reference, re-sync nodes when templates change.
6. Groups: Approval Gate gains the three applicant nodes, new Digest group
   for the five digest nodes. Daily trigger stays ungrouped per n8n rule.

## Test evidence (executions 208/211, manual, success, 2026-11-08)

- Local: node scripts/notifications.check.mjs, 16 assertions ALL PASS.
- Execution 208 (applicant): pinned Approved row with reviewer note.
  Build Applicant Email produced green banner, verbatim reason, escaped org
  (Test &lt;Org&gt; &amp; Sons), CC bigsmartt@protonmail.com, send_allowed
  false. Notifications Live? routed to the false output. Gmail not executed.
- Execution 211 (digest): pinned Fail + High + clean rows. Filter kept the
  Fail and High rows, dropped the clean row. Build produced a 2-row digest
  with amber Fail and red High risk badges, risk_reason appended on the High
  row, correct sheet link. Digest Live? routed false. Gmail not executed.
- Note: execution 206 fired the live main path (re-processed the fixture,
  one AI call, audit rows written, today's Phase 2 pattern). No notification
  path executed in any live run; NOTIFICATIONS_LIVE stayed false throughout.

## Files touched

- Live n8n workflow 906t7WmLpmNY2SuW (39 nodes)
- workflows/Clean Energy Developer Vetting.json (re-synced from live, 39 nodes)
- templates/applicant_decision_email.html (new, per spec path)
- templates/reviewer_digest_email.html (new, per spec path)
- templates/reviewer_digest_row.html (new, per spec path)
- scripts/notifications.js (reference logic, tested)
- scripts/notifications.check.mjs (local simulation, PASS)
- docs/changelog.md
- .pipeline/spec.md, changes.md, test-results.md, review.md
- grok.md (implementer status)

## Config

MIN_CAPACITY_KW 5, review threshold 0.6, high floor 0.75, mismatch bands
20/50, TEST_MODE true for the fixture. New: REVIEWER_EMAILS placeholder,
APPLICANT_EMAIL_CC_REVIEWERS true, NOTIFICATIONS_LIVE false. Still no OCR.
Still nothing that lets the workflow set status.
