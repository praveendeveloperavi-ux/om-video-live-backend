// Temples shown in the app's Explore section. Added by the seed script and by admins on the admin web.
const mongoose = require('mongoose');

const DEITY_GROUPS = ['vishnu', 'shiva', 'devi', 'ganesha', 'murugan', 'hanuman', 'ayyappa', 'surya', 'brahma', 'saint', 'jain', 'other'];
const COLLECTIONS = ['jyotirlinga', 'char-dham', 'chota-char-dham', 'shakti-peetha', 'divya-desam', 'pancha-bhoota', 'arupadai-veedu', 'ashtavinayak', 'pancharama'];

const templeSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    localName: { type: String, trim: true, default: '' }, // name in the state's language
    deity: { type: String, trim: true, default: '' },
    deityGroup: { type: String, enum: DEITY_GROUPS, default: 'other', index: true },
    town: { type: String, trim: true, default: '' },
    district: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, required: true, index: true },
    geo: { lat: { type: Number, min: -90, max: 90 }, lng: { type: Number, min: -180, max: 180 } },
    phone: { type: String, trim: true, default: '' },
    website: { type: String, trim: true, default: '' },
    videoUrl: { type: String, trim: true, default: '' }, // YouTube link or a direct video file link, shown on the temple page
    about: { type: String, default: '' },
    history: { type: String, default: '' },
    timings: { type: String, default: '' },
    festivals: { type: String, default: '' },
    offerings: { type: String, default: '' }, // pooja offerings & prasadam
    visitGuide: { type: String, default: '' }, // sevas, dress code, how to reach
    collections: [{ type: String, enum: COLLECTIONS }],
    images: [{ type: String }], // /uploads/temples/... (first one is the cover)
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    saveCount: { type: Number, default: 0 }, // how many users saved it
    isActive: { type: Boolean, default: true, index: true },
    // per-language copies entered by admin: { te: { name, ... }, hi: {...} }
    translations: { type: mongoose.Schema.Types.Mixed, default: {} },
    source: { type: String, enum: ['seed', 'admin', 'import'], default: 'admin' },
  },
  { timestamps: true }
);
templeSchema.index({ name: 'text', localName: 'text', deity: 'text', town: 'text', district: 'text', state: 'text' });

templeSchema.plugin(require('../services/autoTranslate').plugin); // fills other languages automatically
module.exports = mongoose.model('Temple', templeSchema);
module.exports.DEITY_GROUPS = DEITY_GROUPS;
module.exports.COLLECTIONS = COLLECTIONS;
