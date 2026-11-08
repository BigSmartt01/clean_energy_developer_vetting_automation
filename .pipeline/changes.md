# Pipeline changes: Phase 4 fix (digest Config reference)

## What changed (this turn)

Ayodele's manual test of the daily digest failed at Build Digest Email:
"no connection back to the node Config". Root cause is a design miss from
the Phase 4 build: the digest chain runs on its own Daily 08:00 Digest
trigger, whose executions never run the Config node, so $('Config') inside
the builder has no data. The applicant branch never had this bug (it hangs
off the 5-minute trigger, which runs Config first; execution 208 proved it).

Fix, all live in n8n (workflow 906t7WmLpmNY2SuW, now 40 nodes):

1. New Digest Settings Code node directly after Daily 08:00 Digest, carrying
   REVIEWER_EMAILS, APPLICANT_EMAIL_CC_REVIEWERS, NOTIFICATIONS_LIVE, and
   SHEET_ID as a mirror of Config. Chain is now Daily 08:00 Digest ->
   Digest Settings -> Read Applications for Digest -> Filter Digest Rows ->
   Build Digest Email -> Digest Live? -> Send Digest Email.
2. Build Digest Email rebuilt around the same code reading
   $('Digest Settings') instead of $('Config'). executeOnce restored.
3. Repaired fields a canvas save had normalized back: both Gmail nodes
   (resource message, operation send, emailType html), Daily trigger
   precision (field days, triggerAtMinute 0).
4. scripts/notifications.js buildDigestEmail now takes a settings argument
   (reviewers, live flag, send_allowed); scripts/notifications.check.mjs
   covers the mirror with 18 assertions. Node jsCode re-synced.

## Test evidence (execution 217, manual, live sheet, success, 2026-11-08)

- Ayodele cleared the eligibility columns and re-appended, so two real rows
  qualified: a Fail row (Ocean Waves, unlicensed plus UNREADABLE) and the
  High-risk fixture row (94.9% capacity mismatch).
- Build Digest Email produced the 2-row digest with amber Fail and red High
  risk badges, risk_reason appended on the High row, correct sheet link,
  send_allowed true. Digest Live? routed true. Send Digest Email executed:
  Gmail message 1a1bb01825754819 to both reviewer addresses.
- No applicant email fired in this run (approval branch untouched, no new
  decisions on the sheet).

## Config

Live Config now carries REVIEWER_EMAILS with both addresses and
NOTIFICATIONS_LIVE true (Ayodele's go-live edit in n8n). Digest Settings
mirrors those values; keep the two in sync on future edits. Still nothing
that lets the workflow set status.

## Files touched

- Live n8n workflow 906t7WmLpmNY2SuW (40 nodes)
- workflows/Clean Energy Developer Vetting.json (re-synced from live)
- scripts/notifications.js, scripts/notifications.check.mjs
- docs/changelog.md
- .pipeline/changes.md, test-results.md, review.md
- grok.md
