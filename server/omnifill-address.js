// Central Omnifill Canonical Address (OCF v2) data type, cosmetic polish,
// and dialect translators. One structured representation in, any warehouse /
// carrier / CSV / invoice format out.

export const OMNIFILL_ADDRESS_VERSION = 2;

const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
const foldAscii = value => clean(value)
  .replace(/ß/g, 'ss')
  .replace(/Æ/g, 'AE').replace(/æ/g, 'ae')
  .replace(/Ø/g, 'O').replace(/ø/g, 'o')
  .replace(/Ł/g, 'L').replace(/ł/g, 'l')
  .replace(/Đ/g, 'D').replace(/đ/g, 'd')
  .normalize('NFKD')
  .replace(/\p{M}/gu, '');

export const COUNTRY_META = {
  US: { iso2: 'US', iso3: 'USA', nameEn: 'United States' },
  CA: { iso2: 'CA', iso3: 'CAN', nameEn: 'Canada' },
  GB: { iso2: 'GB', iso3: 'GBR', nameEn: 'United Kingdom' },
  IE: { iso2: 'IE', iso3: 'IRL', nameEn: 'Ireland' },
  AU: { iso2: 'AU', iso3: 'AUS', nameEn: 'Australia' },
  NZ: { iso2: 'NZ', iso3: 'NZL', nameEn: 'New Zealand' },
  DE: { iso2: 'DE', iso3: 'DEU', nameEn: 'Germany' },
  FR: { iso2: 'FR', iso3: 'FRA', nameEn: 'France' },
  IT: { iso2: 'IT', iso3: 'ITA', nameEn: 'Italy' },
  ES: { iso2: 'ES', iso3: 'ESP', nameEn: 'Spain' },
  PT: { iso2: 'PT', iso3: 'PRT', nameEn: 'Portugal' },
  NL: { iso2: 'NL', iso3: 'NLD', nameEn: 'Netherlands' },
  BE: { iso2: 'BE', iso3: 'BEL', nameEn: 'Belgium' },
  LU: { iso2: 'LU', iso3: 'LUX', nameEn: 'Luxembourg' },
  AT: { iso2: 'AT', iso3: 'AUT', nameEn: 'Austria' },
  CH: { iso2: 'CH', iso3: 'CHE', nameEn: 'Switzerland' },
  PL: { iso2: 'PL', iso3: 'POL', nameEn: 'Poland' },
  CZ: { iso2: 'CZ', iso3: 'CZE', nameEn: 'Czechia' },
  SK: { iso2: 'SK', iso3: 'SVK', nameEn: 'Slovakia' },
  HU: { iso2: 'HU', iso3: 'HUN', nameEn: 'Hungary' },
  HR: { iso2: 'HR', iso3: 'HRV', nameEn: 'Croatia' },
  SI: { iso2: 'SI', iso3: 'SVN', nameEn: 'Slovenia' },
  RO: { iso2: 'RO', iso3: 'ROU', nameEn: 'Romania' },
  BG: { iso2: 'BG', iso3: 'BGR', nameEn: 'Bulgaria' },
  GR: { iso2: 'GR', iso3: 'GRC', nameEn: 'Greece' },
  DK: { iso2: 'DK', iso3: 'DNK', nameEn: 'Denmark' },
  SE: { iso2: 'SE', iso3: 'SWE', nameEn: 'Sweden' },
  NO: { iso2: 'NO', iso3: 'NOR', nameEn: 'Norway' },
  FI: { iso2: 'FI', iso3: 'FIN', nameEn: 'Finland' },
  EE: { iso2: 'EE', iso3: 'EST', nameEn: 'Estonia' },
  LV: { iso2: 'LV', iso3: 'LVA', nameEn: 'Latvia' },
  LT: { iso2: 'LT', iso3: 'LTU', nameEn: 'Lithuania' },
  IS: { iso2: 'IS', iso3: 'ISL', nameEn: 'Iceland' },
  MT: { iso2: 'MT', iso3: 'MLT', nameEn: 'Malta' },
  CY: { iso2: 'CY', iso3: 'CYP', nameEn: 'Cyprus' },
  JP: { iso2: 'JP', iso3: 'JPN', nameEn: 'Japan' },
  KR: { iso2: 'KR', iso3: 'KOR', nameEn: 'South Korea' },
  SG: { iso2: 'SG', iso3: 'SGP', nameEn: 'Singapore' },
  HK: { iso2: 'HK', iso3: 'HKG', nameEn: 'Hong Kong' },
  TW: { iso2: 'TW', iso3: 'TWN', nameEn: 'Taiwan' },
  MX: { iso2: 'MX', iso3: 'MEX', nameEn: 'Mexico' },
  BR: { iso2: 'BR', iso3: 'BRA', nameEn: 'Brazil' },
  IL: { iso2: 'IL', iso3: 'ISR', nameEn: 'Israel' },
  AE: { iso2: 'AE', iso3: 'ARE', nameEn: 'United Arab Emirates' },
  PR: { iso2: 'PR', iso3: 'PRI', nameEn: 'Puerto Rico' },
};

