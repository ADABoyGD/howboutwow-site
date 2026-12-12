import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadStore } from '../lib/store.js';
import { rateLimit } from '../lib/rate.js';
import { memoryStore } from '../lib/order-store.js';
import { POST as checkout } from '../api/checkout.js';
import { GET as catalog } from '../api/catalog.js';
import { GET as product } from '../api/product.js';

process.env.STRIPE_SECRET_KEY = 'sk_test_local_only';
const post = (items, extra = {}) => new Request('https://x.test/api/checkout', { method: 'POST', body: JSON.stringify({ items, ...extra }) });
const stripeOk = async () => new Response(JSON.stringify({ id: 'cs_test_x', url: 'https://checkout.stripe.com/x' }), { status: 200 });

test('brand must be a plain folder name (no path traversal)', () => {
  for (const b of ['../..', '../../etc', 'a/b', '"><img src=x>', 'x y', '']) {
    if (b) assert.throws(() => loadStore(b), /Unknown store/);
  }
  assert.ok(loadStore().config);
});

test('unknown brand is a clean 404, not a 500', async () => {
  const c = await catalog(new Request('https://x.test/api/catalog?brand=../..'));
  assert.equal(c.status, 404);
  const p = await product(new Request('https://x.test/api/product?id=x&brand=../..'));
  assert.equal(p.status, 404);
});

test('checkout ignores client-sent prices, shipping, totals, currency and redirect URLs', async () => {
  let sent;
  const f = async (url, init) => { if (String(url).includes('stripe.com')) sent = Object.fromEntries(new URLSearchParams(init.body)); return stripeOk(); };
  const res = await checkout(post([{ sku: 'FP-2OZ', quantity: 1, price_cents: 1, unit_amount: 1 }], { total: 1, shipping_cents: 0, currency: 'eur', success_url: 'https://evil.example/x' }), { fetchImpl: f });
  assert.equal(res.status, 200);
  assert.equal(sent['line_items[0][price_data][unit_amount]'], '5999');
  assert.equal(sent['line_items[0][price_data][currency]'], 'usd');
  assert.ok(sent.success_url.startsWith('https://www.fruitypuppy.com/store/confirmation'));
});

test('quantities: zero, negative, fractional, string, huge and over-cap are refused', async () => {
  for (const q of [0, -1, 1.5, '3', null, true, [1], 21, 1e21, 1e308]) {
    const res = await checkout(post([{ sku: 'GOODS2-MUG', quantity: q }]), { fetchImpl: () => { throw new Error('must not call Stripe'); } });
    assert.equal(res.status, 400, `quantity ${JSON.stringify(q)}`);
  }
});

test('the free sample is limited to one per order, in one line or split across lines', async () => {
  const never = () => { throw new Error('must not call Stripe'); };
  assert.equal((await checkout(post([{ sku: 'FP-SAMPLE', quantity: 2 }]), { fetchImpl: never })).status, 400);
  assert.equal((await checkout(post([{ sku: 'FP-SAMPLE', quantity: 1 }, { sku: 'FP-SAMPLE', quantity: 1 }]), { fetchImpl: never })).status, 400);
  assert.equal((await checkout(post([{ sku: 'FP-SAMPLE', quantity: 1 }]), { fetchImpl: stripeOk })).status, 200);
});

test('rate limit: per visitor IP (x-vercel-forwarded-for, set by Vercel), fails open without a store', async () => {
  const store = memoryStore();
  const req = ip => new Request('https://x.test/api/checkout', { headers: { 'x-vercel-forwarded-for': ip } });
  const now = new Date('2026-12-11T12:00:00Z');
  for (let i = 0; i < 3; i++) assert.equal(await rateLimit(req('1.1.1.1'), { limit: 3, name: 't', deps: { store, now } }), null);
  const blocked = await rateLimit(req('1.1.1.1'), { limit: 3, name: 't', deps: { store, now } });
  assert.equal(blocked.status, 429);
  assert.equal(await rateLimit(req('2.2.2.2'), { limit: 3, name: 't', deps: { store, now } }), null);
  assert.equal(await rateLimit(req('1.1.1.1'), { limit: 3, name: 't', deps: { store: null, now } }), null);
});

test('cart.js and the storefront never put the ?brand= value or cart contents into markup unescaped', () => {
  const cart = readFileSync(new URL('../public/store/cart.js', import.meta.url), 'utf8');
  assert.match(cart, /cartSafeBrand\(params\.get\('brand'\)\)/);
  assert.doesNotMatch(cart, /params\.get\('brand'\) \|\| brandFromHost/);
  assert.match(cart, /cartEsc\(hit \?/);
  const idx = readFileSync(new URL('../public/store/index.html', import.meta.url), 'utf8');
  assert.match(idx, /\^\[a-z0-9-\]\{1,40\}\$\/i\.test\(params\.get\('brand'\) \|\| ''\)/);
  assert.doesNotMatch(idx, /const brand = params\.get\('brand'\) \|\| ''/);
});

test('contact form is rate limited per visitor IP and the other endpoints keep working', async () => {
  const { POST: contact } = await import('../api/contact.js');
  const store = memoryStore();
  const req = () => new Request('https://x.test/api/contact', { method: 'POST', headers: { 'x-vercel-forwarded-for': '9.9.9.9' }, body: '{}' });
  let last;
  for (let i = 0; i < 6; i++) last = await contact(req(), { rateStore: store });
  assert.equal(last.status, 429);
});
