// Panchangam names in every app language.
// Hindi/Marathi use the Devanagari (Sanskrit) name; Tamil, Kannada, Malayalam, Bengali and Gujarati
// are written from it letter by letter (the Indian scripts share one layout). Telugu is written by hand.
const BASE = { bn: 0x0980, gu: 0x0a80, kn: 0x0c80, ml: 0x0d00, ta: 0x0b80, te: 0x0c00 };
// letters a script does not have -> nearest letter (Devanagari code points)
const SWAP = {
  bn: { 0x935: 0x92c },
  ta: { 0x916: 0x915, 0x917: 0x915, 0x918: 0x915, 0x91b: 0x91a, 0x91d: 0x91c, 0x920: 0x91f, 0x921: 0x91f, 0x922: 0x91f, 0x925: 0x924, 0x926: 0x924, 0x927: 0x924, 0x92b: 0x92a, 0x92c: 0x92a, 0x92d: 0x92a, 0x903: null },
};
function translit(dev, lang) {
  if (!dev) return '';
  let out = '';
  for (const ch of dev) {
    let c = ch.codePointAt(0);
    if (c < 0x900 || c > 0x97f) { out += ch; continue; }
    if (lang === 'ta') {
      if (c === 0x902) { out += 'ம்'; continue; } // anusvara
      if (c === 0x90b) { out += 'ரு'; continue; } // ऋ
      if (c === 0x943) { out += '்ரு'; continue; } // ृ
      if (c === 0x93c) continue; // nukta
    }
    const swap = SWAP[lang]?.[c];
    if (swap === null) continue;
    if (swap) c = swap;
    out += String.fromCodePoint(c - 0x900 + BASE[lang]);
  }
  return out;
}
const fromTelugu = (te) => [...te].map((ch) => { const c = ch.codePointAt(0); return c >= 0xc00 && c <= 0xc7f ? String.fromCodePoint(c - 0xc00 + 0x900) : ch; }).join('');
// { en, te, hi, mr, ta, kn, ml, bn, gu }
function all(en, te, dev, extra = {}) {
  const d = dev || fromTelugu(te);
  return { en, te, hi: d, mr: d, ta: translit(d, 'ta'), kn: translit(d, 'kn'), ml: translit(d, 'ml'), bn: translit(d, 'bn'), gu: translit(d, 'gu'), ...extra };
}
const list = (rows) => rows.map(([en, te, dev]) => all(en, te, dev));

const TITHI_15 = [['Pratipada', 'పాడ్యమి', 'प्रतिपदा'], ['Dwitiya', 'విదియ', 'द्वितीया'], ['Tritiya', 'తదియ', 'तृतीया'], ['Chaturthi', 'చవితి', 'चतुर्थी'], ['Panchami', 'పంచమి', 'पञ्चमी'], ['Shashthi', 'షష్ఠి', 'षष्ठी'], ['Saptami', 'సప్తమి', 'सप्तमी'], ['Ashtami', 'అష్టమి', 'अष्टमी'], ['Navami', 'నవమి', 'नवमी'], ['Dashami', 'దశమి', 'दशमी'], ['Ekadashi', 'ఏకాదశి', 'एकादशी'], ['Dwadashi', 'ద్వాదశి', 'द्वादशी'], ['Trayodashi', 'త్రయోదశి', 'त्रयोदशी'], ['Chaturdashi', 'చతుర్దశి', 'चतुर्दशी']];
const TITHI = list([...TITHI_15, ['Pournami', 'పౌర్ణమి', 'पूर्णिमा'], ...TITHI_15, ['Amavasya', 'అమావాస్య', 'अमावस्या']]);

