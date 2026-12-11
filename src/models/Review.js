const mongoose = require('mongoose');

// A devotee's rating + comment for a priest (one per devotee per priest; saving again updates it)
const reviewSchema = new mongoose.Schema(
  {
    priest: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 600, default: '' },
  },
  { timestamps: true }
);
reviewSchema.index({ priest: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
