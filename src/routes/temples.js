const router = require('express').Router();
const { protect } = require('../middleware/auth');
const { listTemples, templeFilters, getTemple, saveTemple } = require('../controllers/templeController');

router.get('/', protect, listTemples);
router.get('/filters', protect, templeFilters);
router.get('/:id', protect, getTemple);
router.post('/:id/save', protect, saveTemple);

module.exports = router;
