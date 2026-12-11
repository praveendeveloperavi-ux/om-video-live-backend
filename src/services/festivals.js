// Festivals and vratas worked out from the panchangam (amanta months, Telugu tradition).
// Each rule says which tithi, in which month, and at what time of day the tithi must prevail.
const P = require('./panchangam');
const { all } = require('../data/panchangamNames');
const TEXT = require('../data/festivalText');

// name in every language and a short note (English, Telugu, Hindi)
function words(id, en, te, about) {
  const [dev, aboutTe, aboutHi] = TEXT[id] || [];
  return { name: all(en, te, dev), about: { en: about, te: aboutTe, hi: aboutHi } };
}

// masa: 0 Chaitra … 11 Phalguna. tithi: 1-15 Shukla, 16-30 Krishna (30 = Amavasya).
// at: 'sunrise' (default), 'sunset' (pradosha), 'midnight' (nishita), 'moonrise'
const MAJOR = [
  { id: 'ugadi', masa: 0, tithi: 1, en: 'Ugadi (Telugu New Year)', te: 'ఉగాది', about: 'Chaitra Shukla Pratipada — Panchanga Shravanam, Ugadi Pachadi and New Year prayers.' },
  { id: 'rama-navami', masa: 0, tithi: 9, en: 'Sri Rama Navami', te: 'శ్రీరామ నవమి', about: 'Birth of Lord Sri Rama, celebrated with Sita Rama Kalyanam and Panakam.' },
  { id: 'hanuman-jayanti-chaitra', masa: 0, tithi: 15, en: 'Chaitra Pournami (Hanuman Jayanti)', te: 'చైత్ర పౌర్ణమి • హనుమాన్ జయంతి', about: 'Chaitra full moon devotion to Sri Anjaneya Swamy.' },
  { id: 'akshaya-tritiya', masa: 1, tithi: 3, en: 'Akshaya Tritiya', te: 'అక్షయ తృతీయ', about: 'An auspicious day for charity, new beginnings and Lakshmi puja.' },
  { id: 'narasimha-jayanti', masa: 1, tithi: 14, at: 'sunset', en: 'Narasimha Jayanti', te: 'నృసింహ జయంతి', about: 'Appearance of Lord Narasimha at dusk to protect Prahlada.' },
  { id: 'hanuman-jayanti', masa: 2, tithi: 25, en: 'Hanuman Jayanti (Telugu)', te: 'హనుమాన్ జయంతి', about: 'Jyeshtha Bahula Dashami — Hanuman Jayanti as observed in Telugu states.' },
  { id: 'toli-ekadashi', masa: 3, tithi: 11, en: 'Toli Ekadashi (Shayani)', te: 'తొలి ఏకాదశి', about: 'Lord Vishnu begins Yoga Nidra; start of Chaturmasya.' },
  { id: 'guru-purnima', masa: 3, tithi: 15, en: 'Guru Purnima (Vyasa Purnima)', te: 'గురు పౌర్ణమి', about: 'Gratitude to the Guru and to Sage Veda Vyasa.' },
  { id: 'raksha-bandhan', masa: 4, tithi: 15, en: 'Raksha Bandhan (Shravana Pournami)', te: 'రాఖీ పౌర్ణమి', about: 'Sisters tie rakhi; Upakarma — renewal of the sacred thread.' },
  { id: 'janmashtami', masa: 4, tithi: 23, at: 'midnight', en: 'Sri Krishna Janmashtami', te: 'శ్రీ కృష్ణాష్టమి', about: 'Midnight birth of Lord Krishna — fasting, bhajans and Uttiyadi.' },
  { id: 'vinayaka-chavithi', masa: 5, tithi: 4, en: 'Vinayaka Chavithi', te: 'వినాయక చవితి', about: 'Ganesha puja with 21 patri and the Syamantakopakhyana katha.' },
  { id: 'ananta-chaturdashi', masa: 5, tithi: 14, en: 'Ananta Chaturdashi', te: 'అనంత చతుర్దశి', about: 'Ananta Padmanabha Vratam and Ganesha Nimajjanam.' },
  { id: 'mahalaya-amavasya', masa: 5, tithi: 30, en: 'Mahalaya Amavasya', te: 'మహాలయ అమావాస్య', about: 'Last day of Pitru Paksha — tarpanam for all ancestors.' },
  { id: 'navaratri', masa: 6, tithi: 1, en: 'Devi Navaratri begins', te: 'దేవీ నవరాత్రులు ప్రారంభం', about: 'Nine nights of Devi worship; Bathukamma festivities begin.' },
  { id: 'durgashtami', masa: 6, tithi: 8, en: 'Durgashtami', te: 'దుర్గాష్టమి', about: 'Durga puja and Saddula Bathukamma.' },
  { id: 'maha-navami', masa: 6, tithi: 9, en: 'Maha Navami', te: 'మహార్నవమి', about: 'Ayudha Puja — worship of tools, books and vehicles.' },
  { id: 'vijayadashami', masa: 6, tithi: 10, en: 'Vijayadashami (Dasara)', te: 'విజయదశమి', about: 'Victory of good over evil; Shami puja and Aparajita Devi puja.' },
  { id: 'naraka-chaturdashi', masa: 6, tithi: 29, en: 'Naraka Chaturdashi', te: 'నరక చతుర్దశి', about: 'Early oil bath (Abhyanga Snanam) and lamps to drive away darkness.' },
  { id: 'deepavali', masa: 6, tithi: 30, at: 'sunset', en: 'Deepavali (Lakshmi Puja)', te: 'దీపావళి', about: 'Festival of lights — Lakshmi puja in the evening and rows of diyas.' },
  { id: 'karthika-masam', masa: 7, tithi: 1, en: 'Karthika Masam begins', te: 'కార్తీక మాసం ప్రారంభం', about: 'Holy month for Shiva and Vishnu — deepam, river snanam and vanabhojanam.' },
  { id: 'nagula-chavithi', masa: 7, tithi: 4, en: 'Nagula Chavithi', te: 'నాగుల చవితి', about: 'Milk offered at anthills to the Naga Devatas.' },
  { id: 'ksheerabdi-dwadashi', masa: 7, tithi: 12, en: 'Ksheerabdi Dwadashi', te: 'క్షీరాబ్ది ద్వాదశి', about: 'Tulasi–Damodara kalyanam in the evening.' },
  { id: 'karthika-pournami', masa: 7, tithi: 15, en: 'Karthika Pournami', te: 'కార్తీక పౌర్ణమి', about: '365 wicks lit, Jwala Thoranam and Satyanarayana Vratam.' },
  { id: 'kalabhairava-jayanti', masa: 7, tithi: 23, en: 'Kalabhairava Jayanti', te: 'కాలభైరవ జయంతి', about: 'Appearance of Sri Kalabhairava, protector of Kashi.' },
  { id: 'subrahmanya-shashti', masa: 8, tithi: 6, en: 'Subrahmanya Shashti', te: 'సుబ్రహ్మణ్య షష్ఠి', about: 'Margashirsha Shukla Shashti dedicated to Lord Kartikeya.' },
  { id: 'vaikunta-ekadashi', masa: 8, tithi: 11, en: 'Vaikunta Ekadashi (Mokshada)', te: 'వైకుంఠ ఏకాదశి', about: 'Uttara Dwara Darshanam — the northern gate of Vaikuntha opens.' },
  { id: 'dattatreya-jayanti', masa: 8, tithi: 15, en: 'Dattatreya Jayanti', te: 'దత్త జయంతి', about: 'Birth of Sri Dattatreya on Margashirsha Pournami.' },
  { id: 'vasant-panchami', masa: 10, tithi: 5, en: 'Sri Panchami (Vasant Panchami)', te: 'శ్రీ పంచమి', about: 'Goddess Saraswati puja and Aksharabhyasam for children.' },
  { id: 'ratha-saptami', masa: 10, tithi: 7, en: 'Ratha Saptami (Surya Jayanti)', te: 'రథసప్తమి', about: 'Sun worship with arka leaves at dawn snanam.' },
  { id: 'bhishma-ekadashi', masa: 10, tithi: 11, en: 'Bhishma Ekadashi', te: 'భీష్మ ఏకాదశి', about: 'Vishnu Sahasranama parayanam in remembrance of Bhishmacharya.' },
  { id: 'maha-shivaratri', masa: 10, tithi: 29, at: 'midnight', en: 'Maha Shivaratri', te: 'మహాశివరాత్రి', about: 'Night-long Lingodbhava abhishekam, fasting and jagaranam.' },
  { id: 'holi', masa: 11, tithi: 15, en: 'Holi (Kamadahanam)', te: 'హోలీ • కామదహనం', about: 'Phalguna Pournami festival of colours.' },
];

