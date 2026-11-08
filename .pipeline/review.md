# Pipeline review: Phase 3 approval gate

## Checks (2026-11-08, executions 201/204/205, local script PASS)

1. Spec scope: detect human Approved/Rejected decisions and log them.
   No status writes anywhere new; Update Application Row untouched,
   status still hardcoded Pending Review on the main path. Hold.
2. Trigger decision: no Sheets Trigger node (instance lacks the
   trigger-OAuth credential), approval check rides the existing
   schedule as a parallel branch off Config. Spec authorized the call,
   `.pipeline/spec.md` records it. Hold.
3. Filter keeps exact "Approved"/"Rejected", skips samples and blank
   ids, ignores Pending Review and blanks. Live code matches; local
   checks plus execution 201 (zero decided) and 204 (one decided)
   confirm. Hold.
4. Idempotency: unlogged filter reads decisions explicitly and skips
   ids already carrying stage "approval". Execution 205 emitted 0
   items on re-fire. Hold.
5. Audit row shape: stage "approval", Human, shared timestamp, notes
   blank, detail = status plus reviewer plus optional note, blank
   reviewer logged not blocked. Execution 204 detail verbatim. Hold.
6. Hard constraints: human-only Approved/Rejected intact (no workflow
   node writes status, reviewer, or note), reasons written, nothing
   silently dropped, branch stops cleanly on zero items, TEST_MODE
   only affects the main path. Hold.
7. Mailboxes and changelog: `.pipeline/changes.md` matches live
   workflow (30 nodes, branch edges, TEST_MODE note).
   `docs/changelog.md` has the Phase 3 entry. Hold.
8. Test evidence: `.pipeline/test-results.md` ends TESTS PASS with
   executions 201/204/205 plus local script. Temp workflows archived.
   Hold.

Verdict: SHIP
