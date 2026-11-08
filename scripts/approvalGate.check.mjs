// Simulates the Phase 3 node code paths using the reference script logic.
// Run: node scripts/approvalGate.check.mjs
import {
  filterApprovalDecisions,
  buildApprovalRows,
  formatApprovalDetail,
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
const fresh = buildApprovalRows(decided, auditPhase2, '2026-11-08T00:00:00.000Z');
check('unlogged decisions both emitted', fresh.length === 2, JSON.stringify(fresh.length));
check('shared timestamp', fresh.every((r) => r.timestamp === '2026-11-08T00:00:00.000Z'));
check('stage approval and Human source', fresh.every((r) => r.stage === 'approval' && r.decision_source === 'Human' && r.notes === ''));
check(
  'detail with reviewer and note',
  fresh[0].detail === 'status set to Approved by jane@example.com: capacity and licensing both verified',
  fresh[0].detail
);
check(
  'detail without reviewer or note',
  fresh[1].detail === 'status set to Rejected by (reviewer not recorded)',
  fresh[1].detail
);

// Idempotent case: a1 already logged, only a2 emitted.
const auditWithApproval = auditPhase2.concat([
  { application_id: 'a1', stage: 'approval', decision_source: 'Human' },
]);
const second = buildApprovalRows(decided, auditWithApproval, '2026-11-08T00:01:00.000Z');
check('already-logged decision skipped', second.length === 1 && second[0].application_id === 'a2', JSON.stringify(second.map((r) => r.application_id)));

// Fully logged case: nothing emitted.
const auditAll = auditWithApproval.concat([
  { application_id: 'a2', stage: 'Approval', decision_source: 'Human' },
]);
check('all logged means no rows', buildApprovalRows(decided, auditAll, '2026-11-08T00:02:00.000Z').length === 0);

// Note-only case: reviewer blank, note present.
check(
  'detail with note but no reviewer',
  formatApprovalDetail({ status: 'Approved', reviewed_by: '', review_note: 'late docs arrived' }) ===
    'status set to Approved by (reviewer not recorded): late docs arrived'
);

if (failures) {
  console.error(failures + ' CHECK(S) FAILED');
  process.exit(1);
}
console.log('ALL PHASE 3 NODE-CODE CHECKS PASS');
