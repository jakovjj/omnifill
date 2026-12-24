import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADDRESS_RESOLUTION_VERSION,
  candidateFromAddressValidation,
  candidateFromPlace,
  compareAddressCandidate,
  normalizeAddressInput,
  resolveAddressCandidates,
} from '../address-resolution.js';
import { createGoogleAddressProvider } from '../google-address-provider.js';

const place = ({ line, route, number, city = 'Zagreb', postal = '10000', country = 'HR', source = 'place_details' }) => candidateFromPlace({
  formattedAddress:`${line}, ${postal} ${city}, ${country}`,
  addressComponents:[
    { longText:route, shortText:route, types:['route'] },
    { longText:number, shortText:number, types:['street_number'] },
    { longText:city, shortText:city, types:['locality'] },
    { longText:postal, shortText:postal, types:['postal_code'] },
    { longText:country, shortText:country, types:['country'] },
  ],
}, source);

const validation = ({ line, route, number, city, postal, country }) => candidateFromAddressValidation({
  verdict:{ addressComplete:true, possibleNextAction:'ACCEPT', validationGranularity:'PREMISE' },
  address:{ formattedAddress:`${line}, ${postal} ${city}, ${country}`,
    postalAddress:{ addressLines:[line], locality:city, postalCode:postal, regionCode:country },
    addressComponents:[
      { componentType:'route', componentName:{ text:route }, confirmationLevel:'CONFIRMED' },
      { componentType:'street_number', componentName:{ text:number }, confirmationLevel:'CONFIRMED' },
    ] },
});

test('uses Places for the correct Hungarian street when validation changes köz to árok', () => {
  const order = { address_line1:'Minta koz 21', city:'Budapest', postal_code:'1055', country:'HU' };
  const wrong = validation({ line:'Minta árok 21', route:'Minta árok', number:'21', city:'Budapest', postal:'1054', country:'HU' });
  const correct = place({ line:'Minta köz 21', route:'Minta köz', number:'21', city:'Budapest', postal:'1055', country:'HU' });
  const decision = resolveAddressCandidates({ order, candidates:[wrong, correct] });
  assert.equal(decision.decision, 'verified_with_normalization');
  assert.equal(decision.suggestedAddress.address_line1, 'Minta köz 21');
  assert.equal(decision.suggestedAddress.postal_code, '1055');
  assert.equal(decision.fieldProvenance.address_line1, 'place_details');
});

test('allows an omitted generic Croatian street type as an optional suggestion', () => {
  const order = { address_line1:'Testna 5a', city:'Zagreb', postal_code:'10000', country:'HR' };
  const decision = resolveAddressCandidates({ order, candidates:[place({ line:'Testna ulica 5A', route:'Testna ulica', number:'5A' })] });
  assert.equal(decision.status, 'valid');
  assert.equal(decision.action, 'use_normalized_address');
  assert.equal(decision.suggestedAddress.address_line1, 'Testna ulica 5A');
});

test('preserves the confirmed input postcode when details returns a broader postcode', () => {
  const order = { address_line1:'Vukovarska cesta 6', city:'Zagreb', postal_code:'10020', country:'HR' };
  const confirmed = validation({ line:'Ulica Vukovarska cesta 6', route:'Ulica Vukovarska cesta', number:'6', city:'Zagreb', postal:'10020', country:'HR' });
  const broader = place({ line:'Ulica Vukovarska cesta 6', route:'Ulica Vukovarska cesta', number:'6', postal:'10000' });
  const decision = resolveAddressCandidates({ order, candidates:[broader, confirmed] });
  assert.equal(decision.suggestedAddress.postal_code, '10020');
  assert.equal(decision.fieldProvenance.postal_code, 'address_validation');
});