// Monthly vratas, every lunar month
const RECURRING = [
  { id: 'ekadashi', cat: 'ekadashi', tithi: [11, 26], en: 'Ekadashi Vratam', te: 'ఏకాదశి వ్రతం', about: 'Fasting on the 11th lunar day with Vishnu Sahasranama.' },
  { id: 'pradosham', cat: 'pradosham', tithi: [13, 28], at: 'sunset', en: 'Pradosham', te: 'ప్రదోషం', about: 'Evening Trayodashi abhishekam to Lord Shiva at twilight.' },
  { id: 'pournami', cat: 'moon', tithi: [15], en: 'Pournami (Full Moon)', te: 'పౌర్ణమి', about: 'Satyanarayana Vratam, temple abhishekam and Lalita Sahasranama.' },
  { id: 'amavasya', cat: 'moon', tithi: [30], en: 'Amavasya (New Moon)', te: 'అమావాస్య', about: 'Pitru tarpanam, lamp lighting and charity for ancestors.' },
  { id: 'sankashti', cat: 'sankashti', tithi: [19], at: 'moonrise', en: 'Sankashti Chaturthi', te: 'సంకష్టహర చతుర్థి', about: 'Ganesha fast broken after seeing the moon.' },
  { id: 'vinayaka-chaturthi', cat: 'other', tithi: [4], en: 'Vinayaka Chaturthi Vratam', te: 'వినాయక చతుర్థి వ్రతం', about: 'Monthly Shukla Chaturthi worship of Lord Ganesha.' },
  { id: 'masa-shivaratri', cat: 'other', tithi: [29], at: 'midnight', en: 'Masa Shivaratri', te: 'మాస శివరాత్రి', about: 'Monthly Krishna Chaturdashi night for Lord Shiva.' },
  { id: 'kalashtami', cat: 'other', tithi: [23], en: 'Kalashtami', te: 'కాలాష్టమి', about: 'Krishna Ashtami worship of Sri Kalabhairava.' },
];

