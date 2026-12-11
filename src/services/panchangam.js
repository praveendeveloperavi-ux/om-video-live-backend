// Panchangam calculations (Drik / Lahiri ayanamsa, amanta months, Telugu tradition).
// Sun and Moon positions come from astronomy-engine; everything else is derived here.
const A = require('astronomy-engine');
const N = require('../data/panchangamNames');

const DAY = 86400000;
const HOUR = 3600000;

// ---------- astronomy ----------
const tropicalSun = (d) => A.SunPosition(A.MakeTime(d)).elon;
const tropicalMoon = (d) => A.EclipticGeoMoon(A.MakeTime(d)).lon;
// Lahiri (Chitrapaksha) ayanamsa: 23.8567° at J2000, about 50.29" a year
function ayanamsa(d) {
  const years = (d.getTime() - Date.UTC(2000, 0, 1, 12)) / (365.2422 * DAY);
  return 23.85675 + years * 0.0139694;
}
const norm = (x) => ((x % 360) + 360) % 360;
const siderealSun = (d) => norm(tropicalSun(d) - ayanamsa(d));
const siderealMoon = (d) => norm(tropicalMoon(d) - ayanamsa(d));
const elongation = (d) => norm(tropicalMoon(d) - tropicalSun(d)); // tithi angle
const yogaAngle = (d) => norm(siderealSun(d) + siderealMoon(d));

// Time when the angle function next crosses a multiple of `step` (searches up to `maxHours`)
function nextBoundary(fn, from, step, maxHours = 40) {
  const v0 = fn(from);
  const need = (Math.floor(v0 / step) + 1) * step - v0;
  const delta = (t) => { const d = norm(fn(t) - v0); return d > 300 ? d - 360 : d; };
  let lo = from.getTime();
  let hi = lo;
  const stepMs = maxHours > 100 ? 6 * HOUR : HOUR;
  for (let h = 0; h < maxHours; h += stepMs / HOUR) {
    hi = lo + stepMs;
    if (delta(new Date(hi)) >= need) break;
    lo = hi;
  }
  for (let i = 0; i < 28; i += 1) {
    const mid = (lo + hi) / 2;
    if (delta(new Date(mid)) >= need) hi = mid; else lo = mid;
  }
  return new Date(hi);
}
// Time when the angle function last crossed a multiple of `step` before `from`
function prevBoundary(fn, from, step, maxHours = 40) {
  const v0 = fn(from);
  const need = v0 - Math.floor(v0 / step) * step;
  const delta = (t) => { const d = norm(v0 - fn(t)); return d > 300 ? d - 360 : d; };
  let hi = from.getTime();
  let lo = hi;
  const stepMs = maxHours > 100 ? 6 * HOUR : HOUR;
  for (let h = 0; h < maxHours; h += stepMs / HOUR) {
    lo = hi - stepMs;
    if (delta(new Date(lo)) >= need) break;
    hi = lo;
  }
  for (let i = 0; i < 28; i += 1) {
    const mid = (lo + hi) / 2;
    if (delta(new Date(mid)) >= need) lo = mid; else hi = mid;
  }
  return new Date(lo);
}

function riseSet(body, obs, dir, start) {
  const r = A.SearchRiseSet(body, obs, dir, A.MakeTime(start), 1.2);
  return r ? r.date : null;
}

