/**
 * GLOBAL SEARCH SERVICE
 *
 * Mencari kata kunci pada SELURUH field relevan dokumen Recipe (NoSQL nested):
 *   name, category, region, description, ingredients[], steps[], tags[],
 *   difficulty, video.title, extra.{equipment,tips,servingSuggestion,
 *   history,variations,storage}, dan waktu memasak.
 *
 * Cara kerja:
 *  1. Query dinormalisasi (lowercase, trim, hapus spasi ganda) lalu dipecah
 *     menjadi token. Stopword umum ("resep", "cara", "makanan", dst) diabaikan.
 *  2. Setiap token diubah menjadi regex fuzzy sederhana: setiap huruf boleh
 *     berulang, sehingga "makasar" tetap cocok dengan "Makassar".
 *  3. Kandidat diambil dari MongoDB dengan $or + $regex per token.
 *  4. Hasil diberi skor relevansi per field (name paling tinggi) lalu
 *     diurutkan berdasarkan skor.
 *  5. Token angka seperti "30 menit" dicocokkan dengan totalTime.
 */

const Recipe = require('../models/Recipe');

const STOPWORDS = new Set([
  'resep', 'cara', 'membuat', 'buat', 'makanan', 'masakan', 'khas',
  'menit', 'jam', 'kurang', 'lebih', 'dari', 'yang', 'dan', 'atau',
  'di', 'ke', 'dengan', 'untuk',
]);

// Bobot relevansi per field (name paling penting).
const FIELD_WEIGHTS = [
  { weight: 100, get: (r) => [r.name] },
  { weight: 60, get: (r) => [r.category] },
  { weight: 60, get: (r) => r.tags || [] },
  { weight: 40, get: (r) => (r.ingredients || []).map((i) => `${i.name} ${i.amount}`) },
  { weight: 35, get: (r) => [r.region] },
  { weight: 30, get: (r) => [r.description] },
  { weight: 25, get: (r) => [r.difficulty] },
  { weight: 15, get: (r) => r.steps || [] },
  { weight: 15, get: (r) => (r.video ? [r.video.title] : []) },
  { weight: 10, get: (r) => (r.extra ? r.extra.tips || [] : []) },
  { weight: 10, get: (r) => (r.extra ? r.extra.equipment || [] : []) },
  { weight: 8, get: (r) => (r.extra ? r.extra.variations || [] : []) },
  { weight: 8, get: (r) => (r.extra ? [r.extra.history || ''] : []) },
  { weight: 6, get: (r) => (r.extra ? [r.extra.servingSuggestion || ''] : []) },
  { weight: 6, get: (r) => (r.extra ? [r.extra.storage || ''] : []) },
];

function normalize(q) {
  return (q || '').toLowerCase().trim().replace(/\s+/g, ' ');
}

