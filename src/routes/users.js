const router = require('express').Router();
const { protect } = require('../middleware/auth');
const { updateMe, mySummary, saveLocation, myBookings, deleteMe } = require('../controllers/userController');

router.patch('/me', protect, updateMe);
router.get('/me/summary', protect, mySummary);
router.post('/me/location', protect, saveLocation);
router.get('/me/bookings', protect, myBookings);
router.delete('/me', protect, deleteMe);

module.exports = router;
