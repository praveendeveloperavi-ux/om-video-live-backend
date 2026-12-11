// npm run test:api        (start the backend first with: npm run dev)
// Runs the same steps as the mobile app and checks that each one is saved:
// send OTP → verify OTP → save language → save name/age/gender/location → read back.
require('dotenv').config();
const BASE = process.env.TEST_API_URL || `http://localhost:${process.env.PORT || 5050}/api`;
const PHONE = process.env.TEST_PHONE || '9999900001';
const OTP = process.env.OTP_DEV_CODE || '123456';

async function call(method, path, body, token) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  const ok = res.ok ? '✔' : '✖';
  console.log(`${ok} ${method} ${path} → ${res.status} ${json.message || ''}`);
  if (!res.ok && !(path === '/auth/otp/send' && res.status === 429)) throw new Error(json.message || `HTTP ${res.status}`);
  return json;
}

(async () => {
  try {
    if (process.env.OTP_DEV_MODE !== 'true') console.log('Note: OTP_DEV_MODE is not true; the verify step needs the real SMS code.');
    console.log(`Testing ${BASE} with phone +91 ${PHONE}\n`);
    const health = await call('GET', '/health');
    if (!health.time) throw new Error(`A different server is running at ${BASE} (not the Om Video API). Change PORT in backend/.env.`);
    const langs = await call('GET', '/meta/languages');
    const countries = await call('GET', '/meta/countries');
    const states = await call('GET', '/meta/states?country=IN');
    console.log(`   from MongoDB: ${langs.items.length} languages, ${countries.items.length} countries, ${states.items.length} Indian states`);
    await call('POST', '/auth/otp/send', { countryCode: '+91', phone: PHONE });
    const v = await call('POST', '/auth/otp/verify', { countryCode: '+91', phone: PHONE, otp: OTP });
    console.log(`   user id ${v.user._id}, new user: ${v.isNewUser}`);
    await call('PATCH', '/users/me', { language: 'te' }, v.token);
    await call('PATCH', '/users/me', {
      name: 'Test Devotee', age: 30, gender: 'male', location: { city: 'Hyderabad', state: 'Telangana', country: 'India' },
    }, v.token);
    const me = await call('GET', '/auth/me', null, v.token);
    const u = me.user;
    console.log('\nStored in MongoDB:', JSON.stringify({ phone: u.phone, name: u.name, age: u.age, gender: u.gender, location: u.location, language: u.language, profileCompleted: u.profileCompleted }, null, 2));
    console.log(u.profileCompleted ? '\n✔ Everything was saved.' : '\n✖ Profile not complete. Check the errors above.');
  } catch (err) {
    console.error('\n✖ Stopped:', err.message);
    if (/fetch failed|ECONNREFUSED/.test(err.message)) console.error('  → The backend is not running. Start it with: npm run dev');
    if (/already registered/.test(err.message)) console.error('  → An old unique index blocks saving. Run: npm run check:db, then npm run fix:indexes');
    process.exitCode = 1;
  }
})();
