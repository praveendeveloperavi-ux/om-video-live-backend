// Poojas for the app (Explore → Poojas)
const mongoose = require('mongoose');
const Pooja = require('../models/Pooja');
const ApiError = require('../utils/ApiError');

const escape = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/poojas?category=&search=  -> short cards
async function listPoojas(req, res) {
  const filter = { isActive: true };
  if (Pooja.CATEGORIES.includes(req.query.category)) filter.category = req.query.category;
  const search = String(req.query.search || '').trim().slice(0, 60);
  if (search) { const rx = new RegExp(escape(search), 'i'); filter.$or = [{ name: rx }, { localName: rx }, { deity: rx }, { brief: rx }]; }
  const items = await Pooja.find(filter, 'slug name localName deity category duration brief items translations').sort({ sortOrder: 1 }).lean();
  res.json({ success: true, items: items.map(({ items: list, translations, ...p }) => ({ ...p, translations: translations && Object.fromEntries(Object.entries(translations).map(([l, x]) => [l, { name: x.name, brief: x.brief, deity: x.deity, duration: x.duration }])), itemCount: list.length })), categories: Pooja.CATEGORIES });
}

// GET /api/poojas/:id  -> everything
async function getPooja(req, res) {
  const f = mongoose.isValidObjectId(req.params.id) ? { _id: req.params.id } : { slug: req.params.id };
  const p = await Pooja.findOne({ ...f, isActive: true }).lean();
  if (!p) throw new ApiError(404, 'Pooja not found');
  res.json({ success: true, pooja: p });
}

module.exports = { listPoojas, getPooja };
