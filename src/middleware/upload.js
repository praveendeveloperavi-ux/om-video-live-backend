// Photo uploads: images only, max 3 MB. Stored in MongoDB, served at /uploads/priests/<name>
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const ApiError = require('../utils/ApiError');
const fileStore = require('../utils/fileStore');

const dir = path.join(__dirname, '..', '..', 'uploads', 'priests');
fs.mkdirSync(dir, { recursive: true });

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

// Stored in MongoDB (see utils/fileStore) so photos survive redeploys
const storage = fileStore.storage('priests', (req, file) => `${req.user._id}-${Date.now()}${EXT[file.mimetype]}`);

const photoUpload = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new ApiError(400, 'Please upload a JPG, PNG or WebP image'))),
}).single('photo');

// Wraps multer so its errors become normal API errors
function uploadPhoto(req, res, next) {
  photoUpload(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(400, 'Photo must be 3 MB or smaller'));
    next(err.status ? err : new ApiError(400, err.message));
  });
}

// Temple photos (admin): saved to backend/uploads/temples. The admin web converts photos to WebP before upload.
const templeDir = path.join(__dirname, '..', '..', 'uploads', 'temples');
fs.mkdirSync(templeDir, { recursive: true });
const templeUpload = multer({
  storage: fileStore.storage('temples', (req, file) => `${req.params.id}-${Date.now()}${EXT[file.mimetype]}`),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new ApiError(400, 'Please upload a JPG, PNG or WebP image'))),
}).single('photo');
function uploadTemplePhoto(req, res, next) {
  templeUpload(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(400, 'Photo must be 5 MB or smaller'));
    next(err.status ? err : new ApiError(400, err.message));
  });
}

// Devotion audio (admin): saved to backend/uploads/audio
const audioDir = path.join(__dirname, '..', '..', 'uploads', 'audio');
fs.mkdirSync(audioDir, { recursive: true });
const AUDIO_EXT = { 'audio/mpeg': '.mp3', 'audio/mp3': '.mp3', 'audio/mp4': '.m4a', 'audio/x-m4a': '.m4a', 'audio/aac': '.aac', 'audio/wav': '.wav', 'audio/x-wav': '.wav', 'audio/ogg': '.ogg' };
const audioUpload = multer({
  storage: fileStore.storage('audio', (req, file) => `${req.params.id}-${Date.now()}${AUDIO_EXT[file.mimetype]}`),
  limits: { fileSize: 150 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (AUDIO_EXT[file.mimetype] ? cb(null, true) : cb(new ApiError(400, 'Please upload an MP3, M4A, AAC, WAV or OGG file'))),
}).single('audio');
function uploadAudio(req, res, next) {
  audioUpload(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(400, 'Audio must be 150 MB or smaller'));
    next(err.status ? err : new ApiError(400, err.message));
  });
}

// Videos and their cover images (admin): stored in MongoDB, served at /uploads/videos/<name>
const VIDEO_EXT = { 'video/mp4': '.mp4', 'video/quicktime': '.mov', 'video/webm': '.webm', 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const videoUpload = multer({
  storage: fileStore.storage('videos', (req, file) => `${req.params.id}-${Date.now()}${VIDEO_EXT[file.mimetype]}`),
  limits: { fileSize: 200 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (VIDEO_EXT[file.mimetype] ? cb(null, true) : cb(new ApiError(400, 'Please upload an MP4, MOV or WebM video, or a JPG/PNG/WebP cover'))),
}).single('file');
function uploadVideo(req, res, next) {
  videoUpload(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(400, 'Video must be 200 MB or smaller'));
    next(err.status ? err : new ApiError(400, err.message));
  });
}

// Home banner images (admin): stored in MongoDB, served at /uploads/slides/<name>. Wide images, up to 5 MB.
const slideUpload = multer({
  storage: fileStore.storage('slides', (req, file) => `${req.params.id}-${Date.now()}${EXT[file.mimetype]}`),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new ApiError(400, 'Please upload a JPG, PNG or WebP image'))),
}).single('photo');
function uploadSlideImage(req, res, next) {
  slideUpload(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(400, 'Image must be 5 MB or smaller'));
    next(err.status ? err : new ApiError(400, err.message));
  });
}

// Speaker photos (admin): stored in MongoDB, served at /uploads/speakers/<name>. Up to 5 MB.
const speakerUpload = multer({
  storage: fileStore.storage('speakers', (req, file) => `${req.params.id}-${Date.now()}${EXT[file.mimetype]}`),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new ApiError(400, 'Please upload a JPG, PNG or WebP image'))),
}).single('photo');
function uploadSpeakerPhoto(req, res, next) {
  speakerUpload(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(400, 'Photo must be 5 MB or smaller'));
    next(err.status ? err : new ApiError(400, err.message));
  });
}

// Ashram / annadanam photos (admin): stored in MongoDB, served at /uploads/centres/<name>. Up to 5 MB.
const centreUpload = multer({
  storage: fileStore.storage('centres', (req, file) => `${req.params.id}-${Date.now()}${EXT[file.mimetype]}`),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new ApiError(400, 'Please upload a JPG, PNG or WebP image'))),
}).single('photo');
function uploadCentrePhoto(req, res, next) {
  centreUpload(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(400, 'Photo must be 5 MB or smaller'));
    next(err.status ? err : new ApiError(400, err.message));
  });
}

module.exports = { uploadCentrePhoto, uploadSpeakerPhoto, uploadSlideImage, uploadVideo, uploadPhoto, uploadsDir: dir, uploadTemplePhoto, templeDir, uploadAudio, audioDir };
