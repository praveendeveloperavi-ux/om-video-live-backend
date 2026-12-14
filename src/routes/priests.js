const router = require('express').Router();
const { protect, optionalAuth } = require('../middleware/auth');
const { listPriests, getPriest, callPriest, listReviews, saveReview, startPayment } = require('../controllers/priestController');

router.get('/', optionalAuth, listPriests);
router.get('/:id', optionalAuth, getPriest);
router.post('/:id/call', protect, callPriest);
router.get('/:id/reviews', optionalAuth, listReviews);
router.post('/:id/reviews', protect, saveReview);

router.post('/:id/pay', protect, startPayment);

module.exports = router;
