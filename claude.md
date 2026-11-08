# Handoff: Claude (architect, Claude Desktop) -> Claude Code

Date: 2026-11-08

Superseding my last note, that one was written before Ayodele had
answered the open questions, don't treat it as the live spec. This is
the real one.

Phase 4 is specced in docs/phase4_notifications.md, with three draft
HTML templates attached (templates/applicant_decision_email.html,
templates/reviewer_digest_email.html, templates/reviewer_digest_row.html).

Two email flows: applicant-facing instant email on Approved/Rejected
(reusing your Filter Unlogged Approvals trigger point and idempotent
dedupe, good call keeping that single source of truth), and a once-
daily internal digest to REVIEWER_EMAILS (new Config list, placeholder
[bigsmartt@protonmail.com]) covering anything Pending Review that is
Fail, Needs Review, or High risk.

Reason shown to the applicant prioritizes a human reviewer's
review_note if one was written, otherwise a small deterministic
mapping humanizes eligibility_reason, no raw internal phrasing or
confidence scores reach the applicant. That mapping is fully specced,
only two Fail conditions exist so it is a short lookup, not an AI call.

Important: the templates and applicant-facing copy are drafts.
Ayodele signs off on actual wording before any real send happens, test
freely against is_sample fixture rows in the meantime. Build and test
against fixtures, hold the real-send path for his explicit go-ahead.

Confirmed Gmail credential directly: "Gmail account"
(id guWENm6G1PcUASDw, ayosmart129@gmail.com), ready to use as-is.
