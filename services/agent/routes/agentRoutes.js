const express = require('express');
const router = express.Router();
const { handleChat } = require('../controllers/agentController.js');

// A single endpoint to handle all conversational queries
router.post('/chat', handleChat);

module.exports = router;