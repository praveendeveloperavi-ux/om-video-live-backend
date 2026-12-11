// Public panchangam endpoints: daily, monthly calendar, festivals and daily rashi guidance
const api = require('../services/panchangamApi');
const ApiError = require('../utils/ApiError');

const wrap = (fn) => (req, res) => {
  try { res.json(fn(req.query)); } catch (e) { throw e.status ? new ApiError(e.status, e.message) : e; }
};

module.exports = { locations: wrap(api.locations), daily: wrap(api.daily), monthly: wrap(api.monthly), festivals: wrap(api.festivals), horoscope: wrap(api.horoscope) };