// ---------- calendar helpers ----------
// UTC instant of local midnight for a YYYY-MM-DD date at the given UTC offset (minutes)
function localMidnight(dateStr, tz) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) - tz * 60000);
}
const toLocal = (d, tz) => new Date(d.getTime() + tz * 60000); // read with getUTC*
function ymd(d, tz) {
  const l = toLocal(d, tz);
  return `${l.getUTCFullYear()}-${String(l.getUTCMonth() + 1).padStart(2, '0')}-${String(l.getUTCDate()).padStart(2, '0')}`;
}
const addDays = (dateStr, n) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const x = new Date(Date.UTC(y, m - 1, d + n));
  return x.toISOString().slice(0, 10);
};
function weekday(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

// tithi number 1..30 (1-15 Shukla, 16-30 Krishna)
const tithiAt = (d) => Math.floor(elongation(d) / 12) + 1;
const nakshatraAt = (d) => Math.floor(siderealMoon(d) / (360 / 27));
const rashiOf = (lon) => Math.floor(lon / 30);

// Amanta month: named from the Sun's rashi at the new moon that starts it
const masaCache = new Map();
function masaAt(d) {
  const start = A.SearchMoonPhase(0, A.MakeTime(d), -35).date;
  const key = Math.round(start.getTime() / 60000);
  if (masaCache.has(key)) return masaCache.get(key);
  const end = A.SearchMoonPhase(0, A.MakeTime(new Date(start.getTime() + DAY)), 35).date;
  const r1 = rashiOf(siderealSun(start));
  const r2 = rashiOf(siderealSun(end));
  const out = { index: (r1 + 1) % 12, adhika: r1 === r2, start, end };
  masaCache.set(key, out);
  return out;
}

const fmtTime = (d, tz) => {
  if (!d) return null;
  const l = toLocal(d, tz);
  let h = l.getUTCHours();
  const m = l.getUTCMinutes() + (l.getUTCSeconds() >= 30 ? 1 : 0);
  let hh = h; let mm = m;
  if (mm === 60) { mm = 0; hh = (hh + 1) % 24; }
  h = hh;
  const ap = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${ap}`;
};
// time label that says the day too when it is not the panchangam day
function timeLabel(d, tz, dateStr) {
  const t = fmtTime(d, tz);
  const day = ymd(d, tz);
  if (day === dateStr) return t;
  const l = toLocal(d, tz);
  return `${t} (${l.getUTCDate()}/${l.getUTCMonth() + 1})`; // date as day/month so it reads the same in every language
}
const span = (a, b, tz, dateStr) => ({ start: a.toISOString(), end: b.toISOString(), label: `${timeLabel(a, tz, dateStr)} – ${timeLabel(b, tz, dateStr)}` });

// ---------- core: sun times for a day ----------
function sunTimes(dateStr, lat, lon, tz) {
  const obs = new A.Observer(lat, lon, 0);
  const mid = localMidnight(dateStr, tz);
  const sunrise = riseSet(A.Body.Sun, obs, +1, mid);
  const sunset = riseSet(A.Body.Sun, obs, -1, sunrise || mid);
  const nextSunrise = riseSet(A.Body.Sun, obs, +1, new Date(mid.getTime() + DAY));
  return { obs, mid, sunrise, sunset, nextSunrise };
}

// Lunar year (Shaka) and the 60-year samvatsara name
function shakaYear(dateStr, masaIndex) {
  const [y, m] = dateStr.split('-').map(Number);
  return m <= 5 && masaIndex >= 8 ? y - 79 : y - 78;
}

// ---------- the daily panchangam ----------
function daily({ date, lat, lon, tz, place }) {
  const { obs, sunrise, sunset, nextSunrise } = sunTimes(date, lat, lon, tz);
  if (!sunrise || !sunset || !nextSunrise) throw new Error('Sunrise could not be found for this place');
  const wd = weekday(date);
  const dayLen = sunset - sunrise;
  const nightLen = nextSunrise - sunset;
  const part = (i, len, from) => [new Date(from.getTime() + (len * i)), new Date(from.getTime() + (len * (i + 1)))];

  // the five limbs, as they stand at sunrise, with end times and what follows
  const limbs = (fn, step, nameOf) => {
    const out = [];
    let t = new Date(sunrise.getTime() + 1000);
    while (t < nextSunrise && out.length < 4) {
      const idx = Math.floor(fn(t) / step);
      const end = nextBoundary(fn, t, step);
      out.push({ index: idx, ...nameOf(idx), end: end.toISOString(), endLabel: timeLabel(end, tz, date) });
      t = new Date(end.getTime() + 1000);
    }
    return out;
  };
  const tithis = limbs(elongation, 12, (i) => ({ ...N.TITHI[i], paksha: i < 15 ? 'shukla' : 'krishna', number: i + 1 }));
  const nakshatras = limbs(siderealMoon, 360 / 27, (i) => ({ ...N.NAKSHATRA[i] }));
  const yogas = limbs(yogaAngle, 360 / 27, (i) => ({ ...N.YOGA[i] }));
  const karanas = limbs(elongation, 6, (i) => ({ ...N.karana(i) }));
  // nakshatra pada at sunrise
  const moonAtRise = siderealMoon(sunrise);
  const pada = Math.floor((moonAtRise % (360 / 27)) / (360 / 108)) + 1;
  nakshatras[0].pada = pada;

  const masa = masaAt(sunrise);
  const shaka = shakaYear(date, masa.index);
  const samvatsara = N.SAMVATSARA[(shaka + 11) % 60];
  const sunSid = siderealSun(sunrise);
  const sunRashi = rashiOf(sunSid);
  const moonRashi = rashiOf(moonAtRise);
  const uttarayana = [9, 10, 11, 0, 1, 2].includes(sunRashi);
  const paksha = tithis[0].paksha;

  // moon rise / set on this civil day
  const mid = localMidnight(date, tz);
  const moonrise = riseSet(A.Body.Moon, obs, +1, mid);
  const moonset = riseSet(A.Body.Moon, obs, -1, mid);
  const sameDay = (d) => d && ymd(d, tz) === date;

  // kalams: day split into 8 parts
  const eighth = dayLen / 8;
  const kalam = (n) => { const [a, b] = part(n - 1, eighth, sunrise); return span(a, b, tz, date); };
  // muhurtas: day and night split into 15 each
  const dm = dayLen / 15;
  const nm = nightLen / 15;
  const dayMuhurta = (n) => { const [a, b] = part(n - 1, dm, sunrise); return span(a, b, tz, date); };
  const nightMuhurta = (n) => { const [a, b] = part(n - 1, nm, sunset); return span(a, b, tz, date); };
  const dur = N.DURMUHURTA[wd].map(([kind, n]) => (kind === 'd' ? dayMuhurta(n) : nightMuhurta(n)));

  // Varjyam and Amrit Kalam: fixed ghatis into each nakshatra, lasting 4 ghatis (1/15 of the nakshatra)
  const nakSpans = [];
  {
    let s = prevBoundary(siderealMoon, sunrise, 360 / 27);
    while (s < nextSunrise) {
      const e = nextBoundary(siderealMoon, new Date(s.getTime() + 60000), 360 / 27);
      nakSpans.push({ index: nakshatraAt(new Date(s.getTime() + 60000)), start: s, end: e });
      s = e;
    }
  }
  const window = (table) => nakSpans.map((n) => {
    const len = n.end - n.start;
    const a = new Date(n.start.getTime() + (len * table[n.index]) / 60);
    const b = new Date(a.getTime() + (len * 4) / 60);
    return [a, b];
  }).filter(([a, b]) => b > sunrise && a < nextSunrise).map(([a, b]) => span(a, b, tz, date));

  // Brahma muhurtam: the two muhurtas (48 min each) before sunrise
  const brahmaStart = new Date(sunrise.getTime() - 96 * 60000);
  const brahmaEnd = new Date(sunrise.getTime() - 48 * 60000);

  return {
    date,
    place,
    weekday: { index: wd, ...N.VARA[wd] },
    samvatsara: { ...samvatsara, shaka },
    ayana: uttarayana ? N.AYANA.uttara : N.AYANA.dakshina,
    ritu: N.RITU[Math.floor(masa.index / 2)],
    masa: { ...N.MASA[masa.index], adhika: masa.adhika, index: masa.index },
    paksha: N.PAKSHA[paksha],
    tithi: tithis,
    nakshatra: nakshatras,
    yoga: yogas,
    karana: karanas,
    sunRashi: N.RASHI[sunRashi],
    moonRashi: { ...N.RASHI[moonRashi], index: moonRashi },
    sun: { sunrise: fmtTime(sunrise, tz), sunset: fmtTime(sunset, tz), sunriseAt: sunrise.toISOString(), sunsetAt: sunset.toISOString() },
    moon: { moonrise: sameDay(moonrise) ? fmtTime(moonrise, tz) : null, moonset: sameDay(moonset) ? fmtTime(moonset, tz) : null },
    auspicious: {
      brahma: span(brahmaStart, brahmaEnd, tz, date),
      abhijit: wd === 3 ? null : dayMuhurta(8), // not observed on Wednesdays
      amrit: window(N.AMRIT_GHATI),
      godhuli: span(new Date(sunset.getTime() - 24 * 60000), new Date(sunset.getTime() + 24 * 60000), tz, date),
    },
    inauspicious: {
      rahu: kalam(N.RAHU[wd]),
      yamagandam: kalam(N.YAMA[wd]),
      gulika: kalam(N.GULIKA[wd]),
      durmuhurtam: dur,
      varjyam: window(N.VARJYAM_GHATI),
    },
    worship: N.WORSHIP[wd],
    lord: { hora: horas(sunrise, sunset, nextSunrise, wd, tz, date) },
  };
}

// Planetary horas: 12 by day, 12 by night, starting with the weekday lord
function horas(sunrise, sunset, nextSunrise, wd, tz, date) {
  const order = ['sun', 'venus', 'mercury', 'moon', 'saturn', 'jupiter', 'mars'];
  const startLord = order.indexOf(N.VARA[wd].lord);
  const out = [];
  const dh = (sunset - sunrise) / 12;
  const nh = (nextSunrise - sunset) / 12;
  for (let i = 0; i < 24; i += 1) {
    const a = i < 12 ? new Date(sunrise.getTime() + dh * i) : new Date(sunset.getTime() + nh * (i - 12));
    const b = i < 12 ? new Date(sunrise.getTime() + dh * (i + 1)) : new Date(sunset.getTime() + nh * (i - 11));
    out.push({ lord: order[(startLord + i) % 7], ...span(a, b, tz, date) });
  }
  return out;
}

// ---------- a compact day summary for calendars and festival rules ----------
const summaryCache = new Map();
function summary(date, lat, lon, tz) {
  const key = `${date}|${lat.toFixed(2)}|${lon.toFixed(2)}|${tz}`;
  if (summaryCache.has(key)) return summaryCache.get(key);
  const { obs, mid, sunrise, sunset, nextSunrise } = sunTimes(date, lat, lon, tz);
  const t = tithiAt(sunrise);
  const nightMid = new Date(sunset.getTime() + (nextSunrise - sunset) / 2);
  let moonrise = riseSet(A.Body.Moon, obs, +1, mid);
  if (!moonrise || moonrise > nextSunrise) moonrise = null;
  const masa = masaAt(sunrise);
  const out = {
    date,
    weekday: weekday(date),
    tithi: t,
    tithiSunset: tithiAt(sunset),
    tithiMidnight: tithiAt(nightMid),
    tithiMoonrise: moonrise ? tithiAt(moonrise) : null,
    nakshatra: nakshatraAt(sunrise),
    masa: masa.index,
    adhika: masa.adhika,
    sunRashi: rashiOf(siderealSun(sunrise)),
    sunRashiNext: rashiOf(siderealSun(nextSunrise)),
    sunrise: fmtTime(sunrise, tz),
    sunset: fmtTime(sunset, tz),
  };
  if (summaryCache.size > 20000) summaryCache.clear();
  summaryCache.set(key, out);
  return out;
}

function monthly({ year, month, lat, lon, tz }) {
  const days = [];
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  for (let d = 1; d <= count; d += 1) {
    const date = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const s = summary(date, lat, lon, tz);
    days.push({
      date,
      day: d,
      weekday: s.weekday,
      tithi: s.tithi,
      paksha: s.tithi <= 15 ? 'shukla' : 'krishna',
      tithiName: N.TITHI[s.tithi - 1],
      nakshatra: N.NAKSHATRA[s.nakshatra],
      masa: { ...N.MASA[s.masa], adhika: s.adhika },
      sunrise: s.sunrise,
      sunset: s.sunset,
    });
  }
  return days;
}

module.exports = { daily, monthly, summary, addDays, weekday, ymd, fmtTime };
