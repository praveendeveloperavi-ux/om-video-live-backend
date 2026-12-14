const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

// Requires a valid "Authorization: Bearer <token>" header
async function protect(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new ApiError(401, 'Not logged in');

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id);
    if (!user || !user.isActive) throw new ApiError(401, 'Account not found or disabled');

    req.user = user;
    next();
  } catch (err) {
    next(err.status ? err : new ApiError(401, 'Invalid or expired token'));
  }
}

// Read-only content (temples, poojas, devotion, videos, priests) for the app and the website.
// With a token: same as protect (an invalid or expired token is still refused).
// Without a token: a visitor, treated as a guest with nothing saved.
const mongoose = require('mongoose');
const GUEST_ID = new mongoose.Types.ObjectId('000000000000000000000000');
function optionalAuth(req, res, next) {
  if ((req.headers.authorization || '').startsWith('Bearer ')) return protect(req, res, next);
  req.user = { _id: GUEST_ID, guest: true, location: {} };
  next();
}

// Usage: authorize('admin') or authorize('priest', 'admin')
const authorize = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user.role)) return next(new ApiError(403, 'You do not have access to this'));
  next();
};

module.exports = { protect, optionalAuth, authorize };
