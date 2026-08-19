'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { getRecipes, getSuggestions } from '../lib/api';
import RecipeCard from './RecipeCard';

const DIFFICULTIES = ['', 'Mudah', 'Sedang', 'Sulit'];

/**
 * Penjelajah resep: GLOBAL SEARCH + filter kategori/kesulitan + pagination.
 * - Search dikerjakan di backend (MongoDB) terhadap seluruh field recipe:
 *   nama, kategori, daerah, deskripsi, bahan, langkah, tags, difficulty,
 *   video.title, dan nested extra (tips, equipment, history, variations, dll).
 * - Input di-debounce 400ms agar tidak membanjiri API.
 * - Autocomplete diambil dari data nyata MongoDB.
 */
export default function RecipeExplorer({ categories = [], initialCategory = '' }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [difficulty, setDifficulty] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debounceRef = useRef(null);
  const boxRef = useRef(null);

  const load = useCallback(async (params) => {
    setLoading(true);
    setError('');
    try {
      const res = await getRecipes(params);
      setData(res);
    } catch (err) {
      setError(err.message || 'Gagal memuat data. Pastikan backend berjalan.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Muat data setiap search/filter/page berubah (search di-debounce).
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(
      () => load({ search, category, difficulty, page, limit: 12 }),
      search ? 400 : 0
    );
    return () => clearTimeout(debounceRef.current);
  }, [search, category, difficulty, page, load]);

  // Autocomplete dari database (debounce terpisah, min 2 huruf).
  useEffect(() => {
    const q = search.trim();
    const t = setTimeout(async () => {
      if (q.length < 2) {
        setSuggestions([]);
        return;
      }
      try {
        const res = await getSuggestions(q);
        setSuggestions(res.items || []);
      } catch {
        setSuggestions([]);
      }
    }, q.length < 2 ? 0 : 300);
    return () => clearTimeout(t);
  }, [search]);

  // Tutup dropdown saran saat klik di luar.
  useEffect(() => {
    function onClick(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  function handleSearchChange(value) {
    setSearch(value);
    setPage(1);
    setShowSuggestions(true);
  }

  const items = data?.items || [];
  const totalPages = data?.totalPages || 1;

  return (
    <section aria-label="Pencarian dan daftar makanan">
      {/* Search bar */}
      <div className="relative mx-auto max-w-2xl" ref={boxRef}>
        <label htmlFor="search" className="sr-only">
          Cari makanan
        </label>
        <div className="flex items-center rounded-full border border-cocoa-100 bg-white px-4 py-3 shadow-sm focus-within:ring-2 focus-within:ring-orange-400">
          <span aria-hidden="true" className="mr-2 text-lg">🔎</span>
          <input
            id="search"
            type="search"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            placeholder="Cari makanan, bahan, daerah, tags… (misal: pisang, ikan, Makassar)"
            className="w-full bg-transparent text-sm outline-none placeholder:text-cocoa-600/60"
            autoComplete="off"
          />
          {search && (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              aria-label="Hapus pencarian"
              className="ml-2 text-cocoa-600 hover:text-orange-600"
            >
              ✕
            </button>
          )}
        </div>

        {/* Autocomplete dari MongoDB */}
        {showSuggestions && suggestions.length > 0 && (
          <ul className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-cocoa-100 bg-white shadow-lg">
            {suggestions.map((s) => (
              <li key={s.slug}>
                <Link
                  href={`/resep/${s.slug}`}
                  className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-orange-50"
                  onClick={() => setShowSuggestions(false)}
                >
                  <span className="font-medium text-cocoa-900">{s.name}</span>
                  <span className="text-xs text-cocoa-600">{s.category}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Filter */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => { setCategory(''); setPage(1); }}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
            !category ? 'bg-orange-600 text-white' : 'bg-white text-cocoa-800 border border-cocoa-100 hover:bg-orange-50'
          }`}
        >
          Semua
        </button>
        {categories.map((c) => (
          <button
            key={c.name}
            type="button"
            onClick={() => { setCategory(c.name); setPage(1); }}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              category === c.name ? 'bg-orange-600 text-white' : 'bg-white text-cocoa-800 border border-cocoa-100 hover:bg-orange-50'
            }`}
          >
            {c.name} <span className="opacity-60">({c.count})</span>
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-center gap-2">
        <label htmlFor="difficulty" className="text-sm text-cocoa-700">
          Kesulitan:
        </label>
        <select
          id="difficulty"
          value={difficulty}
          onChange={(e) => { setDifficulty(e.target.value); setPage(1); }}
          className="rounded-lg border border-cocoa-100 bg-white px-3 py-1.5 text-sm"
        >
          {DIFFICULTIES.map((d) => (
            <option key={d || 'semua'} value={d}>
              {d || 'Semua'}
            </option>
          ))}
        </select>
      </div>

      {/* Status */}
      <div className="mt-8">
        {loading && (
          <p className="text-center text-sm text-cocoa-600">Memuat resep…</p>
        )}

        {!loading && error && (
          <div className="mx-auto max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="font-semibold text-red-700">Gagal memuat data</p>
            <p className="mt-1 text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Empty state + rekomendasi */}
        {!loading && !error && items.length === 0 && (
          <div className="mx-auto max-w-lg rounded-2xl border border-cocoa-100 bg-white p-8 text-center shadow-sm">
            <p className="text-lg font-semibold text-cocoa-900">
              Maaf, makanan atau informasi yang kamu cari belum ditemukan.
            </p>
            {data?.recommendations?.length > 0 && (
              <>
                <p className="mt-3 text-sm text-cocoa-700">Mungkin kamu mencari:</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {data.recommendations.map((r) => (
                    <Link
                      key={r.slug}
                      href={`/resep/${r.slug}`}
                      className="rounded-full bg-orange-50 px-3 py-1.5 text-sm text-orange-700 hover:bg-orange-100"
                    >
                      {r.name}
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Hasil */}
        {!loading && !error && items.length > 0 && (
          <>
            <p className="mb-4 text-center text-sm text-cocoa-600">
              Menampilkan {items.length} dari {data.total} resep
              {search ? ` untuk “${search}”` : ''}
            </p>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((r) => (
                <RecipeCard key={r.slug} recipe={r} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Navigasi halaman">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className="rounded-lg border border-cocoa-100 bg-white px-4 py-2 text-sm disabled:opacity-40"
                >
                  ← Sebelumnya
                </button>
                <span className="text-sm text-cocoa-700">
                  Halaman {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                  className="rounded-lg border border-cocoa-100 bg-white px-4 py-2 text-sm disabled:opacity-40"
                >
                  Berikutnya →
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  );
}
