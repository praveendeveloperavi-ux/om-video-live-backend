// GET /api/slides: the home banner (no login needed)
const router = require('express').Router();
const { list } = require('../controllers/heroController');
router.get('/', list);
module.exports = router;
