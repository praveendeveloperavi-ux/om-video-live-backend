// Poojas for the app (Explore → Poojas)
const mongoose = require('mongoose');
const Pooja = require('../models/Pooja');
const PoojaCategory = require('../models/PoojaCategory');
const ApiError = require('../utils/ApiError');

const escape = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/poojas?category=&search=  -> short cards
async function listPoojas(req, res) {
  const filter = { isActive: true };
  const cats = await PoojaCategory.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
  const keys = cats.map((c) => c.key);
  if (req.query.category && keys.includes(String(req.query.category))) filter.category = String(req.query.category);
  else filter.category = { $in: keys }; // poojas in a hidden or deleted category are not shown
  const search = String(req.query.search || '').trim().slice(0, 60);
  if (search) { const rx = new RegExp(escape(search), 'i'); filter.$or = [{ name: rx }, { localName: rx }, { deity: rx }, { brief: rx }]; }
  const items = await Pooja.find(filter, 'slug name localName deity category duration brief items translations').sort({ sortOrder: 1 }).lean();
  res.json({ success: true, items: items.map(({ items: list, translations, ...p }) => ({ ...p, translations: translations && Object.fromEntries(Object.entries(translations).map(([l, x]) => [l, { name: x.name, brief: x.brief, deity: x.deity, duration: x.duration }])), itemCount: list.length })), categories: cats.map((c) => ({ key: c.key, name: c.name, translations: c.translations })) });
}

// GET /api/poojas/:id  -> everything
async function getPooja(req, res) {
  const f = mongoose.isValidObjectId(req.params.id) ? { _id: req.params.id } : { slug: req.params.id };
  const p = await Pooja.findOne({ ...f, isActive: true }).lean();
  if (!p) throw new ApiError(404, 'Pooja not found');
  res.json({ success: true, pooja: p });
}

module.exports = { listPoojas, getPooja };
