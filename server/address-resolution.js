// Address resolution is intentionally provider-neutral. Provider adapters turn
// responses into candidates, then this module compares and ranks those
// candidates without mutating the saved order.

export const ADDRESS_RESOLUTION_VERSION = 'address-resolution-v3';

const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
const fold = value => clean(value).normalize('NFKD').replace(/\p{M}/gu, '').toLocaleLowerCase('en').replace(/ß/g, 'ss');
const tokens = value => fold(value).match(/[\p{L}\p{N}]+/gu) || [];
const compact = value => fold(value).replace(/[^\p{L}\p{N}]/gu, '');

const DEFAULT_TYPES = {
  st:'street', street:'street', rd:'road', road:'road', ave:'avenue', av:'avenue', avenue:'avenue',
  blvd:'boulevard', bd:'boulevard', boulevard:'boulevard', dr:'drive', drive:'drive', ln:'lane', lane:'lane',
  ct:'court', court:'court', cir:'circle', circle:'circle', pl:'place', place:'place',
  ter:'terrace', terrace:'terrace', trl:'trail', trail:'trail', pkwy:'parkway', parkway:'parkway',
  hwy:'highway', highway:'highway', way:'way',
  str:'strasse', strasse:'strasse', 'straße':'strasse',
  ul:'ulica', ulica:'ulica', al:'aleja', aleja:'aleja',
  rue:'rue', via:'via', viale:'viale', piazza:'piazza', calle:'calle', avda:'avenida', avenida:'avenida',
  vej:'vej', gade:'gade', alle:'alle', 'allé':'alle', straat:'straat', laan:'laan',
  n:'north', north:'north', s:'south', south:'south', e:'east', east:'east', w:'west', west:'west',
  ne:'northeast', northeast:'northeast', nw:'northwest', northwest:'northwest',
  se:'southeast', southeast:'southeast', sw:'southwest', southwest:'southwest',
};

const LOCALE_PROFILES = {
  default:{ languageCode:'en', aliases:DEFAULT_TYPES },
  HR:{ languageCode:'hr', aliases:{ ...DEFAULT_TYPES, ul:'ulica', ulica:'ulica' } },
  HU:{ languageCode:'hu', aliases:{ ...DEFAULT_TYPES, koz:'koz', 'köz':'koz', arok:'arok', 'árok':'arok', ut:'ut', 'út':'ut', utca:'utca' } },
  DE:{ languageCode:'de', aliases:{ ...DEFAULT_TYPES, str:'strasse', strasse:'strasse', 'straße':'strasse' } },
  FR:{ languageCode:'fr', aliases:{ ...DEFAULT_TYPES, av:'avenue', bd:'boulevard', rue:'rue' } },
  IT:{ languageCode:'it', aliases:{ ...DEFAULT_TYPES, v:'via', via:'via', viale:'viale', pza:'piazza', piazza:'piazza' } },
  DK:{ languageCode:'da', aliases:{ ...DEFAULT_TYPES, vej:'vej', gade:'gade', alle:'alle', 'allé':'alle' } },
  PL:{ languageCode:'pl', aliases:{ ...DEFAULT_TYPES, ul:'ulica', ulica:'ulica', al:'aleja', aleja:'aleja' } },
  NL:{ languageCode:'nl', aliases:{ ...DEFAULT_TYPES, str:'straat', straat:'straat', ln:'laan', laan:'laan' } },
  ES:{ languageCode:'es', aliases:{ ...DEFAULT_TYPES, c:'calle', calle:'calle', av:'avenida', avda:'avenida', avenida:'avenida' } },
};

export const localeProfile = country => LOCALE_PROFILES[clean(country).toUpperCase()] || LOCALE_PROFILES.default;

const streetTokens = (value, profile) => tokens(value).flatMap(token => {
  if (profile === LOCALE_PROFILES.DE) {
    const suffix = token.match(/^(.+?)(str|strasse)$/u);
    if (suffix) return [suffix[1], 'strasse'];
  }
  return [profile.aliases[token] || token];
});

