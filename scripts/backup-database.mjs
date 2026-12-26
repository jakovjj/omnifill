#!/usr/bin/env node
// Daily copy of the database: node scripts/backup-database.mjs <database> <folder> [copies to keep]
// Safe while Omnifill runs. The copy is checked before older ones are deleted.
import { DatabaseSync } from 'node:sqlite';
import { chmodSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const [source, folder, keep = '14'] = process.argv.slice(2);
if (!source || !folder || !(Number(keep) > 0)) {
  console.error('Usage: backup-database.mjs <database> <folder> [copies to keep]');
  process.exit(2);
}
mkdirSync(folder, { recursive: true, mode: 0o700 });
const file = join(folder, `omnifill-${new Date().toISOString().slice(0, 10)}.db`);
const unfinished = `${file}.part`;
rmSync(unfinished, { force: true });
const live = new DatabaseSync(source, { readOnly: true });
live.exec('PRAGMA busy_timeout = 30000');
live.prepare('VACUUM INTO ?').run(unfinished);
live.close();
chmodSync(unfinished, 0o600);
const copy = new DatabaseSync(unfinished);
// Sign-ins and one-time codes don't belong in a copy.
copy.exec('PRAGMA secure_delete = ON');
for (const { name } of copy.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).all()) {
  if (/^(sessions|auth_transfer_tokens|mfa_challenges|mfa_recent_verifications|email_verification_codes|password_reset_codes)$|_oauth_states$/.test(name)) copy.exec(`DELETE FROM "${name}"`);
}
const { integrity_check: result } = copy.prepare('PRAGMA integrity_check').get();
const { count } = copy.prepare('SELECT COUNT(*) AS count FROM orders').get();
copy.close();
if (result !== 'ok') {
  console.error(`The copy is damaged: ${result}`);
  process.exit(1);
}
renameSync(unfinished, file);
const copies = readdirSync(folder).filter(name => /^omnifill-\d{4}-\d\d-\d\d\.db$/.test(name)).sort();
for (const name of copies.slice(0, -Number(keep))) rmSync(join(folder, name));
console.log(`Saved ${file}, ${count} orders, ${Math.min(copies.length, Number(keep))} copies kept`);
