// Campaign Controller - Qdrant Vector Database Version
const { CampaignRepository, UserRepository } = require('../config/database');
const { sendCampaignApprovalEmail } = require('../services/emailService');
const { v4: uuidv4 } = require('uuid');

const getCampaigns = async (req, res) => {
  try {
    const campaigns = await CampaignRepository.findAll(100);
    // Sort by createdAt descending
    campaigns.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ success: true, data: campaigns });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createCampaign = async (req, res) => {
  try {
    const { title, description, category, fundingGoal, deadline, location, createdBy, creatorRole, status, proofImages } = req.body;
    
    const campaignId = uuidv4();
    
    const campaignData = {
      id: campaignId,
      title,
      description,
      category,
      goal: fundingGoal || 0,
      raised: 0,
      createdBy,
      creatorRole,
      deadline: deadline ? new Date(deadline).toISOString() : null,
      location: typeof location === 'string' ? { address: location } : location,
      status: status || 'pending',
      verified: false,
      active: false,
      donorCount: 0,
      proofImages: proofImages || []
    };

    const textForEmbedding = `${title} ${description} ${category} ${location?.address || location || ''}`;
    const campaign = await CampaignRepository.create(campaignData, textForEmbedding);
    
    res.status(201).json({ success: true, data: campaign });
  } catch (error) {
    console.error('Error creating campaign:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

const approveCampaign = async (req, res) => {
  try {
    const { id } = req.params;
    
    const campaign = await CampaignRepository.update(id, {
      status: 'active',
      verified: true,
      active: true
    });

    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found' });
    }

    // Send approval email to campaign creator
    if (campaign.createdBy) {
      try {
        const creator = await UserRepository.findById(campaign.createdBy);
        if (creator && creator.email) {
          const emailResult = await sendCampaignApprovalEmail(creator.email, {
            creatorName: creator.name || 'Campaign Creator',
            campaignTitle: campaign.title,
            campaignCategory: campaign.category || 'General',
            campaignGoal: campaign.goal,
            campaignId: campaign.id
          });
          
          if (emailResult.success) {
            console.log(`✅ Campaign approval email sent to ${creator.email}`);
          }
        }
      } catch (emailError) {
        console.error('⚠️ Campaign approval email failed:', emailError.message);
      }
    }

    res.json({ success: true, data: campaign, message: 'Campaign approved successfully' });
  } catch (error) {
    console.error('Error approving campaign:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const rejectCampaign = async (req, res) => {
  try {
    const { id } = req.params;
    
    const campaign = await CampaignRepository.update(id, {
      status: 'rejected',
      verified: false,
      active: false
    });

    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found' });
    }

    res.json({ success: true, data: campaign, message: 'Campaign rejected' });
  } catch (error) {
    console.error('Error rejecting campaign:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getCampaignById = async (req, res) => {
  try {
    const { id } = req.params;
    const campaign = await CampaignRepository.findById(id);
    
    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found' });
    }
    
    res.json({ success: true, data: campaign });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// NEW: Semantic search for campaigns
const searchCampaigns = async (req, res) => {
  try {
    const { query, limit = 10, category } = req.body;
    
    const filter = {};
    if (category) filter.category = category;
    
    const results = await CampaignRepository.semanticSearch(query, limit, filter);
    
    res.json({ success: true, data: results, count: results.length });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// NEW: Get similar campaigns
const getSimilarCampaigns = async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 5 } = req.query;
    
    const similar = await CampaignRepository.findSimilar(id, parseInt(limit));
    
    res.json({ success: true, data: similar });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { 
  getCampaigns, 
  getCampaignById, 
  createCampaign, 
  approveCampaign, 
  rejectCampaign,
  searchCampaigns,
  getSimilarCampaigns
};
 
