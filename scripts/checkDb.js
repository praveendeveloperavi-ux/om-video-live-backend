// npm run check:db
// Connects to MONGO_URI and shows what is stored, plus any index that would block saving users.
require('dotenv').config();
const mongoose = require('mongoose');

(async () => {
  try {
    console.log('Connecting to', (process.env.MONGO_URI || '').replace(/\/\/([^:]+):[^@]+@/, '//$1:****@'));
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    const db = mongoose.connection.db;
    console.log('✔ Connected to database:', db.databaseName, '\n');

    const cols = await db.listCollections().toArray();
    if (!cols.length) console.log('(no collections yet: they are created on the first save)');
    for (const c of cols) console.log(`  ${c.name.padEnd(20)} ${await db.collection(c.name).countDocuments()} documents`);

    if (cols.some((c) => c.name === 'users')) {
      console.log('\nIndexes on "users":');
      const idx = await db.collection('users').indexes();
      for (const i of idx) {
        const bad = i.unique && !i.sparse && !i.partialFilterExpression && (i.key.email || i.key.phone);
        console.log(`  ${i.name.padEnd(14)} unique=${!!i.unique} sparse=${!!i.sparse}${bad ? '   ⚠ blocks users without an email/phone (fix: npm run fix:indexes)' : ''}`);
      }
      console.log('\nLatest 5 users:');
      const latest = await db.collection('users').find({}, { projection: { password: 0 } }).sort({ _id: -1 }).limit(5).toArray();
      latest.forEach((u) => console.log(' ', JSON.stringify({ phone: u.phone, email: u.email, name: u.name, age: u.age, gender: u.gender, location: u.location, language: u.language, profileCompleted: u.profileCompleted, role: u.role })));
    }
  } catch (err) {
    console.error('✖ Could not connect:', err.message);
    if (/ENOTFOUND|querySrv/.test(err.message)) console.error('  → Check the cluster address in MONGO_URI and your internet connection.');
    if (/auth|Authentication/i.test(err.message)) console.error('  → Wrong username/password in MONGO_URI.');
    if (/timed out|Server selection/i.test(err.message)) console.error('  → In MongoDB Atlas → Network Access, add your current IP address (or 0.0.0.0/0 for testing).');
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
