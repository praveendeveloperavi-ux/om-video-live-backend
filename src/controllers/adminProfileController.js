// The logged-in admin's own profile: view and update name, email, phone and password.
const User = require('../models/User');

async function getProfile(req, res) {
  const u = await User.findById(req.user._id);
  if (!u) return res.status(404).json({ success: false, message: 'Account not found' });
  res.json({ success: true, user: u.toJSON() });
}

async function updateProfile(req, res) {
  const u = await User.findById(req.user._id).select('+password');
  if (!u) return res.status(404).json({ success: false, message: 'Account not found' });
  const { name, email, phone, currentPassword, newPassword } = req.body || {};

  if (name !== undefined) {
    if (!String(name).trim()) return res.status(400).json({ success: false, message: 'Name cannot be empty' });
    u.name = String(name).trim();
  }
  if (email !== undefined) {
    const e = String(email).trim().toLowerCase();
    if (!e) return res.status(400).json({ success: false, message: 'Email cannot be empty' });
    if (!/^\S+@\S+\.\S+$/.test(e)) return res.status(400).json({ success: false, message: 'Please enter a valid email' });
    if (e !== u.email) {
      const taken = await User.findOne({ email: e });
      if (taken && String(taken._id) !== String(u._id)) return res.status(409).json({ success: false, message: 'This email is already used by another account' });
      u.email = e;
    }
  }
  if (phone !== undefined) {
    const p = String(phone).replace(/[^\d+]/g, '');
    if (p && p !== u.phone) {
      const taken = await User.findOne({ phone: p });
      if (taken && String(taken._id) !== String(u._id)) return res.status(409).json({ success: false, message: 'This phone number is already used by another account' });
    }
    u.phone = p || undefined;
  }
  if (newPassword) {
    if (String(newPassword).length < 8) return res.status(400).json({ success: false, message: 'New password must be at least 8 characters' });
    if (!currentPassword || !(await u.matchPassword(currentPassword))) return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    u.password = newPassword;
  }
  await u.save();
  res.json({ success: true, user: u.toJSON(), message: newPassword ? 'Profile and password updated' : 'Profile updated' });
}

module.exports = { getProfile, updateProfile };
