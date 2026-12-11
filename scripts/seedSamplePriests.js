// Adds 4 starter priests the same way real ones arrive:
//   1. registered on the priest portal (status: pending, with profile + photo)
//   2. approved by the admin (status: approved, approvedBy = the admin account)
// They can log in to the priest portal with their email and the password below.
//   npm run seed:priests                        -> add / refresh the 4 priests
//   npm run seed:priests -- --phone=9876543210  -> Call Now dials this number (use your own to test)
//   npm run seed:priests -- --remove            -> delete them again
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const { storeSamplePhoto } = require('../src/seed/samplePriests');
const Review = require('../src/models/Review');

const PASSWORD = 'Priest@123';
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}`));
const phoneArg = (arg('phone') || '').split('=')[1] || '';
const phone = phoneArg ? '+91' + phoneArg.replace(/\D/g, '').slice(-10) : '';

const PRIESTS = require('../src/data/samplePriests');

(async () => {
  try {
    await connectDB(process.env.MONGO_URI);

    if (arg('remove')) {
      const ids = (await User.find({ role: 'priest', 'priestProfile.isSample': true }, '_id').lean()).map((x) => x._id);
      await Review.deleteMany({ priest: { $in: ids } });
      const r = await User.deleteMany({ _id: { $in: ids } });
      console.log(`✔ Removed ${r.deletedCount} sample priests`);
      return;
    }

    // Admin who approves (created from ADMIN_* in .env if it does not exist yet)
    let admin = await User.findOne({ role: 'admin' });
    if (!admin && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
      admin = await User.create({ name: process.env.ADMIN_NAME || 'Admin', email: process.env.ADMIN_EMAIL.toLowerCase(), password: process.env.ADMIN_PASSWORD, role: 'admin' });
      console.log('✔ Admin account created:', admin.email);
    }

    // Older samples from the first version of this script
    await User.deleteMany({ role: 'priest', 'priestProfile.isSample': true, email: /@omvideo\.local$/ });


    for (const s of PRIESTS) {
      // 1. registration (as on the priest portal)
      let u = await User.findOne({ email: s.email });
      if (!u) {
        u = await User.create({
          name: s.name, email: s.email, password: PASSWORD, role: 'priest',
          priestProfile: { approvalStatus: 'pending', submittedAt: new Date(), isSample: true },
        });
      }
      // profile + photo (as filled in on the priest portal)
      // photo stored in MongoDB (GridFS) so the live server can serve it; the name changes when the photo changes
      u.name = s.name;
      u.avatar = await storeSamplePhoto(s.photo);
      const prev = u.priestProfile?.toObject?.() || u.priestProfile || {};
      // rating + reviewCount come only from real reviews in the `reviews` collection
      const [agg] = await Review.aggregate([{ $match: { priest: u._id } }, { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]);
      u.priestProfile = { ...prev, isAvailable: true, ...s.p, rating: agg ? Math.round(agg.avg * 10) / 10 : 0, reviewCount: agg?.n || 0, contactPhone: phone || prev.contactPhone || '', isSample: true };
      // 2. approval (as done in the admin panel)
      u.priestProfile.approvalStatus = 'approved';
      u.priestProfile.approvedAt = new Date();
      u.priestProfile.approvedBy = admin?._id;
      u.markModified('priestProfile');
      await u.save({ validateModifiedOnly: true });
      console.log(`✔ ${s.name} — registered, profile + photo added, approved`);
    }
    console.log(`\nPriest portal logins: <email above> / ${PASSWORD}`);
    PRIESTS.forEach((s) => console.log('  ' + s.email));
    console.log(phone ? `Call Now will dial ${phone}` : 'No phone given: Call Now will say the priest has not added a number yet.');
  } catch (err) {
    console.error('✖', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
