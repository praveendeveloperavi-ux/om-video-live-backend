// Panchangam results for the API (and the app's preview mode): daily, monthly calendar, festivals and daily rashi guidance
const P = require('./panchangam');
const { festivalsForYear } = require('./festivals');
const N = require('../data/panchangamNames');
const CITIES = require('../data/panchangamCities');
const H = require('../data/horoscope');
// Plain errors with a status, so the same file also runs inside the app's preview mode
class ApiError extends Error { constructor(status, message) { super(message); this.status = status; this.statusCode = status; } }

// place from ?cityId= or ?lat=&lon=&tz= (tz = minutes ahead of UTC); Hyderabad by default
function place(q) {
  if (q.lat !== undefined && q.lon !== undefined) {
    const lat = Number(q.lat); const lon = Number(q.lon);
    const tz = q.tz !== undefined ? Number(q.tz) : 330;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 66 || Math.abs(lon) > 180) throw new ApiError(400, 'Location is not valid (panchangam works up to 66° latitude)');
    if (!Number.isFinite(tz) || Math.abs(tz) > 840) throw new ApiError(400, 'Time zone is not valid');
    return { id: 'gps', name: String(q.name || 'My location').slice(0, 60), state: '', lat, lon, tz, timeZone: String(q.timeZone || '').slice(0, 40) };
  }
  return CITIES.find((c) => c.id === q.cityId) || CITIES[0];
}
const today = (tz) => P.ymd(new Date(), tz);
function checkDate(d, tz) {
  const date = d || today(tz);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ApiError(400, 'Date must be YYYY-MM-DD');
  const y = Number(date.slice(0, 4));
  if (y < 1900 || y > 2100) throw new ApiError(400, 'Choose a year between 1900 and 2100');
  return date;
}
const placeOut = (c) => ({ id: c.id, name: c.name, state: c.state, lat: c.lat, lon: c.lon, tz: c.tz, timeZone: c.timeZone });

function locations() {
  return { success: true, cities: CITIES.map(placeOut) };
}

function daily(query) {
  const req = { query };
  const c = place(req.query);
  const date = checkDate(req.query.date, c.tz);
  const d = P.daily({ date, lat: c.lat, lon: c.lon, tz: c.tz, place: placeOut(c) });
  const fest = festivalsForYear(Number(date.slice(0, 4)), c.lat, c.lon, c.tz).filter((f) => f.date === date);
  delete d.lord;
  return { success: true, panchangam: { ...d, festivals: fest } };
}

function monthly(query) {
  const req = { query };
  const c = place(req.query);
  const now = today(c.tz);
  const year = Number(req.query.year) || Number(now.slice(0, 4));
  const month = Number(req.query.month) || Number(now.slice(5, 7));
  if (year < 1900 || year > 2100 || month < 1 || month > 12) throw new ApiError(400, 'Month is not valid');
  const days = P.monthly({ year, month, lat: c.lat, lon: c.lon, tz: c.tz });
  const fest = festivalsForYear(year, c.lat, c.lon, c.tz).filter((f) => f.date.slice(5, 7) === String(month).padStart(2, '0'));
  for (const d of days) d.festivals = fest.filter((f) => f.date === d.date).map((f) => ({ id: f.id, category: f.category, name: f.name }));
  return { success: true, year, month, place: placeOut(c), today: now, days, festivals: fest };
}

function festivals(query) {
  const req = { query };
  const c = place(req.query);
  const now = today(c.tz);
  const year = Number(req.query.year) || Number(now.slice(0, 4));
  if (year < 1900 || year > 2100) throw new ApiError(400, 'Year is not valid');
  let list = festivalsForYear(year, c.lat, c.lon, c.tz);
  if (req.query.category) list = list.filter((f) => f.category === req.query.category);
  if (req.query.upcoming) {
    list = list.filter((f) => f.date >= now);
    if (list.length < 12) list = list.concat(festivalsForYear(year + 1, c.lat, c.lon, c.tz).filter((f) => !req.query.category || f.category === req.query.category));
    list = list.slice(0, Math.min(Number(req.query.limit) || 30, 100));
  }
  return { success: true, year, today: now, place: placeOut(c), festivals: list.map((f) => ({ ...f, masaName: f.masa != null ? N.MASA[f.masa] : null, tithiName: f.tithi ? N.TITHI[f.tithi - 1] : null })) };
}

// Daily rashi guidance: Chandra balam from the Moon's rashi, and the day's hora of each rashi's lord
function horoscope(query) {
  const req = { query };
  const c = place(req.query);
  const date = checkDate(req.query.date, c.tz);
  const d = P.daily({ date, lat: c.lat, lon: c.lon, tz: c.tz, place: placeOut(c) });
  const seed = Number(date.replace(/-/g, '')) % 997;
  const moon = d.moonRashi.index;
  const rashis = N.RASHI.map((r, i) => {
    const house = ((moon - i + 12) % 12) + 1; // Moon's house counted from this rashi
    const good = [1, 3, 6, 7, 10, 11].includes(house);
    const hora = d.lord.hora.slice(0, 12).find((h) => h.lord === r.lord) || d.lord.hora[0];
    return {
      index: i, ...r,
      chandraBalam: good,
      moonHouse: house,
      headline: good ? 'Favourable Chandra Balam' : 'Mindful Japa Focus',
      message: H.MESSAGES[(seed + i * 5) % H.MESSAGES.length],
      color: H.COLORS[(i + seed) % 12],
      number: H.NUMBERS[i],
      lord: H.LORDS[r.lord],
      auspiciousTime: hora.label,
    };
  });
  return { success: true, date, place: placeOut(c), moonRashi: d.moonRashi, nakshatra: d.nakshatra[0], rashis };
}

module.exports = { locations, daily, monthly, festivals, horoscope };
