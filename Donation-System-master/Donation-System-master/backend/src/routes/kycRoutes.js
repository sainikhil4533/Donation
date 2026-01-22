// KYC Routes - Pure Qdrant Implementation
const express = require('express');
const { uploadKYC, verifyKYC } = require('../controllers/kycController');
const { KYCRepository } = require('../config/database');

const router = express.Router();

router.post('/', uploadKYC);
router.post('/verify', verifyKYC);
router.get('/', async (req, res) => {
	try {
		const items = await KYCRepository.findAll(1000);
		items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
		res.json({ success: true, data: items });
	} catch (error) {
		res.status(500).json({ success: false, message: error.message });
	}
});

module.exports = router;
