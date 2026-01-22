/**
 * RAG Chatbot Service - Retrieval Augmented Generation
 * Uses Qdrant for semantic search and context retrieval
 */

const { generateEmbedding, CampaignRepository, UserPreferencesRepository, TransactionRepository } = require('../config/database');

// Alias for convenience
const UserPreferenceRepository = UserPreferencesRepository;

class RAGChatbotService {
  
  /**
   * Process user query and generate recommendation
   */
  static async chat(userId, query) {
    console.log(`🤖 RAG Chat: "${query}" from user ${userId || 'anonymous'}`);
    
    // Step 1: Understand intent
    const intent = this.detectIntent(query);
    console.log(`   Intent: ${intent}`);
    
    // Step 2: Get user preferences if logged in
    let userPreferences = null;
    let donationHistory = [];
    if (userId) {
      userPreferences = await this.getUserPreferences(userId);
      donationHistory = await this.getDonationHistory(userId);
    }
    
    // Step 3: Retrieve relevant campaigns using RAG
    const relevantCampaigns = await this.retrieveRelevantCampaigns(query, userPreferences);
    
    // Step 4: Generate response based on intent
    const response = await this.generateResponse(intent, query, relevantCampaigns, userPreferences, donationHistory);
    
    // Step 5: Update user preferences based on query
    if (userId) {
      await this.updateUserPreferences(userId, query, intent);
    }
    
    return response;
  }
  
  /**
   * Detect user intent from query
   */
  static detectIntent(query) {
    const q = query.toLowerCase();
    
    if (q.includes('recommend') || q.includes('suggest') || q.includes('should i donate') || q.includes('which campaign')) {
      return 'RECOMMENDATION';
    }
    if (q.includes('how much') || q.includes('donation amount') || q.includes('minimum')) {
      return 'DONATION_INFO';
    }
    if (q.includes('category') || q.includes('type') || q.includes('what kind')) {
      return 'CATEGORY_INFO';
    }
    if (q.includes('urgent') || q.includes('emergency') || q.includes('immediate')) {
      return 'URGENT_CAMPAIGNS';
    }
    if (q.includes('popular') || q.includes('trending') || q.includes('most donated')) {
      return 'POPULAR_CAMPAIGNS';
    }
    if (q.includes('near me') || q.includes('local') || q.includes('my area')) {
      return 'LOCAL_CAMPAIGNS';
    }
    if (q.includes('history') || q.includes('my donations') || q.includes('past')) {
      return 'DONATION_HISTORY';
    }
    if (q.includes('impact') || q.includes('difference') || q.includes('help')) {
      return 'IMPACT_INFO';
    }
    
    return 'GENERAL';
  }
  
  /**
   * Retrieve relevant campaigns using semantic search
   */
  static async retrieveRelevantCampaigns(query, userPreferences = null) {
    try {
      // Enhance query with user preferences
      let enhancedQuery = query;
      if (userPreferences) {
        const prefCategories = userPreferences.preferredCategories?.join(' ') || '';
        const interests = userPreferences.interests?.join(' ') || '';
        enhancedQuery = `${query} ${prefCategories} ${interests}`.trim();
      }
      
      // Search campaigns using vector similarity
      const campaigns = await CampaignRepository.semanticSearch(enhancedQuery, 10);
      
      // Filter to only approved campaigns
      const approvedCampaigns = campaigns.filter(c => c.status === 'approved');
      
      // Sort by relevance and urgency
      return approvedCampaigns.sort((a, b) => {
        // Prioritize urgent campaigns
        const aUrgent = a.isUrgent ? 1 : 0;
        const bUrgent = b.isUrgent ? 1 : 0;
        if (aUrgent !== bUrgent) return bUrgent - aUrgent;
        
        // Then by goal completion (prefer less funded)
        const aProgress = (a.raisedAmount || 0) / (a.goalAmount || 1);
        const bProgress = (b.raisedAmount || 0) / (b.goalAmount || 1);
        return aProgress - bProgress;
      });
    } catch (error) {
      console.error('Error retrieving campaigns:', error);
      return [];
    }
  }
  
