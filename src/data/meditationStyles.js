// Starter meditation styles, added once when the collection is empty. Admins add, edit and remove the rest.
// batch: starters added in a later update reach existing databases once (see seed/referenceData.js)
const S = (key, sortOrder, name, description, tr, about = '', batch = 1) => ({ key, sortOrder, name, description, about, batch, translations: Object.fromEntries(Object.entries(tr).map(([l, [n, d]]) => [l, { name: n, description: d }])) });

module.exports = [
  S('soHum', 1, 'Om So Hum Pranayama', 'Slow breathing with the So Hum chant', {
    te: ['ఓం సోహం ప్రాణాయామం', 'సోహం జపంతో నెమ్మదిగా శ్వాస'], hi: ['ॐ सो हम प्राणायाम', 'सो हम जप के साथ धीमी सांस'],
    ta: ['ஓம் சோஹம் பிராணாயாமம்', 'சோஹம் ஜபத்துடன் மெதுவான மூச்சு'], kn: ['ಓಂ ಸೋಹಂ ಪ್ರಾಣಾಯಾಮ', 'ಸೋಹಂ ಜಪದೊಂದಿಗೆ ನಿಧಾನ ಉಸಿರಾಟ'],
    ml: ['ഓം സോഹം പ്രാണായാമം', 'സോഹം ജപത്തോടെ പതുക്കെയുള്ള ശ്വാസം'], mr: ['ॐ सोहम प्राणायाम', 'सोहम जपासह हळू श्वास'],
    bn: ['ওঁ সোহম প্রাণায়াম', 'সোহম জপের সাথে ধীর শ্বাস'], gu: ['ૐ સોહમ પ્રાણાયામ', 'સોહમ જપ સાથે ધીમો શ્વાસ'],
  }, 'So Hum means "I am That". Sit with a straight back and breathe slowly through the nose. Silently hear "So" as you breathe in and "Hum" as you breathe out. When the mind wanders, gently come back to the breath and the sound.'),
  S('heart', 2, 'Heartfulness Dhyana', 'Silent stillness, attention on the heart', {
    te: ['హార్ట్‌ఫుల్‌నెస్ ధ్యానం', 'హృదయంపై దృష్టితో మౌన నిశ్చలత'], hi: ['हार्टफुलनेस ध्यान', 'हृदय पर ध्यान के साथ मौन स्थिरता'],
    ta: ['ஹார்ட்ஃபுல்னெஸ் தியானம்', 'இதயத்தில் கவனத்துடன் மௌன நிலை'], kn: ['ಹಾರ್ಟ್‌ಫುಲ್‌ನೆಸ್ ಧ್ಯಾನ', 'ಹೃದಯದ ಮೇಲೆ ಗಮನದೊಂದಿಗೆ ಮೌನ ಸ್ಥಿರತೆ'],
    ml: ['ഹാർട്ട്ഫുൾനെസ് ധ്യാനം', 'ഹൃദയത്തിൽ ശ്രദ്ധയോടെ മൗനം'], mr: ['हार्टफुलनेस ध्यान', 'हृदयावर लक्ष ठेवून मौन स्थिरता'],
    bn: ['হার্টফুলনেস ধ্যান', 'হৃদয়ে মনোযোগ রেখে নীরব স্থিরতা'], gu: ['હાર્ટફુલનેસ ધ્યાન', 'હૃદય પર ધ્યાન રાખી મૌન સ્થિરતા'],
  }, "Heartfulness is a simple sitting practice. Close your eyes, relax the body and rest your attention lightly on the heart. Imagine a source of light there. Don't force it; when thoughts come, let them pass and return to the heart."),
  S('sandhya', 3, 'Evening Sandhya Calm', 'Let go of the day before evening prayer', {
    te: ['సంధ్యా ప్రశాంతి', 'సాయంత్ర పూజకు ముందు రోజును వదిలేయండి'], hi: ['संध्या शांति', 'शाम की प्रार्थना से पहले दिन को छोड़ें'],
    ta: ['மாலை சந்தியா அமைதி', 'மாலை வழிபாட்டிற்கு முன் நாளை விடுங்கள்'], kn: ['ಸಂಧ್ಯಾ ಶಾಂತಿ', 'ಸಂಜೆಯ ಪೂಜೆಗೆ ಮೊದಲು ದಿನವನ್ನು ಬಿಡಿ'],
    ml: ['സന്ധ്യാ ശാന്തി', 'സന്ധ്യാപ്രാർത്ഥനയ്ക്ക് മുമ്പ് ദിവസം വിട്ടുകളയുക'], mr: ['संध्याकाळची शांती', 'संध्याकाळच्या प्रार्थनेपूर्वी दिवस सोडून द्या'],
    bn: ['সন্ধ্যার শান্তি', 'সন্ধ্যা প্রার্থনার আগে দিনটা ছেড়ে দিন'], gu: ['સંધ્યા શાંતિ', 'સાંજની પ્રાર્થના પહેલાં દિવસ છોડી દો'],
  }, 'Sandhya is the meeting of day and night, a traditional time for prayer. Sit quietly, let the events of the day pass through the mind without holding on to them, and breathe slowly. End with a short prayer or by lighting a lamp.'),
  S('nadiShodhana', 4, 'Nadi Shodhana Pranayama', 'Alternate nostril breathing to balance the mind', {
    te: ['నాడీ శోధన ప్రాణాయామం', 'మనసును సమతుల్యం చేసే అనులోమ విలోమ శ్వాస'], hi: ['नाड़ी शोधन प्राणायाम', 'मन को संतुलित करने वाली अनुलोम-विलोम श्वास'],
    ta: ['நாடி சோதனா பிராணாயாமம்', 'மனதை சமநிலைப்படுத்தும் மாற்று நாசி மூச்சு'], kn: ['ನಾಡಿ ಶೋಧನ ಪ್ರಾಣಾಯಾಮ', 'ಮನಸ್ಸನ್ನು ಸಮತೋಲನಗೊಳಿಸುವ ಅನುಲೋಮ ವಿಲೋಮ ಉಸಿರಾಟ'],
    ml: ['നാഡീ ശോധന പ്രാണായാമം', 'മനസ്സിനെ സമനിലയിലാക്കുന്ന ഒന്നിടവിട്ട നാസികാശ്വാസം'], mr: ['नाडी शोधन प्राणायाम', 'मन संतुलित करणारा अनुलोम-विलोम श्वास'],
    bn: ['নাড়ী শোধন প্রাণায়াম', 'মনকে ভারসাম্যে আনা অনুলোম-বিলোম শ্বাস'], gu: ['નાડી શોધન પ્રાણાયામ', 'મનને સંતુલિત કરતો અનુલોમ-વિલોમ શ્વાસ'],
  }, 'Close the right nostril with the thumb and breathe in through the left. Close the left with the ring finger, open the right and breathe out. Breathe in through the right, switch, and breathe out through the left. That is one round. Keep the breath slow and never strain.'),
  S('bhramari', 5, 'Bhramari Pranayama', 'Humming bee breath that quiets the mind', {
    te: ['భ్రామరీ ప్రాణాయామం', 'మనసును ప్రశాంతం చేసే తుమ్మెద శ్వాస'], hi: ['भ्रामरी प्राणायाम', 'मन को शांत करने वाली भ्रमर गुंजन श्वास'],
    ta: ['பிராமரி பிராணாயாமம்', 'மனதை அமைதிப்படுத்தும் வண்டு ரீங்கார மூச்சு'], kn: ['ಭ್ರಾಮರಿ ಪ್ರಾಣಾಯಾಮ', 'ಮನಸ್ಸನ್ನು ಶಾಂತಗೊಳಿಸುವ ದುಂಬಿ ಝೇಂಕಾರ ಉಸಿರಾಟ'],
    ml: ['ഭ്രാമരീ പ്രാണായാമം', 'മനസ്സിനെ ശാന്തമാക്കുന്ന വണ്ടിൻ മൂളൽ ശ്വാസം'], mr: ['भ्रामरी प्राणायाम', 'मन शांत करणारा भ्रमर गुंजन श्वास'],
    bn: ['ভ্রামরী প্রাণায়াম', 'মন শান্ত করা ভ্রমর গুঞ্জন শ্বাস'], gu: ['ભ્રામરી પ્રાણાયામ', 'મનને શાંત કરતો ભ્રમર ગુંજન શ્વાસ'],
  }, 'Sit comfortably and close the ears gently with the thumbs. Breathe in deeply, then breathe out slowly while making a soft, steady humming sound like a bee. Feel the vibration in the head. Repeat 5 to 10 times, then sit in silence.'),
  S('omkar', 6, 'Omkar Dhyana', 'Chant Om aloud, then rest in its silence', {
    te: ['ఓంకార ధ్యానం', 'ఓం ను గట్టిగా జపించి, దాని మౌనంలో విశ్రమించండి'], hi: ['ओंकार ध्यान', 'ॐ का उच्चारण करें, फिर उसकी शांति में ठहरें'],
    ta: ['ஓங்கார தியானம்', 'ஓம் என்று உச்சரித்து, அதன் மௌனத்தில் ஓய்வெடுங்கள்'], kn: ['ಓಂಕಾರ ಧ್ಯಾನ', 'ಓಂ ಅನ್ನು ಉಚ್ಚರಿಸಿ, ಅದರ ಮೌನದಲ್ಲಿ ನೆಲೆಸಿ'],
    ml: ['ഓങ്കാര ധ്യാനം', 'ഓം ഉച്ചരിച്ച് അതിന്റെ മൗനത്തിൽ വിശ്രമിക്കുക'], mr: ['ओंकार ध्यान', 'ॐ चा उच्चार करा, मग त्याच्या शांततेत स्थिर व्हा'],
    bn: ['ওঙ্কার ধ্যান', 'ওঁ উচ্চারণ করুন, তারপর তার নীরবতায় থাকুন'], gu: ['ઓંકાર ધ્યાન', 'ૐ નો ઉચ્ચાર કરો, પછી તેની શાંતિમાં સ્થિર થાઓ'],
  }, 'Breathe in deeply and chant Om on the out-breath, letting the sound move from A to U to a long M. Chant 3, 7 or 21 times. Then stop chanting and sit in the silence that follows, noticing the stillness.'),
  S('trataka', 7, 'Trataka (Candle Gazing)', 'Steady gaze on a lamp flame to build focus', {
    te: ['త్రాటకం (దీప దర్శనం)', 'ఏకాగ్రత కోసం దీప జ్వాలపై స్థిర దృష్టి'], hi: ['त्राटक (दीप दर्शन)', 'एकाग्रता के लिए दीपक की लौ पर स्थिर दृष्टि'],
    ta: ['திராடகம் (தீப தரிசனம்)', 'கவனத்தை வளர்க்க தீபச் சுடரில் நிலையான பார்வை'], kn: ['ತ್ರಾಟಕ (ದೀಪ ದರ್ಶನ)', 'ಏಕಾಗ್ರತೆಗಾಗಿ ದೀಪದ ಜ್ವಾಲೆಯ ಮೇಲೆ ಸ್ಥಿರ ದೃಷ್ಟಿ'],
    ml: ['ത്രാടകം (ദീപ ദർശനം)', 'ഏകാഗ്രതയ്ക്കായി ദീപജ്വാലയിൽ സ്ഥിരമായ നോട്ടം'], mr: ['त्राटक (दीप दर्शन)', 'एकाग्रतेसाठी दिव्याच्या ज्योतीवर स्थिर दृष्टी'],
    bn: ['ত্রাটক (দীপ দর্শন)', 'মনোযোগের জন্য প্রদীপের শিখায় স্থির দৃষ্টি'], gu: ['ત્રાટક (દીપ દર્શન)', 'એકાગ્રતા માટે દીવાની જ્યોત પર સ્થિર દ્રષ્ટિ'],
  }, "Place a lit lamp or candle at eye level about an arm's length away. Gaze at the flame without blinking for as long as is comfortable, then close the eyes and watch the after-image. Stop if the eyes water or feel strained. Not for people with eye conditions or epilepsy."),
  S('yogaNidra', 8, 'Yoga Nidra', 'Guided deep rest, lying down and relaxing each part of the body', {
    te: ['యోగ నిద్ర', 'పడుకుని, శరీరంలోని ప్రతి భాగాన్నీ విశ్రాంతిపరిచే గాఢ విశ్రాంతి'], hi: ['योग निद्रा', 'लेटकर शरीर के हर अंग को शिथिल करने वाला गहरा विश्राम'],
    ta: ['யோக நித்திரை', 'படுத்தபடி உடலின் ஒவ்வொரு பகுதியையும் தளர்த்தும் ஆழ்ந்த ஓய்வு'], kn: ['ಯೋಗ ನಿದ್ರೆ', 'ಮಲಗಿ ದೇಹದ ಪ್ರತಿ ಭಾಗವನ್ನು ಸಡಿಲಗೊಳಿಸುವ ಆಳವಾದ ವಿಶ್ರಾಂತಿ'],
    ml: ['യോഗ നിദ്ര', 'കിടന്നുകൊണ്ട് ശരീരത്തിന്റെ ഓരോ ഭാഗവും അയയ്ക്കുന്ന ആഴത്തിലുള്ള വിശ്രമം'], mr: ['योग निद्रा', 'झोपून शरीराचा प्रत्येक भाग सैल करणारी गाढ विश्रांती'],
    bn: ['যোগ নিদ্রা', 'শুয়ে শরীরের প্রতিটি অংশ শিথিল করা গভীর বিশ্রাম'], gu: ['યોગ નિદ્રા', 'સૂઈને શરીરના દરેક અંગને શિથિલ કરતો ઊંડો આરામ'],
  }, 'Lie on your back with the arms by your sides. Follow the voice or move your attention slowly through each part of the body, from the right thumb to the toes, relaxing each one. Stay aware without falling asleep. 20 to 30 minutes is usual.'),
  // added later (batch 2): reach existing databases once
  S('isha', 9, 'Isha Kriya', 'A short guided meditation from Isha Foundation', {
    te: ['ఈశా క్రియ', 'ఈశా ఫౌండేషన్ నుండి చిన్న మార్గదర్శక ధ్యానం'], hi: ['ईशा क्रिया', 'ईशा फाउंडेशन का एक छोटा निर्देशित ध्यान'],
    ta: ['ஈஷா க்ரியா', 'ஈஷா அறக்கட்டளையின் சிறிய வழிகாட்டப்பட்ட தியானம்'], kn: ['ಈಶ ಕ್ರಿಯಾ', 'ಈಶ ಫೌಂಡೇಶನ್‌ನ ಸಣ್ಣ ಮಾರ್ಗದರ್ಶಿತ ಧ್ಯಾನ'],
    ml: ['ഈശ ക്രിയ', 'ഈശ ഫൗണ്ടേഷന്റെ ചെറിയ മാർഗനിർദേശിത ധ്യാനം'], mr: ['ईशा क्रिया', 'ईशा फाउंडेशनचे छोटे मार्गदर्शित ध्यान'],
    bn: ['ঈশা ক্রিয়া', 'ঈশা ফাউন্ডেশনের একটি ছোট নির্দেশিত ধ্যান'], gu: ['ઈશા ક્રિયા', 'ઈશા ફાઉન્ડેશનનું ટૂંકું માર્ગદર્શિત ધ્યાન'],
  }, 'Isha Kriya is a guided meditation of about 12 minutes offered free by Isha Foundation (Sadhguru). Sitting with the spine erect, you breathe slowly while holding the thought "I am not the body, I am not even the mind", then chant a long "Aaa" sound, and finally sit still. Follow the official guided recording from Isha Foundation for the exact instructions. It is usually practised twice a day.', 2),
  S('artOfLiving', 10, 'Art of Living Breathwork', 'Rhythmic breathing from The Art of Living', {
    te: ['ఆర్ట్ ఆఫ్ లివింగ్ శ్వాస సాధన', 'ది ఆర్ట్ ఆఫ్ లివింగ్ నుండి లయబద్ధమైన శ్వాస'], hi: ['आर्ट ऑफ़ लिविंग श्वास साधना', 'द आर्ट ऑफ़ लिविंग की लयबद्ध श्वास'],
    ta: ['ஆர்ட் ஆஃப் லிவிங் மூச்சுப் பயிற்சி', 'தி ஆர்ட் ஆஃப் லிவிங்கின் தாள மூச்சு'], kn: ['ಆರ್ಟ್ ಆಫ್ ಲಿವಿಂಗ್ ಉಸಿರಾಟ ಸಾಧನೆ', 'ದಿ ಆರ್ಟ್ ಆಫ್ ಲಿವಿಂಗ್‌ನ ಲಯಬದ್ಧ ಉಸಿರಾಟ'],
    ml: ['ആർട്ട് ഓഫ് ലിവിംഗ് ശ്വാസ സാധന', 'ദി ആർട്ട് ഓഫ് ലിവിംഗിന്റെ താളാത്മക ശ്വാസം'], mr: ['आर्ट ऑफ लिव्हिंग श्वास साधना', 'द आर्ट ऑफ लिव्हिंगचा लयबद्ध श्वास'],
    bn: ['আর্ট অফ লিভিং শ্বাস সাধনা', 'দ্য আর্ট অফ লিভিং-এর ছন্দময় শ্বাস'], gu: ['આર્ટ ઓફ લિવિંગ શ્વાસ સાધના', 'ધ આર્ટ ઓફ લિવિંગનો લયબદ્ધ શ્વાસ'],
  }, 'The Art of Living, founded by Sri Sri Ravi Shankar, teaches Sudarshan Kriya, a rhythmic breathing technique in slow, medium and fast cycles, followed by rest. It is taught only in person by trained teachers in their courses, so use this time for gentle deep breathing and stillness, and learn the full kriya from an Art of Living teacher. They also teach Sahaj Samadhi, a mantra meditation.', 2),
  S('transcendental', 11, 'Transcendental Meditation', 'Effortless silent mantra meditation, 20 minutes twice a day', {
    te: ['ట్రాన్సెండెంటల్ మెడిటేషన్', 'శ్రమలేని మౌన మంత్ర ధ్యానం, రోజుకు రెండుసార్లు 20 నిమిషాలు'], hi: ['ट्रांसेंडेंटल मेडिटेशन', 'सहज मौन मंत्र ध्यान, दिन में दो बार 20 मिनट'],
    ta: ['ட்ரான்சென்டென்டல் மெடிடேஷன்', 'சிரமமற்ற மௌன மந்திர தியானம், நாளுக்கு இருமுறை 20 நிமிடம்'], kn: ['ಟ್ರಾನ್ಸೆಂಡೆಂಟಲ್ ಮೆಡಿಟೇಶನ್', 'ಸಲೀಸಾದ ಮೌನ ಮಂತ್ರ ಧ್ಯಾನ, ದಿನಕ್ಕೆ ಎರಡು ಬಾರಿ 20 ನಿಮಿಷ'],
    ml: ['ട്രാൻസെൻഡെന്റൽ മെഡിറ്റേഷൻ', 'ആയാസരഹിതമായ മൗന മന്ത്ര ധ്യാനം, ദിവസം രണ്ടുതവണ 20 മിനിറ്റ്'], mr: ['ट्रान्सेंडेंटल मेडिटेशन', 'सहज मौन मंत्र ध्यान, दिवसातून दोनदा 20 मिनिटे'],
    bn: ['ট্রান্সেনডেন্টাল মেডিটেশন', 'সহজ নীরব মন্ত্র ধ্যান, দিনে দুবার ২০ মিনিট'], gu: ['ટ્રાન્સેન્ડેન્ટલ મેડિટેશન', 'સહજ મૌન મંત્ર ધ્યાન, દિવસમાં બે વાર 20 મિનિટ'],
  }, 'Transcendental Meditation (TM) was brought to the world by Maharishi Mahesh Yogi. You sit comfortably with the eyes closed and silently repeat a personal mantra without effort or concentration, for about 20 minutes, twice a day. The mantra and method are given only by a certified TM teacher in a personal course, so learn it from them; until then, sit quietly for 20 minutes with closed eyes.', 2),
];

// Starter background sounds per style ('om' = built-in Om chant; others are devotion item slugs). Added once.
module.exports.STARTER_SOUNDS = {
  soHum: ['om', 'other_gayatri_surya'], heart: ['om'], sandhya: ['om', 'other_gayatri_surya'],
  nadiShodhana: ['om'], bhramari: ['om'], omkar: ['om'], trataka: ['om'], yogaNidra: ['om', 'bh_achyutam_keshavam'],
  isha: ['om', 'shiva_maha_mrityunjaya'], artOfLiving: ['om'], transcendental: ['om'],
};
