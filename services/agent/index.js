require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const { callLLM } = require('./llmClient');
const { validateLLMOutput } = require('./validators');
const { searchTool, reserveTool, confirmTool, cancelTool } = require('./tools');
const Conversation = require('./models/Conversation');
const Audit = require('./models/AuditLog');

const app = express(); app.use(bodyParser.json());
mongoose.connect(process.env.MONGO_URI).then(()=>console.log('agent mongo connected'));

app.post('/agent/chat', async (req,res)=>{
  const userId = req.body.userId || req.headers['x-user-id'] || null;
  const sessionId = req.body.sessionId || `s-${userId||'anon'}-${Date.now()}`;
  const text = req.body.text;
  await Conversation.updateOne({ userId, sessionId }, { $push: { messages: { role:'user', text, timestamp: new Date() } }, updatedAt: new Date() }, { upsert:true });

  const prompt = { system: require('./promptTemplates').systemPrompt, history: [], user: text };
  const llmText = await callLLM(prompt);
  const parsed = validateLLMOutput(llmText);
  if(!parsed.valid) return res.status(400).json({ error: 'invalid llm output' });

  const { tool, params } = parsed.value;
  const audit = await Audit.create({ userId, prompt, llmResponse: llmText, action: tool, toolRequest: params });
  try{
    let toolResp;
    if(tool === 'search') toolResp = await searchTool(params);
    else if(tool === 'reserve') toolResp = await reserveTool(params);
    else if(tool === 'confirm') toolResp = await confirmTool(params);
    else if(tool === 'cancel') toolResp = await cancelTool(params);
    else toolResp = { message: parsed.value.explain || 'no-op' };

    await Audit.updateOne({ _id: audit._id }, { toolResponse: toolResp, result:'success' });
    if(tool === 'reserve') return res.json({ type:'reservation', data: toolResp, askConfirmation: true });
    return res.json({ type:'tool-response', tool, data: toolResp });
  }catch(e){
    await Audit.updateOne({ _id: audit._id }, { error: e.message, result:'failure' });
    return res.status(500).json({ error:'tool failed', details: e.message });
  }
});

app.listen(process.env.PORT || 5020, ()=>console.log('agent up', process.env.PORT||5020));
