// Vector Search API - Qdrant Integration
const BACKEND_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

/**
 * Semantic search for campaigns
 * @param {string} query - Natural language search query
 * @param {number} limit - Number of results
 * @param {Object} filters - Optional filters
 */
export const semanticSearch = async (query, limit = 10, filters = {}) => {
  const response = await fetch(`${BACKEND_BASE}/api/vector/search`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ query, limit, filters })
  });
  
  if (!response.ok) {
    throw new Error('Search failed');
  }
  
  return response.json();
};

/**
 * Find similar campaigns
 * @param {string} campaignId - Campaign ID
 * @param {number} limit - Number of similar campaigns
 */
export const findSimilarCampaigns = async (campaignId, limit = 5) => {
  const response = await fetch(`${BACKEND_BASE}/api/vector/similar/${campaignId}?limit=${limit}`, {
    headers: getAuthHeaders()
  });
  
  if (!response.ok) {
    throw new Error('Failed to find similar campaigns');
  }
  
  return response.json();
};

/**
 * Get personalized recommendations
 * @param {number} limit - Number of recommendations
 */
export const getRecommendations = async (limit = 10) => {
  const response = await fetch(`${BACKEND_BASE}/api/vector/recommendations?limit=${limit}`, {
    headers: getAuthHeaders()
  });
  
  if (!response.ok) {
    throw new Error('Failed to get recommendations');
  }
  
  return response.json();
};

/**
 * Track user interaction for personalization
 * @param {string} campaignId - Campaign ID
 * @param {string} interactionType - Type: 'view', 'donate', 'share'
 */
export const trackInteraction = async (campaignId, interactionType) => {
  const response = await fetch(`${BACKEND_BASE}/api/vector/preference`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ campaignId, interactionType })
  });
  
  return response.ok;
};

/**
 * Multi-modal search (text + image)
 */
export const multiModalSearch = async (textQuery, imageUrl, limit = 10) => {
  const response = await fetch(`${BACKEND_BASE}/api/vector/multimodal-search`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ textQuery, imageUrl, limit })
  });
  
  if (!response.ok) {
    throw new Error('Multi-modal search failed');
  }
  
  return response.json();
};

/**
 * Get vector database health status
 */
export const getVectorHealth = async () => {
  const response = await fetch(`${BACKEND_BASE}/api/vector/health`, {
    headers: getAuthHeaders()
  });
  
  return response.json();
};

/**
 * Batch index campaigns (admin)
 */
export const batchIndexCampaigns = async (campaigns) => {
  const response = await fetch(`${BACKEND_BASE}/api/vector/batch-index`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ campaigns })
  });
  
  return response.json();
};

/**
 * Reindex a specific campaign
 */
export const reindexCampaign = async (campaignId) => {
  const response = await fetch(`${BACKEND_BASE}/api/vector/reindex/${campaignId}`, {
    method: 'POST',
    headers: getAuthHeaders()
  });
  
  return response.json();
};

export default {
  semanticSearch,
  findSimilarCampaigns,
  getRecommendations,
  trackInteraction,
  multiModalSearch,
  getVectorHealth,
  batchIndexCampaigns,
  reindexCampaign
};
