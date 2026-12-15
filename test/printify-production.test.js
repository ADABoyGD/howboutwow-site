import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fulfillOrder } from '../lib/fulfillment.js';

const config = JSON.parse(readFileSync(new URL('../store/config.json', import.meta.url), 'utf8'));
const order = {
  id: 'cs_local_production_test',
  items: [{ sku: 'LOCAL-HOODIE', printify_product_id: 'local_product', printify_variant_id: 1 }],
  shipping: { name: 'Local Test', address: { line1: '123 Test St', city: 'Austin', state: 'TX', postal_code: '78701', country: 'US' } },
};

for (const automatic of [true, false]) {
  test(`Printify ${automatic ? 'automatically sends the created order to production' : 'keeps the draft when automatic production is off'}`, async () => {
    const saved = { ...process.env };
    process.env.PRINTIFY_TOKEN = 'local_mock_only';
    process.env.PRINTIFY_SHOP_ID = 'local_shop';
    const calls = [];
    try {
      assert.equal(config.fulfillers.printify.send_to_production, true);
      const result = await fulfillOrder(order, { ...config.fulfillers.printify, send_to_production: automatic }, {
        fetchImpl: async (url, init) => {
          calls.push({ url, method: init.method });
          return new Response(JSON.stringify({ id: 'local_order' }), { status: 200 });
        },
      });
      assert.deepEqual(result, { status: 'submitted', printify_order_id: 'local_order' });
      assert.deepEqual(calls, [
        { url: 'https://api.printify.com/v1/shops/local_shop/orders.json', method: 'POST' },
        ...(automatic ? [{ url: 'https://api.printify.com/v1/shops/local_shop/orders/local_order/send_to_production.json', method: 'POST' }] : []),
      ]);
    } finally {
      process.env = saved;
    }
  });
}