const NAKSHATRA = list([['Ashwini', 'అశ్విని', 'अश्विनी'], ['Bharani', 'భరణి', 'भरणी'], ['Krittika', 'కృత్తిక', 'कृत्तिका'], ['Rohini', 'రోహిణి', 'रोहिणी'], ['Mrigashira', 'మృగశిర', 'मृगशिरा'], ['Ardra', 'ఆర్ద్ర', 'आर्द्रा'], ['Punarvasu', 'పునర్వసు', 'पुनर्वसु'], ['Pushya', 'పుష్యమి', 'पुष्य'], ['Ashlesha', 'ఆశ్లేష', 'आश्लेषा'], ['Magha', 'మఖ', 'मघा'], ['Purva Phalguni', 'పుబ్బ', 'पूर्वफाल्गुनी'], ['Uttara Phalguni', 'ఉత్తర', 'उत्तरफाल्गुनी'], ['Hasta', 'హస్త', 'हस्त'], ['Chitra', 'చిత్త', 'चित्रा'], ['Swati', 'స్వాతి', 'स्वाती'], ['Vishakha', 'విశాఖ', 'विशाखा'], ['Anuradha', 'అనూరాధ', 'अनुराधा'], ['Jyeshtha', 'జ్యేష్ఠ', 'ज्येष्ठा'], ['Mula', 'మూల', 'मूल'], ['Purva Ashadha', 'పూర్వాషాఢ', 'पूर्वाषाढा'], ['Uttara Ashadha', 'ఉత్తరాషాఢ', 'उत्तराषाढा'], ['Shravana', 'శ్రవణం', 'श्रवण'], ['Dhanishtha', 'ధనిష్ఠ', 'धनिष्ठा'], ['Shatabhisha', 'శతభిషం', 'शतभिषा'], ['Purva Bhadrapada', 'పూర్వాభాద్ర', 'पूर्वभाद्रपदा'], ['Uttara Bhadrapada', 'ఉత్తరాభాద్ర', 'उत्तरभाद्रपदा'], ['Revati', 'రేవతి', 'रेवती']]);

const YOGA = list([['Vishkambha', 'విష్కంభ', 'विष्कम्भ'], ['Priti', 'ప్రీతి', 'प्रीति'], ['Ayushman', 'ఆయుష్మాన్', 'आयुष्मान्'], ['Saubhagya', 'సౌభాగ్య', 'सौभाग्य'], ['Shobhana', 'శోభన', 'शोभन'], ['Atiganda', 'అతిగండ', 'अतिगण्ड'], ['Sukarma', 'సుకర్మ', 'सुकर्मा'], ['Dhriti', 'ధృతి', 'धृति'], ['Shula', 'శూల', 'शूल'], ['Ganda', 'గండ', 'गण्ड'], ['Vriddhi', 'వృద్ధి', 'वृद्धि'], ['Dhruva', 'ధ్రువ', 'ध्रुव'], ['Vyaghata', 'వ్యాఘాత', 'व्याघात'], ['Harshana', 'హర్షణ', 'हर्षण'], ['Vajra', 'వజ్ర', 'वज्र'], ['Siddhi', 'సిద్ధి', 'सिद्धि'], ['Vyatipata', 'వ్యతీపాత', 'व्यतीपात'], ['Variyan', 'వరీయాన్', 'वरीयान्'], ['Parigha', 'పరిఘ', 'परिघ'], ['Shiva', 'శివ', 'शिव'], ['Siddha', 'సిద్ధ', 'सिद्ध'], ['Sadhya', 'సాధ్య', 'साध्य'], ['Shubha', 'శుభ', 'शुभ'], ['Shukla', 'శుక్ల', 'शुक्ल'], ['Brahma', 'బ్రహ్మ', 'ब्रह्म'], ['Indra', 'ఐంద్ర', 'इन्द्र'], ['Vaidhriti', 'వైధృతి', 'वैधृति']]);