test('treats Croatian ul. and ulica as equivalent', () => {
  const order = { address_line1:'Maksimirska ul. 4b', city:'Zagreb', postal_code:'10000', country:'HR' };
  const candidate = place({ line:'Ulica Maksimirska 4B', route:'Ulica Maksimirska', number:'4B' });
  const comparison = compareAddressCandidate(normalizeAddressInput(order), candidate);
  assert.equal(comparison.streetIdentity, 'exact');
  assert.equal(comparison.streetType, 'equivalent');
  assert.equal(comparison.houseNumber, 'exact');
});

test('recognizes German str., straße, and strasse as one street identity', () => {
  for (const input of ['Musterstr. 4', 'Musterstraße 4', 'Musterstrasse 4']) {
    const order = { address_line1:input, city:'Berlin', postal_code:'10115', country:'DE' };
    const candidate = place({ line:'Musterstraße 4', route:'Musterstraße', number:'4', city:'Berlin', postal:'10115', country:'DE' });
    const comparison = compareAddressCandidate(normalizeAddressInput(order), candidate);
    assert.equal(comparison.streetIdentity, 'exact', input);
    assert.equal(comparison.streetType, 'equivalent', input);
  }
});

test('distinguishes omitted street types from conflicting types and house numbers', () => {
  const omitted = { address_line1:'Testna 5A', city:'Zagreb', postal_code:'10000', country:'HR' };
  const candidate = place({ line:'Testna ulica 5A', route:'Testna ulica', number:'5A' });
  assert.equal(compareAddressCandidate(normalizeAddressInput(omitted), candidate).streetType, 'omitted');
  const conflict = { address_line1:'Minta koz 21', city:'Budapest', postal_code:'1055', country:'HU' };
  const wrong = validation({ line:'Minta árok 25', route:'Minta árok', number:'25', city:'Budapest', postal:'1055', country:'HU' });
  const comparison = compareAddressCandidate(normalizeAddressInput(conflict), wrong);
  assert.equal(comparison.streetType, 'conflict');
  assert.equal(comparison.houseNumber, 'different');
});

test('never offers a conflicting street type even when every other field matches', () => {
  const order = { address_line1:'Minta koz 21', city:'Budapest', postal_code:'1055', country:'HU' };
  const wrong = validation({ line:'Minta árok 21', route:'Minta árok', number:'21', city:'Budapest', postal:'1055', country:'HU' });
  const decision = resolveAddressCandidates({ order, candidates:[wrong] });
  assert.equal(decision.decision, 'invalid_or_incomplete');
  assert.equal(decision.suggestionAvailable, false);
  assert.equal(decision.suggestedAddress, null);
});

test('holds an order whose postal code belongs to another place and suggests the right one', () => {
  const order = { address_line1:'Testna 5A', city:'Zagreb', postal_code:'10020', country:'HR' };
  const decision = resolveAddressCandidates({ order, candidates:[place({ line:'Testna ulica 5A', route:'Testna ulica', number:'5A', postal:'10000' })] });
  assert.equal(decision.decision, 'postal_code_mismatch');
  assert.equal(decision.status, 'invalid');
  assert.equal(decision.confirmable, true);
  assert.equal(decision.suggestedAddress.postal_code, '10000');
  assert.match(decision.reason, /typed 10020, Google has 10000/);
  const fixed = resolveAddressCandidates({ order:{ ...order, ...decision.suggestedAddress }, candidates:[place({ line:'Testna ulica 5A', route:'Testna ulica', number:'5A', postal:'10000' })] });
  assert.equal(fixed.status, 'valid');
  assert.equal(resolveAddressCandidates({ order, manuallyConfirmed:true }).status, 'valid');
});

test('a postal code Google did not confirm needs a second source', () => {
  const order = { address_line1:'Testna ulica 5A', city:'Zagreb', postal_code:'10020', country:'HR' };
  const validated = level => {
    const candidate = place({ line:'Testna ulica 5A', route:'Testna ulica', number:'5A', postal:'10020' });
    return { ...candidate, quality:{ ...candidate.quality, postalUnconfirmed:true, postalSuspicious:level === 'suspicious' } };
  };
  const found = postal => place({ line:'Testna ulica 5A', route:'Testna ulica', number:'5A', postal });
  const statusOf = candidates => resolveAddressCandidates({ order, candidates }).status;
  assert.equal(statusOf([validated('plausible'), found('10000')]), 'invalid');
  assert.equal(statusOf([validated('suspicious'), found('10020')]), 'valid');
  assert.equal(statusOf([validated('suspicious')]), 'invalid');
  assert.equal(statusOf([validated('plausible')]), 'valid');
});

