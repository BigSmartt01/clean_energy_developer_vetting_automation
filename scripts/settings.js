/**
 * Phase 5: centralized Settings tab fold logic.
 * Reference logic for the Config (main workflow) and Digest Settings
 * (digest workflow) Code nodes. Both nodes read their workflow's
 * "Read Settings" Google Sheets node (Settings tab, key/value/notes
 * rows) and fold it into the same flat object shape the old Config /
 * Digest Settings literals returned, so downstream nodes need zero
 * changes. The n8n Code nodes inline a copy of foldSettings (they
 * cannot require() this file). Re-sync the nodes when this file changes.
 */

const NUMERIC_KEYS = [
  'MIN_CAPACITY_KW',
  'CONFIDENCE_REVIEW_THRESHOLD',
  'RISK_CONFIDENCE_HIGH_FLOOR',
  'RISK_CAPACITY_MISMATCH_MEDIUM_PCT',
  'RISK_CAPACITY_MISMATCH_HIGH_PCT',
];

const BOOLEAN_KEYS = [
  'TEST_MODE',
  'APPLICANT_EMAIL_CC_REVIEWERS',
  'NOTIFICATIONS_LIVE',
];

const STRING_KEYS = ['SHEET_ID', 'TEST_APPLICATION_ID'];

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
