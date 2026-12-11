// npm run fix:indexes
// Makes the users/otps indexes match this app (unique + sparse on email and phone).
// Only index definitions change; no documents are deleted.
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Otp = require('../src/models/Otp');

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    for (const M of [User, Otp]) {
      const dropped = await M.syncIndexes();
      console.log(`✔ ${M.collection.name}: indexes in sync${dropped.length ? ` (replaced: ${dropped.join(', ')})` : ''}`);
    }
  } catch (err) {
    console.error('✖', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
