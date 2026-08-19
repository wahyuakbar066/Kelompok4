const mongoose = require('mongoose');
const Recipe = require('../models/Recipe');
const { buildVideoObject } = require('../utils/youtube');
const {
  searchRecipes,
  suggestRecipes,
  recommendRecipes,
} = require('../services/searchService');

/** GET /api/recipes?search=&category=&region=&difficulty=&page=&limit= */
async function getRecipes(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 24));
    const result = await searchRecipes({
      q: req.query.search || req.query.q || '',
      category: req.query.category || '',
      region: req.query.region || '',
      difficulty: req.query.difficulty || '',
      page,
      limit,
    });

    let recommendations = [];
    if (result.total === 0) {
      recommendations = await recommendRecipes(4);
    }
    res.json({ success: true, ...result, recommendations });
  } catch (err) {
    next(err);
  }
}

/** GET /api/recipes/search?q= (alias global search) */
async function searchHandler(req, res, next) {
  req.query.search = req.query.q || '';
  return getRecipes(req, res, next);
}

/** GET /api/recipes/suggestions?q= (autocomplete) */
async function getSuggestions(req, res, next) {
  try {
    const items = await suggestRecipes(req.query.q || '');
    res.json({ success: true, items });
  } catch (err) {
    next(err);
  }
}

/** GET /api/recipes/slug/:slug */
async function getRecipeBySlug(req, res, next) {
  try {
    const recipe = await Recipe.findOne({ slug: req.params.slug }).lean();
    if (!recipe) {
      return res
        .status(404)
        .json({ success: false, message: 'Makanan tidak ditemukan.' });
    }
    res.json({ success: true, item: recipe });
  } catch (err) {
    next(err);
  }
}

/** GET /api/recipes/:id */
async function getRecipeById(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res
        .status(404)
        .json({ success: false, message: 'Makanan tidak ditemukan.' });
    }
    const recipe = await Recipe.findById(req.params.id).lean();
    if (!recipe) {
      return res
        .status(404)
        .json({ success: false, message: 'Makanan tidak ditemukan.' });
    }
    res.json({ success: true, item: recipe });
  } catch (err) {
    next(err);
  }
}

/** GET /api/categories */
async function getCategories(req, res, next) {
  try {
    const categories = await Recipe.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $project: { _id: 0, name: '$_id', count: 1 } },
    ]);
    res.json({ success: true, items: categories });
  } catch (err) {
    next(err);
  }
}

/** Normalisasi payload create/update: video hanya dari URL YouTube valid. */
function buildPayload(body) {
  const payload = { ...body };
  if (payload.video && payload.video.url) {
    const video = buildVideoObject(payload.video);
    if (!video) {
      const err = new Error(
        'URL video harus berupa link YouTube yang valid (youtube.com / youtu.be).'
      );
      err.status = 400;
      throw err;
    }
    payload.video = video;
  } else {
    payload.video = null;
  }
  return payload;
}

/** POST /api/recipes */
async function createRecipe(req, res, next) {
  try {
    const payload = buildPayload(req.body);
    const exists = await Recipe.findOne({ slug: payload.slug });
    if (exists) {
      return res
        .status(409)
        .json({ success: false, message: 'Slug sudah digunakan.' });
    }
    const recipe = await Recipe.create(payload);
    res.status(201).json({ success: true, item: recipe });
  } catch (err) {
    next(err);
  }
}

/** PUT /api/recipes/:id */
async function updateRecipe(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res
        .status(404)
        .json({ success: false, message: 'Makanan tidak ditemukan.' });
    }
    const payload = buildPayload(req.body);
    const recipe = await Recipe.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    });
    if (!recipe) {
      return res
        .status(404)
        .json({ success: false, message: 'Makanan tidak ditemukan.' });
    }
    res.json({ success: true, item: recipe });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/recipes/:id */
async function deleteRecipe(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res
        .status(404)
        .json({ success: false, message: 'Makanan tidak ditemukan.' });
    }
    const recipe = await Recipe.findByIdAndDelete(req.params.id);
    if (!recipe) {
      return res
        .status(404)
        .json({ success: false, message: 'Makanan tidak ditemukan.' });
    }
    res.json({ success: true, message: 'Makanan dihapus.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getRecipes,
  searchHandler,
  getSuggestions,
  getRecipeBySlug,
  getRecipeById,
  getCategories,
  createRecipe,
  updateRecipe,
  deleteRecipe,
};
