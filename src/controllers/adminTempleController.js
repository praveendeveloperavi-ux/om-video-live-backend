const { cleanTranslations } = require('../utils/translations');
const { notify } = require('../services/notify');
// Admin web: add, edit, import and hide temples, and upload temple photos.
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Temple = require('../models/Temple');
const fileStore = require('../utils/fileStore');
const ApiError = require('../utils/ApiError');
const { templeDir } = require('../middleware/upload');
const { DEITY_GROUPS, COLLECTIONS } = Temple;

const escape = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TEXT = { name: 160, localName: 200, deity: 120, town: 80, district: 80, state: 60, phone: 20, website: 200, videoUrl: 400, about: 3000, history: 5000, timings: 600, festivals: 1000, offerings: 1500, visitGuide: 3000 };
// fields that can be translated
const TR_TEXT = { name: 160, deity: 120, town: 80, district: 80, state: 60, about: 3000, history: 5000, timings: 600, festivals: 1000, offerings: 1500, visitGuide: 3000 };
const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

// temple video: a YouTube video, or a direct https link to a video file
const VIDEO_LINK = /^https:\/\/((www\.|m\.)?youtube\.com\/(watch\?|shorts\/|live\/|embed\/)|youtu\.be\/|[^\s]+\.(mp4|webm|mov|m3u8)(\?[^\s]*)?$)/i;
// Clean one temple from the form or an import row. Throws with a readable message.
function clean(b, { partial = false } = {}) {
  const out = {};
  for (const [k, max] of Object.entries(TEXT)) {
    if (b[k] !== undefined) out[k] = String(b[k] ?? '').trim().slice(0, max);
  }
  if (!partial || b.name !== undefined) if (!out.name || out.name.length < 3) throw new ApiError(400, 'Temple name is required');
  if (!partial || b.state !== undefined) if (!out.state) throw new ApiError(400, `State is required (${out.name || 'temple'})`);
  if (out.videoUrl && !VIDEO_LINK.test(out.videoUrl)) throw new ApiError(400, `The video link must be a YouTube link or an https link to a video file (.mp4, .webm, .mov, .m3u8)${out.name ? ` (${out.name})` : ''}`);
  if (b.translations !== undefined) out.translations = cleanTranslations(b.translations, TR_TEXT) || {};
  if (b.deityGroup !== undefined) {
    const g = String(b.deityGroup || 'other').toLowerCase().trim();
    if (!DEITY_GROUPS.includes(g)) throw new ApiError(400, `Deity group must be one of: ${DEITY_GROUPS.join(', ')}`);
    out.deityGroup = g;
  }
  if (b.collections !== undefined) {
    const list = (Array.isArray(b.collections) ? b.collections : String(b.collections).split(/[,;]/)).map((c) => String(c).trim().toLowerCase()).filter(Boolean);
    const badOnes = list.filter((c) => !COLLECTIONS.includes(c));
    if (badOnes.length) throw new ApiError(400, `Unknown collection: ${badOnes.join(', ')}`);
    out.collections = [...new Set(list)];
  }
  const lat = b.lat ?? b.geo?.lat;
  const lng = b.lng ?? b.geo?.lng;
  if (lat !== undefined || lng !== undefined) {
    if (lat === '' && lng === '') out.geo = undefined;
    else {
      const la = Number(lat);
      const lo = Number(lng);
      if (!Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) throw new ApiError(400, `Invalid coordinates (${out.name || 'temple'})`);
      out.geo = { lat: la, lng: lo };
    }
  }
  if (b.isActive !== undefined) out.isActive = b.isActive === true || b.isActive === 'true';
  return out;
}

