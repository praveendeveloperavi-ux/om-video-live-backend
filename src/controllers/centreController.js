// Ashrams & spiritual centres, and annadanam & social service places.
// The app reads them (GET /api/centres?category=...); admins add, edit, reorder and remove them.
const path = require('path');
const mongoose = require('mongoose');
const Centre = require('../models/Centre');
const ApiError = require('../utils/ApiError');
const fileStore = require('../utils/fileStore');
const { cleanTranslations } = require('../utils/translations');

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const isId = (v) => mongoose.isValidObjectId(v);
const photoUrl = (f) => (!f ? '' : /^https?:\/\//.test(f) ? f : `/uploads/centres/${encodeURIComponent(path.basename(f))}`);
const shape = (c) => ({ ...c, photoUrl: photoUrl(c.photo) });
const TEXT = { name: 120, kind: 60, description: 3000, services: 1500, timings: 300, address: 300, city: 80 };

// ---------- app ----------
async function list(req, res) {
  res.set('Cache-Control', 'no-store');
  const category = Centre.CATEGORIES.includes(req.query.category) ? req.query.category : null;
  if (!category) throw new ApiError(400, 'Choose a category');
  const items = await Centre.find({ category, isActive: true }).sort({ sortOrder: 1, createdAt: 1 }).lean();
  res.json({ success: true, items: items.map(shape) });
}
async function detail(req, res) {
  res.set('Cache-Control', 'no-store');
  const c = isId(req.params.id) && (await Centre.findOne({ _id: req.params.id, isActive: true }).lean());
  if (!c) throw new ApiError(404, 'Not found');
  res.json({ success: true, item: shape(c) });
}

// ---------- admin ----------
function clean(b, partial) {
  const out = {};
  for (const [k, max] of Object.entries(TEXT)) if (b[k] !== undefined) out[k] = str(b[k], max);
  if ((!partial || b.name !== undefined) && (!out.name || out.name.length < 2)) throw new ApiError(400, 'Name is required');
  if (b.category !== undefined || !partial) {
    if (!Centre.CATEGORIES.includes(b.category)) throw new ApiError(400, 'Choose the section');
    out.category = b.category;
  }
  if (b.state !== undefined) out.state = str(b.state, 60);
  if (b.phone !== undefined) {
    const p = str(b.phone, 20);
    if (p && !/^\+?[\d\s-]{6,20}$/.test(p)) throw new ApiError(400, 'Enter a valid phone number');
    out.phone = p;
  }
  if (b.website !== undefined) {
    const u = str(b.website, 300);
    if (u && !/^https?:\/\//.test(u)) throw new ApiError(400, 'The website must start with https://');
    out.website = u;
  }
  for (const k of ['lat', 'lng']) if (b[k] !== undefined) {
    if (b[k] === '' || b[k] === null) { out[k] = undefined; continue; }
    const n = Number(b[k]);
    if (!Number.isFinite(n) || (k === 'lat' ? Math.abs(n) > 90 : Math.abs(n) > 180)) throw new ApiError(400, 'Enter a valid map location');
    out[k] = n;
  }
  if (b.photoLink !== undefined) {
    const u = str(b.photoLink, 500);
    if (u && !/^https:\/\//.test(u)) throw new ApiError(400, 'Photo links must start with https://');
    out.photo = u;
  }
  if (b.isActive !== undefined) out.isActive = b.isActive === true || b.isActive === 'true';
  if (b.translations !== undefined) out.translations = cleanTranslations(b.translations, TEXT) || {};
  return out;
}
async function adminList(req, res) {
  const q = Centre.CATEGORIES.includes(req.query.category) ? { category: req.query.category } : {};
  const items = await Centre.find(q).sort({ sortOrder: 1, createdAt: 1 }).lean();
  res.json({ success: true, items: items.map(shape) });
}
async function create(req, res) {
  const data = clean(req.body || {}, false);
  data.sortOrder = ((await Centre.findOne({ category: data.category }).sort({ sortOrder: -1 }).lean())?.sortOrder || 0) + 1;
  const c = await Centre.create(data);
  res.status(201).json({ success: true, item: shape(c.toObject()) });
}
async function update(req, res) {
  const c = isId(req.params.id) && (await Centre.findById(req.params.id));
  if (!c) throw new ApiError(404, 'Not found');
  const old = c.photo;
  const data = clean(req.body || {}, true);
  for (const [k, v] of Object.entries(data)) c.set(k, v);
  if (data.translations) c.markModified('translations');
  await c.save();
  if (data.photo !== undefined && old && old !== c.photo && !/^https?:/.test(old)) fileStore.remove(`centres/${path.basename(old)}`).catch(() => {});
  res.json({ success: true, item: shape(c.toObject()) });
}
async function upload(req, res) {
  const c = isId(req.params.id) && (await Centre.findById(req.params.id));
  if (!c) throw new ApiError(404, 'Not found');
  if (!req.file) throw new ApiError(400, 'Choose a photo');
  const old = c.photo;
  c.photo = req.file.filename;
  await c.save();
  if (old && !/^https?:/.test(old)) fileStore.remove(`centres/${path.basename(old)}`).catch(() => {});
  res.json({ success: true, item: shape(c.toObject()) });
}
async function remove(req, res) {
  const c = isId(req.params.id) && (await Centre.findById(req.params.id));
  if (!c) throw new ApiError(404, 'Not found');
  await Centre.deleteOne({ _id: c._id });
  if (c.photo && !/^https?:/.test(c.photo)) fileStore.remove(`centres/${path.basename(c.photo)}`).catch(() => {});
  res.json({ success: true });
}
async function reorder(req, res) {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String).filter(isId) : [];
  if (!ids.length) throw new ApiError(400, 'Send the ids in their new order');
  await Promise.all(ids.map((id, i) => Centre.updateOne({ _id: id }, { $set: { sortOrder: i + 1 } })));
  req.query.category = req.body.category;
  return adminList(req, res);
}

module.exports = { list, detail, adminList, create, update, upload, remove, reorder };
