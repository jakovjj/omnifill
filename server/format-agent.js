// How Ops Agent sets the format of a file. One version for both sides: the import format of a warehouse
// (warehouse-agent.js) and the file format of a seller's warehouse (index.js). What is read from the file
// itself is in file-format.js, the screen is OfFormatPage in assets/dashboard/00b-file-format.js.
import { DATE_FORMATS, FIXED, SEPARATORS, buildFormat } from './file-format.js';

const text = description => ({ type:'string', description });

// tool: its name. now: where the model finds the format as it is. page: the flag that says the form is open beside the chat.
export const formatInstructions = ({ tool, now, page, elsewhere }) => `
- When the user attaches a file and wants the same format, call ${tool} with that file's name. Give every column you understand, by its exact name, with what goes in it. Code copies the column names, their order, the separator and the date style from the file. Columns you leave out stay empty.
- Judge a column by its name and by the values under it, in any language. Prefer what the values show. Use "${FIXED}" only for a value that belongs to the warehouse or carrier and is the same for every order, such as a sender code or service name. A customer's data is never fixed, also when the file has one row.
- order_id is Omnifill's own order number and comes back with tracking files, so use it for the order reference. source_id is the number in the shop. country is DE, country_iso3 is DEU, country_name is Germany.
- What Omnifill cannot do: join two fields in one column, split one field in other ways than the fields offer, write anything but CSV with one row for each product of an order, or leave out the column names. If their file needs that, say it plainly.
- For a small change, call it without a file and send the full list of columns from ${now}, with the change made. Keep every other column exactly.
- After it, say in one or two sentences what was copied. Then name only what needs the user: columns left empty that look important, anything in "check", and anything in "missing" (without a second address line column, flat numbers can get lost; the state only matters for countries that use one in addresses, such as the US, Canada and Australia). Do not list the columns that were matched, they see them.
- When ${page}, this small chat sits beside the format. The columns appear in the form at once and count after they press Save format, so never say it is saved. The format given there is what the form shows now.
- ${elsewhere}
`.trim();

export const formatTool = ({ name, description, fields, properties = {}, required = [] }) => ({
  type:'function', name, strict:false,
  description:`${description} It sets the columns, their order, what goes in them, the separator and the date style. With file, it copies the format of an attached file.`,
  parameters:{ type:'object', additionalProperties:false, required:[...required, 'columns'], properties:{
    ...properties,
    file: text('Name of the attached file to copy the format from. Leave out when changing the format without a file'),
    header_row: { type:'integer', description:'Only if the column names are not in the first row. Counts from 1, empty rows not counted.' },
    columns: { type:'array', items:{ type:'object', required:['column', 'gets'], additionalProperties:false, properties:{
      column: text('Exact column name'),
      gets: { type:'string', enum:[...fields, FIXED], description:`${FIXED} is a text that is the same for every order` },
      text: text(`Only for ${FIXED}, without a file`),
      date_format: { type:'string', enum:DATE_FORMATS, description:'Only for order_date' },
    } } },
    separator: { type:'string', enum:Object.keys(SEPARATORS), description:'Only if the user asks for one. With a file it is read from the file.' },
  } },
});

// The format in the words of the tool.
export const formatView = ({ columns, separator }) => ({
  columns:columns.map(column => ({ column:column.header, gets:column.field, ...(column.field === FIXED ? { text:column.value } : {}), ...(column.format ? { date_format:column.format } : {}) })),
  separator,
});

// drafts: given while the form is open beside the chat. The format goes there, and nothing else changes.
// propose: what happens otherwise. It gets the new format and returns its own result.
export const runFormatTool = ({ args, file, fields, hidden, now, drafts, propose }) => {
  const next = buildFormat({ file, args, fields, hidden, currentSeparator:now.separator });
  const empty = next.columns.filter(column => column.field === 'blank').map(column => column.header);
  const told = {
    columns:next.columns.length, leftEmpty:empty, separator:next.separator,
    dateStyle:next.columns.filter(column => column.format).map(column => `${column.header}: ${column.format}`),
    fixedTexts:next.columns.filter(column => column.field === FIXED).map(column => `${column.header}: ${column.value}`),
    missing:next.missing, check:next.check,
  };
  if (drafts) {
    drafts.push({ columns:next.columns, separator:next.separator, sample:next.sample || null });
    return { status:'in_the_form', note:'The form shows it now. It counts after they press Save format.', ...told };
  }
  const outcome = propose(next, empty);
  return outcome instanceof Promise ? outcome.then(result => ({ ...result, ...told })) : { ...outcome, ...told };
};
