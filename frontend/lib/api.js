/** Helper akses REST API backend RASA SULSEL. */

// Di server (SSR dalam Docker) pakai INTERNAL_API_URL (mis. http://backend:5000),
// di browser pakai NEXT_PUBLIC_API_URL (mis. http://localhost:5000).
export const API_URL =
  (typeof window === 'undefined' && process.env.INTERNAL_API_URL) ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:5000';

async function fetchJSON(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message = (data && data.message) || 'Terjadi kesalahan pada server.';
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return data;
}

/** Ambil daftar resep dengan global search + filter + pagination. */
export function getRecipes({ search = '', category = '', region = '', difficulty = '', page = 1, limit = 24 } = {}) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (category && category !== 'Semua') params.set('category', category);
  if (region) params.set('region', region);
  if (difficulty) params.set('difficulty', difficulty);
  params.set('page', String(page));
  params.set('limit', String(limit));
  return fetchJSON(`/api/recipes?${params.toString()}`, { cache: 'no-store' });
}

/** Ambil satu resep berdasarkan slug. */
export function getRecipeBySlug(slug) {
  return fetchJSON(`/api/recipes/slug/${encodeURIComponent(slug)}`, {
    cache: 'no-store',
  });
}

/** Ambil daftar kategori beserta jumlah resepnya. */
export function getCategories() {
  return fetchJSON('/api/categories', { cache: 'no-store' });
}

/** Autocomplete saran pencarian. */
export function getSuggestions(q) {
  return fetchJSON(`/api/recipes/suggestions?q=${encodeURIComponent(q)}`, {
    cache: 'no-store',
  });
}

/** Kirim pesan ke chatbot AI (Ollama) yang terhubung dengan database resep. */
export function sendChatMessage(message, history = []) {
  return fetchJSON('/api/chat', {
    method: 'POST',
    body: JSON.stringify({ message, history }),
    cache: 'no-store',
  });
}
