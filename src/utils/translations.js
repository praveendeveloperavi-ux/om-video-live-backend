// Per-language copies of content entered by admin (temples, poojas, devotion items).
// Stored as translations: { te: { name, brief, ... }, hi: {...} }. The app sends its language in
// the x-lang header and gets each text in that language, or in English where none is entered.
const LANGS = ['te', 'hi', 'ta', 'kn', 'ml', 'mr', 'bn', 'gu'];

const langOf = (req) => {
  const l = String(req.headers['x-lang'] || '').slice(0, 2).toLowerCase();
  return LANGS.includes(l) ? l : 'en';
};

const filled = (v) => v != null && v !== '' && !(Array.isArray(v) && !v.length);

function localize(doc, lang) {
  if (!doc || typeof doc !== 'object') return doc;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const { translations, translationsAuto, ...rest } = plain;
  const tr = lang !== 'en' ? translations?.[lang] : null;
  if (!tr) return rest;
  const out = { ...rest };
  for (const [k, v] of Object.entries(tr)) if (filled(v)) out[k] = v;
  return out;
}

// Public routes: translate every content object in the response
function localizeResponse(req, res, next) {
  const lang = langOf(req);
  const json = res.json.bind(res);
  res.json = (body) => {
    if (body && typeof body === 'object') {
      for (const k of ['items', 'related', 'nearby', 'categories']) if (Array.isArray(body[k])) body[k] = body[k].map((x) => localize(x, lang));
      for (const k of ['item', 'pooja', 'temple']) if (body[k] && typeof body[k] === 'object') body[k] = localize(body[k], lang);
    }
    return json(body);
  };
  next();
}

// Admin input: keep only known text fields, per language. spec = { field: maxLength } ; lists = ['items'] ; steps = true for pooja steps
function cleanTranslations(input, spec, { lists = [], steps = false } = {}) {
  if (!input || typeof input !== 'object') return undefined;
  const out = {};
  for (const lang of LANGS) {
    const src = input[lang];
    if (!src || typeof src !== 'object') continue;
    const t = {};
    for (const [k, max] of Object.entries(spec)) if (typeof src[k] === 'string' && src[k].trim()) t[k] = src[k].trim().slice(0, max);
    for (const k of lists) {
      const arr = Array.isArray(src[k]) ? src[k] : typeof src[k] === 'string' ? src[k].split('\n') : [];
      const clean = arr.map((x) => String(x).trim().slice(0, 200)).filter(Boolean).slice(0, 100);
      if (clean.length) t[k] = clean;
    }
    if (steps && Array.isArray(src.steps)) {
      const clean = src.steps.map((s) => ({ title: String(s?.title || '').trim().slice(0, 160), detail: String(s?.detail || '').trim().slice(0, 2000) })).filter((s) => s.title).slice(0, 80);
      if (clean.length) t.steps = clean;
    }
    if (Object.keys(t).length) out[lang] = t;
  }
  return out;
}

module.exports = { LANGS, langOf, localize, localizeResponse, cleanTranslations };
