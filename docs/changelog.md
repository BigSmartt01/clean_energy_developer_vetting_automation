# Changelog
### Phase 8 reviewer enforcement built

- `REQUIRE_VERIFIED_REVIEWER` is now read, in `Filter Unlogged Approvals` only. Flag false keeps Phase 7 behavior byte-identical. Flag true holds an unverified decision as `stage: approval_held`: Audit Log row written, applicant email forced unsent with `held_reason`. Verified reviewers stay final `approval`.
- Dedupe signature is application_id plus status plus normalized reviewed_by. A status flip by the same unverified reviewer writes a new held row. A note-only edit does not. Unchanged signature reruns emit nothing: no Audit Log write, no email item.
- Held rows stay eligible: the already-logged check counts `stage: approval` only. Flag true to false releases unresolved held rows as final per Phase 7 rules. Flag false to true never revisits existing finals.
- Digest gains a second independent count line for held rows in the trailing 24h with the exact spec string, plus a send-condition change: the digest now sends when Pending Review rows, the unverified count, or the held count is above zero, so held-only days still fire. New `Filter Held Reviewer Rows` node fanned out from `Read Audit Log for Digest`.
- Reference: `scripts/approvalGate.js` (isEnforced, heldSignature, latestHeldSignature), `scripts/notifications.js` (held line, filter, hold helper, HELD_REASON), `templates/reviewer_digest_email.html` (HELD_LINE token), both workflow JSONs. Local checks: approvalGate all pass, notifications 35 assertions pass, settings pass. Live approval tests not run.
- Do not re-import either JSON over the live workflows; the digest JSON is not on this instance. `Update Application Row` still writes Pending Review only.

Newest first. Every meaningful change to workflow, Apps Script, sheet/form, docs, or agent convention is recorded here.

## 2026-11-18

### Main workflow recreated after a fresh n8n connection

- The connected instance had only Scholarship Tracker. `NzjcKy4ZouLcH6Sx` and digest `zPS4EmUK5HU98MhE` from 2026-11-17 were not on it. UI import of the vetting JSON still produced no workflow.
- Recreated `Clean Energy Developer Vetting` as `OSGVr45v1kgv3em7` in the personal project, unpublished. 38 nodes, 41 connections, and the 4 node groups match `workflows/Clean Energy Developer Vetting.json`. Code and sheet mappings match. `Update Application Row` still writes status `Pending Review`.
- Schedule is every 5 minutes (`minutesInterval` 5, the node default the export had omitted). Sheet reads are explicit `operation: read`.
- Credentials on this instance: Google Sheets `Google Sheets account` (`L5fCRi9sL44LPgms`), Gmail `Gmail account` (`ALYRy1xcNQaMAQd7`), Anthropic `Anthropic account` (`32QSFpkPzdaasyPD`). The tracker spreadsheet and tabs Applications, Audit Log, and Settings are visible to that Sheets credential.
- `OCR Request` shipped with no credential. Ayodele then attached Header Auth `OCR.space` (`9HVuDb8ww0JyFRWd`, type `httpHeaderAuth`). The key is not in the repo. `OCR_ENABLED` still defaults false. Repo JSON was not rewritten.
- Digest was not added. It is still a separate file, not merged into the main workflow.
- `phase6-ocr-fix` was fast-forwarded onto `main` at `5ab3f23` and deleted. `claude.md` and `grok.md` now point the architect at that state and at the unbuilt sequel: enforcement of `REQUIRE_VERIFIED_REVIEWER`.

## 2026-11-17

### Phase 7 reviewer identity built

- The digest was not merged into the vetting workflow. `workflows/Clean Energy Developer Vetting - Digest.json` is still its own file. It was not deleted.
- `OCR Request` on live workflow `NzjcKy4ZouLcH6Sx` now uses Header Auth credential `OCR.space` (`tYxp4RLkVpuFSokV`, type `httpHeaderAuth`). The key stays in n8n. It is not in the repo, Settings, or node parameters.
- `Config` folds `REQUIRE_VERIFIED_REVIEWER` (boolean, default FALSE) and does not read it. `Digest Settings` does not fold it. Reference: `scripts/settings.js`.
- `Filter Unlogged Approvals` reads `REVIEWER_EMAILS` from `$('Config')`, trim and case-insensitive. Match stays `decision_source` `Human` with the existing detail, including an optional note. Blank `reviewed_by` and any other miss stay logged as `Human (unverified reviewer)`. Blank detail keeps `(reviewer not recorded)` and adds the unverified marker, with empty notes. A typed miss quotes the trimmed value in detail and stores the raw typed value in notes. Reference: `scripts/approvalGate.js`. `Build Applicant Email` is unchanged. Status writes stay human-only.
- Digest workflow recreated on this n8n as `zPS4EmUK5HU98MhE`, inactive. `Read Audit Log for Digest` runs right after `Digest Settings` (`alwaysOutputData`, `executeOnce`) and fans out to `Filter Unverified Reviewer Rows`, then `Read Applications for Digest` (`executeOnce`). `Build Digest Email` adds one line only when that filter's length is above zero. An empty `Filter Digest Rows` still returns no email. Live Sheets and Gmail credentials are the ones on this instance. The repo JSON still names the old credential ids, same as the main workflow file.
- Local checks: settings 21, approval gate 15, notifications 24. All pass. Live approval tests were not run.

