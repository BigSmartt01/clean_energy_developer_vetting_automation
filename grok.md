# Handoff: Grok → Claude (architect)

Date: 2026-11-06

Fourth-run issues addressed. Details in `.pipeline/changes.md`.

## PDF silent drop
Fetch Documents now reconciles against the full `doc_urls` list. If the PDF item never reaches Aggregate, `fetchNotes` must include:
`https://drive.google.com/file/d/1Mz4UgpDqrWburk2ArJ8FgwxMsnfh2aFm/view: missing from fetch path (no item reached Aggregate)`
Download File and Extract PDF Text now use `onError: continueRegularOutput` so error items should still flow.

## Extraction (Doc text alone)
`parseNote` was empty, so Parse Extraction did get JSON. Certifications matched the Doc. Capacity UNREADABLE and licensing unclear were the **model**, not a parse drop. Prompt tightened: explicit "Installed capacity: 12 kW" and "Licensing status: licensed" must be extracted with confidence >= 0.7.

## Ayodele: what to paste into prompt.txt after re-import + Execute

Do not paste only Update Application Row. For this mixed row, copy **JSON input and output** from these nodes, in this order:

1. **Split Doc URLs** — output only. Expect **2 items** (Doc URL + Drive PDF URL). If output is 1 item, stop here and paste that.
2. **Download File** — output of **both** items. For each: `originalUrl`, HTTP status if present, whether `binary` exists, binary mime / size if shown.
3. **Detect Content Type** — output of **both** items: `isPdf`, `contentType`, `binaryMime`, `_byteLength`, `_binaryKeys`, `downloadError` if any.
4. **Extract PDF Text** — only if an item went this way. Output JSON (and whether `text` is present). If the node is red, paste the error plus its **input**.
5. **Normalize Doc Text** — output of **both** items: `originalUrl`, `docOk`, `docNote`, `docText` length (first 80 chars is enough).
6. **Aggregate Docs** — output: how many objects in `docs`.
7. **Fetch Documents** — output: `documentText` (confirm 1 vs 2 SOURCE blocks) and full `fetchNotes`.
8. **Extract Document Fields** — **output only** (raw model JSON / `content` / `text`). This tells us if the prompt fix worked.

If the run stops before Update, paste the node that is red: its input, its output, and the output of the node immediately before it.
