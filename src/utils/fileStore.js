// Uploaded files (priest photos, temple photos, devotion audio) are stored inside MongoDB (GridFS),
// so they survive server restarts and redeploys. Hosts like Render wipe the server's disk on every deploy.
// Files keep their usual links: /uploads/<folder>/<name>. Files that are still on the disk (older uploads,
// bundled audio) are served from there first.
const mongoose = require('mongoose');

const BUCKET = 'uploads';
const known = new Set(); // "folder/name" of every stored file, for quick "does this exist?" checks
let loaded = false;

const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: BUCKET });
const ready = () => mongoose.connection.readyState === 1;

async function loadIndex() {
  if (!ready()) return;
  const files = await mongoose.connection.db.collection(`${BUCKET}.files`).find({}, { projection: { filename: 1 } }).toArray();
  known.clear();
  files.forEach((f) => known.add(f.filename));
  loaded = true;
}
mongoose.connection.on('connected', () => { loadIndex().catch((e) => console.error('[files] index', e.message)); });

const has = (key) => known.has(key);

async function remove(key) {
  known.delete(key);
  if (!ready()) return;
  const files = await bucket().find({ filename: key }).toArray();
  await Promise.all(files.map((f) => bucket().delete(f._id).catch(() => {})));
}

// multer storage engine: streams the upload straight into GridFS as "<folder>/<generated name>"
function storage(folder, nameFor) {
  return {
    _handleFile(req, file, cb) {
      if (!ready()) return cb(new Error('Database is not connected'));
      const name = nameFor(req, file);
      const key = `${folder}/${name}`;
      const up = bucket().openUploadStream(key, { contentType: file.mimetype, metadata: { folder, original: file.originalname } });
      file.stream.pipe(up)
        .on('error', cb)
        .on('finish', () => { known.add(key); cb(null, { filename: name, size: up.length, key }); });
    },
    _removeFile(req, file, cb) { remove(file.key).then(() => cb(null), cb); },
  };
}

// GET /uploads/:folder/:name  — serves a stored file, with byte ranges so audio can seek
async function serve(req, res, next) {
  const key = `${req.params.folder}/${req.params.name}`;
  if (!ready()) return next();
  try {
    const [file] = await bucket().find({ filename: key }).sort({ uploadDate: -1 }).limit(1).toArray();
    if (!file) return res.status(404).json({ success: false, message: 'File not found' });
    const size = file.length;
    res.setHeader('Content-Type', file.contentType || 'application/octet-stream');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=604800');
    const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (m && size) {
      const start = m[1] ? parseInt(m[1], 10) : Math.max(0, size - parseInt(m[2], 10));
      const end = m[1] && m[2] ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
      if (start >= size || start > end) { res.setHeader('Content-Range', `bytes */${size}`); return res.status(416).end(); }
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
      res.setHeader('Content-Length', end - start + 1);
      return bucket().openDownloadStream(file._id, { start, end: end + 1 }).on('error', next).pipe(res);
    }
    res.setHeader('Content-Length', size);
    bucket().openDownloadStream(file._id).on('error', next).pipe(res);
  } catch (e) { next(e); }
}

// Stores a file from memory (used for bundled starter images)
function put(key, buffer, contentType) {
  return new Promise((resolve, reject) => {
    if (!ready()) return reject(new Error('Database is not connected'));
    const up = bucket().openUploadStream(key, { contentType });
    up.on('error', reject).on('finish', () => { known.add(key); resolve(key); });
    up.end(buffer);
  });
}

module.exports = { storage, serve, has, remove, put, loadIndex, isLoaded: () => loaded };
