const express = require('express');
const ctrl = require('../controllers/recipeController');

const router = express.Router();

// Urutan penting: route statis sebelum route dinamis (:id).
router.get('/', ctrl.getRecipes);
router.get('/search', ctrl.searchHandler);
router.get('/suggestions', ctrl.getSuggestions);
router.get('/slug/:slug', ctrl.getRecipeBySlug);
router.get('/:id', ctrl.getRecipeById);
router.post('/', ctrl.createRecipe);
router.put('/:id', ctrl.updateRecipe);
router.delete('/:id', ctrl.deleteRecipe);

module.exports = router;
