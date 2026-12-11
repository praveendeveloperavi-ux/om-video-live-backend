// Dakshina payments started from the app (UPI via PhonePe). The UPI app does not report back,
// so each record is saved as "initiated" when the user taps Pay.
const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    priest: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true, min: 1, max: 100000 }, // rupees
    upiId: { type: String, required: true },
    note: { type: String, default: '' },
    ref: { type: String, required: true, unique: true }, // transaction reference sent to the UPI app
    app: { type: String, default: 'phonepe' },
    status: { type: String, enum: ['initiated', 'success', 'failed'], default: 'initiated' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
