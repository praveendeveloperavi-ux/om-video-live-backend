const router = require('express').Router();
const { protect } = require('../middleware/auth');
const c = require('../controllers/notificationController');

router.get('/', protect, c.list);
router.get('/unread', protect, c.unreadCount);
router.post('/seen', protect, c.markSeen);
router.post('/clear', protect, c.clearAll);
router.post('/push-token', protect, c.savePushToken);
router.delete('/push-token', protect, c.removePushToken);

module.exports = router;
