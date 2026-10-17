const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

const root = path.join(__dirname, '..');
const src = path.join(root, 'src/pages/AdminDashboardBody.b64z');
const dest = path.join(root, 'src/pages/AdminDashboardBody.js');

if (!fs.existsSync(src)) {
  console.error('Missing', src);
  process.exit(1);
}

const b64 = fs.readFileSync(src, 'utf8').trim();
const buf = zlib.inflateSync(Buffer.from(b64, 'base64'));
fs.writeFileSync(dest, buf);
console.log('Expanded AdminDashboardBody.js (' + buf.length + ' bytes)');
