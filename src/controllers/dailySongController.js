// Admin: which song the app's daily popup offers on each weekday
const mongoose = require('mongoose');
const DailySong = require('../models/DailySong');
const DevotionItem = require('../models/DevotionItem');
const ApiError = require('../utils/ApiError');

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// GET /api/admin/daily-songs -> 7 days with the chosen song, and the songs that have audio to choose from
async function list(req, res) {
  const [rows, options] = await Promise.all([
    DailySong.find().lean(),
    DevotionItem.find({ type: { $in: ['bhajan', 'mantra', 'shloka'] } }).sort({ type: 1, sortOrder: 1, title: 1 }).lean(),
  ]);
  const songs = options.filter((x) => x.audio).map(({ _id, title, subtitle, type, deity, isActive }) => ({ _id, title, subtitle, type, deity, isActive }));
  const by = Object.fromEntries(rows.map((r) => [r.weekday, r.item ? String(r.item) : '']));
  res.json({ success: true, days: DAYS.map((name, weekday) => ({ weekday, name, item: by[weekday] || '' })), options: songs });
}
// PUT /api/admin/daily-songs/:weekday  { item: id or '' }  ('' = choose automatically)
async function set(req, res) {
  const weekday = Number(req.params.weekday);
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) throw new ApiError(400, 'Unknown day');
  const id = String(req.body?.item || '');
  if (id) {
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Choose a song');
    const x = await DevotionItem.findById(id).lean();
    if (!x) throw new ApiError(400, 'Song not found');
    if (!x.audio) throw new ApiError(400, 'This item has no audio yet. Add its audio in Devotion first.');
  }
  await DailySong.updateOne({ weekday }, { $set: { item: id || null } }, { upsert: true });
  res.json({ success: true, weekday, item: id });
}

module.exports = { list, set };
