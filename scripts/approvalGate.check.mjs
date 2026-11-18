// Simulates the Phase 3 node code paths using the reference script logic.
// Run: node scripts/approvalGate.check.mjs
import {
  filterApprovalDecisions,
  buildApprovalRows,
  formatApprovalDetail,
  loggedApprovalIds,
  latestHeldSignature,
} from './approvalGate.js';

let failures = 0;
function check(name, cond, extra) {
  if (cond) {
    console.log('ok: ' + name);
  } else {
    failures += 1;
    console.error('FAIL: ' + name + (extra ? ' -> ' + extra : ''));
  }
}

const rows = [
  { application_id: 'a1', developer_name: 'Dev One', status: 'Approved', reviewed_by: 'jane@example.com', review_note: 'capacity and licensing both verified', is_sample: 'FALSE' },
  { application_id: 'a2', developer_name: 'Dev Two', status: 'Rejected', reviewed_by: '', review_note: '', is_sample: false },
  { application_id: 'a3', developer_name: 'Dev Three', status: 'Pending Review', reviewed_by: '', review_note: '', is_sample: 'FALSE' },
  { application_id: '', developer_name: 'No Id', status: 'Approved', reviewed_by: 'x', review_note: '', is_sample: 'FALSE' },
  { application_id: 'a5', developer_name: 'Sample', status: 'Approved', reviewed_by: 'x', review_note: '', is_sample: 'TRUE' },
  { application_id: 'a6', developer_name: 'Blank', status: '', reviewed_by: '', review_note: '', is_sample: 'FALSE' },
];

const decided = filterApprovalDecisions(rows);
check('decided filter keeps Approved and Rejected only', decided.length === 2, JSON.stringify(decided.map((d) => d.application_id)));
check('decided ids are a1 and a2', decided.map((d) => d.application_id).join(',') === 'a1,a2');

// Unlogged case: audit log holds only Phase 2 rows, no approval stage.
const auditPhase2 = [
  { application_id: 'a1', stage: 'extraction', decision_source: 'AI' },
  { application_id: 'a1', stage: 'eligibility', decision_source: 'System' },
  { application_id: 'a1', stage: 'risk_scoring', decision_source: 'System' },
];
const allow = ['jane@example.com'];
const fresh = buildApprovalRows(decided, auditPhase2, '2026-11-08T00:00:00.000Z', allow);
check('unlogged decisions both emitted', fresh.length === 2, JSON.stringify(fresh.length));
check('shared timestamp', fresh.every((r) => r.timestamp === '2026-11-08T00:00:00.000Z'));
check('known reviewer stays Human with empty notes', fresh[0].stage === 'approval' && fresh[0].decision_source === 'Human' && fresh[0].notes === '');
check(
  'detail with reviewer and note',
  fresh[0].detail === 'status set to Approved by jane@example.com: capacity and licensing both verified',
  fresh[0].detail
);
check(
  'blank reviewer is unverified and keeps the recorded phrase',
  fresh[1].decision_source === 'Human (unverified reviewer)'
    && fresh[1].notes === ''
    && fresh[1].detail === 'status set to Rejected by (reviewer not recorded) — unverified',
  fresh[1].detail
);

// Idempotent case: a1 already logged, only a2 emitted.
const auditWithApproval = auditPhase2.concat([
  { application_id: 'a1', stage: 'approval', decision_source: 'Human' },
]);
const second = buildApprovalRows(decided, auditWithApproval, '2026-11-08T00:01:00.000Z', allow);
check('already-logged decision skipped', second.length === 1 && second[0].application_id === 'a2', JSON.stringify(second.map((r) => r.application_id)));

// Fully logged case: nothing emitted.
const auditAll = auditWithApproval.concat([
  { application_id: 'a2', stage: 'Approval', decision_source: 'Human' },
]);
check('all logged means no rows', buildApprovalRows(decided, auditAll, '2026-11-08T00:02:00.000Z', allow).length === 0);

