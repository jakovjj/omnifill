import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const db = new DatabaseSync(join(__dirname, '..', 'server', 'omnifill.db'));

const generatedDemoPassword = !process.env.DEMO_ACCOUNT_PASSWORD;
const DEMO = {
  accountKey: 'demo-omnifill',
  email: 'demo@omnifill.net',
  password: process.env.DEMO_ACCOUNT_PASSWORD || randomBytes(12).toString('base64url'),
};

const DEMO_EXPORT_DIR = join(__dirname, '..', 'demo', 'source-exports');

const csvCell = value => {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const writeCsvFile = (fileName, headers, rows) => {
  mkdirSync(DEMO_EXPORT_DIR, { recursive: true });
  const body = [
    headers.map(csvCell).join(','),
    ...rows.map(row => headers.map(header => csvCell(row[header])).join(',')),
  ].join('\n');
  const path = join(DEMO_EXPORT_DIR, fileName);
  writeFileSync(path, `${body}\n`);
  return path;
};

const hashPassword = password => {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
};

const toDate = offsetDays => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - offsetDays);
  return date.toISOString().slice(0, 10);
};

const makeOrderId = index => {
  const left = ['MKT', 'FUL', 'SKU', 'B2B', 'CSV'][index % 5];
  const middle = String(4200 + index).padStart(4, '0');
  const right = ['NOVA', 'ROUT', 'PACK', 'SHIP', 'SYNC'][index % 5];
  return `${left}-${middle}-${right}`;
};

