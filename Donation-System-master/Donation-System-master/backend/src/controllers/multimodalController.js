/**
 * Multimodal Search Controller
 * Handles text + image combined search for campaigns
 */

const multimodalService = require('../services/multimodalService');
const { isUsingInMemory } = require('../config/database');

/**
 * POST /api/multimodal/search
 * Combined text + image search
 */
const multimodalSearch = async (req, res) => {
  try {
    const { query, imageUrl, imageBase64, imageCategory, limit = 10 } = req.body;
    
    // Determine image data source
    let imageData = null;
    if (imageUrl) {
      imageData = imageUrl;
    } else if (imageBase64) {
      imageData = imageBase64;
    } else if (imageCategory) {
      // Use category as image proxy
      imageData = imageCategory;
    }
    
    const result = await multimodalService.multimodalSearch(query, imageData, { limit });
    
    res.json({
      ...result,
      mode: isUsingInMemory() ? 'in-memory' : 'qdrant'
    });
  } catch (error) {
    console.error('Multimodal search error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform multimodal search',
      details: error.message
    });
  }
};

/**
 * POST /api/multimodal/image-search
 * Search by image only
 */
const imageSearch = async (req, res) => {
  try {
    const { imageUrl, imageBase64, imageCategory, limit = 10 } = req.body;
    
    let imageData = imageUrl || imageBase64 || imageCategory;
    
    if (!imageData) {
      return res.status(400).json({
        success: false,
        error: 'Image data is required (imageUrl, imageBase64, or imageCategory)'
      });
    }
    
    const result = await multimodalService.imageSearch(imageData, limit);
    
    res.json({
      ...result,
      mode: isUsingInMemory() ? 'in-memory' : 'qdrant'
    });
  } catch (error) {
    console.error('Image search error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform image search',
      details: error.message
    });
  }
};

/**
 * GET /api/multimodal/categories
 * Get available search categories
 */
const getCategories = async (req, res) => {
  try {
    const categories = multimodalService.getAvailableCategories();
    
    res.json({
      success: true,
      count: categories.length,
      categories
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get categories',
      details: error.message
    });
  }
};

/**
 * POST /api/multimodal/category-search
 * Search by category
 */
const categorySearch = async (req, res) => {
  try {
    const { category, limit = 10 } = req.body;
    
    if (!category) {
      return res.status(400).json({
        success: false,
        error: 'Category is required'
      });
    }
    
    const result = await multimodalService.categorySearch(category, limit);
    
    res.json({
      ...result,
      mode: isUsingInMemory() ? 'in-memory' : 'qdrant'
    });
  } catch (error) {
    console.error('Category search error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform category search',
      details: error.message
    });
  }
};

/**
 * POST /api/multimodal/advanced
 * Advanced search with multiple filters
 */
const advancedSearch = async (req, res) => {
  try {
    const {
      query,
      imageUrl,
      imageBase64,
      imageCategory,
      categories,
      minGoal,
      maxGoal,
      status,
      sortBy,
      limit = 10
    } = req.body;
    
    const imageData = imageUrl || imageBase64 || imageCategory || null;
    
    const result = await multimodalService.advancedSearch({
      textQuery: query,
      imageData,
      categories: categories || [],
      minGoal,
      maxGoal,
      status,
      sortBy,
      limit
    });
    
    res.json({
      ...result,
      mode: isUsingInMemory() ? 'in-memory' : 'qdrant'
    });
  } catch (error) {
    console.error('Advanced search error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform advanced search',
      details: error.message
    });
  }
};

/**
 * POST /api/multimodal/analyze-image
 * Analyze an image and return extracted features
 */
const analyzeImage = async (req, res) => {
  try {
    const { imageUrl, imageBase64, imageCategory } = req.body;
    
    let imageData = imageUrl || imageBase64 || imageCategory;
    
    if (!imageData) {
      return res.status(400).json({
        success: false,
        error: 'Image data is required'
      });
    }
    
    const analysis = await multimodalService.analyzeImage(imageData);
    
    res.json({
      success: true,
      analysis,
      mode: isUsingInMemory() ? 'in-memory' : 'qdrant'
    });
  } catch (error) {
    console.error('Image analysis error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze image',
      details: error.message
    });
  }
};

/**
 * GET /api/multimodal/health
 * Health check for multimodal service
 */
const healthCheck = async (req, res) => {
  try {
    const categories = multimodalService.getAvailableCategories();
    
    res.json({
      success: true,
      status: 'healthy',
      service: 'multimodal-search',
      mode: isUsingInMemory() ? 'in-memory' : 'qdrant',
      features: {
        textSearch: true,
        imageSearch: true,
        categorySearch: true,
        multimodalSearch: true,
        advancedSearch: true
      },
      categoriesAvailable: categories.length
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

module.exports = {
  multimodalSearch,
  imageSearch,
  categorySearch,
  advancedSearch,
  analyzeImage,
  getCategories,
  healthCheck
};
