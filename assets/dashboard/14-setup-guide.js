const setupGuideStatus = (loading, done) => (loading ? 'loading' : done ? 'done' : 'ready');

// The steps a new account still has to do. Home shows the open ones and hides the
// section once all four are done.
const buildSetupGuideSteps = ({
  orders = [],
  products = [],
  rules = [],
  ordersLoading = false,
  productsLoading = false,
  rulesLoading = false,
} = {}) => {
  // Every account starts with an "All Orders" export, which is not a warehouse yet.
  const hasWarehouse = rules.some(rule => rule.shipping && rule.criteria?.allOrders !== true);
  const hasSentOrder = orders.some(order => orderStateOf(order) === 'sent');
  return [
    {
      key: 'source',
      title: 'Bring in your orders',
      detail: 'Connect a shop or payment account, or upload a CSV.',
      Icon: Plug,
      status: setupGuideStatus(ordersLoading, orders.length > 0),
      action: 'Open Sources',
      screen: 'sources',
    },
    {
      key: 'products',
      title: 'Add the products you ship',
      detail: 'With the SKU your warehouse uses, so every item on an order has a match.',
      Icon: Tag,
      status: setupGuideStatus(productsLoading, products.length > 0),
      action: 'Open Products',
      screen: 'products',
    },
    {
      key: 'rule',
      title: 'Add your warehouse',
      detail: 'Pick the countries and products it takes and the columns its file needs.',
      Icon: Warehouse,
      status: setupGuideStatus(rulesLoading, hasWarehouse || hasSentOrder),
      action: 'Open Warehouses',
      screen: 'warehouses',
    },
    {
      key: 'handoff',
      title: 'Send your first batch',
      detail: 'Omnifill remembers what each warehouse already got, so nothing goes out twice.',
      Icon: Truck,
      status: setupGuideStatus(ordersLoading, hasSentOrder),
      action: 'Open Warehouses',
      screen: 'warehouses',
    },
  ];
};

const setupGuideProgressFromSteps = steps => ({
  done: steps.filter(step => step.status === 'done').length,
  total: steps.length,
  loading: steps.some(step => step.status === 'loading'),
});
