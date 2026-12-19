const { langOf } = require('../utils/translations');
// Priests for the mobile app. All data comes from the `users` collection (role: 'priest').
const mongoose = require('mongoose');
const User = require('../models/User');
const CallLog = require('../models/CallLog');
const Review = require('../models/Review');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');

const LISTED = { role: 'priest', isActive: { $ne: false }, 'priestProfile.approvalStatus': 'approved' };
const escape = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Straight-line distance in km between two GPS points
function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
const hasGeo = (g) => g && Number.isFinite(g.lat) && Number.isFinite(g.lng);
const NEARBY_KM = 50;

// Public shape: no phone numbers or UPI IDs here
// the priest's text in the app's language (auto-translated), or as they wrote it
function toPublic(u, lang = 'en') {
  const p = u.priestProfile || {};
  const tr = u.priestTranslations?.[lang] || {};
  const pick = (k, v) => (typeof tr[k] === 'string' && tr[k]) || v;
  return {
    ...toPublicRaw(u, p),
    name: pick('name', u.name),
    bio: pick('bio', p.bio || ''),
    city: pick('city', p.city || ''),
    tradition: pick('tradition', p.tradition || ''),
    education: pick('education', p.education || ''),
    services: Array.isArray(tr.services) && tr.services.some(Boolean) ? (p.services || []).map((x, i) => tr.services[i] || x) : p.services || [],
  };
}
function toPublicRaw(u, p) {
  return {
    _id: u._id,
    name: u.name,
    avatar: u.avatar || '',
    verified: p.approvalStatus === 'approved',
    rating: p.rating || 0,
    reviewCount: p.reviewCount || 0,
    experienceYears: p.experienceYears || 0,
    languages: p.languages || [],
    services: p.services || [],
    city: p.city || '',
    bio: p.bio || '',
    isAvailable: p.isAvailable !== false,
    hasPhone: Boolean(p.contactPhone || u.phone),
    hasUpi: Boolean(p.upiId),
    education: p.education || '',
    tradition: p.tradition || '',
    poojasPerformed: p.poojasPerformed || 0,
    devoteesServed: p.devoteesServed || 0,
    satisfaction: p.reviewCount ? Math.round(((p.rating || 0) / 5) * 100) : 0, // % from the average rating
    weeklyDays: Array.isArray(p.weeklyDays) && p.weeklyDays.length ? p.weeklyDays : [0, 1, 2, 3, 4, 5, 6],
  };
}

// GET /api/priests?search=&nearby=1&available=1&experienced=1
async function listPriests(req, res) {
  const filter = { ...LISTED };
  const and = [];
  const search = String(req.query.search || '').trim();
  if (search) {
    const rx = new RegExp(escape(search), 'i');
    and.push({ $or: [{ name: rx }, { 'priestProfile.services': rx }, { 'priestProfile.city': rx }, { 'priestProfile.languages': rx }] });
  }
  // Nearby with the phone's live GPS position: priests within 50 km, closest first
  const here = { lat: Number(req.query.lat), lng: Number(req.query.lng) };
  const useGps = req.query.nearby === '1' && hasGeo(here) && Math.abs(here.lat) <= 90 && Math.abs(here.lng) <= 180;
  if (req.query.nearby === '1' && !useGps) {
    // No GPS: same city as the logged-in user (from their saved profile)
    const city = req.user.location?.city;
    if (city) and.push({ 'priestProfile.city': new RegExp(`^${escape(city)}$`, 'i') });
  }
  if (req.query.available === '1') and.push({ 'priestProfile.isAvailable': { $ne: false } });
  if (req.query.experienced === '1') and.push({ 'priestProfile.experienceYears': { $gte: 10 } });
  if (and.length) filter.$and = and;

  const sort = req.query.experienced === '1'
    ? { 'priestProfile.experienceYears': -1, 'priestProfile.rating': -1 }
    : { 'priestProfile.rating': -1, 'priestProfile.reviewCount': -1 };

  const priests = await User.find(filter).sort(sort).limit(useGps ? 500 : 100).lean();
  if (!useGps) return res.json({ success: true, items: priests.map((u) => toPublic(u, langOf(req))) });

  const items = priests
    .filter((u) => hasGeo(u.priestProfile?.geo))
    .map((u) => ({ ...toPublic(u, langOf(req)), distanceKm: Math.round(distanceKm(here, u.priestProfile.geo) * 10) / 10 }))
    .filter((x) => x.distanceKm <= NEARBY_KM)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 100);
  res.json({ success: true, items, radiusKm: NEARBY_KM });
}

