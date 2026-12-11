// Creates backend/.env (runs automatically after `npm install`, or run `npm run setup`).
//   npm run setup                          -> asks for your MongoDB link
//   npm run setup -- "mongodb+srv://..."   -> uses the link you pass
// An existing .env is never overwritten, only its MongoDB link is filled in if it is still empty.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');

const root = path.join(__dirname, '..');
const envPath = path.join(root, '.env');
const examplePath = path.join(root, '.env.example');
const isPlaceholder = (v) => !v || v.includes('<user>') || v.includes('<password>');
const argUri = process.argv.slice(2).find((a) => a.startsWith('mongodb'));
const interactive = process.argv.includes('--ask') && process.stdin.isTTY;

function readMongo(text) {
  const m = text.match(/^MONGO_URI=(.*)$/m);
  return m ? m[1].trim() : '';
}

function ask(q) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((res) => rl.question(q, (a) => { rl.close(); res(a.trim()); }));
}

(async () => {
  let text;
  if (fs.existsSync(envPath)) {
    text = fs.readFileSync(envPath, 'utf8');
  } else {
    text = fs.readFileSync(examplePath, 'utf8')
      .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${crypto.randomBytes(48).toString('hex')}`)
      .replace(/^ADMIN_PASSWORD=.*$/m, 'ADMIN_PASSWORD=Admin@123');
    console.log('✔ Created backend/.env (with a new random JWT_SECRET)');
  }

  // Om Video moved from port 5000 (used by another program on this PC) to 5050
  if (/^PORT=5000\s*$/m.test(text)) {
    text = text.replace(/^PORT=5000\s*$/m, 'PORT=5050');
    console.log('✔ PORT changed from 5000 to 5050 in backend/.env');
  }

  if (isPlaceholder(readMongo(text))) {
    let uri = argUri;
    for (let attempt = 0; !uri && interactive && attempt < 3; attempt++) {
      const answer = (await ask('\nPaste your MongoDB connection link (right-click to paste), then press Enter:\n> '))
        .replace(/^["'\s]+|["'\s]+$/g, '');
      if (answer.startsWith('mongodb')) uri = answer;
      else console.log(answer ? `✖ That does not look like a MongoDB link (it should start with mongodb+srv://). You pasted: "${answer.slice(0, 40)}"` : '✖ Nothing was pasted.');
    }
    if (uri && uri.startsWith('mongodb')) {
      text = text.replace(/^MONGO_URI=.*$/m, `MONGO_URI=${uri}`);
      console.log('✔ MongoDB link saved in backend/.env:', uri.replace(/\/\/([^:]+):[^@]+@/, '//$1:****@'));
    } else {
      console.log('⚠ backend/.env still needs your MongoDB link.');
      process.exitCode = 2;
    }
  }
  fs.writeFileSync(envPath, text);
})();
