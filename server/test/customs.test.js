import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { countryOfAddress, eoriRequired } from '../customs.js';
import { storedToken } from './session.js';

const PORT = 3189;
const serverDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const TOKEN = '1'.repeat(64);

test('the country is read from the end of a typed address', () => {
  for (const [address, code] of [
    ['12 Elm Street\nAustin, TX 78701\nUnited States', 'US'],
    ['12 Elm Street, Austin, TX 78701', 'US'],
    ['12 Elm Street, Dover, DE 19901', 'US'],
    ['1200 Elm Street, Dover, DE', ''],
    ['Teststrasse 1, 10115 Berlin, DE', 'DE'],
    ['Teststrasse 1\n10115 Berlin Germany', 'DE'],
    ['Teststrasse 1, 10115 Berlin, Deutschland', 'DE'],
    ['Primjerna 947, Zagreb, HRVATSKA', 'HR'],
    ['Testowa 1, Warszawa, Polska.', 'PL'],
    ['1 Test Road, London, UK', 'GB'],
    ['1 Test Road, Toronto, ON, Canada', 'CA'],
    ['France Street 4, Springfield', ''],
    ['', ''],
  ]) assert.equal(countryOfAddress(address), code, address);
});

test('an EORI number is asked for only when goods leave the EU or the UK', () => {
  const from = address => ({ address });
  assert.equal(eoriRequired(from('Austin, TX 78701'), 'DE'), false);
  assert.equal(eoriRequired(from('Berlin, Germany'), 'US'), true);
  assert.equal(eoriRequired(from('Berlin, Germany'), 'FR'), false);
  assert.equal(eoriRequired(from('Berlin, Germany'), 'GB'), true);
  assert.equal(eoriRequired(from('London, UK'), 'IE'), true);
  assert.equal(eoriRequired(from('London, UK'), 'GB'), false);
  assert.equal(eoriRequired(from('Somewhere'), 'US'), false);
  // The place the goods leave from counts, not the office.
  assert.equal(eoriRequired({ address:'Austin, TX 78701', dispatchAddress:'Berlin, Germany' }, 'US'), true);
  assert.equal(eoriRequired({ address:'Berlin, Germany', dispatchAddress:'Austin, TX 78701' }, 'DE'), false);
});

const withServer = async (dbPath, run) => {
  const child = spawn(process.execPath, ['--no-warnings', 'index.js'], {
    cwd: serverDir, stdio: 'ignore',
    env: { PATH:process.env.PATH, HOME:process.env.HOME, OMNIFILL_PORT:String(PORT), OMNIFILL_DB_PATH:dbPath,
      OMNIFILL_DISABLE_BACKGROUND_JOBS:'1', EMAIL_ENABLED:'false', OMNIFILL_ALLOW_UNENCRYPTED_DEV:'1' },
  });
  try {
    for (let i = 0; ; i++) {
      if (await fetch(`http://127.0.0.1:${PORT}/api/health`).then(response => response.ok, () => false)) break;
      if (i > 80) throw new Error('server did not start');
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    return await run();
  } finally {
    const closed = once(child, 'exit');
    child.kill();
    await closed;
  }
};
const call = async (method, url, body) => {
  const response = await fetch(`http://127.0.0.1:${PORT}${url}`, {
    method, headers:{ cookie:`p2s_token=${TOKEN}`, 'content-type':'application/json' },
    body:body === undefined ? undefined : JSON.stringify(body),
  });
  const type = response.headers.get('content-type') || '';
  return { status:response.status, type, data:type.includes('json') ? await response.json() : await response.arrayBuffer() };
};

test('a US seller gets invoices without an EORI number and an EU seller needs one for exports', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-customs-'));
  const dbPath = path.join(dir, 'test.db');
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    db.exec(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (1, 'u1', 'u1@example.com', 'x', 1)`);
    db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, 1, datetime('now', '+1 hour'))`).run(storedToken(TOKEN));
    db.close();
    await withServer(dbPath, async () => {
      const product = await call('POST', '/api/products', { name:'Box', sku:'BOX', customsDescription:'Printed cards', hsCode:'950440', countryOfOrigin:'US', netWeightKg:0.2, grossWeightKg:0.3 });
      assert.ok(product.status < 300, JSON.stringify(product.data));
      const seed = new DatabaseSync(dbPath);
      const productId = seed.prepare('SELECT id FROM products').get().id;
      for (const [id, country] of [['TO-DE', 'DE'], ['TO-US', 'US']]) {
        seed.prepare(`INSERT INTO orders (id, user_id, source, source_id, first_name, last_name, address_line1, city, postal_code, country, product, qty, amount, currency, status, date)
          VALUES (?, 1, 'stripe', ?, 'Test', 'Buyer', 'Test street 1', 'Testtown', '10101', ?, 'Box', 1, 20, 'usd', 'paid', '2026-01-10')`).run(id, id, country);
        seed.prepare(`INSERT INTO order_items (order_id, user_id, product_id, raw_name, sku, quantity, amount) VALUES (?, 1, ?, 'Box', 'BOX', 1, 20)`).run(id, productId);
      }
      seed.close();
      const made = await call('POST', '/api/export-rules', {
        name:'Depot', destination:'Depot', active:true, criteria:{ requireProduct:false, countries:['DE', 'US'], paidOnly:true, excludeRouted:true }, mapping:[{ header:'Ref', field:'order_id' }],
      });
      const ruleId = made.data.rule.id;
      const seller = async settings => {
        const saved = await call('PATCH', '/api/invoice-settings', { businessName:'Test Shop', defaultReasonExport:'Commercial sale', defaultIncoterm:'DAP', ...settings });
        assert.equal(saved.status, 200);
        const preview = (await call('GET', `/api/export-rules/${ruleId}/invoices/preview`)).data;
        const list = (await call('GET', '/api/export-rules')).data;
        const pdf = async (id, order) => (await call('POST', '/api/commercial-invoices/pdf', { ...order, order:{ id } }));
        return { preview, list, pdf, ready:preview.orders.map(order => order.orderId).sort(), skipped:preview.skipped };
      };

      const us = await seller({ address:'12 Elm Street, Austin, TX 78701', eori:'' });
      assert.deepEqual([us.ready.length, us.skipped], [2, []]);
      assert.equal(us.list.invoicesFromEu, false);
      const draft = us.preview.orders.find(order => order.order.country === 'DE');
      const usPdf = await us.pdf(draft.orderId, draft);
      assert.deepEqual([usPdf.status, usPdf.type], [200, 'application/pdf']);
      const zip = await call('POST', `/api/export-rules/${ruleId}/invoices`, { orders:us.preview.orders });
      assert.equal(zip.status, 200, JSON.stringify(zip.data));

      const eu = await seller({ address:'Teststrasse 1, 10115 Berlin, Germany', eori:'' });
      assert.equal(eu.list.invoicesFromEu, true);
      assert.deepEqual(eu.ready, [draft.orderId]);
      assert.deepEqual(eu.skipped.map(order => order.issues), [['your EORI number']]);
      const toUs = us.preview.orders.find(order => order.order.country === 'US');
      const refused = await eu.pdf(toUs.orderId, toUs);
      assert.equal(refused.status, 400);
      assert.match(refused.data.error, /EORI/);

      const withEori = await seller({ address:'Teststrasse 1, 10115 Berlin, Germany', eori:'DE000000000' });
      assert.equal(withEori.ready.length, 2);
    });
  } finally {
    rmSync(dir, { recursive:true, force:true });
  }
});
