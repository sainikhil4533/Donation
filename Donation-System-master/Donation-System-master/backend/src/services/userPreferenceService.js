/**
 * User Preference Service - Stores and retrieves user preferences in Qdrant
 * Enables personalized recommendations based on user behavior
 */

const { UserPreferencesRepository, TransactionRepository, CampaignRepository } = require('../config/database');

// Alias for convenience
const UserPreferenceRepository = UserPreferencesRepository;

class UserPreferenceService {
  
  /**
   * Get or create user preferences
   */
  static async getPreferences(userId) {
    try {
      let prefs = await UserPreferenceRepository.findOne({ userId });
      
      if (!prefs) {
        prefs = await this.initializePreferences(userId);
      }
      
      return prefs;
    } catch (error) {
      console.error('Error getting preferences:', error);
      return null;
    }
  }
  
  /**
   * Initialize preferences for new user
   */
  static async initializePreferences(userId) {
    const newPrefs = {
      userId,
      preferredCategories: [],
      interests: [],
      donationAmountRange: { min: 0, max: 0 },
      preferredPaymentMethods: [],
      notificationPreferences: {
        email: true,
        push: true,
        sms: false
      },
      queryHistory: [],
      viewedCampaigns: [],
      interactionCount: 0,
      lastInteraction: new Date().toISOString(),
      createdAt: new Date().toISOString()
    };
    
    try {
      const created = await UserPreferenceRepository.create(newPrefs, `user preferences ${userId}`);
      return created;
    } catch (error) {
      console.error('Error initializing preferences:', error);
      return newPrefs;
    }
  }
  
  /**
   * Update user preferences
   */
  static async updatePreferences(userId, updates) {
    try {
      let prefs = await UserPreferenceRepository.findOne({ userId });
      
      if (!prefs) {
        prefs = await this.initializePreferences(userId);
      }
      
      const updatedPrefs = {
        ...prefs,
        ...updates,
        lastInteraction: new Date().toISOString()
      };
      
      const textForEmbedding = `${userId} ${(updatedPrefs.preferredCategories || []).join(' ')} ${(updatedPrefs.interests || []).join(' ')}`;
      
      await UserPreferenceRepository.update(prefs.id, updatedPrefs, textForEmbedding);
      
      return updatedPrefs;
    } catch (error) {
      console.error('Error updating preferences:', error);
      throw error;
    }
  }
  
  /**
   * Record campaign view
   */
  static async recordCampaignView(userId, campaignId) {
    try {
      const prefs = await this.getPreferences(userId);
      if (!prefs) return;
      
      const viewedCampaigns = prefs.viewedCampaigns || [];
      
      // Add to viewed list (keep last 50)
      const newViewed = [
        { campaignId, viewedAt: new Date().toISOString() },
        ...viewedCampaigns.filter(v => v.campaignId !== campaignId)
      ].slice(0, 50);
      
      // Get campaign category to update preferences
      const campaign = await CampaignRepository.findById(campaignId);
      if (campaign && campaign.category) {
        const categories = [...new Set([...(prefs.preferredCategories || []), campaign.category])].slice(-10);
        await this.updatePreferences(userId, {
          viewedCampaigns: newViewed,
          preferredCategories: categories
        });
      } else {
        await this.updatePreferences(userId, { viewedCampaigns: newViewed });
      }
    } catch (error) {
      console.error('Error recording campaign view:', error);
    }
  }
  
  /**
   * Record donation to learn preferences
   */
  static async recordDonation(userId, campaignId, amount) {
    try {
      const prefs = await this.getPreferences(userId);
      if (!prefs) return;
      
      // Get campaign details
      const campaign = await CampaignRepository.findById(campaignId);
      
      // Update donation amount range
      const currentMin = prefs.donationAmountRange?.min || amount;
      const currentMax = prefs.donationAmountRange?.max || amount;
      
      const updates = {
        donationAmountRange: {
          min: Math.min(currentMin, amount),
          max: Math.max(currentMax, amount)
        }
      };
      
      // Add category to preferences
      if (campaign && campaign.category) {
        const categories = [...new Set([campaign.category, ...(prefs.preferredCategories || [])])].slice(0, 10);
        updates.preferredCategories = categories;
      }
      
      await this.updatePreferences(userId, updates);
    } catch (error) {
      console.error('Error recording donation preference:', error);
    }
  }
  
  /**
   * Record search query
   */
  static async recordSearch(userId, query) {
    try {
      const prefs = await this.getPreferences(userId);
      if (!prefs) return;
      
      const queryHistory = prefs.queryHistory || [];
      const newHistory = [
        { query, timestamp: new Date().toISOString() },
        ...queryHistory
      ].slice(0, 20);
      
      // Extract interests from query
      const words = query.toLowerCase().split(/\s+/);
      const stopWords = ['i', 'want', 'to', 'the', 'a', 'an', 'is', 'are', 'can', 'should', 'would', 'which', 'what', 'how', 'donate', 'donation', 'help', 'campaign', 'show', 'me', 'find'];
      const newInterests = words.filter(w => w.length > 3 && !stopWords.includes(w));
      
      const allInterests = [...new Set([...newInterests, ...(prefs.interests || [])])].slice(0, 30);
      
      await this.updatePreferences(userId, {
        queryHistory: newHistory,
        interests: allInterests,
        interactionCount: (prefs.interactionCount || 0) + 1
      });
    } catch (error) {
      console.error('Error recording search:', error);
    }
  }
  
  /**
   * Get user's donation statistics
   */
  static async getDonationStats(userId) {
    try {
      const transactions = await TransactionRepository.find({ donorId: userId }, 100);
      
      if (transactions.length === 0) {
        return {
          totalDonated: 0,
          donationCount: 0,
          averageDonation: 0,
          topCategories: [],
          lastDonation: null
        };
      }
      
      const totalDonated = transactions.reduce((sum, t) => sum + (t.amount || 0), 0);
      const averageDonation = Math.round(totalDonated / transactions.length);
      
      // Get category breakdown
      const categoryCount = {};
      for (const t of transactions) {
        if (t.category) {
          categoryCount[t.category] = (categoryCount[t.category] || 0) + 1;
        }
      }
      
      const topCategories = Object.entries(categoryCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([category, count]) => ({ category, count }));
      
      const sortedTransactions = [...transactions].sort((a, b) => 
        new Date(b.createdAt) - new Date(a.createdAt)
      );
      
      return {
        totalDonated,
        donationCount: transactions.length,
        averageDonation,
        topCategories,
        lastDonation: sortedTransactions[0]?.createdAt || null
      };
    } catch (error) {
      console.error('Error getting donation stats:', error);
      return null;
    }
  }
  
  /**
   * Get similar users for collaborative filtering
   */
  static async getSimilarUsers(userId, limit = 5) {
    try {
      const prefs = await this.getPreferences(userId);
      if (!prefs) return [];
      
      // Search for users with similar preferences
      const searchQuery = [
        ...(prefs.preferredCategories || []),
        ...(prefs.interests || [])
      ].join(' ');
      
      if (!searchQuery.trim()) return [];
      
      const similarPrefs = await UserPreferenceRepository.semanticSearch(searchQuery, limit + 1);
      
      // Filter out current user
      return similarPrefs.filter(p => p.userId !== userId).slice(0, limit);
    } catch (error) {
      console.error('Error finding similar users:', error);
      return [];
    }
  }
}

module.exports = UserPreferenceService;
