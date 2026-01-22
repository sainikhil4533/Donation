// Vector Search Routes - Unified Database Implementation
const express = require('express');
const router = express.Router();
const vectorController = require('../controllers/vectorController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');

// Health check
router.get('/health', vectorController.healthCheck);

// Public routes (with optional auth for personalization)
router.get('/campaigns', vectorController.getAllCampaigns);
router.post('/search', optionalAuth, vectorController.searchCampaigns);
router.post('/universal-search', optionalAuth, vectorController.universalSearch);
router.get('/similar/:campaignId', vectorController.getSimilarCampaigns);
router.get('/recommendations', optionalAuth, vectorController.getRecommendations);
router.get('/campaign/:id', vectorController.getCampaignById);

// Protected routes (require authentication)
router.post('/campaign', protect, vectorController.createCampaign);
router.post('/preferences', protect, vectorController.storePreferences);
router.post('/batch-upsert', protect, vectorController.batchUpsert);

module.exports = router;
