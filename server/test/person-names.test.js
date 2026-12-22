import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizePersonNamePart,
  splitPersonName,
} from '../person-names.js';

test('removes commas and normalizes whitespace in person names', () => {
  assert.equal(normalizePersonNamePart('  Marta,   '), 'Marta');
  assert.equal(normalizePersonNamePart('Marta,,Example'), 'Marta Example');
  assert.equal(normalizePersonNamePart("  Anne-Marie O'Neil  "), "Anne-Marie O'Neil");
  assert.equal(normalizePersonNamePart(' , '), null);
});

test('splits PayPal-style full names without retaining commas', () => {
  assert.deepEqual(splitPersonName('Marta, Example'), {
    firstName: 'Marta',
    lastName: 'Example',
  });
  assert.deepEqual(splitPersonName('Marta,Example'), {
    firstName: 'Marta',
    lastName: 'Example',
  });
});
