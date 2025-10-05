const { runConversation } = require('./gemini');
const { findTool } = require('./tools');

const MAX_TURNS = 10;

const executeAgent = async (history, userQuery, userInfo) => {
    let currentHistory = [...history, { role: 'user', parts: [{ text: userQuery }] }];
    let turns = 0;

    while (turns < MAX_TURNS) {
        const response = await runConversation(currentHistory, "");
        const modelResponsePart = response.candidates[0].content;

        if (modelResponsePart.parts[0].functionCall) {
            currentHistory.push(modelResponsePart);
            const call = modelResponsePart.parts[0].functionCall;
            const tool = findTool(call.name);
            
            if (!tool) {
                const errorMessage = `Sorry, I tried to use an unknown tool named '${call.name}'.`;
                currentHistory.push({ role: 'model', parts: [{ text: errorMessage }] });
                return { response: { text: errorMessage }, history: currentHistory };
            }
            
            console.log(`[AGENT-EXECUTOR] LLM decided to call tool: ${tool.name}`);
            
            // --- THIS IS THE FIX ---
            // We now pass the entire conversation history to the tool's execute function.
            const toolResult = await tool.execute(call.args, userInfo, currentHistory);
            
            currentHistory.push({
                role: 'function',
                parts: [{ functionResponse: { name: call.name, response: { content: toolResult } } }],
            });

        } else {
            const finalResponseText = response.text();
            currentHistory.push({ role: 'model', parts: [{ text: finalResponseText }] });
            return { response: { text: finalResponseText }, history: currentHistory };
        }
        turns++;
    }
    const fallbackText = "Sorry, I seem to be stuck. Please try rephrasing.";
    currentHistory.push({ role: 'model', parts: [{ text: fallbackText }] });
    return { response: { text: fallbackText }, history: currentHistory };
};

module.exports = { executeAgent };
