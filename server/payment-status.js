// Words a file or an app uses for an order nobody has paid for yet. Such an order is held
// until it is paid. "processing" is not here: WooCommerce and others use it for a paid
// order that still has to ship.
const UNPAID_WORDS = new Set([
  'unpaid', 'not paid', 'no', 'false', 'pending', 'pending payment', 'payment pending', 'awaiting payment', 'waiting for payment',
  'on hold', 'authorized', 'authorised', 'partially paid', 'partly paid', 'due', 'overdue', 'past due', 'expired',
  'failed', 'payment failed', 'declined', 'errored', 'requires action', 'requires payment method', 'uncaptured',
]);

export const isUnpaidWord = value => UNPAID_WORDS.has(String(value ?? '').trim().toLowerCase().replace(/[\s_-]+/g, ' '));

// "Pending" in a column about shipping says nothing about the money.
export const isShippingColumn = header => /fulfil|shipping|shipment|delivery/i.test(String(header ?? ''));
