const router = require('express').Router();
const { protect } = require('../middleware/auth');
const c = require('../controllers/devotionController');

router.use(protect);
router.get('/home', c.home);
router.get('/items', c.listItems);
router.get('/items/:id', c.getItem);
router.post('/items/:id/save', c.saveItem);
router.post('/items/:id/download', c.markDownload);
router.get('/japa', c.japaInfo);
router.post('/japa', c.saveJapa);
router.get('/meditation', c.meditationInfo);
router.post('/meditation', c.saveMeditation);

module.exports = router;
