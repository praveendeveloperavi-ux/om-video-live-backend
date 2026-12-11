const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { signToken } = require('../utils/token');

function sendAuth(res, user, status = 200) {
  res.status(status).json({ success: true, token: signToken(user), user });
}

// POST /api/auth/register   (mobile app users and priests sign up here)
async function register(req, res) {
  const { name, email, phone, password, role } = req.body;
  if (!name || !password || (!email && !phone)) {
    throw new ApiError(400, 'Name, password and email or phone are required');
  }
  // Nobody can make themselves admin through the public API
  const safeRole = role === 'priest' ? 'priest' : 'user';
  const user = await User.create({
    name,
    email,
    phone,
    password,
    role: safeRole,
    priestProfile: safeRole === 'priest' ? { approvalStatus: 'pending', submittedAt: new Date(), city: req.body.city || '' } : undefined,
  });
  sendAuth(res, user, 201);
}

// POST /api/auth/login   body: { identifier (email or phone), password, app?: 'admin' | 'priest' | 'mobile' }
async function login(req, res) {
  const { identifier, password, app } = req.body;
  if (!identifier || !password) throw new ApiError(400, 'Email/phone and password are required');

  const id = String(identifier).trim().toLowerCase();
  const user = await User.findOne({ $or: [{ email: id }, { phone: id }] }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new ApiError(401, 'Incorrect email/phone or password');
  if (!user.isActive) throw new ApiError(403, 'Your account is disabled. Contact support.');

  // Each web portal only lets its own role in
  if (app === 'admin' && user.role !== 'admin') throw new ApiError(403, 'This portal is for administrators only');
  if (app === 'priest' && user.role !== 'priest') throw new ApiError(403, 'This portal is for priests only');

  user.lastLoginAt = new Date();
  await user.save();
  sendAuth(res, user);
}

// GET /api/auth/me
async function me(req, res) {
  res.json({ success: true, user: req.user });
}

module.exports = { register, login, me };
