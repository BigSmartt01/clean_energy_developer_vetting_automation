/**
 * Phase 3 approval gate, extended in Phase 7 with reviewer identity.
 * No status writes, ever. Detects human Approved/Rejected decisions and
 * builds idempotent Audit Log rows. A reviewer outside REVIEWER_EMAILS
 * is still logged. Pure functions; the n8n Code nodes inline the same
 * logic (they cannot require() this file).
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

function buildApprovalRows(decisions, auditRows, timestamp, reviewerEmails) {
  const ts = timestamp || new Date().toISOString();
  const logged = loggedApprovalIds(auditRows);
  return decisions
    .filter((d) => !logged.has(String(d.application_id || '').trim()))
    .map((d) => {
      const { verified } = classifyReviewer(d, reviewerEmails);
      return {
        timestamp: ts,
        application_id: String(d.application_id || '').trim(),
        developer_name: d.developer_name || '',
        stage: 'approval',
        detail: formatApprovalDetail(d, reviewerEmails),
        decision_source: verified ? 'Human' : 'Human (unverified reviewer)',
        notes: approvalNotes(d, reviewerEmails),
      };
    });
}

module.exports = {
  isSample,
  isDecidedStatus,
  filterApprovalDecisions,
  loggedApprovalIds,
  reviewerAllowList,
  classifyReviewer,
  formatApprovalDetail,
  approvalNotes,
  buildApprovalRows,
};
