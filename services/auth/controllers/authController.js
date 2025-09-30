const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel.js');

// --- Helper Function: Generate Tokens (No changes) ---
const generateTokens = (user) => {
    const accessToken = jwt.sign(
        { userId: user._id, role: user.role },
        process.env.ACCESS_TOKEN_SECRET,
        { expiresIn: process.env.ACCESS_TOKEN_EXPIRATION }
    );
    const refreshToken = jwt.sign(
        { userId: user._id, role: user.role },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRATION }
    );
    return { accessToken, refreshToken };
};

// --- Route Handlers ---

const signup = async (req, res) => {
    const { email, password, name, role } = req.body;
    try {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({ error: 'An account with this email already exists.' });
        }
        const user = await User.create({ email, passwordHash: password, name, role });
        res.status(201).json({ id: user._id, message: "User created successfully." });
    } catch (e) {
        res.status(500).json({ error: 'An unexpected error occurred.', details: e.message });
    }
};

const login = async (req, res) => {
    console.log('Login attempt with raw body:', req.body); // Keep this for now

    const email = req.body.email ? req.body.email.trim() : undefined;
    const password = req.body.password; // Passwords can intentionally have spaces, but we trim the email.

    // Check if email or password is now missing after potential trimming/bad input
    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required.' });
    }

    try {
        // Use the cleaned email to find the user
        const user = await User.findOne({ email });
        if (!user) {
            console.log(`Login failed: No user found for email ${email}`);
            return res.status(401).json({ error: 'Invalid credentials.' });
        }

        // Use the raw password from the form to compare with the hash
        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            console.log(`Login failed: Password mismatch for user ${email}`);
            return res.status(401).json({ error: 'Invalid credentials.' });
        }

        // If we get here, login is successful
        console.log(`Login successful for user ${email}`);
        const { accessToken, refreshToken } = generateTokens(user);

        user.refreshTokens.push(refreshToken);
        user.meta.lastLogin = new Date();
        await user.save();
        
        res.cookie('jwt', refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'Lax',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.json({ accessToken, role: user.role, name: user.name });
    } catch (e) {
        console.error('Error during login process:', e);
        res.status(500).json({ error: 'An unexpected error occurred.', details: e.message });
    }
};

const refresh = async (req, res) => {
    const refreshToken = req.cookies.jwt;
    if (!refreshToken) return res.status(401).json({ error: "Authentication error: No refresh token." });

    try {
        const payload = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
        const user = await User.findById(payload.userId);
        if (!user || !user.refreshTokens.includes(refreshToken)) {
            return res.status(403).json({ error: "Forbidden: Invalid refresh token." });
        }
        const accessToken = jwt.sign(
            { userId: user._id, role: user.role },
            process.env.ACCESS_TOKEN_SECRET,
            { expiresIn: process.env.ACCESS_TOKEN_EXPIRATION }
        );
        res.json({ accessToken });
    } catch (error) {
        return res.status(403).json({ error: "Forbidden: Invalid or expired refresh token." });
    }
};

const logout = async (req, res) => {
    const refreshToken = req.cookies.jwt;
    if (!refreshToken) return res.sendStatus(204);

    res.clearCookie('jwt', { httpOnly: true, sameSite: 'Lax', secure: process.env.NODE_ENV === 'production' });

    try {
        const payload = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
        await User.findByIdAndUpdate(payload.userId, {
            $pull: { refreshTokens: refreshToken }
        });
    } catch (error) {}

    res.status(200).json({ message: "You have been logged out successfully." });
};

const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select('-passwordHash -refreshTokens');
        if (!user) return res.status(404).json({ error: "User not found." });
        res.json(user);
    } catch (e) {
        res.status(500).json({ error: 'An unexpected error occurred.', details: e.message });
    }
};

module.exports = { signup, login, refresh, logout, getMe };