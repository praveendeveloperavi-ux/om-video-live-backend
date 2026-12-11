const crypto = require('crypto');
const User = require('../models/User');
const Country = require('../models/Country');
const Otp = require('../models/Otp');
const ApiError = require('../utils/ApiError');
const { signToken } = require('../utils/token');
const { sendOtpSms } = require('../utils/sms');

const OTP_TTL_MS = 5 * 60 * 1000; // valid for 5 minutes
const RESEND_AFTER_S = 30; // wait before resending
const MAX_ATTEMPTS = 5;

const hash = (code) => crypto.createHash('sha256').update(String(code)).digest('hex');

// Checks the number against the country's rule stored in the `countries` collection
async function normalise(countryCode = '+91', phone = '') {
  const cc = '+' + String(countryCode).replace(/\D/g, '');
  const digits = String(phone).replace(/\D/g, '');
  const country = await Country.findOne({ dialCode: cc, isActive: true }).sort({ order: 1 }).lean();
  if (!country) throw new ApiError(400, 'This country is not supported');
  if (digits.length !== country.phoneLength || (country.iso === 'IN' && !/^[6-9]/.test(digits))) {
    throw new ApiError(400, `Enter a valid ${country.phoneLength}-digit mobile number`);
  }
  return { cc, full: cc + digits };
}

// Finds a user by phone number in any common stored format
async function findExistingUser(cc, full) {
  const local = full.slice(cc.length);
  const ccDigits = cc.replace('+', '');
  const variants = [full, ccDigits + local, local, '0' + local, `${cc} ${local}`, `${cc}-${local}`];
  const numeric = [Number(local), Number(ccDigits + local)];
  const fields = ['phone', 'mobile', 'mobileNumber', 'phoneNumber', 'mobile_number', 'phone_number', 'contactNumber'];
  const or = fields.map((f) => ({ [f]: { $in: [...variants, ...numeric] } }));
  // Raw collection query: Mongoose would silently drop fields that are not in our schema
  const raw = await User.collection.findOne({ $or: or }, { projection: { _id: 1 } });
  return raw ? User.findById(raw._id) : null;
}

// POST /api/auth/otp/send   body: { countryCode: '+91', phone: '9876541233' }
async function sendOtp(req, res) {
  const { full } = await normalise(req.body.countryCode, req.body.phone);
  const devMode = process.env.OTP_DEV_MODE === 'true';

  const existing = await Otp.findOne({ phone: full });
  if (existing) {
    const waited = (Date.now() - existing.lastSentAt.getTime()) / 1000;
    if (waited < RESEND_AFTER_S) {
      throw new ApiError(429, `Please wait ${Math.ceil(RESEND_AFTER_S - waited)}s before requesting a new OTP`);
    }
  }

  const code = devMode ? process.env.OTP_DEV_CODE || '123456' : String(crypto.randomInt(100000, 1000000));
  await Otp.findOneAndUpdate(
    { phone: full },
    { codeHash: hash(code), attempts: 0, lastSentAt: new Date(), expiresAt: new Date(Date.now() + OTP_TTL_MS) },
    { upsert: true }
  );
  await sendOtpSms(full, code);

  res.json({
    success: true,
    message: 'OTP sent',
    resendAfter: RESEND_AFTER_S,
    ...(devMode && { devOtp: code }), // only shown in development
  });
}

// POST /api/auth/otp/verify   body: { countryCode, phone, otp }
// Logs the user in, creating the account the first time.
async function verifyOtp(req, res) {
  const { cc, full } = await normalise(req.body.countryCode, req.body.phone);
  const otp = String(req.body.otp || '').trim();
  if (!/^\d{6}$/.test(otp)) throw new ApiError(400, 'Enter the 6-digit OTP');

  const record = await Otp.findOne({ phone: full });
  if (!record || record.expiresAt < new Date()) throw new ApiError(400, 'OTP expired. Please request a new one');
  if (record.attempts >= MAX_ATTEMPTS) {
    await record.deleteOne();
    throw new ApiError(429, 'Too many wrong attempts. Please request a new OTP');
  }
  if (record.codeHash !== hash(otp)) {
    record.attempts += 1;
    await record.save();
    throw new ApiError(400, `Incorrect OTP. ${MAX_ATTEMPTS - record.attempts} attempts left`);
  }
  await record.deleteOne();

  // Is this number already in the users list? (old records may store it without +91, as a number,
  // or in another field such as "mobile")
  let user = await findExistingUser(cc, full);
  const isNewUser = !user;

  if (isNewUser) {
    // Brand-new number -> create the account; the app shows the setup screens
    user = await User.create({
      phone: full, countryCode: cc, phoneVerified: true, role: 'user', profileCompleted: false, onboardingRequired: true,
    });
  } else {
    if (user.isActive === false) throw new ApiError(403, 'Your account is disabled. Contact support.');
    if (!user.phone) user.phone = full;
    user.phoneVerified = true;
    // Existing user -> never ask for setup again (unless they started sign-up here and did not finish)
    if (user.onboardingRequired !== true) user.profileCompleted = true;
  }
  user.lastLoginAt = new Date();
  // Only validate what we changed, so old records with different field formats still save
  await user.save({ validateModifiedOnly: true });
  console.log(`[auth] ${isNewUser ? 'NEW user created' : 'existing user login'}: ${full} (id ${user._id})${user.profileCompleted ? '' : ' (setup pending)'}`);

  res.json({ success: true, token: signToken(user), user, isNewUser });
}

module.exports = { sendOtp, verifyOtp };
