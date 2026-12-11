// Sends the login OTP by SMS. Choose the provider with SMS_PROVIDER in .env:
//   msg91    -> MSG91_AUTH_KEY, MSG91_TEMPLATE_ID (DLT-approved template with an ##otp## variable)
//   fast2sms -> FAST2SMS_API_KEY (uses Fast2SMS's "otp" route)
//   twilio   -> TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM (works for numbers outside India too)
// While OTP_DEV_MODE=true no SMS is sent and the code is OTP_DEV_CODE (testing only).

async function readError(res) {
  const text = await res.text().catch(() => '');
  return `${res.status} ${text.slice(0, 300)}`;
}

// phone arrives as +<country><number>, e.g. +919876543210
const digits = (phone) => String(phone).replace(/\D/g, '');

const providers = {
  async msg91(phone, code) {
    const { MSG91_AUTH_KEY, MSG91_TEMPLATE_ID } = process.env;
    if (!MSG91_AUTH_KEY || !MSG91_TEMPLATE_ID) throw new Error('Set MSG91_AUTH_KEY and MSG91_TEMPLATE_ID');
    const res = await fetch('https://control.msg91.com/api/v5/flow/', {
      method: 'POST',
      headers: { authkey: MSG91_AUTH_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ template_id: MSG91_TEMPLATE_ID, short_url: '0', recipients: [{ mobiles: digits(phone), otp: code }] }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.type === 'error') throw new Error(`MSG91: ${data.message || res.status}`);
  },

  async fast2sms(phone, code) {
    const { FAST2SMS_API_KEY } = process.env;
    if (!FAST2SMS_API_KEY) throw new Error('Set FAST2SMS_API_KEY');
    const d = digits(phone);
    if (!d.startsWith('91') || d.length !== 12) throw new Error('Fast2SMS sends to Indian numbers only');
    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: { authorization: FAST2SMS_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ route: 'otp', variables_values: code, numbers: d.slice(2) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.return === false) throw new Error(`Fast2SMS: ${Array.isArray(data.message) ? data.message.join(' ') : data.message || res.status}`);
  },

  async twilio(phone, code) {
    const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM } = process.env;
    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_FROM) throw new Error('Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM');
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`, {
      method: 'POST',
      headers: {
        authorization: `Basic ${Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64')}`,
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ To: `+${digits(phone)}`, From: TWILIO_FROM, Body: `${code} is your Om Video login code. It expires in 5 minutes. Do not share it.` }),
    });
    if (!res.ok) throw new Error(`Twilio: ${await readError(res)}`);
  },
};

async function sendOtpSms(phone, code) {
  if (process.env.OTP_DEV_MODE === 'true') {
    console.log(`[DEV OTP] ${phone} → ${code}`);
    return;
  }
  const name = String(process.env.SMS_PROVIDER || '').toLowerCase();
  const send = providers[name];
  if (!send) throw new Error('SMS provider is not configured. Set SMS_PROVIDER to msg91, fast2sms or twilio (or OTP_DEV_MODE=true for testing).');
  try {
    await send(phone, code);
  } catch (e) {
    console.error('[SMS] failed:', e.message);
    throw new Error('Could not send the OTP SMS. Please try again in a minute.');
  }
}

module.exports = { sendOtpSms };
