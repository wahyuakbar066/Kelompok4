/** Gabungan seluruh seed data (71 resep khas Sulawesi Selatan). */

const makananUtama = require('./makanan-utama');
const laukIkan = require('./lauk-ikan');
const kudapan = require('./kudapan');
const kueTradisional = require('./kue-tradisional');
const minumanDessert = require('./minuman-dessert');

// Media (video YouTube + thumbnail) yang sudah DIVERIFIKASI via oEmbed resmi
// oleh scripts/fetch-media.js. Resep tanpa media terverifikasi tetap
// video: null + gambar placeholder — tidak ada URL yang dikarang.
let media = {};
try {
  media = require('./media.json');
} catch {
  media = {};
}

const baseRecipes = [
  ...makananUtama,
  ...laukIkan,
  ...kudapan,
  ...kueTradisional,
  ...minumanDessert,
];

const allRecipes = baseRecipes.map((recipe) => {
  const m = media[recipe.slug];
  if (!m || !m.video) return recipe;
  return {
    ...recipe,
    video: m.video,
    image: m.image || recipe.image || null,
  };
});

module.exports = allRecipes;
