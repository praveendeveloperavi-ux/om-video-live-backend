// Meditation styles: the app reads them (GET /api/meditation-styles); admins add, edit, reorder and remove them.
const MeditationStyle = require('../models/MeditationStyle');
const ApiError = require('../utils/ApiError');
const { cleanTranslations, langOf, localize } = require('../utils/translations');
const DevotionItem = require('../models/DevotionItem');
const MeditationSound = require('../models/MeditationSound');
const fs = require('fs');
const path = require('path');
const fileStore = require('../utils/fileStore');
const { isValidObjectId } = require('mongoose');

// recordings an admin can attach to a style: the built-in Om chant and every mantra/bhajan with audio
async function soundItems(ids) {
  const want = ids ? ids.filter(isValidObjectId) : null;
  const filter = { type: { $in: ['mantra', 'bhajan'] } };
  if (want) filter._id = { $in: want };
  const songFilter = want ? { _id: { $in: want } } : {};
  const [songs, rows] = await Promise.all([
    MeditationSound.find(songFilter, 'title audio translations isActive sortOrder').sort({ sortOrder: 1, createdAt: 1 }).lean(),
    DevotionItem.find(filter, 'title type audio translations isActive').sort({ type: 1, title: 1 }).lean(),
  ]);
  // meditation songs first, then mantras and bhajans
  return [...songs.map((x) => ({ ...x, type: 'meditation' })), ...rows].filter((x) => x.audio && x.isActive !== false);
}
// the style's sounds in its saved order, ready for the app
async function withSounds(styles, lang) {
  const items = await soundItems([...new Set(styles.flatMap((s) => s.sounds || []))]);
  const byId = new Map(items.map((x) => [String(x._id), x]));
  return styles.map((s) => ({
    ...s,
    soundList: (s.sounds || []).map((id) => {
      if (id === 'om') return { _id: 'om', builtin: true };
      const x = byId.get(id);
      const audio = x ? require('./devotionController').audioUrl(x.audio) : '';
      return audio ? { _id: id, title: localize(x, lang).title, audio } : null;
    }).filter(Boolean),
  }));
}

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const TEXT = { name: 80, description: 240, about: 2000 };

// GET /api/meditation-styles -> active styles in order
async function list(req, res) {
  res.set('Cache-Control', 'no-store');
  const items = await MeditationStyle.find({ isActive: true }).sort({ sortOrder: 1, createdAt: 1 }).lean();
  res.json({ success: true, items: await withSounds(items, langOf(req)) });
}

// ---- admin ----
async function adminList(req, res) {
  const items = await MeditationStyle.find().sort({ sortOrder: 1, createdAt: 1 }).lean();
  const options = (await soundItems()).map((x) => ({ value: String(x._id), label: x.title, type: x.type === 'meditation' ? 'meditation song' : x.type }));
  res.json({ success: true, items, soundOptions: [{ value: 'om', label: 'Om chant (built-in)', type: 'builtin' }, ...options] });
}
function clean(b, partial) {
  const out = {};
  for (const [k, max] of Object.entries(TEXT)) if (b[k] !== undefined) out[k] = str(b[k], max);
  if ((!partial || b.name !== undefined) && (!out.name || out.name.length < 2)) throw new ApiError(400, 'Style name is required');
  if (b.sortOrder !== undefined) out.sortOrder = Number(b.sortOrder) || 0;
  if (b.sounds !== undefined) {
    if (!Array.isArray(b.sounds)) throw new ApiError(400, 'Sounds must be a list');
    out.sounds = [...new Set(b.sounds.map(String))].filter((v) => v === 'om' || isValidObjectId(v)).slice(0, 30);
  }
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

// ---- meditation songs (admin uploads) ----
const songOut = (x) => ({ ...x, audioUrl: require('./devotionController').audioUrl(x.audio) });
async function listSongs(req, res) {
  const items = await MeditationSound.find().sort({ sortOrder: 1, createdAt: 1 }).lean();
  const styles = await MeditationStyle.find({}, 'name sounds').lean();
  res.json({ success: true, items: items.map((x) => ({ ...songOut(x), usedBy: styles.filter((s) => (s.sounds || []).includes(String(x._id))).map((s) => s.name) })) });
}
async function createSong(req, res) {
  const title = str(req.body?.title, 120);
  if (title.length < 2) throw new ApiError(400, 'Song name is required');
  const last = await MeditationSound.findOne().sort({ sortOrder: -1 }).lean();
  const x = await MeditationSound.create({ title, sortOrder: (last?.sortOrder || 0) + 1, translations: cleanTranslations(req.body?.translations, { title: 120 }) || {} });
  // optionally add it straight to a style
  if (req.body?.styleId && isValidObjectId(req.body.styleId)) {
    const st = await MeditationStyle.findById(req.body.styleId, 'sounds').lean();
    if (st) await MeditationStyle.updateOne({ _id: st._id }, { $set: { sounds: [...new Set([...(st.sounds || []), String(x._id)])] } });
  }
  res.status(201).json({ success: true, item: songOut(x.toObject()) });
}
async function updateSong(req, res) {
  const x = await MeditationSound.findById(req.params.id);
  if (!x) throw new ApiError(404, 'Song not found');
  if (req.body?.title !== undefined) { const t = str(req.body.title, 120); if (t.length < 2) throw new ApiError(400, 'Song name is required'); x.title = t; }
  if (req.body?.isActive !== undefined) x.isActive = req.body.isActive === true || req.body.isActive === 'true';
  if (req.body?.translations !== undefined) { x.translations = cleanTranslations(req.body.translations, { title: 120 }) || {}; x.markModified('translations'); }
  await x.save();
  res.json({ success: true, item: songOut(x.toObject()) });
}
const AUDIO_DIR = path.join(__dirname, '..', '..', 'uploads', 'audio');
function dropFile(name) {
  if (!name || /^https?:/.test(name)) return;
  fs.promises.unlink(path.join(AUDIO_DIR, path.basename(name))).catch(() => {});
  fileStore.remove(`audio/${path.basename(name)}`).catch(() => {});
}
async function uploadSong(req, res) {
  const x = await MeditationSound.findById(req.params.id);
  if (!x) throw new ApiError(404, 'Song not found');
  if (!req.file) throw new ApiError(400, 'Choose an audio file');
  const old = x.audio;
  x.audio = req.file.filename;
  await x.save();
  if (old && old !== x.audio) dropFile(old);
  res.json({ success: true, item: songOut(x.toObject()) });
}
async function removeSong(req, res) {
  const x = await MeditationSound.findById(req.params.id);
  if (!x) throw new ApiError(404, 'Song not found');
  const id = String(x._id);
  // take it off every style that offered it
  const styles = await MeditationStyle.find({}, 'sounds').lean();
  await Promise.all(styles.filter((s) => (s.sounds || []).includes(id)).map((s) => MeditationStyle.updateOne({ _id: s._id }, { $set: { sounds: s.sounds.filter((v) => v !== id) } })));
  await MeditationSound.deleteOne({ _id: x._id });
  dropFile(x.audio);
  res.json({ success: true });
}

module.exports = { list, adminList, create, update, remove, reorder, listSongs, createSong, updateSong, uploadSong, removeSong };
