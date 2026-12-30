const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const { listPriests, getPriest, setApproval, removePriest } = require('../controllers/adminPriestController');
const temples = require('../controllers/adminTempleController');
const { uploadTemplePhoto, uploadAudio, uploadVideo, uploadSlideImage, uploadSpeakerPhoto, uploadCentrePhoto } = require('../middleware/upload');
const slides = require('../controllers/heroController');
const medStyles = require('../controllers/meditationStyleController');
const prav = require('../controllers/pravachanController');
const centres = require('../controllers/centreController');
const dailySongs = require('../controllers/dailySongController');
const videos = require('../controllers/videoController');
const content = require('../controllers/adminContentController');
const autoTr = require('../services/autoTranslate');

router.use(protect, authorize('admin'));

// the logged-in admin's own profile
const adminProfile = require('../controllers/adminProfileController');
router.get('/stats', require('../controllers/adminStatsController').getStats);
router.get('/profile', adminProfile.getProfile);
router.patch('/profile', adminProfile.updateProfile);
router.get('/priests', listPriests);

// automatic translation into all app languages
router.get('/translate/status', (req, res) => res.json(autoTr.getStatus()));
router.post('/translate/all', async (req, res) => res.json(await autoTr.translateAll({ force: req.body?.force === true })));
router.patch('/priests/:id/approval', setApproval);
router.get('/priests/:id', getPriest);
router.delete('/priests/:id', removePriest);

router.get('/temples', temples.list);
router.post('/temples', temples.create);
router.post('/temples/import', temples.importTemples);
router.patch('/temples/:id', temples.update);
router.delete('/temples/:id', temples.remove);
router.post('/temples/:id/photo', uploadTemplePhoto, temples.addPhoto);
router.delete('/temples/:id/photo', temples.removePhoto);

router.get('/devotion', content.listDevotion);
router.post('/devotion', content.createDevotion);
router.patch('/devotion/:id', content.updateDevotion);
router.post('/devotion/:id/audio', uploadAudio, content.uploadDevotionAudio);
router.delete('/devotion/:id/audio', content.removeDevotionAudio);

router.get('/pooja-categories', content.listPoojaCategories);
router.post('/pooja-categories', content.createPoojaCategory);
router.patch('/pooja-categories/:id', content.updatePoojaCategory);
router.delete('/pooja-categories/:id', content.removePoojaCategory);
router.get('/poojas', content.listPoojasAdmin);
router.post('/poojas', content.createPooja);
router.patch('/poojas/:id', content.updatePooja);

router.get('/videos', videos.adminList);
router.post('/videos', videos.create);
router.patch('/videos/:id', videos.update);
router.delete('/videos/:id', videos.remove);
router.post('/videos/:id/file', uploadVideo, videos.upload);

// home banner slides
router.get('/slides', slides.adminList);
router.post('/slides', slides.create);
router.put('/slides/order', slides.reorder);
router.patch('/slides/:id', slides.update);
router.delete('/slides/:id', slides.remove);
router.post('/slides/:id/image', uploadSlideImage, slides.upload);

// meditation styles
// meditation songs (uploads) offered as background sounds by the styles
router.get('/meditation-sounds', medStyles.listSongs);
router.post('/meditation-sounds', medStyles.createSong);
router.patch('/meditation-sounds/:id', medStyles.updateSong);
router.post('/meditation-sounds/:id/audio', uploadAudio, medStyles.uploadSong);
router.delete('/meditation-sounds/:id', medStyles.removeSong);
router.get('/meditation-styles', medStyles.adminList);
router.post('/meditation-styles', medStyles.create);
router.put('/meditation-styles/order', medStyles.reorder);
router.patch('/meditation-styles/:id', medStyles.update);
router.delete('/meditation-styles/:id', medStyles.remove);

// pravachanalu: speakers and their audio clips
router.get('/pravachanalu/speakers', prav.adminSpeakers);
router.post('/pravachanalu/speakers', prav.createSpeaker);
router.put('/pravachanalu/speakers/order', prav.reorderSpeakers);
router.patch('/pravachanalu/speakers/:id', prav.updateSpeaker);
router.delete('/pravachanalu/speakers/:id', prav.removeSpeaker);
router.post('/pravachanalu/speakers/:id/photo', uploadSpeakerPhoto, prav.uploadSpeakerPhoto);
router.get('/pravachanalu/clips', prav.adminClips);
router.post('/pravachanalu/clips', prav.createClip);
router.put('/pravachanalu/clips/order', prav.reorderClips);
router.patch('/pravachanalu/clips/:id', prav.updateClip);
router.delete('/pravachanalu/clips/:id', prav.removeClip);
router.post('/pravachanalu/clips/:id/audio', uploadAudio, prav.uploadClipAudio);

// ashrams & spiritual centres, annadanam & social service
router.get('/centres', centres.adminList);
router.post('/centres', centres.create);
router.put('/centres/order', centres.reorder);
router.patch('/centres/:id', centres.update);
router.delete('/centres/:id', centres.remove);
router.post('/centres/:id/photo', uploadCentrePhoto, centres.upload);

// song of the day (daily popup in the app)
router.get('/daily-songs', dailySongs.list);
router.put('/daily-songs/:weekday', dailySongs.set);

module.exports = router;
