const mongoose = require('mongoose');

// Every "Call Now" tap: who called which priest, and when
const callLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    priest: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    source: { type: String, default: 'app' }, // 'list' or 'profile'
  },
  { timestamps: true }
);

module.exports = mongoose.model('CallLog', callLogSchema);
