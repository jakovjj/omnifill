import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deliveryCompany,
  shopifyFulfillmentDetails,
  stripeChargeFulfillmentDetails,
  stripeSessionFulfillmentDetails,
} from '../source-addresses.js';

test('Stripe charge fulfillment details prefer shipping over billing', () => {
  const recipient = stripeChargeFulfillmentDetails({
    shipping: {
      name: 'Shipping Recipient',
      phone: '+1 555 000 1000',
      address: { line1:'1 Shipping Way', city:'Austin', state:'TX', postal_code:'78701', country:'US' },
    },
    billing_details: {
      name: 'Billing Customer',
      phone: '+1 555 000 2000',
      address: { line1:'2 Billing Rd', city:'Dallas', state:'TX', postal_code:'75201', country:'US' },
    },
  });

  assert.equal(recipient.name, 'Shipping Recipient');
  assert.equal(recipient.phone, '+1 555 000 1000');
  assert.equal(recipient.address.line1, '1 Shipping Way');
  assert.equal(recipient.address.city, 'Austin');
});

test('Stripe Checkout Session reads Clover collected shipping details', () => {
  const recipient = stripeSessionFulfillmentDetails({
    collected_information: {
      shipping_details: {
        name: 'Collected Recipient',
        address: { line1:'3 Checkout Ave', city:'Boston', state:'MA', postal_code:'02108', country:'US' },
      },
    },
    customer_details: {
      name: 'Checkout Customer',
      address: { line1:'4 Customer St', city:'Cambridge', state:'MA', postal_code:'02139', country:'US' },
    },
  });

  assert.equal(recipient.name, 'Collected Recipient');
  assert.equal(recipient.address.line1, '3 Checkout Ave');
  assert.equal(recipient.address.city, 'Boston');
});

test('Stripe Checkout Session keeps legacy shipping details compatibility', () => {
  const recipient = stripeSessionFulfillmentDetails({
    shipping_details: {
      name: 'Legacy Recipient',
      address: { line1:'5 Legacy Ln', city:'Portland', state:'OR', postal_code:'97204', country:'US' },
    },
    customer_details: {
      name: 'Legacy Customer',
      address: { line1:'6 Customer Ln', city:'Tacoma', state:'WA', postal_code:'98402', country:'US' },
    },
  });

  assert.equal(recipient.name, 'Legacy Recipient');
  assert.equal(recipient.address.line1, '5 Legacy Ln');
});

test('Shopify fulfillment details use shipping fields and fill gaps from billing', () => {
  const recipient = shopifyFulfillmentDetails({
    shipping_address: { first_name:'Ship', address1:'7 Shipping Blvd', city:'Denver', country_code:'US' },
    billing_address: { first_name:'Bill', last_name:'Fallback', phone:'555-3333', address1:'8 Billing Blvd', zip:'80202', country_code:'US' },
    customer: { first_name:'Customer', last_name:'Name' },
  });

  assert.equal(recipient.firstName, 'Ship');
  assert.equal(recipient.lastName, 'Fallback');
  assert.equal(recipient.phone, '555-3333');
  assert.equal(recipient.address.address1, '7 Shipping Blvd');
  assert.equal(recipient.address.zip, '80202');
});

test('the company comes from the address the parcel goes to', () => {
  const billing = { address1:'2 Billing Rd', company:'Billing GmbH' };
  const company = (shipping, from = billing) => shopifyFulfillmentDetails({ shipping_address:shipping, billing_address:from }).company;
  assert.equal(company({ address1:'1 Shipping Way', company:' Shipping GmbH ' }), 'Shipping GmbH');
  assert.equal(company({ address1:'1 Shipping Way', company:'' }), '');
  assert.equal(company(null), 'Billing GmbH');
  assert.equal(company(null, null), '');
  assert.equal(deliveryCompany({ address_1:'', company:'' }, { address_1:'2 Billing Rd', company:'Billing GmbH' }, address => address.address_1), 'Billing GmbH');
});

test('Stripe Checkout gives a company only when business names are collected', () => {
  const session = { customer_details:{ name:'Harbor Games GmbH', business_name:'Harbor Games GmbH', individual_name:'Clara Weiss' } };
  assert.deepEqual([stripeSessionFulfillmentDetails(session).company, stripeSessionFulfillmentDetails(session).name], ['Harbor Games GmbH', 'Clara Weiss']);
  assert.equal(stripeSessionFulfillmentDetails({ customer_details:{ name:'Clara Weiss' } }).company, '');
});