test('offers a changed street as closest when all delivery-location fields are exact', () => {
  const order = { address_line1:'Oldname 5A', city:'Zagreb', postal_code:'10000', country:'HR' };
  const candidate = place({ line:'Newname ulica 5A', route:'Newname ulica', number:'5A' });
  const decision = resolveAddressCandidates({ order, candidates:[candidate] });
  assert.equal(decision.decision, 'closest_plausible');
  assert.equal(decision.status, 'review');
  assert.equal(decision.suggestionAvailable, true);
});

test('manual confirmation is stable and applying normalization does not loop', () => {
  const original = { address_line1:'Testna 5a', city:'Zagreb', postal_code:'10000', country:'HR' };
  const candidate = place({ line:'Testna ulica 5A', route:'Testna ulica', number:'5A' });
  const first = resolveAddressCandidates({ order:original, candidates:[candidate] });
  const applied = { ...original, ...first.suggestedAddress };
  assert.equal(resolveAddressCandidates({ order:applied, candidates:[candidate] }).decision, 'verified_unchanged');
  assert.equal(resolveAddressCandidates({ order:original, manuallyConfirmed:true }).decision, 'manual_confirmation');
});

test('reports provider unavailable only when no provider returned a candidate', () => {
  const order = { address_line1:'Testna 5A', city:'Zagreb', postal_code:'10000', country:'HR' };
  assert.equal(resolveAddressCandidates({ order, providerErrors:[{ stage:'validation' }] }).decision, 'provider_unavailable');
  assert.equal(resolveAddressCandidates({ order, candidates:[place({ line:'Testna ulica 5A', route:'Testna ulica', number:'5A' })], providerErrors:[{ stage:'validation' }] }).status, 'valid');
});

test('does not flag deliverable US addresses with soft subpremise/DPV-D warnings', () => {
  const order = { address_line1:'100 Example Street Suite 200', city:'Springfield', state:'IL', postal_code:'62701', country:'US' };
  const candidate = candidateFromAddressValidation({
    verdict:{ addressComplete:true, possibleNextAction:'CONFIRM_ADD_SUBPREMISES', validationGranularity:'PREMISE' },
    address:{ postalAddress:{ addressLines:['100 Example Street Suite 200'], locality:'Springfield', administrativeArea:'IL', postalCode:'62701', regionCode:'US' },
      missingComponentTypes:['subpremise'], addressComponents:[
        { componentType:'route', componentName:{ text:'Example Street' }, confirmationLevel:'CONFIRMED' },
        { componentType:'street_number', componentName:{ text:'100' }, confirmationLevel:'CONFIRMED' },
      ] },
    geocode:{ location:{ latitude:39.8017, longitude:-89.6437 } },
    uspsData:{ dpvConfirmation:'D' },
  });
  const decision = resolveAddressCandidates({ order, candidates:[candidate] });
  assert.equal(decision.status, 'valid');
});

