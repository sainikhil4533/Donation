// Public Organization Routes - Pure Qdrant Implementation
const express = require('express');
const { RequestRepository, UserRepository } = require('../config/database');
const bcrypt = require('bcrypt');

const router = express.Router();

// GET /api/public-org - Get all verified organizations
router.get('/', async (req, res) => {
  try {
    // Get organizations and receivers that are verified
    const orgs = await UserRepository.find({ role: 'organization' }, 100);
    const receivers = await UserRepository.find({ role: 'receiver' }, 100);
    
    const allOrgs = [...orgs, ...receivers].filter(u => u.isVerified);
    
    // Select only necessary fields
    const organizations = allOrgs.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      isVerified: u.isVerified,
      createdAt: u.createdAt
    }));
    
    res.json(organizations);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/register-request', async (req, res) => {
  try {
    const payload = req.body;
    
    // Check if user with this email already exists
    const existingUser = await UserRepository.findOne({ email: payload.email });
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'An account with this email already exists. Please use a different email or contact admin.' 
      });
    }
    
    // Create a pending user account for the NGO (with temporary password)
    const tempPassword = 'TempPass' + Math.random().toString(36).slice(-8);
    const hashedPassword = await bcrypt.hash(tempPassword, 10);
    
    const newUser = await UserRepository.create({
      name: payload.organization_name,
      email: payload.email,
      password: hashedPassword,
      role: 'organization',
      phone: payload.phone || '',
      isVerified: false,
      metadata: {
        contact_person: payload.contact_person,
        address: payload.address,
        website: payload.website,
        description: payload.description
      }
    }, `${payload.organization_name} ${payload.email} ${payload.description || ''}`);
    
    console.log('✅ NGO user created (pending approval):', newUser.email);
    
    // Create a request linked to this user for admin approval
    await RequestRepository.create({ 
      title: 'Organization Registration',
      description: `NGO Registration Request from ${payload.organization_name}`,
      type: 'service',
      userId: newUser.id,
      status: 'pending',
      metadata: payload
    }, `Organization Registration ${payload.organization_name}`);
    
    res.json({ success: true, message: 'Registration request submitted successfully. You will receive login credentials via email once approved.' });
  } catch (error) {
    console.error('NGO registration error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