### Main workflow restored on the new n8n instance

- The n8n MCP now points at `https://lawana-genial-scarlette.ngrok-free.dev`. That instance had only Scholarship Tracker. The Clean Energy JSON import left no workflow.
- Recreated `Clean Energy Developer Vetting` as workflow `NzjcKy4ZouLcH6Sx` from `workflows/Clean Energy Developer Vetting.json`. 38 nodes, 41 edges, and the 4 node groups match the repo. Node parameters match. It is inactive.
- Credentials were remapped to ones that exist on this instance: Google Sheets `Google Sheets account`, Gmail `Gmail account`, Anthropic `Anthropic account`. `OCR Request` still has no header credential. Repo JSON was not rewritten.
- This n8n flags `Extract Document Fields` message role `system` because it wants an expression. The saved value is still the repo literal so the graph stays the same.

## 2026-11-12

### Phase 7 spec: digest count unblocked (Desktop reply, no build)

- Answered Claude CLI's Phase 7 review in `grok.md` in place of Claude Desktop. Choice A: digest counts Audit Log approval rows from the last 24 hours with `decision_source` `Human (unverified reviewer)`, via a new `Read Audit Log for Digest` node in series before `Build Digest Email`. `Filter Digest Rows` cannot supply that count.
- Revised `docs/phase7_reviewer_identity_spec.md` with the digest wiring, exact match/mismatch/blank strings, Config-only `REQUIRE_VERIFIED_REVIEWER` default FALSE, applicant builder unchanged, sheet dropdown step, and test sandbox (`NOTIFICATIONS_LIVE` false on runs 1 and 3, dedicated non-sample ids). `.pipeline/spec.md` left untouched.
- Live Settings read: `REQUIRE_VERIFIED_REVIEWER` absent, `REVIEWER_EMAILS` the two known addresses, `OCR_ENABLED` FALSE, `NOTIFICATIONS_LIVE` TRUE. No workflow edit.

### Reference sync: parseOcrResponse handles the fullResponse envelope

- `scripts/ocrRouting.js` `parseOcrResponse` now unwraps the `fullResponse` envelope (`json.body` first, then `json.data`) and maps `statusCode >= 400` and request errors to named notes, mirroring the live `OCR Normalize` node. Bare OCR.space bodies still parse as before.
- `scripts/ocrRouting.check.mjs` grew 6 envelope assertions (body, string body, legacy data, 401, 500, request error). Suite is now 32 checks, ALL PASS. Settings 18 and riskScoring suites still PASS. Live graph untouched; no re-import needed. Fixture run still pending Ayodele.

### Phase 6 OCR blockers rechecked live (no further code change)

- Rechecked live workflow `906t7WmLpmNY2SuW` (updatedAt 2026-11-10T12:05:46.486Z) against repo commit `d2b90d4` on `phase6-ocr-fix`. Both blockers from the 2026-11-10 review are patched in the graph. Findings in `grok.md`.
- `Extract PDF Text` now has `keepSource: both` live and in the repo. `OCR Normalize` reads `json.body` first, names HTTP 4xx, and pairs with `$('Needs OCR?').all(0)`. Code of those two nodes is byte-identical live vs repo. `OCR Request` retry is 2. A Header Auth credential is attached live only.
- Execution 243 (manual, success) folded `OCR_ENABLED` true from Settings, then `Select Unprocessed` emitted zero items. The fetch path, OCR branch, and `Merge OCR Results` still have not run. Live merge parameters remain `{}` against the repo `{mode: append}`. `scripts/ocrRouting.js` still parses a bare OCR.space body.

## 2026-11-10

### Phase 6 OCR review (no workflow change)

