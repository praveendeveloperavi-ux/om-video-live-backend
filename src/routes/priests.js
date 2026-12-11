const router = require('express').Router();
const { protect } = require('../middleware/auth');
const { listPriests, getPriest, callPriest, listReviews, saveReview, startPayment } = require('../controllers/priestController');

router.get('/', protect, listPriests);
router.get('/:id', protect, getPriest);
router.post('/:id/call', protect, callPriest);
router.get('/:id/reviews', protect, listReviews);
router.post('/:id/reviews', protect, saveReview);

router.post('/:id/pay', protect, startPayment);

module.exports = router;
