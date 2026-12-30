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
const HeroSlide = require('../models/HeroSlide');
const MeditationStyle = require('../models/MeditationStyle');
const MEDITATION_STYLES = require('../data/meditationStyles');
const SeedState = require('../models/SeedState');
const Speaker = require('../models/Speaker');
const SPEAKERS = require('../data/speakers');
const Pravachanam = require('../models/Pravachanam');
const Centre = require('../models/Centre');
const CENTRES = require('../data/centres');
const DailySong = require('../models/DailySong');
const DAILY_SONGS = require('../data/dailySongs');
const TEMPLE_VIDEOS = require('../data/templeVideos');
const HERO_SLIDES = require('../data/heroSlides');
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

// adds every item (one by one) and returns how many
async function addAll(Model, items) {
  for (const it of items) await Model.create(it);
  return items.length;
}

// Meditation styles: a new database gets every starter style. An existing one gets starters from newer
// batches once (and the "about" text for its older starters, where still empty). Deleted styles stay deleted.
async function seedMeditationStyles() {
  const state = await SeedState.findOne({ name: 'meditationStyles' }).lean();
  const count = await MeditationStyle.countDocuments();
  const done = state ? state.batch : count ? 1 : 0;
  const latest = Math.max(...MEDITATION_STYLES.map((x) => x.batch || 1));
  if (done >= latest) return 0;
  let added = 0;
  for (const { batch = 1, ...x } of MEDITATION_STYLES) {
    if (batch <= done) {
      if (x.about) await MeditationStyle.updateOne({ key: x.key, $or: [{ about: '' }, { about: { $exists: false } }] }, { $set: { about: x.about } });
      continue;
    }
    if (await MeditationStyle.exists({ key: x.key })) continue;
    await MeditationStyle.create(x); added++;
  }
  await SeedState.updateOne({ name: 'meditationStyles' }, { $set: { batch: latest } }, { upsert: true });
  return added;
}

// Starter background sounds for the starter styles: once per database, only where admin hasn't set any
// Pooja categories: the starter list is added once; after that only the admin changes them
async function seedPoojaCategories() {
  if (await SeedState.exists({ name: 'poojaCategories' })) return 0;
  const PoojaCategory = require('../models/PoojaCategory');
  const n = await insertMissing(PoojaCategory, require('../data/poojaCategories'), ['key']);
  await SeedState.updateOne({ name: 'poojaCategories' }, { $set: { batch: 1 } }, { upsert: true });
  return n;
}

// Varalakshmi Vratham moves into the new Nomulu group once (unless the admin already changed its group)
async function moveVaralakshmiToNomulu() {
  if (await SeedState.exists({ name: 'nomulu' })) return 0;
  const r = await Pooja.updateOne({ slug: 'varalakshmi-vratham', category: 'vratham' }, { $set: { category: 'nomu' } });
  await SeedState.updateOne({ name: 'nomulu' }, { $set: { batch: 1 } }, { upsert: true });
  return r.modifiedCount || 0;
}

// Built-in temples, minus any the admin deleted (so they are not added back on restart).
async function templesToSeed() {
  const state = await SeedState.findOne({ name: 'deletedTemples' }).lean();
  const gone = new Set((state && state.slugs) || []);
  return TEMPLES.filter((t) => !gone.has(t.slug)).map((t) => ({ ...t, source: 'seed' }));
}

// Built-in temples already in the database get the fuller detail-page text once.
// Only empty fields are filled, and "about" only if it still holds the old short text (admin edits are kept).
async function fillTempleDetails() {
  if (await SeedState.exists({ name: 'templeDetails' })) return 0;
  const short = TEMPLES.SHORT_ABOUT || {};
  const saved = await Temple.find({ slug: { $in: TEMPLES.map((t) => t.slug) } }).lean();
  const bySlug = Object.fromEntries(TEMPLES.map((t) => [t.slug, t]));
  let n = 0;
  for (const cur of saved) {
    const t = bySlug[cur.slug];
    const set = {};
    for (const k of ['timings', 'offerings', 'history', 'visitGuide']) if (t[k] && !String(cur[k] || '').trim()) set[k] = t[k];
    if (t.about && short[cur.slug] && String(cur.about || '').trim() === short[cur.slug].trim()) set.about = t.about;
    if (!Object.keys(set).length) continue;
    await Temple.updateOne({ _id: cur._id }, { $set: set });
    n += 1;
  }
  await SeedState.updateOne({ name: 'templeDetails' }, { $set: { batch: 1 } }, { upsert: true });
  return n;
}

async function seedMeditationSounds() {
  if (await SeedState.exists({ name: 'meditationSounds' })) return 0;
  const DevotionItem = require('../models/DevotionItem');
  const map = MEDITATION_STYLES.STARTER_SOUNDS || {};
  const slugs = [...new Set(Object.values(map).flat().filter((v) => v !== 'om'))];
  const items = await DevotionItem.find({ slug: { $in: slugs } }, 'slug').lean();
  const idOf = Object.fromEntries(items.map((x) => [x.slug, String(x._id)]));
  let n = 0;
  for (const [key, list] of Object.entries(map)) {
    const sounds = list.map((v) => (v === 'om' ? 'om' : idOf[v])).filter(Boolean);
    const style = await MeditationStyle.findOne({ key }).lean();
    if (!style || (style.sounds && style.sounds.length)) continue; // admin already chose sounds
    await MeditationStyle.updateOne({ _id: style._id }, { $set: { sounds } });
    n++;
  }
  await SeedState.updateOne({ name: 'meditationSounds' }, { $set: { batch: 1 } }, { upsert: true });
  return n;
}

