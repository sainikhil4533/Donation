// KYC Controller - Pure Qdrant Implementation
const { KYCRepository } = require('../config/database');

const uploadKYC = async (req, res) => {
  try {
    const payload = req.body;
    const k = await KYCRepository.create(payload, 
      `${payload.userId} ${payload.documentType || ''} ${payload.name || ''}`);
    res.status(201).json({ success: true, data: k });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const verifyKYC = async (req, res) => {
  try {
    const { kycId, adminId, approved } = req.body;
    const record = await KYCRepository.update(kycId, { 
      verified: approved, 
      verifiedBy: adminId, 
      verifiedAt: new Date().toISOString() 
    });
    res.json({ success: true, data: record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { uploadKYC, verifyKYC };
