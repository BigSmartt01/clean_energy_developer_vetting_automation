/**
 * Phase 4: notification builders. Deterministic, no AI.
 * Reference logic for the Build Applicant Email and Build Digest Email
 * Code nodes. The node jsCode carries a copy of these functions because
 * n8n cannot import repo files at runtime. Re-sync the nodes when this
 * file changes.
 */

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const REASON_CAPACITY_BELOW_MINIMUM = 'The stated project capacity did not meet our minimum capacity requirement for this program.';
const REASON_LICENSING_UNCONFIRMED = 'We were unable to confirm an active license or permit for this project.';
const REASON_APPROVED_DEFAULT = 'Your submission met our eligibility criteria for project capacity and licensing.';
const REASON_FALLBACK = 'Your submission did not meet our eligibility requirements for this program. Please reply to this email if you would like more information.';

const BANNER_APPROVED_COLOR = '#16a34a';
const BANNER_REJECTED_COLOR = '#b45309';
const BADGE_HIGH_COLOR = '#dc2626';
const BADGE_AMBER_COLOR = '#d97706';

function hasCapacityFail(reason) {
  return /capacity[\s\S]*below[\s\S]*minimum/i.test(String(reason || ''));
}

function hasLicensingFail(reason) {
  return /unlicensed/i.test(String(reason || ''));
}

function buildApplicantReason({ status, review_note, eligibility_reason }) {
  const note = String(review_note ?? '').trim();
  if (note) return note;
  if (String(status || '').trim() === 'Approved') return REASON_APPROVED_DEFAULT;
  const reason = String(eligibility_reason || '');
  const parts = [];
  if (hasCapacityFail(reason)) parts.push(REASON_CAPACITY_BELOW_MINIMUM);
  if (hasLicensingFail(reason)) parts.push(REASON_LICENSING_UNCONFIRMED);
  if (parts.length) return parts.join(' ');
  return REASON_FALLBACK;
}

function fillTemplate(template, values) {
  let out = String(template);
  for (const [key, value] of Object.entries(values)) {
    out = out.split('{{' + key + '}}').join(String(value ?? ''));
  }
  return out;
}

function buildApplicantEmail(row, template) {
  const approved = String(row.status || '').trim() === 'Approved';
  const reasonText = buildApplicantReason(row);
  const subject = approved
    ? 'Application Approved - Clean Energy Developer Vetting'
    : 'Update on your application - Clean Energy Developer Vetting';
  const html = fillTemplate(template, {
    SUBJECT: subject,
    BANNER_COLOR: approved ? BANNER_APPROVED_COLOR : BANNER_REJECTED_COLOR,
    BANNER_HEADING: approved ? 'Application Approved' : 'Application Not Approved',
    DEVELOPER_NAME: escapeHtml(row.developer_name),
    INTRO_LINE: approved
      ? 'Good news. Your application has been approved.'
      : 'Thank you for your application. After review, we are unable to approve it at this time.',
    ORGANIZATION: escapeHtml(row.organization),
    PROJECT_TYPE: escapeHtml(row.project_type),
    APPLICATION_ID: escapeHtml(row.application_id),
    REASON_LABEL: 'Reason for this decision',
    REASON_TEXT: escapeHtml(reasonText),
  });
  return { subject, html, reasonText };
}

function isSampleValue(v) {
  return v === true || v === 1 || String(v).trim().toUpperCase() === 'TRUE';
}

function isDigestRow(j) {
  if (isSampleValue(j.is_sample)) return false;
  if (!String(j.application_id ?? '').trim()) return false;
  if (String(j.status ?? '').trim() !== 'Pending Review') return false;
  const elig = String(j.eligibility_result || '').trim();
  const risk = String(j.risk_level || '').trim();
  return elig === 'Fail' || elig === 'Needs Review' || risk === 'High';
}

function filterDigestRows(rows) {
  return rows.filter(isDigestRow);
}

function badgeFor(j) {
  if (String(j.risk_level || '').trim() === 'High') return { text: 'High risk', color: BADGE_HIGH_COLOR };
  if (String(j.eligibility_result || '').trim() === 'Needs Review') return { text: 'Needs review', color: BADGE_AMBER_COLOR };
  return { text: 'Fail', color: BADGE_AMBER_COLOR };
}

function reasonSummaryFor(j) {
  const elig = String(j.eligibility_reason || '').trim();
  const risk = String(j.risk_reason || '').trim();
  if (String(j.risk_level || '').trim() === 'High' && risk) {
    return elig ? elig + '; ' + risk : risk;
  }
  return elig;
}

function buildDigestEmail(rows, rowTemplate, emailTemplate, sheetUrl, settings) {
  if (!rows.length) return null;
  const reviewers = settings && Array.isArray(settings.REVIEWER_EMAILS)
    ? settings.REVIEWER_EMAILS.map((s) => String(s || '').trim()).filter(Boolean)
    : [];
  const live = !!(settings && (settings.NOTIFICATIONS_LIVE === true
    || String(settings.NOTIFICATIONS_LIVE || '').trim().toUpperCase() === 'TRUE'));
  const blocks = rows.map((j) => {
    const badge = badgeFor(j);
    return fillTemplate(rowTemplate, {
      ROW_ACCENT_COLOR: badge.color,
      BADGE_COLOR: badge.color,
      BADGE_TEXT: badge.text,
      DEVELOPER_NAME: escapeHtml(j.developer_name),
      ORGANIZATION: escapeHtml(j.organization),
      PROJECT_TYPE: escapeHtml(j.project_type),
      APPLICATION_ID: escapeHtml(j.application_id),
      REASON_SUMMARY: escapeHtml(reasonSummaryFor(j)),
    });
  }).join('');
  const count = rows.length;
  const subject = count + ' application' + (count === 1 ? '' : 's') + ' awaiting review - Clean Energy Developer Vetting digest';
  const html = fillTemplate(emailTemplate, {
    SUBJECT: subject,
    ROW_COUNT: String(count),
    PLURAL_S: count === 1 ? '' : 's',
    ROW_BLOCKS: blocks,
    SHEET_URL: sheetUrl,
  });
  return { to: reviewers.join(','), subject, html, row_count: count, send_allowed: live && reviewers.length > 0 };
}

module.exports = {
  escapeHtml,
  buildApplicantReason,
  fillTemplate,
  buildApplicantEmail,
  isSampleValue,
  isDigestRow,
  filterDigestRows,
  badgeFor,
  reasonSummaryFor,
  buildDigestEmail,
  REASON_CAPACITY_BELOW_MINIMUM,
  REASON_LICENSING_UNCONFIRMED,
  REASON_APPROVED_DEFAULT,
  REASON_FALLBACK,
  BANNER_APPROVED_COLOR,
  BANNER_REJECTED_COLOR,
  BADGE_HIGH_COLOR,
  BADGE_AMBER_COLOR,
};
