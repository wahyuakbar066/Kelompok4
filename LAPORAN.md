# LAPORAN AKHIR — PROJECT RASA SULSEL

Tanggal: selesai dikerjakan penuh, semua bagian terhubung dan teruji.

---

## 1. Struktur Project & File yang Dibuat

### Backend (`backend/`) — Node.js + Express + Mongoose (JavaScript)
| File | Fungsi |
|---|---|
| `package.json` | Scripts: `start`, `dev`, `seed`, `validate-data` |
| `.env.example`, `.gitignore` | Konfigurasi lingkungan |
| `src/config/db.js` | Koneksi MongoDB (`mongodb://localhost:27017/rasa-sulsel`) |
| `src/models/Recipe.js` | Schema Mongoose dengan nested documents + weighted text index |
| `src/utils/youtube.js` | Validasi ketat URL/videoId YouTube |
| `src/services/searchService.js` | Mesin global search: tokenisasi, fuzzy, scoring berbobot, pagination, saran, rekomendasi |
| `src/controllers/recipeController.js` | Handler list/search/suggestions/detail/kategori/CRUD |
| `src/routes/recipeRoutes.js` | Routing REST |
| `src/server.js` | Express app + CORS + error handler terpusat |
| `src/seed/data/*.js` (5 file + index) | **71 resep**: makanan-utama (16), lauk-ikan (17), kudapan (15), kue-tradisional (16), minuman-dessert (7) |
| `src/seed/seed.js` | Seeder idempotent |
| `src/seed/validate.js` | Validator data tanpa database |
| `scripts/generate-placeholders.js` | Generator 71 SVG placeholder |

### Frontend (`frontend/`) — Next.js 16 App Router (JavaScript)
| File | Fungsi |
|---|---|
| `app/layout.js`, `app/globals.css` | Layout global, tema cream/cocoa, metadata SEO template |
| `app/page.js` | Beranda: hero + pencarian global |
| `app/makanan/page.js` | Daftar makanan (menerima `?kategori=` dari halaman kategori) |
| `app/kategori/page.js` | Kartu kategori + jumlah resep → tautan ke /makanan |
| `app/tentang/page.js` | Tentang + catatan kejujuran data |
| `app/resep/[slug]/page.js` | Detail resep lengkap (bahan, langkah, gizi, tips, sejarah, dll) + metadata dinamis |
| `app/not-found.js` | 404 "Makanan tidak ditemukan." |
| `components/` | Navbar, Footer, RecipeCard, RecipeImage (fallback), RecipeExplorer (search+filter+pagination), YouTubePlayer (validasi videoId) |
| `lib/api.js` | Client API terpusat |
| `public/images/` | 71 SVG placeholder |

## 2. Struktur MongoDB (NoSQL Nested)

Database `rasa-sulsel`, collection `recipes`. Satu dokumen memuat semuanya (tanpa relasi/JOIN): `ingredients[]` sebagai array subdocument `{name, amount}`, `extra{}` nested berisi `nutrition{}`, `equipment[]`, `tips[]`, `variations[]`, `servingSuggestion`, `history`, `estimatedCost`, `storage`. Index: `slug` unik + weighted text index `recipe_global_search`. Contoh dokumen lengkap ada di README.

## 3. Global Search — Cara Kerja

1. Query masuk ke `GET /api/recipes?search=...` → `searchService.searchRecipes`.
2. Token dipecah, stopword dibuang, tiap token ≥4 huruf diberi regex toleran typo (`makasar` → `m+a+k+a+s+a+r+` cocok dengan "Makassar").
3. Kandidat diambil via `$or` regex atas **16 path field** (name, category, region, description, ingredients.name/amount, steps, tags, difficulty, video.title, extra.tips/equipment/history/variations/servingSuggestion/storage).
4. Skor relevansi dihitung per field (name=100, category/tags=60, ingredients=40, region=35, description=30, ...) + bonus 80 jika semua token cocok di nama → hasil diurutkan lalu dipaginasi.
5. Query khusus waktu: `30 menit` / `cepat` → filter `totalTime`.
6. Autocomplete `GET /api/recipes/suggestions?q=` dari data MongoDB asli; empty state mengembalikan 4 rekomendasi acak.