// Blank reviewer with a note still uses the unverified string. The note is not appended.
check(
  'blank reviewer detail does not append the note',
  formatApprovalDetail({ status: 'Approved', reviewed_by: '', review_note: 'late docs arrived' }, allow) ===
    'status set to Approved by (reviewer not recorded) — unverified'
);

// Case and surrounding space still match the allow list. Detail uses the trimmed typed value.
const cased = buildApprovalRows(
  [{ application_id: 'a7', developer_name: 'Dev', status: 'Approved', reviewed_by: '  Jane@Example.com  ', review_note: 'ok' }],
  [],
  '2026-11-08T00:03:00.000Z',
  allow
);
check('case-insensitive trim match stays Human', cased.length === 1 && cased[0].decision_source === 'Human' && cased[0].notes === '');
check(
  'matched detail keeps trimmed typed reviewer and note',
  cased[0].detail === 'status set to Approved by Jane@Example.com: ok',
  cased[0].detail
);

// Non-blank mismatch stores the raw typed value and the spec detail. The note is not appended.
const mismatch = buildApprovalRows(
  [{ application_id: 'a8', developer_name: 'Dev', status: 'Rejected', reviewed_by: 'not-a-reviewer', review_note: 'nope' }],
  [],
  '2026-11-08T00:04:00.000Z',
  allow
);
check(
  'mismatch source, raw notes, and detail',
  mismatch.length === 1
    && mismatch[0].decision_source === 'Human (unverified reviewer)'
    && mismatch[0].notes === 'not-a-reviewer'
    && mismatch[0].detail === "status set to Rejected by 'not-a-reviewer' — unverified (not in REVIEWER_EMAILS)",
  JSON.stringify(mismatch[0])
);

// Padded mismatch keeps the untrimmed typed value in notes.
const padded = buildApprovalRows(
  [{ application_id: 'a9', developer_name: 'Dev', status: 'Approved', reviewed_by: '  stranger  ', review_note: '' }],
  [],
  '2026-11-08T00:05:00.000Z',
  allow
);
check(
  'padded mismatch notes stay exactly as entered',
  padded[0].notes === '  stranger  '
    && padded[0].detail === "status set to Approved by 'stranger' — unverified (not in REVIEWER_EMAILS)",
  JSON.stringify(padded[0])
);

// A missing allow list does not treat every reviewer as a match.
const noList = buildApprovalRows(
  [{ application_id: 'a1', developer_name: 'Dev', status: 'Approved', reviewed_by: 'jane@example.com', review_note: 'ok' }],
  [],
  '2026-11-08T00:06:00.000Z'
);
check('missing allow list is unverified', noList[0].decision_source === 'Human (unverified reviewer)' && noList[0].notes === 'jane@example.com');

// Phase 8: enforcement flag off is byte-identical to Phase 7.
const heldOff = buildApprovalRows(
  [{ application_id: 'h1', developer_name: 'Dev', status: 'Approved', reviewed_by: 'stranger', review_note: '' }],
  [],
  '2026-11-18T00:00:00.000Z',
  allow
);
check(
  'flag omitted behaves like false, stage approval',
  heldOff.length === 1 && heldOff[0].stage === 'approval'
  && heldOff[0].decision_source === 'Human (unverified reviewer)',
  JSON.stringify(heldOff)
);

// Phase 8 test 2: first held attempt writes approval_held, stays eligible.
const heldFirst = buildApprovalRows(
  [{ application_id: 'h1', developer_name: 'Dev', status: 'Approved', reviewed_by: 'stranger', review_note: '' }],
  [],
  '2026-11-18T00:01:00.000Z',
  allow,
  true
);
check(
  'flag true holds first unverified attempt',
  heldFirst.length === 1 && heldFirst[0].stage === 'approval_held'
  && heldFirst[0].decision_source === 'Human (unverified reviewer)'
  && heldFirst[0].notes === 'stranger',
  JSON.stringify(heldFirst)
);
check(
  'held row does not count as logged',
  loggedApprovalIds(heldFirst).size === 0
);

