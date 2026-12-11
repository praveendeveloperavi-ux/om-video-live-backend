const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const { listPriests, setApproval } = require('../controllers/adminPriestController');
const temples = require('../controllers/adminTempleController');
const { uploadTemplePhoto, uploadAudio, uploadVideo } = require('../middleware/upload');
const videos = require('../controllers/videoController');
const content = require('../controllers/adminContentController');

router.use(protect, authorize('admin'));
router.get('/priests', listPriests);
router.patch('/priests/:id/approval', setApproval);

router.get('/temples', temples.list);
router.post('/temples', temples.create);
router.post('/temples/import', temples.importTemples);
router.patch('/temples/:id', temples.update);
router.post('/temples/:id/photo', uploadTemplePhoto, temples.addPhoto);
router.delete('/temples/:id/photo', temples.removePhoto);

router.get('/devotion', content.listDevotion);
router.post('/devotion', content.createDevotion);
router.patch('/devotion/:id', content.updateDevotion);
router.post('/devotion/:id/audio', uploadAudio, content.uploadDevotionAudio);
router.delete('/devotion/:id/audio', content.removeDevotionAudio);

router.get('/poojas', content.listPoojasAdmin);
router.post('/poojas', content.createPooja);
router.patch('/poojas/:id', content.updatePooja);

router.get('/videos', videos.adminList);
router.post('/videos', videos.create);
router.patch('/videos/:id', videos.update);
router.delete('/videos/:id', videos.remove);
router.post('/videos/:id/file', uploadVideo, videos.upload);

module.exports = router;
