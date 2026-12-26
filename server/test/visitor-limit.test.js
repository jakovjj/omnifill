import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('each visitor has their own sign-in limit behind two proxies on this machine', async t => {
  const folder = mkdtempSync(join(tmpdir(), 'omnifill-limit-'));
  const port = 3291;
  const server = spawn(process.execPath, ['--no-warnings', new URL('../index.js', import.meta.url).pathname], {
    env: { ...process.env, OMNIFILL_PORT: String(port), OMNIFILL_DB_PATH: join(folder, 'test.db'), OMNIFILL_ENCRYPTION_KEY: 'a'.repeat(43) + '=', OMNIFILL_DISABLE_BACKGROUND_JOBS: '1' }, stdio: 'ignore',
  });
  t.after(() => { server.kill(); rmSync(folder, { recursive: true, force: true }); });
  const login = visitor => fetch(`http://127.0.0.1:${port}/api/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': `${visitor}, 127.0.0.1` }, body: JSON.stringify({ identifier: 'a@example.com', password: 'wrong' }),
  }).then(response => response.status);
  for (let i = 0; ; i++) {
    try { await fetch(`http://127.0.0.1:${port}/api/health`); break; } catch (err) { if (i > 80) throw err; await new Promise(resolve => setTimeout(resolve, 100)); }
  }
  for (let i = 0; i < 12; i++) assert.equal(await login('visitor-one'), 401);
  assert.equal(await login('visitor-one'), 429);
  assert.equal(await login('visitor-two'), 401);
});
