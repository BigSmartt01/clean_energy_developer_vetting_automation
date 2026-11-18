import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pkg from './notifications.js';
const {
  escapeHtml,
  buildApplicantReason,
  buildApplicantEmail,
  filterDigestRows,
  unverifiedReviewerLine,
  filterUnverifiedReviewerRows,
  heldReviewerLine,
  heldReviewerHtml,
  filterHeldReviewerRows,
  applyApplicantHold,
  badgeFor,
  reasonSummaryFor,
  buildDigestEmail,
} = pkg;

const dir = path.dirname(fileURLToPath(import.meta.url));
const applicantTemplate = fs.readFileSync(path.join(dir, '..', 'templates', 'applicant_decision_email.html'), 'utf8');
const digestTemplate = fs.readFileSync(path.join(dir, '..', 'templates', 'reviewer_digest_email.html'), 'utf8');
const rowTemplate = fs.readFileSync(path.join(dir, '..', 'templates', 'reviewer_digest_row.html'), 'utf8');

let n = 0;
function check(name, cond) {
  n += 1;
  assert.ok(cond, 'FAILED: ' + name);
  console.log('ok ' + n + ' - ' + name);
}

// 1. HTML escaping covers the interpolated fields
check('escapeHtml encodes angle brackets, ampersand, quotes',
  escapeHtml('<a href="x">&') === '&lt;a href=&quot;x&quot;&gt;&amp;');

// 2. Reviewer note takes priority verbatim, even on Rejected
check('review_note wins verbatim over mapping',
  buildApplicantReason({ status: 'Rejected', review_note: 'Met the chief on site, papers check out.', eligibility_reason: 'capacity 3kW below 5kW minimum' })
  === 'Met the chief on site, papers check out.');

// 3. Approved without note uses the approved default
check('approved without note uses default line',
  buildApplicantReason({ status: 'Approved', review_note: '', eligibility_reason: 'capacity 12kW meets 5kW minimum, licensed, confidence 0.9 at or above 0.6' })
  === 'Your submission met our eligibility criteria for project capacity and licensing.');

// 4-6. Rejected mapping for each Fail condition and both together
check('capacity fail maps to capacity sentence only',
  buildApplicantReason({ status: 'Rejected', review_note: ' ', eligibility_reason: 'capacity 3kW below 5kW minimum' })
  === 'The stated project capacity did not meet our minimum capacity requirement for this program.');
check('licensing fail maps to licensing sentence only',
  buildApplicantReason({ status: 'Rejected', review_note: '', eligibility_reason: 'licensing_status is unlicensed' })
  === 'We were unable to confirm an active license or permit for this project.');
check('both fails combine both sentences in order',
  buildApplicantReason({ status: 'Rejected', review_note: '', eligibility_reason: 'capacity 3kW below 5kW minimum; licensing_status is unlicensed' })
  === 'The stated project capacity did not meet our minimum capacity requirement for this program. We were unable to confirm an active license or permit for this project.');

// 7. Unknown reason falls back to generic line, never leaks raw internal phrasing
const fallback = buildApplicantReason({ status: 'Rejected', review_note: '', eligibility_reason: 'something unexpected 12kW 0.42' });
check('unknown reason falls back without leaking raw text',
  fallback === 'Your submission did not meet our eligibility requirements for this program. Please reply to this email if you would like more information.');

// 8-9. Full email fill per status, no tokens left, values escaped
const approved = buildApplicantEmail({
  status: 'Approved', developer_name: 'Adaeze Okafor', organization: 'Sun & Sons',
  project_type: 'Solar mini-grid', application_id: 'APP-1', review_note: '', eligibility_reason: 'pass line',
}, applicantTemplate);
check('approved email uses green banner and heading, escapes org, no tokens left',
  approved.subject.includes('Approved')
  && approved.html.includes('#16a34a')
  && approved.html.includes('Application Approved')
  && approved.html.includes('Sun &amp; Sons')
  && !approved.html.includes('{{'));
const rejected = buildApplicantEmail({
  status: 'Rejected', developer_name: 'Tunde <b>Bello</b>', organization: 'Harmattan Power',
  project_type: 'Off-grid', application_id: 'APP-2', review_note: '', eligibility_reason: 'licensing_status is unlicensed',
}, applicantTemplate);
check('rejected email uses measured banner, not-approved heading, escapes name, no tokens left',
  rejected.html.includes('#b45309')
  && rejected.html.includes('Application Not Approved')
  && rejected.html.includes('Tunde &lt;b&gt;Bello&lt;/b&gt;')
  && rejected.html.includes('We were unable to confirm an active license')
  && !rejected.html.includes('{{'));

