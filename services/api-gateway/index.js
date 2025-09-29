// const proxyMap = {
//   '/api/auth': process.env.AUTH_URL || 'http://auth:5001',
//   '/api/provider': process.env.PROVIDER_URL || 'http://provider:5004',
//   '/api/search': process.env.SEARCH_URL || 'http://search:5005',
//   '/api/booking': process.env.BOOKING_URL || 'http://booking:5006',
//   '/api/pricing': process.env.PRICING_URL || 'http://pricing:5010',
//   '/api/agent': process.env.AGENT_URL || 'http://agent:5020'
// };

require('dotenv').config({ path: __dirname + '/../../envs/api-gateway.env' });
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
app.use(express.json());

const proxyMap = {
  '/api/auth': process.env.AUTH_URL || 'http://localhost:5001',
  // '/api/provider': process.env.PROVIDER_URL || 'http://localhost:5004',
    '/api/provider': 'http://localhost:5004',
  '/api/search': process.env.SEARCH_URL || 'http://localhost:5005',
  '/api/booking': process.env.BOOKING_URL || 'http://localhost:5006',
  '/api/pricing': process.env.PRICING_URL || 'http://localhost:5010',
  '/api/agent': process.env.AGENT_URL || 'http://localhost:5020'
};

for (const prefix in proxyMap) {
  app.use(
    prefix,
    createProxyMiddleware({
      target: proxyMap[prefix],
      changeOrigin: true,
      pathRewrite: {
        [`^${prefix}`]: '',
      },
    })
  );
}

app.get('/health', (req, res) => res.json({ ok: true }));

app.listen(process.env.PORT || 5000, () =>
  console.log('Gateway running on port', process.env.PORT || 5000)
);

