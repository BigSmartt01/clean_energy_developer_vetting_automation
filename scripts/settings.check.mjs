// Simulates the Phase 5 settings fold logic. Run: node scripts/settings.check.mjs
import { foldSettings, toBool, toNum, parseReviewers, DEFAULTS } from './settings.js';

let failures = 0;
function check(name, cond, extra) {
  if (cond) {
    console.log('ok: ' + name);
  } else {
    failures += 1;
    console.error('FAIL: ' + name + (extra ? ' -> ' + extra : ''));
  }
}

// Sheet-shaped rows: key/value/notes, strings as the Sheets API returns them.
const sheetRows = [
  { key: 'MIN_CAPACITY_KW', value: '5', notes: '' },
  { key: 'CONFIDENCE_REVIEW_THRESHOLD', value: '0.6', notes: '' },
  { key: 'RISK_CONFIDENCE_HIGH_FLOOR', value: '0.75', notes: '' },
  { key: 'RISK_CAPACITY_MISMATCH_MEDIUM_PCT', value: '20', notes: '' },
  { key: 'RISK_CAPACITY_MISMATCH_HIGH_PCT', value: '50', notes: '' },
  { key: 'SHEET_ID', value: '1_1ShmXRxPUj-cZY1ZoiWr-iK9NwUq2bypWFFs-VlWmg', notes: '' },
  { key: 'TEST_MODE', value: 'FALSE', notes: 'Ayodele confirmed FALSE' },
  { key: 'TEST_APPLICATION_ID', value: '9f58adc9-79fb-4903-b189-381a9492a7e6', notes: '' },
  { key: 'REVIEWER_EMAILS', value: 'bigsmartt@protonmail.com, ayodelevectar@gmail.com', notes: '' },
  { key: 'APPLICANT_EMAIL_CC_REVIEWERS', value: 'TRUE', notes: '' },
  { key: 'NOTIFICATIONS_LIVE', value: 'TRUE', notes: '' },
];

const s = foldSettings(sheetRows);
check('numeric strings cast to numbers', s.MIN_CAPACITY_KW === 5 && s.CONFIDENCE_REVIEW_THRESHOLD === 0.6
  && s.RISK_CONFIDENCE_HIGH_FLOOR === 0.75 && s.RISK_CAPACITY_MISMATCH_MEDIUM_PCT === 20
  && s.RISK_CAPACITY_MISMATCH_HIGH_PCT === 50,
  JSON.stringify(s));
check('TEST_MODE FALSE string folds to false', s.TEST_MODE === false);
check('boolean TRUE strings fold to true', s.APPLICANT_EMAIL_CC_REVIEWERS === true && s.NOTIFICATIONS_LIVE === true);
check('reviewers comma string splits and trims',
  JSON.stringify(s.REVIEWER_EMAILS) === JSON.stringify(['bigsmartt@protonmail.com', 'ayodelevectar@gmail.com']),
  JSON.stringify(s.REVIEWER_EMAILS));
check('sheet id and test id passthrough', s.SHEET_ID === '1_1ShmXRxPUj-cZY1ZoiWr-iK9NwUq2bypWFFs-VlWmg'
  && s.TEST_APPLICATION_ID === '9f58adc9-79fb-4903-b189-381a9492a7e6');
check('flat shape keeps all 15 keys (11 Phase 5 + 3 OCR + reviewer flag)', Object.keys(s).sort().join(',') === Object.keys(DEFAULTS).sort().join(','),
  Object.keys(s).sort().join(','));

// Missing keys fall back to defaults, never undefined.
const sparse = foldSettings([{ key: 'MIN_CAPACITY_KW', value: '7', notes: '' }]);
check('missing numerics fall back to defaults', sparse.CONFIDENCE_REVIEW_THRESHOLD === 0.6 && sparse.MIN_CAPACITY_KW === 7);
check('missing booleans fall back to defaults', sparse.TEST_MODE === false && sparse.NOTIFICATIONS_LIVE === true);
check('missing reviewers fall back to default list',
  JSON.stringify(sparse.REVIEWER_EMAILS) === JSON.stringify(DEFAULTS.REVIEWER_EMAILS));

// Unit corners.
check('toBool accepts true/1/TRUE only', toBool(true) && toBool(1) && toBool('TRUE') && toBool(' true ')
  && !toBool('FALSE') && !toBool('') && !toBool(0) && !toBool(undefined));
check('toNum falls back on garbage', toNum('abc', 5) === 5 && toNum('', 5) === 5 && toNum('0.75', 0) === 0.75);
check('parseReviewers trims, drops empties, handles arrays',
  JSON.stringify(parseReviewers('a@x.com, ,b@y.com ', [])) === JSON.stringify(['a@x.com', 'b@y.com'])
  && JSON.stringify(parseReviewers(['a@x.com', ' '], ['fb@z.com'])) === JSON.stringify(['a@x.com']));
check('unknown keys ignored', foldSettings([{ key: 'NOPE', value: '1' }]).NOPE === undefined);

// Phase 6 OCR keys: booleans parse, numeric casts, missing keys fall back.
const ocrRows = [
  { key: 'OCR_ENABLED', value: 'TRUE', notes: '' },
  { key: 'OCR_LANGUAGE', value: 'fra', notes: '' },
  { key: 'OCR_MAX_FILE_BYTES', value: '524288', notes: '' },
];
const ocr = foldSettings(ocrRows);
check('OCR_ENABLED TRUE folds to true', ocr.OCR_ENABLED === true);
check('OCR_LANGUAGE passes through', ocr.OCR_LANGUAGE === 'fra');
check('OCR_MAX_FILE_BYTES casts to number', ocr.OCR_MAX_FILE_BYTES === 524288);
check('missing OCR keys fall back to disabled defaults',
  sparse.OCR_ENABLED === false && sparse.OCR_LANGUAGE === 'eng' && sparse.OCR_MAX_FILE_BYTES === 1048576,
  JSON.stringify({ a: sparse.OCR_ENABLED, b: sparse.OCR_LANGUAGE, c: sparse.OCR_MAX_FILE_BYTES }));
check('OCR_MAX_FILE_BYTES falls back on garbage', foldSettings([{ key: 'OCR_MAX_FILE_BYTES', value: 'abc' }]).OCR_MAX_FILE_BYTES === 1048576);

// Phase 7: flag is folded and defaults FALSE. Nothing in this phase reads it to block.
check('REQUIRE_VERIFIED_REVIEWER absent falls back to false', sparse.REQUIRE_VERIFIED_REVIEWER === false);
check('REQUIRE_VERIFIED_REVIEWER TRUE folds to true',
  foldSettings([{ key: 'REQUIRE_VERIFIED_REVIEWER', value: 'TRUE' }]).REQUIRE_VERIFIED_REVIEWER === true);
check('REQUIRE_VERIFIED_REVIEWER FALSE string folds to false',
  foldSettings([{ key: 'REQUIRE_VERIFIED_REVIEWER', value: 'FALSE' }]).REQUIRE_VERIFIED_REVIEWER === false);

if (failures) {
  console.error(failures + ' CHECK(S) FAILED');
  process.exit(1);
}
console.log('ALL PHASE 5 SETTINGS CHECKS PASS');
