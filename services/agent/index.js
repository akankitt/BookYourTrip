require('dotenv').config();
const express = require('express');
const morgan = require('morgan');
const verifyInternalRequest = require('./middlewares/verifyInternalRequest'); // Assuming you create this
const agentRoutes = require('./routes/agentRoutes');

const app = express();
app.use(morgan('dev'));
app.use(express.json());

// Health check endpoint - must be before auth middleware
app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));

// Security: All requests to this service MUST come from the gateway.
app.use(verifyInternalRequest);

// Routes
app.use('/', agentRoutes);

const PORT = process.env.PORT || 5020;
app.listen(PORT, () => console.log(`✓ AI Agent service running on port ${PORT}`));