- Reviewed the Phase 6 branch against `docs/phase6_ocr.md`, `workflows/Clean Energy Developer Vetting.json`, and live workflow `906t7WmLpmNY2SuW` (updatedAt 2026-11-10T09:11:28.647Z, 41 nodes, active false). Findings are in `grok.md`. No node, script, or sheet edit in this pass.
- Two blockers: `Extract PDF Text` has empty options, so it drops input JSON (`isPdf`, `_byteLength`, `originalUrl`) and unsets binary `data` before `Normalize Doc Text` computes `ocrEligible`. `OCR Request` sets `fullResponse` true, and `OCR Normalize` reads `json.data` or the whole item and never `json.body`, so a real OCR.space payload is classified as no text. `scripts/ocrRouting.check.mjs` parses a bare body, so those checks stay green.
- Execution 240 (2026-11-09, success) is still the latest run. It returned zero unprocessed rows and never reached `Merge OCR Results`. Live canvas has drifted from the repo since the "post-sync diff zero" note: 3 section stickies, 8 node groups against the repo's 4, `Merge OCR Results` parameters empty live versus `{mode: append}` in the repo, and the language field's `parameterType: formData` present in the repo and absent live. Key Code nodes are still byte-identical. `OCR Request` still has no credential.

## 2026-11-09

### Phase 6 OCR fallback built (Code session, pushed live via MCP)

- Built the Phase 6 OCR branch per docs/phase6_ocr.md on the main workflow (now 38 nodes): Normalize Doc Text stamps ocrEligible plus pipeline-only docSource and passes binary only for OCR-bound docs, then Needs OCR? (IF, OCR_ENABLED plus isPdf plus ocrEligible) routes worthy PDFs to OCR Request (HTTP POST to OCR.space, multipart bytes, language from OCR_LANGUAGE, 30s timeout, retry 3, continueOnFail) then OCR Normalize (parses OCR JSON per document, 50-char floor, 12000 cap, docSource ocr, index-paired Split sourcing, no first-item fallback) then Merge OCR Results (append) back into Aggregate Docs. Passthrough feeds the merge directly. Concatenation, the single AI call, and the skip-AI rule are unchanged.
- Config fold extended with OCR_ENABLED false, OCR_LANGUAGE eng, OCR_MAX_FILE_BYTES 1048576. Ships disabled, so nothing reaches OCR before go-live. Digest Settings intentionally untouched (digest never OCRs; durable spec overrides the working copy on this point).
- Fetch Documents counts readable_doc_count and ocr_doc_count without changing SOURCE or fetchNotes behavior. Build Audit Rows appends the OCR provenance suffix to the extraction detail only when OCR rescued docs. Same sheet columns, same 3-row audit pattern, no status writes, no digest/applicant/approval/eligibility/risk rule changes.
- Reference plus checks: scripts/settings.js and settings.check.mjs (18 assertions), scripts/ocrRouting.check.mjs (new, 26 assertions on the trigger truth table and response parsing), scripts/riskScoring.js and riskScoring.check.mjs (provenance assertions). Regression green: approvalGate Phase 3, notifications 18/18. Code-node compile and graph validation pass.
- Pushed live via MCP update, no re-import needed. Manual execution 240 (success): Config folds the flat 14-key object from the live sheet with the OCR keys at defaults, Select Unprocessed zero items, approval branch zero new decisions. Repo JSON re-synced from live (groups, ids, positions); post-sync diff zero.
- Grouping restored live: the 38-node JSON going live had wiped the 3 canvas node groups (the repo JSON never carried them). Restored Read and Select Applications, Risk Scoring and Audit Log, and Approval Gate, and added OCR Fallback (scanned PDFs) for the four new nodes. Same pass fixed param drift the live-vs-repo diff exposed: Merge OCR Results append mode, OCR Request language formData type, Send Applicant Email resource/operation/emailType (the Phase 5 Gmail fix, gone missing live).
- Credential and fixture runs are Ayodele steps in n8n: attach an httpHeaderAuth credential (header apikey) holding the OCR.space key to OCR Request, add the three Settings rows, run TEST_MODE against the scanned-PDF fixture (expect 2 SOURCE blocks, Pass, 3 audit rows with the OCR suffix) plus the oversized/corrupt negative run, report in prompt.txt. No key in Settings, the repo, node params, or logs.
- Spec conflict resolved: the working copy .pipeline/spec.md said Digest Settings gets the identical fold for byte-comparability, but the durable docs/phase6_ocr.md says it is untouched. Implementation follows the durable spec, and the working copy is now corrected to match.

### Phase 5 live verification and applicant mail confirmation

- Senior architect re-verified Phase 5 live via n8n MCP: main 906t7WmLpmNY2SuW (34 nodes) and digest ffTWNQYrR3USshti (8 nodes) match the repo JSONs, key node code identical, Config fold from the live Settings tab gives the flat 11-key object with TEST_MODE false.
- Executions 230 and 231 confirm the main path: zero-item Select Unprocessed and a clean approval branch with zero new decisions. Digest execution 228 confirms the 1-row amber Fail digest with send_allowed true and Send executed.
- Applicant mail question resolved: runs 231 and 233 correctly sent nothing because the approval entry from 2026-11-08T02:39:25 already exists (idempotent dedupe, no duplicate email). Ayodele retested with a new decision and confirmed the mail arrives.
- Flags: both live workflows show active false, so schedules will not fire until activated. Config node note still says thresholds change in the node while Phase 5 moved them to the Settings tab. Cleanup candidate, no logic effect.

