// The filters of an export rule beyond country, state, product and shop. All of them have to fit.
// assets/dashboard/06a-export-rules.js has the same checks for the count shown before saving.

const list = value => (Array.isArray(value) ? value.map(item => String(item).trim()).filter(Boolean) : []);
const plain = value => String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const RANGE = /^(\d+)\s*-\s*(\d+)$/;

// "90" means every code that starts with 90. "100-149" means every code that starts with 100 to 149.
// Different lengths are one code with a dash in it, such as 00-950.
const rangeOf = text => {
  const range = String(text).trim().match(RANGE);
  return range && range[1].length === range[2].length && range[1] <= range[2] ? [range[1], range[2]] : null;
};
export const postalCodeFits = (postalCode, patterns) => {
  const code = plain(postalCode);
  return !!code && patterns.some(pattern => {
    const range = rangeOf(pattern);
    if (!range) return !!plain(pattern) && code.startsWith(plain(pattern));
    const start = code.slice(0, range[0].length);
    return start.length === range[0].length && start >= range[0] && start <= range[1];
  });
};

const LISTS = ['notProductIds', 'notSources', 'postalCodes', 'notPostalCodes'];
const NUMBERS = ['minQuantity', 'maxQuantity', 'minValue', 'maxValue', 'minWeight', 'maxWeight'];

// Every filter a warehouse can choose by, empty. The default warehouse has none of them.
export const NO_FILTERS = {
  productIds:[], sources:[], countries:[], states:[],
  ...Object.fromEntries(LISTS.map(key => [key, []])),
  ...Object.fromEntries(NUMBERS.map(key => [key, ''])),
  valueCurrency:'',
};

export const hasFilters = (criteria = {}) => ['productIds', 'sources', 'countries', 'states', ...LISTS].some(key => Array.isArray(criteria[key]) && criteria[key].length > 0)
  || NUMBERS.some(key => Number(criteria[key]) > 0);
// Without a word on countries, these mean every country.
export const hasFiltersBesideCountry = criteria => hasFilters({ ...criteria, countries:[], states:[] });

// Only the ones in use are kept, so older rules stay as they are.
export const readFilters = criteria => {
  const read = {
    notProductIds:list(criteria.notProductIds).map(Number).filter(id => id > 0),
    notSources:list(criteria.notSources),
    postalCodes:list(criteria.postalCodes).filter(plain).slice(0, 500),
    notPostalCodes:list(criteria.notPostalCodes).filter(plain).slice(0, 500),
  };
  const kept = Object.fromEntries(Object.entries(read).filter(([, value]) => value.length));
  for (const key of ['minValue', 'maxValue', 'minWeight', 'maxWeight']) if (Number(criteria[key]) > 0) kept[key] = Number(criteria[key]);
  if (kept.minValue || kept.maxValue) {
    kept.valueCurrency = String(criteria.valueCurrency || '').trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(kept.valueCurrency)) throw new Error('Choose the currency of the order value');
  }
  for (const [from, to, name] of [['minQuantity', 'maxQuantity', 'number of items'], ['minValue', 'maxValue', 'order value'], ['minWeight', 'maxWeight', 'order weight']]) {
    if (Number(criteria[from]) > 0 && Number(criteria[to]) > 0 && Number(criteria[from]) > Number(criteria[to])) throw new Error(`The lowest ${name} must be below the highest one`);
  }
  return kept;
};

const between = (value, min, max) => (!(Number(min) > 0) && !(Number(max) > 0))
  || (Number.isFinite(value) && !(Number(min) > 0 && value < Number(min)) && !(Number(max) > 0 && value > Number(max)));

// row: a line from getExportOrders, with the totals of its whole order
export const fitsFilters = (row, c) => {
  if (c.notProductIds?.length && c.notProductIds.map(Number).includes(Number(row.item_product_id || row.product_id))) return false;
  if (c.notSources?.length && c.notSources.includes(row.source)) return false;
  if (c.postalCodes?.length && !postalCodeFits(row.postal_code, c.postalCodes)) return false;
  if (c.notPostalCodes?.length && postalCodeFits(row.postal_code, c.notPostalCodes)) return false;
  if (!between(Number(row.order_item_count ?? row.item_quantity ?? row.qty ?? 0), c.minQuantity, c.maxQuantity)) return false;
  if (Number(c.minValue) > 0 || Number(c.maxValue) > 0) {
    if (String(row.currency || '').toUpperCase() !== c.valueCurrency || !between(Number.parseFloat(row.amount), c.minValue, c.maxValue)) return false;
  }
  // An order with a product without a weight has none, so it does not fit.
  return between(Number(row.order_weight_kg ?? NaN), c.minWeight, c.maxWeight);
};
