// The real How Bout Wow catalog (store/), not the fixtures: SKUs, the pricing rule, coming-soon state,
// images and print art on disk, no team marks in copy, and a coming-soon product page that cannot be bought.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const catalog = JSON.parse(readFileSync(root + 'store/catalog.json', 'utf8'));
const config = JSON.parse(readFileSync(root + 'store/config.json', 'utf8'));
const products = catalog.products;

// Printify base cost of the most expensive variant x 1.25, rounded up to the next .99 (shipping not included).
export function ruleCents(baseCents) {
  const d = baseCents * 1.25 / 100;
  let n = Math.floor(d) + 0.99;
  if (n + 1e-9 < d) n += 1;
  return Math.round(n * 100);
}

test('pricing rule matches the worked examples', () => {
  assert.equal(ruleCents(2410), 3099);
  assert.equal(ruleCents(640), 899);
  assert.equal(ruleCents(1385), 1799);
});

test('catalog has 12 to 24 products with unique ids', () => {
  assert.ok(products.length >= 12 && products.length <= 24, 'product count');
  assert.equal(new Set(products.map(p => p.id)).size, products.length);
});

test('every SKU is HBW-, upper case, unique', () => {
  const skus = products.flatMap(p => p.variants.map(v => v.sku));
  for (const s of skus) assert.match(s, /^HBW-[A-Z0-9]+-[A-Z0-9]+-[A-Z0-9]+$/, s);
  assert.equal(new Set(skus).size, skus.length);
});

test('every price follows the rule from the recorded Printify base cost', () => {
  for (const p of products) {
    assert.ok(Number.isInteger(p.printify?.base_cost_max_cents), p.id + ' base cost');
    assert.ok(p.printify.blueprint_id && p.printify.print_provider_id, p.id + ' blueprint/provider');
    for (const v of p.variants) assert.equal(v.price_cents, ruleCents(p.printify.base_cost_max_cents), v.sku);
  }
});

test('nothing is buyable until Printify and Stripe are linked', () => {
  for (const p of products) {
    assert.equal(p.coming_soon, true, p.id);
    for (const v of p.variants) {
      assert.equal(v.active, false, v.sku);
      assert.ok('printify_product_id' in v && 'printify_variant_id' in v, v.sku + ' has Printify id slots');
    }
  }
});

test('listing images and print art exist', () => {
  for (const p of products) {
    assert.ok(p.images.length, p.id + ' images');
    for (const img of p.images) assert.ok(existsSync(root + 'public/store/' + img), img);
    assert.ok(existsSync(root + p.art.file), p.art.file);
    assert.ok(p.printify_shipping?.first_cents > 0, p.id + ' shipping profile');
  }
});

test('every product sits in a configured section and pairs resolve', () => {
  const sections = new Set(config.sections.map(s => s.collection));
  const ids = new Set(products.map(p => p.id));
  for (const p of products) {
    assert.ok(sections.has(p.collection), p.id + ' section');
    for (const id of p.pairs || []) assert.ok(ids.has(id), p.id + ' pairs ' + id);
  }
});

test('Game Day section comes first and holds the football line', () => {
  assert.equal(config.sections[0].collection, 'Game Day');
  const gd = products.filter(p => p.collection === 'Game Day');
  assert.ok(gd.length >= 6, 'at least 6 football pieces');
  assert.equal(products.slice(0, gd.length).every(p => p.collection === 'Game Day'), true, 'Game Day products are listed first');
});

test('jersey number points at no real player', () => {
  const banned = new Set(['4', '8', '9', '11', '21', '22', '88']);
  const jerseys = products.filter(p => p.jersey_number !== undefined);
  assert.ok(jerseys.length >= 1);
  for (const p of jerseys) assert.ok(!banned.has(String(Number(p.jersey_number))) || p.jersey_number === '00', p.id + ' number ' + p.jersey_number);
});

test('every design-copy phrase is recorded in CANON.md (canon lines or pending Gavin)', () => {
  const canon = readFileSync(root + 'store/CANON.md', 'utf8').toLowerCase();
  assert.match(canon, /design copy, pending gavin/);
  for (const p of products) {
    assert.ok(p.design_copy?.length, p.id + ' design_copy');
    for (const phrase of p.design_copy) assert.ok(canon.includes(phrase.toLowerCase()), p.id + ' phrase not in CANON.md: ' + phrase);
  }
});

test('no team or league names in product copy', () => {
  for (const p of products) {
    const text = (p.title + ' ' + p.description + ' ' + (p.tags || []).join(' ') + ' ' + (p.design_copy || []).join(' ')).toLowerCase().replace(/america.s team/g, 'americas team');
    for (const bad of ['cowboys', 'nfl', 'dallas', 'star', 'stars', 'americas team', 'helmet']) assert.ok(!new RegExp('\\b' + bad + '\\b').test(text), p.id + ' mentions ' + bad);
  }
});

test('coming-soon product page shows options and a disabled button, and /buy does not check out', async () => {
  process.env.STORE_DIR = root + 'store/';
  const { GET } = await import('../api/product.js');
  const res = await GET(new Request('https://howboutwow.com/store/product/wow-hoodie'));
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /How Bout Wow Hoodie/);
  assert.match(html, /Color: Navy/);
  assert.match(html, /Sizes: S, M, L, XL, 2XL/);
  assert.match(html, /<button class="add" type="button" disabled>Coming soon<\/button>/);
  assert.doesNotMatch(html, /data-add-sku/);
  const jr = await GET(new Request('https://howboutwow.com/store/product/game-day-jersey-tee'));
  const jh = await jr.text();
  assert.match(jh, /Color: Navy/);
  assert.match(jh, /disabled>Coming soon<\/button>/);
  const buy = await import('../api/buy.js');
  const r = await buy.GET(new Request('https://howboutwow.com/store/buy/HBW-HOODIE-NAVY-M'));
  assert.ok([302, 303, 307].includes(r.status), 'buy redirects to the product page, status ' + r.status);
  assert.doesNotMatch(r.headers.get('location') || '', /stripe\.com/);
});