// USPS Publication 28 secondary unit designators, plus common abbreviations
// (Ste, Fl, Bldg, Rm, Trlr, Ph, Dept). Google frequently returns addresses
// standardized to these abbreviated forms, so the input side needs to
// recognize them too or they pollute the street-name comparison.
const UNIT_WORDS = new Set([
  'apt','apartment','suite','ste','unit','flat','fl','floor','bldg','building',
  'rm','room','trlr','trailer','ph','penthouse','dept','department','lot',
]);
const unitMatch = value => clean(value).match(new RegExp(`(?:\\b(?:${[...UNIT_WORDS].join('|')})\\b|#)\\s*([\\p{L}\\p{N}-]+)`, 'iu'))?.[1] || '';
// Allows a trailing period (common in Hungarian "utca 5." addresses) and
// chained slash/dash segments (door numbers like "1/2/3" or "5/a") instead
// of only a single optional "/digit" suffix.
const houseToken = value => (clean(value).match(/(?:^|\s)(\d+[\p{L}]?(?:[/-](?:\d+[\p{L}]?|[\p{L}]))*)(?=[\s,.]|$)/iu) || [])[1] || '';

// A "C/o Forwarder 12345" (or "care of" / "attn") suffix is a delivery
// routing instruction, not part of the street -- customers commonly append
// one when shipping through a package forwarder. Left in, the forwarder name
// and reference number get tokenized as bogus extra street words and never
// match anything Google returns. It's stripped for comparison purposes only;
// resolveAddressCandidates re-attaches it to any suggested address so the
// forwarder's routing reference isn't silently dropped.
const ROUTING_SUFFIX_RE = /(?:^|[,\s])((?:c\s*\/?\s*o|care\s+of|attn\.?|attention)\b.*)$/iu;
const routingSuffix = value => clean(clean(value).match(ROUTING_SUFFIX_RE)?.[1] || '');
const streetLineWithoutRoutingSuffix = value => {
  const original = clean(value);
  const suffix = routingSuffix(original);
  return suffix ? clean(original.slice(0, original.length - suffix.length).replace(/[,\s]+$/, '')) : original;
};

export const normalizeAddressInput = order => {
  const country = clean(order?.country).toUpperCase();
  const profile = localeProfile(country);
  const suffix = routingSuffix(order?.address_line1);
  const streetLine = streetLineWithoutRoutingSuffix(order?.address_line1);
  const lineTokens = streetTokens(streetLine, profile);
  const typeIndexes = lineTokens.map((token, index) => Object.values(profile.aliases).includes(token) ? index : -1).filter(index => index >= 0);
  const streetType = typeIndexes.length ? lineTokens[typeIndexes[0]] : '';
  const number = compact(houseToken(streetLine));
  const unit = compact(unitMatch(streetLine));
  // Some buildings have two dash-joined number groups (e.g. in
  // Hungary, "10-12-34-36" for a combined-lot building, where Google's own parser
  // splits it into street_number "10-12" + subpremise "34-36"). Individual
  // digit tokens alone won't match Google's paired form, so also generate
  // each adjacent-pair grouping as a candidate.
  const numberGroups = [...streetLine.matchAll(/\d+[\p{L}]?(?:[/-]\d+[\p{L}]?)?/gu)].map(match => compact(match[0]));
  const numberCandidates = [...new Set([number, ...numberGroups,
    ...lineTokens.filter(token => /\d/u.test(token)).map(compact)].filter(Boolean))];
  const streetCore = lineTokens.filter(token => token !== streetType && compact(token) !== number
    && compact(token) !== unit && !UNIT_WORDS.has(token));
  return {
    original:{
      address_line1:clean(order?.address_line1), city:clean(order?.city), state:clean(order?.state),
      postal_code:clean(order?.postal_code), country,
    },
    comparison:{ streetCore, streetType, houseNumber:number, numberCandidates, lineTokens, unit, city:compact(order?.city),
      state:compact(order?.state), postcode:compact(order?.postal_code), country:compact(country), routingSuffix:suffix },
    profile,
  };
};

