const mongoose = require('mongoose');

// Content a user downloaded for offline viewing. Counted on the Profile screen.
const downloadSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    contentType: { type: String, required: true },
    contentId: { type: mongoose.Schema.Types.ObjectId, required: true },
  },
  { timestamps: true }
);
downloadSchema.index({ user: 1, contentType: 1, contentId: 1 }, { unique: true });

module.exports = mongoose.model('Download', downloadSchema);
