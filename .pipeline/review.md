# Pipeline review: Phase 5 workflow split plus centralized settings

## Checks (2026-11-08, executions 228/229/230, local suites PASS)

1. Split matches the spec and the stated reason: digest chain lives in ffTWNQYrR3USshti (8 nodes), applicant chain stays in the main workflow sharing the approval dedupe. No duplicated dedupe logic. Hold.
2. Settings single source of truth: both workflows read the live Settings tab and fold to the same flat shape; the Config/Digest Settings mirror is gone; reference logic plus 13 checks in scripts/settings.js; live tab verified row by row. Hold.
3. Out-of-scope edit caught and reverted: the approvalGate.js id-key change broke 2 Phase 3 checks and diverged from the live node; reverted, suite green, live node untouched. Hold.
4. No logic drift: eligibility, risk, approval, and notification node code is byte-identical to the Phase 3/4 builds (digest builder/filter copied verbatim, applicant builder reads $('Config') as before). Zero-item digest still sends nothing. Hold.
5. Hard constraints: no status writes, deterministic logic only, TEST_MODE false confirmed by Ayodele before go-live. Hold.
6. Docs and sync: changelog entry, `.pipeline/` handoffs, both repo JSONs re-synced (main 34 nodes with zero digest refs, digest 8 nodes with trigger precision and Gmail fields verified), architect handoff carries the improvements.md answers and the Phase 6 question. Hold.

Verdict: SHIP
