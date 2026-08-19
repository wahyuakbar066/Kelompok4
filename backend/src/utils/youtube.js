/**
 * Utility YouTube.
 * Hanya menerima URL dari domain YouTube resmi, lalu mengekstrak videoId.
 * Tidak pernah menerima HTML iframe mentah dari user/admin.
 */

const YT_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'];
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

/**
 * Ekstrak videoId dari URL YouTube.
 * Mendukung format:
 *   https://www.youtube.com/watch?v=VIDEO_ID
 *   https://youtu.be/VIDEO_ID
 *   https://www.youtube.com/embed/VIDEO_ID
 * @param {string} url
 * @returns {string|null} videoId atau null jika invalid
 */
function extractYouTubeVideoId(url) {
  if (typeof url !== 'string' || !url.trim()) return null;
  let parsed;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) return null;
  if (!YT_HOSTS.includes(parsed.hostname.toLowerCase())) return null;

  let id = null;
  if (parsed.hostname.toLowerCase() === 'youtu.be') {
    id = parsed.pathname.split('/').filter(Boolean)[0] || null;
  } else if (parsed.pathname === '/watch') {
    id = parsed.searchParams.get('v');
  } else if (parsed.pathname.startsWith('/embed/')) {
    id = parsed.pathname.split('/').filter(Boolean)[1] || null;
  } else if (parsed.pathname.startsWith('/shorts/')) {
    id = parsed.pathname.split('/').filter(Boolean)[1] || null;
  }

  return id && VIDEO_ID_RE.test(id) ? id : null;
}

/**
 * Validasi objek video sebelum disimpan ke MongoDB.
 * @param {{url?: string, title?: string}|null} input
 * @returns {{platform:string,url:string,videoId:string,title:string}|null}
 */
function buildVideoObject(input) {
  if (!input || !input.url) return null;
  const videoId = extractYouTubeVideoId(input.url);
  if (!videoId) return null;
  return {
    platform: 'youtube',
    url: `https://www.youtube.com/watch?v=${videoId}`,
    videoId,
    title: (input.title || '').trim() || 'Video resep',
  };
}

module.exports = { extractYouTubeVideoId, buildVideoObject, VIDEO_ID_RE };