test('accepts Danish floor/door unresolvedTokens when core street and postal code are confirmed', () => {
  const order = { address_line1:'Eksempelvej 12 2. tv', city:'København', postal_code:'1550', country:'DK' };
  const candidate = candidateFromAddressValidation({
    verdict:{ validationGranularity:'PREMISE', possibleNextAction:'CONFIRM', hasUnconfirmedComponents:true },
    address:{
      formattedAddress:'Eksempelvej 12, 1550 København, Denmark',
      unresolvedTokens:['2.', 'tv'],
      postalAddress:{ addressLines:['Eksempelvej 12'], locality:'København', postalCode:'1550', regionCode:'DK' },
      addressComponents:[
        { componentType:'route', componentName:{ text:'Eksempelvej' }, confirmationLevel:'CONFIRMED' },
        { componentType:'street_number', componentName:{ text:'12' }, confirmationLevel:'CONFIRMED' },
        { componentType:'postal_code', componentName:{ text:'1550' }, confirmationLevel:'CONFIRMED' },
        { componentType:'locality', componentName:{ text:'København' }, confirmationLevel:'CONFIRMED' },
        { componentType:'country', componentName:{ text:'Denmark' }, confirmationLevel:'CONFIRMED' },
      ],
    },
    geocode:{ location:{ latitude:55.6759, longitude:12.5655 } },
  });
  const decision = resolveAddressCandidates({ order, candidates:[candidate] });
  assert.equal(decision.status, 'valid');
  assert.equal(decision.lat, 55.6759);
});

test('still flags non-existent USPS DPV-N addresses as invalid', () => {
  const order = { address_line1:'99999 Fake Nowhere St', city:'Springfield', state:'IL', postal_code:'62701', country:'US' };
  const candidate = candidateFromAddressValidation({
    verdict:{ validationGranularity:'ROUTE', possibleNextAction:'FIX' },
    address:{ postalAddress:{ addressLines:['99999 Fake Nowhere St'], locality:'Springfield', administrativeArea:'IL', postalCode:'62701', regionCode:'US' },
      addressComponents:[
        { componentType:'route', componentName:{ text:'Fake Nowhere St' }, confirmationLevel:'UNCONFIRMED_AND_SUSPICIOUS' },
      ] },
    uspsData:{ dpvConfirmation:'N' },
  });
  const decision = resolveAddressCandidates({ order, candidates:[candidate] });
  assert.equal(decision.status, 'invalid');
});

test('recognizes an abbreviated "Ste" suite the same as a spelled-out "Suite"', () => {
  // Regression: Google Address Validation confirms this exact address (ACCEPT,
  // USPS DPV=Y), but the abbreviated unit designator used to survive into the
  // street-name comparison as a stray word and force a false "invalid".
  const order = { address_line1:'100 EXAMPLE ST STE 200', city:'Springfield', state:'IL', postal_code:'62701', country:'US' };
  const candidate = candidateFromAddressValidation({
    verdict:{ addressComplete:true, possibleNextAction:'ACCEPT', validationGranularity:'SUB_PREMISE' },
    address:{ postalAddress:{ addressLines:['100 Example St Ste 200'], locality:'Springfield', administrativeArea:'IL', postalCode:'62701-1001', regionCode:'US' },
      addressComponents:[
        { componentType:'street_number', componentName:{ text:'100' }, confirmationLevel:'CONFIRMED' },
        { componentType:'route', componentName:{ text:'Example Street' }, confirmationLevel:'CONFIRMED' },
        { componentType:'subpremise', componentName:{ text:'Suite 200' }, confirmationLevel:'CONFIRMED' },
      ] },
    uspsData:{ dpvConfirmation:'Y', dpvNoStat:'N', dpvVacant:'N' },
  });
  const comparison = compareAddressCandidate(normalizeAddressInput(order), candidate);
  assert.equal(comparison.streetIdentity, 'exact');
  const decision = resolveAddressCandidates({ order, candidates:[candidate] });
  assert.equal(decision.status, 'valid');
});

test('does not treat a Hungarian trailing period as blocking the house number', () => {
  // Regression: "utca 18." (period directly after the number, no space) used
  // to make houseToken() return empty, which trips the pre-Google
  // "address is incomplete" gate before Google is ever contacted.
  const order = { address_line1:'Minta utca 18.', city:'Eger', postal_code:'3300', country:'HU' };
  assert.equal(normalizeAddressInput(order).comparison.houseNumber, '18');
  const candidate = place({ line:'Minta utca 18', route:'Minta utca', number:'18', city:'Eger', postal:'3300', country:'HU' });
  const decision = resolveAddressCandidates({ order, candidates:[candidate] });
  assert.notEqual(decision.decision, 'invalid_or_incomplete');
});

