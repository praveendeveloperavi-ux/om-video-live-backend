// Automatic translation of admin content into every app language.
//
// When an admin saves a temple, pooja, mantra, video, slide, centre, meditation style, speaker or clip,
// the text is translated into the other languages in the background and stored in `translations`,
// the same place the admin panel's language tabs write to. So:
//  - the admin can write in English, or in any one Indian language (the English text is then filled in too);
//  - a language tab the admin fills in by hand is never overwritten;
//  - when the source text changes, auto-made translations are refreshed, hand-made ones are kept.
//
// Also priest profiles (bio, city, services…), written by the priests themselves.
//
// Needs one of these environment variables on the server (set them in Render, not in code):
//   GOOGLE_TRANSLATE_API_KEY  - Google Cloud Translation API (v2) key, or
//   ANTHROPIC_API_KEY         - Claude API key (model from TRANSLATE_MODEL, default claude-haiku-5-5)
// TRANSLATE_PROVIDER=google|anthropic picks one when both are set. With neither, nothing happens.

const LANGS = ['te', 'hi', 'ta', 'kn', 'ml', 'mr', 'bn', 'gu'];
const NAMES = { en: 'English', te: 'Telugu', hi: 'Hindi', ta: 'Tamil', kn: 'Kannada', ml: 'Malayalam', mr: 'Marathi', bn: 'Bengali', gu: 'Gujarati' };

// text fields translated for each model (lists = arrays of strings, steps = pooja steps)
const SPECS = {
  Temple: { fields: ['name', 'deity', 'town', 'district', 'state', 'about', 'history', 'timings', 'festivals', 'offerings', 'visitGuide'] },
  Pooja: { fields: ['name', 'deity', 'duration', 'brief', 'significance', 'bestTime', 'notes'], lists: ['items'], steps: true },
  DevotionItem: { fields: ['title', 'subtitle', 'description', 'context', 'category'] },
  Video: { fields: ['title', 'description'] },
  Centre: { fields: ['name', 'kind', 'description', 'services', 'timings', 'address', 'city'] },
  HeroSlide: { fields: ['title', 'subtitle', 'buttonText'] },
  MeditationStyle: { fields: ['name', 'description', 'about'] },
  MeditationSound: { fields: ['title'] },
  PoojaCategory: { fields: ['name'] },
  Speaker: { fields: ['name', 'title', 'bio'] },
  Pravachanam: { fields: ['title', 'description'] },
  // priest profiles (User with role priest): the priest's own text stays as typed, every other language
  // (English too, when they wrote in an Indian language) goes into priestTranslations
  User: {
    fields: ['name', 'bio', 'city', 'tradition', 'education'], lists: ['services'],
    when: (d) => d.role === 'priest' && !!d.priestProfile,
    view: (d) => ({ name: d.name, bio: d.priestProfile?.bio, city: d.priestProfile?.city, tradition: d.priestProfile?.tradition, education: d.priestProfile?.education, services: d.priestProfile?.services || [] }),
    store: 'priestTranslations', autoStore: 'priestTranslationsAuto', keepBase: true,
  },
};

const provider = () => {
  const p = String(process.env.TRANSLATE_PROVIDER || '').toLowerCase();
  if (p === 'google' && process.env.GOOGLE_TRANSLATE_API_KEY) return 'google';
  if (p === 'anthropic' && process.env.ANTHROPIC_API_KEY) return 'anthropic';
  if (process.env.GOOGLE_TRANSLATE_API_KEY) return 'google';
  if (process.env.ANTHROPIC_API_KEY) return 'anthropic';
  return null;
};
const enabled = () => !!provider() && process.env.NODE_ENV !== 'test';

