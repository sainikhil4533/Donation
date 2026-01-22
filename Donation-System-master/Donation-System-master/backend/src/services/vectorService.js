// Qdrant Vector Service - Campaign Vector Operations
const { qdrantClient, COLLECTIONS, initializeCollections } = require('../config/qdrant');
const { generateEmbedding, campaignToText, generateBatchEmbeddings } = require('./embeddingService');
const { v4: uuidv4 } = require('uuid');

/**
 * Index a single campaign into Qdrant
 * @param {Object} campaign - Campaign document from MongoDB
 */
async function indexCampaign(campaign) {
  try {
    const text = campaignToText(campaign);
    const embedding = await generateEmbedding(text);
    
    // Use MongoDB _id as point ID (convert to UUID format for Qdrant)
    const pointId = campaign._id.toString();
    
    await qdrantClient.upsert(COLLECTIONS.CAMPAIGNS, {
      wait: true,
      points: [{
        id: pointId,
        vector: embedding,
        payload: {
          mongoId: campaign._id.toString(),
          title: campaign.title,
          description: campaign.description?.slice(0, 500),
          category: campaign.category,
          goal: campaign.goal,
          raised: campaign.raised,
          verified: campaign.verified,
          active: campaign.active,
          organizationName: campaign.organizationName,
          location: campaign.location?.address,
          deadline: campaign.deadline,
          proofImages: campaign.proofImages?.slice(0, 3),
          createdAt: campaign.createdAt
        }
      }]
    });
    
    console.log(`✅ Indexed campaign: ${campaign.title}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to index campaign ${campaign._id}:`, error.message);
    return false;
  }
}

/**
 * Index multiple campaigns (bulk operation)
 * @param {Array} campaigns - Array of campaign documents
 */
async function indexCampaigns(campaigns) {
  console.log(`🔄 Indexing ${campaigns.length} campaigns...`);
  
  let successCount = 0;
  for (const campaign of campaigns) {
    const success = await indexCampaign(campaign);
    if (success) successCount++;
  }
  
  console.log(`✅ Successfully indexed ${successCount}/${campaigns.length} campaigns`);
  return successCount;
}

/**
 * Semantic search for campaigns
 * @param {string} query - Natural language search query
 * @param {number} limit - Number of results to return
 * @param {Object} filters - Optional filters (category, verified, etc.)
 */
async function searchCampaigns(query, limit = 10, filters = {}) {
  try {
    const queryEmbedding = await generateEmbedding(query);
    
    // Build filter conditions
    const filterConditions = [];
    
    if (filters.category) {
      filterConditions.push({
        key: 'category',
        match: { value: filters.category }
      });
    }
    
    if (filters.verified !== undefined) {
      filterConditions.push({
        key: 'verified',
        match: { value: filters.verified }
      });
    }
    
    if (filters.active !== undefined) {
      filterConditions.push({
        key: 'active',
        match: { value: filters.active }
      });
    }
    
    const searchParams = {
      vector: queryEmbedding,
      limit: limit,
      with_payload: true,
      score_threshold: 0.3 // Minimum similarity score
    };
    
    if (filterConditions.length > 0) {
      searchParams.filter = {
        must: filterConditions
      };
    }
    
    const results = await qdrantClient.search(COLLECTIONS.CAMPAIGNS, searchParams);
    
    return results.map(result => ({
      id: result.id,
      score: result.score,
      campaign: result.payload
    }));
  } catch (error) {
    console.error('❌ Semantic search error:', error.message);
    throw error;
  }
}

/**
 * Find similar campaigns to a given campaign
 * @param {string} campaignId - MongoDB campaign ID
 * @param {number} limit - Number of similar campaigns to return
 */