export const countryMetaFor = iso2 => {
  const code = clean(iso2).toUpperCase();
  if (!code) return { iso2: '', iso3: '', nameEn: '' };
  return COUNTRY_META[code] || { iso2: code, iso3: '', nameEn: code };
};

// ── Cosmetic Normalization (Default: 'cosmetic') ─────────────────────────────

const UPPERCASE_TOKENS = new Set([
  'PO', 'NW', 'NE', 'SW', 'SE', 'II', 'III', 'IV', 'UK', 'US', 'USA', 'EU', 'BOX',
]);
const LOWERCASE_MID_PARTICLES = new Set([
  'van', 'von', 'der', 'den', 'de', 'del', 'della', 'di', 'da', 'du', 'des',
  'la', 'le', 'les', 'of', 'and', 'am', 'im', 'an', 'auf', 'zu', 'zur', 'zum',
  'ul', 'u', 'i', 'na', 'nad', 'pod', 'po', 'et', 'y', 'e', 'd', 'l',
]);
const ROUTING_SUFFIX_RE = /(?:^|[,\s])((?:c\s*\/?\s*o|care\s+of|attn\.?|attention)\b.*)$/iu;

const isAllUpper = text => {
  const letters = text.match(/\p{L}/gu) || [];
  return letters.length >= 2 && text === text.toLocaleUpperCase();
};

const isAllLower = text => {
  const letters = text.match(/\p{L}/gu) || [];
  return letters.length >= 1 && text === text.toLocaleLowerCase();
};

const capitalizeToken = (token, isFirst, kind) => {
  const lower = token.toLocaleLowerCase();
  const upper = token.toLocaleUpperCase();
  if (kind !== 'name' && UPPERCASE_TOKENS.has(upper) && upper !== 'BOX') return upper;
  if (lower === 'c/o') return 'C/o';
  if (!isFirst && LOWERCASE_MID_PARTICLES.has(lower)) return lower;
  // Handle apostrophes like o'brien -> O'Brien, d'arcy -> D'Arcy, l'hopital -> L'Hopital
  if (token.includes("'")) {
    return token.split("'").map((part, idx) => {
      if (!part) return '';
      const partLower = part.toLocaleLowerCase();
      if (idx === 0 && ['d', 'l'].includes(partLower) && !isFirst) return partLower;
      return partLower.charAt(0).toLocaleUpperCase() + partLower.slice(1);
    }).join("'");
  }
  // Handle hyphenated words like saint-denis -> Saint-Denis
  if (token.includes('-')) {
    return token.split('-').map((part, idx) => part ? capitalizeToken(part, isFirst && idx === 0, kind) : '').join('-');
  }
  return lower.charAt(0).toLocaleUpperCase() + lower.slice(1);
};