test('does not treat a chained European door number as blocking the house number', () => {
  // Regression: "5/2/9" (Stiege/Tür style door numbering) used to make
  // houseToken() return empty for the same reason as above.
  const order = { address_line1:'Beispielgasse 5/2/9', city:'Wien', postal_code:'1010', country:'AT' };
  assert.notEqual(normalizeAddressInput(order).comparison.houseNumber, '');
});

test('matches a combined-lot Hungarian house number against a paired street_number', () => {
  // Regression: "10-12-34-36" (two dash-joined lot-number pairs)
  // used to only generate the fully glued "10123436" and single-digit
  // candidates. Google's own parser splits this into street_number "10-12"
  // (compact "1012") + subpremise "34-36", which never matched, so accepting
  // Google's own already-confirmed suggestion kept bouncing back to "invalid".
  const order = { address_line1:'Minta utca 10-12-34-36', city:'Budapest', postal_code:'1051', country:'HU' };
  assert.ok(normalizeAddressInput(order).comparison.numberCandidates.includes('1012'));
  const candidate = candidateFromAddressValidation({
    verdict:{ inputGranularity:'SUB_PREMISE', validationGranularity:'PREMISE', geocodeGranularity:'PREMISE', addressComplete:true, hasUnconfirmedComponents:true, possibleNextAction:'ACCEPT' },
    address:{ formattedAddress:'Budapest, Minta utca 10-12-34-36, 1051 Magyarország',
      postalAddress:{ regionCode:'HU', postalCode:'1051', locality:'Budapest', addressLines:['Minta utca 10-12-34-36'] },
      addressComponents:[
        { componentType:'locality', componentName:{ text:'Budapest' }, confirmationLevel:'CONFIRMED' },
        { componentType:'route', componentName:{ text:'Minta utca' }, confirmationLevel:'CONFIRMED' },
        { componentType:'street_number', componentName:{ text:'10-12' }, confirmationLevel:'CONFIRMED' },
        { componentType:'subpremise', componentName:{ text:'34-36' }, confirmationLevel:'UNCONFIRMED_BUT_PLAUSIBLE' },
        { componentType:'postal_code', componentName:{ text:'1051' }, confirmationLevel:'CONFIRMED' },
        { componentType:'country', componentName:{ text:'Magyarország' }, confirmationLevel:'CONFIRMED' },
      ] },
  });
  const decision = resolveAddressCandidates({ order, candidates:[candidate] });
  assert.notEqual(decision.status, 'invalid');
});

test('treats a USPS ZIP+4 suffix as the same postal code as the plain ZIP', () => {
  // Regression: Google/USPS CASS often extends a 5-digit ZIP with a "-NNNN"
  // suffix. Comparing that against the merchant's plain ZIP as a strict
  // equality was landing fully USPS-confirmed addresses in manual review.
  const order = { address_line1:'100 Example St Ste 200', city:'Springfield', state:'IL', postal_code:'62701', country:'US' };
  const candidate = place({ line:'100 Example St Ste 200', route:'Example Street', number:'100', city:'Springfield', postal:'62701-1001', country:'US' });
  assert.equal(compareAddressCandidate(normalizeAddressInput(order), candidate).postcode, 'exact');
});

