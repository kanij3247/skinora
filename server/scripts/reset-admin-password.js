/**
 * Safely reset the password of an EXISTING admin account.
 *
 * Usage (from the project root):   npm run reset-admin-password
 *        or for a specific admin:  npm run reset-admin-password -- --email=admin@example.com
 *
 * - The new password is typed in the terminal and hidden with "*"; it is never printed or saved in a file.
 * - Only the account's password hash is updated. The account is not deleted or re-created,
 *   and no other data (products, orders, messages…) is touched.
 * - Note: changing ADMIN_PASSWORD in server/.env does NOT change an existing account — use this script.
 */
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../src/database/models/User.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env'), quiet: true });

const MIN_LENGTH = 12;

function askHidden(prompt) {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    if (!stdin.isTTY) {
      reject(new Error('Please run this in an interactive terminal (it needs to read your typing).'));
      return;
    }
    process.stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let input = '';

    const cleanup = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener('data', onData);
    };
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          cleanup();
          process.stdout.write('\n');
          resolve(input);
          return;
        }
        if (ch === '\u0003') {
          // Ctrl+C
          cleanup();
          process.stdout.write('\nCancelled — nothing was changed.\n');
          process.exit(130);
        }
        if (ch === '\u007f' || ch === '\b') {
          if (input.length) {
            input = input.slice(0, -1);
            process.stdout.write('\b \b');
          }
          continue;
        }
        input += ch;
        process.stdout.write('*');
      }
    };
    stdin.on('data', onData);
  });
}

function checkStrength(pw, email) {
  if (pw.length < MIN_LENGTH) return `must be at least ${MIN_LENGTH} characters long`;
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return 'must contain both letters and numbers';
  if (/\s/.test(pw)) return 'must not contain spaces';
  if (email && pw.toLowerCase().includes(email.split('@')[0].toLowerCase())) return 'must not contain the email name';
  return null;
}

async function main() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set in server/.env');

  const emailArg = process.argv.find((a) => a.startsWith('--email='));
  const wantedEmail = emailArg ? emailArg.slice('--email='.length).toLowerCase().trim() : null;

  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });

  const admins = await User.find({ role: 'admin' }).select('email name');
  let admin;
  if (wantedEmail) {
    admin = admins.find((a) => a.email === wantedEmail);
    if (!admin) throw new Error(`No admin account with email ${wantedEmail}.`);
  } else if (admins.length === 1) {
    admin = admins[0];
  } else if (admins.length === 0) {
    throw new Error('No admin account exists yet. Start the server once to create it from server/.env.');
  } else {
    throw new Error(
      `There are ${admins.length} admin accounts (${admins.map((a) => a.email).join(', ')}). ` +
        'Choose one with: npm run reset-admin-password -- --email=<address>'
    );
  }

  console.log(`\nResetting the password for admin account: ${admin.email}`);
  console.log(`Rules: at least ${MIN_LENGTH} characters, letters AND numbers, no spaces. Press Ctrl+C to cancel.\n`);

  const current = await User.findById(admin._id).select('passwordHash');

  let newPassword;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const first = await askHidden('New password:     ');
    const problem = checkStrength(first, admin.email);
    if (problem) {
      console.log(`  ✗ The password ${problem}. Please try again.\n`);
      continue;
    }
    if (await bcrypt.compare(first, current.passwordHash)) {
      console.log('  ✗ That is the current password. Please choose a different one.\n');
      continue;
    }
    const second = await askHidden('Repeat password:  ');
    if (first !== second) {
      console.log('  ✗ The two passwords do not match. Please try again.\n');
      continue;
    }
    newPassword = first;
    break;
  }
  if (!newPassword) throw new Error('Too many attempts — nothing was changed.');

  const passwordHash = await bcrypt.hash(newPassword, 10);
  const result = await User.updateOne({ _id: admin._id }, { $set: { passwordHash } });
  if (result.modifiedCount !== 1) throw new Error('The password could not be updated — nothing was changed.');

  console.log(`\n✓ Password updated for ${admin.email}.`);
  console.log('  Sign in at http://localhost:5173/admin with the new password.');
  console.log('  (Existing admin sessions stay signed in until they expire or you sign out.)\n');
}

main()
  .catch((err) => {
    console.error(`\n✗ ${err.message}\n`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