// Google sometimes returns two components of the same type when the input
// has trailing junk it can't place (e.g. a "C/o Forwarder 12345" routing
// suffix): the real, CONFIRMED route/number, plus a second UNCONFIRMED_BUT_
// PLAUSIBLE guess built from the junk. Without a confirmation-level
// preference, whichever one appears last in the array silently wins.
const CONFIRMATION_RANK = { CONFIRMED:2, UNCONFIRMED_BUT_PLAUSIBLE:1 };
const componentMap = components => {
  const result = new Map();
  for (const component of components || []) {
    const types = Array.isArray(component?.types) ? component.types : Array.isArray(component?.componentType) ? component.componentType : [component?.componentType];
    const rank = CONFIRMATION_RANK[component?.confirmationLevel] || 0;
    for (const type of types.filter(Boolean)) {
      const existingRank = result.has(type) ? (CONFIRMATION_RANK[result.get(type)?.confirmationLevel] || 0) : -1;
      if (rank > existingRank) result.set(type, component);
    }
  }
  return result;
};

const componentText = (map, type, short = false) => {
  const component = map.get(type) || {};
  return clean(short
    ? component.shortText || component.componentName?.text || component.longText
    : component.longText || component.componentName?.text || component.shortText);
};

export const isValidCoordinatePair = (lat, lng) => {
  if (lat === null || lat === undefined || lat === '' || lng === null || lng === undefined || lng === '') return false;
  const la = Number(lat);
  const lo = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(lo)) return false;
  if (Math.abs(la) > 90 || Math.abs(lo) > 180) return false;
  // Reject Null Island (0, 0 in the Gulf of Guinea) — returned when coordinates are empty/unset.
  if (Math.abs(la) < 0.0001 && Math.abs(lo) < 0.0001) return false;
  return true;
};

const structuredCandidate = ({ source, address, components, formatted, location, quality = {} }) => {
  const map = componentMap(components);
  const route = componentText(map, 'route');
  const houseNumber = componentText(map, 'street_number') || componentText(map, 'premise');
  const unit = componentText(map, 'subpremise');
  const city = componentText(map, 'locality') || componentText(map, 'postal_town') || componentText(map, 'sublocality') || clean(address?.city);
  const state = componentText(map, 'administrative_area_level_1', true) || clean(address?.state);
  const postal = componentText(map, 'postal_code', true) || clean(address?.postal_code);
  const country = (componentText(map, 'country', true) || clean(address?.country)).toUpperCase();
  const rawLine1 = clean(address?.address_line1) || [route, houseNumber].filter(Boolean).join(' ');
  // Rural addresses in several countries (e.g. Polish villages) have no
  // street name at all -- Google returns just the bare number in
  // addressLines and puts the settlement name in `locality` instead. Left
  // as-is, that produces a line1 like "115" with no place name attached,
  // which then fails re-validation as an incomplete address.
  const line1 = !route && houseNumber && city && !fold(rawLine1).includes(fold(city))
    ? clean(`${city} ${rawLine1}`)
    : rawLine1;
  return {
    source, formatted:clean(formatted), fields:{ address_line1:line1, city, state, postal_code:postal, country },
    // `locality` here is the addressComponents-derived settlement name, kept
    // distinct from fields.city: address_validation overrides fields.city
    // with postalAddress.locality (the Royal-Mail-style postal town), which
    // for a UK/Ireland hamlet can differ from the addressComponents
    // `locality` type (the hamlet itself, e.g. "Westville" vs. postal town
    // "Exampletown") -- streetIdentity matching needs the hamlet name.
    structured:{ route, houseNumber, unit, locality:city }, quality,
    location: isValidCoordinatePair(location?.latitude, location?.longitude)
      ? { lat: Number(location.latitude), lng: Number(location.longitude) }
      : { lat: null, lng: null },
    provenance:Object.fromEntries(['address_line1','city','state','postal_code','country'].map(field => [field, source])),
  };
};

