---
description: Run the four-agent pipeline for one phase.
argument-hint: <phase goal, e.g. phase 1.2 pdf extract retest>
---

# /ship $ARGUMENTS

One phase, four stages, in order. Confirm each handoff file exists before starting the next stage. Stop at any failure and surface it.

Cross-tool note for this project: planner, tester, and reviewer run as Claude; coder runs as Grok CLI. The mailbox files (`claude.md` / `grok.md`) carry the handoff across tools, and `.pipeline/` files carry the content. The `/ship` runner pauses where another tool must act and resumes when its handoff lands.

## Inbox: `prompt.txt`

- `prompt.txt` is the standing inbox. Ayodele pastes n8n node JSON and test notes there instead of typing long chat messages; agents read it rather than asking for retypes.
- Stage 1 reads it for new requests. Stage 3 reads it for run actuals. After recording actuals into `.pipeline/test-results.md`, leave the raw content in place and note the recorded date in the history section.

## Stage 1: Plan

- Read `AGENTS.md`, `grok.md`, and the current phase docs.
- Write the durable spec to `docs/phase*.md`, reply in `claude.md`, copy the working spec to `.pipeline/spec.md`.
- Gate: `.pipeline/spec.md` exists with no blocking OPEN QUESTION before the coder starts.

## Stage 2: Code (Grok CLI)

- Point the coder at `.pipeline/spec.md` plus `claude.md`.
- Pause. Resume when `grok.md` reports done and `.pipeline/changes.md` exists.
- Gate: changes describe only spec-authorized work and note what Ayodele must do (re-import, retest row).

## Stage 3: Test

- Follow `.claude/agents/tester.md`: local node checks plus the n8n run checklist in `.pipeline/test-results.md`.
- Execute the n8n runs yourself via available tools (MCP) wherever possible; pause only for steps no tool can reach, and record actuals from your own runs first.
- Gate: `.pipeline/test-results.md` ends in TESTS PASS. On TESTS FAIL, stop and send the failure back to Stage 2.

## Stage 4: Review

- Follow `.claude/agents/reviewer.md` (read-only). Write `.pipeline/review.md` with the one-line verdict.
- SHIP: Ayodele merges. NEEDS WORK: name fixes and rerun from the named stage. BLOCK: name the unresolved question.

## Between phases

Clear the four `.pipeline/` working files (keep this template structure) so the next run never reads stale handoffs. The durable record stays in `docs/` and `docs/changelog.md`.
