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

module.exports = { listPriests, setApproval };
