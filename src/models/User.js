const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ROLES = ['user', 'priest', 'admin'];
const GENDERS = ['male', 'female', 'other'];

const locationSchema = new mongoose.Schema(
  {
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: 'India' },
    lat: { type: Number },
    lng: { type: Number },
  },
  { _id: false }
);

const priestProfileSchema = new mongoose.Schema(
  {
    bio: { type: String, default: '' }, // "About the Priest"
    languages: [{ type: String }], // e.g. Telugu, Sanskrit, Hindi
    services: [{ type: String }], // pooja services, e.g. Ganapathi Pooja
    specializations: [{ type: String }],
    experienceYears: { type: Number, default: 0 },
    education: { type: String, default: '' }, // e.g. Veda Pandit, Agama Shastra
    tradition: { type: String, default: '' }, // e.g. Smartha Tradition
    poojasPerformed: { type: Number, default: 0 },
    devoteesServed: { type: Number, default: 0 },
    // Weekdays the priest is usually available: 0 = Sunday ... 6 = Saturday
    weeklyDays: { type: [Number], default: [0, 1, 2, 3, 4, 5, 6] },
    city: { type: String, default: '' },
    // Where the priest works from (set on the priest portal), used by "Nearby"
    geo: { lat: { type: Number, min: -90, max: 90 }, lng: { type: Number, min: -180, max: 180 } },
    // UPI ID for dakshina payments, e.g. name@ybl. Never sent in lists; only returned when a user starts a payment.
    upiId: { type: String, trim: true, default: '' },
    isAvailable: { type: Boolean, default: true }, // "Available" filter
    // Calculated from the `reviews` collection whenever a review is saved
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    // Number used by "Call Now". Never sent in lists; only returned (and logged) when a user taps Call Now.
    contactPhone: { type: String, default: '' },
    isSample: { type: Boolean }, // sample data added by `npm run seed:priests`
    // Admin approves priests before they are listed (approved = verified badge)
    approvalStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    approvedAt: { type: Date },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejectionReason: { type: String, default: '' },
    submittedAt: { type: Date }, // when the priest registered
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: '' },
    age: { type: Number, min: 1, max: 120 },
    gender: { type: String, enum: GENDERS },
    location: { type: locationSchema, default: undefined },
    // Latest GPS position from the app (sent while "Nearby" is on)
    lastLocation: { lat: Number, lng: Number, accuracy: Number, updatedAt: Date },
    email: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
    // Full number incl. country code, e.g. "+919876541233"
    phone: { type: String, trim: true, unique: true, sparse: true },
    countryCode: { type: String, default: '+91' },
    phoneVerified: { type: Boolean, default: false },
    // Mobile devotees log in with OTP only; admins and priests use a password
    password: {
      type: String,
      minlength: 6,
      select: false,
      required: function passwordRequired() { return this.role !== 'user'; },
    },
    role: { type: String, enum: ROLES, default: 'user' },
    avatar: { type: String, default: '' }, // image URL, or a small data:image (profile photo from the app)
    // Family members the user does poojas for (shown in Profile > Family Members)
    family: {
      type: [new mongoose.Schema({
        name: { type: String, trim: true, required: true },
        relation: { type: String, trim: true, default: '' },
        dob: { type: String, default: '' }, // YYYY-MM-DD
        gotra: { type: String, trim: true, default: '' },
        nakshatra: { type: String, trim: true, default: '' },
        rashi: { type: String, trim: true, default: '' },
      })],
      default: [],
    },
    // Language code from the `languages` collection (checked when saving)
    language: { type: String, default: 'en' },
    // Mobile users fill name, age, gender, location and language after their first OTP login
    profileCompleted: { type: Boolean, default: false },
    // true only for accounts created by the mobile OTP sign-up that have not finished setup.
    // Users who already existed in the database never get it, so they skip setup.
    onboardingRequired: { type: Boolean },
    notificationsEnabled: { type: Boolean, default: true },
    notificationsSeenAt: { type: Date },
    notificationsClearedAt: { type: Date }, // notices older than this are hidden for this user
    pushTokens: { type: [String], default: [], select: false },
    isActive: { type: Boolean, default: true },
    priestProfile: { type: priestProfileSchema, default: undefined },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword() {
  if (!this.password || !this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.hasCompleteProfile = function hasCompleteProfile() {
  return Boolean(this.name && this.age && this.gender && this.location?.city && this.language);
};

userSchema.methods.matchPassword = function matchPassword(plain) {
  if (!this.password) return false;
  return bcrypt.compare(plain, this.password);
};

userSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.__v;
  return obj;
};

userSchema.plugin(require('../services/autoTranslate').plugin, { priest: true }); // priest profile in every language
module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;
module.exports.GENDERS = GENDERS;
