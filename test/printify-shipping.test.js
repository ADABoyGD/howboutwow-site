import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { POST as checkout } from '../api/checkout.js';
import { GET as buy } from '../api/buy.js';
import { printifyShippingCents, printifyShippingOptions, estimateFromProfiles, ORDER_HANDLING_CENTS } from '../lib/printify-shipping.js';
import { printifyPayload } from '../lib/fulfillment.js';
import { resolveShippingMethod } from '../lib/orders.js';

const cat = JSON.parse(readFileSync(new URL('fixtures/store/catalog.json', import.meta.url), 'utf8'));
const P = Object.fromEntries(cat.products.map(p => [p.id, p]));
const sku = (id, i = 0) => P[id].variants[i].sku;
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

let saved;
beforeEach(() => {
  saved = { ...process.env };
  process.env.STRIPE_SECRET_KEY = 'sk_test_local_only';
  delete process.env.PRINTIFY_TOKEN; delete process.env.PRINTIFY_SHOP_ID;
});
afterEach(() => { process.env = saved; });

// One fetch mock for both Stripe and Printify; records what each was sent.
function mock({ printify } = {}) {
  const m = { stripe: [], printify: [] };
  m.fetch = async (url, init) => {
    if (String(url).startsWith('https://api.printify.com/')) {
      m.printify.push({ url: String(url), body: JSON.parse(init.body), auth: init.headers.Authorization });
      return printify ? printify(url, init) : new Response('{"error":"down"}', { status: 500 });
    }
    m.stripe.push(new URLSearchParams(init.body));
    return new Response(JSON.stringify({ id: 'cs_test_x', url: 'https://checkout.stripe.com/c/pay/cs_test_x' }), { status: 200 });
  };
  return m;
}
const post = (items, extra = {}) => new Request('https://x/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items, success_url: 'https://www.fruitypuppy.com/store/confirmation', ...extra }) });
const ship = (p, i = 0) => p.get(`shipping_options[${i}][shipping_rate_data][fixed_amount][amount]`);
const shipName = (p, i = 0) => p.get(`shipping_options[${i}][shipping_rate_data][display_name]`);
const shipMeta = (p, i = 0) => p.get(`shipping_options[${i}][shipping_rate_data][metadata][shipping_method]`);
const live = () => { process.env.PRINTIFY_TOKEN = 'pfy_test_token'; process.env.PRINTIFY_SHOP_ID = '123'; };
const rate = (cents, economy) => async () => new Response(JSON.stringify(economy === undefined ? { standard: cents } : { standard: cents, economy }), { status: 200 });

test('merch checkout offers live Printify Standard and Economy rates, quoted server-side with the token kept off Stripe', async () => {
  live();
  const m = mock({ printify: rate(769, 669) });
  const r = await checkout(post([{ sku: sku('keep-it-cold-mug') }]), { fetchImpl: m.fetch });
  assert.equal(r.status, 200);
  assert.equal(m.printify.length, 1);
  assert.equal(m.printify[0].url, 'https://api.printify.com/v1/shops/123/orders/shipping.json');
  assert.equal(m.printify[0].auth, 'Bearer pfy_test_token');
  assert.deepEqual(m.printify[0].body.address_to, { country: 'US' });
  const v = P['keep-it-cold-mug'].variants[0];
  assert.deepEqual(m.printify[0].body.line_items, [{ product_id: v.printify_product_id, variant_id: v.printify_variant_id, quantity: 1 }]);
  assert.equal(ship(m.stripe[0]), '769');
  assert.equal(shipName(m.stripe[0]), 'Standard shipping');
  assert.equal(shipMeta(m.stripe[0]), 'standard');
  assert.equal(ship(m.stripe[0], 1), '669');
  assert.equal(shipName(m.stripe[0], 1), 'Economy shipping');
  assert.equal(shipMeta(m.stripe[0], 1), 'economy');
  assert.equal(m.stripe[0].get('shipping_options[1][shipping_rate_data][metadata][printify_shipping_method]'), '4');
  assert.ok(![...m.stripe[0].values()].some(x => x.includes('pfy_test_token')));
});

test('a multi-item merch cart sends every line to Printify and charges the single quoted total', async () => {
  live();
  const m = mock({ printify: rate(1228, 1128) });
  await checkout(post([{ sku: sku('freshness-sticker') }, { sku: sku('keep-it-cold-mug'), quantity: 2 }]), { fetchImpl: m.fetch });
  assert.deepEqual(m.printify[0].body.line_items.map(l => l.quantity).sort(), [1, 2]);
  assert.equal(ship(m.stripe[0]), '1228');
  assert.equal(ship(m.stripe[0], 1), '1128');
});

test('direct buy of a merch item charges shipping the same way', async () => {
  live();
  const m = mock({ printify: rate(499, 499) });
  const r = await buy(new Request('https://x/api/buy?sku=' + sku('freshness-sticker'), { headers: { 'user-agent': UA } }), { fetchImpl: m.fetch });
  assert.equal(r.status, 303);
  assert.equal(ship(m.stripe[0]), '499');
  assert.equal(ship(m.stripe[0], 1), '499'); // equal Economy rate still offered
  assert.equal(shipName(m.stripe[0], 1), 'Economy shipping');
});

test('Printify down: falls back to the saved US shipping profile (first item + additional items + handling)', async () => {
  live();
  const m = mock(); // Printify answers 500
  await checkout(post([{ sku: sku('keep-it-cold-mug'), quantity: 3 }]), { fetchImpl: m.fetch });
  const s = P['keep-it-cold-mug'].printify_shipping;
  assert.equal(ship(m.stripe[0]), String(s.first_cents + 2 * s.additional_cents + ORDER_HANDLING_CENTS));
});

test('no Printify token: uses the profile fallback without calling Printify', async () => {
  const m = mock();
  await checkout(post([{ sku: sku('freshness-sticker') }]), { fetchImpl: m.fetch });
  assert.equal(m.printify.length, 0);
  assert.equal(ship(m.stripe[0]), String(P['freshness-sticker'].printify_shipping.first_cents + ORDER_HANDLING_CENTS));
});

test('profile estimate: separate products ship separately, one handling fee per order', () => {
  const line = (id, quantity) => ({ product: P[id], variant: P[id].variants[0], quantity });
  const a = P['freshness-sticker'].printify_shipping, b = P['keep-it-cold-mug'].printify_shipping;
  assert.equal(estimateFromProfiles([line('freshness-sticker', 1), line('keep-it-cold-mug', 1)]), a.first_cents + b.first_cents + ORDER_HANDLING_CENTS);
  assert.equal(estimateFromProfiles([{ product: { id: 'x' }, variant: {}, quantity: 1 }]), null);
});

test('every live merch item has Printify ids and a saved shipping profile; shipping never reaches botanicals', async () => {
  for (const p of cat.products) {
    if (p.fulfiller !== 'printify' || p.coming_soon || p.draft) continue;
    assert.ok(p.printify_shipping?.first_cents > 0, p.id);
    for (const v of p.variants.filter(v => v.active !== false)) assert.ok(v.printify_product_id && v.printify_variant_id, v.sku);
  }
  live();
  const m = mock({ printify: rate(999) });
  await checkout(post([{ sku: 'FP-2OZ' }]), { fetchImpl: m.fetch });
  assert.equal(m.printify.length, 0);
  assert.equal(ship(m.stripe[0]), null);
});

test('botanical + merch cart: shipping is merch only, promo stays on the botanical line, shipping is not discounted', async () => {
  live();
  const m = mock({ printify: rate(769, 669) });
  await checkout(post([{ sku: 'FP-2OZ' }, { sku: sku('keep-it-cold-mug') }], { promo_code: 'FRIENDS+FOUNDERS' }), { fetchImpl: m.fetch });
  assert.equal(m.printify[0].body.line_items.length, 1);
  assert.equal(ship(m.stripe[0]), '769');
  assert.equal(ship(m.stripe[0], 1), '669');
  assert.equal(m.stripe[0].get('discounts[0][promotion_code]'), 'promo_TEST_SKIN');
});

test('the free sample keeps its $5 shipping; with merch the two add up', async () => {
  live();
  const m = mock({ printify: rate(499, 449) });
  await checkout(post([{ sku: 'FP-SAMPLE' }, { sku: sku('freshness-sticker') }]), { fetchImpl: m.fetch });
  assert.equal(ship(m.stripe[0]), '999');
  assert.equal(ship(m.stripe[0], 1), '949'); // fixed $5 added to Economy too
});

test('printifyShippingCents: no data for an item means no shipping change; unknown fallback fails closed', async () => {
  const noData = { product: { id: 'old', fulfiller: 'printify' }, variant: { sku: 'OLD' }, quantity: 1 };
  assert.deepEqual(await printifyShippingCents([noData], { env: {} }), { cents: 0, source: 'none' });
  const bad = await printifyShippingCents([{ product: { id: 'x', fulfiller: 'printify' }, variant: { printify_product_id: 'a', printify_variant_id: 1 }, quantity: 1 }], { env: { PRINTIFY_TOKEN: 't', PRINTIFY_SHOP_ID: '1' }, fetchImpl: async () => new Response('{}', { status: 500 }) });
  assert.ok(bad.error);
});

test('economy profile fallback parses the saved source note; unknown economy offers Standard only', async () => {
  const hbw = { product: { id: 'hbw-tee', fulfiller: 'printify', printify_shipping: { first_cents: 495, additional_cents: 240, source: 'Printify catalog shipping profile (standard method), Printify Choice, US. Economy profile is 399/209.' } }, variant: { sku: 'HBW-TEE' }, quantity: 2 };
  assert.equal(estimateFromProfiles([hbw], 'standard'), 495 + 240 + ORDER_HANDLING_CENTS);
  assert.equal(estimateFromProfiles([hbw], 'economy'), 399 + 209 + ORDER_HANDLING_CENTS);
  const opts = await printifyShippingOptions([hbw], { env: {} });
  assert.deepEqual(opts.options.map(o => [o.key, o.cents, o.printify_method]), [['standard', 775, 1], ['economy', 648, 4]]);
  const noEcon = { product: { id: 'x', fulfiller: 'printify', printify_shipping: { first_cents: 500, additional_cents: 200, source: 'standard only' } }, variant: { sku: 'X' }, quantity: 1 };
  assert.deepEqual((await printifyShippingOptions([noEcon], { env: {} })).options.map(o => o.key), ['standard']);
});

test('paid session shipping rate resolves to the chosen method; fulfillment submits it', async () => {
  const fetchImpl = async url => {
    assert.match(String(url), /\/shipping_rates\/shr_econ$/);
    return new Response(JSON.stringify({ id: 'shr_econ', display_name: 'Economy shipping', metadata: { shipping_method: 'economy', printify_shipping_method: '4' } }), { status: 200 });
  };
  const chosen = await resolveShippingMethod({ shipping_cost: { shipping_rate: 'shr_econ' } }, { stripeKey: 'sk_test', fetchImpl });
  assert.deepEqual(chosen, { shipping_method: 'economy', printify_shipping_method: 4, shipping_rate_id: 'shr_econ', shipping_rate_name: 'Economy shipping' });
  assert.equal((await resolveShippingMethod({}, {})).printify_shipping_method, 1);
  const base = { id: 'cs_1', order_number: 'ST-1003', email: 'a@example.com', phone: '555', shipping: { name: 'A B', address: { line1: '1 Main', city: 'Austin', state: 'TX', postal_code: '78701', country: 'US' } }, items: [{ sku: 'HBW-TEE', quantity: 1, fulfiller_adapter: 'printify', printify_product_id: 'p1', printify_variant_id: 2 }] };
  assert.equal(printifyPayload({ ...base, ...chosen }).shipping_method, 4);
  assert.equal(printifyPayload(base).shipping_method, 1);
});
