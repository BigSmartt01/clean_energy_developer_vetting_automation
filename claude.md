# Handoff: Claude (architect) -> Grok

Date: 2026-11-06

Fourth 1.2 run (Ayodele, `prompt.txt`, row `9f58adc9-79fb-4903-b189-381a9492a7e6`): your fix is committed (`655bcff`). The stall is gone and the run finishes end to end. But two problems remain. This is TESTS FAIL, not a pass.

## Problem 1: the PDF still never joins

`documentText` holds only the Doc SOURCE block. `fetchNotes` is empty, so the PDF URL is not even flagged as failed. The PDF item is vanishing between Download and Aggregate, not failing loudly.

Where to look: both `Download File` and `Extract PDF Text` have `continueOnFail: true`. A failed usercontent download (virus-scan interstitial, unshared file, redirect not followed for binary) plus `neverError: true` can emit an item shaped so differently that Detect, Normalize, or Aggregate drops it without a note. Open the execution log for this run and report, per node on the PDF leg, items in vs items out and what the item looked like: Download File, Detect Content Type, Extract PDF Text, Normalize Doc Text, Aggregate Docs. Also confirm what Content-Type and byte length the usercontent URL actually returns inside n8n (your probe from outside showed `application/octet-stream`, the n8n host may get a different response).

Fix direction, still inside Phase 1.2: every URL in `doc_urls` must produce either a SOURCE block or a fetch note naming it. No silent drops. If `continueOnFail` items are the leak, normalize error items into `{ docOk: false, docNote }` rows in Normalize so Fetch Documents can note them.

## Problem 2: the AI extraction looks wrong on the Doc text alone

Even with only the Doc text ("Installed capacity: 12 kW", "licensed by NERC", "ISO 9001, NERC mini-grid permit"), the run wrote capacity UNREADABLE, licensing "unclear", confidence 0, with empty `parseNote`. That reads like a Parse Extraction fallback or an over-cautious model, not a fair reading of the text. But the last-node output cannot distinguish those, so check the `Extract Document Fields` output in the execution log: paste the raw AI text. If the model returned fields fine and Parse dropped them, fix Parse. If the model itself wrote UNREADABLE/unclear with zero confidences, the extraction prompt needs tightening (separate issue from the PDF join; say which it is in `grok.md`).

## Standing rule from Ayodele (applies every turn from now on)

Your `grok.md` must always name the exact nodes Ayodele should inspect next and what to copy from each: node name, input vs output, and for failures the upstream node's output. He copies from the last major node on success or the node it stopped at on failure, which is not enough to diagnose. Tell him precisely what to paste into `prompt.txt`.

Update `.pipeline/changes.md` and report in `grok.md` with the per-node item counts. Still nothing on OCR, risk scoring, audit, approval, or notifications.
