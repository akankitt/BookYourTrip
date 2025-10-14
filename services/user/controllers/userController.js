const User = require('../models/userModel');
const bcrypt = require('bcrypt');

const getUserInfo = (req) => JSON.parse(req.headers['x-user-info'] || '{}');

// GET /profile - Get the current user's profile
exports.getProfile = async (req, res) => {
    const { userId } = getUserInfo(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized.' });

    try {
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ error: 'User not found.' });
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// PUT /profile - Update non-sensitive profile info
exports.updateProfile = async (req, res) => {
    const { userId } = getUserInfo(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized.' });

    const fieldsToUpdate = {};
    if (req.body.name) fieldsToUpdate.name = req.body.name;

    if (Object.keys(fieldsToUpdate).length === 0) {
        return res.status(400).json({ error: 'No valid fields provided for update.' });
    }

    try {
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { $set: fieldsToUpdate },
            { new: true, runValidators: true }
        );
        if (!updatedUser) return res.status(404).json({ error: 'User not found.' });
        res.status(200).json(updatedUser);
    } catch (error) {
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// PUT /profile/change-email - Update the user's email
exports.changeEmail = async (req, res) => {
    const { userId } = getUserInfo(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized.' });

    let { newEmail, currentPassword } = req.body;
    if (typeof newEmail === 'string') {
        newEmail = newEmail.trim().toLowerCase();
    }

    try {
        // Step 1: Fetch the user WITH their hash to verify the password
        const user = await User.findById(userId).select('+passwordHash');
        if (!user) return res.status(404).json({ error: 'User not found.' });

        // Step 2: Verify the current password
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) return res.status(401).json({ error: 'Incorrect password.' });

        // Step 3: Check if the new email is already in use
    const existingUser = await User.findOne({ email: newEmail });
        if (existingUser && existingUser._id.toString() !== userId) {
            return res.status(409).json({ error: 'This email address is already in use.' });
        }

        // --- THIS IS THE FIX ---
        // Step 4: Perform an atomic update using findByIdAndUpdate and $set.
        // This updates ONLY the 'email' field and does not trigger any 'save' hooks.
    await User.findByIdAndUpdate(userId, { $set: { email: newEmail } });
        
        res.status(200).json({ message: 'Email updated successfully.' });
    } catch (error) {
        console.error("Change Email Error:", error);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

// PUT /profile/change-password - Update the user's password atomically
exports.changePassword = async (req, res) => {
    const { userId } = getUserInfo(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized.' });

    const { currentPassword, newPassword } = req.body;

    try {
        // Step 1: Fetch the user WITH their hash to verify the password
        const user = await User.findById(userId).select('+passwordHash');
        if (!user) return res.status(404).json({ error: 'User not found.' });
        
        // Step 2: Verify the current password
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) return res.status(401).json({ error: 'Incorrect current password.' });

        // --- THIS IS THE FIX ---
        // Step 3: Hash the new password.
        const newPasswordHash = await bcrypt.hash(newPassword, 10);

        // Step 4: Perform an atomic update for ONLY the 'passwordHash' field.
        await User.findByIdAndUpdate(userId, { $set: { passwordHash: newPasswordHash } });

        res.status(200).json({ message: 'Password updated successfully.' });
    } catch (error) {
        console.error("Change Password Error:", error);
        res.status(500).json({ error: 'Internal server error.' });
    }
};