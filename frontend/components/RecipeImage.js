'use client';

import { useState } from 'react';

/**
 * Gambar makanan dengan fallback.
 * Jika file gambar gagal dimuat, tampilkan placeholder bergaya dengan
 * nama makanan — tidak pernah menampilkan gambar rusak.
 */
export default function RecipeImage({ src, alt, name, className = '' }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-cocoa-700 to-orange-600 ${className}`}
        role="img"
        aria-label={alt || name}
      >
        <span className="px-3 text-center font-display text-lg font-bold text-cream">
          {name}
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt || name}
      loading="lazy"
      className={`object-cover ${className}`}
      onError={() => setFailed(true)}
    />
  );
}
