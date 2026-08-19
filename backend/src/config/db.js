const mongoose = require('mongoose');

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/rasa-sulsel';

async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log(`✓ MongoDB terhubung: ${MONGODB_URI}`);
  } catch (err) {
    console.error('✗ Gagal terhubung ke MongoDB:', err.message);
    console.error('  Pastikan MongoDB berjalan dan MONGODB_URI benar.');
    process.exit(1);
  }
}

module.exports = { connectDB, MONGODB_URI };
