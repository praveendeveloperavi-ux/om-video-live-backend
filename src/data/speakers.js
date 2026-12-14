// Starter speaker profiles (added once). No photos, audio or links: the admin adds their photo and
// Spotify / YouTube links, and uploads only recordings they have permission to use. A speaker shows
// in the app once they have a link or a clip.
const T = (te, hi) => ({ te, hi });
module.exports = [
  {
    key: 'chaganti', sortOrder: 1,
    name: 'Sri Chaganti Koteswara Rao', title: 'Pravachana Kartha',
    bio: 'Telugu spiritual orator from Kakinada, Andhra Pradesh, known for his pravachanams on the Ramayanam, Mahabharatam, Bhagavatam, Shiva Puranam and other scriptures, explained in simple Telugu for families.',
    translations: T(
      { name: 'శ్రీ చాగంటి కోటేశ్వరరావు', title: 'ప్రవచనకర్త', bio: 'ఆంధ్రప్రదేశ్‌లోని కాకినాడకు చెందిన తెలుగు ఆధ్యాత్మిక ప్రవచనకర్త. రామాయణం, మహాభారతం, భాగవతం, శివపురాణం మొదలైన గ్రంథాలపై కుటుంబాలకు అర్థమయ్యే సరళమైన తెలుగులో చేసిన ప్రవచనాలకు ప్రసిద్ధులు.' },
      { name: 'श्री चागंटि कोटेश्वर राव', title: 'प्रवचनकर्ता', bio: 'आंध्र प्रदेश के काकिनाडा के तेलुगु आध्यात्मिक प्रवचनकर्ता, जो रामायण, महाभारत, भागवत, शिव पुराण आदि ग्रंथों पर सरल तेलुगु में दिए गए प्रवचनों के लिए जाने जाते हैं।' },
    ),
  },
  {
    key: 'garikipati', sortOrder: 2,
    name: 'Sri Garikipati Narasimha Rao', title: 'Avadhani and Pravachana Kartha',
    bio: 'Telugu scholar and avadhani, known for his Sahasravadhanam and for discourses on dharma, literature and everyday life. He received the Padma Shri in 2022.',
    translations: T(
      { name: 'శ్రీ గరికిపాటి నరసింహారావు', title: 'అవధాని, ప్రవచనకర్త', bio: 'తెలుగు పండితులు, అవధాని. సహస్రావధానానికి, ధర్మం, సాహిత్యం, నిత్యజీవితంపై ప్రవచనాలకు ప్రసిద్ధులు. 2022లో పద్మశ్రీ పురస్కారం అందుకున్నారు.' },
      { name: 'श्री गरिकिपाटि नरसिंह राव', title: 'अवधानी और प्रवचनकर्ता', bio: 'तेलुगु विद्वान और अवधानी, जो सहस्रावधानम् और धर्म, साहित्य तथा दैनिक जीवन पर प्रवचनों के लिए जाने जाते हैं। उन्हें 2022 में पद्मश्री मिला।' },
    ),
  },
  {
    key: 'samavedam', sortOrder: 3,
    name: 'Sri Samavedam Shanmukha Sarma', title: 'Scholar and Pravachana Kartha',
    bio: 'Telugu scholar, writer and film lyricist, known for his pravachanams on the Lalitha Sahasranamam, Shiva Puranam and other texts, and the founder of Rushipeetham.',
    translations: T(
      { name: 'శ్రీ సామవేదం షణ్ముఖ శర్మ', title: 'పండితులు, ప్రవచనకర్త', bio: 'తెలుగు పండితులు, రచయిత, సినీ గీత రచయిత. లలితా సహస్రనామం, శివపురాణం మొదలైన గ్రంథాలపై ప్రవచనాలకు ప్రసిద్ధులు. ఋషిపీఠం వ్యవస్థాపకులు.' },
      { name: 'श्री सामवेदम षण्मुख शर्मा', title: 'विद्वान और प्रवचनकर्ता', bio: 'तेलुगु विद्वान, लेखक और फ़िल्म गीतकार, जो ललिता सहस्रनाम, शिव पुराण आदि ग्रंथों पर प्रवचनों के लिए जाने जाते हैं, और ऋषिपीठम के संस्थापक हैं।' },
    ),
  },
];

// 3 starter pravachanams per speaker, as YouTube search links (no audio is copied into the app).
// Each opens YouTube's search results for that series. The admin can replace them with exact
// Spotify / YouTube episode links or with recordings they have permission to upload.
const yt = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q).replace(/%20/g, '+')}`;
const NOTE = 'Opens YouTube search results for this pravachanam.';
const NOTE_TE = 'ఈ ప్రవచనం కోసం YouTube శోధన ఫలితాలను తెరుస్తుంది.';
const C = (key, speaker, sortOrder, title, te, topic, q) => ({ key, speaker, sortOrder, title, topic, description: NOTE, externalUrl: yt(q), translations: { te: { title: te, description: NOTE_TE } } });
module.exports.CLIPS = [
  C('chaganti-sundarakanda', 'chaganti', 1, 'Sundarakanda Pravachanam', 'సుందరకాండ ప్రవచనం', 'ramayanam', 'Chaganti Koteswara Rao Sundarakanda pravachanam'),
  C('chaganti-bhagavatam', 'chaganti', 2, 'Srimad Bhagavatam Pravachanam', 'శ్రీమద్భాగవతం ప్రవచనం', 'bhagavatam', 'Chaganti Koteswara Rao Bhagavatam pravachanam'),
  C('chaganti-shivapuranam', 'chaganti', 3, 'Shiva Mahapuranam Pravachanam', 'శివ మహాపురాణం ప్రవచనం', 'puranas', 'Chaganti Koteswara Rao Shiva Mahapuranam pravachanam'),
  C('garikipati-mahabharatam', 'garikipati', 1, 'Mahabharatam Pravachanam', 'మహాభారతం ప్రవచనం', 'mahabharatam', 'Garikipati Narasimha Rao Mahabharatam pravachanam'),
  C('garikipati-navajeevana', 'garikipati', 2, 'Nava Jeevana Vedam', 'నవ జీవన వేదం', 'dharma', 'Garikipati Narasimha Rao Nava Jeevana Vedam'),
  C('garikipati-bhagavatam', 'garikipati', 3, 'Bhagavatam Pravachanam', 'భాగవతం ప్రవచనం', 'bhagavatam', 'Garikipati Narasimha Rao Bhagavatam pravachanam'),
  C('samavedam-lalitha', 'samavedam', 1, 'Lalitha Sahasranamam Pravachanam', 'లలితా సహస్రనామ ప్రవచనం', 'bhakti', 'Samavedam Shanmukha Sarma Lalitha Sahasranamam pravachanam'),
  C('samavedam-soundaryalahari', 'samavedam', 2, 'Soundarya Lahari Pravachanam', 'సౌందర్యలహరి ప్రవచనం', 'bhakti', 'Samavedam Shanmukha Sarma Soundarya Lahari pravachanam'),
  C('samavedam-shivapuranam', 'samavedam', 3, 'Shiva Puranam Pravachanam', 'శివపురాణం ప్రవచనం', 'puranas', 'Samavedam Shanmukha Sarma Shiva Puranam pravachanam'),
];

