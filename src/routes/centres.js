// Ashrams & spiritual centres, annadanam & social service (no login needed)
const router = require('express').Router();
const c = require('../controllers/centreController');
router.get('/', c.list);
router.get('/:id', c.detail);
module.exports = router;
