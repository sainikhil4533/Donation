/**
 * Multimodal Search Service
 * Combines text + image search using CLIP-like embeddings
 * For hackathon demo: Uses text embeddings to simulate multimodal search
 */

const { generateEmbedding } = require('./embeddingService');
const { CampaignRepository, getQdrantClient, isUsingInMemory } = require('../config/database');

// Image category mapping for semantic search
const IMAGE_CATEGORIES = {
  'education': ['education', 'school', 'books', 'learning', 'student', 'classroom', 'teacher'],
  'healthcare': ['medical', 'hospital', 'health', 'medicine', 'doctor', 'treatment', 'healthcare'],
  'food': ['food', 'hunger', 'nutrition', 'meal', 'feeding', 'kitchen', 'grocery'],
  'environment': ['environment', 'nature', 'green', 'tree', 'climate', 'sustainability', 'eco'],
  'children': ['children', 'kids', 'youth', 'orphan', 'child welfare', 'young'],
  'elderly': ['elderly', 'senior', 'aged', 'retirement', 'old age'],
  'animals': ['animal', 'pet', 'wildlife', 'shelter', 'rescue'],
  'disaster': ['disaster', 'emergency', 'relief', 'flood', 'earthquake', 'crisis'],
  'poverty': ['poverty', 'poor', 'underprivileged', 'homeless', 'shelter'],
  'water': ['water', 'clean water', 'sanitation', 'drinking water', 'well']
};

/**
 * Analyze image and extract semantic tags (simulated)
 * In production, this would use a vision model like CLIP
 */
async function analyzeImage(imageData) {
  // For demo: Extract from filename or metadata
  // In production: Use CLIP or vision API
  const categories = [];
  
  if (typeof imageData === 'string') {
    const lowerData = imageData.toLowerCase();
    for (const [category, keywords] of Object.entries(IMAGE_CATEGORIES)) {
      if (keywords.some(kw => lowerData.includes(kw))) {
        categories.push(category);
      }
    }
  }
  
  return {
    categories: categories.length > 0 ? categories : ['general'],
    confidence: 0.85,
    description: categories.length > 0 
      ? `Image related to ${categories.join(', ')}` 
      : 'General charity image'
  };
}

/**
 * Convert image analysis to searchable text
 */
function imageAnalysisToText(analysis) {
  const parts = [
    analysis.description,
    ...analysis.categories,
    ...(analysis.keywords || [])
  ];
  return parts.join(' ');
}

/**
 * Multimodal search combining text query and image
 */
async function multimodalSearch(textQuery, imageData, options = {}) {
  try {
    const { limit = 10, weightText = 0.7, weightImage = 0.3 } = options;
    
    let combinedQuery = textQuery || '';
    
    // If image provided, analyze and add to query
    if (imageData) {
      const imageAnalysis = await analyzeImage(imageData);
      const imageText = imageAnalysisToText(imageAnalysis);
      
      // Combine text and image semantics
      combinedQuery = combinedQuery 
        ? `${combinedQuery} ${imageText}`
        : imageText;
    }
    
    if (!combinedQuery) {
      return { success: false, error: 'Either text query or image is required' };
    }
    
    // Perform semantic search with combined query
    const campaigns = await CampaignRepository.semanticSearch(combinedQuery, limit);
    
    return {
      success: true,
      query: {
        text: textQuery,
        imageAnalyzed: !!imageData,
        combined: combinedQuery
      },
      results: campaigns.map(c => ({
        ...c,
        relevance: c._score ? (c._score * 100).toFixed(1) + '%' : 'N/A',
        matchType: textQuery && imageData ? 'multimodal' : (imageData ? 'image' : 'text')
      }))
    };
  } catch (error) {
    console.error('Multimodal search error:', error);
    throw error;
  }
}

/**
 * Search by image only (reverse image search for campaigns)
 */
async function imageSearch(imageData, limit = 10) {
  try {
    const analysis = await analyzeImage(imageData);
    const searchText = imageAnalysisToText(analysis);
    
    const campaigns = await CampaignRepository.semanticSearch(searchText, limit);
    
    return {
      success: true,
      imageAnalysis: analysis,
      results: campaigns.map(c => ({
        ...c,
        relevance: c._score ? (c._score * 100).toFixed(1) + '%' : 'N/A'
      }))
    };
  } catch (error) {
    console.error('Image search error:', error);
    throw error;
  }
}

/**
 * Search by category (derived from image or explicit)
 */
async function categorySearch(category, limit = 10) {
  try {
    const keywords = IMAGE_CATEGORIES[category.toLowerCase()] || [category];
    const searchText = keywords.join(' ');
    
    const campaigns = await CampaignRepository.semanticSearch(searchText, limit);
    
    return {
      success: true,
      category,
      keywords,
      results: campaigns.map(c => ({
        ...c,
        relevance: c._score ? (c._score * 100).toFixed(1) + '%' : 'N/A'
      }))
    };
  } catch (error) {
    console.error('Category search error:', error);
    throw error;
  }
}

/**
 * Get available categories for filtering
 */
function getAvailableCategories() {
  return Object.keys(IMAGE_CATEGORIES).map(cat => ({
    id: cat,
    name: cat.charAt(0).toUpperCase() + cat.slice(1),
    keywords: IMAGE_CATEGORIES[cat]
  }));
}

/**
 * Enhanced search with filters and sorting
 */
async function advancedSearch(options = {}) {
  try {
    const {
      textQuery,
      imageData,
      categories = [],
      minGoal,
      maxGoal,
      status = 'active',
      sortBy = 'relevance',
      limit = 10
    } = options;
    
    // Build combined query
    let queryParts = [];
    
    if (textQuery) {
      queryParts.push(textQuery);
    }
    
    if (imageData) {
      const analysis = await analyzeImage(imageData);
      queryParts.push(imageAnalysisToText(analysis));
    }
    
    if (categories.length > 0) {
      const categoryKeywords = categories.flatMap(
        cat => IMAGE_CATEGORIES[cat.toLowerCase()] || [cat]
      );
      queryParts.push(categoryKeywords.join(' '));
    }
    
    const combinedQuery = queryParts.join(' ') || 'charity donation help';
    
    // Perform search
    let campaigns = await CampaignRepository.semanticSearch(combinedQuery, limit * 2);
    
    // Apply filters
    if (status) {
      campaigns = campaigns.filter(c => c.status === status);
    }
    
    if (minGoal !== undefined) {
      campaigns = campaigns.filter(c => (c.goal || 0) >= minGoal);
    }
    
    if (maxGoal !== undefined) {
      campaigns = campaigns.filter(c => (c.goal || 0) <= maxGoal);
    }
    
    // Sort
    if (sortBy === 'goal') {
      campaigns.sort((a, b) => (b.goal || 0) - (a.goal || 0));
    } else if (sortBy === 'raised') {
      campaigns.sort((a, b) => (b.raised || 0) - (a.raised || 0));
    } else if (sortBy === 'recent') {
      campaigns.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    // Default: keep relevance order from semantic search
    
    return {
      success: true,
      searchParams: { textQuery, imageAnalyzed: !!imageData, categories, status },
      total: campaigns.length,
      results: campaigns.slice(0, limit).map(c => ({
        ...c,
        relevance: c._score ? (c._score * 100).toFixed(1) + '%' : 'N/A'
      }))
    };
  } catch (error) {
    console.error('Advanced search error:', error);
    throw error;
  }
}

module.exports = {
  multimodalSearch,
  imageSearch,
  categorySearch,
  advancedSearch,
  getAvailableCategories,
  analyzeImage,
  IMAGE_CATEGORIES
};