// Phase 8 test 3: unchanged signature rerun emits nothing.
const heldRepeat = buildApprovalRows(
  [{ application_id: 'h1', developer_name: 'Dev', status: 'Approved', reviewed_by: ' Stranger ', review_note: '' }],
  heldFirst,
  '2026-11-18T00:02:00.000Z',
  allow,
  true
);
check('unchanged held signature emits nothing', heldRepeat.length === 0, JSON.stringify(heldRepeat));

// Status flip by the same unverified reviewer is a new held row.
const heldFlip = buildApprovalRows(
  [{ application_id: 'h1', developer_name: 'Dev', status: 'Rejected', reviewed_by: 'stranger', review_note: '' }],
  heldFirst,
  '2026-11-18T00:03:00.000Z',
  allow,
  true
);
check(
  'status flip writes a second held row',
  heldFlip.length === 1 && heldFlip[0].stage === 'approval_held'
  && heldFlip[0].detail === "status set to Rejected by 'stranger' — unverified (not in REVIEWER_EMAILS)",
  JSON.stringify(heldFlip)
);

// Phase 8 test 4: note-only edit does not write a new held row.
const heldNoteOnly = buildApprovalRows(
  [{ application_id: 'h1', developer_name: 'Dev', status: 'Approved', reviewed_by: 'stranger', review_note: 'please recheck' }],
  heldFirst,
  '2026-11-18T00:04:00.000Z',
  allow,
  true
);
check('note-only edit emits nothing', heldNoteOnly.length === 0, JSON.stringify(heldNoteOnly));

// Verified reviewer with enforcement on stays final approval.
const heldVerified = buildApprovalRows(
  [{ application_id: 'h2', developer_name: 'Dev', status: 'Approved', reviewed_by: 'jane@example.com', review_note: 'ok' }],
  [],
  '2026-11-18T00:05:00.000Z',
  allow,
  true
);
check(
  'verified reviewer under enforcement is final approval',
  heldVerified.length === 1 && heldVerified[0].stage === 'approval'
  && heldVerified[0].decision_source === 'Human',
  JSON.stringify(heldVerified)
);

// Phase 8 test 6: flag flip true to false releases the held row.
const released = buildApprovalRows(
  [{ application_id: 'h1', developer_name: 'Dev', status: 'Approved', reviewed_by: 'stranger', review_note: '' }],
  heldFirst,
  '2026-11-18T00:06:00.000Z',
  allow,
  false
);
check(
  'flag false releases held row as final approval',
  released.length === 1 && released[0].stage === 'approval'
  && released[0].decision_source === 'Human (unverified reviewer)',
  JSON.stringify(released)
);

// Latest held row wins by timestamp, not sheet order.
const oldHeld = [{ timestamp: '2026-11-18T00:10:00.000Z', application_id: 'h3', stage: 'approval_held', detail: "status set to Approved by 'old-one' — unverified (not in REVIEWER_EMAILS)", decision_source: 'Human (unverified reviewer)', notes: 'old-one' }];
const newHeld = [{ timestamp: '2026-11-18T00:09:00.000Z', application_id: 'h3', stage: 'approval_held', detail: "status set to Approved by 'new-one' — unverified (not in REVIEWER_EMAILS)", decision_source: 'Human (unverified reviewer)', notes: 'new-one' }];
check(
  'most recent held row is max timestamp',
  latestHeldSignature(oldHeld.concat(newHeld), 'h3') === 'h3|Approved|old-one',
  latestHeldSignature(oldHeld.concat(newHeld), 'h3')
);

// Blank reviewed_by still holds under enforcement.
const heldBlank = buildApprovalRows(
  [{ application_id: 'h4', developer_name: 'Dev', status: 'Rejected', reviewed_by: '', review_note: '' }],
  [],
  '2026-11-18T00:07:00.000Z',
  allow,
  'TRUE'
);
check(
  'blank reviewer holds under enforcement',
  heldBlank.length === 1 && heldBlank[0].stage === 'approval_held'
  && heldBlank[0].detail === 'status set to Rejected by (reviewer not recorded) — unverified',
  JSON.stringify(heldBlank)
);
if (failures) {
  console.error(failures + ' CHECK(S) FAILED');
  process.exit(1);
}
console.log('ALL PHASE 3 NODE-CODE CHECKS PASS');
