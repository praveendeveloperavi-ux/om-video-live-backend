// Pravachanalu (discourses) for the app: no login needed
const router = require('express').Router();
const c = require('../controllers/pravachanController');
router.get('/', c.home);
router.get('/speakers/:id', c.speaker);
router.post('/:id/play', c.play);
module.exports = router;
