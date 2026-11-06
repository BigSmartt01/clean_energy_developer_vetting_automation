# Home PC pickup

Pulled repo continues here. Last commit on office PC is the fifth-run record
plus reviewer verdict. Start with `git pull`, then read in this order:

1. `AGENTS.md` (rules, pipeline, mailboxes)
2. `.pipeline/review.md` (verdict: NEEDS WORK, one open item)
3. `.pipeline/test-results.md` (history of all five runs)
4. `claude.md` (current brief for Grok)
5. `grok.md` (Grok's report + the exact node list to paste into `prompt.txt`)

## Where Phase 1.2 stands

- Committed: `77206bc` (silent-drop flag + prompt tightening).
- Green: Doc path extracts correctly (12 kW, licensed, 0.9, Pass). Missing PDF is honestly flagged in `fetchNotes`.
- Open: the sample PDF yields no item at Aggregate. Next step is Stage 2 (coder): Grok traces the PDF leg per the node list in `grok.md`, Ayodele pastes per-node JSON into `prompt.txt`.
- Paste into Grok CLI: `Read AGENTS.md, .claude/agents/coder.md, .pipeline/spec.md and claude.md, then trace and fix the PDF leg. Update .pipeline/changes.md and report in grok.md, naming the exact nodes Ayodele should inspect next.`
- `prompt.txt` is the standing inbox, do not commit test pastes as spec.

## Playwright MCP on home CLI

Install it there (office session used the browser for Drive + URL checks). Same role: open public links, verify fixtures, never credentials.
