const jwt = require('jsonwebtoken');

// This function validates the short-lived access token from the auth service
const verifyProvider = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Not authorized, no token provided.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    // 1. Verify the token using the ACCESS_TOKEN_SECRET
    // This secret must match the one in your auth service .env file
    const payload = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

    // 2. Perform the role-specific check required for this service
    if (payload.role !== 'provider') {
      return res.status(403).json({ error: 'Forbidden: You do not have provider privileges.' });
    }
    
    // 3. Attach the provider's ID to the request object for use in controllers
    // The payload from the auth service uses 'userId', so we map it here.
    req.providerId = payload.userId;
    next();

  } catch (error) {
    // This block will catch errors like expired tokens ('TokenExpiredError')
    // and tokens with an invalid signature.
    return res.status(401).json({ error: 'Not authorized, token failed or expired.' });
  }
};

module.exports = { verifyProvider };