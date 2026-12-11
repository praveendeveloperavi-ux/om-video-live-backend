const mongoose = require('mongoose');

// App languages shown on the language screens. Add or disable languages here (in MongoDB).
const languageSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true }, // 'en', 'hi', ...
    native: { type: String, required: true }, // 'हिन्दी'
    english: { type: String, required: true }, // 'Hindi'
    glyph: { type: String, default: 'A' }, // first letter shown in the circle
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Language', languageSchema);
