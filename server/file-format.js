// The format of a file, for sellers and warehouses: its columns, separator, date style and texts that never change.
// The screen half is assets/dashboard/00b-file-format.js.
// The Ops Agent only decides what each column means. Names, order, separator and dates are read
// from the file itself here, so nothing is retyped by a model.
import { pickDelimiter, splitCells } from './order-file-import.js';

const MAX_COLUMNS = 100;
const SEPARATORS = { comma:',', semicolon:';', tab:'\t', pipe:'|' };
const DATE_FORMATS = ['YYYY-MM-DD', 'YYYY/MM/DD', 'YYYYMMDD', 'DD.MM.YYYY', 'D.M.YYYY', 'DD/MM/YYYY', 'MM/DD/YYYY', 'DD-MM-YYYY', 'DD.MM.YY', 'DD/MM/YY', 'MM/DD/YY'];
// A warehouse never gets these, whatever its file asks for.
const HIDDEN_FIELDS = ['amount', 'currency', 'status'];
const FIXED = 'fixed';

// What a file has until someone changes its format: all a parcel needs, one row for each product.
// The same as the first ready-made format in assets/dashboard/00-shared.js. Saved formats keep their own copy.
const DEFAULT_FORMAT = [
  ['OrderNumber', 'order_id'], ['RecipientName', 'full_name'], ['Email', 'email'], ['Phone', 'phone'],
  ['Address1', 'address_line1'], ['Address2', 'address_line2'], ['City', 'city'], ['State', 'state'], ['PostalCode', 'postal_code'], ['Country', 'country'],
  ['SKU', 'sku'], ['ItemName', 'product_name'], ['Quantity', 'quantity'],
].map(([header, field]) => ({ header, field }));

const formatDate = (value, format) => {
  const [, year, month, day] = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/) || [];
  if (!year || !DATE_FORMATS.includes(format)) return value;
  const parts = { YYYY:year, YY:year.slice(2), MM:month, DD:day, M:String(Number(month)), D:String(Number(day)) };
  return format.replace(/YYYY|YY|MM|DD|M|D/g, part => parts[part]);
};

// Every style that fits all the dates. 03/04/2026 fits two, 15/04/2026 only one.
const dateFormatsOf = values => {
  const dates = values.map(value => value.replace(/[T ]\d{1,2}:.*$/, '')).filter(Boolean);
  return dates.length ? DATE_FORMATS.filter(format => {
    const order = format.match(/YYYY|YY|MM|DD|M|D/g);
    const pattern = new RegExp(`^${format.replace(/[./-]/g, '\\$&').replace(/YYYY|YY|MM|DD|M|D/g, part => ({ YYYY:'((?:19|20)\\d{2})', YY:'(\\d{2})', MM:'(\\d{2})', DD:'(\\d{2})' }[part] || '(\\d{1,2})'))}$`);
    return dates.every(date => {
      const found = date.match(pattern);
      const part = name => Number(found[order.findIndex(item => item[0] === name) + 1]);
      return found && part('M') >= 1 && part('M') <= 12 && part('D') >= 1 && part('D') <= 31;
    });
  }) : [];
};

const cleanText = (value, length = 120) => String(value ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, length);

// What is saved. Columns that ask for something in hidden are left out.
const normalizeFileFormat = (columns, fields, hidden = []) => {
  if (!Array.isArray(columns) || !columns.length) throw new Error('Keep at least one column.');
  if (columns.length > MAX_COLUMNS) throw new Error(`A file can have up to ${MAX_COLUMNS} columns.`);
  const unnamed = columns.findIndex(column => !cleanText(column?.header));
  if (unnamed >= 0) throw new Error(`Column ${unnamed + 1} needs a name. Type one or remove the column.`);
  const format = columns.filter(column => !hidden.includes(column?.field)).map(column => {
    const field = column?.field === FIXED || fields.includes(column?.field) ? column.field : 'blank';
    return {
      header: cleanText(column?.header),
      field,
      ...(field === FIXED ? { value:cleanText(column.value) } : {}),
      ...(field === 'order_date' && DATE_FORMATS.includes(column.format) ? { format:column.format } : {}),
    };
  });
  if (!format.length) throw new Error('Keep at least one column.');
  return format;
};

const readSample = (file, headerRow = 1) => {
  const text = String(file?.content || '').replace(/^\uFEFF/, '');
  const delimiter = pickDelimiter(text);
  if (!delimiter) return null;
  const [headers, ...rows] = splitCells(text, delimiter).slice(Math.max(0, headerRow - 1));
  if (!headers || headers.length < 2) return null;
  while (headers.length > 2 && !headers.at(-1) && rows.every(row => !row[headers.length - 1])) headers.pop();
  return {
    headers: headers.map((header, index) => header || `Column ${index + 1}`),
    rows,
    separator: /\.xlsx$/i.test(file.name || '') ? 'comma' : Object.keys(SEPARATORS).find(name => SEPARATORS[name] === delimiter),
  };
};

