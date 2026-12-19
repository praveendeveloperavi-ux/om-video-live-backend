// People who give pravachanalu (spiritual discourses). Managed by admin.
const mongoose = require('mongoose');
const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    title: { type: String, default: '', trim: true }, // e.g. "Pravachana Kartha", "Vedic scholar"
    bio: { type: String, default: '', trim: true },
    photo: { type: String, default: '' },
    key: { type: String, trim: true, index: true }, // starter profiles only
    spotifyUrl: { type: String, default: '' }, // the speaker's page on Spotify (opens in Spotify)
    youtubeUrl: { type: String, default: '' }, // the speaker's YouTube channel // uploaded file in /uploads/speakers, or https URL
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    translations: { type: mongoose.Schema.Types.Mixed, default: {} }, // { te: { name, title, bio }, ... }
  },
  { timestamps: true }
);
schema.plugin(require('../services/autoTranslate').plugin); // fills other languages automatically
module.exports = mongoose.model('Speaker', schema);
