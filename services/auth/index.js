require('dotenv').config({ path: __dirname + '/../../envs/auth.env' });
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());

const MONGO = process.env.MONGO_URI;
mongoose.connect(MONGO).then(()=>console.log('auth mongo connected'));

const UserSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true, // This option creates a unique index on the 'email' field
      trim: true,
      lowercase: true
    },
    passwordHash: {
      type: String,
      required: true
    },
    name: {
      type: String,
      required: true
    },
    role: {
      type: String,
      required: true,
      enum: ["buyer", "provider", "admin"] // Enforces that the role must be one of these values
    },
    phone: {
      type: String,
      required: false // Optional field
    },
    meta: {
      lastLogin: { type: Date },
      prefs: { type: Object }
    }
  },
  {
    timestamps: true // This option automatically adds 'createdAt' and 'updatedAt' fields
  }
);
const User = mongoose.model('User', UserSchema);

app.post('/auth/signup', async (req,res)=>{
  const { email, password, name, role } = req.body;
  const hash = await bcrypt.hash(password, 10);
  try {
    const u = await User.create({ email, passwordHash: hash, name, role });
    res.json({ id: u._id });
  } catch(e){ res.status(400).json({ error: e.message }); }
});

app.post('/auth/login', async (req,res)=>{
  const { email, password } = req.body;
  const u = await User.findOne({ email });
  if(!u) return res.status(401).json({ error: 'invalid' });
  const ok = await bcrypt.compare(password, u.passwordHash);
  if(!ok) return res.status(401).json({ error: 'invalid' });
  const token = jwt.sign({ userId: u._id, role:u.role }, process.env.JWT_SECRET || 'devsecret', { expiresIn:'6h' });
  res.json({ token, role: u.role });
});

app.get('/auth/me', async (req,res)=>{
  const a = req.headers.authorization;
  if(!a) return res.status(401).json({ error:'no token' });
  try {
    const token = a.split(' ')[1];
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');
    const user = await User.findById(payload.userId).select('-passwordHash');
    res.json(user);
  } catch(e){ res.status(401).json({ error:'invalid token' }); }
});

app.listen(process.env.PORT || 5001, ()=>console.log('auth listening', process.env.PORT||5001));
