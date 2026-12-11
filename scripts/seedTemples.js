// Adds the starter list of major temples (src/data/temples.js) to MongoDB.
//   npm run seed:temples            adds temples that are not in the database yet (never overwrites admin edits)
//   npm run seed:temples -- --update   also refreshes seed temples from the list (photos and admin-only fields are kept)
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const Temple = require('../src/models/Temple');
const TEMPLES = require('../src/data/temples');

const update = process.argv.includes('--update');

(async () => {
  try {
    await connectDB(process.env.MONGO_URI);
    let added = 0;
    let refreshed = 0;
    for (const t of TEMPLES) {
      const { slug, ...data } = t;
      if (update) {
        const r = await Temple.updateOne({ slug, source: 'seed' }, { $set: data });
        if (r.modifiedCount) refreshed += 1;
        if (r.matchedCount) continue;
      }
      const r = await Temple.updateOne({ slug }, { $setOnInsert: { slug, ...data, source: 'seed' } }, { upsert: true });
      if (r.upsertedCount) added += 1;
    }
    const total = await Temple.countDocuments({ isActive: true });
    console.log(`✔ Temples added: ${added}${update ? `, refreshed: ${refreshed}` : ''}. Temples in the app now: ${total}`);
  } catch (err) {
    console.error('✖', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