// 10. Digest filter keeps exactly the rows needing attention
const mix = [
  { application_id: 'A1', status: 'Pending Review', is_sample: '', eligibility_result: 'Fail', eligibility_reason: 'capacity 3kW below 5kW minimum', risk_level: 'Medium', risk_reason: 'm' },
  { application_id: 'A2', status: 'Pending Review', is_sample: '', eligibility_result: 'Needs Review', eligibility_reason: 'unclear', risk_level: 'Low', risk_reason: '' },
  { application_id: 'A3', status: 'Pending Review', is_sample: '', eligibility_result: 'Pass', eligibility_reason: 'clean', risk_level: 'High', risk_reason: 'mismatch 94.9%' },
  { application_id: 'A4', status: 'Pending Review', is_sample: '', eligibility_result: 'Pass', eligibility_reason: 'clean', risk_level: 'Low', risk_reason: '' },
  { application_id: 'A5', status: 'Approved', is_sample: '', eligibility_result: 'Fail', eligibility_reason: 'x', risk_level: 'High', risk_reason: 'y' },
  { application_id: 'A6', status: 'Pending Review', is_sample: 'TRUE', eligibility_result: 'Fail', eligibility_reason: 'x', risk_level: 'High', risk_reason: 'y' },
  { application_id: '', status: 'Pending Review', is_sample: '', eligibility_result: 'Fail', eligibility_reason: 'x', risk_level: '', risk_reason: '' },
];
const kept = filterDigestRows(mix).map((r) => r.application_id);
check('digest filter keeps Fail, Needs Review, High risk pending rows only',
  JSON.stringify(kept) === JSON.stringify(['A1', 'A2', 'A3']));

// 11. Badge priority: High risk beats Fail, colors match spec
check('badge priority high red, needs-review amber, fail amber',
  badgeFor(mix[2]).text === 'High risk' && badgeFor(mix[2]).color === '#dc2626'
  && badgeFor(mix[1]).text === 'Needs review' && badgeFor(mix[1]).color === '#d97706'
  && badgeFor(mix[0]).text === 'Fail' && badgeFor(mix[0]).color === '#d97706');

// 12. Reason summary appends risk_reason only for High risk rows
check('reason summary appends risk only on High',
  reasonSummaryFor(mix[2]) === 'clean; mismatch 94.9%'
  && reasonSummaryFor(mix[0]) === 'capacity 3kW below 5kW minimum');

// 13-14. Digest build: counts, pluralization, blocks, sheet link, no tokens left.
// Settings mirror the Digest Settings node (live branch never sees Config).
const liveSettings = { REVIEWER_EMAILS: ['bigsmartt@protonmail.com'], NOTIFICATIONS_LIVE: true, SHEET_ID: 'x' };
const digest = buildDigestEmail(
  filterDigestRows(mix).map((r) => ({ ...r, developer_name: 'Dev ' + r.application_id, organization: 'Org', project_type: 'Solar' })),
  rowTemplate, digestTemplate, 'https://example.test/sheet', liveSettings);
check('digest of 3 rows has plural subject, 3 blocks, sheet link, no tokens left',
  digest.subject === '3 applications awaiting review - Clean Energy Developer Vetting digest'
  && digest.row_count === 3
  && digest.to === 'bigsmartt@protonmail.com'
  && digest.send_allowed === true
  && digest.html.includes('3 applications awaiting review')
  && (digest.html.match(/High risk|Needs review|Fail/g) || []).length >= 3
  && digest.html.includes('https://example.test/sheet')
  && !digest.html.includes('{{')
  && !digest.html.includes('unrecognized reviewer')
  && digest.unverified_count === 0);
const single = buildDigestEmail(
  [{ application_id: 'A1', developer_name: 'Dev', organization: 'Org', project_type: 'Solar', eligibility_result: 'Fail', eligibility_reason: 'r', risk_level: 'Medium', risk_reason: '' }],
  rowTemplate, digestTemplate, 'https://example.test/sheet', liveSettings);
check('digest of 1 row uses singular heading',
  single.subject === '1 application awaiting review - Clean Energy Developer Vetting digest'
  && single.html.includes('1 application awaiting review'));

// 15. Empty digest builds nothing so no email is sent
check('empty digest returns null (send nothing)',
  buildDigestEmail([], rowTemplate, digestTemplate, 'https://example.test/sheet', liveSettings) === null);

