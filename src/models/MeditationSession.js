// A finished meditation session
const mongoose = require('mongoose');
const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    minutes: { type: Number, required: true, min: 1, max: 180 }, // time actually meditated (rounded, at least 1)
    seconds: { type: Number, min: 0, max: 10800 }, // exact time meditated
    plannedMinutes: { type: Number, min: 1, max: 180 }, // duration chosen on the timer
    style: { type: String, default: '' }, // style name when the session was saved
    styleId: { type: mongoose.Schema.Types.ObjectId, ref: 'MeditationStyle' },
    sound: { type: String, default: '' }, // background chant or bhajan, if any
    completed: { type: Boolean, default: true },
  },
  { timestamps: true }
);
module.exports = mongoose.model('MeditationSession', schema);