async function findSimilarCampaigns(campaignId, limit = 5) {
  try {
    // Get the campaign's vector from Qdrant
    const points = await qdrantClient.retrieve(COLLECTIONS.CAMPAIGNS, {
      ids: [campaignId],
      with_vector: true
    });
    
    if (points.length === 0) {
      throw new Error('Campaign not found in vector database');
    }
    
    const campaignVector = points[0].vector;
    
    // Search for similar campaigns (excluding the original)
    const results = await qdrantClient.search(COLLECTIONS.CAMPAIGNS, {
      vector: campaignVector,
      limit: limit + 1, // +1 to account for the original campaign
      with_payload: true
    });
    
    // Filter out the original campaign
    return results
      .filter(r => r.id !== campaignId)
      .slice(0, limit)
      .map(result => ({
        id: result.id,
        score: result.score,
        campaign: result.payload
      }));
  } catch (error) {
    console.error('❌ Find similar campaigns error:', error.message);
    throw error;
  }
}

/**
 * Delete a campaign from Qdrant
 * @param {string} campaignId - MongoDB campaign ID
 */
async function deleteCampaign(campaignId) {
  try {
    await qdrantClient.delete(COLLECTIONS.CAMPAIGNS, {
      wait: true,
      points: [campaignId]
    });
    console.log(`✅ Deleted campaign from vector DB: ${campaignId}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to delete campaign ${campaignId}:`, error.message);
    return false;
  }
}

/**
 * Store user preference based on their interactions
 * @param {string} userId - User ID
 * @param {string} interactionText - Text representing the interaction
 * @param {string} interactionType - Type of interaction (view, donate, search)
 */
async function storeUserPreference(userId, interactionText, interactionType) {
  try {
    const embedding = await generateEmbedding(interactionText);
    const pointId = uuidv4();
    
    await qdrantClient.upsert(COLLECTIONS.USER_PREFERENCES, {
      wait: true,
      points: [{
        id: pointId,
        vector: embedding,
        payload: {
          userId: userId,
          interactionType: interactionType,
          text: interactionText.slice(0, 200),
          timestamp: new Date().toISOString()
        }
      }]
    });
    
    return true;
  } catch (error) {
    console.error('❌ Failed to store user preference:', error.message);
    return false;
  }
}

/**
 * Get personalized campaign recommendations for a user
 * @param {string} userId - User ID
 * @param {number} limit - Number of recommendations
 */
async function getPersonalizedRecommendations(userId, limit = 10) {
  try {
    // Get user's preference vectors
    const userPrefs = await qdrantClient.scroll(COLLECTIONS.USER_PREFERENCES, {
      filter: {
        must: [{
          key: 'userId',
          match: { value: userId }
        }]
      },
      limit: 20,
      with_vector: true
    });
    
    if (userPrefs.points.length === 0) {
      // No preferences found, return popular campaigns
      return await searchCampaigns('popular charity donation help community', limit);
    }
    
    // Average the user's preference vectors
    const vectors = userPrefs.points.map(p => p.vector);
    const avgVector = vectors[0].map((_, i) => 
      vectors.reduce((sum, v) => sum + v[i], 0) / vectors.length
    );
    
    // Search campaigns using the averaged preference vector
    const results = await qdrantClient.search(COLLECTIONS.CAMPAIGNS, {
      vector: avgVector,
      limit: limit,
      with_payload: true,
      filter: {
        must: [{
          key: 'active',
          match: { value: true }
        }]
      }
    });
    
    return results.map(result => ({
      id: result.id,
      score: result.score,
      campaign: result.payload,
      recommended: true
    }));
  } catch (error) {
    console.error('❌ Personalized recommendations error:', error.message);
    throw error;
  }
}

/**
 * Get collection statistics
 */
async function getCollectionStats() {
  try {
    const campaignInfo = await qdrantClient.getCollection(COLLECTIONS.CAMPAIGNS);
    const prefInfo = await qdrantClient.getCollection(COLLECTIONS.USER_PREFERENCES);
    
    return {
      campaigns: {
        vectorCount: campaignInfo.points_count,
        status: campaignInfo.status
      },
      userPreferences: {
        vectorCount: prefInfo.points_count,
        status: prefInfo.status
      }
    };
  } catch (error) {
    console.error('❌ Failed to get collection stats:', error.message);
    return null;
  }
}

module.exports = {
  indexCampaign,
  indexCampaigns,
  searchCampaigns,
  findSimilarCampaigns,
  deleteCampaign,
  storeUserPreference,
  getPersonalizedRecommendations,
  getCollectionStats,
  initializeCollections
};
