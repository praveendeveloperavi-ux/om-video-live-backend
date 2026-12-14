// Read-only content for the public website: no login needed.
// Only listing and detail endpoints. Saving, calling a priest, paying and reviews still need a login.
// Priest data here is the same public shape the app gets: no phone numbers or UPI IDs.
const express = require('express');
const mongoose = require('mongoose');
const temples = require('../controllers/templeController');
const poojas = require('../controllers/poojaController');
const devotion = require('../controllers/devotionController');
const videos = require('../controllers/videoController');
const priests = require('../controllers/priestController');

const router = express.Router();

// The shared handlers expect a user (to mark saved items). A visitor is a guest with nothing saved.
const GUEST_ID = new mongoose.Types.ObjectId('000000000000000000000000');
router.use((req, _res, next) => { req.user = { _id: GUEST_ID, guest: true, location: {} }; next(); });

router.get('/temples', temples.listTemples);
router.get('/temples/filters', temples.templeFilters);
router.get('/temples/:id', temples.getTemple);
router.get('/poojas', poojas.listPoojas);
router.get('/poojas/:id', poojas.getPooja);
router.get('/devotion/items', devotion.listItems);
router.get('/devotion/items/:id', devotion.getItem);
router.get('/videos', videos.list);
router.get('/priests', priests.listPriests);
router.get('/priests/:id', priests.getPriest);
router.get('/priests/:id/reviews', priests.listReviews);

module.exports = router;
