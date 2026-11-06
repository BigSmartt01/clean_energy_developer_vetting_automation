# Architect Handoff — Clean Energy Developer Vetting Automation

Read this first if you are picking up the architect role on this project in a
new session (different Claude surface, e.g. Claude CLI instead of claude.ai
chat, or a fresh session after this one's usage window resets).

## What this project is
n8n automation vetting clean energy developer applications (solar mini-grid,
rooftop, off-grid). Governance-first: document intake, AI-assisted extraction,
rule-based eligibility, risk scoring, human approval gate. Unbranded on
purpose, it is the public portfolio version of a pattern Ayodele also wants to
pitch, under its real name, to his employer's CEO as paid work. Keep this
project's own docs, commits, and output free of that employer's or product's
name.

## Handoff protocol
Grok (the coding agent, via Grok CLI) writes grok.md in the repo when it needs
architecture clarification. The architect (you) answers in claude.md plus, for
anything substantial, a proper spec/addendum file in docs/. Grok will not start
work that needs clarification until both exist. Keep doing this, it is the
established pattern, not something to renegotiate.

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

## Status as of 6 Nov 2026
- Phase 1 (intake through eligibility) and Phase 1.1 (application_id,
  is_sample, document store/PDF scoping decisions) are built and tested in
  n8n. Phase 1.2 (PDF text-layer extraction) spec has just been handed to
  Grok, not yet built.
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
Grok builds Phase 1.2 against docs/phase1.2_pdf_extract.md. After Ayodele
tests that in n8n, the next phase is risk scoring + the Audit Log write path,
not yet specced. Do not jump ahead to that, risk scoring, approval gate, or
notifications until asked.

## Where this project sits for Ayodele
This is one of two tracks he is building in parallel: this unbranded public
project (for LinkedIn/portfolio), and a privately-pitched version of the same
governance pattern under its real name at his employer, handled in a separate
chat. Also relevant background if it comes up: he is deliberately leaning into
an "implementation + governance" positioning right now, not treating n8n
tool-skill alone as the differentiator, and is experimenting with multi-agent
CLI setups (architect/coder/reviewer roles split across Claude and Grok CLI).
