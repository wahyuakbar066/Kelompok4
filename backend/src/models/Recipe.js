const mongoose = require('mongoose');

/**
 * Schema Recipe — dokumen NoSQL dengan nested/embedded document.
 *
 * Satu dokumen Recipe menampung SEMUA informasi makanan:
 *   - ingredients[]  (array of embedded document)
 *   - steps[]        (array of string)
 *   - tags[]         (array of string)
 *   - video{}        (embedded document)
 *   - extra{}        (embedded document dengan nested nutrition{})
 *
 * Tidak ada tabel relasional terpisah — ini contoh nyata pemodelan NoSQL.
 */

const IngredientSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    amount: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const VideoSchema = new mongoose.Schema(
  {
    platform: { type: String, enum: ['youtube'], default: 'youtube' },
    url: { type: String, required: true, trim: true },
    videoId: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const NutritionSchema = new mongoose.Schema(
  {
    calories: { type: Number, min: 0 },
    protein: { type: Number, min: 0 },
    carbohydrates: { type: Number, min: 0 },
    fat: { type: Number, min: 0 },
  },
  { _id: false }
);

const ExtraSchema = new mongoose.Schema(
  {
    nutrition: { type: NutritionSchema, default: undefined },
    equipment: { type: [String], default: [] },
    tips: { type: [String], default: [] },
    servingSuggestion: { type: String, trim: true },
    history: { type: String, trim: true },
    variations: { type: [String], default: [] },
    estimatedCost: { type: Number, min: 0 },
    storage: { type: String, trim: true },
  },
  { _id: false }
);

const RecipeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    category: { type: String, required: true, trim: true, index: true },
    region: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    image: { type: String, default: null }, // path/URL gambar, null = pakai fallback
    prepTime: { type: Number, required: true, min: 0 }, // menit
    cookTime: { type: Number, required: true, min: 0 }, // menit
    totalTime: { type: Number, required: true, min: 0 }, // menit
    servings: { type: Number, required: true, min: 1 },
    difficulty: {
      type: String,
      enum: ['Mudah', 'Sedang', 'Sulit'],
      required: true,
      index: true,
    },
    ingredients: {
      type: [IngredientSchema],
      required: true,
      validate: [(v) => v.length > 0, 'Minimal satu bahan'],
    },
    steps: {
      type: [String],
      required: true,
      validate: [(v) => v.length > 0, 'Minimal satu langkah'],
    },
    tags: { type: [String], default: [], index: true },
    video: { type: VideoSchema, default: null },
    extra: { type: ExtraSchema, default: () => ({}) },
  },
  { timestamps: true }
);

// Text index untuk global search MongoDB dengan bobot relevansi.
// Field dengan bobot lebih tinggi = lebih relevan pada hasil pencarian.
RecipeSchema.index(
  {
    name: 'text',
    category: 'text',
    tags: 'text',
    'ingredients.name': 'text',
    region: 'text',
    description: 'text',
    steps: 'text',
    'video.title': 'text',
    'extra.tips': 'text',
    'extra.equipment': 'text',
    'extra.history': 'text',
    'extra.variations': 'text',
    'extra.servingSuggestion': 'text',
    'extra.storage': 'text',
  },
  {
    name: 'recipe_global_search',
    weights: {
      name: 10,
      category: 8,
      tags: 8,
      'ingredients.name': 6,
      region: 5,
      description: 4,
      steps: 2,
      'video.title': 2,
      'extra.tips': 1,
      'extra.equipment': 1,
      'extra.history': 1,
      'extra.variations': 1,
      'extra.servingSuggestion': 1,
      'extra.storage': 1,
    },
    default_language: 'none',
  }
);

module.exports = mongoose.model('Recipe', RecipeSchema);
