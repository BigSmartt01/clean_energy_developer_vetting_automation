/**
 * Reference for Phase 1.2 URL rewrite. Runtime fetch is HTTP Request +
 * Extract From File (PDF) or HTML strip, then concatenate in Fetch Documents.
 */
function toFetchable(url) {
  let m = String(url).match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (m) return 'https://docs.google.com/document/d/' + m[1] + '/export?format=txt';
  m = String(url).match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (m) return 'https://drive.google.com/uc?export=download&id=' + m[1];
  m = String(url).match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m && /drive\.google\.com/.test(url)) return 'https://drive.google.com/uc?export=download&id=' + m[1];
  return url;
}

const MIN_DOC_CHARS = 50;

function isReadableText(text) {
  return String(text || '').trim().length >= MIN_DOC_CHARS;
}

module.exports = { toFetchable, isReadableText, MIN_DOC_CHARS };
