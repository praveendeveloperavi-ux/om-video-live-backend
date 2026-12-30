// Pooja categories (Poojas, Vratams, Nomulu, ...) are managed by the admin; the app shows only these.
const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true, lowercase: true }, // stored on each pooja
    name: { type: String, required: true, trim: true },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    translations: { type: mongoose.Schema.Types.Mixed, default: {} }, // { te: { name }, ... }
  },
  { timestamps: true }
);

schema.plugin(require('../services/autoTranslate').plugin); // name in every language automatically
module.exports = mongoose.model('PoojaCategory', schema);
