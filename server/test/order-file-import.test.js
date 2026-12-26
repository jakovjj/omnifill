import test from 'node:test';
import assert from 'node:assert/strict';
import { describeFileForModel, describeOrderImport, isTableFile, ordersFromFile, readFileRows } from '../order-file-import.js';

const known = new Map([['paid', 'paid'], ['completed', 'paid'], ['refunded', 'ignored'], ['unpaid', 'problem']]);
const helpers = (stated = '') => ({
  normalizeStatus: value => ({ canonical: known.get(value.toLowerCase()) || 'paid', known: known.has(value.toLowerCase()) }),
  isStated: quote => !!quote && stated.includes(quote),
  statedText: stated,
});
const file = content => ({ name: 'orders.csv', content });
const run = (content, args, stated) => ordersFromFile(file(content), args, helpers(stated));

const shop = [
  'Order;Buyer;Mail;Street;Town;Zip;Land;Article;Pcs;Sum;State',
  'A1;Ana Test;ana@example.com;"Example 77; floor 9";Zagreb;10000;HR;Core Box;2;1.098,50 EUR;Completed',
  'A1;Ana Test;ana@example.com;"Example 77; floor 9";Zagreb;10000;HR;Coin Set;1;;Completed',
  'A2;Ben Van Test;ben@example.com;High 2;Leeds;LS1;GB;Core Box;1;49,00 EUR;Refunded',
].join('\r\n');
const shopColumns = { order_number: 'Order', full_name: 'Buyer', email: 'Mail', address_line1: 'Street', city: 'Town', postal_code: 'Zip', country: 'Land', product: 'Article', quantity: 'Pcs', order_total: 'Sum', status: 'State' };

test('rows with one order number become one order, and refunds keep their status', () => {
  const { orders, summary } = run(shop, { columns: shopColumns });
  assert.equal(orders.length, 2);
  assert.deepEqual(orders[0].items.map(item => [item.raw_name, item.quantity]), [['Core Box', 2], ['Coin Set', 1]]);
  assert.equal(orders[0].amount, '1098.50');
  assert.equal(orders[0].currency, 'EUR');
  assert.equal(orders[0].addressLine1, 'Example 77; floor 9');
  assert.equal(orders[0].company, null);
  assert.equal(run('Name,Firm,Item,S\nAna Test,Harbor Games,Box,paid', { columns: { full_name: 'Name', company: 'Firm', product: 'Item', status: 'S' } }).orders[0].company, 'Harbor Games');
  assert.deepEqual([orders[1].firstName, orders[1].lastName, orders[1].status], ['Ben', 'Van Test', 'Refunded']);
  assert.equal(summary.rowsWithoutOrder, 0);
});

test('payment and currency are asked for, not guessed', () => {
  const text = 'Name,Item,Price\nAna Test,Box,20\nBen Test,Box,30';
  const columns = { full_name: 'Name', product: 'Item', order_total: 'Price' };
  assert.throws(() => run(text, { columns }), /are paid.*which currency/);
  assert.throws(() => run(text, { columns, payment_quote: 'all paid' }, 'please add'), /payment status/);
  assert.throws(() => run(text, { columns, currency: 'EUR', payment_quote: 'the orders are all paid' }, 'Euros, and yes they are all paid.'), /call this tool again now with their own words/);
  assert.throws(() => run(text, { columns, payment_quote: 'all paid' }, 'all paid'), /currency/);
  assert.throws(() => run(text, { columns, payment_quote: 'all paid', currency: 'USD' }, 'all paid'), /currency/);
  const { orders } = run(text, { columns, payment_quote: 'all paid', currency: 'EUR' }, 'all paid in euros');
  assert.deepEqual(orders.map(order => [order.amount, order.currency, order.status]), [['20.00', 'EUR', 'paid'], ['30.00', 'EUR', 'paid']]);
});

test('unknown status values stop the import until they are explained', () => {
  const text = 'Name,Item,Status\nAna Test,Box,Dropped\nBen Test,Box,Paid';
  const columns = { full_name: 'Name', product: 'Item', status: 'Status' };
  assert.throws(() => run(text, { columns }), /"Dropped"/);
  assert.deepEqual(run(text, { columns, status_values: { dropped: 'ignored' } }).orders.map(order => order.status), ['ignored', 'Paid']);
});

