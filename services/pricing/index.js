require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const app = express();
app.use(express.json());
mongoose.connect(process.env.MONGO_URI).then(()=>console.log('pricing mongo'));

app.get('/pricing/schedule/:scheduleId', async (req,res)=>{
  // Skeleton: In prod compute using occupancy/time/demand rules
  // For now return demo price data
  res.json([{ coachId:'C1', classType:'3A', computedPrice:1500 }]);
});

app.listen(process.env.PORT || 5010, ()=>console.log('pricing up', process.env.PORT||5010));