// 16. Reviewer note with markup is escaped in the final HTML
const injected = buildApplicantEmail({
  status: 'Approved', developer_name: 'Dev', organization: 'Org',
  project_type: 'Solar', application_id: 'APP-9', review_note: '<script>alert(1)</script>', eligibility_reason: '',
}, applicantTemplate);
check('verbatim reviewer note is HTML-escaped in output',
  injected.html.includes('&lt;script&gt;') && !injected.html.includes('<script>alert'));

// 17-18. Digest Settings mirror gates the send: flag off or no reviewers
// means send_allowed false even with rows (mirrors the Digest Live? IF)
const offSettings = { REVIEWER_EMAILS: ['bigsmartt@protonmail.com'], NOTIFICATIONS_LIVE: false, SHEET_ID: 'x' };
check('NOTIFICATIONS_LIVE false blocks the digest send',
  buildDigestEmail(
    [{ application_id: 'A1', developer_name: 'Dev', organization: 'Org', project_type: 'Solar', eligibility_result: 'Fail', eligibility_reason: 'r', risk_level: 'Medium', risk_reason: '' }],
    rowTemplate, digestTemplate, 'https://example.test/sheet', offSettings).send_allowed === false);
check('empty reviewer list blocks the digest send',
  buildDigestEmail(
    [{ application_id: 'A1', developer_name: 'Dev', organization: 'Org', project_type: 'Solar', eligibility_result: 'Fail', eligibility_reason: 'r', risk_level: 'Medium', risk_reason: '' }],
    rowTemplate, digestTemplate, 'https://example.test/sheet', { REVIEWER_EMAILS: [], NOTIFICATIONS_LIVE: true, SHEET_ID: 'x' }).send_allowed === false);

// 19-22. Phase 7 unverified-reviewer line. Omitted or zero count adds no line.
// A positive count adds one sentence. Empty digest rows still return null.
const oneRow = [{ application_id: 'A1', developer_name: 'Dev', organization: 'Org', project_type: 'Solar', eligibility_result: 'Fail', eligibility_reason: 'r', risk_level: 'Medium', risk_reason: '' }];
const pluralLine = buildDigestEmail(oneRow, rowTemplate, digestTemplate, 'https://example.test/sheet', liveSettings, 2);
check('nonzero unverified count adds the plural line',
  pluralLine.unverified_count === 2
  && pluralLine.html.includes('2 approval decisions in the last 24 hours came from an unrecognized reviewer and should be double-checked.')
  && !pluralLine.html.includes('{{'));
const singularLine = buildDigestEmail(oneRow, rowTemplate, digestTemplate, 'https://example.test/sheet', liveSettings, 1);
check('unverified count of 1 uses the singular line',
  singularLine.html.includes('1 approval decision in the last 24 hours came from an unrecognized reviewer and should be double-checked.')
  && !singularLine.html.includes('1 approval decisions'));
const zeroLine = buildDigestEmail(oneRow, rowTemplate, digestTemplate, 'https://example.test/sheet', liveSettings, 0);
check('zero unverified count adds no line',
  zeroLine.unverified_count === 0 && !zeroLine.html.includes('unrecognized reviewer'));
// Phase 8 point 3 supersedes the Phase 7 send condition: a count alone fires the digest.
check('empty digest with an unverified count now builds instead of null',
  buildDigestEmail([], rowTemplate, digestTemplate, 'https://example.test/sheet', liveSettings, 4) !== null);
check('unverified line helper is empty at zero and singular at one',
  unverifiedReviewerLine(0) === '' && unverifiedReviewerLine(1).indexOf('1 approval decision in') === 0);

const now = new Date('2026-11-17T12:00:00.000Z');
const hour = 60 * 60 * 1000;
const auditSample = [
  { stage: 'approval', decision_source: 'Human (unverified reviewer)', timestamp: new Date(now.getTime() - hour).toISOString(), application_id: 'in' },
  { stage: ' Approval ', decision_source: 'Human (unverified reviewer)', timestamp: new Date(now.getTime() - (23 * hour)).toISOString(), application_id: 'edge' },
  { stage: 'approval', decision_source: 'Human (unverified reviewer)', timestamp: new Date(now.getTime() - (24 * hour)).toISOString(), application_id: 'bound' },
  { stage: 'approval', decision_source: 'Human (unverified reviewer)', timestamp: new Date(now.getTime() - (24 * hour) - 1).toISOString(), application_id: 'old' },
  { stage: 'approval', decision_source: 'Human', timestamp: new Date(now.getTime() - hour).toISOString(), application_id: 'known' },
  { stage: 'extraction', decision_source: 'Human (unverified reviewer)', timestamp: new Date(now.getTime() - hour).toISOString(), application_id: 'extract' },
  { stage: 'approval', decision_source: 'Human (unverified reviewer)', timestamp: 'not-a-date', application_id: 'bad' },
];
const unverifiedKept = filterUnverifiedReviewerRows(auditSample, now).map((r) => r.application_id);
check('unverified filter keeps trailing 24h approval rows only',
  JSON.stringify(unverifiedKept) === JSON.stringify(['in', 'edge', 'bound']));

