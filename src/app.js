const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const routes = require('./routes');
const fileStore = require('./utils/fileStore');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

// Development: any origin is allowed (Expo web, admin, priest portals on any port).
// Production: only the origins listed in CORS_ORIGINS. Native mobile apps are not affected by CORS.
const origins = (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
const isProd = process.env.NODE_ENV === 'production';
app.use(cors({ origin: isProd && origins.length ? origins : true, credentials: true }));
// Allow the mobile web app and the admin/priest portals (other ports/sites) to read API responses
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(express.json({ limit: '2mb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// Uploaded files: http://<server>/uploads/<folder>/<file>
// Files on the server's disk first (older uploads, bundled audio), then files stored in MongoDB.
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads'), { maxAge: '7d', fallthrough: true }));
app.get('/uploads/:folder/:name', fileStore.serve);

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
