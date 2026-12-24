import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DEFAULT_FORMAT, HIDDEN_FIELDS, buildFormat } from '../file-format.js';

const shared = readFileSync(new URL('../../assets/dashboard/00-shared.js', import.meta.url), 'utf8');
const profiles = new Function(`return ${shared.match(/const EXPORT_PROFILES = (\[[\s\S]*?\n\]);/)[1]}`)();

test('a file nobody changed has all a parcel needs, and is the same in the dashboard and on the server', () => {
  const columns = DEFAULT_FORMAT.map(({ header, field }) => ({ column:header, gets:field }));
  assert.deepEqual(buildFormat({ args:{ columns }, fields:DEFAULT_FORMAT.map(column => column.field) }).missing, []);
  assert.deepEqual(profiles[0].mapping, DEFAULT_FORMAT.map(({ header, field }) => [header, field]));
  assert.ok(!DEFAULT_FORMAT.some(column => HIDDEN_FIELDS.includes(column.field)));
});

test('every ready-made format has the whole address', () => {
  for (const { name, mapping } of profiles) {
    const fields = mapping.map(([, field]) => field);
    for (const field of ['address_line1', 'address_line2', 'city', 'state', 'postal_code', 'country']) assert.ok(fields.includes(field), `${name} has no ${field}`);
    assert.ok(!mapping.some(([header, field]) => /company/i.test(header) && field !== 'company'), name);
  }
});