const MOVABLE = list([['Bava', 'బవ', 'बव'], ['Balava', 'బాలవ', 'बालव'], ['Kaulava', 'కౌలవ', 'कौलव'], ['Taitila', 'తైతుల', 'तैतिल'], ['Gara', 'గరజ', 'गर'], ['Vanija', 'వణిజ', 'वणिज'], ['Vishti (Bhadra)', 'భద్ర (విష్టి)', 'विष्टि (भद्रा)']]);
const FIXED = list([['Kimstughna', 'కింస్తుఘ్న', 'किंस्तुघ्न'], ['Shakuni', 'శకుని', 'शकुनि'], ['Chatushpada', 'చతుష్పాద', 'चतुष्पाद'], ['Naga', 'నాగవ', 'नाग']]);
// 60 half-tithis in a lunar month
const karana = (k) => (k === 0 ? FIXED[0] : k >= 57 ? FIXED[k - 56] : MOVABLE[(k - 1) % 7]);

const MASA = list([['Chaitra', 'చైత్రం', 'चैत्र'], ['Vaishakha', 'వైశాఖం', 'वैशाख'], ['Jyeshtha', 'జ్యేష్ఠం', 'ज्येष्ठ'], ['Ashadha', 'ఆషాఢం', 'आषाढ'], ['Shravana', 'శ్రావణం', 'श्रावण'], ['Bhadrapada', 'భాద్రపదం', 'भाद्रपद'], ['Ashvayuja', 'ఆశ్వయుజం', 'आश्विन'], ['Kartika', 'కార్తీకం', 'कार्तिक'], ['Margashirsha', 'మార్గశిరం', 'मार्गशीर्ष'], ['Pausha', 'పుష్యం', 'पौष'], ['Magha', 'మాఘం', 'माघ'], ['Phalguna', 'ఫాల్గుణం', 'फाल्गुन']]);

const SAMVATSARA = list([['Prabhava', 'ప్రభవ'], ['Vibhava', 'విభవ'], ['Shukla', 'శుక్ల'], ['Pramoduta', 'ప్రమోదూత'], ['Prajotpatti', 'ప్రజోత్పత్తి'], ['Angirasa', 'ఆంగీరస'], ['Srimukha', 'శ్రీముఖ'], ['Bhava', 'భావ'], ['Yuva', 'యువ'], ['Dhatu', 'ధాత'], ['Ishvara', 'ఈశ్వర'], ['Bahudhanya', 'బహుధాన్య'], ['Pramathi', 'ప్రమాథి'], ['Vikrama', 'విక్రమ'], ['Vrisha', 'వృష'], ['Chitrabhanu', 'చిత్రభాను'], ['Svabhanu', 'స్వభాను'], ['Tarana', 'తారణ'], ['Parthiva', 'పార్థివ'], ['Vyaya', 'వ్యయ'], ['Sarvajit', 'సర్వజిత్'], ['Sarvadhari', 'సర్వధారి'], ['Virodhi', 'విరోధి'], ['Vikriti', 'వికృతి'], ['Khara', 'ఖర'], ['Nandana', 'నందన'], ['Vijaya', 'విజయ'], ['Jaya', 'జయ'], ['Manmatha', 'మన్మథ'], ['Durmukhi', 'దుర్ముఖి'], ['Hevilambi', 'హేవిళంబి'], ['Vilambi', 'విళంబి'], ['Vikari', 'వికారి'], ['Sharvari', 'శార్వరి'], ['Plava', 'ప్లవ'], ['Shubhakritu', 'శుభకృతు'], ['Shobhakritu', 'శోభకృతు'], ['Krodhi', 'క్రోధి'], ['Vishvavasu', 'విశ్వావసు'], ['Parabhava', 'పరాభవ'], ['Plavanga', 'ప్లవంగ'], ['Kilaka', 'కీలక'], ['Saumya', 'సౌమ్య'], ['Sadharana', 'సాధారణ'], ['Virodhikritu', 'విరోధికృతు'], ['Paridhavi', 'పరిధావి'], ['Pramadicha', 'ప్రమాదీచ'], ['Ananda', 'ఆనంద'], ['Rakshasa', 'రాక్షస'], ['Nala', 'నల'], ['Pingala', 'పింగళ'], ['Kalayukti', 'కాళయుక్తి'], ['Siddharthi', 'సిద్ధార్థి'], ['Raudri', 'రౌద్రి'], ['Durmati', 'దుర్మతి'], ['Dundubhi', 'దుందుభి'], ['Rudhirodgari', 'రుధిరోద్గారి'], ['Raktakshi', 'రక్తాక్షి'], ['Krodhana', 'క్రోధన'], ['Akshaya', 'అక్షయ']]);

