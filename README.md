# RASA SULSEL 🍲

Website resep makanan khas **Sulawesi Selatan** — berisi **71 resep autentik** (Coto Makassar, Sop Konro, Pallubasa, Pisang Epe, Es Pisang Ijo, Barongko, dan banyak lagi) dengan **pencarian global**, filter kategori & tingkat kesulitan, tanpa login.

## Teknologi

| Bagian    | Teknologi |
|-----------|-----------|
| Frontend  | Next.js 16 (App Router), React 19, Tailwind CSS 3 — **JavaScript** (tanpa TypeScript) |
| Backend   | Node.js + Express 4 (REST API) |
| Database  | MongoDB + Mongoose 8 (dokumen NoSQL bersarang / nested documents) |
| Deploy    | Docker + docker-compose (mongo + backend + frontend) |

## Struktur Project

```
├── backend/
│   ├── scripts/generate-placeholders.js   # Generator gambar SVG placeholder
│   └── src/
│       ├── config/db.js                   # Koneksi MongoDB
│       ├── models/Recipe.js               # Schema Mongoose (nested documents)
│       ├── utils/youtube.js               # Validasi & ekstraksi videoId YouTube
│       ├── services/searchService.js      # Mesin GLOBAL SEARCH (scoring + fuzzy)
│       ├── controllers/recipeController.js
│       ├── routes/recipeRoutes.js
│       ├── seed/
│       │   ├── data/                      # 71 resep dalam 5 file kategori
│       │   ├── seed.js                    # npm run seed
│       │   └── validate.js                # npm run validate-data
│       └── server.js
└── frontend/
    ├── app/                               # Halaman: /, /makanan, /kategori, /tentang, /resep/[slug]
    ├── components/                        # Navbar, Footer, RecipeCard, RecipeExplorer, RecipeImage, YouTubePlayer
    ├── lib/api.js                         # Client API
    └── public/images/                     # 71 gambar placeholder SVG
```

## Cara Menjalankan

### Opsi A — Docker (paling mudah)