const key = { sunrise: 'tithi', sunset: 'tithiSunset', midnight: 'tithiMidnight' };
const tithiFor = (s, at) => (at === 'moonrise' ? s.tithiMoonrise ?? s.tithiMidnight : s[key[at || 'sunrise']]);
// tithi T is kept on day s when it prevails then (first day only, if it repeats);
// a tithi that never prevails (kshaya) is kept on the day it begins
function matches(prev, s, next, T, at) {
  const cur = tithiFor(s, at);
  if (cur === T) return tithiFor(prev, at) !== T;
  const nx = tithiFor(next, at);
  const span = (nx - cur + 30) % 30;
  const want = (T - cur + 30) % 30;
  return span > 1 && want > 0 && want < span;
}

const cache = new Map();
function festivalsForYear(year, lat, lon, tz) {
  const k = `${year}|${lat.toFixed(2)}|${lon.toFixed(2)}|${tz}`;
  if (cache.has(k)) return cache.get(k);
  const out = [];
  let prev = P.summary(`${year - 1}-12-31`, lat, lon, tz);
  for (let date = `${year}-01-01`; date.startsWith(String(year)); date = P.addDays(date, 1)) {
    const s = P.summary(date, lat, lon, tz);
    const next = P.summary(P.addDays(date, 1), lat, lon, tz);
    const add = (f, extra = {}) => out.push({ date, weekday: s.weekday, id: extra.id || f.id, category: f.cat || 'major', ...words(extra.id || f.id, extra.en || f.en, extra.te || f.te, f.about), masa: s.masa, tithi: s.tithi });
    for (const f of MAJOR) {
      if (!matches(prev, s, next, f.tithi, f.at)) continue;
      const m = tithiFor(s, f.at) === f.tithi ? s : next; // a skipped tithi belongs to the next sunrise's month
      if (!m.adhika && m.masa === f.masa) add(f);
    }
    for (const f of RECURRING) {
      if (!f.tithi.some((T) => matches(prev, s, next, T, f.at))) continue;
      if (f.id === 'masa-shivaratri' && s.masa === 10) continue; // Maha Shivaratri that month
      if (f.id === 'vinayaka-chaturthi' && s.masa === 5) continue; // Vinayaka Chavithi that month
      if (f.id === 'pradosham' && (s.weekday === 1 || s.weekday === 6)) {
        add(f, s.weekday === 1 ? { id: 'soma-pradosham', en: 'Soma Pradosham', te: 'సోమ ప్రదోషం' } : { id: 'shani-pradosham', en: 'Shani Pradosham', te: 'శని ప్రదోషం' });
        continue;
      }
      add(f);
    }
    // Sankranti: Sun enters sidereal Makara between this sunrise and the next
    if (s.sunRashi === 8 && s.sunRashiNext === 9) {
      out.push({ date: P.addDays(date, -1), weekday: (s.weekday + 6) % 7, id: 'bhogi', category: 'major', ...words('bhogi', 'Bhogi', 'భోగి', 'Dawn bonfire, Bhogi pallu for children and fresh beginnings.') });
      out.push({ date, weekday: s.weekday, id: 'makara-sankranti', category: 'major', ...words('makara-sankranti', 'Makara Sankranti', 'మకర సంక్రాంతి', 'Sun enters Makara — Uttarayana Punya Kalam, muggulu and pongali.') });
      out.push({ date: P.addDays(date, 1), weekday: (s.weekday + 1) % 7, id: 'kanuma', category: 'major', ...words('kanuma', 'Kanuma', 'కనుమ', 'Thanksgiving to cattle and nature after the harvest.') });
    }
    // Varalakshmi Vratam: the Friday before Shravana Pournami
    if (!s.adhika && s.masa === 4 && s.weekday === 5 && s.tithi >= 8 && s.tithi <= 14) {
      out.push({ date, weekday: 5, id: 'varalakshmi', category: 'major', ...words('varalakshmi', 'Varalakshmi Vratam', 'వరలక్ష్మీ వ్రతం', 'Married women worship Goddess Varalakshmi for the family’s welfare.') });
    }
    prev = s;
  }
  const list = out.filter((f) => f.date.startsWith(String(year))).sort((a, b) => a.date.localeCompare(b.date) || (a.category === 'major' ? -1 : 1));
  cache.set(k, list);
  return list;
}

module.exports = { festivalsForYear };
