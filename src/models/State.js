const mongoose = require('mongoose');

// States / regions per country (shown in the onboarding location step)
const stateSchema = new mongoose.Schema(
  {
    countryIso: { type: String, required: true, uppercase: true, index: true },
    name: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
stateSchema.index({ countryIso: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('State', stateSchema);
