/**
 * CHAT SERVICE (RAG sederhana dengan Ollama)
 *
 * Alur:
 *  1. Pertanyaan user dipakai untuk mencari resep relevan di MongoDB
 *     (memakai global search service yang sudah ada).
 *  2. Resep-resep relevan dirangkum menjadi "konteks" teks.
 *  3. Konteks + pertanyaan dikirim ke Ollama (model lokal, mis. llama3.2)
 *     sehingga jawaban chatbot selalu berdasarkan data di database.
 */

const Recipe = require('../models/Recipe');
const { searchRecipes } = require('./searchService');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2';

const MAX_CONTEXT_RECIPES = 4;
const MAX_HISTORY = 10;

/** Ubah satu dokumen resep menjadi ringkasan teks untuk konteks LLM. */
function recipeToContext(r) {
  const lines = [
    `### ${r.name} (kategori: ${r.category}, daerah: ${r.region})`,
    `Deskripsi: ${r.description}`,
    `Kesulitan: ${r.difficulty} | Persiapan: ${r.prepTime} menit | Memasak: ${r.cookTime} menit | Total: ${r.totalTime} menit | Porsi: ${r.servings}`,
  ];
  if (Array.isArray(r.ingredients) && r.ingredients.length) {
    lines.push(
      `Bahan: ${r.ingredients.map((i) => `${i.amount} ${i.name}`).join('; ')}`
    );
  }
  if (Array.isArray(r.steps) && r.steps.length) {
    lines.push(`Langkah: ${r.steps.map((s, i) => `${i + 1}) ${s}`).join(' ')}`);
  }
  if (r.extra && r.extra.nutrition) {
    const n = r.extra.nutrition;
    lines.push(
      `Gizi per porsi: kalori ${n.calories ?? '-'} kkal, protein ${n.protein ?? '-'} g, karbohidrat ${n.carbohydrates ?? '-'} g, lemak ${n.fat ?? '-'} g`
    );
  }
  if (r.extra && Array.isArray(r.extra.tips) && r.extra.tips.length) {
    lines.push(`Tips: ${r.extra.tips.join(' | ')}`);
  }
  lines.push(`Link resep: /resep/${r.slug}`);
  return lines.join('\n');
}

/** Cari resep relevan di database untuk dijadikan konteks. */
async function buildContext(question) {
  const { items } = await searchRecipes({ q: question, page: 1, limit: MAX_CONTEXT_RECIPES });

  // Fallback: bila tidak ada yang cocok, ambil beberapa resep populer/awal
  // agar chatbot tetap tahu isi database.
  let recipes = items;
  if (!recipes.length) {
    recipes = await Recipe.find({}).sort({ name: 1 }).limit(MAX_CONTEXT_RECIPES).lean();
  }

  const totalRecipes = await Recipe.countDocuments();
  const categories = await Recipe.distinct('category');

  const header =
    `Database saat ini berisi ${totalRecipes} resep makanan khas Sulawesi Selatan.\n` +
    `Kategori yang tersedia: ${categories.join(', ')}.`;

  return {
    contextText: `${header}\n\nResep yang relevan dengan pertanyaan:\n\n${recipes
      .map(recipeToContext)
      .join('\n\n')}`,
    sources: recipes.map((r) => ({ name: r.name, slug: r.slug, category: r.category })),
  };
}

const SYSTEM_PROMPT = `Kamu adalah "Asisten Rasa Sulsel", chatbot ramah untuk website resep makanan khas Sulawesi Selatan (RASA SULSEL).
Aturan:
- Jawab HANYA berdasarkan data resep yang diberikan pada konteks. Jangan mengarang resep yang tidak ada di database.
- Jawab dalam Bahasa Indonesia yang santai dan singkat.
- Jika user menanyakan resep yang tidak ada di konteks/database, katakan dengan sopan bahwa resep tersebut belum tersedia dan sarankan resep serupa dari konteks.
- Saat menyebut resep, sertakan nama resepnya dengan jelas.
- Boleh menjawab pertanyaan umum seputar masakan Sulawesi Selatan menggunakan info dari konteks (sejarah, tips, gizi, dll).`;

/**
 * Kirim percakapan ke Ollama dan kembalikan jawaban.
 * @param {string} message pesan terbaru user
 * @param {Array<{role:string, content:string}>} history riwayat chat sebelumnya
 */
async function chat(message, history = []) {
  const { contextText, sources } = await buildContext(message);

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .slice(-MAX_HISTORY),
    {
      role: 'user',
      content: `KONTEKS DARI DATABASE:\n${contextText}\n\nPERTANYAAN USER:\n${message}`,
    },
  ];

  let res;
  try {
    res = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages,
        stream: false,
        options: { temperature: 0.3 },
      }),
    });
  } catch (e) {
    const err = new Error(
      'Tidak dapat terhubung ke Ollama. Pastikan Ollama berjalan dan model sudah di-pull.'
    );
    err.status = 503;
    throw err;
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    const err = new Error(
      res.status === 404
        ? `Model "${OLLAMA_MODEL}" belum tersedia di Ollama. Jalankan: ollama pull ${OLLAMA_MODEL}`
        : `Ollama error (${res.status}): ${body.slice(0, 200)}`
    );
    err.status = 502;
    throw err;
  }

  const data = await res.json();
  return {
    reply: (data.message && data.message.content) || 'Maaf, saya tidak bisa menjawab saat ini.',
    model: OLLAMA_MODEL,
    sources,
  };
}

module.exports = { chat };
