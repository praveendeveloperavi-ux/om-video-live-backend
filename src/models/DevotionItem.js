// Devotion content: mantras, shlokas, bhajans, audiobooks, scriptures
const mongoose = require('mongoose');

const TYPES = ['mantra', 'shloka', 'bhajan', 'audiobook', 'scripture'];
const schema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    type: { type: String, enum: TYPES, required: true, index: true },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: '' },
    deity: { type: String, default: 'other', index: true },
    sanskritScript: { type: String, default: '' },
    teluguScript: { type: String, default: '' },
    romanTransliteration: { type: String, default: '' },
    teluguMeaning: { type: String, default: '' },
    englishMeaning: { type: String, default: '' },
    source: { type: String, default: '' },
    context: { type: String, default: '' },
    pronunciation: { type: String, default: '' },
    audio: { type: String, default: '' }, // file in backend/uploads/audio, or a full https URL
    duration: { type: String, default: '' },
    // Audiobooks (shown like a book: cover, author, narrator, chapters)
    author: { type: String, default: '' },
    narrator: { type: String, default: '' },
    category: { type: String, default: '' }, // e.g. Itihasa, Puranas, Gita
    description: { type: String, default: '' },
    cover: { type: String, default: '' }, // optional cover image URL
    language: { type: String, default: '' }, // spoken language, e.g. Telugu
    chapters: { type: [{ _id: false, title: String, start: Number }], default: [] }, // start = seconds into the audio
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    // per-language copies entered by admin: { te: { name, ... }, hi: {...} }
    translations: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);
schema.plugin(require('../services/autoTranslate').plugin); // fills other languages automatically
module.exports = mongoose.model('DevotionItem', schema);
module.exports.TYPES = TYPES;
