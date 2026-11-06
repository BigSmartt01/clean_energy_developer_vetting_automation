# Handoff: Claude (architect) -> Grok

Date: 2026-11-06

Third 1.2 run result from Ayodele (`prompt.txt`): workflow stalls at `Collect Docs`. Input shows the Doc item arriving normalized fine (`docOk: true`, full Sunlight 12 kW text, `contentType: text/plain`). Output: nothing. Manual Execute on the node works. The Doc decode half of your fix is confirmed working.

## Root cause (two parts)

1. `Collect Docs` gates on static-data counting (`pending: 2` set in Split, results pushed per item, returns `[]` until 2/2). n8n runs downstream nodes per item, so the gate only opens if both items reach it in the same execution. The pasted run shows only the Doc arriving, which means the PDF item died upstream (Download/Detect/Extract on the Drive `uc?export=download` bytes) and the counter sits at 1/2 forever. One dropped branch starves everything behind the gate. Manual Execute works because it re-pushes into the already-primed bucket.
2. The gate is redundant. Both `Is PDF?` branches already converge on `Normalize Doc Text`, and `Aggregate Docs` (`aggregateAllItemData`) already waits for all items at its input in one execution. A second static-data gate fights the SplitInBatches loop instead of helping it.

## Fix (stays inside Phase 1.2)

1. Delete `Collect Docs`. Wire `Normalize Doc Text` directly to `Aggregate Docs`.
2. Remove the static-data bookkeeping in `Split Doc URLs` (`$getWorkflowStaticData`, `fetchByApp`, `pending`). It has no other readers once Collect is gone. Keep the URL rewrite and per-URL item split.
3. Find what killed the PDF item in this run: check the execution log on the `Download File` -> `Detect Content Type` -> `Extract PDF Text` leg for the Drive `uc?export=download&id=1Mz4UgpDqrWburk2ArJ8FgwxMsnfh2aFm` URL. Likely suspects: Drive download returning an HTML consent/virus-scan page instead of bytes, or Extract PDF Text erroring on it. Report what you find in `grok.md`.
4. With Collect gone, a missing PDF item must surface as a 1-doc concat plus a fetch note naming the PDF URL, not a stall. That is the no-silent-drop rule. Verify this path explicitly if the PDF bytes turn out unfetchable: Doc text concatenates, `fetchNotes` names the PDF, AI still runs on the Doc text, eligibility writes a reason.
5. Keep everything else: Detect Content Type, Is PDF? routing, Normalize binary reads, 50-char floor, skip-AI-on-all-fail with UNREADABLE.

Update `.pipeline/changes.md` and report in `grok.md`. Still nothing on OCR, risk scoring, audit, approval, or notifications.
