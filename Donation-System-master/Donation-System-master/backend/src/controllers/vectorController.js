/**
 * Vector Controller - Unified Database Implementation
 * Handles AI-powered search and recommendation features
 * Works with both Qdrant and In-Memory modes
 */

const { 
  CampaignRepository, 
  UserRepository, 
  isUsingInMemory,
  getQdrantClient
} = require('../config/database');
const { v4: uuidv4 } = require('uuid');

/**
 * Semantic Search for Campaigns
 */
const searchCampaigns = async (req, res) => {
  try {
    const { query, limit = 10, filters = {} } = req.body;
    
    if (!query) {
      return res.status(400).json({ 
        success: false, 
        error: 'Search query is required' 
      });
    }

    // Use repository's semantic search
    const campaigns = await CampaignRepository.semanticSearch(query, parseInt(limit), filters);

    res.json({
      success: true,
      query,
      count: campaigns.length,
      mode: isUsingInMemory() ? 'in-memory' : 'qdrant',
      campaigns: campaigns.map(c => ({
        ...c,
        relevance: c._score ? (c._score * 100).toFixed(1) + '%' : 'N/A'
      }))
    });
  } catch (error) {
    console.error('Semantic search error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to perform semantic search',
      details: error.message 
    });
  }
};

/**
 * Find Similar Campaigns
 */
const getSimilarCampaigns = async (req, res) => {
  try {
    const { campaignId } = req.params;
    const { limit = 5 } = req.query;
    
    if (!campaignId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Campaign ID is required' 
      });
    }

    const similar = await CampaignRepository.findSimilar(campaignId, parseInt(limit));

    res.json({
      success: true,
      campaignId,
      count: similar.length,
      mode: isUsingInMemory() ? 'in-memory' : 'qdrant',
      similarCampaigns: similar
    });
  } catch (error) {
    console.error('Similar campaigns error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to find similar campaigns',
      details: error.message 
    });
  }
};

/**
 * Get Personalized Recommendations
 */
const getRecommendations = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { limit = 10 } = req.query;
    
    // Get user's interests from recent activity or preferences
    const user = userId ? await UserRepository.findById(userId) : null;
    
    // Build a query based on user interests or show popular campaigns
    let query = 'popular charity donation help community';
    if (user?.interests) {
      query = user.interests.join(' ');
    }
    
    const campaigns = await CampaignRepository.semanticSearch(query, parseInt(limit), { status: 'approved' });

    res.json({
      success: true,
      personalized: !!userId,
      count: campaigns.length,
      mode: isUsingInMemory() ? 'in-memory' : 'qdrant',
      recommendations: campaigns
    });
  } catch (error) {
    console.error('Recommendations error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get recommendations',
      details: error.message 
    });
  }
};

/**
 * Universal Search (across all collections)
 */
const universalSearch = async (req, res) => {
  try {
    const { query, limit = 10 } = req.body;
    
    if (!query) {
      return res.status(400).json({ 
        success: false, 
        error: 'Search query is required' 
      });
    }

    // Search across multiple repositories
    const [campaigns, users] = await Promise.all([
      CampaignRepository.semanticSearch(query, parseInt(limit)),
      UserRepository.semanticSearch(query, parseInt(limit))
    ]);

    res.json({
      success: true,
      query,
      mode: isUsingInMemory() ? 'in-memory' : 'qdrant',
      results: {
        campaigns: campaigns.slice(0, 5),
        users: users.slice(0, 5).map(u => ({
          id: u.id,
          name: u.name,
          role: u.role,
          _score: u._score
        }))
      }
    });
  } catch (error) {
    console.error('Universal search error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to perform universal search',
      details: error.message 
    });
  }
};

/**
 * Store User Preferences
 */
const storePreferences = async (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId;
    const { preferences } = req.body;
    
    if (!userId || !preferences) {
      return res.status(400).json({ 
        success: false, 
        error: 'User ID and preferences are required' 
      });
    }

    // Update user with preferences
    await UserRepository.update(userId, { 
      interests: preferences.categories || [],
      preferenceVector: preferences 
    });

    res.json({
      success: true,
      message: 'Preferences stored successfully',
      userId
    });
  } catch (error) {
    console.error('Store preferences error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to store preferences',
      details: error.message 
    });
  }
};

