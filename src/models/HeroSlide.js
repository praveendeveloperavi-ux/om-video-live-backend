// Slides of the app's home-screen banner (managed by admin)
const mongoose = require('mongoose');

// where a slide's button goes in the app
const TARGETS = ['temples', 'poojas', 'audiobooks', 'priests', 'panchangam', 'festivals', 'devotion', 'videos', 'japa', 'meditation', 'link'];
// pictures built into the app, used when no image is uploaded
const BUILTIN = ['temple', 'pooja', 'books', 'priest', 'kashi', 'tirumala', 'meenakshi', 'srisailam'];

const schema = new mongoose.Schema(
  {
    key: { type: String, trim: true, index: true }, // starter slides only
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: '', trim: true },
    buttonText: { type: String, default: '', trim: true },
    target: { type: String, enum: TARGETS, default: 'temples' },
    link: { type: String, default: '' }, // https address when target is "link"
    image: { type: String, default: '' }, // uploaded file in /uploads/slides, or https URL
    builtin: { type: String, enum: BUILTIN, default: 'temple' },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    translations: { type: mongoose.Schema.Types.Mixed, default: {} }, // { te: { title, subtitle, buttonText }, ... }
  },
  { timestamps: true }
);

schema.plugin(require('../services/autoTranslate').plugin); // fills other languages automatically
module.exports = mongoose.model('HeroSlide', schema);
module.exports.TARGETS = TARGETS;
module.exports.BUILTIN = BUILTIN;