test('a package-forwarder "C/o" routing suffix does not block a confirmed street match', () => {
  // Regression: Google can't place "C/o ForwarderDemo 000000" (a forwarder name
  // + internal customer reference), and used to return a *second*,
  // UNCONFIRMED_BUT_PLAUSIBLE route/street_number pair built from that junk.
  // componentMap() picked whichever route/number came last in the array
  // (the bogus one), and the input side tokenized the whole suffix as extra
  // street words -- together they made a fully deliverable, confirmed German
  // street address (Musterstrasse 17) register as a street mismatch and
  // fall all the way to "invalid" with no suggestion at all.
  const order = { address_line1:'Musterstraße 17, C/o ForwarderDemo 000000', city:'Hamburg', postal_code:'20095', country:'DE' };
  const candidate = candidateFromAddressValidation({
    verdict:{ inputGranularity:'SUB_PREMISE', validationGranularity:'PREMISE', geocodeGranularity:'PREMISE', hasUnconfirmedComponents:true, possibleNextAction:'ACCEPT' },
    address:{ formattedAddress:'Musterstraße 17/C/o, 20095 Hamburg, Deutschland',
      postalAddress:{ regionCode:'DE', postalCode:'20095', locality:'Hamburg', addressLines:['ForwarderDemo','Musterstraße 17/C/o'] },
      addressComponents:[
        { componentType:'route', componentName:{ text:'Musterstraße' }, confirmationLevel:'CONFIRMED', unexpected:true },
        { componentType:'street_number', componentName:{ text:'17' }, confirmationLevel:'CONFIRMED', unexpected:true },
        { componentType:'subpremise', componentName:{ text:'C/o' }, confirmationLevel:'UNCONFIRMED_BUT_PLAUSIBLE' },
        { componentType:'route', componentName:{ text:'ForwarderDemo' }, confirmationLevel:'UNCONFIRMED_BUT_PLAUSIBLE', unexpected:true },
        { componentType:'street_number', componentName:{ text:'000000' }, confirmationLevel:'UNCONFIRMED_BUT_PLAUSIBLE', unexpected:true },
        { componentType:'postal_code', componentName:{ text:'20095' }, confirmationLevel:'CONFIRMED' },
        { componentType:'locality', componentName:{ text:'Hamburg' }, confirmationLevel:'CONFIRMED' },
        { componentType:'country', componentName:{ text:'Deutschland' }, confirmationLevel:'CONFIRMED' },
      ] },
  });
  assert.equal(candidate.structured.route, 'Musterstraße');
  assert.equal(candidate.structured.houseNumber, '17');
  const decision = resolveAddressCandidates({ order, candidates:[candidate] });
  assert.equal(decision.status, 'valid');
});

test('reattaches the village name for a rural settlement-only suggestion', () => {
  // Regression: for Polish (and similar) rural addresses Google returns just
  // the bare house number in addressLines and moves the village into
  // `locality`, unlike e.g. Czech responses which keep them combined. The
  // suggestion used to come back as address_line1:"115" with no place name,
  // which then failed re-validation as an incomplete address on "apply".
  const order = { address_line1:'Wioska 115', city:'Gmina', postal_code:'30-001', country:'PL' };
  const candidate = candidateFromAddressValidation({
    verdict:{ inputGranularity:'PREMISE', validationGranularity:'PREMISE', geocodeGranularity:'PREMISE', possibleNextAction:'ACCEPT' },
    address:{ formattedAddress:'Wioska 115, 30-001, Polska',
      postalAddress:{ regionCode:'PL', postalCode:'30-001', locality:'Wioska', addressLines:['115'] },
      addressComponents:[
        { componentType:'locality', componentName:{ text:'Wioska' }, confirmationLevel:'CONFIRMED' },
        { componentType:'premise', componentName:{ text:'115' }, confirmationLevel:'CONFIRMED' },
        { componentType:'postal_code', componentName:{ text:'30-001' }, confirmationLevel:'CONFIRMED' },
        { componentType:'administrative_area_level_3', componentName:{ text:'Gmina' }, confirmationLevel:'CONFIRMED', unexpected:true },
        { componentType:'country', componentName:{ text:'Polska' }, confirmationLevel:'CONFIRMED' },
      ] },
  });
  assert.equal(candidate.fields.address_line1, 'Wioska 115');
  const decision = resolveAddressCandidates({ order, candidates:[candidate] });
  assert.equal(decision.suggestedAddress.address_line1, 'Wioska 115');
  // The suggestion must survive being re-submitted as-is (what "apply
  // suggestion" does) without falling back into the incomplete-address gate.
  const reapplied = { ...order, ...decision.suggestedAddress };
  assert.notEqual(resolveAddressCandidates({ order:reapplied, candidates:[candidate] }).decision, 'invalid_or_incomplete');
});

