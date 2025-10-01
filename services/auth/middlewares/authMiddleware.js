// This middleware now just reads the trusted header from the gateway
const protect = (req, res, next) => {
  const userInfoHeader = req.headers['x-user-info'];

  if (!userInfoHeader) {
    return res.status(401).json({ error: 'Not authorized, no user info provided by gateway.' });
  }

  try {
    const userInfo = JSON.parse(userInfoHeader);
    req.user = { userId: userInfo.userId, role: userInfo.role };
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Not authorized, user info header is malformed.' });
  }
};

module.exports = { protect };