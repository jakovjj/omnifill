const text = value => String(value ?? '').trim();

const firstText = (...values) => {
  for (const value of values) {
    const cleaned = text(value);
    if (cleaned) return cleaned;
  }
  return '';
};

const mergeAddress = (preferred, fallback, fields) => Object.fromEntries(
  fields.map(field => [field, firstText(preferred?.[field], fallback?.[field])])
);

const STRIPE_ADDRESS_FIELDS = ['line1', 'line2', 'city', 'state', 'postal_code', 'country'];
const SHOPIFY_ADDRESS_FIELDS = ['address1', 'address2', 'city', 'province_code', 'province', 'zip', 'country_code', 'country'];

// The company belongs to the address it was typed with. An order that ships to another address than
// the billing one must not get the billing company on its label.
export const deliveryCompany = (shipping, billing, street) => (
  text(street(shipping || {})) ? text(shipping.company) : firstText(shipping?.company, billing?.company)
);

export const stripeChargeFulfillmentDetails = charge => {
  const shipping = charge?.shipping || {};
  const billing = charge?.billing_details || {};
  return {
    name: firstText(shipping.name, billing.name),
    phone: firstText(shipping.phone, billing.phone),
    address: mergeAddress(shipping.address, billing.address, STRIPE_ADDRESS_FIELDS),
  };
};

export const stripeSessionFulfillmentDetails = session => {
  const shipping = session?.collected_information?.shipping_details || session?.shipping_details || {};
  const customer = session?.customer_details || {};
  return {
    name: firstText(shipping.name, customer.individual_name, customer.name),
    // Only there when the seller turned on business names in their Stripe checkout.
    company: firstText(session?.collected_information?.business_name, customer.business_name),
    phone: firstText(shipping.phone, customer.phone),
    address: mergeAddress(shipping.address, customer.address, STRIPE_ADDRESS_FIELDS),
  };
};

export const shopifyFulfillmentDetails = order => {
  const shipping = order?.shipping_address || {};
  const billing = order?.billing_address || {};
  return {
    firstName: firstText(shipping.first_name, billing.first_name, order?.customer?.first_name),
    lastName: firstText(shipping.last_name, billing.last_name, order?.customer?.last_name),
    company: deliveryCompany(shipping, billing, address => address.address1),
    phone: firstText(shipping.phone, billing.phone, order?.phone),
    address: mergeAddress(shipping, billing, SHOPIFY_ADDRESS_FIELDS),
  };
};
