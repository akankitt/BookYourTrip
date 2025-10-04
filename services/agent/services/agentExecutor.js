const { runConversation } = require('./gemini');
const { findTool } = require('./tools');

const MAX_TURNS = 10; // Safety guard against infinite loops

const executeAgent = async (history, userQuery, userInfo) => {
    // Start with the existing history and the new user query.
    let currentHistory = [...history, { role: 'user', parts: [{ text: userQuery }] }];
    let turns = 0;

    while (turns < MAX_TURNS) {
        // The user's query is already in the history, so we send an empty message to continue the chat.
        const response = await runConversation(currentHistory, "");
        
        // We get the full content part from the model's response.
        const modelResponsePart = response.candidates[0].content;

        // Check if the model's response contains a function call.
        if (modelResponsePart.parts[0].functionCall) {
            // --- ACT ---
            // 1. Add the model's request to call a function to our history.
            //    The role is already correctly set to 'model' by the SDK.
            currentHistory.push(modelResponsePart);
            
            const call = modelResponsePart.parts[0].functionCall;
            const tool = findTool(call.name);

            if (tool) {
                console.log(`[AGENT-EXECUTOR] LLM decided to call tool: ${tool.name}`);
            } else {
                console.warn(`[AGENT-EXECUTOR] LLM requested unknown tool: ${call.name}`);
            }
            
            if (!tool) {
                // This case handles if the LLM hallucinates a tool name.
                const errorMessage = `Sorry, I tried to use an unknown tool named '${call.name}'. I can search for trains, get your bookings, or initiate a new booking.`;
                currentHistory.push({ role: 'model', parts: [{ text: errorMessage }] });
                return { response: { text: errorMessage }, history: currentHistory };
            }
            
            // 2. Execute the tool and get the result.
            const toolResult = await tool.execute(call.args, userInfo);

            // 3. --- THIS IS THE CRITICAL FIX ---
            //    Add the *result* of the tool execution back to the history
            //    using the required 'function' role, not 'tool'.
            currentHistory.push({
                role: 'function',
                parts: [{
                    functionResponse: {
                        name: call.name,
                        response: { content: toolResult },
                    },
                }],
            });

        } else {
            // --- FINAL RESPONSE ---
            // If the model returns plain text, the loop is over.
            console.log('[AGENT-EXECUTOR] LLM provided a final text response.');
            const finalResponseText = response.text();
            
            // Add the final text response to the history before returning.
            currentHistory.push({ role: 'model', parts: [{ text: finalResponseText }] });

            return { response: { text: finalResponseText }, history: currentHistory };
        }
        turns++;
    }
    
    // Fallback message if the agent gets stuck in a loop.
    const fallbackText = "Sorry, I'm having trouble completing your request. Please try rephrasing.";
    currentHistory.push({ role: 'model', parts: [{ text: fallbackText }] });
    return { response: { text: fallbackText }, history: currentHistory };
};

module.exports = { executeAgent };