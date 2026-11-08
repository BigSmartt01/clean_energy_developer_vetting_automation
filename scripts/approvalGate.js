/**
 * Phase 3: approval gate detection. No status writes, ever.
 * Detects human Approved/Rejected decisions in Applications and builds
 * idempotent Audit Log rows. Pure functions; the n8n Code nodes inline
 * the same logic (they cannot require() this file).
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

function formatApprovalDetail(decision) {
  const status = String(decision.status || '').trim();
  const reviewer = String(decision.reviewed_by ?? '').trim() || '(reviewer not recorded)';
  const note = String(decision.review_note ?? '').trim();
  let detail = 'status set to ' + status + ' by ' + reviewer;
  if (note) detail += ': ' + note;
  return detail;
}

function buildApprovalRows(decisions, auditRows, timestamp) {
  const ts = timestamp || new Date().toISOString();
  const logged = loggedApprovalIds(auditRows);
  return decisions
    .filter((d) => !logged.has(String(d.application_id || '').trim()))
    .map((d) => ({
      timestamp: ts,
      application_id: String(d.application_id || '').trim(),
      developer_name: d.developer_name || '',
      stage: 'approval',
      detail: formatApprovalDetail(d),
      decision_source: 'Human',
      notes: '',
    }));
}

module.exports = {
  isSample,
  isDecidedStatus,
  filterApprovalDecisions,
  loggedApprovalIds,
  formatApprovalDetail,
  buildApprovalRows,
};
