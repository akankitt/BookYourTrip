require('dotenv').config();
const express = require('express');
const morgan = require('morgan');
const verifyInternalRequest = require('./middlewares/verifyInternalRequest.js');
const connectDB = require('./config/db.js');
const searchRoutes = require('./routes/searchRoutes.js');

const app = express();
app.use(morgan('dev'));
app.use(express.json());
connectDB();

// Health check endpoint - must be before auth middleware
app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));

// This service is internal-only. We can apply security globally.
app.use(verifyInternalRequest);

app.use('/', searchRoutes);

const PORT = process.env.PORT || 5005;
app.listen(PORT, () => console.log(`Search service listening on port ${PORT}`));