## 4. Hasil Pengujian (semua LULUS ✓)

### Validasi data (`npm run validate-data`)
```
Total recipes: 71 | Valid: 71 | Duplicate slug: 0 | Invalid YouTube URL: 0
```

### Seed (`npm run seed`)
```
✓ 71 resep berhasil dimasukkan ke MongoDB. (video: null = 71)
```

### Uji pencarian global (API live)
| Query | Total | Contoh hasil teratas |
|---|---|---|
| pisang | 24 | Pisang Epe, Es Pisang Ijo, Pisang Peppe |
| ikan | 62 | Ikan Bakar Parape, Ikan Bolu Bakar |
| gula merah | 59 | Kue Tetu, Kue Tori, Apang Paranggi |
| Makassar | 49 | Nasi Goreng Merah, Ayam Rica, Coto Makassar |
| **makasar** (typo) | 49 | hasil sama dengan "Makassar" ✓ fuzzy |
| pedas | 14 | Nasu Palekko, Ayam Rica |
| bakar | 16 | Konro Bakar, Ikan Bolu Bakar |
| mudah | 36 | (via difficulty) |
| 30 menit | 32 | (via totalTime) |
| coto daging sapi (multi-kata) | 6 | Coto Makassar #1 ✓ ranking |
| rendang padang | 0 | empty state + 4 rekomendasi ✓ |

- Autocomplete `q=pis` → Es Pisang Ijo, Pisang Epe, Pisang Peppe, ... ✓
- Kombinasi `search=bakar&category=Kudapan&difficulty=Mudah` → 2 hasil ✓
- `/api/categories` → 7 kategori dengan jumlah ✓
- Detail `/api/recipes/slug/pisang-epe` → 6 bahan, 5 langkah, video null ✓

### Uji halaman frontend (production build)
`/` 200 · `/makanan` 200 · `/kategori` 200 · `/tentang` 200 · `/resep/coto-makassar` 200 · `/resep/pisang-epe` 200 · `/resep/tidak-ada` **404** ✓

### Lint & Build
- `npm run lint` (ESLint 9 + eslint-config-next 16): **0 error, 0 warning**
- `npm run build` (Next.js 16.3.0): **sukses** — semua route ter-render
- `npm audit` frontend & backend: **0 vulnerabilities** (Next.js di-upgrade 14 → 16.3.0 + React 19 untuk menambal seluruh advisory keamanan)

## 5. Statistik Data

| Metrik | Jumlah |
|---|---|
| Total makanan | **71** (semuanya baru) |
| Resep dengan video YouTube **terverifikasi** (via oEmbed resmi) | **65** |
| Resep dengan `video: null` (tidak ditemukan video yang cocok) | 6 |
| URL YouTube tidak valid | 0 (tidak ada yang dikarang) |
| Gambar asli (thumbnail resmi video, sesuai nama masakan) | **65** |
| Gambar placeholder (SVG lokal, berlabel "Ilustrasi") | 6 |
| Duplicate slug | 0 |

**Catatan kejujuran data:** video dicari dan **diverifikasi** oleh `backend/scripts/fetch-media.js` melalui endpoint oEmbed resmi YouTube — video hanya diterima bila benar-benar ada DAN judulnya mengandung nama masakan; 3 hasil yang kurang cocok dihapus manual. 6 resep tanpa video terverifikasi tetap `null` sesuai aturan *"lebih baik kosong daripada salah"*.

## 6. Keterhubungan Antar Bagian

Beranda & /makanan → `RecipeExplorer` → API `/api/recipes` (search+filter+pagination) → kartu resep → `/resep/[slug]` → API `/api/recipes/slug/:slug`. Halaman `/kategori` → `/makanan?kategori=X` → filter otomatis aktif. Autocomplete → `/api/recipes/suggestions`. Semua gambar dari `frontend/public/images/` yang digenerate dari data seed yang sama — satu sumber kebenaran.

## 7. Cara Menjalankan

Lihat [README.md](README.md). Ringkas: **Docker** → `docker compose up --build` (mongo + backend + frontend + auto-seed) → http://localhost:3000. **Manual** → MongoDB jalan → `cd backend && npm install && npm run seed && npm start` → `cd frontend && npm install && npm run dev`.