  /**
   * Get user preferences from Qdrant
   */
  static async getUserPreferences(userId) {
    try {
      const prefs = await UserPreferenceRepository.findOne({ userId });
      return prefs;
    } catch (error) {
      console.error('Error getting user preferences:', error);
      return null;
    }
  }
  
  /**
   * Get user donation history
   */
  static async getDonationHistory(userId) {
    try {
      const transactions = await TransactionRepository.find({ donorId: userId }, 20);
      return transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } catch (error) {
      console.error('Error getting donation history:', error);
      return [];
    }
  }
  
  /**
   * Update user preferences based on interactions
   */
  static async updateUserPreferences(userId, query, intent) {
    try {
      let prefs = await UserPreferenceRepository.findOne({ userId });
      
      const extractedCategories = this.extractCategories(query);
      const extractedInterests = this.extractInterests(query);
      
      if (prefs) {
        // Update existing preferences
        const updatedPrefs = {
          ...prefs,
          queryHistory: [...(prefs.queryHistory || []).slice(-19), { query, intent, timestamp: new Date().toISOString() }],
          preferredCategories: [...new Set([...(prefs.preferredCategories || []), ...extractedCategories])].slice(-10),
          interests: [...new Set([...(prefs.interests || []), ...extractedInterests])].slice(-20),
          lastInteraction: new Date().toISOString(),
          interactionCount: (prefs.interactionCount || 0) + 1
        };
        
        await UserPreferenceRepository.update(prefs.id, updatedPrefs, `${userId} ${extractedCategories.join(' ')} ${extractedInterests.join(' ')}`);
      } else {
        // Create new preferences
        const newPrefs = {
          userId,
          queryHistory: [{ query, intent, timestamp: new Date().toISOString() }],
          preferredCategories: extractedCategories,
          interests: extractedInterests,
          lastInteraction: new Date().toISOString(),
          interactionCount: 1
        };
        
        await UserPreferenceRepository.create(newPrefs, `${userId} ${extractedCategories.join(' ')} ${extractedInterests.join(' ')}`);
      }
    } catch (error) {
      console.error('Error updating user preferences:', error);
    }
  }
  
  /**
   * Extract categories from query
   */
  static extractCategories(query) {
    const q = query.toLowerCase();
    const categories = [];
    
    const categoryKeywords = {
      'Education': ['education', 'school', 'student', 'learning', 'books', 'scholarship'],
      'Healthcare': ['health', 'medical', 'hospital', 'medicine', 'treatment', 'doctor'],
      'Environment': ['environment', 'climate', 'green', 'nature', 'tree', 'clean', 'water'],
      'Disaster Relief': ['disaster', 'flood', 'earthquake', 'relief', 'emergency', 'crisis'],
      'Animal Welfare': ['animal', 'pet', 'wildlife', 'rescue', 'shelter'],
      'Hunger': ['food', 'hunger', 'meal', 'feeding', 'nutrition'],
      'Children': ['children', 'kids', 'orphan', 'child', 'youth'],
      'Elderly': ['elderly', 'senior', 'old age', 'retirement'],
      'Women': ['women', 'girl', 'female', 'maternal']
    };
    
    for (const [category, keywords] of Object.entries(categoryKeywords)) {
      if (keywords.some(kw => q.includes(kw))) {
        categories.push(category);
      }
    }
    
    return categories;
  }
  
  /**
   * Extract interests from query
   */
  static extractInterests(query) {
    const words = query.toLowerCase().split(/\s+/);
    const stopWords = ['i', 'want', 'to', 'the', 'a', 'an', 'is', 'are', 'can', 'should', 'would', 'which', 'what', 'how', 'donate', 'donation', 'help', 'campaign'];
    return words.filter(w => w.length > 3 && !stopWords.includes(w)).slice(0, 5);
  }
  
