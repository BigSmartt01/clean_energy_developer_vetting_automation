# Pipeline review: Phase 1.2 PDF text-layer extraction

## Checks (2026-11-06, fifth run)

1. Spec scope: PDF text-layer extraction only. No OCR, risk, audit, approval, or notifications built. Hold.
2. Hard constraints: status Pending Review (human gate intact). Reasons written on eligibility and fetch notes. No silent drops: the missing PDF is now named in `fetchNotes`. Cheap checks before AI intact (50-char floor, skip-AI-on-all-fail). Hold.
3. Mailboxes and changelog: `grok.md` reports per-node inspection list (standing rule met). `.pipeline/changes.md` matches the workflow JSON. `docs/changelog.md` current through `77206bc`. Hold.
4. Test evidence: `.pipeline/test-results.md` records PARTIAL. Doc path green (12 kW, licensed, 0.9, Pass). PDF join open: `documentText` has one SOURCE block, spec item 3 requires both concatenated. Fail.

## Outstanding

- The genuine text-layer sample PDF still produces no item at Aggregate through the usercontent download leg. Root cause unknown: need the per-node item counts Grok listed in `grok.md` (Split output count, Download binary presence per item, Detect isPdf per item, Extract output, Normalize docOk per item, Aggregate docs count).

Verdict: NEEDS WORK

Rerun from Stage 2 (coder) with the PDF-leg trace. Stage 1 spec unchanged.
