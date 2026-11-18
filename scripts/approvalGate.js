/**
 * Phase 3 approval gate, extended in Phase 7 with reviewer identity and in
 * Phase 8 with REQUIRE_VERIFIED_REVIEWER enforcement.
 * No status writes, ever. Detects human Approved/Rejected decisions and
 * builds idempotent Audit Log rows. A reviewer outside REVIEWER_EMAILS
 * is still logged. When enforcement is on, an unverified decision is held
 * (stage approval_held, not final) until a verified reviewer confirms it.
 * Pure functions; the n8n Code nodes inline the same logic (they cannot
 * require() this file).
 */

function isSample(value) {
  return value === true || value === 1 || String(value).trim().toUpperCase() === 'TRUE';
}

function isDecidedStatus(value) {
  const s = String(value ?? '').trim();
  return s === 'Approved' || s === 'Rejected';
}

function filterApprovalDecisions(rows) {
  return rows.filter((row) => {
    if (isSample(row.is_sample)) return false;
    if (!String(row.application_id ?? '').trim()) return false;
    return isDecidedStatus(row.status);
  });
}

function loggedApprovalIds(auditRows) {
  const ids = new Set();
  for (const row of auditRows) {
    if (String(row.stage || '').trim().toLowerCase() !== 'approval') continue;
    const id = String(row.application_id || '').trim();
    if (id) ids.add(id);
  }
  return ids;
}

function isEnforced(value) {
  return value === true || value === 1 || String(value ?? '').trim().toUpperCase() === 'TRUE';
}

// Dedupe signature for an unresolved held attempt: application_id + status +
// normalized reviewed_by. review_note is excluded, Phase 7 unverified detail
// ignores it. "Most recent" held row means max parsed timestamp, not order.
function heldSignature(decision) {
  return [
    String(decision.application_id || '').trim(),
    String(decision.status || '').trim(),
    String(decision.reviewed_by == null ? '' : decision.reviewed_by).trim().toLowerCase(),
  ].join('|');
}

function latestHeldSignature(auditRows, applicationId) {
  const id = String(applicationId || '').trim();
  let latestMs = NaN;
  let latestSig = null;
  for (const row of auditRows) {
    if (String(row.stage || '').trim().toLowerCase() !== 'approval_held') continue;
    if (String(row.application_id || '').trim() !== id) continue;
    const ms = new Date(row.timestamp).getTime();
    if (!Number.isFinite(ms)) continue;
    if (Number.isFinite(latestMs) && ms <= latestMs) continue;
    latestMs = ms;
    // Audit Log rows carry no status/reviewed_by columns, so rebuild the
    // signature from detail ("status set to {status} by ...") and notes
    // (Phase 7 raw typed reviewed_by, empty for the blank case).
    const detail = String(row.detail || '');
    const statusMatch = detail.match(/^status set to (\S+) by /);
    const status = statusMatch ? statusMatch[1] : '';
    const reviewer = String(row.notes == null ? '' : row.notes).trim().toLowerCase();
    latestSig = [id, status, reviewer].join('|');
  }
  return latestSig;
}

function reviewerAllowList(reviewerEmails) {
  const list = Array.isArray(reviewerEmails) ? reviewerEmails : String(reviewerEmails ?? '').split(',');
  return list.map((s) => String(s || '').trim().toLowerCase()).filter(Boolean);
}

function classifyReviewer(decision, reviewerEmails) {
  const raw = decision.reviewed_by == null ? '' : String(decision.reviewed_by);
  const reviewer = raw.trim();
  const allow = reviewerAllowList(reviewerEmails);
  const verified = reviewer !== '' && allow.includes(reviewer.toLowerCase());
  return { raw, reviewer, verified };
}

function formatApprovalDetail(decision, reviewerEmails) {
  const status = String(decision.status || '').trim();
  const { reviewer, verified } = classifyReviewer(decision, reviewerEmails);
  if (!verified && !reviewer) {
    return 'status set to ' + status + ' by (reviewer not recorded) — unverified';
  }
  if (!verified) {
    return "status set to " + status + " by '" + reviewer + "' — unverified (not in REVIEWER_EMAILS)";
  }
  const note = String(decision.review_note ?? '').trim();
  let detail = 'status set to ' + status + ' by ' + reviewer;
  if (note) detail += ': ' + note;
  return detail;
}

function approvalNotes(decision, reviewerEmails) {
  const { raw, verified } = classifyReviewer(decision, reviewerEmails);
  if (verified || !raw.trim()) return '';
  return raw;
}

function buildApprovalRows(decisions, auditRows, timestamp, reviewerEmails, requireVerifiedReviewer) {
  const ts = timestamp || new Date().toISOString();
  const enforced = isEnforced(requireVerifiedReviewer);
  const rows = Array.isArray(auditRows) ? auditRows : [];
  const logged = loggedApprovalIds(rows);
  const out = [];
  for (const d of decisions) {
    const id = String(d.application_id || '').trim();
    if (!id || logged.has(id)) continue;
    const { verified } = classifyReviewer(d, reviewerEmails);
    if (verified || !enforced) {
      out.push({
        timestamp: ts,
        application_id: id,
        developer_name: d.developer_name || '',
        stage: 'approval',
        detail: formatApprovalDetail(d, reviewerEmails),
        decision_source: verified ? 'Human' : 'Human (unverified reviewer)',
        notes: approvalNotes(d, reviewerEmails),
      });
      continue;
    }
    // Enforcement on, unverified reviewer: hold unless this exact
    // application_id + status + normalized reviewed_by was already held.
    if (heldSignature(d) === latestHeldSignature(rows, id)) continue;
    out.push({
      timestamp: ts,
      application_id: id,
      developer_name: d.developer_name || '',
      stage: 'approval_held',
      detail: formatApprovalDetail(d, reviewerEmails),
      decision_source: 'Human (unverified reviewer)',
      notes: approvalNotes(d, reviewerEmails),
    });
  }
  return out;
}

module.exports = {
  isSample,
  isDecidedStatus,
  filterApprovalDecisions,
  loggedApprovalIds,
  isEnforced,
  heldSignature,
  latestHeldSignature,
  reviewerAllowList,
  classifyReviewer,
  formatApprovalDetail,
  approvalNotes,
  buildApprovalRows,
};