test('accepts settlement-numbered addresses and uses the postal ISO country code', () => {
  const order = { address_line1:'Vesnice 12', city:'Vesnice', postal_code:'11000', country:'CZ' };
  const candidate = candidateFromAddressValidation({
    verdict:{ addressComplete:true, possibleNextAction:'ACCEPT', validationGranularity:'PREMISE' },
    address:{ postalAddress:{ addressLines:['Věsnice 12'], locality:'Věsnice', postalCode:'11000', regionCode:'CZ' },
      addressComponents:[
        { componentType:'premise', componentName:{ text:'12' }, confirmationLevel:'CONFIRMED' },
        { componentType:'locality', componentName:{ text:'Věsnice' }, confirmationLevel:'CONFIRMED' },
        { componentType:'country', componentName:{ text:'Česko' }, confirmationLevel:'CONFIRMED' },
      ] },
  });
  const comparison = compareAddressCandidate(normalizeAddressInput(order), candidate);
  assert.equal(candidate.fields.country, 'CZ');
  assert.equal(comparison.streetIdentity, 'exact');
  assert.equal(comparison.houseNumber, 'exact');
  assert.equal(comparison.country, 'exact');
  assert.equal(resolveAddressCandidates({ order, candidates:[candidate] }).decision, 'verified_with_normalization');
});

test('distinguishes a number in the street name from the house number', () => {
  const order = { address_line1:'3 Testowa 99', city:'Warszawa', postal_code:'00-950', country:'PL' };
  const candidate = validation({ line:'3 Testowa 99', route:'3 Testowa', number:'99', city:'Warszawa', postal:'00-950', country:'PL' });
  const comparison = compareAddressCandidate(normalizeAddressInput(order), candidate);
  assert.equal(comparison.streetIdentity, 'exact');
  assert.equal(comparison.houseNumber, 'exact');
  assert.equal(resolveAddressCandidates({ order, candidates:[candidate] }).decision, 'verified_unchanged');
});

test('accepts a UK house that is named instead of numbered', () => {
  // Regression: houses with no number at all (common in UK/Ireland rural
  // addresses) used to trip the local "add a house number" gate before Google
  // was ever contacted, and even past that gate the comparison logic only knew
  // how to match *numeric* house numbers against Google's premise field.
  const order = { address_line1:'Oak House, Meadow Lane', city:'Norwich', postal_code:'NR2 1NH', country:'GB' };
  assert.equal(normalizeAddressInput(order).comparison.houseNumber, '');
  const candidate = candidateFromAddressValidation({
    verdict:{ addressComplete:true, possibleNextAction:'ACCEPT', validationGranularity:'PREMISE' },
    address:{ postalAddress:{ addressLines:['Oak House, Meadow Lane'], locality:'Norwich', postalCode:'NR2 1NH', regionCode:'GB' },
      addressComponents:[
        { componentType:'route', componentName:{ text:'Meadow Lane' }, confirmationLevel:'CONFIRMED' },
        { componentType:'premise', componentName:{ text:'Oak House' }, confirmationLevel:'CONFIRMED' },
        { componentType:'locality', componentName:{ text:'Norwich' }, confirmationLevel:'CONFIRMED' },
      ] },
  });
  const comparison = compareAddressCandidate(normalizeAddressInput(order), candidate);
  assert.equal(comparison.streetIdentity, 'exact');
  assert.equal(comparison.houseNumber, 'exact');
  const decision = resolveAddressCandidates({ order, candidates:[candidate] });
  assert.equal(decision.status, 'valid');
});

