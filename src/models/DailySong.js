// The song offered in the app's daily popup, one per weekday (0 = Sunday … 6 = Saturday). Set by admin.
const mongoose = require('mongoose');
const schema = new mongoose.Schema(
  {
    weekday: { type: Number, required: true, min: 0, max: 6, unique: true },
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'DevotionItem', default: null },
  },
  { timestamps: true }
);
module.exports = mongoose.model('DailySong', schema);
