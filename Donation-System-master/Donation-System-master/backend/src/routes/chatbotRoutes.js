/**
 * Chatbot Routes - RAG-based donation assistant
 */

const express = require('express');
const { chat, getRecommendations, getSuggestions } = require('../controllers/chatbotController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

// Public chat (works for anonymous users too)
router.post('/chat', optionalAuth, chat);

// Get quick suggestions
router.get('/suggestions', getSuggestions);

// Protected routes (require login)
router.get('/recommendations', protect, getRecommendations);

module.exports = router;
