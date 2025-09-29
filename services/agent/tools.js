const axios = require('axios');
const API_GATEWAY = process.env.API_GATEWAY_URL || 'http://api-gateway:5000';

async function searchTool(params){ return (await axios.get(`${API_GATEWAY}/api/search`, { params })).data; }
async function reserveTool(params){ return (await axios.post(`${API_GATEWAY}/api/booking/reserve`, params)).data; }
async function confirmTool(params){ return (await axios.post(`${API_GATEWAY}/api/booking/confirm`, params)).data; }
async function cancelTool(params){ return (await axios.post(`${API_GATEWAY}/api/booking/cancel`, params)).data; }
module.exports = { searchTool, reserveTool, confirmTool, cancelTool };
