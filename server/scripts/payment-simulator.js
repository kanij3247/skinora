/**
 * Switches the LOCAL payment simulation on or off in server/.env.
 *
 * Usage (from the project root):   npm run payment-simulator:on
 *                                  npm run payment-simulator:off
 *
 * - "on" creates a random store ID and password for the simulator, if there are none yet. They only work with the
 *   simulator on this computer. They are not SSLCOMMERZ credentials and are never printed.
 * - No other line in server/.env is changed. The official SSLCOMMERZ settings stay as they are.
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
const envFile = path.resolve(here, '../.env');
const choice = process.argv[2];

if (!['on', 'off'].includes(choice)) {
  console.log('Use: npm run payment-simulator:on   or   npm run payment-simulator:off');
  process.exit(1);
}
if (!fs.existsSync(envFile)) {
  console.log('server/.env was not found. Create it from server/.env.example first.');
  process.exit(1);
}

let content = fs.readFileSync(envFile, 'utf8');
const eol = content.includes('\r\n') ? '\r\n' : '\n';
const saved = dotenv.parse(content);
const addLine = (line) => {
  if (content && !content.endsWith('\n')) content += eol;
  content += line + eol;
};

function setLine(name, value) {
  const line = new RegExp(`^${name}=[^\\r\\n]*`, 'm');
  if (line.test(content)) content = content.replace(line, `${name}=${value}`);
  else addLine(`${name}=${value}`);
}

if (choice === 'on') {
  if (!('SSLCOMMERZ_SIMULATOR' in saved)) {
    addLine('');
    addLine('# LOCAL payment simulation for demonstration. These are NOT SSLCOMMERZ credentials.');
  }
  setLine('SSLCOMMERZ_SIMULATOR', 'true');
  if (!saved.SSLCOMMERZ_SIMULATOR_STORE_ID) {
    setLine('SSLCOMMERZ_SIMULATOR_STORE_ID', `simulator_${crypto.randomBytes(4).toString('hex')}`);
  }
  if (!saved.SSLCOMMERZ_SIMULATOR_STORE_PASSWORD) {
    setLine('SSLCOMMERZ_SIMULATOR_STORE_PASSWORD', crypto.randomBytes(24).toString('hex'));
  }
} else if ('SSLCOMMERZ_SIMULATOR' in saved) {
  setLine('SSLCOMMERZ_SIMULATOR', 'false');
}
fs.writeFileSync(envFile, content);

// The backend reads .env only when it starts. In development it restarts by itself when a file in src changes.
const now = new Date();
fs.utimesSync(path.resolve(here, '../src/index.js'), now, now);

console.log(`Payment simulation is ${choice.toUpperCase()}. If the shop does not show the change, restart the backend.`);
