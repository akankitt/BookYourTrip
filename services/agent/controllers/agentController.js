const { randomUUID } = require('crypto');
const { executeAgent } = require('../services/agentExecutor');

// Simple in-memory cache for conversation histories.
// In production, this should be a Redis or other external cache.
const conversationCache = new Map();

exports.handleChat = async (req, res) => {
    const { query, conversationId } = req.body;
    const userInfoHeader = req.headers['x-user-info'];

    if (!query) {
        return res.status(400).json({ error: 'Query is required.' });
    }

    if (!userInfoHeader) {
        return res.status(401).json({ error: 'User context is required.' });
    }

    let userInfo;
    try {
        userInfo = JSON.parse(userInfoHeader);
    } catch (parseError) {
        return res.status(400).json({ error: 'Invalid user context header.' });
    }

    const effectiveConversationId = conversationId || randomUUID();

    try {
        // Retrieve conversation history from cache or start a new one
    const history = conversationCache.get(effectiveConversationId) || [];
        
        // Execute the agent logic
        const { response, history: updatedHistory } = await executeAgent(history, query, userInfo);

        // Save the updated history back to the cache
        conversationCache.set(effectiveConversationId, updatedHistory);
        
        res.status(200).json({
            response: response.text,
            conversationId: effectiveConversationId, // Send back the ID so the client can continue the conversation
        });
        
    } catch (error) {
        console.error('[AGENT-CONTROLLER] Error handling chat:', error);
        res.status(500).json({ error: 'An internal error occurred while processing your request.' });
    }
};