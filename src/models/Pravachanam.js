// One pravachanam (discourse) audio clip, by a speaker. Managed by admin.
const mongoose = require('mongoose');
const TOPICS = ['ramayanam', 'mahabharatam', 'bhagavatam', 'gita', 'puranas', 'upanishads', 'bhakti', 'festivals', 'dharma', 'other'];
const schema = new mongoose.Schema(
  {
    speaker: { type: mongoose.Schema.Types.ObjectId, ref: 'Speaker', required: true, index: true },
    key: { type: String, trim: true, index: true }, // starter clips only
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    topic: { type: String, enum: TOPICS, default: 'other' },
    audio: { type: String, default: '' }, // uploaded file in /uploads/audio, or https URL to an audio file
    externalUrl: { type: String, default: '' }, // or a Spotify / YouTube link: opens in that app instead of playing here
    duration: { type: String, default: '' }, // "mm:ss" or "h:mm:ss"
    plays: { type: Number, default: 0 },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    translations: { type: mongoose.Schema.Types.Mixed, default: {} }, // { te: { title, description }, ... }
  },
  { timestamps: true }
);
schema.plugin(require('../services/autoTranslate').plugin); // fills other languages automatically
module.exports = mongoose.model('Pravachanam', schema);
module.exports.TOPICS = TOPICS;
