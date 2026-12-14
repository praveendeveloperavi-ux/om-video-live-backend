const router = require('express').Router();
const { protect, optionalAuth } = require('../middleware/auth');
const { listTemples, templeFilters, getTemple, saveTemple } = require('../controllers/templeController');

router.get('/', optionalAuth, listTemples);
router.get('/filters', optionalAuth, templeFilters);
router.get('/:id', optionalAuth, getTemple);
router.post('/:id/save', protect, saveTemple);

module.exports = router;
