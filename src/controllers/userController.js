const ApiError = require('../utils/ApiError');
const { GENDERS } = require('../models/User');
const Language = require('../models/Language');
const State = require('../models/State');
const Country = require('../models/Country');
const SavedItem = require('../models/SavedItem');
const Download = require('../models/Download');
const CallLog = require('../models/CallLog');
const Payment = require('../models/Payment');
const JapaSession = require('../models/JapaSession');
const MeditationSession = require('../models/MeditationSession');
const Review = require('../models/Review');
const User = require('../models/User');

const str = (v, max = 80) => String(v ?? '').trim().slice(0, max);

// PATCH /api/users/me
// body: any of name, email, avatar, age, gender, location {city, state?, country, lat?, lng?}, language, notificationsEnabled
// profileCompleted is set automatically once name, age, gender, location and language are all filled.
async function updateMe(req, res) {
  const u = req.user;
  const b = req.body || {};

  if (b.name !== undefined) {
    const name = str(b.name, 50);
    if (name.length < 2) throw new ApiError(400, 'Name must be at least 2 characters');
    u.name = name;
  }
  if (b.email !== undefined) u.email = str(b.email, 120).toLowerCase() || undefined;
  if (b.avatar !== undefined) {
    const a = String(b.avatar || '');
    // a photo from the phone arrives as a small data:image (resized to 256px in the app)
    if (a.startsWith('data:image/')) {
      if (a.length > 300000) throw new ApiError(400, 'Photo is too large');
      u.avatar = a;
    } else u.avatar = str(a, 500);
  }
  if (b.family !== undefined) {
    if (!Array.isArray(b.family) || b.family.length > 20) throw new ApiError(400, 'Up to 20 family members');
    u.family = b.family.map((m) => {
      const name = str(m?.name, 50);
      if (name.length < 2) throw new ApiError(400, 'Each family member needs a name');
      const dob = str(m?.dob, 10);
      if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) throw new ApiError(400, 'Date of birth must be YYYY-MM-DD');
      return { name, relation: str(m?.relation, 30), dob, gotra: str(m?.gotra, 40), nakshatra: str(m?.nakshatra, 40), rashi: str(m?.rashi, 40) };
    });
  }
  if (b.age !== undefined) {
    const age = Number(b.age);
    if (!Number.isInteger(age) || age < 1 || age > 120) throw new ApiError(400, 'Enter a valid age (1–120)');
    u.age = age;
  }
  if (b.gender !== undefined) {
    if (!GENDERS.includes(b.gender)) throw new ApiError(400, 'Invalid gender');
    u.gender = b.gender;
  }
  if (b.location !== undefined) {
    const l = b.location || {};
    const loc = { city: str(l.city), state: str(l.state), country: str(l.country) || 'India' };
    if (!loc.city) throw new ApiError(400, 'City is required');
    // State is optional. If one is sent and the database has a state list for the country, it must be in it
    const country = loc.state ? await Country.findOne({ name: loc.country }).lean() : null;
    if (country && (await State.exists({ countryIso: country.iso }))) {
      if (!(await State.exists({ countryIso: country.iso, name: loc.state, isActive: true }))) throw new ApiError(400, 'Unknown state');
    }
    if (Number.isFinite(l.lat) && Number.isFinite(l.lng)) Object.assign(loc, { lat: l.lat, lng: l.lng });
    u.location = loc;
  }
  if (b.language !== undefined) {
    if (!(await Language.exists({ code: b.language, isActive: true }))) throw new ApiError(400, 'Unsupported language');
    u.language = b.language;
  }
  if (b.notificationsEnabled !== undefined) u.notificationsEnabled = Boolean(b.notificationsEnabled);

  if (u.hasCompleteProfile()) {
    u.profileCompleted = true;
    u.onboardingRequired = false;
  }
  await u.save({ validateModifiedOnly: true });
  console.log(`[users] saved ${u.phone || u.email}: ${Object.keys(b).join(', ')}${u.profileCompleted ? ' (profile complete)' : ''}`);
  res.json({ success: true, user: u });
}

// GET /api/users/me/summary  — counts shown as badges on the Profile screen (from MongoDB)
async function mySummary(req, res) {
  const [savedCount, downloadsCount] = await Promise.all([
    SavedItem.countDocuments({ user: req.user._id }),
    Download.countDocuments({ user: req.user._id }),
  ]);
  res.json({ success: true, savedCount, downloadsCount });
}

// POST /api/users/me/location  body: { lat, lng, accuracy? }
// Live GPS position from the app (sent while "Nearby" is on)
async function saveLocation(req, res) {
  const lat = Number(req.body?.lat);
  const lng = Number(req.body?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new ApiError(400, 'Invalid location');
  }
  const accuracy = Number(req.body?.accuracy);
  req.user.lastLocation = { lat, lng, accuracy: Number.isFinite(accuracy) ? Math.round(accuracy) : undefined, updatedAt: new Date() };
  await req.user.save({ validateModifiedOnly: true });
  res.json({ success: true, lastLocation: req.user.lastLocation });
}

// GET /api/users/me/bookings — the user's priest calls and dakshina payments, newest first
async function myBookings(req, res) {
  const [calls, payments] = await Promise.all([
    CallLog.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).populate('priest', 'name avatar priestProfile.speciality').lean(),
    Payment.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).populate('priest', 'name avatar').lean(),
  ]);
  const priest = (p) => (p ? { _id: p._id, name: p.name, avatar: p.avatar } : null);
  const items = [
    ...calls.map((c) => ({ _id: c._id, kind: c.source === 'whatsapp' ? 'whatsapp' : 'call', priest: priest(c.priest), createdAt: c.createdAt })),
    ...payments.map((p) => ({ _id: p._id, kind: 'payment', priest: priest(p.priest), amount: p.amount, status: p.status, ref: p.ref, createdAt: p.createdAt })),
  ].filter((x) => x.priest).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ success: true, items });
}

// DELETE /api/users/me — deletes the account and everything saved for it
async function deleteMe(req, res) {
  if (req.user.role !== 'user') throw new ApiError(403, 'Only app accounts can be deleted here');
  const user = req.user._id;
  await Promise.all([
    SavedItem.deleteMany({ user }), Download.deleteMany({ user }), CallLog.deleteMany({ user }),
    JapaSession.deleteMany({ user }), MeditationSession.deleteMany({ user }), Review.deleteMany({ user }),
  ]);
  await User.deleteOne({ _id: user });
  console.log(`[users] deleted account ${req.user.phone || req.user._id}`);
  res.json({ success: true });
}

module.exports = { updateMe, mySummary, saveLocation, myBookings, deleteMe };
