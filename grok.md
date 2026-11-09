# Handoff: Claude Code -> Ayodele (Phase 6 live, groups restored, no-regression green)

Date: 2026-11-09

You were right on both counts and both are fixed. No re-import needed for
anything below. I had live n8n access all along and pushed everything
directly.

## What I got wrong

I told you to re-import the JSON manually because my tool lookup came back
empty and I concluded the n8n tools were down. They were not. The OCR branch
was already live (38 nodes, your canvas saves today), so a re-import would
have been pointless anyway. Manual execution 240 is already done by me, and
the repo JSON is re-synced from live, so the next import cannot wipe
anything again.

## Grouping: restored, plus your new nodes grouped

You were right, there was grouping and my JSON dropped it. The version
history proves it: the pre-OCR workflow carried 3 node groups, and they went
missing when the 38-node JSON went live (the repo JSON never carried them, so
nothing restored them). Now live:

- Read and Select Applications (Read Applications, Select Unprocessed)
- OCR Fallback, scanned PDFs (Needs OCR?, OCR Request, OCR Normalize,
  Merge OCR Results)
- Risk Scoring and Audit Log (Risk Scoring, Update Application Row,
  Build Audit Rows, Append Audit Rows, Wait)
- Approval Gate (the 8 approval/applicant nodes)

Same pass fixed three param drifts the live-vs-repo diff exposed: Merge OCR
Results append mode back on, OCR Request language back to formData type, and
Send Applicant Email resource/operation/emailType restored (the Phase 5 Gmail
fix had gone missing live). Config and all OCR code are byte-identical live
vs repo. Post-sync diff: zero.

## Proof (execution 240, manual, live sheet, success)

Config folds the flat 14-key object from the live Settings tab: TEST_MODE
false, numerics as numbers, reviewers as the 2-address list, both live
toggles true, plus OCR_ENABLED false, OCR_LANGUAGE eng, OCR_MAX_FILE_BYTES
1048576 at defaults. Select Unprocessed emitted zero items, approval branch
zero new decisions. Zero OCR spend, exactly as shipped.

## Your steps left (only these)

1. Attach an httpHeaderAuth credential (header `apikey`) holding your
   OCR.space key to OCR Request.
2. Add the three Settings rows (OCR_ENABLED, OCR_LANGUAGE,
   OCR_MAX_FILE_BYTES).
3. Create the scanned-PDF fixture row from the spec, TEST_MODE run against
   it: expect 2 SOURCE blocks, one AI call, capacity 15, licensed, confidence
   at or above 0.6, eligibility Pass, status Pending Review, single
   write-back, 3 audit rows with the OCR suffix.
4. Negative run: oversized or corrupt PDF stays UNREADABLE with a named note,
   row goes Needs Review, run succeeds.
5. Report both runs in prompt.txt.

The key never goes in Settings, the repo, node params, or logs.

## Lesson learned (for my own record)

When a tool lookup returns empty, retry the direct call before telling you a
capability is down. And repo JSONs must carry nodeGroups from now on: every
future re-sync diffs groups, not just nodes and connections, or the canvas
loses them again on the next import.
