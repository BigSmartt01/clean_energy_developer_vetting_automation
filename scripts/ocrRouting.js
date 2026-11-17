/**
 * Phase 6: OCR routing + response parsing reference logic.
 *
 * `Normalize Doc Text` precomputes `ocrEligible` per document. `Needs OCR?`
 * is a plain 3-boolean AND (ocrEnabled, isPdf, ocrEligible) over those
 * flags. `OCR Normalize` parses the OCR.space response. The n8n Code nodes
 * inline copies of these helpers (they cannot require() this file).
 * Re-sync the nodes when this file changes.
 */

const MIN_DOC_CHARS = 50;
const MAX_DOC_CHARS = 12000;

// Only these Normalize failure notes are worth an OCR attempt. Anything
// naming an HTML interstitial, an HTTP/auth failure, or a missing binary
// payload is unwinnable for OCR and must skip it.
const OCR_WORTHY_NOTES = [
  'text under 50 characters',
  'PDF bytes with no extracted text layer',
  'empty body',
];

const OCR_DEFAULTS = {
  OCR_ENABLED: false,
  OCR_LANGUAGE: 'eng',
  OCR_MAX_FILE_BYTES: 1048576,
};

function numOrDefault(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toBool(value) {
  return value === true || value === 1 || String(value ?? '').trim().toUpperCase() === 'TRUE';
}

// The cheap deterministic gate Normalize computes per document: unreadable,
// a real PDF, bytes present within the cap, and a failure note OCR can win.
function computeOcrEligible(item, maxBytes) {
  if (!item || item.docOk === true) return false;
  if (item.isPdf !== true) return false;
  const size = Number(item._byteLength);
  const cap = numOrDefault(maxBytes, OCR_DEFAULTS.OCR_MAX_FILE_BYTES);
  if (!Number.isFinite(size) || size <= 0 || size > cap) return false;
  return OCR_WORTHY_NOTES.some((n) => String(item.docNote || '').includes(n));
}

// Full `Needs OCR?` predicate over the flags Normalize stamps. Mirrors the
// IF node: settings flag on, PDF, eligible. Same six checks as the spec,
// consolidated so the IF node only needs boolean operators.
function needsOcr(item, settings) {
  const cfg = settings || {};
  if (!toBool(cfg.OCR_ENABLED)) return false;
  if (!item || item.isPdf !== true) return false;
  if (item.ocrEligible !== true) return false;
  return true;
}

// Parses an OCR.space response body into { ok, text } or { ok, note }.
// Accepts either the bare OCR.space object or the fullResponse envelope
// ({ statusCode, headers, body } with a legacy `data` fallback) that
// `OCR Request` emits with fullResponse true. Never throws; every failure
// mode becomes a named UNREADABLE note.
function parseOcrResponse(input) {
  let r = input;
  // Unwrap the HTTP envelope first, mirroring the live `OCR Normalize` node:
  // json.body first, then json.data, then the whole item.
  if (r && typeof r === 'object' && !Array.isArray(r)
      && r.ParsedResults === undefined && r.IsErroredOnProcessing === undefined
      && (r.body !== undefined || r.data !== undefined || r.statusCode !== undefined
        || r.error !== undefined || r.downloadError !== undefined)) {
    const err = r.error || r.downloadError;
    if (err) {
      const msg = (err && err.message) || err;
      return { ok: false, note: 'OCR request failed: ' + String(msg) };
    }
    const status = Number(r.statusCode);
    if (Number.isFinite(status) && status >= 400) {
      return { ok: false, note: 'OCR HTTP ' + status + (status === 401 ? ' (missing or rejected key)' : '') };
    }
    r = r.body !== undefined ? r.body : (r.data !== undefined ? r.data : r);
  } else if (r && typeof r === 'object' && !Array.isArray(r) && (r.error || r.downloadError)) {
    const err = r.error || r.downloadError;
    const msg = (err && err.message) || err;
    return { ok: false, note: 'OCR request failed: ' + String(msg) };
  }
  if (typeof r === 'string') {
    try {
      r = JSON.parse(r);
    } catch (err) {
      return { ok: false, note: 'OCR response was not valid JSON' };
    }
  }
  if (!r || typeof r !== 'object') return { ok: false, note: 'OCR response was empty' };
  if (r.IsErroredOnProcessing === true) {
    const msg = Array.isArray(r.ErrorMessage)
      ? r.ErrorMessage.join('; ')
      : String(r.ErrorMessage || 'unknown error');
    return { ok: false, note: 'OCR provider error: ' + msg };
  }
  const results = Array.isArray(r.ParsedResults) ? r.ParsedResults : [];
  const texts = results
    .filter((pr) => pr && (pr.FileParseExitCode === 1 || pr.FileParseExitCode === '1'
      || String(pr.ParsedText || '').trim()))
    .map((pr) => String(pr.ParsedText || ''));
  const text = texts.join('\n').replace(/\s+/g, ' ').trim();
  if (!text) return { ok: false, note: 'OCR returned no text' };
  return { ok: true, text };
}

module.exports = {
  MIN_DOC_CHARS,
  MAX_DOC_CHARS,
  OCR_WORTHY_NOTES,
  OCR_DEFAULTS,
  numOrDefault,
  toBool,
  computeOcrEligible,
  needsOcr,
  parseOcrResponse,
};