const createRng = seed => {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const rng = createRng(0x0F111F1A);
const randInt = (min, max) => Math.floor(rng() * (max - min + 1)) + min;
const pick = values => values[Math.floor(rng() * values.length)];

const randomDateOffset = () => {
  const r = rng();
  if (r < 0.18) return randInt(0, 10);
  if (r < 0.42) return randInt(11, 30);
  if (r < 0.74) return randInt(31, 62);
  return randInt(63, 91);
};

const products = [
  { key: 'base-game', name: 'Founders of Asteria: Core Box', sku: 'AST-CORE', stock: 1100, aliases: ['Core Box', 'Base Game', 'Founders of Asteria'] },
  { key: 'deluxe-game', name: 'Founders of Asteria: Deluxe Edition', sku: 'AST-DLX', stock: 520, aliases: ['Deluxe Edition', 'Deluxe Box', 'Asteria Deluxe'] },
  { key: 'expansion', name: 'Shattered Isles Expansion', sku: 'AST-EXP1', stock: 760, aliases: ['Shattered Isles', 'Expansion Pack', 'Isles Expansion'] },
  { key: 'sleeves', name: 'Premium Card Sleeve Pack', sku: 'AST-SLV', stock: 1500, aliases: ['Sleeve Pack', 'Premium Sleeves', 'Card Sleeves'] },
  { key: 'coins', name: 'Metal Coin Upgrade Set', sku: 'AST-COIN', stock: 900, aliases: ['Metal Coins', 'Coin Upgrade', 'Deluxe Coins'] },
  { key: 'art-book', name: 'Art Book and Lore Journal', sku: 'AST-ART', stock: 430, aliases: ['Art Book', 'Lore Journal', 'Asteria Art Book'] },
  { key: 'digital', name: 'Print-and-Play PDF Pack', sku: 'AST-PNP', stock: 0, noFulfillment: 1, aliases: ['PNP Pack', 'Print and Play', 'PDF Pack'] },
];

const customers = [
  ['Avery', 'Parker', 'avery.parker@example.com', '+1 415 555 0182', '125 Market St', 'San Francisco', 'CA', '94105', 'US'],
  ['Noah', 'Bennett', 'noah.bennett@example.com', '+1 312 555 0167', '44 W Lake St', 'Chicago', 'IL', '60601', 'US'],
  ['Emma', 'Walsh', 'emma.walsh@example.co.uk', '+44 20 7946 0184', '18 Camden High St', 'London', 'England', 'NW1 7JE', 'GB'],
  ['Lena', 'Kowalski', 'lena.kowalski@example.de', '+49 30 5557 1200', 'Rosa-Luxemburg-Str. 12', 'Berlin', 'BE', '10178', 'DE'],
  ['Marco', 'Rossi', 'marco.rossi@example.it', '+39 06 5550 1100', 'Via Torino 9', 'Rome', 'RM', '00184', 'IT'],
  ['Sophie', 'Martin', 'sophie.martin@example.fr', '+33 1 55 55 0190', '22 Rue Lafayette', 'Paris', 'Ile-de-France', '75009', 'FR'],
  ['Mia', 'Thompson', 'mia.thompson@example.ca', '+1 604 555 0138', '700 Granville St', 'Vancouver', 'BC', 'V6Z 1L2', 'CA'],
  ['Lucas', 'Jensen', 'lucas.jensen@example.dk', '+45 32 55 0110', '12 Norrebrogade', 'Copenhagen', 'Hovedstaden', '2200', 'DK'],
  ['Isla', 'Brown', 'isla.brown@example.com.au', '+61 2 5550 0191', '88 George St', 'Sydney', 'NSW', '2000', 'AU'],
  ['Ethan', 'Miller', 'ethan.miller@example.com', '+1 212 555 0104', '10 Hudson Yards', 'New York', 'NY', '10001', 'US'],
];

const writeDemoSourceExports = () => {
  mkdirSync(DEMO_EXPORT_DIR, { recursive: true });
  writeFileSync(join(DEMO_EXPORT_DIR, 'README.md'), [
    '# Omnifill Demo Source Exports',
    '',
    'Fictional order export samples for testing Smart CSV Import. The headers are based on public docs and common export reports from Shopify, WooCommerce, Stripe, PayPal, Kickstarter, Indiegogo, and Gamefound-style pledge managers.',
    '',
    '- Shopify order export reference: https://help.shopify.com/en/manual/orders/manage-orders/exporting-orders',
    '- Stripe payment export reference: https://support.stripe.com/questions/exporting-payment-data',
    '- PayPal report fields reference: https://docs.paypal.ai/growth/reports/fields-formats',
    '- Kickstarter backer report reference: https://help.kickstarter.com/hc/en-us/articles/115005135894-How-can-I-use-the-downloaded-backer-report',
    '- Indiegogo pledge export reference: https://help.indiegogo.com/article/604-exporting-pledges',
    '- WooCommerce order CSV export reference: https://woocommerce.com/document/ordercustomer-csv-export/',
    '',
  ].join('\n'));

  const files = [];
  files.push(writeCsvFile('shopify-orders.csv', [
    'Name', 'Email', 'Financial Status', 'Paid at', 'Currency', 'Total', 'Created at',
    'Lineitem quantity', 'Lineitem name', 'Lineitem price', 'Lineitem sku',
    'Shipping Name', 'Shipping Street', 'Shipping City', 'Shipping Zip', 'Shipping Province', 'Shipping Country', 'Shipping Phone',
  ], [
    { 'Name':'#1007', 'Email':'avery.parker@example.com', 'Financial Status':'paid', 'Paid at':'2026-05-09 14:21:00 UTC', 'Currency':'USD', 'Total':'118.00', 'Created at':'2026-05-09 14:19:33 UTC', 'Lineitem quantity':'1', 'Lineitem name':'Founders of Asteria: Core Box', 'Lineitem price':'79.00', 'Lineitem sku':'AST-CORE', 'Shipping Name':'Avery Parker', 'Shipping Street':'125 Market St', 'Shipping City':'San Francisco', 'Shipping Zip':'94105', 'Shipping Province':'California', 'Shipping Country':'United States', 'Shipping Phone':'+1 415 555 0182' },
    { 'Name':'#1007', 'Email':'avery.parker@example.com', 'Financial Status':'paid', 'Paid at':'2026-05-09 14:21:00 UTC', 'Currency':'USD', 'Total':'118.00', 'Created at':'2026-05-09 14:19:33 UTC', 'Lineitem quantity':'1', 'Lineitem name':'Shattered Isles Expansion', 'Lineitem price':'39.00', 'Lineitem sku':'AST-EXP1', 'Shipping Name':'Avery Parker', 'Shipping Street':'125 Market St', 'Shipping City':'San Francisco', 'Shipping Zip':'94105', 'Shipping Province':'California', 'Shipping Country':'United States', 'Shipping Phone':'+1 415 555 0182' },
    { 'Name':'#1008', 'Email':'emma.walsh@example.co.uk', 'Financial Status':'partially_paid', 'Paid at':'2026-05-10 09:42:00 UTC', 'Currency':'GBP', 'Total':'109.00', 'Created at':'2026-05-10 09:40:11 UTC', 'Lineitem quantity':'1', 'Lineitem name':'Founders of Asteria: Deluxe Edition', 'Lineitem price':'109.00', 'Lineitem sku':'AST-DLX', 'Shipping Name':'Emma Walsh', 'Shipping Street':'18 Camden High St', 'Shipping City':'London', 'Shipping Zip':'NW1 7JE', 'Shipping Province':'England', 'Shipping Country':'United Kingdom', 'Shipping Phone':'+44 20 7946 0184' },
  ]));

  files.push(writeCsvFile('woocommerce-orders.csv', [
    'order_id', 'order_number', 'order_date', 'status', 'currency', 'order_total',
    'billing_first_name', 'billing_last_name', 'billing_email', 'billing_phone',
    'shipping_first_name', 'shipping_last_name', 'shipping_address_1', 'shipping_city', 'shipping_state', 'shipping_postcode', 'shipping_country',
    'line_item_name', 'sku', 'quantity',
  ], [
    { order_id:'8841', order_number:'WC-8841', order_date:'2026-05-11', status:'processing', currency:'EUR', order_total:'123.00', billing_first_name:'Lena', billing_last_name:'Kowalski', billing_email:'lena.kowalski@example.de', billing_phone:'+49 30 5557 1200', shipping_first_name:'Lena', shipping_last_name:'Kowalski', shipping_address_1:'Rosa-Luxemburg-Str. 12', shipping_city:'Berlin', shipping_state:'Berlin', shipping_postcode:'10178', shipping_country:'Deutschland', line_item_name:'Deluxe Edition', sku:'AST-DLX', quantity:'1' },
    { order_id:'8842', order_number:'WC-8842', order_date:'2026-05-12', status:'completed', currency:'EUR', order_total:'68.00', billing_first_name:'Marco', billing_last_name:'Rossi', billing_email:'marco.rossi@example.it', billing_phone:'+39 06 5550 1100', shipping_first_name:'Marco', shipping_last_name:'Rossi', shipping_address_1:'Via Torino 9', shipping_city:'Rome', shipping_state:'RM', shipping_postcode:'00184', shipping_country:'Italia', line_item_name:'Metal Coin Upgrade Set', sku:'AST-COIN', quantity:'2' },
  ]));

  files.push(writeCsvFile('stripe-payments.csv', [
    'id', 'Created date (UTC)', 'Amount', 'Currency', 'Captured', 'Status', 'Customer Email', 'Customer Name',
    'metadata:Order ID', 'metadata:Product', 'metadata:SKU', 'metadata:Quantity',
    'Shipping Address Line1', 'Shipping Address City', 'Shipping Address State', 'Shipping Address Postal Code', 'Shipping Address Country',
  ], [
    { id:'ch_demo_1001', 'Created date (UTC)':'2026-05-13 16:20:31', Amount:'$97.00', Currency:'usd', Captured:'true', Status:'succeeded', 'Customer Email':'noah.bennett@example.com', 'Customer Name':'Noah Bennett', 'metadata:Order ID':'STR-1001', 'metadata:Product':'Core Box', 'metadata:SKU':'AST-CORE', 'metadata:Quantity':'1', 'Shipping Address Line1':'44 W Lake St', 'Shipping Address City':'Chicago', 'Shipping Address State':'Illinois', 'Shipping Address Postal Code':'60601', 'Shipping Address Country':'USA' },
    { id:'ch_demo_1002', 'Created date (UTC)':'2026-05-14 11:02:10', Amount:'45.00', Currency:'gbp', Captured:'true', Status:'payment_collected', 'Customer Email':'emma.walsh@example.co.uk', 'Customer Name':'Emma Walsh', 'metadata:Order ID':'STR-1002', 'metadata:Product':'Art Book and Lore Journal', 'metadata:SKU':'AST-ART', 'metadata:Quantity':'1', 'Shipping Address Line1':'18 Camden High St', 'Shipping Address City':'London', 'Shipping Address State':'England', 'Shipping Address Postal Code':'NW1 7JE', 'Shipping Address Country':'Great Britain' },
  ]));

  files.push(writeCsvFile('paypal-activity.csv', [
    'Date', 'Time', 'TimeZone', 'Name', 'Type', 'Status', 'Currency', 'Gross', 'Fee', 'Net', 'From Email Address', 'Transaction ID',
    'Item Title', 'Item ID', 'Quantity', 'Address Line 1', 'Town/City', 'State/Province/Region/County/Territory/Prefecture/Republic', 'Zip/Postal Code', 'Country', 'Contact Phone Number',
  ], [
    { Date:'05/14/2026', Time:'13:55:02', TimeZone:'GMT', Name:'Mia Thompson', Type:'Payment Received', Status:'Completed', Currency:'CAD', Gross:'118.00', Fee:'-4.10', Net:'113.90', 'From Email Address':'mia.thompson@example.ca', 'Transaction ID':'PAYPAL-DEMO-1001', 'Item Title':'Founders of Asteria: Core Box', 'Item ID':'AST-CORE', Quantity:'1', 'Address Line 1':'700 Granville St', 'Town/City':'Vancouver', 'State/Province/Region/County/Territory/Prefecture/Republic':'British Columbia', 'Zip/Postal Code':'V6Z 1L2', Country:'Canada', 'Contact Phone Number':'+1 604 555 0138' },
    { Date:'05/15/2026', Time:'08:10:44', TimeZone:'GMT', Name:'Sophie Martin', Type:'Payment Received', Status:'Paid', Currency:'EUR', Gross:'39.00', Fee:'-1.50', Net:'37.50', 'From Email Address':'sophie.martin@example.fr', 'Transaction ID':'PAYPAL-DEMO-1002', 'Item Title':'Shattered Isles Expansion', 'Item ID':'AST-EXP1', Quantity:'1', 'Address Line 1':'22 Rue Lafayette', 'Town/City':'Paris', 'State/Province/Region/County/Territory/Prefecture/Republic':'Ile-de-France', 'Zip/Postal Code':'75009', Country:'France', 'Contact Phone Number':'+33 1 55 55 0190' },
  ]));

  files.push(writeCsvFile('kickstarter-backer-report.csv', [
    'Backer Number', 'Backer Name', 'Email', 'Pledged Amount (USD)', 'Shipping Country', 'Reward Title', 'Pledge Status',
    'Shipping Name', 'Shipping Address 1', 'Shipping City', 'Shipping State', 'Shipping Postal Code', 'Shipping Country Code', 'Core Box SKU', 'Sleeves SKU',
  ], [
    { 'Backer Number':'224', 'Backer Name':'Lucas Jensen', Email:'lucas.jensen@example.dk', 'Pledged Amount (USD)':'$128.00', 'Shipping Country':'Denmark', 'Reward Title':'Asteria Deluxe', 'Pledge Status':'collected', 'Shipping Name':'Lucas Jensen', 'Shipping Address 1':'12 Norrebrogade', 'Shipping City':'Copenhagen', 'Shipping State':'Hovedstaden', 'Shipping Postal Code':'2200', 'Shipping Country Code':'DK', 'Core Box SKU':'1', 'Sleeves SKU':'2' },
    { 'Backer Number':'225', 'Backer Name':'Isla Brown', Email:'isla.brown@example.com.au', 'Pledged Amount (USD)':'$109.00', 'Shipping Country':'Australia', 'Reward Title':'Deluxe Edition', 'Pledge Status':'paid', 'Shipping Name':'Isla Brown', 'Shipping Address 1':'88 George St', 'Shipping City':'Sydney', 'Shipping State':'New South Wales', 'Shipping Postal Code':'2000', 'Shipping Country Code':'AU', 'Core Box SKU':'0', 'Sleeves SKU':'1' },
  ]));

  files.push(writeCsvFile('indiegogo-pledges.csv', [
    'Contribution ID', 'Order Date', 'Contribution Status', 'Contributor Name', 'Contributor Email', 'Amount Funded (USD)',
    'Perk Title', 'Quantity', 'Ship To Street 1', 'Ship To City', 'Ship To State/Province', 'Ship To Zip', 'Ship To Country', 'Ship To Phone',
  ], [
    { 'Contribution ID':'IGG-5001', 'Order Date':'2026/05/16', 'Contribution Status':'contribution_successful', 'Contributor Name':'Ethan Miller', 'Contributor Email':'ethan.miller@example.com', 'Amount Funded (USD)':'$148.00', 'Perk Title':'Asteria Deluxe', Quantity:'1', 'Ship To Street 1':'10 Hudson Yards', 'Ship To City':'New York', 'Ship To State/Province':'NY', 'Ship To Zip':'10001', 'Ship To Country':'United States of America', 'Ship To Phone':'+1 212 555 0104' },
    { 'Contribution ID':'IGG-5002', 'Order Date':'2026/05/17', 'Contribution Status':'refund_pending', 'Contributor Name':'Avery Parker', 'Contributor Email':'avery.parker@example.com', 'Amount Funded (USD)':'$29.00', 'Perk Title':'Metal Coins', Quantity:'1', 'Ship To Street 1':'125 Market St', 'Ship To City':'San Francisco', 'Ship To State/Province':'California', 'Ship To Zip':'94105', 'Ship To Country':'U.S.A.', 'Ship To Phone':'+1 415 555 0182' },
  ]));

  files.push(writeCsvFile('gamefound-orders.csv', [
    'Order #', 'Order date', 'Order status', 'Backer name', 'Email', 'Phone', 'Total pledge (USD)', 'Reward tier',
    'Street', 'City', 'State', 'ZIP', 'Country',
  ], [
    { 'Order #':'GF-7801', 'Order date':'2026-05-18', 'Order status':'payment captured', 'Backer name':'Noah Bennett', Email:'noah.bennett@example.com', Phone:'+1 312 555 0167', 'Total pledge (USD)':'$79.00', 'Reward tier':'Core Box', Street:'44 W Lake St', City:'Chicago', State:'IL', ZIP:'60601', Country:'United States' },
    { 'Order #':'GF-7802', 'Order date':'2026-05-18', 'Order status':'paid', 'Backer name':'Emma Walsh', Email:'emma.walsh@example.co.uk', Phone:'+44 20 7946 0184', 'Total pledge (USD)':'$39.00', 'Reward tier':'Shattered Isles Expansion', Street:'18 Camden High St', City:'London', State:'England', ZIP:'NW1 7JE', Country:'UK' },
  ]));
  return files;
};

const sources = ['stripe', 'paypal', 'shopify', 'woocommerce', 'kickstarter_csv', 'gamefound_csv', 'indiegogo_csv'];
const orderCount = 560;
const customerWeights = [0, 0, 0, 0, 1, 1, 9, 9, 9, 6, 6, 2, 2, 3, 3, 4, 5, 7, 8];
const sourceWeights = [
  'kickstarter_csv', 'kickstarter_csv', 'kickstarter_csv', 'kickstarter_csv', 'kickstarter_csv',
  'gamefound_csv', 'gamefound_csv', 'gamefound_csv',
  'shopify', 'shopify', 'shopify',
  'stripe', 'stripe',
  'paypal', 'woocommerce', 'indiegogo_csv',
];
const productWeights = [
  'base-game', 'base-game', 'base-game', 'base-game', 'base-game', 'base-game', 'base-game',
  'deluxe-game', 'deluxe-game',
  'expansion', 'expansion', 'expansion',
  'sleeves', 'coins', 'coins', 'art-book', 'digital',
];
const priceBook = {
  'base-game': [79, 79, 79, 84, 84, 89],
  'deluxe-game': [109, 109, 109, 119, 119, 129],
  expansion: [39, 39, 39, 44, 44],
  sleeves: [14, 14, 14, 18],
  coins: [29, 29, 34],
  'art-book': [39, 39, 45],
  digital: [8, 8, 8, 10],
};
const statuses = ['paid', 'paid', 'paid', 'paid', 'paid', 'paid', 'routed', 'routed', 'routed', 'problem'];
const statusWeights = ['paid', 'paid', 'paid', 'paid', 'paid', 'paid', 'paid', 'routed', 'routed', 'routed', 'problem'];
const countryRawAliases = {
  US: ['United States', 'USA', 'U.S.A.', 'United States of America'],
  GB: ['United Kingdom', 'Great Britain', 'UK'],
  DE: ['Germany', 'Deutschland'],
  IT: ['Italy', 'Italia'],
  FR: ['France'],
  CA: ['Canada'],
  DK: ['Denmark'],
  AU: ['Australia'],
};
const stateRawAliases = {
  CA: ['California', 'CA'],
  IL: ['Illinois', 'IL'],
  NY: ['New York', 'NY'],
  BC: ['British Columbia', 'BC'],
  NSW: ['New South Wales', 'NSW'],
};
const statusRawAliases = {
  paid: ['paid', 'Paid', 'Completed', 'succeeded', 'payment captured', 'Payment collected', 'contribution_successful'],
  routed: ['routed', 'fulfilled', 'exported'],
  problem: ['problem', 'requires_action', 'failed'],
  ignored: ['ignored', 'refunded', 'cancelled'],
};

const rawCountryFor = country => pick(countryRawAliases[country] || [country]);
const rawStateFor = state => pick(stateRawAliases[state] || [state]);
const rawStatusFor = status => pick(statusRawAliases[status] || [status]);
const rawCurrencyFor = currency => pick(currency === 'usd' ? ['usd', 'USD', '$', 'US Dollar'] : [currency]);

const demoSmartCsvRowFor = ({ source, sourceId, customer, firstItem, amount, currency, statusRaw, stateRaw, countryRaw, date }) => {
  const fullName = `${customer[0]} ${customer[1]}`;
  const sourceKey = String(source || '').replace(/_csv$/, '');
  const common = {
    source: sourceKey,
    rowNumber: Number(sourceId.replace(/\D/g, '')) || 1,
    mapping: {},
  };
  if (sourceKey === 'shopify') {
    return { ...common, row:{
      Name: sourceId,
      Email: customer[2],
      'Financial Status': statusRaw,
      'Created at': date,
      Currency: currency.toUpperCase(),
      Total: amount,
      'Lineitem quantity': String(firstItem.quantity),
      'Lineitem name': firstItem.rawName,
      'Lineitem sku': firstItem.product.sku,
      'Shipping Name': fullName,
      'Shipping Street': customer[4],
      'Shipping City': customer[5],
      'Shipping Province': stateRaw,
      'Shipping Zip': customer[7],
      'Shipping Country': countryRaw,
    } };
  }
  if (sourceKey === 'woocommerce') {
    return { ...common, row:{
      order_id: sourceId,
      order_date: date,
      status: statusRaw,
      currency: currency.toUpperCase(),
      order_total: amount,
      billing_first_name: customer[0],
      billing_last_name: customer[1],
      billing_email: customer[2],
      shipping_address_1: customer[4],
      shipping_city: customer[5],
      shipping_state: stateRaw,
      shipping_postcode: customer[7],
      shipping_country: countryRaw,
      line_item_name: firstItem.rawName,
      sku: firstItem.product.sku,
      quantity: String(firstItem.quantity),
    } };
  }
  if (sourceKey === 'paypal') {
    return { ...common, row:{
      Date: date,
      Name: fullName,
      Status: statusRaw,
      Currency: currency.toUpperCase(),
      Gross: amount,
      'From Email Address': customer[2],
      'Transaction ID': sourceId,
      'Item Title': firstItem.rawName,
      'Item ID': firstItem.product.sku,
      Quantity: String(firstItem.quantity),
      'Address Line 1': customer[4],
      'Town/City': customer[5],
      'State/Province/Region/County/Territory/Prefecture/Republic': stateRaw,
      'Zip/Postal Code': customer[7],
      Country: countryRaw,
    } };
  }
  if (sourceKey === 'stripe') {
    return { ...common, row:{
      id: sourceId,
      'Created date (UTC)': date,
      Amount: amount,
      Currency: currency,
      Status: statusRaw,
      'Customer Email': customer[2],
      'Customer Name': fullName,
      'metadata:Product': firstItem.rawName,
      'metadata:SKU': firstItem.product.sku,
      'metadata:Quantity': String(firstItem.quantity),
      'Shipping Address Line1': customer[4],
      'Shipping Address City': customer[5],
      'Shipping Address State': stateRaw,
      'Shipping Address Postal Code': customer[7],
      'Shipping Address Country': countryRaw,
    } };
  }
  if (sourceKey === 'kickstarter') {
    return { ...common, row:{
      'Backer Number': sourceId,
      'Backer Name': fullName,
      Email: customer[2],
      'Pledged Amount (USD)': amount,
      'Reward Title': firstItem.rawName,
      'Pledge Status': statusRaw,
      'Shipping Address 1': customer[4],
      'Shipping City': customer[5],
      'Shipping State': stateRaw,
      'Shipping Postal Code': customer[7],
      'Shipping Country Code': countryRaw,
    } };
  }
  if (sourceKey === 'indiegogo') {
    return { ...common, row:{
      'Contribution ID': sourceId,
      'Order Date': date,
      'Contribution Status': statusRaw,
      'Contributor Name': fullName,
      'Contributor Email': customer[2],
      'Amount Funded (USD)': amount,
      'Perk Title': firstItem.rawName,
      Quantity: String(firstItem.quantity),
      'Ship To Street 1': customer[4],
      'Ship To City': customer[5],
      'Ship To State/Province': stateRaw,
      'Ship To Zip': customer[7],
      'Ship To Country': countryRaw,
    } };
  }
  return { ...common, row:{
    'Order #': sourceId,
    'Order date': date,
    'Order status': statusRaw,
    'Backer name': fullName,
    Email: customer[2],
    'Total pledge (USD)': amount,
    'Reward tier': firstItem.rawName,
    Street: customer[4],
    City: customer[5],
    State: stateRaw,
    ZIP: customer[7],
    Country: countryRaw,
  } };
};

db.exec('PRAGMA foreign_keys = ON');

const upsertUser = () => {
  db.exec('BEGIN');
  try {
  const existing = db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE OR username = ?').get(DEMO.email, DEMO.accountKey);
  let userId = existing?.id;

  if (!userId) {
    const result = db.prepare(`
      INSERT INTO users (username, email, password_hash, email_verified, password_configured, password_setup_required, preferred_analytics_currency)
      VALUES (?, ?, ?, 1, 1, 0, 'usd')
    `).run(DEMO.accountKey, DEMO.email, hashPassword(DEMO.password));
    userId = result.lastInsertRowid;
  } else {
    db.prepare(`
      UPDATE users
      SET username = ?, email = ?, password_hash = ?, email_verified = 1,
          password_configured = 1, password_setup_required = 0, preferred_analytics_currency = 'usd'
      WHERE id = ?
    `).run(DEMO.accountKey, DEMO.email, hashPassword(DEMO.password), userId);
  }

  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM export_runs WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM export_rules WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM orders WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM products WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM subscriptions WHERE user_id = ? OR email = ? COLLATE NOCASE').run(userId, DEMO.email);

  const productIds = new Map();
  const insertProduct = db.prepare(`
    INSERT INTO products (user_id, name, sku, no_fulfillment, track_stock, stock_qty)
    VALUES (?, ?, ?, ?, 1, ?)
  `);
  const insertAlias = db.prepare(`
    INSERT INTO product_aliases (user_id, product_id, raw_name, source)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, raw_name) DO UPDATE SET product_id = excluded.product_id, source = excluded.source
  `);
  for (const product of products) {
    const result = insertProduct.run(userId, product.name, product.sku, product.noFulfillment ? 1 : 0, product.stock);
    productIds.set(product.key, result.lastInsertRowid);
    for (const alias of product.aliases) insertAlias.run(userId, result.lastInsertRowid, alias, 'demo');
  }

  const insertOrder = db.prepare(`
    INSERT INTO orders
      (id, user_id, source, date, first_name, last_name, email, phone, address_line1,
       city, state, postal_code, country, state_raw, country_raw, product, product_id, qty, amount, currency,
       currency_raw, status, status_raw, stripe_id, source_id, raw_json, created_at, updated_at)
    VALUES
      (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
  `);
  const insertItem = db.prepare(`
    INSERT INTO order_items
      (user_id, order_id, position, source_item_id, raw_name, product_id, sku, quantity, amount, currency)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const orderIdsByRule = { northAmerica: [], europe: [], digital: [] };
  const shippableProductKeys = products.filter(p => !p.noFulfillment).map(p => p.key);
  for (let i = 0; i < orderCount; i += 1) {
    const customer = customers[pick(customerWeights)];
    const source = pick(sourceWeights) || pick(sources);
    const productKey = pick(productWeights) || pick(shippableProductKeys);
    const product = products.find(p => p.key === productKey);
    const currency = 'usd';
    const status = pick(statusWeights) || pick(statuses);
    const orderId = makeOrderId(i);
    const sourceId = `${source.toUpperCase()}-${90000 + i}`;
    const extraItemCount = rng() < 0.05 ? 2 : (rng() < 0.22 ? 1 : 0);
    const orderProductKeys = [productKey];
    while (orderProductKeys.length < extraItemCount + 1) {
      const nextKey = pick(productWeights);
      if (!orderProductKeys.includes(nextKey)) orderProductKeys.push(nextKey);
    }
    const lineItems = orderProductKeys.map((key, position) => {
      const lineProduct = products.find(p => p.key === key);
      const quantity = lineProduct.noFulfillment ? 1 : (rng() < 0.08 ? 3 : (rng() < 0.24 ? 2 : 1));
      const unitPrice = pick(priceBook[key]);
      return {
        product: lineProduct,
        productId: productIds.get(key),
        rawName: pick(lineProduct.aliases),
        quantity,
        amount: unitPrice * quantity,
        position,
      };
    });
    const firstItem = lineItems[0];
    const amount = lineItems.reduce((sum, item) => sum + item.amount, 0).toFixed(2);
    const stateRaw = rawStateFor(customer[6]);
    const countryRaw = rawCountryFor(customer[8]);
    const currencyRaw = rawCurrencyFor(currency);
    const statusRaw = rawStatusFor(status);
    const orderDate = toDate(randomDateOffset());
    const rawJson = demoSmartCsvRowFor({ source, sourceId, customer, firstItem, amount, currency, statusRaw, stateRaw, countryRaw, date:orderDate });

    insertOrder.run(
      orderId, userId, source, orderDate,
      customer[0], customer[1], customer[2], customer[3], customer[4],
      customer[5], customer[6], customer[7], customer[8], stateRaw, countryRaw,
      firstItem.rawName, firstItem.productId, firstItem.quantity, amount, currency,
      currencyRaw, status, statusRaw,
      source === 'stripe' ? sourceId : null, sourceId,
      JSON.stringify({ demo: true, normalizedFrom: source, itemCount: lineItems.length, smartCsv: true, ...rawJson })
    );
    for (const item of lineItems) {
      insertItem.run(
        userId,
        orderId,
        item.position,
        `${sourceId}-${item.position + 1}`,
        item.rawName,
        item.productId,
        item.product.sku,
        item.quantity,
        item.amount.toFixed(2),
        currency
      );
    }

    if (lineItems.some(item => item.product.noFulfillment)) orderIdsByRule.digital.push(orderId);
    if (lineItems.some(item => !item.product.noFulfillment) && ['US', 'CA'].includes(customer[8])) orderIdsByRule.northAmerica.push(orderId);
    else if (lineItems.some(item => !item.product.noFulfillment) && ['GB', 'DE', 'IT', 'FR', 'DK'].includes(customer[8])) orderIdsByRule.europe.push(orderId);
  }

  const mapping = [
    { header: 'OrderNumber', field: 'order_id' },
    { header: 'RecipientName', field: 'full_name' },
    { header: 'Email', field: 'email' },
    { header: 'Phone', field: 'phone' },
    { header: 'Address1', field: 'address_line1' },
    { header: 'City', field: 'city' },
    { header: 'State', field: 'state' },
    { header: 'PostalCode', field: 'postal_code' },
    { header: 'Country', field: 'country' },
    { header: 'SKU', field: 'sku' },
    { header: 'ItemName', field: 'product_name' },
    { header: 'Quantity', field: 'quantity' },
  ];
  const insertRule = db.prepare(`
    INSERT INTO export_rules (user_id, name, destination, active, criteria_json, mapping_json)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const northAmericaRule = insertRule.run(
    userId,
    'North America 3PL handoff',
    'North America warehouse CSV',
    1,
    JSON.stringify({ countries: ['US', 'CA'], paidOnly: true, excludeRouted: true, requireProduct: true, requireShippingAddress: true }),
    JSON.stringify(mapping)
  ).lastInsertRowid;
  const europeRule = insertRule.run(
    userId,
    'EU and UK fulfillment batch',
    'GamesQuest CSV',
    1,
    JSON.stringify({ countries: ['GB', 'DE', 'IT', 'FR', 'DK'], paidOnly: true, excludeRouted: true, requireProduct: true, requireShippingAddress: true }),
    JSON.stringify(mapping)
  ).lastInsertRowid;
  insertRule.run(
    userId,
    'Digital add-ons excluded',
    'No fulfillment required',
    0,
    JSON.stringify({ productIds: [productIds.get('digital')], paidOnly: false, excludeRouted: false }),
    JSON.stringify(mapping)
  );

  const insertRun = db.prepare(`
    INSERT INTO export_runs (user_id, rule_id, order_ids_json, row_count, delivery_mode, marked_routed, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertRun.run(userId, northAmericaRule, JSON.stringify(orderIdsByRule.northAmerica.slice(0, 18)), 18, 'csv', 1, `${toDate(2)} 10:30:00`);
  insertRun.run(userId, europeRule, JSON.stringify(orderIdsByRule.europe.slice(0, 14)), 14, 'manual', 1, `${toDate(5)} 16:05:00`);

  const periodEnd = new Date();
  periodEnd.setUTCDate(periodEnd.getUTCDate() + 32);
  db.prepare(`
    INSERT INTO subscriptions (email, user_id, stripe_customer_id, stripe_subscription_id, plan, status, current_period_end)
    VALUES (?, ?, ?, ?, 'monthly', 'active', ?)
  `).run(DEMO.email, userId, 'cus_demo_marketing', 'sub_demo_monthly_pro', periodEnd.toISOString().slice(0, 10));

  db.exec('COMMIT');
  return userId;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
};

const generatedFiles = writeDemoSourceExports();
const userId = upsertUser();

console.log(`Seeded marketing demo user #${userId}`);
console.log(`Email: ${DEMO.email}`);
console.log(`Password: ${DEMO.password}${generatedDemoPassword ? ' (generated randomly; set DEMO_ACCOUNT_PASSWORD to override)' : ''}`);
console.log(`Generated ${generatedFiles.length} sample source export files in ${DEMO_EXPORT_DIR}`);
