// A saved japa (chanting) session
const mongoose = require('mongoose');
const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mantra: { type: String, default: '' },
    count: { type: Number, required: true, min: 1, max: 100000 },
    target: { type: Number, default: 108 },
    malas: { type: Number, default: 0 },
    durationSec: { type: Number, default: 0 },
  },
  { timestamps: true }
);
module.exports = mongoose.model('JapaSession', schema);
