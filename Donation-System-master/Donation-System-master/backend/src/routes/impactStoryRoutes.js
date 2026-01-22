// Impact Story Routes - Pure Qdrant Implementation
const express = require('express');
const router = express.Router();
const { ImpactStoryRepository, UserRepository, CampaignRepository } = require('../config/database');
const { protect: authMiddleware } = require('../middleware/authMiddleware');

// Helper to populate references
async function populateStory(story) {
  if (!story) return null;
  const populated = { ...story };
  
  if (story.createdBy) {
    const user = await UserRepository.findById(story.createdBy);
    populated.createdByDetails = user ? { name: user.name, email: user.email } : null;
  }
  if (story.campaignId) {
    const campaign = await CampaignRepository.findById(story.campaignId);
    populated.campaignDetails = campaign ? { title: campaign.title } : null;
  }
  return populated;
}

// @route   GET /api/impact-stories
// @desc    Get all published impact stories (public)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { category, limit = 50 } = req.query;
    
    let stories = await ImpactStoryRepository.find({ status: 'published' }, parseInt(limit));
    
    if (category && category !== 'all') {
      stories = stories.filter(s => s.category === category);
    }
    
    stories.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    // Populate references
    const populatedStories = await Promise.all(stories.map(populateStory));

    res.json({
      success: true,
      data: populatedStories
    });
  } catch (error) {
    console.error('Error fetching impact stories:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching impact stories',
      error: error.message
    });
  }
});

// @route   GET /api/impact-stories/admin
// @desc    Get all impact stories (admin only - including drafts)
// @access  Private (Admin)
router.get('/admin', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin only'
      });
    }
    
    const stories = await ImpactStoryRepository.findAll(1000);
    stories.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    const populatedStories = await Promise.all(stories.map(populateStory));

    res.json({
      success: true,
      data: populatedStories
    });
  } catch (error) {
    console.error('Error fetching all stories:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching stories',
      error: error.message
    });
  }
});

// @route   GET /api/impact-stories/:id
// @desc    Get single impact story
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const story = await ImpactStoryRepository.findById(req.params.id);

    if (!story) {
      return res.status(404).json({
        success: false,
        message: 'Impact story not found'
      });
    }

    const populatedStory = await populateStory(story);

    res.json({
      success: true,
      data: populatedStory
    });
  } catch (error) {
    console.error('Error fetching story:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching story',
      error: error.message
    });
  }
});

// @route   POST /api/impact-stories
// @desc    Create new impact story
// @access  Private (Admin)
router.post('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin only'
      });
    }
    
    const {
      title,
      date,
      category,
      summary,
      details,
      imageUrl,
      videoUrl,
      emotionalQuote,
      beneficiaryName,
      location,
      impactMetrics,
      status,
      campaignId
    } = req.body;

    if (!title || !category || !summary || !details) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: title, category, summary, details'
      });
    }

    const newStory = await ImpactStoryRepository.create({
      title,
      date: date || new Date().toISOString(),
      category,
      summary,
      details,
      imageUrl: imageUrl || '',
      videoUrl: videoUrl || '',
      emotionalQuote: emotionalQuote || '',
      beneficiaryName: beneficiaryName || '',
      location: location || '',
      impactMetrics: impactMetrics || { peopleHelped: 0, fundsUsed: 0 },
      status: status || 'published',
      createdBy: req.user.id,
      campaignId: campaignId || null
    }, `${title} ${summary} ${details} ${category}`);

    const populatedStory = await populateStory(newStory);

    res.status(201).json({
      success: true,
      message: 'Impact story created successfully',
      data: populatedStory
    });
  } catch (error) {
    console.error('Error creating impact story:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating impact story',
      error: error.message
    });
  }
});

// @route   PUT /api/impact-stories/:id
// @desc    Update impact story
// @access  Private (Admin)
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin only'
      });
    }
    
    const story = await ImpactStoryRepository.findById(req.params.id);

    if (!story) {
      return res.status(404).json({
        success: false,
        message: 'Impact story not found'
      });
    }

    const updateData = {};
    const fields = ['title', 'date', 'category', 'summary', 'details', 'imageUrl', 
                    'videoUrl', 'emotionalQuote', 'beneficiaryName', 'location', 
                    'impactMetrics', 'status'];
    
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    const updatedStory = await ImpactStoryRepository.update(
      req.params.id, 
      updateData,
      `${updateData.title || story.title} ${updateData.summary || story.summary}`
    );

    const populatedStory = await populateStory(updatedStory);

    res.json({
      success: true,
      message: 'Impact story updated successfully',
      data: populatedStory
    });
  } catch (error) {
    console.error('Error updating impact story:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating impact story',
      error: error.message
    });
  }
});

// @route   DELETE /api/impact-stories/:id
// @desc    Delete impact story
// @access  Private (Admin)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin only'
      });
    }
    
    const story = await ImpactStoryRepository.findById(req.params.id);

    if (!story) {
      return res.status(404).json({
        success: false,
        message: 'Impact story not found'
      });
    }

    await ImpactStoryRepository.delete(req.params.id);

    res.json({
      success: true,
      message: 'Impact story deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting impact story:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting impact story',
      error: error.message
    });
  }
});

module.exports = router;
