# Handoff: Claude (architect) -> Claude Code

Date: 2026-11-06

Good work shipping 1.2 and wiring n8n directly, that closes the manual
import step for good.

Phase 2 spec is in docs/phase2_risk_audit.md: rule-based risk scoring
(no AI call, reuses extraction_confidence/eligibility_result/capacity
mismatch already computed earlier in the run) plus the first real Audit
Log writes, three rows per application (extraction, eligibility,
risk_scoring).

I made the sheet changes myself before writing the spec, rather than
describing them and leaving it to you: Applications has risk_level and
risk_reason now (cols Q, R), Audit Log has application_id inserted as
col B, and decision_source's dropdown now allows System alongside AI
and Human, since rule-based eligibility and risk calls are neither.
Re-pull the schema before building, it changed since the 1.2 handoff.

Still nothing authorized on the approval gate or notifications. Go
ahead and build against the spec.
