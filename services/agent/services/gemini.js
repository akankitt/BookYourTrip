const { GoogleGenerativeAI } = require('@google/generative-ai');
const { geminiTools } = require('./tools');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash', // A fast and capable model for function calling
    tools: [{ functionDeclarations: geminiTools }],
});

const systemInstruction = `You are a helpful and friendly train booking assistant for the "IRCTC" railway system.
Your goal is to help users find train journeys, check their bookings, and book new tickets.
1.  Always be polite and conversational.
2.  To find information, you MUST use the provided tools. Do not make up information.
3.  When searching for trains, analyze the results to answer the user's specific query (e.g., "cheapest", "fastest").
4.  Before booking a ticket (using 'initiate_booking_reservation'), you MUST first confirm the details (train name, price, time) with the user and ask for their explicit permission to proceed.
5.  If the user's query is ambiguous, ask clarifying questions.
6.  While creating requests, adhere to the schema exactly (stick to the correct field names, for eg fromIndex, fromStationCode EXACTLY).
7.  If a tool returns an error, inform the user clearly and politely.`;

const runConversation = async (history, userQuery) => {
    const chat = model.startChat({
        history,
        systemInstruction: { role: 'system', parts: [{ text: systemInstruction }] }
    });
    
    const result = await chat.sendMessage(userQuery);
    return result.response;
};

module.exports = { runConversation };