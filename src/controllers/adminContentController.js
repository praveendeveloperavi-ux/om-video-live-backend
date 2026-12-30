// Admin web: Devotion content (mantras, shlokas, bhajans, audiobooks, scriptures) and Poojas.
// The app only reads what is saved here. "Remove" hides an item (it is kept so it is not re-added at start-up).
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const DevotionItem = require('../models/DevotionItem');
const Pooja = require('../models/Pooja');
const PoojaCategory = require('../models/PoojaCategory');
const fileStore = require('../utils/fileStore');
const ApiError = require('../utils/ApiError');
const { audioDir } = require('../middleware/upload');
const { DEITIES } = require('../data/devotion');
const { cleanTranslations } = require('../utils/translations');
const { notify } = require('../services/notify');

const escape = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const audioUrl = (a) => (!a ? '' : /^https?:\/\//.test(a) ? a : `/uploads/audio/${encodeURIComponent(path.basename(a))}`);
const audioExists = (a) => !!a && (/^https?:\/\//.test(a) || (fs.existsSync(path.join(audioDir, path.basename(a))) || fileStore.has(`audio/${path.basename(a)}`)));

async function uniqueSlug(Model, base) {
  let slug = slugify(base) || `item-${Date.now().toString(36)}`;
  if (await Model.exists({ slug })) slug = `${slug}-${Date.now().toString(36)}`;
  return slug;
}
async function byId(Model, id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Not found');
  const x = await Model.findById(id);
  if (!x) throw new ApiError(404, 'Not found');
  return x;
}

// ---------- Devotion ----------
const DV_TEXT = { author: 120, narrator: 120, category: 60, description: 6000, language: 40, title: 160, subtitle: 160, sanskritScript: 4000, teluguScript: 4000, romanTransliteration: 4000, teluguMeaning: 4000, englishMeaning: 4000, source: 300, context: 2000, pronunciation: 2000, duration: 12 };
const toSec = (t) => String(t).split(':').map(Number).reduce((a, n) => a * 60 + n, 0);
function parseChapters(v) {
  const rows = Array.isArray(v) ? v : String(v || '').split('\n').map((line) => {
    const m = line.trim().match(/^(\d{1,2}(?::\d{1,2}){1,2})\s*[-–—.]?\s*(.+)$/);
    return m ? { start: toSec(m[1]), title: m[2] } : null;
  });
  const out = rows.filter(Boolean).map((c) => ({ title: str(c.title, 160), start: Math.max(0, Math.round(Number(c.start) || 0)) }))
    .filter((c) => c.title).sort((a, b) => a.start - b.start);
  if (out.length > 200) throw new ApiError(400, 'Up to 200 chapters');
  return out;
}
function cleanDevotion(b, partial) {
  const out = {};
  for (const [k, max] of Object.entries(DV_TEXT)) if (b[k] !== undefined) out[k] = str(b[k], max);
  if (!partial || b.title !== undefined) if (!out.title || out.title.length < 2) throw new ApiError(400, 'Title is required');
  if (b.type !== undefined || !partial) {
    if (!DevotionItem.TYPES.includes(b.type)) throw new ApiError(400, `Type must be one of: ${DevotionItem.TYPES.join(', ')}`);
    out.type = b.type;
  }
  if (b.deity !== undefined) {
    if (!DEITIES.some((d) => d.id === b.deity)) throw new ApiError(400, 'Unknown deity');
    out.deity = b.deity;
  }
  if (b.audioUrl !== undefined) {
    const u = str(b.audioUrl, 500);
    if (u && !/^https:\/\//.test(u)) throw new ApiError(400, 'Audio link must start with https://');
    out.audio = u;
  }
  if (b.cover !== undefined) {
    const c = str(b.cover, 500);
    if (c && !/^https:\/\//.test(c) && !c.startsWith('/uploads/')) throw new ApiError(400, 'Cover image link must start with https://');
    out.cover = c;
  }
  // chapters: [{ title, start }] or text lines like "12:30 Chapter title"
  if (b.chapters !== undefined) out.chapters = parseChapters(b.chapters);
  if (b.sortOrder !== undefined) out.sortOrder = Number(b.sortOrder) || 0;
  if (b.isActive !== undefined) out.isActive = b.isActive === true || b.isActive === 'true';
  if (b.translations !== undefined) out.translations = cleanTranslations(b.translations, { description: 6000, author: 120, title: 160, subtitle: 160, teluguMeaning: 4000, englishMeaning: 4000, context: 2000, pronunciation: 2000, source: 300 }) || {};
  return out;
}

async function listDevotion(req, res) {
  const filter = {};
  if (DevotionItem.TYPES.includes(req.query.type)) filter.type = req.query.type;
  if (req.query.status === 'hidden') filter.isActive = false; else if (req.query.status !== 'all') filter.isActive = true;
  const q = str(req.query.search, 80);
  if (q) { const rx = new RegExp(escape(q), 'i'); filter.$or = [{ title: rx }, { subtitle: rx }, { romanTransliteration: rx }]; }
  const [items, counts] = await Promise.all([
    DevotionItem.find(filter).sort({ type: 1, sortOrder: 1, title: 1 }).lean(),
    DevotionItem.aggregate([{ $match: { isActive: true } }, { $group: { _id: '$type', n: { $sum: 1 } } }]),
  ]);
  res.json({
    success: true,
    items: items.map((x) => ({ ...x, audioUrl: audioUrl(x.audio), audioMissing: !!x.audio && !audioExists(x.audio) })),
    counts: Object.fromEntries(counts.map((c) => [c._id, c.n])),
    types: DevotionItem.TYPES,
    deities: DEITIES.map((d) => d.id),
  });
}
async function createDevotion(req, res) {
  const data = cleanDevotion(req.body, false);
  const x = await DevotionItem.create({ ...data, slug: await uniqueSlug(DevotionItem, `${data.type}-${data.title}`) });
  if (x.isActive !== false) notify({ type: 'devotion', refId: String(x._id), name: x.title, detail: x.type });
  res.status(201).json({ success: true, item: x });
}
async function updateDevotion(req, res) {
  const x = await byId(DevotionItem, req.params.id);
  Object.assign(x, cleanDevotion(req.body, true));
  await x.save();
  res.json({ success: true, item: { ...x.toObject(), audioUrl: audioUrl(x.audio) } });
}
async function uploadDevotionAudio(req, res) {
  const x = await byId(DevotionItem, req.params.id);
  if (!req.file) throw new ApiError(400, 'Choose an audio file');
  const old = x.audio;
  x.audio = req.file.filename;
  if (req.body?.duration) x.duration = str(req.body.duration, 12);
  await x.save();
  // remove the previous upload if no other item uses it
  if (old && !/^https?:/.test(old) && old !== x.audio && !(await DevotionItem.exists({ audio: old }))) { fs.promises.unlink(path.join(audioDir, path.basename(old))).catch(() => {}); fileStore.remove(`audio/${path.basename(old)}`).catch(() => {}); }
  res.json({ success: true, item: { ...x.toObject(), audioUrl: audioUrl(x.audio) } });
}
async function removeDevotionAudio(req, res) {
  const x = await byId(DevotionItem, req.params.id);
  x.audio = '';
  await x.save();
  res.json({ success: true, item: x });
}

// ---------- Poojas ----------
const PJ_TEXT = { name: 160, localName: 200, deity: 160, duration: 60, brief: 600, significance: 4000, bestTime: 1000, notes: 2000 };
function cleanPooja(b, partial) {
  const out = {};
  for (const [k, max] of Object.entries(PJ_TEXT)) if (b[k] !== undefined) out[k] = str(b[k], max);
  if (!partial || b.name !== undefined) if (!out.name || out.name.length < 3) throw new ApiError(400, 'Pooja name is required');
  if (b.category !== undefined) out.category = str(b.category, 60);
  if (b.items !== undefined) {
    const list = (Array.isArray(b.items) ? b.items : String(b.items).split('\n')).map((x) => str(x, 200)).filter(Boolean);
    if (list.length > 100) throw new ApiError(400, 'At most 100 items');
    out.items = list;
  }
  if (b.steps !== undefined) {
    if (!Array.isArray(b.steps)) throw new ApiError(400, 'Steps must be a list');
    out.steps = b.steps.map((s) => ({ title: str(s.title, 160), detail: str(s.detail, 2000) })).filter((s) => s.title);
    if (out.steps.length > 80) throw new ApiError(400, 'At most 80 steps');
  }
  if (b.sortOrder !== undefined) out.sortOrder = Number(b.sortOrder) || 0;
  if (b.isActive !== undefined) out.isActive = b.isActive === true || b.isActive === 'true';
  if (b.translations !== undefined) out.translations = cleanTranslations(b.translations, { name: 160, deity: 160, duration: 60, brief: 600, significance: 4000, bestTime: 1000, notes: 2000 }, { lists: ['items'], steps: true }) || {};
  return out;
}
async function listPoojasAdmin(req, res) {
  const filter = {};
  if (req.query.status === 'hidden') filter.isActive = false; else if (req.query.status !== 'all') filter.isActive = true;
  const q = str(req.query.search, 80);
  if (q) { const rx = new RegExp(escape(q), 'i'); filter.$or = [{ name: rx }, { localName: rx }, { deity: rx }]; }
  const items = await Pooja.find(filter).sort({ sortOrder: 1, name: 1 }).lean();
  const categories = await PoojaCategory.find({}).sort({ sortOrder: 1, name: 1 }).lean();
  res.json({ success: true, items, categories });
}
async function checkCategory(key) {
  if (key === undefined) return;
  if (!(await PoojaCategory.exists({ key }))) throw new ApiError(400, 'Pick a category from the list (add new ones under Categories)');
}
async function createPooja(req, res) {
  const data = cleanPooja(req.body, false);
  await checkCategory(data.category);
  const max = await Pooja.findOne({}, 'sortOrder').sort({ sortOrder: -1 }).lean();
  const p = await Pooja.create({ sortOrder: (max?.sortOrder || 0) + 1, ...data, slug: await uniqueSlug(Pooja, data.name) });
  if (p.isActive !== false) notify({ type: 'pooja', refId: p.slug, name: p.name, names: Object.fromEntries(Object.entries(p.translations || {}).map(([l, x]) => [l, x.name]).filter(([, v]) => v)) });
  res.status(201).json({ success: true, pooja: p });
}
async function updatePooja(req, res) {
  const p = await byId(Pooja, req.params.id);
  const data = cleanPooja(req.body, true);
  await checkCategory(data.category);
  Object.assign(p, data);
  await p.save();
  res.json({ success: true, pooja: p });
}

// ---------- Pooja categories (admin-managed; the app shows only these) ----------
const catKey = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
async function listPoojaCategories(req, res) {
  const [cats, all] = await Promise.all([
    PoojaCategory.find({}).sort({ sortOrder: 1, name: 1 }).lean(),
    Pooja.find({}, 'category').lean(),
  ]);
  const used = {};
  for (const p of all) used[p.category] = (used[p.category] || 0) + 1;
  res.json({ success: true, items: cats.map((c) => ({ ...c, poojaCount: used[c.key] || 0 })) });
}
async function createPoojaCategory(req, res) {
  const name = str(req.body?.name, 60);
  if (!name || name.length < 2) throw new ApiError(400, 'Category name is required');
  let key = catKey(name) || 'category';
  for (let i = 2; await PoojaCategory.exists({ key }); i += 1) key = `${catKey(name)}-${i}`;
  const max = await PoojaCategory.findOne({}, 'sortOrder').sort({ sortOrder: -1 }).lean();
  const c = await PoojaCategory.create({ key, name, sortOrder: (max?.sortOrder || 0) + 1, isActive: req.body?.isActive !== false });
  res.status(201).json({ success: true, category: c });
}
async function updatePoojaCategory(req, res) {
  const c = await byId(PoojaCategory, req.params.id);
  if (req.body?.name !== undefined) {
    const name = str(req.body.name, 60);
    if (!name || name.length < 2) throw new ApiError(400, 'Category name is required');
    if (name !== c.name) { c.name = name; c.translations = {}; } // translated again automatically
  }
  if (req.body?.isActive !== undefined) c.isActive = req.body.isActive === true || req.body.isActive === 'true';
  if (req.body?.sortOrder !== undefined) c.sortOrder = Number(req.body.sortOrder) || 0;
  await c.save();
  res.json({ success: true, category: c });
}
async function removePoojaCategory(req, res) {
  const c = await byId(PoojaCategory, req.params.id);
  const n = await Pooja.countDocuments({ category: c.key });
  if (n) throw new ApiError(400, `${n} pooja${n > 1 ? 's are' : ' is'} in “${c.name}”. Move ${n > 1 ? 'them' : 'it'} to another category first, or hide the category instead.`);
  await PoojaCategory.deleteOne({ _id: c._id });
  res.json({ success: true, deleted: c._id });
}

module.exports = { listPoojaCategories, createPoojaCategory, updatePoojaCategory, removePoojaCategory, listDevotion, createDevotion, updateDevotion, uploadDevotionAudio, removeDevotionAudio, listPoojasAdmin, createPooja, updatePooja };
