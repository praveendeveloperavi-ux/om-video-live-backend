// Social service places (Annadanam & Social Service screen), batch 3: free meals, free hospitals, gaushalas
// and service missions. Added once to existing databases; admins can edit, hide or delete any of them.
// Coordinates are approximate. Only well-known official websites are given.
const S = (key, name, kind, city, state, lat, lng, description, services, website = '') =>
  ({ key, category: 'annadanam', batch: 3, name, kind, city, state, address: city, lat, lng, description, services: services.join('\n'), website, timings: '' });

module.exports = [
  S('akshaya-patra', 'The Akshaya Patra Foundation', 'Free school meals', 'Bengaluru', 'Karnataka', 13.0094, 77.5513,
    'Serves free mid-day meals to lakhs of schoolchildren every day from large kitchens across India, run with ISKCON Bengaluru.',
    ['Mid-day meals for schoolchildren', 'Kitchen visits', 'Donate or sponsor meals'], 'https://www.akshayapatra.org'),
  S('siddhaganga-mutt', 'Sri Siddhaganga Mutt', 'Free food and education', 'Tumakuru', 'Karnataka', 13.3110, 77.1550,
    'Gives free food, shelter and schooling to thousands of children every year, a tradition built by Dr Sri Shivakumara Swamiji.',
    ['Free meals (dasoha) for all visitors', 'Free schooling and hostel for children', 'Annual jatre'], ''),
  S('narayan-seva', 'Narayan Seva Sansthan', 'Free surgeries and rehabilitation', 'Udaipur', 'Rajasthan', 24.5854, 73.7125,
    'Provides free corrective surgeries, artificial limbs and skill training for people with disabilities.',
    ['Free polio-corrective surgery', 'Artificial limbs and callipers', 'Skill training', 'Group weddings'], 'https://www.narayanseva.org'),
  S('rkm-home-of-service', 'Ramakrishna Mission Home of Service', 'Charitable hospital', 'Varanasi', 'Uttar Pradesh', 25.3023, 83.0026,
    'One of the oldest Ramakrishna Mission service centres, a hospital serving the poor and pilgrims since 1900.',
    ['Hospital care', 'Care for the elderly', 'Relief work'], ''),
  S('sssihms-puttaparthi', 'Sri Sathya Sai Institute of Higher Medical Sciences, Prasanthigram', 'Free hospital', 'Puttaparthi', 'Andhra Pradesh', 14.1394, 77.7957,
    'A super-speciality hospital where all treatment, including heart surgery, is given free of cost.',
    ['Free cardiology and cardiac surgery', 'Free urology, ophthalmology and orthopaedics'], ''),
  S('sssihms-whitefield', 'Sri Sathya Sai Institute of Higher Medical Sciences, Whitefield', 'Free hospital', 'Bengaluru', 'Karnataka', 12.9797, 77.7272,
    'Free super-speciality hospital for heart and brain care.',
    ['Free cardiac care', 'Free neurology and neurosurgery'], ''),
  S('pathmeda-godham', 'Shri Godham Mahatirth Pathmeda', 'Gaushala (cow shelter)', 'Pathmeda', 'Rajasthan', 24.9419, 71.9520,
    'One of the largest cow shelters in India, caring for lakhs of cows, many rescued or abandoned.',
    ['Cow care and rescue', 'Panchagavya products', 'Visit and seva'], ''),
  S('ttd-gosala', 'SV Gosamrakshana Shala, TTD', 'Gaushala (cow shelter)', 'Tirupati', 'Andhra Pradesh', 13.6300, 79.4100,
    'The Tirumala Tirupati Devasthanams cow shelter, caring for thousands of cows; devotees can donate for their care.',
    ['Cow care', 'Go-daanam (donating for cows)', 'Visits'], ''),
  S('maan-mandir-gaushala', 'Shri Mataji Gaushala, Maan Mandir', 'Gaushala (cow shelter)', 'Barsana', 'Uttar Pradesh', 27.6480, 77.3780,
    'A large gaushala in Barsana caring for tens of thousands of cows, mostly sick, old or abandoned.',
    ['Care for sick and old cows', 'Seva and visits'], ''),
  S('skdrdp', 'Shri Kshetra Dharmasthala Rural Development Project', 'Rural development', 'Dharmasthala', 'Karnataka', 12.9480, 75.3810,
    'Runs self-help groups, farming support, de-addiction camps and scholarships across Karnataka.',
    ['Self-help groups', 'De-addiction camps', 'Farming support', 'Scholarships'], ''),
  S('bharat-sevashram', 'Bharat Sevashram Sangha', 'Service mission', 'Kolkata', 'West Bengal', 22.5300, 88.3600,
    'A monastic service order founded by Swami Pranavananda, known for disaster relief and pilgrim service.',
    ['Disaster relief', 'Pilgrim service camps', 'Schools and hostels'], ''),
  S('sai-annapoorna', 'Sri Sathya Sai Annapoorna Trust', 'Free school breakfast', 'Bengaluru', 'Karnataka', 12.9716, 77.5946,
    'Gives free nutritious morning breakfast (ragi malt) to lakhs of schoolchildren in several states.',
    ['Free school breakfast', 'Volunteer and donate'], ''),
];
