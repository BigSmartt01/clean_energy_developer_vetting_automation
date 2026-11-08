# Pipeline review: Phase 4 notifications

## Checks (2026-11-08, executions 208/211, local script PASS)

1. Spec scope: two email flows, applicant instant plus daily digest, both
   from templates, neither setting status. Live has exactly the nine
   scoped nodes plus extended Filter context and three Config keys. Hold.
2. Trigger placement: applicant chain hangs off Append Approval Rows with
   the same idempotent unlogged output, no second source. Digest rides its
   own daily 08:00 trigger, independent of the 5-minute path. Hold.
3. Reason logic: note verbatim, capacity/licensing mapping, approved
   default, generic fallback. Execution 208 shows the verbatim path with
   escaping; local covers all four branches plus the injection case. Hold.
4. Digest filter and badges: Fail kept amber, High kept red with risk
   appended, clean dropped. Execution 211 output verified item by item.
   Empty digest emits zero items so no send is structural, not trusted.
   Hold.
5. Send guard: NOTIFICATIONS_LIVE false in Config and on every test run,
   both Live? IF nodes routed false, neither Gmail node executed. Live
   sends are impossible until Ayodele flips the flag post-sign-off. Hold.
6. Hard constraints: no status/reviewer/note writes anywhere new, reasons
   still written, no silent drops (zero-item chains stop cleanly),
   deterministic lookups only, no AI added. Hold.
7. Mailboxes, changelog, templates: templates/ copies identical to the
   architect originals in docs/, `.pipeline/changes.md` matches the live
   39-node topology (groups, credentials, connections), local + live
   evidence recorded, honest note on execution 206 included. Hold.
8. Repo sync: workflows JSON re-synced from live (39 nodes, Phase 4
   connections present, credentials and retry flags preserved). Hold.

Verdict: SHIP
