const mongoose = require('mongoose');

// Countries for the phone number picker (dial code + number length rule)
const countrySchema = new mongoose.Schema(
  {
    iso: { type: String, required: true, unique: true, uppercase: true, trim: true }, // 'IN'
    name: { type: String, required: true },
    dialCode: { type: String, required: true }, // '+91'
    phoneLength: { type: Number, required: true }, // digits after the dial code
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Country', countrySchema);
