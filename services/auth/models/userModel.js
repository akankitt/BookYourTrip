const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const UserSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required.'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/.+\@.+\..+/, 'Please fill a valid email address']
  },
  passwordHash: {
    type: String,
    required: [true, 'Password is required.']
  },
  name: {
    type: String,
    required: [true, 'Name is required.'],
    trim: true
  },
  role: {
    type: String,
    required: true,
    enum: ["buyer", "provider", "admin"]
  },
  refreshTokens: [String],
  meta: {
    lastLogin: { type: Date }
  }
}, { timestamps: true });

UserSchema.pre('save', async function(next) {
  if (this.isModified('passwordHash')) {
    this.passwordHash = await bcrypt.hash(this.passwordHash, 10);
  }
  next();
});

module.exports = mongoose.model('User', UserSchema);