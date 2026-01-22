/**
 * Multimodal Search Routes
 * Text + Image combined search for campaigns
 */

const express = require('express');
const router = express.Router();
const multimodalController = require('../controllers/multimodalController');
const { optionalAuth } = require('../middleware/authMiddleware');

// Health check
router.get('/health', multimodalController.healthCheck);

// Get available categories
router.get('/categories', multimodalController.getCategories);

// Search endpoints (with optional auth for personalization)
router.post('/search', optionalAuth, multimodalController.multimodalSearch);
router.post('/image-search', optionalAuth, multimodalController.imageSearch);
router.post('/category-search', optionalAuth, multimodalController.categorySearch);
router.post('/advanced', optionalAuth, multimodalController.advancedSearch);

// Image analysis
router.post('/analyze-image', multimodalController.analyzeImage);

module.exports = router;
