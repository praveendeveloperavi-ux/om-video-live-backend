// Numbers for the admin dashboard home page
const User = require('../models/User');
const Temple = require('../models/Temple');
const Pooja = require('../models/Pooja');
const DevotionItem = require('../models/DevotionItem');
const Video = require('../models/Video');
const Centre = require('../models/Centre');
const Pravachanam = require('../models/Pravachanam');
const MeditationStyle = require('../models/MeditationStyle');
const HeroSlide = require('../models/HeroSlide');
const CallLog = require('../models/CallLog');
const Payment = require('../models/Payment');
const Review = require('../models/Review');

const DAY = 864e5;

exports.getStats = async (req, res, next) => {
  try {
    const now = Date.now();
    const since7 = new Date(now - 7 * DAY);
    const since30 = new Date(now - 30 * DAY);
    const c = (M, q = {}) => M.countDocuments(q);

    const [
      users, users7, users30, priestsApproved, priestsPending, priestsRejected,
      temples, templesHidden, poojas, devotion, videos, centres, pravachanalu, meditation, slides,
      calls, calls7, calls30, payments30, reviews,
    ] = await Promise.all([
      c(User, { role: 'user' }), c(User, { role: 'user', createdAt: { $gte: since7 } }), c(User, { role: 'user', createdAt: { $gte: since30 } }),
      c(User, { role: 'priest', 'priestProfile.approvalStatus': 'approved' }),
      c(User, { role: 'priest', 'priestProfile.approvalStatus': 'pending' }),
      c(User, { role: 'priest', 'priestProfile.approvalStatus': 'rejected' }),
      c(Temple, { isActive: true }), c(Temple, { isActive: false }), c(Pooja, { isActive: true }), c(DevotionItem, { isActive: true }),
      c(Video, { isActive: true }), c(Centre, { isActive: true }), c(Pravachanam, { isActive: true }), c(MeditationStyle, { isActive: true }), c(HeroSlide, { isActive: true }),
      c(CallLog), c(CallLog, { createdAt: { $gte: since7 } }), c(CallLog, { createdAt: { $gte: since30 } }),
      Payment.find({ createdAt: { $gte: since30 } }).select('amount status').lean(),
      c(Review),
    ]);

    const [recentUsers, pendingPriests, recentCalls] = await Promise.all([
      User.find({ role: 'user' }).sort({ createdAt: -1 }).limit(6).select('name phone email createdAt').lean(),
      User.find({ role: 'priest', 'priestProfile.approvalStatus': 'pending' }).sort({ createdAt: -1 }).limit(6).select('name email priestProfile.city createdAt').lean(),
      CallLog.find({}).sort({ createdAt: -1 }).limit(6).lean(),
    ]);

    // Names for the recent calls (looked up once, no populate)
    const ids = [...new Set(recentCalls.flatMap((x) => [String(x.user), String(x.priest)]))];
    const people = ids.length ? await User.find({ _id: { $in: ids } }).select('name phone').lean() : [];
    const nameOf = (id) => { const p = people.find((u) => String(u._id) === String(id)); return p ? (p.name || p.phone || 'User') : 'Deleted account'; };

    // New users per day, last 14 days
    const since14 = new Date(now - 13 * DAY); since14.setHours(0, 0, 0, 0);
    const joined = await User.find({ role: 'user', createdAt: { $gte: since14 } }).select('createdAt').lean();
    const signups = [];
    for (let i = 0; i < 14; i += 1) {
      const d = new Date(since14.getTime() + i * DAY);
      const key = d.toISOString().slice(0, 10);
      signups.push({ date: key, count: joined.filter((u) => u.createdAt && new Date(u.createdAt).toISOString().slice(0, 10) === key).length });
    }

    const payTotal = payments30.reduce((s, p) => s + (p.amount || 0), 0);

    res.json({
      success: true,
      users: { total: users, last7: users7, last30: users30 },
      priests: { approved: priestsApproved, pending: priestsPending, rejected: priestsRejected },
      content: { temples, templesHidden, poojas, devotion, videos, centres, pravachanalu, meditation, slides },
      activity: { calls, calls7, calls30, payments30: payments30.length, paymentAmount30: payTotal, reviews },
      signups,
      recentUsers,
      pendingPriests,
      recentCalls: recentCalls.map((x) => ({ _id: x._id, user: nameOf(x.user), priest: nameOf(x.priest), createdAt: x.createdAt })),
    });
  } catch (e) { next(e); }
};
