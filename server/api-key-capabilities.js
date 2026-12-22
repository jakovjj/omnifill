const API_KEY_CAPABILITY_VALUES = new Set(['products', 'stock', 'email_validation']);

const normalizeApiKeyCapabilities = value => {
  const values = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',')
      : [];

  const normalized = values
    .map(item => String(item || '').trim().toLowerCase())
    .filter(Boolean)
    .filter(capability => API_KEY_CAPABILITY_VALUES.has(capability));

  return [...new Set(normalized)];
};

const hasCapability = (capabilities, capability) => {
  const normalized = normalizeApiKeyCapabilities(capabilities);
  return normalized.includes(String(capability || '').trim().toLowerCase());
};

const collectPurchasedSkus = rows => {
  const skus = new Set();
  for (const row of Array.isArray(rows) ? rows : []) {
    const sku = String(row?.sku || '').trim();
    if (sku) skus.add(sku);
  }
  return [...skus];
};

export {
  API_KEY_CAPABILITY_VALUES,
  normalizeApiKeyCapabilities,
  hasCapability,
  collectPurchasedSkus,
};
