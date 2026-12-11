# Om Video — Backend API (Node.js + Express + MongoDB)

```bash
npm install
# edit .env  → MONGO_URI, JWT_SECRET, ADMIN_PASSWORD
npm run seed:admin   # creates the first admin
npm run dev          # http://localhost:5050/api/health
```

## Check that data is being saved
**Easiest (Windows):** double-click `check-database.bat`. It installs packages, asks for your MongoDB link if `.env` doesn't have it, connects, starts the API, saves a test user and shows what's in MongoDB.

Or step by step:
```bash
npm run check:db      # connects to MONGO_URI, lists collections, latest users, and flags blocking indexes
npm run dev           # start the API (keep it running), then in a second terminal:
npm run test:api      # runs OTP → verify → language → name/age/gender/location and reads it back
npm run fix:indexes   # only if check:db shows a ⚠ index (old indexes from a previous app)
```
While the API runs, every save is printed, e.g. `[auth] NEW user created: +919876541233` and `[users] saved +919876541233: name, age, gender, location (profile complete)`.

**Where the data is stored** (database `omfinallatest`). The apps read everything from here, and nothing is built into them:
| Collection | What | Defined in |
|---|---|---|
| `users` | phone, name, age, gender, location {city, state, country}, language, notificationsEnabled, profileCompleted, role | `src/models/User.js` |
| `otps` | the pending OTP (hashed), deleted after use or 5 minutes | `src/models/Otp.js` |
| `languages` | app languages (code, native name, English name, order, isActive) | `src/models/Language.js` |
| `countries` | phone country picker (ISO, name, dial code, number length, order, isActive) | `src/models/Country.js` |
| `states` | states per country for the location step | `src/models/State.js` |
| `calllogs` | every "Call Now" tap: user, priest, from list or profile, time | `src/models/CallLog.js` |
| `saveditems` | content a user saved: the Saved content count on Profile | `src/models/SavedItem.js` |
| `downloads` | content a user downloaded: the Downloads count on Profile | `src/models/Download.js` |

`languages`, `countries` and `states` are filled automatically the first time the server starts (`src/seed/referenceData.js`). After that, edit them directly in MongoDB: rename, reorder (`order`), hide (`isActive: false`) or add rows. The server only adds rows that are missing and never overwrites your edits. A language added in MongoDB without a translation file in the app shows English text.

Code that writes it: `src/controllers/otpController.js` (creates the user at first login) and `src/controllers/userController.js` (saves language, onboarding details and profile changes).

## Endpoints
| Method | Path | Used by | Body |
|---|---|---|---|
| POST | /api/auth/otp/send | Mobile | `{ countryCode: "+91", phone: "9876541233" }` |
| POST | /api/auth/otp/verify | Mobile | `{ countryCode, phone, otp }` → logs in, creates the account on first login |
| POST | /api/auth/login | Admin / Priest web | `{ identifier, password, app: "admin" \| "priest" }` |
| POST | /api/auth/register | Priest sign-up | `{ name, email?, phone?, password, role: "priest" }` |
| GET | /api/auth/me | All | Bearer token |
| GET | /api/priests?search=&nearby=1&available=1&experienced=1 | Mobile | approved priests (`users` with role priest). No phone numbers |
| GET | /api/priests/:id | Mobile | one priest's profile |
| POST | /api/priests/:id/call | Mobile | returns the number to dial and saves a `calllogs` entry |
| GET | /api/meta/languages | Mobile | from `languages` |
| GET | /api/meta/countries | Mobile | from `countries` |
| GET | /api/meta/states?country=IN | Mobile | from `states` |
| PATCH | /api/users/me | Mobile onboarding + profile | any of `name, age, gender ('male'\|'female'\|'other'), location {city, state, country, lat?, lng?}, language ('en','hi','te','ta','kn','ml','mr','bn','gu'), notificationsEnabled, email, avatar` |
| GET | /api/users/me/summary | Mobile profile | counts from `saveditems` and `downloads` |

## OTP
- `OTP_DEV_MODE=true`: no SMS is sent. The OTP is always `OTP_DEV_CODE` (123456) and the app shows it.
- Live: set `OTP_DEV_MODE=false` and add your SMS provider (MSG91 / Twilio / Fast2SMS) in `src/utils/sms.js`.
- An OTP lasts 5 minutes. You can resend it after 30 seconds, and it allows 5 wrong attempts.

## Existing vs new users (mobile OTP login)
- **Number already in the `users` collection** → logged straight in, no setup. The number is matched however it was stored (`+919876541233`, `919876541233`, `9876541233`, as a number, or in a `mobile` / `mobileNumber` / `phoneNumber` field), so users from an older app are recognised too.
- **Brand-new number** → a user is created with `onboardingRequired: true`, and the app shows the setup screens (language, then name, age, gender, location).
- If a new user closes the app halfway through setup, they see setup again at the next login until it is finished.

## New-user profile
`verify-otp` creates the user with `profileCompleted: false`. The app then saves the language, followed by the name, age, gender and location, through `PATCH /api/users/me`. Once all of these are filled, the backend sets `profileCompleted: true`, and the app sends the user to the main screens. Invalid values are rejected with a 400 error.

## Priests
Priests are `users` with `role: "priest"`. Their details are in `priestProfile`: bio, languages, services, experienceYears, city, isAvailable, rating, reviewCount and contactPhone. Only priests with `approvalStatus: "approved"` are shown, with a verified badge. A priest's photo is the `avatar` URL, and priests without one show their initials.

- **Nearby** = priests in the same city as the user's saved city
- **Available** = `isAvailable` is true
- **Experienced** = 10+ years, sorted by experience

To test, double-click `add-sample-priests.bat`, or run `npm run seed:priests -- --phone=<your number>`. It adds 3 sample priests (marked `isSample`). Remove them with `npm run seed:priests -- --remove`.