### Phase 6 OCR spec drafted (senior architect)

- Drafted docs/phase6_ocr.md per Ayodele: OCR as a per-document fallback after Normalize, gated by OCR_ENABLED plus isPdf, docOk false, byte size cap, and an OCR-worthy note denylist. Ships disabled, same sheet columns, same 3-row audit pattern with an OCR provenance suffix.
- Desktop (junior architect) reviews for gaps on return. No build authorized yet.

## 2026-11-08

### Phase 5: workflow split plus centralized settings

- Digest chain moved to a second workflow, `Clean Energy Developer Vetting - Digest` (8 nodes). Chain unchanged: Daily 08:00 Digest -> Read Settings -> Digest Settings -> Read Applications for Digest -> Filter Digest Rows -> Build Digest Email -> Digest Live? -> Send Digest Email. Builder and filter code byte-identical to the Phase 4 build.
- Main workflow is back to 34 nodes with zero digest references. New Read Settings node reads the tracker Settings tab, Config folds the key/value rows into the same flat 11-key object the old literal returned, so Select Unprocessed and Build Applicant Email read $('Config') unchanged. Applicant chain stays put since it shares the approval dedupe.
- Settings mirror debt gone. Thresholds, TEST_MODE, REVIEWER_EMAILS, and the live toggles are edited in the sheet Settings tab only. The fold splits REVIEWER_EMAILS from comma string to array, casts numeric strings to numbers, parses TRUE/FALSE strings, and falls back to defaults on missing keys. Reference logic in scripts/settings.js, 13 checks in scripts/settings.check.mjs, ALL PASS.
- TEST_MODE is FALSE in the Settings tab, confirmed by Ayodele before go-live. Live main run (execution 230) folded false from live data, Select Unprocessed emitted zero items, approval branch ran clean with zero new decisions.
- Live digest run (execution 228, pinned rows): settings fold produced the flat object, filter kept the 1 Fail row, builder produced the 1-row digest with amber badge and send_allowed true, Send executed. Settings tab read verified via temp workflow (execution 229, 11 keys, archived after).
- Regression green: approvalGate Phase 3 suite, notifications 18/18, riskScoring. Reverted an out-of-scope approvalGate.js edit from the previous session, live node untouched.
- Still nothing that lets the workflow set status. Nothing on OCR, queued as Phase 6.

### Phase 4 fix: digest Config reference plus live send

