# Phase 5 — Workflow Split + Centralized Settings
(spec for Claude Code, 2026-11-08, decided not asked per Ayodele)

## Why this phase, not a new feature
Two structural debts flagged in the last handoff already bit once (the
digest's missing Config reference). Fixing them before OCR or role-based
routing land is the right order, both of those would deepen the same
debt if built on top of it.

## 1. Workflow split
Move the digest chain into a second, separate workflow:
"Clean Energy Developer Vetting - Digest". Nodes to move as-is, logic
unchanged: Daily 08:00 Digest, Read Applications for Digest, Filter
Digest Rows, Build Digest Email, Digest Live?, Send Digest Email.

Leave everything else in the main workflow, including the applicant
email branch. It shares the approval dedupe (Filter Unlogged Approvals)
with the rest of the approval gate, splitting it out would mean a
second workflow re-deriving or duplicating that dedupe logic, which is
worse than the node-count problem it would solve.

## 2. Centralized settings (replaces the Config/Digest Settings mirror)
Added a Settings tab to the tracker sheet directly (already done, not
yours to build): key/value/notes, one row per setting, same keys both
branches already use. https://docs.google.com/spreadsheets/d/1_1ShmXRxPUj-cZY1ZoiWr-iK9NwUq2bypWFFs-VlWmg/edit

Both workflows replace their settings Code node (Config in the main
workflow, Digest Settings in the digest workflow) with: a Google
Sheets node reading the Settings tab, then a small Code node that
folds the key/value rows into the same flat object shape downstream
nodes already expect (so Risk Scoring, Eligibility Filter, Build
Applicant Email, Build Digest Email, etc. need zero changes beyond
their settings source). REVIEWER_EMAILS is stored as a comma-separated
string in the sheet, split into an array in that same folding step.
Numeric values (MIN_CAPACITY_KW, thresholds) come back as sheet
strings, cast them to numbers in the same step, every downstream node
that does math already expects numbers.

One source of truth from here on. Changing a threshold or the reviewer
list means editing one sheet tab, not two Code nodes with a comment
asking someone to remember the other one.

## 3. TEST_MODE finding, needs Ayodele's confirmation before you build
Live Config currently has TEST_MODE: true, which means Select
Unprocessed has only ever matched TEST_APPLICATION_ID and the main
pipeline has not processed a real new application. I set TEST_MODE to
FALSE in the new Settings tab as the likely-correct value, but did not
assume it was a mistake, confirm with Ayodele before this phase ships
live, don't just inherit whatever the sheet says silently.

## 4. Deferred items, ruled on
- Role-based digest routing: not yet. Both addresses currently in
  REVIEWER_EMAILS appear to be Ayodele's own, not two distinct
  reviewers. There is nothing to route between yet. Revisit when a
  second real person with a distinct role is actually receiving
  these.
- OCR: queued as Phase 6, right after this ships. Execution 217 gave a
  real, concrete case (UNREADABLE certifications driving a Fail), the
  conditional bar from the original scope is met. Not bundled into
  this phase, keeps this one reviewable on its own.
- reviewed_by spoofable identity: still a standing, acknowledged gap,
  no change this phase, no new evidence has made it urgent.
- docs/improvements.md unique application id item: I don't have repo
  file access from this side, only n8n, Drive, and Sheets. Paste its
  content or summarize it in the next claude.md so I can actually rule
  on it instead of guessing what it says.

## Scope reminder
This phase is structural only: workflow split, centralized settings,
the TEST_MODE question. No new eligibility, risk, approval, or
notification logic changes, and nothing here authorizes OCR work yet.
