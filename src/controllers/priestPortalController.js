// Priest portal: a logged-in priest manages their own profile (saved in MongoDB)
const fs = require('fs');
const path = require('path');
const fileStore = require('../utils/fileStore');
const ApiError = require('../utils/ApiError');
const { uploadsDir } = require('../middleware/upload');

const list = (v) => (Array.isArray(v) ? v : String(v || '').split(','))
  .map((x) => String(x).trim()).filter(Boolean).slice(0, 30);

// GET /api/priest/me
async function getMe(req, res) {
  res.json({ success: true, user: req.user });
}

// PATCH /api/priest/me  body: name, bio, languages, services, experienceYears, education, tradition,
//   poojasPerformed, devoteesServed, weeklyDays [0-6], city, contactPhone, isAvailable
async function updateMe(req, res) {
  const u = req.user;
  const b = req.body || {};
  const p = u.priestProfile || {};

  if (b.name !== undefined) {
    if (String(b.name).trim().length < 2) throw new ApiError(400, 'Name must be at least 2 characters');
    u.name = String(b.name).trim().slice(0, 60);
  }
  if (b.bio !== undefined) p.bio = String(b.bio).trim().slice(0, 1000);
  if (b.languages !== undefined) p.languages = list(b.languages);
  if (b.services !== undefined) p.services = list(b.services);
  if (b.city !== undefined) p.city = String(b.city).trim().slice(0, 60);
  if (b.experienceYears !== undefined) {
    const n = Number(b.experienceYears);
    if (!Number.isInteger(n) || n < 0 || n > 80) throw new ApiError(400, 'Experience must be between 0 and 80 years');
    p.experienceYears = n;
  }
  if (b.contactPhone !== undefined) {
    const digits = String(b.contactPhone).replace(/\D/g, '');
    if (digits && (digits.length < 10 || digits.length > 13)) throw new ApiError(400, 'Enter a valid phone number');
    p.contactPhone = digits ? (digits.length === 10 ? `+91${digits}` : `+${digits}`) : '';
  }
  if (b.isAvailable !== undefined) p.isAvailable = Boolean(b.isAvailable);
  if (b.education !== undefined) p.education = String(b.education).trim().slice(0, 120);
  if (b.tradition !== undefined) p.tradition = String(b.tradition).trim().slice(0, 120);
  for (const k of ['poojasPerformed', 'devoteesServed']) {
    if (b[k] !== undefined) {
      const n = Number(b[k]);
      if (!Number.isInteger(n) || n < 0 || n > 10000000) throw new ApiError(400, `${k} must be a whole number`);
      p[k] = n;
    }
  }
  if (b.upiId !== undefined) {
    const upi = String(b.upiId).trim();
    if (upi && !/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/.test(upi)) {
      throw new ApiError(400, 'Enter a valid UPI ID, for example name@ybl');
    }
    p.upiId = upi;
  }
  if (b.geo !== undefined) {
    const lat = Number(b.geo?.lat);
    const lng = Number(b.geo?.lng);
    if (b.geo === null) p.geo = undefined;
    else if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) p.geo = { lat, lng };
    else throw new ApiError(400, 'Invalid location');
  }
  if (b.weeklyDays !== undefined) {
    const days = [...new Set((Array.isArray(b.weeklyDays) ? b.weeklyDays : []).map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort();
    p.weeklyDays = days;
  }

  u.priestProfile = p;
  u.markModified('priestProfile');
  await u.save({ validateModifiedOnly: true });
  res.json({ success: true, user: u });
}

// POST /api/priest/me/photo  (multipart form field "photo")
async function uploadMyPhoto(req, res) {
  if (!req.file) throw new ApiError(400, 'Choose a photo to upload');
  const old = req.user.avatar;
  req.user.avatar = `/uploads/priests/${req.file.filename}`;
  await req.user.save({ validateModifiedOnly: true });
  // remove the previous uploaded photo
  if (old && old.startsWith('/uploads/priests/')) {
    fs.unlink(path.join(uploadsDir, path.basename(old)), () => {});
    fileStore.remove(`priests/${path.basename(old)}`).catch(() => {});
  }
  res.json({ success: true, user: req.user });
}

module.exports = { getMe, updateMe, uploadMyPhoto };