export const candidateFromAddressValidation = result => {
  if (!result?.address) return null;
  const postal = result.address.postalAddress || {};
  const lines = (postal.addressLines || []).map(clean).filter(Boolean);
  const verdict = result.verdict || {};
  const missing = result.address.missingComponentTypes || [];
  const unresolved = result.address.unresolvedTokens || [];
  const suspicious = (result.address.addressComponents || []).some(component => component?.confirmationLevel === 'UNCONFIRMED_AND_SUSPICIOUS');
  const nextAction = clean(verdict.possibleNextAction).toUpperCase();
  const granularity = clean(verdict.validationGranularity).toUpperCase();
  const dpv = clean(result.uspsData?.dpvConfirmation).toUpperCase();
  const components = result.address.addressComponents || [];
  const compMap = componentMap(components);
  const postalLevel = clean(compMap.get('postal_code')?.confirmationLevel).toUpperCase();
  const hasConfirmedCore = ['SUB_PREMISE', 'PREMISE', 'PREMISE_PROXIMITY', 'ROUTE'].includes(granularity)
    && (compMap.has('route') || compMap.has('premise') || compMap.has('street_number'))
    && Boolean(clean(postal.postalCode) || compMap.has('postal_code'))
    && Boolean(clean(postal.locality) || compMap.has('locality') || compMap.has('postal_town'));
  const hasCoords = isValidCoordinatePair(result.geocode?.location?.latitude, result.geocode?.location?.longitude);
  // Deliverability-first: only hard-invalid when Google cannot locate the
  // address on the map, USPS explicitly rejects it (dpv N / NoStat), or core
  // delivery components are missing. Harmless extra tokens (Danish floor/door
  // "3. th", apt notes, C/o) in unresolvedTokens do not invalidate a confirmed
  // street + postal delivery point.
  const missingCore = missing.some(type => ['locality', 'postal_code', 'country'].includes(type))
    || (missing.includes('route') && !compMap.has('premise') && !compMap.has('street_number'));
  const invalid = ['OTHER', 'GRANULARITY_UNSPECIFIED'].includes(granularity)
    || missingCore
    || dpv === 'N' || result.uspsData?.dpvNoStat === 'Y'
    || ((nextAction === 'FIX' || suspicious) && !hasConfirmedCore)
    || (unresolved.length > 0 && !hasConfirmedCore);
  // Soft hints like CONFIRM, PREMISE_PROXIMITY, ROUTE, hasUnconfirmedComponents,
  // or USPS dpv D/S are normal for deliverable addresses worldwide and should
  // not flag the order when the core delivery point is confirmed on the map.
  const reviewRequired = !invalid && (
    result.uspsData?.dpvVacant === 'Y'
    || (!hasCoords && !hasConfirmedCore)
    || (nextAction === 'FIX' && hasConfirmedCore)
  );
  const candidate = structuredCandidate({
    source:'address_validation',
    address:{ address_line1:lines.join(', '), city:postal.locality, state:postal.administrativeArea, postal_code:postal.postalCode, country:postal.regionCode },
    components:result.address.addressComponents,
    formatted:result.address.formattedAddress,
    location:result.geocode?.location,
    quality:{ complete:!!verdict.addressComplete, nextAction, granularity, providerConfirmed:true,
      invalid, reviewRequired, hasSuspicious:suspicious,
      // Google can hand back the typed postal code without having confirmed it.
      postalUnconfirmed:/^UNCONFIRMED/.test(postalLevel), postalSuspicious:postalLevel === 'UNCONFIRMED_AND_SUSPICIOUS' },
  });
  // postalAddress is the validation API's canonical field-level result. In
  // particular, regionCode is an ISO code while the country component can be
  // a localized display name such as "Česko".
  const canonicalPostalFields = {
    city:clean(postal.locality),
    state:clean(postal.administrativeArea),
    postal_code:clean(postal.postalCode),
    country:clean(postal.regionCode).toUpperCase(),
  };
  for (const [field, value] of Object.entries(canonicalPostalFields)) {
    if (value) candidate.fields[field] = value;
  }
  return candidate;
};

export const candidateFromPlace = (place, source = 'place_details') => structuredCandidate({
  source, components:place?.addressComponents, formatted:place?.formattedAddress,
  address:place, location:place?.location,
  quality:{ complete:true, providerConfirmed:true, placeId:clean(place?.id) },
});

