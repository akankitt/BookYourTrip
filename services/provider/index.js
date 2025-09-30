require('dotenv').config({ path: __dirname + '/../../envs/provider.env' });
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');  
const { Schema } = mongoose;

// Corrected relative path imports with .js extension
const connectDB = require('./config/db.js');
const trainRoutes = require('./routes/trainRoutes.js');
const scheduleRoutes = require('./routes/scheduleRoutes.js');

const app = express();
const PORT = process.env.PORT || 5004;

// Connect to Database
connectDB();

// Middlewares
app.use(express.json());

// Mount Routers
app.use('/trains', trainRoutes);
app.use('/schedules', scheduleRoutes);

app.listen(PORT, () => console.log(`Provider service running on port ${PORT}`));