  /**
   * Generate conversational response
   */
  static async generateResponse(intent, query, campaigns, userPreferences, donationHistory) {
    let message = '';
    let recommendations = [];
    let additionalInfo = {};
    
    switch (intent) {
      case 'RECOMMENDATION':
        if (campaigns.length === 0) {
          message = "I couldn't find any campaigns matching your criteria right now. Try asking about a specific cause like education, healthcare, or environment!";
        } else {
          const topCampaigns = campaigns.slice(0, 3);
          recommendations = topCampaigns;
          
          if (userPreferences && userPreferences.preferredCategories?.length > 0) {
            message = `Based on your interest in ${userPreferences.preferredCategories.slice(0, 2).join(' and ')}, here are my top recommendations:\n\n`;
          } else {
            message = "Here are the campaigns I recommend based on your query:\n\n";
          }
          
          topCampaigns.forEach((c, i) => {
            const progress = Math.round(((c.raisedAmount || 0) / (c.goalAmount || 1)) * 100);
            const urgentTag = c.isUrgent ? '🚨 URGENT ' : '';
            message += `${i + 1}. ${urgentTag}**${c.title}**\n`;
            message += `   📁 Category: ${c.category || 'General'}\n`;
            message += `   🎯 Goal: ₹${(c.goalAmount || 0).toLocaleString()} (${progress}% funded)\n`;
            message += `   📝 ${(c.description || '').substring(0, 100)}...\n\n`;
          });
          
          message += "Would you like more details about any of these campaigns?";
        }
        break;
        
      case 'URGENT_CAMPAIGNS':
        const urgentCampaigns = campaigns.filter(c => c.isUrgent || (c.raisedAmount || 0) < (c.goalAmount || 1) * 0.2);
        recommendations = urgentCampaigns.slice(0, 3);
        
        if (urgentCampaigns.length > 0) {
          message = "🚨 **Urgent Campaigns Needing Immediate Help:**\n\n";
          urgentCampaigns.slice(0, 3).forEach((c, i) => {
            const remaining = (c.goalAmount || 0) - (c.raisedAmount || 0);
            message += `${i + 1}. **${c.title}**\n`;
            message += `   💰 Still needs: ₹${remaining.toLocaleString()}\n`;
            message += `   📝 ${(c.description || '').substring(0, 80)}...\n\n`;
          });
        } else {
          message = "Great news! All current campaigns are on track. Here are some that could still use your support...";
          recommendations = campaigns.slice(0, 3);
        }
        break;
        
      case 'POPULAR_CAMPAIGNS':
        const popularCampaigns = [...campaigns].sort((a, b) => (b.raisedAmount || 0) - (a.raisedAmount || 0));
        recommendations = popularCampaigns.slice(0, 3);
        
        message = "🌟 **Most Popular Campaigns:**\n\n";
        popularCampaigns.slice(0, 3).forEach((c, i) => {
          message += `${i + 1}. **${c.title}**\n`;
          message += `   💰 Raised: ₹${(c.raisedAmount || 0).toLocaleString()}\n`;
          message += `   👥 Many donors have supported this cause!\n\n`;
        });
        break;
        
      case 'DONATION_HISTORY':
        if (donationHistory.length > 0) {
          const totalDonated = donationHistory.reduce((sum, t) => sum + (t.amount || 0), 0);
          message = `📊 **Your Donation Impact:**\n\n`;
          message += `Total Donated: ₹${totalDonated.toLocaleString()}\n`;
          message += `Number of Donations: ${donationHistory.length}\n\n`;
          message += `**Recent Donations:**\n`;
          donationHistory.slice(0, 5).forEach((t, i) => {
            message += `${i + 1}. ₹${(t.amount || 0).toLocaleString()} - ${new Date(t.createdAt).toLocaleDateString()}\n`;
          });
          additionalInfo.totalDonated = totalDonated;
          additionalInfo.donationCount = donationHistory.length;
        } else {
          message = "You haven't made any donations yet. Would you like me to recommend some campaigns to get started?";
        }
        break;
        
      case 'CATEGORY_INFO':
        message = "📁 **Campaign Categories Available:**\n\n";
        message += "1. 🎓 **Education** - Schools, scholarships, learning materials\n";
        message += "2. 🏥 **Healthcare** - Medical treatments, hospitals, medicines\n";
        message += "3. 🌍 **Environment** - Climate action, clean water, conservation\n";
        message += "4. 🆘 **Disaster Relief** - Emergency response, rehabilitation\n";
        message += "5. 🐾 **Animal Welfare** - Rescues, shelters, wildlife protection\n";
        message += "6. 🍽️ **Hunger Relief** - Food programs, nutrition\n";
        message += "7. 👶 **Children** - Orphanages, child welfare\n\n";
        message += "Which category interests you? I can find the best campaigns!";
        break;
        
      case 'IMPACT_INFO':
        message = "💫 **How Your Donation Makes a Difference:**\n\n";
        message += "• ₹500 can provide meals for a family for a week\n";
        message += "• ₹1,000 can buy school supplies for 5 children\n";
        message += "• ₹2,500 can provide clean water for a village for a month\n";
        message += "• ₹5,000 can support medical treatment for a patient\n";
        message += "• ₹10,000 can fund a scholarship for a student\n\n";
        message += "Every rupee counts! Would you like me to find a campaign where you can make the most impact?";
        break;
        
      case 'DONATION_INFO':
        message = "💰 **Donation Information:**\n\n";
        message += "• **Minimum donation:** ₹10\n";
        message += "• **Payment methods:** UPI, Credit/Debit Cards, Net Banking\n";
        message += "• **Tax benefits:** 80G certificate available for eligible donations\n";
        message += "• **Tracking:** Get QR code to track your donation impact\n\n";
        message += "Would you like me to recommend a campaign to donate to?";
        break;
        
      default:
        if (campaigns.length > 0) {
          recommendations = campaigns.slice(0, 3);
          message = "Here are some campaigns you might be interested in:\n\n";
          campaigns.slice(0, 3).forEach((c, i) => {
            message += `${i + 1}. **${c.title}** - ${c.category || 'General'}\n`;
          });
          message += "\nAsk me anything about donations, campaigns, or how to help!";
        } else {
          message = "I'm your donation assistant! 🤖 I can help you:\n\n";
          message += "• Find campaigns matching your interests\n";
          message += "• Show urgent campaigns needing help\n";
          message += "• Explain how your donation makes impact\n";
          message += "• Track your donation history\n\n";
          message += "Try asking: \"Which campaign should I donate to?\" or \"Show me education campaigns\"";
        }
    }
    
    return {
      message,
      recommendations,
      intent,
      additionalInfo,
      timestamp: new Date().toISOString()
    };
  }
  
