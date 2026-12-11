// Starting reference data. On server start, any item that is MISSING is added to MongoDB.
// Items already in the database are never changed, so edits made in the database always win.
const Language = require('../models/Language');
const Country = require('../models/Country');
const State = require('../models/State');
const Temple = require('../models/Temple');
const TEMPLES = require('../data/temples');
const DevotionItem = require('../models/DevotionItem');
const DEVOTION = require('../data/devotion');
const Pooja = require('../models/Pooja');
const POOJAS = require('../data/poojas');
const Video = require('../models/Video');
const VIDEOS = require('../data/videos');
const { refreshSamplePriests } = require('./samplePriests');

const LANGUAGES = [
  ['en', 'English', 'English', 'A'], ['hi', 'हिन्दी', 'Hindi', 'अ'], ['te', 'తెలుగు', 'Telugu', 'అ'],
  ['ta', 'தமிழ்', 'Tamil', 'அ'], ['kn', 'ಕನ್ನಡ', 'Kannada', 'ಅ'], ['ml', 'മലയാളം', 'Malayalam', 'അ'],
  ['mr', 'मराठी', 'Marathi', 'म'], ['bn', 'বাংলা', 'Bengali', 'অ'], ['gu', 'ગુજરાતી', 'Gujarati', 'અ'],
].map(([code, native, english, glyph], order) => ({ code, native, english, glyph, order }));

const COUNTRIES = [
  ['IN', 'India', '+91', 10], ['US', 'United States', '+1', 10], ['GB', 'United Kingdom', '+44', 10],
  ['AE', 'United Arab Emirates', '+971', 9], ['NP', 'Nepal', '+977', 10], ['SG', 'Singapore', '+65', 8],
  ['AU', 'Australia', '+61', 9], ['CA', 'Canada', '+1', 10],
].map(([iso, name, dialCode, phoneLength], order) => ({ iso, name, dialCode, phoneLength, order }));

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland',
  'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir',
  'Ladakh', 'Lakshadweep', 'Puducherry',
].map((name, order) => ({ countryIso: 'IN', name, order }));

async function insertMissing(Model, items, keyFields) {
  if (!items.length) return 0;
  const ops = items.map((doc) => ({
    updateOne: {
      filter: Object.fromEntries(keyFields.map((k) => [k, doc[k]])),
      update: { $setOnInsert: doc },
      upsert: true,
    },
  }));
  const res = await Model.bulkWrite(ops, { ordered: false });
  return res.upsertedCount || 0;
}

async function ensureReferenceData() {
  const added = {
    languages: await insertMissing(Language, LANGUAGES, ['code']),
    countries: await insertMissing(Country, COUNTRIES, ['iso']),
    states: await insertMissing(State, INDIAN_STATES, ['countryIso', 'name']),
    // major temples (admins can edit or hide them; hidden ones stay hidden)
    poojas: await insertMissing(Pooja, POOJAS.map((p, i) => ({ ...p, sortOrder: i + 1 })), ['slug']),
    devotion: await insertMissing(DevotionItem, DEVOTION.ITEMS, ['slug']),
    videos: await insertMissing(Video, VIDEOS, ['slug']),
    temples: await insertMissing(Temple, TEMPLES.map((t) => ({ ...t, source: 'seed' })), ['slug']),
  };
  // starter items saved before their recording was added: attach the audio once (admin uploads are kept)
  for (const x of DEVOTION.ITEMS.filter((i) => i.audio)) {
    await DevotionItem.updateOne({ slug: x.slug, $or: [{ audio: '' }, { audio: { $exists: false } }] }, { $set: { audio: x.audio, duration: x.duration || '' } });
  }
  // starter audiobooks saved before book details existed: fill author/description once (admin edits are kept)
  for (const x of DEVOTION.ITEMS.filter((i) => i.author)) {
    await DevotionItem.updateOne({ slug: x.slug, $or: [{ author: '' }, { author: { $exists: false } }] },
      { $set: { author: x.author, category: x.category || '', description: x.description || '', language: x.language || '' } });
  }
  const total = Object.values(added).reduce((a, b) => a + b, 0);
  if (total) console.log('[seed] added reference data:', JSON.stringify(added));
  // sample priests (if present): current photo in GridFS + empty details filled in
  try { await refreshSamplePriests(); } catch (e) { console.error('[seed] sample priests:', e.message); }
}

module.exports = { ensureReferenceData };
