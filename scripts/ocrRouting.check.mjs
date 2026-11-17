// Simulates the Phase 6 OCR routing + response parsing reference logic.
// Run: node scripts/ocrRouting.check.mjs
import { computeOcrEligible, needsOcr, parseOcrResponse, OCR_DEFAULTS } from './ocrRouting.js';

let failures = 0;
function check(name, cond, extra) {
  if (cond) {
    console.log('ok: ' + name);
  } else {
    failures += 1;
    console.error('FAIL: ' + name + (extra ? ' -> ' + extra : ''));
  }
}

const worthy = {
  docOk: false,
  isPdf: true,
  _byteLength: 1119,
  docNote: 'PDF bytes with no extracted text layer',
};
const enabled = { OCR_ENABLED: true };

// Trigger truth table: worthy PDF goes, everything else skips.
check('worthy PDF goes', needsOcr({ ...worthy, ocrEligible: true }, enabled) === true);
check('good doc passes (docOk true)',
  needsOcr({ ...worthy, docOk: true, ocrEligible: false }, enabled) === false);
check('HTML interstitial skips',
  computeOcrEligible({ ...worthy, docNote: 'Drive download returned HTML interstitial, not file bytes' }, 1048576) === false);
check('HTTP/auth failure skips',
  computeOcrEligible({ ...worthy, docNote: 'HTTP 403' }, 1048576) === false);
check('missing binary skips',
  computeOcrEligible({ ...worthy, _byteLength: undefined }, 1048576) === false);
check('zero-byte file skips',
  computeOcrEligible({ ...worthy, _byteLength: 0 }, 1048576) === false);
check('oversize PDF skips',
  computeOcrEligible({ ...worthy, _byteLength: 1048577 }, 1048576) === false);
check('at-cap size goes',
  computeOcrEligible({ ...worthy, _byteLength: 1048576 }, 1048576) === true);
check('non-PDF skips',
  computeOcrEligible({ ...worthy, isPdf: false }, 1048576) === false);
check('disabled flag skips everything',
  needsOcr({ ...worthy, ocrEligible: true }, { OCR_ENABLED: false }) === false
  && needsOcr({ ...worthy, ocrEligible: true }, {}) === false
  && needsOcr({ ...worthy, ocrEligible: true }, { OCR_ENABLED: 'FALSE' }) === false);
check('string TRUE enables', needsOcr({ ...worthy, ocrEligible: true }, { OCR_ENABLED: 'TRUE' }) === true);
for (const note of ['text under 50 characters', 'PDF bytes with no extracted text layer', 'empty body']) {
  check('worthy note goes: ' + note,
    computeOcrEligible({ ...worthy, docNote: note }, 1048576) === true);
}
check('binary payload missing skips',
  computeOcrEligible({ ...worthy, docNote: 'binary payload missing at Normalize (Detect saw 1119 bytes)' }, 1048576) === false);
check('cap falls back to default when unset',
  computeOcrEligible({ ...worthy, _byteLength: 1048576 }, undefined) === true
  && computeOcrEligible({ ...worthy, _byteLength: 1048577 }, undefined) === false);
check('OCR defaults ship disabled',
  OCR_DEFAULTS.OCR_ENABLED === false && OCR_DEFAULTS.OCR_LANGUAGE === 'eng'
  && OCR_DEFAULTS.OCR_MAX_FILE_BYTES === 1048576);

// OCR.space response parsing.
const goodBody = {
  ParsedResults: [{ FileParseExitCode: 1, ParsedText: '  Installed capacity: 12 kW\nLicensed by NERC  ' }],
  OCRExitCode: 1,
  IsErroredOnProcessing: false,
};
const parsed = parseOcrResponse(goodBody);
check('valid response parses with whitespace collapsed',
  parsed.ok === true && parsed.text === 'Installed capacity: 12 kW Licensed by NERC',
  JSON.stringify(parsed));
check('string body parses too', parseOcrResponse(JSON.stringify(goodBody)).ok === true);
check('provider error becomes named note',
  parseOcrResponse({ IsErroredOnProcessing: true, ErrorMessage: ['Over limit'] }).note === 'OCR provider error: Over limit');
check('empty results become named note',
  parseOcrResponse({ IsErroredOnProcessing: false, ParsedResults: [] }).note === 'OCR returned no text');
check('blank parsed text becomes named note',
  parseOcrResponse({ ParsedResults: [{ FileParseExitCode: 1, ParsedText: '   ' }] }).note === 'OCR returned no text');
check('invalid JSON becomes named note',
  parseOcrResponse('not json{').note === 'OCR response was not valid JSON');
check('empty body becomes named note',
  parseOcrResponse(null).note === 'OCR response was empty');
check('fullResponse envelope body parses',
  parseOcrResponse({ statusCode: 200, headers: {}, body: goodBody }).ok === true
  && parseOcrResponse({ statusCode: 200, headers: {}, body: goodBody }).text === 'Installed capacity: 12 kW Licensed by NERC',
  JSON.stringify(parseOcrResponse({ statusCode: 200, headers: {}, body: goodBody })));
check('string body inside envelope parses',
  parseOcrResponse({ statusCode: 200, body: JSON.stringify(goodBody) }).ok === true);
check('legacy data fallback parses',
  parseOcrResponse({ statusCode: 200, data: goodBody }).ok === true);
check('envelope 401 names missing or rejected key',
  parseOcrResponse({ statusCode: 401, body: goodBody }).note === 'OCR HTTP 401 (missing or rejected key)');
check('envelope 500 names status',
  parseOcrResponse({ statusCode: 500, body: goodBody }).note === 'OCR HTTP 500');
check('envelope error names request failure',
  parseOcrResponse({ error: new Error('socket hang up') }).note === 'OCR request failed: socket hang up');
check('parse never throws', (() => { try { parseOcrResponse(undefined); return true; } catch (e) { return false; } })());

if (failures) {
  console.error(failures + ' CHECK(S) FAILED');
  process.exit(1);
}
console.log('ALL PHASE 6 OCR ROUTING CHECKS PASS');
