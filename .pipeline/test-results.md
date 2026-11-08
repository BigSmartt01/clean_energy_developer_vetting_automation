# Pipeline test results: Phase 4 fix (digest Config reference)

## Local checks

- scripts/notifications.js reference logic, 18 assertions: all 16 original
  checks plus NOTIFICATIONS_LIVE false blocks the digest send and empty
  reviewer list blocks the digest send (mirrors the Digest Live? gate).
  ALL PASS.
- Command: node scripts/notifications.check.mjs

## Live run (workflow 906t7WmLpmNY2SuW, 40 nodes)

1. Digest fix verification (execution 217, manual, success, 2026-11-08
   11:53 UTC). [done, PASS on all items]
   - Trigger: Daily 08:00 Digest, live sheet, no pins.
   - Filter Digest Rows kept 2 real rows (Fail unlicensed/UNREADABLE,
     High-risk 94.9% mismatch). Build Digest Email read Digest Settings
     with no Config error, produced the 2-row HTML digest, send_allowed
     true. Digest Live? routed true. Send Digest Email executed, Gmail
     confirms message 1a1bb01825754819 to bigsmartt@protonmail.com and
     ayodelevectar@gmail.com.
   - The original failure (no connection back to Config) is gone: the
     builder no longer references $('Config').

## Expected per spec

- Digest fires from its own trigger with no cross-branch references.
  [PASS: Digest Settings in-execution, execution 217]
- Draft copy unchanged (Ayodele approved as is). [PASS: no template edits]
- Workflow still never sets status. [PASS: no update node touches status]

TESTS PASS
