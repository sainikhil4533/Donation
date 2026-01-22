/**
 * Preference Routes - User preference management
 */

const express = require('express');
const { getPreferences, updatePreferences, recordView, getDonationStats, getSimilarUsers } = require('../controllers/preferenceController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All routes require authentication
router.use(protect);

router.get('/', getPreferences);
router.put('/', updatePreferences);
router.post('/view', recordView);
router.get('/stats', getDonationStats);
router.get('/similar-users', getSimilarUsers);

module.exports = router;
