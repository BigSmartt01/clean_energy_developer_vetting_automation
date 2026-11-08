# Pipeline changes: Phase 5 workflow split plus centralized settings

## What changed (this turn)

Phase 5 per `docs/phase5_structure.md`. Structural only: no eligibility, risk, approval, or notification logic changes, nothing on OCR.

1. New second workflow `Clean Energy Developer Vetting - Digest` (ffTWNQYrR3USshti, 8 nodes): Daily 08:00 Digest -> Read Settings -> Digest Settings -> Read Applications for Digest -> Filter Digest Rows -> Build Digest Email -> Digest Live? -> Send Digest Email. Digest Settings folds the tracker Settings tab (key/value/notes) into the same flat object the old literal returned; zero-Item builder still emits nothing on empty.
2. Main workflow (`906t7WmLpmNY2SuW`, now 34 nodes): digest chain removed. Read Settings -> Config folds the same Settings tab; Select Unprocessed and Build Applicant Email read $('Config') unchanged. Applicant chain stays put (shares the approval dedupe).
3. Mirror debt gone: Config and Digest Settings no longer exist as parallel literals. The one remaining rule is to change thresholds in the sheet, not in the nodes; Config/Digest Settings carry that note.
4. Reverted an out-of-scope edit the previous session made to `scripts/approvalGate.js` (id-key dedupe change that broke 2 existing checks and diverged from the live node). Phase 3 suite passes again unchanged.

## Test evidence

- Live Settings tab verified read-only via temp workflow (execution 229, success): 11 keys, correct shapes, TEST_MODE false. Temp workflow archived after the read.
- Live digest run (execution 228, manual, success): 11 pinned Settings rows fold to the flat object, filter kept the 1 Fail row, builder produced the 1-row digest with amber Fail badge, send_allowed true, Send executed.
- Live main run (execution 230, manual, success): Read Settings plus Config fold all 11 keys from the sheet, TEST_MODE false from live data, Select Unprocessed emitted zero items (no blank-status rows waiting), approval branch ran clean with zero new decisions.
- Local: scripts/settings.check.mjs 13/13 ALL PASS; approvalGate Phase 3 suite PASS (after revert); notifications 18/18 PASS; riskScoring PASS.
- Live TEST_MODE: false was confirmed by Ayodele before this phase went live.

## Files touched

- Live n8n workflows 906t7WmLpmNY2SuW (34 nodes) and ffTWNQYrR3USshti (8 nodes)
- workflows/Clean Energy Developer Vetting.json (re-synced, 34 nodes, zero digest refs)
- workflows/Clean Energy Developer Vetting - Digest.json (new repo snapshot, 8 nodes)
- scripts/settings.js, scripts/settings.check.mjs (new, from previous session, verified)
- docs/phase5_structure.md (new, architect spec)
- docs/changelog.md
- .pipeline/spec.md, changes.md, test-results.md, review.md
- grok.md
