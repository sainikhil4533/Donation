// AI Controller - Pure Qdrant Implementation with Vector Search
const { CampaignRepository, UserRepository } = require('../config/database');

const recommendCampaigns = async (req, res) => {
  try {
    const { userId, query } = req.body || {};
    
    let campaigns;
    
    if (query) {
      // Use semantic search if query provided
      campaigns = await CampaignRepository.semanticSearch(query, 5, { status: 'approved' });
    } else {
      // Fallback: get active campaigns sorted by raised amount
      const allCampaigns = await CampaignRepository.find({ status: 'approved' }, 100);
      campaigns = allCampaigns
        .sort((a, b) => (b.raised || b.currentAmount || 0) - (a.raised || a.currentAmount || 0))
        .slice(0, 5);
    }
    
    res.json({ success: true, data: campaigns });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const matchHelpers = async (req, res) => {
  try {
    const { requestId, skills, location } = req.body || {};
    
    let helpers;
    
    if (skills) {
      // Use semantic search to find helpers with matching skills
      helpers = await UserRepository.semanticSearch(skills, 10, { role: 'helper' });
    } else {
      // Fallback: return helpers
      helpers = await UserRepository.find({ role: 'helper' }, 10);
    }
    
    res.json({ success: true, data: helpers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const analyzeSentiment = async (req, res) => {
  try {
    const { text } = req.body || {};
    if (!text) return res.json({ success: true, data: { sentiment: 'neutral', score: 0 } });
    
    // Enhanced sentiment analysis using keyword matching
    const t = text.toLowerCase();
    let score = 0;
    
    const positiveWords = ['thank', 'good', 'great', 'amazing', 'wonderful', 'excellent', 'love', 'helpful', 'grateful'];
    const negativeWords = ['bad', 'poor', 'terrible', 'awful', 'hate', 'disappointed', 'worst', 'scam'];
    
    positiveWords.forEach(word => { if (t.includes(word)) score += 1; });
    negativeWords.forEach(word => { if (t.includes(word)) score -= 1; });
    
    const sentiment = score > 0 ? 'positive' : score < 0 ? 'negative' : 'neutral';
    const normalizedScore = Math.max(-1, Math.min(1, score / 3));
    
    res.json({ success: true, data: { sentiment, score: normalizedScore } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// New: Semantic campaign search
const searchCampaignsAI = async (req, res) => {
  try {
    const { query, limit = 10 } = req.body;
    
    if (!query) {
      return res.status(400).json({ success: false, message: 'Search query required' });
    }
    
    const campaigns = await CampaignRepository.semanticSearch(query, limit);
    res.json({ success: true, data: campaigns, count: campaigns.length });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { recommendCampaigns, matchHelpers, analyzeSentiment, searchCampaignsAI };
