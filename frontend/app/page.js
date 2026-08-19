import { getCategories } from '../lib/api';
import RecipeExplorer from '../components/RecipeExplorer';

export const dynamic = 'force-dynamic';

async function loadCategories() {
  try {
    const res = await getCategories();
    return res.items || [];
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const categories = await loadCategories();

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-cocoa-800 via-cocoa-700 to-orange-700 text-cream">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center md:py-24">
          <h1 className="font-display text-4xl font-bold md:text-6xl">
            Rasa <span className="text-orange-300">Sulsel</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm text-cream/85 md:text-lg">
            Jelajahi kekayaan kuliner Sulawesi Selatan — dari Coto Makassar
            yang legendaris, Kapurung dari Tanah Luwu, hingga manisnya Pisang
            Epe di Pantai Losari. Resep lengkap dengan bahan, langkah, gizi,
            sejarah, dan video.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3 text-xs md:text-sm">
            <span className="rounded-full bg-white/10 px-3 py-1.5">🍲 71+ resep autentik</span>
            <span className="rounded-full bg-white/10 px-3 py-1.5">🔎 Pencarian global</span>
            <span className="rounded-full bg-white/10 px-3 py-1.5">🆓 Tanpa login</span>
          </div>
        </div>
      </section>

      {/* Search + daftar */}
      <div className="mx-auto max-w-6xl px-4 py-10">
        <RecipeExplorer categories={categories} />
      </div>
    </div>
  );
}
