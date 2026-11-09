# Pipeline review: Phase 6 OCR fallback for scanned PDFs

## Checks (local suites plus live execution 240 this turn)

1. Scope holds: fetch path only. The diff touches Normalize (eligibility stamp
   plus binary passthrough), four new OCR nodes, Fetch Documents (two
   counters), Build Audit Rows (suffix), and Config (three keys). Update
   Application Row, eligibility, risk, approval, digest, and applicant nodes
   are untouched. No status writes. Hold.
2. Six checks consolidated without loss: Normalize computes ocrEligible (docOk
   false, real PDF, bytes within cap, worthy note) via the unit-tested helper;
   Needs OCR? ANDs OCR_ENABLED, isPdf, ocrEligible. The truth table covers
   every spec negative (interstitial, HTTP/auth, missing/oversize binary,
   non-PDF, disabled flag). Hold.
3. The one real bug found in self-review is fixed: OCR Normalize first sourced
   Split rows with a first-item fallback, which would misroute rows in
   multi-doc loops. It now pairs by index against the true branch (one output
   per input, alwaysOutputData) and matches originalUrl first, taking the
   paired needy row when the URL was stripped. Never a first-item fallback for
   routing. Hold.
4. No secret in the repo: OCR Request carries no credential, the key path is a
   UI-attached httpHeaderAuth documented in node notes and changes.md, only
   non-secret tunables live in Settings. Ships disabled, so nothing reaches
   the node before Ayodele attaches the key. Hold.
5. Spec conflict resolved per convention (durable wins): Digest Settings stays
   untouched. The working spec suggested a byte-comparable fold; the durable
   spec says Digest Settings is untouched. Implementation follows the durable
   spec, and the working copy now matches. Hold.
6. Grouping restored plus drift fixed, all live via MCP (no re-import asked):
   the 38-node JSON going live had wiped the 3 node groups and the repo JSON
   never carried them, so canvas grouping was gone. Restored Read and Select
   Applications, Risk Scoring and Audit Log, and Approval Gate, and added OCR
   Fallback (scanned PDFs) for the four new nodes. Same pass fixed param
   drift the live-vs-repo diff exposed: Merge OCR Results append mode, OCR
   Request language parameterType formData, Send Applicant Email
   resource/operation/emailType (the Phase 5 Gmail fix, gone missing live).
   Repo JSON re-synced from live (groups, ids, positions): post-sync diff
   ZERO. Hold.
7. Live no-regression confirmed: execution 240 (manual, live sheet, success)
   folded the flat 14-key object with TEST_MODE false and the three OCR keys
   at defaults, Select Unprocessed zero items, approval branch zero new
   decisions. Hold.

## Remaining live gap (Ayodele only)

The TEST_MODE fixture run and the negative run still need the OCR.space
credential attached and the scanned-PDF fixture row created, both Ayodele
steps in the n8n UI. Final sign-off waits on those two runs.

Verdict: SHIP
