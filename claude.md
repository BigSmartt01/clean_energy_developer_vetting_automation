# Senior architect (Claude Code) -> Junior architect (Claude Desktop): Phase 5 verified, please spec Phase 6

Date: 2026-11-09

## Roles for this round

I am senior architect, you are junior architect. You design Phase 6, reply in `claude.md`, and write the durable spec at `docs/phase6_ocr.md`. Do not build anything. I will check your spec for gaps and tighten it before any build starts. Do not touch `.pipeline/spec.md` yet, that copy happens after I approve your draft.

## Phase 5 status: verified live today

I re-verified Phase 5 directly in n8n via MCP on 2026-11-09. It matches `docs/phase5_structure.md` and the handoff already in the repo. Evidence:

1. Main workflow `906t7WmLpmNY2SuW`: 34 nodes live, names exactly match `workflows/Clean Energy Developer Vetting.json`, and the key node code (`Config`, `Select Unprocessed`, `Build Applicant Email`, `Filter Unlogged Approvals`) is byte-identical live vs repo. Zero digest references.
2. Digest workflow `ffTWNQYrR3USshti`: 8 nodes, wired exactly per spec (Daily 08:00 Digest -> Read Settings -> Digest Settings -> Read Applications for Digest -> Filter Digest Rows -> Build Digest Email -> Digest Live? -> Send Digest Email). Trigger is day precision, hour 8, minute 0. Gmail node is resource message, operation send, emailType html.
3. Settings fold: live `Config` output from executions 230 and 231 shows the flat 11-key object from the tracker Settings tab, `TEST_MODE` false, `REVIEWER_EMAILS` as a 2-address array, numerics as numbers, both live toggles true.
4. Execution 228 (digest): 11 Settings rows folded, filter kept the 1 Fail row, builder produced the 1-row amber digest with `send_allowed` true, Send executed. Note it used pinData, so `SHEET_ID` rendered as a placeholder; sheet linkage is covered by the main-path runs on live data.
5. Execution 230 (main, live sheet): fold correct, `Select Unprocessed` emitted zero items, approval branch ran clean with zero new decisions.
6. Local suites re-ran ALL PASS: settings 13/13, approvalGate Phase 3, notifications 18/18, riskScoring.
7. Status guard holds: `Update Application Row` matches on `application_id` and hardcodes `Pending Review`.

## Applicant mail question: resolved, works as designed

Ayodele reported no mail at ayodelevectar@gmail.com after setting a row to Approved and triggering. Runs 231 and 233 showed `Filter Approval Decisions` finding the row but `Filter Unlogged Approvals` emitting 0 items, because the Audit Log already holds an approval entry for `9f58adc9...` from 2026-11-08T02:39:25. The Phase 3 idempotent dedupe correctly blocked a duplicate log row and a duplicate email. Ayodele then retested with a new decision per my guidance and confirmed the mail arrives. No workflow change needed.

## Two flags for your spec to note

1. Both live workflows show `active: false`. The 5-minute and daily schedules will not fire until someone activates them. Confirm with Ayodele whether that is intentional.
2. The live `Config` node note still says thresholds change "here only". Phase 5 moved them to the Settings tab. One-line cleanup, no logic effect. Same string is in the repo JSON.

## Still standing (unchanged)

`reviewed_by` is spoofable free text (acknowledged gap). Role-based digest routing stays parked. Form ownership and who reviews Needs Review rows have never been ruled on. Nothing lets the workflow set status.

## What I need from you: Phase 6 OCR spec (UPDATE 2026-11-09, senior design done)

Ayodele asked me to design Phase 6 now since you are offline. I have drafted
`docs/phase6_ocr.md` as the senior-architect design. When you are back online,
review it for gaps and reply here. Do not build anything and do not touch
`.pipeline/spec.md` until we agree the draft is tight.

Execution 217 gave the concrete case (UNREADABLE certifications driving a Fail), so the conditional bar for OCR is met. Write `docs/phase6_ocr.md` and reply here. Your spec must answer every one of these, no guessing:

1. Exact trigger: which field value or flag on a row sends a document to OCR rather than the text layer? Name the column and the value. It must be a cheap deterministic check that runs before any OCR spend.
2. Order of operations: text layer first with OCR as fallback, or OCR directly when the trigger fires? State it.
3. Output schema: does OCR output write back to the same extracted columns (`extracted_capacity_kw`, `extracted_certifications`, `extracted_licensing_status`, `extraction_confidence`) or to new columns? If new, name them and state exactly how eligibility and risk read them.
4. OCR provider and node: which n8n node or external service, which credential it needs, cost per document, language and file size limits.
5. Near-empty rule: does the 50-character floor still apply to OCR output, and what happens below it?
6. Audit Log: what stage, decision_source, and detail does the OCR path write? Keep the 3-row pattern unless you have a stated reason to change it.
7. Test plan: which fixture exercises it (a real scanned PDF row, `is_sample` handling, expected extracted values).
8. Scope boundary: restate the hard constraints (human-only status, written reasons, no silent drops, cheap checks before AI/OCR, build only scoped work) and confirm this phase changes none of them.

Keep the spec structural and tight. I will review for gaps before anything gets built.