function tokenize(q) {
  return normalize(q)
    .split(' ')
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Regex fuzzy sederhana: tiap huruf boleh berulang 1+ kali.
 * "makasar" -> /m+a+k+a+s+a+r+/i sehingga cocok dengan "makassar".
 * Hanya untuk token >= 4 huruf agar tidak terlalu agresif.
 */
function tokenToRegex(token) {
  const escaped = escapeRegex(token);
  if (token.length < 4 || /\d/.test(token)) {
    return new RegExp(escaped, 'i');
  }
  const fuzzy = token
    .split('')
    .map((ch) => `${escapeRegex(ch)}+`)
    .join('');
  return new RegExp(`(${escaped}|${fuzzy})`, 'i');
}

/** Ambil angka menit dari query, mis. "30 menit" / "kurang dari 30". */
function extractMinutes(q) {
  const m = normalize(q).match(/(\d{1,3})\s*(menit)?/);
  if (!m || !m[1]) return null;
  const val = parseInt(m[1], 10);
  return Number.isFinite(val) && val > 0 ? val : null;
}

const SEARCH_PATHS = [
  'name', 'category', 'region', 'description', 'difficulty',
  'tags', 'steps', 'ingredients.name', 'ingredients.amount',
  'video.title', 'extra.tips', 'extra.equipment', 'extra.variations',
  'extra.history', 'extra.servingSuggestion', 'extra.storage',
];

/**
 * Global search + filter + pagination.
 * @param {object} opts
 * @param {string} [opts.q] kata kunci pencarian
 * @param {string} [opts.category] filter kategori
 * @param {string} [opts.region] filter daerah (partial match)
 * @param {string} [opts.difficulty] filter kesulitan
 * @param {number} [opts.page]
 * @param {number} [opts.limit]
 */
async function searchRecipes({ q, category, region, difficulty, page = 1, limit = 24 }) {
  const filter = {};
  if (category && category !== 'Semua') filter.category = category;
  if (difficulty) filter.difficulty = difficulty;
  if (region) filter.region = new RegExp(escapeRegex(region), 'i');

  const tokens = tokenize(q);
  const minutes = /menit|cepat/.test(normalize(q)) ? extractMinutes(q) : null;
  const wantsFast = /\bcepat\b/.test(normalize(q));

  // Tanpa kata kunci → hanya filter + pagination langsung di MongoDB.
  if (tokens.length === 0 && !minutes && !wantsFast) {
    const total = await Recipe.countDocuments(filter);
    const items = await Recipe.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  // Kandidat: dokumen yang cocok dengan minimal satu token pada field mana pun.
  const regexes = tokens.map(tokenToRegex);
  const or = [];
  for (const re of regexes) {
    for (const path of SEARCH_PATHS) {
      or.push({ [path]: re });
    }
  }
  const timeCap = minutes || (wantsFast ? 30 : null);
  if (timeCap) or.push({ totalTime: { $lte: timeCap } });

  const candidates = await Recipe.find(
    or.length ? { ...filter, $or: or } : filter
  ).lean();

  // Skoring relevansi per dokumen.
  const scored = [];
  for (const r of candidates) {
    let score = 0;
    let matchedTokens = 0;
    for (const re of regexes) {
      let tokenMatched = false;
      for (const { weight, get } of FIELD_WEIGHTS) {
        const values = get(r).filter(Boolean);
        if (values.some((v) => re.test(String(v)))) {
          score += weight;
          tokenMatched = true;
        }
      }
      if (tokenMatched) matchedTokens += 1;
    }
    // Bonus nama diawali kata kunci → paling relevan.
    if (regexes.length && regexes.every((re) => re.test(r.name))) score += 80;
    // Kecocokan waktu memasak.
    if (timeCap && r.totalTime <= timeCap) {
      score += 20;
      matchedTokens = Math.max(matchedTokens, 1);
    }
    // Minimal separuh token harus cocok (multi-word tidak terlalu kaku).
    const required = Math.max(1, Math.ceil(regexes.length / 2));
    if (matchedTokens >= required && score > 0) {
      scored.push({ recipe: r, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.recipe.name.localeCompare(b.recipe.name));

  const total = scored.length;
  const start = (page - 1) * limit;
  const items = scored.slice(start, start + limit).map((s) => s.recipe);
  return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
}

/**
 * Autocomplete: saran nama makanan dari database berdasarkan prefix/substring.
 */
async function suggestRecipes(q, limit = 8) {
  const norm = normalize(q);
  if (!norm) return [];
  const re = new RegExp(escapeRegex(norm), 'i');
  const items = await Recipe.find(
    { $or: [{ name: re }, { tags: re }, { category: re }] },
    { name: 1, slug: 1, category: 1 }
  )
    .limit(limit * 2)
    .lean();
  // Prioritaskan yang namanya cocok langsung.
  items.sort((a, b) => {
    const am = re.test(a.name) ? 0 : 1;
    const bm = re.test(b.name) ? 0 : 1;
    return am - bm || a.name.localeCompare(b.name);
  });
  return items.slice(0, limit);
}

/**
 * Rekomendasi ketika pencarian tidak menghasilkan apa pun.
 */
async function recommendRecipes(limit = 4) {
  return Recipe.aggregate([
    { $sample: { size: limit } },
    { $project: { name: 1, slug: 1, category: 1, region: 1, image: 1 } },
  ]);
}

module.exports = { searchRecipes, suggestRecipes, recommendRecipes, tokenize };
