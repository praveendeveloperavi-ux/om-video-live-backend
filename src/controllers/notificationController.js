// The user's notification list and unread count
const Notification = require('../models/Notification');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

// unread = newer than the last time the user opened the list (or than their sign-up)
const since = (u) => u.notificationsSeenAt || u.createdAt || new Date(0);

async function list(req, res) {
  const limit = Math.min(Number(req.query.limit) || 50, 100);
  const after = since(req.user);
  const shown = req.user.notificationsClearedAt ? { createdAt: { $gt: req.user.notificationsClearedAt } } : {};
  const [items, unread] = await Promise.all([
    Notification.find(shown).sort({ createdAt: -1 }).limit(limit).lean(),
    Notification.countDocuments({ createdAt: { $gt: after } }),
  ]);
  res.json({ success: true, unread, items: items.map((n) => ({ ...n, unread: n.createdAt > after })) });
}

async function unreadCount(req, res) {
  res.json({ success: true, unread: await Notification.countDocuments({ createdAt: { $gt: since(req.user) } }) });
}

async function markSeen(req, res) {
  await User.updateOne({ _id: req.user._id }, { $set: { notificationsSeenAt: new Date() } });
  res.json({ success: true });
}

// POST /api/notifications/clear — hide everything up to now for this user
async function clearAll(req, res) {
  const now = new Date();
  await User.updateOne({ _id: req.user._id }, { $set: { notificationsClearedAt: now, notificationsSeenAt: now } });
  res.json({ success: true });
}

// POST /api/notifications/push-token  body: { token }  — saved when the user allows notifications
async function savePushToken(req, res) {
  const token = String(req.body?.token || '').trim();
  if (!/^Expo(nent)?PushToken\[.+\]$/.test(token)) throw new ApiError(400, 'Invalid push token');
  await User.updateOne({ _id: req.user._id }, { $addToSet: { pushTokens: token } });
  await User.updateOne({ _id: req.user._id, 'pushTokens.5': { $exists: true } }, { $pop: { pushTokens: -1 } }); // keep the last few devices
  res.json({ success: true });
}

async function removePushToken(req, res) {
  const token = String(req.body?.token || '').trim();
  await User.updateOne({ _id: req.user._id }, { $pull: { pushTokens: token } });
  res.json({ success: true });
}

module.exports = { list, unreadCount, markSeen, clearAll, savePushToken, removePushToken };
