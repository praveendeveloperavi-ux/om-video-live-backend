const router = require('express').Router();
const { protect, optionalAuth } = require('../middleware/auth');
const { list } = require('../controllers/videoController');

router.get('/', optionalAuth, list);

module.exports = router;
