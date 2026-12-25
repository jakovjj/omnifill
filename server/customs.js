import { ALL_COUNTRY_CODES, EU_COUNTRY_CODES } from './countries.js';

const plain = value => String(value || '').normalize('NFD').replace(/\p{M}/gu, '').replace(/[.()]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

// How people write the countries where the answer matters, next to the English names.
const OTHER_NAMES = {
  US:['USA', 'United States of America'], GB:['UK', 'Great Britain', 'England', 'Scotland', 'Wales'],
  AT:['Österreich'], BE:['België', 'Belgique'], BG:['България'], HR:['Hrvatska'], CY:['Κύπρος'], CZ:['Czech Republic', 'Česko', 'Česká republika'],
  DK:['Danmark'], EE:['Eesti'], FI:['Suomi'], DE:['Deutschland'], GR:['Ελλάδα', 'EL'], HU:['Magyarország'], IE:['Éire', 'Republic of Ireland'],
  IT:['Italia'], LV:['Latvija'], LT:['Lietuva'], NL:['The Netherlands', 'Nederland', 'Holland'], PL:['Polska'], RO:['România'],
  SK:['Slovensko', 'Slovak Republic'], SI:['Slovenija'], ES:['España'], SE:['Sverige'],
};
const englishNames = new Intl.DisplayNames(['en'], { type:'region' });
const CODE_BY_NAME = new Map(ALL_COUNTRY_CODES.flatMap(code => (
  [englishNames.of(code), ...(OTHER_NAMES[code] || [])].map(name => [plain(name), code])
)));
const US_STATE_CODES = `AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY
  NC ND OH OK OR PA PR RI SC SD TN TX UT VT VA WA WV WI WY`.split(/\s+/);
const ENDS_WITH_US_ZIP = new RegExp(`\\b(?:${US_STATE_CODES.join('|')})[\\s,]+\\d{5}(?:-\\d{4})?$`);

// The country at the end of an address typed as free text, or '' when it is not clear.
const countryOfAddress = address => {
  const parts = String(address || '').split(/[\n,;]+/).map(part => part.trim()).filter(Boolean);
  const last = parts.at(-1) || '';
  if (ENDS_WITH_US_ZIP.test(parts.join(', '))) return 'US';
  const words = plain(last).split(' ');
  for (let start = 0; start < words.length; start++) {
    const code = CODE_BY_NAME.get(words.slice(start).join(' '));
    if (code) return code;
  }
  const code = last.match(/(?:^|\s)([A-Z]{2})$/)?.[1] || '';
  if (!ALL_COUNTRY_CODES.includes(code)) return '';
  // "Dover, DE" is Delaware and "10115 Berlin, DE" is Germany.
  return US_STATE_CODES.includes(code) && !/(?:^|[\n,;]\s*)\d{4,5}\s+\p{L}/u.test(parts.slice(1).join(',')) ? '' : code;
};

// Where the parcels leave from.
const invoiceOrigin = profile => (
  String(profile?.dispatchAddress || '').trim() ? countryOfAddress(profile.dispatchAddress) : countryOfAddress(profile?.address)
);

const isEu = code => EU_COUNTRY_CODES.includes(code);

// Goods that leave the EU or the UK need the seller's EORI number. An unclear address
// does not hold an invoice back.
const eoriRequired = (profile, destination) => {
  const from = invoiceOrigin(profile);
  const to = /^[a-z]{2}$/i.test(String(destination || '').trim()) ? String(destination).trim().toUpperCase() : CODE_BY_NAME.get(plain(destination)) || '';
  if (!from || !to) return false;
  return (isEu(from) && !isEu(to)) || (from === 'GB' && to !== 'GB');
};

export { countryOfAddress, eoriRequired, invoiceOrigin, isEu };
