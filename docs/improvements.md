# Improvements and open questions

- Phase 1 PDF text extraction (n8n binary + a text-layer parser) so scanned/permit PDFs are not always UNREADABLE.
- Unique application id column so write-back does not depend on name + org + doc_urls.
- Live n8n import verification against a blank-status test row with a public HTML document URL.
- Later phases: Audit Log writes, risk scoring, approval gate, notifications.
- Confirm who owns form distribution and who reviews `Needs Review` rows.
