const router = require('express').Router();
const { protect } = require('../middleware/auth');
const { listPoojas, getPooja } = require('../controllers/poojaController');

router.get('/', protect, listPoojas);
router.get('/:id', protect, getPooja);

module.exports = router;
