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
const Review = require('../src/models/Review');

const PASSWORD = 'Priest@123';
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}`));
const phoneArg = (arg('phone') || '').split('=')[1] || '';
const phone = phoneArg ? '+91' + phoneArg.replace(/\D/g, '').slice(-10) : '';

const PRIESTS = [
  { photo: 'priest1.webp', name: 'Sri Venkatesh Sharma', email: 'venkatesh.sharma@sample.omvideo', p: { education: 'Veda Pandit, Agama Shastra', tradition: 'Smartha Tradition', poojasPerformed: 500, devoteesServed: 1200, weeklyDays: [0, 1, 2, 3, 4, 5, 6], experienceYears: 15, languages: ['Telugu', 'Sanskrit', 'Hindi'], geo: { lat: 17.4375, lng: 78.4483 }, city: 'Hyderabad', services: ['Ganapathi Pooja', 'Satyanarayana Vratham', 'Rudrabhishekam', 'Lakshmi Pooja'], bio: 'A highly experienced Vedic priest, known for conducting poojas with devotion and traditional Vedic rituals.' } },
  { photo: 'priest2.webp', name: 'Sri Raghava Acharya', email: 'raghava.acharya@sample.omvideo', p: { education: 'Agama Shastra Pravina', tradition: 'Vaishnava Tradition', poojasPerformed: 820, devoteesServed: 2100, weeklyDays: [1, 2, 3, 4, 5, 6], experienceYears: 20, languages: ['Telugu', 'Kannada'], geo: { lat: 17.4399, lng: 78.4983 }, city: 'Hyderabad', services: ['Griha Pravesham', 'Satyanarayana Vratham', 'Navagraha Pooja'], bio: 'Performs house-warming and Navagraha poojas following Agama traditions.' } },
  { photo: 'priest3.webp', name: 'Sri Krishna Kumar', email: 'krishna.kumar@sample.omvideo', p: { education: 'Krishna Yajurveda', tradition: 'Smartha Tradition', poojasPerformed: 310, devoteesServed: 900, weeklyDays: [0, 2, 4, 6], experienceYears: 12, languages: ['Telugu', 'Hindi'], geo: { lat: 17.4948, lng: 78.3996 }, city: 'Hyderabad', services: ['Lakshmi Pooja', 'Ganapathi Pooja', 'Vahana Pooja'], bio: 'Conducts family poojas and festival rituals with clear explanations in Telugu and Hindi.', isAvailable: false } },
  { photo: 'priest4.webp', name: 'Sri Subrahmanya Sastry', email: 'subrahmanya.sastry@sample.omvideo', p: { education: 'Rigveda, Homa Vidhi', tradition: 'Shaiva Tradition', poojasPerformed: 260, devoteesServed: 640, weeklyDays: [1, 3, 5, 6], experienceYears: 8, languages: ['Tamil', 'Sanskrit', 'Telugu'], geo: { lat: 13.0339, lng: 80.2619 }, city: 'Chennai', services: ['Ayush Homam', 'Ganapathi Homam', 'Sudarshana Homam'], bio: 'Specialises in homams and Vedic chanting for health and new beginnings.' } },
];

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

    const uploads = path.join(__dirname, '..', 'uploads', 'priests');
    fs.mkdirSync(uploads, { recursive: true });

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
      const file = `sample-${s.photo}`;
      fs.copyFileSync(path.join(__dirname, 'sample-priests', s.photo), path.join(uploads, file));
      u.name = s.name;
      u.avatar = `/uploads/priests/${file}`;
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
