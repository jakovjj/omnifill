// Pure product->template selection for order confirmation emails.
// Fed DB rows by the caller. Sending is opt-in per product: a product must
// have send_confirmation_email=1 to be considered at all. A product that
// opted in but has no template_id set is a real misconfiguration (the
// merchant's intent was clearly to send) and falls back rather than
// silently skipping.

const parseExtraParams = raw => {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const qualifyingItems = (items, productsById) => items.filter(item => {
  const product = item.productId != null ? productsById.get(item.productId) : null;
  return !!product && !!product.send_confirmation_email;
});

const configForProduct = (product, item, fallbackTemplateId) => {
  if (product.email_template_id != null) {
    return {
      templateId: product.email_template_id,
      matchedSku: product.sku || item.sku || null,
      extraParams: parseExtraParams(product.email_extra_params),
      matched: true,
    };
  }
  return { templateId: fallbackTemplateId, matchedSku: product.sku || item.sku || null, extraParams: {}, matched: false };
};

// Single-email mode: the highest-value (highest line-item amount) opted-in
// product wins. No opted-in product in the order -> no email at all.
export const selectHighestValueEmailConfig = ({ items = [], productsById = new Map(), fallbackTemplateId }) => {
  const qualifying = qualifyingItems(items, productsById);
  if (!qualifying.length) return { shouldSend: false };

  let winner = null;
  for (const item of qualifying) {
    const value = Number.parseFloat(item.amount) || 0;
    if (!winner || value > winner.value) winner = { value, item, product: productsById.get(item.productId) };
  }
  return { shouldSend: true, ...configForProduct(winner.product, winner.item, fallbackTemplateId) };
};

// Per-SKU mode: one config per distinct opted-in product in the order.
export const selectAllQualifyingEmailConfigs = ({ items = [], productsById = new Map(), fallbackTemplateId }) => {
  const qualifying = qualifyingItems(items, productsById);
  const seenProductIds = new Set();
  const configs = [];
  for (const item of qualifying) {
    if (seenProductIds.has(item.productId)) continue;
    seenProductIds.add(item.productId);
    configs.push(configForProduct(productsById.get(item.productId), item, fallbackTemplateId));
  }
  return configs;
};
