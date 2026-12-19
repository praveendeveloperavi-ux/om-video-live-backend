// Meditation styles shown in the app's meditation screen (managed by admin)
const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    key: { type: String, trim: true, index: true }, // starter styles only
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    about: { type: String, default: '', trim: true }, // longer "About this style" text shown in the app
    // background sounds the app offers for this style, chosen by admin: 'om' (built-in Om chant) or devotion item ids
    sounds: [{ type: String, trim: true }],
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    translations: { type: mongoose.Schema.Types.Mixed, default: {} }, // { te: { name, description, about }, ... }
  },
  { timestamps: true }
);

schema.plugin(require('../services/autoTranslate').plugin); // fills other languages automatically
module.exports = mongoose.model('MeditationStyle', schema);
