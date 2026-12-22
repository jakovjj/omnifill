import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOmnifillAddress,
  formatPostalCode,
  polishAddressCosmetics,
  smartCapitalize,
  translateOmnifillAddress,
} from '../omnifill-address.js';

test('smartCapitalize fixes ALL CAPS and all lowercase while preserving intentional mixed case', () => {
  assert.equal(smartCapitalize('JOHN DOE', 'name'), 'John Doe');
  assert.equal(smartCapitalize('ludwig van beethoven', 'name'), 'Ludwig van Beethoven');
  assert.equal(smartCapitalize("CONAN O'BRIEN", 'name'), "Conan O'Brien");
  assert.equal(smartCapitalize('123 main st nw', 'address'), '123 Main St NW');
  assert.equal(smartCapitalize('PO BOX 45', 'address'), 'PO Box 45');
  assert.equal(smartCapitalize('McDonald', 'name'), 'McDonald');
  assert.equal(smartCapitalize('DeVos', 'name'), 'DeVos');
});

test('formatPostalCode formats international postal codes cleanly', () => {
  assert.equal(formatPostalCode('k1a0b1', 'CA'), 'K1A 0B1');
  assert.equal(formatPostalCode('sw1a1aa', 'GB'), 'SW1A 1AA');
  assert.equal(formatPostalCode('1012ab', 'NL'), '1012 AB');
  assert.equal(formatPostalCode('00001', 'PL'), '00-001');
  assert.equal(formatPostalCode('11000', 'CZ'), '110 00');
  assert.equal(formatPostalCode('62701-1001', 'US'), '62701-1001');
});

test('polishAddressCosmetics respects mode off vs cosmetic', () => {
  const raw = {
    firstName: 'JANE',
    lastName: 'SMITH',
    addressLine1: '42 baker st',
    addressLine2: 'flat 3b',
    city: 'LONDON',
    state: '',
    postalCode: 'nw16xe',
    country: 'gb',
  };
  const off = polishAddressCosmetics(raw, 'off');
  assert.equal(off.firstName, 'JANE');
  assert.equal(off.postalCode, 'nw16xe');

  const polished = polishAddressCosmetics(raw, 'cosmetic');
  assert.equal(polished.firstName, 'Jane');
  assert.equal(polished.lastName, 'Smith');
  assert.equal(polished.addressLine1, '42 Baker St');
  assert.equal(polished.addressLine2, 'Flat 3B');
  assert.equal(polished.city, 'London');
  assert.equal(polished.postalCode, 'NW1 6XE');
  assert.equal(polished.country, 'GB');
});

test('central OmnifillAddress translates cleanly into ShipBob, EU carrier, and ASCII dialects', () => {
  const ocf = buildOmnifillAddress({
    first_name: 'Lukas',
    last_name: 'Müller',
    address_line1: 'Hauptstraße 42A, C/o Packstation 123',
    address_line2: 'Apt 4',
    city: 'Nürnberg',
    state: 'BY',
    postal_code: '80331',
    country: 'DE',
  });
  assert.equal(ocf.country.iso3, 'DEU');
  assert.equal(ocf.recipient.careOf, 'C/o Packstation 123');
  assert.equal(ocf.street.route, 'Hauptstraße');
  assert.equal(ocf.street.houseNumber, '42A');

  const eu = translateOmnifillAddress(ocf, 'eu_carrier', { iso3: true });
  assert.equal(eu.street, 'Hauptstraße');
  assert.equal(eu.house_number, '42A');
  assert.equal(eu.country, 'DEU');

  const ascii = translateOmnifillAddress(ocf, 'eu_carrier', { asciiOnly: true });
  assert.equal(ascii.street, 'Hauptstrasse');
  assert.equal(ascii.city, 'Nurnberg');

  const shipbob = translateOmnifillAddress(ocf, 'shipbob');
  assert.equal(shipbob.address1, 'Hauptstraße 42A, C/o Packstation 123');
  assert.equal(shipbob.address2, 'Apt 4');
  assert.equal(shipbob.country, 'DE');
});
