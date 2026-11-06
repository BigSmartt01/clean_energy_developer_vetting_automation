/**
 * Stage 3: deterministic eligibility filter. No AI.
 * MIN_CAPACITY_KW and CONFIDENCE_REVIEW_THRESHOLD come from the Config node.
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

function applyEligibility(extracted, config) {
  const minKw = Number(config.MIN_CAPACITY_KW);
  const reviewBelow = Number(config.CONFIDENCE_REVIEW_THRESHOLD);
  const capacityRaw = extracted.extracted_capacity_kw;
  const certsRaw = extracted.extracted_certifications;
  const licenseRaw = String(extracted.extracted_licensing_status || '').trim().toLowerCase();
  const confidence = clampConfidence(extracted.extraction_confidence);

  const failReasons = [];
  const reviewReasons = [];

  const anyUnreadable =
    isUnreadable(capacityRaw) || isUnreadable(certsRaw) || isUnreadable(extracted.extracted_licensing_status);

  if (anyUnreadable) {
    reviewReasons.push('one or more extracted fields are UNREADABLE');
  }

  const capacity = toNumberOrNull(capacityRaw);
  if (!isUnreadable(capacityRaw) && capacity == null) {
    reviewReasons.push('extracted_capacity_kw is not a number');
  } else if (capacity != null && capacity < minKw) {
    failReasons.push(`capacity ${capacity}kW below ${minKw}kW minimum`);
  }

  if (licenseRaw === 'unlicensed') {
    failReasons.push('licensing_status is unlicensed');
  } else if (licenseRaw === 'unclear' || licenseRaw === '') {
    reviewReasons.push('licensing_status is unclear');
  } else if (licenseRaw !== 'licensed' && !isUnreadable(extracted.extracted_licensing_status)) {
    reviewReasons.push(`licensing_status '${licenseRaw}' is not a known value`);
  }

  if (confidence < reviewBelow) {
    reviewReasons.push(`extraction_confidence ${confidence} below ${reviewBelow} threshold`);
  }

  let eligibility_result;
  let eligibility_reason;
  if (failReasons.length) {
    eligibility_result = 'Fail';
    eligibility_reason = failReasons.concat(reviewReasons).join('; ');
  } else if (reviewReasons.length) {
    eligibility_result = 'Needs Review';
    eligibility_reason = reviewReasons.join('; ');
  } else {
    eligibility_result = 'Pass';
    eligibility_reason = `capacity ${capacity}kW meets ${minKw}kW minimum, licensed, confidence ${confidence} at or above ${reviewBelow}`;
  }

  return {
    eligibility_result,
    eligibility_reason,
    status: 'Pending Review',
  };
}

module.exports = { toNumberOrNull, isUnreadable, clampConfidence, applyEligibility };
