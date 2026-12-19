// Meditation songs uploaded by admin; each meditation style lists the ones it offers as background sound
const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    audio: { type: String, default: '' }, // file in uploads/audio (stored in MongoDB), or an https URL
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    translations: { type: mongoose.Schema.Types.Mixed, default: {} }, // { te: { title }, ... }
  },
  { timestamps: true }
);

schema.plugin(require('../services/autoTranslate').plugin); // title in every language automatically
module.exports = mongoose.model('MeditationSound', schema);
