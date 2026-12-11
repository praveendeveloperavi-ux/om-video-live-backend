const router = require('express').Router();
const { languages, countries, states } = require('../controllers/metaController');

// Public (needed before login: country codes and languages)
router.get('/languages', languages);
router.get('/countries', countries);
router.get('/states', states);

module.exports = router;
