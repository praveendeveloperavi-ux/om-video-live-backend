// Keeps the 4 sample priests current on every server start (only if they exist in the database):
//  - their photo is stored in MongoDB (GridFS), so Render serves it even though its disk is wiped on deploy.
//    The file name carries a short hash of the photo, so a changed photo gets a new link and phones
//    do not keep showing a cached old picture.
//  - empty profile fields (education, tradition, services, poojas performed...) are filled in.
//    Anything a priest or admin has already filled in is left as it is.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const User = require('../models/User');
const fileStore = require('../utils/fileStore');
const SAMPLES = require('../data/samplePriests');

const PHOTO_DIR = path.join(__dirname, '..', '..', 'scripts', 'sample-priests');
const TYPES = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };

// Saves scripts/sample-priests/<photo> into GridFS (once per version) and returns its /uploads link
async function storeSamplePhoto(photo) {
  const buf = fs.readFileSync(path.join(PHOTO_DIR, photo));
  const ext = path.extname(photo).toLowerCase();
  const hash = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);
  const name = `sample-${path.basename(photo, ext)}-${hash}${ext}`;
  const key = `priests/${name}`;
  if (!fileStore.isLoaded()) await fileStore.loadIndex();
  if (!fileStore.has(key)) await fileStore.put(key, buf, TYPES[ext] || 'application/octet-stream');
  return `/uploads/priests/${name}`;
}

const empty = (v) => v === undefined || v === null || v === '' || v === 0 || (Array.isArray(v) && v.length === 0);

async function refreshSamplePriests() {
  let changed = 0;
  for (const s of SAMPLES) {
    const u = await User.findOne({ email: s.email, role: 'priest' });
    if (!u) continue;
    let dirty = false;
    // photo: replace only the starter photo, never a photo the priest uploaded themselves
    const own = u.avatar && !/\/uploads\/priests\/sample-/.test(u.avatar);
    if (!own) {
      const link = await storeSamplePhoto(s.photo);
      if (u.avatar !== link) { u.avatar = link; dirty = true; }
    }
    const p = u.priestProfile?.toObject?.() || u.priestProfile || {};
    for (const [k, v] of Object.entries(s.p)) {
      if (k === 'isAvailable') continue;
      if (empty(p[k]) && !empty(v)) { p[k] = v; dirty = true; }
    }
    if (dirty) {
      u.priestProfile = p;
      u.markModified('priestProfile');
      await u.save({ validateModifiedOnly: true });
      changed += 1;
    }
  }
  if (changed) console.log(`[seed] updated ${changed} sample priests (photos / empty details)`);
}

module.exports = { refreshSamplePriests, storeSamplePhoto };
