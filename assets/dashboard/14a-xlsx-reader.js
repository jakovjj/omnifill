// Reads the sheets of an .xlsx file as CSV text, in the browser. An .xlsx file is a zip of
// XML files, so no library is needed.
const XLSX_MAX_XML_BYTES = 60 * 1024 * 1024;

const xlsxUnzip = async (bytes, wanted) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('not a zip file');
  const files = new Map();
  let at = view.getUint32(end + 16, true);
  let total = 0;
  for (let left = view.getUint16(end + 10, true); left > 0; left -= 1) {
    const method = view.getUint16(at + 10, true);
    const packed = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const start = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    if (!wanted.test(name)) continue;
    const from = start + 30 + view.getUint16(start + 26, true) + view.getUint16(start + 28, true);
    const data = bytes.subarray(from, from + packed);
    const stream = method === 0 ? new Blob([data]).stream() : new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let text = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > XLSX_MAX_XML_BYTES) throw new Error('too large');
      text += decoder.decode(value, { stream:true });
    }
    files.set(name.replace(/^\//, ''), text + decoder.decode());
  }
  return files;
};

const xlsxParse = text => new DOMParser().parseFromString(text || '<x/>', 'application/xml');
const xlsxTags = (node, name) => [...node.getElementsByTagNameNS('*', name)];
// Text of a shared or inline string, without the reading aids some Asian files carry.
const xlsxText = node => xlsxTags(node, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');

// Excel stores dates as day counts. The cell's number format says which numbers are dates.
const xlsxNumberStyles = styles => {
  const custom = new Map(xlsxTags(styles, 'numFmt').map(format => [format.getAttribute('numFmtId'), format.getAttribute('formatCode') || '']));
  const list = xlsxTags(styles, 'cellXfs')[0];
  return (list ? xlsxTags(list, 'xf') : []).map(style => {
    const id = style.getAttribute('numFmtId');
    const format = String(custom.get(id) || '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, '');
    return {
      isDate: custom.has(id) ? /[dy]/i.test(format) : (id >= 14 && id <= 17) || Number(id) === 22,
      // A format like 00000 keeps the first zero of a postal code.
      digits: /^0+$/.test(format) ? format.length : 0,
    };
  });
};
const xlsxDate = (serial, from1904) => new Date(Math.round((serial - (from1904 ? 24107 : 25569)) * 86400) * 1000).toISOString().slice(0, 10);

const xlsxColumn = ref => [...String(ref || '').replace(/[^A-Z]/gi, '').toUpperCase()].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;
const xlsxCsvCell = value => (/[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

const readXlsxSheets = async bytes => {
  const files = await xlsxUnzip(bytes, /^\/?xl\/(workbook\.xml|styles\.xml|sharedStrings\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/i);
  const workbook = xlsxParse(files.get('xl/workbook.xml'));
  const from1904 = /^(1|true)$/.test(xlsxTags(workbook, 'workbookPr')[0]?.getAttribute('date1904') || '');
  const targets = new Map(xlsxTags(xlsxParse(files.get('xl/_rels/workbook.xml.rels')), 'Relationship').map(rel => [rel.getAttribute('Id'), rel.getAttribute('Target')]));
  const strings = xlsxTags(xlsxParse(files.get('xl/sharedStrings.xml')), 'si').map(xlsxText);
  const numberStyles = xlsxNumberStyles(xlsxParse(files.get('xl/styles.xml')));

  const cellValue = cell => {
    const type = cell.getAttribute('t');
    if (type === 'inlineStr') return xlsxText(cell);
    const value = xlsxTags(cell, 'v')[0]?.textContent ?? '';
    if (type === 's') return strings[Number(value)] ?? '';
    if (type === 'b') return value === '1' ? 'yes' : 'no';
    if (type === 'e' || value === '') return '';
    if (type === 'str' || type === 'd') return value;
    const style = numberStyles[Number(cell.getAttribute('s') || 0)];
    if (style?.isDate && Number(value) > 0) return xlsxDate(Number(value), from1904);
    // 0.1 + 0.2 is saved as 0.30000000000000004, and long numbers as 4.2E+11.
    return Number.isFinite(Number(value)) ? String(Number(Number(value).toPrecision(15))).padStart(style?.digits || 0, '0') : value;
  };

  return xlsxTags(workbook, 'sheet').map(sheet => {
    const id = sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || sheet.getAttribute('r:id');
    const target = String(targets.get(id) || '').replace(/^\/?(xl\/)?/, 'xl/');
    if (/hidden/i.test(sheet.getAttribute('state') || '') || !files.has(target)) return null;
    const rows = xlsxTags(xlsxParse(files.get(target)), 'row').map(row => {
      const cells = [];
      xlsxTags(row, 'c').forEach((cell, index) => {
        const column = cell.getAttribute('r') ? xlsxColumn(cell.getAttribute('r')) : index;
        cells[column] = cellValue(cell).trim();
      });
      return Array.from(cells, value => value || '');
    }).filter(row => row.some(Boolean));
    // Every line gets the same number of cells, so a short first line cannot hide columns.
    const width = Math.max(0, ...rows.map(row => row.length));
    const text = rows.map(row => Array.from({ length:width }, (_, index) => xlsxCsvCell(row[index] || '')).join(',')).join('\n');
    return rows.length ? { name:sheet.getAttribute('name') || '', text } : null;
  }).filter(Boolean);
};