// Phase 8: held-reviewer line. Helper empty at zero, singular uses is.
check('held line helper empty at zero and singular uses is',
  heldReviewerLine(0) === '' && heldReviewerLine(1) === '1 approval decision in the last 24 hours is on hold pending reviewer verification.');
check('held line plural uses are',
  heldReviewerLine(3) === '3 approval decisions in the last 24 hours are on hold pending reviewer verification.');
check('held html wraps the line and is empty at zero',
  heldReviewerHtml(0) === '' && heldReviewerHtml(1).indexOf('on hold pending reviewer verification') > 0);

// Phase 8: held filter keeps approval_held rows in the trailing window.
const heldSample = [
  { stage: 'approval_held', decision_source: 'Human (unverified reviewer)', timestamp: new Date(now.getTime() - hour).toISOString(), application_id: 'held-in' },
  { stage: 'Approval_Held', decision_source: 'Human (unverified reviewer)', timestamp: new Date(now.getTime() - hour).toISOString(), application_id: 'held-case' },
  { stage: 'approval', decision_source: 'Human (unverified reviewer)', timestamp: new Date(now.getTime() - hour).toISOString(), application_id: 'final-no' },
  { stage: 'approval_held', decision_source: 'Human', timestamp: new Date(now.getTime() - hour).toISOString(), application_id: 'verified-no' },
  { stage: 'approval_held', decision_source: 'Human (unverified reviewer)', timestamp: new Date(now.getTime() - (25 * hour)).toISOString(), application_id: 'held-old' },
];
const heldKept = filterHeldReviewerRows(heldSample, now).map((r) => r.application_id);
check('held filter keeps trailing 24h approval_held rows only',
  JSON.stringify(heldKept) === JSON.stringify(['held-in', 'held-case']));

// Phase 8 test 7: both lines appear independently for different stages.
const bothLines = buildDigestEmail(oneRow, rowTemplate, digestTemplate, 'https://example.test/sheet', liveSettings, 2, 1);
check('digest shows unverified and held lines together',
  bothLines.unverified_count === 2 && bothLines.held_count === 1
  && bothLines.html.includes('came from an unrecognized reviewer')
  && bothLines.html.includes('is on hold pending reviewer verification'));
const heldOnlyLine = buildDigestEmail(oneRow, rowTemplate, digestTemplate, 'https://example.test/sheet', liveSettings, 0, 3);
check('held count alone adds only the held line',
  heldOnlyLine.held_count === 3 && heldOnlyLine.unverified_count === 0
  && heldOnlyLine.html.includes('are on hold pending reviewer verification')
  && !heldOnlyLine.html.includes('unrecognized reviewer'));

// Phase 8 test 8 / point 3: digest fires on a held-only day.
const heldOnlyDay = buildDigestEmail([], rowTemplate, digestTemplate, 'https://example.test/sheet', liveSettings, 0, 1);
check('empty rows with held count still builds a digest',
  heldOnlyDay !== null && heldOnlyDay.row_count === 0 && heldOnlyDay.held_count === 1
  && heldOnlyDay.html.includes('is on hold pending reviewer verification')
  && !heldOnlyDay.html.includes('{{'));
check('empty rows with unverified count still builds a digest',
  buildDigestEmail([], rowTemplate, digestTemplate, 'https://example.test/sheet', liveSettings, 2, 0) !== null);
check('empty rows with both counts zero still returns null',
  buildDigestEmail([], rowTemplate, digestTemplate, 'https://example.test/sheet', liveSettings, 0, 0) === null);

// Phase 8 point 7: applicant hold forces send_allowed false with reason.
const heldEmail = applyApplicantHold({ to: 'a@x.test', send_allowed: true }, 'approval_held');
check('held stage forces send_allowed false with held_reason',
  heldEmail.send_allowed === false && heldEmail.held_reason === 'reviewer not yet verified' && heldEmail.to === 'a@x.test');
check('non-held stage returns the item unchanged',
  applyApplicantHold({ to: 'a@x.test', send_allowed: true }, 'approval').send_allowed === true
  && applyApplicantHold({ to: 'a@x.test', send_allowed: true }, 'approval').held_reason === undefined);
console.log('ALL PASS (' + n + ' assertions)');
