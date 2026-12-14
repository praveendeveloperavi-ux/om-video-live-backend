// One starter entry per section, added once. Only well-known public facts: no phone numbers or timings
// that may change. The admin edits these and adds the rest.
module.exports = [
  {
    key: 'ramanasramam', category: 'ashram', sortOrder: 1,
    name: 'Sri Ramanasramam', kind: 'Ashram',
    description: 'The ashram of Bhagavan Sri Ramana Maharshi at the foot of the holy Arunachala hill in Tiruvannamalai. Devotees come for silent meditation, to visit the Maharshi\'s samadhi shrine and to walk giri pradakshina around Arunachala.',
    services: 'Meditation in the old hall\nSamadhi shrine of Sri Ramana Maharshi\nBookstall and library\nGiri pradakshina around Arunachala',
    address: 'Chengam Road, Tiruvannamalai', city: 'Tiruvannamalai', state: 'Tamil Nadu',
    lat: 12.2216, lng: 79.0624, website: 'https://www.sriramanamaharshi.org',
    translations: {
      te: { name: 'శ్రీ రమణాశ్రమం', kind: 'ఆశ్రమం', description: 'తిరువణ్ణామలైలో పవిత్ర అరుణాచల గిరి పాదాల వద్ద ఉన్న భగవాన్ శ్రీ రమణ మహర్షి ఆశ్రమం. భక్తులు మౌన ధ్యానం కోసం, మహర్షి సమాధి మందిర దర్శనం కోసం, అరుణాచల గిరి ప్రదక్షిణ కోసం వస్తారు.', services: 'పాత హాలులో ధ్యానం\nశ్రీ రమణ మహర్షి సమాధి మందిరం\nపుస్తకాల దుకాణం, గ్రంథాలయం\nఅరుణాచల గిరి ప్రదక్షిణ', address: 'చెంగం రోడ్, తిరువణ్ణామలై', city: 'తిరువణ్ణామలై' },
      hi: { name: 'श्री रमणाश्रमम्', kind: 'आश्रम', description: 'तिरुवन्नामलाई में पवित्र अरुणाचल पर्वत की तलहटी में भगवान श्री रमण महर्षि का आश्रम। भक्त मौन ध्यान, महर्षि के समाधि मंदिर के दर्शन और अरुणाचल की गिरि प्रदक्षिणा के लिए आते हैं।', city: 'तिरुवन्नामलाई' },
    },
  },
  {
    key: 'ttd-annaprasadam', category: 'annadanam', sortOrder: 1,
    name: 'Tarigonda Vengamamba Annaprasadam Complex (TTD)', kind: 'Free meals for pilgrims',
    description: 'Tirumala Tirupati Devasthanams serves free annaprasadam (meals) to pilgrims every day at this large dining complex in Tirumala. Devotees can also support the annaprasadam scheme through TTD\'s donation trust.',
    services: 'Free meals for pilgrims every day\nDonations through the TTD annaprasadam trust',
    address: 'Tirumala', city: 'Tirumala', state: 'Andhra Pradesh',
    website: 'https://www.tirumala.org',
    translations: {
      te: { name: 'తరిగొండ వెంగమాంబ అన్నప్రసాద భవనం (తి.తి.దే.)', kind: 'యాత్రికులకు ఉచిత భోజనం', description: 'తిరుమల తిరుపతి దేవస్థానం తిరుమలలోని ఈ పెద్ద భోజనశాలలో ప్రతిరోజూ యాత్రికులకు ఉచిత అన్నప్రసాదం అందిస్తుంది. భక్తులు తి.తి.దే. అన్నప్రసాద ట్రస్ట్ ద్వారా విరాళాలు ఇచ్చి ఈ సేవకు సహకరించవచ్చు.', services: 'ప్రతిరోజూ యాత్రికులకు ఉచిత భోజనం\nతి.తి.దే. అన్నప్రసాద ట్రస్ట్ ద్వారా విరాళాలు', address: 'తిరుమల', city: 'తిరుమల' },
      hi: { name: 'तरिगोंडा वेंगमाम्बा अन्नप्रसादम परिसर (टीटीडी)', kind: 'तीर्थयात्रियों के लिए निःशुल्क भोजन', description: 'तिरुमला तिरुपति देवस्थानम तिरुमला के इस बड़े भोजन परिसर में प्रतिदिन तीर्थयात्रियों को निःशुल्क अन्नप्रसादम देता है। भक्त टीटीडी के अन्नप्रसादम ट्रस्ट में दान देकर इस सेवा में सहयोग कर सकते हैं।', city: 'तिरुमला' },
    },
  },
];
