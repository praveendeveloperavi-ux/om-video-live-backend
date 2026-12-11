const mongoose = require('mongoose');

// Content a user saved (bookmarked). Counted on the Profile screen.
const savedItemSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    contentType: { type: String, required: true }, // 'video', 'temple', 'puja', ...
    contentId: { type: mongoose.Schema.Types.ObjectId, required: true },
  },
  { timestamps: true }
);
savedItemSchema.index({ user: 1, contentType: 1, contentId: 1 }, { unique: true });

module.exports = mongoose.model('SavedItem', savedItemSchema);
