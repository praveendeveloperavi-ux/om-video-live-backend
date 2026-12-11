// Priest portal: devotee requests (Call / WhatsApp taps in the app) and dakshina payments for the logged-in priest
const mongoose = require('mongoose');
const CallLog = require('../models/CallLog');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');

const page = (q) => Math.max(parseInt(q.page, 10) || 1, 1);
const LIMIT = 30;
const person = (u) => (u ? { name: u.name || 'Devotee', phone: u.phone || '', city: u.location?.city || '' } : { name: 'Devotee', phone: '', city: '' });

// GET /api/priest/me/bookings?page=
async function myBookings(req, res) {
  const p = page(req.query);
  const filter = { priest: req.user._id };
  const since = new Date(Date.now() - 30 * 864e5);
  const [rows, total, last30, devotees] = await Promise.all([
    CallLog.find(filter).sort({ createdAt: -1 }).skip((p - 1) * LIMIT).limit(LIMIT).populate('user', 'name phone location').lean(),
    CallLog.countDocuments(filter),
    CallLog.countDocuments({ ...filter, createdAt: { $gte: since } }),
    CallLog.distinct('user', filter),
  ]);
  res.json({
    success: true,
    items: rows.map((r) => ({ _id: r._id, type: r.source === 'whatsapp' ? 'whatsapp' : 'call', devotee: person(r.user), createdAt: r.createdAt })),
    total, page: p, pages: Math.ceil(total / LIMIT),
    stats: { total, last30, devotees: devotees.length },
  });
}

// GET /api/priest/me/payments?page=
async function myPayments(req, res) {
  const p = page(req.query);
  const filter = { priest: req.user._id };
  const [rows, total, sums] = await Promise.all([
    Payment.find(filter).sort({ createdAt: -1 }).skip((p - 1) * LIMIT).limit(LIMIT).populate('user', 'name phone location').lean(),
    Payment.countDocuments(filter),
    Payment.aggregate([{ $match: { priest: new mongoose.Types.ObjectId(String(req.user._id)) } }, { $group: { _id: '$status', amount: { $sum: '$amount' }, n: { $sum: 1 } } }]),
  ]);
  const by = (s) => sums.find((x) => x._id === s) || { amount: 0, n: 0 };
  res.json({
    success: true,
    items: rows.map((r) => ({ _id: r._id, amount: r.amount, status: r.status, ref: r.ref, upiId: r.upiId, devotee: person(r.user), createdAt: r.createdAt })),
    total, page: p, pages: Math.ceil(total / LIMIT),
    stats: { received: by('success').amount, receivedCount: by('success').n, pending: by('initiated').amount, pendingCount: by('initiated').n },
    upiId: req.user.priestProfile?.upiId || '',
  });
}

// PATCH /api/priest/me/payments/:id  body: { status: 'success' | 'failed' }
// The UPI app does not tell us the result, so the priest confirms it after checking their bank / UPI app.
async function confirmPayment(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Payment not found');
  const status = req.body?.status;
  if (!['success', 'failed'].includes(status)) throw new ApiError(400, 'Status must be success or failed');
  const pay = await Payment.findOne({ _id: req.params.id, priest: req.user._id });
  if (!pay) throw new ApiError(404, 'Payment not found');
  pay.status = status;
  await pay.save();
  res.json({ success: true, payment: { _id: pay._id, status: pay.status } });
}

module.exports = { myBookings, myPayments, confirmPayment };
