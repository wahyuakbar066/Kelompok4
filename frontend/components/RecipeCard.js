import Link from 'next/link';
import RecipeImage from './RecipeImage';

/** Kartu makanan pada daftar & hasil pencarian. */
export default function RecipeCard({ recipe }) {
  return (
    <Link
      href={`/resep/${recipe.slug}`}
      className="card-hover group block overflow-hidden rounded-2xl border border-cocoa-100 bg-white shadow-sm"
    >
      <div className="relative h-44 w-full overflow-hidden">
        <RecipeImage
          src={recipe.image}
          alt={`${recipe.name} khas ${recipe.region.split(',')[0]}`}
          name={recipe.name}
          className="h-44 w-full"
        />
        {recipe.video && (
          <span className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-1 text-xs text-white">
            🎥 Video tersedia
          </span>
        )}
      </div>
      <div className="p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-orange-600">
          {recipe.category}
        </p>
        <h3 className="mt-1 font-display text-lg font-bold text-cocoa-900 group-hover:text-orange-700">
          {recipe.name}
        </h3>
        <p className="mt-1 text-xs text-cocoa-600">📍 {recipe.region}</p>
        <p className="mt-2 line-clamp-2 text-sm text-cocoa-800/80">
          {recipe.description}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-cocoa-700">
          <span className="rounded-full bg-cocoa-100 px-2 py-1">
            ⏱ {recipe.totalTime} menit
          </span>
          <span className="rounded-full bg-cocoa-100 px-2 py-1">
            📊 {recipe.difficulty}
          </span>
          <span className="rounded-full bg-cocoa-100 px-2 py-1">
            🍽 {recipe.servings} porsi
          </span>
        </div>
        {recipe.tags && recipe.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {recipe.tags.slice(0, 3).map((t) => (
              <span key={t} className="rounded bg-orange-50 px-1.5 py-0.5 text-[11px] text-orange-700">
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
