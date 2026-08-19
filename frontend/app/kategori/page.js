import Link from 'next/link';
import { getCategories } from '../../lib/api';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Kategori',
  description: 'Kategori makanan khas Sulawesi Selatan di Rasa Sulsel.',
};

const ICONS = {
  'Makanan Utama': '🍲',
  Lauk: '🐟',
  Kudapan: '🍌',
  'Kudapan/Bakar': '🍢',
  'Kue Tradisional': '🍡',
  Minuman: '🥤',
  Dessert: '🍧',
};

export default async function KategoriPage() {
  let categories = [];
  let error = '';
  try {
    const res = await getCategories();
    categories = res.items || [];
  } catch (err) {
    error = err.message || 'Gagal memuat kategori.';
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-center font-display text-3xl font-bold text-cocoa-900">
        Kategori Makanan
      </h1>
      <p className="mt-2 text-center text-sm text-cocoa-700">
        Pilih kategori untuk menjelajahi resep khas Sulawesi Selatan.
      </p>

      {error && (
        <p className="mt-8 text-center text-sm text-red-600">{error}</p>
      )}

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {categories.map((c) => (
          <Link
            key={c.name}
            href={`/makanan?kategori=${encodeURIComponent(c.name)}`}
            className="card-hover rounded-2xl border border-cocoa-100 bg-white p-6 text-center shadow-sm"
          >
            <span className="text-4xl" aria-hidden="true">
              {ICONS[c.name] || '🍽️'}
            </span>
            <h2 className="mt-3 font-display text-lg font-bold text-cocoa-900">
              {c.name}
            </h2>
            <p className="mt-1 text-sm text-cocoa-600">{c.count} resep</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