const sorted = values => [...values].sort().join('|');
export const compareAddressCandidate = (normalizedInput, candidate) => {
  const profile = normalizedInput.profile;
  const routeTokens = streetTokens(candidate?.structured?.route, profile);
  const candidateType = routeTokens.find(token => Object.values(profile.aliases).includes(token)) || '';
  const candidateCore = routeTokens.filter(token => token !== candidateType);
  const input = normalizedInput.comparison;
  const candidateNumber = compact(candidate?.structured?.houseNumber);
  const candidateNumberTokens = streetTokens(candidate?.structured?.houseNumber, profile);
  const candidateUnitTokens = streetTokens(candidate?.structured?.unit, profile);
  const tokensToRemove = [...candidateNumberTokens, ...candidateUnitTokens];
  const remainingRemovals = new Map();
  for (const token of tokensToRemove) remainingRemovals.set(token, (remainingRemovals.get(token) || 0) + 1);
  const inputCore = input.lineTokens.filter(token => {
    if (token === input.streetType || UNIT_WORDS.has(token) || (input.unit && compact(token) === input.unit)) return false;
    const remaining = remainingRemovals.get(token) || 0;
    if (!remaining) return true;
    remainingRemovals.set(token, remaining - 1);
    return false;
  });
  const settlementTokens = streetTokens(candidate?.structured?.locality || candidate?.fields?.city, profile);
  const settlementNumberAddress = !candidateCore.length && candidate?.structured?.houseNumber
    && settlementTokens.length && sorted(settlementTokens) === sorted(inputCore);
  // UK/Ireland rural addresses often name the house ("Oak House") rather
  // than number it, and pack a hamlet name into address_line1 alongside the
  // street (the postal town, not the hamlet, is what ends up in `city`).
  // Once the named premise itself matches (see houseNumber below), a
  // leftover token that's actually the candidate's own locality shouldn't
  // count as a street disagreement.
  const inputCoreWithoutSettlement = settlementTokens.length ? inputCore.filter(token => !settlementTokens.includes(token)) : inputCore;
  // Extra trailing floor/door/side tokens (e.g. Danish "3. th", "2. tv", "st. mf",
  // German "2. OG", French "bis"/"ter") shouldn't turn a confirmed street match
  // into a street mismatch when every candidate street token is present in input.
  const EXTRA_FLOOR_OR_UNIT_TOKEN = /^(?:\d+[\p{L}]?|th|tv|mf|sal|kl|og|eg|ug|et|bis|ter|bt|esc|piso|pta|dpto|int|ext)$/iu;
  const inputCoreSubsetMatch = candidateCore.length > 0
    && candidateCore.every(token => inputCoreWithoutSettlement.includes(token))
    && inputCoreWithoutSettlement.every(token => candidateCore.includes(token) || EXTRA_FLOOR_OR_UNIT_TOKEN.test(token));
  const streetIdentity = (candidateCore.length && (sorted(candidateCore) === sorted(inputCore)
    || sorted(candidateCore) === sorted(inputCoreWithoutSettlement)
    || inputCoreSubsetMatch)) || settlementNumberAddress
    ? 'exact' : 'different';
  const streetType = !input.streetType ? (candidateType ? 'omitted' : 'none')
    : input.streetType === candidateType ? 'equivalent' : 'conflict';
  // A premise can be a number ("12") or, for houses with no number at all, a
  // name Google/USPS returns as text ("Oak House"). Numbers are compared
  // against the digit candidates extracted from the input; names are matched
  // by checking the input's own address line actually mentions that name.
  const houseNumber = !candidateNumber ? 'missing'
    : /^\d/u.test(candidateNumber)
      ? (!input.numberCandidates.length ? 'missing' : input.numberCandidates.includes(candidateNumber) ? 'exact' : 'different')
      : (compact(normalizedInput.original.address_line1).includes(candidateNumber) ? 'exact' : 'different');
  const unit = !input.unit || !compact(candidate?.structured?.unit) ? 'unknown'
    : input.unit === compact(candidate.structured.unit) ? 'exact' : 'different';
  const valueMatch = (inputValue, candidateValue) => !inputValue || !compact(candidateValue) ? 'missing' : inputValue === compact(candidateValue) ? 'exact' : 'different';
  // Google (and USPS CASS) routinely extends a plain postal code with a more
  // precise suffix, e.g. US ZIP "62701" -> "62701-1001". That's the same
  // delivery point, not a disagreement, so treat either value being a prefix
  // of the other as exact.
  const postcodeMatch = (inputValue, candidateValue) => {
    const candidateCompact = compact(candidateValue);
    if (!inputValue || !candidateCompact) return 'missing';
    if (inputValue === candidateCompact) return 'exact';
    return candidateCompact.startsWith(inputValue) || inputValue.startsWith(candidateCompact) ? 'exact' : 'different';
  };
  return { streetIdentity, streetType, houseNumber, unit,
    city:valueMatch(input.city, candidate?.fields?.city), postcode:postcodeMatch(input.postcode, candidate?.fields?.postal_code),
    country:valueMatch(input.country, candidate?.fields?.country) };
};

