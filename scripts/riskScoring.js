/**
 * Stage 4: rule-based risk scoring. No AI call.
 * Reads values already computed earlier in the run (extraction_confidence,
 * eligibility_result, UNREADABLE fields, stated vs extracted capacity).
 * Thresholds come from the Config node. CONFIDENCE_REVIEW_THRESHOLD is
 * reused as the low confidence floor, no duplicate constant.
 */

function toNumberOrNull(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const s = String(value).replace(/,/g, '').replace(/\s*kW\s*$/i, '').trim();
  if (!s || /^unreadable$/i.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function isUnreadable(value) {
  return String(value ?? '').trim().toUpperCase() === 'UNREADABLE';
}

function clampConfidence(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

function formatPct(n) {
  return String(Math.round(n * 10) / 10);
}

function numOrDefault(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function extractionDetail(item) {
  if (item.fetchFailed === true) return 'fetch failed, UNREADABLE';
  const cap = String(item.extracted_capacity_kw ?? 'UNREADABLE');
  const certs = String(item.extracted_certifications ?? 'UNREADABLE');
  const lic = String(item.extracted_licensing_status ?? 'UNREADABLE');
  const conf = Number(item.extraction_confidence);
  let detail = 'extracted_capacity_kw ' + cap + ', extracted_certifications ' + certs +
    ', extracted_licensing_status ' + lic + ', extraction_confidence ' +
    (Number.isFinite(conf) ? conf : 0);
  // Phase 6 OCR provenance suffix. Fetch Documents counts readable docs
  // recovered via OCR (ocr_doc_count of readable_doc_count). Appended only
  // when OCR rescued at least one doc; never replaces the reason text.
  const ocr = Number(item.ocr_doc_count);
  const total = Number(item.readable_doc_count);
  if (Number.isFinite(ocr) && ocr > 0 && Number.isFinite(total) && total > 0) {
    detail += ' (OCR used for ' + ocr + ' of ' + total + ' docs)';
  }
  return detail;
}

function buildAuditRows(item, timestamp) {
  const ts = timestamp || new Date().toISOString();
  const base = {
    timestamp: ts,
    application_id: String(item.application_id || ''),
    developer_name: item.developer_name || '',
    notes: '',
  };
  return [
    { ...base, stage: 'extraction', detail: extractionDetail(item), decision_source: 'AI' },
    { ...base, stage: 'eligibility', detail: String(item.eligibility_reason || ''), decision_source: 'System' },
    { ...base, stage: 'risk_scoring', detail: String(item.risk_reason || ''), decision_source: 'System' },
  ];
}

function applyRiskScoring(item, config) {
  const lowFloor = numOrDefault(config.CONFIDENCE_REVIEW_THRESHOLD, 0.6);
  const highFloor = numOrDefault(config.RISK_CONFIDENCE_HIGH_FLOOR, 0.75);
  const medPct = numOrDefault(config.RISK_CAPACITY_MISMATCH_MEDIUM_PCT, 20);
  const highPct = numOrDefault(config.RISK_CAPACITY_MISMATCH_HIGH_PCT, 50);

  const confidence = clampConfidence(item.extraction_confidence);
  const eligibility = String(item.eligibility_result || '');
  const anyUnreadable =
    isUnreadable(item.extracted_capacity_kw) ||
    isUnreadable(item.extracted_certifications) ||
    isUnreadable(item.extracted_licensing_status);

  const stated = toNumberOrNull(item.capacity_kw);
  const extracted = toNumberOrNull(item.extracted_capacity_kw);
  let mismatch = null;
  if (!isUnreadable(item.extracted_capacity_kw) && stated != null && stated !== 0 && extracted != null) {
    mismatch = Math.abs(stated - extracted) / Math.abs(stated) * 100;
  }

  const highSignals = [];
  const mediumSignals = [];

  if (eligibility === 'Needs Review') highSignals.push('eligibility_result is Needs Review');
  if (anyUnreadable) highSignals.push('one or more extracted fields are UNREADABLE');
  if (mismatch != null && mismatch > highPct) {
    highSignals.push('capacity mismatch ' + formatPct(mismatch) + '% exceeds ' + highPct +
      '% high threshold (stated ' + stated + 'kW vs extracted ' + extracted + 'kW)');
  }
  if (eligibility === 'Fail') mediumSignals.push('eligibility_result is Fail');
  if (confidence >= lowFloor && confidence < highFloor) {
    mediumSignals.push('extraction_confidence ' + confidence + ' below ' + highFloor + ' comfort floor');
  }
  if (mismatch != null && mismatch >= medPct && mismatch <= highPct) {
    mediumSignals.push('capacity mismatch ' + formatPct(mismatch) + '% within ' + medPct + '-' + highPct +
      '% watch band (stated ' + stated + 'kW vs extracted ' + extracted + 'kW)');
  }

  const signals = highSignals.concat(mediumSignals);
  let risk_level;
  if (highSignals.length) risk_level = 'High';
  else if (mediumSignals.length) risk_level = 'Medium';
  else risk_level = 'Low';

  return {
    risk_level,
    risk_reason: signals.length ? signals.join('; ') : 'no risk signals, clean extraction and eligibility pass',
  };
}

module.exports = { toNumberOrNull, isUnreadable, clampConfidence, formatPct, numOrDefault, extractionDetail, buildAuditRows, applyRiskScoring };