// GET /api/admin/temples?search=&state=&status=active|hidden|all&page=
async function list(req, res) {
  const q = req.query;
  const filter = {};
  if (q.status === 'hidden') filter.isActive = false;
  else if (q.status !== 'all') filter.isActive = true;
  if (q.state) filter.state = String(q.state);
  const search = String(q.search || '').trim();
  if (search) {
    const rx = new RegExp(escape(search), 'i');
    filter.$or = ['name', 'localName', 'deity', 'town', 'district'].map((f) => ({ [f]: rx }));
  }
  const page = Math.max(parseInt(q.page, 10) || 1, 1);
  const limit = 50;
  const [items, total, states, counts] = await Promise.all([
    Temple.find(filter).sort({ state: 1, name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Temple.countDocuments(filter),
    Temple.distinct('state'),
    Temple.aggregate([{ $group: { _id: '$isActive', n: { $sum: 1 } } }]),
  ]);
  const active = counts.find((c) => c._id === true)?.n || 0;
  const hidden = counts.find((c) => c._id === false)?.n || 0;
  res.json({ success: true, items, total, page, pages: Math.ceil(total / limit), states: states.sort(), counts: { active, hidden, all: active + hidden }, deityGroups: DEITY_GROUPS, collections: COLLECTIONS });
}

async function byId(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Temple not found');
  const t = await Temple.findById(id);
  if (!t) throw new ApiError(404, 'Temple not found');
  return t;
}

// POST /api/admin/temples
async function create(req, res) {
  const data = clean(req.body);
  let slug = slugify(req.body.slug || `${data.name}-${data.town || data.state}`);
  if (!slug) throw new ApiError(400, 'Could not make a web address (slug) from the name');
  if (await Temple.exists({ slug })) slug = `${slug}-${Date.now().toString(36)}`;
  const t = await Temple.create({ ...data, slug, source: 'admin' });
  if (t.isActive !== false) notify({ type: 'temple', refId: String(t._id), name: t.name, names: Object.fromEntries(Object.entries(t.translations || {}).map(([l, x]) => [l, x.name]).filter(([, v]) => v)), detail: [t.town, t.state].filter(Boolean).join(', ') });
  res.status(201).json({ success: true, temple: t });
}

// PATCH /api/admin/temples/:id
async function update(req, res) {
  const t = await byId(req.params.id);
  Object.assign(t, clean(req.body, { partial: true }));
  // reorder photos (the first one is the cover); only photos the temple already has
  if (Array.isArray(req.body.images)) {
    const next = req.body.images.map(String);
    if (next.length !== t.images.length || !next.every((x) => t.images.includes(x))) throw new ApiError(400, 'Photos can only be reordered here');
    t.images = next;
  }
  await t.save();
  res.json({ success: true, temple: t });
}

// POST /api/admin/temples/:id/photo  (multipart "photo")  ->  adds to images; ?cover=1 makes it the cover
async function addPhoto(req, res) {
  const t = await byId(req.params.id);
  if (!req.file) throw new ApiError(400, 'Choose a photo to upload');
  const url = `/uploads/temples/${req.file.filename}`;
  t.images = req.query.cover === '1' ? [url, ...t.images] : [...t.images, url];
  await t.save();
  res.json({ success: true, temple: t });
}

// DELETE /api/admin/temples/:id/photo  body: { url }
async function removePhoto(req, res) {
  const t = await byId(req.params.id);
  const url = String(req.body?.url || '');
  if (!t.images.includes(url)) throw new ApiError(404, 'Photo not found');
  t.images = t.images.filter((x) => x !== url);
  await t.save();
  const file = path.join(templeDir, path.basename(url));
  fs.promises.unlink(file).catch(() => {});
  fileStore.remove(`temples/${path.basename(url)}`).catch(() => {});
  res.json({ success: true, temple: t });
}

// DELETE /api/admin/temples/:id  ->  removes the temple for good, with its photos and users' saved copies.
// A built-in temple is remembered as deleted so the server does not add it back on restart.
async function remove(req, res) {
  const t = await byId(req.params.id);
  for (const url of t.images || []) {
    const name = path.basename(url);
    fs.promises.unlink(path.join(templeDir, name)).catch(() => {});
    fileStore.remove(`temples/${name}`).catch(() => {});
  }
  await require('../models/SavedItem').deleteMany({ contentType: 'temple', contentId: t._id }).catch(() => {});
  if (t.slug) {
    const SeedState = require('../models/SeedState');
    const state = await SeedState.findOne({ name: 'deletedTemples' }).lean();
    const slugs = [...new Set([...((state && state.slugs) || []), t.slug])];
    await SeedState.updateOne({ name: 'deletedTemples' }, { $set: { slugs } }, { upsert: true });
  }
  await Temple.deleteOne({ _id: t._id });
  res.json({ success: true, deleted: t._id });
}

// POST /api/admin/temples/import  body: { rows: [...] }  ->  adds new temples, updates ones with the same slug
async function importTemples(req, res) {
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
  if (!rows.length) throw new ApiError(400, 'No rows to import');
  if (rows.length > 2000) throw new ApiError(400, 'Import at most 2,000 temples at a time');
  const result = { added: 0, updated: 0, errors: [] };
  for (let i = 0; i < rows.length; i += 1) {
    try {
      const data = clean(rows[i]);
      const slug = slugify(rows[i].slug || `${data.name}-${data.town || data.state}`);
      const r = await Temple.updateOne({ slug }, { $set: data, $setOnInsert: { slug, source: 'import' } }, { upsert: true, runValidators: true });
      if (r.upsertedCount) result.added += 1; else result.updated += 1;
    } catch (e) {
      result.errors.push({ row: i + 2, message: e.message }); // +2: header line and 1-based rows
    }
  }
  if (result.added) notify({ type: 'temple', name: result.added === 1 ? 'A new temple' : `${result.added} new temples`, count: result.added });
  res.json({ success: true, ...result });
}

module.exports = { list, create, update, addPhoto, removePhoto, remove, importTemples };