// Starter speaker profiles: added once; profiles the admin deletes don't come back
async function seedSpeakers() {
  if (await SeedState.exists({ name: 'speakers' })) return 0;
  let added = 0;
  for (const x of SPEAKERS) if (!(await Speaker.exists({ key: x.key }))) { await Speaker.create(x); added++; }
  await SeedState.updateOne({ name: 'speakers' }, { $set: { batch: 1 } }, { upsert: true });
  return added;
}
// Starter clips (links) for those speakers: added once, only for speakers still in the database
async function seedSpeakerClips() {
  if (await SeedState.exists({ name: 'speakerClips' })) return 0;
  let added = 0;
  for (const { speaker, ...x } of SPEAKERS.CLIPS) {
    const sp = await Speaker.findOne({ key: speaker }).lean();
    if (!sp || (await Pravachanam.exists({ key: x.key }))) continue;
    await Pravachanam.create({ ...x, speaker: sp._id }); added++;
  }
  await SeedState.updateOne({ name: 'speakerClips' }, { $set: { batch: 1 } }, { upsert: true });
  return added;
}

// Starter ashram and annadanam entries: added once; ones the admin deletes don't come back
// Each batch of starter centres is added once; centres the admin deleted are not brought back.
const CENTRE_BATCHES = [CENTRES.map((x) => ({ ...x, batch: 1 })), require('../data/centresMore'), require('../data/centresSeva')];
async function seedCentres() {
  const state = await SeedState.findOne({ name: 'centres' }).lean();
  const done = (state && state.batch) || 0;
  if (done >= CENTRE_BATCHES.length) return 0;
  let added = 0;
  for (let b = done; b < CENTRE_BATCHES.length; b += 1) {
    let order = (await Centre.findOne({}, 'sortOrder').sort({ sortOrder: -1 }).lean())?.sortOrder || 0;
    for (const { batch, ...x } of CENTRE_BATCHES[b]) {
      if (await Centre.exists({ key: x.key })) continue;
      order += 1;
      await Centre.create({ sortOrder: order, ...x });
      added++;
    }
  }
  await SeedState.updateOne({ name: 'centres' }, { $set: { batch: CENTRE_BATCHES.length } }, { upsert: true });
  return added;
}

// Starter song for each weekday: set once (after the devotion items exist); admin changes are kept
async function seedDailySongs() {
  if (await SeedState.exists({ name: 'dailySongs' })) return 0;
  let added = 0;
  for (const [wd, slug] of Object.entries(DAILY_SONGS)) {
    if (await DailySong.exists({ weekday: Number(wd) })) continue;
    const x = await DevotionItem.findOne({ slug }).lean();
    if (x) { await DailySong.create({ weekday: Number(wd), item: x._id }); added++; }
  }
  await SeedState.updateOne({ name: 'dailySongs' }, { $set: { batch: 1 } }, { upsert: true });
  return added;
}

// Starter temple videos: set once, only where the temple has no video
async function seedTempleVideos() {
  const BATCH = 2; // raise when the starter links change
  if ((await SeedState.findOne({ name: 'templeVideos' }).lean())?.batch >= BATCH) return 0;
  let n = 0;
  const old = TEMPLE_VIDEOS.REPLACED || [];
  for (const [slug, url] of Object.entries(TEMPLE_VIDEOS)) {
    if (slug === 'REPLACED') continue;
    const r = await Temple.updateOne({ slug, $or: [{ videoUrl: '' }, { videoUrl: { $exists: false } }, { videoUrl: { $in: old } }] }, { $set: { videoUrl: url } });
    n += r.modifiedCount || 0;
  }
  await SeedState.updateOne({ name: 'templeVideos' }, { $set: { batch: BATCH } }, { upsert: true });
  return n;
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
    // banner slides: only when there are none, so slides the admin deleted don't come back
    slides: (await HeroSlide.countDocuments()) ? 0 : await addAll(HeroSlide, HERO_SLIDES),
    meditationStyles: await seedMeditationStyles(),
    meditationSounds: await seedMeditationSounds(),
    speakers: await seedSpeakers(),
    speakerClips: await seedSpeakerClips(),
    centres: await seedCentres(),
    dailySongs: await seedDailySongs(),
    temples: await insertMissing(Temple, await templesToSeed(), ['slug']),
    templeVideos: 0, // set below, after the temples exist
  };
  added.templeDetails = await fillTempleDetails();
  added.nomuluMoved = await moveVaralakshmiToNomulu();
  added.poojaCategories = await seedPoojaCategories();
  added.templeVideos = await seedTempleVideos();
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
