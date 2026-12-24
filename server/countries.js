// The same countries as the export rules page in assets/dashboard/06-export.js. A test compares the two.
const ALL_COUNTRY_CODES = `
  US CA MX BZ CR SV GT HN NI PA AG BS BB CU DM DO GD HT JM KN LC VC TT AR
  BO BR CL CO EC GY PY PE SR UY VE AL AD AT BY BE BA BG HR CY CZ DK EE FI
  FR DE GR HU IS IE IT LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS
  SK SI ES SE CH UA GB DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ
  ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST
  SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW AF AM AZ BH BD BT BN KH CN GE IN
  ID IR IQ IL JP JO KZ KW KG LA LB MY MV MN MM NP KP OM PK PH QA SA SG KR
  LK SY TJ TH TL TR TM AE UZ VN YE AU FJ KI MH FM NR NZ PW PG WS SB TO TV
  VU
`.trim().split(/\s+/);
const EU_COUNTRY_CODES = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' ');
const NO_COUNTRIES = '__NONE__';

// 'EU' stands for its member countries, so the Ops Agent does not have to list them.
const expandCountries = values => [...new Set((Array.isArray(values) ? values : [values])
  .map(value => String(value || '').trim().toUpperCase())
  .flatMap(code => (code === 'EU' ? EU_COUNTRY_CODES : code ? [code] : [])))];

const countriesExcept = values => {
  const left = new Set(expandCountries(values));
  return ALL_COUNTRY_CODES.filter(code => !left.has(code));
};

export { ALL_COUNTRY_CODES, EU_COUNTRY_CODES, NO_COUNTRIES, expandCountries, countriesExcept };
