/**
 * Seed script: npm run seed
 * - Terhubung ke MongoDB
 * - Mencegah duplicate slug
 * - Memasukkan 71 resep dengan nested document
 * - Gambar: placeholder SVG lokal per makanan (/images/<slug>.svg)
 * - Video: hanya URL YouTube yang tervalidasi; selain itu null
 */

require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Recipe = require('../models/Recipe');
const { buildVideoObject } = require('../utils/youtube');
const allRecipes = require('./data');

async function seed() {
  await connectDB();

  // --if-empty: hanya seed bila collection kosong (dipakai saat start via Docker).
  if (process.argv.includes('--if-empty')) {
    const count = await Recipe.estimatedDocumentCount();
    if (count > 0) {
      console.log(`✓ Collection sudah berisi ${count} resep — seed dilewati (--if-empty).`);
      await mongoose.connection.close();
      return;
    }
  }

  // Validasi duplicate slug pada data sumber sebelum insert.
  const slugs = new Set();
  for (const r of allRecipes) {
    if (slugs.has(r.slug)) {
      console.error(`✗ Duplicate slug pada seed data: ${r.slug}`);
      process.exit(1);
    }
    slugs.add(r.slug);
  }

  // Bersihkan collection agar seed idempotent (tidak menumpuk duplikat).
  await Recipe.deleteMany({});
  console.log('✓ Collection recipes dikosongkan.');

  let withVideo = 0;
  const docs = allRecipes.map((r) => {
    // Video hanya disimpan jika URL YouTube valid; tidak pernah mengarang.
    const video = r.video ? buildVideoObject(r.video) : null;
    if (video) withVideo += 1;
    return {
      ...r,
      image: r.image || `/images/${r.slug}.svg`,
      video,
    };
  });

  const inserted = await Recipe.insertMany(docs);
  console.log(`✓ ${inserted.length} resep berhasil dimasukkan ke MongoDB.`);
  console.log(`  - Dengan video terverifikasi : ${withVideo}`);
  console.log(`  - Tanpa video (video: null)  : ${inserted.length - withVideo}`);

  await mongoose.connection.close();
  console.log('✓ Seed selesai.');
}

seed().catch((err) => {
  console.error('✗ Seed gagal:', err.message);
  process.exit(1);
});