const COUNTRY_FIELDS = ['country', 'country_iso3', 'country_name'];
const countryFieldOf = values => (values.every(value => /^[A-Z]{2}$/i.test(value)) ? 'country' : values.every(value => /^[A-Z]{3}$/i.test(value)) ? 'country_iso3' : 'country_name');

// What a parcel cannot do without. The agent says when a file has no column for one of these.
const NEEDED = [
  ['order number', ['order_id', 'source_id']], ['name', ['full_name', 'last_name']], ['street', ['address_line1', 'street_name']], ['second address line', ['address_line2', 'unit']],
  ['city', ['city']], ['state', ['state']], ['postal code', ['postal_code', 'postal_code_5']], ['country', COUNTRY_FIELDS], ['product', ['sku', 'product_name']], ['quantity', ['quantity']],
];
const missingIn = columns => NEEDED.filter(([, keys]) => !columns.some(column => keys.includes(column.field))).map(([name]) => name);

// args.columns: [{ column, gets, text, date_format }]. With a file its own column names count, all of
// them and in its order. Without one the list is the new format.
const buildFormat = ({ file = null, args = {}, fields, hidden = [], currentSeparator = 'comma' }) => {
  const wanted = (Array.isArray(args.columns) ? args.columns : []).map(item => ({ ...item, column:cleanText(item?.column) }));
  const allowed = [...fields, FIXED];
  const wrong = wanted.find(item => !allowed.includes(item.gets));
  if (wrong) {
    throw new Error(hidden.includes(wrong.gets)
      ? `A warehouse cannot get ${wrong.gets} from its clients. Use blank for "${wrong.column}" and say so.`
      : `"${wrong.gets}" cannot go in a column. Use only: ${allowed.join(', ')}.`);
  }
  if (args.separator && !SEPARATORS[args.separator]) throw new Error(`separator can be ${Object.keys(SEPARATORS).join(', ')}.`);
  const dateFormat = item => (DATE_FORMATS.includes(item.date_format) ? { format:item.date_format } : {});

  if (!file) {
    const columns = normalizeFileFormat(wanted.map(item => ({ header:item.column, field:item.gets, value:item.text, ...dateFormat(item) })), fields, hidden);
    return { columns, separator:args.separator || currentSeparator, missing:missingIn(columns), check:[] };
  }

  const sample = readSample(file, Number(args.header_row) || 1);
  if (!sample) throw new Error('No column names were found in this file. Ask for a CSV or Excel file with the column names in one row.');
  if (sample.headers.length > MAX_COLUMNS) throw new Error(`This file has ${sample.headers.length} columns. A format can have up to ${MAX_COLUMNS}.`);
  const left = [...wanted];
  const check = [];
  const samples = [];
  const columns = sample.headers.map((header, index) => {
    const values = sample.rows.map(row => cleanText(row[index])).filter(Boolean);
    samples.push(values[0] || '');
    const at = left.findIndex(item => item.column === cleanText(header));
    const item = at < 0 ? { gets:'blank' } : left.splice(at, 1)[0];
    if (item.gets === FIXED) {
      const texts = [...new Set(values)];
      if (texts.length > 1) throw new Error(`"${header}" is not the same in every row (${texts.slice(0, 3).join(', ')}). Give it a field, or blank.`);
      if (values.length === 1) check.push(`"${header}" is always "${values[0]}" now, but the file has only one row, so ask if that is right.`);
      return { header, field:FIXED, value:texts[0] || cleanText(item.text) };
    }
    if (COUNTRY_FIELDS.includes(item.gets) && values.length) return { header, field:countryFieldOf(values) };
    if (item.gets === 'order_date') {
      const fits = dateFormatsOf(values);
      if (fits.length > 1 && fits.includes('DD/MM/YYYY') && fits.includes('MM/DD/YYYY')) check.push(`"${header}" could be day first or month first, the dates in the file fit both.`);
      if (values.length && !fits.length) check.push(`The dates in "${header}" look like "${values[0]}", which Omnifill cannot write. They come as 2026-01-15.`);
      return { header, field:item.gets, ...(fits.includes(item.date_format) ? { format:item.date_format } : fits[0] ? { format:fits[0] } : dateFormat(item)) };
    }
    return { header, field:item.gets };
  });
  if (left.length) throw new Error(`There is no column "${left[0].column}". The columns are: ${sample.headers.join(', ')}.`);
  return {
    columns: normalizeFileFormat(columns, fields, hidden), separator:args.separator || sample.separator,
    sample: { file:file.name, values:samples }, missing:missingIn(columns), check,
  };
};

export { DATE_FORMATS, DEFAULT_FORMAT, FIXED, HIDDEN_FIELDS, SEPARATORS, buildFormat, dateFormatsOf, formatDate, normalizeFileFormat, readSample };