// Only fixes strings that are ALL CAPS or all lowercase.
// Intentional mixed-case (McDonald, DeVos, O'Brien, St. John's) is preserved verbatim.
export const smartCapitalize = (value, kind = 'address') => {
  const text = clean(value);
  if (!text) return '';
  if (!isAllUpper(text) && !isAllLower(text)) return text;
  let tokenIndex = 0;
  return text.replace(/[\p{L}\p{N}'-]+(?:\/[\p{L}\p{N}]+)?/gu, match => {
    const isFirst = tokenIndex === 0;
    tokenIndex += 1;
    // Leave pure alphanumeric codes like "2b" or "42a" in street numbers sensible,
    // or "123" untouched
    if (/^\d+[\p{L}]?$/u.test(match)) {
      return kind === 'address' ? match.toUpperCase() : match;
    }
    return capitalizeToken(match, isFirst, kind);
  });
};

export const formatPostalCode = (postalCode, countryIso2 = '') => {
  const raw = clean(postalCode);
  if (!raw) return '';
  const country = clean(countryIso2).toUpperCase();
  const compact = raw.replace(/\s+/g, '').toUpperCase();
  if (country === 'CA' && /^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(compact)) {
    return `${compact.slice(0, 3)} ${compact.slice(3)}`;
  }
  if (country === 'GB' && /^[A-Z0-9]{5,7}$/.test(compact)) {
    return `${compact.slice(0, -3)} ${compact.slice(-3)}`;
  }
  if (country === 'NL' && /^\d{4}[A-Z]{2}$/.test(compact)) {
    return `${compact.slice(0, 4)} ${compact.slice(4)}`;
  }
  if (country === 'PL' && /^\d{5}$/.test(compact)) {
    return `${compact.slice(0, 2)}-${compact.slice(2)}`;
  }
  if (['SE', 'CZ', 'SK'].includes(country) && /^\d{5}$/.test(compact)) {
    return `${compact.slice(0, 3)} ${compact.slice(3)}`;
  }
  if (['IE', 'MT'].includes(country) || /[a-z]/i.test(raw)) {
    return raw.toUpperCase().replace(/\s+/g, ' ');
  }
  return raw;
};

export const normalizeAddressNormalizationMode = value => {
  const mode = clean(value).toLowerCase();
  if (mode === 'off' || mode === 'standardize') return mode;
  return 'cosmetic';
};

export const polishAddressCosmetics = (fields = {}, mode = 'cosmetic') => {
  const resolvedMode = normalizeAddressNormalizationMode(mode);
  const country = clean(fields.country).toUpperCase();
  if (resolvedMode === 'off') {
    return {
      firstName: fields.firstName ?? null,
      lastName: fields.lastName ?? null,
      addressLine1: fields.addressLine1 ?? null,
      addressLine2: fields.addressLine2 ?? null,
      city: fields.city ?? null,
      state: fields.state ?? null,
      postalCode: fields.postalCode ?? null,
      country: country || null,
    };
  }
  const polishName = v => { const c = smartCapitalize(v, 'name'); return c || null; };
  const polishAddr = v => { const c = smartCapitalize(v, 'address'); return c || null; };
  const rawState = clean(fields.state);
  const polishedState = !rawState ? null
    : (/^[A-Za-z]{2,3}$/.test(rawState) && ['US', 'CA', 'AU'].includes(country))
      ? rawState.toUpperCase()
      : smartCapitalize(rawState, 'city');
  return {
    firstName: polishName(fields.firstName),
    lastName: polishName(fields.lastName),
    addressLine1: polishAddr(fields.addressLine1),
    addressLine2: polishAddr(fields.addressLine2),
    city: polishAddr(fields.city),
    state: polishedState,
    postalCode: formatPostalCode(fields.postalCode, country) || null,
    country: country || null,
  };
};

// ── Central OmnifillAddress Builder & Enrichment ─────────────────────────────

const splitPostalExt = (postalCode, countryIso2) => {
  const formatted = formatPostalCode(postalCode, countryIso2);
  if (countryIso2 === 'US') {
    const match = formatted.match(/^(\d{5})-(\d{4})$/);
    if (match) return { postalCode: match[1], postalCodeExt: match[2] };
  }
  return { postalCode: formatted, postalCodeExt: '' };
};

