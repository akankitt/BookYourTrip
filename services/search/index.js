require('dotenv').config({ path: __dirname + '/../../envs/search.env' });
const express = require('express');
const mongoose = require('mongoose');
const axios = require('axios');

const app = express();
app.use(express.json());
mongoose.connect(process.env.MONGO_URI).then(()=>console.log('search mongo'));

const Schedule = mongoose.model('Schedule', new mongoose.Schema({}, { strict:false }), 'trains');

app.get('/api/search', async (req,res)=>{
  const { from, to, date } = req.query;
  const d = date ? new Date(date) : null;
  // Basic: return schedules for date (beta)
  const q = d ? { date: d } : {};
  const list = await Schedule.find(q).limit(50).lean();
  res.json(list);
});

app.listen(process.env.PORT || 5005, ()=>console.log('search up', process.env.PORT||5005));
