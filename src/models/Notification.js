const mongoose = require('mongoose');

// One notice for all devotees: a new temple, pooja, devotion item or priest added by admin.
// The app writes the sentence in the user's language from `type` and `name`.
const TYPES = ['temple', 'pooja', 'devotion', 'priest', 'general'];

const schema = new mongoose.Schema(
  {
    type: { type: String, enum: TYPES, required: true },
    refId: { type: String, default: '' }, // id or slug to open in the app
    name: { type: String, required: true }, // English name
    names: { type: mongoose.Schema.Types.Mixed, default: {} }, // { te: '...', hi: '...' } when known
    detail: { type: String, default: '' }, // e.g. town, deity or devotion type
    count: { type: Number, default: 1 }, // for "12 new temples" after an import
  },
  { timestamps: true }
);
schema.index({ createdAt: -1 });

module.exports = mongoose.model('Notification', schema);
module.exports.TYPES = TYPES;