// ---- providers: translate an array of strings, keeping order ----
async function googleTranslate(texts, target, source) {
  const out = [];
  for (let i = 0; i < texts.length; i += 100) {
    const body = { q: texts.slice(i, i + 100), target, format: 'text' };
    if (source && source !== 'auto') body.source = source;
    const r = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(process.env.GOOGLE_TRANSLATE_API_KEY)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(`Google Translate ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const j = await r.json();
    out.push(...j.data.translations.map((t) => t.translatedText));
  }
  return out;
}

async function claudeTranslate(texts, target, source) {
  const out = [];
  for (let i = 0; i < texts.length; i += 40) {
    const chunk = texts.slice(i, i + 40);
    const prompt = `Translate each string in this JSON array from ${source && source !== 'auto' ? NAMES[source] : 'its language'} into ${NAMES[target]} for a Hindu devotional app. `
      + 'Use the natural, respectful wording a native speaker would use; write names of deities, temples, places, festivals and rituals the way they are usually written in that language; keep numbers, times, URLs and abbreviations such as TTD as they are. '
      + `Reply with only a JSON array of exactly ${chunk.length} strings, in the same order.\n\n${JSON.stringify(chunk)}`;
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.TRANSLATE_MODEL || 'claude-haiku-5-5', max_tokens: 8000, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!r.ok) throw new Error(`Claude API ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const j = await r.json();
    const text = (j.content || []).map((c) => c.text || '').join('');
    const arr = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
    if (!Array.isArray(arr) || arr.length !== chunk.length) throw new Error('Claude API returned a different number of strings');
    out.push(...arr.map(String));
  }
  return out;
}

const translateMany = (texts, target, source) => (texts.length ? (provider() === 'google' ? googleTranslate(texts, target, source) : claudeTranslate(texts, target, source)) : Promise.resolve([]));

// ---- which language is the main text written in? (Indian scripts; Devanagari counts as Hindi) ----
const SCRIPT_LANG = [[0x0c00, 'te'], [0x0b80, 'ta'], [0x0c80, 'kn'], [0x0d00, 'ml'], [0x0980, 'bn'], [0x0a80, 'gu'], [0x0900, 'hi']];
function scriptLang(text) {
  let latin = 0; const counts = {};
  for (const ch of String(text)) {
    const c = ch.codePointAt(0);
    if (/[A-Za-z]/.test(ch)) latin++;
    for (const [b, l] of SCRIPT_LANG) if (c >= b && c < b + 0x80) counts[l] = (counts[l] || 0) + 1;
  }
  const [best, n] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || [];
  return best && n > latin ? best : 'en';
}

// ---- collect the source strings of a document as flat keys: field, items.3, steps.2.title ----
function sourceEntries(doc, spec) {
  const e = {};
  for (const k of spec.fields) if (typeof doc[k] === 'string' && doc[k].trim()) e[k] = doc[k].trim();
  for (const k of spec.lists || []) (doc[k] || []).forEach((v, i) => { if (typeof v === 'string' && v.trim()) e[`${k}.${i}`] = v.trim(); });
  if (spec.steps) (doc.steps || []).forEach((s, i) => { if (s?.title) e[`steps.${i}.title`] = s.title; if (s?.detail) e[`steps.${i}.detail`] = s.detail; });
  return e;
}
const getFlat = (tr, key) => {
  const p = key.split('.');
  if (p.length === 1) return tr?.[p[0]];
  if (p.length === 2) return tr?.[p[0]]?.[+p[1]];
  return tr?.[p[0]]?.[+p[1]]?.[p[2]];
};
function setFlat(tr, key, val, doc) {
  const p = key.split('.');
  if (p.length === 1) { tr[p[0]] = val; return; }
  if (p.length === 2) { tr[p[0]] = Array.isArray(tr[p[0]]) ? tr[p[0]] : (doc[p[0]] || []).map(() => ''); tr[p[0]][+p[1]] = val; return; }
  tr.steps = Array.isArray(tr.steps) ? tr.steps : (doc.steps || []).map(() => ({ title: '', detail: '' }));
  tr.steps[+p[1]] = { ...(tr.steps[+p[1]] || {}), [p[2]]: val };
}

// Translate one document. force = redo auto translations even if the source did not change.
async function translateDoc(Model, id, { force = false } = {}) {
  const spec = SPECS[Model.modelName];
  if (!spec || !enabled()) return { skipped: true };
  const raw = await Model.findById(id).lean();
  if (!raw || (spec.when && !spec.when(raw))) return { skipped: true };
  const doc = spec.view ? spec.view(raw) : raw;
  const STORE = spec.store || 'translations';
  const AUTO = spec.autoStore || 'translationsAuto';
  const set = {};
  let src = sourceEntries(doc, spec);
  const translations = JSON.parse(JSON.stringify(raw[STORE] || {}));
  const auto = JSON.parse(JSON.stringify(raw[AUTO] || {}));

  // main text typed in an Indian language: keep it as that language's version and fill the English
  const from = scriptLang(Object.values(src).slice(0, 6).join(' '));
  if (from !== 'en' && spec.keepBase) {
    // keep the person's own text; the English version is stored like any other language
    const targets = ['en', ...LANGS.filter((l) => l !== from)];
    let changed = false;
    for (const lang of targets) {
      const tr = translations[lang] || {}; const au = auto[lang] || {};
      const todo = Object.keys(src).filter((k) => { const cur = getFlat(tr, k); if (!cur) return true; const a = au[k]; return !!a && a.t === cur && (force || a.s !== src[k]); });
      if (!todo.length) continue;
      const res = await translateMany(todo.map((k) => src[k]), lang, from);
      todo.forEach((k, i) => { setFlat(tr, k, res[i], doc); au[k] = { s: src[k], t: res[i] }; });
      translations[lang] = tr; auto[lang] = au; changed = true;
    }
    if (changed) await Model.updateOne({ _id: id }, { $set: { [STORE]: translations, [AUTO]: auto } });
    return changed ? { translated: true, from } : { unchanged: true };
  }
  if (from !== 'en') {
    const keys = Object.keys(src);
    const english = await translateMany(keys.map((k) => src[k]), 'en', from);
    translations[from] = translations[from] || {};
    keys.forEach((k, i) => {
      if (!getFlat(translations[from], k)) setFlat(translations[from], k, src[k], doc);
      const p = k.split('.');
      if (p.length === 1) set[k] = english[i];
      else if (p.length === 2) { set[p[0]] = set[p[0]] || [...(doc[p[0]] || [])]; set[p[0]][+p[1]] = english[i]; }
      else { set.steps = set.steps || (doc.steps || []).map((s) => ({ ...s })); set.steps[+p[1]][p[2]] = english[i]; }
    });
    src = Object.fromEntries(keys.map((k, i) => [k, english[i]]));
    auto[from] = {}; // the admin's own text: never replaced
  }

  let changed = from !== 'en';
  for (const lang of LANGS) {
    if (lang === from) continue;
    const tr = translations[lang] || {};
    const au = auto[lang] || {};
    const todo = Object.keys(src).filter((k) => {
      const cur = getFlat(tr, k);
      if (!cur) return true; // empty: fill it
      const a = au[k];
      return !!a && a.t === cur && (force || a.s !== src[k]); // ours, and the source changed: refresh it
    });
    if (!todo.length) continue;
    const res = await translateMany(todo.map((k) => src[k]), lang, 'en');
    todo.forEach((k, i) => { setFlat(tr, k, res[i], doc); au[k] = { s: src[k], t: res[i] }; });
    // drop records of keys that no longer exist
    for (const k of Object.keys(au)) if (!(k in src)) delete au[k];
    translations[lang] = tr; auto[lang] = au; changed = true;
  }
  if (!changed) return { unchanged: true };
  // updateOne does not run the save hooks, so this does not trigger itself again
  await Model.updateOne({ _id: id }, { $set: { ...set, [STORE]: translations, [AUTO]: auto } });
  await refreshNotificationNames(raw, translations);
  return { translated: true, from };
}

// "New temple added" style notifications keep a name per language: refresh them with the new translations
async function refreshNotificationNames(raw, translations) {
  try {
    const Notification = require('mongoose').models.Notification;
    if (!Notification) return;
    const names = Object.fromEntries(LANGS.map((l) => [l, translations[l]?.name || translations[l]?.title]).filter(([, v]) => v));
    const refs = [String(raw._id), raw.slug].filter(Boolean);
    if (Object.keys(names).length) await Notification.updateMany({ refId: { $in: refs } }, { $set: { names } });
  } catch { /* notifications are a nicety */ }
}

// ---- background queue: one document at a time, latest save wins ----
const queue = new Map();
let running = false;
async function pump() {
  if (running) return;
  running = true;
  while (queue.size) {
    const [key, job] = queue.entries().next().value;
    queue.delete(key);
    try { await translateDoc(job.Model, job.id, job.opts); } catch (e) { console.warn(`[auto-translate] ${key}: ${e.message}`); status.errors++; status.lastError = e.message; }
    status.done++;
  }
  running = false;
}
function enqueue(Model, id, opts = {}) {
  if (!enabled() || !SPECS[Model.modelName] || !id) return;
  queue.set(`${Model.modelName}:${id}`, { Model, id, opts });
  setImmediate(pump);
}

// Mongoose plugin: queue a translation after every admin save or update
function plugin(schema, opts = {}) {
  const Mixed = require('mongoose').Schema.Types.Mixed;
  if (opts.priest) schema.add({ priestTranslations: { type: Mixed, default: {} }, priestTranslationsAuto: { type: Mixed, default: {} } });
  else schema.add({ translationsAuto: { type: Mixed, default: {} } });
  schema.post('save', function (doc) { if (!opts.priest || doc.role === 'priest') enqueue(doc.constructor, doc._id); });
  schema.post('findOneAndUpdate', function (doc) { if (doc) enqueue(this.model, doc._id); });
}

// Translate everything that is missing (admin button); returns at once, runs in the background
const status = { done: 0, queued: 0, errors: 0, lastError: '', startedAt: null };
async function translateAll({ force = false } = {}) {
  if (!enabled()) return { enabled: false };
  const mongoose = require('mongoose');
  let n = 0;
  for (const name of Object.keys(SPECS)) {
    const Model = mongoose.models[name];
    if (!Model) continue;
    const ids = await Model.find(name === 'User' ? { role: 'priest' } : {}, { _id: 1 }).lean();
    ids.forEach((d) => enqueue(Model, d._id, { force }));
    n += ids.length;
  }
  Object.assign(status, { done: 0, queued: n, errors: 0, lastError: '', startedAt: new Date() });
  return { enabled: true, queued: n };
}
const getStatus = () => ({ enabled: enabled(), provider: provider(), ...status, pending: queue.size });

module.exports = { plugin, enqueue, translateDoc, translateAll, getStatus, scriptLang, SPECS };
