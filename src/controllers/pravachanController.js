// Pravachanalu (spiritual discourses): speakers and their audio clips.
// The app reads them (GET /api/pravachanalu...); admins add, edit, upload, reorder and remove them.
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Speaker = require('../models/Speaker');
const Pravachanam = require('../models/Pravachanam');
const ApiError = require('../utils/ApiError');
const fileStore = require('../utils/fileStore');
const { cleanTranslations, langOf, localize } = require('../utils/translations');

const AUDIO_DIR = path.join(__dirname, '..', '..', 'uploads', 'audio');
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const isId = (v) => mongoose.isValidObjectId(v);
const photoUrl = (f) => (!f ? '' : /^https?:\/\//.test(f) ? f : `/uploads/speakers/${encodeURIComponent(path.basename(f))}`);
// only hand out audio that really exists
const audioUrl = (a) => {
  if (!a) return '';
  if (/^https?:\/\//.test(a)) return a;
  const name = path.basename(a);
  return fs.existsSync(path.join(AUDIO_DIR, name)) || fileStore.has(`audio/${name}`) ? `/uploads/audio/${encodeURIComponent(name)}` : '';
};
const SPEAKER_TEXT = { name: 80, title: 80, bio: 2000 };
const CLIP_TEXT = { title: 140, description: 1000 };

const shapeSpeaker = (s, lang, counts = {}) => ({ ...localize(s, lang), photoUrl: photoUrl(s.photo), clips: counts[String(s._id)] || 0 });
const shapeClip = (c, lang, speakers) => {
  const sp = speakers?.get(String(c.speaker?._id || c.speaker));
  return { ...localize(c, lang), audio: audioUrl(c.audio), externalUrl: c.externalUrl || '', speaker: sp ? { _id: sp._id, name: sp.name, photoUrl: sp.photoUrl } : null };
};
// a clip the app can show: audio to play here, or a link to open in Spotify / YouTube
const usable = (c) => c.audio || c.externalUrl;
// speaker links the app may open
const LINK_HOSTS = /^https:\/\/([\w-]+\.)*(spotify\.com|spotify\.link|youtube\.com|youtu\.be)\//i;
function cleanLink(v, label) {
  const u = str(v, 500);
  if (u && !LINK_HOSTS.test(u)) throw new ApiError(400, `${label} must be a Spotify or YouTube link starting with https://`);
  return u;
}

async function activeSpeakers(lang) {
  const rows = await Speaker.find({ isActive: true }).sort({ sortOrder: 1, createdAt: 1 }).lean();
  const counts = Object.fromEntries((await Pravachanam.aggregate([{ $match: { isActive: true } }, { $group: { _id: '$speaker', n: { $sum: 1 } } }])).map((x) => [String(x._id), x.n]));
  return rows.map((s) => shapeSpeaker(s, lang, counts));
}

// ---------- app ----------
// GET /api/pravachanalu -> speakers, newest clips, most played clips, topics in use
async function home(req, res) {
  res.set('Cache-Control', 'no-store');
  const lang = langOf(req);
  const speakers = await activeSpeakers(lang);
  const byId = new Map(speakers.map((s) => [String(s._id), s]));
  const clips = (await Pravachanam.find({ isActive: true, speaker: { $in: speakers.map((s) => s._id) } }).sort({ createdAt: -1 }).limit(200).lean())
    
    .map((c) => shapeClip(c, lang, byId)).filter(usable);
  res.json({
    success: true,
    // only speakers with at least one playable clip, counted the same way
    speakers: speakers.map((s) => ({ ...s, clips: clips.filter((c) => String(c.speaker?._id) === String(s._id)).length })).filter((s) => s.clips || s.spotifyUrl || s.youtubeUrl),
    latest: clips.slice(0, 20),
    popular: [...clips].filter((c) => c.plays > 0 && c.audio).sort((a, b) => b.plays - a.plays).slice(0, 10),
    topics: Pravachanam.TOPICS.filter((t) => clips.some((c) => c.topic === t)),
    clips,
  });
}
// GET /api/pravachanalu/speakers/:id -> one speaker and their clips
async function speaker(req, res) {
  res.set('Cache-Control', 'no-store');
  if (!isId(req.params.id)) throw new ApiError(404, 'Speaker not found');
  const lang = langOf(req);
  const s = await Speaker.findOne({ _id: req.params.id, isActive: true }).lean();
  if (!s) throw new ApiError(404, 'Speaker not found');
  const sp = shapeSpeaker(s, lang);
  const byId = new Map([[String(s._id), sp]]);
  const clips = (await Pravachanam.find({ speaker: s._id, isActive: true }).sort({ sortOrder: 1, createdAt: -1 }).lean())
    .map((c) => shapeClip(c, lang, byId)).filter(usable);
  res.json({ success: true, speaker: { ...sp, clips: clips.length }, clips });
}
// POST /api/pravachanalu/:id/play -> count a play (for "Most played")
async function play(req, res) {
  if (isId(req.params.id)) await Pravachanam.updateOne({ _id: req.params.id, isActive: true }, { $inc: { plays: 1 } });
  res.json({ success: true });
}

// ---------- admin: speakers ----------
function cleanSpeaker(b, partial) {
  const out = {};
  for (const [k, max] of Object.entries(SPEAKER_TEXT)) if (b[k] !== undefined) out[k] = str(b[k], max);
  if ((!partial || b.name !== undefined) && (!out.name || out.name.length < 2)) throw new ApiError(400, 'Name is required');
  if (b.photoLink !== undefined) {
    const u = str(b.photoLink, 500);
    if (u && !/^https:\/\//.test(u)) throw new ApiError(400, 'Photo links must start with https://');
    out.photo = u;
  }
  if (b.spotifyUrl !== undefined) out.spotifyUrl = cleanLink(b.spotifyUrl, 'The Spotify link');
  if (b.youtubeUrl !== undefined) out.youtubeUrl = cleanLink(b.youtubeUrl, 'The YouTube link');
  if (b.isActive !== undefined) out.isActive = b.isActive === true || b.isActive === 'true';
  if (b.translations !== undefined) out.translations = cleanTranslations(b.translations, SPEAKER_TEXT) || {};
  return out;
}
async function adminSpeakers(req, res) {
  const rows = await Speaker.find().sort({ sortOrder: 1, createdAt: 1 }).lean();
  const counts = Object.fromEntries((await Pravachanam.aggregate([{ $group: { _id: '$speaker', n: { $sum: 1 } } }])).map((x) => [String(x._id), x.n]));
  res.json({ success: true, items: rows.map((s) => ({ ...s, photoUrl: photoUrl(s.photo), clips: counts[String(s._id)] || 0 })), topics: Pravachanam.TOPICS });
}
async function createSpeaker(req, res) {
  const data = cleanSpeaker(req.body || {}, false);
  data.sortOrder = ((await Speaker.findOne().sort({ sortOrder: -1 }).lean())?.sortOrder || 0) + 1;
  const s = await Speaker.create(data);
  res.status(201).json({ success: true, item: { ...s.toObject(), photoUrl: photoUrl(s.photo), clips: 0 } });
}
async function updateSpeaker(req, res) {
  const s = isId(req.params.id) && (await Speaker.findById(req.params.id));
  if (!s) throw new ApiError(404, 'Speaker not found');
  const old = s.photo;
  const data = cleanSpeaker(req.body || {}, true);
  Object.assign(s, data);
  if (data.translations) s.markModified('translations');
  await s.save();
  if (data.photo !== undefined && old && old !== s.photo && !/^https?:/.test(old)) fileStore.remove(`speakers/${path.basename(old)}`).catch(() => {});
  res.json({ success: true, item: { ...s.toObject(), photoUrl: photoUrl(s.photo) } });
}
async function uploadSpeakerPhoto(req, res) {
  const s = isId(req.params.id) && (await Speaker.findById(req.params.id));
  if (!s) throw new ApiError(404, 'Speaker not found');
  if (!req.file) throw new ApiError(400, 'Choose a photo');
  const old = s.photo;
  s.photo = req.file.filename;
  await s.save();
  if (old && !/^https?:/.test(old)) fileStore.remove(`speakers/${path.basename(old)}`).catch(() => {});
  res.json({ success: true, item: { ...s.toObject(), photoUrl: photoUrl(s.photo) } });
}
// Deleting a speaker also deletes their clips (the admin is told how many first)
async function removeSpeaker(req, res) {
  const s = isId(req.params.id) && (await Speaker.findById(req.params.id));
  if (!s) throw new ApiError(404, 'Speaker not found');
  const clips = await Pravachanam.find({ speaker: s._id }).lean();
  for (const c of clips) await removeClipFile(c.audio, c._id);
  await Pravachanam.deleteMany({ speaker: s._id });
  await Speaker.deleteOne({ _id: s._id });
  if (s.photo && !/^https?:/.test(s.photo)) fileStore.remove(`speakers/${path.basename(s.photo)}`).catch(() => {});
  res.json({ success: true, removedClips: clips.length });
}
async function reorderSpeakers(req, res) {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String).filter(isId) : [];
  if (!ids.length) throw new ApiError(400, 'Send the speaker ids in their new order');
  await Promise.all(ids.map((id, i) => Speaker.updateOne({ _id: id }, { $set: { sortOrder: i + 1 } })));
  return adminSpeakers(req, res);
}

// ---------- admin: clips ----------
function cleanClip(b, partial) {
  const out = {};
  for (const [k, max] of Object.entries(CLIP_TEXT)) if (b[k] !== undefined) out[k] = str(b[k], max);
  if ((!partial || b.title !== undefined) && (!out.title || out.title.length < 2)) throw new ApiError(400, 'Title is required');
  if (b.speaker !== undefined) {
    if (!isId(b.speaker)) throw new ApiError(400, 'Choose the speaker');
    out.speaker = b.speaker;
  }
  if (b.topic !== undefined) {
    if (!Pravachanam.TOPICS.includes(b.topic)) throw new ApiError(400, 'Choose a topic');
    out.topic = b.topic;
  }
  if (b.duration !== undefined) {
    const d = str(b.duration, 10);
    if (d && !/^(\d{1,2}:)?\d{1,3}:\d{2}$/.test(d)) throw new ApiError(400, 'Duration must look like 45:30 or 1:05:00');
    out.duration = d;
  }
  if (b.audioLink !== undefined) {
    const u = str(b.audioLink, 500);
    if (u && !/^https:\/\//.test(u)) throw new ApiError(400, 'Audio links must start with https://');
    out.audio = u;
  }
  if (b.externalUrl !== undefined) out.externalUrl = cleanLink(b.externalUrl, 'The link');
  if (b.isActive !== undefined) out.isActive = b.isActive === true || b.isActive === 'true';
  if (b.translations !== undefined) out.translations = cleanTranslations(b.translations, CLIP_TEXT) || {};
  return out;
}
const adminClip = (c) => ({ ...c, audioUrl: audioUrl(c.audio) });
async function adminClips(req, res) {
  const q = isId(req.query.speaker) ? { speaker: req.query.speaker } : {};
  const rows = await Pravachanam.find(q).sort({ sortOrder: 1, createdAt: -1 }).lean();
  res.json({ success: true, items: rows.map(adminClip) });
}
async function createClip(req, res) {
  const data = cleanClip(req.body || {}, false);
  if (!data.speaker) throw new ApiError(400, 'Choose the speaker');
  if (!(await Speaker.exists({ _id: data.speaker }))) throw new ApiError(400, 'Speaker not found');
  data.sortOrder = ((await Pravachanam.findOne({ speaker: data.speaker }).sort({ sortOrder: -1 }).lean())?.sortOrder || 0) + 1;
  const c = await Pravachanam.create(data);
  res.status(201).json({ success: true, item: adminClip(c.toObject()) });
}
async function updateClip(req, res) {
  const c = isId(req.params.id) && (await Pravachanam.findById(req.params.id));
  if (!c) throw new ApiError(404, 'Clip not found');
  const data = cleanClip(req.body || {}, true);
  if (data.speaker && !(await Speaker.exists({ _id: data.speaker }))) throw new ApiError(400, 'Speaker not found');
  const old = c.audio;
  Object.assign(c, data);
  if (data.translations) c.markModified('translations');
  await c.save();
  if (data.audio !== undefined && old !== c.audio) await removeClipFile(old, c._id);
  res.json({ success: true, item: adminClip(c.toObject()) });
}
async function uploadClipAudio(req, res) {
  const c = isId(req.params.id) && (await Pravachanam.findById(req.params.id));
  if (!c) throw new ApiError(404, 'Clip not found');
  if (!req.file) throw new ApiError(400, 'Choose an audio file');
  const old = c.audio;
  c.audio = req.file.filename;
  if (req.body?.duration && /^(\d{1,2}:)?\d{1,3}:\d{2}$/.test(req.body.duration)) c.duration = req.body.duration;
  await c.save();
  if (old !== c.audio) await removeClipFile(old, c._id);
  res.json({ success: true, item: adminClip(c.toObject()) });
}
async function removeClip(req, res) {
  const c = isId(req.params.id) && (await Pravachanam.findById(req.params.id));
  if (!c) throw new ApiError(404, 'Clip not found');
  await Pravachanam.deleteOne({ _id: c._id });
  await removeClipFile(c.audio, c._id);
  res.json({ success: true });
}
async function reorderClips(req, res) {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String).filter(isId) : [];
  if (!ids.length) throw new ApiError(400, 'Send the clip ids in their new order');
  await Promise.all(ids.map((id, i) => Pravachanam.updateOne({ _id: id }, { $set: { sortOrder: i + 1 } })));
  req.query.speaker = req.body.speaker;
  return adminClips(req, res);
}
// remove an uploaded audio file unless another clip still uses it
async function removeClipFile(file, exceptId) {
  if (!file || /^https?:/.test(file)) return;
  if (await Pravachanam.exists({ audio: file, _id: { $ne: exceptId } })) return;
  const name = path.basename(file);
  fs.promises.unlink(path.join(AUDIO_DIR, name)).catch(() => {});
  fileStore.remove(`audio/${name}`).catch(() => {});
}

module.exports = {
  home, speaker, play,
  adminSpeakers, createSpeaker, updateSpeaker, uploadSpeakerPhoto, removeSpeaker, reorderSpeakers,
  adminClips, createClip, updateClip, uploadClipAudio, removeClip, reorderClips,
};
