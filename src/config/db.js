const mongoose = require('mongoose');

async function connectDB(uri) {
  if (!uri || uri.includes('<user>')) throw new Error('MONGO_URI is not set in backend/.env. Run: npm run setup');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

module.exports = connectDB;