test('ambiguous dates are not guessed, clear ones are read', () => {
  const columns = { full_name: 'Name', product: 'Item', date: 'Date', status: 'S' };
  assert.throws(() => run('Name,Item,Date,S\nA B,Box,03/04/2026,paid', { columns }), /day or the month/);
  assert.equal(run('Name,Item,Date,S\nA B,Box,03/04/2026,paid', { columns, date_starts_with: 'day' }).orders[0].date, '2026-04-03');
  assert.deepEqual(run('Name,Item,Date,S\nA B,Box,03/04/2026,paid\nC D,Box,12/25/2026,paid', { columns }).orders.map(order => order.date), ['2026-03-04', '2026-12-25']);
  assert.deepEqual(run('Name,Item,Date,S\nA B,Box,"Dec 22, 2026",paid\nC D,Box,2026-12-01T10:00:00Z,paid\nE F,Box,5 March 2026 14:30,paid', { columns }).orders.map(order => order.date), ['2026-12-22', '2026-12-01', '2026-03-05']);
});

test('without order numbers the same row always gets the same id', () => {
  const text = 'Name,Item,S\nAna Test,Box,paid\nAna Test,Box,paid\nBen Test,Box,paid';
  const args = { columns: { full_name: 'Name', product: 'Item', status: 'S' } };
  const ids = run(text, args).orders.map(order => order.source_id);
  assert.equal(new Set(ids).size, 3);
  assert.deepEqual(run(text, args).orders.map(order => order.source_id), ids);
});

test('a repeated value that is not an order number is refused', () => {
  const text = 'Batch,Mail,Item,S\n7,a@example.com,Box,paid\n7,b@example.com,Box,paid';
  assert.throws(() => run(text, { columns: { order_number: 'Batch', email: 'Mail', product: 'Item', status: 'S' } }), /not the order number/);
});

test('items can be columns, or several in one cell', () => {
  const wide = run('Name,Core Box,Coin Set,S\nAna Test,2,\nBen Test,1,3', { columns: { full_name: 'Name' }, item_columns: ['Core Box', 'Coin Set'], payment_quote: 'paid' }, 'paid');
  assert.deepEqual(wide.orders.map(order => order.items.map(item => `${item.quantity} ${item.raw_name}`)), [['2 Core Box'], ['1 Core Box', '3 Coin Set']]);
  const cell = run('Name,Items,S\nAna Test,"2 x Core Box, large; 1 x Coin Set",paid', { columns: { full_name: 'Name', product: 'Items', status: 'S' } });
  assert.deepEqual(cell.orders[0].items.map(item => `${item.quantity} ${item.raw_name}`), ['2 Core Box, large', '1 Coin Set']);
});

test('item prices add up when there is no order total', () => {
  const { orders } = run('No,Name,Item,Pcs,Price (USD),S\n1,A B,Box,2,10.00,paid\n1,A B,Coin,1,5.50,paid', { columns: { order_number: 'No', full_name: 'Name', product: 'Item', quantity: 'Pcs', item_price: 'Price (USD)', status: 'S' } });
  assert.deepEqual([orders[0].amount, orders[0].currency], ['25.50', 'USD']);
});

test('wrong column names are refused with the real ones', () => {
  assert.throws(() => run(shop, { columns: { ...shopColumns, email: 'Email' } }), /no column "Email".*"Mail"/);
});

test('the model gets a sample of a long file, and code reads all of it', () => {
  const rows = Array.from({ length: 900 }, (_, i) => `${i + 1},Person ${i + 1},p${i + 1}@example.com,Box,10 EUR,paid`);
  const long = file(['No,Name,Mail,Item,Total,S', ...rows].join('\n'));
  const seen = describeFileForModel(long);
  assert.equal(seen.rowCount, 900);
  assert.equal(seen.firstRows.length, 15);
  assert.ok(!JSON.stringify(seen).includes('p400@example.com'));
  const { orders } = ordersFromFile(long, { columns: { order_number: 'No', full_name: 'Name', email: 'Mail', product: 'Item', order_total: 'Total', status: 'S' } }, helpers());
  assert.equal(orders.length, 900);
  assert.equal(orders[899].email, 'p900@example.com');
});

test('plain text is not taken for a table', () => {
  assert.equal(isTableFile({ name: 'mail.eml', content: 'a,b\n1,2' }), false);
  assert.equal(isTableFile({ name: 'note.txt', content: 'Please ship on Friday' }), false);
  assert.equal(isTableFile(file(shop)), true);
});

test('the approval card is counted from the orders, whatever the caller claims', () => {
  const { orders } = run(shop, { columns: shopColumns });
  const card = describeOrderImport({ orders, orderCount: 1, file: { name: 'fake' } });
  assert.equal(card.orderCount, 2);
  assert.equal(card.file, undefined);
  assert.equal(card.statuses, '1 completed, 1 refunded');
  assert.equal(card.firstOrders[0].items, '2 x Core Box, 1 x Coin Set');
});

