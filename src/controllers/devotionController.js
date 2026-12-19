// Devotion tab: content library, favourites, japa and meditation sessions (all in MongoDB)
const { langOf } = require('../utils/translations');
const mongoose = require('mongoose');
const DevotionItem = require('../models/DevotionItem');
const DailySong = require('../models/DailySong');
const JapaSession = require('../models/JapaSession');
const MeditationSession = require('../models/MeditationSession');
const SavedItem = require('../models/SavedItem');
const Download = require('../models/Download');
const fileStore = require('../utils/fileStore');
const ApiError = require('../utils/ApiError');
const { DEITIES, JAPA_MANTRAS } = require('../data/devotion');

const escape = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fs = require('fs');
const path = require('path');
const AUDIO_DIR = path.join(__dirname, '..', '..', 'uploads', 'audio');
// only return audio that really exists (files go in backend/uploads/audio)
const audioUrl = (a) => {
  if (!a) return '';
  if (/^https?:\/\//.test(a)) return a;
  return (fs.existsSync(path.join(AUDIO_DIR, path.basename(a))) || fileStore.has(`audio/${path.basename(a)}`)) ? `/uploads/audio/${encodeURIComponent(path.basename(a))}` : '';
};
const startOfDay = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

async function savedIds(user) {
  const rows = await SavedItem.find({ user, contentType: 'devotion' }, 'contentId').lean();
  return new Set(rows.map((r) => String(r.contentId)));
}
const shape = (x, saved) => ({ ...x, audio: audioUrl(x.audio), saved: saved.has(String(x._id)) });

// GET /api/devotion/home -> counts for the tiles
async function home(req, res) {
  const today = startOfDay();
  const [todayAgg, totalAgg, medToday] = await Promise.all([
    JapaSession.aggregate([{ $match: { user: req.user._id, createdAt: { $gte: today } } }, { $group: { _id: null, n: { $sum: '$count' } } }]),
    JapaSession.aggregate([{ $match: { user: req.user._id } }, { $group: { _id: null, n: { $sum: '$count' }, malas: { $sum: '$malas' } } }]),
    MeditationSession.countDocuments({ user: req.user._id, createdAt: { $gte: today } }),
  ]);
  res.json({ success: true, japa: { today: todayAgg[0]?.n || 0, total: totalAgg[0]?.n || 0, malas: totalAgg[0]?.malas || 0 }, meditationToday: medToday });
}

// GET /api/devotion/items?type=mantra,shloka&deity=&search=&saved=1
async function listItems(req, res) {
  const q = req.query;
  const filter = { isActive: true };
  const types = String(q.type || '').split(',').filter((t) => DevotionItem.TYPES.includes(t));
  if (types.length) filter.type = { $in: types };
  if (q.deity) filter.deity = String(q.deity);
  const search = String(q.search || '').trim().slice(0, 80);
  if (search) {
    const rx = new RegExp(escape(search), 'i');
    filter.$or = ['title', 'subtitle', 'romanTransliteration', 'teluguScript', 'sanskritScript', 'englishMeaning', 'teluguMeaning'].map((f) => ({ [f]: rx }));
  }
  const saved = await savedIds(req.user._id);
  if (q.saved === '1') filter._id = { $in: [...saved].map((id) => new mongoose.Types.ObjectId(id)) };
  const items = await DevotionItem.find(filter).sort({ sortOrder: 1, title: 1 }).lean();
  res.json({ success: true, items: items.map((x) => shape(x, saved)), deities: DEITIES });
}

// GET /api/devotion/items/:id
async function getItem(req, res) {
  const f = mongoose.isValidObjectId(req.params.id) ? { _id: req.params.id } : { slug: req.params.id };
  const x = await DevotionItem.findOne({ ...f, isActive: true }).lean();
  if (!x) throw new ApiError(404, 'Not found');
  res.json({ success: true, item: shape(x, await savedIds(req.user._id)), deity: DEITIES.find((d) => d.id === x.deity) || null });
}

// POST /api/devotion/items/:id/save { saved }
async function saveItem(req, res) {
  if (!mongoose.isValidObjectId(req.params.id) || !(await DevotionItem.exists({ _id: req.params.id }))) throw new ApiError(404, 'Not found');
  const key = { user: req.user._id, contentType: 'devotion', contentId: req.params.id };
  if (req.body?.saved === false) await SavedItem.deleteOne(key);
  else await SavedItem.updateOne(key, { $setOnInsert: key }, { upsert: true });
  res.json({ success: true, saved: req.body?.saved !== false });
}

// POST /api/devotion/items/:id/download { downloaded } — remembers which audio the user kept on the phone
async function markDownload(req, res) {
  const key = { user: req.user._id, contentType: 'devotion', contentId: req.params.id };
  if (req.body?.downloaded === false) await Download.deleteOne(key);
  else await Download.updateOne(key, { $setOnInsert: key }, { upsert: true });
  res.json({ success: true });
}

// GET /api/devotion/japa -> mantras to choose from, today/total counts, recent sessions
async function japaInfo(req, res) {
  const today = startOfDay();
  const [sessions, todayAgg, totalAgg, libMantras] = await Promise.all([
    JapaSession.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30).lean(),
    JapaSession.aggregate([{ $match: { user: req.user._id, createdAt: { $gte: today } } }, { $group: { _id: null, n: { $sum: '$count' } } }]),
    JapaSession.aggregate([{ $match: { user: req.user._id } }, { $group: { _id: null, n: { $sum: '$count' }, malas: { $sum: '$malas' } } }]),
    DevotionItem.find({ type: 'mantra', isActive: true }, 'title audio translations').sort({ sortOrder: 1 }).lean(),
  ]);
  // mantra names in the app's language (auto-translated or entered by admin)
  const lang = langOf(req);
  for (const m of libMantras) m.title = (lang !== 'en' && m.translations?.[lang]?.title) || m.title;
  res.json({
    success: true,
    // mantras added by admin; the starter list is used only when none are added yet
    mantras: libMantras.length ? libMantras.map((m) => m.title) : JAPA_MANTRAS,
    // recordings for mantras that have one (title -> audio URL)
    mantraAudio: Object.fromEntries(libMantras.filter((m) => audioUrl(m.audio)).map((m) => [m.title, audioUrl(m.audio)])),
    targets: [27, 54, 108, 1008],
    today: todayAgg[0]?.n || 0,
    total: totalAgg[0]?.n || 0,
    malas: totalAgg[0]?.malas || 0,
    sessions,
  });
}