// GET /api/priests/:id
async function getPriest(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Priest not found');
  const priest = await User.findOne({ ...LISTED, _id: req.params.id }).lean();
  if (!priest) throw new ApiError(404, 'Priest not found');
  res.json({ success: true, priest: toPublic(priest, langOf(req)) });
}

// POST /api/priests/:id/call  body: { source?: 'list' | 'profile' }
// Returns the number to dial and saves the call in `calllogs`.
async function callPriest(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Priest not found');
  const priest = await User.findOne({ ...LISTED, _id: req.params.id }).lean();
  if (!priest) throw new ApiError(404, 'Priest not found');
  const phone = priest.priestProfile?.contactPhone || priest.phone;
  if (!phone) throw new ApiError(404, 'This priest has not added a phone number yet');
  const source = ['list', 'profile', 'whatsapp'].includes(req.body?.source) ? req.body.source : 'profile';
  await CallLog.create({ user: req.user._id, priest: priest._id, source });
  console.log(`[calls] ${req.user.phone || req.user._id} called priest ${priest.name}`);
  res.json({ success: true, phone });
}

async function findListedPriest(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Priest not found');
  const priest = await User.findOne({ ...LISTED, _id: id });
  if (!priest) throw new ApiError(404, 'Priest not found');
  return priest;
}

// GET /api/priests/:id/reviews?limit=20
async function listReviews(req, res) {
  const priest = await findListedPriest(req.params.id);
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const reviews = await Review.find({ priest: priest._id }).sort({ createdAt: -1 }).limit(limit).populate('user', 'name avatar').lean();
  const mine = await Review.findOne({ priest: priest._id, user: req.user._id }).lean();
  res.json({
    success: true,
    total: await Review.countDocuments({ priest: priest._id }),
    mine: mine ? { rating: mine.rating, comment: mine.comment } : null,
    items: reviews.map((r) => ({
      _id: r._id,
      name: r.user?.name || 'Devotee',
      avatar: r.user?.avatar || '',
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
      isMine: String(r.user?._id) === String(req.user._id),
    })),
  });
}

// POST /api/priests/:id/reviews  body: { rating 1-5, comment }
// One review per devotee per priest (posting again updates it). The priest's rating is recalculated.
async function saveReview(req, res) {
  const priest = await findListedPriest(req.params.id);
  if (String(priest._id) === String(req.user._id)) throw new ApiError(400, 'You cannot review yourself');
  const rating = Number(req.body?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ApiError(400, 'Choose a rating from 1 to 5 stars');
  const comment = String(req.body?.comment || '').trim().slice(0, 600);

  await Review.findOneAndUpdate(
    { priest: priest._id, user: req.user._id },
    { rating, comment },
    { upsert: true, new: true, runValidators: true }
  );
  const [agg] = await Review.aggregate([{ $match: { priest: priest._id } }, { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]);
  priest.priestProfile.rating = Math.round((agg?.avg || 0) * 10) / 10;
  priest.priestProfile.reviewCount = agg?.n || 0;
  priest.markModified('priestProfile');
  await priest.save({ validateModifiedOnly: true });
  console.log(`[reviews] ${req.user.phone || req.user._id} rated ${priest.name} ${rating}★`);
  res.json({ success: true, rating: priest.priestProfile.rating, reviewCount: priest.priestProfile.reviewCount });
}

// POST /api/priests/:id/pay  body: { amount }
// Saves the payment in `payments` and returns what the UPI app (PhonePe) needs.
async function startPayment(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Priest not found');
  const priest = await User.findOne({ ...LISTED, _id: req.params.id }).lean();
  if (!priest) throw new ApiError(404, 'Priest not found');
  const upiId = priest.priestProfile?.upiId;
  if (!upiId) throw new ApiError(400, 'This priest has not added a UPI ID yet');
  const amount = Math.round(Number(req.body?.amount) * 100) / 100;
  if (!Number.isFinite(amount) || amount < 1 || amount > 100000) throw new ApiError(400, 'Enter an amount between ₹1 and ₹1,00,000');
  const ref = `OMV${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const note = `Dakshina via Om Video`;
  await Payment.create({ user: req.user._id, priest: priest._id, amount, upiId, note, ref });
  res.json({ success: true, payment: { upiId, payeeName: priest.name, amount, note, ref } });
}

module.exports = {
  startPayment, listPriests, getPriest, callPriest, listReviews, saveReview };
