'use client';

/**
 * Pemutar video YouTube (embed) yang responsive 16:9.
 * - Hanya menerima videoId yang sudah tervalidasi (11 karakter aman).
 * - Lazy loading, accessibility title, tidak pernah menerima iframe mentah.
 * - Jika videoId invalid/null, tidak merender apa pun (tanpa crash).
 */

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

export default function YouTubePlayer({ videoId, title }) {
  if (!videoId || !VIDEO_ID_RE.test(videoId)) return null;

  return (
    <div className="overflow-hidden rounded-2xl border border-cocoa-100 shadow-sm">
      <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
        <iframe
          src={`https://www.youtube.com/embed/${videoId}`}
          title={title || 'Video cara membuat'}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      </div>
    </div>
  );
}
