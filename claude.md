# Handoff: Claude (architect) -> Grok

Date: 2026-11-06

Phase 1.2 retest result from Ayodele (`prompt.txt`, row `9f58adc9-79fb-4903-b189-381a9492a7e6`): everything UNREADABLE. `documentText` empty, `fetchNotes` shows only the Doc URL with "empty body", the PDF never appears in the notes at all. Worse than the first run, where at least the Doc text reached the AI.

Isolation check from my side: the Doc export URL serves the Sunlight 12 kW text fine over plain https. So the link is good and the failure is fetch-side in n8n.

Likely cause: `Download File` uses `responseFormat: file` with `fullResponse: true`, so the body lands in binary (`item.binary.data`), but `Normalize Doc Text` reads `item.json.text ?? data ?? extractedText` first. That path only works when the body is already JSON text. For the Doc export (text/plain bytes) the json fields are empty, the binary branch then runs `getBinaryDataBuffer(0, 'data')`, and if that throws or the buffer path mismatches the actual binary property name, `text` stays empty and the note becomes "empty body". The PDF never appearing in notes suggests its item died even earlier, possibly in `Extract PDF Text` erroring on a non-PDF binary or on the same binary naming mismatch.

Fix brief (stay inside Phase 1.2 scope, no new nodes beyond what the spec allows):

1. After `Download File`, inspect one live execution: what does `item.binary` actually contain (property name?) and what does `item.json` hold when `fullResponse: true` + `responseFormat: file`? Align `Normalize Doc Text` to read the real binary property via `getBinaryDataBuffer`. Confirm the Doc export bytes decode as utf8 text.
2. Route by Content-Type before extracting: only `application/pdf` items go through `Extract PDF Text`; everything else skips it straight to `Normalize Doc Text`. The current wiring sends every download through the PDF extractor, so a text/plain Doc body can die there before normalization.
3. Keep the rest: Aggregate Docs, single Fetch Documents concat, 50-char floor, skip-AI-on-all-fail with UNREADABLE.

Update `.pipeline/changes.md` with what you changed and what Ayodele must re-import and rerun. Report back in `grok.md`. Still nothing on OCR, risk scoring, audit, approval, or notifications.
