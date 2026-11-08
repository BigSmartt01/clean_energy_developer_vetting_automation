# Pipeline review: Phase 4 fix (digest Config reference)

## Checks (2026-11-08, execution 217, local script PASS)

1. Root cause correctly diagnosed: digest execution never runs Config, so
   $('Config') was unresolvable. Fix puts settings in-execution via Digest
   Settings. No cross-branch $('...') reference remains on the digest path.
   Hold.
2. Applicant branch correctly left alone: it runs under triggers that
   execute Config first, execution 208 already proved it, no new decisions
   fired it in 217. Hold.
3. Repaired normalized fields (Gmail resource/operation/emailType, trigger
   precision, executeOnce) restore the tested Phase 4 shape rather than
   changing behavior. Hold.
4. Draft copy untouched after Ayodele's as-is approval. No template or
   wording edits in this turn. Hold.
5. Hard constraints: no status writes, deterministic logic only, zero-item
   digest still sends nothing, live send went to the reviewer list only.
   Hold.
6. Docs and sync: changelog records the bug and fix honestly,
   `.pipeline/changes.md` matches the live 40-node topology, local 18/18
   plus live 217 recorded, repo JSON re-synced. Hold.

Verdict: SHIP
