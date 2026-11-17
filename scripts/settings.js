/**
 * Phase 5: centralized Settings tab fold logic, extended in Phase 6 and
 * Phase 7. Reference logic for the Config (main workflow) Code node.
 * Digest Settings intentionally stays on the Phase 5 fold. It never
 * reads the OCR keys, and it does not fold REQUIRE_VERIFIED_REVIEWER.
 * The Config node inlines a copy of foldSettings (it cannot require()
 * this file). Re-sync the node when this file changes.
 */

const NUMERIC_KEYS = [
  'MIN_CAPACITY_KW',
  'CONFIDENCE_REVIEW_THRESHOLD',
  'RISK_CONFIDENCE_HIGH_FLOOR',
  'RISK_CAPACITY_MISMATCH_MEDIUM_PCT',
  'RISK_CAPACITY_MISMATCH_HIGH_PCT',
  'OCR_MAX_FILE_BYTES',
];

const BOOLEAN_KEYS = [
  'TEST_MODE',
  'APPLICANT_EMAIL_CC_REVIEWERS',
  'NOTIFICATIONS_LIVE',
  'OCR_ENABLED',
  'REQUIRE_VERIFIED_REVIEWER',
];

const STRING_KEYS = ['SHEET_ID', 'TEST_APPLICATION_ID', 'OCR_LANGUAGE'];

const DEFAULTS = {
  MIN_CAPACITY_KW: 5,
  CONFIDENCE_REVIEW_THRESHOLD: 0.6,
  RISK_CONFIDENCE_HIGH_FLOOR: 0.75,
  RISK_CAPACITY_MISMATCH_MEDIUM_PCT: 20,
  RISK_CAPACITY_MISMATCH_HIGH_PCT: 50,
  SHEET_ID: '1_1ShmXRxPUj-cZY1ZoiWr-iK9NwUq2bypWFFs-VlWmg',
  TEST_MODE: false,
  TEST_APPLICATION_ID: '9f58adc9-79fb-4903-b189-381a9492a7e6',
  REVIEWER_EMAILS: ['bigsmartt@protonmail.com', 'ayodelevectar@gmail.com'],
  APPLICANT_EMAIL_CC_REVIEWERS: true,
  NOTIFICATIONS_LIVE: true,
  OCR_ENABLED: false,
  OCR_LANGUAGE: 'eng',
  OCR_MAX_FILE_BYTES: 1048576,
  REQUIRE_VERIFIED_REVIEWER: false,
};

function toBool(value) {
  return value === true || value === 1 || String(value ?? '').trim().toUpperCase() === 'TRUE';
}

function toNum(value, fallback) {
  const s = String(value ?? '').trim();
  if (!s) return fallback;
  const n = Number(s);
  return Number.isFinite(n) ? n : fallback;
}

function parseReviewers(value, fallback) {
  const list = Array.isArray(value) ? value : String(value ?? '').split(',');
  const out = list.map((s) => String(s || '').trim()).filter(Boolean);
  return out.length ? out : fallback.slice();
}

function pickField(row, names) {
  for (const n of names) {
    if (row[n] !== undefined && row[n] !== null && String(row[n]).trim() !== '') return row[n];
  }
  return undefined;
}

function rowEntries(rows) {
  const map = {};
  for (const row of rows) {
    const k = pickField(row, ['key', 'Key', 'KEY', 'setting', 'Setting', 'name', 'Name']);
    if (k === undefined) continue;
    const v = pickField(row, ['value', 'Value', 'VALUE']);
    map[String(k).trim().toUpperCase()] = v === undefined ? '' : v;
  }
  return map;
}

function foldSettings(rows) {
  const map = rowEntries(Array.isArray(rows) ? rows : []);
  const settings = { ...DEFAULTS, REVIEWER_EMAILS: DEFAULTS.REVIEWER_EMAILS.slice() };
  for (const k of NUMERIC_KEYS) {
    if (map[k] !== undefined) settings[k] = toNum(map[k], DEFAULTS[k]);
  }
  for (const k of BOOLEAN_KEYS) {
    if (map[k] !== undefined) settings[k] = toBool(map[k]);
  }
  for (const k of STRING_KEYS) {
    if (map[k] !== undefined) settings[k] = String(map[k]).trim();
  }
  if (map.REVIEWER_EMAILS !== undefined) {
    settings.REVIEWER_EMAILS = parseReviewers(map.REVIEWER_EMAILS, DEFAULTS.REVIEWER_EMAILS);
  }
  return settings;
}

module.exports = {
  NUMERIC_KEYS,
  BOOLEAN_KEYS,
  STRING_KEYS,
  DEFAULTS,
  toBool,
  toNum,
  parseReviewers,
  foldSettings,
};
