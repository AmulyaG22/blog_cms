const express = require('express');
const { sdgOverview } = require('../controllers/analyticsController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Admin-only aggregated analytics
router.get('/sdg-overview', authenticateToken, requireAdmin, sdgOverview);

module.exports = router;
