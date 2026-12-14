// Meditation styles shown in the app's meditation screen (managed by admin)
const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    key: { type: String, trim: true, index: true }, // starter styles only
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    about: { type: String, default: '', trim: true }, // longer "About this style" text shown in the app
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    translations: { type: mongoose.Schema.Types.Mixed, default: {} }, // { te: { name, description, about }, ... }
  },
  { timestamps: true }
);

module.exports = mongoose.model('MeditationStyle', schema);
