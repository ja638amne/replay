// Shared helpers: HTML escaping for emails, text normalisation for search / WTB matching.

/** Escape user-supplied text before inserting it into HTML (emails). React escapes on render, so DB stores raw text. */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Common toy-part synonyms so "arm" also matches "limb", "head" matches "face", etc.
const SYNONYMS = [
  ['arm', 'limb', 'hand'],
  ['leg', 'limb', 'foot', 'feet'],
  ['head', 'face', 'helmet'],
  ['eye', 'eyes', 'visor'],
  ['weapon', 'sword', 'gun', 'rifle', 'blade', 'saber', 'sabre'],
  ['wheel', 'wheels', 'tyre', 'tire'],
  ['figure', 'minifigure', 'minifig', 'fig'],
  ['joint', 'joints', 'connector', 'peg'],
  ['shield', 'armour', 'armor'],
  ['backpack', 'booster', 'thruster'],
  ['transformer', 'transformers'],
  ['lego', 'legos'],
];
const SYN_INDEX = new Map();
SYNONYMS.forEach((group, i) => group.forEach(w => {
  if (!SYN_INDEX.has(w)) SYN_INDEX.set(w, new Set());
  SYN_INDEX.get(w).add(i);
}));

const STOP_WORDS = new Set(['the', 'a', 'an', 'of', 'for', 'and', 'or', 'with', 'set', 'part', 'piece', 'pcs', 'pc']);

/** Lowercase, strip punctuation/diacritics, collapse spaces. */
function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Split into meaningful tokens; crude plural stripping ("arms" -> "arm"). */
function tokenize(text) {
  return normalize(text).split(' ')
    .filter(t => t && !STOP_WORDS.has(t))
    .map(t => (t.length > 3 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t));
}

/** True if two tokens are equal, one is a prefix of the other (≥3 chars), or they share a synonym group. */
function tokensMatch(a, b) {
  if (a === b) return true;
  if (a.length >= 3 && b.length >= 3 && (a.startsWith(b) || b.startsWith(a))) return true;
  const ga = SYN_INDEX.get(a); const gb = SYN_INDEX.get(b);
  if (ga && gb) for (const g of ga) if (gb.has(g)) return true;
  return false;
}

/**
 * Fraction (0..1) of `needle` tokens found in `haystack` text.
 * Used for WTB match scores and search relevance.
 */
function coverage(needle, haystack) {
  const n = tokenize(needle);
  if (!n.length) return 1;
  const h = tokenize(haystack);
  const hit = n.filter(t => h.some(x => tokensMatch(t, x))).length;
  return hit / n.length;
}

const OPPOSITES = [['left', 'right'], ['front', 'back'], ['upper', 'lower'], ['top', 'bottom'], ['inner', 'outer']];

/** True when the request names one side and the item explicitly names the opposite (e.g. "right arm" vs "left arm"). */
function sideConflict(needle, haystack) {
  const n = new Set(tokenize(needle)); const h = new Set(tokenize(haystack));
  return OPPOSITES.some(([a, b]) => (n.has(a) && h.has(b) && !h.has(a)) || (n.has(b) && h.has(a) && !h.has(b)));
}

/** Firestore Timestamp | Date | ISO | {_seconds} -> milliseconds (0 if missing). */
function toMillis(v) {
  if (!v) return 0;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (v.seconds != null) return v.seconds * 1000;
  if (v._seconds != null) return v._seconds * 1000;
  const t = new Date(v).getTime();
  return Number.isNaN(t) ? 0 : t;
}

const round2 = (n) => Math.round(Number(n) * 100) / 100;

module.exports = { escapeHtml, normalize, tokenize, tokensMatch, coverage, sideConflict, toMillis, round2 };
