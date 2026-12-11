// Tell devotees about new content: saves an in-app notice and sends a phone push
// (through Expo's push service) to users who turned notifications on.
const Notification = require('../models/Notification');
const User = require('../models/User');

const PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const TITLES = {
  temple: (n) => ['New temple added', `${n.name}${n.detail ? `, ${n.detail}` : ''} is now on Om Video.`],
  pooja: (n) => ['New pooja guide', `${n.name}: items and step-by-step vidhanam.`],
  devotion: (n) => ['New in Devotion', `${n.name} is ready to listen.`],
  priest: (n) => ['New priest available', `${n.name}${n.detail ? ` from ${n.detail}` : ''} has joined Om Video.`],
  general: (n) => ['Om Video', n.name],
};

async function sendPush(n) {
  const users = await User.find({ role: 'user', isActive: true, notificationsEnabled: true, 'pushTokens.0': { $exists: true } }, 'pushTokens').lean();
  const tokens = [...new Set(users.flatMap((u) => u.pushTokens || []))].filter((t) => /^Expo(nent)?PushToken\[/.test(t));
  if (!tokens.length) return;
  const [title, body] = (TITLES[n.type] || TITLES.general)(n);
  const data = { type: n.type, refId: n.refId, detail: n.detail, notificationId: String(n._id) };
  const bad = [];
  for (let i = 0; i < tokens.length; i += 100) {
    const batch = tokens.slice(i, i + 100);
    try {
      const res = await fetch(PUSH_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json', ...(process.env.EXPO_ACCESS_TOKEN && { authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` }) },
        body: JSON.stringify(batch.map((to) => ({ to, title, body, data, sound: 'default', channelId: 'default' }))),
      });
      const out = await res.json().catch(() => ({}));
      (out.data || []).forEach((r, j) => { if (r.details?.error === 'DeviceNotRegistered') bad.push(batch[j]); });
    } catch (e) {
      console.error('[push] failed:', e.message);
    }
  }
  if (bad.length) await User.updateMany({ pushTokens: { $in: bad } }, { $pull: { pushTokens: { $in: bad } } });
}

// Never blocks or breaks the admin action that triggered it
function notify(fields) {
  Notification.create(fields)
    .then((n) => sendPush(n))
    .catch((e) => console.error('[notify] failed:', e.message));
}

module.exports = { notify };
