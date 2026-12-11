require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { ensureReferenceData } = require('./seed/referenceData');

const PORT = process.env.PORT || 5050;

connectDB(process.env.MONGO_URI)
  .then(ensureReferenceData)
  .then(() => {
    // 0.0.0.0 so phones on the same Wi-Fi can reach it
    const server = app.listen(PORT, '0.0.0.0', () => {
      const ips = Object.values(require('os').networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
      console.log(`Om Video API running on http://localhost:${PORT}/api`);
      ips.forEach((ip) => console.log(`  from a phone on the same Wi-Fi: http://${ip}:${PORT}/api`));
    });
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`\n✖ Port ${PORT} is already used by another program. Set a different PORT in backend/.env (and the same port in the apps).`);
      } else {
        console.error(err);
      }
      process.exit(1);
    });
  })
  .catch((err) => {
    console.error('Failed to start:', err.message);
    process.exit(1);
  });
