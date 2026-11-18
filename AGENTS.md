---
name: clean-energy-vetting-automation
description: Project conventions and guardrails for the Clean Energy Developer Vetting Automation n8n project. Read this before touching any file in this repo.
---

# Clean Energy Developer Vetting Automation — Project Guide

## What this project is
An n8n automation that vets clean energy developer applications (solar mini-grid,
rooftop, off-grid) through document intake, AI-assisted extraction, rule-based
eligibility checks, risk scoring, and a human approval gate before anything is
marked Approved or Rejected. It is the unbranded, public portfolio version of a
governance-first vetting pattern. Do not reference any specific employer, company,
or product name anywhere in this repo, commit messages, code comments, or output
text. This project stays generic and postable.

## Stack
- n8n, self-hosted locally via Docker
- Google Sheets as the data store (see "Data store" below)
- AI model calls: check the current .env / credentials config for which provider
  is active before assuming one. This has changed before (started on OpenAI,
  moved to Gemini when credits ran out), so don't hardcode a provider assumption.

## Data store
Google Sheet: "Clean Energy Developer Vetting Tracker"
https://docs.google.com/spreadsheets/d/1_1ShmXRxPUj-cZY1ZoiWr-iK9NwUq2bypWFFs-VlWmg/edit
Tabs (already built, do not recreate):
- "Applications" — application_id, developer_name, developer_email, organization,
  project_type, capacity_kw, region, doc_urls, extracted_capacity_kw,
  extracted_certifications, extracted_licensing_status, extraction_confidence,
  eligibility_result, eligibility_reason, status, is_sample, risk_level,
  risk_reason, reviewed_by, review_note.
  Dropdowns are live on eligibility_result (Pass/Fail/Needs Review) and status
  (Pending Review/Approved/Rejected). Skip rows where is_sample is TRUE.
  Write-back matches application_id.
- "Audit Log" — timestamp, application_id, developer_name, stage, detail, decision_source
  (AI/System/Human), notes. Dropdown live on decision_source.

## Hard constraints (every phase, no exceptions)
- status can only ever be set to Approved or Rejected by a human. No workflow
  logic sets it automatically, in any phase, ever.
- Every AI-driven decision (extraction, eligibility, risk flag) must come with a
  written reason, not just a score or a label.
- Nothing gets silently dropped. A missing or unreadable document produces a
  flagged row with a clear reason, not an omitted row. (This is different from
  the Scholarship Tracker project, where broken links get dropped silently
  since nothing downstream depends on them — don't port that habit over here.)
- Run cheap, deterministic rule-based checks before any AI call. AI is for
  extraction and ambiguous judgment calls, not for things a regex or a
  threshold comparison can do.
- Build only what the current phase spec says. Do not implement ahead into a
  future phase without being asked, even if the next step seems obvious.
- Google Forms always have response validation on every question (number, email,
  text length, URL/paragraph, required dropdowns). Collect developer_email on
  the form and store it on Applications. Never ship an unvalidated form.

## Agent mailboxes (Markdown, repo root)
- `grok.md` — Grok writes; Claude reads. Implementer status, blocks, and questions for the architect.
- `claude.md` — Claude writes; Grok reads. Architect decisions and the next implementation tasks.
Ayodele passes these files between sessions. Durable rules still belong in this file and in the phase spec, not only in the mailbox.

## Four-agent pipeline (`.claude/`, `.pipeline/`)
- Roles: planner (architect, Claude) → coder (implementer, Grok CLI) → tester → reviewer (read-only gate). Contracts live in `.claude/agents/*.md`. Run one phase with `.claude/commands/ship.md`.
- Handoffs flow through `.pipeline/spec.md` → `changes.md` → `test-results.md` → `review.md`. Confirm each file exists before starting the next stage.
- Tester is adapted for n8n: local node script checks plus a deterministic manual run checklist, because Execute happens in n8n by Ayodele. Tester never patches implementation. Reviewer never edits, ends with `Verdict: SHIP | NEEDS WORK | BLOCK`, and never merges. Ayodele merges on SHIP.
- `docs/phase*.md` is the durable spec; `.pipeline/spec.md` is the working copy. On conflict the docs file wins. Clear `.pipeline/` working files between phases.

## Process
1. Architecture and phase specs are written by Claude (architect) and dropped
   into this repo as markdown under `docs/`.
2. Grok implements exactly what the current spec scopes, nothing more, then
   writes a handoff in `grok.md`.
3. Update `docs/changelog.md` on every meaningful change in the same turn.
   Do not create a second changelog at the repo root. If the file already
   exists, append to it. Record what changed, variables and where they live,
   failures we reversed, and assumptions. This file is the project history.
4. Ayodele manually runs and tests the workflow in n8n after implementation.
   The agent's job ends at "implemented and documented," not "verified working."

## Tool use rule
If you have access to a tool that can complete a step (create a file, write to
a sheet, run a command, fetch a URL), use it immediately. Do not tell Ayodele
to do it manually when you have the access to do it yourself. Only fall back
to asking him if you've actually tried and hit a real access or permission
error, and when you do, say plainly what you attempted and what failed.

## Execute, test, then commit (standing rule)
Always execute and test your own work with every tool available: local suites,
node --check, and MCP servers including n8n. Never pause the pipeline to ask
Ayodele to run something you can run yourself. Pause only for what you
genuinely cannot reach, things only his own eyes or inbox can confirm (for
example, an email landing, a click in a UI no tool reaches). Name plainly
what you need and why. When tests confirm the build works (TESTS PASS plus
reviewer SHIP), commit all phase changes and push.

## Naming conventions
snake_case for all file names, folder names, and workflow/firmware variables.

## Writing style (CHANGELOG entries, commit messages, any caption/copy text)
No em dashes or long dashes. Avoid AI-sounding stock phrases. Keep it plain,
direct, and specific.
