import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getRecipeBySlug } from '../../../lib/api';
import RecipeImage from '../../../components/RecipeImage';
import YouTubePlayer from '../../../components/YouTubePlayer';

export const dynamic = 'force-dynamic';

async function loadRecipe(slug) {
  try {
    const res = await getRecipeBySlug(slug);
    return res.item;
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const recipe = await loadRecipe(slug).catch(() => null);
  if (!recipe) {
    return { title: 'Makanan tidak ditemukan' };
  }
  return {
    title: recipe.name,
    description: `Resep dan cara membuat ${recipe.name} khas ${recipe.region}. ${recipe.description.slice(0, 120)}`,
  };
}

function InfoBadge({ label, value }) {
  return (
    <div className="rounded-xl bg-white p-3 text-center shadow-sm border border-cocoa-100">
      <p className="text-xs text-cocoa-600">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-cocoa-900">{value}</p>
    </div>
  );
}

function Section({ title, icon, children }) {
  return (
    <section className="rounded-2xl border border-cocoa-100 bg-white p-5 shadow-sm">
      <h2 className="font-display text-xl font-bold text-cocoa-900">
        <span aria-hidden="true" className="mr-2">{icon}</span>
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default async function RecipeDetailPage({ params }) {
  const { slug } = await params;
  const recipe = await loadRecipe(slug);
  if (!recipe) notFound();

  const extra = recipe.extra || {};
  const nutrition = extra.nutrition;

  return (
    <article className="mx-auto max-w-4xl px-4 py-8">
      {/* Breadcrumb */}
      <nav className="text-sm text-cocoa-600" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-orange-600">Beranda</Link>
        <span className="mx-1">/</span>
        <Link href="/makanan" className="hover:text-orange-600">Makanan</Link>
        <span className="mx-1">/</span>
        <span className="text-cocoa-900">{recipe.name}</span>
      </nav>

      {/* Gambar & judul */}
      <div className="mt-4 overflow-hidden rounded-3xl">
        <RecipeImage
          src={recipe.image}
          alt={`${recipe.name} khas ${recipe.region.split(',')[0]}`}
          name={recipe.name}
          className="h-64 w-full md:h-96"
        />
      </div>

      <h1 className="mt-6 font-display text-3xl font-bold text-cocoa-900 md:text-4xl">
        {recipe.name}
      </h1>
      <p className="mt-2 text-cocoa-800/85">{recipe.description}</p>

      {/* Info ringkas */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
        <InfoBadge label="Kategori" value={recipe.category} />
        <InfoBadge label="Daerah" value={recipe.region.split(',')[0]} />
        <InfoBadge label="Persiapan" value={`${recipe.prepTime} mnt`} />
        <InfoBadge label="Memasak" value={`${recipe.cookTime} mnt`} />
        <InfoBadge label="Porsi" value={`${recipe.servings} porsi`} />
        <InfoBadge label="Kesulitan" value={recipe.difficulty} />
      </div>

      <div className="mt-8 space-y-6">
        {/* Bahan */}
        <Section title="Bahan-bahan" icon="🧺">
          <ul className="space-y-2">
            {recipe.ingredients.map((ing, i) => (
              <li key={i} className="flex items-start justify-between gap-4 border-b border-cocoa-50 pb-2 text-sm">
                <span className="text-cocoa-900">{ing.name}</span>
                <span className="whitespace-nowrap font-medium text-orange-700">{ing.amount}</span>
              </li>
            ))}
          </ul>
        </Section>

        {/* Langkah */}
        <Section title="Langkah Memasak" icon="👩‍🍳">
          <ol className="space-y-3">
            {recipe.steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-sm">
                <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-orange-600 font-bold text-white">
                  {i + 1}
                </span>
                <span className="pt-1 text-cocoa-900">{step}</span>
              </li>
            ))}
          </ol>
        </Section>

        {/* Video — hanya jika tersedia dan valid */}
        {recipe.video && recipe.video.videoId && (
          <Section title="Video Cara Membuat" icon="🎥">
            <YouTubePlayer videoId={recipe.video.videoId} title={recipe.video.title} />
            <p className="mt-2 text-xs text-cocoa-600">{recipe.video.title}</p>
          </Section>
        )}

        {/* Informasi gizi */}
        {nutrition && (
          <Section title="Informasi Gizi (per porsi, perkiraan)" icon="🥗">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <InfoBadge label="Kalori" value={`${nutrition.calories} kkal`} />
              <InfoBadge label="Protein" value={`${nutrition.protein} g`} />
              <InfoBadge label="Karbohidrat" value={`${nutrition.carbohydrates} g`} />
              <InfoBadge label="Lemak" value={`${nutrition.fat} g`} />
            </div>
          </Section>
        )}

        {/* Peralatan */}
        {extra.equipment?.length > 0 && (
          <Section title="Peralatan" icon="🍳">
            <ul className="flex flex-wrap gap-2">
              {extra.equipment.map((e, i) => (
                <li key={i} className="rounded-full bg-cocoa-100 px-3 py-1.5 text-sm text-cocoa-800">
                  {e}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {/* Tips */}
        {extra.tips?.length > 0 && (
          <Section title="Tips Memasak" icon="💡">
            <ul className="list-inside list-disc space-y-2 text-sm text-cocoa-900">
              {extra.tips.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </Section>
        )}

        {/* Saran penyajian */}
        {extra.servingSuggestion && (
          <Section title="Saran Penyajian" icon="🍽️">
            <p className="text-sm text-cocoa-900">{extra.servingSuggestion}</p>
          </Section>
        )}

        {/* Sejarah */}
        {extra.history && (
          <Section title="Sejarah" icon="📜">
            <p className="text-sm leading-relaxed text-cocoa-900">{extra.history}</p>
          </Section>
        )}

        {/* Variasi */}
        {extra.variations?.length > 0 && (
          <Section title="Variasi" icon="🔄">
            <ul className="list-inside list-disc space-y-2 text-sm text-cocoa-900">
              {extra.variations.map((v, i) => (
                <li key={i}>{v}</li>
              ))}
            </ul>
          </Section>
        )}

        {/* Biaya & penyimpanan */}
        <div className="grid gap-6 md:grid-cols-2">
          {typeof extra.estimatedCost === 'number' && (
            <Section title="Perkiraan Biaya" icon="💰">
              <p className="text-lg font-bold text-orange-700">
                Rp {extra.estimatedCost.toLocaleString('id-ID')}
              </p>
              <p className="mt-1 text-xs text-cocoa-600">
                Perkiraan untuk {recipe.servings} porsi; harga bahan dapat berbeda.
              </p>
            </Section>
          )}
          {extra.storage && (
            <Section title="Cara Penyimpanan" icon="🧊">
              <p className="text-sm text-cocoa-900">{extra.storage}</p>
            </Section>
          )}
        </div>

        {/* Tags */}
        {recipe.tags?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {recipe.tags.map((t) => (
              <span key={t} className="rounded-full bg-orange-50 px-3 py-1 text-sm text-orange-700">
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
