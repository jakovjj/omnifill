import assert from 'node:assert/strict';
import test from 'node:test';
import { UTF8_BOM, withUtf8Bom } from '../csv-encoding.js';

test('prefixes CSV content with the UTF-8 BOM bytes expected by Excel', () => {
  const csv = withUtf8Bom('Name,City\nMarta,Zagreb');

  assert.equal(csv.startsWith(UTF8_BOM), true);
  assert.deepEqual([...Buffer.from(csv, 'utf8').subarray(0, 3)], [0xEF, 0xBB, 0xBF]);
});

test('does not add a second BOM', () => {
  assert.equal(withUtf8Bom(`${UTF8_BOM}Name`), `${UTF8_BOM}Name`);
});
