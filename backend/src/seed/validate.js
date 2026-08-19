/**
 * Validasi seluruh seed data: npm run validate-data
 * Memeriksa jumlah resep, duplicate slug, field kosong, video/videoId invalid.
 * Berjalan tanpa koneksi MongoDB (memeriksa data sumber).
 */

const allRecipes = require('./data');
const { extractYouTubeVideoId, VIDEO_ID_RE } = require('../utils/youtube');

const errors = [];
const warnings = [];

const slugCount = {};
let withVideo = 0;
let withoutVideo = 0;
let invalidVideo = 0;
let withImage = 0;
let withPlaceholder = 0;

for (const r of allRecipes) {
  const label = r.slug || r.name || '(tanpa nama)';

  if (!r.name || !r.name.trim()) errors.push(`${label}: nama kosong`);
  if (!r.slug || !r.slug.trim()) errors.push(`${label}: slug kosong`);
  else slugCount[r.slug] = (slugCount[r.slug] || 0) + 1;
  if (!r.category || !r.category.trim()) errors.push(`${label}: category kosong`);
  if (!r.region || !r.region.trim()) errors.push(`${label}: region kosong`);
  if (!r.description || !r.description.trim()) errors.push(`${label}: description kosong`);
  if (!Array.isArray(r.ingredients) || r.ingredients.length === 0)
    errors.push(`${label}: ingredients kosong`);
  if (!Array.isArray(r.steps) || r.steps.length === 0)
    errors.push(`${label}: steps kosong`);
  if (!Array.isArray(r.tags) || r.tags.length === 0)
    warnings.push(`${label}: tags kosong`);
  if (!['Mudah', 'Sedang', 'Sulit'].includes(r.difficulty))
    errors.push(`${label}: difficulty invalid (${r.difficulty})`);
  if (typeof r.totalTime !== 'number' || r.totalTime < 0)
    errors.push(`${label}: totalTime invalid`);
  if (r.prepTime + r.cookTime !== r.totalTime)
    warnings.push(`${label}: totalTime (${r.totalTime}) != prepTime + cookTime (${r.prepTime + r.cookTime})`);

  // Gambar: null = placeholder fallback (bukan URL palsu).
  if (r.image) withImage += 1;
  else withPlaceholder += 1;

  // Video: null diperbolehkan; jika ada, URL dan videoId wajib valid.
  if (r.video === null || r.video === undefined) {
    withoutVideo += 1;
  } else {
    const id = extractYouTubeVideoId(r.video.url);
    if (!id || (r.video.videoId && !VIDEO_ID_RE.test(r.video.videoId)) || (r.video.videoId && id !== r.video.videoId)) {
      invalidVideo += 1;
      errors.push(`${label}: video/videoId invalid (${r.video.url})`);
    } else {
      withVideo += 1;
    }
  }

  // Nested data NoSQL.
  if (!r.extra) warnings.push(`${label}: extra kosong (nested data tidak ada)`);
}

const duplicates = Object.entries(slugCount).filter(([, c]) => c > 1);

console.log('==============================================');
console.log('       VALIDASI DATA — RASA SULSEL');
console.log('==============================================');
console.log(`Total recipes            : ${allRecipes.length}`);
console.log(`Valid recipes            : ${allRecipes.length - new Set(errors.map((e) => e.split(':')[0])).size}`);
console.log(`Recipes with video       : ${withVideo}`);
console.log(`Recipes without video    : ${withoutVideo}`);
console.log(`Invalid YouTube URL      : ${invalidVideo}`);
console.log(`Recipes with image URL   : ${withImage}`);
console.log(`Recipes using placeholder: ${withPlaceholder}`);
console.log(`Duplicate slug           : ${duplicates.length}`);
if (duplicates.length) {
  duplicates.forEach(([slug, c]) => console.log(`  - ${slug} (${c}x)`));
}
console.log('----------------------------------------------');
if (warnings.length) {
  console.log(`Peringatan (${warnings.length}):`);
  warnings.forEach((w) => console.log(`  ⚠ ${w}`));
}
if (errors.length) {
  console.log(`Error (${errors.length}):`);
  errors.forEach((e) => console.log(`  ✗ ${e}`));
  console.log('==============================================');
  process.exit(1);
} else {
  console.log('✓ Semua data valid.');
  console.log('==============================================');
}