export const scoreAddressCandidate = (candidate, comparison) => {
  let score = 0;
  score += comparison.streetIdentity === 'exact' ? 35 : -45;
  score += ['equivalent','omitted','none'].includes(comparison.streetType) ? 10 : -35;
  score += comparison.houseNumber === 'exact' ? 25 : comparison.houseNumber === 'different' ? -55 : -15;
  score += comparison.country === 'exact' ? 15 : -60;
  score += comparison.postcode === 'exact' ? 12 : comparison.postcode === 'different' ? -12 : 0;
  score += comparison.city === 'exact' ? 8 : comparison.city === 'different' ? -8 : 0;
  score += candidate.quality?.providerConfirmed ? 4 : 0;
  score += candidate.quality?.hasSuspicious ? -20 : 0;
  return score;
};

const capitalizationOnly = (left, right) => clean(left) !== clean(right) && clean(left).toLocaleLowerCase() === clean(right).toLocaleLowerCase();
const suggestionDiffers = (input, fields) => Object.keys(input.original).some(field => {
  const left = clean(input.original[field]);
  const right = clean(fields?.[field]);
  return right && fold(left) !== fold(right) || (field === 'address_line1' && right && left !== right && !capitalizationOnly(left, right));
});

// Google's candidate never carries a routing suffix (it can't confirm one),
// so a suggestion built from the candidate alone would silently drop it.
const withRoutingSuffix = (line1, suffix) => (!suffix || fold(line1).includes(fold(suffix)))
  ? line1 : clean(`${line1}, ${suffix}`);

// When there's a routing suffix, Google's own raw address line was often
// built from the same junk that produced it (e.g. two addressLines split
// around "C/o ..."). The structured route+number is trustworthy once
// streetIdentity==='exact' has confirmed it; prefer rebuilding the line from
// that over Google's possibly-contaminated formatted line.
const candidateAddressLine1 = (candidate, suffix) => {
  const structuredLine1 = [candidate.structured.route, candidate.structured.houseNumber].filter(Boolean).join(' ');
  const base = suffix && structuredLine1 ? structuredLine1 : candidate.fields.address_line1;
  return withRoutingSuffix(base, suffix);
};

// Google knows this street and house number in this country.
const isSameDoor = item => item.comparison.streetIdentity === 'exact'
  && item.comparison.streetType !== 'conflict' && item.comparison.houseNumber === 'exact'
  && item.comparison.country === 'exact';

// The typed postal code belongs to another place, or Google doubts it and nothing else
// confirms it. A parcel with a wrong code gets lost, so such an order is held.
const postalCodeProblem = (input, ranked) => {
  const usable = ranked.filter(item => !item.candidate.quality?.invalid && item.comparison.country === 'exact');
  const confirmed = usable.some(item => item.comparison.postcode === 'exact' && !item.candidate.quality?.postalUnconfirmed
    && (item.comparison.streetIdentity === 'exact' || (item.comparison.houseNumber === 'exact' && item.comparison.city === 'exact')));
  if (confirmed) return null;
  const other = usable.find(item => isSameDoor(item) && item.comparison.postcode === 'different');
  if (other) {
    return { match:other, reason:`The postal code does not match this address. The customer typed ${input.original.postal_code}, Google has ${other.candidate.fields.postal_code}.` };
  }
  const doubted = usable.find(item => item.comparison.postcode === 'exact' && item.candidate.quality?.postalSuspicious);
  return doubted ? { match:doubted, reason:`Google could not confirm the postal code ${input.original.postal_code} for this address.` } : null;
};

