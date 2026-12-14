const router = require('express').Router();
const { protect, optionalAuth } = require('../middleware/auth');
const c = require('../controllers/devotionController');

// browsing the library works without a login (website); everything personal needs one
router.get('/items', optionalAuth, c.listItems);
router.get('/items/:id', optionalAuth, c.getItem);
router.get('/today-song', optionalAuth, c.todaySong);
router.use(protect);
router.get('/home', c.home);
router.post('/items/:id/save', c.saveItem);
router.post('/items/:id/download', c.markDownload);
router.get('/japa', c.japaInfo);
router.post('/japa', c.saveJapa);
router.get('/meditation', c.meditationInfo);
router.post('/meditation', c.saveMeditation);

module.exports = router;
