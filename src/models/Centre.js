// Ashrams & spiritual centres, and annadanam & social service places. Managed by admin.
const mongoose = require('mongoose');
const CATEGORIES = ['ashram', 'annadanam'];
const schema = new mongoose.Schema(
  {
    key: { type: String, trim: true, index: true }, // starter entries only
    category: { type: String, enum: CATEGORIES, required: true, index: true },
    name: { type: String, required: true, trim: true },
    kind: { type: String, default: '', trim: true }, // e.g. "Ashram", "Meditation centre", "Free meals", "Gaushala"
    description: { type: String, default: '', trim: true },
    services: { type: String, default: '', trim: true }, // what is offered / how to help, one per line
    timings: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    state: { type: String, default: '', trim: true },
    lat: { type: Number },
    lng: { type: Number },
    phone: { type: String, default: '', trim: true },
    website: { type: String, default: '', trim: true },
    photo: { type: String, default: '' }, // uploaded file in /uploads/centres, or https URL
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    translations: { type: mongoose.Schema.Types.Mixed, default: {} }, // { te: { name, kind, description, services, timings, address, city }, ... }
  },
  { timestamps: true }
);
schema.plugin(require('../services/autoTranslate').plugin); // fills other languages automatically
module.exports = mongoose.model('Centre', schema);
module.exports.CATEGORIES = CATEGORIES;