Prasyarat: [Docker Desktop](https://www.docker.com/products/docker-desktop/) terinstall dan berjalan.

```bash
docker compose up --build
```

Selesai — MongoDB, backend, dan frontend berjalan otomatis; database di-seed otomatis saat pertama kali (71 resep):
- Frontend : http://localhost:3000
- API      : http://localhost:5000

Perintah berguna:

```bash
docker compose up -d --build     # jalankan di background
docker compose logs -f backend   # lihat log API
docker compose down              # stop (data MongoDB tetap tersimpan di volume)
docker compose down -v           # stop + hapus data (seed ulang saat start berikutnya)
```

### Opsi B — Manual (tanpa Docker)

#### Prasyarat
- Node.js 20.9+ (disarankan 20/22/24)
- MongoDB berjalan lokal di `mongodb://localhost:27017` (atau atur `MONGODB_URI`)

### 1. Backend

```bash
cd backend
npm install
copy .env.example .env        # opsional; default sudah benar untuk lokal
npm run validate-data          # validasi 71 resep (tanpa database)
npm run seed                   # isi MongoDB dengan 71 resep (idempotent)
npm start                      # API di http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
copy .env.example .env.local   # opsional; default NEXT_PUBLIC_API_URL=http://localhost:5000
npm run dev                    # http://localhost:3000  (atau: npm run build && npm run start)
```

### Script penting

| Perintah | Lokasi | Fungsi |
|---|---|---|
| `npm run seed` | backend | Kosongkan collection lalu masukkan 71 resep (aman diulang; `--if-empty` hanya seed bila kosong) |
| `npm run validate-data` | backend | Cek field wajib, duplikat slug, validitas URL YouTube, status gambar |
| `node scripts/fetch-media.js` | backend | Cari & **verifikasi** video YouTube (oEmbed resmi) + thumbnail untuk tiap resep → `media.json` |
| `node scripts/generate-placeholders.js` | backend | Regenerasi SVG placeholder ke `frontend/public/images/` |
| `npm run lint` / `npm run build` | frontend | Lint (ESLint 9) / build produksi |

## API Endpoints

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/recipes?search=&category=&region=&difficulty=&page=&limit=` | Daftar + **global search** + filter + pagination |
| GET | `/api/recipes/search?q=` | Alias pencarian |
| GET | `/api/recipes/suggestions?q=` | Autocomplete dari data MongoDB asli |
| GET | `/api/recipes/slug/:slug` | Detail resep berdasarkan slug |
| GET | `/api/recipes/:id` | Detail berdasarkan ObjectId |
| GET | `/api/categories` | Daftar kategori + jumlah resep |
| POST/PUT/DELETE | `/api/recipes` | CRUD (URL YouTube divalidasi ketat, non-YouTube ditolak 400) |

## 🔎 Global Search

Pencarian dijalankan **di backend (MongoDB)**, bukan sekadar filter frontend:

- **Field yang dicari**: `name`, `category`, `region`, `description`, `ingredients.name`, `ingredients.amount`, `steps`, `tags`, `difficulty`, `video.title`, serta nested `extra.*` (tips, equipment, history, variations, servingSuggestion, storage).
- **Relevance ranking**: bobot per field (nama = tertinggi 100, kategori/tags 60, bahan 40, daerah 35, deskripsi 30, dst) + bonus bila seluruh kata cocok dengan nama.
- **Fuzzy/typo**: `makasar` → tetap menemukan resep "Makassar" (regex toleran pengulangan huruf).
- **Multi-kata**: `coto daging sapi` mencocokkan lintas field.
- **Query waktu**: `30 menit` / `cepat` memfilter berdasarkan `totalTime`.
- **Autocomplete**: debounce 300 ms, sumber data nyata dari MongoDB.
- **Debounce input**: 400 ms di frontend agar API tidak dibanjiri.
- **Empty state**: pesan *"Maaf, makanan atau informasi yang kamu cari belum ditemukan."* + 4 rekomendasi resep acak.
- **Kombinasi**: search + filter kategori + kesulitan + pagination bekerja bersamaan.

## 🗄️ Struktur NoSQL (Nested Documents)

Satu dokumen `Recipe` menyimpan seluruh data resep secara bersarang — tanpa JOIN:

```js
{
  name: "Pisang Epe",
  slug: "pisang-epe",
  category: "Kudapan/Bakar",
  region: "Makassar, Sulawesi Selatan",
  difficulty: "Mudah",
  prepTime: 10, cookTime: 15, totalTime: 25, servings: 4,
  ingredients: [ { name: "Pisang kepok", amount: "8 buah" }, ... ],   // array of subdocuments
  steps: [ "Kupas pisang...", ... ],
  tags: ["manis", "bakar", ...],
  video: null,                       // objek { platform, url, videoId, title } bila terverifikasi
  image: "/images/pisang-epe.svg",
  extra: {                           // nested object
    nutrition: { calories, protein, carbohydrates, fat },
    equipment: [...], tips: [...], variations: [...],
    servingSuggestion, history, estimatedCost, storage
  }
}
```

## Kejujuran Data (Video & Gambar)

- **Video**: **65 dari 71 resep** memiliki video YouTube **nyata dan terverifikasi** — dicari lalu divalidasi melalui endpoint oEmbed resmi YouTube oleh `backend/scripts/fetch-media.js` (video hanya diterima bila oEmbed mengembalikan judul DAN judulnya mengandung nama masakan). **6 resep** yang tidak ditemukan videonya tetap `video: null` — *lebih baik kosong daripada salah*. Tidak ada satu pun URL yang dikarang.
- **Gambar**: 65 resep memakai **thumbnail resmi video-nya** (`i.ytimg.com`) sehingga gambar dijamin sesuai nama masakan dan URL-nya terverifikasi; 6 sisanya memakai placeholder SVG lokal berlabel "Ilustrasi". Bila gambar gagal dimuat, frontend menampilkan fallback otomatis.
