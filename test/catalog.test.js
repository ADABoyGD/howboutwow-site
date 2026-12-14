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

test('catalog has 7 products with unique ids', () => {
  assert.ok(products.length === 7, 'product count');
  assert.equal(new Set(products.map(p => p.id)).size, products.length);
});

test('every SKU is HBW-, upper case, unique', () => {
  const skus = products.flatMap(p => p.variants.map(v => v.sku));
  for (const s of skus) assert.match(s, /^HBW-[A-Z0-9]+(-[A-Z0-9]+)+$/, s);
  assert.equal(new Set(skus).size, skus.length);
});

test('every price clears the rule from the recorded Printify base cost', () => {
  for (const p of products) {
    assert.ok(Number.isInteger(p.printify?.base_cost_max_cents), p.id + ' base cost');
    assert.ok(p.printify.blueprint_id && p.printify.print_provider_id, p.id + ' blueprint/provider');
    for (const v of p.variants) assert.ok(v.price_cents >= ruleCents(p.printify.base_cost_max_cents), v.sku);
  }
});

test('all products are live and buyable', () => {
  for (const p of products) {
    assert.equal(p.coming_soon, false, p.id);
    for (const v of p.variants) {
      assert.equal(v.active, true, v.sku);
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

test('The Show section comes first', () => {
  assert.equal(config.sections[0].collection, 'The Show');
  assert.ok(products.filter(p => p.collection === 'The Show').length >= 5);
});

test('no jersey products in live catalog', () => {
  assert.equal(products.filter(p => p.jersey_number !== undefined).length, 0);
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

test('live product page shows options and buy button', async () => {
  process.env.STORE_DIR = root + 'store/';
  const { GET } = await import('../api/product.js');
  const res = await GET(new Request('https://howboutwow.com/store/product/how-bout-wow-hoodie'));
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /Hoodie/);
  assert.doesNotMatch(html, /disabled>Coming soon<\/button>/);
  assert.match(html, /data-add-sku|Add to cart|Buy/);
});
