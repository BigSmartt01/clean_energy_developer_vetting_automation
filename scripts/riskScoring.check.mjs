// Simulates the Phase 2 node code paths using the reference script logic.
// Run: node scripts/riskScoring.check.mjs
// Phase 6: OCR provenance suffix appears only when OCR rescued docs.
import { applyRiskScoring, buildAuditRows, extractionDetail } from './riskScoring.js';

const cfg = {
  MIN_CAPACITY_KW: 5,
  CONFIDENCE_REVIEW_THRESHOLD: 0.6,
  RISK_CONFIDENCE_HIGH_FLOOR: 0.75,
  RISK_CAPACITY_MISMATCH_MEDIUM_PCT: 20,
  RISK_CAPACITY_MISMATCH_HIGH_PCT: 50,
};

// Fixture row after Eligibility Filter: extracted 15kW licensed, conf 0.7, Pass, stated 15kW.
const eligibilityItem = {
  application_id: '9f58adc9-79fb-4903-b189-381a9492a7e6',
  developer_name: 'BigSmartt',
  capacity_kw: 15,
  extracted_capacity_kw: 15,
  extracted_certifications: 'SAMPLE',
  extracted_licensing_status: 'licensed',
  extraction_confidence: 0.7,
  eligibility_result: 'Pass',
  eligibility_reason: 'capacity 15kW meets 5kW minimum, licensed, confidence 0.7 at or above 0.6',
  fetchFailed: false,
};

const risk = applyRiskScoring(eligibilityItem, cfg);
console.log('risk:', JSON.stringify(risk));
if (risk.risk_level !== 'Medium') {
  console.error('FAIL: expected Medium (confidence 0.7 in [0.6, 0.75))');
  process.exit(1);
}

const rows = buildAuditRows({ ...eligibilityItem, ...risk }, '2026-11-06T22:00:00.000Z');
console.log('audit rows:', rows.length, rows.map((r) => r.stage + '/' + r.decision_source).join(', '));
if (rows.length !== 3) {
  console.error('FAIL: expected exactly 3 audit rows');
  process.exit(1);
}
const stages = rows.map((r) => r.stage);
if (stages[0] !== 'extraction' || stages[1] !== 'eligibility' || stages[2] !== 'risk_scoring') {
  console.error('FAIL: stage order wrong');
  process.exit(1);
}
if (rows[0].decision_source !== 'AI' || rows[1].decision_source !== 'System' || rows[2].decision_source !== 'System') {
  console.error('FAIL: decision_source wrong');
  process.exit(1);
}
if (rows[1].detail !== eligibilityItem.eligibility_reason || rows[2].detail !== risk.risk_reason) {
  console.error('FAIL: reasons not verbatim');
  process.exit(1);
}
if (!rows.every((r) => r.application_id === eligibilityItem.application_id && r.notes === '')) {
  console.error('FAIL: application_id or notes wrong');
  process.exit(1);
}

// Fetch-failed path: eligibility still runs via Unreadable Fallback, so risk sees UNREADABLE.
const failedItem = {
  application_id: 'failed-1',
  developer_name: 'Failed Dev',
  capacity_kw: 12,
  extracted_capacity_kw: 'UNREADABLE',
  extracted_certifications: 'UNREADABLE',
  extracted_licensing_status: 'UNREADABLE',
  extraction_confidence: 0,
  eligibility_result: 'Needs Review',
  eligibility_reason: 'one or more extracted fields are UNREADABLE; documents unreachable',
  fetchFailed: true,
};
const failedRisk = applyRiskScoring(failedItem, cfg);
console.log('fetch-failed risk:', JSON.stringify(failedRisk));
if (failedRisk.risk_level !== 'High') {
  console.error('FAIL: expected High on UNREADABLE path');
  process.exit(1);
}

// Phase 6: OCR provenance suffix only when OCR rescued docs.
const noOcr = extractionDetail(eligibilityItem);
if (/OCR used for/.test(noOcr)) {
  console.error('FAIL: provenance suffix must not appear without OCR counts: ' + noOcr);
  process.exit(1);
}
const rescued = extractionDetail({ ...eligibilityItem, ocr_doc_count: 1, readable_doc_count: 2 });
if (!rescued.endsWith(' (OCR used for 1 of 2 docs)')) {
  console.error('FAIL: expected provenance suffix, got: ' + rescued);
  process.exit(1);
}
const zeroOcr = extractionDetail({ ...eligibilityItem, ocr_doc_count: 0, readable_doc_count: 2 });
if (/OCR used for/.test(zeroOcr)) {
  console.error('FAIL: zero OCR count must leave detail clean: ' + zeroOcr);
  process.exit(1);
}
const ocrRows = buildAuditRows({ ...eligibilityItem, ...risk, ocr_doc_count: 1, readable_doc_count: 2 }, '2026-11-06T22:00:00.000Z');
if (!ocrRows[0].detail.endsWith(' (OCR used for 1 of 2 docs)') || ocrRows[0].decision_source !== 'AI') {
  console.error('FAIL: audit extraction row must carry suffix with AI source: ' + ocrRows[0].detail);
  process.exit(1);
}
if (ocrRows[1].detail !== eligibilityItem.eligibility_reason || ocrRows[2].detail !== risk.risk_reason) {
  console.error('FAIL: eligibility/risk reasons must stay verbatim with OCR suffix present');
  process.exit(1);
}
console.log('ALL PHASE 2 NODE-CODE CHECKS PASS');
