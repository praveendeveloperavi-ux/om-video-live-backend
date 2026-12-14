// Meditation styles: the app reads them (GET /api/meditation-styles); admins add, edit, reorder and remove them.
const MeditationStyle = require('../models/MeditationStyle');
const ApiError = require('../utils/ApiError');
const { cleanTranslations } = require('../utils/translations');

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const TEXT = { name: 80, description: 240, about: 2000 };

// GET /api/meditation-styles -> active styles in order
async function list(req, res) {
  res.set('Cache-Control', 'no-store');
  const items = await MeditationStyle.find({ isActive: true }).sort({ sortOrder: 1, createdAt: 1 }).lean();
  res.json({ success: true, items });
}

// ---- admin ----
async function adminList(req, res) {
  const items = await MeditationStyle.find().sort({ sortOrder: 1, createdAt: 1 }).lean();
  res.json({ success: true, items });
}
function clean(b, partial) {
  const out = {};
  for (const [k, max] of Object.entries(TEXT)) if (b[k] !== undefined) out[k] = str(b[k], max);
  if ((!partial || b.name !== undefined) && (!out.name || out.name.length < 2)) throw new ApiError(400, 'Style name is required');
  if (b.sortOrder !== undefined) out.sortOrder = Number(b.sortOrder) || 0;
  if (b.isActive !== undefined) out.isActive = b.isActive === true || b.isActive === 'true';
  if (b.translations !== undefined) out.translations = cleanTranslations(b.translations, TEXT) || {};
  return out;
}
async function create(req, res) {
  const data = clean(req.body || {}, false);
  if (data.sortOrder === undefined) data.sortOrder = ((await MeditationStyle.findOne().sort({ sortOrder: -1 }).lean())?.sortOrder || 0) + 1;
  const s = await MeditationStyle.create(data);
  res.status(201).json({ success: true, item: s.toObject() });
}
async function update(req, res) {
  const s = await MeditationStyle.findById(req.params.id);
  if (!s) throw new ApiError(404, 'Style not found');
  const data = clean(req.body || {}, true);
  Object.assign(s, data);
  if (data.translations) s.markModified('translations');
  await s.save();
  res.json({ success: true, item: s.toObject() });
}
async function remove(req, res) {
  const s = await MeditationStyle.findByIdAndDelete(req.params.id);
  if (!s) throw new ApiError(404, 'Style not found');
  res.json({ success: true });
}
// PUT /api/admin/meditation-styles/order  { ids: [...] }
async function reorder(req, res) {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
  if (!ids.length) throw new ApiError(400, 'Send the style ids in their new order');
  await Promise.all(ids.map((id, i) => MeditationStyle.updateOne({ _id: id }, { $set: { sortOrder: i + 1 } })));
  return adminList(req, res);
}

module.exports = { list, adminList, create, update, remove, reorder };
