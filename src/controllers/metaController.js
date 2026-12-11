// Reference data for the apps. Everything here is read from MongoDB.
const Language = require('../models/Language');
const Country = require('../models/Country');
const State = require('../models/State');

const PUBLIC = { _id: 0, __v: 0, createdAt: 0, updatedAt: 0, isActive: 0 };

// GET /api/meta/languages
async function languages(_req, res) {
  const items = await Language.find({ isActive: true }, PUBLIC).sort({ order: 1, english: 1 }).lean();
  res.json({ success: true, items });
}

// GET /api/meta/countries
async function countries(_req, res) {
  const items = await Country.find({ isActive: true }, PUBLIC).sort({ order: 1, name: 1 }).lean();
  res.json({ success: true, items });
}

// GET /api/meta/states?country=IN
async function states(req, res) {
  const iso = String(req.query.country || 'IN').toUpperCase();
  const items = await State.find({ countryIso: iso, isActive: true }, PUBLIC).sort({ order: 1, name: 1 }).lean();
  res.json({ success: true, items });
}

module.exports = { languages, countries, states };
