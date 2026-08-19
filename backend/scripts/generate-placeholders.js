/**
 * Generator gambar placeholder SVG per makanan.
 * Jalankan: node scripts/generate-placeholders.js
 *
 * Placeholder ini JELAS bertuliskan nama makanan + label "Ilustrasi" —
 * bukan foto asli dan bukan URL palsu. Bila tersedia foto asli yang legal,
 * cukup ganti file /frontend/public/images/<slug>.svg dengan <slug>.jpg
 * dan perbarui field image pada seed data.
 */

const fs = require('fs');
const path = require('path');
const allRecipes = require('../src/seed/data');

const OUT_DIR = path.join(__dirname, '..', '..', 'frontend', 'public', 'images');

const PALETTES = [
  ['#7C2D12', '#EA580C'],
  ['#78350F', '#D97706'],
  ['#7F1D1D', '#DC2626'],
  ['#713F12', '#CA8A04'],
  ['#365314', '#65A30D'],
  ['#1C1917', '#78716C'],
];

const CATEGORY_ICONS = {
  'Makanan Utama': '🍲',
  Lauk: '🐟',
  Kudapan: '🍌',
  'Kudapan/Bakar': '🍢',
  'Kue Tradisional': '🍡',
  Minuman: '🥤',
  Dessert: '🍧',
};

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

fs.mkdirSync(OUT_DIR, { recursive: true });

let count = 0;
for (const r of allRecipes) {
  const [c1, c2] = PALETTES[count % PALETTES.length];
  const icon = CATEGORY_ICONS[r.category] || '🍽️';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" role="img" aria-label="${esc(r.name)} (ilustrasi)">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#g)"/>
  <circle cx="400" cy="250" r="120" fill="rgba(255,255,255,0.12)"/>
  <text x="400" y="290" font-size="110" text-anchor="middle">${icon}</text>
  <text x="400" y="430" font-family="Georgia, serif" font-size="44" font-weight="bold" fill="#FFF7ED" text-anchor="middle">${esc(r.name)}</text>
  <text x="400" y="475" font-family="Arial, sans-serif" font-size="22" fill="rgba(255,247,237,0.85)" text-anchor="middle">${esc(r.region.split(',')[0])} · Ilustrasi</text>
</svg>
`;
  fs.writeFileSync(path.join(OUT_DIR, `${r.slug}.svg`), svg, 'utf8');
  count += 1;
}

console.log(`✓ ${count} gambar placeholder SVG dibuat di ${OUT_DIR}`);