test('folds a hamlet name embedded in the street line into the settlement check', () => {
  // Regression: rural UK/Ireland addresses often pack a hamlet name into
  // address_line1 alongside the house name and street, while the order's
  // own `city` field holds the wider postal town instead. Once the named
  // premise itself matches, a leftover token that's actually the
  // candidate's own locality shouldn't register as a street disagreement.
  const order = { address_line1:'Elm Cottage, Brook Road, Westville', city:'Canterbury', postal_code:'CT1 2JE', country:'GB' };
  const candidate = candidateFromAddressValidation({
    verdict:{ addressComplete:true, possibleNextAction:'ACCEPT', validationGranularity:'PREMISE' },
    address:{ postalAddress:{ addressLines:['Elm Cottage, Brook Road, Westville'], locality:'Westville', postalCode:'CT1 2JE', regionCode:'GB' },
      addressComponents:[
        { componentType:'route', componentName:{ text:'Brook Road' }, confirmationLevel:'CONFIRMED' },
        { componentType:'premise', componentName:{ text:'Elm Cottage' }, confirmationLevel:'CONFIRMED' },
        { componentType:'locality', componentName:{ text:'Westville' }, confirmationLevel:'CONFIRMED' },
      ] },
  });
  const comparison = compareAddressCandidate(normalizeAddressInput(order), candidate);
  assert.equal(comparison.streetIdentity, 'exact');
  assert.equal(comparison.houseNumber, 'exact');
});

test('still rejects an address with no street or house identifier before contacting a provider', () => {
  const order = { address_line1:'', city:'Norwich', postal_code:'NR2 1NH', country:'GB' };
  assert.equal(resolveAddressCandidates({ order }).decision, 'invalid_or_incomplete');
});

test('rejects Null Island (0, 0) and null coordinates as missing map pin', () => {
  const candidate = candidateFromAddressValidation({
    verdict:{ validationGranularity:'PREMISE', possibleNextAction:'ACCEPT' },
    address:{ postalAddress:{ addressLines:['Osiedle Przykładowe 3/4'], locality:'Przykładowo', postalCode:'00-001', regionCode:'PL' },
      addressComponents:[
        { componentType:'route', componentName:{ text:'Osiedle Przykładowe' }, confirmationLevel:'CONFIRMED' },
        { componentType:'street_number', componentName:{ text:'3/4' }, confirmationLevel:'CONFIRMED' },
      ] },
    geocode:{ location:{ latitude:0, longitude:0 } },
  });
  assert.equal(candidate.location.lat, null);
  assert.equal(candidate.location.lng, null);
});

test('uses one versioned fingerprint generation', () => {
  assert.equal(ADDRESS_RESOLUTION_VERSION, 'address-resolution-v3');
});

test('provider calls validation then single textSearch fallback on a street-type conflict', async () => {
  const calls = [];
  const responses = [
    { ok:true, json:async () => ({ responseId:'r1', result:{ verdict:{ addressComplete:true, possibleNextAction:'ACCEPT', validationGranularity:'PREMISE' }, address:{ postalAddress:{ addressLines:['Minta árok 21'], locality:'Budapest', postalCode:'1054', regionCode:'HU' }, addressComponents:[{ componentType:'route', componentName:{ text:'Minta árok' } }, { componentType:'street_number', componentName:{ text:'21' } }] } } }) },
    { ok:true, json:async () => ({ places:[{ id:'correct', formattedAddress:'Minta köz 21, 1055 Budapest, HU', location:{ latitude:47.48, longitude:19.01 }, addressComponents:[{ longText:'Minta köz', types:['route'] }, { longText:'21', types:['street_number'] }, { longText:'Budapest', types:['locality'] }, { longText:'1055', types:['postal_code'] }, { shortText:'HU', types:['country'] }] }] }) },
  ];
  const provider = createGoogleAddressProvider({ apiKey:'test', fetchImpl:async (url) => { calls.push(String(url)); return responses.shift(); } });
  const result = await provider.collectCandidates({ address_line1:'Minta koz 21', city:'Budapest', postal_code:'1055', country:'HU' });
  assert.equal(result.candidates.length, 2);
  assert.match(calls[0], /addressvalidation/);
  assert.match(calls[1], /searchText/);
});
