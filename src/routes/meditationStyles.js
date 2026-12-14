// GET /api/meditation-styles: styles for the meditation screen (no login needed)
const router = require('express').Router();
const { list } = require('../controllers/meditationStyleController');
router.get('/', list);
module.exports = router;