// POST /api/devotion/japa { mantra, count, target, durationSec }
async function saveJapa(req, res) {
  const count = parseInt(req.body?.count, 10);
  const target = parseInt(req.body?.target, 10) || 108;
  if (!Number.isInteger(count) || count < 1 || count > 100000) throw new ApiError(400, 'Nothing to save yet');
  if (target < 1 || target > 100000) throw new ApiError(400, 'Invalid target');
  const s = await JapaSession.create({
    user: req.user._id, mantra: String(req.body?.mantra || '').slice(0, 120), count, target,
    malas: Math.floor(count / target), durationSec: Math.max(0, Math.min(86400, parseInt(req.body?.durationSec, 10) || 0)),
  });
  res.status(201).json({ success: true, session: s });
}

// POST /api/devotion/meditation { seconds, plannedMinutes, style, sound }  (older apps send { minutes, style })
async function saveMeditation(req, res) {
  const b = req.body || {};
  const planned = parseInt(b.plannedMinutes ?? b.minutes, 10);
  if (!Number.isInteger(planned) || planned < 1 || planned > 180) throw new ApiError(400, 'Choose a duration from 1 to 180 minutes');
  let seconds = b.seconds !== undefined ? parseInt(b.seconds, 10) : planned * 60;
  if (!Number.isInteger(seconds) || seconds < 10) throw new ApiError(400, 'Meditate for at least 10 seconds before saving');
  seconds = Math.min(seconds, planned * 60, 10800);
  const s = await MeditationSession.create({
    user: req.user._id, minutes: Math.max(1, Math.round(seconds / 60)), seconds, plannedMinutes: planned,
    completed: seconds >= planned * 60, style: String(b.style || '').slice(0, 80), sound: String(b.sound || '').slice(0, 120),
    ...(mongoose.isValidObjectId(b.styleId) && { styleId: b.styleId }),
  });
  res.status(201).json({ success: true, session: s, ...(await meditationTotals(req.user._id)) });
}

async function meditationTotals(user) {
  const [total, today, sessions] = await Promise.all([
    MeditationSession.aggregate([{ $match: { user } }, { $group: { _id: null, m: { $sum: '$minutes' }, n: { $sum: 1 } } }]),
    MeditationSession.aggregate([{ $match: { user, createdAt: { $gte: startOfDay() } } }, { $group: { _id: null, m: { $sum: '$minutes' } } }]),
    MeditationSession.find({ user }).sort({ createdAt: -1 }).limit(30).lean(),
  ]);
  return { totalMinutes: total[0]?.m || 0, sessions: total[0]?.n || 0, todayMinutes: today[0]?.m || 0, history: sessions };
}

// GET /api/devotion/meditation -> totals, today's minutes and recent sessions
async function meditationInfo(req, res) {
  res.json({ success: true, ...(await meditationTotals(req.user._id)) });
}

// GET /api/devotion/today-song?weekday=0-6  -> the song for the app's daily popup (no login needed).
// The phone sends its own weekday, so the day changes at the user's midnight.
async function todaySong(req, res) {
  res.set('Cache-Control', 'no-store');
  const wd = Number.isInteger(Number(req.query.weekday)) && +req.query.weekday >= 0 && +req.query.weekday <= 6 ? +req.query.weekday : new Date().getDay();
  const set = await DailySong.findOne({ weekday: wd }).lean();
  let x = set?.item ? await DevotionItem.findOne({ _id: set.item, isActive: true }).lean() : null;
  if (!x || !audioUrl(x.audio)) {
    // nothing chosen, or its audio is missing: pick a bhajan with audio, a different one each weekday
    const all = (await DevotionItem.find({ isActive: true, type: { $in: ['bhajan', 'mantra'] } }).sort({ sortOrder: 1 }).lean()).filter((i) => i.audio && audioUrl(i.audio));
    x = all.length ? all[wd % all.length] : null;
  }
  const saved = req.user?._id ? await savedIds(req.user._id) : new Set();
  res.json({ success: true, weekday: wd, item: x ? shape(x, saved) : null });
}

module.exports = {
  todaySong,
  markDownload, home, listItems, getItem, saveItem, japaInfo, saveJapa, saveMeditation, meditationInfo };
module.exports.audioUrl = audioUrl; // shared with meditation styles
