/**
 * Chatbot Controller - RAG-based donation assistant
 */

const RAGChatbotService = require('../services/ragChatbotService');

/**
 * Chat with the RAG chatbot
 */
const chat = async (req, res) => {
  try {
    const { message } = req.body;
    const userId = req.user?.id || null;
    
    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a message'
      });
    }
    
    const response = await RAGChatbotService.chat(userId, message.trim());
    
    res.json({
      success: true,
      data: response
    });
  } catch (error) {
    console.error('Chatbot error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing your request',
      error: error.message
    });
  }
};

/**
 * Get personalized recommendations for logged-in user
 */
const getRecommendations = async (req, res) => {
  try {
    const userId = req.user?.id;
    const limit = parseInt(req.query.limit) || 5;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Please login to get personalized recommendations'
      });
    }
    
    const result = await RAGChatbotService.getPersonalizedRecommendations(userId, limit);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Recommendations error:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting recommendations',
      error: error.message
    });
  }
};

/**
 * Quick suggestions for common queries
 */
const getSuggestions = async (req, res) => {
  try {
    const suggestions = [
      "Which campaign should I donate to?",
      "Show me urgent campaigns",
      "What education campaigns are available?",
      "How can I help children in need?",
      "Show me healthcare campaigns",
      "What's trending right now?",
      "How does my donation make an impact?",
      "Show me my donation history"
    ];
    
    res.json({
      success: true,
      data: suggestions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = { chat, getRecommendations, getSuggestions };