const WEEKDAYS = {
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  mr: ['रविवार', 'सोमवार', 'मंगळवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  ta: ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'],
  kn: ['ಭಾನುವಾರ', 'ಸೋಮವಾರ', 'ಮಂಗಳವಾರ', 'ಬುಧವಾರ', 'ಗುರುವಾರ', 'ಶುಕ್ರವಾರ', 'ಶನಿವಾರ'],
  ml: ['ഞായർ', 'തിങ്കൾ', 'ചൊവ്വ', 'ബുധൻ', 'വ്യാഴം', 'വെള്ളി', 'ശനി'],
  bn: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'],
  gu: ['રવિવાર', 'સોમવાર', 'મંગળવાર', 'બુધવાર', 'ગુરુવાર', 'શુક્રવાર', 'શનિવાર'],
};
const VARA = [
  ['Sunday', 'Ravivara', 'ఆదివారం', 'sun'], ['Monday', 'Somavara', 'సోమవారం', 'moon'], ['Tuesday', 'Mangalavara', 'మంగళవారం', 'mars'],
  ['Wednesday', 'Budhavara', 'బుధవారం', 'mercury'], ['Thursday', 'Guruvara', 'గురువారం', 'jupiter'], ['Friday', 'Shukravara', 'శుక్రవారం', 'venus'], ['Saturday', 'Shanivara', 'శనివారం', 'saturn'],
].map(([en, sa, te, lord], i) => ({ en, sa, te, lord, ...Object.fromEntries(Object.entries(WEEKDAYS).map(([l, w]) => [l, w[i]])) }));
const AYANA = { uttara: all('Uttarayana', 'ఉత్తరాయణం', 'उत्तरायण'), dakshina: all('Dakshinayana', 'దక్షిణాయణం', 'दक्षिणायन') };
const RITU = list([['Vasanta Ritu', 'వసంత ఋతువు', 'वसन्त ऋतु'], ['Grishma Ritu', 'గ్రీష్మ ఋతువు', 'ग्रीष्म ऋतु'], ['Varsha Ritu', 'వర్ష ఋతువు', 'वर्षा ऋतु'], ['Sharad Ritu', 'శరదృతువు', 'शरद् ऋतु'], ['Hemanta Ritu', 'హేమంత ఋతువు', 'हेमन्त ऋतु'], ['Shishira Ritu', 'శిశిర ఋతువు', 'शिशिर ऋतु']]);
const PAKSHA = { shukla: all('Shukla Paksha', 'శుక్ల పక్షం', 'शुक्ल पक्ष'), krishna: all('Krishna Paksha', 'కృష్ణ పక్షం', 'कृष्ण पक्ष') };
const RASHI = [
  ['Mesha', 'Aries', 'మేషం', 'मेष', '♈', 'mars'], ['Vrishabha', 'Taurus', 'వృషభం', 'वृषभ', '♉', 'venus'], ['Mithuna', 'Gemini', 'మిథునం', 'मिथुन', '♊', 'mercury'],
  ['Karka', 'Cancer', 'కర్కాటకం', 'कर्क', '♋', 'moon'], ['Simha', 'Leo', 'సింహం', 'सिंह', '♌', 'sun'], ['Kanya', 'Virgo', 'కన్య', 'कन्या', '♍', 'mercury'],
  ['Tula', 'Libra', 'తుల', 'तुला', '♎', 'venus'], ['Vrishchika', 'Scorpio', 'వృశ్చికం', 'वृश्चिक', '♏', 'mars'], ['Dhanu', 'Sagittarius', 'ధనుస్సు', 'धनु', '♐', 'jupiter'],
  ['Makara', 'Capricorn', 'మకరం', 'मकर', '♑', 'saturn'], ['Kumbha', 'Aquarius', 'కుంభం', 'कुम्भ', '♒', 'saturn'], ['Meena', 'Pisces', 'మీనం', 'मीन', '♓', 'jupiter'],
].map(([en, west, te, dev, symbol, lord]) => all(en, te, dev, { west, symbol, lord }));
// 1-based eighth of the day, Sunday first
const RAHU = [8, 2, 7, 5, 6, 4, 3];
const YAMA = [5, 4, 3, 2, 1, 7, 6];
const GULIKA = [7, 6, 5, 4, 3, 2, 1];
// day ('d') or night ('n') muhurta numbers (1-15)
const DURMUHURTA = [[['d', 14]], [['d', 9], ['d', 12]], [['d', 4], ['n', 7]], [['d', 8]], [['d', 6], ['d', 12]], [['d', 4], ['d', 9]], [['d', 1], ['d', 2]]];
// ghatis (of 60) from the start of each nakshatra
const VARJYAM_GHATI = [50, 24, 30, 40, 14, 21, 30, 20, 32, 30, 20, 18, 21, 20, 14, 14, 10, 14, 56, 24, 20, 10, 10, 18, 16, 24, 30];
const AMRIT_GHATI = [42, 48, 54, 52, 38, 35, 54, 44, 56, 54, 44, 42, 45, 44, 38, 38, 34, 38, 44, 48, 44, 34, 34, 42, 40, 48, 54];
// worship of the weekday, in every language
const WORSHIP = [
  { en: 'Surya Namaskaram & Aditya Hrudayam', te: 'సూర్య నమస్కారం • ఆదిత్య హృదయం', hi: 'सूर्य नमस्कार व आदित्य हृदयम्', mr: 'सूर्यनमस्कार व आदित्य हृदय', ta: 'சூரிய நமஸ்காரம் • ஆதித்ய ஹ்ருதயம்', kn: 'ಸೂರ್ಯ ನಮಸ್ಕಾರ • ಆದಿತ್ಯ ಹೃದಯ', ml: 'സൂര്യ നമസ്കാരം • ആദിത്യ ഹൃദയം', bn: 'সূর্য প্রণাম ও আদিত্য হৃদয়', gu: 'સૂર્ય નમસ્કાર અને આદિત્ય હૃદય' },
  { en: 'Lord Shiva Abhishekam & Somavara Vratam', te: 'శివ అభిషేకం • సోమవార వ్రతం', hi: 'शिव अभिषेक व सोमवार व्रत', mr: 'शिव अभिषेक व सोमवार व्रत', ta: 'சிவ அபிஷேகம் • சோமவார விரதம்', kn: 'ಶಿವ ಅಭಿಷೇಕ • ಸೋಮವಾರ ವ್ರತ', ml: 'ശിവ അഭിഷേകം • തിങ്കളാഴ്ച വ്രതം', bn: 'শিব অভিষেক ও সোমবার ব্রত', gu: 'શિવ અભિષેક અને સોમવાર વ્રત' },
  { en: 'Sri Hanuman, Subrahmanya & Durga Puja', te: 'హనుమాన్ • సుబ్రహ్మణ్య • దుర్గా పూజ', hi: 'हनुमान, सुब्रह्मण्य व दुर्गा पूजा', mr: 'हनुमान, सुब्रह्मण्य व दुर्गा पूजा', ta: 'அனுமன் • முருகன் • துர்கை பூஜை', kn: 'ಹನುಮಾನ್ • ಸುಬ್ರಹ್ಮಣ್ಯ • ದುರ್ಗಾ ಪೂಜೆ', ml: 'ഹനുമാൻ • സുബ്രഹ്മണ്യൻ • ദുർഗ്ഗാ പൂജ', bn: 'হনুমান, কার্তিক ও দুর্গা পূজা', gu: 'હનુમાન, સુબ્રહ્મણ્ય અને દુર્ગા પૂજા' },
  { en: 'Sri Ganesha & Vishnu Archana', te: 'గణపతి • విష్ణు అర్చన', hi: 'गणेश व विष्णु अर्चना', mr: 'गणपती व विष्णू अर्चना', ta: 'விநாயகர் • விஷ்ணு அர்ச்சனை', kn: 'ಗಣೇಶ • ವಿಷ್ಣು ಅರ್ಚನೆ', ml: 'ഗണപതി • വിഷ്ണു അർച്ചന', bn: 'গণেশ ও বিষ্ণু অর্চনা', gu: 'ગણેશ અને વિષ્ણુ અર્ચના' },
  { en: 'Sri Dattatreya, Brihaspati & Guru Vandana', te: 'దత్తాత్రేయ • బృహస్పతి • గురు వందనం', hi: 'दत्तात्रेय, बृहस्पति व गुरु वंदना', mr: 'दत्तात्रेय, बृहस्पती व गुरु वंदना', ta: 'தத்தாத்ரேயர் • குரு வந்தனம்', kn: 'ದತ್ತಾತ್ರೇಯ • ಬೃಹಸ್ಪತಿ • ಗುರು ವಂದನೆ', ml: 'ദത്താത്രേയൻ • ബൃഹസ്പതി • ഗുരു വന്ദനം', bn: 'দত্তাত্রেয়, বৃহস্পতি ও গুরু বন্দনা', gu: 'દત્તાત્રેય, બૃહસ્પતિ અને ગુરુ વંદના' },
  { en: 'Sri Lakshmi & Devi Kumkumarchana', te: 'లక్ష్మీ • దేవి కుంకుమార్చన', hi: 'लक्ष्मी व देवी कुंकुमार्चन', mr: 'लक्ष्मी व देवी कुंकुमार्चन', ta: 'லட்சுமி • அம்மன் குங்கும அர்ச்சனை', kn: 'ಲಕ್ಷ್ಮೀ • ದೇವಿ ಕುಂಕುಮಾರ್ಚನೆ', ml: 'ലക്ഷ്മി • ദേവി കുങ്കുമാർച്ചന', bn: 'লক্ষ্মী ও দেবী কুমকুম অর্চনা', gu: 'લક્ષ્મી અને દેવી કુમકુમ અર્ચના' },
  { en: 'Sri Venkateswara & Shani Deva Puja', te: 'వేంకటేశ్వర • శని దేవ పూజ', hi: 'वेंकटेश्वर व शनिदेव पूजा', mr: 'वेंकटेश्वर व शनिदेव पूजा', ta: 'வெங்கடேஸ்வரர் • சனி பகவான் பூஜை', kn: 'ವೆಂಕಟೇಶ್ವರ • ಶನಿ ದೇವ ಪೂಜೆ', ml: 'വെങ്കിടേശ്വരൻ • ശനി ദേവ പൂജ', bn: 'বেঙ্কটেশ্বর ও শনিদেব পূজা', gu: 'વેંકટેશ્વર અને શનિદેવ પૂજા' },
];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

module.exports = { translit, all, TITHI, NAKSHATRA, YOGA, karana, MASA, SAMVATSARA, VARA, AYANA, RITU, PAKSHA, RASHI, RAHU, YAMA, GULIKA, DURMUHURTA, VARJYAM_GHATI, AMRIT_GHATI, WORSHIP, MONTHS_SHORT };
