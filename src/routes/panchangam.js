const router = require('express').Router();
const c = require('../controllers/panchangamController');

// Public: the panchangam needs no login
router.get('/locations', c.locations);
router.get('/daily', c.daily);
router.get('/monthly', c.monthly);
router.get('/festivals', c.festivals);
router.get('/horoscope', c.horoscope);

module.exports = router;
