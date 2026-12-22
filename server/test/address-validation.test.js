import test from 'node:test';
import assert from 'node:assert/strict';
import { googlePlacesLocalizedStreetLine } from '../address-validation.js';

test('uses Google formatted street order for European and North American addresses', () => {
  assert.equal(googlePlacesLocalizedStreetLine({
    formatted:'Vzorová 3/7, 999 99 Vzorov, Czechia',
    streetNumber:'3/7',
    route:'Vzorová',
  }), 'Vzorová 3/7');
  assert.equal(googlePlacesLocalizedStreetLine({
    formatted:'100 Example St, Springfield, IL 62701, USA',
    streetNumber:'100',
    route:'Example Street',
  }), '100 Example St');
  assert.equal(googlePlacesLocalizedStreetLine({
    formatted:'Budapest, Minta köz 21, 1055 Magyarország',
    streetNumber:'21',
    route:'Minta köz',
  }), 'Minta köz 21');
});
