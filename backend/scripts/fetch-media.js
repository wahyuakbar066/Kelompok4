/**
 * fetch-media.js
 * Mencari video YouTube NYATA untuk tiap resep lalu MEMVERIFIKASI-nya
 * melalui endpoint oEmbed resmi YouTube (tanpa API key).
 * Tidak ada URL yang dikarang: hanya video yang lolos verifikasi oEmbed
 * DAN judulnya mengandung kata kunci nama masakan yang disimpan.
 * Thumbnail video (URL resmi i.ytimg.com) dipakai sebagai gambar resep,
 * sehingga gambar dijamin sesuai dengan nama masakan.
 *
 * Hasil disimpan ke: src/seed/data/media.json
 * Jalankan: node scripts/fetch-media.js
 */

const fs = require('fs');
const path = require('path');
const allRecipes = require('../src/seed/data/index');

const OUT_FILE = path.join(__dirname, '..', 'src', 'seed', 'data', 'media.json');
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const STOPWORDS = new Set(['khas', 'es', 'kue', 'sop', 'nasi', 'ikan', 'ayam', 'goreng', 'bakar']);

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Kata kunci utama dari nama resep (kata terpanjang yang bukan kata umum). */
function keyTokens(name) {
  const words = name
    .toLowerCase()
    .replace(/[^a-z\s-]/g, '')
    .split(/[\s-]+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  return words.length ? words : [name.toLowerCase().trim()];
}

/** Ambil kandidat videoId dari halaman hasil pencarian YouTube. */
async function searchYouTube(query) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: {
      'accept-language': 'id-ID,id;q=0.9,en;q=0.8',
      'user-agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
    },
  });
  if (!res.ok) return [];
  const html = await res.text();
  const ids = [];
  const re = /"videoRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"/g;
  let m;
  while ((m = re.exec(html)) !== null && ids.length < 5) {
    if (!ids.includes(m[1])) ids.push(m[1]);
  }
  return ids;
}

/** Verifikasi videoId via oEmbed resmi YouTube. Mengembalikan {title, thumbnail} atau null. */
async function verifyOEmbed(videoId) {
  const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(
    `https://www.youtube.com/watch?v=${videoId}`
  )}&format=json`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  if (!data || !data.title) return null;
  return { title: data.title, thumbnail: data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` };
}

async function findMediaForRecipe(recipe) {
  const tokens = keyTokens(recipe.name);
  const query = `resep ${recipe.name}`;
  const candidates = await searchYouTube(query);
  for (const id of candidates) {
    if (!VIDEO_ID_RE.test(id)) continue;
    const meta = await verifyOEmbed(id);
    if (!meta) continue;
    const title = meta.title.toLowerCase();
    // Judul harus mengandung minimal satu kata kunci nama masakan.
    if (!tokens.some((t) => title.includes(t))) continue;
    return {
      video: {
        platform: 'youtube',
        url: `https://www.youtube.com/watch?v=${id}`,
        videoId: id,
        title: meta.title,
      },
      image: meta.thumbnail,
    };
  }
  return null;
}

async function main() {
  const existing = fs.existsSync(OUT_FILE) ? JSON.parse(fs.readFileSync(OUT_FILE, 'utf8')) : {};
  const media = { ...existing };
  let found = 0;
  let skipped = 0;
  let missing = 0;

  for (const recipe of allRecipes) {
    if (media[recipe.slug] && media[recipe.slug].video) {
      skipped += 1;
      continue;
    }
    try {
      const result = await findMediaForRecipe(recipe);
      if (result) {
        media[recipe.slug] = result;
        found += 1;
        console.log(`✓ ${recipe.name} → ${result.video.videoId} | ${result.video.title}`);
      } else {
        missing += 1;
        console.log(`– ${recipe.name} → tidak ditemukan video terverifikasi (tetap null)`);
      }
    } catch (err) {
      missing += 1;
      console.log(`! ${recipe.name} → gagal: ${err.message}`);
    }
    await sleep(1200);
  }

  fs.writeFileSync(OUT_FILE, `${JSON.stringify(media, null, 2)}\n`, 'utf8');
  console.log('\n==============================');
  console.log(`Ditemukan & terverifikasi : ${found}`);
  console.log(`Sudah ada (dilewati)      : ${skipped}`);
  console.log(`Tidak ditemukan (null)    : ${missing}`);
  console.log(`Disimpan ke               : ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
