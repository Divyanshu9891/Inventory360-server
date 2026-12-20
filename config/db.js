// const mongoose = require('mongoose');
// module.exports = () => mongoose.connect(process.env.MONGO_URI);
const mongoose = require('mongoose');
module.exports = async () => {
  try {
    const mongoUri = process.env.MONGO_URI?.trim();
    if (!mongoUri) {
      throw new Error('MONGO_URI is not configured. Copy .env.example to .env and set MONGO_URI.');
    }

    await mongoose.connect(mongoUri);
    console.log('✅ MongoDB connected');
  } catch (e) {
    console.error('❌ MongoDB connection failed:', e.message);
    process.exit(1);
  }
};