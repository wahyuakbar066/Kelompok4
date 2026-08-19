import { getCategories } from '../../lib/api';
import RecipeExplorer from '../../components/RecipeExplorer';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Daftar Makanan',
  description:
    'Daftar lengkap makanan khas Sulawesi Selatan dengan pencarian global dan filter kategori.',
};

export default async function MakananPage({ searchParams }) {
  const sp = await searchParams;
  const initialCategory = sp?.kategori || '';
  let categories = [];
  try {
    const res = await getCategories();
    categories = res.items || [];
  } catch {
    categories = [];
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-center font-display text-3xl font-bold text-cocoa-900">
        Daftar Makanan Khas Sulawesi Selatan
      </h1>
      <p className="mt-2 text-center text-sm text-cocoa-700">
        Cari berdasarkan nama, bahan, daerah, tags, langkah memasak, dan lainnya.
      </p>
      <div className="mt-8">
        <RecipeExplorer categories={categories} initialCategory={initialCategory} />
      </div>
    </div>
  );
}