test('rows past the sample can be looked up', () => {
  const long = file(['No,Name', ...Array.from({ length: 3000 }, (_, i) => `${i + 1},Person ${i + 1}`)].join('\n'));
  assert.deepEqual(readFileRows(long, { contains: 'person 2999' }).rows, [[2999, '2999', 'Person 2999']]);
  const first = readFileRows(long, { columns: ['No'] });
  assert.equal(first.matchingRows, 3000);
  assert.equal(readFileRows(long, { columns: ['No'], start: first.nextStart }).rows[0][1], String(first.rows.length + 1));
  assert.throws(() => readFileRows(long, { columns: ['Mail'] }), /no column "Mail"/);
});

test('a customer number is not taken for the quantity, whatever its order', () => {
  const rows = [3, 1, 2, 5, 4].map(n => `${n},Person ${n},Box,paid`).join('\n');
  const columns = { full_name: 'Name', product: 'Item', status: 'S' };
  assert.throws(() => run(`Pos,Name,Item,S\n${rows}`, { columns: { ...columns, quantity: 'Pos' } }), /not a quantity/);
  assert.throws(() => run('Backer Number,Name,Item,S\n7,A B,Box,paid', { columns: { ...columns, quantity: 'Backer Number' } }), /not a quantity/);
  assert.equal(run('Number of items,Name,Item,S\n7,A B,Box,paid', { columns: { ...columns, quantity: 'Number of items' } }).orders[0].qty, 7);
});

test('a price column that was not matched stops the import', () => {
  const text = 'Name,Item,Paid EUR,S,Paid on\nA B,Box,49,paid,2026-12-01';
  const columns = { full_name: 'Name', product: 'Item', status: 'S' };
  assert.throws(() => run(text, { columns }), /"Paid EUR" looks like one/);
  assert.equal(run(text, { columns, without_prices: true }).orders[0].amount, null);
  assert.equal(run('Name,Item,S\nA B,Box,paid', { columns }).summary.ordersWithoutPrice, 1);
});

test('an Etsy file keeps its options, dates and source, whatever the model calls it', () => {
  const text = [
    'Sale Date,Item Name,Quantity,Price,Currency,Date Paid,Date Shipped,Ship Name,Ship Address1,Ship City,Ship Zipcode,Ship Country,Order ID,Variations',
    '03/04/26,Test Mug &quot;Big&quot;,2,10.00,EUR,03/04/2026,,Ana Test,Sampleroad 947,Zagreb,10000,Croatia,1,Color:Red',
    '03/05/26,Test Card,1,5.00,EUR,03/05/2026,03/06/2026,Ben Test,Example 2,Split,21000,Croatia,2,',
  ].join('\n');
  const columns = { order_number: 'Order ID', full_name: 'Ship Name', address_line1: 'Ship Address1', city: 'Ship City', postal_code: 'Ship Zipcode', country: 'Ship Country', product: 'Item Name', quantity: 'Quantity', item_price: 'Price', currency: 'Currency', date: 'Sale Date' };
  const { orders } = ordersFromFile(file(text), { columns }, { normalizeStatus: value => ({ canonical: value, known: true }), isStated: () => false });
  assert.deepEqual(orders.map(order => [order.source_id, order.source, order.date, order.status, order.items[0].raw_name]), [
    ['etsy-1', 'etsy', '2026-03-04', 'paid', 'Test Mug "Big" (Color:Red)'],
    ['etsy-2', 'etsy', '2026-03-05', 'fulfilled', 'Test Card'],
  ]);
});

test('the Etsy file without item names is refused with the way to the right one', () => {
  assert.throws(() => run('Sale Date,Order ID,Ship Name,Ship Zipcode\n03/04/26,1,Ana Test,10000', { columns: { full_name: 'Ship Name' } }), /Order Items/);
});

test('a row with quantity 0 is left out, an empty quantity means one piece', () => {
  const text = 'No,Name,Item,Pcs,S\n1,Ana Test,Box,0,paid\n2,Ben Test,Box,,paid\n3,Cy Test,Box,2,paid';
  const { orders, summary } = run(text, { columns: { order_number: 'No', full_name: 'Name', product: 'Item', quantity: 'Pcs', status: 'S' } });
  assert.deepEqual(orders.map(order => [order.firstName, order.qty]), [['Ben', 1], ['Cy', 2]]);
  assert.equal(summary.rowsLeftOutQuantityZero, 1);
});