const extractCareOf = (line1, line2) => {
  const l2 = clean(line2);
  if (l2 && ROUTING_SUFFIX_RE.test(l2)) {
    return { line1: clean(line1), line2: '', careOf: l2 };
  }
  const l1 = clean(line1);
  const m = l1.match(ROUTING_SUFFIX_RE);
  if (m && m[1]) {
    const careOf = clean(m[1]);
    const stripped = clean(l1.slice(0, l1.length - m[1].length).replace(/[,\s]+$/, ''));
    return { line1: stripped || l1, line2: l2, careOf };
  }
  return { line1: l1, line2: l2, careOf: '' };
};

const fallbackSplitStreet = line1 => {
  const text = clean(line1);
  if (!text) return { route: '', houseNumber: '' };
  // US/UK/FR style: "123 Main St" or "42A Baker St"
  const leading = text.match(/^(\d+[A-Za-z]?(?:[/-]\d+[A-Za-z]?)?)\s+(.+)$/u);
  if (leading) return { houseNumber: leading[1], route: clean(leading[2]) };
  // EU style: "Hauptstraße 42A" or "Ilica 12/3"
  const trailing = text.match(/^(.+?)\s+(\d+[A-Za-z]?(?:[/-](?:\d+[A-Za-z]?|[A-Za-z]))*)\.?$/u);
  if (trailing) return { route: clean(trailing[1]), houseNumber: trailing[2] };
  return { route: text, houseNumber: '' };
};

const validCoordPair = (lat, lng) => {
  if (lat === null || lat === undefined || lat === '' || lng === null || lng === undefined || lng === '') return { lat: null, lng: null };
  const la = Number(lat);
  const lo = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(lo) || (Math.abs(la) < 0.0001 && Math.abs(lo) < 0.0001)) {
    return { lat: null, lng: null };
  }
  return { lat: la, lng: lo };
};

export const buildOmnifillAddress = (order = {}) => {
  const country = countryMetaFor(order.country);
  const { line1, line2, careOf } = extractCareOf(order.address_line1 ?? order.addressLine1, order.address_line2 ?? order.addressLine2);
  const { route, houseNumber } = fallbackSplitStreet(line1);
  const { postalCode, postalCodeExt } = splitPostalExt(order.postal_code ?? order.postalCode, country.iso2);
  const firstName = clean(order.first_name ?? order.firstName);
  const lastName = clean(order.last_name ?? order.lastName);
  const state = clean(order.state);
  const isShortRegion = /^[A-Z]{2,3}$/.test(state.toUpperCase()) && state.length <= 3;

  return {
    version: OMNIFILL_ADDRESS_VERSION,
    recipient: {
      firstName,
      lastName,
      fullName: [firstName, lastName].filter(Boolean).join(' '),
      company: clean(order.company),
      careOf,
      phoneRaw: clean(order.phone),
      email: clean(order.email),
    },
    street: {
      route,
      houseNumber,
      premiseName: '',
      subpremise: line2,
      line1: clean(order.address_line1 ?? order.addressLine1),
      line2: clean(order.address_line2 ?? order.addressLine2),
    },
    locality: {
      city: clean(order.city),
      sublocality: '',
      regionCode: isShortRegion ? state.toUpperCase() : '',
      regionName: isShortRegion ? '' : state,
      postalCode,
      postalCodeExt,
    },
    country,
    meta: {
      ...validCoordPair(order.address_check_lat, order.address_check_lng),
      status: clean(order.address_check_status) || 'unchecked',
      decision: clean(order.address_check_decision) || '',
      checkedAt: order.address_checked_at || null,
    },
  };
};

