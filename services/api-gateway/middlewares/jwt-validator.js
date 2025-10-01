import jwt from 'jsonwebtoken';

const validateAndPassUserInfo = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];
        try {
            const payload = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
            req.headers['x-user-info'] = JSON.stringify({ userId: payload.userId, role: payload.role });
        } catch (error) {
            // Do nothing if token is invalid/expired
        }
        delete req.headers.authorization;
    }
    next();
};

export default validateAndPassUserInfo;