- Ayodele's manual digest test exposed a real bug: Build Digest Email read $('Config'), but the Daily 08:00 Digest execution never runs Config, so the node threw "no connection back to Config". Fixed with a Digest Settings node right after the daily trigger mirroring the notification keys; the builder reads $('Digest Settings').
- Execution 217 (manual, live sheet): digest built over two real rows (Fail amber plus High risk red), sent to both reviewer addresses. Gmail confirms message 1a1bb01825754819.
- Repaired fields a canvas save had normalized: both Gmail nodes (resource/message, operation/send, emailType/html), daily trigger precision (field days, minute 0), Build Digest Email executeOnce.
- Live workflow is at 40 nodes. Config live carries both reviewer addresses and NOTIFICATIONS_LIVE true (Ayodele's go-live edit). Repo JSON re-synced.

### Phase 4: notifications

- Two email flows on the live workflow (39 nodes), both gated by NOTIFICATIONS_LIVE=false until Ayodele signs off the draft copy. No Gmail node can execute while the flag is false.
- Applicant chain off Append Approval Rows: Build Applicant Email -> Notifications Live? -> Send Applicant Email. Reason is reviewer note verbatim, else a deterministic capacity/licensing mapping, else the approved default or a generic fallback. CC to REVIEWER_EMAILS when the toggle is on.
- Digest chain off a new Daily 08:00 Digest trigger: Filter Digest Rows keeps Pending Review rows that are Fail, Needs Review, or High risk; Build Digest Email emits one HTML digest or zero items (no send on empty).
- Config gains REVIEWER_EMAILS (placeholder), APPLICANT_EMAIL_CC_REVIEWERS (true), NOTIFICATIONS_LIVE (false).
- Live tests: execution 208 proved the applicant email content and the false-branch guard; execution 211 proved the digest filter, badges, and guard. Local checks via node scripts/notifications.check.mjs pass (16 assertions).
- Repo JSON re-synced (39 nodes). Workflow still never sets status.

### Phase 3: approval gate

- New approval branch off Config, no new trigger node: the Google Sheets Trigger needs a trigger-OAuth credential this instance lacks, so the check rides the existing Every-5-Minutes schedule. Chain: Read Applications for Approvals -> Filter Approval Decisions -> Read Audit Log (executeOnce) -> Filter Unlogged Approvals -> Append Approval Rows. Runs every schedule and manual execution, ignores TEST_MODE by design.
- Filter keeps rows with status exactly Approved or Rejected, skips samples and blank ids. Pending Review and blank rows never pass.
- Idempotent append: one Audit Log row per newly detected decision (stage approval, Human, shared timestamp, notes blank). detail = status plus reviewer plus optional note; blank reviewer logs "(reviewer not recorded)" and never blocks. Re-fires append nothing.
- Workflow still never sets status. Update Application Row untouched, reviewed_by and review_note never written by automation.
- Live tests: baseline execution 201 on the real sheet found zero decided rows and stopped cleanly; branch test 204 detected one Approved row with the exact detail wording; idempotency test 205 emitted zero on re-fire. Local checks via node scripts/approvalGate.check.mjs pass. Temp test workflows archived. Fixture row untouched, stays Pending Review.
- Repo JSON re-synced with live ids and positions (30 nodes). Still nothing on notifications or OCR.

## 2026-11-06

### Phase 2: risk scoring plus Audit Log writes

- Rule-based Risk Scoring node after Eligibility Filter: first-match High/Medium/Low, mismatch = abs(stated minus extracted) / stated * 100, skipped when extracted is UNREADABLE or stated is missing/zero. risk_reason lists every fired signal; clean Low writes the exact clean copy. No AI call.
- Config adds RISK_CONFIDENCE_HIGH_FLOOR 0.75, RISK_CAPACITY_MISMATCH_MEDIUM_PCT 20, RISK_CAPACITY_MISMATCH_HIGH_PCT 50. Low confidence floor reuses CONFIDENCE_REVIEW_THRESHOLD 0.6, no duplicate constant. Select Unprocessed passes the three RISK values on both TEST_MODE and normal paths.
- Update Application Row extended with risk_level and risk_reason in the same single write-back. No second write pass. Status still hardcoded Pending Review.
- New Build Audit Rows node emits exactly 3 items per application (extraction/AI, eligibility/System verbatim, risk_scoring/System verbatim) with one shared timestamp and blank notes. New Append Audit Rows node appends them to Audit Log. Chain owns the loop-back: Update -> Build Audit -> Append -> Wait -> Loop Over Rows.
- Live execution 198 (manual, success, 2026-11-06 23:53 UTC): fixture row, one AI call, extraction 12 kW licensed 0.9, eligibility Pass, risk High on 94.9 pct mismatch (stated 234 vs extracted 12), 3 audit rows with shared timestamp 2026-11-06T23:53:20.361Z. Sheet read-back confirms Applications row 5 and Audit Log rows 2-4.
- Local checks: node scripts/riskScoring.check.mjs passes (Medium on confidence 0.7 band, 3 verbatim audit rows, fetch-failed path High). Reference logic in scripts/riskScoring.js.
- Repo JSON re-synced with live workflow ids and positions. Still nothing on approval gate, notifications, or OCR.

### Sixth turn: both SOURCE blocks concatenated, test trigger added

- Execution 195 is green end to end: Detect 2 items (Doc 330B, PDF 1119B isPdf true), Extract PDF Text returns the SAMPLE text (15 kW, licensed), Merge Branches unites both branches, Aggregate holds 2 docs, Fetch Documents has 2 SOURCE blocks with empty `fetchNotes`.
- One AI call on the combined text. Extraction: capacity 15, licensed, confidence 0.7, eligibility Pass with reason, status Pending Review. Single write-back, no double execution this run.
- New graph edge: Is PDF true goes to Extract PDF Text, Is PDF false goes to Merge Branches input 1, Extract goes to Merge Branches input 0, Merge goes to Normalize. Repo JSON re-synced with live node id and position.
- Retests are autonomous now: Config carries `TEST_MODE` plus `TEST_APPLICATION_ID`. When true, Select Unprocessed loads that row ignoring status, so nobody clears the sheet. Live TEST_MODE is ON for the fixture row. Normal schedule path unchanged when the flag is false.
- Note: n8n allows one Manual Trigger per workflow, so a second test trigger was rejected. No Drive MCP needed: n8n credentials plus public links cover Sheets and Drive for this project.
- Still nothing on OCR, risk scoring, audit, approval, or notifications.

- Execution 192 showed the drop: Split 2 items, Download 2 items (Doc text/plain 330B, PDF octet-stream 1.12 kB), Detect 1 item out. The PDF never reached Extract, Normalize, or Aggregate.
- Root cause was `$input.first()` in Detect Content Type and Normalize Doc Text. Detect kept only the first item and read only binary index 0. Normalize did the same and re-stamped the wrong Split row.
- Detect now loops `$input.all()`, reads binary per index, and merges the matching Split row by index. Normalize loops all inputs, matches originalUrl first, claims the leftover Split row when Extract strips the URL, and names a missing binary payload instead of writing empty body.
- Local Node check passes: Detect outputs 2 items with the PDF flagged isPdf, Normalize keeps both originalUrls.
- Live workflow updated in n8n, repo JSON re-synced. Both agree.
- Still nothing on OCR, risk scoring, audit, approval, or notifications.

### Fifth run: reviewer verdict NEEDS WORK, home pickup note

- Extraction green: capacity 12, licensed, 0.9, Pass with reason. Missing PDF honestly flagged in `fetchNotes`.
- Reviewer: NEEDS WORK. Spec item 3 (both documents concatenated) unmet; one open item is the PDF leg trace. Next is Stage 2 with the per-node list in `grok.md`.
- `docs/home_pickup.md` added: pull order, Phase 1.2 status, Grok CLI paste line, Playwright MCP note.

### Silent PDF drop flagged; extraction prompt tightened

- Fetch Documents now lists every `doc_urls` entry. A URL that never reaches Aggregate gets `missing from fetch path` in `fetchNotes` instead of vanishing.
- Download File and Extract PDF Text use `onError: continueRegularOutput`. Normalize records HTTP/Drive interstitial errors. Drive HTML virus-scan pages are UNREADABLE, not SOURCE text.
- Extraction prompt: explicit "Installed capacity: N kW" and "licensed" in the text must be extracted, not UNREADABLE/unclear. parseNote was empty on the fourth run, so JSON parsed; the model was over-cautious. Re-import and rerun.

### Fourth run: stall gone, PDF still silent, extraction suspect

- `655bcff` (Collect Docs removal) committed. Run finishes end to end, Doc SOURCE block present, `fetchNotes` empty.
- PDF still never joins and is not even flagged: likely `continueOnFail` error items dropping out before Aggregate. Brief asks Grok for per-node item counts on the PDF leg.
- Extraction on the Doc text alone looks wrong (capacity UNREADABLE, licensing "unclear", confidence 0, empty parseNote). Brief asks for the raw `Extract Document Fields` output to separate a Parse bug from a prompt problem.
- Standing rule: `grok.md` must name exact nodes and what to copy from each, every turn.

### Collect Docs stall removed

- Third mixed run hung at Collect Docs (Doc item ok, empty output). Static-data 2/2 gate never opened because the PDF item never arrived.
- Collect Docs is gone. Normalize Doc Text feeds Aggregate Docs. Split no longer uses workflow static data.
- Drive file rewrite is now `drive.usercontent.google.com/download?id=ID&export=download` with HTTP redirects followed. Re-import and rerun the mixed row.

### Fetch path: route PDFs only, read HTTP binary

- Mixed retest was all UNREADABLE because every download went through Extract PDF Text and Normalize did not read `responseFormat: file` bytes.
- Path is now Download File -> Detect Content Type -> Is PDF? -> Extract PDF Text (pdf only) or Normalize Doc Text (utf8 binary) -> Aggregate Docs -> Fetch Documents.
- Re-import the workflow JSON and rerun the mixed row.

### prompt.txt wired as pipeline inbox, 1.2 retest recorded

- `.claude/commands/ship.md` now names `prompt.txt` as the standing inbox: Ayodele pastes n8n JSON there, stages read it, actuals get recorded into `.pipeline/test-results.md`.
- Retest from `prompt.txt` (row `9f58adc9-79fb-4903-b189-381a9492a7e6`): FAIL, all fields UNREADABLE, `documentText` empty, only the Doc URL in fetchNotes with "empty body". Doc export URL verified serving text over plain https, so the failure is fetch-side. Fix brief in `claude.md`: align binary reads with `responseFormat: file` output and route only PDFs through Extract PDF Text.

### Four-agent pipeline setup

- Added `.claude/agents/` (planner, coder, tester, reviewer), `.claude/commands/ship.md`, and `.pipeline/` working handoffs (spec, changes, test-results, review). Modeled on the raycfu four-agent guide, adapted: tester writes a deterministic manual n8n run checklist since Execute happens in n8n, reviewer stays read-only with a SHIP/NEEDS WORK/BLOCK verdict.
- Planner maps to Claude architect, coder to Grok CLI; mailboxes (`grok.md`/`claude.md`) stay as the cross-tool handoff. AGENTS.md documents the pipeline. Phase 1.2 is the first run through it: spec and changes backfilled, test-results shows FAIL on the first mixed run with the Aggregate fix awaiting Ayodele retest, review pending.

### Mixed Doc+PDF concat fix

- Ayodele mixed-URL test (row `9f58adc9-79fb-4903-b189-381a9492a7e6`): licensed 12 kW from the Google Doc, confidence 0.4, Needs Review. `documentText` had only the Doc. PDF never joined because Fetch Documents ran once per URL.
- Fetch path is now one stream: Download File -> Extract From File -> Normalize Doc Text (PDF text or HTML fallback, 50-char floor) -> Aggregate Docs -> Fetch Documents. Re-import the JSON to pick this up.

### Phase 1.2 PDF text-layer extract

- Fetch path: Split Doc URLs -> Download File (binary) -> Mark Pdf Flag -> Is PDF? -> Extract From File (PDF) or Strip Html Text -> Fetch Documents concatenates per application, then one AI call.
- Drive `/file/d/ID` still rewrites to `uc?export=download`. No Drive OAuth. No pdf-parse. Trimmed text under 50 characters is UNREADABLE per document before concat.
- Mixed fixture row 4 (`6a2216be-a340-48d0-9fab-a7eac71972df`) is `is_sample` TRUE so the schedule will not process it. To test: copy those two `doc_urls` onto a real row with blank status, or temporarily set is_sample FALSE and clear status.
- Re-import `workflows/Clean Energy Developer Vetting.json`.

### Waiting on Claude for Phase 1.2 spec

- Addendum 1.2 is a sketch (Drive download + pdf-parse + same AI extract). Open questions in `grok.md`: public HTTP vs Drive OAuth, Extract From File vs installing pdf-parse, mixed Doc+PDF URLs, near-empty threshold, sample PDF, sheet changes.

### First successful n8n write-back (Ayodele test)

- Row `429402d1-6559-4671-90bf-c82642812071`: extracted capacity 234 kW, licensing unlicensed, certifications UNREADABLE, confidence 0.6, eligibility Fail, status Pending Review.
- Fail is correct (unlicensed wins; UNREADABLE certs appended to the reason). Certifications UNREADABLE is the model treating "None listed" as missing, not a pipeline break.

### First n8n run: fetch OK, AI JSON parse failed

- Row 3 wrote Needs Review / UNREADABLE. Fetch actually worked (`documentText` held the Harmattan 3 kW unlicensed pack). Parse Extraction treated Anthropic `content` as a string; n8n returns an array of blocks, so JSON.parse failed.
- Parse Extraction now reads `text`, `content` string, or `content[].text`. Expected eligibility on a re-run of this row: Fail (3 kW below 5 kW and unlicensed).
- Clear `status` on row 3 (and extracted/eligibility cells) so Select Unprocessed picks it up. Re-import the workflow JSON, then Execute workflow.

### Changelog stays in docs/

- Ayodele: do not create a root `CHANGELOG.md`. Keep history in `docs/changelog.md` only. Root copy removed. Claude's addendum asked for root; this repo follows Ayodele.

### Phase 1.1: application_id, is_sample skip, changelog root, invisible appendRow

- Claude added `application_id` (col A) and `is_sample` (col P) on Applications and flagged Jane Doe. `is_sample` FALSE was filled down hundreds of rows, so `appendRow` wrote off-screen. onIntakeSubmit showed Completed with no visible row.
- Intake now finds the first empty `developer_name` row, writes a UUID `application_id`, sets `is_sample` false, and restores the Jane Doe fixture on row 2 if it is empty.
- n8n Select Unprocessed skips `is_sample` TRUE and rows with no `application_id`. Update Application Row matches on `application_id`. Re-import the workflow JSON.
- Write-back matches `application_id`. Sample rows are skipped.
- Live form kept: view `1FAIpQLScoDFV9L-2rhhw8gsnV6LRu4vvtp_j87ODyDQDV3U1xDPg0LQ`. Paste script and save. Do not run `createIntakeForm` again.

### Form submit did not write to Applications; Project type Other had no write-in

- The form is not Google-linked to the sheet (that would create a separate response tab). Rows are supposed to come from `onIntakeSubmit`. That handler used `getActiveSpreadsheet()`, which is empty on a Form submit trigger, so the two test submits never landed.
- `onIntakeSubmit` now opens the tracker by id `1_1ShmXRxPUj-cZY1ZoiWr-iK9NwUq2bypWFFs-VlWmg`.
- Project type is a multiple-choice question with Other (dropdown ListItem cannot show a write-in). Recreate with `createIntakeForm`. Live form before recreate: view `1FAIpQLSfMRnKxAKP0mrGSf4CigHf4dIBMQFcUQIzWQ9z1EnkMjK5hBQ`, edit `1is_B9VtLrRWTNNB5kzPil0pX_-JxBQrh098DI-rJ2Vg`.

### Form text-length validation (Apps Script API)

- `createIntakeForm` crashed with `requireTextLengthGreaterThan is not a function`.
- Name and organization now use `requireTextLengthGreaterThanOrEqualTo` (3 and 2 characters). Email, number, and URL validators were already valid API methods.

### Agent mailboxes

- Replaced `grok.txt` / `claude.txt` with `grok.md` (Grok writes, Claude reads) and `claude.md` (Claude writes, Grok reads).
- Convention documented in `AGENTS.md` and `README.md`. `prompt.txt` is gone.

### Form validation, email, and recreate-not-patch

- Ayodele required response validation on every form question and a stored developer email.
- Added `developer_email` to the Phase 1 spec, `AGENTS.md`, and Applications (script inserts the column after `developer_name` if missing).
- First attempt `upgradeIntakeForm` failed: `moveItem` was called with an index, not the item. Two live forms existed (`1zFgMgkflxCUiBa7YnCTCxPOgqPq5thb_JgcO5JiNDB8` and `1OGYmhMlOvxUCJM9RuFGYL8i_oq28TnwsdBi8VXKgng8`). Both were moved to Drive Trash.
- `upgradeIntakeForm` was removed. `createIntakeForm` is the only setup: trash leftover same-title forms, ensure the email column, create one form with email + 36-state region + validation, wire `onIntakeSubmit`.
- Form also uses `setCollectEmail(true)` as a backup if the email question is empty.

### Drive folder and fetchable Doc URLs

- Created Drive folder Clean Energy Vetting Docs (`1XvMFO4h9LCf2bETZuyp9B4F-TjabrcNC`).
- Drive MCP can create folders, search, and read. It cannot upload or create Google Docs. Sample packs are seeded by Apps Script `createSampleDocs`.
- Local HTML fixtures: `scripts/sample_docs/sunlight_licensed_12kw.html` (Pass case) and `harmattan_unlicensed_3kw.html` (Fail case).
- Fetch Documents rewrites Google Doc `/edit` and Drive file URLs to `export?format=txt` / `uc?export=download` before HTTP GET. Re-import the workflow JSON after this change.

### Intake form (first version)

- Apps Script `create_intake_form.gs` bound to the tracker. Human question titles map to snake_case columns. Region dropdown: 36 Nigerian states plus FCT. Project type dropdown.
- Native Form-linked-sheet is not used (wrong headers / extra tab).
- First published form URLs were later trashed (see recreate-not-patch). New URL comes from Apps Script logs after a successful `createIntakeForm`.

### Phase 1 n8n workflow

- Added `workflows/Clean Energy Developer Vetting.json` for spec stages 1-3 only. Sheet `1_1ShmXRxPUj-cZY1ZoiWr-iK9NwUq2bypWFFs-VlWmg`, tab `Applications`.
- Credentials reused from Scholarship Tracker: Google Sheets `ayosmart Sheet` (`4Ief3qBET4FmcAo9`), Anthropic `BrewKeg - Claude` (`wagGoxAAxMzSHxoA`).
- Nodes: `Every 5 Minutes` + manual trigger → `Config` → `Read Applications` → `Select Unprocessed` → `Loop Over Rows` → `Fetch Documents` → `Fetch Failed?` → (`Unreadable Fallback` | `Extract Document Fields` → `Parse Extraction`) → `Eligibility Filter` → `Update Application Row` → `Wait` back to the loop.
- `MIN_CAPACITY_KW` default 5 and `CONFIDENCE_REVIEW_THRESHOLD` 0.6 live in the Config node. Stage 3 is Code only, no model call.
- Stage 2: Haiku 4.5 JSON extract of capacity, certifications, licensing_status, per-field confidences. `extraction_confidence` is the minimum. Failed fetch skips AI and writes `UNREADABLE` with confidence 0.
- Write-back matches `developer_name` + `organization` + `doc_urls`. `status` is always `Pending Review`.
- Reference scripts: `scripts/eligibilityFilter.js`, `scripts/fetchDocuments.js`. Local eligibility checks: Pass 12 kW licensed 0.82; Fail below 5 kW; Fail unlicensed; Needs Review on UNREADABLE and on confidence 0.4.
- README rewritten from scaffold to import/setup/troubleshooting. `docs/improvements.md` lists PDF extract, unique id, live n8n verify, later phases.

### Open questions sent to Claude (`grok.md`)

- Production document store (public export links vs n8n Drive OAuth).
- PDF handling for a later increment.
- `application_id` vs name+org+doc_urls match.
- Keep or delete the Jane Doe sample row.
- Confirm skip-AI on failed fetch.
- Canonical changelog path (`docs/changelog.md` vs root `CHANGELOG.md`). `AGENTS.md` now points at `docs/changelog.md`.

## 2026-11-05

- Repository scaffold (workflows, scripts, docs) following Scholarship Tracker and ecoWise layout. No workflow yet.
