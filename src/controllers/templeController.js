// Temples for the mobile app (Explore). All data comes from the `temples` collection.
const mongoose = require('mongoose');
const Temple = require('../models/Temple');
const SavedItem = require('../models/SavedItem');
const ApiError = require('../utils/ApiError');
const { COLLECTIONS, DEITY_GROUPS } = Temple;

const escape = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hasGeo = (g) => g && Number.isFinite(g.lat) && Number.isFinite(g.lng);
function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
function readPoint(q) {
  const p = { lat: Number(q.lat), lng: Number(q.lng) };
  return hasGeo(p) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180 ? p : null;
}
const LIST_FIELDS = 'slug name localName deity deityGroup town district state geo images rating reviewCount collections translations';

function card(t, here, savedIds) {
  return {
    _id: t._id, slug: t.slug, name: t.name, localName: t.localName, deity: t.deity, deityGroup: t.deityGroup,
    town: t.town, district: t.district, state: t.state, geo: t.geo,
    image: t.images?.[0] || '', rating: t.rating || 0, reviewCount: t.reviewCount || 0, collections: t.collections || [],
    distanceKm: here && hasGeo(t.geo) ? Math.round(distanceKm(here, t.geo) * 10) / 10 : null,
    saved: savedIds ? savedIds.has(String(t._id)) : undefined,
    translations: t.translations,
  };
}

async function savedSet(userId) {
  const rows = await SavedItem.find({ user: userId, contentType: 'temple' }, 'contentId').lean();
  return new Set(rows.map((r) => String(r.contentId)));
}

// GET /api/temples?search=&state=&deity=&collection=&saved=1&nearby=1&lat=&lng=&page=1&limit=30
async function listTemples(req, res) {
  const q = req.query;
  const filter = { isActive: true };
  const search = String(q.search || '').trim().slice(0, 80);
  if (search) {
    const rx = new RegExp(escape(search), 'i');
    filter.$or = ['name', 'localName', 'deity', 'town', 'district', 'state'].map((f) => ({ [f]: rx }));
  }
  if (q.state) filter.state = String(q.state);
  if (q.deity && DEITY_GROUPS.includes(q.deity)) filter.deityGroup = q.deity;
  if (q.collection && COLLECTIONS.includes(q.collection)) filter.collections = q.collection;

  const saved = await savedSet(req.user._id);
  if (q.saved === '1') filter._id = { $in: [...saved].map((id) => new mongoose.Types.ObjectId(id)) };

  const here = readPoint(q);
  const limit = Math.min(Math.max(parseInt(q.limit, 10) || 30, 1), 100);
  const page = Math.max(parseInt(q.page, 10) || 1, 1);
  const NEARBY_KM = 300;

  let items;
  let total;
  if (q.nearby === '1' && here) {
    // closest first (temples within 300 km of the phone's live position)
    const all = await Temple.find(filter, LIST_FIELDS).lean();
    const near = all.map((t) => card(t, here, saved)).filter((t) => t.distanceKm != null && t.distanceKm <= NEARBY_KM).sort((a, b) => a.distanceKm - b.distanceKm);
    total = near.length;
    items = near.slice((page - 1) * limit, page * limit);
  } else {
    total = await Temple.countDocuments(filter);
    const rows = await Temple.find(filter, LIST_FIELDS).sort({ saveCount: -1, rating: -1, name: 1 }).skip((page - 1) * limit).limit(limit).lean();
    items = rows.map((t) => card(t, here, saved));
  }
  res.json({ success: true, items, total, page, hasMore: page * limit < total });
}

// GET /api/temples/filters  ->  states and deity groups that have temples, with counts
async function templeFilters(req, res) {
  const [states, deities, collections] = await Promise.all([
    Temple.aggregate([{ $match: { isActive: true } }, { $group: { _id: '$state', n: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Temple.aggregate([{ $match: { isActive: true } }, { $group: { _id: '$deityGroup', n: { $sum: 1 } } }, { $sort: { n: -1 } }]),
    Temple.aggregate([{ $match: { isActive: true } }, { $unwind: '$collections' }, { $group: { _id: '$collections', n: { $sum: 1 } } }]),
  ]);
  res.json({
    success: true,
    states: states.map((s) => ({ name: s._id, count: s.n })),
    deities: deities.map((d) => ({ key: d._id, count: d.n })),
    collections: COLLECTIONS.map((key) => ({ key, count: collections.find((c) => c._id === key)?.n || 0 })).filter((c) => c.count > 0),
  });
}

async function findTemple(id) {
  const filter = mongoose.isValidObjectId(id) ? { _id: id } : { slug: String(id).toLowerCase() };
  const t = await Temple.findOne({ ...filter, isActive: true }).lean();
  if (!t) throw new ApiError(404, 'Temple not found');
  return t;
}

// GET /api/temples/:id?lat=&lng=  ->  full details + related (same collection / deity) + nearby temples
async function getTemple(req, res) {
  const t = await findTemple(req.params.id);
  const here = readPoint(req.query);
  const saved = await savedSet(req.user._id);

  const others = await Temple.find({ isActive: true, _id: { $ne: t._id } }, LIST_FIELDS).lean();
  const nearby = hasGeo(t.geo)
    ? others.filter((o) => hasGeo(o.geo)).map((o) => ({ o, d: distanceKm(t.geo, o.geo) })).filter((x) => x.d <= 150).sort((a, b) => a.d - b.d).slice(0, 6)
      .map(({ o, d }) => ({ ...card(o, here, saved), fromTempleKm: Math.round(d * 10) / 10 }))
    : [];
  const nearIds = new Set(nearby.map((n) => String(n._id)));
  const related = others
    .filter((o) => !nearIds.has(String(o._id)) && ((t.collections || []).some((c) => o.collections?.includes(c)) || o.deity === t.deity))
    .slice(0, 6)
    .map((o) => card(o, here, saved));

  res.json({
    success: true,
    temple: {
      ...card(t, here, saved),
      images: t.images || [],
      phone: t.phone || '', website: t.website || '', videoUrl: t.videoUrl || '',
      about: t.about, history: t.history, timings: t.timings, festivals: t.festivals, offerings: t.offerings, visitGuide: t.visitGuide,
    },
    related,
    nearby,
  });
}

// POST /api/temples/:id/save  body: { saved: true|false }  ->  Saved Temples (stored in `saveditems`)
async function saveTemple(req, res) {
  const t = await findTemple(req.params.id);
  const want = req.body?.saved !== false;
  const key = { user: req.user._id, contentType: 'temple', contentId: t._id };
  if (want) {
    const r = await SavedItem.updateOne(key, { $setOnInsert: key }, { upsert: true });
    if (r.upsertedCount) await Temple.updateOne({ _id: t._id }, { $inc: { saveCount: 1 } });
  } else {
    const r = await SavedItem.deleteOne(key);
    if (r.deletedCount) await Temple.updateOne({ _id: t._id, saveCount: { $gt: 0 } }, { $inc: { saveCount: -1 } });
  }
  res.json({ success: true, saved: want });
}

module.exports = { listTemples, templeFilters, getTemple, saveTemple, distanceKm };
