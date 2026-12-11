// Videos for the app (GET) and for admins (add, edit, upload, remove)
const fs = require('fs');
const path = require('path');
const Video = require('../models/Video');
const ApiError = require('../utils/ApiError');
const fileStore = require('../utils/fileStore');

const DIR = path.join(__dirname, '..', '..', 'uploads', 'videos');
const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const fileUrl = (f) => {
  if (!f) return '';
  if (/^https?:\/\//.test(f)) return f;
  const name = path.basename(f);
  return fs.existsSync(path.join(DIR, name)) || fileStore.has(`videos/${name}`) ? `/uploads/videos/${encodeURIComponent(name)}` : '';
};
const shape = (v) => ({ ...v, videoUrl: fileUrl(v.video), thumbUrl: fileUrl(v.thumb) });

// GET /api/videos -> active videos that have a playable file
async function list(req, res) {
  const rows = await Video.find({ isActive: true }).sort({ sortOrder: 1, createdAt: -1 }).lean();
  res.json({ success: true, items: rows.map(shape).filter((v) => v.videoUrl) });
}

// ---- admin ----
async function adminList(req, res) {
  const rows = await Video.find().sort({ sortOrder: 1, createdAt: -1 }).lean();
  res.json({ success: true, items: rows.map(shape) });
}
function clean(b, partial) {
  const out = {};
  for (const [k, max] of Object.entries({ title: 160, description: 2000, deity: 40, duration: 10 })) if (b[k] !== undefined) out[k] = str(b[k], max);
  if (!partial || b.title !== undefined) if (!out.title || out.title.length < 2) throw new ApiError(400, 'Title is required');
  for (const k of ['videoLink', 'thumbLink']) {
    if (b[k] !== undefined) {
      const u = str(b[k], 500);
      if (u && !/^https:\/\//.test(u)) throw new ApiError(400, 'Links must start with https://');
      out[k === 'videoLink' ? 'video' : 'thumb'] = u;
    }
  }
  if (b.sortOrder !== undefined) out.sortOrder = Number(b.sortOrder) || 0;
  if (b.isActive !== undefined) out.isActive = b.isActive === true || b.isActive === 'true';
  return out;
}
async function create(req, res) {
  const data = clean(req.body || {}, false);
  const base = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'video';
  let slug = base; let n = 1;
  while (await Video.exists({ slug })) slug = `${base}-${++n}`;
  const v = await Video.create({ ...data, slug });
  res.status(201).json({ success: true, item: shape(v.toObject()) });
}
async function update(req, res) {
  const v = await Video.findById(req.params.id);
  if (!v) throw new ApiError(404, 'Video not found');
  Object.assign(v, clean(req.body || {}, true));
  await v.save();
  res.json({ success: true, item: shape(v.toObject()) });
}
async function remove(req, res) {
  const v = await Video.findByIdAndDelete(req.params.id);
  if (!v) throw new ApiError(404, 'Video not found');
  for (const f of [v.video, v.thumb]) if (f && !/^https?:/.test(f)) fileStore.remove(`videos/${path.basename(f)}`).catch(() => {});
  res.json({ success: true });
}
// POST /api/admin/videos/:id/file?kind=video|thumb  (multipart "file")
async function upload(req, res) {
  const v = await Video.findById(req.params.id);
  if (!v) throw new ApiError(404, 'Video not found');
  if (!req.file) throw new ApiError(400, 'Choose a file');
  const kind = req.query.kind === 'thumb' ? 'thumb' : 'video';
  const old = v[kind];
  v[kind] = req.file.filename;
  if (kind === 'video' && req.body?.duration) v.duration = str(req.body.duration, 10);
  await v.save();
  if (old && !/^https?:/.test(old) && old !== v[kind]) fileStore.remove(`videos/${path.basename(old)}`).catch(() => {});
  res.json({ success: true, item: shape(v.toObject()) });
}

module.exports = { list, adminList, create, update, remove, upload };
