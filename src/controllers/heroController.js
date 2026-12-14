// Home banner slides: the app reads them (GET /api/slides); admins add, edit, reorder and remove them.
const path = require('path');
const HeroSlide = require('../models/HeroSlide');
const ApiError = require('../utils/ApiError');
const fileStore = require('../utils/fileStore');
const { cleanTranslations } = require('../utils/translations');

const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const imageUrl = (f) => (!f ? '' : /^https?:\/\//.test(f) ? f : `/uploads/slides/${encodeURIComponent(path.basename(f))}`);
const shape = (s) => ({ ...s, imageUrl: imageUrl(s.image) });
const TEXT = { title: 120, subtitle: 200, buttonText: 40 };

// GET /api/slides -> active slides in order
async function list(req, res) {
  res.set('Cache-Control', 'no-store'); // admin changes must show at once
  const rows = await HeroSlide.find({ isActive: true }).sort({ sortOrder: 1, createdAt: 1 }).lean();
  res.json({ success: true, items: rows.map(shape) });
}

// ---- admin ----
async function adminList(req, res) {
  const rows = await HeroSlide.find().sort({ sortOrder: 1, createdAt: 1 }).lean();
  res.json({ success: true, items: rows.map(shape), targets: HeroSlide.TARGETS, builtins: HeroSlide.BUILTIN });
}
function clean(b, partial) {
  const out = {};
  for (const [k, max] of Object.entries(TEXT)) if (b[k] !== undefined) out[k] = str(b[k], max);
  if (!partial || b.title !== undefined) if (!out.title || out.title.length < 2) throw new ApiError(400, 'Heading is required');
  if (b.target !== undefined) {
    if (!HeroSlide.TARGETS.includes(b.target)) throw new ApiError(400, 'Choose where the button goes');
    out.target = b.target;
  }
  if (b.link !== undefined) {
    const u = str(b.link, 500);
    if (u && !/^https:\/\//.test(u)) throw new ApiError(400, 'The link must start with https://');
    out.link = u;
  }
  if ((out.target || b.target) === 'link' && b.link !== undefined && !out.link) throw new ApiError(400, 'Enter the link for the button');
  if (b.builtin !== undefined) {
    if (!HeroSlide.BUILTIN.includes(b.builtin)) throw new ApiError(400, 'Unknown built-in picture');
    out.builtin = b.builtin;
  }
  if (b.imageLink !== undefined) {
    const u = str(b.imageLink, 500);
    if (u && !/^https:\/\//.test(u)) throw new ApiError(400, 'Image links must start with https://');
    out.image = u;
  }
  if (b.sortOrder !== undefined) out.sortOrder = Number(b.sortOrder) || 0;
  if (b.isActive !== undefined) out.isActive = b.isActive === true || b.isActive === 'true';
  if (b.translations !== undefined) out.translations = cleanTranslations(b.translations, TEXT) || {};
  return out;
}
async function create(req, res) {
  const data = clean(req.body || {}, false);
  if (data.sortOrder === undefined) data.sortOrder = ((await HeroSlide.findOne().sort({ sortOrder: -1 }).lean())?.sortOrder || 0) + 1;
  const s = await HeroSlide.create(data);
  res.status(201).json({ success: true, item: shape(s.toObject()) });
}
async function update(req, res) {
  const s = await HeroSlide.findById(req.params.id);
  if (!s) throw new ApiError(404, 'Slide not found');
  const data = clean(req.body || {}, true);
  const oldImage = s.image;
  Object.assign(s, data);
  if (data.translations) s.markModified('translations');
  await s.save();
  if (data.image !== undefined && oldImage && oldImage !== s.image && !/^https?:/.test(oldImage)) fileStore.remove(`slides/${path.basename(oldImage)}`).catch(() => {});
  res.json({ success: true, item: shape(s.toObject()) });
}
async function remove(req, res) {
  const s = await HeroSlide.findByIdAndDelete(req.params.id);
  if (!s) throw new ApiError(404, 'Slide not found');
  if (s.image && !/^https?:/.test(s.image)) fileStore.remove(`slides/${path.basename(s.image)}`).catch(() => {});
  res.json({ success: true });
}
// PUT /api/admin/slides/order  { ids: [...] } -> sortOrder 1..n
async function reorder(req, res) {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
  if (!ids.length) throw new ApiError(400, 'Send the slide ids in their new order');
  await Promise.all(ids.map((id, i) => HeroSlide.updateOne({ _id: id }, { $set: { sortOrder: i + 1 } })));
  return adminList(req, res);
}
// POST /api/admin/slides/:id/image (multipart "photo")
async function upload(req, res) {
  const s = await HeroSlide.findById(req.params.id);
  if (!s) throw new ApiError(404, 'Slide not found');
  if (!req.file) throw new ApiError(400, 'Choose an image');
  const old = s.image;
  s.image = req.file.filename;
  await s.save();
  if (old && !/^https?:/.test(old) && old !== s.image) fileStore.remove(`slides/${path.basename(old)}`).catch(() => {});
  res.json({ success: true, item: shape(s.toObject()) });
}

module.exports = { list, adminList, create, update, remove, reorder, upload };
