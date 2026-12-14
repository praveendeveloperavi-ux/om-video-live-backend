const router = require('express').Router();
const { protect, optionalAuth } = require('../middleware/auth');
const { listPoojas, getPooja } = require('../controllers/poojaController');

router.get('/', optionalAuth, listPoojas);
router.get('/:id', optionalAuth, getPooja);

module.exports = router;
