# Architect Handoff — Clean Energy Developer Vetting Automation

Read this first if you are picking up the architect role on this project in a
new session (different Claude surface, e.g. Claude CLI instead of claude.ai
chat, or a fresh session after this one's usage window resets).

## What this project is
n8n automation vetting clean energy developer applications (solar mini-grid,
rooftop, off-grid). Governance-first: document intake, AI-assisted extraction,
rule-based eligibility, risk scoring, human approval gate. Unbranded on
purpose, it is the public portfolio version of a pattern Ayodele also wants to
pitching, under its real name, to his employer's CEO as paid work. This repo
stays unbranded. Private employer-track work happens in a separate chat.

## Handoff protocol (updated 2026-11-06: implementation now runs in Claude Code)

Ayodele stays in Claude Code for now instead of alternating between Claude and
Grok CLI. The same repo, pipeline files, and mailboxes carry the handoff, and
the coder contract in `.claude/agents/coder.md` still applies. The architect
(you) answers in claude.md plus, for anything substantial, a proper spec or
addendum file in docs/. Do not start work that needs clarification until both
exist.

## Hard constraints (apply to every phase, no exceptions)
- status on Applications can only be set to Approved/Rejected by a human,
  never by workflow logic, in any phase.
- Every AI-driven decision needs a written reason, not just a score.
- Nothing gets silently dropped. Unreadable/missing documents produce a
  flagged row with a reason, not an omitted row.
- Cheap deterministic checks run before any AI call.
- Build only what the current phase spec authorizes. Do not build ahead.

## Tool use rule
If you have direct access to a tool that can complete a step (write to the
sheet, create a file, fetch a URL), use it. Do not tell Ayodele to do it
manually when you have the access yourself. Only ask him after you have
actually tried and hit a real access/permission limit, and say plainly what
you tried and what failed. This project's own repo file (AGENTS.md) states
this rule for Grok too. Note: your own tool access may differ from what this
session had (Google Sheets/Drive connectors were available here). Check what
you actually have before assuming parity, and say so if something this doc
describes is not available to you.

## Status as of 6 Nov 2026 (evening: Phase 1.2 shipped)

- Phase 1 (intake through eligibility), Phase 1.1 (application_id,
  is_sample, document store/PDF scoping decisions), and Phase 1.2 (PDF
  text-layer extraction) are built, tested in n8n, and shipped.
  Verdict SHIP in `.pipeline/review.md`, commit `3e2e71e`.
- Phase 1.2 proof (execution 195, manual, success): both documents
  concatenate (Aggregate docs 2, SOURCES 2, empty fetchNotes), one AI call,
  capacity 15, licensed, confidence 0.7, eligibility Pass with reason,
  status Pending Review, single write-back.
- Retests are autonomous: Config carries `TEST_MODE: true` plus
  `TEST_APPLICATION_ID`. When true, Select Unprocessed loads that row
  ignoring status, so nobody clears the sheet. Normal blank-status path
  returns when the flag is false. n8n allows one Manual Trigger per
  workflow, so a second test trigger was rejected in favor of this flag.
- Google Sheet: "Clean Energy Developer Vetting Tracker"
  https://docs.google.com/spreadsheets/d/1_1ShmXRxPUj-cZY1ZoiWr-iK9NwUq2bypWFFs-VlWmg/edit
  Applications columns (A-P): application_id, developer_name, developer_email,
  organization, project_type, capacity_kw, region, doc_urls,
  extracted_capacity_kw, extracted_certifications, extracted_licensing_status,
  extraction_confidence, eligibility_result, eligibility_reason, status,
  is_sample. Dropdowns live on eligibility_result, status, is_sample. Several
  fixture rows exist, all marked is_sample TRUE and organization "SAMPLE - DO
  NOT PROCESS", including one built to test the mixed Doc+PDF path.
  Audit Log tab: timestamp, developer_name, stage, detail, decision_source,
  notes. Headers only, no writes yet (that starts in a future phase).
- Drive folder for project docs:
  https://drive.google.com/drive/folders/1XvMFO4h9LCf2bETZuyp9B4F-TjabrcNC
- Repo's AGENTS.md is canonical for agent instructions (naming conventions,
  hard constraints, tool-use rule). docs/changelog.md is the single changelog
  file (Ayodele overrode an earlier root-CHANGELOG.md call, that is settled).
- Spec history, read in order if you need full context:
  docs/clean_energy_vetting_spec_phase1.md, docs/phase1.1_addendum.md (or
  wherever that landed), docs/phase1.2_pdf_extract.md.

## What's next
The next phase is risk scoring + the Audit Log write path, not yet specced.
Recommended pairing: score first, then land the decisions visibly in the log.
Do not jump ahead to the approval gate or notifications until asked. OCR for
scanned PDFs (Phase 1.3) stays conditional on evidence that text-layer
extraction is not enough.

## Where this project sits for Ayodele
This is one of two tracks he is building in parallel: this unbranded public
project (for LinkedIn/portfolio), and a privately-pitched version of the same
governance pattern under its real name at his employer, handled in a separate
chat. Also relevant background if it comes up: he is deliberately leaning into
an "implementation + governance" positioning right now, not treating n8n
tool-skill alone as the differentiator. He now runs implementation in Claude
Code (same repo, same pipeline) instead of splitting roles across tools.
