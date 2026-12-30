// Admin panel: review and approve priests who registered on the priest portal
const mongoose = require('mongoose');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

const { notify } = require('../services/notify');
const STATUSES = ['pending', 'approved', 'rejected'];

// GET /api/admin/priests?status=pending|approved|rejected  (omit for all)
async function listPriests(req, res) {
  const filter = { role: 'priest' };
  if (STATUSES.includes(req.query.status)) filter['priestProfile.approvalStatus'] = req.query.status;
  const [items, counts] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).limit(500).lean(),
    User.aggregate([{ $match: { role: 'priest' } }, { $group: { _id: '$priestProfile.approvalStatus', n: { $sum: 1 } } }]),
  ]);
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  counts.forEach((c) => { byStatus[c._id || 'pending'] = (byStatus[c._id || 'pending'] || 0) + c.n; });
  res.json({
    success: true,
    counts: { ...byStatus, all: Object.values(byStatus).reduce((a, b) => a + b, 0) },
    items: items.map(({ password, ...u }) => u),
  });
}

// PATCH /api/admin/priests/:id/approval  body: { status: 'approved' | 'rejected' | 'pending', reason? }
async function setApproval(req, res) {
  const { status, reason = '' } = req.body || {};
  if (!STATUSES.includes(status)) throw new ApiError(400, 'Status must be approved, rejected or pending');
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Priest not found');
  const priest = await User.findOne({ _id: req.params.id, role: 'priest' });
  if (!priest) throw new ApiError(404, 'Priest not found');

  const p = priest.priestProfile || {};
  const wasApproved = p.approvalStatus === 'approved';
  p.approvalStatus = status;
  if (status === 'approved') {
    p.approvedAt = new Date();
    p.approvedBy = req.user._id;
    p.rejectionReason = '';
  } else if (status === 'rejected') {
    p.rejectionReason = String(reason).trim().slice(0, 300);
    p.approvedAt = undefined;
  }
  priest.priestProfile = p;
  priest.markModified('priestProfile');
  await priest.save({ validateModifiedOnly: true });
  console.log(`[admin] ${req.user.email} set priest "${priest.name}" to ${status}`);
  if (status === 'approved' && !wasApproved) notify({ type: 'priest', refId: String(priest._id), name: priest.name, detail: p.city || priest.location?.city || '' });
  const { password, ...out } = priest.toObject();
  res.json({ success: true, priest: out });
}

// GET /api/admin/priests/:id  ->  the priest's whole profile, with activity: calls, payments and reviews
async function getPriest(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Priest not found');
  const priest = await User.findOne({ _id: req.params.id, role: 'priest' }).lean();
  if (!priest) throw new ApiError(404, 'Priest not found');
  const { password, ...out } = priest;
  const CallLog = require('../models/CallLog');
  const Payment = require('../models/Payment');
  const Review = require('../models/Review');
  const [calls, payments, reviews] = await Promise.all([
    CallLog.find({ priest: priest._id }).sort({ createdAt: -1 }).limit(500).lean(),
    Payment.find({ priest: priest._id }).sort({ createdAt: -1 }).limit(500).lean(),
    Review.find({ priest: priest._id }).sort({ createdAt: -1 }).limit(50).lean(),
  ]);
  // names of the devotees who called, paid or reviewed (filtered in code: one lookup for all)
  const ids = [...new Set([...calls, ...payments, ...reviews].map((x) => String(x.user)))];
  const users = ids.length ? await User.find({ _id: { $in: ids } }, 'name phone').lean() : [];
  const nameOf = Object.fromEntries(users.map((u) => [String(u._id), u.name || u.phone || 'Devotee']));
  const ok = payments.filter((x) => x.status === 'success');
  const monthAgo = Date.now() - 30 * 24 * 3600 * 1000;
  let approvedByName = '';
  if (priest.priestProfile?.approvedBy) {
    const a = await User.findById(priest.priestProfile.approvedBy, 'name email').lean();
    approvedByName = a ? a.name || a.email : '';
  }
  res.json({
    success: true,
    priest: out,
    approvedByName,
    stats: {
      calls: calls.length,
      callsLast30: calls.filter((c) => new Date(c.createdAt).getTime() > monthAgo).length,
      payments: ok.length,
      amountReceived: ok.reduce((a, x) => a + (x.amount || 0), 0),
      reviews: reviews.length,
      rating: reviews.length ? Math.round((reviews.reduce((a, r) => a + r.rating, 0) / reviews.length) * 10) / 10 : 0,
    },
    recentCalls: calls.slice(0, 10).map((c) => ({ at: c.createdAt, by: nameOf[String(c.user)] || 'Devotee', source: c.source })),
    recentPayments: payments.slice(0, 10).map((x) => ({ at: x.createdAt, by: nameOf[String(x.user)] || 'Devotee', amount: x.amount, status: x.status, note: x.note })),
    reviews: reviews.map((r) => ({ at: r.createdAt, by: nameOf[String(r.user)] || 'Devotee', rating: r.rating, comment: r.comment })),
  });
}

// DELETE /api/admin/priests/:id  ->  removes the priest's account for good: profile, photo, reviews and
// users' saved copies. Call logs and payments are kept as records.
async function removePriest(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Priest not found');
  const priest = await User.findOne({ _id: req.params.id, role: 'priest' });
  if (!priest) throw new ApiError(404, 'Priest not found');
  const photo = String(priest.avatar || '');
  if (photo.includes('/uploads/priests/') && !/\/uploads\/priests\/sample-/.test(photo)) {
    require('../utils/fileStore').remove(`priests/${photo.split('/').pop()}`).catch(() => {});
  }
  await Promise.all([
    require('../models/Review').deleteMany({ priest: priest._id }).catch(() => {}),
    require('../models/SavedItem').deleteMany({ contentType: 'priest', contentId: priest._id }).catch(() => {}),
  ]);
  await User.deleteOne({ _id: priest._id });
  console.log(`[admin] ${req.user.email} deleted priest "${priest.name}"`);
  res.json({ success: true, deleted: priest._id });
}

module.exports = { listPriests, getPriest, setApproval, removePriest };