export const enrichOmnifillAddressFromResult = (order, result) => {
  const ocf = buildOmnifillAddress(order);
  const best = result?.rankedCandidates?.[0]?.candidate || null;
  if (best?.structured) {
    if (best.structured.route) ocf.street.route = clean(best.structured.route);
    if (best.structured.houseNumber) {
      if (/^\d/u.test(best.structured.houseNumber)) {
        ocf.street.houseNumber = clean(best.structured.houseNumber);
      } else {
        ocf.street.premiseName = clean(best.structured.houseNumber);
      }
    }
    if (best.structured.unit && !ocf.street.subpremise) {
      ocf.street.subpremise = clean(best.structured.unit);
    }
    if (best.structured.locality && clean(best.structured.locality).toLowerCase() !== ocf.locality.city.toLowerCase()) {
      ocf.locality.sublocality = clean(best.structured.locality);
    }
  }
  if (result) {
    const coords = validCoordPair(result.lat, result.lng);
    if (coords.lat !== null && coords.lng !== null) {
      ocf.meta.lat = coords.lat;
      ocf.meta.lng = coords.lng;
    }
    if (result.status) ocf.meta.status = result.status;
    if (result.decision) ocf.meta.decision = result.decision;
    ocf.meta.checkedAt = new Date().toISOString();
  }
  return ocf;
};

export const parseOmnifillAddress = order => {
  if (order?.address_ocf_json) {
    try {
      const parsed = typeof order.address_ocf_json === 'string'
        ? JSON.parse(order.address_ocf_json)
        : order.address_ocf_json;
      if (parsed && parsed.version === OMNIFILL_ADDRESS_VERSION && parsed.street && parsed.locality) {
        return parsed;
      }
    } catch {}
  }
  return buildOmnifillAddress(order);
};

// ── Dialect Translators (Central Type -> Any Output) ─────────────────────────

export const translateOmnifillAddress = (ocf, dialect = 'canonical', options = {}) => {
  const applyTransform = value => {
    let out = String(value ?? '');
    if (options.asciiOnly) out = foldAscii(out);
    if (options.uppercase) out = out.toUpperCase();
    return out;
  };
  const zipFull = ocf.locality.postalCodeExt
    ? `${ocf.locality.postalCode}-${ocf.locality.postalCodeExt}`
    : ocf.locality.postalCode;

  if (dialect === 'shipbob') {
    return {
      address1: applyTransform(ocf.street.line1),
      address2: applyTransform(ocf.street.line2 || ocf.recipient.careOf || ''),
      city: applyTransform(ocf.locality.city),
      state: applyTransform(ocf.locality.regionCode || ocf.locality.regionName),
      zip_code: applyTransform(options.includeZipExt ? zipFull : ocf.locality.postalCode),
      country: applyTransform(ocf.country.iso2),
    };
  }
  if (dialect === 'eu_carrier') {
    return {
      street: applyTransform(ocf.street.route || ocf.street.line1),
      house_number: applyTransform(ocf.street.houseNumber),
      address_extra: applyTransform(ocf.street.subpremise || ocf.street.line2 || ocf.recipient.careOf || ''),
      city: applyTransform(ocf.locality.city),
      postal_code: applyTransform(ocf.locality.postalCode),
      country: applyTransform(options.iso3 ? (ocf.country.iso3 || ocf.country.iso2) : ocf.country.iso2),
    };
  }
  return {
    address_line1: applyTransform(ocf.street.line1),
    address_line2: applyTransform(ocf.street.line2),
    street_name: applyTransform(ocf.street.route),
    house_number: applyTransform(ocf.street.houseNumber),
    unit: applyTransform(ocf.street.subpremise),
    care_of: applyTransform(ocf.recipient.careOf),
    city: applyTransform(ocf.locality.city),
    region_code: applyTransform(ocf.locality.regionCode || ocf.locality.regionName),
    region_name: applyTransform(ocf.locality.regionName || ocf.locality.regionCode),
    postal_code: applyTransform(zipFull),
    postal_code_5: applyTransform(ocf.locality.postalCode),
    country_iso2: applyTransform(ocf.country.iso2),
    country_iso3: applyTransform(ocf.country.iso3 || ocf.country.iso2),
    country_name: applyTransform(ocf.country.nameEn || ocf.country.iso2),
  };
};
