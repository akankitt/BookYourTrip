require('dotenv').config();
const express = require('express');
const morgan = require('morgan');
const connectDB = require('./config/db.js');
const verifyInternalRequest = require('./middlewares/verifyInternalRequest.js');
const userRoutes = require('./routes/userRoutes.js');

const app = express();
app.use(morgan('dev'));
app.use(express.json());
connectDB();

// Health check endpoint - must be before auth middleware
app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));

app.use(verifyInternalRequest);
app.use('/', userRoutes);

const PORT = process.env.PORT || 5008;
app.listen(PORT, () => console.log(`✓ User service running on port ${PORT}`));