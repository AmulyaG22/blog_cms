const express = require('express');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { listSdgs, getSdg, seedSdgs } = require('../controllers/sdgController');

const router = express.Router();

// List all SDGs
router.get('/', listSdgs);

// Get single SDG by slug, with posts
router.get('/:slug', getSdg);

// Seed canonical SDGs (admin only)
router.post('/seed', authenticateToken, requireAdmin, seedSdgs);

module.exports = router;
