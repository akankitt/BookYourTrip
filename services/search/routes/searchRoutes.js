const express = require('express');
const router = express.Router();
const { findJourneys, getDynamicPrice } = require('../controllers/searchController.js');

// Main search endpoint
router.get('/', findJourneys);
// Endpoint to get the real-time dynamic price for a specific journey
router.post('/price', getDynamicPrice);

module.exports = router;