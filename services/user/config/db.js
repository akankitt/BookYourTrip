const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Connect to the MongoDB instance specified in the .env file
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✓ User service connected to MongoDB.');
  } catch (err) {
    console.error('✗ User service DB connection error:', err);
    // Exit the process with a failure code if the connection fails
    process.exit(1);
  }
};

module.exports = connectDB;