/**
 * Get Campaign Details by ID
 */
const getCampaignById = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ 
        success: false, 
        error: 'Campaign ID is required' 
      });
    }

    const campaign = await CampaignRepository.findById(id);
    
    if (!campaign) {
      return res.status(404).json({ 
        success: false, 
        error: 'Campaign not found' 
      });
    }

    res.json({
      success: true,
      campaign
    });
  } catch (error) {
    console.error('Get campaign error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to retrieve campaign',
      details: error.message 
    });
  }
};

/**
 * Create Campaign with Vector Embedding
 */
const createCampaign = async (req, res) => {
  try {
    const { title, description, category, goalAmount, imageUrl } = req.body;
    const createdBy = req.user?.id || 'anonymous';
    
    if (!title || !description) {
      return res.status(400).json({ 
        success: false, 
        error: 'Title and description are required' 
      });
    }

    const campaignData = {
      id: uuidv4(),
      title,
      description,
      category: category || 'General',
      goalAmount: parseFloat(goalAmount) || 10000,
      currentAmount: 0,
      status: 'pending',
      createdBy,
      imageUrl,
      createdAt: new Date().toISOString()
    };

    const campaign = await CampaignRepository.create(
      campaignData,
      `${title} ${description} ${category}`
    );

    res.status(201).json({
      success: true,
      message: 'Campaign created with vector embedding',
      campaign
    });
  } catch (error) {
    console.error('Create campaign error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to create campaign',
      details: error.message 
    });
  }
};

/**
 * Database Health Check
 */
const healthCheck = async (req, res) => {
  try {
    const mode = isUsingInMemory() ? 'in-memory' : 'qdrant';
    
    let stats = {
      mode,
      status: 'healthy',
      timestamp: new Date().toISOString()
    };

    if (!isUsingInMemory()) {
      const client = getQdrantClient();
      if (client) {
        const collections = await client.getCollections();
        stats.collections = collections.collections.map(c => c.name);
        stats.collectionsCount = collections.collections.length;
      }
    } else {
      // In-memory stats
      const campaigns = await CampaignRepository.findAll(1000);
      const users = await UserRepository.findAll(1000);
      stats.data = {
        campaigns: campaigns.length,
        users: users.length
      };
    }

    res.json({
      success: true,
      ...stats
    });
  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({ 
      success: false, 
      status: 'unhealthy',
      error: error.message 
    });
  }
};

/**
 * Batch Upsert for Data Migration
 */
const batchUpsert = async (req, res) => {
  try {
    const { collection, items } = req.body;
    
    if (!collection || !items || !Array.isArray(items)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Collection name and items array are required' 
      });
    }

    const results = [];
    for (const item of items) {
      const repo = collection === 'campaigns' ? CampaignRepository : 
                   collection === 'users' ? UserRepository : null;
      
      if (repo) {
        const created = await repo.create(item);
        results.push(created);
      }
    }

    res.json({
      success: true,
      message: `Upserted ${results.length} items to ${collection}`,
      count: results.length
    });
  } catch (error) {
    console.error('Batch upsert error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to batch upsert',
      details: error.message 
    });
  }
};

/**
 * Get All Campaigns (Public)
 */
const getAllCampaigns = async (req, res) => {
  try {
    const { status, limit = 50 } = req.query;
    
    const filter = status ? { status } : {};
    const campaigns = await CampaignRepository.find(filter, parseInt(limit));

    res.json({
      success: true,
      count: campaigns.length,
      mode: isUsingInMemory() ? 'in-memory' : 'qdrant',
      campaigns
    });
  } catch (error) {
    console.error('Get all campaigns error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to retrieve campaigns',
      details: error.message 
    });
  }
};

module.exports = {
  searchCampaigns,
  getSimilarCampaigns,
  getRecommendations,
  universalSearch,
  storePreferences,
  getCampaignById,
  createCampaign,
  healthCheck,
  batchUpsert,
  getAllCampaigns
};
