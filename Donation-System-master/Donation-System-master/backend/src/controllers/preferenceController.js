/**
 * Preference Controller - User preference management
 */

const UserPreferenceService = require('../services/userPreferenceService');

/**
 * Get user preferences
 */
const getPreferences = async (req, res) => {
  try {
    const userId = req.user.id;
    const prefs = await UserPreferenceService.getPreferences(userId);
    
    res.json({
      success: true,
      data: prefs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

/**
 * Update user preferences
 */
const updatePreferences = async (req, res) => {
  try {
    const userId = req.user.id;
    const updates = req.body;
    
    // Only allow certain fields to be updated directly
    const allowedFields = ['preferredCategories', 'interests', 'notificationPreferences', 'preferredPaymentMethods'];
    const filteredUpdates = {};
    
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        filteredUpdates[field] = updates[field];
      }
    }
    
    const prefs = await UserPreferenceService.updatePreferences(userId, filteredUpdates);
    
    res.json({
      success: true,
      data: prefs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

/**
 * Record campaign view
 */
const recordView = async (req, res) => {
  try {
    const userId = req.user.id;
    const { campaignId } = req.body;
    
    if (!campaignId) {
      return res.status(400).json({
        success: false,
        message: 'Campaign ID required'
      });
    }
    
    await UserPreferenceService.recordCampaignView(userId, campaignId);
    
    res.json({
      success: true,
      message: 'View recorded'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

/**
 * Get donation statistics
 */
const getDonationStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await UserPreferenceService.getDonationStats(userId);
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

/**
 * Get similar users (for collaborative filtering demo)
 */
const getSimilarUsers = async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 5;
    
    const similarUsers = await UserPreferenceService.getSimilarUsers(userId, limit);
    
    res.json({
      success: true,
      data: similarUsers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = { getPreferences, updatePreferences, recordView, getDonationStats, getSimilarUsers };