  /**
   * Get personalized recommendations for user
   */
  static async getPersonalizedRecommendations(userId, limit = 5) {
    try {
      // Get user preferences
      const prefs = await this.getUserPreferences(userId);
      const history = await this.getDonationHistory(userId);
      
      // Build personalization query
      let searchQuery = '';
      
      if (prefs) {
        searchQuery += (prefs.preferredCategories || []).join(' ') + ' ';
        searchQuery += (prefs.interests || []).join(' ') + ' ';
      }
      
      // Add categories from past donations
      if (history.length > 0) {
        const pastCategories = [...new Set(history.map(t => t.category).filter(Boolean))];
        searchQuery += pastCategories.join(' ');
      }
      
      if (!searchQuery.trim()) {
        searchQuery = 'popular recommended campaigns';
      }
      
      // Get personalized campaigns
      const campaigns = await this.retrieveRelevantCampaigns(searchQuery, prefs);
      
      // Filter out campaigns user already donated to
      const donatedCampaignIds = new Set(history.map(t => t.campaignId));
      const newCampaigns = campaigns.filter(c => !donatedCampaignIds.has(c.id));
      
      return {
        recommendations: newCampaigns.slice(0, limit),
        basedOn: {
          categories: prefs?.preferredCategories || [],
          interests: prefs?.interests || [],
          pastDonations: history.length
        }
      };
    } catch (error) {
      console.error('Error getting personalized recommendations:', error);
      return { recommendations: [], basedOn: {} };
    }
  }
}

module.exports = RAGChatbotService;
