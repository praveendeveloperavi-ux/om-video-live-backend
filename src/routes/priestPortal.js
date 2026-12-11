const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const { uploadPhoto } = require('../middleware/upload');
const { getMe, updateMe, uploadMyPhoto } = require('../controllers/priestPortalController');

const { myBookings, myPayments, confirmPayment } = require('../controllers/priestActivityController');

router.use(protect, authorize('priest'));
router.get('/me', getMe);
router.patch('/me', updateMe);
router.post('/me/photo', uploadPhoto, uploadMyPhoto);

router.get('/me/bookings', myBookings);
router.get('/me/payments', myPayments);
router.patch('/me/payments/:id', confirmPayment);

module.exports = router;
