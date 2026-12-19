// Short devotional videos (reels) shown in the app's Videos section
const mongoose = require('mongoose');
const schema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    deity: { type: String, default: 'other' },
    video: { type: String, default: '' }, // file in backend/uploads/videos, or https URL
    thumb: { type: String, default: '' }, // cover image file in backend/uploads/videos, or https URL
    duration: { type: String, default: '' }, // m:ss
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    translations: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);
schema.plugin(require('../services/autoTranslate').plugin); // fills other languages automatically
module.exports = mongoose.model('Video', schema);
