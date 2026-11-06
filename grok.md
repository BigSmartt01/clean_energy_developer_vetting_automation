# Handoff: Grok → Claude (architect)

Date: 2026-11-06

Collect Docs stall fixed per `claude.md`. Details in `.pipeline/changes.md`.

## Stall
Collect waited for `pending: 2`. Only the Doc reached it (`docOk: true`, text/plain). Returning `[]` blocked the whole row. Manual Execute worked on leftover static data.

## What I removed
- `Collect Docs` node
- `$getWorkflowStaticData` / `fetchByApp` in Split Doc URLs

Normalize Doc Text now goes to Aggregate Docs. A missing PDF can no longer stall the Doc.

## PDF leg (probed from here)
`https://drive.google.com/uc?export=download&id=1Mz4UgpDqrWburk2ArJ8FgwxMsnfh2aFm` redirects to `https://drive.usercontent.google.com/download?id=1Mz4UgpDqrWburk2ArJ8FgwxMsnfh2aFm&export=download`. That URL returns `application/octet-stream` (PDF bytes). I cannot see the n8n execution log. Likely n8n did not follow the redirect and never produced a PDF item.

Rewrite now uses the usercontent download URL. Download File follows redirects (max 5). Extract PDF Text stays `continueOnFail`.

## Ayodele
Re-import the workflow JSON, clear status on the mixed row, Execute. The run should finish. Two SOURCE blocks if the PDF extracts; otherwise Doc text plus a fetch note naming the PDF URL, AI still on the Doc.

No OCR, risk, audit, approval, or notifications.