const safeSuggestion = (input, ranked, otherPostalCode = null) => {
  const compatible = ranked.filter(isSameDoor);
  if (!compatible.length) return null;
  const strongest = field => compatible.find(item => item.comparison[field] === 'exact') || compatible[0];
  const street = compatible[0];
  const postcode = otherPostalCode || strongest('postcode');
  const city = strongest('city');
  const fields = {
    address_line1:candidateAddressLine1(street.candidate, input.comparison.routingSuffix),
    city:city.candidate.fields.city || input.original.city,
    state:city.candidate.fields.state || input.original.state,
    postal_code:otherPostalCode || postcode.comparison.postcode === 'exact' ? postcode.candidate.fields.postal_code : input.original.postal_code,
    country:input.original.country,
  };
  return { fields, provenance:{ address_line1:street.candidate.source, city:city.candidate.source,
    state:city.candidate.source, postal_code:postcode.candidate.source, country:'input' } };
};

export const resolveAddressCandidates = ({ order, candidates = [], providerErrors = [], manuallyConfirmed = false }) => {
  const input = normalizeAddressInput(order);
  // A numeric house number isn't required here: UK/Ireland houses that are
  // named rather than numbered (e.g. "Oak House, Meadow Lane") have none,
  // and streetCore already guarantees there's *something* identifying the
  // premise/street to send to the provider for a real verdict.
  if (!input.original.address_line1 || !input.comparison.streetCore.length
      || !input.original.city || !input.original.postal_code || !input.original.country) {
    return { decision:'invalid_or_incomplete', status:'invalid', action:'fix', confirmable:false,
      reason:'The shipping address is incomplete. Add a street or house name, city, postal code, and country.', suggestionAvailable:false, suggestedAddress:null, rankedCandidates:[] };
  }
  const rankedCandidates = candidates.filter(Boolean).map(candidate => {
    const comparison = compareAddressCandidate(input, candidate);
    return { candidate, comparison, score:scoreAddressCandidate(candidate, comparison) };
  }).sort((a, b) => b.score - a.score);
  const postalProblem = manuallyConfirmed ? null : postalCodeProblem(input, rankedCandidates);
  const safe = safeSuggestion(input, rankedCandidates, postalProblem?.match.comparison.postcode === 'different' ? postalProblem.match : null);
  const exact = rankedCandidates.find(item => item.score >= 85 && item.comparison.postcode === 'exact'
    && item.comparison.city === 'exact' && !item.candidate.quality?.invalid && !item.candidate.quality?.reviewRequired);
  // Deliverability-first match: Google found a valid map pin in the right
  // country, street, and postal code without a conflicting street type or house
  // number (e.g. borough/hamlet city alias or rural/named house). Another postal
  // code is caught by postalCodeProblem, other street names fall through to `closest_plausible`.
  const deliverableMatch = !exact && rankedCandidates.find(item => {
    const c = item.candidate;
    const cmp = item.comparison;
    const hasCoords = isValidCoordinatePair(c?.location?.lat, c?.location?.lng);
    if (c?.quality?.invalid || c?.quality?.reviewRequired || !hasCoords) return false;
    if (cmp.country !== 'exact' || cmp.streetType === 'conflict' || cmp.houseNumber === 'different') return false;
    return cmp.postcode === 'exact' && cmp.streetIdentity === 'exact';
  });
  const reviewMatch = rankedCandidates.find(item => item.score >= 85 && item.comparison.postcode === 'exact'
    && item.comparison.city === 'exact' && !item.candidate.quality?.invalid && item.candidate.quality?.reviewRequired);
  const plausible = rankedCandidates.find(item => {
    const strongLocation = item.comparison.houseNumber === 'exact'
      && item.comparison.city === 'exact'
      && item.comparison.postcode === 'exact'
      && item.comparison.country === 'exact'
      && item.comparison.streetType !== 'conflict';
    const suggestionSafe = item.comparison.houseNumber === 'exact'
      && item.comparison.country === 'exact'
      && item.comparison.streetType !== 'conflict';
    return !item.candidate.quality?.invalid && suggestionSafe && (item.score >= 45 || strongLocation);
  });
  if (manuallyConfirmed) return { decision:'manual_confirmation', status:'valid', action:'accept_confirmed', confirmable:false,
    reason:null, suggestionAvailable:false, suggestedAddress:null, rankedCandidates };
  if (postalProblem) {
    const { candidate } = postalProblem.match;
    const hasSuggestion = !!safe && suggestionDiffers(input, safe.fields);
    return { decision:'postal_code_mismatch', status:'invalid', action:hasSuggestion ? 'use_closest_address' : 'fix', confirmable:true,
      reason:postalProblem.reason, suggestionAvailable:hasSuggestion, suggestedAddress:hasSuggestion ? safe.fields : null,
      fieldProvenance:hasSuggestion ? safe.provenance : candidate.provenance,
      formatted:hasSuggestion ? Object.values(safe.fields).filter(Boolean).join(', ') : candidate.formatted,
      lat:candidate.location.lat, lng:candidate.location.lng, rankedCandidates };
  }
  const verified = exact || deliverableMatch;
  if (verified) {
    const hasSuggestion = !!safe && suggestionDiffers(input, safe.fields);
    return { decision:hasSuggestion ? 'verified_with_normalization' : 'verified_unchanged', status:'valid',
      action:hasSuggestion ? 'use_normalized_address' : 'accept', confirmable:false, reason:null,
      suggestionAvailable:hasSuggestion, suggestedAddress:hasSuggestion ? safe.fields : null,
      fieldProvenance:hasSuggestion ? safe.provenance : verified.candidate.provenance,
      formatted:hasSuggestion ? Object.values(safe.fields).filter(Boolean).join(', ') : verified.candidate.formatted,
      lat:verified.candidate.location.lat, lng:verified.candidate.location.lng, rankedCandidates };
  }
  if (reviewMatch) {
    const hasSuggestion = !!safe && suggestionDiffers(input, safe.fields);
    return { decision:'manual_confirmation_required', status:'review', action:'confirm', confirmable:true,
      reason:'Google matched the address fields, but the delivery point still needs manual confirmation.',
      suggestionAvailable:hasSuggestion, suggestedAddress:hasSuggestion ? safe.fields : null,
      fieldProvenance:hasSuggestion ? safe.provenance : reviewMatch.candidate.provenance,
      formatted:hasSuggestion ? Object.values(safe.fields).filter(Boolean).join(', ') : reviewMatch.candidate.formatted,
      lat:reviewMatch.candidate.location.lat, lng:reviewMatch.candidate.location.lng, rankedCandidates };
  }
  if (plausible) {
    const suggestion = safe?.fields || { ...plausible.candidate.fields,
      address_line1:candidateAddressLine1(plausible.candidate, input.comparison.routingSuffix) };
    return { decision:'closest_plausible', status:'review', action:'use_closest_address', confirmable:true,
      reason:'Google found a plausible address, but one or more locality or postal fields disagree. Review it before changing the saved address.',
      suggestionAvailable:!!suggestion, suggestedAddress:suggestion, fieldProvenance:safe?.provenance || plausible.candidate.provenance,
      formatted:Object.values(suggestion || {}).filter(Boolean).join(', '), lat:plausible.candidate.location.lat,
      lng:plausible.candidate.location.lng, rankedCandidates };
  }
  if (!rankedCandidates.length && providerErrors.length) return { decision:'provider_unavailable', status:'unavailable', action:'retry',
    confirmable:false, reason:'Google address services are temporarily unavailable.', suggestionAvailable:false, suggestedAddress:null, rankedCandidates };
  return { decision:'invalid_or_incomplete', status:'invalid', action:'fix', confirmable:true,
    reason:'Google could not confirm the street, house number, city, postal code, and country as one delivery address.',
    suggestionAvailable:false, suggestedAddress:null, rankedCandidates };
};
