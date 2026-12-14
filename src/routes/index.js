const { localizeResponse } = require('../utils/translations');
const router = require('express').Router();

router.get('/health', (_req, res) => res.json({ success: true, app: 'om-video-api', status: 'ok', time: new Date().toISOString() }));
router.use('/auth', require('./auth'));
router.use('/users', require('./users'));
router.use('/meta', require('./meta'));
router.use('/priests', require('./priests'));
router.use('/temples', localizeResponse, require('./temples'));
router.use('/devotion', localizeResponse, require('./devotion'));
router.use('/poojas', localizeResponse, require('./poojas'));
router.use('/panchangam', require('./panchangam'));
router.use('/videos', localizeResponse, require('./videos'));
router.use('/slides', localizeResponse, require('./slides'));
router.use('/meditation-styles', localizeResponse, require('./meditationStyles'));
router.use('/pravachanalu', require('./pravachanalu')); // translated inside the controller
router.use('/centres', localizeResponse, require('./centres'));
router.use('/notifications', require('./notifications'));
router.use('/priest', require('./priestPortal')); // priest portal (own profile)
router.use('/admin', require('./admin')); // admin panel


module.exports = router;
