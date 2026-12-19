// Poojas, vratams, homams and samskaras with items and step-by-step vidhanam
const mongoose = require('mongoose');
const CATEGORIES = ['pooja', 'vratham', 'homam', 'abhishekam', 'samskara', 'shanti'];
const schema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    localName: { type: String, default: '' },
    deity: { type: String, default: '' },
    category: { type: String, enum: CATEGORIES, default: 'pooja', index: true },
    duration: { type: String, default: '' },
    brief: { type: String, default: '' },
    significance: { type: String, default: '' },
    bestTime: { type: String, default: '' },
    items: [{ type: String }],
    steps: [{ title: String, detail: String }],
    notes: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    // per-language copies entered by admin: { te: { name, ... }, hi: {...} }
    translations: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);
schema.plugin(require('../services/autoTranslate').plugin); // fills other languages automatically
module.exports = mongoose.model('Pooja', schema);
module.exports.CATEGORIES = CATEGORIES;
