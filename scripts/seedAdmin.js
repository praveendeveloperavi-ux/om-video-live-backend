// Creates the first admin account from ADMIN_* values in .env (or Render's environment).
// Add --reset to set the existing admin's password (and name) to ADMIN_PASSWORD again.
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');

(async () => {
  try {
    await connectDB(process.env.MONGO_URI);
    const email = (process.env.ADMIN_EMAIL || '').toLowerCase();
    const existing = await User.findOne({ email });
    if (!email || !process.env.ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD first');
    if (existing && process.argv.includes('--reset')) {
      existing.password = process.env.ADMIN_PASSWORD; // hashed by the model on save
      existing.role = 'admin';
      if (process.env.ADMIN_NAME) existing.name = process.env.ADMIN_NAME;
      await existing.save();
      console.log(`Admin password updated: ${email}`);
    } else if (existing) {
      console.log(`Admin already exists: ${email} (run with --reset to set its password from ADMIN_PASSWORD)`);
    } else {
      await User.create({
        name: process.env.ADMIN_NAME || 'Admin',
        email,
        password: process.env.ADMIN_PASSWORD,
        role: 'admin',
      });
      console.log(`Admin created: ${email}`);
    }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
